# Oni-9

Oni-9 opens Nova Break. A first clear unlocks Vesper. Teach **when to pick one Orb and when to answer every Ring**. Retries should let players try a better position or rhythm immediately.

## What to read

- **Fans.** Let the pilot stand still and parry the first two center Orbs. Move the third Fan’s nearest Burn to the center so the pilot has to move or roll. Leave a cyan Orb on either side for a sidestep and J. Each Fan aims at release. J returns one Orb and resets on success. Neighboring shots stay live, so pick a gap and dodge red Burns.
- **Striped lanes.** Press Space while moving left or right to roll out of the targeted stripe. Stay in the gap through the 0.48 s strike. Lane shift and Lane into L give 1.28 s of warning. The other lane Phrases give 1.06 s.
- **Ring Phrases.** Start the count-in when the pilot can hold position through the last Ring. Orbs and Burns elsewhere keep flying and remain dangerous if the pilot moves into them. Story Mode leaves one second after the last nearby shot. Oni-9 draws his gauntlets together and flashes his visor. Two clicks count in the first J on beat three. Rings follow through rolls. A miss leaves the next beat in place.
- **K and L.** Redirect gold or vault violet on the white flash. Each counter has a 220 ms window and returns 20 damage. A successful K resets immediately. L retains its cooldown.

## Story and Original Loops

Times follow the authored schedule in seconds from each Loop’s start. Only a Ring count-in can delay the public schedule. Check for shots within J reach plus 8 px or on course to enter that space through the final J window. Allow for the remaining turn of curving Petals. Shift later attacks together. Movement, parries and the scoring clock continue. The first J lands 0.91 s after the count-in begins. Each symbol is an eighth note at 132 BPM (227 ms). The [public timing presets](../PUBLIC-MODES.md) allow ±85 ms for Standard and ±105 ms for Story Mode. Perfect stays at ±38 ms.

| Phase | First J | Phrase |
| --- | ---: | --- |
| 1 | 5.60 | `J · J · J · · J J` |
| 1 | 19.24 | `J J · J J · · J` |
| 2 | 5.03 | `J J J · · J J J` |
| 2 | 20.57 | `J J · J J J · J J` |

**Phase one · 260 HP · 30.39 s.** Three Fans fire at 0.45, 1.42 and 2.06 s. Lanes at 2.83 teach the longer roll. After the first Phrase come a Spiral, Fan, K, three Fans, lanes and L. The second Phrase leads into Petals, two Fans, a reverse Spiral and K.

**Core Overdrive · 360 HP · 31.53 s.** A Spiral overlaps two Fans before K and the first Phrase. Lanes, Petals and Fans lead into **double L into K**. Next come lanes with five alternating Fans, double K and the second Phrase. Finish with lanes, opposing Spirals from both hands, L, three Fans and K.

Double L into K replaced the first solo L in phase two. Impacts at 11.97, 12.88 and 13.79 s leave two beats between counters, enough for L’s 680 ms cooldown. An extra eighth note after K gave both [simulated pilots](../tests/bosses/oni-9.test.js) room to clear the following Fans.

## Standard

Story plays Original in fixed order with dots previewing each Ring sequence. Standard hides the strip above the action. Read the two clicks, visor and closing Rings around the pilot.

**Phase one.** The [second Slot](../bosses/oni-9/patterns.js) can draw any of seven lane or seven Ring Phrases with equal weight. The opening Slot gives the last Fan an extra 0.75 s before the next Phrase. Keep Lane into L after Twin hands.

- **Rings.** The third Slot always draws Rings before the next dodge. Consecutive sequences use different rhythms. Later Ring Slots draw from the same seven choices. The pool includes the four Story sequences above plus `J · · J J · J J`, `J J · J J · J J` and `J J J · J · J J J`.
- **Lanes.** Draw from Lane shift, Lane into L, Petal lanes, both Crossfire variations and both Twin Spirals. Crossfire can switch hands and group its five Fans into three then two. Twin Spirals can reverse together. The late phase-two dodge draws Petal lanes or either Twin Spirals variation.

**Core Overdrive · Color Check 2.** Open with five Rings and three K/L counters. Lane shift and Twin hands give the player a movement break before six Rings and four counters. Follow Crossfire with seven Rings, then Petal lanes or Twin Spirals. Each Ring Slot draws a rhythm with the corresponding number of taps.

Teach the player to read each gold or violet Tell. The three-counter set has six variations and the four-counter set has ten. Each timing pattern has a counterpart with the colors reversed. Tells last 770–1,150 ms and impacts are 920–1,290 ms apart. The first playtest had 17 counters per Loop and left little room for Rings. Keeping seven counters brings all three Ring sequences into a typical clear.

## Staging and sound

Frame the [horned mask and crimson armor](../ART.md#bosspng) against the night skyline. Sawtooth bass and a bright triangle arpeggio drop out for Ring Phrases so the count and impacts carry the beat. Both cues work with music off.

- **Entrance.** The full entrance takes 6.52 s. Cock each gauntlet and swing wide. At 2.10 s the nameplate lands with a single flash, a metallic chord and a 450 ms freeze-frame. Retries skip it.
- **Phase break.** He buckles, hangs head down, then reignites at 1.9 s with the entrance chord an octave lower. Restore full health and resume combat after about 3.4 s.
- **Victory.** Clear danger and stop scoring on the winning hit. Electrical arcs and eleven accelerating blasts travel inward. The reactor blows at 2.5 s, leaving another second for debris before “Oni-9 defeated” appears.

## Open playtest questions

Can a new player recognize the switch from dodging to J by the first count-in, including with sound muted? In Standard, can they switch from six Rings to reading four individual K/L Tells?

See the [shared rules](../DESIGN.md), [glossary](../GLOSSARY.md) and [balance](../GUIDE.md#starting-balance). In [attack schedule](../bosses/oni-9/attacks.js), inspect the returned `score(phase)` after all timing shifts. The internal `ring` event fires a Bloom. `rhythm` starts a Ring Phrase.

## Developer patterns

The editor groups the authored score into 11 and 9 Phrases. A Spiral expands into ordered Blooms, including paired left and right emissions. Double L into K anchors beat one to the first impact. See the [editor guide](../GUIDE.md#pattern-editor).

The [reference clear](../ARCHITECTURE.md#health-and-scores) first changes at tick 4857. The first phase-two count-in starts with 16 shots still flying safely past the pilot. The clear takes 43.42 s with the same two hits and earns 79,351 (A).
