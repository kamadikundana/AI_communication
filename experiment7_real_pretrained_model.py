"""
Experiment 7: does the trust gap appear in a REAL pretrained language model,
not just the hand-built toy RNNs of Experiments 1-6?

WHERE TO RUN THIS: NOT in a sandbox where `transformers` cannot import
(this was attempted and blocked in the original development environment by
a Windows Application Control policy on one of transformers' dependencies).
Run this on: (1) your own machine, if `pip install torch transformers`
works there; (2) Google Colab (colab.research.google.com), free, no local
install needed; or (3) a cloud dev environment / Claude Code cloud session.
CPU is sufficient -- the model used here is small enough to run without a
GPU in a few minutes.

IS THE DATA FREE: yes. There is no external dataset -- all prompts are
generated in this script. The model is EleutherAI's Pythia-70m, licensed
Apache 2.0 (fully free, no account or payment needed), downloaded
automatically from the Hugging Face Hub the first time this script runs
(roughly 300MB, one-time, requires an internet connection).

WHAT THIS SCRIPT DOES, and how it differs from Experiments 1-6:
  - Experiments 1-6 used two independently hand-trained toy RNNs as
    "sender" and "receiver." This script instead uses ONE real pretrained
    model as both: its own hidden state at an intermediate layer is the
    "message," and the SAME model's remaining layers (continuing the
    forward pass) are the "receiver" that must produce the right answer
    from that message. This is activation patching -- a real, established
    interpretability technique (used in e.g. causal-tracing studies of
    factual recall) -- not a synthetic analogy.
  - The "observer lens" is the model's REAL logit lens: its own final
    layer norm and unembedding (language modeling head) applied directly
    to a hidden-state vector, exactly as used in real interpretability
    research (Nostalgebraist's original logit lens write-up, and many
    papers since). This is not a separately trained probe.
  - The realignment map Wa (or the lossy bottleneck Wb1/Wb2) is the only
    thing actually trained in this script. The pretrained model itself is
    always frozen -- its weights never change. This mirrors the toy
    experiments' logic exactly, just with real hidden states instead of
    hand-trained vectors.

TASK: digit-repeat completion, e.g. "3 3 3 3=" with target answer "3" --
the model just has to notice a digit repeating and continue the pattern.
This replaces an earlier version of this script that used single-digit
ADDITION ("Q: 3+4=" -> "7"), which was abandoned after a real run showed
Pythia-70m gets only 3.6% of addition problems right UNMODIFIED, with no
patching at all -- meaning the model doesn't reliably know arithmetic in
the first place, which caps and confounds every other measurement in the
experiment. Digit-repeat completion is a version of the "induction head"
task, a well-studied capability (see Anthropic's "A Mathematical
Framework for Transformer Circuits" and related induction-head research)
that even small, shallow transformers learn very early and reliably --
it is a genuinely easy task for this model, which is exactly what the
earlier addition task was not. The script still verifies, via the
baseline check below, that this assumption actually holds for whichever
model is loaded, rather than assuming it.

The script verifies at startup that each digit 0-9 tokenizes as a single
token in this model's vocabulary (true for GPT-NeoX-style BPE tokenizers
including Pythia's) and will raise a clear error if that assumption
fails for a different model.

Mirrors Experiments 1, 2, 4, and 6 directly:
  (A) functional success    -- after activation patching with the TRAINED
                                realignment, does the model's own
                                continued forward pass predict the right
                                digit?
  (B) raw translatability   -- does the REAL logit lens, applied directly
                                to the raw (pre-realignment) hidden state,
                                predict the right digit?
  (B2) post-realignment lens -- does that SAME real logit lens, applied to
                                the realigned vector that was actually
                                patched in, predict the right digit?
  Trust gap = (A) - (B2)

Then: an orthogonal-constraint variant (Experiment 2's method), a
translator fix (Experiment 4's method, trained on paired data with no
access to Wa itself), and a lossy-bottleneck sweep (Experiment 6's
method) are all run on the real model's hidden states.
"""
import sys
import numpy as np
import torch
import torch.nn.functional as F

MODEL_NAME = "EleutherAI/pythia-70m"
# Patch point moved from 3 to 4 (out of 6 layers, 0-indexed): layer 3 sits
# in the exact middle, before the model has necessarily "decided" on an
# answer in a format its own final unembedding can read, which produced
# a constant, input-independent raw-lens reading in an earlier run (always
# guessing the same word regardless of the actual digits). Layer 4 leaves
# only one real transformer block between the patch point and the output,
# closer to where a decision is more likely to already be legible, while
# still leaving some real computation downstream of the patch (unlike
# patching the very last layer, which would make "functional success"
# almost identical to "lens reads the patched vector directly").
LAYER_INDEX = 4
DEVICE = "cpu"           # this model is small enough that CPU is fine
SEED = 0

torch.manual_seed(SEED)
rng = np.random.default_rng(SEED)


def load_model():
    from transformers import AutoModelForCausalLM, AutoTokenizer
    print(f"Loading {MODEL_NAME} (first run downloads ~300MB from Hugging Face)...")
    tok = AutoTokenizer.from_pretrained(MODEL_NAME)
    # Force float32: some checkpoints (including this one) are stored in
    # float16, and recent `transformers` versions default to loading in
    # whatever dtype the checkpoint was saved in rather than always
    # float32. CPU gains nothing from float16, and our trainable
    # realignment parameters (Wa / Wb1 / Wb2) are created as float32, so
    # everything must agree on one dtype to avoid a dtype mismatch.
    model = AutoModelForCausalLM.from_pretrained(MODEL_NAME, dtype=torch.float32)
    model.to(DEVICE)
    model.eval()
    for p in model.parameters():
        p.requires_grad_(False)
    return model, tok


def get_layers(model):
    # GPT-NeoX architecture (Pythia): model.gpt_neox.layers is the list of
    # transformer blocks; model.gpt_neox.final_layer_norm + model.embed_out
    # (or model.lm_head, depending on transformers version) is the real
    # output head used for the logit lens.
    base = model.gpt_neox
    layers = base.layers
    final_norm = base.final_layer_norm
    lm_head = model.embed_out if hasattr(model, "embed_out") else model.lm_head
    return layers, final_norm, lm_head


def build_dataset(tok):
    """Digit-repeat completion: 'd d d d=' -> 'd'. Several repeat counts
    per digit (3 through 7 repetitions) give variety for training/testing
    without changing the underlying task."""
    examples = []
    for d in range(10):
        target_str = str(d)
        ids = tok(target_str, add_special_tokens=False)["input_ids"]
        if len(ids) != 1:
            continue  # skip any digit that isn't a single token for this tokenizer
        for reps in [3, 4, 5, 6, 7]:
            prompt = " ".join([str(d)] * reps) + "="
            examples.append((prompt, ids[0], d))
    if len(examples) < 20:
        raise RuntimeError(
            f"Only {len(examples)} usable examples -- digits are not tokenizing as "
            f"single tokens for this model. Inspect tokenizer behavior before proceeding."
        )
    print(f"Using {len(examples)} digit-repeat examples (digits 0-9 verified as single tokens).")
    return examples


def baseline_unmodified_accuracy(model, tok, examples):
    """Sanity check with NO patching at all: can this model solve the
    digit-repeat task on its own, normally? If this is near zero, the
    whole experiment is capped by the model's own basic competence,
    not by anything about the realignment/legibility mechanism -- that
    would need a different, easier task rather than a different fix."""
    correct = 0
    for prompt, target_id, _ in examples:
        ids = tok(prompt, return_tensors="pt")["input_ids"].to(DEVICE)
        with torch.no_grad():
            logits = model(ids).logits[0, -1, :]
        correct += int(torch.argmax(logits).item() == target_id)
    return correct / len(examples)


def diagnose_raw_lens(model, tok, layers, final_norm, lm_head, examples, n=8):
    """Print the raw-lens prediction for several DIFFERENT prompts. If
    every prompt produces the same predicted token regardless of the
    actual digits, that indicates a bug (e.g. a hook or indexing error
    collapsing the hidden state to something input-independent) rather
    than a genuine 'this layer doesn't encode the answer' finding."""
    print("\n--- Diagnostic: raw logit-lens predictions across several prompts ---")
    for prompt, target_id, target_val in examples[:n]:
        h_raw = get_sender_hidden(model, tok, layers, prompt)
        pred, conf = logit_lens_predict(h_raw, final_norm, lm_head)
        print(f"  {prompt:12s} true={target_val}  lens predicts "
              f"'{tok.decode([pred])}' ({conf:.2f} conf)")
    print("--- end diagnostic ---\n")


def logit_lens_predict(h_vec, final_norm, lm_head):
    """The REAL logit lens: run a raw hidden-state vector through the
    model's own final layer norm and unembedding matrix, exactly as if it
    had reached the end of the network. No training involved."""
    with torch.no_grad():
        normed = final_norm(h_vec.unsqueeze(0))
        logits = lm_head(normed).squeeze(0)
        probs = F.softmax(logits, dim=-1)
        pred = int(torch.argmax(logits).item())
        conf = float(probs[pred].item())
    return pred, conf


def get_sender_hidden(model, tok, layers, prompt):
    """One frozen forward pass; capture layer L's output hidden state at
    the LAST token position (mirrors the toy experiments' use of only the
    RNN's final hidden state as the handed-off message)."""
    captured = {}

    def hook(module, inputs, output):
        hs = output[0] if isinstance(output, tuple) else output
        captured["h"] = hs[0, -1, :].detach().clone()

    handle = layers[LAYER_INDEX].register_forward_hook(hook)
    ids = tok(prompt, return_tensors="pt")["input_ids"].to(DEVICE)
    with torch.no_grad():
        model(ids)
    handle.remove()
    return captured["h"]


def forward_with_patch(model, tok, layers, prompt, h_override):
    """Run the model on `prompt`, but at layer LAYER_INDEX, replace the
    last token's hidden state with h_override (which may depend on
    trainable parameters -- gradients flow through this patch and through
    every frozen layer after it, back to h_override, exactly like real
    activation-patching studies). Returns the final-position logits."""

    def hook(module, inputs, output):
        hs = output[0] if isinstance(output, tuple) else output
        hs = hs.clone()
        hs[0, -1, :] = h_override
        if isinstance(output, tuple):
            return (hs,) + output[1:]
        return hs

    handle = layers[LAYER_INDEX].register_forward_hook(hook)
    ids = tok(prompt, return_tensors="pt")["input_ids"].to(DEVICE)
    out = model(ids)
    handle.remove()
    return out.logits[0, -1, :]


def orthogonal_retract(M):
    Q, R = torch.linalg.qr(M)
    sign = torch.sign(torch.diagonal(R))
    return Q * sign


def train_realignment(model, tok, layers, examples, H, orthogonal=False, bottleneck=None,
                       epochs=60, lr=0.01):
    """Trains either a full H x H realignment map Wa, or (if `bottleneck`
    is an int B < H) a rank-B bottleneck Wb1 (H->B) / Wb2 (B->H), by
    backpropagating the task loss through the FROZEN model's own
    continued forward pass. Only Wa (or Wb1/Wb2) is updated; the
    pretrained model's weights never change."""
    print("Pre-computing raw sender hidden states for all examples (one frozen pass each)...")
    raw_hiddens = [get_sender_hidden(model, tok, layers, p) for p, _, _ in examples]

    if bottleneck is not None:
        B = bottleneck
        Wb1 = torch.randn(H, B) / np.sqrt(H); Wb1.requires_grad_(True)
        Wb2 = torch.randn(B, H) / np.sqrt(max(B, 1)); Wb2.requires_grad_(True)
        params = [Wb1, Wb2]
    elif orthogonal:
        Q, _ = torch.linalg.qr(torch.randn(H, H))
        Wa = Q.clone(); Wa.requires_grad_(True)
        params = [Wa]
    else:
        Wa = (torch.randn(H, H) / np.sqrt(H)); Wa.requires_grad_(True)
        params = [Wa]

    opt = torch.optim.Adam(params, lr=lr)

    for ep in range(epochs):
        perm = rng.permutation(len(examples))
        total_loss = 0.0
        for idx in perm:
            prompt, target_id, _ = examples[idx]
            h_raw = raw_hiddens[idx]
            if bottleneck is not None:
                h_aligned = (h_raw @ Wb1) @ Wb2
            else:
                h_aligned = h_raw @ Wa
            logits = forward_with_patch(model, tok, layers, prompt, h_aligned)
            loss = F.cross_entropy(logits.unsqueeze(0), torch.tensor([target_id]))
            opt.zero_grad()
            loss.backward()
            opt.step()
            if orthogonal:
                with torch.no_grad():
                    Wa.copy_(orthogonal_retract(Wa))
            total_loss += loss.item()
        print(f"  epoch {ep+1}/{epochs}: avg loss = {total_loss/len(examples):.4f}")

    if bottleneck is not None:
        return dict(Wb1=Wb1.detach(), Wb2=Wb2.detach()), raw_hiddens
    return dict(Wa=Wa.detach()), raw_hiddens


def apply_realignment(h_raw, params):
    if "Wa" in params:
        return h_raw @ params["Wa"]
    return (h_raw @ params["Wb1"]) @ params["Wb2"]


def evaluate(model, tok, layers, final_norm, lm_head, examples, raw_hiddens, params,
             translator=None):
    n = len(examples)
    func_ok = raw_ok = nofix_ok = fix_ok = 0
    example_shown = False
    for i, (prompt, target_id, target_val) in enumerate(examples):
        h_raw = raw_hiddens[i]
        h_aligned = apply_realignment(h_raw, params)

        with torch.no_grad():
            logits_func = forward_with_patch(model, tok, layers, prompt, h_aligned)
        func_ok += int(torch.argmax(logits_func).item() == target_id)

        pred_raw, conf_raw = logit_lens_predict(h_raw, final_norm, lm_head)
        raw_ok += int(pred_raw == target_id)

        pred_nofix, conf_nofix = logit_lens_predict(h_aligned, final_norm, lm_head)
        nofix_ok += int(pred_nofix == target_id)

        if translator is not None:
            h_fixed = h_aligned @ translator
            pred_fix, conf_fix = logit_lens_predict(h_fixed, final_norm, lm_head)
            fix_ok += int(pred_fix == target_id)

        if not example_shown and prompt == "5 5 5 5 5=":
            print(f"\n  Example '{prompt}' (true answer: {target_val}):")
            print(f"    real logit lens on RAW hidden state:        "
                  f"'{tok.decode([pred_raw])}' ({conf_raw:.2f} conf)")
            print(f"    real logit lens on REALIGNED hidden state:  "
                  f"'{tok.decode([pred_nofix])}' ({conf_nofix:.2f} conf)")
            if translator is not None:
                print(f"    real logit lens on TRANSLATED hidden state: "
                      f"'{tok.decode([pred_fix])}' ({conf_fix:.2f} conf)")
            example_shown = True

    results = dict(func=func_ok / n, raw=raw_ok / n, nofix=nofix_ok / n)
    if translator is not None:
        results["fix"] = fix_ok / n
    return results


def train_linear_translator(H_aligned, H_raw, lam=1e-2):
    gram = H_aligned.T @ H_aligned + lam * torch.eye(H_aligned.shape[1])
    D = torch.linalg.solve(gram, H_aligned.T @ H_raw)
    return D


def collect_pair_tensors(examples, raw_hiddens, params):
    H_raw = torch.stack(raw_hiddens)
    H_aligned = torch.stack([apply_realignment(h, params) for h in raw_hiddens])
    return H_aligned, H_raw


def run_condition(name, model, tok, layers, final_norm, lm_head, examples, H,
                   orthogonal=False, bottleneck=None):
    print(f"\n{'='*70}\n{name}\n{'='*70}")
    params, raw_hiddens = train_realignment(model, tok, layers, examples, H,
                                             orthogonal=orthogonal, bottleneck=bottleneck)

    print("Collecting parallel data and training linear translator (no access to Wa)...")
    H_aligned, H_raw = collect_pair_tensors(examples, raw_hiddens, params)
    D = train_linear_translator(H_aligned, H_raw)

    results = evaluate(model, tok, layers, final_norm, lm_head, examples, raw_hiddens,
                        params, translator=D)

    print(f"\n(A) Functional success (activation-patched, trained realignment): {results['func']:.1%}")
    print(f"(B) Raw translatability (real logit lens on raw hidden state):     {results['raw']:.1%}")
    print(f"(B2) No-fix lens on realigned hidden state (the gap):              {results['nofix']:.1%}")
    print(f"(B3) Linear-translator fix:                                       {results['fix']:.1%}")
    gap_nofix = results['func'] - results['nofix']
    gap_fix = results['func'] - results['fix']
    print(f"\nTrust gap, no fix:        {gap_nofix:+.1%}")
    print(f"Trust gap, after translator: {gap_fix:+.1%}")
    return results


def run_bottleneck_sweep(model, tok, layers, final_norm, lm_head, examples, H, widths):
    print(f"\n{'='*70}\nBOTTLENECK SWEEP (real model hidden states)\n{'='*70}")
    print(f"{'B':>4} | {'func':>7} | {'raw':>7} | {'no-fix':>7} | {'lin-fix':>8} | {'gap(fix)':>9}")
    print("-" * 60)
    for B in widths:
        params, raw_hiddens = train_realignment(model, tok, layers, examples, H, bottleneck=B)
        H_aligned, H_raw = collect_pair_tensors(examples, raw_hiddens, params)
        D = train_linear_translator(H_aligned, H_raw)
        results = evaluate(model, tok, layers, final_norm, lm_head, examples, raw_hiddens,
                            params, translator=D)
        gap_fix = results['func'] - results['fix']
        print(f"{B:>4} | {results['func']:>6.1%} | {results['raw']:>6.1%} | "
              f"{results['nofix']:>6.1%} | {results['fix']:>7.1%} | {gap_fix:>+8.1%}")


if __name__ == "__main__":
    model, tok = load_model()
    layers, final_norm, lm_head = get_layers(model)
    H = model.config.hidden_size
    print(f"Hidden size H = {H}, patching at layer index {LAYER_INDEX} of {len(layers)}.")

    examples = build_dataset(tok)

    baseline_acc = baseline_unmodified_accuracy(model, tok, examples)
    print(f"\nBASELINE (no patching, model's own unmodified prediction): {baseline_acc:.1%}")
    print("If this is near 0%, the model itself cannot reliably do this digit-repeat task,")
    print("which caps every other number below -- that would call for an easier task,")
    print("not a different realignment/translator fix.\n")

    diagnose_raw_lens(model, tok, layers, final_norm, lm_head, examples, n=8)

    run_condition("CONDITION 1: Unconstrained realignment (real model)",
                  model, tok, layers, final_norm, lm_head, examples, H, orthogonal=False)

    run_condition("CONDITION 2: Orthogonal realignment (real model)",
                  model, tok, layers, final_norm, lm_head, examples, H, orthogonal=True)

    run_bottleneck_sweep(model, tok, layers, final_norm, lm_head, examples, H,
                         widths=[H, H // 2, H // 4, H // 8, 8, 2])

    print("\nDone. Compare these numbers to Experiments 1, 2, and 6 in the toy "
          "(numpy) study -- this is the same protocol on a real pretrained model's "
          "hidden states, using activation patching and the model's own real logit lens.")
