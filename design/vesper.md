# Vesper, the Mourning Bell

Vesper unlocks after Oni-9. Make the player feel like a duet partner. Listen to the wings, take one breath, then play the answer while lining up for the next Fan. A clean answer earns a quieter arena.

## Public profiles

**Story** plays the fixed Loop below with the duet bar visible. **Standard** hides the bar. Slots 1 and 3 draw from the two crossing Fan duets. Slot 2 draws from the two L duets, including double L in phase two. Each pair has equal odds. Slot 4 always closes the Loop with the final L sequence. A duet can return after an intervening Phrase.

The seed chooses the Call and its whole follow-up together. The wing colors are independent of the follow-up, including the direction of the Fan. Rings, wing flashes, bells and the separate counter prompt setting work in both modes. Developer practice keeps its own duet bar toggle.

## Story Loop

Both phases use eighth notes at 120 BPM (250 ms per count). A new attempt gives the pilot four unscored counts to move. The first note lands about 1.6 seconds after control returns, including on retry. The phase transition and isolated editor tests keep their own lead-ins.

Before every Call, Vesper lifts her forewings like a conductor giving an upbeat. Her hindwings follow as a low hum rises over the softened chords. The gesture lasts 400 ms and settles on count one. Keep the chest steady so only the wing lenses flash to mark notes. The Call lasts eight counts including Rests (`·`). Vesper folds her wings for two counts, so the first Echo starts **2.5 seconds after the Call begins**.

- **Phase one · 280 HP** — Call, breath, Echo.
- **Phase two · 515 HP · Counterpoint** — Call, breath, Echo, breath, Echo. The wings fold and the track shows `READY` for two counts before each Echo. The second Echo starts 2.5 seconds after the first begins.

| Duet | Phase one Call | Phase two Call | After the Echoes |
| --- | --- | --- | --- |
| 1 | `J · J · K · J ·` | `J J · K · · J J` | Crossing Fans |
| 2 | `J J · · J · K J` | `J · K · J J K ·` | L into a fast Fan |
| 3 | `J · K J · · J J` | `K · J J K · J J` | Crossing Fans |
| 4 | `K J · J · K · J` | `J J K · J · K J` | L into a fast Fan |

In phase one, cyan stays on the player’s left and gold on the right. At the start of every phase two windup, both modes draw the gold side with equal odds. Repeats are allowed. The lenses, stereo bells, K beam and clean lens break follow that assignment through both Echoes. Custom editor duets retain their authored side.

## What the answer changes

Tap J for a Ring (±85 ms in Standard, ±105 ms in Story Mode) or K for gold (±110 ms). Perfect J timing stays within ±38 ms in both modes. Losing a heart to a missed note grants 320 ms of protection. The next note stays on time.

**Damage.** Each successful note sends a return immediately. Vesper takes the combined damage once the last Echo finishes all eight counts, including trailing Rests. This keeps a lethal return from cutting off the last note or the second Echo. The reference clear now plays the final J. A miss still costs a heart immediately and leaves the other notes’ damage intact.

**Clean duet.** Hit every note across all required Echoes to crack the gold lens once and skip the Scales and three Ks.

**Miss in any Echo.** After the final Echo, three rows of Scales fall two counts apart. Steer into a gap for three Ks, the first landing 0.8 seconds after the Echo ends. A successful K resets immediately, including adjacent Ks in an edited Echo. A missed K keeps its 680 ms cooldown, leaving 70 ms to recover before the next K in this passage. This sequence happens once per missed duet.

**Between duets.** Crossing Fans fire 420 ms apart, four volleys in phase one and five in phase two. After duets 2 and 4 the L Tell lasts 1.28 seconds in phase one and 1.05 in phase two. The fast Fan launches 40 ms after impact so the vault can’t erase it. The next Call waits until every shot clears and all returns land.

**Phase two double L.** The fast Fan grows from 22 shots to 26 across the same arc. One count after the first L, a four-count Tell begins over the live Fan. From center, expect two quick Js around counts three and four, then L on count five. Farther from the aiming wing, an Orb can arrive inside the last 100 ms before L. Move early or answer J then L in quick succession. The reference clear now counters the extra L, which can clear nearby shots and bring the next Call forward.

## Look and sound

Frame the ivory mechanical moth against the eclipsed moon above a ruined observatory. The lenses flash in time with stereo bells panned toward each wing. Cyan circles, gold diamonds and the moving marker carry the rhythm with sound muted. Keep the wing cues audible with Music off.

Keep the nocturne ethereal and menacing. Slow chords in D minor continue under the duet. The bass pulse and background bells drop out to make room for the Call and softer Echoes. Between duets the bass pulse doubles in phase two while the count stays fixed.

## Cinematics

- **Full entrance, 6.5 s.** A folded silhouette descends across the eclipse. The wings open to full span on the bell at 2.1 s. Hold the nameplate, then pull back. Retries skip the cinematic. Direct phase two practice keeps its short introduction.
- **Counterpoint, 3.4 s.** Vesper sinks, then three deep wingbeats lift her. The hindwings trail each downstroke. The third beat restores full health and reveals the title. Keep this motion distinct from the small two-count fold between Call and Echo.
- **Defeat, about 3.5 s.** The winning hit stops the score clock and fades the nocturne. Vesper loses lift, folds around her rose crystal and retreats into silk on a low bell. The cocoon seals at 2.4 s and hangs quietly for 1.1 s before “Vesper defeated” appears below it. No shatter.

The [cinematic poses](../bosses/vesper/motion.js) and [sound cues](../bosses/vesper/audio.js) follow the simulation clock in [attack schedule](../bosses/vesper/attacks.js).

## What changed

The opening pause shifts the reference clear and its inputs by 120 ticks. Scored time, damage and the spacing between later Calls stay the same.

The original J-only opening gave way to mixed J and K. Phase two gained a second Echo, then a two-count breath between Echoes to split the opening duet’s four consecutive Js into `J J · · J J`. Earlier Calls erased leftover shots, which could cut the post-vault Fan short.

## Open playtest questions

- Phase one rose from 215 to 280 HP to give clean runs room to finish the third Echo. How often do players reach its last note? Compare ordinary and perfect returns while preserving the perfect damage reward.
- Does the second wing fold give players enough warning to come back in on time, including when duet 3 restarts on K?

**References** · [Design](../DESIGN.md) · [Glossary](../GLOSSARY.md) · [Player guide](../README.md#vesper-the-mourning-bell) · [Art](../ART.md)

**Tuning** · [vesperScore](../bosses/vesper/attacks.js) · [updateRhythm](../engine/rhythm.js) · [Wing and track cues](../bosses/vesper/view.js) · [Nocturne](../bosses/vesper/audio.js) · [Combat tests](../tests/bosses/vesper.test.js)

## Developer patterns

The editor presents all eight Calls with derived Echoes. Clean and Missed test overrides select the Scales branch while preserving actual note judgements and combined return damage. See the [editor guide](../README.md#pattern-editor).

The [reference clear](../ARCHITECTURE.md#health-and-scores) keeps its inputs and timing after the extra heart and flat hit penalty. With one hit it earns 83,093 (A).
