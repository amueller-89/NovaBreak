# Nova Break

Nova Break is a boss-only bullet hell game. The pilot deals damage by returning attacks. The best moment in a fight is recognizing a phrase, threading a gap and playing the whole answer cleanly.

## Core

- **Make retries teach something.** Story Mode repeats the original order with rhythm previews on Oni-9 and Vesper and a gentler J. Standard draws complete Phrases by Type on each attempt, including retries. Keep each Phrase recognizable and every join playable. Aim and lane placement can respond to the pilot. A player should be able to explain what hit them and what to try next.
- **Make positioning matter.** J catches one eligible projectile per press. Success resets the parry immediately and leaves the pilot vulnerable to nearby shots. A miss costs recovery time. Cyan shots can be parried. Red shots require movement or a roll. The faint gray outline on the pilot shows the actual hitbox.
- **Give each action a clear job.** Space or Xbox A starts a spot dodge from neutral or a roll while moving. Picking a direction within four frames at 60 FPS turns the dodge into a full roll without speeding up the spin or extending protection. Closing cyan rings follow the pilot through movement and rolls and demand a timed J. K redirects gold attacks. A successful K resets immediately for the next press. L vaults violet spikes descending from above. Keep those shapes distinct even in a crowded field.
- **Let the finishing hit land.** Phase one ends with a boss-specific reaction. Clear danger, bring the pilot back to center, restore full health and reveal phase two. Pause the score clock throughout. Reserve the full shatter for victory.
- **Reward mastery.** Each phase starts with three hearts. Deduct 10,000 points per hit across the whole fight. Reward fast clears and perfect parries. Reserve S for no-hit clears worth at least 95,000 points. Keep Local and Global Standard boards per boss with three-letter initials. Preserve earned grades and points across balance updates. [Sharing](GUIDE.md#global-high-scores) must never delay retries, local saves or unlocks. Story Mode skips scoring. Practice settings, infinite health and phase jumps stay separate from scores and unlocks. Infinite health preserves normal hit feedback and recovery.

## Art and sound

Hold each opening nameplate for about three seconds. A key, controller button, click or tap once the name lands starts the pullback early. Leave this unprompted. Retries go straight to combat.

After any boss falls, hold the final frame with the boss’s name and “defeated”. Wait for a fresh keypress, controller button, click or tap before showing results. Start Solar Crown II one second after the final frame appears. Keep the same timing if the player advances early, and let the music continue through score entry and the high score board.

Aim for a 1990s sci-fi cartoon with inked silhouettes, hard cel shadows, painted space backdrops and bright arcade accents. Keep the playfield quiet enough to read a shot against it. Show the sword rising on a deflect and the pilot lifting on a vault. Keep action glows faint so the hitbox stays visible.

Use pose, sound and motion to announce an attack before impact. A player should be able to hear the beat, distinguish a clean counter from a miss and still read the attack with sound muted. Keep essential timing cues audible with music off.

## Tutorial

Let the crane mentor demonstrate each answer in the orbital dojo. Keep cards short and use the actual pilot, attacks and input labels in the examples. Each drill isolates a single skill from Oni-9. Start with three all-blue Fans, restore the Standard Burns, then teach immediate parry resets with three evenly spaced taps about 350 ms apart. Keep the menu music playing under the combat cues. Repeat the same Ring sequence without the bar so players learn to read the markers. End with the two special counters, double L into K and a roll into the gap. A miss repeats just that card. See the [guide](GUIDE.md#start-battle) for access and retries.

## Bosses

Start Battle stacks Standard (the default) and Story Mode in a side panel beside the boss cards. Bosses unlock in order — Oni-9, Vesper, Redline and Dead Air. Standard clears open both modes for the next boss. Story clears open only Story Mode. Highlighting a Story-only boss disables Standard. Locked slots show only a question mark and “Unknown threat”. In developer mode, the same cards expose both phases of every fight. Settings and the gear let you override the chosen preset for unranked practice. Each boss name links to its thread’s design notes.

### [Oni-9](design/oni-9.md)

Teach the difference between picking one shot out of a fan and answering every beat of a ring phrase. Striped lanes force a move. His gauntlets draw together, the visor glints and two clicks count the pilot in.

Open on the mask, cock each gauntlet, then swing both wide as the name lands. Flash once and hold the pose before pulling back into combat. At the phase break, let Oni-9 buckle and hang with his head down before his eyes reignite and he surges into Core Overdrive.

The winning hit stops the clock and shorts out his armor. Small explosions race inward from the shoulders and gauntlets before the reactor blows.

**Playtest question** — Can a first-time player tell when to stop dodging and start tapping J?

### [Vesper](design/vesper.md)

Make the fight feel like a duet. Play one eight-count Call. Fold the wings for two counts before each eight-count Echo. Phase one has one Echo and phase two has two. Both phases mix J, K and rests. A clean duet cracks a lens. A miss brings falling scales and three quick K counters after the final echo. The fan close behind a vault stays live until it clears. The next call waits. Keep the music moody, ethereal and menacing.

**Playtest question** — With phase one at 280 HP, how often does a clean run get past the third echo? Keep the reward for perfect returns.

### [Redline](design/redline.md)

Let Redline loom over the pilot, then teach the cyan track with two Crossings before the first Run. Give each hand its own job. Tap `J J ·` while steering to the cyan track. Switchback keeps the same rail clacks and changes the answer to `J K ·`. Both inputs work during a one-lane roll. Give players time to cross both lanes and a full second to follow the final cyan track after a fakeout.

**Playtest question** — Can the player read the next safe track without losing the beat?

### [Dead Air](design/dead-air.md)

Test attention and positioning. Three TVs fill the arena, but only one channel is dangerous. Use channel colors for trails and hollow shots. Live orbs follow the shared cyan and red cues. Show NEXT, then cut the music on the Snap. Keep the pilot and Fans moving. All shots pass through the pilot for half a second in the background and a one-second preview of the incoming TV. Its shots go Live on the new downbeat. Give Tidal, Neon and Volt distinct musical identities. Both phases currently use the same rules.

**Playtest question** — Can the player plan a safe route through the switch? Phase two complexity is still open.

## Working across threads

Use the [shared glossary](GLOSSARY.md) for mechanics, attack patterns and rhythm notation. Track open work and possible directions in the [roadmap](ROADMAP.md).

See [thread responsibilities](AGENTS.md#threads-and-worktrees). Record durable shared decisions here and fight-specific decisions on the boss page. Keep exact controls and balance tables in the [game guide](GUIDE.md) and art references in [ART.md](ART.md).
