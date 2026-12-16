---
name: audio-review
description: Check Nova Break soundtrack levels, cue timing and replay seek recovery with silent offline stereo rendering.
---

Run `node build.js`, then `node tools/audio-review.js` or supply a boss ID or .nbr file and optional recovery tick. Use external playwright-core on NODE_PATH and installed Chrome or CHROME_PATH. Preserve the fresh muted browser and OfflineAudioContext. Never change system audio or ordinary sessions.

Check stereo peak and RMS with music on and off, simulation cue lead times in milliseconds, and the eight seconds following the seek. Full mixes cover up to 150 seconds plus tails. Use explicit seek ticks for later incidents. Distinguish event timing from perceived onset. Report silence in context, including Dead Air’s Snap. Compare with the boss design before suggesting changes.
