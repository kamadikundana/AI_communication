"""
Gap #2: does the trust gap survive when the realignment map is FORCED to be
orthogonal (information-preserving by construction), or does it only appear
because the unconstrained realignment map was allowed to throw information
away?

Background: the previous experiment (neuralese_trust_experiment.py) found a
~100% trust gap -- the receiver gets the right answer from the handed-off
vector, but the SENDER's own lens cannot read that same vector once it has
been passed through a learned linear "realignment" map Wa. That is
consistent with two very different explanations:

  (1) Wa is throwing away information the lens needs (lossy compression),
      in which case the illegibility is really an INFORMATION problem.
  (2) Wa is just rotating the vector into a different basis that the
      lens was never trained to read, with no information lost at all,
      in which case the illegibility is really a TRANSLATION problem --
      the information is still fully there, just not where the lens is
      looking.

An orthogonal matrix is a pure rotation/reflection: by definition it
preserves vector norms and all pairwise inner products, so NOTHING is
lost by applying it -- it is invertible by its own transpose. If the
trust gap still appears at full strength under a provably
information-preserving Wa, that rules out explanation (1) and supports
(2): legibility loss here is purely a basis/translation problem, not an
information problem. That is a sharper and more theoretically
interesting claim than the original experiment could support alone.

Implementation note: we cannot just gradient-step Wa and leave it
unconstrained (that was the original experiment). To keep it exactly
orthogonal at every step we use the standard trick for optimizing on the
orthogonal group: take a normal gradient step, then re-project back onto
the orthogonal group with a QR decomposition (Wa_new = Q from QR(Wa -
lr*grad), sign-corrected so each diagonal of the triangular factor R is
positive, which makes the projection unique and prevents Q from drifting
in and out of reflections). This is a lightweight version of Riemannian
/ Cayley-map optimization on O(n); it is not the fastest method but it
is simple, correct, and easy to verify.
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

# Start Wa as a genuine random orthogonal matrix (QR of a random Gaussian
# matrix), not identity-biased -- same spirit as the original experiment's
# "don't give legibility away for free at init" choice.
_Q, _R = np.linalg.qr(rng.normal(0, 1, (H, H)))
_Q *= np.sign(np.diag(_R))  # fix sign ambiguity in QR
Wa = _Q


def orthogonal_retract(M):
    """Project an arbitrary square matrix onto the nearest orthogonal matrix
    (polar/QR-based retraction used for gradient steps on O(n))."""
    Q, R = np.linalg.qr(M)
    Q = Q * np.sign(np.diag(R))
    return Q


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


def receiver_forward(h0):
    logits = h0 @ receiver["Who"] + receiver["bo"]
    return logits


def train_step(lr=0.1):
    global Wa
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    idx_seq = encode_problem(d1, d2)
    h_sender, cache = sender_forward(idx_seq)
    h_aligned = h_sender @ Wa
    logits = receiver_forward(h_aligned)
    p = softmax(logits)
    loss = -np.log(p[target] + 1e-9)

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

    # Wa gets a Riemannian-style step: ordinary gradient step, then
    # re-project back onto the orthogonal group so it NEVER leaves O(H).
    np.clip(dWa, -5, 5, out=dWa)
    Wa = orthogonal_retract(Wa - lr * dWa)
    return loss


train_steps = 20000
losses = []
for step in range(train_steps):
    loss = train_step(lr=0.05)
    losses.append(loss)

avg_final_loss = float(np.mean(losses[-500:]))

# Verify Wa really is orthogonal (sanity check on the retraction, not a
# trained property -- it's true by construction at every step).
orthogonality_error = float(np.max(np.abs(Wa @ Wa.T - np.eye(H))))

# Sender's own post-hoc "observer" lens, trained only on raw (pre-Wa) vectors.
sender_Who = rng.normal(0, 0.1, (H, V)); sender_bo = np.zeros(V)
for step in range(6000):
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    h_sender, _ = sender_forward(encode_problem(d1, d2))
    logits = h_sender @ sender_Who + sender_bo
    p = softmax(logits)
    dlogits = p.copy(); dlogits[target] -= 1
    sender_Who -= 0.1 * np.outer(h_sender, dlogits)
    sender_bo -= 0.1 * dlogits

n_test = 300
correct_functional = 0
correct_raw_lens = 0
correct_mismatch_lens = 0
zero_baseline_correct = 0

example_printed = False
for _ in range(n_test):
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    idx_seq = encode_problem(d1, d2)
    h_sender, _ = sender_forward(idx_seq)
    h_aligned = h_sender @ Wa

    logits_recv = receiver_forward(h_aligned)
    pred_functional = np.argmax(logits_recv)
    correct_functional += int(pred_functional == target)

    logits_raw_lens = h_sender @ sender_Who + sender_bo
    pred_raw = np.argmax(logits_raw_lens)
    correct_raw_lens += int(pred_raw == target)

    # Same frozen lens, applied to the (orthogonally) realigned vector --
    # the key test: information is PROVABLY all still there, so any drop
    # here is pure basis mismatch, not information loss.
    logits_mismatch = h_aligned @ sender_Who + sender_bo
    pred_mismatch = np.argmax(logits_mismatch)
    correct_mismatch_lens += int(pred_mismatch == target)

    zero_logits = np.zeros(H) @ receiver["Who"] + receiver["bo"]
    zero_baseline_correct += int(np.argmax(zero_logits) == target)

    if not example_printed and d1 == 2 and d2 == 3:
        print("=== EXAMPLE: problem '2+3=' (true answer: 5) ===")
        print(f"\nRaw handoff vector sender -> receiver ({H} numbers):")
        print(np.round(h_sender, 3))
        print(f"\nSender's own vocabulary lens on this RAW vector predicts: "
              f"'{itos[np.argmax(logits_raw_lens)]}' "
              f"(confidence {softmax(logits_raw_lens).max():.2f})")
        print(f"SAME lens on the ORTHOGONALLY realigned vector predicts: "
              f"'{itos[pred_mismatch]}' "
              f"(confidence {softmax(logits_mismatch).max():.2f})")
        print(f"Receiver's actual answer, using the realigned vector: "
              f"'{itos[pred_functional]}' "
              f"(confidence {softmax(logits_recv).max():.2f})")
        example_printed = True

print(f"\nTraining diagnostic: avg loss over last 500 steps = {avg_final_loss:.4f}")
print(f"Orthogonality check: max|Wa@Wa.T - I| = {orthogonality_error:.2e} "
      f"(should be ~1e-10, confirms Wa never left the orthogonal group)")

print("\n=== RESULTS OVER 300 UNSEEN PROBLEMS (Wa constrained orthogonal) ===")
print(f"(A) Functional success (receiver gets the right sum from the vector):     {correct_functional/n_test:.1%}")
print(f"(B) Raw translatability (sender's OWN lens reads the RAW vector right):   {correct_raw_lens/n_test:.1%}")
print(f"(B2) Same lens, on the ORTHOGONALLY realigned vector:                     {correct_mismatch_lens/n_test:.1%}")
print(f"    Necessity check -- zero vector instead of a real message:            {zero_baseline_correct/n_test:.1%}")
print(f"\nTrust gap, raw (A minus B):                  {(correct_functional - correct_raw_lens)/n_test:+.1%}")
print(f"Trust gap, after orthogonal realignment (A - B2): {(correct_functional - correct_mismatch_lens)/n_test:+.1%}")
