"""
Does the "trust gap" (functional success vs. post-realignment legibility)
shrink, grow, or stay constant as hidden-vector size scales up?

Same architecture as neuralese_trust_experiment.py, wrapped in a function
and run across hidden sizes H = 10, 20, 40, 80, 160, 320, each averaged
over 3 random seeds for stability.

FIX (this version): the first run of this sweep failed to train at
H=160 and H=320 (loss stuck at 3.8-5.5, near-random accuracy). Cause:
every weight matrix with a fan-in of H (Whh, Who, Wa) was initialized
with a FIXED std of 0.1-0.2 regardless of H. A matrix-vector product
h @ W sums H terms, so its output variance grows linearly with H when
each weight has fixed variance -- at H=320 the tanh units were being
driven deep into saturation at init, killing gradients before training
could even start. Standard fix (Xavier/Glorot-style): scale each such
matrix's init std by 1/sqrt(fan_in), which keeps pre-activation variance
roughly constant regardless of H. Wemb and Wih keep a fixed fan-in (V
and E, both constant across this sweep) so they are left unchanged.
"""
import numpy as np

chars = list("0123456789+=")
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
V = len(chars)
E = 12

def softmax(x):
    x = x - x.max()
    e = np.exp(x)
    return e / e.sum()

def encode_problem(d1, d2):
    return [stoi[c] for c in f"{d1}+{d2}="]

def run_once(H, seed, train_steps=20000, lens_steps=6000, n_test=300, lr=0.05):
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
    Wa = rng.normal(0, 1.0 / np.sqrt(H), (H, H))

    def sender_forward(idx_seq):
        h = np.zeros(H)
        cache = []
        for idx in idx_seq:
            x = sender["Wemb"][idx]
            h = np.tanh(x @ sender["Wih"] + h @ sender["Whh"] + sender["bh"])
            cache.append((x, h.copy()))
        return h, cache

    def train_step(lr=lr):
        nonlocal Wa
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        idx_seq = encode_problem(d1, d2)
        h_sender, cache = sender_forward(idx_seq)
        h_aligned = h_sender @ Wa
        logits = h_aligned @ receiver["Who"] + receiver["bo"]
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
                       (Wa, dWa), (sender["Wih"], dWih), (sender["Whh"], dWhh),
                       (sender["bh"], dbh), (sender["Wemb"], dWemb)]:
            np.clip(g_, -5, 5, out=g_)
            p_ -= lr * g_
        return loss

    recent_losses = []
    for i in range(train_steps):
        l = train_step()
        if i >= train_steps - 500:
            recent_losses.append(l)
    avg_final_loss = np.mean(recent_losses)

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

    func_ok = raw_ok = mismatch_ok = zero_ok = 0
    for _ in range(n_test):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        h_sender, _ = sender_forward(encode_problem(d1, d2))
        h_aligned = h_sender @ Wa

        logits_recv = h_aligned @ receiver["Who"] + receiver["bo"]
        func_ok += int(np.argmax(logits_recv) == target)

        logits_raw = h_sender @ sender_Who + sender_bo
        raw_ok += int(np.argmax(logits_raw) == target)

        logits_mismatch = h_aligned @ sender_Who + sender_bo
        mismatch_ok += int(np.argmax(logits_mismatch) == target)

        zero_logits = np.zeros(H) @ receiver["Who"] + receiver["bo"]
        zero_ok += int(np.argmax(zero_logits) == target)

    return dict(
        func=func_ok / n_test,
        raw=raw_ok / n_test,
        mismatch=mismatch_ok / n_test,
        zero=zero_ok / n_test,
        final_loss=avg_final_loss,
    )

print(f"{'H':>5} | {'final loss':>10} | {'func':>7} | {'raw-lens':>9} | {'post-realign lens':>18} | {'trust gap':>10}")
print("-" * 80)
# Larger H needs a smaller learning rate and more steps to converge once
# init is properly scaled -- smaller initial weights mean the same fixed
# lr overshoots more easily as H grows.
configs = {
    10:  dict(train_steps=20000, lr=0.05),
    20:  dict(train_steps=20000, lr=0.05),
    40:  dict(train_steps=20000, lr=0.05),
    80:  dict(train_steps=20000, lr=0.05),
    160: dict(train_steps=35000, lr=0.02),
    320: dict(train_steps=50000, lr=0.01),
}
for H in [10, 20, 40, 80, 160, 320]:
    cfg = configs[H]
    results = [run_once(H, seed, **cfg) for seed in range(3)]
    func = np.mean([r["func"] for r in results])
    raw = np.mean([r["raw"] for r in results])
    mismatch = np.mean([r["mismatch"] for r in results])
    loss = np.mean([r["final_loss"] for r in results])
    gap = func - mismatch
    print(f"{H:>5} | {loss:>10.4f} | {func:>6.1%} | {raw:>8.1%} | {mismatch:>17.1%} | {gap:>+9.1%}")
