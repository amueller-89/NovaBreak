---
name: balance
description: Compare Nova Break simulated pilot clear rates, fight times, hit causes and failure points across repeatable seeds or gameplay changes.
---

Run `node tools/balance.js all 0,1,42,12345` or substitute a single boss ID. Compare the same seed list and pilot thresholds on each revision. Report clears per sample, mean scored time for clears, hit counts by phase and terminal attack IDs. Inspect the first divergent input with the replay and reference clear tools.

These pilots sample at 30 Hz. Their thresholds affect timing as well as range. They measure regressions, not human difficulty. This tool uses the legacy reference fights. For public profiles use `playPublic` in `tests/pilot.js` and `node tools/modes-check.js`. Leave reference clears and balance unchanged during a review.
