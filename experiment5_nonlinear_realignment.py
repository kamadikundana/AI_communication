"""
Experiment 5: does the translator fix still work when the realignment is
NONLINEAR?

The strongest objection to Experiments 1-4: the realignment map Wa was
always a single linear transform. A linear map that is invertible can,
almost by definition, be undone by another linear map -- so "a linear
translator closes the gap" risks being closer to a fact about linear
algebra than a finding about AI communication.

This experiment replaces the linear realignment map with a small
two-layer MLP with a tanh nonlinearity in the middle (the same kind of
nonlinearity every real neural network layer has):

    h_mid     = tanh(h_sender @ Wa1 + ba1)
    h_aligned = h_mid @ Wa2 + ba2

Everything else is unchanged: sender, receiver, and this nonlinear
realignment network are trained jointly end-to-end on single-digit
addition, exactly as in Experiments 1-4.

We then test TWO translators on the same frozen system:
  - A LINEAR translator (as in Experiment 4) -- if nonlinearity matters,
    this should now only partially close the gap, since a single linear
    map cannot exactly invert a nonlinear function in general.
  - A NONLINEAR translator (same two-layer tanh architecture as the
    realignment map itself, but with its own independently learned
    weights, trained only on paired data) -- this tests whether a
    translator with enough expressive power can still fully close the
    gap even though the transform is no longer linear.

This is the direct test of whether the clean, total success from
Experiment 4 was a property of AI-to-AI communication in general, or an
artifact of using an invertible LINEAR map.
"""
import numpy as np

rng = np.random.default_rng(1)

chars = list("0123456789+=")
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
V = len(chars)

H = 20     # hidden size
E = 12     # embedding size
HR = 20    # realignment MLP hidden width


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

# Nonlinear realignment network: two linear layers with a tanh in between.
realign = dict(
    Wa1=rng.normal(0, 1.0 / np.sqrt(H), (H, HR)),
    ba1=np.zeros(HR),
    Wa2=rng.normal(0, 1.0 / np.sqrt(HR), (HR, H)),
    ba2=np.zeros(H),
)


def softmax(x):
    x = x - x.max()
    e = np.exp(x)
    return e / e.sum()


def encode_problem(d1, d2):
    return [stoi[c] for c in f"{d1}+{d2}="]


def sender_forward(idx_seq):
    h = np.zeros(H)
    cache = []
    for idx in idx_seq:
        x = sender["Wemb"][idx]
        h = np.tanh(x @ sender["Wih"] + h @ sender["Whh"] + sender["bh"])
        cache.append((x, h.copy()))
    return h, cache


def realign_forward(h_sender):
    pre_mid = h_sender @ realign["Wa1"] + realign["ba1"]
    h_mid = np.tanh(pre_mid)
    h_aligned = h_mid @ realign["Wa2"] + realign["ba2"]
    return h_aligned, h_mid


def receiver_forward(h0):
    return h0 @ receiver["Who"] + receiver["bo"]


def train_step(lr=0.05):
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    idx_seq = encode_problem(d1, d2)
    h_sender, cache = sender_forward(idx_seq)
    h_aligned, h_mid = realign_forward(h_sender)
    logits = receiver_forward(h_aligned)
    p = softmax(logits)
    loss = -np.log(p[target] + 1e-9)

    dlogits = p.copy(); dlogits[target] -= 1
    dWho_r = np.outer(h_aligned, dlogits)
    dbo_r = dlogits
    dh_aligned = dlogits @ receiver["Who"].T

    # backprop through realignment MLP
    dWa2 = np.outer(h_mid, dh_aligned)
    dba2 = dh_aligned
    dh_mid = dh_aligned @ realign["Wa2"].T
    dh_mid_raw = (1 - h_mid ** 2) * dh_mid
    dWa1 = np.outer(h_sender, dh_mid_raw)
    dba1 = dh_mid_raw
    dh_sender = dh_mid_raw @ realign["Wa1"].T

    # backprop through sender RNN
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

    updates = [
        (receiver["Who"], dWho_r), (receiver["bo"], dbo_r),
        (realign["Wa1"], dWa1), (realign["ba1"], dba1),
        (realign["Wa2"], dWa2), (realign["ba2"], dba2),
        (sender["Wih"], dWih), (sender["Whh"], dWhh),
        (sender["bh"], dbh), (sender["Wemb"], dWemb),
    ]
    for p_, g_ in updates:
        np.clip(g_, -5, 5, out=g_)
        p_ -= lr * g_
    return loss


print("Training sender + receiver + NONLINEAR realignment network...")
losses = []
for step in range(20000):
    losses.append(train_step())
avg_final_loss = float(np.mean(losses[-500:]))
print(f"avg loss (last 500 steps) = {avg_final_loss:.4f}")

# Frozen observer lens, trained only on raw (pre-realignment) vectors.
sender_Who = rng.normal(0, 1.0 / np.sqrt(H), (H, V)); sender_bo = np.zeros(V)
for _ in range(6000):
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    h_sender, _ = sender_forward(encode_problem(d1, d2))
    logits = h_sender @ sender_Who + sender_bo
    p = softmax(logits)
    dlogits = p.copy(); dlogits[target] -= 1
    sender_Who -= 0.1 * np.outer(h_sender, dlogits)
    sender_bo -= 0.1 * dlogits


def collect_pairs(n):
    H_aligned = np.zeros((n, H)); H_raw = np.zeros((n, H))
    for i in range(n):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        h_sender, _ = sender_forward(encode_problem(d1, d2))
        h_aligned, _ = realign_forward(h_sender)
        H_raw[i] = h_sender
        H_aligned[i] = h_aligned
    return H_aligned, H_raw


print("Collecting parallel training data for translators...")
H_aligned_train, H_raw_train = collect_pairs(4000)


def train_linear_translator(H_aligned, H_raw, epochs=4000, lr=0.05, lam=1e-3):
    n = H_aligned.shape[0]
    D = rng.normal(0, 0.1, (H, H))
    for _ in range(epochs):
        pred = H_aligned @ D
        err = pred - H_raw
        grad = (H_aligned.T @ err) / n + lam * D
        D -= lr * grad
    return D


def train_nonlinear_translator(H_aligned, H_raw, hidden=20, epochs=4000, lr=0.02):
    n = H_aligned.shape[0]
    W1 = rng.normal(0, 1.0 / np.sqrt(H), (H, hidden)); b1 = np.zeros(hidden)
    W2 = rng.normal(0, 1.0 / np.sqrt(hidden), (hidden, H)); b2 = np.zeros(H)
    for ep in range(epochs):
        mid_pre = H_aligned @ W1 + b1
        mid = np.tanh(mid_pre)
        pred = mid @ W2 + b2
        err = pred - H_raw  # (n, H)
        dW2 = mid.T @ err / n
        db2 = err.mean(axis=0)
        dmid = err @ W2.T
        dmid_raw = (1 - mid ** 2) * dmid
        dW1 = H_aligned.T @ dmid_raw / n
        db1 = dmid_raw.mean(axis=0)
        for p_, g_ in [(W1, dW1), (b1, db1), (W2, dW2), (b2, db2)]:
            p_ -= lr * g_
    return W1, b1, W2, b2


print("Training linear translator (same class as Experiment 4)...")
D_linear = train_linear_translator(H_aligned_train, H_raw_train)

print("Training nonlinear translator (two-layer tanh network)...")
tW1, tb1, tW2, tb2 = train_nonlinear_translator(H_aligned_train, H_raw_train)


def nonlinear_translate(h_aligned):
    mid = np.tanh(h_aligned @ tW1 + tb1)
    return mid @ tW2 + tb2


# ---- Evaluate on 300 fresh problems ----
n_test = 300
correct_functional = correct_raw = correct_no_fix = 0
correct_linear_fix = correct_nonlinear_fix = 0
zero_baseline = 0
example_printed = False

for _ in range(n_test):
    d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
    target = d1 + d2
    idx_seq = encode_problem(d1, d2)
    h_sender, _ = sender_forward(idx_seq)
    h_aligned, _ = realign_forward(h_sender)

    logits_recv = receiver_forward(h_aligned)
    pred_functional = np.argmax(logits_recv)
    correct_functional += int(pred_functional == target)

    logits_raw = h_sender @ sender_Who + sender_bo
    correct_raw += int(np.argmax(logits_raw) == target)

    logits_no_fix = h_aligned @ sender_Who + sender_bo
    correct_no_fix += int(np.argmax(logits_no_fix) == target)

    h_linear_fix = h_aligned @ D_linear
    logits_linear_fix = h_linear_fix @ sender_Who + sender_bo
    pred_linear = np.argmax(logits_linear_fix)
    correct_linear_fix += int(pred_linear == target)

    h_nonlinear_fix = nonlinear_translate(h_aligned)
    logits_nonlinear_fix = h_nonlinear_fix @ sender_Who + sender_bo
    pred_nonlinear = np.argmax(logits_nonlinear_fix)
    correct_nonlinear_fix += int(pred_nonlinear == target)

    zero_logits = np.zeros(H) @ receiver["Who"] + receiver["bo"]
    zero_baseline += int(np.argmax(zero_logits) == target)

    if not example_printed and d1 == 2 and d2 == 3:
        print("\n=== EXAMPLE: problem '2+3=' (true answer: 5) ===")
        print(f"lens on raw vector:                 '{itos[np.argmax(logits_raw)]}' "
              f"({softmax(logits_raw).max():.2f} conf)")
        print(f"lens on nonlinearly realigned vector: '{itos[np.argmax(logits_no_fix)]}' "
              f"({softmax(logits_no_fix).max():.2f} conf)")
        print(f"lens on LINEAR-translator fix:        '{itos[pred_linear]}' "
              f"({softmax(logits_linear_fix).max():.2f} conf)")
        print(f"lens on NONLINEAR-translator fix:     '{itos[pred_nonlinear]}' "
              f"({softmax(logits_nonlinear_fix).max():.2f} conf)")
        example_printed = True

n = n_test
print(f"\n=== RESULTS OVER {n} UNSEEN PROBLEMS (nonlinear realignment) ===")
print(f"(A) Functional success:                          {correct_functional/n:.1%}")
print(f"(B) Raw translatability:                          {correct_raw/n:.1%}")
print(f"(B2) No fix (the gap):                             {correct_no_fix/n:.1%}")
print(f"(B3) LINEAR translator fix:                        {correct_linear_fix/n:.1%}")
print(f"(B4) NONLINEAR translator fix:                     {correct_nonlinear_fix/n:.1%}")
print(f"    Necessity baseline (zero vector):             {zero_baseline/n:.1%}")

gap_none = correct_functional/n - correct_no_fix/n
gap_linear = correct_functional/n - correct_linear_fix/n
gap_nonlinear = correct_functional/n - correct_nonlinear_fix/n
print(f"\nTrust gap, no fix:                {gap_none:+.1%}")
print(f"Trust gap, LINEAR translator:     {gap_linear:+.1%}")
print(f"Trust gap, NONLINEAR translator:  {gap_nonlinear:+.1%}")
