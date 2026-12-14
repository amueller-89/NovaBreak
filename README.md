# Nova Break

**[Play Nova Break](https://amueller-89.github.io/NovaBreak/)** — a two-phase bullet hell duel where every parry sends a shot back at Oni-9.

To play locally, open **index.html** from a copy of the repository. No server or dependencies are required. For a single portable file, run `node build.js` and open **Nova Break.html**. High scores stay in the browser, with separate records for the hosted and offline games.

## The duel

Oni-9 starts with three aimed fans. Stand still and use the big central shot to learn the parry timing. The second and third shots are closer together. When the striped lanes appear, roll sideways into a gap and stay there until the lanes fade.

Every point of damage comes from returning an attack. Your only vulnerable point is the bright dot on your back. Two hits in one phase end the run. Breaking the first health bar restores both hearts, clears the sky, and starts the second phase. The attack order repeats, with aim and lane placement responding to your position.

Each parry catches the single closest bullet within reach. The others keep flying, so choose a gap before you counter a dense volley. A successful parry resets immediately and grants no invulnerability.

When Oni-9 draws his gauntlets together and his visor glints, listen for two count-in clicks. Tap once as each pink ring reaches the four markers around your pilot. The dots below the boss health bar preview the rhythm. The rings track you through movement and rolls. The first sequence goes **tap, tap, tap … tap-tap**.

| Control | Action |
| --- | --- |
| WASD or arrows | Move |
| J or click in arena | Parry one pink shot or one closing ring per press. |
| Space | Roll in the current movement direction, or horizontally when stationary |
| K | Stay in the gold beam and redirect it when the ring flashes white |
| L | Clear the descending violet spikes when the arrows flash white |
| Esc or P | Pause or resume |
| R | Retry from pause or results |
| M / F | Mute / fullscreen |
| Up, down, Enter | Navigate menus and confirm |

Touch controls support drag steering and four action buttons. The arena is designed for landscape play. Settings include sound, music, counter prompts, screen shake, and scanlines.

## Scoring and initials

Only victories earn a score. A clear is worth 10,000 points plus three bonuses.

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
- `combat.js` contains the fixed 120 Hz simulation. Edit `RULES` to tune health and timing, and `score(phase)` to change attack patterns.
- `scores.js` contains the scoring formula, rank thresholds and local leaderboard.
- `game.js` handles inputs, menus, pause, and the frame loop. `view.js` draws the arena. `audio.js` generates the synth track and effects using Web Audio.
- [Artwork and prompts](ART.md) document the generated art. The title mark is an original SVG. Exo 2 and Chakra Petch are bundled with their licenses under `assets/`.

## Starting balance

The boss has 260 HP in phase one and 360 in phase two. Parry is active for 170 ms. A miss takes 460 ms from the initial press to recover. Returns deal 7 damage, perfect returns deal 11, and special counters deal 20. Both specials have a 220 ms window. Roll grants 245 ms of invulnerability against ordinary attacks and takes 760 ms to recharge.

The four ring patterns use eighth notes at 132 BPM. Tap within 85 ms of the beat for a parry or within 38 ms for a perfect. The clock keeps running through hits and counters. A missed ring costs one heart and gives 320 ms of protection to recover.
