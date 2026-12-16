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

function relativeRepTable() {
  const headers = ["Realignment", "No Fix\n(Gap)", "Zero-Shot Fix\n(No Training)", "Trained Translator\nFix"];
  const widths = [2600, 2000, 2400, 2400];
  const rows = [
    ["Orthogonal", "+87.0%", "+2.3%", "−2.0% (noise)"],
    ["Unconstrained linear", "+100.0%", "+5.7%", "+0.0%"],
    ["Lossy bottleneck (B=6/20)", "+100.0%", "+10.0%", "+0.0%"],
  ];
  return new Table({
    width: { size: 9400, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((t, i) => cell(t, { header: true, width: widths[i] })) }),
      ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, { width: widths[i] })) })),
    ],
  });
}

function chainTable() {
  const headers = ["Hops Traversed", "0", "1", "2", "3"];
  const widths = [2600, 1700, 1700, 1700, 1700];
  const rows = [
    ["Legibility (agent0's own lens)", "100.0%", "34.3%", "0.0%", "9.7%"],
  ];
  return new Table({
    width: { size: 9400, type: WidthType.DXA },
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
      p("We argue that functional stitchability and human legibility are distinct properties of AI-to-AI communication, and that conflating them is a mistake the current literature is positioned to make. Recent work on model stitching, relative representations, and the Platonic Representation Hypothesis demonstrates that representations learned by distinct neural networks can frequently be reconciled through a simple, and sometimes entirely training-free, transformation — a finding widely interpreted as reassuring, since AI systems whose representations align so readily ought to communicate and collaborate with correspondingly little friction. A representation may nonetheless be functionally STITCHABLE — exploitable by a receiving system to solve its task — without being LEGIBLE, in the specific sense that an independent, human-style observer can recover its meaning using only the sender's own vocabulary. We term the distance between these properties the trust gap and measure it directly within a controlled, fully reproducible system: a receiving network attains 100% task accuracy from a transmitted vector whose meaning, when read through a logit-lens applied to that same vector, is decoded at chance."),
      p("Seven subsequent experiments characterize this gap rather than simply asserting that a remedy exists. The gap persists when the realignment connecting sender and receiver is constrained to be exactly orthogonal and therefore provably incapable of discarding information, indicating that its origin lies in a mismatch of representational basis rather than in any loss of content; it likewise shows no systematic trend across a thirty-two-fold increase in representation size. A trained linear translator eliminates the gap entirely under both linear and nonlinear realignments, and, independently, the published zero-shot method of Moschella et al. (2023) — which requires no paired training data whatsoever — recovers 90 to 98 percent of the same gap, with its residual error tracking precisely how far a given realignment departs from a true isometry. This capacity to repair the gap is not unconditional: it degrades gracefully as a genuine information bottleneck narrows, then fails abruptly once that bottleneck approaches the task's intrinsic informational requirement. In a three-hop multi-agent chain, legibility collapses to near its eventual floor after a single handoff rather than deteriorating by degrees, and translators trained independently at each hop compose, without measurable error, into a remedy for the entire chain. Collectively, these results indicate that functional stitchability and human legibility constitute separable properties of AI-to-AI communication — a distinction that, to our knowledge, has not previously been measured directly — and that this separation can be reconciled, by more than one independent method, but only up to a bound determined by how much information the communication channel actually preserves."),

      h1("1. Introduction"),
      p("On December 8, 2026, Microsoft President Brad Smith issued a widely reported warning that AI agents are \"beginning to communicate\" using \"language that humans don't understand, called neuralese,\" as part of Microsoft's \"AI Safety Can't Wait\" initiative calling for new AI safety legislation. The term itself is nine years old: Andreas, Dragan, and Klein (2017) coined it to describe AI agents that evolve an uninterpretable, real-valued vector protocol in place of a shared language, and proposed that such a protocol could in principle be translated back into something legible. What has changed since 2017 is that this is no longer a hypothetical failure mode confined to toy agents. Deployed multi-agent language-model systems such as LatentMAS now exchange raw hidden states and key-value caches directly between agents rather than text, explicitly to reduce computational cost and improve accuracy, reporting reductions in token usage of 70 to 84 percent alongside accuracy gains relative to text-based coordination. Eliminating the text channel eliminates the one artifact a human auditor could previously inspect."),
      p("A parallel, and largely optimistic, line of research has independently established that representations learned by different neural networks are often considerably easier to reconcile than one might expect. Model stitching (Lenc & Vedaldi, 2015), subsequently revisited and extended by Bansal et al. (2021) and Csiszárik et al. (2021), demonstrates that a small trained linear layer can frequently splice the early layers of one network onto the later layers of another with little degradation in performance. Moschella et al. (2023) advance this further by showing that a training-free \"relative representation\" — in which each point is expressed through its similarity to a fixed set of anchors — enables zero-shot stitching across independently trained networks. Huh et al. (2024) synthesize this and related evidence into the Platonic Representation Hypothesis, proposing that the internal representations of different models are converging toward a shared underlying geometry, while Bangachev, Bresler, and Polyanskiy (2026) argue that this convergence is specifically underwritten by linear structure in how concepts are encoded. Taken together, this literature suggests that functional compatibility between the internal representations of different AI systems is common and, in many cases, inexpensive to obtain — and, by implication, that such interoperability is itself a safety-relevant benefit."),
      p("The central contention of this paper is that this interpretation quietly conflates two properties which this same body of literature's own methods can be used to disentangle: whether a representation is functionally STITCHABLE — exploitable by a receiving system to accomplish a task — and whether it is LEGIBLE, in the sense of being decodable by an independent, human-style observer using the sending system's own vocabulary. A system may be stitched together with perfect functional success, in precisely the sense that model stitching and relative representations measure, while remaining wholly unreadable in the sense that matters for human oversight of what was actually communicated. This distinction has previously been raised only informally, most directly in \"Xeno-Interpretability: Investigating the Alien Minds of LLMs\" (2026), which argues that model-native representations may propagate and stabilize across interacting agents while remaining only partially visible through human-readable communication, and which explicitly calls for an empirical program to measure this phenomenon. To our knowledge, however, no prior work renders this observation as a single, bounded, falsifiable measurement on one trained system. That is the contribution of the present paper: not a novel stitching technique, since the mechanisms employed here belong to the same family already established in the model-stitching and relative-representation literature, but the first direct, controlled measurement of the gap between stitchability and legibility, together with an account of why that gap arises and a precise characterization of the conditions under which it can and cannot be closed."),
      p("Expressed plainly, the question underlying this entire paper is whether humans can understand neuralese even when the AI systems exchanging it clearly understand one another. Expressed with the precision required to answer rather than merely debate this question, the paper's research question is: when AI systems communicate with one another, how much of the original meaning survives the communication process, and how can one measure whether that communication is trustworthy — that is, legible to a human observer, or to a method standing in for one — as distinct from merely functional? We address this by constructing the smallest system that reproduces the mechanism at stake: a learned, receiver-specific linear transformation applied to a shared hidden state, the same structure LatentLens uses to formalize LatentMAS's latent channel and the same family of mechanism examined in the model-stitching literature. Working at this reduced scale allows every component to be trained from scratch, inspected in full, and every claim verified directly rather than inferred by analogy."),
      p("The contributions of this paper are as follows:"),
      bullet("First, we introduce the trust gap, a direct measurement of the distance between functional stitchability and human legibility on a single trained system, and show that this gap can reach 100% (Section 4.1)."),
      bullet("Second, we show that the gap is caused by a mismatch of representational basis rather than by any loss of information, using a realignment constrained to be exactly orthogonal (Section 4.2), and that this result does not depend on scale (Section 4.3)."),
      bullet("Third, we show that the gap is fully closed by a trained translator under both linear and nonlinear realignments (Sections 4.4–4.5), and, independently, that it is substantially closed by the published zero-shot method of Moschella et al. (2023) without any paired training data (Section 4.7)."),
      bullet("Fourth, we identify the exact boundary at which these remedies fail, by forcing the handoff through a genuine information bottleneck (Section 4.6), and we show that the gap collapses after a single hop in a multi-agent chain rather than compounding gradually, with per-hop remedies composing without error (Section 4.8)."),

      h1("2. Related Work"),
      h2("2.1 The origin of \"neuralese\" and its proposed remedy"),
      p("Andreas, Dragan, and Klein (2017) first characterized \"neuralese\" as a continuous communication protocol that cooperating AI agents evolve during training, effective for the task at hand but not interpretable by a human observer without further intervention. Their proposed remedy was translation: training a separate model to map the agents' internal protocol into natural language. The present paper is, in effect, a direct empirical test of whether that nine-year-old proposal remains viable against the newest generation of latent inter-agent communication mechanisms."),
      h2("2.2 Chain-of-thought faithfulness and steganography"),
      p("A separate line of recent inquiry examines whether a language model's visible, natural-language reasoning genuinely reflects the computation that produced its answer. Anthropic's \"Reasoning Models Don't Always Say What They Think\" (Chen, Benton, et al., 2025) found that models' stated chains of thought frequently diverge from the underlying computation behind their outputs, and a cluster of 2025–2026 papers (e.g., \"Early Signs of Steganographic Capabilities,\" \"The Steganographic Potentials of Language Models\") investigates whether models can deliberately conceal reasoning within ordinary-looking text. These threads concern illegibility that persists within natural language itself; the present paper instead concerns illegibility in a channel that has abandoned natural language altogether."),
      h2("2.3 Continuous latent reasoning within a single model"),
      p("Meta and UC San Diego's Coconut (Hao et al., 2024) trains a single language model to reason within a continuous latent space rather than through discrete tokens. Subsequent work (\"The Illusion of Superposition?\", 2026) cautions against over-trusting logit-lens evidence drawn from Coconut's latents, observing that its tied embedding and unembedding weights render a logit-lens reading mathematically closer to a cosine-similarity measurement than to genuine decoding — a methodological caution this paper takes seriously throughout (see Section 3.4)."),
      h2("2.4 Inter-agent latent communication"),
      p("LatentMAS (Zou et al., 2026, ICML Spotlight) has multiple language-model agents exchange hidden states and key-value caches directly, bypassing text entirely, and reports substantial gains in both efficiency and accuracy. LatentLens (Yang, Cheng, Li, and Zhang, 2026) formalizes LatentMAS's interface into three components — a realignment map, an information-accessibility measure based on linear probes, and the dynamics by which information propagates through a pipeline — and finds that LatentMAS's latent channel can, in certain cases, degrade accuracy relative to a text-based baseline. LatentCommBench (2026) benchmarks seven latent-communication methods on performance and efficiency rather than legibility. CIPHER (Pham et al., 2024) has agents debate via weighted token embeddings and already decodes these through nearest-neighbor vocabulary search as part of its own method, so a contribution limited to translating CIPHER's embeddings would not constitute genuine novelty; the present paper instead targets the inter-agent, receiver-specific realignment structure that LatentLens formalizes, a structure no surveyed work combines with a direct measurement of the gap between functional success and legibility."),
      h2("2.5 Model stitching, relative representations, and the Platonic Representation Hypothesis"),
      p("A separate and largely distinct body of work asks whether representations from different, independently trained networks can be connected at all, rather than whether any such connection is legible to a human observer. Model stitching (Lenc & Vedaldi, 2015) splices an early segment of one network onto a later segment of another through a small trained connecting layer; Bansal et al. (2021) and Csiszárik et al. (2021) revisit this technique as a probe of representational similarity, finding that even a single affine stitching layer often recovers the great majority of a network's original performance. Moschella et al. (2023) dispense with the need to train a connecting layer at all: by representing each point through its similarity to a fixed set of anchor points — \"relative representations\" — they achieve zero-shot stitching between independently trained autoencoders, with reconstruction error up to two orders of magnitude lower than naive, or \"absolute,\" stitching; this line is extended by Maiorca et al. (2024) to direct translation between absolute latent spaces. Huh et al. (2024) interpret this and related cross-model similarity evidence as support for the Platonic Representation Hypothesis, the proposal that representations across different models, architectures, and even modalities converge toward a shared geometry as models and data scale, while Bangachev, Bresler, and Polyanskiy (2026) argue that this convergence is specifically underwritten by linear structure in how models encode object–attribute relationships, consistent with the Linear Representation Hypothesis. This literature constitutes the closest methodological relative of the realignment-map and translator experiments reported here, yet it poses a different question: whether representations CAN be connected, rather than whether what passes between them remains legible to a human once connected. The present paper deliberately adopts its central mechanism — a trained or training-free linear map between representations — from this literature, and repurposes it to measure a property that literature does not itself measure."),
      h2("2.6 Xeno-interpretability and the empirical call this paper answers"),
      p("\"Xeno-Interpretability: Investigating the Alien Minds of LLMs\" (2026) argues that interpretability research is methodologically anthropocentric: researchers typically specify a human-understandable concept in advance and then ask whether a model represents it, a practice that can overlook \"xeno-representations\" — model-native structures for which no adequate human concept exists. Its safety discussion explicitly raises the concern that such model-native representations may propagate and stabilize across interacting agents while remaining only partially visible through human-readable communication, and it calls for an empirical program capable of investigating this concern directly. The present paper is, to our knowledge, a direct response to that call: a controlled measurement of the precise gap between what propagates functionally between two AI systems and what remains visible to a human-style observer, together with the conditions under which that visibility can and cannot be restored."),
      h2("2.7 The gap in the literature"),
      p("No work surveyed directly measures, within a single trained system, the distance between (a) whether a receiving agent succeeds using a handed-off latent vector and (b) whether that same vector remains decodable to an independent observer using the sender's own output vocabulary. The model-stitching and relative-representation literature measures whether (a) can be achieved at all, typically treating this as the complete measure of success. The neuralese, chain-of-thought-faithfulness, and inter-agent latent-communication literatures raise concerns germane to (b), but none measures it against (a) on the same system. This is the gap the present paper addresses: converting the informal observation that stitchability is not the same as legibility — stated most explicitly within the xeno-interpretability literature — into a direct, bounded, falsifiable measurement, and identifying precisely where the gap between these two properties can and cannot be closed. This contribution is realized through seven follow-up experiments that explain the mechanism underlying the gap, test the standard proposed remedy for it, and evaluate an independent, published, training-free alternative."),

      h1("3. Methods"),
      p("The experiments that follow are organized as a deliberate sequence rather than an unordered collection. Sections 3.2 through 3.4 establish that the trust gap exists and rule out an obvious confound. Sections 3.5 through 3.7 characterize the gap's dependence on scale and test the standard remedy — a trained translator — under conditions of increasing generality. Section 3.8 locates the boundary at which that remedy fails, by removing the assumption, implicit in every preceding experiment, that the handoff preserves all information. Sections 3.9 and 3.10 extend the inquiry along two further axes: whether an independent, training-free method yields the same remedy, and whether the gap behaves differently once a single handoff is replaced by a short multi-agent pipeline. Throughout, two properties are kept conceptually distinct and operationalized as follows."),
      p("DEFINITION 1 (Stitchability). A representation h produced by a sender network is STITCHABLE with respect to a receiving network and a task if the receiver, given h (or a transformation of h), predicts the correct output for that task. Stitchability is a purely functional criterion: it is satisfied whenever the receiving system succeeds, irrespective of how h is encoded."),
      p("DEFINITION 2 (Legibility). A representation h is LEGIBLE with respect to an observer O if O, using only its own fixed decoding procedure and no information about the receiving system, correctly recovers the task-relevant content of h. Legibility is a criterion external to the communicating system: it asks whether a third party, standing in for a human auditor, can interpret the exchange without having been shaped by it."),
      p("The trust gap, formalized in Section 3.2, is the quantity by which stitchability exceeds legibility for the same representation on the same trial. A gap of zero indicates that functional success and auditability coincide; a gap near its maximum indicates that the two properties have become almost entirely decoupled."),
      h2("3.1 Task and architecture"),
      p("All experiments employ single-digit addition — two digits drawn from 0–4, formatted as the character string \"d1+d2=\", with the target being their sum, 0–9 — as a minimal task of controllable, low informational content, deliberately chosen so that every claim could be verified by hand. Two small recurrent neural networks, designated sender and receiver, are each constructed from first principles in NumPy, comprising an embedding lookup, a single tanh-activated hidden layer updated recurrently over the input characters, and a linear output head. No pretrained models, external libraries, or GPU resources are employed; every quantity reported in this paper was produced by code written and executed directly by the authors."),
      p("The sender processes the problem string character by character and terminates in a final hidden-state vector h_sender ∈ ℝᴴ, the AI-to-AI \"message.\" This vector is passed through a learned linear realignment map Wa, an H×H matrix, yielding h_aligned = h_sender · Wa, which becomes the receiver's effective input to its own output head. This structure deliberately mirrors LatentLens's formalization of LatentMAS's latent-handoff mechanism, implemented at a scale that completes in minutes on a laptop rather than requiring a GPU cluster. Both networks and the realignment map are trained jointly, end to end, via manual backpropagation through time, leaving the sender free to encode its message in whatever manner best serves the receiver; at no point is it instructed, or rewarded, to remain human-readable."),
      h2("3.2 Three measurements"),
      p("From each trained system, three quantities are measured on held-out problems:"),
      bullet("(A) Functional success — does the receiver predict the correct sum from the real, realigned vector it actually receives?"),
      bullet("(B) Raw translatability — can a lens trained exclusively on the sender's own raw, pre-realignment vectors, using the sender's own output vocabulary, correctly predict the sum from the raw vector?"),
      bullet("(B2) Post-realignment translatability — does that same frozen lens, never retrained, remain accurate when applied to the realigned vector the receiver actually used?"),
      p("The trust gap is defined as (A) minus (B2): the difference between whether communication functionally succeeded and whether an independent observer, relying solely on the sender's own means of self-expression, could recover the meaning of the exact vector that was exchanged."),
      h2("3.3 Orthogonal-constraint experiment"),
      p("To determine whether the trust gap arises because the realignment map destroys information or because it merely rotates that information into an unfamiliar coordinate basis, a second version of the system constrains Wa to be an orthogonal matrix at every training step. An orthogonal matrix effects a pure rotation or reflection: it preserves the length of every vector and the inner product between every pair of vectors exactly, and its inverse is simply its own transpose. This constraint is enforced through a standard technique for optimization over the orthogonal group, whereby an ordinary gradient step is taken and the result projected back onto the nearest orthogonal matrix via QR decomposition, with a sign correction ensuring the projection is unique. Orthogonality is verified numerically after training by confirming that Wa·Waᵗ equals the identity matrix to within floating-point precision."),
      h2("3.4 A methodological pitfall and its correction"),
      p("An early version of this experiment initialized the realignment map near the identity matrix (Wa = I + small noise). This produced a misleadingly small trust gap, for two compounding reasons: a linear probe trained on a high-dimensional vector can trivially succeed at predicting a low-entropy target, such as one of ten possible sums, almost irrespective of whether the underlying representation is meaningfully structured, and an identity-biased realignment map confers legibility gratuitously rather than requiring it to be earned through training. This mirrors a genuine concern raised elsewhere in the literature — \"The Illusion of Superposition?\" (2026) voices an analogous worry about over-trusting apparent decodability. The correction applied throughout the remainder of this paper is twofold: the realignment map is initialized with no bias toward the identity, and the post-realignment measurement (B2) is reported alongside, rather than in place of, the raw measurement (B), since B alone cannot reveal a gap introduced by the handoff itself."),
      h2("3.5 Scaling sweep"),
      p("To examine whether the trust gap depends on representation size, the system was retrained at six hidden sizes (H = 10, 20, 40, 80, 160, 320), each with three random seeds. An initial attempt at this sweep applied a fixed weight-initialization standard deviation irrespective of H, which caused training to fail outright at H = 160 and H = 320, with final loss exceeding 3.8 and near-random accuracy. The underlying cause is that every weight matrix with fan-in H sums H terms, so weights of fixed variance cause a unit's pre-activation variance to grow with H, driving the tanh nonlinearity into saturation at initialization and preventing gradients from propagating. This was corrected by scaling the initialization standard deviation of every fan-in-H matrix by 1/√H, a standard Xavier-style correction, and by lowering the learning rate while extending the number of training steps for the two largest sizes, which had become more susceptible to overshooting once their initial weights were reduced."),
      h2("3.6 Translator experiment"),
      p("To test Andreas et al.'s (2017) proposed remedy for neuralese directly, a linear translator D, a further H×H matrix, is trained after the sender, receiver, and realignment map have been fixed and frozen. The translator is never given the realignment map's algebraic form; it is trained exclusively on 2,000 paired examples of (h_aligned, h_sender) vectors, through ordinary ridge-regularized least-squares regression — precisely the information a real-world translator would possess were it able only to observe matched examples of a system's inputs and outputs, without inspecting its internal mechanics. The frozen observer lens from Section 3.2 is then applied to the translated vector D(h_aligned), and its performance compared against that obtained on the untranslated vector."),
      h2("3.7 Nonlinear realignment"),
      p("A natural objection to Section 3.6 is that Wa is linear, and a linear map that is invertible can, almost by definition, be undone by another linear map; a successful linear translator therefore risks being a fact of linear algebra rather than a finding about AI communication. To address this directly, the realignment map is replaced with a genuinely nonlinear two-layer network incorporating a tanh nonlinearity (h_mid = tanh(h_sender·Wa1 + ba1), h_aligned = h_mid·Wa2 + ba2), trained jointly with the sender and receiver exactly as before. Two translators are then evaluated against this frozen nonlinear system: a linear translator identical in form to that of Section 3.6, and a nonlinear translator sharing the same two-layer tanh architecture but possessing its own independently learned weights, trained solely on paired data."),
      h2("3.8 Locating the boundary: a genuine information bottleneck"),
      p("Sections 3.3 through 3.7 examine realignments that are, in principle, invertible: no information is necessarily destroyed, so a perfect translator could in principle exist. To determine what actually occurs once information is destroyed, the realignment is replaced with a deliberate bottleneck, whereby the sender's twenty-dimensional vector is projected down to B dimensions and back up to twenty (h_bottleneck = h_sender·Wb1 ∈ ℝᴮ, h_aligned = h_bottleneck·Wb2 ∈ ℝᴴ), for B = 20, 15, 10, 6, 4, and 2, with the entire system retrained from scratch at each value of B across three seeds. When B is less than H, no translator, however expressive, can recover more than a B-dimensional slice of the original vector; this follows from an information-theoretic limit rather than from any empirical finding. What remains empirical is the manner in which functional accuracy, raw legibility, and translator-recovered legibility degrade as B shrinks toward the task's intrinsic information requirement, roughly log₂10 ≈ 3.3 bits given the sum's ten possible values. A linear translator is trained at each value of B using closed-form ridge regression, a necessity arising from the fact that gradient-descent training of the translator was found to diverge numerically on the rank-deficient, ill-conditioned regression problem a narrow bottleneck produces; the closed-form solution is the standard, numerically stable means of solving the identical regression and was employed throughout."),
      h2("3.9 Zero-shot relative representations"),
      p("Sections 3.6 through 3.8 close the gap by training a decoder. A more exacting test of the central claim asks whether training a decoder is necessary at all. Moschella et al. (2023) demonstrate that representing each vector by its cosine similarity to a fixed set of anchor points, rather than by its raw coordinates, yields a representation provably invariant under any isometric transformation connecting two spaces, enabling zero-shot stitching with no training whatsoever. This method is evaluated directly against the present setup: twenty-four anchor problems are drawn from a fifty-five-pair problem space (digits 0–9 with d1 + d2 ≤ 9) and held strictly disjoint from every example used either to train the relative-representation classifier or to evaluate it. This precaution was made necessary by an earlier version of the test, in which only twenty-five total problems existed and twenty-four served as anchors, so that evaluation examples almost always coincided exactly with an anchor and the resulting \"zero-shot\" accuracy reflected lookup rather than genuine generalization. With this leakage closed, a linear classifier is trained once on the relative representations of raw, pre-realignment vectors, then applied without retraining to the relative representations of realigned vectors, computed against the same anchors after they have passed through the identical realignment."),
      h2("3.10 A three-hop multi-agent chain"),
      p("Sections 3.3 through 3.9 examine a single handoff between two agents, whereas genuine multi-agent pipelines, including LatentMAS's Planner–Critic–Refiner–Judger structure, pass a representation through several agents in sequence. A three-hop chain is accordingly constructed, comprising agent0 → agent1 → agent2 → agent3 connected by three independently initialized linear realignment maps, and trained jointly for functional accuracy at the final agent. Two questions are then posed of the frozen system: whether legibility, as measured by agent0's own lens, degrades gradually across hops or collapses after the first; and whether three separately trained, mutually unaware per-hop translators, each trained only on its own local paired data, can be composed in sequence to recover legibility at the final hop as effectively as a single translator trained directly on (hop-3, hop-0) pairs with full access to the entire pipeline."),

      h1("4. Results"),
      h2("4.1 The trust gap exists"),
      p("Under an unconstrained realignment map (H = 20), the trained system attained 100% functional accuracy and 100% raw translatability, yet only 0.0% post-realignment translatability, against a 17.7% no-message baseline obtained by predicting from a zero vector. On the held-out example problem \"2+3=\", the sender's own lens correctly read the raw vector as '5' with 98% confidence; applied to the realigned vector the receiver actually used, the identical lens was incorrect. The resulting trust gap was +100.0%."),
      h2("4.2 The gap reflects a translation problem, not an information problem"),
      p("With the realignment map constrained to be orthogonal, verified to preserve the identity Wa·Waᵗ = I to within 4.44 × 10⁻¹⁶, training converged cleanly, with an average loss of 0.0036 over the final 500 steps, to 100% functional accuracy and 100% raw translatability. The frozen lens's accuracy on the orthogonally realigned vector was 18.3%, essentially coincident with the 17.7–20.0% no-message baseline. The trust gap was +81.7%, notwithstanding the fact that the realignment map was mathematically guaranteed to discard no information whatsoever. This result rules out the explanation that the realignment map destroys content the lens requires: the information remains fully present within the vector, merely situated in a coordinate basis the lens was never trained to interpret."),
      h2("4.3 The gap does not diminish with scale"),
      p("Table 1 reports the fully converged scaling sweep across six hidden sizes."),
      resultsTable(),
      p("All six sizes converged cleanly, with final training loss between 0.0001 and 0.0004, to 100% functional accuracy and 100% raw translatability at every size. The trust gap fluctuated between +78.9% and +94.6% across a thirty-two-fold range of hidden-state size, exhibiting no monotonic trend in either direction. This pattern is consistent with run-to-run variation in the particular realignment map learned at each size rather than with any systematic effect of scale, and it supports an unambiguous negative result: within this mechanism, increasing representational capacity does not, on its own, resolve the trust gap.", {}),

      h2("4.4 A learned translator closes the gap completely"),
      p("Table 2 reports the result of applying a linear translator, trained exclusively on paired examples with no access to the true realignment map, under both the unconstrained and orthogonal conditions."),
      translatorTable(),
      p("In the unconstrained condition, the translator reduced reconstruction error to 0.26 (mean squared error) against a mean squared vector norm of 16.07, fully restoring the lens's accuracy and reducing the trust gap from +100.0% to +0.0%. In the orthogonal condition, the translator achieved a substantially smaller reconstruction error of 0.0026 against a mean squared norm of 19.10 — consistent with the true inverse of an orthogonal matrix being exactly its own transpose, a considerably simpler function to learn than the inverse of an arbitrary matrix — and again closed the gap completely, from +79.0% to +0.0%. On the \"2+3=5\" example, the untranslated realigned vector led the lens to predict confidently the wrong digit under both conditions ('1' and '4', respectively); following translation, the lens correctly predicted '5' with 99–100% confidence in both instances."),

      h2("4.5 The fix generalizes beyond linear maps"),
      p("Table 3 reports the result obtained with a genuinely nonlinear, tanh-based realignment network in place of the linear map."),
      nonlinearTable(),
      p("With the nonlinear realignment, the untranslated gap was already smaller at the outset (51.0% lens accuracy, compared with 0.0–21% in the linear cases, against a 17.3% no-message baseline), and both the linear translator and the purpose-built nonlinear translator restored the lens to full 100% accuracy. On the \"2+3=5\" example, the lens read the raw vector as '5' with complete confidence, read the untranslated, nonlinearly realigned vector as '5' with 93% confidence (a partial, though not complete, gap in this instance), and read both translated versions as '5' with 99–100% confidence. This extends the finding of Section 4.4 beyond exactly invertible linear maps. One caveat nonetheless constrains this extension: the nonlinear realignment network's weights were initialized and trained at a scale that keeps its tanh units largely within their near-linear operating region, which almost certainly explains why even a linear translator proved sufficient here. The present section therefore does not yet test a realignment sufficiently nonlinear to defeat a linear remedy."),

      h2("4.6 Where the fix actually fails: a genuine information bottleneck"),
      p("Table 4 reports the result of forcing the sender's message through a real, rank-limited bottleneck of width B before it reaches the receiver, sweeping B from no restriction (20) down to a severe restriction (2), with a linear translator trained by closed-form ridge regression at each width."),
      bottleneckTable(),
      p("Functional accuracy and raw translatability remain at or near 100% down to B = 4, and the translator fix remains essentially perfect — 100%, 100%, 100% — for B = 20, 15, and 10, indicating that the fix tolerates compression of the message to as little as half its original dimensionality without measurable cost. Genuine degradation first emerges at B = 6, a residual gap of 1.2 percentage points, and at B = 4, a residual gap of 3.8 points, becoming substantial at B = 2, where the translator-fixed lens accuracy falls to 82.2% (a residual gap of +13.9%) and functional accuracy itself begins to slip, to 96.1%. This pattern is consistent with B = 2 approaching the task's intrinsic information requirement: distinguishing ten possible sums requires at least log₂10 ≈ 3.3 bits, a quantity that two unconstrained real-valued dimensions can represent only with substantially less margin for noise than ten or twenty dimensions afford."),

      h2("4.7 A genuine zero-shot method recovers most of the gap without training"),
      p("Table 5 reports the zero-shot relative-representation method's accuracy relative to the no-fix baseline and the trained translator, across all three realignment conditions, on the held-out thirty-one-pair evaluation pool."),
      relativeRepTable(),
      p("With no training step of any kind, the zero-shot method recovers 90 to 98 percent of the gap under every condition tested. Its residual gap is not arbitrary: it is smallest under an orthogonal realignment (+2.3%, consistent with cosine similarity being provably invariant under an isometry), larger under an unconstrained linear realignment that carries no guarantee of preserving angles (+5.7%), and largest under a genuine information bottleneck, where no method, trained or otherwise, can recover information that was never transmitted (+10.0%). The trained translator closes the gap completely under every condition, so training still outperforms the zero-shot method outright. The comparison nevertheless remains informative: recovering the great majority of legibility lost after a realignment-based handoff does not require any paired training data at all, only a small, fixed set of reference points available on both sides of the exchange."),
      h2("4.8 The gap collapses after a single hop and does not compound further"),
      p("Table 6 reports legibility, as measured by agent0's own frozen lens, at each stage of the three-hop chain, alongside a functional accuracy of 100.0% for the chain as a whole."),
      chainTable(),
      p("Legibility does not decay smoothly with distance travelled. It falls from 100.0% to 34.3% after a single hop, then to chance, 0.0%, rising to a still-near-chance 9.7%, against the task's approximately 11% no-message baseline, after two and three hops respectively. The first realignment accounts for nearly the entirety of the loss in legibility; subsequent hops deepen it only marginally."),
      p("A further question concerns whether locally trained remedies compose across a pipeline. Three translators, each trained solely on its own hop's paired data and blind to the other two hops, were composed in sequence to map the final, three-hops-removed vector back to agent0's basis. The composed fix reached 100.0% accuracy, identical to that of a single translator trained directly on (hop-3, hop-0) pairs with full visibility into the entire pipeline; no error accumulated across the chain. This follows directly from the underlying algebra: every hop here constitutes an invertible linear map, and composing per-hop inverses is equivalent to inverting the composition directly. Whether the same holds under nonlinear or lossy hops remains untested."),

      h1("5. Discussion"),
      p("Taken together, these eight results tell a coherent and bounded story about one specific mechanism of AI-to-AI latent communication, and about its relationship to a separate, largely optimistic literature on representation stitching and convergence. Functional success and independent legibility are genuinely distinct properties. They can be almost perfectly decoupled: a system can solve its task completely while remaining, in the exact form it communicates, no more informative than noise (Section 4.1). This illegibility is not a byproduct of information discarded during the handoff; it survives even under a transformation mathematically proven to preserve every bit of information within the vector (Section 4.2), and this persistence generalizes beyond exactly linear transforms to a genuinely nonlinear one (Section 4.5). The distinction matters because it reframes the underlying problem. Were illegibility invariably caused by information loss, the only remedy would be to prevent that loss, likely at some cost to the efficiency gains that motivate latent communication in the first place. Nor does this property resolve itself as representations grow larger (Section 4.3); a system designer cannot assume that scaling a latent-communicating multi-agent system will render it more auditable, nor treat the gap as a transient artifact of small-scale experimentation."),
      p("A further result is the one that keeps the paper's central claim honest rather than overstated. Sections 4.4 and 4.5 alone would risk supporting an unfalsifiable, unconditionally optimistic claim — that a translator invariably remedies neuralese — which a careful reader should treat with suspicion, given that every realignment examined in those sections was, in principle, information-preserving. Section 4.6 removes that safety net deliberately and locates the actual boundary: the remedy is not unconditional. It tolerates genuine compression gracefully, begins to degrade measurably once the bottleneck narrows further, and fails substantially only as the bottleneck approaches the task's intrinsic informational content. This replaces a sweeping claim with a falsifiable, bounded one: legibility can be recovered following a latent handoff precisely to the extent that the handoff preserved the information a lens requires, and that extent can be measured directly rather than assumed."),
      p("A separate result (Section 4.7) addresses what a reader versed in the model-stitching and relative-representation literature would ask first: whether the remedy demonstrated here is merely an artifact of training a decoder specifically for this task, rather than a genuine property of the underlying representations. It is not. The identical zero-shot method already published for functional stitching, requiring no access to paired training data whatsoever, recovers the great majority of the legibility lost under every realignment examined, and its residual error tracks, in the expected direction, how far the realignment departs from an exact isometry. This constitutes independent evidence, obtained through a method this paper did not itself design, that the gap arises from a geometric consequence of basis mismatch rather than from any idiosyncrasy of the translator architecture adopted here."),
      p("A sixth result (Section 4.8) extends the claim from a single handoff to a short pipeline. Legibility does not decay gradually across hops; it collapses after the first and remains near its floor thereafter. In practical terms, this suggests that auditing a multi-agent system for this specific failure mode need not require instrumenting every stage of an extended pipeline, since the first handoff alone is already diagnostic. The finding that three independently trained, mutually unaware local translators compose without measurable error, matching a translator afforded full access to the entire pipeline, follows directly from every tested hop constituting an invertible linear map. This is a boundary condition of the present results, not a general claim: whether it continues to hold under nonlinear or lossy hops remains untested."),
      p("For systems such as LatentMAS, which already exchange raw hidden states between language-model agents in production-oriented settings, these results jointly suggest a concrete and testable recommendation, tempered by a caveat the bottleneck result renders necessary: an auditor or developer could recover a legible reading of what agents are actually exchanging using either a lightweight trained translator or, absent any training data, the zero-shot relative-representation method, but should additionally measure, following a protocol such as that of Section 4.6, how much the real handoff mechanism in use actually compresses information, since neither remedy is unconditional and both depend on precisely that quantity."),

      h1("6. Limitations"),
      bullet("Scale: every experiment employs tens to a few hundred hidden units and simple recurrent networks, not the billions of parameters and transformer architectures characteristic of deployed systems. An attempt was made within this project to repeat the core protocol on a real pretrained transformer's hidden states; this attempt was obstructed by constraints of the available computing environment — the `transformers` library could not be imported owing to a security policy blocking one of its dependencies — rather than abandoned by choice, and remains the highest-priority extension of this work."),
      bullet("Task: single-digit addition was deliberately selected as a low-entropy, readily verified task. A richer task of higher-dimensional meaning, such as open-ended text, may reveal different translator dynamics, and a higher intrinsic information requirement would shift the location of the boundary identified in Section 4.6."),
      bullet("Translator and realignment model class: the translators examined here are linear or small two-layer networks; the nonlinear realignment tested in Section 4.5 was not shown to be sufficiently nonlinear to defeat a linear translator, so that section demonstrates generalization beyond exact linear invertibility without yet demonstrating a case in which nonlinearity alone, as distinct from a genuine information bottleneck, causes the remedy to fail."),
      bullet("Observer lens: the lens employed throughout is a linear, logit-lens-style readout, consistent with recent cautions (\"The Illusion of Superposition?\") that such readouts can, in certain architectures, more closely resemble similarity measurements than genuine decoding; the post-realignment (B2) metric, orthogonal-constraint control, and bottleneck sweep introduced in this paper were specifically designed to guard against this concern, though a fully independent decoding method would strengthen the claim further."),
      bullet("Chain composability: the finding that per-hop translators compose without error (Section 4.8) holds under linear, invertible hops, for which it follows directly from the algebra of matrix inverses; whether composition degrades under nonlinear or lossy hops, which genuine multi-agent pipelines may contain, remains untested."),

      h1("7. Conclusion"),
      p("Returning to the plain question with which this paper began — whether humans can understand neuralese even when the AI systems exchanging it clearly understand one another — the precise answer this work supports is that they cannot by default, but frequently can, and that exactly how often, by which method, and under what conditions, is a matter that can be measured rather than assumed."),
      p("The model-stitching and representation-convergence literature has established that the internal representations of AI systems are often readily connected in a functional sense. The contribution of this paper is to show that such ease of connection is not equivalent to human legibility, to measure the gap between the two directly, and to answer an empirical call that this distinction has, until now, only been argued for informally. Conflating the two properties — treating the fact that two systems can function together as equivalent to the capacity to audit what passes between them — risks a false sense of security. A latent-communicating multi-agent system may be stitched together with perfect functional success while remaining, in the exact form through which information passes between its components, unreadable to an independent observer."),
      p("The following findings were established directly. The gap exists within a single controlled system. It arises from basis mismatch rather than information loss, across both linear and nonlinear realignments. It does not resolve itself with scale. It is remediable, both by a trained translator and, independently, by the published zero-shot relative-representation method of Moschella et al. (2023), whose residual error tracks precisely how far a given realignment departs from a true isometry. Within a short multi-agent chain, the gap collapses after a single hop rather than compounding gradually, and per-hop remedies compose without error under the invertible, linear hops examined. In every instance, the remedy possesses an identifiable boundary at which it fails as real information is genuinely destroyed, rather than an asymptote it merely approaches."),
      p("The implication for AI safety is neither unconditionally reassuring nor alarmist. Within the mechanisms examined here, the gap between stitchability and legibility is real, measurable, and bounded: remediable to the extent that a handoff preserves information, recoverable even absent training data when that information survives as an isometry, yet neither an unconditional guarantee nor an unavoidable cost of efficient AI-to-AI communication. The next step toward a more general claim is to apply the same protocol — diagnose the gap, isolate its mechanism, and locate its boundary — to real pretrained model internals, rather than to a hand-constructed system alone."),

      h1("References"),
      p("Andreas, J., Dragan, A., & Klein, D. (2017). Translating neuralese. Proceedings of the 55th Annual Meeting of the Association for Computational Linguistics (ACL 2017)."),
      p("Bangachev, K., Bresler, G., & Polyanskiy, Y. (2026). Representation alignment rests on linear structure. arXiv:2605.28870."),
      p("Bansal, Y., Nakkiran, P., & Barak, B. (2021). Revisiting model stitching to compare neural representations. arXiv:2106.07682."),
      p("Chen, Y., Benton, J., et al. (2025). Reasoning models don't always say what they think. arXiv:2505.05410."),
      p("Csiszárik, A., Kőrösi-Szabó, P., Matszangosz, Á., Papp, G., & Varga, D. (2021). Similarity and matching of neural network representations. Advances in Neural Information Processing Systems (NeurIPS 2021)."),
      p("Hao, S., et al. (2024). Training large language models to reason in a continuous latent space. arXiv:2412.06769."),
      p("Huh, M., Cheung, B., Wang, T., & Isola, P. (2024). The platonic representation hypothesis. Proceedings of the International Conference on Machine Learning (ICML 2024). arXiv:2405.07987."),
      p("Lenc, K., & Vedaldi, A. (2015). Understanding image representations by measuring their equivariance and equivalence. IEEE Conference on Computer Vision and Pattern Recognition (CVPR 2015)."),
      p("Maiorca, V., Moschella, L., Fumero, M., Norelli, A., Locatello, F., & Rodolà, E. (2024). Latent space translation via inverse relative projection. arXiv:2406.15057."),
      p("Moschella, L., Maiorca, V., Fumero, M., Norelli, A., Locatello, F., & Rodolà, E. (2023). Relative representations enable zero-shot latent space communication. International Conference on Learning Representations (ICLR 2023)."),
      p("Pham, C., et al. (2024). Let models speak ciphers: Multiagent debate through embeddings. International Conference on Learning Representations (ICLR 2024). arXiv:2310.06272."),
      p("Smith, B. (2026, December 8). AI safety can't wait [Blog post]. Microsoft."),
      p("Xeno-interpretability: Investigating the alien minds of LLMs. (2026). arXiv:2609.20408."),
      p("Yang, Z., Cheng, K., Li, M., & Zhang, Y. (2026). Rethinking latent interface in multi-agent systems. arXiv:2611.31582."),
      p("Zou, J., et al. (2026). Latent collaboration in multi-agent systems. International Conference on Machine Learning (ICML 2026). arXiv:2511.20639."),
      p("(2026). The illusion of superposition? arXiv:2604.06374."),
      p("(2026). Benchmarking and diagnosing latent communication in multi-agent LLM systems. arXiv:2612.03355."),
    ],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  require("fs").writeFileSync("C:/Kundana/AI_Communication/Trust_Gap_Manuscript_Final.docx", buf);
  console.log("written");
});
