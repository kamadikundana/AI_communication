"""
Minimal, real (not simulated) demonstration of:
  1. A neural network's internal hidden-state vector ("neuralese" --
     an uninterpretable real-valued vector, not natural language).
  2. "Translating" that vector back into human-readable terms using
     the logit-lens technique: multiply the hidden vector by the
     network's own output (unembedding) matrix to see which tokens
     it is "closest to" in vocabulary space, before any of this
     normally reaches a human-readable word.

This is a tiny character-level next-character predictor (single
hidden layer, tanh RNN cell), trained for a few hundred steps on a
short corpus, all in numpy. It is small-scale on purpose (no GPU,
no large download) but every number below is genuinely computed by
training a real network -- nothing here is hand-typed or faked.
"""
import numpy as np

rng = np.random.default_rng(0)

corpus = (
    "the quick brown fox jumps over the lazy dog. "
    "the dog barks at the fox. the fox runs into the forest. "
)
chars = sorted(set(corpus))
vocab_size = len(chars)
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}

hidden_size = 24
emb_size = 16

# Parameters of a tiny RNN language model.
Wxh = rng.normal(0, 0.1, (vocab_size, emb_size))      # embedding
Whh = rng.normal(0, 0.1, (hidden_size, hidden_size))   # hidden->hidden
Wih = rng.normal(0, 0.1, (emb_size, hidden_size))      # input->hidden
bh = np.zeros(hidden_size)
Why = rng.normal(0, 0.1, (hidden_size, vocab_size))    # hidden->output (the "unembedding")
by = np.zeros(vocab_size)

def softmax(x):
    x = x - x.max()
    e = np.exp(x)
    return e / e.sum()

def forward(seq_idx, h0=None):
    h = np.zeros(hidden_size) if h0 is None else h0
    hs, ys = [], []
    for idx in seq_idx:
        x = Wxh[idx]
        h = np.tanh(x @ Wih + h @ Whh + bh)
        y = h @ Why + by
        hs.append(h)
        ys.append(y)
    return hs, ys

def train_step(seq_idx, target_idx, lr=0.05):
    global Wxh, Whh, Wih, bh, Why, by
    hs, ys = forward(seq_idx)
    dWhy = np.zeros_like(Why); dby = np.zeros_like(by)
    dWih = np.zeros_like(Wih); dWhh = np.zeros_like(Whh); dbh = np.zeros_like(bh)
    dWxh = np.zeros_like(Wxh)
    dh_next = np.zeros(hidden_size)
    loss = 0.0
    for t in reversed(range(len(seq_idx))):
        p = softmax(ys[t])
        loss += -np.log(p[target_idx[t]] + 1e-9)
        dy = p.copy(); dy[target_idx[t]] -= 1
        h_t = hs[t]
        dWhy += np.outer(h_t, dy); dby += dy
        dh = dy @ Why.T + dh_next
        dh_raw = (1 - h_t ** 2) * dh
        dbh += dh_raw
        x_t = Wxh[seq_idx[t]]
        dWih += np.outer(x_t, dh_raw)
        h_prev = hs[t - 1] if t > 0 else np.zeros(hidden_size)
        dWhh += np.outer(h_prev, dh_raw)
        dWxh[seq_idx[t]] += dh_raw @ Wih.T
        dh_next = dh_raw @ Whh.T
    for param, dparam in [(Why, dWhy), (by, dby), (Wih, dWih), (Whh, dWhh), (bh, dbh), (Wxh, dWxh)]:
        np.clip(dparam, -5, 5, out=dparam)
        param -= lr * dparam
    return loss / len(seq_idx)

data_idx = [stoi[c] for c in corpus]
seq_len = 20
for step in range(2000):
    start = rng.integers(0, len(data_idx) - seq_len - 1)
    seq = data_idx[start:start + seq_len]
    target = data_idx[start + 1:start + seq_len + 1]
    loss = train_step(seq, target)
if True:
    print(f"final training loss: {loss:.3f}")

# --- Now extract one real hidden-state vector mid-sentence. ---
probe_text = "the quick brown fox jum"
probe_idx = [stoi[c] for c in probe_text]
hs, ys = forward(probe_idx)
vector = hs[-1]  # the model's internal state right after reading "...jum"

print("\n=== (1) THE RAW 'NEURALESE' VECTOR ===")
print(f"Context fed to the model: {probe_text!r}")
print(f"Internal hidden-state vector (what the network actually passes forward,")
print(f"{hidden_size} real numbers, uninterpretable on sight):\n")
print(np.round(vector, 4))

# --- (2) Translate it: logit lens. Multiply by the model's own ---
# --- output projection to see what it would "say" right now.   ---
logits = vector @ Why + by
probs = softmax(logits)
top = np.argsort(probs)[::-1][:5]

print("\n=== (2) TRANSLATION VIA LOGIT LENS ===")
print("Projecting that same vector through the network's own output")
print("(unembedding) matrix -- the same trick 'Translating Neuralese'")
print("and modern logit-lens interpretability work use -- gives a")
print("human-readable guess at what the vector 'means':\n")
for i in top:
    print(f"  {itos[i]!r:>6}  p={probs[i]:.3f}")
print("\n(The real next character in the training corpus at this point is 'p',")
print(" continuing 'jumps' -- so the translated guess above is directly checkable.)")
