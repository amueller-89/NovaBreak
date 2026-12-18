# Replay, rewind and development tools

**Historical design.** For current behavior see the [player guide](GUIDE.md#rewind-and-save-a-fight), [replay compatibility](ARCHITECTURE.md#replay-compatibility) and [checks](ARCHITECTURE.md#shared-tools).

## What should be possible

- Die to the second K in a sequence, rewind an arbitrary number of seconds across a phase change if necessary, and try again. Keep the original death available for comparison.
- Save a victory or a failed attempt and send the file to a boss thread. The thread can reproduce the fight, find the relevant Tell and input, and explain the hit at a precise tick.
- Practice a randomized sequence repeatedly with the same seed. Compare a different response or tuning change from exactly the same starting state.

## Design decisions

**One recording, two uses.** Record the initial state parameters and ordered player commands. Replaying those commands on a compatible simulation reproduces the fight. Keep disposable snapshots in memory at the start, every two seconds and at phase boundaries. Rebuild them during playback or import. No snapshots go into the saved file.

**One clock for seeking.** Use the 120 Hz tick counter, including intros, hit freezes and Dead Air’s Snap. Pause and playback speed change wall time only. Show scored fight time separately in analysis. A five-second rewind moves back 600 ticks, clamped to the available history. The cursor can also move one tick at a time.

**Two modes of control.** Watching preserves the entire recording. Taking control creates a new unranked practice attempt with the original input prefix and independent subsequent inputs. The original remains viewable and exportable. A ranked attempt becomes ineligible for new rewards as soon as the player rewinds it. Previously earned scores and unlocks stay intact. Read-only playback, imports, retries of branches and restored states never write scores or unlocks.

**Compatibility.** Keep the full build ID for diagnosis. Add a separate format version and simulation fingerprint covering rules, input processing, boss schedules and numeric metadata, RNG algorithm and simulation code. Exclude wording, visuals, music and menus. Reject incompatible simulations with a clear reason and retain the original file. Running historic code from an imported file is out of scope.
