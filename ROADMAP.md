# Nova Break roadmap

**Open** tracks agreed work. **Potential** collects ideas and possible approaches for discussion.

## Open

- [ ] **Create boss profiles with your own AI.** Let players describe how a fight should feel in plain language and give their preferred AI assistant an exported profile plus concise, structured instructions. Document the JSON fields, boss-specific Moves, timing and Loop rules with a valid example. Show how to validate the result, import it as a copy and try it in practice. The game needs no built-in AI or account.
- [ ] **Reduce on-screen clutter.** Make the pilot’s Core, incoming attacks and the next Tell easy to read together. The recurring red dodge reminder has been removed. Check the busiest moments with prompts on and off.

## Potential

- **Remapping.** Let players reassign controls and keep prompts in sync.
- **Two-player co-op.** Explore shared-screen play first. Decide targeting, separate inputs, health, rhythm and ownership of a returned Orb.
- **Replay-backed submissions.** Consider verifying new global entries using the recorded fight.
- **Community challenges.** Explore a catalog of player-made boss profiles with creator clears, challenge links and individual leaderboards. Deferred.
- **Phone support (very low priority).** Keep it experimental. Prioritize keyboard and controller play on computers and defer phone-specific layout and control improvements.

## Completed

- [x] **[Global high scores](GUIDE.md#global-high-scores).** Optional sharing on save and one continuous Standard board per boss.

- [x] **[Tutorial](GUIDE.md#start-battle).** Nine short dojo lessons teach Oni-9’s attacks with a crane mentor.

- [x] **[Xbox controller support](GUIDE.md#controls).** Menus, combat, practice and replays follow the active input device.

- [x] **[Standard and Story Mode](PUBLIC-MODES.md).** Start Battle offers both modes. Standard draws Phrases by Type on each attempt. Story Mode keeps the original order, rhythm previews and gentler J timing. Standard unlocks both modes for the next boss and has local boards. Story unlocks Story only.

- [x] **[Ranked scoring](GUIDE.md#scoring-and-initials).** Deduct 10,000 points per hit. S requires 95,000 points and no hits. Keep scores and grades earned under the previous rules.
- [x] **[Export for release](GUIDE.md#export-for-release).** Download selected profiles and tuning in one versioned JSON file. Friends can import profile copies. Publishing stays a separate decision.
- [x] **Practice lives.** Set 1–9 hearts per phase in [Tuning](GUIDE.md#developer-practice). The HUD, phase refill and replay follow the setting. Ranked fights and fresh practice sessions start each phase with three hearts.
- [x] **Directional rolls.** [Space rolls](ARCHITECTURE.md#keyboard-rolls) accept a direction just after the press. Touch retains its Roll button.
- [x] **Phrase test timing.** Allow three active seconds for the last projectiles and returns before leaving or repeating a Phrase test.

- [x] **[Developer pattern editor](GUIDE.md#pattern-editor).** The four bosses have 48 authored Phrase slots across eight phases. Edit on the beat grid, manage tagged profiles, set practice defaults and test seeded choices through Review. Shared edits default to the current profile. [Implementation notes](PATTERN-EDITOR-PLAN.md).

- [x] **[Replays and rewind](GUIDE.md#rewind-and-save-a-fight).** Review after death or from pause, seek to any tick and try a new unranked response. The replay controls show movement and action presses at each tick. Save locally or exchange verified .nbr files.
- [x] **Developer analysis.** Jump to an attack, hit or Phrase, loop with a lead-in, inspect the Core and threats, reuse seeds, and branch with HP and tuning changes.
- [x] **[Shared Codex skills](ARCHITECTURE.md#shared-tools).** `$playtest`, `$publish`, `$replay`, `$balance`, `$audio-review` and `$boss-review`.

- [x] **General refactor.** Each boss owns its patterns, visuals, soundtrack and tests. The [shared engine](ARCHITECTURE.md) handles combat, presentation timing, recording and snapshots. Fixed input clears check all four fights every time the tests run.
- [x] **Nameplates and victory labels.** A press releases the longer intro hold. Each ending waits on the defeated boss’s name for a fresh press before results.
- [x] **Boss animations.** Each boss has a distinct intro, phase switch and death. Retries skip the intro. Redline keeps both opening Crossings and the count-in. See [boss notes](DESIGN.md#bosses).
