// Boot and input for LETTER THIEF: the game is turn-based, so there is no loop — a timer ticks
// once a second while a round is in play, and every click or keypress redraws the screen.
//
// ?seed=N fixes the word draw, the stolen letters and the tile shuffles. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the game, and sets window.__shotReady
// once it has painted, so a screenshot knows the frame is done.
import { createRandom } from './random.js';
import { clearPlaced, createGame, currentRound, guessStolen, nextRound, placeLetter, placeTile, removeLast, removeSlot, startRound, submitGuess, tick } from './thief.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'letter-thief-best';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const app = document.getElementById('app');
const game = createGame(createRandom(seed));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();

function draw() {
  render(app, game, best);
  if (game.screen === 'end' && game.score > best) {
    best = game.score;
    saveBest(best);
  }
}

function updateTimer() {
  const bar = app.querySelector('.timer-fill');
  const label = app.querySelector('.timer span');
  if (bar) bar.style.width = `${Math.max(0, Math.min(100, (game.timeLeft / 60) * 100))}%`;
  if (label) label.textContent = `${game.timeLeft}s`;
}

function handleAction(action, target) {
  if (action === 'play') {
    startRound(game);
    draw();
  } else if (action === 'again') {
    const fresh = createGame(createRandom(Math.floor(Math.random() * 4294967296)));
    game.rounds = fresh.rounds;
    game.roundIndex = 0;
    game.score = 0;
    startRound(game);
    draw();
  } else if (action === 'title') {
    game.screen = 'title';
    draw();
  } else if (action === 'howto') {
    game.screen = 'title';
    draw();
  } else if (action === 'tile') {
    if (placeTile(game, Number(target.dataset.tile))) draw();
  } else if (action === 'slot') {
    if (removeSlot(game, Number(target.dataset.slot))) draw();
  } else if (action === 'check') {
    if (submitGuess(game)) draw();
  } else if (action === 'clear') {
    clearPlaced(game);
    draw();
  } else if (action === 'stolen') {
    if (guessStolen(game, target.dataset.letter)) draw();
  } else if (action === 'next') {
    nextRound(game);
    draw();
  }
}

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  handleAction(target.dataset.action, target);
});

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toUpperCase();
  if (game.screen === 'play') {
    if (/^[A-Z]$/.test(key)) {
      if (placeLetter(game, key)) draw();
    } else if (event.key === 'Backspace') {
      if (removeLast(game)) draw();
    } else if (event.key === 'Enter') {
      if (submitGuess(game)) draw();
    }
  } else if (game.screen === 'stolen' && /^[A-Z]$/.test(key)) {
    if (guessStolen(game, key)) draw();
  } else if (event.key === 'Enter' && (game.screen === 'reveal' || (game.screen === 'stolen' && currentRound(game).stolenTried))) {
    nextRound(game);
    draw();
  }
});

if (shot) {
  stageShot(shot, game);
  draw();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
  }));
} else {
  draw();
  window.setInterval(() => {
    if (game.screen !== 'play') return;
    const before = game.screen;
    tick(game);
    if (game.screen !== before) draw();
    else updateTimer();
  }, 1000);
}
