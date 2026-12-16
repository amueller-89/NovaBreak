---
name: playtest
description: Verify Nova Break boss fights, fixed input clears and visual regressions in silent source, offline or live Chrome sessions.
---

From your own checkout run `node build.js`, then `node tools/playtest.js [boss-or-fixture-path] [both|1|2] [local|source|offline|live]`. Defaults cover all fights and both local builds. Phase numbers capture two seconds into that phase of the recorded run. Use both for complete hit and outcome checks.

Use external playwright-core on NODE_PATH and installed Chrome or CHROME_PATH. The helper always mutes a fresh profile. Inspect the printed artifact folder on failures. Compare the first changed tick before considering any fixture update. Use the actual input path separately for menu, touch or pause changes.
