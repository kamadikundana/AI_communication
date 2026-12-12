"""
Experiment 6: where exactly does the translator fix stop working?

Experiments 1-5 showed a translator fully closes the trust gap whenever
the realignment is INVERTIBLE (linear-invertible in Exp. 4, nonlinear
but full-rank in Exp. 5). That raises the obvious next question: what
happens when the realignment is NOT invertible -- when it genuinely
destroys information by compressing the message through a bottleneck
narrower than the message itself?

This experiment forces a real, rank-limited information bottleneck: the
sender's H-dimensional vector is projected down to B dimensions (B <= H)
and then back up to H dimensions, via two linear maps:

    h_bottleneck = h_sender @ Wb1      (H -> B)
    h_aligned    = h_bottleneck @ Wb2  (B -> H)

When B < H, h_aligned @ (any matrix) can recover AT MOST a B-dimensional
subspace of the original H-dimensional information -- no translator,
however powerful, can do better than this, because the information
needed to distinguish directions outside that subspace was never passed
through the bottleneck in the first place. This is a hard, provable
limit, not an empirical question -- the empirical question is how
GRACEFULLY functional accuracy and lens accuracy degrade as B shrinks,
and whether the translator's performance degrades at the same rate as
raw functional performance, or diverges from it (which would indicate
the receiver is relying on something other than full reconstruction of
the sender's "meaning" to solve the task).

We sweep B over H, H-2, ..., down to 2, retraining the whole system
from scratch at each B, and track:
  (A) functional accuracy (receiver's real pipeline)
  (B2) lens accuracy with no fix (the raw gap)
  (B3) lens accuracy after a LINEAR translator trained on paired data
"""
import numpy as np

chars = list("0123456789+=")
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
V = len(chars)
H = 20
E = 12


def softmax(x):
    x = x - x.max()
    e = np.exp(x)
    return e / e.sum()


def encode_problem(d1, d2):
    return [stoi[c] for c in f"{d1}+{d2}="]


def run_once(B, seed, train_steps=20000, lens_steps=6000, n_pairs=3000, n_test=300):
    rng = np.random.default_rng(seed)

    def new_rnn():
        return dict(
            Wemb=rng.normal(0, 0.1, (V, E)),
            Wih=rng.normal(0, 0.1, (E, H)),
            Whh=rng.normal(0, 1.0 / np.sqrt(H), (H, H)),
            bh=np.zeros(H),
            Who=rng.normal(0, 1.0 / np.sqrt(H), (H, V)),
            bo=np.zeros(V),
        )

    sender = new_rnn()
    receiver = new_rnn()
    Wb1 = rng.normal(0, 1.0 / np.sqrt(H), (H, B))
    Wb2 = rng.normal(0, 1.0 / np.sqrt(max(B, 1)), (B, H))

    def sender_forward(idx_seq):
        h = np.zeros(H)
        cache = []
        for idx in idx_seq:
            x = sender["Wemb"][idx]
            h = np.tanh(x @ sender["Wih"] + h @ sender["Whh"] + sender["bh"])
            cache.append((x, h.copy()))
        return h, cache

    def bottleneck_forward(h_sender):
        h_bottle = h_sender @ Wb1
        h_aligned = h_bottle @ Wb2
        return h_aligned, h_bottle

    def train_step(lr=0.05):
        nonlocal Wb1, Wb2
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        idx_seq = encode_problem(d1, d2)
        h_sender, cache = sender_forward(idx_seq)
        h_aligned, h_bottle = bottleneck_forward(h_sender)
        logits = h_aligned @ receiver["Who"] + receiver["bo"]
        p = softmax(logits)
        loss = -np.log(p[target] + 1e-9)

        dlogits = p.copy(); dlogits[target] -= 1
        dWho_r = np.outer(h_aligned, dlogits)
        dbo_r = dlogits
        dh_aligned = dlogits @ receiver["Who"].T

        dWb2 = np.outer(h_bottle, dh_aligned)
        dh_bottle = dh_aligned @ Wb2.T
        dWb1 = np.outer(h_sender, dh_bottle)
        dh_sender = dh_bottle @ Wb1.T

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
                   (Wb1, dWb1), (Wb2, dWb2),
                   (sender["Wih"], dWih), (sender["Whh"], dWhh),
                   (sender["bh"], dbh), (sender["Wemb"], dWemb)]
        for p_, g_ in updates:
            np.clip(g_, -5, 5, out=g_)
            p_ -= lr * g_
        return loss

    recent = []
    for i in range(train_steps):
        l = train_step()
        if i >= train_steps - 500:
            recent.append(l)
    avg_final_loss = float(np.mean(recent))

    sender_Who = rng.normal(0, 1.0 / np.sqrt(H), (H, V)); sender_bo = np.zeros(V)
    for _ in range(lens_steps):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        h_sender, _ = sender_forward(encode_problem(d1, d2))
        logits = h_sender @ sender_Who + sender_bo
        p = softmax(logits)
        dlogits = p.copy(); dlogits[target] -= 1
        sender_Who -= 0.1 * np.outer(h_sender, dlogits)
        sender_bo -= 0.1 * dlogits

    H_aligned = np.zeros((n_pairs, H)); H_raw = np.zeros((n_pairs, H))
    for i in range(n_pairs):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        h_sender, _ = sender_forward(encode_problem(d1, d2))
        h_aligned, _ = bottleneck_forward(h_sender)
        H_raw[i] = h_sender
        H_aligned[i] = h_aligned

    # Closed-form ridge regression, not gradient descent: when B < H,
    # H_aligned is rank-deficient (at most B independent directions out
    # of H), which makes the least-squares problem ill-conditioned and
    # causes gradient descent to diverge (observed: numerical overflow).
    # The closed form with a ridge penalty is numerically stable and is
    # the textbook-correct solution to this same regression problem.
    lam = 1e-2
    gram = H_aligned.T @ H_aligned + lam * np.eye(H)
    D = np.linalg.solve(gram, H_aligned.T @ H_raw)

    func_ok = raw_ok = nofix_ok = fix_ok = zero_ok = 0
    for _ in range(n_test):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        h_sender, _ = sender_forward(encode_problem(d1, d2))
        h_aligned, _ = bottleneck_forward(h_sender)

        logits_recv = h_aligned @ receiver["Who"] + receiver["bo"]
        func_ok += int(np.argmax(logits_recv) == target)

        logits_raw = h_sender @ sender_Who + sender_bo
        raw_ok += int(np.argmax(logits_raw) == target)

        logits_nofix = h_aligned @ sender_Who + sender_bo
        nofix_ok += int(np.argmax(logits_nofix) == target)

        h_fix = h_aligned @ D
        logits_fix = h_fix @ sender_Who + sender_bo
        fix_ok += int(np.argmax(logits_fix) == target)

        zero_logits = np.zeros(H) @ receiver["Who"] + receiver["bo"]
        zero_ok += int(np.argmax(zero_logits) == target)

    return dict(func=func_ok / n_test, raw=raw_ok / n_test, nofix=nofix_ok / n_test,
                fix=fix_ok / n_test, zero=zero_ok / n_test, loss=avg_final_loss)


print(f"{'B':>4} | {'loss':>8} | {'func':>7} | {'raw':>7} | {'no-fix':>7} | {'lin-fix':>8} | {'gap(no-fix)':>12} | {'gap(fix)':>9}")
print("-" * 80)
for B in [20, 15, 10, 6, 4, 2]:
    results = [run_once(B, seed) for seed in range(3)]
    func = np.mean([r["func"] for r in results])
    raw = np.mean([r["raw"] for r in results])
    nofix = np.mean([r["nofix"] for r in results])
    fix = np.mean([r["fix"] for r in results])
    loss = np.mean([r["loss"] for r in results])
    gap_nofix = func - nofix
    gap_fix = func - fix
    print(f"{B:>4} | {loss:>8.4f} | {func:>6.1%} | {raw:>6.1%} | {nofix:>6.1%} | {fix:>7.1%} | {gap_nofix:>+11.1%} | {gap_fix:>+8.1%}")
