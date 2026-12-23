# Nova Break

Browser boss battles in plain JavaScript, Canvas 2D and Web Audio. Open `index.html` directly. Read [Design](DESIGN.md) and the relevant [guide](GUIDE.md) or boss notes. Use the [glossary](GLOSSARY.md) in every thread. J covers Orbs and Rings. Describe chains directly, e.g. “double L into K”.

**Keep playtests silent.** Use a separate Chromium session with `--mute-audio` or a silent sink. Measure audio offline or before the muted output. Leave the user's browser, system volume and saved sound settings alone.

## Threads and worktrees

| Nova Break thread | Branch | Responsibility |
| --- | --- | --- |
| Core | `main` | Shared engine, menus, tools, integration and numbered releases |
| Tutorial | `codex/tutorial` | Dojo, mentor and guided lessons |
| Controls | `codex/controls` | Devices, bindings, player assignment, navigation and prompts |
| Global High Scores | `codex/global-high-scores` | Score sharing, leaderboard and Cloudflare service |
| Pattern Editor | `codex/pattern-editor` | Profiles, library, editor and practice authoring |
| Oni-9 | `codex/oni-9` | Oni-9 |
| Vesper | `codex/vesper` | Vesper |
| Redline | `codex/redline` | Redline |
| Dead Air | `codex/dead-air` | Dead Air |

- Check `git rev-parse --show-toplevel`, `git status -sb` and `git worktree list`. Use your own checkout for all work, distinct ports and temporary files. Leave unrelated edits and other worktrees alone.
- Fetch origin. Integrate `origin/main` in your clean checkout with `git merge --ff-only origin/main` when possible. If histories diverge, merge normally, preserve both changes and rebuild. Reread updated instructions before editing.
- Keep one active Core. Read [the handoff](HANDOFF.md) on takeover. Coordinate overlapping engine and replay work before publishing. Direct messaging permission covers Core and the four boss threads only. Branch ownership confers no additional messaging permission.
- Keep boss logic, patterns, art direction, motion and sound in the boss folder and its [design notes](design). See the [file map](ARCHITECTURE.md#where-a-change-belongs). Use focused diffs, two spaces, single quotes and small functions.

## Invariants

- The simulation runs at 120 Hz in a 1280 × 720 world. Use seconds internally, convert tuning units at the boundary, emit synchronized cues and keep browser APIs out of combat. Use `d.choose(id, options)` with stable IDs and scalar choices. Follow the [compatibility workflow](ARCHITECTURE.md#replay-compatibility) for simulation changes.
- J returns one Orb or answers one Ring. Burns require movement or a roll. Successful J and K reset immediately. Keep cyan, red, gold and violet cues distinct.
- Standard alone scores. Standard unlocks both modes for the next boss, Story unlocks Story only. Keep locked names and portraits hidden. Preserve three hearts per public phase, phase healing and total hits. Practice, overrides, phase jumps, replays and restored state never earn scores or unlocks. Preserve existing storage keys and data.
- Use only essential player-facing words in [text/](text/README.md). No mode subtitles. Match prompts to the active device. Keep labels separate from bindings and simulation. Use raw strings on canvas and in textContent, escaped strings in HTML.
- Classic scripts share global scope. Preserve guarded CommonJS exports. Update `build.js` for script order, assets and inline patterns. Keep relative URLs, boss art lists and bundled licenses intact.

## Test and publish

Unless the user asks otherwise, finish integration, publication and live checks in this thread. A preview, branch-only request or pending playtest stays off main.

1. Add focused regression tests in `tests/engine/` or `tests/bosses/`. Review [timing changes](ARCHITECTURE.md#review-a-timing-change) before replacing any fixed clear. Check the documentation below.
2. Run `node build.js`, then `node tools/publish.js` for local verification. It checks the generated page and hashes, runs `node --test` and checks whitespace. Run `node --check` on changed scripts. Use Node 22+.
3. Exercise affected paths in **source and offline** with the [muted browser tools](ARCHITECTURE.md#shared-tools). Run `node tools/playtest.js all both` for combat and numbered releases. Use `node build.js --experimental` for developer-on previews and before the default controller check. Keep both generated HTML downloads out of Git.
4. Commit relevant changes including regenerated `index.html`. For a requested remote branch preview, push only `git push -u origin HEAD` from that branch. A branch push alone does not publish Pages.
5. For production, run `node tools/publish.js --publish` on a clean, integrated checkout. It rechecks origin, runs local verification, pushes the dedicated branch if applicable and fast-forwards main. If main advanced, integrate, rebuild and repeat affected checks. Never force-push. Resolve script block conflicts by merging source and page edits, then regenerating.
6. Verify [Pages](https://amueller-89.github.io/NovaBreak/) with `node tools/playtest.js all both live` and affected checks with the `live` argument. These compare the deployed build to local. Wait for rollout if stale. Report the commit, checks and any gaps.
7. For requested numbered releases, Core tags the exact tested commit with an annotated `vMAJOR.MINOR.PATCH` tag, pushes only that tag and publishes GitHub release notes with the regular offline build. Verify the tag, release and download. Never move a published tag.

## Documentation maintenance

Update the matching source of truth in the same change. Link to it instead of copying tables or test counts.

- Player behavior and inputs → [Guide](GUIDE.md) and relevant in-game text. Design decisions → [Design](DESIGN.md) or the boss page. Shared vocabulary → [Glossary](GLOSSARY.md).
- Code boundaries, formats and checks → [Architecture](ARCHITECTURE.md) and affected [skills](.agents/skills). Branch and release procedure → this file.
- Agreed work → [Roadmap](ROADMAP.md). Mark shipped items complete, keep ideas separate and wait for a task before implementing them. Historical plans record original intent.
- Before a handoff, refresh [HANDOFF.md](HANDOFF.md) with unresolved decisions, unmerged work and verification gaps. Remove resolved items. Discover versions, test counts and branch tips from Git and current runs.
