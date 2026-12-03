// The look of LETTER THIEF: every screen is plain DOM, rebuilt from the game state, so what
// the player sees is always exactly what the rules say. Big tiles, big letters, and the feedback
// colours do the talking: green is right, amber is right-but-moved, grey is not in the word.
import { MAX_GUESSES, ROUNDS, currentRound, rankTitle, tally, wordPoints } from './thief.js';

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function header(game) {
  const round = currentRound(game);
  const pct = Math.max(0, Math.min(100, (game.timeLeft / 60) * 100));
  const low = game.timeLeft <= 10 ? ' low' : '';
  return `<header class="topbar">
    <div class="brand">LETTER&nbsp;THIEF</div>
    <div class="round">ROUND ${game.roundIndex + 1} / ${ROUNDS}</div>
    <div class="score">SCORE <b>${game.score}</b></div>
    <div class="timer${low}"><div class="timer-fill" style="width:${pct}%"></div><span>${game.timeLeft}s</span></div>
  </header>`;
}

function slots(game) {
  const round = currentRound(game);
  return `<div class="slots" role="group" aria-label="Your guess">${game.placed.map((slot, i) => {
    const stolen = i === round.stolenIndex ? ' stolen-slot' : '';
    const letter = slot ? esc(slot.letter) : '';
    const mark = i === round.stolenIndex && !slot ? '<span class="slot-hint">?</span>' : '';
    return `<button class="slot${stolen}" data-action="slot" data-slot="${i}" aria-label="Slot ${i + 1}${slot ? `, ${slot.letter}` : ', empty'}">${letter}${mark}</button>`;
  }).join('')}</div>`;
}

function tiles(game) {
  const round = currentRound(game);
  return `<div class="tiles" role="group" aria-label="Letter tiles">${round.tiles.map((tile, i) => (
    `<button class="tile${tile.used ? ' used' : ''}" data-action="tile" data-tile="${i}" ${tile.used ? 'disabled' : ''}>${esc(tile.letter)}</button>`
  )).join('')}</div>`;
}

function history(game) {
  const round = currentRound(game);
  if (round.guesses.length === 0) return '<div class="history empty">No guesses yet — your tries will show here, coloured green, amber and grey.</div>';
  return `<div class="history">${round.guesses.map((g) => (
    `<div class="guess-row">${g.letters.split('').map((letter, i) => (
      `<span class="mini ${g.marks[i]}">${esc(letter)}</span>`
    )).join('')}</div>`
  )).join('')}</div>`;
}

function playScreen(game) {
  const round = currentRound(game);
  return `${header(game)}
  <main class="play">
    <p class="clue"><span class="clue-label">CLUE</span> ${esc(round.clue)}</p>
    <p class="twist-note">The thief stole one letter — its slot is marked <b>?</b>. That letter is not on any tile: type it from your keyboard.</p>
    ${slots(game)}
    ${tiles(game)}
    <div class="actions">
      <button class="btn primary" data-action="check">CHECK ✓</button>
      <button class="btn" data-action="clear">CLEAR</button>
      <button class="btn" data-action="howto">HOW TO PLAY</button>
    </div>
    ${history(game)}
    <p class="guesses-left">Guesses left: <b>${MAX_GUESSES - round.guesses.length}</b> &nbsp;·&nbsp; Time left: <b>${game.timeLeft}s</b></p>
    <p class="message">${esc(game.message)}</p>
  </main>`;
}

function stolenScreen(game) {
  const round = currentRound(game);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const tried = round.stolenTried;
  return `${playScreen(game)}
  <div class="overlay" role="dialog" aria-label="Catch the thief">
    <div class="panel">
      <h2>🕵️ Catch the thief!</h2>
      <p>The word was <b>${esc(round.word)}</b> — worth ${wordPoints(round.word)} points.</p>
      <p>One letter was stolen from it. Name the stolen letter and the thief is caught: <b>+50 points</b>.</p>
      ${tried ? `<p class="message">${esc(game.message)}</p>
      <button class="btn primary big" data-action="next">NEXT ROUND →</button>`
      : `<div class="alphabet">${alphabet.map((letter) => (
        `<button class="letter" data-action="stolen" data-letter="${letter}">${letter}</button>`
      )).join('')}</div>
      <p class="hint">Click a letter, or type it on your keyboard.</p>`}
    </div>
  </div>`;
}

function revealScreen(game) {
  const round = currentRound(game);
  return `${header(game)}
  <main class="reveal">
    <h2>The word was ${esc(round.word)}</h2>
    <p class="clue"><span class="clue-label">CLUE</span> ${esc(round.clue)}</p>
    <p>${esc(game.message)}</p>
    <p class="hint">The thief kept his letter this time — no bonus. Next round, watch the <b>?</b> slot.</p>
    <button class="btn primary big" data-action="next">NEXT ROUND →</button>
  </main>`;
}

function endScreen(game, best) {
  const t = tally(game);
  const title = rankTitle(game.score);
  return `<main class="end">
    <p class="case">CASE CLOSED</p>
    <h1>${esc(title)}</h1>
    <div class="final-score">${game.score}</div>
    <p class="stats">Words solved <b>${t.solved} / ${t.total}</b> &nbsp;·&nbsp; Thieves caught <b>${t.caught} / ${t.total}</b></p>
    <p class="best">Best score: <b>${Math.max(best, game.score)}</b></p>
    <p class="hint">Five words, five stolen letters. Play again — new words, new thief, new luck.</p>
    <button class="btn primary big" data-action="again">PLAY AGAIN ↻</button>
    <button class="btn" data-action="title">BACK TO TITLE</button>
  </main>`;
}

function titleScreen(game, best) {
  return `<main class="title">
    <p class="kicker">A WORD GAME WITH A THIEF IN IT</p>
    <h1>LETTER<br>THIEF</h1>
    <p class="tagline">Every word has a thief. He steals <b>one letter</b> from each word — and hides it.</p>
    <div class="howto">
      <h2>HOW TO PLAY</h2>
      <ol>
        <li><b>Spell the word.</b> Five rounds, one hidden word each (4–7 letters). Click the letter tiles — or type A–Z — to fill the slots, then press <b>CHECK</b>.</li>
        <li><b>Read the colours.</b> <span class="mini green">G</span> right letter, right place · <span class="mini amber">A</span> right letter, wrong place · <span class="mini grey">X</span> not in the word. A wrong guess costs 10 points; you get 5 guesses and 60 seconds a round.</li>
        <li><b>Catch the thief.</b> One slot is marked <b>?</b> — its letter was stolen and is on no tile, so type it from your keyboard. After you crack the word, name the stolen letter: right, and the thief is caught for <b>+50</b>.</li>
        <li><b>Score.</b> A word is worth 100 + 25 per letter, plus 2 points for every second left on the clock.</li>
      </ol>
      <p class="controls"><b>CONTROLS</b> — Mouse: click tiles and slots · Keyboard: A–Z to place a letter, Backspace to take one back, Enter to check.</p>
    </div>
    <button class="btn primary big" data-action="play">▶ &nbsp;PLAY</button>
    ${best > 0 ? `<p class="best">Best score: <b>${best}</b></p>` : '<p class="best">No case solved yet — your first game starts the record.</p>'}
  </main>`;
}

/** Paint the whole app from the game state. */
export function render(app, game, best) {
  if (game.screen === 'title') app.innerHTML = titleScreen(game, best);
  else if (game.screen === 'stolen') app.innerHTML = stolenScreen(game);
  else if (game.screen === 'reveal') app.innerHTML = revealScreen(game);
  else if (game.screen === 'end') app.innerHTML = endScreen(game, best);
  else app.innerHTML = playScreen(game);
}
