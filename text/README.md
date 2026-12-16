# Editing the words in Nova Break

To rewrite the manual, open [how-to-play.js](how-to-play.js). The sections follow the page from top to bottom. Change the words between double quotes, save, then open or reload [index.html](../index.html) and choose **How to play**. Open the manual from pause to check the tip for a particular fight and phase.

| What you see | Where to edit it |
| --- | --- |
| How to Play, including movement on touch screens and boss tips | [how-to-play.js](how-to-play.js) |
| Title, subtitle, menus, locked slots, settings, button descriptions | [menus.js](menus.js) |
| Hearts, controls, action bar, prompts, hit feedback, chain count | [combat.js](combat.js) |
| Boss names, Japanese nameplate subtitles, defeated banner, fight prompts, TV stations | [bosses.js](bosses.js) |
| Defeat advice, victory breakdown, initials, grades and scoreboards | [results.js](results.js) |
| Developer mode, Export for release, practice controls, tuning labels and units | [practice.js](practice.js) |
| Patterns, Move names, original Phrase names, editor controls and validation messages | [patterns.js](patterns.js) |
| Replay library, playback, file errors and analysis controls | [replay.js](replay.js) |

## A few editing tips

- Keep the keys on the left, commas, brackets and outer quotes. Apostrophes are fine. For quotation marks inside a line use `“like this”` or `\"like this\"`. Text displays literally, including angle brackets.
- A word in braces gets filled in by the game. Change `"{boss} defeated"` to `"Victory over {boss}"` to move the name. Keep the spelling inside the braces.
- In How to Play, use `""` to hide the health warning or an individual phase tip. Keeping the empty quotes in a list preserves the position of the next phase.
- For Vesper’s two tips and two Duet loss messages, the first line is phase one and the second is phase two. Short prompts have fixed space on the canvas. Check long lines in play.
- Each boss’s `subtitle` appears under the name during the intro. Set it to `""` to hide the subtitle and its lines.
- The drawn title is [SVG artwork](../assets/title.svg). Set `logoText` in [menus.js](menus.js) to display your own title in the game font. Leave it empty to use the illustration. The `title` entry sets the browser tab and the image description.
- Roll uses the double-tap labels by default. The optional `spaceKey`, `withSpace`, `spaceRoll` and `spaceIntro` strings are used only when [Space is enabled](../ARCHITECTURE.md#keyboard-rolls). The manual has separate touch copy.
- Editing key labels, ranks or units only changes what you see. Actual controls, thresholds, player initials and live numbers come from the game.

Direct preview needs no build or server. To refresh the portable **Nova Break.html** and the version tags for publication, run `node build.js` in the project root. Run `node --test` to catch typos in the file structure. Keep edits in this folder so they survive a rebuild.
