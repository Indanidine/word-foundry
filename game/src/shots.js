// shots.js — the screenshot scenes behind ?shot=start|play|forge|end.
// Each one plays the real rules forward from a fresh game with a fixed
// seed, so the frame is what a short game really looks like and the same
// seed always gives the same frame.

import { QUOTA, createGame, forge, melt, startGame, typeLetter } from './state.js';
import { findWord } from './words.js';

// Type a word letter by letter, then forge it. Returns true when forged.
function playWord(game, word) {
  for (const ch of word) {
    if (!typeLetter(game, ch)) return false;
  }
  return forge(game);
}

// Forge real words until the quota reaches `target`, melting when the rack
// hides nothing. The loop is bounded; a rack always hides a word after a
// re-deal, so it finishes.
function forgeUntil(game, target) {
  for (let step = 0; step < 60 && game.quota < target; step += 1) {
    const word = findWord(game.rack.map((tile) => tile.letter));
    if (word) {
      playWord(game, word);
    } else if (game.meltsLeft > 0) {
      melt(game);
    } else {
      break;
    }
  }
}

// Leave a fresh word half-typed on the rack, as a player mid-thought.
function typePartial(game) {
  const word = findWord(game.rack.map((tile) => tile.letter));
  if (!word) return;
  const cut = Math.min(3, word.length - 1);
  for (let i = 0; i < cut; i += 1) typeLetter(game, word[i]);
}

/**
 * Set `game` to the named scene (start, play, forge or end) and return it.
 * start shows the how-to-play title; play a round in progress; forge the
 * moment a long word lands with its streak; end the completed foundry.
 */
export function stageShot(name, game) {
  if (name === 'start') {
    game.screen = 'title';
    return game;
  }
  startGame(game);
  if (name === 'play') {
    forgeUntil(game, 4);
    game.timeLeft = 107;
    typePartial(game);
    return game;
  }
  if (name === 'forge') {
    forgeUntil(game, 6);
    // One more real forge for the message, then a fresh word half-typed.
    const word = findWord(game.rack.map((tile) => tile.letter));
    if (word) playWord(game, word);
    game.timeLeft = 83;
    typePartial(game);
    return game;
  }
  if (name === 'end') {
    forgeUntil(game, QUOTA);
    game.timeLeft = 41;
    return game;
  }
  game.screen = 'title';
  return game;
}

// A fresh game at the shot seed, for tests that do not run in a browser.
export function stageShotFresh(name) {
  const game = createGame(20261203);
  return stageShot(name, game);
}
