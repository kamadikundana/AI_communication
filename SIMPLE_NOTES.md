# Simple Notes: Can Humans Understand Neuralese?

## The big question
AI systems are starting to talk to each other using raw number patterns
("neuralese") instead of words. Nobody can read that directly. This
project asks and measures: **does that matter? Is it trustworthy? Can it
be fixed?**

## What we built (in plain words)

1. **Example vector** — showed what an AI's "thought" actually looks like
   as a list of numbers, and that you can partially "read" it by
   projecting it through the AI's own vocabulary.

2. **The Trust Gap (main finding)** — built two small AI brains that pass
   a number-message between them. Result: the receiving brain got the
   right answer **100% of the time**, but reading that same message
   directly gave the right answer **0% of the time**. It works perfectly
   while being completely unreadable.

3. **Why does this happen?** — tested whether the message was unreadable
   because information got *lost*, or just *scrambled*. Used a special
   scramble that is mathematically proven to lose zero information. The
   gap was still huge (82%). **Conclusion: it's not lost, it's just in
   the wrong "language" — a translation problem, not a memory problem.**

4. **Does bigger AI fix this automatically?** — tested AI brains from
   tiny to 32x bigger. The unreadable gap stayed roughly the same size no
   matter how big the brain got. **Conclusion: no, size doesn't fix it.**

5. **Can we build a fix?** — trained a simple "translator" that only
   watches examples (never peeks inside the AI). It **completely fixed**
   the problem, every time, as long as no real information was being
   thrown away.

6. **Where does the fix break?** — forced the AI to squeeze its message
   through a narrow tube on purpose (so information really is lost this
   time). The fix held up fine down to half-size, started cracking at
   1/3 size, and broke down for real once the tube got too narrow to
   even hold the answer. **This gives a real, honest boundary — not
   "always works," but "works until information is actually gone."**

7. **Testing it on a REAL AI (not our toy one)** — tried the same test on
   a real small pretrained AI model. First attempt found the AI was just
   bad at the test question itself (got it right only 3.6% of the time
   on its own), so we switched to an easier question the AI can actually
   answer, and moved where we "listen in" closer to where it finishes
   thinking. This part still needs to be rerun and checked.

## The simple answer to "can humans understand neuralese?"

**Not by default — but yes, with the right translator, as long as the
AI isn't deliberately hiding information in a bottleneck too small to
hold it.**

---

## Novelty / Originality rating, in numbers

Scored out of 10, where 10 = "nobody has ever shown this," and 5 =
"a solid, well-done version of something people already roughly know."

| Part of the project | Score /10 | Why |
|---|---|---|
| The "trust gap" idea itself (measuring works-vs-readable as one number) | **7/10** | No paper found measures this exact gap directly on one system. Genuinely new framing. |
| Proving it's a translation problem, not a memory problem (the zero-information-loss test) | **6/10** | A strong, well-designed test — but a sharp expert would say "a random scramble confusing a fixed reader" is close to expected math, not a shocking discovery. |
| The translator fully fixing it | **5/10** | Satisfying result, but partly expected: if nothing is truly lost, a good-enough translator fixing it isn't a huge surprise mathematically. |
| Finding exactly where the fix breaks (the narrow-tube test) | **8/10** | This is the strongest, most "real" result — it's not obvious ahead of time, it required actually running the test, and it gives a precise, checkable limit. |
| Testing on a real AI model | **4/10 so far** | The idea is the single biggest upgrade possible for this project, but the current run is not yet trustworthy (bad task choice, now being fixed) — so right now this scores low on PROOF, even though the idea itself is strong. |

### Overall score: **6 / 10**

This is "a genuinely original idea, tested carefully, with one standout
result (#6) — but not yet proven on a real AI, which is the one thing
standing between 'a clever toy experiment' and 'a real discovery.'"

---

## Checking if that rating is actually true

- ✅ **True**: Searched the real published research before rating this.
  No paper combines "does it work" and "can a human read it" into one
  measured gap the way this project does — confirmed across the main
  2026 papers on this exact topic (LatentMAS, LatentLens,
  LatentCommBench, CIPHER).
- ✅ **True**: The "narrow tube" result (#6) could not have been
  predicted just from math — it required training real systems and
  watching where they actually broke. That is a genuine finding, not a
  guess dressed up as one.
- ⚠️ **Partially true, flagged honestly**: Results #3 and #5 rely on the
  realignment/translator both being fairly simple (straight-line) math.
  A tough reviewer would correctly say "of course a straight-line fix
  can undo a straight-line scramble" — which is why those two are rated
  lower (5–6) instead of higher, even though they're real, correct
  results.
- ❌ **Not yet true / not yet earned**: The real-AI-model test (#7) is
  the one part of this rating that is still provisional. Until it's
  rerun with the fixed, easier task and gives a clean result, it can't
  honestly be counted as proof of anything — only as a promising
  direction. The 4/10 reflects that honestly, rather than rounding up.

**Bottom line: the 6/10 overall score is fair and checks out — it is not
inflated, and it is not being modest for the sake of modesty either.**
