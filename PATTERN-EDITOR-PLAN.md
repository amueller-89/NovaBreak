# Pattern editor

**Proposal for sign-off · Developer mode only.** Open Patterns from practice, choose a boss and phase, and see the fight that ships today. Pick any Phrase, change it, play through it and its neighbors, then open the run in Review. Public encounters, scores and unlocks stay unchanged.

## What you edit

| Level | In the editor | Example |
| --- | --- | --- |
| Move | One attack or action with editable parameters. A Move can have a Tell, one or more impacts and a recovery. | An L with a 1.16 s Tell, an aimed Fan, a Crossing or a boss reposition |
| Phrase | A named group of Moves with a breather at the end. Moves can overlap, repeat or depend on an earlier result. | Double L into K, then a short gap to reposition |
| Phase | An opening followed by an ordered Loop of Phrase slots. Each slot plays a specific Phrase or draws from a Type. | Redline opens with two Crossings, then repeats two Runs and a Fan passage |

A **Rest** is an empty count inside a rhythm. A **break** is the space before the next Phrase. Give the break a draggable end handle and allow a wait condition such as “until all returns land.” Existing attacks can keep traveling through it. Show their remaining danger over the boundary. Preserve short or continuous transitions in the originals without inserting extra time. Allow splitting and joining Phrases without moving their contents.

A **Type** is a user-defined role such as *opener*, *lane pressure* or *finisher*. A Phrase can have more than one. Keep the Type separate from eligibility rules. Two finishers can require different bosses, space, tempos or starting lanes.

Update [the glossary](GLOSSARY.md) on implementation. Use **Ring sequence** for the narrower rhythm previously called a Phrase. J, K and L keep their current meanings.

## How it should feel

- **Library on the left.** Filter by boss, phase, Type and built-in or custom. Each row previews the rhythm, duration and break. Show where a Phrase is used. Duplicate a built-in or start empty. When editing a reused Phrase, default to changing only this instance and offer an explicit edit-all action.
- **Timeline in the center.** A compact phase overview shows the opening and Loop. Zoom into a Phrase for lanes covering boss movement, volleys and hazards, Rings and counters, and conditional events. Drag from the Move palette, resize Tells and breaks, multi-select, duplicate, delete, undo and redo. Let the user move the following Phrases together or keep their start times fixed and flag collisions.
- **Inspector on the right.** Show only relevant fields. A Fan exposes origin, aim, spread, count and speed. A Ring sequence exposes a row of editable notes and Rests. A Vesper Call generates its matching Echoes. Keep common repeated figures such as a Spiral editable as a group with their individual emissions visible.
- **Test strip below.** Play from the selection with an adjustable lead-in, test with neighboring Phrases, loop, step a tick or play the whole phase. Reuse speed, seed, HP, infinite health, hitboxes and replay controls. Add an optional click and let the existing soundtrack play. Return to the same selection after death or Review. No extra HUD in normal play.

### Example · Oni-9, phase two

Place double L into K on beats 1, 3 and 5. Drag the **impact** onto a beat. The Tell moves with it. Drag the leading edge separately to change the Tell while keeping the impact fixed.

```text
Local beat        1       2       3       4       5
Eighth count      0   1   2   3   4   5   6   7   8
Counter due       L               L               K
```

At 132 BPM, four eighths take about 909 ms. The current first L winds up for 1.16 s. The next two Tells each start 80 ms after the preceding impact. The first Tell therefore starts before the first displayed beat. Show that lead-in and the actual gap to the next lane warning. A Fan instead snaps by **release** because the pilot's position changes when an Orb reaches the Core. Show actual contacts from a test run as a separate overlay.

## Music and timing

Use the boss's tempo, meter, beat origin and subdivisions. Draw strong downbeats, lighter subdivisions and optional seconds and tick rulers. Default to eighths, offer quarters, sixteenths, triplets and free placement. Allow local count-ins and offsets. Snapping applies only to deliberate edits. Opening and saving a fight must preserve every off-grid time.

Keep beat positions as fractions relative to an anchor. Convert each absolute position independently to the existing simulation clock. At 132 BPM an eighth spans about 27.27 ticks. Rounding every interval to 27 would drift. Preserve authored seconds, native stage ticks, event order and impact judgement rules where used today.

Show both the planned score and the actual test pass. Oni-9's backing track drops out for Rings. Vesper can wait for stragglers before a Call. Hit freezes, manual pauses and Dead Air's Snap have different effects on attack and music clocks. Use the existing cue and audio code to audition each case. Test seek, loop and rate changes against emitted beat and impact ticks. Tempo editing and music composition can come later.

## Bring every existing fight into the library

Start from the complete authored schedules, including later Loops, conditional branches and moves a fast clear never sees. Assign names and Phrase boundaries by hand. Keep each boss's Move definitions, constraints, timing and defaults in its own folder. The shared editor reads these definitions. Each boss turns them into its existing events or stage behavior. Once verified, the built-in definition also drives the normal fight so the library cannot drift away from it.

| Boss | Grid | Required coverage |
| --- | --- | --- |
| [Oni-9](design/oni-9.md) | 132 BPM | Both Loops, all four Ring sequences, count-ins, movement, lanes, Fans, Blooms, Spirals, Petals, K, L and chains. Preserve simultaneous left and right volleys. |
| [Vesper](design/vesper.md) | 120 BPM | All eight Calls, breaths, one or two Echoes, wing swaps, combined damage, clean and missed branches, Scales, three Ks, crossing Fans and both L follow-ups. Let testers preview either branch. |
| [Redline](design/redline.md) | 90 BPM, 40 ticks per eighth | Warmup Crossings, count-in, two 24-count Runs and 12-count Fan passage, both Crossing cadences, track changes and K or L. Derive the note strip and clacks from the edited taps. |
| [Dead Air](design/dead-air.md) | Neon 90 BPM, Volt 120 BPM, Tidal 6/8 with 300 ms eighths | Both phases and the six-stop station Loop. Show the Live channel and three continuous emitter lanes. Keep Fan intervals of 77, 67 and 61 active ticks independent of the music. A Snap freezes the field for 120 ticks. Preserve Ghosts across switches. |

For a faithful preview halfway through a Loop, simulate the lead-in or restore a compatible checkpoint. A quick isolated preview should clearly indicate a fresh start. Editing invalidates checkpoints from the first affected Tell or earlier dependency. A changed Call regenerates every associated Echo.

## Randomization, storage and replay

1. **Fixed by default.** Choose a specific Phrase or a Type for each slot. A random slot filters by boss, phase, prerequisites and timing constraints, then draws by weight. Support excluding the previous Phrase. If that leaves only one legal candidate, allow the repeat. Flag an empty pool before play. Show the candidate list and preview a full sequence by seed.
2. **Choose at the right moment.** Resolve the next slot before its first Tell or preview cue. Dead Air needs its next station known while NEXT is visible. Use stable IDs, stable candidate ordering and the existing duel RNG. Record slot, occurrence, tick and choice. Keep the next choice in snapshots. A restored branch keeps already announced choices.
3. **Keep originals safe.** Store editable drafts locally, support duplicate, revert and versioned JSON import and export, and allow file export if browser storage fails. Validate allowed Move types, parameters, sizes and event budgets. Never evaluate imported code. A draft can only become a shipped fight through a separate reviewed change.
4. **Reproduce the exact test.** Freeze the draft when testing. Extend the replay format for edited runs with a compact validated copy of the referenced pattern data, all eligible alternatives, a content hash and decision log. Reopening must work after the draft is edited or deleted. Reuse the existing compatibility checks. Keep ordinary recordings small. Disclose any simulation fingerprint change before migrating a shipped fight.
5. **Catch mistakes early.** Block malformed data, unsupported overlaps that overwrite active moves, invalid tracks, unbounded loops and provably impossible schedules. Warn about tight Lockouts, short Tells, lingering Burns and unsafe joins. Check neighboring choices and the Loop seam. Use simulated pilots and human playtests for fairness.

## Implementation and sign-off gates

| Order | Deliverable | Ready when |
| --- | --- | --- |
| 1 | Freeze baselines and inventory the eight phases. Define the shared format and per-boss Move catalogs. | Every authored event maps to an editable Move or a documented derived event. Capture multiple Loops, clean and missed Echoes, late-phase attacks and station switches. |
| 2 | Build a complete Oni-9 prototype, including the library, Type assignment, timeline, save, undo and practice preview. | Duplicate double L into K, move K by one eighth, hear the difference, test from before the first Tell, rewind, retry and restore the original. Verify the untouched score against baseline. |
| 3 | Connect validated draft import, export, Review and takeover. Add Vesper, Redline and Dead Air in that order. | All eight phases open populated. Unedited attacks, cues, damage, hits and the four fixed clears match. An edited example from each boss survives a save, reload, replay and branch. |
| 4 | Enable Type draws in developer practice. Add candidate previews, weights, repeat rules and join checks. | Identical seeds and inputs reproduce the same choices. Different seeds can vary them. Verify early announcements and carry-over on both sides of a boundary. |
| 5 | Verify and document the release. | Run the full suite, silent browser and offline audio checks, source and standalone builds, then Pages. Confirm developer-only access, untouched progression and replay isolation. Update the manual for developers, architecture, glossary, boss documents and roadmap. |

Core owns the shared schema, editor, playback and regression tests. Boss-specific work follows the same contract after the Oni-9 prototype is reviewed. Keep user-facing labels in [text/](text/README.md). No gameplay or public randomization changes are part of this proposal.
