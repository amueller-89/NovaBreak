# Redline, the Last Express

Redline unlocks after Vesper. One hand keeps `J J ·` going while the other steers to the cyan track. The payoff is landing a perfect parry halfway through a roll and carrying the beat into the next pair.

## Local Switchback experiment

The preview removes the track labels in both phases. In Standard and Story, phase two changes the response to `J K ·` on the same kick and snare. The gold K has inward chevrons, works mid-roll and deals the usual redirect damage. Watch for shorter clears at 515 HP.

Each Run has four Crossings, spaced over 4, 5, 6 and 6 counts. The first Run goes middle, top, bottom, then middle switching to top. The second goes middle, bottom, then middle switching back to bottom, then top. A direct two-lane move has 4¼ counts of warning. A fakeout changes the cyan track after half a second, flashes its edges and sounds a rising or falling cue. One second remains to move. The editable Original and earlier recordings keep the previous rhythm and route.

## Current fight

**Opening, phase one only.** A low horn and a distant headlight announce the train over the dusk skyline. Redline rushes in, brakes close to the camera and holds the pose as the nameplate lands at 2.15 s. The full entrance takes 6.5 s. Retry skips the cinematic.

**Warmup.** Even on retry, two movement-only Crossings teach the route from bottom to middle and back. Each lasts two seconds, with 1.33 s to move on the first and 1.08 s on the second. Two quiet clacks and a Rest count in the first Ring, about 11.5 s with the full entrance or 5 s from retry.

**Dust Devil.** A whistle and electric guitar carry the Western theme under the horn and brakes. The gallop continues through both Crossings. Kick, snare and rim accents bring out each Ring pair. The recording loops from 37.4 s back to 17.4 s after the third Run. The skid reprises the lead-in to the first Run. Derailment goes to the closing riff at 37.5 s.

**Loop.** At 90 BPM, one count is an eighth note (⅓ s, 40 simulation ticks). Each 20 s Loop has two 8 s Runs and a 4 s break. Count from zero within each section.

- **Run, 24 counts.** Three counts in, six repetitions of `J J ·`, then three counts out. The first pair lands on counts 3 and 4, the last on 18 and 19.
- **Break, 12 counts.** Aimed Fans on 0, 2 and 4. The headlight K or spike L starts its 900 ms Tell on 7.

| Phase | HP | Story Crossing starts per Run | Time to reach cyan | Break |
| --- | ---: | --- | ---: | --- |
| Redline | 340 | 2, 8, 14 | 1.08 s | K |
| Switchback | 515 | 1, 5, 9, 13, 17 | 0.83 s | L |

The safe track cycles through middle, top, middle, bottom across Runs. Switchback keeps the tempo and changes tracks every four counts, so the move can fall on either J or the Rest.

Keep the whole Core clear of red while the trains pass. Press Space while moving up or down to roll one lane (130 units) in 200 ms. J works mid-roll. Pressing J and roll on the same tick works in either order. Rolling alone cannot stop a Ring. Default Ring timing is ±85 ms for a parry and ±38 ms for a perfect.

## Built-in profiles

**Story** plays Original in fixed order. **Standard** uses [seeded Phrase draws](../bosses/redline/patterns.js) to vary the movement against the same music. Both keep the two warmup Crossings, count-in and Ring timing.

- Each Standard Run starts its first Crossing Tell on count 1, 2 or 3. Subsequent Tells stay six counts apart in Redline and four in Switchback. The two Runs in a Loop draw different starts. The safe track keeps cycling across both Runs and the break, so each move still takes one roll.
- The break draws three Fans whose gaps widen, stay steady or tighten. All three versions keep 13 shots per Fan, the same firing times and speed, and the phase’s K or L.

## Two outcomes for the same skid

The first hit that empties a health bar teaches the player what to expect on the last one. Keep the train facing the direction it was traveling. Lift the nose around the rear wheel and shower the track with sparks. The combat clock stops on impact.

- **Switchback.** The wheels slam back onto the rail at 1.9 s. Health refills, the headlight flares and the accelerating clacks lead into phase two at about 3.4 s. A direct phase-two practice jump keeps its short title and starts at the Run.
- **Victory.** This time the coupling snaps at 1.31 s. The cars tumble away and the engine rolls past vertical. The cab, jaw and wheel assembly split apart before the blast at 2.4 s. Let the wreckage fall through the smoke until “Redline defeated” appears at about 3.5 s.

[Redline motion](../bosses/redline/motion.js) draws both outcomes from the same wheel pivot. [Encounter cues](../bosses/redline/attacks.js) drive the sounds and impacts at simulation speed.

## What changed and why

- **Make the taps audible.** The original 100 BPM arrangement had extra hits between taps. At 90 BPM the kick takes the first J, the snare takes the second, and the Rest stays clear. Rail clacks share the Ring clock and remain audible with music off.
- **Keep the pilot readable.** Diamonds, scrolling stripes and floating parry labels competed with the next Ring. Use Oni-style cyan Rings and four markers, with at most two Rings visible. Dim passing trains. The note strip records regular parries in cyan and perfects in gold.

## Open playtest questions

- Can a new player hear when to start tapping after the warmup? With sound muted, can they read the first Ring and the next safe track together?
- In Switchback, do players lose the beat when the Crossing Tell lands on a J, or when they roll?

See the [controls](../README.md#redline-the-last-express), [art references](../ART.md#redline-and-dead-air), [schedule](../bosses/redline/attacks.js), [visuals](../bosses/redline/view.js), [music](../bosses/redline/audio.js) and [timing tests](../tests/bosses/redline.test.js).

## Developer patterns

The editor treats the two warmup Crossings as opening slots and preserves 40 ticks per eighth. Custom profiles keep the synthesized arrangement so edited tap strings drive the music, note strip, judgement and clacks together. Check the stage adapter against the shipped Loop when changing the score. See the [editor guide](../README.md#pattern-editor).

The [reference clear](../ARCHITECTURE.md#health-and-scores) keeps its inputs and timing after the extra heart and flat hit penalty. With two hits it earns 102,302 (A).
