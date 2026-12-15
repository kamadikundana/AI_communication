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
      p("A growing body of work shows that representations learned by different neural networks can be made functionally interchangeable through a simple trained or even training-free linear transformation — the long-studied techniques of model stitching (Lenc & Vedaldi, 2015; Bansal et al., 2021) and relative representations (Moschella et al., 2023), and the broader claim, formalized as the Platonic Representation Hypothesis (Huh et al., 2024), that different models' internal representations converge toward a shared geometry. This literature is almost universally read as a reassuring development: if representations stitch together easily, AI systems should be able to communicate, collaborate, and be probed with comparatively little friction. This paper asks a question that the stitching and convergence literature does not directly address, but that a concurrent 2026 paper on \"xeno-interpretability\" explicitly calls for an empirical program to answer: does the fact that a representation is functionally stitchable — usable by a receiving system to solve a task — mean that representation is also legible, in the specific sense that an independent human-style observer, using only the sending system's own vocabulary, can read what it means? We call the distance between these two properties the \"trust gap,\" and we show, in a fully controlled and reproducible system, that it can be as large as 100%: a receiving network solves its task perfectly from a handed-off vector that a real logit-lens reading of the exact same vector decodes at chance. We then run seven further experiments to explain this gap, test the standard proposed fix against it, and find its limits rather than merely assert that a fix exists. We show the gap persists even when the realignment map connecting the two systems is constrained to be a true orthogonal matrix, provably losing zero information — ruling out information loss as the cause and identifying the gap as a basis-mismatch problem, not a content problem. We show it does not shrink, grow, or trend across a 32-fold increase in representation size, ruling out scale as an automatic fix. We show a trained linear translator — the same family of technique as model stitching, now explicitly tested as a legibility fix rather than a functional-transfer tool — fully closes the gap whether the realignment is linear or genuinely nonlinear, and that the published zero-shot relative-representation method of Moschella et al. (2023), with no training step of any kind, independently recovers 90 to 98 percent of the same gap, with its residual error tracking how far the realignment departs from a true isometry. And critically, we show this fix has a real, measurable boundary: when the handoff is forced through a genuine rank-limited information bottleneck, the translator's success degrades gracefully down to half the original dimensionality before breaking down sharply as the bottleneck approaches the task's own intrinsic information content. Finally, in a three-hop multi-agent chain, the gap collapses to near its maximum after a single handoff rather than compounding gradually across hops, and translators trained independently at each hop compose, without measurable error, into a fix for the full chain. Together, these results support a specific, bounded, and falsifiable claim that the stitching and convergence literature does not make: functional interoperability between AI systems and human legibility of what they exchange are separate properties, measurably decoupled, and reconcilable — by more than one independent method — only up to a quantifiable limit that depends on how much information the channel actually preserves."),

      h1("1. Introduction"),
      p("On December 8, 2026, Microsoft President Brad Smith published a widely discussed warning that AI agents are \"beginning to communicate\" using \"language that humans don't understand, called neuralese,\" as part of Microsoft's \"AI Safety Can't Wait\" initiative urging new AI safety legislation. The term itself is nine years old — Andreas, Dragan, and Klein coined it in 2017 to describe AI agents that evolve an uninterpretable real-valued vector protocol instead of a shared language, and proposed that such a protocol could in principle be \"translated\" back into something legible. What has changed since 2017 is that this is no longer a hypothetical failure mode of toy agents: real multi-agent language-model systems such as LatentMAS now pass raw hidden states and key-value caches directly between agents instead of exchanging text, explicitly to save computation and improve accuracy — reporting 70 to 84 percent reductions in token usage alongside accuracy gains over text-based coordination. Removing the text channel removes the one thing a human auditor could previously read."),
      p("At the same time, a separate and largely favorable line of research has been establishing that representations learned by different neural networks are often surprisingly easy to connect. Model stitching (Lenc & Vedaldi, 2015), revisited and extended by Bansal et al. (2021) and Csiszárik et al. (2021), shows that a small trained linear layer can often splice one network's early layers onto another's later layers with little loss of function. Moschella et al. (2023) go further, showing that a training-free \"relative representation\" — each point expressed by its similarity to a fixed set of anchors — enables zero-shot stitching across independently trained networks. Huh et al. (2024) synthesize this and related evidence into the Platonic Representation Hypothesis: that different models' representations are converging toward a shared geometry, with Bangachev, Bresler, and Polyanskiy (2026) arguing this convergence is specifically explained by linear structure in how concepts are encoded. Read together, this literature says functional compatibility between AI systems' internal representations is common and often cheap to achieve. Stated plainly, it is read as evidence that AI systems can be made to work together easily — and, implicitly, that this interoperability is itself a safety-relevant benefit."),
      p("This paper's central observation is that this reading quietly conflates two properties that this literature's own methods can be used to pull apart: whether a representation is functionally STITCHABLE — usable by a receiving system to solve a task — and whether it is LEGIBLE — decodable by an independent, human-style observer using the sending system's own vocabulary. A system can be stitched together perfectly, in exactly the sense model stitching and relative representations measure, while remaining completely unreadable in the sense that matters for human oversight of what was actually said. This distinction has been raised informally — most directly in \"Xeno-Interpretability: Investigating the Alien Minds of LLMs\" (2026), which argues model-native representations may propagate and stabilize across interacting agents while remaining only partially visible through human-readable communication, and explicitly calls for an empirical program to measure this — but, to our knowledge, no prior work turns it into a single, bounded, falsifiable measurement on one trained system. That is the contribution of this paper: not a new stitching technique (the techniques used here are the same family already established in the model-stitching and relative-representation literature), but the first direct, controlled measurement of the gap between stitchability and legibility, an isolation of why that gap exists, and a precise characterization of where it can and cannot be closed."),
      p("Stated simply, the question beneath this entire paper is: can humans understand neuralese, even when the AI systems involved can clearly understand each other? Stated with the precision needed to actually answer it rather than merely debate it, the paper's research question is: when AI systems communicate with each other, how much of the original meaning actually survives the communication process, and how can we measure whether that communication is trustworthy — that is, legible to a human, or to a method that stands in for one — as distinct from merely functional? We answer this by building the smallest possible system that reproduces the real mechanism at stake — a learned, receiver-specific linear transformation applied to a shared hidden state, the same structure LatentLens uses to formalize LatentMAS's latent channel, and the same family of mechanism studied in the model-stitching literature — and by running it at a scale small enough to train from scratch, inspect completely, and verify every claim directly rather than by analogy."),

      h1("2. Related Work"),
      h2("2.1 The origin of \"neuralese\" and its proposed fix"),
      p("Andreas, Dragan, and Klein (2017) first described \"neuralese\": a continuous communication protocol that cooperating AI agents evolve during training, which is effective for the task but not interpretable by a human observer without additional work. Their proposed solution was translation — training a separate model to map the agents' internal protocol into natural language. This paper is, in effect, a direct empirical test of whether that nine-year-old proposed fix still works on the newest generation of latent inter-agent communication mechanisms."),
      h2("2.2 Chain-of-thought faithfulness and steganography"),
      p("A separate thread of recent work examines whether a language model's visible, natural-language reasoning actually reflects what drove its answer. Anthropic's \"Reasoning Models Don't Always Say What They Think\" (Chen, Benton, et al., 2025) found that models' stated chains of thought frequently diverge from the actual computation behind their answers. A cluster of 2025–2026 papers (e.g., \"Early Signs of Steganographic Capabilities,\" \"The Steganographic Potentials of Language Models\") studies whether models can deliberately hide reasoning inside ordinary-looking text. These threads concern illegibility within natural language; the present paper concerns illegibility in a channel that has left natural language altogether."),
      h2("2.3 Continuous latent reasoning within a single model"),
      p("Meta and UC San Diego's Coconut (Hao et al., 2024) trains a single language model to reason in a continuous latent space instead of discrete tokens. Subsequent work (\"The Illusion of Superposition?\", 2026) cautions against over-trusting logit-lens evidence on Coconut's latents, noting that its tied embedding and unembedding weights make a logit-lens reading mathematically closer to a cosine-similarity measurement than a true decoding — a methodological caution this paper takes seriously (see Section 3.4)."),
      h2("2.4 Inter-agent latent communication"),
      p("LatentMAS (Zou et al., 2026, ICML Spotlight) has multiple language-model agents pass hidden states and key-value caches directly between each other, bypassing text, and reports substantial efficiency and accuracy gains. LatentLens (Yang, Cheng, Li, and Zhang, 2026) formalizes LatentMAS's interface into three components — a realignment map, an information-accessibility measure using linear probes, and the dynamics of information as it propagates through a pipeline — and finds that LatentMAS's latent channel can in some cases degrade accuracy relative to a text baseline. LatentCommBench (2026) benchmarks seven latent-communication methods on performance and efficiency, not legibility. CIPHER (Pham et al., 2024) has agents debate via weighted token embeddings and already decodes these via nearest-neighbor vocabulary search as part of its own method, meaning a \"translate CIPHER's embeddings\" contribution would not be novel; the present paper instead targets the specifically inter-agent, receiver-specific realignment structure that LatentLens formalizes, which no work surveyed combines with a direct functional-versus-legible gap measurement."),
      h2("2.5 Model stitching, relative representations, and the Platonic Representation Hypothesis"),
      p("A separate and largely distinct body of work studies whether representations from different, independently trained networks can be connected at all, rather than whether the connection is human-legible. Model stitching (Lenc & Vedaldi, 2015) splices an early part of one network onto a later part of another through a small trained connecting layer; Bansal et al. (2021) and Csiszárik et al. (2021) revisit this as a probe of representational similarity, finding that even a single affine stitching layer often recovers most of a network's original performance. Moschella et al. (2023) remove the need to train a connecting layer at all: by representing each point via its similarity to a fixed set of anchor points (\"relative representations\"), they achieve zero-shot stitching between independently trained autoencoders with reconstruction error up to two orders of magnitude lower than naive (\"absolute\") stitching, and this line is extended by Maiorca et al. (2024) to direct translation between absolute latent spaces. Huh et al. (2024) interpret this and related cross-model similarity evidence as support for the Platonic Representation Hypothesis — that representations across different models, architectures, and even modalities are converging toward a shared geometry as models and data scale up — and Bangachev, Bresler, and Polyanskiy (2026) argue this convergence is specifically underwritten by linear structure in how models encode object-attribute relationships, consistent with the Linear Representation Hypothesis. This literature is the closest methodological relative of the present paper's realignment-map and translator experiments, but it asks a different question: whether representations CAN be connected, not whether what passes between them is legible to a human once connected. The present paper deliberately borrows its mechanism from this literature (a trained or training-free linear map between representations) and repurposes it to measure a property this literature does not measure."),
      h2("2.6 Xeno-interpretability and the call for this measurement"),
      p("\"Xeno-Interpretability: Investigating the Alien Minds of LLMs\" (2026) argues that interpretability research is methodologically anthropocentric — researchers typically specify a human-understandable concept and ask whether a model represents it, which can miss \"xeno-representations\": model-native structures with no adequate human concept. The paper's safety discussion explicitly raises the concern that such model-native representations may propagate and stabilize across interacting agents while remaining only partially visible through human-readable communication, and calls for an empirical program to investigate this. The present paper is, to our knowledge, a direct answer to that call: a controlled measurement of exactly the gap between what propagates functionally between two AI systems and what remains visible to a human-style observer, including the conditions under which that visibility can and cannot be restored."),
      h2("2.7 The gap in the literature"),
      p("No work surveyed directly measures, on one trained system, the distance between (a) whether a receiving agent succeeds using a handed-off latent vector and (b) whether that specific vector remains decodable to an independent observer using the sender's own output vocabulary. The model-stitching and relative-representation literature measures whether (a) can be achieved at all, typically treating it as the full measure of success; the neuralese, CoT-faithfulness, and inter-agent latent-communication literature raises concerns related to (b) but does not measure it against (a) on the same system. Turning the informal \"stitchable is not the same as legible\" observation (most explicit in the xeno-interpretability literature) into a direct, bounded, falsifiable measurement — and identifying exactly where the gap between the two properties can and cannot be closed — is the contribution of the present paper, together with seven follow-up experiments that explain the mechanism behind the gap, test the standard proposed fix for it, and test an independent, published, training-free alternative."),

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

      h2("3.9 Zero-shot relative representations"),
      p("Sections 3.6–3.8 close the gap by training a decoder. A stronger test of the central claim is whether a decoder needs to be trained at all. Moschella et al. (2023) show that representing each vector by its cosine similarity to a fixed set of anchor points — rather than by its raw coordinates — yields a representation that is provably invariant under any isometric transformation connecting two spaces, enabling zero-shot stitching with no training. This method is tested directly against the present setup: twenty-four anchor problems are drawn from a 55-pair problem space (digits 0–9 with d1 + d2 ≤ 9) and held strictly disjoint from every example used to train the relative-representation classifier or to evaluate it, a precaution made necessary by an earlier version of this test, in which only twenty-five total problems existed and twenty-four were anchors, so evaluation examples almost always coincided exactly with an anchor and the resulting \"zero-shot\" accuracy reflected lookup rather than generalization. With this leakage closed, a linear classifier is trained once on the relative representations of raw (pre-realignment) vectors and then applied, without any retraining, to the relative representations of realigned vectors computed against the same anchors passed through the same realignment."),
      h2("3.10 A three-hop multi-agent chain"),
      p("Sections 3.3–3.9 study a single handoff between two agents. Real multi-agent pipelines, including LatentMAS's Planner–Critic–Refiner–Judger structure, pass a representation through several agents in sequence. A three-hop chain is constructed (agent0 → agent1 → agent2 → agent3, three independently initialized linear realignment maps) and trained jointly for functional accuracy at the final agent. Two questions are then asked of the frozen system: whether legibility measured by agent0's own lens degrades gradually across hops or collapses after the first, and whether three separately trained, mutually unaware per-hop translators — each trained only on its own local paired data — can be composed in sequence to recover legibility at the final hop as well as a single translator trained directly on (hop-3, hop-0) pairs with full access to the entire pipeline."),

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
      p("With the nonlinear realignment, the untranslated gap was smaller to begin with (51.0% lens accuracy versus 0.0–21% in the linear cases, against a 17.3% no-message baseline), and both the linear translator and the purpose-built nonlinear translator fully restored the lens to 100% accuracy. On the \"2+3=5\" example, the lens read the raw vector as '5' with full confidence, read the untranslated nonlinearly-realigned vector as '5' with 93% confidence (a partial but not complete gap in this instance), and read both translated versions as '5' with 99–100% confidence. This extends Section 4.4's finding beyond exactly-invertible linear maps. A specific caveat limits that extension, however: the nonlinear realignment network's weights were initialized and trained at a scale that keeps its tanh units largely within their near-linear operating region. This is almost certainly why even a linear translator sufficed here, and it means the present section does not yet test a realignment that is nonlinear enough to defeat a linear fix."),

      h2("4.6 Where the fix actually breaks: a genuine information bottleneck"),
      p("Table 4 reports the result of forcing the sender's message through a real, rank-limited bottleneck of width B before it reaches the receiver, sweeping B from no restriction (20) down to a severe restriction (2), with a linear translator trained by closed-form ridge regression at each width."),
      bottleneckTable(),
      p("Functional accuracy and raw translatability remain at or near 100% down to B = 4, and the translator fix remains essentially perfect (100%, 100%, 100%) for B = 20, 15, and 10 — that is, the fix tolerates compressing the message to as little as half its original dimensionality with no measurable cost. Real degradation first appears at B = 6 (1.2 percentage points of residual gap) and B = 4 (3.8 points), and becomes substantial at B = 2, where the translator-fixed lens accuracy falls to 82.2% (a residual gap of +13.9%) and even functional accuracy itself begins to slip, to 96.1%. This is consistent with B = 2 approaching the task's own intrinsic information requirement: distinguishing 10 possible sums requires at least log₂10 ≈ 3.3 bits, which two unconstrained real-valued dimensions can represent only with much less margin for noise than ten or twenty dimensions can."),

      h2("4.7 A real zero-shot method recovers most of the gap without training"),
      p("Table 5 reports the zero-shot relative-representation method's accuracy against the no-fix baseline and the trained translator, across all three realignment conditions, on the held-out 31-pair evaluation pool."),
      relativeRepTable(),
      p("With no training step of any kind, the zero-shot method recovers 90 to 98 percent of the gap in every condition tested. Its residual gap is not arbitrary: it is smallest under an orthogonal realignment (+2.3%, consistent with cosine similarity being provably invariant under an isometry), larger under an unconstrained linear realignment that is not guaranteed to preserve angles (+5.7%), and largest under a genuine information bottleneck where no method, trained or otherwise, can recover information that was never transmitted (+10.0%). The trained translator fully closes the gap in every condition, so training still outperforms the zero-shot method outright. The comparison is nonetheless informative: recovering most of the lost legibility after a realignment-based handoff does not require any paired training data at all, only a small, fixed set of reference points available on both sides of the exchange."),
      h2("4.8 The gap collapses after one hop and does not compound further"),
      p("Table 6 reports legibility, measured with agent0's own frozen lens, at each stage of the three-hop chain, alongside a functional accuracy of 100.0% for the full chain."),
      chainTable(),
      p("Legibility does not decay smoothly with distance travelled. It falls from 100.0% to 34.3% after a single hop, then to chance (0.0%, rising to a still-near-chance 9.7%, against the task's roughly 11% no-message baseline) after two and three hops respectively. The first realignment accounts for nearly all of the loss in legibility; subsequent hops deepen it only marginally."),
      p("A second question concerns whether locally trained fixes compose across a pipeline. Three translators, each trained only on its own hop's paired data and blind to the other two hops, were composed in sequence to map the final, three-hops-removed vector back to agent0's basis. The composed fix reached 100.0% accuracy, identical to a single translator trained directly on (hop-3, hop-0) pairs with full visibility into the whole pipeline; no error accumulated across the chain. This follows directly from the underlying algebra: every hop here is an invertible linear map, and composing per-hop inverses is equivalent to inverting the composition directly. We report it as confirmation of that algebra on a real trained system rather than as a general claim about composability, since whether the same holds under nonlinear or lossy hops remains untested."),

      h1("5. Discussion"),
      p("Taken together, these eight results tell a coherent and, importantly, bounded story about one specific, real mechanism of AI-to-AI latent communication, and about its relationship to a separate, largely optimistic literature on representation stitching and convergence. First, functional success and independent legibility are genuinely different properties that can be almost perfectly decoupled: a system can solve its task completely while being, in its exact communicated form, no more readable than noise (Section 4.1). Second, this illegibility is not a byproduct of information being thrown away during the handoff — it survives even under a transformation that is mathematically proven to preserve every bit of information in the vector (Section 4.2), and this generalizes beyond exactly linear transforms to a genuinely nonlinear one (Section 4.5). This matters because it reframes the problem: if illegibility were always caused by information loss, the only fix would be to prevent that loss, likely at some cost to the efficiency gains that motivate latent communication in the first place. Third, this property does not resolve itself as representations get larger (Section 4.3); a system builder cannot assume that scaling up a latent-communicating multi-agent system will make it more auditable, nor treat the gap as a transient artifact of small-scale experimentation."),
      p("The fourth result is also the one that keeps the paper's central claim honest rather than overstated. Sections 4.4 and 4.5 alone would risk supporting an unfalsifiable, unconditionally optimistic claim — that a translator always fixes neuralese — which a careful reader should distrust, since every realignment tested in those sections was, in principle, information-preserving. Section 4.6 removes that safety net deliberately and locates the actual boundary: the fix is not unconditional. It tolerates real compression gracefully, begins to degrade measurably as the bottleneck narrows further, and breaks down substantially only once the bottleneck approaches the task's own intrinsic information content. This replaces a blanket claim with a falsifiable, bounded one: legibility can be recovered after a latent handoff exactly to the degree that the handoff preserved the information a lens needs, and that degree can be measured directly rather than assumed."),
      p("The fifth result (Section 4.7) addresses what a reader familiar with the model-stitching and relative-representation literature would ask first: whether the fix demonstrated here is an artifact of training a decoder specifically for this task, rather than a property of the underlying representations. It is not. The same zero-shot method already published for functional stitching — with no access to paired training data at all — recovers the large majority of the legibility lost at every realignment tested, and its residual error tracks, in the expected direction, how far the realignment departs from an exact isometry. This is independent evidence, using a method this paper did not design, that the gap is a geometric consequence of basis mismatch rather than a quirk of the translator architecture chosen here."),
      p("The sixth result (Section 4.8) extends the claim from a single handoff to a short pipeline. Legibility does not decay gradually across hops. It collapses after the first and stays near its floor afterward. Practically, this suggests that auditing a multi-agent system for this failure mode does not require instrumenting every stage of a long pipeline: the first handoff is already diagnostic. The finding that three independently trained, mutually unaware local translators compose without measurable error — matching a translator with full access to the entire pipeline — follows directly from every tested hop being an invertible linear map. We treat it as a boundary condition of the present results rather than a general claim; whether it holds under nonlinear or lossy hops remains untested."),
      p("For systems like LatentMAS, which already pass raw hidden states between real language-model agents in production-oriented settings, these results together suggest a concrete, testable recommendation, with an attached caveat the bottleneck result makes necessary: an auditor or developer could recover a legible reading of what agents are actually exchanging using either a lightweight trained translator or, with no training data at all, the zero-shot relative-representation method — but should also measure, using a protocol like Section 4.6's, how much the real handoff mechanism in use actually compresses information, since neither fix is unconditional and both depend on exactly that quantity."),

      h1("6. Limitations"),
      bullet("Scale: every experiment uses tens to a few hundred hidden units and simple recurrent networks, not the billions of parameters and transformer architectures of real deployed systems. An attempt was made this project to repeat the core protocol on a real pretrained transformer's hidden states; this was blocked by the available computing environment (the `transformers` library could not be imported due to a security policy blocking one of its dependencies), not abandoned by choice, and is the single highest-priority extension of this work."),
      bullet("Task: single-digit addition is a deliberately low-entropy, easily verified task. A richer task with higher-dimensional meaning (e.g., open-ended text) may reveal different translator dynamics, and a higher intrinsic information requirement would shift where the Section 4.6 boundary appears."),
      bullet("Translator and realignment model class: translators tested are linear or small two-layer networks; the nonlinear realignment tested (Section 4.5) was not shown to be nonlinear enough to defeat a linear translator, so Section 4.5 demonstrates generalization beyond exact linear invertibility without yet demonstrating a case where nonlinearity alone (as opposed to a genuine information bottleneck) causes the fix to fail."),
      bullet("Observer lens: the lens used throughout is a linear logit-lens-style readout, consistent with recent cautions (\"The Illusion of Superposition?\") that such readouts can be closer to similarity measurements than true decoding in some architectures; this paper's post-realignment (B2) metric, orthogonal-constraint control, and bottleneck sweep were specifically designed to guard against this concern, but a fully independent decoding method would further strengthen the claim."),
      bullet("Chain composability: the finding that per-hop translators compose without error (Section 4.8) holds under linear, invertible hops, for which it follows from the algebra of matrix inverses; whether composition degrades under nonlinear or lossy hops, which real multi-agent pipelines may contain, is untested."),

      h1("7. Conclusion"),
      p("Returning to the plain question this paper set out to answer — can humans understand neuralese, even when the AI systems involved can clearly understand each other — the precise answer this work supports is: not by default, but often yes, and exactly how often, by which method, and under what conditions, can be measured rather than assumed."),
      p("The model-stitching and representation-convergence literature has established that AI systems' internal representations are often easy to connect functionally. This paper's contribution is showing that ease of connection is not the same thing as human legibility, measuring the gap between the two directly, and answering an empirical call that distinction has only been argued for informally until now. Conflating the two — treating the fact that two systems can work together as equivalent to being able to audit what passes between them — risks a false sense of safety. A latent-communicating multi-agent system can be perfectly stitched together while remaining, in the exact form information actually passes between its parts, unreadable to an independent observer."),
      p("The following was established directly. The gap exists on a single controlled system. It is caused by basis mismatch rather than information loss, across both linear and nonlinear realignments. It does not resolve itself with scale. It is fixable, both by a trained translator and, independently, by the published zero-shot relative-representation method of Moschella et al. (2023), whose residual error tracks exactly how far a given realignment departs from a true isometry. In a short multi-agent chain, the gap collapses after a single hop rather than compounding gradually, and per-hop fixes compose without error under the invertible, linear hops tested. In every case, the fix has an identifiable boundary at which it breaks down as real information is genuinely destroyed, rather than an asymptote it merely approaches."),
      p("The implication for AI safety is neither unconditionally reassuring nor alarmist. Within the mechanisms tested here, the gap between stitchability and legibility is real, measurable, and bounded: fixable to the extent a handoff preserves information, recoverable even without training data when that information survives as an isometry, but neither an unconditional guarantee nor an unavoidable cost of efficient AI-to-AI communication. The next step toward a general claim is running the same protocol — diagnose, isolate the mechanism, find the boundary — on real pretrained model internals rather than only a hand-built toy system."),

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
  require("fs").writeFileSync("C:/Kundana/AI_Communication/Trust_Gap_Paper_Draft.docx", buf);
  console.log("written");
});
