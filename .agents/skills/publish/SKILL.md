---
name: publish
description: Verify Nova Break builds and publish authorized branch, Pages or numbered releases.
---

Follow [AGENTS.md](../../../AGENTS.md#test-and-publish) for the release sequence and [Architecture](../../../ARCHITECTURE.md#shared-tools) for affected checks.

Use `node tools/publish.js` for offline verification. Only `--publish` pushes to main. Browser checks, live verification and numbered GitHub releases are separate. A preview stays on its own branch.
