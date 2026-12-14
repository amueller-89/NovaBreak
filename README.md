# Nova Break

**[Play Nova Break](https://amueller-89.github.io/NovaBreak/)** — a bullet hell boss rush where every parry sends a shot back. Beat Oni-9 to unlock Vesper. Start Battle then lets you pick either two-phase duel.

To play locally, open **index.html** from a copy of the repository. No server or dependencies are required. For a single portable file, run `node build.js` and open **Nova Break.html**. High scores stay in the browser, with separate records for the hosted and offline games.

## Oni-9

Oni-9 starts with three aimed fans. Stand still and use the big central shot to learn the parry timing. The second and third shots are closer together. When the striped lanes appear, roll sideways into a gap and stay there until the lanes fade.

Every point of damage comes from returning an attack. Your only vulnerable point is the bright dot on your back. Two hits in one phase end the run. Breaking the first health bar restores both hearts, clears the sky, and starts the second phase. The attack order repeats, with aim and lane placement responding to your position.

Each parry catches the single closest bullet within reach. The others keep flying, so choose a gap before you counter a dense volley. A successful parry resets immediately and grants no invulnerability.

**Orange × orbs cannot be parried.** Move around them or roll through them. They make up 15% of ordinary shots, distributed in a repeatable pattern each phase. Pink timing rings, Vesper's scales and melody, special counters and Dead Air's scripted broadcasts keep their original defenses.

When Oni-9 draws his gauntlets together and his visor glints, listen for two count-in clicks. Tap once as each pink ring reaches the four markers around your pilot. The dots below the boss health bar preview the rhythm. The rings track you through movement and rolls. The first sequence goes **tap, tap, tap … tap-tap**.

## Vesper, the Mourning Bell

Listen for eight counts while Vesper's wing lenses play a melody. Her wings close for a two-count break. Echo the pattern as they reopen. Each count lasts a quarter of a second. In both phases, parry pink circles (J) and redirect gold diamonds (K). Dots mark rests. Phase one opens with **J · J · K · J ·**. Phase two opens with **J J · K · · J J**.

Hit every note to crack a lens and cancel the next shower of falling scales and gold beams. If you miss, steer through the gaps and watch for three beams, three counts apart. Tap K as each circle flashes white. Watch for crossing fans and descending spikes between melodies. In the last duet, the wings swap roles.

Vesper fires a fast fan just as you vault the spikes. From the center, expect the first parry about three counts after the vault. The next melody waits until the last shot leaves the arena or gets countered.

Vesper's score layers slow synth chords, stereo bells and a bass pulse that quickens in phase two. Turning Music off keeps the wing cues audible. The visual track works with all sound muted.

## Developer practice

Redline and Dead Air are experimental. Both phases are available only in the unranked developer menu. Their earlier high scores stay in browser storage.

Use the controls below the hearts to study a fight. **P** freezes the arena without covering it. Press **.** to advance 1/60 of a second and stay frozen. **[** and **]** adjust game speed between ¼, ½, ¾ and full speed. Esc still opens the pause menu.

Open **Tuning** from phase selection, the pause menu or with **T** during practice. Set the dodge-only percentage per boss and adjust parry timing and reach, roll cooldown, movement speed, ordinary orb speed and return damage across all practice fights. The missed parry lockout counts from the press and cannot end before the active window. Set it to zero for no extra recovery. A successful parry always resets immediately.

Changes apply to new shots and actions. Settings persist in this browser and never affect scored play. Reset All restores the practice defaults.

### Redline, the Last Express

The crossing bells give you four counts to get off the striped tracks. Move up or down into cyan and stay there until the train passes. Parry as each pink ring reaches the cyan circle. Dark slots are rests. The first two trains play **· · J J · · J J**.

In Switchback, the tail uncouples and takes a second track. Stay in the path of the headlight and redirect it into the coupler for 40 damage, or roll out of its path. The first split train plays **· · J J · K · L**. Listen for the wheel clacks between crossings and look out for the open fans on the overpass.

### Dead Air, the Pirate Broadcaster

The host snaps in place of the snare. Stay between the marks and listen to the bass. One beat after the snap, the lit TV releases pink shots. One beat later, parry as the arrows meet the marks. The first two phrases play **J · J · J · J ·**. Hollow shots are always safe. You can also move into a gap.

Instant Replay records the original trajectories. The first phrase plays **J J · · ↑J ↑J · L**. Catch the same shot on both passes to take a TV off air, add 12 damage to the return, and silence that channel during intermission. If you knock out all three TVs, the host takes over with a pair of gold beams. The screens reset after intermission.

Both fights run at 100 BPM with 300 ms between counts. Successful counters play a rising melody. Music and combat pause together. Turn Music off to practice with just the cues and effects.

## Controls

| Control | Action |
| --- | --- |
| WASD or arrows | Move |
| J or click in arena | Parry one pink shot or one closing ring per press. |
| Space | Roll in the current movement direction, or horizontally when stationary |
| K | Redirect a gold beam or answer a gold note when the marks flash white |
| L | Clear the descending violet spikes when the arrows flash white |
| Esc or P | Pause or resume |
| R | Retry from pause or results |
| M / F | Mute / fullscreen |
| Arrow keys, Enter | Navigate menus and confirm |

Touch controls support drag steering and four action buttons. The arena is designed for landscape play. Settings include sound, music, counter prompts, screen shake, and scanlines.

## Scoring and initials

Only regular victories earn a score. Oni-9 and Vesper have separate local top tens. Vesper unlocks on your first Oni-9 win, even if you skip initials. Existing clears also count. Developer practice runs skip both scoring and unlocks. A clear is worth 10,000 points plus three bonuses.

| Bonus | Points |
| --- | --- |
| Damage avoided across both phases | 30,000 for no hits, 12,000 for one hit, 0 for two hits |
| Clear speed | 1,600,000 divided by active combat seconds, rounded down |
| Perfect parries | 750 each, including perfect ring counters |

S starts at 95,000, A at 75,000, B at 55,000 and C at 40,000. Lower scores earn D. Phase healing leaves the hit count intact. The timer excludes pauses, introductions and impact freezes.

For a top-ten clear, type three letters and press Enter to save. You can also move between letters with Left and Right, cycle letters with Up and Down, or tap the arrows. Escape moves the selection to Fight Again. High Scores on the main menu shows the top ten in this browser for this game file. Ties favor faster runs, then fewer hits, then more perfect parries. Identical results keep their original order. If browser storage is blocked, the board lasts until reload.

## Working on the game

- Run `node --test` to check collisions, counters, recovery, phase changes, full simulated clears, scoring and high score storage.
- Run `node build.js` to refresh the portable **Nova Break.html** after editing the source.
- `combat.js` contains the fixed 120 Hz simulation. Edit `RULES` and `BOSSES` to tune health and timing, and `score(phase)` or `vesperScore(phase)` to change attack patterns.
- `encounters.js` contains Redline's and Dead Air's beat charts and attack logic. `stage-view.js` and `stage-audio.js` draw and score those fights using the same clock.
- `scores.js` contains the scoring formula, rank thresholds and local leaderboard.
- `game.js` handles inputs, menus, pause, and the frame loop. `view.js` draws the arena. `audio.js` generates the synth track and effects using Web Audio.
- [Artwork and prompts](ART.md) document the generated art. The title mark is an original SVG. Exo 2 and Chakra Petch are bundled with their licenses under `assets/`.

## Starting balance

| Boss | Phase 1 HP | Phase 2 HP |
| --- | ---: | ---: |
| Oni-9 | 260 | 360 |
| Vesper | 215 | 515 |
| Redline | 340 | 515 |
| Dead Air | 320 | 465 |

Parry is active for 170 ms. A miss takes 460 ms from the initial press to recover. Returns deal 7 damage, perfect returns deal 11, and standard special counters deal 20. Both specials are active for 220 ms. Roll grants 245 ms of invulnerability against ordinary attacks and takes 760 ms to recharge.

Oni-9's four ring patterns use eighth notes at 132 BPM. Vesper uses eighth notes at 120 BPM. Tap within 85 ms of the beat for a parry or within 38 ms for a perfect. The clock keeps running through hits and counters. A missed ring costs one heart and gives 320 ms of protection to recover.
