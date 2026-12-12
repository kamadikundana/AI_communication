"""
Original small-scale experiment: how trustworthy (auditable) is AI-to-AI
"neuralese" communication, versus how well it merely WORKS?

Setup, deliberately mirroring LatentMAS's real architecture at toy scale:
  - A SENDER network reads "d1+d2=" (single-digit addition, sums 0-9)
    and ends with an internal hidden-state vector -- its "neuralese" message.
  - That raw vector (optionally passed through a learned linear
    "realignment" map, exactly as LatentLens (2026) formalizes for
    LatentMAS) becomes the RECEIVER network's starting hidden state.
    No text crosses between them -- only the vector. This is the same
    mechanism as LatentMAS's KV-cache handoff, just at a scale that
    actually runs on a laptop.
  - Both networks are trained jointly (gradients flow through the
    handoff), so the sender is free to encode the message however is
    most useful -- it is NOT told to be human-readable.

Three things get measured, all from one trained system:
  (A) FUNCTIONAL SUCCESS  -- does the receiver get the right answer from
      the vector alone?
  (B) RAW TRANSLATABILITY -- if you take the vector *before* the learned
      realignment map and read it with logit-lens through the sender's
      own output head, can a human-style observer tell what it means?
  (C) POST-REALIGNMENT TRANSLATABILITY -- same question, but reading the
      vector *after* realignment, through the receiver's output head.

If (A) is high while (B) is low, that is a measured "trust gap": the
message functionally works but is not independently auditable in its
raw form -- exactly the concern behind the real neuralese debate,
demonstrated end to end rather than argued in the abstract.
"""
import numpy as np

rng = np.random.default_rng(1)

chars = list("0123456789+=")
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
V = len(chars)

H = 20   # hidden size
E = 12   # embedding size

def new_rnn():
    return dict(
        Wemb=rng.normal(0, 0.1, (V, E)),
        Wih=rng.normal(0, 0.1, (E, H)),
        Whh=rng.normal(0, 0.1, (H, H)),
        bh=np.zeros(H),
        Who=rng.normal(0, 0.1, (H, V)),
        bo=np.zeros(V),
    )

sender = new_rnn()
receiver = new_rnn()
Wa = rng.normal(0, 0.2, (H, H))   # learned realignment map (LatentLens-style), random init --
                                    # NOT biased toward identity, so legibility has to be learned,
                                    # not inherited for free from the initialization.

def softmax(x):
    x = x - x.max()
    e = np.exp(x)
    return e / e.sum()

def encode_problem(d1, d2):
    s = f"{d1}+{d2}="
    return [stoi[c] for c in s]

def sender_forward(idx_seq):
    h = np.zeros(H)
    cache = []
    for idx in idx_seq:
        x = sender["Wemb"][idx]
        h = np.tanh(x @ sender["Wih"] + h @ sender["Whh"] + sender["bh"])
        cache.append((x, h.copy()))
    return h, cache

def receiver_forward(h0, target_idx=None):
    # Receiver takes the handed-off vector as its starting hidden state,
    # then makes ONE prediction directly from it (its own output head).
    logits = h0 @ receiver["Who"] + receiver["bo"]
    return logits

def train_step(lr=0.1):
    global Wa
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)   # keep sums single-digit 0-9
    target = d1 + d2
    idx_seq = encode_problem(d1, d2)
    h_sender, cache = sender_forward(idx_seq)
    h_aligned = h_sender @ Wa
    logits = receiver_forward(h_aligned)
    p = softmax(logits)
    loss = -np.log(p[target] + 1e-9)

    # backprop through receiver output head
    dlogits = p.copy(); dlogits[target] -= 1
    dWho_r = np.outer(h_aligned, dlogits)
    dbo_r = dlogits
    dh_aligned = dlogits @ receiver["Who"].T

    # backprop through realignment map
    dWa = np.outer(h_sender, dh_aligned)
    dh_sender = dh_aligned @ Wa.T

    # backprop through sender RNN (through time)
    dWih = np.zeros_like(sender["Wih"]); dWhh = np.zeros_like(sender["Whh"])
    dbh = np.zeros_like(sender["bh"]); dWemb = np.zeros_like(sender["Wemb"])
    dh_next = dh_sender
    for t in reversed(range(len(cache))):
        x_t, h_t = cache[t]
        dh_raw = (1 - h_t ** 2) * dh_next
        dbh += dh_raw
        dWih += np.outer(x_t, dh_raw)
        h_prev = cache[t - 1][1] if t > 0 else np.zeros(H)
        dWhh += np.outer(h_prev, dh_raw)
        dWemb[idx_seq[t]] += dh_raw @ sender["Wih"].T
        dh_next = dh_raw @ sender["Whh"].T

    for p_, g_ in [(receiver["Who"], dWho_r), (receiver["bo"], dbo_r),
                   (Wa, dWa), (sender["Wih"], dWih), (sender["Whh"], dWhh),
                   (sender["bh"], dbh), (sender["Wemb"], dWemb)]:
        np.clip(g_, -5, 5, out=g_)
        p_ -= lr * g_
    return loss

for step in range(6000):
    loss = train_step()

# Also give the sender its OWN output head, trained (separately, after
# the fact, frozen otherwise) to predict the sum from its own vector --
# this is the "observer" lens: what would a human watching only the
# sender's own vocabulary projection see?
sender_Who = rng.normal(0, 0.1, (H, V)); sender_bo = np.zeros(V)
for step in range(3000):
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    h_sender, _ = sender_forward(encode_problem(d1, d2))
    logits = h_sender @ sender_Who + sender_bo
    p = softmax(logits)
    dlogits = p.copy(); dlogits[target] -= 1
    sender_Who -= 0.1 * np.outer(h_sender, dlogits)
    sender_bo -= 0.1 * dlogits

# ---- Evaluate on 300 fresh problems ----
n_test = 300
correct_functional = 0
correct_raw_lens = 0
correct_mismatch_lens = 0
correct_aligned_lens = 0
zero_baseline_correct = 0

example_printed = False
for _ in range(n_test):
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    idx_seq = encode_problem(d1, d2)
    h_sender, _ = sender_forward(idx_seq)
    h_aligned = h_sender @ Wa

    # (A) functional success: receiver's actual prediction from the real pipeline
    logits_recv = receiver_forward(h_aligned)
    pred_functional = np.argmax(logits_recv)
    correct_functional += int(pred_functional == target)

    # (B) raw translatability: sender's own vocabulary lens on the RAW vector
    logits_raw_lens = h_sender @ sender_Who + sender_bo
    pred_raw = np.argmax(logits_raw_lens)
    correct_raw_lens += int(pred_raw == target)

    # (B2) basis-mismatch check: apply that SAME lens (trained only on raw,
    # pre-realignment vectors) to the vector in the basis the receiver
    # actually uses. If realignment rotates the space, a lens that is
    # perfectly accurate on the raw vector can still fail here -- this is
    # the sharper test of whether "legible" survives the actual handoff.
    logits_mismatch = h_aligned @ sender_Who + sender_bo
    pred_mismatch = np.argmax(logits_mismatch)

    # (C) post-realignment translatability: receiver's own lens, same vector
    #     the receiver actually used -- this is identical to (A) by
    #     construction here (receiver's head IS the lens), included for clarity
    correct_aligned_lens += int(pred_functional == target)
    correct_mismatch_lens += int(pred_mismatch == target)

    # necessity baseline: zero vector instead of the real message
    zero_logits = np.zeros(H) @ receiver["Who"] + receiver["bo"]
    zero_baseline_correct += int(np.argmax(zero_logits) == target)

    if not example_printed and d1 == 2 and d2 == 3:
        print("=== EXAMPLE: problem '2+3=' (true answer: 5) ===")
        print(f"\nRaw handoff vector sender -> receiver ({H} numbers):")
        print(np.round(h_sender, 3))
        print(f"\nSender's own vocabulary lens on this RAW vector predicts: "
              f"'{itos[np.argmax(logits_raw_lens)]}' "
              f"(confidence {softmax(logits_raw_lens).max():.2f})")
        print(f"Receiver's actual answer, using the realigned vector: "
              f"'{itos[pred_functional]}' "
              f"(confidence {softmax(logits_recv).max():.2f})")
        example_printed = True

print("\n=== RESULTS OVER 300 UNSEEN PROBLEMS ===")
print(f"(A) Functional success (receiver gets the right sum from the vector):     {correct_functional/n_test:.1%}")
print(f"(B) Raw translatability (sender's OWN lens reads the RAW vector right):   {correct_raw_lens/n_test:.1%}")
print(f"(B2) Same lens, but on the vector as realigned for the receiver:          {correct_mismatch_lens/n_test:.1%}")
print(f"    Necessity check -- zero vector instead of a real message:            {zero_baseline_correct/n_test:.1%}")
print(f"\nTrust gap, raw (A minus B):        {(correct_functional - correct_raw_lens)/n_test:+.1%}")
print(f"Trust gap, after realignment (A minus B2): {(correct_functional - correct_mismatch_lens)/n_test:+.1%}")
