---
name: boss-review
description: Investigate Nova Break encounter readability and fairness with replay evidence, timestamped screenshots, Tells and collision overlays.
---

Read GLOSSARY.md and the relevant design page. Run `node build.js`, then `node tools/boss-review.js run.nbr --hit 2` or supply `--tick N`. Use external playwright-core on NODE_PATH and installed Chrome or CHROME_PATH. Keep the separate Chrome session muted.

Inspect the printed artifact folder. Compare the attack start, lead-in, last safe tick and impact. Check simultaneous threats and Core geometry. Compare an alternate response from the same unranked checkpoint with the same seed and tuning. Use the audio-review skill for cue issues. State what the replay proves and which readability concerns need human feedback. Include the phase, tick, relevant screenshots and reproducible command.
