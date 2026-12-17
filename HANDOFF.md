# Nova Break Core handoff

Updated 17 December 2026. Read [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [the roadmap](ROADMAP.md). Check Git and the active boss threads on arrival.

## Current assignment

The user approved [Standard and Story Mode](PUBLIC-MODES.md). Implement the shared public flow on main and coordinate one combined release. Standard is the default, with new draws even on retry. Story Mode is fixed. No shuffle bag, retry seed reuse in public Standard, community sharing or extra configuration flow.

The outgoing Core already assigned each boss thread its two arrangements. They are working on their own branches and were asked to push only those branches. Check their latest turns and integrate all four via normal merges. Do not duplicate their assignments. Each implements `publicProfile(mode)` on its adapter. Oni-9 and Vesper also check `d.mode` for preview visibility. Core owns shared mode selection, public simulation, tuning, scores, replay, checks and publishing. Mark the work complete here and in the roadmap once live.

## Starting point

- Main at ce74e4a includes Vesper’s independent practice duet bar setting. The previous Core is becoming **Nova Break — Pattern Editor** in its own worktree. Only the new Core owns main. Core and the four active boss threads can message one another about Nova Break.
- Three hearts per phase, 10,000 points deducted per hit, S requires 95,000 and no hits. Preserve old scores and replay compatibility. Ranked unlock order is Oni-9, Vesper, Redline, Dead Air.
- Replay, rewind, analysis, developer Patterns, profile exports, editable text and six project skills are already shipped. Preserve the deterministic fixed schedule in legacy tests and keep developer overrides isolated. Manual profile exports download locally and confer no authority to deploy.
- The user prefers restrained UI. Keep words in text/. The keyboard roll uses a directional double tap. Successful J and K reset immediately. A Phrase test continues for three active seconds after its last scheduled event.
- Run the repository checks in your own checkout. Browser checks use a separate muted Chrome through tools/browser.js. The external playwright-core installation was available at NODE_PATH=/private/tmp/novabreak-dev/node_modules.

## What matters in play

The player values learnable rhythms, clear cues and satisfying sound. Keep automated playtests silent on the user's devices. Use the [glossary](GLOSSARY.md) in feedback and the [design guide](DESIGN.md) for shared rules. The player prefers short descriptions like “double L into K”.

- [Oni-9](design/oni-9.md) teaches the counters. Its bespoke entrance, phase change and death already exist. Check the retry path before changing the intro.
- [Vesper](design/vesper.md) unlocks after Oni-9. Preserve the space between eight-count Calls and the intended overlaps with K.
- [Redline](design/redline.md) unlocks after Vesper. Test the lane changes and J rhythm together after the two opening Crossings.
- [Dead Air](design/dead-air.md) unlocks after Redline. The Snap switches the active TV, projectile color and music together. Phase two is still open for design.

Use the sword hilt on the title screen to access developer mode. Infinite health retains hit feedback. Keep practice runs out of progression and leaderboards.

## Releases

The [current game](https://amueller-89.github.io/NovaBreak/) follows this repository's main branch. [Nova Break Prime](https://amueller-89.github.io/NovaBreakPrime/) is the first playable pre-Git prototype, reconstructed from the original session and bundled in [a separate repository](https://github.com/amueller-89/NovaBreakPrime/tree/a65da60). Leave it frozen during normal releases. The original 10 tests passed and the live file matched the local build in a muted playthrough to victory. Both games use the same browser preferences key, `novaBreakOptions`, on GitHub Pages.
