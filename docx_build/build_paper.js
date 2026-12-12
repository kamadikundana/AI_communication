const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  PageOrientation,
} = require("docx");

const FONT = "Times New Roman";

function p(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align || AlignmentType.JUSTIFIED,
    spacing: { after: 200, line: 360 },
    children: Array.isArray(text) ? text : [new TextRun({ text, font: FONT, size: 24, italics: opts.italics, bold: opts.bold })],
  });
}

function h1(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360, after: 160 }, children: [new TextRun({ text, font: FONT })] });
}
function h2(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 140 }, children: [new TextRun({ text, font: FONT })] });
}

function bullet(text) {
  return new Paragraph({
    spacing: { after: 120, line: 360 },
    bullet: { level: 0 },
    children: [new TextRun({ text, font: FONT, size: 24 })],
  });
}

function cell(text, opts = {}) {
  return new TableCell({
    width: { size: opts.width || 1000, type: WidthType.DXA },
    shading: opts.header ? { type: ShadingType.CLEAR, fill: "D9D9D9" } : undefined,
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text, font: FONT, size: 22, bold: !!opts.header })],
    })],
  });
}

function resultsTable() {
  const headers = ["H", "Final Loss", "Functional\nSuccess (A)", "Raw\nTranslatability (B)", "Post-Realignment\nTranslatability (B2)", "Trust Gap\n(A − B2)"];
  const widths = [900, 1500, 1700, 1700, 2000, 1500];
  const rows = [
    ["10", "0.0004", "100.0%", "100.0%", "21.1%", "+78.9%"],
    ["20", "0.0002", "100.0%", "100.0%", "7.6%", "+92.4%"],
    ["40", "0.0002", "100.0%", "100.0%", "20.2%", "+79.8%"],
    ["80", "0.0001", "100.0%", "100.0%", "5.4%", "+94.6%"],
    ["160", "0.0002", "100.0%", "100.0%", "11.4%", "+88.6%"],
    ["320", "0.0003", "100.0%", "100.0%", "6.8%", "+93.2%"],
  ];
  return new Table({
    width: { size: 9300, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((t, i) => cell(t, { header: true, width: widths[i] })) }),
      ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, { width: widths[i] })) })),
    ],
  });
}

function translatorTable() {
  const headers = ["Condition", "Gap Before\nTranslator", "Gap After\nTranslator", "Gap\nClosed"];
  const widths = [3300, 2000, 2000, 2000];
  const rows = [
    ["Unconstrained realignment map", "+100.0%", "+0.0%", "100%"],
    ["Orthogonal realignment map", "+79.0%", "+0.0%", "100%"],
  ];
  return new Table({
    width: { size: 9300, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((t, i) => cell(t, { header: true, width: widths[i] })) }),
      ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, { width: widths[i] })) })),
    ],
  });
}

function nonlinearTable() {
  const headers = ["Metric", "Value"];
  const widths = [5000, 2500];
  const rows = [
    ["Functional success (A)", "100.0%"],
    ["Raw translatability (B)", "100.0%"],
    ["No-fix lens on realigned vector (B2)", "51.0%"],
    ["Linear translator fix", "100.0%"],
    ["Nonlinear translator fix", "100.0%"],
  ];
  return new Table({
    width: { size: 7500, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((t, i) => cell(t, { header: true, width: widths[i] })) }),
      ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, { width: widths[i] })) })),
    ],
  });
}

function bottleneckTable() {
  const headers = ["Bottleneck\nWidth (B)", "Functional\nSuccess", "No-Fix\nLens", "Linear-Translator\nFix", "Gap After\nFix"];
  const widths = [1700, 1700, 1700, 2100, 1700];
  const rows = [
    ["20 (none)", "100.0%", "8.2%", "100.0%", "+0.0%"],
    ["15", "100.0%", "10.6%", "100.0%", "+0.0%"],
    ["10", "100.0%", "4.3%", "100.0%", "+0.0%"],
    ["6", "100.0%", "14.1%", "98.8%", "+1.2%"],
    ["4", "100.0%", "16.9%", "96.2%", "+3.8%"],
    ["2", "96.1%", "21.7%", "82.2%", "+13.9%"],
  ];
  return new Table({
    width: { size: 8900, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((t, i) => cell(t, { header: true, width: widths[i] })) }),
      ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, { width: widths[i] })) })),
    ],
  });
}

const doc = new Document({
  styles: {
    default: {
      document: { run: { font: FONT, size: 24 } },
      heading1: { run: { font: FONT, size: 30, bold: true }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true } },
      heading2: { run: { font: FONT, size: 26, bold: true }, paragraph: { spacing: { before: 280, after: 140 }, keepNext: true } },
    },
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
      },
    },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [new TextRun({ text: "The Trust Gap: Measuring When AI-to-AI Latent Communication Works Without Being Legible", font: FONT, size: 32, bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [new TextRun({ text: "A Controlled Empirical Study of Whether, and When, Humans Can Understand Neuralese", font: FONT, size: 24, italics: true })],
      }),

      h1("Abstract"),
      p("As artificial intelligence systems increasingly communicate with one another through continuous, numerical representations rather than natural language — a phenomenon researchers and industry leaders have begun calling \"neuralese\" — a basic safety question has gone largely unanswered, and it is the question underlying everything in this paper: can humans understand neuralese? Put more precisely, when two AI systems exchange a vector instead of a sentence, how much of the original information actually remains checkable by a human observer, and under what conditions can that legibility be recovered? This paper introduces the \"trust gap\" as a direct, measurable way to answer that underlying question rather than merely speculate about it: the gap is the distinction between two properties of AI communication that are often conflated: functional success (does the receiving system get the right answer from a handed-off vector?) and translatability (can an independent human-style observer, using only the sending system's own output vocabulary, correctly read that same vector — that is, can a human, or a method standing in for one, actually understand it?). Using a controlled, fully-reproducible toy system — two small recurrent neural networks trained end-to-end to solve single-digit addition by passing a hidden-state vector through a learned \"realignment\" map — we demonstrate a trust gap as large as 100%: the receiving network solves the task perfectly while an observer's logit-lens reading of the exact same vector is reduced to chance. We then run four further experiments to explain this gap and, critically, to find its limits rather than merely assert a fix. First, we show the gap persists even when the realignment map is constrained to be a true orthogonal matrix and therefore provably loses zero information, establishing that the illegibility is caused by a mismatch of coordinate basis, not a loss of content. Second, we show the gap does not shrink, grow, or trend in either direction across a 32-fold increase in hidden-state size (10 to 320 units), ruling out the hypothesis that scale alone resolves the problem. Third, we show a trained translator — using only paired examples of aligned and unaligned vectors, with no privileged access to the realignment map itself — fully closes the trust gap when the realignment is linear or a genuinely nonlinear (tanh-based) invertible map. Fourth, and most importantly for the claim's falsifiability, we show this fix has a real, measurable boundary: when the handoff is forced through a genuine rank-limited information bottleneck, the translator's success degrades gracefully as the bottleneck narrows, holding near-perfect down to half the original dimensionality before breaking down sharply as the bottleneck approaches the task's own intrinsic information requirement. Together, these results support a specific, bounded, and falsifiable claim: illegibility in AI-to-AI latent communication, in this mechanism, is a translation problem that is fixable exactly to the extent that the channel preserves information, and whose fixability degrades in a measurable and predictable way as real information is destroyed."),

      h1("1. Introduction"),
      p("On December 8, 2026, Microsoft President Brad Smith published a widely discussed warning that AI agents are \"beginning to communicate\" using \"language that humans don't understand, called neuralese,\" as part of Microsoft's \"AI Safety Can't Wait\" initiative urging new AI safety legislation. The term itself is nine years old — Andreas, Dragan, and Klein coined it in 2017 to describe AI agents that evolve an uninterpretable real-valued vector protocol instead of a shared language, and proposed that such a protocol could in principle be \"translated\" back into something legible. What has changed since 2017 is that this is no longer a hypothetical failure mode of toy agents: real multi-agent language-model systems such as LatentMAS now pass raw hidden states and key-value caches directly between agents instead of exchanging text, explicitly to save computation and improve accuracy — reporting 70 to 84 percent reductions in token usage alongside accuracy gains over text-based coordination. Removing the text channel removes the one thing a human auditor could previously read."),
      p("This creates a genuinely new version of an old concern. The literature on this subject currently splits into two separate lines of work that rarely meet. One line measures whether latent AI-to-AI communication works — whether it improves task accuracy and efficiency (LatentMAS; the LatentCommBench benchmark). A second line measures whether a latent vector is decodable in principle, usually with a linear probe trained specifically to extract some property of interest (LatentLens). Neither line directly measures the distance between these two properties on the same trained system. A system could score well on both measures separately — solve its task, and be shown to be theoretically decodable — while a specific vector actually exchanged between two specific agents during a specific run is not decodable by the sending agent's own means. That is the practical safety question this paper isolates and measures directly: not whether communication works, and not whether a probe can be trained to decode it in the abstract, but whether the receiving system's success and an observer's ability to read the same exchanged vector move together or apart."),
      p("Stated simply, the question beneath this entire paper is: can humans understand neuralese? Stated with the precision needed to actually answer it rather than merely debate it, the paper's research question is: when AI systems communicate with each other, how much of the original meaning actually survives the communication process, and how can we measure whether that communication is trustworthy — that is, legible to a human, or to a method that stands in for one? We answer this by building the smallest possible system that reproduces the real mechanism at stake — a learned, receiver-specific linear transformation applied to a shared hidden state, the same structure LatentLens uses to formalize LatentMAS's latent channel — and by running it at a scale small enough to train from scratch, inspect completely, and verify every claim directly rather than by analogy. Every technical measurement that follows (functional success, translatability, the trust gap itself) is simply a precise, falsifiable way of asking the plain question \"could a human make sense of this\" without relying on intuition to answer it."),

      h1("2. Related Work"),
      h2("2.1 The origin of \"neuralese\" and its proposed fix"),
      p("Andreas, Dragan, and Klein (2017) first described \"neuralese\": a continuous communication protocol that cooperating AI agents evolve during training, which is effective for the task but not interpretable by a human observer without additional work. Their proposed solution was translation — training a separate model to map the agents' internal protocol into natural language. This paper is, in effect, a direct empirical test of whether that nine-year-old proposed fix still works on the newest generation of latent inter-agent communication mechanisms."),
      h2("2.2 Chain-of-thought faithfulness and steganography"),
      p("A separate thread of recent work examines whether a language model's visible, natural-language reasoning actually reflects what drove its answer. Anthropic's \"Reasoning Models Don't Always Say What They Think\" (Chen, Benton, et al., 2025) found that models' stated chains of thought frequently diverge from the actual computation behind their answers. A cluster of 2025–2026 papers (e.g., \"Early Signs of Steganographic Capabilities,\" \"The Steganographic Potentials of Language Models\") studies whether models can deliberately hide reasoning inside ordinary-looking text. These threads concern illegibility within natural language; the present paper concerns illegibility in a channel that has left natural language altogether."),
      h2("2.3 Continuous latent reasoning within a single model"),
      p("Meta and UC San Diego's Coconut (Hao et al., 2024) trains a single language model to reason in a continuous latent space instead of discrete tokens. Subsequent work (\"The Illusion of Superposition?\", 2026) cautions against over-trusting logit-lens evidence on Coconut's latents, noting that its tied embedding and unembedding weights make a logit-lens reading mathematically closer to a cosine-similarity measurement than a true decoding — a methodological caution this paper takes seriously (see Section 3.4)."),
      h2("2.4 Inter-agent latent communication"),
      p("LatentMAS (Zou et al., 2026, ICML Spotlight) has multiple language-model agents pass hidden states and key-value caches directly between each other, bypassing text, and reports substantial efficiency and accuracy gains. LatentLens (Yang, Cheng, Li, and Zhang, 2026) formalizes LatentMAS's interface into three components — a realignment map, an information-accessibility measure using linear probes, and the dynamics of information as it propagates through a pipeline — and finds that LatentMAS's latent channel can in some cases degrade accuracy relative to a text baseline. LatentCommBench (2026) benchmarks seven latent-communication methods on performance and efficiency, not legibility. CIPHER (Pham et al., 2024) has agents debate via weighted token embeddings and already decodes these via nearest-neighbor vocabulary search as part of its own method, meaning a \"translate CIPHER's embeddings\" contribution would not be novel; the present paper instead targets the specifically inter-agent, receiver-specific realignment structure that LatentLens formalizes, which no work surveyed combines with a direct functional-versus-legible gap measurement."),
      h2("2.5 The gap in the literature"),
      p("No work surveyed directly measures, on one trained system, the distance between (a) whether a receiving agent succeeds using a handed-off latent vector and (b) whether that specific vector remains decodable to an independent observer using the sender's own output vocabulary. This is the contribution of the present paper, together with three follow-up experiments that explain the mechanism behind the gap and test the standard proposed fix for it."),

      h1("3. Methods"),
      h2("3.1 Task and architecture"),
      p("All experiments use single-digit addition (two digits from 0–4, formatted as the character string \"d1+d2=\", with the target being the sum, 0–9) as a minimal task with a controllable, low information content — small enough that every claim can be verified by hand. Two small recurrent neural networks, a sender and a receiver, are each built from scratch in NumPy: an embedding lookup, a single tanh-activated hidden layer updated recurrently over the input characters, and a linear output head. No pretrained models, external libraries, or GPU resources are used; every number reported in this paper was produced by code the authors wrote and ran directly."),
      p("The sender reads the problem string character by character and ends with a final hidden-state vector h_sender ∈ ℝᴴ — the AI-to-AI \"message.\" This vector is passed through a learned linear realignment map Wa (an H×H matrix), producing h_aligned = h_sender · Wa, which becomes the receiver's effective input to its own output head. This structure deliberately mirrors LatentLens's formalization of LatentMAS's real latent-handoff mechanism, at a scale that runs on a laptop in minutes rather than requiring a GPU cluster. Both networks and the realignment map are trained jointly end-to-end via manual backpropagation through time, so the sender is free to encode its message however is most useful for the receiver — it is never told, or rewarded, for being human-readable."),
      h2("3.2 Three measurements"),
      p("From one trained system we measure three quantities on held-out problems:"),
      bullet("(A) Functional success — does the receiver predict the correct sum using the real, realigned vector it actually receives?"),
      bullet("(B) Raw translatability — can a lens trained only on the sender's own raw (pre-realignment) vectors, using the sender's own output vocabulary, correctly predict the sum from the raw vector?"),
      bullet("(B2) Post-realignment translatability — does that same frozen lens, never retrained, still work when applied to the realigned vector that the receiver actually used?"),
      p("The trust gap is defined as (A) minus (B2): the difference between whether the communication functionally worked and whether an independent observer, using only the sender's own means of self-expression, could read the exact vector that was actually exchanged."),
      h2("3.3 Orthogonal-constraint experiment"),
      p("To determine whether the trust gap is caused by the realignment map destroying information or merely rotating it into an unfamiliar coordinate basis, a second version of the system constrains Wa to be an orthogonal matrix at every training step. An orthogonal matrix is a pure rotation or reflection: it preserves every vector's length and every pair of vectors' inner product exactly, and its inverse is simply its own transpose. This is enforced using a standard technique for optimization on the orthogonal group: an ordinary gradient step is taken, and the result is then projected back onto the nearest orthogonal matrix via QR decomposition (with a sign correction to make the projection unique). Orthogonality is verified numerically after training by confirming that Wa·Waᵗ equals the identity matrix to within floating-point precision."),
      h2("3.4 A methodological pitfall, and its fix"),
      p("An early version of this experiment initialized the realignment map near the identity matrix (Wa = I + small noise). This produced a misleadingly small trust gap, because a linear probe trained on a high-dimensional vector can trivially succeed at predicting a low-entropy target (here, one of 10 possible sums) almost regardless of whether the representation is meaningfully structured, and because an identity-biased realignment map gives legibility away for free rather than requiring it to be earned. This mirrors a real critique in the literature — \"The Illusion of Superposition?\" (2026) raises the same concern about over-trusting apparent decodability. The fix applied throughout this paper is twofold: initialize the realignment map with no bias toward identity, and always report the post-realignment measurement (B2), not only the raw measurement (B), since B alone cannot reveal a gap introduced by the handoff itself."),
      h2("3.5 Scaling sweep"),
      p("To test whether the trust gap depends on representation size, the system was retrained at six hidden sizes (H = 10, 20, 40, 80, 160, 320), three random seeds each. An initial attempt at this sweep used a fixed weight-initialization standard deviation regardless of H, which caused training to fail outright at H = 160 and H = 320 (final loss above 3.8, near-random accuracy) — because every weight matrix with fan-in H sums H terms, so fixed-variance weights make a unit's pre-activation variance grow with H, driving the tanh nonlinearity into saturation at initialization and preventing gradients from flowing. This was corrected by scaling the initialization standard deviation of every fan-in-H matrix by 1/√H (a standard Xavier-style correction), and by lowering the learning rate and increasing the training steps for the two largest sizes, which had become more sensitive to overshooting once their initial weights were smaller."),
      h2("3.6 Translator experiment"),
      p("To test Andreas et al.'s (2017) proposed fix for neuralese directly, a linear translator D (another H×H matrix) is trained after the sender, receiver, and realignment map are fixed and frozen. Critically, the translator is never given the realignment map's algebraic form; it is trained only on 2,000 paired examples of (h_aligned, h_sender) vectors, by ordinary ridge-regularized least-squares regression — the same information a real-world translator would have access to if it could only observe matched examples of a system's inputs and outputs, not inspect its internals. The frozen observer lens from Section 3.2 is then applied to the translated vector D(h_aligned) and compared to its performance on the untranslated vector."),
      h2("3.7 Nonlinear realignment"),
      p("A natural objection to Section 3.6: Wa is linear, and a linear map that is invertible can, almost by definition, be undone by another linear map, so a successful linear translator risks being a fact about linear algebra rather than about AI communication. To address this directly, the realignment map is replaced with a genuinely nonlinear two-layer network with a tanh nonlinearity in the middle (h_mid = tanh(h_sender·Wa1 + ba1), h_aligned = h_mid·Wa2 + ba2), trained jointly with the sender and receiver exactly as before. Two translators are then tested against this frozen nonlinear system: a linear translator (identical in form to Section 3.6) and a nonlinear translator with the same two-layer tanh architecture, trained only on paired data, with its own independently learned weights."),
      h2("3.8 Locating the boundary: a genuine information bottleneck"),
      p("Sections 3.3–3.7 all test realignments that are, in principle, invertible — no information is necessarily destroyed, so a perfect translator could in principle exist. To find out what actually happens when information is destroyed, the realignment is replaced with a deliberate bottleneck: the sender's H = 20-dimensional vector is projected down to B dimensions and back up to H, via two linear maps (h_bottleneck = h_sender·Wb1 ∈ ℝᴮ, h_aligned = h_bottleneck·Wb2 ∈ ℝᴴ), for B = 20, 15, 10, 6, 4, and 2, with the whole system retrained from scratch at each B (three seeds each). When B is less than H, no translator, however powerful, can recover more than a B-dimensional slice of the original vector — this is a hard information-theoretic limit, not an empirical question. What is empirical is how gracefully functional accuracy, raw legibility, and translator-recovered legibility degrade as B shrinks toward the task's own intrinsic information requirement (the sum has 10 possible values, requiring roughly log₂10 ≈ 3.3 bits). A linear translator is trained at each B using closed-form ridge regression — necessary because gradient-descent training of the translator was found to diverge numerically on the rank-deficient, ill-conditioned regression problem that a narrow bottleneck produces; the closed-form solution is the standard, numerically stable way to solve the same regression and was used throughout."),

      h1("4. Results"),
      h2("4.1 The trust gap exists"),
      p("With an unconstrained realignment map (H = 20), the trained system reached 100% functional accuracy and 100% raw translatability — but only 0.0% post-realignment translatability, against a 17.7% no-message baseline (predicting from a zero vector). On the held-out example problem \"2+3=\", the sender's own lens read the raw vector correctly as '5' with 98% confidence; the same lens, applied to the realigned vector the receiver actually used, was wrong. The resulting trust gap was +100.0%."),
      h2("4.2 The gap is a translation problem, not an information problem"),
      p("With the realignment map constrained to be orthogonal — verified to preserve the identity Wa·Waᵗ = I to within 4.44 × 10⁻¹⁶ — training converged cleanly (average loss 0.0036 over the final 500 steps) with 100% functional accuracy and 100% raw translatability. The frozen lens's accuracy on the orthogonally realigned vector was 18.3%, essentially at the 17.7–20.0% no-message baseline. The trust gap was +81.7%, despite the realignment map being mathematically guaranteed to discard no information whatsoever. This result rules out the explanation that the realignment map is destroying content the lens needs; the information remains fully present in the vector, merely in a coordinate basis the lens was never trained to read."),
      h2("4.3 The gap does not shrink with scale"),
      p("Table 1 reports the fully converged scaling sweep across six hidden sizes."),
      resultsTable(),
      p("All six sizes converged cleanly (final training loss between 0.0001 and 0.0004) with 100% functional accuracy and 100% raw translatability at every size. The trust gap fluctuated between +78.9% and +94.6% across a 32-fold range of hidden-state size, with no monotonic trend in either direction. This pattern is consistent with run-to-run variation in the specific realignment map learned at each size rather than any systematic effect of scale, and supports a clean negative result: within this mechanism, increasing representational capacity does not on its own resolve the trust gap.", {}),

      h2("4.4 A learned translator fully closes the gap"),
      p("Table 2 reports the result of applying a linear translator — trained only on paired examples, with no access to the true realignment map — under both the unconstrained and orthogonal conditions."),
      translatorTable(),
      p("In the unconstrained condition, the translator reduced reconstruction error to 0.26 (mean squared error) against a mean squared vector norm of 16.07, and fully restored the lens's accuracy: the trust gap fell from +100.0% to +0.0%. In the orthogonal condition, the translator achieved a far smaller reconstruction error of 0.0026 against a mean squared norm of 19.10 — consistent with the true inverse of an orthogonal matrix being exactly its own transpose, a much simpler function to learn than the inverse of an arbitrary matrix — and again fully closed the gap, from +79.0% to +0.0%. On the \"2+3=5\" example, the untranslated realigned vector caused the lens to confidently predict the wrong digit in both conditions ('1' and '4' respectively); after translation, the lens correctly predicted '5' with 99–100% confidence in both cases."),

      h2("4.5 The fix generalizes beyond linear maps"),
      p("Table 3 reports the result with a genuinely nonlinear (tanh-based) realignment network in place of the linear map."),
      nonlinearTable(),
      p("With the nonlinear realignment, the untranslated gap was smaller to begin with (51.0% lens accuracy versus 0.0–21% in the linear cases, against a 17.3% no-message baseline), and both the linear translator and the purpose-built nonlinear translator fully restored the lens to 100% accuracy. On the \"2+3=5\" example, the lens read the raw vector as '5' with full confidence, read the untranslated nonlinearly-realigned vector as '5' with 93% confidence (a partial but not complete gap in this instance), and read both translated versions as '5' with 99–100% confidence. This extends Section 4.4's finding beyond exactly-invertible linear maps, though we note the nonlinear realignment network's weights were initialized and trained at a scale that keeps its tanh units largely in their near-linear operating region, which likely explains why even a linear translator sufficed here; it does not yet constitute a test of a realignment that is nonlinear enough to defeat a linear translator."),

      h2("4.6 Where the fix actually breaks: a genuine information bottleneck"),
      p("Table 4 reports the result of forcing the sender's message through a real, rank-limited bottleneck of width B before it reaches the receiver, sweeping B from no restriction (20) down to a severe restriction (2), with a linear translator trained by closed-form ridge regression at each width."),
      bottleneckTable(),
      p("Functional accuracy and raw translatability remain at or near 100% down to B = 4, and the translator fix remains essentially perfect (100%, 100%, 100%) for B = 20, 15, and 10 — that is, the fix tolerates compressing the message to as little as half its original dimensionality with no measurable cost. Real degradation first appears at B = 6 (1.2 percentage points of residual gap) and B = 4 (3.8 points), and becomes substantial at B = 2, where the translator-fixed lens accuracy falls to 82.2% (a residual gap of +13.9%) and even functional accuracy itself begins to slip, to 96.1%. This is consistent with B = 2 approaching the task's own intrinsic information requirement: distinguishing 10 possible sums requires at least log₂10 ≈ 3.3 bits, which two unconstrained real-valued dimensions can represent only with much less margin for noise than ten or twenty dimensions can."),

      h1("5. Discussion"),
      p("Taken together, these six results tell a coherent and, importantly, bounded story about one specific, real mechanism of AI-to-AI latent communication. First, functional success and independent legibility are genuinely different properties that can be almost perfectly decoupled: a system can solve its task completely while being, in its exact communicated form, no more readable than noise (Section 4.1). Second, this illegibility is not a byproduct of information being thrown away during the handoff — it survives even under a transformation that is mathematically proven to preserve every bit of information in the vector (Section 4.2), and this generalizes beyond exactly linear transforms to a genuinely nonlinear one (Section 4.5). This matters because it reframes the problem: if illegibility were always caused by information loss, the only fix would be to prevent that loss, likely at some cost to the efficiency gains that motivate latent communication in the first place. Third, this property does not resolve itself as representations get larger (Section 4.3); a system builder cannot assume that scaling up a latent-communicating multi-agent system will make it more auditable, nor treat the trust gap as a transient artifact of small-scale experimentation."),
      p("The fourth and most important result is also the one that keeps the paper's central claim honest rather than overstated. Sections 4.4 and 4.5 alone would risk supporting an unfalsifiable, unconditionally optimistic claim — \"a translator always fixes neuralese\" — which a careful reader should distrust, since every realignment tested in those sections was, in principle, information-preserving. Section 4.6 removes that safety net on purpose and finds the actual boundary: the translator fix is not unconditional. It tolerates real compression gracefully (essentially perfect down to half the original dimensionality), begins to degrade measurably as the bottleneck narrows further, and breaks down substantially only once the bottleneck approaches the task's own intrinsic information content. This is the paper's strongest contribution, because it replaces a blanket claim with a falsifiable, bounded one: legibility can be recovered after a latent handoff exactly to the degree that the handoff preserved the information a lens needs, and that degree can be measured directly rather than assumed."),
      p("For systems like LatentMAS, which already pass raw hidden states between real language-model agents in production-oriented settings, this suggests a concrete, testable recommendation, with an attached caveat the bottleneck result makes necessary: an auditor or developer could train a lightweight translator from logged (pre-handoff, post-handoff) vector pairs to recover a legible reading of what agents are actually exchanging — but should also measure, using a protocol like Section 4.6's, how much the real handoff mechanism in use actually compresses information, since the translator's reliability is not unconditional and depends on exactly that quantity."),

      h1("6. Limitations"),
      bullet("Scale: every experiment uses tens to a few hundred hidden units and simple recurrent networks, not the billions of parameters and transformer architectures of real deployed systems. An attempt was made this project to repeat the core protocol on a real pretrained transformer's hidden states; this was blocked by the available computing environment (the `transformers` library could not be imported due to a security policy blocking one of its dependencies), not abandoned by choice, and is the single highest-priority extension of this work."),
      bullet("Task: single-digit addition is a deliberately low-entropy, easily verified task. A richer task with higher-dimensional meaning (e.g., open-ended text) may reveal different translator dynamics, and a higher intrinsic information requirement would shift where the Section 4.6 boundary appears."),
      bullet("Translator and realignment model class: translators tested are linear or small two-layer networks; the nonlinear realignment tested (Section 4.5) was not shown to be nonlinear enough to defeat a linear translator, so Section 4.5 demonstrates generalization beyond exact linear invertibility without yet demonstrating a case where nonlinearity alone (as opposed to a genuine information bottleneck) causes the fix to fail."),
      bullet("Observer lens: the lens used throughout is a linear logit-lens-style readout, consistent with recent cautions (\"The Illusion of Superposition?\") that such readouts can be closer to similarity measurements than true decoding in some architectures; this paper's post-realignment (B2) metric, orthogonal-constraint control, and bottleneck sweep were specifically designed to guard against this concern, but a fully independent decoding method would further strengthen the claim."),
      bullet("Single mechanism and single hop: this paper studies one handoff between exactly two agents. Real multi-agent pipelines such as LatentMAS's Planner–Critic–Refiner–Judger structure involve longer chains; whether the trust gap compounds across such a chain, and whether a single translator suffices for a chain, is untested here."),

      h1("7. Conclusion"),
      p("Returning to the plain question this paper set out to answer — can humans understand neuralese — the precise answer this work supports is: not by default, but often yes, and exactly how often can be measured rather than assumed. Functional trustworthiness and auditable trustworthiness are different properties of AI-to-AI communication, and conflating them risks a false sense of safety: a latent-communicating multi-agent system can work perfectly while being, in the exact form information actually passes between its parts, unreadable to an independent observer. This paper measured that gap directly on a single controlled system, showed it is caused by basis mismatch rather than information loss across both linear and nonlinear realignments, showed it does not resolve itself with scale, showed it is practically fixable by a simple translator trained on nothing more than paired observations of the system's own behavior — and, most importantly, located the actual boundary at which that fix breaks down as real information is genuinely destroyed. The central implication for AI safety is neither unconditionally reassuring nor alarmist: within the mechanism tested here, neuralese illegibility is a translation problem with a measurable, bounded fix, not an unconditional guarantee and not an unavoidable cost of efficient AI-to-AI communication. The next step toward a general claim is running the same protocol — diagnose, isolate the mechanism, find the boundary — on real pretrained model internals rather than a hand-built toy system."),

      h1("References"),
      p("Andreas, J., Dragan, A., & Klein, D. (2017). Translating neuralese. Proceedings of the 55th Annual Meeting of the Association for Computational Linguistics (ACL 2017)."),
      p("Chen, Y., Benton, J., et al. (2025). Reasoning models don't always say what they think. arXiv:2505.05410."),
      p("Hao, S., et al. (2024). Training large language models to reason in a continuous latent space. arXiv:2412.06769."),
      p("Pham, C., et al. (2024). Let models speak ciphers: Multiagent debate through embeddings. International Conference on Learning Representations (ICLR 2024). arXiv:2310.06272."),
      p("Smith, B. (2026, December 8). AI safety can't wait [Blog post]. Microsoft."),
      p("Yang, Z., Cheng, K., Li, M., & Zhang, Y. (2026). Rethinking latent interface in multi-agent systems. arXiv:2611.31582."),
      p("Zou, J., et al. (2026). Latent collaboration in multi-agent systems. International Conference on Machine Learning (ICML 2026). arXiv:2511.20639."),
      p("(2026). The illusion of superposition? arXiv:2604.06374."),
      p("(2026). Benchmarking and diagnosing latent communication in multi-agent LLM systems. arXiv:2612.03355."),
    ],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  require("fs").writeFileSync("C:/Kundana/AI_Communication/Trust_Gap_Paper_Draft.docx", buf);
  console.log("written");
});
