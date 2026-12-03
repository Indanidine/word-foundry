[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Indanidine/word-foundry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Indanidine/word-foundry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Word Foundry

A small, complete word game that runs in desktop Chrome from static files,
with no install and no network: open `game/index.html` and play.

## The game

Molten letters. Ten words. One hot streak. You get a rack of 7 letter tiles
and 2:30 on the clock. Forge words from the rack — type on the keyboard or
tap the tiles, then Enter to forge. Forge **10 words** before the clock runs
out. Three bad forges (too short, not on the rack, not in the foundry book)
strike out the foundry.

## The twist

**MELT.** Melt your 3 cheapest tiles into a ★ wildcard that stands for any
letter — twice a game. A glowing **ember** letter pays double, rare letters
pay more, and longer words pay more per letter (3 ×1, 4 ×1.5, 5 ×2, 6 ×2.5,
7 ×3). Consecutive good forges build a streak bonus. Stuck? **HINT** reveals
a word the rack hides, for −5 points. Every fresh rack is dealt from a real
seven-letter word, so it always hides at least one forgeable word.

## Controls

- Keyboard A–Z to spell · Enter forge · Backspace undo a letter
- M melt · H hint · Esc clear the word
- Mouse: click tiles to spell, click the buttons

## Scoring

- Letter values: common letters 1, D/G 2, B/C/M/P 3, F/H/V/W/Y 4, K 5,
  J/X 8, Q/Z 10. A wildcard ★ scores 0.
- Word points = (sum of letter values, ember letters doubled) × length
  multiplier × streak multiplier (1 + 10% per consecutive forge after the
  first), +5 when a hot letter (value 4+) is used.

## Files

- `game/index.html` + `game/styles.css` — the page
- `game/src/words.js` — the foundry book (~3,700 words), letter values, rack dealing
- `game/src/state.js` — the rules as pure state transitions
- `game/src/render.js` — draws the state into the page
- `game/src/input.js` — keyboard and mouse controls
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|forge|end`)
- `game/src/main.js` — boot: play mode, or one frozen shot scene
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`
- `screenshots/` — 4 real renders of the game (title, mid-game, a big forge,
  the completed foundry)

## Run it

Serve `game/` with any static server and open `index.html`, or build the
entry dossier with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see `LICENSE`.
