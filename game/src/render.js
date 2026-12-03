// render.js — draws the game state into the page. One function, render,
// syncs every number, tile and panel from the state, so the screenshots
// always show exactly what the player would see.

import { MAX_STRIKES, QUOTA, accuracy, currentWord, timeText } from './state.js';

const $ = (id) => document.getElementById(id);

function hearts(strikes) {
  let out = '';
  for (let i = 0; i < MAX_STRIKES; i += 1) {
    out += i < MAX_STRIKES - strikes
      ? '<span>♥</span>'
      : '<span class="lost-heart">♥</span>';
  }
  return out;
}

function renderHud(game) {
  $('score').textContent = String(game.score);
  $('quota').textContent = `${game.quota} / ${QUOTA}`;
  const timer = $('timer');
  timer.textContent = timeText(game.timeLeft);
  timer.classList.toggle('low', game.timeLeft <= 30 && game.screen === 'play');
  $('strikes').innerHTML = hearts(game.strikes);
  $('streak').textContent = game.streak >= 2 ? `${game.streak} in a row` : '—';
}

function renderCurrent(game) {
  const word = currentWord(game);
  const box = $('current');
  box.innerHTML = '';
  for (let i = 0; i < 7; i += 1) {
    const slot = document.createElement('div');
    if (i < game.current.length) {
      const pick = game.current[i];
      const tile = game.rack[pick.tileIndex];
      slot.className = 'current-slot' + (tile.wild ? ' wild' : '');
      slot.textContent = pick.chosen;
      if (tile.wild) {
        const mark = document.createElement('span');
        mark.className = 'wild-mark';
        mark.textContent = '★';
        slot.appendChild(mark);
      }
    } else {
      slot.className = 'current-slot empty';
    }
    box.appendChild(slot);
  }
  box.setAttribute('aria-label', word === '' ? 'word being forged' : `forging ${word}`);
}

function renderRack(game) {
  const used = new Set(game.current.map((pick) => pick.tileIndex));
  const rack = $('rack');
  rack.innerHTML = '';
  game.rack.forEach((tile, i) => {
    const el = document.createElement('div');
    el.className = 'tile'
      + (tile.ember ? ' ember' : '')
      + (tile.wild ? ' wild' : '')
      + (used.has(i) ? ' used' : '');
    el.dataset.index = String(i);
    const letter = document.createElement('span');
    letter.className = 'letter';
    letter.textContent = tile.letter;
    const value = document.createElement('span');
    value.className = 'value';
    value.textContent = tile.wild ? 'any letter' : `${tile.value} pt${tile.value === 1 ? '' : 's'}`;
    el.appendChild(letter);
    el.appendChild(value);
    rack.appendChild(el);
  });
}

function renderSide(game) {
  const list = $('forged');
  list.innerHTML = '';
  if (game.forged.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No words forged yet.';
    list.appendChild(li);
  } else {
    for (const entry of game.forged) {
      const li = document.createElement('li');
      const word = document.createElement('span');
      word.textContent = entry.word;
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = `+${entry.points}`;
      li.appendChild(word);
      li.appendChild(pts);
      list.appendChild(li);
    }
  }
  const best = $('best');
  best.innerHTML = '';
  if (game.bestWord) {
    best.appendChild(document.createTextNode('BEST WORD '));
    const bold = document.createElement('b');
    bold.textContent = `${game.bestWord.word} +${game.bestWord.points}`;
    best.appendChild(bold);
  } else {
    best.textContent = 'BEST WORD — none yet';
  }
}

function renderButtons(game) {
  const playing = game.screen === 'play';
  $('btn-forge').disabled = !playing || game.current.length === 0;
  $('btn-melt').disabled = !playing || game.meltsLeft <= 0;
  $('btn-melt').textContent = `MELT 3 → ★ (M) · ${game.meltsLeft} left`;
  $('btn-hint').disabled = !playing;
  $('btn-clear').disabled = !playing || game.current.length === 0;
}

function renderOver(game) {
  if (game.screen !== 'over') return;
  const won = game.result === 'win';
  $('over-kicker').textContent = won ? 'THE FOUNDRY IS COMPLETE' : 'THE FOUNDRY COOLS';
  $('over-title').textContent = won ? 'FOUNDRY COMPLETE!' : 'GAME OVER';
  $('over-reason').textContent = game.overReason;
  $('final-score').textContent = String(game.score);
  $('stat-words').textContent = `${game.quota} / ${QUOTA}`;
  $('stat-best').textContent = game.bestWord
    ? `${game.bestWord.word} +${game.bestWord.points}`
    : '—';
  $('stat-acc').textContent = `${accuracy(game)}%`;
  $('stat-streak').textContent = String(game.bestStreak);
}

export function render(game) {
  renderHud(game);
  const message = $('message');
  message.textContent = game.message;
  message.className = game.messageTone;
  renderCurrent(game);
  renderRack(game);
  renderSide(game);
  renderButtons(game);
  $('title-screen').classList.toggle('hidden', game.screen !== 'title');
  $('over-screen').classList.toggle('hidden', game.screen !== 'over');
  renderOver(game);
}
