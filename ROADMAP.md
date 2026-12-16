# Nova Break roadmap

**Open** tracks agreed work. **Potential** collects ideas and possible approaches for discussion.

## Open

- [ ] **Oni-9 tutorial panels.** Teach the first fight in short steps. A new player should be able to tell an Orb from a Burn, recognize a Ring and know when to use K and L.
- [ ] **Reduce on-screen clutter.** Make the pilot’s Core, incoming attacks and the next Tell easy to read together. Check the busiest moments with prompts on and off.

## Completed

- [x] **General refactor.** Each boss owns its patterns, visuals, soundtrack and tests. The [shared engine](ARCHITECTURE.md) handles combat, presentation timing, recording and snapshots. Fixed input clears check all four fights every time the tests run.
- [x] **Nameplates and victory labels.** A press releases the longer intro hold. Each ending waits on the defeated boss’s name for a fresh press before results.
- [x] **Boss animations.** Each boss has a distinct intro, phase switch and death. Retries skip the intro. Redline keeps both opening Crossings and the count-in.

| Boss design | Intro | Phase switch | Death |
| --- | --- | --- | --- |
| [Oni-9](design/oni-9.md) | Mask close-up, gauntlets and nameplate freeze | Stagger and reignition into Core Overdrive | Armor explosions and reactor blast |
| [Vesper](design/vesper.md) | Folded descent and full wingspan on a bell | Three wingbeats lift her into Counterpoint | A last bell fades as silk seals the suspended cocoon |
| [Redline](design/redline.md) | Horn, skyline rush and headlight pose | Near derailment, wheel slam and renewed traction | Coupling snaps, cars tumble and engine breaks apart |
| [Dead Air](design/dead-air.md) | Three CRTs warm up, host snaps Neon live | Rolling picture snaps back into sync for Second Set | Failed snap, mic drop and CRT fade to black |

## Potential

The [replay and developer tooling plan](REPLAY-PLAN.md) proposes the implementation order and acceptance checks for the following three items. It awaits sign-off.

### Replay system

[In-memory recording and playback](ARCHITECTURE.md#inspect-a-run) now cover the starting configuration, inputs, tuning changes, hit timing and outcome on a matching build. A player-facing feature would need controls for saving, reviewing and sharing runs, plus a way to validate imported data and handle version differences.

For example, a player could share a replay marked “Vesper, 00:34, second K.” The boss thread could step through the Tell, button press, Lockout and impact to explain the hit. A small library of known clears could also catch unintended timing changes.

### Shared Codex skills

Package repeated checks as reusable instructions and scripts that any boss thread could run. These names are proposals.

| Skill | What it would do |
| --- | --- |
| `$playtest` | Launch a silent test browser, play selected fights and capture screenshots or a reproducible failure. |
| `$audio-review` | Render audio offline, check levels and clipping, and compare audible cues with impact times. |
| `$balance` | Vary reaction time and accuracy across simulated runs. Compare clear times, hit counts and where runs end. |
| `$publish` | Sync with main, check asset versions, run tests, build offline, publish and verify the live game. |
| `$boss-review` | Independently assess Tells, fairness, pacing and visual clutter. Report findings with timestamps. |

### Developer playtest suite

Build on the existing practice controls for pause, frame stepping, speed, tuning and infinite health. The engine now exposes detached snapshots and an optional event log with attack IDs, inputs, judgements and hit causes. The following tools remain proposals.

- **Repeat a section.** Jump to an attack, a Phrase or a sequence like double L into K. Loop it with its lead-in or rewind five seconds.
- **Inspect a hit.** Align inputs, Tells, hit windows and overlapping attacks on a timeline. Show the cause of the hit and how many milliseconds early or late the input was.
- **Try a variation.** Adjust boss HP or edit a Phrase in practice, then compare attempts from the same starting state. Keep experiments isolated from ranked play.
