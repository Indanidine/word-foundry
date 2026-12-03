// input.js — keyboard and mouse controls. Every control on the page is
// wired here; state.js decides what each one does, render.js shows it.

import {
  backspace, clearCurrent, forge, hint, melt, startGame, tapTile, typeLetter,
} from './state.js';

export function attachInput(game, onChange) {
  const refresh = () => onChange(game);

  document.getElementById('btn-start').addEventListener('click', () => {
    startGame(game);
    refresh();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    startGame(game);
    refresh();
  });
  document.getElementById('btn-forge').addEventListener('click', () => {
    forge(game);
    refresh();
  });
  document.getElementById('btn-melt').addEventListener('click', () => {
    melt(game);
    refresh();
  });
  document.getElementById('btn-hint').addEventListener('click', () => {
    hint(game);
    refresh();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    clearCurrent(game);
    refresh();
  });

  document.getElementById('rack').addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    tapTile(game, Number(tile.dataset.index));
    refresh();
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      startGame(game);
      refresh();
      return;
    }
    if (game.screen === 'over' && event.key === 'Enter') {
      event.preventDefault();
      startGame(game);
      refresh();
      return;
    }
    if (game.screen !== 'play') return;
    const key = event.key.toUpperCase();
    if (key.length === 1 && key >= 'A' && key <= 'Z') {
      typeLetter(game, key);
      refresh();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      forge(game);
      refresh();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      backspace(game);
      refresh();
    } else if (event.key === 'Escape') {
      clearCurrent(game);
      refresh();
    } else if (key === 'M') {
      melt(game);
      refresh();
    } else if (key === 'H') {
      hint(game);
      refresh();
    }
  });
}
