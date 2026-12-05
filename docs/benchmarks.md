# Edit-loop measurements

Node 24.18.0 and Devvit 0.15.6. Local clock intervals begin just before saving and end when the expected marker appears in a bundle, except startup (process launch) and compiler diagnostics (first matching log). Three fresh processes used installed dependencies, warm edits and uncontrolled OS caches. Polling interval was 10 ms.

| Local boundary | Runs (ms) | Median (ms) |
|---|---|---:|
| Launch to client and server bundles | 828, 1041, 909 | 909 |
| Client save to bundle | 126, 140, 125 | 126 |
| Server save to bundle | 490, 313, 503 | 490 |
| Invalid save to diagnostic | 83, 52, 54 | 54 |
| Correction to client bundle | 237, 125, 93 | 125 |

Hosted measurements used one authorized private installation. On first launch the CLI acknowledged installation at 30.454 s and reported ready at 44.819 s. For valid warm edits, timestamp the CLI installation acknowledgment and, for server edits, the first remote log containing changed score-route output from an internal upgrade handler. Installation succeeded on each edit.

| Hosted boundary | Runs (s) | Median (s) |
|---|---|---:|
| Client save to installation acknowledgment | 22.534, 17.426, 14.965 | 17.426 |
| Server save to installation acknowledgment | 26.211, 15.324, 13.190 | 15.324 |
| Server save to changed remote response in log | 25.937, 15.211, 12.853 | 15.211 |
| Invalid save to compiler diagnostic | 0.056 | Single observation |
| Corrected save to installation acknowledgment | 13.496 | Single observation |

A player independently completed a round. Browser-visible changes and first paint were untimed. Network variability, remote processing, cache state and log delivery affect these small samples. No infrastructure bottleneck was isolated. [Local observations](../evidence/watch.jsonl) · [hosted stage timestamps relative to save](../evidence/hosted-edits.jsonl)
