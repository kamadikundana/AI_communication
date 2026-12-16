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
        children: [new TextRun({ text: "Stitchable but Not Legible: Measuring the Gap Between Functional Success and Human-Readable Meaning in AI-to-AI Latent Communication", font: FONT, size: 32, bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [new TextRun({ text: "A Controlled Study of Neuralese, Representation Alignment, and the Limits of Translation", font: FONT, size: 24, italics: true })],
      }),

      h1("Abstract"),
      p("When two artificial neural networks exchange continuous vector representations rather than natural language, a question of practical consequence arises: does the fact that such an exchange functions correctly entitle an observer to conclude that its content is interpretable? A substantial literature on model stitching, relative representations, and the Platonic Representation Hypothesis has established that the internal representations of distinct neural networks can often be reconciled by a simple, and in some cases training-free, transformation, a finding generally taken as evidence that AI systems communicate and cooperate with little inherent friction. This paper distinguishes two properties that the prevailing interpretation of that literature treats as if they were one. A representation is STITCHABLE with respect to a receiving system if that system can use it to solve its task; the same representation is LEGIBLE with respect to an observer if that observer, applying only its own fixed decoding procedure, can recover the representation's task-relevant content. We refer to the magnitude by which stitchability exceeds legibility as the trust gap, and we measure it directly on a controlled, fully reproducible system: a receiving network attains perfect task accuracy from a transmitted vector that a logit-lens reading of that identical vector decodes at the level of chance."),
      p("Seven subsequent experiments establish the properties of this gap rather than presupposing a remedy for it. The gap is unaffected by constraining the realignment between sender and receiver to be exactly orthogonal, a transformation provably incapable of discarding information, which locates the cause of illegibility in a mismatch of representational basis rather than in any loss of content; the gap likewise exhibits no systematic dependence on representation size across a thirty-two-fold range. A trained linear translator closes the gap completely, under both linear and nonlinear realignments alike, and the published zero-shot procedure of Moschella et al. (2023) achieves 90 to 98 percent of the same closure without any paired training data, its residual error scaling with the realignment's departure from a true isometry. Neither remedy, however, is unconditional: as the handoff is forced through a genuine, rank-limited information bottleneck, performance degrades gracefully at first and then fails sharply once the bottleneck approaches the task's intrinsic informational requirement. Within a three-hop multi-agent chain, legibility collapses toward its asymptotic floor after the first handoff rather than deteriorating in proportion to distance travelled, and translators trained independently at each hop compose, without measurable degradation, into a remedy for the chain as a whole. Together, these findings establish that functional stitchability and human legibility are empirically separable properties of AI-to-AI communication, a distinction that, to our knowledge, this paper is the first to render as a direct and bounded measurement, and show that the separation can be reconciled by more than one method but only to the extent that the communication channel preserves the information a decoder requires."),

      h1("1. Introduction"),
      p("A warning issued by Microsoft President Brad Smith on December 8, 2026, as part of the company's \"AI Safety Can't Wait\" initiative, stated that AI agents are \"beginning to communicate\" in \"language that humans don't understand, called neuralese.\" The term predates this warning by nine years: Andreas, Dragan, and Klein (2017) introduced it to describe the uninterpretable, real-valued vector protocols that cooperating AI agents evolve in place of a shared language, and proposed translation, training a separate model to map that protocol into natural language, as its remedy. What distinguishes the present moment from 2017 is that this is no longer confined to small, illustrative agents. Deployed multi-agent language-model systems, LatentMAS foremost among them, now exchange raw hidden states and key-value caches directly between agents instead of text, explicitly to reduce computational cost and improve accuracy, with reported reductions in token usage of 70 to 84 percent alongside gains in accuracy over text-mediated coordination. The elimination of the text channel removes the one artifact a human auditor had previously been able to inspect."),
      p("A second, largely unconnected line of inquiry has in parallel established that the internal representations of distinct neural networks are frequently easier to reconcile than their independent training histories might suggest. Lenc and Vedaldi (2015) introduced model stitching, later revisited and extended by Bansal et al. (2021) and Csiszárik et al. (2021), who showed that a small trained linear layer can often splice the early layers of one network onto the later layers of another with minimal loss of performance. Moschella et al. (2023) extended this further, demonstrating that a training-free \"relative representation,\" in which each point is expressed through its similarity to a fixed set of anchors, permits zero-shot stitching between independently trained networks. Huh et al. (2024) synthesized this and related evidence into the Platonic Representation Hypothesis, the proposal that the representations learned by different models converge toward a shared underlying geometry as scale increases, and Bangachev, Bresler, and Polyanskiy (2026) subsequently argued that this convergence is specifically attributable to linear structure in how concepts are encoded. The cumulative implication of this literature is that functional compatibility between the internal representations of different AI systems is common, often inexpensive to obtain, and, by extension, itself a safety-relevant virtue."),
      p("This paper argues that the implication just described rests on a conflation the literature's own methods are well suited to dispel. Whether a representation is functionally STITCHABLE, exploitable by a receiving system to accomplish a task, is a different question from whether that representation is LEGIBLE, decodable by an independent, human-style observer using the sending system's own vocabulary. A representation can be stitched with perfect functional success, in exactly the sense that model stitching and relative representations measure success, while remaining entirely opaque in the sense relevant to human oversight of what was actually exchanged. The distinction has been raised before, but only informally: \"Xeno-Interpretability: Investigating the Alien Minds of LLMs\" (2026) argues that model-native representations may propagate and stabilize across interacting agents while remaining only partially visible through human-readable communication, and explicitly calls for an empirical program capable of measuring this. To our knowledge, no prior work has converted that call into a single, bounded, falsifiable measurement on one trained system. Doing so is the contribution of this paper. The mechanism used here is not novel in itself, drawing as it does on the same family of linear and training-free maps already established in the stitching literature; the contribution instead lies in what that mechanism is used to measure, and in the precise account that follows of why the resulting gap arises and under what conditions it can and cannot be closed."),
      p("In its simplest form, the question this paper investigates is whether humans can understand neuralese even when the AI systems producing it understand one another perfectly well. Rendered precisely enough to admit an answer rather than further debate, the question becomes: how much of the meaning exchanged between two AI systems survives the act of communication, and by what means can one measure whether that communication is legible to a human, or to a method standing in for one, as distinct from whether it merely functions? The approach taken here is to construct the smallest system that instantiates the mechanism at issue, a learned, receiver-specific linear transformation of a shared hidden state, structurally identical to the realignment map LatentLens uses to formalize LatentMAS's own latent channel, and to study it at a scale small enough that every component can be trained from first principles, inspected exhaustively, and every resulting claim verified directly rather than inferred by analogy to a larger system."),
      p("The contributions of the present study are fourfold."),
      bullet("The trust gap is introduced as a direct measurement of the distance between functional stitchability and human legibility within a single trained system, and shown to reach 100% under an unconstrained realignment (Section 4.1)."),
      bullet("The gap is shown to originate in a mismatch of representational basis rather than in any loss of information, through a realignment constrained to be exactly orthogonal (Section 4.2), and shown to persist unchanged across a thirty-two-fold range of representation size (Section 4.3)."),
      bullet("The gap is shown to be fully closed by a trained translator under both linear and nonlinear realignments (Sections 4.4–4.5), and, independently, substantially closed by the published zero-shot method of Moschella et al. (2023) in the complete absence of paired training data (Section 4.7)."),
      bullet("The precise boundary at which these remedies fail is located, by forcing the handoff through a genuine information bottleneck (Section 4.6), and the gap is shown to collapse after a single hop in a multi-agent chain rather than to compound with distance, with per-hop remedies composing without error across that chain (Section 4.8)."),

      h1("2. Related Work"),
      h2("2.1 Neuralese and its proposed remedy"),
      p("Andreas, Dragan, and Klein (2017) coined \"neuralese\" to describe a continuous communication protocol that cooperating AI agents evolve during training: effective for the task at hand, but opaque to a human observer absent further intervention. Their proposed remedy, training a separate translator to render that protocol in natural language, has not, to our knowledge, previously been tested against the generation of inter-agent communication mechanisms now in use. The present paper undertakes precisely that test."),
      h2("2.2 Faithfulness and concealment within natural language"),
      p("A related but distinct line of work asks whether a language model's visible, natural-language reasoning reflects the computation that actually produced its answer. Chen, Benton, and colleagues (2025) found that models' stated chains of thought frequently diverge from the computation underlying their outputs, and a cluster of papers published in 2025 and 2026 examines whether models can deliberately conceal reasoning within text that otherwise appears unremarkable. These findings concern illegibility that arises within natural language itself; the illegibility examined in the present paper arises in a channel that has dispensed with natural language altogether."),
      h2("2.3 Reasoning in a continuous latent space"),
      p("Hao et al. (2024), working at Meta and UC San Diego, trained a single language model, Coconut, to reason within a continuous latent space in place of discrete tokens. A subsequent critique, \"The Illusion of Superposition?\" (2026), cautions against over-trusting logit-lens readings of Coconut's latents, observing that its tied embedding and unembedding weights render such readings closer, mathematically, to a cosine-similarity measurement than to genuine decoding. This caution is taken seriously throughout the present study (Section 3.4)."),
      h2("2.4 Latent communication between agents"),
      p("LatentMAS (Zou et al., 2026) allows multiple language-model agents to exchange hidden states and key-value caches directly, bypassing text entirely, with reported gains in both computational efficiency and task accuracy. Yang, Cheng, Li, and Zhang (2026) formalize LatentMAS's interface as LatentLens, decomposing it into a realignment map, an information-accessibility measure based on linear probing, and the dynamics by which information propagates through a multi-stage pipeline, and find that the resulting latent channel can, in some circumstances, underperform a text-based baseline. A 2026 benchmark, LatentCommBench, evaluates seven latent-communication methods on performance and efficiency rather than legibility. CIPHER (Pham et al., 2024) allows agents to debate through weighted token embeddings and already decodes these via nearest-neighbor vocabulary search as an integral part of its own method, so that a contribution restricted to translating CIPHER's embeddings would not constitute genuine novelty. The present paper instead targets the inter-agent, receiver-specific realignment that LatentLens formalizes, a structure no work surveyed here pairs with a direct measurement of the gap between functional success and legibility."),
      h2("2.5 Model stitching, relative representations, and representational convergence"),
      p("A distinct body of work asks whether representations from independently trained networks can be connected at all, rather than whether any resulting connection is legible to a human observer. Lenc and Vedaldi (2015) introduced model stitching, splicing an early segment of one network onto a later segment of another through a small trained connecting layer; Bansal et al. (2021) and Csiszárik et al. (2021) revisited the technique as a probe of representational similarity and found that a single affine stitching layer often recovers the great majority of a network's original performance. Moschella et al. (2023) removed the need to train a connecting layer at all, representing each point by its similarity to a fixed set of anchors and thereby achieving zero-shot stitching between independently trained autoencoders with reconstruction error up to two orders of magnitude below naive stitching; Maiorca et al. (2024) extended this approach to direct translation between absolute latent spaces. Huh et al. (2024) interpreted this and related evidence as support for the Platonic Representation Hypothesis, and Bangachev, Bresler, and Polyanskiy (2026) argued that the convergence it describes is specifically underwritten by linear structure in how models encode object–attribute relationships, consistent with the Linear Representation Hypothesis. This body of work is the closest methodological relative of the realignment and translator experiments reported here, but it asks a different question: whether representations can be connected at all, not whether what passes between them remains legible once connected. The present paper adopts its central mechanism, a trained or training-free linear map between representations, from this literature, and repurposes that mechanism to measure a property the literature itself does not measure."),
      h2("2.6 Xeno-interpretability"),
      p("\"Xeno-Interpretability: Investigating the Alien Minds of LLMs\" (2026) contends that interpretability research is methodologically anthropocentric: investigators typically specify a human-understandable concept in advance and then test whether a model represents it, a practice liable to overlook \"xeno-representations,\" model-native structures for which no adequate human concept exists. Its discussion of safety implications raises the concern that such representations may propagate and stabilize across interacting agents while remaining only partially visible through human-readable communication, and calls explicitly for an empirical program to investigate this directly. The present paper is, to our knowledge, a direct response to that call."),
      h2("2.7 The resulting gap"),
      p("No work surveyed here measures, within a single trained system, the distance between whether a receiving agent succeeds using a handed-off latent vector and whether that same vector remains decodable to an independent observer using the sender's own vocabulary. The model-stitching and relative-representation literature measures the former in isolation, typically treating it as the complete criterion of success; the neuralese, faithfulness, and inter-agent communication literatures raise concerns germane to the latter without measuring it against the former on a common system. This is the gap the present paper closes, by converting an observation stated only informally elsewhere, that stitchability is not the same as legibility, into a direct, bounded measurement, realized through seven experiments that explain the gap's mechanism, test the standard proposed remedy for it, and evaluate an independent, training-free alternative."),

      h1("3. Methods"),
      p("The experiments reported below form a deliberate sequence rather than an unordered collection of tests. Sections 3.2 through 3.4 establish that a trust gap exists and eliminate an obvious confound in its measurement. Sections 3.5 through 3.7 characterize the gap's dependence on scale and examine the standard remedy, a trained translator, under conditions of progressively greater generality. Section 3.8 identifies the boundary at which that remedy fails, by withdrawing an assumption implicit in every preceding experiment: that the handoff preserves all of the sender's information. Sections 3.9 and 3.10 extend the inquiry along two further axes, asking whether an independent, training-free method achieves the same remedy, and whether the gap behaves differently once a single handoff is replaced by a short multi-agent pipeline."),
      p("Two properties recur throughout and are defined precisely before any experiment is described. A representation h produced by a sender is STITCHABLE with respect to a receiver and a task if the receiver, given h or a transformation of h, predicts the correct output for that task; stitchability is accordingly a purely functional criterion, satisfied whenever the receiving system succeeds, regardless of how h happens to be encoded. The same representation h is LEGIBLE with respect to an observer if that observer, using only its own fixed decoding procedure and without access to the receiving system, correctly recovers the task-relevant content of h; legibility is thus a criterion external to the communicating system, asking whether a third party standing in for a human auditor can interpret the exchange without having been shaped by it. The trust gap, formalized in Section 3.2, is the quantity by which stitchability exceeds legibility for the same representation on the same trial: a gap of zero indicates that functional success and auditability coincide, and a gap near its maximum indicates that the two properties have become almost entirely decoupled."),
      h2("3.1 Task and architecture"),
      p("Every experiment uses single-digit addition as its underlying task: two digits drawn from 0–4, presented as the character string \"d1+d2=\", with the target output being their sum, 0–9. This task was chosen for its low, controllable informational content, which permits every quantitative claim below to be checked by hand. Sender and receiver are each small recurrent neural networks, built from first principles in NumPy and consisting of an embedding lookup, a single tanh-activated hidden layer updated recurrently over the input characters, and a linear output head; no pretrained models, external libraries, or GPU resources were used at any point, and every number reported in this paper was produced by code the authors wrote and ran themselves."),
      p("The sender reads the problem string one character at a time and terminates in a final hidden-state vector, h_sender ∈ ℝᴴ, the AI-to-AI message. This vector passes through a learned linear realignment map Wa, an H×H matrix, producing h_aligned = h_sender · Wa, which becomes the receiver's effective input to its own output head. The structure deliberately mirrors LatentLens's formalization of LatentMAS's actual latent-handoff mechanism, implemented at a scale that trains in minutes on a laptop rather than requiring a GPU cluster. Sender, receiver, and realignment map are trained jointly, end to end, by manual backpropagation through time, so that the sender is free to encode its message however best serves the receiver; at no stage is it instructed, or rewarded, to remain human-readable."),
      h2("3.2 Measurement"),
      p("Three quantities are measured on held-out problems for each trained system:"),
      bullet("(A) Functional success: does the receiver predict the correct sum from the real, realigned vector it actually receives?"),
      bullet("(B) Raw translatability: does a lens trained exclusively on the sender's own raw, pre-realignment vectors, using the sender's own output vocabulary, correctly predict the sum from the raw vector?"),
      bullet("(B2) Post-realignment translatability: does that same frozen lens, never retrained, remain accurate when applied instead to the realigned vector the receiver actually used?"),
      p("The trust gap is defined as (A) minus (B2), the difference between whether communication functionally succeeded and whether an independent observer, relying solely on the sender's own means of self-expression, could recover the meaning of the exact vector exchanged."),
      h2("3.3 An orthogonal-constraint experiment"),
      p("To determine whether the trust gap arises because the realignment map destroys information, or merely because it rotates that information into an unfamiliar coordinate basis, a second version of the system constrains Wa to be an orthogonal matrix at every training step. An orthogonal matrix effects a pure rotation or reflection, preserving the length of every vector and the inner product between every pair of vectors exactly, with an inverse equal to its own transpose. The constraint is enforced by a standard technique for optimization over the orthogonal group: an ordinary gradient step is taken, and the result is projected onto the nearest orthogonal matrix via QR decomposition, with a sign correction ensuring that the projection is unique. Orthogonality is confirmed numerically after training by verifying that Wa·Waᵗ equals the identity matrix to within floating-point precision."),
      h2("3.4 A methodological pitfall and its correction"),
      p("An early version of this experiment initialized the realignment map near the identity (Wa = I + small noise), which produced a misleadingly small trust gap for two compounding reasons: a linear probe trained on a high-dimensional vector can trivially succeed at predicting a low-entropy target, such as one of ten possible sums, almost regardless of whether the underlying representation is meaningfully structured, and an identity-biased realignment confers legibility gratuitously rather than requiring it to be earned through training. A related concern appears elsewhere in the literature; \"The Illusion of Superposition?\" (2026) raises an analogous worry about over-trusting apparent decodability. The correction applied throughout the remainder of this paper is twofold: the realignment map is initialized with no bias toward the identity, and the post-realignment measurement (B2) is reported alongside, rather than in place of, the raw measurement (B), since B alone cannot reveal a gap introduced by the handoff itself."),
      h2("3.5 A scaling sweep"),
      p("To examine whether the trust gap depends on representation size, the system was retrained at six hidden sizes, H = 10, 20, 40, 80, 160, and 320, with three random seeds at each size. An initial attempt applied a fixed weight-initialization standard deviation regardless of H, which caused training to fail outright at H = 160 and H = 320, with final loss exceeding 3.8 and accuracy near chance. The cause is that every weight matrix with fan-in H sums H terms, so weights of fixed variance drive a unit's pre-activation variance to grow with H, saturating the tanh nonlinearity at initialization and blocking gradient flow. This was corrected by scaling the initialization standard deviation of every fan-in-H matrix by 1/√H, a standard Xavier-style correction, and by lowering the learning rate while extending training for the two largest sizes, which had become more prone to overshooting once their initial weights were reduced."),
      h2("3.6 A translator experiment"),
      p("To test Andreas et al.'s (2017) proposed remedy for neuralese directly, a linear translator D, a further H×H matrix, is trained once the sender, receiver, and realignment map have been fixed and frozen. The translator is never given the realignment map's algebraic form; it is trained exclusively on 2,000 paired examples of (h_aligned, h_sender) vectors, using ordinary ridge-regularized least-squares regression, precisely the information a real-world translator would possess if it could only observe matched examples of a system's inputs and outputs without inspecting the system's internal mechanics. The frozen observer lens from Section 3.2 is then applied to the translated vector D(h_aligned), and its performance compared with that obtained on the untranslated vector."),
      h2("3.7 A nonlinear realignment"),
      p("A natural objection to the preceding experiment is that Wa is linear, and an invertible linear map can, almost by definition, be undone by another linear map; a successful linear translator therefore risks demonstrating a fact of linear algebra rather than a finding about AI communication. To address this directly, the realignment map is replaced with a genuinely nonlinear two-layer network incorporating a tanh nonlinearity, h_mid = tanh(h_sender·Wa1 + ba1) and h_aligned = h_mid·Wa2 + ba2, trained jointly with sender and receiver exactly as before. Two translators are evaluated against this frozen nonlinear system: a linear translator identical in form to that of Section 3.6, and a nonlinear translator sharing its two-layer tanh architecture but possessing independently learned weights, trained solely on paired data."),
      h2("3.8 Locating the boundary: a genuine information bottleneck"),
      p("Every realignment examined in Sections 3.3 through 3.7 is, in principle, invertible, so that no information need be destroyed and a perfect translator could in principle exist. To determine what actually occurs once information is destroyed, the realignment is replaced with a deliberate bottleneck: the sender's twenty-dimensional vector is projected down to B dimensions and back up to twenty, h_bottleneck = h_sender·Wb1 ∈ ℝᴮ and h_aligned = h_bottleneck·Wb2 ∈ ℝᴴ, for B = 20, 15, 10, 6, 4, and 2, with the entire system retrained from scratch at each value of B across three seeds. When B is less than H, no translator, however expressive, can recover more than a B-dimensional slice of the original vector; this is an information-theoretic limit, not an empirical finding. What is empirical is how gracefully functional accuracy, raw legibility, and translator-recovered legibility degrade as B shrinks toward the task's intrinsic information requirement, roughly log₂10 ≈ 3.3 bits given the sum's ten possible values. A linear translator is trained at each value of B using closed-form ridge regression, a necessity arising because gradient-descent training of the translator was found to diverge numerically on the rank-deficient, ill-conditioned regression problem a narrow bottleneck produces; the closed-form solution to the identical regression is numerically stable and was used throughout."),
      h2("3.9 A zero-shot relative-representation test"),
      p("The experiments of Sections 3.6 through 3.8 close the gap by training a decoder. A more exacting test of the paper's central claim asks whether training a decoder is necessary at all. Moschella et al. (2023) show that representing each vector by its cosine similarity to a fixed set of anchor points, rather than by its raw coordinates, yields a representation provably invariant under any isometric transformation connecting two spaces, which permits zero-shot stitching without any training. This method is evaluated directly against the present setup: twenty-four anchor problems are drawn from a fifty-five-pair problem space, digits 0–9 with d1 + d2 ≤ 9, and held strictly disjoint from every example used either to train the relative-representation classifier or to evaluate it. This precaution was necessitated by an earlier version of the test, in which only twenty-five total problems existed and twenty-four served as anchors, so that evaluation examples almost always coincided exactly with an anchor and the resulting zero-shot accuracy reflected lookup rather than genuine generalization. With this leakage closed, a linear classifier is trained once on the relative representations of raw, pre-realignment vectors, and applied without retraining to the relative representations of realigned vectors, computed against the same anchors after they too have passed through the identical realignment."),
      h2("3.10 A three-hop multi-agent chain"),
      p("Sections 3.3 through 3.9 examine a single handoff between two agents, whereas genuine multi-agent pipelines, LatentMAS's Planner–Critic–Refiner–Judger structure among them, pass a representation through several agents in sequence. A three-hop chain is constructed accordingly, agent0 → agent1 → agent2 → agent3, connected by three independently initialized linear realignment maps and trained jointly for functional accuracy at the final agent. Two questions are posed of the resulting frozen system: whether legibility, as measured by agent0's own lens, degrades gradually across hops or collapses after the first; and whether three separately trained, mutually unaware per-hop translators, each trained only on its own local paired data, can be composed in sequence to recover legibility at the final hop as effectively as a single translator trained directly on (hop-3, hop-0) pairs with full access to the entire pipeline."),

      h1("4. Results"),
      h2("4.1 The trust gap exists"),
      p("Under an unconstrained realignment map (H = 20), the trained system attained 100% functional accuracy and 100% raw translatability, yet only 0.0% post-realignment translatability, against a 17.7% no-message baseline obtained by predicting from a zero vector. On the held-out problem \"2+3=\", the sender's own lens correctly read the raw vector as '5' with 98% confidence; the identical lens, applied to the realigned vector the receiver actually used, was incorrect. The resulting trust gap was +100.0%."),
      h2("4.2 The gap reflects a mismatch of basis, not a loss of information"),
      p("With the realignment map constrained to be orthogonal, verified to preserve Wa·Waᵗ = I to within 4.44 × 10⁻¹⁶, training converged cleanly, with an average loss of 0.0036 over the final 500 steps, to 100% functional accuracy and 100% raw translatability. The frozen lens's accuracy on the orthogonally realigned vector was 18.3%, essentially coincident with the 17.7–20.0% no-message baseline, yielding a trust gap of +81.7% despite the realignment map being mathematically guaranteed to discard no information whatsoever. The explanation that the realignment destroys content the lens requires is accordingly ruled out: the information remains fully present within the vector, situated only in a coordinate basis the lens was never trained to interpret."),
      h2("4.3 Scale does not diminish the gap"),
      p("Table 1 reports the fully converged scaling sweep across six hidden sizes."),
      resultsTable(),
      p("All six sizes converged cleanly, with final training loss between 0.0001 and 0.0004, to 100% functional accuracy and 100% raw translatability throughout. The trust gap fluctuated between +78.9% and +94.6% across this thirty-two-fold range of hidden-state size, with no monotonic trend in either direction, a pattern more consistent with run-to-run variation in the particular realignment map learned at each size than with any systematic effect of scale. Within this mechanism, increasing representational capacity does not, by itself, resolve the trust gap."),

      h2("4.4 A trained translator closes the gap completely"),
      p("Table 2 reports the effect of a linear translator, trained exclusively on paired examples with no access to the true realignment map, under both the unconstrained and orthogonal conditions."),
      translatorTable(),
      p("Under the unconstrained condition, the translator reduced reconstruction error to 0.26 (mean squared error) against a mean squared vector norm of 16.07, fully restoring the lens's accuracy and reducing the trust gap from +100.0% to +0.0%. Under the orthogonal condition, the translator achieved a substantially smaller reconstruction error of 0.0026 against a mean squared norm of 19.10, consistent with the inverse of an orthogonal matrix being exactly its own transpose and thus a considerably simpler function to learn than the inverse of an arbitrary matrix, again closing the gap completely, from +79.0% to +0.0%. On the \"2+3=5\" example, the untranslated realigned vector led the lens to a confident but incorrect prediction under both conditions, '1' and '4' respectively; following translation, the lens correctly predicted '5' with 99–100% confidence in both cases."),

      h2("4.5 The remedy generalizes beyond linear maps"),
      p("Table 3 reports the result obtained with a genuinely nonlinear, tanh-based realignment network in place of the linear map."),
      nonlinearTable(),
      p("With the nonlinear realignment, the untranslated gap was already smaller at the outset, 51.0% lens accuracy compared with 0.0–21% in the linear cases, against a 17.3% no-message baseline, and both the linear translator and a purpose-built nonlinear translator restored the lens to full 100% accuracy. On the \"2+3=5\" example, the lens read the raw vector as '5' with full confidence, read the untranslated nonlinearly realigned vector as '5' with 93% confidence, a partial but not complete gap in this instance, and read both translated versions as '5' with 99–100% confidence. This result extends the finding of Section 4.4 beyond exactly invertible linear maps, with one qualification: the nonlinear realignment's weights were initialized and trained at a scale that keeps its tanh units largely within their near-linear operating region, which almost certainly explains why even a linear translator sufficed here. This section therefore does not yet test a realignment sufficiently nonlinear to defeat a linear remedy."),

      h2("4.6 Where the remedy fails: a genuine information bottleneck"),
      p("Table 4 reports the result of forcing the sender's message through a rank-limited bottleneck of width B before it reaches the receiver, sweeping B from no restriction (20) down to a severe restriction (2), with a linear translator trained by closed-form ridge regression at each width."),
      bottleneckTable(),
      p("Functional accuracy and raw translatability remain at or near 100% down to B = 4, and the translator fix remains essentially perfect, 100%, 100%, 100%, for B = 20, 15, and 10, indicating that the remedy tolerates compression of the message to as little as half its original dimensionality without measurable cost. Genuine degradation first emerges at B = 6, a residual gap of 1.2 percentage points, and at B = 4, a residual gap of 3.8 points, becoming substantial at B = 2, where the translator-fixed lens accuracy falls to 82.2% (a residual gap of +13.9%) and functional accuracy itself begins to slip, to 96.1%. This pattern is consistent with B = 2 approaching the task's intrinsic information requirement: distinguishing ten possible sums requires at least log₂10 ≈ 3.3 bits, a quantity two unconstrained real-valued dimensions can represent only with substantially less margin for noise than ten or twenty dimensions afford."),

      h2("4.7 A published zero-shot method recovers most of the gap without training"),
      p("Table 5 reports the zero-shot relative-representation method's accuracy relative to the no-fix baseline and the trained translator, across all three realignment conditions, on the held-out thirty-one-pair evaluation pool."),
      relativeRepTable(),
      p("With no training step of any kind, the zero-shot method recovers 90 to 98 percent of the gap under every condition tested, and its residual gap is not arbitrary: smallest under an orthogonal realignment (+2.3%, consistent with cosine similarity being provably invariant under an isometry), larger under an unconstrained linear realignment that carries no guarantee of preserving angles (+5.7%), and largest under a genuine information bottleneck, where no method, trained or otherwise, can recover information that was never transmitted (+10.0%). The trained translator closes the gap completely under every condition, so training still outperforms the zero-shot method outright; the comparison nevertheless remains informative, since recovering the great majority of lost legibility after a realignment-based handoff does not, on this evidence, require any paired training data at all, only a small, fixed set of reference points available on both sides of the exchange."),
      h2("4.8 The gap collapses after a single hop and does not compound further"),
      p("Table 6 reports legibility, as measured by agent0's own frozen lens, at each stage of the three-hop chain, alongside a functional accuracy of 100.0% for the chain as a whole."),
      chainTable(),
      p("Legibility does not decay smoothly with distance travelled: it falls from 100.0% to 34.3% after a single hop, then to chance, 0.0%, rising to a still-near-chance 9.7%, against the task's roughly 11% no-message baseline, after two and three hops respectively. The first realignment accounts for nearly the entirety of the loss in legibility; subsequent hops deepen it only marginally. A further question concerns whether locally trained remedies compose across a pipeline. Three translators, each trained solely on its own hop's paired data and blind to the other two hops, were composed in sequence to map the final, three-hops-removed vector back to agent0's basis, and the composed fix reached 100.0% accuracy, identical to that of a single translator trained directly on (hop-3, hop-0) pairs with full visibility into the entire pipeline; no error accumulated across the chain. This follows directly from the underlying algebra, since every hop here is an invertible linear map and composing per-hop inverses is equivalent to inverting the composition directly; whether the same holds under nonlinear or lossy hops remains untested."),

      h1("5. Discussion"),
      p("These eight results, taken together, describe a coherent and bounded phenomenon within one specific mechanism of AI-to-AI latent communication, and clarify its relationship to a separate and largely optimistic literature on representation stitching and convergence. Functional success and independent legibility are genuinely distinct properties, capable of almost complete decoupling: a system can solve its task perfectly while communicating, in the exact form it actually uses, no more information than noise would supply (Section 4.1). This illegibility is not a byproduct of information discarded during the handoff. It survives a transformation mathematically proven to preserve every bit of information in the vector (Section 4.2), and this persistence extends beyond exactly linear transforms to a genuinely nonlinear one (Section 4.5). The distinction matters because it reframes the underlying problem: were illegibility invariably a consequence of lost information, its only remedy would be to prevent that loss, almost certainly at some cost to the efficiency gains that motivate latent communication in the first place. Nor does the property resolve itself as representations grow larger (Section 4.3); a system designer cannot assume that scaling a latent-communicating multi-agent system will render it more auditable, nor dismiss the gap as an artifact confined to small-scale experimentation."),
      p("A further result keeps this paper's central claim honest rather than overstated. Taken alone, Sections 4.4 and 4.5 would risk supporting an unfalsifiable and unconditionally optimistic claim, that a translator invariably remedies neuralese, which a careful reader should regard with suspicion given that every realignment examined in those sections was, in principle, information-preserving. Section 4.6 removes that safety net deliberately and locates the boundary at which the remedy actually fails: it tolerates genuine compression gracefully, begins to degrade measurably once the bottleneck narrows further, and fails substantially only as the bottleneck approaches the task's intrinsic informational content. This replaces a sweeping claim with a bounded one. Legibility can be recovered following a latent handoff precisely to the extent that the handoff preserved the information a lens requires, and that extent is something that can be measured directly rather than assumed."),
      p("A separate result, reported in Section 4.7, addresses the question a reader versed in the model-stitching and relative-representation literature would ask first: whether the remedy demonstrated here is merely an artifact of training a decoder for this specific task, rather than a genuine property of the underlying representations. The evidence indicates that it is not. The identical zero-shot method already published for functional stitching, requiring no paired training data whatsoever, recovers the great majority of the legibility lost under every realignment examined, with its residual error tracking, in the expected direction, how far the realignment departs from an exact isometry. This constitutes independent evidence, obtained through a method the present paper did not itself design, that the gap arises from a geometric mismatch of basis rather than from an idiosyncrasy of the particular translator architecture adopted here."),
      p("A sixth result, reported in Section 4.8, extends the claim from a single handoff to a short pipeline. Legibility does not decay gradually across hops; it collapses after the first and remains near its floor thereafter. In practical terms, this suggests that auditing a multi-agent system for this specific failure mode need not require instrumenting every stage of an extended pipeline, since the first handoff alone is already diagnostic. The further finding, that three independently trained and mutually unaware local translators compose without measurable error into a remedy matching one afforded full access to the entire pipeline, follows directly from every tested hop constituting an invertible linear map; this is a boundary condition of the present results rather than a general claim, and whether it continues to hold under nonlinear or lossy hops remains untested."),
      p("For systems such as LatentMAS, which already exchange raw hidden states between language-model agents under production-oriented conditions, these results jointly suggest a concrete and testable recommendation, tempered by a caveat the bottleneck result renders necessary. An auditor or developer could recover a legible reading of what agents are actually exchanging using either a lightweight trained translator or, absent any training data, the zero-shot relative-representation method, but should additionally measure, following a protocol such as that of Section 4.6, how much the real handoff mechanism in use actually compresses information, since neither remedy is unconditional and both depend on precisely that quantity."),

      h1("6. Limitations"),
      bullet("Scale: every experiment uses tens to a few hundred hidden units and simple recurrent networks, not the billions of parameters and transformer architectures characteristic of deployed systems. An attempt was made within this project to repeat the core protocol on a real pretrained transformer's hidden states; it was obstructed by constraints of the available computing environment, specifically that the `transformers` library could not be imported owing to a security policy blocking one of its dependencies, rather than abandoned by choice, and it remains the highest-priority extension of this work."),
      bullet("Task: single-digit addition was deliberately chosen as a low-entropy, readily verified task. A richer task of higher-dimensional meaning, open-ended text among the possibilities, may reveal different translator dynamics, and a higher intrinsic information requirement would shift the location of the boundary identified in Section 4.6."),
      bullet("Translator and realignment model class: the translators examined here are linear or small two-layer networks, and the nonlinear realignment tested in Section 4.5 was not shown to be sufficiently nonlinear to defeat a linear translator. That section therefore demonstrates generalization beyond exact linear invertibility without yet demonstrating a case in which nonlinearity alone, as distinct from a genuine information bottleneck, causes the remedy to fail."),
      bullet("Observer lens: the lens used throughout is a linear, logit-lens-style readout, consistent with recent cautions (\"The Illusion of Superposition?\") that such readouts can, in certain architectures, more closely resemble similarity measurements than genuine decoding. The post-realignment (B2) metric, orthogonal-constraint control, and bottleneck sweep introduced in this paper were specifically designed to guard against this concern, though an independent decoding method would strengthen the claim further."),
      bullet("Chain composability: the finding that per-hop translators compose without error (Section 4.8) holds under linear, invertible hops, for which it follows directly from the algebra of matrix inverses. Whether composition degrades under nonlinear or lossy hops, which genuine multi-agent pipelines may well contain, remains untested."),

      h1("7. Conclusion"),
      p("The question with which this paper began, whether humans can understand neuralese even when the AI systems exchanging it understand one another perfectly, admits a precise answer: not by default, but frequently, and exactly how frequently, by which method, and under what conditions, is a matter this work shows can be measured rather than assumed."),
      p("The model-stitching and representation-convergence literature has established that the internal representations of AI systems are often readily connected in a functional sense. This paper's contribution is to show that such ease of connection does not entail human legibility, to measure the gap between the two directly, and to answer an empirical call that this distinction has, until now, only been argued for informally. Conflating the two properties, treating the fact that two systems can function together as equivalent to the capacity to audit what passes between them, risks a false sense of security: a latent-communicating multi-agent system may be stitched together with perfect functional success while remaining, in the exact form through which information passes between its components, unreadable to an independent observer."),
      p("The findings established directly in this paper are as follows. The gap exists within a single controlled system. It arises from a mismatch of representational basis rather than from any loss of information, across both linear and nonlinear realignments. It does not resolve itself with scale. It is remediable, both by a trained translator and, independently, by the published zero-shot method of Moschella et al. (2023), whose residual error tracks precisely how far a given realignment departs from a true isometry. Within a short multi-agent chain, the gap collapses after a single hop rather than compounding with distance, and per-hop remedies compose without error under the invertible, linear hops examined. In every instance, the remedy has an identifiable boundary at which it fails as real information is genuinely destroyed, rather than an asymptote it only approaches."),
      p("The implication for AI safety is neither unconditionally reassuring nor alarmist. Within the mechanisms examined here, the gap between stitchability and legibility is real, measurable, and bounded: remediable to the extent that a handoff preserves information, recoverable even without training data when that information survives as an isometry, but neither an unconditional guarantee nor an unavoidable cost of efficient AI-to-AI communication. The logical next step toward a more general claim is to apply the same protocol, diagnosing the gap, isolating its mechanism, and locating its boundary, to real pretrained model internals rather than to a hand-constructed system alone."),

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
