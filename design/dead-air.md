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

Times are rounded at full speed and exclude the freeze.

### Built-in station Loops

- **Story** keeps Original in both phases. Neon → Volt → Tidal → Volt → Neon → Tidal.
- **Standard, phase one** starts on Neon, visits the two side TVs in either order, then repeats that structure with a fresh draw. Neon always returns in the fourth Slot.
- **Standard, Second Set** starts on Neon and switches to either side. The middle two Slots can draw any TV except the one already Live. The final two visit both sides, so the switch back to Neon is always distinct.

Standard uses the seeded Slot draws with one candidate ID per TV in each phase. Consecutive draws exclude the current channel. The last station previews the next Loop before the Snap. Each phase starts fresh, even if a finishing return lands during that preview. The draw changes station order only.

All three TVs fire aimed Fans on independent clocks. Neon fires straight. Tidal and Volt bend the outer shots slightly. The station clock times the switch. Time J by the approaching Orb.

1. **Tell.** The HUD shows NEXT throughout. In the last second the incoming TV lights up and its Ghosts brighten. The host raises the snapping glove over the final 780 ms.
2. **Snap.** The finger snap cuts the music. A pause symbol fills the host's face. Movement, timers and collisions freeze for one second. Radio static swells over the last 200 ms. The snap effect is audible with music off.
3. **Resume.** Movement, the new Live TV and its first downbeat start together. The new TV's Ghosts become solid in flight and the old TV's shots turn hollow. Fan timing and trajectories continue unchanged. The pilot gets 300 ms of protection in case a shot turns Live on the Core. With music off, the station chime still marks the switch.

## Phases and history

Phase one has **320 HP**. Phase two, **Second Set**, has **465 HP** and restarts on Neon with the same Fans and station timings.

### On air, recovery and sign-off

The host makes the same gesture three times. Watch the right glove and the face to tell whether it worked. These scenes pause combat and score time. Their cues are separate from the one-second station Snap.

- **Full entrance · 6.5 s.** The sets warm up left to right with three panned tones. The spotlights find the host, he raises the mic and the snap at 2.55 s locks the nameplate and Neon LIVE into place. Hold the pose before pulling back. A direct phase-two jump keeps the short Second Set card. Retries enter combat immediately.
- **Recovery · 3.4 s.** Clear the field and recenter the pilot as the picture rolls. The host struggles through the static. His snap at 1.9 s restores full health, locks all three screens and brings back the opening chord for Second Set.
- **Sign-off · 3.5 s to “Dead Air defeated”.** The winning hit cuts the track. The same wind-up ends in a weak click at 0.95 s. Tidal and Volt go dark, the mic slips, then Neon dies. The host's face shrinks to a line and a fading dot. Leave the last 0.55 s dark and silent.

Keep the [scene timing](../bosses/dead-air/attacks.js), [host animation](../bosses/dead-air/motion.js) and [sound cues](../bosses/dead-air/audio.js) aligned when changing a pose.

The [earlier Instant Replay design](https://github.com/amueller-89/NovaBreak/blob/d094c2c9828dabe9eaa4a257d40508e99d1464f8/README.md#dead-air-the-pirate-broadcaster) used beat-timed returns, reversed paths and TV blackouts. The current fight keeps all three TVs firing. There are no Rings, Ks or Ls.

## Next playtest

- With sound muted, can players point to the next dangerous shots before the first Snap, especially when Tidal is next?
- With sound on, do the snap, brief gap in music and new downbeat feel like one switch? Can players move clear before protection ends?
- Does Second Set need a new positioning challenge, or does sustaining the same read for longer hold up?

See the [design goals](../DESIGN.md#dead-air), [glossary](../GLOSSARY.md), [practice controls](../README.md#developer-practice) and [art references](../ART.md#dead-air-sprite). Check [station timing](../bosses/dead-air/attacks.js), [visual cues](../bosses/dead-air/view.js), [music](../bosses/dead-air/audio.js) and [switch tests](../tests/bosses/dead-air.test.js) together when tuning a Snap.

## Developer patterns

The editor uses six whole station slots per phase. Emitter offsets and gaps follow active ticks across station boundaries. A contextual test carries Ghosts into the selected station. Check the stage adapter whenever the public schedule changes. See the [editor guide](../README.md#pattern-editor).

The [reference clear](../ARCHITECTURE.md#health-and-scores) keeps its inputs and timing after the extra heart and flat hit penalty. With no hits it earns 91,114 (A).
