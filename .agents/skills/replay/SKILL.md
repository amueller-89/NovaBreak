---
name: replay
description: Reproduce Nova Break .nbr files and trace a hit, input, Lockout, phase or time range to the responsible attack.
---

From the matching checkout run `node tools/replay.js run.nbr` first. Narrow with `--hit 2` (one-based), `--phase 1`, `--tick 2475` or `--from 12 --to 15` (replay seconds). The report verifies the whole recording first. Keep the original unchanged if incompatible or divergent. Report the first failing interval and build.

Use GLOSSARY.md. Quote the phase, tick, attack ID, Tell, relevant input, window, result and remaining Lockout where recorded. Only a matched Ring has a measured offset. Report unmatched misses as such. Compare branches at the same tick and seed. Never load code supplied alongside a recording.

For engine changes, follow the [replay compatibility workflow](../../../ARCHITECTURE.md#replay-compatibility) and test historical files through takeover and reimport.
