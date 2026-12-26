# Nova Break guide

[Play Nova Break](https://amueller-89.github.io/NovaBreak/) · [Controls](#controls) · [Practice](#developer-practice) · [Pattern editor](#pattern-editor)

[Play from a fresh save](https://amueller-89.github.io/NovaBreak/?fresh=1) to try the latest release with default settings and only Oni-9 unlocked. Your regular saves stay untouched. Reload to clear everything from this visit.

To play locally, open **index.html** from a copy of the repository. No server or dependencies are required. For a single portable file, run `node build.js` and open **Nova Break.html**. High scores stay in the browser, with separate records for the hosted and offline games.

Burn Vector plays in the menus by default. Clear Dead Air on Standard to unlock the soundtrack dropdown beside the speaker. Developer mode also shows it. Press Y on Xbox to choose a track. The selection stays in this browser. Solar Crown II starts one second after the boss’s final frame appears and carries through the victory screen. After a loss, Blue Hour II fades in. The speaker in the corner mutes just the defeat music until you turn it back on or reload the game.

## Start Battle

The first time you choose **Start Battle**, a crane mentor welcomes you to the dojo. Watch the example on each card, then choose **Try it**. Each short exercise advances on success. A hit or missed goal brings the same card back with **Retry** and **Quit tutorial**. You can also pause to leave. Finish or quit to reach boss selection. Choose **Tutorial** below the mode buttons to start over.

The menu soundtrack continues through training. The dojo uses Story Mode parry timing. Learn blue Orbs, red Burns and quick parries, then play the same five Rings with and without the rhythm bar. Practice K, L and double L into K before rolling into a safe lane. Training never scores, unlocks bosses or saves a replay.

Choose Standard or Story Mode, then pick an unlocked boss. Use the arrow keys and Enter, the D-pad and A, a click or a tap. After your first visit, press Enter twice from the title to go straight into Oni-9 with the current selection.

| | Standard (default) | Story Mode |
| --- | --- | --- |
| Attack order | A fresh mix on each start and retry | Original fixed order |
| Rhythm previews on Oni-9 and Vesper | Hidden | Visible |
| Red orbs (Burns) | 30% | 15% |
| J window | 170 ms | 210 ms |
| Whiff Lockout from the J press | 460 ms | 340 ms |

Only Standard has high scores. Clear a boss on Standard to unlock the next boss in both modes. A Story Mode clear unlocks the next boss in Story Mode only. Highlighting a Story-only boss selects Story Mode and grays out Standard.

Both modes share boss HP, three hearts per phase, damage, perfect timing and K and L timing. Standard draws whole Phrases by Type, so the order can vary while familiar patterns stay intact. A fresh draw can still repeat a previous choice. Story Mode lets you practice a predictable sequence with more forgiving J timing.

## Oni-9

Oni-9 opens with three aimed Fans. Parry the large center Orb in each of the first two. The third aims a red Burn at you. Step to either side and parry a neighboring Orb, or roll through the Fan. In Standard, any lane or Ring Phrase can come next. When the striped lanes appear, press Space while moving left or right to roll into a gap and stay there until the lanes fade.

Every point of damage comes from returning an attack. The faint gray outline on your back marks your vulnerable area (18 px radius in both modes). You start each phase with three hearts. Losing your last heart ends the run. Breaking the first health bar refills your health, clears the sky, and starts the second phase. Aim and lane placement respond to your position in both modes.

Each parry catches the single closest bullet within reach. The others keep flying, so choose a gap before you counter a dense volley. A successful parry resets immediately and grants no invulnerability.

**Parry cyan orbs and dodge red ones.** Red orbs cannot be parried. Move around them or roll through them. They make up 30% of ordinary shots in Standard and 15% in Story Mode, distributed in a repeatable pattern each phase. Cyan timing rings, Vesper's scales and melody, and special counters keep their original defenses.

When Oni-9 draws his gauntlets together and his visor glints, listen for two count-in clicks. You can hold position for the Rings while distant shots fly past. Story Mode gives you a second after the last nearby shot. Tap once as each cyan ring reaches the four markers around your pilot. The rings track you through movement and rolls. In Story Mode the dots below the boss health bar preview the rhythm, starting with **tap, tap, tap … tap-tap**.

In Standard, phase two opens with five Rings. Read the next three attacks one at a time. Press **K** for gold or **L** for violet on the white flash. Either color can repeat and the spacing changes. After the lanes and Fans, answer six Rings and four more counters. Crossfire leads into seven Rings.

In Story Mode, the first violet spikes in phase two start **L, L, K**. Vault twice and redirect the gold beam, two beats apart, then move into the gap between the striped lanes.

## Vesper, the Mourning Bell

Vesper lifts her upper wings to a low, rising hum. When they settle, listen for eight counts while the lenses play a melody. Echo the pattern once in phase one and twice in phase two. **Rest two counts before each Echo** while her wings close. Each count lasts a quarter of a second. In both phases, parry cyan circles (J) and redirect gold diamonds (K). Dots mark rests. In Story Mode phase one opens with **J · J · K · J ·**. Phase two opens with **J J · K · · J J**.

When the final Echo ends, Vesper takes one hit for the combined damage of every note you answered correctly. Hit every note to crack a lens and cancel the next shower of falling scales and gold beams. If you miss, steer through the gaps and watch for three beams, three counts apart. Tap K as each circle flashes white. Watch for crossing fans and descending spikes between melodies. In phase one, cyan stays on your left and gold on your right. At each phase two windup, either wing has a 50% chance of being gold. The colors hold through both Echoes.

Vesper fires a fast fan just as you vault the spikes. From the center, expect the first parry about three counts after the vault. In phase two the fan gets denser and a second L lands five counts after the first. On the far side, the last J can arrive just as you need to vault again. The next melody waits until the last shot clears and your returns land.

Vesper's score layers slow synth chords, stereo bells and a bass pulse that quickens in phase two. Turning Music off keeps the wing cues audible. The visual track works with all sound muted.

## Rewind and save a fight

Choose **Review** from pause or results, including after a loss. Drag the timeline or enter a position in seconds. Red diamonds mark hits and gold marks the phase break. The replay clock includes intros and freezes. The fight clock counts scored time, including Dead Air’s moving Snap.

The keycaps below the arena show movement and actions with [device-specific labels](#controls), including attempts during Lockout. Arrows represent movement from any control scheme. Action keys flash briefly during playback. Pause or step to see the exact input tick.

New defeat replays keep 200 ms of inputs after the final hit. The fight stays frozen. Select a label like **J +17 ms** to jump to the press the game detected 17 ms after impact.

| Control | Action |
| --- | --- |
| Space or P | Play or pause |
| R | Rewind five seconds |
| Left or Right | Step one simulation tick (1/120 second) |
| [ or ] | Jump to the previous or next hit |
| Esc | Return to the previous menu |

Choose **Take control** before the finishing hit to practice from that point. From pause, defeat or victory, **Retry checkpoint** returns to that moment and stays unranked. **Restart ranked** starts a fresh Standard fight in phase one with a new draw. **Restart Story** starts a normal Story Mode fight. In developer mode, with a custom profile or for a locked fight, **Restart practice** returns to the start of the recording. The original replay stays available.

**Rewinding a paused fight makes it unranked**, even if you return to pause and resume. Reviewing a completed fight preserves its score and unlocks. A new Standard battle outside developer mode starts a fresh ranked attempt.

Open **Replays** on the title screen for the ten most recent recordings. **Save** keeps a separate copy under Saved. To delete that copy, open it and confirm Remove. Recordings stay in this browser, and local files and the hosted game may have separate libraries. If storage is unavailable or full, use **Export** before leaving the session.

**Export** downloads a .nbr file. **Open .nbr** checks it and opens the viewer. Files contain game inputs, starting options, seed, decisions and verification data. New recordings of public fights include the mode and profile version. Review follows the recorded mix, including on takeover. They exclude initials, unrelated keys, screenshots and sound. Imports require compatible combat code and support up to one hour and 16 MiB. Longer local runs can still be rewound. A saved replay from an incompatible version remains available for download.

## Developer practice

Run `node build.js --experimental` to make **Nova Break Experimental.html**. It starts in developer mode each time you open it. Toggle the sword hilt to test public play. This leaves your normal developer-mode preference alone.

Click the sword hilt on the title screen. The button at the end of the hilt glows blue while developer mode is on. **Start Battle** now offers **Phase 1** and **Phase 2** for every boss, including locked fights. Choose Standard or Story Mode as your starting preset. A starred profile replaces that boss’s attack schedule and appears under its name. All developer runs are unranked.

Open **Settings → Tuning**, use the gear on Start Battle or in combat, or press **T**. The red orb rate per boss, J window, missed J lockout and Vesper duet bar have separate defaults and overrides per preset. Other practice sliders carry across both modes.

Leave Seed blank for a fresh Standard draw or enter an unsigned 32-bit number for repeatable practice. Story Mode keeps its fixed order. In Review, open **Inspect** for the tick, fight clock, attack and hit selector, collision outlines, simultaneous threats and input log. Use **Reuse seed** for subsequent practice starts. Set A and B, enter a lead-in and select **Loop** to study a passage. To compare responses, take control twice from the same saved tick. During combat you can set boss HP or apply your practice tuning and infinite health on takeover.

Set **Lives per phase** in **Tuning** (T) to start each practice phase with 1–9 hearts. Changing the slider mid-fight adjusts your remaining hearts immediately. Lowering it always leaves a surviving pilot at least one heart. This setting also applies to Pattern tests.

Turn off **Vesper duet bar** in **Tuning** to hide the eight counts above Vesper during practice. The Rings, wing flashes and sound cues stay active. **Counter prompts** controls the hints near your pilot separately.

Toggle **Infinite health** in **Tuning**. Hits still flash, sound, interrupt combos and trigger normal recovery. The hit counter replaces the hearts while enabled. Turning it off resumes damage with the hearts you had left. Each phase starts at full health. The toggle carries over on retry and resets when you leave developer mode, reload or choose Reset All.

Use the controls below the hearts to study a fight. **P** freezes the arena without covering it. Press **.** to advance 1/60 of a second and stay frozen. **[** and **]** adjust game speed between ¼, ½, ¾ and full speed. Esc still opens the pause menu.

Set the dodge-only percentage per boss and adjust parry timing and reach, pilot hitbox radius (3–32 px), roll cooldown, movement speed, ordinary orb speed and return damage across all practice fights. The missed parry lockout counts from the press and cannot end before the active window. Set it to zero for no extra recovery. A successful J or K resets immediately. A missed K keeps its 680 ms cooldown.

Hitbox changes apply immediately. Shot and action changes apply to new shots and actions. Settings persist in this browser and never affect scored play. Reset All restores the practice defaults.

## Export for release

Click the sword hilt, then **Settings → Export for release**. Anyone can use it without an account. **Download JSON** saves a file on this device, usually in Downloads. The game sends nothing to a server. Exporting a file never publishes changes.

1. Choose up to one profile per boss. **Skip** leaves that boss out. The star marks the practice default. Choose Original or a saved revision. Save any draft in Patterns first.
2. Check any tuning values you want to share, including individual bosses’ dodge-only rates. **Changed only** selects values that differ from the shipped defaults. **All** and **None** also affect tuning alone. You can export just profiles, just tuning, or both.
3. Download the file and send it to a friend or attach it to the project chat with the changes you want to publish. The filename starts with `nova-release-` and includes the selected bosses or `tuning` and a timestamp.

Each profile includes both phases, names, keywords and weighted Phrase pools. The file also identifies the game build and simulation. Drafts, revision history, infinite health, game speed, test seeds, scores and replays stay out.

To try a friend’s profiles, choose **Patterns → Import** and confirm **Import as copies**. Your tuning and defaults stay as they were. A tuning-only file can be reviewed directly in a text editor.

## Pattern editor

Click the sword hilt, choose **Settings → Patterns**, then select a boss. All eight phases open with their original schedules. Try **Oni-9 → Phase 02 → Double L into K**. Select K, tap → once to move it one eighth later and hit Space. Esc opens the pause menu with **Back to Patterns**. Use **Review test** after a passage finishes.

- **Arrange.** The top strip runs left to right. The Loop arrow marks the first repeating slot. Set the number of opening slots in the phase inspector. Select a saved phase to replace the current one or a Phrase to insert it after the selection. The duplicate slot button makes an independent copy. Use the arrows to reorder slots.
- **Edit.** Click the grid to place the cursor, then click a Move or drag it onto the grid. Drag K or L by the body to snap its impact. Drag the leading edge to change the Tell. The gold handle adjusts the end of the break. Ripple shifts the remaining schedule. Turning it off compensates in the following Phrase. Click the notes of a Call to cycle through J, K and Rest. Echoes follow automatically.
- **Keys.** Shift-click toggles individual Moves. The arrow keys nudge the selection or cursor, Delete removes Moves and Space tests the Phrase. Use Cmd or Ctrl with D to duplicate Moves, S to save, Z to undo and Shift-Z to redo. Use Free for single-tick placement.
- **Test Phrase** starts the selected Phrase immediately, even before any edits. Neighbors includes the adjacent slots. For carry-over, check **From phase start** and test the Phrase. Earlier slots run with a stationary pilot and infinite health until the selected lead-in. Hits during that simulation remain in Review. Phase starts with its opening. Full fight starts in phase one and keeps the normal transition. Phrase tests, including Neighbors and From phase start, give you three more seconds to dodge or return the last shots before returning to the editor or restarting a loop. No new attacks start during those seconds. Phase tests and full fights keep their original timing. The step control advances one 120 Hz tick in an editor test. Test HP, seed, speed, click and hitboxes stay outside the profile.
- **Save.** The header saves the complete profile. Save Phrase and Save phase store reusable items independently. Click the profile name to change its name or keywords. Commas separate free keywords. The library searches names, keywords and Types. Use ••• for rename, duplicate, export, previous revision, archive and restore. The star chooses one saved default per boss for both practice starts. **Use Original** clears that choice. Ranked fights always use the selected built-in preset.
- **Reuse.** When two profiles use a Phrase, saving an edit offers **Only this profile** and **Change this phrase in every profile**. The first detaches the changed Phrase. The second updates all listed custom profiles, including archived ones. The protected Original stays intact. A library save alone leaves profiles pinned until a profile save.
- **Randomize.** Give several Phrases a shared Type, then open **Slot** to choose that Type and include candidates. Change weights on the Phrases, toggle repeat avoidance and reroll the seed. The strip previews the first pass. Refresh the pool to include newly eligible items. A lone candidate can repeat.
- **Keep your work.** IndexedDB stores one draft per boss, saved items and local defaults in this browser. Download a JSON backup of saved items before switching browsers or moving between local files and Pages. Export in the footer saves the active draft. Import validates items, keeps copies and leaves defaults alone. An incomplete draft may need fixing before it can be imported. A storage warning means the current session holds the edits in memory.

## Redline, the Last Express

Phase one opens with two Crossings before any Rings appear. Move up to the middle track, then back down to the bottom track. Each Crossing lasts two seconds. Listen for the two clacks that count you into the first Run.

Tap **J J ·** in phase one and **J K ·** in Switchback. Each Run repeats the pair six times at 90 BPM. Parry on the kick, answer the snare, then rest for one count (⅓ s). Use J for cyan rings and K for gold rings with inward arrows. The rail clacks mark both taps even with music off.

Use W or S to reach the cyan track. Press Space while moving up or down to roll one lane (130 units) in 200 ms. Both J and K work mid-roll. A roll alone cannot block a ring.

Each red track warns of one passing carriage. Only contact with the carriage hurts, so you can cross ahead of it or move in behind it.

In the second Run of each phase, a double bell and five dots beside the Rings announce a fast sweep. Follow **top → middle → bottom → middle → top**, one track per tap pair. Switchback also has a two-track jump and fakeouts. When cyan moves and its edges flash, you have one second before the carriages launch. After two Runs, dodge or parry three Fans, then redirect the headlight in phase one or vault the spikes in Switchback.

## Dead Air, the Pirate Broadcaster

All three TVs shoot at once. Neon fires wide, straight Fans. Tidal fires a short Spiral followed by two faster Fans aimed at you. Volt fires three quick Fans, pauses, then fires two more. Watch the corners of the lime TV. Each Fan comes from the opposite side and aims again. Watch LIVE to see which TVs can hurt you. Trails and hollow outlines carry the TV color.

The Snap cuts the music and sends every shot into the background for half a second. Keep moving. As the radio winds up for one second, the incoming TVs’ shots light up. **Parry the lit cyan Orbs while you’re safe.** Red shots still pass through you. When LIVE returns, dodge red from every lit TV. You have 300 ms of protection to move clear.

In developer practice, open **Tuning → Dead Air** to adjust **Inactive time** and **Wind-up time** independently from 0 to 3,000 ms. Changes take effect on the next Snap.

| Channel | Color | Sound |
| --- | --- | --- |
| 01 Tidal | Cyan | Floating 6/8 chords and echoing bells |
| 02 Neon | Pink | Syncopated bass and electric piano |
| 03 Volt | Lime | Four-on-the-floor drums and a chiptune lead |

Phase one has one Live TV. Second Set has two for each full Phrase. If the host snaps with less than 30% of that phase’s health, all three TVs go Live for two seconds after wind-up. Watch THEN for the lineup that stays Live when the countdown ends.

All three TVs use the ordinary Orb tuning. At 100% dodge-only, Dead Air becomes a survival drill because no shots can be returned.

## Controls

Press a button on an Xbox controller to switch prompts. The first active controller with a standard browser mapping takes control. Return to the keyboard, mouse or touch at any time. If the controller disconnects during combat, the game pauses. Release the controls after reconnecting, then press Menu to resume.

| Xbox | Keyboard or mouse | Action |
| --- | --- | --- |
| Left stick or D-pad | WASD or arrows | Move |
| LB | J or click in arena | Parry one cyan shot or one closing ring per press |
| A | Space | Dodge in place or roll in your movement direction |
| B | K | Redirect a gold beam or answer a gold note when the marks flash white |
| Y | L | Clear the descending violet spikes when the arrows flash white |
| Menu | Esc or P | Pause or resume |
| X | R | Retry from pause or results |
| A / B | Enter / Esc | Confirm / back in menus |
| — | M / F | Mute / fullscreen |

With no direction held, Space or Xbox A starts a spot dodge. Choose a direction within four frames at 60 FPS (about 67 ms) to turn it into a full roll. The spin and protection start immediately. A held direction starts travel right away. Rings still require J.

Use the left stick or D-pad to navigate menus and edit initials. In the replay library, left and right select Recent and Saved. In Review, press Menu to play or pause, X to rewind five seconds, LB or RB to jump between hits and Y to take control. With Play selected, left and right step one tick. In Review and Tuning, up and down move between controls, left and right adjust values, and A activates the selected button.

In developer practice, press View for Tuning, X to freeze or resume, RB to step and LT or RT to change speed. Pattern editing still uses the keyboard and pointer. Controller actions work in playtests.

Phone support is experimental. For the best experience, play on a computer. On a phone, use landscape orientation, drag to steer and tap the four action buttons. Settings include sound, music, counter prompts, screen shake, and scanlines.

## Scoring and initials

Each boss has a local Standard top ten. Standard victories unlock the next fight even if you skip initials. Story Mode skips scores and initials. Developer practice runs skip both scoring and unlocks. Each Standard clear starts at 40,000 points.

| Score component | Points |
| --- | --- |
| Hits taken across both phases | −10,000 per hit |
| Clear speed | 1,600,000 divided by active combat seconds, rounded down |
| Perfect parries | 750 each, including perfect ring counters |

**S requires a no-hit clear and at least 95,000 points.** Once you take a hit, A is the highest possible grade. A starts at 75,000, B at 55,000 and C at 40,000. Lower scores earn D. Phase healing leaves the hit count intact. The timer excludes pauses, introductions and impact freezes. Earlier leaderboard entries retain the scores and grades they earned.

A Standard defeat can also enter the top ten. Each boss phase is worth up to 10,000 points in proportion to damage dealt. Clears always place above defeats. P1 or P2 shows where an attempt ended. Select **Save score** to enter initials or press Space to retry immediately.

Type three letters and press Enter to save. Your last saved initials carry across bosses in this browser. You can also move between letters with Left and Right, cycle letters with Up and Down, or tap the arrows. Escape moves the selection to Fight Again. High Scores shows Local and Global boards for bosses unlocked in Standard. Select a boss icon or use Left and Right to switch bosses. Use Up and Down to choose Local, Global or Back. Ties favor faster runs, then fewer hits, then more perfect parries. Identical results keep their original order. If browser storage is blocked, the local board lasts until reload.

### Global high scores

**Share globally** starts on. Turn it off in Settings or beside your initials (Y on Xbox). Saving sends that Standard result in the background. Skip initials to skip sharing. Older local scores stay local. **Submit globally** is available even if a run misses the local top ten. The download works offline and can send pending scores when you reconnect. Switching sharing off cancels pending uploads.

Global shows the best result per browser for each boss, up to ten entries. Points and grades stay as earned across updates. Only initials, grade or phase, time and points appear publicly. Anyone can use the same initials. Scores are self-reported.

A private random key links submissions from this browser, including on a shared device. The hosted game, downloaded files and different browsers may have separate keys. The service keeps tie-break stats, submission time and game versions privately. It receives no replay. Best results stay until replaced or deleted. Other submissions expire after 30 days.

Use **Settings → Delete my global scores** and confirm to remove this browser's submissions and turn sharing off. Local scores and unlocks stay intact. Do this before clearing site data, which also removes your deletion key.

## Editing game text

Open [How to Play](text/how-to-play.js) or find another screen in the [text directory](text/README.md). Edit the quoted words, save and reload **index.html** to preview them.

## Working on the game

- [Design notes](DESIGN.md) cover the shared combat rules, each boss's identity and open playtest questions.
- The [roadmap](ROADMAP.md) tracks agreed work and ideas.
- The [architecture guide](ARCHITECTURE.md) maps the shared engine, [boss folders](bosses), [practice tools](dev) and [tests](tests). It includes an example of recording and inspecting a run.
- Run `node build.js` to refresh script and style versions in **index.html** and generate the portable **Nova Break.html**.
- Run `node --test` to check combat, cinematic timing, full clears, replay, snapshots, scoring and local storage.
- [Artwork and prompts](ART.md) document the generated art. The title mark is an original SVG. Exo 2 and Chakra Petch are bundled with their licenses under `assets/`.

## Starting balance

| Boss | Phase 1 HP | Phase 2 HP |
| --- | ---: | ---: |
| Oni-9 | 260 | 360 |
| Vesper | 280 | 515 |
| Redline | 340 | 515 |
| Dead Air | 320 | 465 |

Standard gives J a 170 ms window and 460 ms Lockout from the press on a Whiff. Story Mode gives 210 ms and 340 ms respectively. A regular J deals 7 damage and a perfect J deals 11. For an Orb, the distance from the pilot’s center to the Orb’s near edge at the catch determines the result. Up to 26 px is perfect and over 26 through 42 px is regular. K and L each deal 20. Both specials are active for 220 ms. A spot dodge or roll protects against ordinary attacks for 30 simulation ticks (250 ms) and takes 92 ticks (about 767 ms) to recharge from the press. Redline uses a 24-tick roll with protection through tick 23.

Oni-9's Ring sequences use eighth notes at 132 BPM. Vesper uses eighth notes at 120 BPM. For a Ring on any boss, J within ±38 ms of the beat is perfect. The rest of the J window is regular, up to ±85 ms in Standard and ±105 ms in Story Mode. The clock keeps running through hits and counters. A missed ring costs one heart and gives 320 ms of protection to recover.
