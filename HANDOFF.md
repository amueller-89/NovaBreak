# Nova Break Core handoff

Core notes for 16 December 2026. See [ARCHITECTURE.md](ARCHITECTURE.md) for the current layout and verification workflow.

## Current state

All four cinematic sets and Vesper’s two-count rests are integrated. The shared intro hold can be released with a press. Each ending holds a defeated label until a fresh press. Preserve this pacing and keep the screens free of extra instructions. Check Git and the active threads for changes before starting work.

Core owns the main checkout, shared mechanics, menus, tools and coordination. The four existing boss threads keep their own worktrees. They can publish directly, so fetch before relying on local state. Follow [AGENTS.md](AGENTS.md) for branch names, checks and publishing. The five Nova Break threads have permission to message each other about the project. Find them by their exact titles. Use the active Core for coordination.

## What matters in play

The player values learnable rhythms, clear cues and satisfying sound. Keep automated playtests silent on the user's devices. Use the [glossary](GLOSSARY.md) in feedback and the [design guide](DESIGN.md) for shared rules. The player prefers short descriptions like “double L into K”.

- [Oni-9](design/oni-9.md) teaches the counters. Its bespoke entrance, phase change and death already exist. Check the retry path before changing the intro.
- [Vesper](design/vesper.md) unlocks after Oni-9. Preserve the space between eight-count Calls and the intended overlaps with K.
- [Redline](design/redline.md) stays in developer mode. Test the lane changes and J rhythm together after the two opening Crossings.
- [Dead Air](design/dead-air.md) stays in developer mode. The Snap switches the active TV, projectile color and music together. Phase two is still open for design.

Use the sword hilt on the title screen to access developer mode. Infinite health retains hit feedback. Keep practice runs out of progression and leaderboards.

## Next decisions

The [roadmap](ROADMAP.md) tracks Oni-9 tutorial panels and visual clutter. The refactor includes internal recording, replay and snapshot APIs. Player-facing replay, shared skills and a development playtest suite remain proposals. Consult the playtest questions in each boss document before proposing changes.

## Releases

The [current game](https://amueller-89.github.io/NovaBreak/) follows this repository's main branch. [Nova Break Prime](https://amueller-89.github.io/NovaBreakPrime/) is the first playable pre-Git prototype, reconstructed from the original session and bundled in [a separate repository](https://github.com/amueller-89/NovaBreakPrime/tree/a65da60). Leave it frozen during normal releases. The original 10 tests passed and the live file matched the local build in a muted playthrough to victory. Both games use the same browser preferences key, `novaBreakOptions`, on GitHub Pages.
