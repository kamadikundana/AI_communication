"""
Gap #1: does a trained TRANSLATOR actually close the trust gap?

This is the direct test of Andreas et al.'s 2017 "Translating Neuralese"
proposed fix, applied to the exact mechanism from Experiments 1-2: a
sender hands a receiver a hidden-state vector through a learned
realignment map Wa, and a third-party observer (the sender's own
vocabulary lens) cannot read the handed-off vector even though the
receiver functions perfectly on it.

The 2017 paper's proposed solution: train a TRANSLATOR that maps the
AI-to-AI message back into a human-legible form. We test that literally
here: after sender/receiver/Wa are trained and FROZEN, train a small
decoder D (never shown the true Wa, never told it's trying to invert
anything -- it only ever sees (h_aligned, h_sender) training PAIRS, i.e.
realistic translator training from parallel data, mirroring how a real
translator would have to be learned without privileged access to the
internal transform) to map the realigned vector back toward the sender's
original basis. Then re-run the SAME frozen lens from Experiments 1-2 on
D(h_aligned) and see whether legibility comes back.

We test this under BOTH conditions already established:
  (1) UNCONSTRAINED Wa (Experiment 1's setup) -- Wa is a generic learned
      linear map, invertible almost surely (a random square matrix is
      invertible with probability 1), so a linear decoder trained on
      enough paired data should in principle be able to recover it.
  (2) ORTHOGONAL Wa (Experiment 2's setup) -- Wa is a true rotation, so
      its exact inverse is simply its transpose; here the test is
      whether a decoder trained ONLY from paired data (not given Wa^T
      algebraically) can discover that structure on its own.

If the translator closes the gap in both cases, that validates the 2017
fix still works on this modern latent-handoff mechanism. If it only
partially closes the gap, or fails in one condition, that's a real limit
on the standard proposed mitigation worth reporting honestly.
"""
import numpy as np

rng = np.random.default_rng(1)

chars = list("0123456789+=")
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
V = len(chars)

H = 20
E = 12


def new_rnn():
    return dict(
        Wemb=rng.normal(0, 0.1, (V, E)),
        Wih=rng.normal(0, 0.1, (E, H)),
        Whh=rng.normal(0, 0.1, (H, H)),
        bh=np.zeros(H),
        Who=rng.normal(0, 0.1, (H, V)),
        bo=np.zeros(V),
    )


def softmax(x):
    x = x - x.max()
    e = np.exp(x)
    return e / e.sum()


def encode_problem(d1, d2):
    return [stoi[c] for c in f"{d1}+{d2}="]


def sender_forward(sender, idx_seq):
    h = np.zeros(H)
    cache = []
    for idx in idx_seq:
        x = sender["Wemb"][idx]
        h = np.tanh(x @ sender["Wih"] + h @ sender["Whh"] + sender["bh"])
        cache.append((x, h.copy()))
    return h, cache


def receiver_forward(receiver, h0):
    return h0 @ receiver["Who"] + receiver["bo"]


def orthogonal_retract(M):
    Q, R = np.linalg.qr(M)
    return Q * np.sign(np.diag(R))


def train_system(orthogonal, train_steps=20000, lr=0.05):
    """Train sender, receiver, and Wa jointly. If orthogonal=True, Wa is
    kept on the orthogonal group at every step (Experiment 2's method);
    otherwise Wa is a free linear map (Experiment 1's method)."""
    sender = new_rnn()
    receiver = new_rnn()
    if orthogonal:
        Q, R = np.linalg.qr(rng.normal(0, 1, (H, H)))
        Wa = Q * np.sign(np.diag(R))
    else:
        Wa = rng.normal(0, 0.2, (H, H))

    losses = []
    for step in range(train_steps):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        idx_seq = encode_problem(d1, d2)
        h_sender, cache = sender_forward(sender, idx_seq)
        h_aligned = h_sender @ Wa
        logits = receiver_forward(receiver, h_aligned)
        p = softmax(logits)
        losses.append(-np.log(p[target] + 1e-9))

        dlogits = p.copy(); dlogits[target] -= 1
        dWho_r = np.outer(h_aligned, dlogits)
        dbo_r = dlogits
        dh_aligned = dlogits @ receiver["Who"].T

        dWa = np.outer(h_sender, dh_aligned)
        dh_sender = dh_aligned @ Wa.T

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
                       (sender["Wih"], dWih), (sender["Whh"], dWhh),
                       (sender["bh"], dbh), (sender["Wemb"], dWemb)]:
            np.clip(g_, -5, 5, out=g_)
            p_ -= lr * g_

        np.clip(dWa, -5, 5, out=dWa)
        if orthogonal:
            Wa = orthogonal_retract(Wa - lr * dWa)
        else:
            Wa -= lr * dWa

    return sender, receiver, Wa, float(np.mean(losses[-500:]))


def train_observer_lens(sender, lens_steps=6000, lr=0.1):
    """Frozen-sender post-hoc lens, trained only on RAW (pre-Wa) vectors --
    the same 'observer' concept as Experiments 1-2."""
    Who = rng.normal(0, 0.1, (H, V)); bo = np.zeros(V)
    for _ in range(lens_steps):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        h_sender, _ = sender_forward(sender, encode_problem(d1, d2))
        logits = h_sender @ Who + bo
        p = softmax(logits)
        dlogits = p.copy(); dlogits[target] -= 1
        Who -= lr * np.outer(h_sender, dlogits)
        bo -= lr * dlogits
    return Who, bo


def collect_pairs(sender, Wa, n):
    """Parallel training data for the translator: (h_aligned, h_sender)
    pairs. This is the realistic setup -- the translator only ever sees
    matched examples, never the algebraic form of Wa itself."""
    H_aligned = np.zeros((n, H)); H_raw = np.zeros((n, H))
    for i in range(n):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        h_sender, _ = sender_forward(sender, encode_problem(d1, d2))
        H_raw[i] = h_sender
        H_aligned[i] = h_sender @ Wa
    return H_aligned, H_raw


def train_translator(H_aligned, H_raw, epochs=4000, lr=0.05):
    """Linear translator D: h_aligned -> predicted h_sender, trained by
    ordinary least squares via gradient descent (ridge-regularized)."""
    n = H_aligned.shape[0]
    D = rng.normal(0, 0.1, (H, H))
    lam = 1e-3
    for _ in range(epochs):
        pred = H_aligned @ D
        err = pred - H_raw
        grad = (H_aligned.T @ err) / n + lam * D
        D -= lr * grad
    return D


def evaluate(sender, receiver, Wa, Who, bo, D, n_test=300):
    correct_functional = correct_raw = correct_no_translator = correct_translated = 0
    zero_baseline = 0
    example_printed = False
    for _ in range(n_test):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        idx_seq = encode_problem(d1, d2)
        h_sender, _ = sender_forward(sender, idx_seq)
        h_aligned = h_sender @ Wa

        logits_recv = receiver_forward(receiver, h_aligned)
        pred_functional = np.argmax(logits_recv)
        correct_functional += int(pred_functional == target)

        logits_raw = h_sender @ Who + bo
        correct_raw += int(np.argmax(logits_raw) == target)

        logits_no_translator = h_aligned @ Who + bo
        correct_no_translator += int(np.argmax(logits_no_translator) == target)

        h_translated = h_aligned @ D
        logits_translated = h_translated @ Who + bo
        pred_translated = np.argmax(logits_translated)
        correct_translated += int(pred_translated == target)

        zero_logits = np.zeros(H) @ receiver["Who"] + receiver["bo"]
        zero_baseline += int(np.argmax(zero_logits) == target)

        if not example_printed and d1 == 2 and d2 == 3:
            print("  Example '2+3=' (true answer 5):")
            print(f"    lens on raw vector:                '{itos[np.argmax(logits_raw)]}'"
                  f" ({softmax(logits_raw).max():.2f} conf)")
            print(f"    lens on realigned vector (no fix): '{itos[np.argmax(logits_no_translator)]}'"
                  f" ({softmax(logits_no_translator).max():.2f} conf)")
            print(f"    lens on TRANSLATED vector:          '{itos[pred_translated]}'"
                  f" ({softmax(logits_translated).max():.2f} conf)")
            example_printed = True

    n = n_test
    return dict(
        functional=correct_functional / n,
        raw=correct_raw / n,
        no_translator=correct_no_translator / n,
        translated=correct_translated / n,
        zero_baseline=zero_baseline / n,
    )


def run_condition(name, orthogonal):
    print(f"\n{'='*70}\nCONDITION: {name}\n{'='*70}")
    sender, receiver, Wa, avg_loss = train_system(orthogonal=orthogonal)
    print(f"Training converged: avg loss (last 500 steps) = {avg_loss:.4f}")
    if orthogonal:
        err = float(np.max(np.abs(Wa @ Wa.T - np.eye(H))))
        print(f"Orthogonality check: max|WaWa^T - I| = {err:.2e}")

    Who, bo = train_observer_lens(sender)

    # Parallel data for the translator: 2000 training pairs, held out from
    # the 300-problem test set by construction (fresh random draws each time).
    H_aligned, H_raw = collect_pairs(sender, Wa, n=2000)
    D = train_translator(H_aligned, H_raw)

    # How well does the translator reconstruct the sender's raw vector?
    recon_error = float(np.mean(np.sum((H_aligned @ D - H_raw) ** 2, axis=1)))
    raw_norm = float(np.mean(np.sum(H_raw ** 2, axis=1)))
    print(f"Translator reconstruction: mean squared error = {recon_error:.4f} "
          f"(vs. mean ||h_sender||^2 = {raw_norm:.4f})")

    results = evaluate(sender, receiver, Wa, Who, bo, D)
    print(f"\n(A) Functional success (receiver, real pipeline):          {results['functional']:.1%}")
    print(f"(B) Raw translatability (lens on raw vector):               {results['raw']:.1%}")
    print(f"(B2) Lens on realigned vector, NO translator (the gap):     {results['no_translator']:.1%}")
    print(f"(B3) Lens on TRANSLATED vector (D applied first):           {results['translated']:.1%}")
    print(f"    Necessity baseline (zero vector):                      {results['zero_baseline']:.1%}")
    gap_before = results['functional'] - results['no_translator']
    gap_after = results['functional'] - results['translated']
    print(f"\nTrust gap BEFORE translator: {gap_before:+.1%}")
    print(f"Trust gap AFTER translator:  {gap_after:+.1%}")
    closed_pct = (1 - gap_after / gap_before) * 100 if gap_before > 0 else float('nan')
    print(f"Gap closed by translator: {closed_pct:.1f}%")
    return results


if __name__ == "__main__":
    unconstrained = run_condition("UNCONSTRAINED Wa (Experiment 1 setup)", orthogonal=False)
    orthogonal = run_condition("ORTHOGONAL Wa (Experiment 2 setup)", orthogonal=True)

    print(f"\n{'='*70}\nSUMMARY\n{'='*70}")
    for name, r in [("Unconstrained Wa", unconstrained), ("Orthogonal Wa", orthogonal)]:
        gap_before = r['functional'] - r['no_translator']
        gap_after = r['functional'] - r['translated']
        print(f"{name:20s}: gap before = {gap_before:+.1%}, gap after translator = {gap_after:+.1%}")
