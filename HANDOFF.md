# Core handoff

Keep one Core on `main`. [Thread ownership and release checks](AGENTS.md) apply to every checkout. Use [Design](DESIGN.md) for intent, [Guide](GUIDE.md) for current behavior, [Architecture](ARCHITECTURE.md) for the code and [Roadmap](ROADMAP.md) for agreed work.

## Start here

1. Check the checkout and working state. Run `git fetch origin --tags`, `git worktree list`, `git branch -vv` and `git log -8 --oneline origin/main`. Check active project conversations for requests and decisions that Git cannot show.
2. Compare each relevant tip with `git log --oneline origin/main..BRANCH`. A branch behind main can already be fully integrated. Leave unrelated experiments in their own worktrees.
3. Find the last numbered release with `git describe --tags --match 'v[0-9]*' --abbrev=0 origin/main`. [Pages](https://amueller-89.github.io/NovaBreak/) follows main and may be ahead of the [latest release](https://github.com/amueller-89/NovaBreak/releases/latest). Rebuild locally after syncing.
4. Check the user’s requested scope before publishing. Keep experiments developer-on and separate. Preserve silent playtests, minimal UI copy and local playtest links when requested.

## Carry forward

- No outstanding integration decision at the Xbox release. Remapping and co-op remain ideas. Device assignment is separate from replay commands. See [controller input](ARCHITECTURE.md#controller-input).
- Keep [Nova Break Prime](https://amueller-89.github.io/NovaBreakPrime/) frozen in its [separate repository](https://github.com/amueller-89/NovaBreakPrime/tree/a65da60). Both Pages games share the `novaBreakOptions` origin and key.

Replace this section's transient notes at handoff. Include blocked requests, branch or commit references, any pending approval and checks still due.
