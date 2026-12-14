# How Trustworthy Is AI-to-AI Communication? The Trust Gap in Neuralese

## Working title
"The Trust Gap: Measuring When AI-to-AI Latent Communication Works Without Being Legible"

## Research question (your framing, adopted as the paper's core question)
When AI systems communicate with each other, how much of the original meaning
actually survives the communication process, and how can we measure whether
that communication is trustworthy? This connects three areas:
- **Neuralese** — numerical/latent vectors exchanged between AI systems instead of language
- **AI interpretability** — understanding what those vectors encode
- **Multi-agent communication** — how AI systems transmit information to each other

## Why this matters right now (motivation section)
- Dec 2026: Microsoft's Brad Smith publicly warned that AI agents are
  "beginning to communicate" in "neuralese" — language humans don't
  understand — tied to Microsoft's "AI Safety Can't Wait" push for
  legislation.
- Real systems already do this: LatentMAS (ICML 2026 Spotlight) has agents
  pass raw hidden states/KV-caches instead of text, cutting token use by
  70–84% and improving accuracy — but removing the one channel (natural
  language) that let humans audit what agents say to each other.
- The field has papers that measure whether latent communication *works*
  (LatentMAS, LatentCommBench) and papers that measure whether it is
  *decodable in principle* (LatentLens's linear probes). Nobody has
  combined these into a single, direct measurement of the GAP between the
  two — which is exactly the thing a safety-relevant audit needs to know.

## Core contribution (what makes this original, not a review)
A small, fully-controlled, end-to-end demonstration — built from scratch,
not borrowed code — of a measurable **"trust gap"**: the difference between
(A) whether a receiving AI gets the right answer from a handed-off vector,
and (B) whether that same vector can be independently decoded by a
third-party observer using the sender's own "vocabulary." You show this gap
can be large (near 100%), and then isolate WHY it happens.

## Experiments (in narrative order — diagnose, then explain, then test the fix)

### Experiment 1 — Does a trust gap exist at all?
- Two independently-parameterized tiny RNNs ("sender," "receiver"), trained
  jointly end-to-end on single-digit addition, with the sender's final
  hidden state (after a learned linear "realignment" map, mirroring
  LatentLens's real W_a formalization of LatentMAS) becoming the receiver's
  input.
- Measure: (A) functional accuracy of the receiver; (B) whether the
  sender's own logit-lens/vocabulary head can decode the SAME vector.
- Result (real, run, verified): 100% functional success, 100% raw
  translatability, but only 0% translatability once the SAME lens is
  applied to the realigned vector the receiver actually used.
  **Trust gap: +100%.**
- Methodological note worth including explicitly: an earlier version of
  this experiment (near-identity-initialized realignment map) produced a
  misleading 0% gap — a known pitfall where linear probes trivially
  succeed on low-entropy targets in high-dimensional spaces. Documenting
  this failure and the fix (randomize the realignment map's initialization;
  add the post-realignment metric) is itself a methods contribution, and
  mirrors a real critique in the literature ("The Illusion of
  Superposition?," 2026) about over-trusting logit-lens evidence.

### Experiment 2 — WHY does the gap happen: information loss, or just translation? (built this session)
- The open question after Experiment 1: is the realignment map destroying
  information the lens needs, or just rotating the vector into a basis the
  lens was never trained to read?
- Method: constrain the realignment map to be a true orthogonal matrix
  (optimized on the orthogonal group via gradient step + QR retraction at
  every training step), which is mathematically guaranteed to preserve all
  information (it's invertible by its own transpose; verified
  `|WaWaᵗ − I| ≈ 1e-16` throughout).
- Result (real, run, verified): training converged cleanly (loss 0.0024),
  functional accuracy 100%, raw translatability 100% — but the SAME lens on
  the orthogonally-realigned vector still drops to 18.3% (barely above the
  20% no-message baseline). **Trust gap: +81.7%, even with zero information
  loss provable by construction.**
- **This is the paper's sharpest and most novel claim**: illegibility here
  is not caused by information being thrown away. It is caused purely by
  which basis the observer is looking in. That reframes "neuralese is
  untrustworthy" from an information problem to a translation problem —
  which has a direct, actionable implication (see Experiment 3).

### Experiment 3 — Does the gap shrink, grow, or hold steady with model size? (fixed and completed this session)
- Hidden-size sweep (H = 10, 20, 40, 80, 160, 320), 3 seeds each, same
  architecture. Fixed in two steps: (1) scaled the init std of every
  fan-in-H matrix (Whh, Who, Wa) by `1/sqrt(H)` — without this, larger H
  drove tanh units into saturation at initialization, which is exactly
  why the first attempt failed to train at H=160/320; (2) lowered the
  learning rate and increased training steps for H=160 (lr 0.02, 35k
  steps) and H=320 (lr 0.01, 50k steps), since the smaller initial
  weights made the original fixed learning rate overshoot at large H.
- **Final result, all six sizes fully converged** (loss ≤0.0004, 100%
  functional accuracy, 100% raw translatability at every H):
  | H | trust gap |
  |---|---|
  | 10  | +78.9% |
  | 20  | +92.4% |
  | 40  | +79.8% |
  | 80  | +94.6% |
  | 160 | +88.6% |
  | 320 | +93.2% |
- **Answer: the trust gap does not shrink, grow, or trend with scale.** It
  fluctuates in a ~79–95% band across a 32x range of hidden size, with no
  systematic direction — consistent with per-run noise from the specific
  realignment map learned each time, not a genuine scale effect. This is
  a clean negative result for the "bigger models fix illegibility on
  their own" hypothesis: within this mechanism, scale alone does not
  resolve the trust gap. (It also makes the methodological story worth
  keeping in the paper: a naive first attempt without properly scaled
  initialization would have reported a spurious "gap shrinks with scale"
  trend driven entirely by a training-convergence artifact — worth a
  sentence in Methods as a caution for anyone running similar sweeps.)

### Experiment 4 — Does a trained translator close the gap? (built and run this session)
- Direct test of Andreas et al.'s 2017 "Translating Neuralese" proposed
  fix, applied to this exact mechanism. After sender/receiver/Wa are
  trained and frozen, a linear translator D is trained ONLY on parallel
  data — pairs of (h_aligned, h_sender) — with no algebraic access to Wa
  itself, mirroring how a real translator would have to be learned from
  observation alone. The same frozen observer lens from Experiments 1–2
  is then applied to D(h_aligned).
- Tested under both conditions already established:
  - **Unconstrained Wa** (Experiment 1's setup): gap before translator
    +100.0%, gap after translator **+0.0%** — fully closed.
  - **Orthogonal Wa** (Experiment 2's setup): gap before translator
    +79.0%, gap after translator **+0.0%** — fully closed.
- On the "2+3=5" example, the lens on the untranslated realigned vector
  was confidently WRONG ('1' in the unconstrained case, '4' in the
  orthogonal case) — after translation it correctly read '5' with
  ~99–100% confidence, in both conditions.
- **Result: the 2017 fix fully works here, even without privileged
  access to the transform, and even when the transform is a true
  rotation that loses zero information by construction.** This completes
  the arc: the gap exists (Exp. 1) → it's a basis/translation problem,
  not an information-loss problem (Exp. 2) → a learned translator fully
  recovers legibility without needing the transform's algebraic form
  (Exp. 4). The combination is the paper's strongest claim: neuralese
  illegibility, in this mechanism, is a solvable translation problem,
  not an inherent cost of latent communication.

### Experiment 5 — Does the fix survive when the realignment is NONLINEAR? (built and run this session)
- The strongest objection to Experiments 1–4: the realignment map was
  always linear, and a linear map that's invertible can be undone by
  another linear map almost by definition — risking that "translation
  works" was a fact about linear algebra, not about AI communication.
  This experiment replaces the realignment map with a genuine two-layer
  tanh MLP (nonlinear), trained jointly as before, then tests both a
  LINEAR translator (Experiment 4's method) and a NONLINEAR translator
  (its own two-layer tanh network, trained only on paired data) against
  it.
- **Result**: with the nonlinear realignment, the untranslated gap was
  smaller to begin with (+49.0% vs. +100.0% for pure-linear) — and BOTH
  the linear and the nonlinear translator fully closed it to **+0.0%**.
- Honest interpretation: this is a broader result than Experiment 4
  (translation survives real nonlinearity, not just linear invertible
  maps), but it does not yet demonstrate a genuine failure case — the
  tanh layer likely stayed close to its near-linear operating regime at
  this weight scale, which is why even a linear translator sufficed.
  This motivated Experiment 6.

### Experiment 6 — Where does the fix actually break? (built and run this session; the paper's sharpest result)
- Experiments 1, 2, 4, and 5 all tested *invertible* realignments (linear,
  orthogonal, or mildly nonlinear) — cases where, in principle, no
  information is lost and a perfect translator could exist. This
  experiment removes that safety net on purpose: the sender's vector is
  forced through a genuine rank-limited bottleneck, projected down to
  B dimensions and back up to H=20, for B = 20, 15, 10, 6, 4, 2. When
  B < H, no translator — however powerful — can recover more than a
  B-dimensional slice of the original message; this is a hard
  information-theoretic limit, not an empirical question. The empirical
  question is how gracefully the fix degrades as B shrinks.
- (Methods note: the first run of this sweep showed a linear translator
  performing *worse* than no fix at every B, which looked like a
  real finding but was actually numerical divergence in its gradient-
  descent training on the rank-deficient, ill-conditioned regression
  problem — confirmed by overflow warnings in the log. Fixed by solving
  the regression in closed form with ridge regularization, which is
  simply the textbook-correct, numerically stable solution to the same
  problem. This is worth keeping in the Methods section as another
  explicit lesson: an unstable optimizer can masquerade as a negative
  result.)
- **Final result, fully converged at every B** (3 seeds each):
  | B | Functional | No-fix lens | Linear-translator fix | Gap after fix |
  |---|---|---|---|---|
  | 20 (no bottleneck) | 100.0% | 8.2% | 100.0% | +0.0% |
  | 15 | 100.0% | 10.6% | 100.0% | +0.0% |
  | 10 | 100.0% | 4.3% | 100.0% | +0.0% |
  | 6  | 100.0% | 14.1% | 98.8% | +1.2% |
  | 4  | 100.0% | 16.9% | 96.2% | +3.8% |
  | 2  | 96.1% | 21.7% | 82.2% | +13.9% |
- **This is the paper's sharpest and least tautological result.** The
  fix doesn't just universally work or universally fail — it degrades
  *gracefully and measurably* as real information is destroyed: still
  essentially perfect at half the original dimensionality (B=10), the
  first real cracks appear at B=6–4, and it meaningfully breaks down at
  B=2 (where even functional accuracy itself starts slipping, consistent
  with B=2 approaching the task's own intrinsic information requirement —
  the sum has 10 possible values, which needs roughly log₂(10)≈3.3 bits,
  close to what 2 real-valued dimensions can carry). This gives the paper
  an actual boundary condition instead of a blanket "translation always
  works" claim, which is what makes it a falsifiable, non-trivial result
  rather than a restatement of linear algebra.

### Experiment 7 — Does the trust gap appear in a REAL pretrained model? (script built this session, NOT yet run — see below)
- The single highest-leverage upgrade identified: everything in
  Experiments 1–6 is a hand-trained toy RNN. This script repeats the same
  protocol (unconstrained realignment, orthogonal realignment, lossy
  bottleneck, linear translator) on **EleutherAI's Pythia-70m**, a real
  pretrained language model (Apache 2.0, free, no gating), using two real
  interpretability techniques instead of their toy analogues:
  - **Activation patching** as the handoff mechanism: the sender's
    hidden state at an intermediate transformer layer is replaced (via a
    forward hook) with a realigned version, and the model's own frozen
    remaining layers continue the forward pass — this is a real,
    established interpretability method (used in causal-tracing studies
    of factual recall), not an invented analogy.
  - **The model's own real logit lens** (its actual final layer norm +
    unembedding matrix) as the observer, instead of a separately trained
    probe — directly matching how real interpretability research reads
    intermediate activations.
  - Only the realignment map (or bottleneck) is trained; the pretrained
    model's weights are frozen throughout.
- **Status: built and carefully checked, but NOT executed.** The sandbox
  this project was developed in cannot import `transformers` (a Windows
  Application Control policy blocks a DLL in its `regex` dependency).
  Everything checkable without that library was verified directly: the
  script compiles cleanly, and every piece of actual logic that doesn't
  need `transformers` — the orthogonal retraction, the realignment math,
  the closed-form translator regression, and critically the
  activation-patching hook mechanism's gradient flow through frozen
  layers — was stress-tested against mock tensors and a mock transformer
  and behaves correctly (verified: patching changes the output, and
  gradients correctly reach the realignment parameter through the frozen
  layers). What's unverified is only the Hugging Face–specific plumbing
  (exact attribute names for this model/library version).
- **This needs to be run somewhere `transformers` actually works**: the
  user's own machine, Google Colab (free, no install friction), or a
  cloud session. See `experiment7_HOWTO.md` for exact instructions, free
  vs. not (fully free — no dataset license needed, the model is Apache
  2.0), and what to do if an attribute-name error comes up.
- **If and when this runs successfully, it is the result that would move
  this paper from "a well-designed synthetic study" to "a measurement on
  an actual neural network"** — the single biggest remaining lever on the
  paper's novelty ceiling (see the rating below).

### Experiment 8 — Does the real published zero-shot method (relative representations) close the gap, with no training at all? (built and run this session)
- Direct test against the closest competing published method: Moschella
  et al.'s (2023, ICLR oral) "relative representations" — instead of a
  trained translator, represent any vector by its cosine similarity to a
  fixed set of 24 anchor points, computed the same way on both sides of
  the handoff. No training step at all.
- First run had a real leakage bug: only 25 total possible problems
  existed and 24 were anchors, so "random" test draws almost always
  coincided exactly with an anchor — a lookup, not generalization. Fixed
  by expanding the problem space to 55 pairs and strictly holding out the
  31 non-anchor pairs for all lens-training and evaluation.
- **Final, clean, converged result (3 conditions, 55-pair problem space)**:
  | Realignment | No fix (gap) | Zero-shot fix (no training) | Trained translator fix |
  |---|---|---|---|
  | Orthogonal | +87.0% | **+2.3%** | −2.0% (noise) |
  | Unconstrained linear | +100.0% | **+5.7%** | +0.0% |
  | Lossy bottleneck (B=6/20) | +100.0% | **+10.0%** | +0.0% |
- **Result**: the zero-shot method, with ZERO training, recovers 90–98%
  of the lost legibility in every condition. Its residual gap grows in
  exactly the direction theory predicts — smallest for a true rotation
  (nearly guaranteed by the math of cosine similarity under isometries),
  larger for a general linear scramble, largest where real information is
  genuinely destroyed. The trained translator still wins outright
  (fully closes the gap in every case), but this is a clean, citable,
  non-arbitrary comparison against the literature's own leading
  zero-shot method — exactly the test a sharp reviewer would ask for
  first, and it strengthens rather than undermines the paper's central
  claim.

### Experiment 9 — Does the gap compound across a multi-agent chain, and do per-hop fixes compose? (built and run this session)
- Built a 3-hop chain (agent0 → agent1 → agent2 → agent3, mirroring
  LatentMAS's real multi-stage pipelines) and asked two questions:
- **Part 1 (compounding)**: using agent0's own frozen lens, legibility
  after 0/1/2/3 hops was 100% / 34.3% / 0.0% / 9.7% — not a smooth decay,
  but an almost-immediate crash to the ~10% chance floor after just ONE
  hop. **The gap does not need multiple hops to reach its maximum — one
  hop is already enough to destroy legibility entirely.**
- **Part 2 (composability)**: trained three separate LOCAL translators,
  each blind to the other hops, and chained them together to map the
  final vector all the way back to agent0's basis. Result: the composed
  fix (100%) matched a single translator trained directly end-to-end
  (100%) exactly — zero error accumulated across the chain.
  Honest caveat: this is an expected consequence of everything here
  being linear and invertible (composing linear inverses gives the exact
  global inverse), so it's a clean confirmation rather than a surprise —
  but it is still a real, useful result: it means per-hop fixes, trained
  independently and locally, are a practically viable strategy for a
  real multi-agent pipeline, at least in the linear/invertible regime
  tested here. Whether this holds for nonlinear or lossy hops is untested
  and would be the natural follow-up.

### Optional further extensions (lower priority, not yet attempted)
- Add an explicit "legibility" regularization term during training —
  does enforcing decodability cost task accuracy, and how much?
- Repeat Experiment 7 on GPT-2 (also free, ungated) as a second real
  model for comparison, once Pythia-70m runs successfully.
- Test whether composition (Experiment 9, Part 2) still works cleanly
  with a NONLINEAR or LOSSY hop in the chain, where the "compose linear
  inverses" guarantee no longer applies.

## Paper structure (sections)
1. **Introduction** — the neuralese problem, framed via your 3-area research
   question; Microsoft's Dec 2026 warning as the real-world hook.
2. **Background / Related Work** — Andreas et al. 2017 (origin term + their
   proposed fix); CoT faithfulness decay (Anthropic 2025); continuous latent
   reasoning (Coconut); LatentMAS/LatentLens/LatentCommBench (2026 inter-agent
   latent-channel cluster); explicitly state what's already been done
   (single-model logit-lensing, CIPHER's built-in decoding) and what gap
   remains (nobody has isolated whether inter-agent illegibility is an
   information problem or a translation problem).
3. **Methods** — the sender/receiver/realignment architecture; the three
   metrics (A/B/B2); the orthogonal-constraint method (QR retraction); the
   methodological pitfall and fix from Experiment 1, stated as a lesson for
   anyone doing similar interpretability work.
4. **Results** — Experiments 1, 2, 3, 4, 5, and 6 in full, with the actual
   numbers, the one qualitative example (the "2+3=5" vector, shown at
   each stage: raw → realigned → translated), and the bottleneck
   degradation curve (Experiment 6) as the paper's centerpiece figure.
5. **Discussion** — what the orthogonal result implies (illegibility ≠
   information loss, Exp. 2); what the nonlinear result implies
   (translation generalizes beyond exact linear invertibility, Exp. 5);
   what the bottleneck result implies (translation has a real, measurable
   boundary rather than working unconditionally, Exp. 6 — this is the
   result that keeps the paper's central claim falsifiable rather than
   trivial); what this means for real systems like LatentMAS; honest
   limitations (toy scale, addition task, RNNs not transformers — this is
   a controlled demonstration of a mechanism, not a claim about
   production AI systems; no access to real pretrained model internals
   was possible in this environment).
6. **Conclusion** — functional trustworthiness and auditable trustworthiness
   are different properties and must be measured separately; in this
   mechanism, the trust gap is fundamentally a translation problem rather
   than an information-loss problem, it is fixable whenever the channel
   is information-preserving or close to it, and it degrades in a
   measurable, bounded way as real information is destroyed — giving a
   concrete, falsifiable account of when AI-to-AI latent communication
   can and cannot be made auditable after the fact.

## UPDATE (later research pass): the real related work, and the sharper novelty claim
A deeper literature pass found the actual closest prior work, which this
project had missed: **model stitching** (Lenc & Vedaldi 2015; Bansal et
al. 2021; Csiszárik et al. 2021) and **relative representations**
(Moschella et al. 2023, ICLR oral) — both of which already show that a
simple trained or even training-free linear map can connect different
networks' representations functionally. The **Platonic Representation
Hypothesis** (Huh et al. 2024) and its 2026 refinement ("Representation
Alignment Rests on Linear Structure," Bangachev/Bresler/Polyanskiy) give
the theoretical reason why: representations across models are converging,
specifically via linear structure. This means the *mechanism* used in
Experiments 2, 4, and 5 (a trained linear/nonlinear map fixing a
representation mismatch) is NOT novel — it's a well-established technique.

**What stays novel, and is now sharper than before**: the *conceptual
distinction* that functional stitchability and human legibility are
different properties has only been raised informally — most directly in
"Xeno-Interpretability: Investigating the Alien Minds of LLMs" (2026),
which explicitly calls for an empirical program to measure exactly this.
No prior work turns that informal observation into a single, bounded,
falsifiable measurement with controls (the orthogonal test ruling out
information loss; the bottleneck sweep finding the actual boundary).
**The paper's main novelty claim is now: stitchability does not imply
legibility, and this is the first work to measure that gap directly,
isolate why it happens, and find exactly where it breaks** — explicitly
positioned as answering Xeno-Interpretability's call, using the
stitching/relative-representation literature's own methods repurposed for
a question that literature doesn't ask. See the paper draft's Sections
2.5–2.7 and the revised Abstract/Introduction/Conclusion for the full
reframing. Recommended next step: test Moschella et al.'s actual
zero-shot relative-representation method (not just a trained-per-pair
translator) against the trust gap directly — if a published, training-free
technique also closes it, that is an even stronger, more citable result.

## Honest novelty/originality rating (calibrated against a real research bar, not a student-level bar)
- **Core framing (trust gap as functional-vs-legible decoupling, measured
  directly)**: genuinely useful packaging — no paper found combines a
  performance metric and a decodability metric into one gap measurement
  on the same trained system — but this alone is closer to a clean
  *framing* than a deep new finding; related decoupling effects (probe
  selectivity, representation-vs-readout mismatch) are known in the
  broader interpretability literature.
- **Orthogonal-constraint experiment (Exp. 2) and the initial translator
  result (Exp. 4), taken alone**: a sharp reviewer would correctly note
  these are close to expected consequences of linear algebra — a random
  rotation misaligning a fixed linear readout, and a linear map's inverse
  being recoverable by another linear map, are not surprising on their
  own. Presented alone, this caps the paper's novelty at "well-executed
  demonstration of known linear-algebra facts in a new setting."
- **What changes the rating: Experiments 5 and 6.** Testing a genuinely
  nonlinear realignment (Exp. 5) and, especially, finding and
  characterizing the actual boundary where a real information bottleneck
  defeats the fix (Exp. 6) move the paper from "demonstration" to
  "falsifiable, bounded claim." The bottleneck-degradation curve — fix
  essentially perfect down to half the original dimensionality, cracking
  at B=6–4, breaking down at B=2 — is a genuine empirical finding: it is
  not derivable from linear algebra alone, it required training real
  systems and measuring where the degradation actually happens, and it
  gives a concrete, citable boundary condition rather than an unconditional
  claim that "translation always works."
- **Overall, calibrated for a serious research audience (not a
  high-school venue)**: moderate-to-strong novelty, with Experiment 6 as
  the load-bearing result that keeps the paper's central claim
  non-trivial. This is realistically comparable to a solid workshop paper
  at an AI-safety or interpretability venue (e.g. a NeurIPS/ICML
  workshop), PROVIDED the paper is honest that: (a) every system here is
  small and hand-built, not a real pretrained model — attempts to use one
  in this environment were blocked by a sandbox restriction, not
  abandoned by choice; (b) the translators tested are linear or small
  MLPs, not matched to the scale of real LatentMAS-style systems; (c) the
  single most valuable remaining step to raise this further is running
  the same bottleneck/translator protocol on real pretrained model
  hidden states (even a small open model, on a machine where
  `transformers` actually imports), which would convert "a toy mechanism
  that isolates the idea" into "a measurement on an actual neural
  network." Without that, the ceiling on novelty is "an original and
  well-designed synthetic study," which is good but not as strong as a
  result on real model internals would be.

## Files in this project
- `intro_demo_vector.py` — single-network logit-lens demo (the first
  "here's an example vector" proof of concept).
- `experiment1_trust_gap.py` — Experiment 1: the original ~100% trust gap
  under an unconstrained realignment map.
- `orthogonal_realignment_experiment.py` — Experiment 2: the trust gap
  (81.7%) persists even when the realignment map is constrained to be
  orthogonal (provably zero information loss).
- `experiment4_translator_test.py` — Experiment 4: a learned translator,
  trained only on parallel data, fully closes the trust gap (+0.0%) under
  both the unconstrained and orthogonal conditions.
- `experiment3_scale_sweep.py` — Experiment 3: hidden-size scaling sweep,
  H=10–320, all sizes fully converged after fixing weight initialization
  and per-size learning rate/step count. Result: the trust gap holds
  steady in a ~79–95% band across the entire range — no shrinking trend
  with scale.
