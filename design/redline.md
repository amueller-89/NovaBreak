# Redline, the Last Express

Redline unlocks after Vesper. One hand keeps `J J ·` going while the other steers to the cyan track. The payoff is landing a perfect parry halfway through a roll and carrying the beat into the next pair.

## Current fight

**Opening, phase one only.** A low horn and a distant headlight announce the train over the dusk skyline. Redline rushes in, brakes close to the camera and holds the pose as the nameplate lands at 2.15 s. The full entrance takes 6.5 s. Retry skips the cinematic.

**Warmup.** Even on retry, two movement-only Crossings teach the route from bottom to middle and back. Each lasts two seconds, with 1.33 s to move on the first and 1.08 s on the second. Two quiet clacks and a Rest count in the first Ring, about 11.5 s with the full entrance or 5 s from retry.

**Dust Devil.** A whistle and electric guitar carry the Western theme under the horn and brakes. The gallop continues through both Crossings. Kick, snare and rim accents bring out each Ring pair. The recording loops from 37.4 s back to 17.4 s after the third Run. The skid reprises the lead-in to the first Run. Derailment goes to the closing riff at 37.5 s.

**Loop.** At 90 BPM, one count is an eighth note (⅓ s, 40 simulation ticks). Each 20 s Loop has two 8 s Runs and a 4 s break. Count from zero within each section.

- **Run, 24 counts.** Three counts in, six repetitions of `J J ·` in phase one or `J K ·` in Switchback, then three counts out. The first pair lands on counts 3 and 4, the last on 18 and 19.
- **Break, 12 counts.** Aimed Fans on 0, 2 and 4. The headlight K or spike L starts its 900 ms Tell on 7.

| Phase | HP | Story first Run Tells | Story second Run Tells | Break |
| --- | ---: | --- | --- | --- |
| Redline | 340 | 2, 8, 14 | 2, 5, 8, 11, 14 | K |
| Switchback | 515 | 1, 5, 10, 16 | 1, 7, 10, 13, 16, 19 | L |

The first Run goes middle, top, middle in phase one. In Switchback it goes middle, top, bottom, then middle switching to top. The direct two-lane move has 4¼ counts of warning. Switchback’s second Run starts with bottom switching to middle. Each fakeout changes the cyan track after half a second, flashes its edges and sounds a short chirp. One second remains before launch. Developer Tuning adds an optional **Redline fakeout whistle** at the switch. It defaults off.

In both phases the second Run features a five-Crossing sweep. A double bell and five dots beside the tap strip announce top, middle, bottom, middle, top. Each Tell lasts 1¾ counts and the carriage travels for 1¼ counts. One adjacent move every second keeps the route walkable while matching each three-count pair. There are no fakeouts inside the sweep.

Red marks the route of one opaque carriage per blocked track. The Core can pass ahead or behind. The sprite, contact check and Review overlay share the moving 344 × 104 rectangle. Press Space while moving up or down to roll one lane (130 units) in 200 ms. Both J and K work mid-roll. Rolling alone cannot stop a Ring. The gold K has inward chevrons and deals the usual redirect damage.

## Built-in profiles

**Story** plays the fixed order above. **Standard** uses [seeded Phrase draws](../bosses/redline/patterns.js) to vary the movement against the same music. Both keep the two warmup Crossings, count-in and Ring timing.

- Each Standard Run starts its first Crossing Tell on count 1, 2 or 3. Shift the rest of that Run’s Tells by the same amount. The two Runs in a Loop draw different starts.
- The break draws three Fans whose gaps widen, stay steady or tighten. All three versions keep 13 shots per Fan, the same firing times and speed, and the phase’s K or L.

## Two outcomes for the same skid

The first hit that empties a health bar teaches the player what to expect on the last one. Keep the train facing the direction it was traveling. Lift the nose around the rear wheel and shower the track with sparks. The combat clock stops on impact.

- **Switchback.** The wheels slam back onto the rail at 1.9 s. Health refills, the headlight flares and the accelerating clacks lead into phase two at about 3.4 s. A direct phase-two practice jump keeps its short title and starts at the Run.
- **Victory.** This time the coupling snaps at 1.31 s. The cars tumble away and the engine rolls past vertical. The cab, jaw and wheel assembly split apart before the blast at 2.4 s. Let the wreckage fall through the smoke until “Redline defeated” appears at about 3.5 s.

[Redline motion](../bosses/redline/motion.js) draws both outcomes from the same wheel pivot. [Encounter cues](../bosses/redline/attacks.js) drive the sounds and impacts at simulation speed.

## What changed and why

- **Make the taps audible.** The original 100 BPM arrangement had extra hits between taps. At 90 BPM the kick takes the first J, the snare takes the second tap, and the Rest stays clear. Rail clacks share the Ring clock and remain audible with music off.
- **Keep the pilot readable.** Diamonds, scrolling stripes and floating parry labels competed with the next Ring. Use Oni-style cyan Rings and four markers, with at most two Rings visible. The note strip records regular parries in cyan and perfects in gold.

## Open playtest questions

- Can a new player hear when to start tapping after the warmup? With sound muted, can they read the first Ring and the next safe track together?
- In Switchback, do players lose the beat when the Crossing Tell lands on a J, or when they roll?

See the [controls](../GUIDE.md#redline-the-last-express), [art references](../ART.md#redline-and-dead-air), [schedule](../bosses/redline/attacks.js), [visuals](../bosses/redline/view.js), [music](../bosses/redline/audio.js) and [timing tests](../tests/bosses/redline.test.js).

## Developer patterns

The editable Original keeps the previous `J J ·` rhythm and lane order. Older recordings retain their recorded schedules and full-track damage. The editor treats the two warmup Crossings as opening slots and preserves 40 ticks per eighth. Custom profiles keep the synthesized arrangement so edited tap strings drive the music, note strip, judgement and clacks together. Check the stage adapter against the shipped Loop when changing the score. See the [editor guide](../GUIDE.md#pattern-editor).

With the 18 px Core, the two hits in the [reference clear](../ARCHITECTURE.md#health-and-scores) land three ticks and one tick later respectively. The clear time and score of 102,302 (A) stay the same.
