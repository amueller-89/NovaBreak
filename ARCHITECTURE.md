# Working on Nova Break

Open [index.html](index.html) directly. Run `node build.js` after script, stylesheet or asset edits. It updates the tracked script list and version hashes in the page, then writes the ignored `Nova Break.html` for offline play. Run `node --test` for the whole suite. No package installation is needed.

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
| Page, device input, menus, pause, unlocks and results | [game](game.js), [page](index.html), [styles](style.css) and [scoring](engine/scores.js) |
| Practice controls, rates, tuning panel and preferences | [practice](dev/practice.js) and [tuning](dev/tuning.js) |
| Diagnostics and recording | [timeline](engine/timeline.js) and [tests](tests/engine/timeline.test.js) |

Boss folders are [oni-9](bosses/oni-9), [vesper](bosses/vesper), [redline](bosses/redline) and [dead-air](bosses/dead-air). Their IDs are `oni`, `vesper`, `redline` and `deadair`. Keep IDs stable across saves, tuning settings and recordings. The root `combat.js` and `scores.js` forward old Node imports to the engine.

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
  const log = new Timeline({build: NOVA_BUILD, record: true, inspect: true})
  const run = new Duel(undefined, {boss: 'vesper', practice: true, retry: true, timeline: log})
  for (let i = 0; i < 210; i++) run.step(RULES.step)
  const checkpoint = run.capture()
  run.press('parry')
  for (let i = 0; i < 240; i++) run.step(RULES.step)
  const replay = Timeline.replay(log.tape(run), NOVA_BUILD)
  const branch = Duel.restore(checkpoint)
  console.table(log.events.filter(e => ['input', 'judgement', 'hurt'].includes(e.type)))
}
```

- Leave `timeline` unset for ordinary play. Use one Timeline per attempt. `record` stores ordered commands. `inspect` collects events with tick, phase and elapsed time. Attack IDs connect a scheduled event with the threat that hit the pilot. Rhythm judgements include the window and signed offset in seconds for accepted taps. Misses have no matched offset.
- Use `press(name, x, y)` for buffered actions and `step(RULES.step, x, y)` for movement. `act(name)` is an immediate attempt used by simulated pilots. A command at tick N precedes step N+1. Tuning and infinite health changes are recorded. Pause duration, audio, particles and menu activity are outside the simulation.
- `Timeline.replay` checks the script build identifier, hit ticks, causes and final outcome. It accepts trusted in-memory data. The build identifier is generated from versioned script tags. Rebuild after edits. `capture` clones simulation state including buffered input and linked notes. `Duel.restore` creates an independent copy and reattaches the stage prototype. Snapshots are for the current code in memory. There is no replay file format, library, sharing service or rewind interface.

### Review a timing change

Use `node --test tests/bosses/vesper.test.js` for one boss and `node --test tests/engine/*.test.js` for shared behavior. [Fixed input clears](tests/fixtures) cover both phases of every fight. The [baseline test](tests/baseline.test.js) compares hit and phase ticks, counts, scores and a digest of events and observable state at every step. The initial four clears came from commit `6e1d5b5`.

If a clear changes unexpectedly, investigate before updating it. For an intentional change, run `node tools/clear.js vesper` to compare the simulated pilot's new outcome with the reference. Review timing and balance, then use `node tools/clear.js vesper --write` to replace only that boss's fixture. Include the reason in the fight's design notes. Rerun the whole suite and check source and offline play in a separate muted browser.

When adding a fight, register its folder in `BOSS_FOLDERS`, supply all five files, start it as developer-only and add its design notes, focused tests and reference clear. Check both phases, retry, the phase jump and victory. If script versions conflict during integration, merge the source and page edits first, keep one pair of script block markers, then regenerate with `node build.js`.
