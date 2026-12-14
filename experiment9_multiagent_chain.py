"""
Experiment 9: does the Stitchability-Legibility Gap compound across a
CHAIN of agents, and does fixing it one hop at a time actually work when
hops are chained together?

Background: Experiments 1-6 and 8 all test a single handoff between two
agents. Real multi-agent latent-communication pipelines (e.g. LatentMAS's
Planner -> Critic -> Refiner -> Judger) pass a message through several
agents in sequence, each applying its own realignment. This experiment
builds a 3-hop chain (agent0 -> agent1 -> agent2 -> agent3, i.e. 3
realignment maps Wa01, Wa12, Wa23) and asks two separate questions:

  (1) COMPOUNDING: using agent0's own frozen lens (trained only on its
      own raw, pre-handoff vectors), how does legibility change as the
      message passes through 1, 2, then 3 hops? Does it get WORSE with
      each hop (compounding), or does it immediately drop to its floor
      after the first hop and simply stay there (non-compounding)?

  (2) COMPOSABILITY: Experiment 4 showed a single trained translator
      fully closes a single-hop gap. If we train a SEPARATE local
      translator for each hop (hop k's translator only ever sees that
      hop's own paired data, with no knowledge of the other hops), and
      then CHAIN all three translators together to map the final,
      3-hops-away vector all the way back to agent0's basis, does the
      composed fix work as well as a single translator trained DIRECTLY
      on (hop-3 vector, agent0's raw vector) pairs? If composed
      translators lose accuracy that a direct translator would not, that
      is evidence that per-hop fixes do not simply "add up" across a
      real multi-agent pipeline -- a concrete, practically important
      limitation that single-hop experiments cannot reveal.
"""
import numpy as np

rng = np.random.default_rng(1)

chars = list("0123456789+=")
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
V = len(chars)
H = 20
E = 12
N_HOPS = 3  # agent0 -(hop1)-> agent1 -(hop2)-> agent2 -(hop3)-> agent3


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


def sender_forward(sender, idx_seq):
    h = np.zeros(H)
    cache = []
    for idx in idx_seq:
        x = sender["Wemb"][idx]
        h = np.tanh(x @ sender["Wih"] + h @ sender["Whh"] + sender["bh"])
        cache.append((x, h.copy()))
    return h, cache


def train_chain(train_steps=20000, lr=0.05):
    sender = new_rnn()
    receiver = new_rnn()
    Was = [rng.normal(0, 1.0 / np.sqrt(H), (H, H)) for _ in range(N_HOPS)]

    losses = []
    for step in range(train_steps):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        idx_seq = encode_problem(d1, d2)
        h0, cache = sender_forward(sender, idx_seq)

        hops = [h0]
        for Wa in Was:
            hops.append(hops[-1] @ Wa)
        h_final = hops[-1]

        logits = h_final @ receiver["Who"] + receiver["bo"]
        p = softmax(logits)
        losses.append(-np.log(p[target] + 1e-9))

        dlogits = p.copy(); dlogits[target] -= 1
        dWho_r = np.outer(h_final, dlogits)
        dbo_r = dlogits
        dh = dlogits @ receiver["Who"].T

        dWas = [None] * N_HOPS
        for k in reversed(range(N_HOPS)):
            dWas[k] = np.outer(hops[k], dh)
            dh = dh @ Was[k].T
        dh_sender = dh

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
        updates += list(zip(Was, dWas))
        for p_, g_ in updates:
            np.clip(g_, -5, 5, out=g_)
            p_ -= lr * g_

    avg_final_loss = float(np.mean(losses[-500:]))
    return sender, receiver, Was, avg_final_loss


def collect_hop_vectors(sender, Was, idx_seq):
    h0, _ = sender_forward(sender, idx_seq)
    hops = [h0]
    for Wa in Was:
        hops.append(hops[-1] @ Wa)
    return hops  # [h0, h1, h2, h3]


def train_linear_fit(X, Y, lam=1e-2):
    gram = X.T @ X + lam * np.eye(X.shape[1])
    return np.linalg.solve(gram, X.T @ Y)


if __name__ == "__main__":
    print("Training 3-hop chain (agent0 -> agent1 -> agent2 -> agent3)...")
    sender, receiver, Was, avg_loss = train_chain()
    print(f"avg loss (last 500 steps) = {avg_loss:.4f}")

    sender_Who = rng.normal(0, 1.0 / np.sqrt(H), (H, V)); sender_bo = np.zeros(V)
    for _ in range(6000):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        h0, _ = sender_forward(sender, encode_problem(d1, d2))
        logits = h0 @ sender_Who + sender_bo
        p = softmax(logits)
        dlogits = p.copy(); dlogits[target] -= 1
        sender_Who -= 0.1 * np.outer(h0, dlogits)
        sender_bo -= 0.1 * dlogits

    # ---- Part 1: does the gap compound across hops? ----
    n_test = 300
    func_ok = 0
    nofix_ok_by_hop = [0] * (N_HOPS + 1)  # index 0 = h0 itself (should be ~100%)
    for _ in range(n_test):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        hops = collect_hop_vectors(sender, Was, encode_problem(d1, d2))
        logits_func = hops[-1] @ receiver["Who"] + receiver["bo"]
        func_ok += int(np.argmax(logits_func) == target)
        for k, h in enumerate(hops):
            logits = h @ sender_Who + sender_bo
            nofix_ok_by_hop[k] += int(np.argmax(logits) == target)

    n = n_test
    print(f"\n=== PART 1: does legibility compound across hops? ===")
    print(f"Functional success (full 3-hop chain): {func_ok/n:.1%}")
    for k in range(N_HOPS + 1):
        gap = func_ok / n - nofix_ok_by_hop[k] / n
        print(f"  Agent0's own lens, after {k} hop(s): "
              f"{nofix_ok_by_hop[k]/n:.1%} legible   (gap vs. functional: {gap:+.1%})")

    # ---- Part 2: does per-hop translator composition work as well as a
    # direct (hop-3 -> hop-0) trained translator? ----
    n_pairs = 3000
    H0 = np.zeros((n_pairs, H)); H1 = np.zeros((n_pairs, H))
    H2 = np.zeros((n_pairs, H)); H3 = np.zeros((n_pairs, H))
    for i in range(n_pairs):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        hops = collect_hop_vectors(sender, Was, encode_problem(d1, d2))
        H0[i], H1[i], H2[i], H3[i] = hops

    # Local, per-hop translators: hop k's translator only ever sees that
    # hop's own (input, output) pair -- it has no idea hops 1 and 2 exist.
    D3_to_2 = train_linear_fit(H3, H2)  # undoes hop 3 alone
    D2_to_1 = train_linear_fit(H2, H1)  # undoes hop 2 alone
    D1_to_0 = train_linear_fit(H1, H0)  # undoes hop 1 alone

    # Direct translator: trained straight from the 3-hops-away vector to
    # agent0's original basis, with full access to paired (H3, H0) data --
    # the "ideal" fix if you could observe the whole pipeline's input/output.
    D3_to_0_direct = train_linear_fit(H3, H0)

    n_test2 = 300
    composed_ok = direct_ok = nofix3_ok = 0
    for _ in range(n_test2):
        d1, d2 = rng.integers(0, 5), rng.integers(0, 5)
        target = d1 + d2
        h0, h1, h2, h3 = collect_hop_vectors(sender, Was, encode_problem(d1, d2))

        logits_nofix3 = h3 @ sender_Who + sender_bo
        nofix3_ok += int(np.argmax(logits_nofix3) == target)

        h_composed = ((h3 @ D3_to_2) @ D2_to_1) @ D1_to_0
        logits_composed = h_composed @ sender_Who + sender_bo
        composed_ok += int(np.argmax(logits_composed) == target)

        h_direct = h3 @ D3_to_0_direct
        logits_direct = h_direct @ sender_Who + sender_bo
        direct_ok += int(np.argmax(logits_direct) == target)

    n2 = n_test2
    print(f"\n=== PART 2: do composed per-hop translators work as well as a direct fix? ===")
    print(f"No fix at all (3 hops away):                          {nofix3_ok/n2:.1%}")
    print(f"COMPOSED fix (3 separately-trained local translators): {composed_ok/n2:.1%}")
    print(f"DIRECT fix (one translator trained hop3->hop0 directly): {direct_ok/n2:.1%}")
    print(f"\nComposition gap (direct minus composed): {(direct_ok-composed_ok)/n2:+.1%}")
    print("(A positive number means per-hop fixes lose accuracy when chained --")
    print(" i.e. local translation does NOT simply add up across a real pipeline.)")
