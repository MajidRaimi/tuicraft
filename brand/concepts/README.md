# Concepts

Direction: "Cursor meets craft", a terminal block cursor shaped into a tool or a spark. All four were built in greyscale on a 256 grid and judged at 256, 64, 32 and 16 px. Overview: `concepts-overview.png`.

| Concept | File | Rationale | Verdict |
| --- | --- | --- | --- |
| A. Carve | `concept-a-carve.svg` | The cursor is a chisel: its corner is cut at 45 degrees and the chip flies off. | Dropped. The chamfered block reads as a generic document icon with a folded corner. |
| B. Glint | `concept-b-glint.svg` | The cursor's corner bursts into a four-point spark, fused into one silhouette. | Dropped. Strong silhouette, but the four-point sparkle is the stock AI icon and blurs into a blob at 16 px. |
| C. Strike | `concept-c-strike.svg` | Three short rays strike off the cursor, like a hammer on hot metal. | Dropped. The rays turn into noise below 32 px and the mark looks busy. |
| D. Cell spark | `concept-d-cell-spark.svg` | One cell lifts out of the cursor's corner, turns 45 degrees and becomes a spark: build in the terminal. | **Chosen.** Pixel-native, crisp at 16 px, one clear idea, and distinct from `>_` prompts and AI sparkles. |

Each concept also has a `-lockup.svg` with a plain JetBrains Mono Bold wordmark for side-by-side comparison. The final kit (in `../logo/`) refines D: a 128 x 176 block, a 56 unit notch, the spark set on the notch diagonal, a pixel-snapped 16 px cut, and a diamond `i` dot in the wordmark.
