# Dead Air, the Pirate Broadcaster

Dead Air unlocks after Redline. The test is whether players can plan a route through a Snap. Phase two is open for discussion. Core coordinates releases.

## What the player should read

When NEXT shows Volt, find a gap in its hollow lime shots while still dodging or parrying Neon's solid shots. After the Snap, move through that gap even if pink Ghosts cross it.

- **Which TV?** Channel color identifies the source on the TV, hollow Ghosts and trails. Ghosts pass through the Core and never take a parry. Draw Live shots last so a Ghost can't hide a threat.
- **Which action?** Read the solid center. J returns one cyan Orb. Dodge or roll through red Burns. A hollow cyan Tidal shot is still a Ghost. A successful J leaves nearby shots dangerous.

## Current broadcast

The tuxedoed TV host floats between orbital radio towers, microphone in the left glove, right glove poised to snap. Colored spotlights pick out the TVs against a dark starfield. Each station has a distinct sound so players can hear which TV took over.

| TV | Music | Live time before Snap | Fan interval |
| --- | --- | ---: | ---: |
| 01 Tidal · left · cyan | Floating 6/8 chords and echoing bells | 5.40 s | 642 ms |
| 02 Neon · center · pink | 90 BPM, syncopated bass and offbeat electric piano | 5.33 s | 558 ms |
| 03 Volt · right · lime | 120 BPM, four-on-the-floor kick and gated chip lead | 4.00 s | 508 ms |

Times are rounded at full speed. Live times exclude the switch. Fan clocks run continuously.

### Built-in station Loops

- **Story** keeps Original in both phases. Neon → Volt → Tidal → Volt → Neon → Tidal.
- **Standard, phase one** starts on Neon, visits the two side TVs in either order, then repeats that structure with a fresh draw. Neon always returns in the fourth Slot.
- **Standard, Second Set** starts on Neon and switches to either side. The middle two Slots can draw any TV except the one already Live. The final two visit both sides, so the switch back to Neon is always distinct.

Standard uses the seeded Slot draws with one candidate ID per TV in each phase. Consecutive draws exclude the current channel. The last station previews the next Loop before the Snap. Each phase starts fresh, even if a finishing return lands during that preview. The draw changes station order only.

All three TVs fire aimed Fans on independent clocks. Neon fires straight. Tidal and Volt bend the outer shots slightly. The station clock times the switch. Time J by the approaching Orb.

1. **Tell.** The HUD shows NEXT throughout. In the last second the incoming TV lights up and its Ghosts brighten. The host raises the snapping glove over the final 780 ms.
2. **Snap · 500 ms.** The glove flashes, a ring expands and the finger snap cuts the music. All shots turn hollow behind the pilot. Movement, Fans and the fight clock continue.
3. **Wind-up · 1,000 ms.** Radio static rises. The incoming TV’s Orbs and Burns light up in flight so players can steer toward a gap. The HUD says SHOTS PASS THROUGH. Nothing can hit the Core or take a parry during either part of the switch.
4. **Live.** The TV takes over on the first downbeat. J works on its Orbs and the pilot gets 300 ms of protection against overlap. The snap and station chime still work with music off.

Developer Tuning exposes Inactive time and Wind-up time in 50 ms steps from 0 to 3,000 ms. Both values latch at the Snap. Earlier replays keep the one-second freeze.

## Phases and history

Phase one has **320 HP**. Phase two, **Second Set**, has **465 HP** and restarts on Neon with the same Fans and station timings.

### On air, recovery and sign-off

The host makes the same gesture three times. Watch the right glove and the face to tell whether it worked. These scenes pause combat and score time. Their cues are separate from the moving station Snap.

- **Full entrance · 6.5 s.** The sets warm up left to right with three panned tones. The spotlights find the host, he raises the mic and the snap at 2.55 s locks the nameplate and Neon LIVE into place. Hold the pose before pulling back. A direct phase-two jump keeps the short Second Set card. Retries enter combat immediately.
- **Recovery · 3.4 s.** Clear the field and recenter the pilot as the picture rolls. The host struggles through the static. His snap at 1.9 s restores full health, locks all three screens and brings back the opening chord for Second Set.
- **Sign-off · 3.5 s to “Dead Air defeated”.** The winning hit cuts the track. The same wind-up ends in a weak click at 0.95 s. Tidal and Volt go dark, the mic slips, then Neon dies. The host's face shrinks to a line and a fading dot. Leave the last 0.55 s dark and silent.

Keep the [scene timing](../bosses/dead-air/attacks.js), [host animation](../bosses/dead-air/motion.js) and [sound cues](../bosses/dead-air/audio.js) aligned when changing a pose.

The [earlier Instant Replay design](https://github.com/amueller-89/NovaBreak/blob/d094c2c9828dabe9eaa4a257d40508e99d1464f8/README.md#dead-air-the-pirate-broadcaster) used beat-timed returns, reversed paths and TV blackouts. The current fight keeps all three TVs firing. There are no Rings, Ks or Ls.

## Next playtest

- With sound muted, can players point to the next dangerous shots before the first Snap, especially when Tidal is next?
- With sound on, do the snap, brief gap in music and new downbeat feel like one switch? Can players move clear before protection ends?
- Does Second Set need a new positioning challenge, or does sustaining the same read for longer hold up?

See the [design goals](../DESIGN.md#dead-air), [glossary](../GLOSSARY.md), [practice controls](../GUIDE.md#developer-practice) and [art references](../ART.md#dead-air-sprite). Check [station timing](../bosses/dead-air/attacks.js), [visual cues](../bosses/dead-air/view.js), [music](../bosses/dead-air/audio.js) and [switch tests](../tests/bosses/dead-air.test.js) together when tuning a Snap.

## Developer patterns

The editor uses six whole station slots per phase. Emitter offsets and gaps follow active ticks across station boundaries. A contextual test carries Ghosts into the selected station. Check the stage adapter whenever the public schedule changes. See the [editor guide](../GUIDE.md#pattern-editor).

The [reference clear](../ARCHITECTURE.md#health-and-scores) now counts the moving switches as fight time. The same pilot clears both phases with no hits for 88,799 (A).
