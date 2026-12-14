"""
Experiment 8: does Moschella et al.'s (2023, ICLR oral) REAL zero-shot
"relative representations" method close the Stitchability-Legibility
Gap, without any training at all?

Background: Experiments 1-6 fixed the gap with a TRAINED translator
(Experiment 4), which is the same family of technique as model stitching
(Lenc & Vedaldi 2015; Bansal et al. 2021) -- a learned linear map
connecting two representation spaces. Moschella et al. go further: they
show you don't need to train anything if you represent each vector not
by its raw coordinates, but by its SIMILARITY to a fixed set of "anchor"
points, computed the same way on both sides of the handoff. If the
transformation connecting the two spaces is an ISOMETRY (preserves
angles/lengths -- exactly what an orthogonal matrix is), then cosine
similarity to the SAME anchors, measured in either basis, is
mathematically IDENTICAL regardless of the specific (unknown) rotation.
This lets a classifier trained once, on one side, read the other side's
vectors with ZERO additional training -- "zero-shot" stitching.

This experiment tests that claim directly against our own trust-gap
setup, under the three realignment conditions already established:

  (1) ORTHOGONAL realignment -- cosine similarity should be EXACTLY
      preserved (up to floating-point error), so a lens trained on
      RELATIVE representations of the raw vectors should transfer with
      ZERO gap, with NO training step at all. This is close to a
      mathematical certainty, included as a sanity check that our
      implementation is correct.
  (2) UNCONSTRAINED linear realignment -- NOT an isometry in general, so
      relative representations are not exactly preserved. The open
      empirical question: how much of the gap does the zero-shot method
      still close anyway, compared to the ~100% a TRAINED translator
      achieves (Experiment 4)?
  (3) LOSSY BOTTLENECK realignment -- relative representations cannot
      recover information that was never passed through the bottleneck,
      same hard limit as Experiment 6. The question: does the zero-shot
      method degrade at the same rate as the trained translator, or
      differently?

This is the single most direct comparison against the closest published
competing method, and it is the test a sharp reviewer would ask for
first.
"""
import numpy as np

rng = np.random.default_rng(1)

chars = list("0123456789+=")
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
V = len(chars)
H = 20
E = 12
N_ANCHORS = 24  # number of fixed anchor points for the relative representation


def new_rnn():
    return dict(
        Wemb=rng.normal(0, 0.1, (V, E)),
        Wih=rng.normal(0, 0.1, (E, H)),
        Whh=rng.normal(0, 1.0 / np.sqrt(H), (H, H)),
        bh=np.zeros(H),
        Who=rng.normal(0, 1.0 / np.sqrt(H), (H, V)),
        bo=np.zeros(V),
    )


def softmax(x):
    x = x - x.max()
    e = np.exp(x)
    return e / e.sum()


def encode_problem(d1, d2):
    return [stoi[c] for c in f"{d1}+{d2}="]


# IMPORTANT (fixed after a first run revealed a leakage bug): the problem
# space must be large enough that the anchor set and the evaluation set
# can be strictly disjoint. An earlier version used only 25 total (d1,d2)
# pairs with 24 of them as anchors, so "random" test draws almost always
# coincided EXACTLY with an anchor -- turning the "zero-shot generalization"
# test into near-exact nearest-neighbor lookup, which trivially scores
# 100% regardless of whether the method actually generalizes. Expanded to
# digits 0-9 with d1+d2 <= 9 (55 pairs, same range used in the real-model
# script) and anchors/evaluation data are now drawn from disjoint pools.
FULL_PAIRS = [(d1, d2) for d1 in range(10) for d2 in range(10) if d1 + d2 <= 9]


def sample_pair(pool):
    return pool[rng.integers(0, len(pool))]


def sender_forward(sender, idx_seq):
    h = np.zeros(H)
    cache = []
    for idx in idx_seq:
        x = sender["Wemb"][idx]
        h = np.tanh(x @ sender["Wih"] + h @ sender["Whh"] + sender["bh"])
        cache.append((x, h.copy()))
    return h, cache


def orthogonal_retract(M):
    Q, R = np.linalg.qr(M)
    return Q * np.sign(np.diag(R))


def train_system(mode, bottleneck_B=None, train_steps=20000, lr=0.05):
    """mode in {'unconstrained', 'orthogonal', 'bottleneck'}."""
    sender = new_rnn()
    receiver = new_rnn()
    if mode == "orthogonal":
        Q, R = np.linalg.qr(rng.normal(0, 1, (H, H)))
        Wa = Q * np.sign(np.diag(R))
    elif mode == "bottleneck":
        B = bottleneck_B
        Wb1 = rng.normal(0, 1.0 / np.sqrt(H), (H, B))
        Wb2 = rng.normal(0, 1.0 / np.sqrt(max(B, 1)), (B, H))
    else:
        Wa = rng.normal(0, 1.0 / np.sqrt(H), (H, H))

    losses = []
    for step in range(train_steps):
        d1, d2 = sample_pair(FULL_PAIRS)
        target = d1 + d2
        idx_seq = encode_problem(d1, d2)
        h_sender, cache = sender_forward(sender, idx_seq)
        if mode == "bottleneck":
            h_bottle = h_sender @ Wb1
            h_aligned = h_bottle @ Wb2
        else:
            h_aligned = h_sender @ Wa
        logits = h_aligned @ receiver["Who"] + receiver["bo"]
        p = softmax(logits)
        losses.append(-np.log(p[target] + 1e-9))

        dlogits = p.copy(); dlogits[target] -= 1
        dWho_r = np.outer(h_aligned, dlogits)
        dbo_r = dlogits
        dh_aligned = dlogits @ receiver["Who"].T

        if mode == "bottleneck":
            dWb2 = np.outer(h_bottle, dh_aligned)
            dh_bottle = dh_aligned @ Wb2.T
            dWb1 = np.outer(h_sender, dh_bottle)
            dh_sender = dh_bottle @ Wb1.T
        else:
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

        updates = [(receiver["Who"], dWho_r), (receiver["bo"], dbo_r),
                   (sender["Wih"], dWih), (sender["Whh"], dWhh),
                   (sender["bh"], dbh), (sender["Wemb"], dWemb)]
        if mode == "bottleneck":
            updates += [(Wb1, dWb1), (Wb2, dWb2)]
        else:
            updates += [(Wa, dWa)]
        for p_, g_ in updates:
            np.clip(g_, -5, 5, out=g_)
            p_ -= lr * g_
        if mode == "orthogonal":
            Wa = orthogonal_retract(Wa)

    avg_final_loss = float(np.mean(losses[-500:]))
    if mode == "bottleneck":
        return sender, receiver, dict(Wb1=Wb1, Wb2=Wb2), avg_final_loss
    return sender, receiver, dict(Wa=Wa), avg_final_loss


def apply_realignment(h_sender, mode, params):
    if mode == "bottleneck":
        return (h_sender @ params["Wb1"]) @ params["Wb2"]
    return h_sender @ params["Wa"]


def cosine_sim_matrix(H_vecs, anchors):
    """Row-normalized cosine similarity between each row of H_vecs and
    each anchor row. Returns (n, n_anchors)."""
    Hn = H_vecs / (np.linalg.norm(H_vecs, axis=1, keepdims=True) + 1e-9)
    An = anchors / (np.linalg.norm(anchors, axis=1, keepdims=True) + 1e-9)
    return Hn @ An.T


def train_relative_lens(rel_reps, targets, n_classes=10, epochs=4000, lr=0.1):
    """A simple linear softmax classifier on top of RELATIVE (anchor
    similarity) coordinates -- the zero-shot method's only trained
    component, and critically, it is trained ONLY on the RAW side."""
    n, d = rel_reps.shape
    W = rng.normal(0, 0.1, (d, n_classes))
    b = np.zeros(n_classes)
    for _ in range(epochs):
        i = rng.integers(0, n)
        logits = rel_reps[i] @ W + b
        p = softmax(logits)
        dlogits = p.copy(); dlogits[targets[i]] -= 1
        W -= lr * np.outer(rel_reps[i], dlogits)
        b -= lr * dlogits
    return W, b


def run_condition(name, mode, bottleneck_B=None, train_steps=20000, lr=0.05):
    print(f"\n{'='*70}\n{name}\n{'='*70}")
    sender, receiver, params, avg_loss = train_system(
        mode, bottleneck_B=bottleneck_B, train_steps=train_steps, lr=lr)
    print(f"Training converged: avg loss (last 500 steps) = {avg_loss:.4f}")
    if avg_loss > 0.1:
        print("  WARNING: loss did not converge near zero -- functional success below "
              "is likely capped by undertraining, not by anything about legibility. "
              "Treat these numbers as provisional.")

    # Fixed anchor set, drawn from a 55-pair universe and held STRICTLY
    # disjoint from every pool used below for training the relative-rep
    # lens or for evaluation -- this disjointness is the fix for the
    # leakage bug described above.
    shuffled = list(FULL_PAIRS)
    rng.shuffle(shuffled)
    anchor_pairs = shuffled[:N_ANCHORS]
    anchor_set = set(anchor_pairs)
    non_anchor_pairs = [p for p in FULL_PAIRS if p not in anchor_set]
    print(f"  anchors: {len(anchor_pairs)} pairs, held-out eval pool: "
          f"{len(non_anchor_pairs)} pairs (strictly disjoint from anchors)")

    anchors_raw = np.array([sender_forward(sender, encode_problem(d1, d2))[0]
                             for d1, d2 in anchor_pairs])
    anchors_aligned = np.array([apply_realignment(h, mode, params) for h in anchors_raw])

    # Training data for the relative-representation lens: ONLY ever sees
    # RAW vectors and their relative coordinates w.r.t. the RAW anchors,
    # drawn from the non-anchor pool so no training example is an anchor.
    n_train = 2000
    train_raw = np.zeros((n_train, H))
    train_targets = np.zeros(n_train, dtype=int)
    for i in range(n_train):
        d1, d2 = sample_pair(non_anchor_pairs)
        train_raw[i] = sender_forward(sender, encode_problem(d1, d2))[0]
        train_targets[i] = d1 + d2
    rel_train = cosine_sim_matrix(train_raw, anchors_raw)
    W, b = train_relative_lens(rel_train, train_targets)

    # Also train the (Experiment 4-style) TRAINED linear translator for
    # direct comparison -- same system, same anchors not needed, just
    # paired (aligned, raw) data. Also drawn from the non-anchor pool so
    # both fixes are evaluated under the exact same held-out condition.
    pair_raw = np.zeros((n_train, H)); pair_aligned = np.zeros((n_train, H))
    for i in range(n_train):
        d1, d2 = sample_pair(non_anchor_pairs)
        h = sender_forward(sender, encode_problem(d1, d2))[0]
        pair_raw[i] = h
        pair_aligned[i] = apply_realignment(h, mode, params)
    lam = 1e-2
    gram = pair_aligned.T @ pair_aligned + lam * np.eye(H)
    D = np.linalg.solve(gram, pair_aligned.T @ pair_raw)

    # Frozen "sender's own lens" trained on raw vectors (same role as in
    # Experiments 1-6), used to score both the trained-translator fix and
    # as the receiver's own classification head for raw/no-fix baselines.
    sender_Who = rng.normal(0, 1.0 / np.sqrt(H), (H, V)); sender_bo = np.zeros(V)
    for _ in range(6000):
        d1, d2 = sample_pair(non_anchor_pairs)
        target = d1 + d2
        h = sender_forward(sender, encode_problem(d1, d2))[0]
        logits = h @ sender_Who + sender_bo
        p = softmax(logits)
        dlogits = p.copy(); dlogits[target] -= 1
        sender_Who -= 0.1 * np.outer(h, dlogits)
        sender_bo -= 0.1 * dlogits

    n_test = 300
    func_ok = nofix_ok = rel_zero_shot_ok = translator_ok = 0
    for _ in range(n_test):
        d1, d2 = sample_pair(non_anchor_pairs)  # held out from anchors
        target = d1 + d2
        h_sender = sender_forward(sender, encode_problem(d1, d2))[0]
        h_aligned = apply_realignment(h_sender, mode, params)

        logits_func = h_aligned @ receiver["Who"] + receiver["bo"]
        func_ok += int(np.argmax(logits_func) == target)

        logits_nofix = h_aligned @ sender_Who + sender_bo
        nofix_ok += int(np.argmax(logits_nofix) == target)

        # Zero-shot relative-representation prediction: compute the ALIGNED
        # vector's similarity to the ALIGNED anchors (what the receiver
        # naturally has access to -- no training, no access to Wa/Wb),
        # then apply the classifier trained ONLY on the raw side.
        rel_query = cosine_sim_matrix(h_aligned[None, :], anchors_aligned)[0]
        logits_rel = rel_query @ W + b
        rel_zero_shot_ok += int(np.argmax(logits_rel) == target)

        h_fixed = h_aligned @ D
        logits_translator = h_fixed @ sender_Who + sender_bo
        translator_ok += int(np.argmax(logits_translator) == target)

    n = n_test
    print(f"(A) Functional success:                          {func_ok/n:.1%}")
    print(f"(B2) No-fix lens (the gap):                       {nofix_ok/n:.1%}")
    print(f"(C) ZERO-SHOT relative-representation fix:        {rel_zero_shot_ok/n:.1%}")
    print(f"(D) TRAINED linear translator fix (Experiment 4): {translator_ok/n:.1%}")
    gap_nofix = func_ok/n - nofix_ok/n
    gap_relative = func_ok/n - rel_zero_shot_ok/n
    gap_translator = func_ok/n - translator_ok/n
    print(f"\nGap, no fix:                   {gap_nofix:+.1%}")
    print(f"Gap, zero-shot relative reps: {gap_relative:+.1%}  <-- no training at all")
    print(f"Gap, trained translator:      {gap_translator:+.1%}")


if __name__ == "__main__":
    run_condition("CONDITION 1: Orthogonal realignment (sanity check -- should be ~perfect zero-shot)",
                  "orthogonal")
    # Larger problem space (55 pairs, 10 classes) needs more steps / a
    # lower learning rate to converge than the original 25-pair task --
    # the first run at the original 20000/0.05 settings left functional
    # success at only 57-69% instead of ~100%, an undertraining confound.
    run_condition("CONDITION 2: Unconstrained linear realignment", "unconstrained",
                  train_steps=50000, lr=0.03)
    run_condition("CONDITION 3: Lossy bottleneck (B=6 of H=20)", "bottleneck", bottleneck_B=6,
                  train_steps=50000, lr=0.03)
