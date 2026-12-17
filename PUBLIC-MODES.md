# Standard and Story Mode

The two public choices belong on Start Battle, stacked vertically in a separate panel beside the boss selection. Stack the panel above the cards on narrow screens. Default to Standard. Make both options prominent with keyboard, mouse and touch support. No new editor, profile browser, import step or sharing feature. Keep the existing developer flow independent.

| Rule | Standard | Story Mode |
| --- | --- | --- |
| Fight arrangement | Seeded choices from authored Type pools | Original fixed order |
| Start and retry | Fresh seed on every attempt | Repeatable order |
| Oni-9 and Vesper rhythm preview strips | Hidden | Visible |
| Red orbs (Burns) | 30% | 15% |
| J window | 170 ms | 210 ms |
| Whiff Lockout from press | 460 ms | 340 ms |
| Hearts per phase | 3 | 3 |

Keep the perfect threshold, damage, HP, K and L timings, music, cinematics and pilot cues. Story Mode is the playful name of the fixed training mode. It needs no narrative screen. Use common tuning presets and keep the differences small enough for skills to transfer. Standard clears unlock both modes for the next boss. Story Mode clears unlock Story Mode only. Disable Standard while a Story-only boss is highlighted. Only Standard awards points and offers initials or high scores. Preserve earlier records in storage. Practice, imported data, replays and takeovers cannot earn scores or unlocks.

## Implementation and checks

1. Each boss owns `Patterns.adapters[id].publicProfile(mode)` in its existing `patterns.js`. It returns a fresh validated profile. Use mode IDs `standard` and `story`. Story uses the original arrangement. Standard mixes fixed Slots with seeded selections. Keep the shared draw logic, immediate repeat avoidance and stable IDs. No shuffle bag. Validate joins, including the end of a Loop.
2. Oni-9 mixes Orb, movement, Ring and counter sections. Vesper alternates whole Duets with interludes. Redline keeps both warmup Crossings and musical phrasing. Dead Air keeps NEXT accurate through every Snap. Only Oni-9 and Vesper hide the upper rhythm strip in Standard. Check `d.mode` and preserve existing practice preferences.
3. Core wires trusted built-ins into public play. Select by boss and mode in code. User-provided profiles and local tuning stay in practice. Make mode, profile version, seed and decisions reproducible in Review, including seek, takeover and import. Include new gameplay dependencies in the simulation fingerprint. Preserve compatible earlier recordings and the original fixed clears.
4. Test both phases of all four fights. Compare multiple seeds, both modes, retries, clearing, scores, progression, replay and the practice boundary. Check the selection and HUD silently in source, offline and Pages. Revise the README, design and architecture docs and mark the roadmap item complete on release.
