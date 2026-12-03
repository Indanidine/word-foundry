// main.js — boots Word Foundry. In normal play it wires the controls and
// runs the clock; with ?shot=start|play|forge|end it stages one frozen
// scene for a screenshot instead, so the cover shows real play.

import { createGame, tick } from './state.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '20261203');

const game = createGame(seed);

if (shot) {
  // A screenshot scene: the real rules, played forward to a fixed frame,
  // with the clock frozen so every run shows the same picture.
  stageShot(shot, game);
  render(game);
} else {
  attachInput(game, render);
  render(game);
  window.setInterval(() => {
    if (game.screen !== 'play') return;
    tick(game, 1);
    render(game);
  }, 1000);
}
