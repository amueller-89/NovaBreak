# Nova Break

Use [GLOSSARY.md](GLOSSARY.md) for gameplay feedback and design discussions in every thread. J covers Orbs and Rings. Use K and L as attack names and describe chains directly, such as “double L into K”.

Use the boss documents linked from [DESIGN.md](DESIGN.md) for fight-specific decisions and [ROADMAP.md](ROADMAP.md) for shared plans.

## Parallel development

Each existing conversation has a dedicated checkout. Use the thread title to find your branch and `git worktree list` to locate its current path. Before editing, verify the top level, branch and working state with `git rev-parse --show-toplevel` and `git status -sb`.

| Thread | Branch |
| --- | --- |
| Nova Break — Core | `main` |
| Nova Break — Oni-9 | `codex/oni-9` |
| Nova Break — Vesper | `codex/vesper` |
| Nova Break — Redline | `codex/redline` |
| Nova Break — Dead Air | `codex/dead-air` |

- Run edits, builds, tests, local servers and Git commands from your own checkout. If the chat opens elsewhere, use the matching worktree as the working directory. Leave other checkouts and unrelated edits untouched. Use separate ports and temporary files for concurrent playtests.
- Start new work by fetching `origin` and integrating `origin/main` in your own clean checkout. Use `git merge --ff-only origin/main` when possible. If histories have diverged, merge normally and preserve both sets of changes.
- Read [DESIGN.md](DESIGN.md) and the relevant [README](README.md) section for context. Shared files may change concurrently. Resolve mechanical conflicts yourself. Refresh asset version hashes in `index.html` for changed scripts and styles using the first eight hex digits of each merged file’s SHA-256. Ask the user when the intended behavior is ambiguous.

## Test and publish

Unless the user asks otherwise, finish requested changes in the same thread, including integration and publication.

1. Run `node --test` and `node build.js` in your checkout. The generated offline `Nova Break.html` stays ignored. Commit only the relevant project changes.
2. Fetch `origin` again. If `origin/main` advanced, merge it into your branch, resolve conflicts and repeat both checks on the combined result.
3. On a boss branch, push that branch with `git push -u origin HEAD`. Publish from your own checkout with `git push origin HEAD:main`. Core publishes from `main` with `git push origin main`. Use regular fast-forward pushes only. If another thread publishes first, repeat the integration, tests and push. Never force-push or switch another worktree's branch.
4. GitHub Pages serves the root of `main`. Verify the live game after publishing gameplay or presentation changes. A boss push updates the remote. Core fast-forwards its own checkout and rebuilds the offline game when it next syncs.
