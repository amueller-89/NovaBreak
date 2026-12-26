# Working on Nova Break

Open [index.html](index.html) directly. Run `node build.js` after script, stylesheet or asset edits. It updates the tracked script list and version hashes in the page, then writes the ignored `Nova Break.html` for offline play. The game and `node --test` need no package installation. [Browser checks](#shared-tools) use a separate Chrome setup. Follow [AGENTS.md](AGENTS.md#test-and-publish) for releases.

## Where a change belongs

| Change | Files |
| --- | --- |
| Words on screen, boss names, button labels and hints | [Text by screen](text/README.md) and [formatting](engine/text.js) |
| Fight ID, HP, access, art and nameplate times | `bosses/<folder>/boss.js` |
| Attack patterns, special movement, phase and death cues | `bosses/<folder>/attacks.js` |
| Fight rendering, cinematic poses and soundtrack | `view.js`, `motion.js` and `audio.js` in the same folder |
| Shared simulation, timing and controls | [duel](engine/duel.js), [rules](engine/rules.js), [input](engine/input.js), [pilot](engine/pilot.js), [projectiles](engine/projectiles.js), [rhythm](engine/rhythm.js) and [cinematics](engine/cinematic.js) |
| Canvas, HUD, sprite cache and common effects | [arena](engine/arena.js), [effects](engine/effects.js) and [pilot animation](engine/pilot-motion.js) |
| Shared mixer, music scheduler and audio primitives | [audio](engine/audio.js) |
| Menu, victory and defeat music | [track selector](jukebox.js), [screen music](engine/screen-music.js), [menu and defeat](assets/screen-tracks.js), [victory](assets/solar-crown.js) and [silent browser checks](tools/theme-check.js) |
| Page, device input, menus, pause, unlocks and results | [game](game.js), [menus](menus.js), [page](index.html), [styles](style.css) and [scoring](engine/scores.js) |
| Global score sharing and storage | [Browser client](engine/global-scores.js), [Worker](leaderboard/worker.mjs) and [D1 schema](leaderboard/schema.sql) |
| Controller polling, bindings, navigation and prompts | [Gamepad input](engine/gamepad.js), [browser controls](controls.js), [menu navigation](menus.js) and [button labels](text/controller.js) |
| Unrecorded tutorial drills, examples and mentor | [TutorialDuel](engine/tutorial.js), [dojo view and cards](tutorial.js) and [lesson text](text/tutorial.js) |
| Practice controls, rates, tuning panel and preferences | [practice](dev/practice.js) and [tuning](dev/tuning.js) |
| Release proposals and selective JSON downloads | [validation and encoding](dev/release.js), [selection panel](dev/release-panel.js), [inspection](tools/inspect-release.js) |
| Seeded choices, recording and playback | [random](engine/random.js), [timeline](engine/timeline.js), [reader](engine/replay.js), [validation](engine/recording.js), [tests](tests/engine/replay.test.js) |
| Developer profiles, Move catalogs and schedules | [schema](engine/patterns.js), [practice simulation](engine/pattern-duel.js), each boss’s `patterns.js`, [library](dev/pattern-library.js), [editor](dev/pattern-editor.js) |
| Viewer, IndexedDB and practice variations | [review](dev/review.js), [library](dev/library.js), [analysis](dev/analysis.js) |

Boss folders are [oni-9](bosses/oni-9), [vesper](bosses/vesper), [redline](bosses/redline) and [dead-air](bosses/dead-air). Their IDs are `oni`, `vesper`, `redline` and `deadair`. Keep IDs stable across saves, tuning settings and recordings. The root `combat.js` and `scores.js` forward old Node imports to the engine.

### Controller input

`PlayerControls` holds one player slot, its assigned Gamepad API index and its own edge and movement state. The browser polls once before stepping the simulation. The layout maps physical indices to button positions. Bindings map actions to those positions, and the same bindings select the displayed Xbox labels. Keep device choices out of saved game options and the Duel. Only movement vectors and ordinary action commands enter recordings. The browser adapter does not change the simulation hash.

After both `node build.js` and `node build.js --experimental`, run `node tools/controller-check.js` for simulated Xbox input in source, offline and experimental builds. The check uses the muted Chrome helper. A physical controller is still useful for checking stick feel and browser mapping.

### Fresh start

The public `?fresh=1` link uses the same scripts as the main game. Route new Web Storage reads and writes through [gameStorage](engine/storage.js). Use memory only for IndexedDB libraries when `gameStorage.fresh` is true. Run `node tools/fresh-check.js` to check isolation and reloads.

### Health and scores

The default in `TUNING.lives` sets ranked HP and the starting practice value. Each phase refills health and preserves hits. The move to three hearts changes the per-tick health digest in every reference clear. Only health and the [scoring formula](GUIDE.md#scoring-and-initials) changed in those fixtures. All inputs, hit ticks, phase timings and counter counts match.

Only Standard uses the leaderboard. Old `.story` score keys remain read-only. Story victories advance Story access only. Standard victories advance both modes. New unlock flags append `.story` or `.standard` to the original unlock keys. Standard also writes the original flag. When an older shared flag has only a Story score, credit Story access. Preserve shared access when the difficulty is unknown. Entries without a `scoring` version use the original totals and grades. Version 2 saves the statistics for up to four hits per victory, applies a flat penalty and reserves S for clean runs. Version 3 rows store Standard losses with phase, boss HP and phase maximum. Recompute progress from those fields and exclude losses from legacy unlock checks. A Standard clear of the last boss saves a completion flag even if the player skips initials. The soundtrack picker also accepts a historical win on that boss’s Standard board. Never trust a stored total or rank when reading local storage. Keep old scoring formulas available by version. New local rows also carry the build and simulation that produced them.

### Global scores

The [player guide](GUIDE.md#global-high-scores) covers sharing and ownership. Only a new save with a Standard result can enqueue an upload. The browser keeps up to 24 pending submissions for seven days, retrying on startup, reconnect and with increasing delays. Sharing is disabled for fresh sessions. The board and the upload queue have no role in progression. Automated browsers block the production service.

The Worker accepts score-only JSON at `POST /v1/scores/<boss>`. A random bearer token in browser storage identifies the contributor. D1 stores its SHA-256 digest and a unique submission ID per contributor so retries are safe. Keep tokens out of URLs, logs, exports and public reads. `DELETE /v1/scores` removes only the caller's rows. `GET /v1/scores/<boss>` projects only public fields. The daily task removes non-best rows over 30 days old. Provider recovery copies may outlive deletion.

Keep stable boss IDs. Build, simulation and scoring version describe the run and never partition the board. The service accepts the submitted grade and points without recomputing them. A future replay protocol can use a separate endpoint and write the same ranked fields. Preserve v1 for downloaded builds.

GitHub Pages publishes the game only. For service changes run `node --test tests/engine/global-worker.test.mjs`, then deploy from `leaderboard/` with `npx wrangler deploy`. The existing D1 binding is in [wrangler.toml](leaderboard/wrangler.toml). For a new empty database, apply `npx wrangler d1 execute nova-break-scores --remote --file schema.sql` once. Use additive migrations for later schema changes. Deploy compatible service updates before publishing the game.

### Keyboard rolls

Space, Xbox A and touch Roll launch immediately with a held direction. A neutral press records a fourth `true` argument and starts a spot dodge. Spin, protection and cooldown begin on the press. Movement sampled after up to eight neutral simulation ticks (four frames at 60 FPS) launches a full roll. Only travel speeds up, including Redline’s one-lane roll. Later input leaves the dodge stationary. Historical playback retains the four-tick facing fallback and delayed spin. Unflagged roll commands keep their immediate launch. Check with `node tools/roll-check.js`.

### Release files

[Export for release](GUIDE.md#export-for-release) produces local `nova-release` JSON, version 1. The top-level `build` and `simulation` identify the source version. They provide context and do not authenticate the sender. Each entry in `profiles` maps a boss ID to `{revision, data}` with a self-contained profile. `tuning` contains only selected slider keys in their stored units, including a sparse `dodge` map keyed by boss. Omitted entries mean leave unchanged. The file must contain at least one selection and fit within 8 MiB.

Review a shared file with `node tools/inspect-release.js path/to/file.json`. This validates it and compares each selected phase and tuning value with the checkout. Phase comparisons include IDs, names and keywords, so inspect the actual moves before drawing gameplay conclusions. The pattern editor accepts profile copies after confirmation and ignores tuning. No export or import changes public balance. For a requested release, port the agreed changes to the game, check any simulation or replay impact, test and publish through the normal Git workflow.

### Public fights

Public starts and retries create a `PatternDuel` from the boss adapter’s `publicProfile(mode)`. Only Standard can rank. Start Battle passes the boss and mode, with a new random 32-bit seed for each Standard attempt. Story Mode uses zero except for Vesper, whose phase two wing colors use a fresh seed while the Phrase order stays fixed. Developer starts use the same cards with phase buttons, an independent mode selection and `practice: true`. A starred profile supplies an embedded pattern in place of the built-in schedule. Settings and the gear share one tuning panel. Practice timing starts from the preset, with separate J and per-boss Burn overrides per mode and shared health and movement sliders. The initial recording includes the applied tuning before the first checkpoint. Plain `Duel` runs the original score and stages for legacy recordings and reference clears.

Public recordings store `initial.mode` and `initial.profileVersion`, the digest of the pinned built-in with display names replaced by stable IDs. Replay reconstructs the profile from code, checks its version and verifies seeded decisions. The simulation fingerprint includes both pattern engine files and every boss adapter. See [replay compatibility](#replay-compatibility).

### Pattern practice

A profile stores two phases, slot order, opening count, embedded Phrase revisions and weighted candidate copies. Each boss adapter defines editable parameters and derives events or a stage subclass. Oni-9 and Vesper read their existing authored scores. Redline and Dead Air preserve native tick clocks. Check both stage adapters whenever their public schedules change.

Passing an embedded pattern always starts unranked practice. PatternDuel resolves the opening and first Loop at phase start, then draws each new Loop before its first cue. Dead Air preselects the following Loop during the final station so NEXT, the Snap and a restored branch agree. During a Snap the station clock waits while the outgoing Slot’s emitters and the pilot keep moving. The stage latches both tuning values and the low-health trio at the Snap. Dead Air’s previewParry hook lets parryableShot accept lit Orbs during wind-up while liveShot still rejects collisions. Older recordings retain their original Snap and single-channel patterns. Candidate order and seed are part of the recording. Absolute seconds and full precision native tick conversions preserve off-grid attacks. Display rounding never rewrites an untouched field.

Version 2 Phrase tests stop scheduling at the end of the selected passage and run another 360 active ticks with the field intact. Redline stops scheduling Crossings and Dead Air holds the Live channel without freezing shots. A hit freeze or pause leaves the remaining time unchanged. Phase tests, full fights and saved version 1 clips retain their original boundaries.

Edited tapes carry a versioned, validated pattern in `initial.pattern` with scope, selected slot, lead, preview branch, revision and digest. Bump the pattern version when breaking edited playback. Snapshots include the selected sequence, stage position and pending draws. Review needs no database access to recreate an edited test.

The library writes the local workspace to `nova.patterns`. A profile save validates the entire batch before applying linked edits. Identifiers represent lineage and never resolve to live library data inside a simulation. Run `node --test tests/engine/patterns.test.js` for parity, persistence, adversarial imports and playback. Use `node tools/editor-check.js` with the same muted browser setup as the other UI checks.

### Fight lifecycle

1. [The registry](engine/registry.js) defines roster order. The browser loads classic scripts in [build order](build.js). Each fight registers its definition, then attaches a View and Track. Node loads only simulation code and metadata. Scope new names carefully since browser scripts share one global environment.
2. `begin` reuses the page's ArtBank and Soundtrack and creates a fresh view, track and Duel. Each boss lists its sprite keys and PNG basenames in `art`. The build inlines these automatically. Developer-only art loads when practice opens. Keep art keys unique unless they share the same image.
3. The frame loop takes fixed steps of 1/120 s. `Duel.step` samples input, handles cinematic and frozen ticks, advances movement and attacks, judges defenses, resolves projectiles and applies returns. `d.tick` counts all simulation steps. `d.elapsed` counts scored fight time. Pausing stops steps. Rate changes adjust how quickly steps run.
4. Oni-9 and Vesper supply scheduled events through `fight.score(phase)`. Redline and Dead Air supply a phase-local `fight.Stage` with its own clock. Each fight owns its state and emits cues through the duel. Views and tracks consume those cues. Keep browser objects, wall clocks and visual randomness out of simulation state.
5. The engine owns intro holds, retries, phase jumps, healing, score freezes and victory flow. A boss specifies `titleAt`, `holdAt`, `entrance` and `recoverAt` in seconds. Use `d.entryTime` for opening poses and `definition.plate(phase)` for names. Each fight draws its own plate. A press can release the opening hold without becoming an attack. On victory the shared defeated label waits for fresh input before results.
6. Developer-only fights, phase jumps and infinite health are unranked. Playback and restored snapshots carry `inspection` and cannot score or advance the roster. Keep changes to settings and progression in the browser layer.

### Inspect a run

The following example works in the source or offline page console. It creates an independent simulation, with no audio, storage or UI changes.

```js
{
  const log = new Timeline({build: NOVA_BUILD, simulation: NOVA_SIM, record: true, inspect: true})
  const run = new Duel(undefined, {boss: 'vesper', practice: true, retry: true, timeline: log})
  for (let i = 0; i < 210; i++) run.step(RULES.step)
  const checkpoint = run.capture()
  run.press('parry')
  for (let i = 0; i < 240; i++) run.step(RULES.step)
  const replay = Timeline.replay(log.tape(run), NOVA_SIM)
  const branch = Duel.restore(checkpoint)
  console.table(log.events.filter(e => ['input', 'judgement', 'hurt'].includes(e.type)))
}
```

- Browser play records one Timeline per attempt. Node callers can omit it. `record` stores ordered commands. `inspect` collects events with tick, phase and elapsed time. Attack IDs connect a scheduled event with the threat that hit the pilot. Rhythm judgements include the window and signed offset in seconds for accepted taps. Misses have no matched offset.
- Use `press(name, x, y)` for buffered actions and `step(RULES.step, x, y)` for movement. `act(name)` is an immediate attempt used by simulated pilots. A command at tick N precedes step N+1. Tuning and infinite health changes are recorded. Pause duration, audio, particles and menu activity are outside the simulation.
- `Timeline.replay(tape, NOVA_SIM)` verifies an entire attempt. Use `new Replay(tape, NOVA_SIM, {inspect:true})` for repeated seeks. The browser indexes in batches of 3,600 ticks. Checkpoints compare state digests, decisions and attack-linked hits. The final state and outcome are checked again. Diagnostics use one-based phases in reports and zero-based phases in state and attack IDs.
- `reader.seek(n)` restores the nearest snapshot, including pending presses, linked notes, generator state and stage prototype. Tick N is before commands at N except at the endpoint, which includes any final commands. The index retains tick zero and phase boundaries, initially samples every 240 ticks and doubles its stride above 160 entries. The saved file contains no snapshots.
- `reader.branch(n)` copies the command prefix, attaches a new recorder and marks practice. Takeover clears device inputs and retains the simulation buffer. Boss HP and practice changes become replay commands. A view rebuilds the pilot pose and audio bus from the target state. Cosmetics and pre-seek sound tails are disposable.
- For future gameplay choices use `d.choose('lane', [330, 460, 590])` with a stable ID and scalar values. Store pending choices on the duel or stage. Never use wall time or cosmetic randomness to schedule combat. The seed belongs to the attempt. Playback verifies the recorded choices, and branches continue drawing from restored state.
- Read external files with `Recording.parse(text, NOVA_SIM)` before constructing a reader. Check file size before reading. Both formats accept only bounded JSON data. `NOVA_BUILD` identifies the scripts, and [the simulation fingerprint](tools/version.js) covers rules, simulation code, boss attacks and relevant metadata. Include new combat dependencies there. Change the format version when changing file semantics or digest rules. Verify files as data only.
- Version 2 adds `afterHit` to new losses. It stores observed actions `[ms, name]` and movement changes `[ms, "move", x, y]` for 200 ms of real time after defeat. These observations never enter the simulation or a takeover. `reader.tick` advances to `reader.duration` while `duel.tick`, the digest and `tape.ticks` stop at impact. Version 1 remains the format for other outcomes and has no post-hit data.
- Browser storage uses `novaBreak.replays` in IndexedDB with separate IDs for recent and explicit saves. Session memory and downloads still work on storage failure. Never write replay results to scores or progression.

### Replay compatibility

[The registry](engine/replay-versions.js) orders reviewed simulation fingerprints from oldest to newest. A known build can read itself and earlier rows. An unlisted development build can read itself only. Import, playback and timeline hashes share the same historical rules. Keep this playback metadata outside the combat fingerprint. Release tags and script build IDs do not decide compatibility.

1. For a simulation change, compare `node -p "require('./tools/version.js')()"` before and after integrating main. Cover new gameplay dependencies in [tools/version.js](tools/version.js). Coordinate concurrent combat changes with Core. A merged fingerprint can differ from either branch.
2. Preserve historical behavior in the reader or the boss's pinned profile. Append the reviewed fingerprint and any rule changes. Never relabel an old recording or accept unknown builds to silence a failure.
3. Save a short, deterministic .nbr from that build under [tests/fixtures/versions](tests/fixtures/versions). Use an exported test run or `Timeline.tape` with the actual simulation and build IDs. Exercise the changed behavior and omit personal data. Existing filenames identify source commits. Keep old files unchanged.
4. Run `node --test tests/engine/replay-versions.test.js tests/engine/replay.test.js`, the affected boss tests and `node tools/replay-check.js`. Investigate the first differing tick. Recheck the combined build after merges.

### Shared tools

Use Node 22 or newer. Browser checks additionally use an external installation of `playwright-core` on NODE_PATH and installed Chrome or CHROME_PATH. [The browser helper](tools/browser.js) launches a separate muted profile. These tools add no game dependencies. The [project skills](.agents/skills) describe each workflow.

| Command | What it checks |
| --- | --- |
| `node tools/playtest.js all both` | All four clear fixtures in source and offline builds. Add `live` after both for Pages. |
| `node tools/flash-check.js` | All four bosses reuse a prepared hit sprite across retries. Checks Oni-9’s moving gauntlets during Rings. Pass `live` for Pages. |
| `node tools/tutorial-check.js` | First Start Battle, retry, touch, menu reentry, nine clean drills and return to ranked play. |
| `node tools/modes-check.js` | Mode controls, retries, both phases, eight clears, Standard scores and mode-specific unlocks. Pass `live` for Pages. |
| `node tools/controller-check.js` | Xbox input, device switching, prompts, disconnect and replay. Build the experimental file too. |
| `node tools/roll-check.js` | Keyboard rolls, direction grace, pause, replay and lane changes. |
| `node tools/global-scores-check.js` | Mocked service, offline retries, sharing, local cutoff, historical scores and deletion. Pass `live` for Pages. |
| `node tools/fresh-check.js` | First-run defaults, reload and isolation from saved data. |
| `node tools/jukebox-check.js` | Menu track audio and unlocks, saving attempts, retry and initials across devices and reloads. |
| `node tools/theme-check.js` | Menu, loss and victory music transitions. |
| `node tools/editor-check.js` | Profile editing, tests and Review. |
| `node tools/lives-check.js` | Practice health, rewind and ranked isolation. |
| `node tools/practice-check.js` | Guide, phase selection, preset tuning, gear and ranked isolation. Pass `live` for Pages. |
| `node tools/release-check.js` | Selective JSON downloads, profile imports and practice isolation. Pass `live` for Pages. |
| `node tools/replay-check.js` | Death, tick stepping, branch retry, storage failures, touch, loops, exports, imports and all four endings. Pass `live` to target Pages. |
| `node tools/replay.js run.nbr --hit 2` | Input, Tell, windows and attack ID. Also accepts `--phase 2`, `--tick 2475` or `--from 12 --to 15` in seconds. |
| `node tools/boss-review.js run.nbr --hit 2` | Report and screenshots around the attack and impact with collision outlines. |
| `node tools/balance.js all 0,1,42` | Compare legacy reference pilots on the same seeds. Use `playPublic` in [tests/pilot.js](tests/pilot.js) for current modes. |
| `node tools/audio-review.js deadair 1540` | Offline stereo levels with music on and off, cue lead times and a seek to tick 1540. Accepts a recording in place of a boss ID. |
| `node tools/seek-benchmark.js` | Ten minutes of Dead Air, including a 4× CPU slowdown in Chrome. |
| `node tools/publish.js` | Local checks only. The explicit `--publish` mode follows AGENTS.md for authorized releases from clean, integrated branches. |

### Review a timing change

Use `node --test tests/bosses/vesper.test.js` for one boss and `node --test tests/engine/*.test.js` for shared behavior. [Fixed input clears](tests/fixtures) cover both phases of every fight. The [baseline test](tests/baseline.test.js) compares hit and phase ticks, counts, scores and a digest of events and observable state at every step. The initial four clears came from commit `6e1d5b5`.

If a clear changes unexpectedly, investigate before updating it. For an intentional change, run `node tools/clear.js vesper` to compare the simulated pilot's new outcome with the reference. Review timing and balance, then use `node tools/clear.js vesper --write` to replace only that boss's fixture. Include the reason in the fight's design notes. Rerun the whole suite and check source and offline play in a separate muted browser.

When adding a fight, register its folder in `BOSS_FOLDERS`, supply all six files including `patterns.js`, start it as developer-only and add its design notes, focused tests and reference clear. Check both phases, retry, the phase jump and victory. If script versions conflict during integration, merge the source and page edits first, keep one pair of script block markers, then regenerate with `node build.js`.
