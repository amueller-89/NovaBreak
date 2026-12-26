# Dead Air, the Pirate Broadcaster

Dead Air unlocks after Redline. The test is whether players can plan a route through a Snap. Core coordinates releases.

## What the player should read

When NEXT shows Volt, find a gap in its hollow lime shots while still dodging or parrying Neon's solid shots. After the Snap, move through that gap even if pink Ghosts cross it.

- **Which TV?** Channel color identifies the source on the TV, hollow Ghosts and trails. Ghosts pass through the Core and never take a parry. Draw Live shots last so a Ghost can't hide a threat.
- **Which action?** Read the solid center. J returns one cyan Orb. Dodge or roll through red Burns. A hollow cyan Tidal shot is still a Ghost. A successful J leaves nearby shots dangerous.

## Current broadcast

The tuxedoed TV host floats between orbital radio towers, microphone in the left glove, right glove poised to snap. Colored spotlights pick out the TVs against a dark starfield. Each station has a distinct sound so players can hear which TV took over.

| TV | Music | Live time before Snap | Pattern repeats every |
| --- | --- | ---: | ---: |
| 01 Tidal · left · cyan | Floating 6/8 chords and echoing bells | 5.40 s | 3.85 s |
| 02 Neon · center · pink | 90 BPM, syncopated bass and offbeat electric piano | 5.33 s | 558 ms |
| 03 Volt · right · lime | 120 BPM, four-on-the-floor kick and gated chip lead | 4.00 s | 3.05 s |

Times are rounded at full speed. Live times exclude the switch. Emitter clocks run continuously.

### Built-in station Loops

- **Story** keeps Original in both phases. Neon → Volt → Tidal → Volt → Neon → Tidal.
- **Standard, phase one** starts on Neon, visits the two side TVs in either order, then repeats that structure with a fresh draw. Neon always returns in the fourth Slot.
- **Standard, Second Set** starts on Neon and switches to either side. The middle two Slots can draw any TV except the one already Live. The final two visit both sides, so the switch back to Neon is always distinct.

Standard uses the seeded Slot draws with one candidate ID per TV in each phase. Consecutive draws exclude the current channel. The last station previews the next Loop before the Snap. Each phase starts fresh, even if a finishing return lands during that preview. The draw changes station order only.

The lead TV supplies the music and sets the Phrase length. Each TV has a distinct pattern on its own clock. Judge J by the approaching Orb.

- **Neon** keeps the original wide aimed Fan with straight trajectories. Its Burn sequence still accounts for how many shots the old side patterns would have fired. The new side patterns share a separate counter.
- **Tidal** borrows [Oni-9’s Spiral into Fans](oni-9.md#story-and-original-loops). Four slow spreads rotate every 320 ms. Two faster aimed Fans follow at 2.25 and 2.89 s. The next Spiral reverses direction. All shots fly straight after release.
- **Volt** borrows Oni-9’s three-then-two Crossfire. Aim from alternating edges of the TV at each release. The first three Fans widen from three to five to seven shots. After a second, answer with five and nine. Keep the 380 ms spacing within each group and the same shot speed so the second Fan stays distinct.

1. **Tell.** The HUD shows NEXT before the Snap. In the last second the incoming TVs light up and their Ghosts brighten. The host raises the snapping glove over the final 780 ms.
2. **Snap · 500 ms.** The glove flashes, a ring expands and the finger snap cuts the music. All shots turn hollow behind the pilot. Movement, emitters and the fight clock continue.
3. **Wind-up · 1,000 ms.** Radio static rises. The incoming TVs’ Orbs and Burns light up in flight. J returns one lit Orb with normal damage and immediate reset. Burns and unreturned Orbs still pass through the Core. Hollow Ghosts never take a parry.
4. **Live.** The lit TVs take over together on the first downbeat. The pilot gets 300 ms of protection against overlap. The snap and station chime still work with music off.

Developer Tuning exposes Inactive time and Wind-up time in 50 ms steps from 0 to 3,000 ms. Both values latch at the Snap. Earlier replays retain their original Fans, Live channel and Snap behavior.

## Phases and history

Phase one has **320 HP** and one Live TV at a time. **Second Set** has **465 HP** and two Live TVs throughout each Phrase. Neon leads with Tidal, Volt leads with Neon, and Tidal leads with Volt. The pair changes with each lead, leaving one familiar pattern across the switch.

At each Snap, check whether the host has **less than 30%** of the current phase’s HP. If so, preview all three TVs and make them Live for the first 240 ticks of the new Phrase. THEN shows the regular lineup that continues afterward. Keep the lead track running. A return landing during wind-up cannot change the announced lineup.

### On air, recovery and sign-off

The host makes the same gesture three times. Watch the right glove and the face to tell whether it worked. These scenes pause combat and score time. Their cues are separate from the moving station Snap.

- **Full entrance · 6.5 s.** The sets warm up left to right with three panned tones. The spotlights find the host, he raises the mic and the snap at 2.55 s locks the nameplate and Neon LIVE into place. Hold the pose before pulling back. A direct phase-two jump keeps the short Second Set card. Retries enter combat immediately.
- **Recovery · 3.4 s.** Clear the field and recenter the pilot as the picture rolls. The host struggles through the static. His snap at 1.9 s restores full health, locks all three screens and brings back the opening chord with Neon and Tidal Live.
- **Sign-off · 3.5 s to “Dead Air defeated”.** The winning hit cuts the track. The same wind-up ends in a weak click at 0.95 s. Tidal and Volt go dark, the mic slips, then Neon dies. The host's face shrinks to a line and a fading dot. Leave the last 0.55 s dark and silent.

Keep the [scene timing](../bosses/dead-air/attacks.js), [host animation](../bosses/dead-air/motion.js) and [sound cues](../bosses/dead-air/audio.js) aligned when changing a pose.

The [earlier Instant Replay design](https://github.com/amueller-89/NovaBreak/blob/d094c2c9828dabe9eaa4a257d40508e99d1464f8/README.md#dead-air-the-pirate-broadcaster) used beat-timed returns, reversed paths and TV blackouts. The current fight keeps all three TVs firing. There are no Rings, Ks or Ls.

## Next playtest

- With sound muted, can players point to the next dangerous shots before the first Snap, especially when Tidal is next?
- With sound on, do the snap, brief gap in music and new downbeat feel like one switch? Can players move clear before protection ends?
- Can players track the returning pair through the two-second trio and use wind-up parries to open a route?

See the [design goals](../DESIGN.md#dead-air), [glossary](../GLOSSARY.md), [practice controls](../GUIDE.md#developer-practice) and [art references](../ART.md#dead-air-sprite). Check [station timing](../bosses/dead-air/attacks.js), [visual cues](../bosses/dead-air/view.js), [music](../bosses/dead-air/audio.js) and [switch tests](../tests/bosses/dead-air.test.js) together when tuning a Snap.

## Developer patterns

The editor uses six whole station slots per phase. Emitter offsets and gaps follow active ticks across station boundaries. A contextual test carries Ghosts into the selected station. Check the stage adapter whenever the public schedule changes. See the [editor guide](../GUIDE.md#pattern-editor).

The [reference clear](../ARCHITECTURE.md#health-and-scores) uses the original pilot and earns 89,483 (A) with one hit in Second Set. The Standard test pilot also takes wind-up parries and sidesteps diagonal Burns from overlapping TVs.
