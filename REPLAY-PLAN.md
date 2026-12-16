# Replay, rewind and development tools

**Implemented.** See the [player controls](README.md#rewind-and-save-a-fight) and [verification commands](ARCHITECTURE.md#shared-tools). Phrase editing depends on future validated boss formats. Core owns the recorder, replay viewer, practice tools and shared Codex skills. The four boss threads supply fight-specific cues and regression cases. Boss pattern changes require separate design decisions.

## What should be possible

- Die to the second K in a sequence, rewind an arbitrary number of seconds across a phase change if necessary, and try again. Keep the original death available for comparison.
- Save a victory or a failed attempt and send the file to a boss thread. The thread can reproduce the fight, find the relevant Tell and input, and explain the hit at a precise tick.
- Practice a randomized sequence repeatedly with the same seed. Compare a different response or tuning change from exactly the same starting state.

## Design decisions

**One recording, two uses.** Record the initial state parameters and ordered player commands. Replaying those commands on a compatible simulation reproduces the fight. Keep disposable snapshots in memory at the start, every two seconds and at phase boundaries. Rebuild them during playback or import. No snapshots go into the saved file.

**One clock for seeking.** Use the 120 Hz tick counter, including intros, hit freezes and Dead Air’s Snap. Pause and playback speed change wall time only. Show scored fight time separately in analysis. A five-second rewind moves back 600 ticks, clamped to the available history. The cursor can also move one tick at a time.

**Two modes of control.** Watching preserves the entire recording. Taking control creates a new unranked practice attempt with the original input prefix and independent subsequent inputs. The original remains viewable and exportable. A ranked attempt becomes ineligible for new rewards as soon as the player rewinds it. Previously earned scores and unlocks stay intact. Read-only playback, imports, retries of branches and restored states never write scores or unlocks.

**Compatibility.** Keep the full build ID for diagnosis. Add a separate format version and simulation fingerprint covering rules, input processing, boss schedules and numeric metadata, RNG algorithm and simulation code. Exclude wording, visuals, music and menus. Reject incompatible simulations with a clear reason and retain the original file. Running historic code from an imported file is out of scope.

## Implementation order

### 1. Shared verification tools first

Create project-local `$playtest` and `$publish` skills with short instructions backed by reusable scripts in `tools/`. Keep the scripts callable independently. Check discovery from Core and a boss worktree after integration. The game itself keeps its dependency-free source and offline builds.

- `$playtest` launches a separate muted browser, exercises source and offline builds, accepts a fight, phase and fixed input sequence, and captures screenshots and failure details. Preserve system volume, normal sessions and game preferences.
- `$publish` checks the current worktree and branch, integrates main, runs tests and builds, verifies hashes, and follows the release procedure in AGENTS.md. Include a verification-only mode. Publishing remains an explicit operation within authorized work.

**Ready when** the shared checks reproduce all four reference clears, report a deliberately broken fixture, and leave the checkout clean on a verification-only run.

### 2. Establish simulation compatibility and seeded choices

Extend `engine/duel.js`, `engine/timeline.js` and `build.js`. Add a small versioned deterministic random generator owned by each duel. Generate the seed once outside combat. Initialize it before scheduling the first attack. Capture generator state, pending choices and attack IDs in snapshots. Keep cosmetic randomness independent.

Provide a common boss API for choices such as the next attack, lane or placement. Record the tick, stable decision ID and chosen value. Regenerate and verify these decisions on playback. After a branch, continue from the restored generator state so choices that depend on pilot movement can respond to the new inputs. Offer seed reuse in practice. Keep current attacks unchanged.

**Ready when** a randomized test encounter reproduces attack order and positions across replay, snapshot restore and identical branches. Changing a seed can change choices. Changing text or sound keeps compatibility. Changing combat logic invalidates it. Existing four clears stay identical.

### 3. Record every attempt and support exact seeks

Connect `game.js` to the optional Timeline already in the engine. Factor the current full replay loop into an incremental reader shared by seeking, playback and analysis.

- Record movement changes, ordered presses, buffered input clears, intro release, initial phase, retry state, infinite health and tuning edits. Keep the full inspection log optional and derive it by replay.
- Associate each snapshot with the next command index. Define the boundary before same-tick commands so seeking never duplicates or drops an input. Record the terminal tick once, before the result menu resets controls. Preserve the last attempt on death, victory and retry.
- Restore the nearest earlier snapshot, then simulate forward silently without drawing intermediate frames. Cancel stale seeks during dragging. Use a memory budget for long practice runs, thinning older snapshots while keeping the full input history and tick zero.
- Compare periodic simulation checksums, hit ticks, attack IDs, causes and final outcome. Stop at divergence and report the first failing interval. Keep duration and size limits on imported recordings independent from local rewind.

**Ready when** random seeks match uninterrupted simulation state on every fight, including both sides of a phase break, buffered rolls, repeated taps, freezes, the fatal hit and the last usable tick before it. Benchmark seeks, recording cost and memory on long Dead Air runs and a slower device.

### 4. Add rewind and takeover in practice

Build a shared transport in `dev/` using the existing pause, speed and step controls. Provide a timeline, arbitrary time target, short backward jump, previous and next hit, tick stepping, play and take control. Make review available from pause and results, including after death. Keep retry immediate and avoid new instructions during combat.

On seek, clear stale device input, frame accumulation, end delays, particles and queued audio. Reconstruct the visible pose, HUD, beat and active channel from the restored state. Resume music and effects on the correct beat without replaying skipped sounds. On takeover, preserve pending simulation input at the branch boundary and sample fresh device input. Keep practice overrides scoped to the branch.

**Ready when** a user can rewind across both phases, retry a hit, watch the original ending and replay the new branch independently. Test keyboard and touch, paused seeks, held buttons, practice settings, sound synchronization and score isolation.

### 5. Save, import and inspect recordings

Use a versioned `.nbr` file with plain JSON for the first release. Include version fields, boss ID, initial options, seed, ordered commands, random decisions, tick count, verification checkpoints, hits and outcome. Store logical game inputs only. Exclude arbitrary keystrokes, initials, storage contents, screenshots and audio.

- Keep recent attempts in a bounded local library, with explicit saves protected from automatic eviction. Start with the last ten attempts. Use IndexedDB where available and retain in-memory review plus file export if browser storage is blocked or full. Test direct-file and Pages usage separately.
- Validate file size before parsing, then schema, allowed commands, argument types and ranges, tick ordering and workload limits before simulation. Accept data only. Keep imports separate from active play and never overwrite an existing save silently.
- Add a browser viewer and a Node command reading the same format. Support a hit number, phase, tick or time range. Add `$replay` to produce a compact report with the input, Tell, active window, Lockout, impact, damage and attack source. Distinguish an unmatched miss from a measured early or late press.

**Ready when** exported wins, losses and branches round-trip through the source game, offline build, Pages and Node. Test corrupt, oversized, incompatible and divergent files. Check that the same hit is identified everywhere and that local save failure never blocks play.

### 6. Extend the developer suite and specialist skills

- Add loop markers, configurable lead-in, attack and Phrase navigation, optional Core and collision overlays, and a timeline for simultaneous threats. Start with double L into K, Vesper’s Echo, Redline’s Crossing and Dead Air’s Snap.
- Support practice-only variations from a shared checkpoint. Begin with HP and existing tuning. Add Phrase editing separately once each boss exposes a validated format. Record every variation needed to reproduce a branch.
- `$balance` compares simulated pilots across fixed seed sets and reports hit distributions, clear times and failure points. `$audio-review` renders offline and checks levels, cue offsets and seek recovery. `$boss-review` combines replay evidence, screenshots and timing into a review of Tells, readability and fairness.

**Ready when** another boss thread can reproduce a submitted run, isolate a sequence, compare two responses and return a timestamped finding without custom scripts.

## Release boundaries

Keep each milestone independently testable. Run the existing suite and the four unchanged reference clears throughout. Test source and offline builds silently before publishing. Verify Pages after any public change. Keep replay controls behind developer mode during development. For the first public release, expose review and save from pause and results, plus access to saved runs. Keep diagnostics and encounter editing in developer mode. Use [the text directory](text/README.md) for all new labels.

The release includes no account system, online replay hosting, video export, cross-version emulation or changes to the current boss patterns.
