# Nova Break

**[Play Nova Break](https://amueller-89.github.io/NovaBreak/)** — a bullet hell boss rush where every parry sends a shot back. Beat Oni-9 to unlock Vesper. Start Battle then lets you pick either two-phase duel.

To play locally, open **index.html** from a copy of the repository. No server or dependencies are required. For a single portable file, run `node build.js` and open **Nova Break.html**. High scores stay in the browser, with separate records for the hosted and offline games.

## Oni-9

Oni-9 starts with three aimed fans. Stand still and use the big central shot to learn the parry timing. The second and third shots are closer together. When the striped lanes appear, roll sideways into a gap and stay there until the lanes fade.

Every point of damage comes from returning an attack. The faint gray outline on your back marks your vulnerable area (21 px radius). Two hits in one phase end the run. Breaking the first health bar restores both hearts, clears the sky, and starts the second phase. The attack order repeats, with aim and lane placement responding to your position.

Each parry catches the single closest bullet within reach. The others keep flying, so choose a gap before you counter a dense volley. A successful parry resets immediately and grants no invulnerability.

**Parry cyan orbs and dodge red ones.** Red orbs cannot be parried. Move around them or roll through them. They make up 15% of ordinary shots, distributed in a repeatable pattern each phase. Cyan timing rings, Vesper's scales and melody, and special counters keep their original defenses.

When Oni-9 draws his gauntlets together and his visor glints, listen for two count-in clicks. Tap once as each cyan ring reaches the four markers around your pilot. The dots below the boss health bar preview the rhythm. The rings track you through movement and rolls. The first sequence goes **tap, tap, tap … tap-tap**.

In phase two, the first violet spikes start a three-counter sequence. Tap **L, L, K** at a steady pace, two beats apart. Vault both spike waves, redirect the gold beam, then move into the gap between the striped lanes.

## Vesper, the Mourning Bell

Listen for eight counts while Vesper's wing lenses play a melody. Her wings close for a two-count break. As they reopen, echo the pattern once in phase one and **twice in a row** in phase two. Each count lasts a quarter of a second. In both phases, parry cyan circles (J) and redirect gold diamonds (K). Dots mark rests. Phase one opens with **J · J · K · J ·**. Phase two opens with **J J · K · · J J**.

Hit every note to crack a lens and cancel the next shower of falling scales and gold beams. If you miss, steer through the gaps and watch for three beams, three counts apart. Tap K as each circle flashes white. Watch for crossing fans and descending spikes between melodies. In the last duet, the wings swap roles.

Vesper fires a fast fan just as you vault the spikes. From the center, expect the first parry about three counts after the vault. The next melody waits until the last shot leaves the arena or gets countered.

Vesper's score layers slow synth chords, stereo bells and a bass pulse that quickens in phase two. Turning Music off keeps the wing cues audible. The visual track works with all sound muted.

## Developer practice

Redline and Dead Air are experimental. Both phases are available only in the unranked developer menu. Their earlier high scores stay in browser storage.

Toggle **Infinite health** at phase selection, in **Tuning** (T), or under **Esc → Settings** during practice. Hits still flash, sound, interrupt combos and trigger normal recovery. The hit counter replaces the hearts while enabled. Turning it off resumes damage with the hearts you had left. Phase changes still refill both hearts. The toggle carries over on retry and resets when you leave developer mode, reload or choose Reset All.

Use the controls below the hearts to study a fight. **P** freezes the arena without covering it. Press **.** to advance 1/60 of a second and stay frozen. **[** and **]** adjust game speed between ¼, ½, ¾ and full speed. Esc still opens the pause menu.

Open **Tuning** from phase selection, the pause menu or with **T** during practice. Set the dodge-only percentage per boss and adjust parry timing and reach, pilot hitbox radius (3–32 px), roll cooldown, movement speed, ordinary orb speed and return damage across all practice fights. The missed parry lockout counts from the press and cannot end before the active window. Set it to zero for no extra recovery. A successful parry always resets immediately.

Hitbox changes apply immediately. Shot and action changes apply to new shots and actions. Settings persist in this browser and never affect scored play. Reset All restores the practice defaults.

### Redline, the Last Express

Phase one opens with two Crossings before any Rings appear. Move up to the middle track, then back down to the bottom track. Each Crossing lasts two seconds. Listen for the two clacks that count you into the first Run.

Tap **J J ·** six times in a row at 90 BPM. Each count lasts a third of a second. Tap on the kick, tap on the snare, then rest. The rail clacks mark both taps even with music off. Watch the cyan rings meet the four markers around your pilot. The note strip turns gold for a perfect parry and cyan for a regular parry.

While parrying, use W or S to move to the cyan track before the other two light up. Space plus a direction rolls one lane (130 units) in 200 ms. You can parry in the middle of the roll. A roll alone cannot block a ring.

The clear track changes three times per run in phase one and five times in Switchback. After two runs, dodge or parry three ordinary fans, then redirect the headlight in phase one or vault the spikes in phase two.

### Dead Air, the Pirate Broadcaster

All three TVs shoot at once. Only the LIVE TV's shots are solid. Parry solid cyan shots, dodge solid red ones and move freely through hollow shots. Trails and hollow outlines carry the TV color. The next TV lights up a second before the host snaps. The music cuts out and the whole arena freezes for 200 ms. When movement resumes, every shot from the next TV becomes live, even if it is already near you. You have 300 ms of protection to move. A short swell of radio static leads into the new track one second after the snap.

| Channel | Color | Sound |
| --- | --- | --- |
| 01 Tidal | Cyan | Floating 6/8 chords and echoing bells |
| 02 Neon | Pink | Syncopated bass and electric piano |
| 03 Volt | Lime | Four-on-the-floor drums and a chiptune lead |

The same rules apply in both phases. All three TVs use the ordinary orb tuning. At 100% dodge-only, Dead Air becomes a survival drill because no shots can be returned.

## Controls

| Control | Action |
| --- | --- |
| WASD or arrows | Move |
| J or click in arena | Parry one cyan shot or one closing ring per press. |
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

- [Design notes](DESIGN.md) cover the shared combat rules, each boss's identity and open playtest questions.
- The [roadmap](ROADMAP.md) tracks open work, possible improvements and animation coverage for each boss.
- Run `node --test` to check collisions, counters, recovery, phase changes, full simulated clears, scoring and high score storage.
- Run `node build.js` to refresh the portable **Nova Break.html** after editing the source.
- `combat.js` contains the fixed 120 Hz simulation. Edit `RULES` and `BOSSES` to tune health and timing, and `score(phase)` or `vesperScore(phase)` to change attack patterns.
- `encounters.js` contains Redline's lane and ring patterns and Dead Air's channel schedule. `stage-view.js` and `stage-audio.js` draw and score those fights using the same clock.
- `scores.js` contains the scoring formula, rank thresholds and local leaderboard.
- `game.js` handles inputs, menus, pause, and the frame loop. `view.js` draws the arena. `audio.js` generates the synth track and effects using Web Audio.
- [Artwork and prompts](ART.md) document the generated art. The title mark is an original SVG. Exo 2 and Chakra Petch are bundled with their licenses under `assets/`.

## Starting balance

| Boss | Phase 1 HP | Phase 2 HP |
| --- | ---: | ---: |
| Oni-9 | 260 | 360 |
| Vesper | 280 | 515 |
| Redline | 340 | 515 |
| Dead Air | 320 | 465 |

Parry is active for 170 ms. A miss takes 460 ms from the initial press to recover. Returns deal 7 damage, perfect returns deal 11, and standard special counters deal 20. Both specials are active for 220 ms. Roll grants 245 ms of invulnerability against ordinary attacks and takes 760 ms to recharge.

Oni-9's four ring patterns use eighth notes at 132 BPM. Vesper uses eighth notes at 120 BPM. Tap within 85 ms of the beat for a parry or within 38 ms for a perfect. The clock keeps running through hits and counters. A missed ring costs one heart and gives 320 ms of protection to recover.
