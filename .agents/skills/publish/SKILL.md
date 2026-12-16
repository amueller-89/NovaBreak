---
name: publish
description: Verify a Nova Break release or publish authorized changes from the current Core or boss checkout to GitHub Pages.
---

Read AGENTS.md for branch ownership and release scope. Run `node tools/publish.js` for verification without changes or network calls. Rebuild stale versions with `node build.js`, check affected paths silently and commit intended changes.

For an authorized release only, run `node tools/publish.js --publish` on your own clean branch. If main advanced and diverged, integrate normally, resolve source changes, rebuild, test and repeat. Never force-push. Check the deployed build using `node tools/playtest.js all both live` plus affected UI flows. Report any deployment gap.
