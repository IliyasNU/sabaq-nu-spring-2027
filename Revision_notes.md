# Edition 3.1 · Changes and release checks

| Course | Units | Pages | Bookmarks | PDF |
|---|---:|---:|---:|---|
| CSCI 332 | 24 | 279 | 351 | `01_CSCI332_Operating_Systems_Full_Textbook.pdf` |
| CSCI 333 | 20 | 150 | 220 | `02_CSCI333_Computer_Networks_Full_Textbook.pdf` |
| CSCI 307 | 14 | 58 | 103 | `03_CSCI307_Research_Methods_Full_Textbook.pdf` |
| PHIL 210 | 16 | 64 | 101 | `04_PHIL210_Ethics_Full_Textbook.pdf` |
| KAZ 201 | 18 | 51 | 88 | `05_KAZ201_Academic_Kazakh_Full_Textbook.pdf` |

## What changed

1. **Operating Systems** — Revised Q8.3, the local interrupt discussion, Figure 13.1 commentary and M1, M3 and M7. Added nine cases and 18 exercises with keys across Lectures 15–23. Added four C programs, tests and checkpoints for the other labs. Lab 02 now requires a new output path.
2. **Computer Networks** — Distinguished GEO endpoints and two Reno models. Repaired final-fragment handling and added tests for exact fits and misaligned capacities. Added 20 worked questions in Lectures 11–20 and separate Python and Java examples.
3. **Research Methods** — Made p99 estimators and dependence assumptions explicit. Added 14 exercises, a paired experiment, a three-paper evidence table with a draft, review, revision and rubric, plus a separate reading set.
4. **Ethics** — Clarified induction and consent, added 16 multiple-choice items with explanations for every option, and included an optional reading route. The historical AI restriction is on the title page.
5. **Academic Kazakh** — Separated plural and case rules, updated the diagram, supplied 14.2 criteria and added paired speaking, a 300-page reading schedule and two listening activities. The mock now separates eight grammar items, reading, listening and an independent essay.

The original Markdown compiler, MathML converter and five manifests remain in use. The engine now supports configurable browser selection, relative paths, PDF outlines including Cyrillic destinations, a malformed-table warning and a fix for indented lists.

# Edition 3.1 verification record

The 223-entry input passed ZIP integrity testing. Its non-PDF files matched the adjacent editable project. Work proceeded on an extracted copy, preserving the original. All five subjects were compiled individually and an archive extraction without any PDFs was rebuilt sequentially. A final OS wording and lab consistency pass was built again separately.

## Checks performed

- Printed with Chrome. Rendered every PDF page at review resolution, inspected selected revised pages visually, checked bookmark ranges and searched for unresolved internal links. All 863 table-of-contents entries have bookmarks. A few short pages remain, including OS 28 and Networks 64 and 91.
- Matched unique numbered Q items to solution identifiers by course. The counts were 269, 160, 43 and 47. This tests presence. It excludes mock questions with M identifiers, Kazakh exercises and unnumbered examples.
- Compiled four C drivers on Ubuntu under WSL with GCC using C11, Wall, Wextra, Werror and pthread. Compared 1 MiB copies at both buffer sizes. Checked missing input and existing output refusal, repeated 500-task drain and transfer invariants, and tested hard and symbolic links in an isolated tree. The other eight labs have development and checking guidance. No TSan or Valgrind results are claimed.
- Verified FIFO, LRU and OPT for M7, plus FIFO and LRU for Q18.3. Recomputed first-response times. Tested the networking Python suite with local TCP, simulated partial reads, deterministic single-loss events, ACK recovery, 144 IPv4 length/MTU pairs, VLSM, LPM, synchronous distance-vector propagation, Dijkstra, checksum, CRC and small numerical RSA examples. Compiled the Java server using JDK 8. No Java runtime or live UDP test was performed. The event simulation assumes one flight, reliable feedback and one loss.
- Checked both p99 datasets using NumPy with inverted_cdf, linear and higher. The synthetic pilot illustrates interpretation and supplies no empirical evidence for HTAP-Learn.
- Checked both audio files for duration, sample range and playback of their opening segments. The recordings are short synthetic exercises. Pronunciation and prosody have not undergone native-speaker review.
- No full independent audit of inherited prose, answer accuracy, historical sources, rubrics or course policies was performed. The automated markup scan cannot establish those claims.
