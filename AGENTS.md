# Nova Break

Nova Break is a browser-based, boss-only bullet hell game with a 1990s sci-fi cartoon look. The pilot deals damage by returning attacks. Players learn repeatable patterns through movement, rhythm and precise counters.

Use [GLOSSARY.md](GLOSSARY.md) for gameplay feedback and design discussions in every thread. J covers Orbs and Rings. Use K and L as attack names and describe chains directly, such as “double L into K”.

Use the boss documents linked from [DESIGN.md](DESIGN.md) for fight-specific decisions and [ROADMAP.md](ROADMAP.md) for shared plans.

## Architecture

The game uses plain JavaScript, HTML, CSS, Canvas 2D and Web Audio. There is no framework, package installation, backend or development server required. Open `index.html` directly to play the source version.

| Files | Responsibility |
| --- | --- |
| `index.html`, `style.css`, `game.js` | Page structure, menus, keyboard and touch input, settings, unlocks and animation frame loop |
| [`text/`](text/README.md) | Editable strings grouped by screen, including boss names and prompts |
| `engine/` | Shared Duel, pilot, collisions, rhythm, cinematics, input, timeline, scoring, rendering and audio |
| `bosses/<folder>/` | Each boss owns `boss.js`, `attacks.js`, `view.js`, `motion.js` and `audio.js` |
| `dev/` | Practice controls, tuning preferences, replay library, viewer and analysis |
| `tools/`, `.agents/skills/` | Shared playtest, replay, balance, audio, boss review and release checks |
| `tests/bosses/`, `tests/engine/`, `tests/fixtures/` | Fight-specific checks, shared tests and fixed input clears |
| `assets/`, `design/` | Bundled art, fonts and licenses, boss design documents |

See [ARCHITECTURE.md](ARCHITECTURE.md) for the file map, simulation lifecycle, recording and snapshot APIs, and reference clear workflow. Keep changes specific to one boss in its own folder and focused tests. Coordinate engine changes with Core.

## Conventions and constraints

- Match the surrounding JavaScript style, generally two-space indentation, single quotes and small functions. Keep diffs focused because several threads edit the same files.
- The simulation advances at 120 Hz in a 1280 × 720 world. Use seconds for combat clocks and convert millisecond tuning values at the boundary. Keep gameplay independent of frame rate. Use simulation events for synchronized visual and audio cues. Keep browser APIs out of the simulation so Node can test it.
- Record gameplay choices through `d.choose(id, options)` using stable IDs and scalar values. Add new combat dependencies to `tools/version.js`. See [shared tools](ARCHITECTURE.md#shared-tools) for replay and release checks.
- Keep on-screen text to the minimum players need to act. Use labels alone when they suffice. Let players discover differences through play. Standard and Story Mode have no subtitles.
- Keep all player-facing words in `text/`. Use raw text on canvas and in `textContent`, and escaped copies for HTML. Keep action IDs, input bindings and simulation data independent of labels.
- Browser scripts share a global scope and load in the order listed in `index.html`. Preserve the guarded CommonJS exports used by tests. Check new names for collisions and load dependencies before their consumers.
- `build.js` inlines scripts, CSS, fonts and images using specific source patterns and each boss’s art list. Add boss sprites to its `boss.js`. Update the build when changing shared assets, load paths or tag formats. Preserve relative URLs for GitHub Pages and the standalone offline file. Keep bundled licenses intact.

## Preserve unless the user requests a change

- One J press returns one Orb or answers one Ring. Success resets immediately. Burns require movement or a roll. Keep the cyan, red, gold and violet cues consistent.
- Maintain three hearts per ranked phase, phase healing and total hit count across phases. Practice settings, infinite health, phase jumps, replay and restored simulations must stay isolated from ranked scores and unlocks.
- Ranked clears unlock bosses in order — Oni-9, Vesper, Redline, Dead Air. Keep locked names and portraits hidden. Preserve existing browser storage keys and saved scores, settings and unlocks when changing persistence.

## Core handoff

Read [HANDOFF.md](HANDOFF.md) when taking over Core. Refresh it when passing the role on. Check Git and the active threads for changes since the snapshot.

Core coordinates shared mechanics, menus, tools and releases. Keep a single active Core on `main`. On handoff, check the current branch, worktrees, recent commits and active boss conversations. Carry forward any unfinished request, unmerged work, verification gap or decision awaiting the user. Use the roadmap for context and wait for a task before implementing backlog items.

## Parallel development

Each existing conversation has a dedicated checkout. Use the thread title to find your branch and `git worktree list` to locate its current path. Before editing, verify the top level, branch and working state with `git rev-parse --show-toplevel` and `git status -sb`.

| Thread | Branch |
| --- | --- |
| Nova Break — Core | `main` |
| Nova Break — Pattern Editor | `codex/pattern-editor` |
| Nova Break — Oni-9 | `codex/oni-9` |
| Nova Break — Vesper | `codex/vesper` |
| Nova Break — Redline | `codex/redline` |
| Nova Break — Dead Air | `codex/dead-air` |

- Run edits, builds, tests, local servers and Git commands from your own checkout. If the chat opens elsewhere, use the matching worktree as the working directory. Leave other checkouts and unrelated edits untouched. Use separate ports and temporary files for concurrent playtests.
- Start new work by fetching `origin` and integrating `origin/main` in your own clean checkout. Use `git merge --ff-only origin/main` when possible. If histories have diverged, merge normally and preserve both sets of changes.
- Read [DESIGN.md](DESIGN.md) and the relevant [game guide](GUIDE.md) section for context. Shared files may change concurrently. Resolve mechanical conflicts yourself. Run `node build.js` after merging source changes. This regenerates the script block and script and style hashes in `index.html` using the first eight hex digits of each file’s SHA-256. Commit the updated page. Ask the user when the intended behavior is ambiguous.

## Experimental builds

Enable developer mode by default in every experimental build. Use `node build.js --experimental` and share the local `Nova Break Experimental.html`. The sword hilt still toggles developer mode. Keep the public and regular offline defaults unchanged. Keep playtest builds local until the user chooses to publish them.

## Test and publish

Unless the user asks otherwise, finish requested changes in the same thread, including integration and publication.

- Add regression tests for changed behavior under `tests/bosses/` or `tests/engine/`. For a focused run use `node --test tests/bosses/oni-9.test.js`. Investigate any divergence in fixed clears. Only update a fixture for an intentional change after reviewing the [comparison](ARCHITECTURE.md#review-a-timing-change). There is no configured linter. Use `git diff --check` for whitespace and `node --check game.js` for syntax, substituting each changed script.
- For browser changes, exercise the affected path in the source and offline builds. Keep agent-run playtests silent unless explicitly asked to play audio. Use a separate muted browser (`--mute-audio` for Chromium) and analyze audio before the muted output or render offline. Leave the user's volume and saved sound settings alone.

1. Run `node --test` and `node build.js` in your checkout. The generated offline `Nova Break.html` stays ignored. Commit only the relevant project changes.
2. Fetch `origin` again. If `origin/main` advanced, merge it into your branch, resolve conflicts and repeat both checks on the combined result.
3. On a boss or Pattern Editor branch, push that branch with `git push -u origin HEAD`. Publish from your own checkout with `git push origin HEAD:main`. Core publishes from `main` with `git push origin main`. Use regular fast-forward pushes only. If another thread publishes first, repeat the integration, tests and push. Never force-push or switch another worktree's branch.
4. GitHub Pages serves the root of `main`. Verify the [live game](https://amueller-89.github.io/NovaBreak/) after publishing gameplay or presentation changes. A boss push updates the remote. Core fast-forwards its own checkout and rebuilds the offline game when it next syncs.
