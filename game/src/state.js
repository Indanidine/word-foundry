// state.js — the foundry's rules, as pure state transitions.
// No DOM here: render.js draws whatever this module returns, and shots.js
// drives it for screenshots. A game is: forge words from a 7-tile rack
// before the clock or your three strikes run out.

import {
  SEED_WORDS, WORDS, dealRack, drawFromBag, findWord, isWord, letterValue,
  makeBag, matchRack, scoreWord, shuffle,
} from './words.js';

export const RACK_SIZE = 7;
export const QUOTA = 10;
export const MAX_STRIKES = 3;
export const GAME_SECONDS = 150;
export const MELT_COST_TILES = 3;
export const MAX_WILDCARDS = 2;
export const HINT_COST = 5;
export const MIN_WORD = 3;

// A seeded random source, so the screenshot scenes are the same every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTile(letter, random, ember) {
  return {
    letter,
    value: letterValue(letter),
    wild: letter === '★',
    ember: ember === true,
    id: Math.floor(random() * 1e9),
  };
}

// One glowing ember tile per rack: worth double when it is forged.
function pickEmberIndex(rack, random) {
  const plain = rack.map((tile, i) => (tile.wild ? -1 : i)).filter((i) => i >= 0);
  if (plain.length === 0) return -1;
  return plain[Math.floor(random() * plain.length)];
}

function freshRack(game) {
  const letters = dealRack(game.random);
  const rack = letters.map((letter) => makeTile(letter, game.random, false));
  const ember = pickEmberIndex(rack, game.random);
  if (ember >= 0) rack[ember].ember = true;
  return rack;
}

export function createGame(seed) {
  const random = mulberry32(seed ?? (Date.now() % 2147483647));
  const game = {
    seed: seed ?? 0,
    random,
    screen: 'title',
    result: null,
    score: 0,
    quota: 0,
    strikes: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: GAME_SECONDS,
    rack: [],
    bag: [],
    current: [],
    message: '',
    messageTone: 'info',
    forged: [],
    bestWord: null,
    attempts: 0,
    hits: 0,
    meltsLeft: MAX_WILDCARDS,
    wildcards: 0,
    hintsUsed: 0,
    startedAt: 0,
    overReason: '',
  };
  game.bag = makeBag(random);
  game.rack = freshRack(game);
  return game;
}

export function startGame(game) {
  game.screen = 'play';
  game.result = null;
  game.score = 0;
  game.quota = 0;
  game.strikes = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.timeLeft = GAME_SECONDS;
  game.forged = [];
  game.bestWord = null;
  game.attempts = 0;
  game.hits = 0;
  game.meltsLeft = MAX_WILDCARDS;
  game.wildcards = 0;
  game.hintsUsed = 0;
  game.current = [];
  game.bag = makeBag(game.random);
  game.rack = freshRack(game);
  game.message = 'Forge your first word — type or tap the tiles.';
  game.messageTone = 'info';
  game.startedAt = Date.now();
  game.overReason = '';
}

function endGame(game, result, reason) {
  game.screen = 'over';
  game.result = result;
  game.overReason = reason;
  game.current = [];
  if (result === 'win') {
    game.message = 'FOUNDRY COMPLETE — every word forged!';
  } else {
    game.message = reason;
  }
}

// The letters the player has typed, as a plain word.
export function currentWord(game) {
  return game.current.map((pick) => pick.chosen).join('');
}

// Tiles of the rack the typed word is using, in typed order.
function currentTiles(game) {
  return game.current.map((pick) => game.rack[pick.tileIndex]);
}

// Type one letter: take the matching rack tile, or a wildcard to cover it.
export function typeLetter(game, letter) {
  if (game.screen !== 'play') return false;
  if (game.current.length >= RACK_SIZE) return false;
  const used = new Set(game.current.map((pick) => pick.tileIndex));
  let tileIndex = -1;
  let chosen = letter;
  for (let i = 0; i < game.rack.length; i += 1) {
    if (!used.has(i) && !game.rack[i].wild && game.rack[i].letter === letter) {
      tileIndex = i;
      break;
    }
  }
  if (tileIndex === -1) {
    for (let i = 0; i < game.rack.length; i += 1) {
      if (!used.has(i) && game.rack[i].wild) { tileIndex = i; break; }
    }
  }
  if (tileIndex === -1) return false;
  game.current.push({ tileIndex, chosen });
  return true;
}

// Tap a tile to add it to the word, or tap it again to take it back.
export function tapTile(game, tileIndex) {
  if (game.screen !== 'play') return false;
  const at = game.current.findIndex((pick) => pick.tileIndex === tileIndex);
  if (at >= 0) {
    game.current.splice(at, 1);
    return true;
  }
  const tile = game.rack[tileIndex];
  if (!tile || tile.wild || game.current.length >= RACK_SIZE) return false;
  // A wildcard star is spent by typing a letter on the keyboard — it stands
  // for whatever letter is typed. Tapping it alone spells nothing.
  game.current.push({ tileIndex, chosen: tile.letter });
  return true;
}

export function backspace(game) {
  if (game.screen !== 'play') return false;
  game.current.pop();
  return true;
}

export function clearCurrent(game) {
  if (game.screen !== 'play') return false;
  game.current = [];
  return true;
}

// Refill the rack slots a forged word used, drawing fresh letters.
// After a refill or a melt, a rack must always hide at least one word.
// A fresh seed rack always does (it is a book word, shuffled), so re-deal
// when the new rack hides nothing — the player is never stuck.
function ensurePlayable(game) {
  const letters = game.rack.map((tile) => tile.letter);
  if (!findWord(letters)) game.rack = freshRack(game);
}

function refillRack(game, usedIndexes) {
  const fresh = drawFromBag(game.bag, game.random, usedIndexes.length);
  const usedSet = new Set(usedIndexes);
  let next = 0;
  game.rack = game.rack.map((tile, i) => {
    if (!usedSet.has(i)) return tile;
    const letter = fresh[next];
    next += 1;
    return makeTile(letter, game.random, false);
  });
  // Keep exactly one ember tile glowing on the rack.
  if (!game.rack.some((tile) => tile.ember)) {
    const ember = pickEmberIndex(game.rack, game.random);
    if (ember >= 0) game.rack[ember].ember = true;
  }
  ensurePlayable(game);
}

function forgeValid(game, word, picks) {
  const tiles = picks.map((i) => game.rack[i]);
  // A wildcard tile covers its chosen letter but scores nothing itself.
  const scored = tiles.map((tile, k) => ({
    letter: tile.wild ? game.current[k].chosen : tile.letter,
    value: tile.wild ? 0 : tile.value * (tile.ember ? 2 : 1),
    wild: tile.wild,
  }));
  const points = scoreWord(scored, game.streak + 1);
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.score += points;
  game.quota += 1;
  game.hits += 1;
  game.forged.unshift({ word, points });
  if (game.forged.length > 8) game.forged.pop();
  if (!game.bestWord || points > game.bestWord.points) {
    game.bestWord = { word, points };
  }
  const emberUsed = tiles.some((tile) => tile.ember);
  const hotUsed = scored.some((tile) => tile.value >= 4);
  const emberNote = emberUsed ? ' Ember bonus!' : hotUsed ? ' Hot letter +5!' : '';
  const streakNote = game.streak >= 2 ? ` Streak x${game.streak}!` : '';
  game.message = `FORGED ${word} +${points}!${emberNote}${streakNote}`;
  game.messageTone = 'good';
  refillRack(game, picks);
  game.current = [];
  if (game.quota >= QUOTA) endGame(game, 'win', 'Quota complete');
}

function strike(game, message) {
  game.strikes += 1;
  game.streak = 0;
  game.message = message;
  game.messageTone = 'bad';
  game.current = [];
  if (game.strikes >= MAX_STRIKES) {
    endGame(game, 'lost', 'Three strikes — the foundry cools.');
  }
}

export function forge(game) {
  if (game.screen !== 'play') return false;
  const word = currentWord(game);
  game.attempts += 1;
  if (word.length < MIN_WORD) {
    strike(game, `"${word || '…'}" is too short — forge ${MIN_WORD} letters or more.`);
    return false;
  }
  const rackLetters = game.rack.map((tile) => tile.letter);
  const picks = matchRack(word, rackLetters);
  if (!picks) {
    strike(game, `"${word}" is not on the rack — those letters are not yours to forge.`);
    return false;
  }
  if (!isWord(word)) {
    strike(game, `"${word}" is not in the foundry book — try another word.`);
    return false;
  }
  forgeValid(game, word, picks);
  return true;
}

// Melt the three lowest-value plain tiles into one wildcard star.
export function melt(game) {
  if (game.screen !== 'play') return false;
  if (game.meltsLeft <= 0) {
    game.message = 'The crucible is empty — no melts left.';
    game.messageTone = 'bad';
    return false;
  }
  const plain = game.rack
    .map((tile, i) => ({ tile, i }))
    .filter(({ tile }) => !tile.wild)
    .sort((a, b) => a.tile.value - b.tile.value);
  if (plain.length < MELT_COST_TILES) {
    game.message = 'Not enough plain tiles to melt.';
    game.messageTone = 'bad';
    return false;
  }
  const meltSet = new Set(plain.slice(0, MELT_COST_TILES).map(({ i }) => i));
  const fresh = drawFromBag(game.bag, game.random, MELT_COST_TILES - 1);
  let next = 0;
  let starred = false;
  game.rack = game.rack.map((tile, i) => {
    if (!meltSet.has(i)) return tile;
    if (!starred) {
      starred = true;
      return makeTile('★', game.random, false);
    }
    const letter = fresh[next];
    next += 1;
    return makeTile(letter, game.random, false);
  });
  game.meltsLeft -= 1;
  game.wildcards += 1;
  game.current = [];
  ensurePlayable(game);
  game.message = 'MELTED 3 tiles into a ★ wildcard — it stands for any letter!';
  game.messageTone = 'good';
  return true;
}

// Peek at one word the rack can forge. Costs points, so it is a real choice.
export function hint(game) {
  if (game.screen !== 'play') return null;
  const rackLetters = game.rack.map((tile) => tile.letter);
  const word = findWord(rackLetters);
  if (!word) {
    game.message = 'No word hides in this rack — melt some tiles.';
    game.messageTone = 'bad';
    return null;
  }
  game.score = Math.max(0, game.score - HINT_COST);
  game.hintsUsed += 1;
  game.message = `HINT (-${HINT_COST} pts): the rack hides "${word}".`;
  game.messageTone = 'info';
  return word;
}

export function tick(game, seconds) {
  if (game.screen !== 'play') return;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  if (game.timeLeft <= 0) endGame(game, 'lost', 'Time ran out — the foundry cools.');
}

export function accuracy(game) {
  if (game.attempts === 0) return 100;
  return Math.round((game.hits / game.attempts) * 100);
}

export function timeText(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
}

export function seedWordList() {
  return SEED_WORDS.slice();
}

export function bookSize() {
  return WORDS.length;
}
