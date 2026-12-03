// The rules of LETTER THIEF, with no DOM in them: a game is five rounds, and in each round the
// thief steals one letter from the hidden word. The rest are shuffled into tiles; the player
// spells the word (the stolen letter has to come from the keyboard, since no tile holds it),
// then names the stolen letter to catch him. A round ends when the word is solved, the guesses
// run out, or the timer hits zero.
import { draw, shuffle } from './random.js';
import { WORDS } from './words.js';

export const ROUNDS = 5;
export const ROUND_SECONDS = 60;
export const MAX_GUESSES = 5;
export const WRONG_GUESS_PENALTY = 10;
export const STOLEN_BONUS = 50;

export function wordPoints(word) {
  return 100 + 25 * word.length;
}

/** Rank title for a finished game, from its final score. */
export function rankTitle(score) {
  if (score >= 900) return 'Master Detective';
  if (score >= 700) return 'Sharp Sleuth';
  if (score >= 500) return 'Clever Constable';
  if (score >= 300) return 'Rookie on the Trail';
  return 'The Thief Got Away…';
}

/** Feedback for one guess against the target, Wordle-style: green, amber or grey per letter. */
export function scoreGuess(target, guess) {
  const marks = new Array(target.length).fill('grey');
  const left = {};
  for (let i = 0; i < target.length; i += 1) {
    if (guess[i] === target[i]) marks[i] = 'green';
    else left[target[i]] = (left[target[i]] ?? 0) + 1;
  }
  for (let i = 0; i < target.length; i += 1) {
    if (marks[i] === 'green') continue;
    const letter = guess[i];
    if ((left[letter] ?? 0) > 0) {
      marks[i] = 'amber';
      left[letter] -= 1;
    }
  }
  return marks;
}

/** A fresh game: five words drawn from the pool, each with one letter stolen. */
export function createGame(rng) {
  const picked = draw(rng, WORDS, ROUNDS);
  const rounds = picked.map((entry) => {
    const letters = entry.word.split('');
    const stolenIndex = Math.floor(rng() * letters.length);
    const stolen = letters[stolenIndex];
    const kept = letters.filter((_, i) => i !== stolenIndex);
    return {
      word: entry.word,
      clue: entry.clue,
      stolen,
      stolenIndex,
      tiles: shuffle(rng, kept).map((letter) => ({ letter, used: false })),
      guesses: [],
      solved: false,
      caught: false,
      revealed: false,
      stolenTried: false,
    };
  });
  return {
    rounds,
    roundIndex: 0,
    score: 0,
    screen: 'title', // title | play | stolen | reveal | end
    message: '',
    timeLeft: ROUND_SECONDS,
    placed: [],
  };
}

export function currentRound(game) {
  return game.rounds[game.roundIndex];
}

/** Start (or restart) a round: empty slots, fresh timer, play screen. */
export function startRound(game) {
  const round = currentRound(game);
  game.placed = new Array(round.word.length).fill(null);
  game.timeLeft = ROUND_SECONDS;
  game.screen = 'play';
  game.message = 'Spell the word — one letter is missing from the tiles.';
}

/** The first empty slot, or -1 when the word is full. */
function firstEmpty(game) {
  return game.placed.findIndex((slot) => slot === null);
}

/** Put `letter` in the first empty slot, from a matching free tile when one exists. */
export function placeLetter(game, letter) {
  if (game.screen !== 'play') return false;
  const slot = firstEmpty(game);
  if (slot === -1) return false;
  const round = currentRound(game);
  const tileIndex = round.tiles.findIndex((t) => !t.used && t.letter === letter);
  if (tileIndex !== -1) round.tiles[tileIndex].used = true;
  game.placed[slot] = { letter, tile: tileIndex };
  return true;
}

/** Put the tile at `tileIndex` in the first empty slot. */
export function placeTile(game, tileIndex) {
  if (game.screen !== 'play') return false;
  const round = currentRound(game);
  const tile = round.tiles[tileIndex];
  if (!tile || tile.used) return false;
  return placeLetter(game, tile.letter);
}

/** Take the letter out of `slotIndex`, freeing its tile when it came from one. */
export function removeSlot(game, slotIndex) {
  if (game.screen !== 'play') return false;
  const slot = game.placed[slotIndex];
  if (!slot) return false;
  if (slot.tile !== -1) currentRound(game).tiles[slot.tile].used = false;
  game.placed[slotIndex] = null;
  return true;
}

/** Take out the last filled slot. */
export function removeLast(game) {
  for (let i = game.placed.length - 1; i >= 0; i -= 1) {
    if (game.placed[i] !== null) return removeSlot(game, i);
  }
  return false;
}

/** Clear every slot, freeing every tile. */
export function clearPlaced(game) {
  for (let i = 0; i < game.placed.length; i += 1) removeSlot(game, i);
}

/** Submit the letters in the slots as a guess. */
export function submitGuess(game) {
  if (game.screen !== 'play') return false;
  const round = currentRound(game);
  if (game.placed.some((slot) => slot === null)) {
    game.message = 'Fill every slot first — click tiles or type letters.';
    return false;
  }
  const guess = game.placed.map((slot) => slot.letter).join('');
  if (round.guesses.some((g) => g.letters === guess)) {
    game.message = `You already tried ${guess} — try a different word.`;
    return false;
  }
  const marks = scoreGuess(round.word, guess);
  round.guesses.push({ letters: guess, marks });
  clearPlaced(game);
  if (guess === round.word) {
    round.solved = true;
    const gained = wordPoints(round.word) + game.timeLeft * 2;
    game.score += gained;
    game.screen = 'stolen';
    game.message = `Word cracked! +${gained} points. Now — which letter did the thief steal?`;
    return true;
  }
  game.score = Math.max(0, game.score - WRONG_GUESS_PENALTY);
  if (round.guesses.length >= MAX_GUESSES) {
    round.revealed = true;
    game.screen = 'reveal';
    game.message = `Out of guesses — the word was ${round.word}.`;
    return true;
  }
  game.message = `Not it. −${WRONG_GUESS_PENALTY} points — ${MAX_GUESSES - round.guesses.length} ${MAX_GUESSES - round.guesses.length === 1 ? 'guess' : 'guesses'} left.`;
  return true;
}

/** Name the stolen letter. Right: the thief is caught (+50). Wrong: he slips away. */
export function guessStolen(game, letter) {
  if (game.screen !== 'stolen') return false;
  const round = currentRound(game);
  round.stolenTried = true;
  if (letter === round.stolen) {
    round.caught = true;
    game.score += STOLEN_BONUS;
    game.message = `THIEF CAUGHT! It was ${letter}. +${STOLEN_BONUS} points.`;
  } else {
    game.message = `The thief slipped away… it was ${round.stolen}, not ${letter}.`;
  }
  return true;
}

/** Move on: the next round, or the end screen after the last one. */
export function nextRound(game) {
  if (game.roundIndex + 1 >= game.rounds.length) {
    game.screen = 'end';
    return;
  }
  game.roundIndex += 1;
  startRound(game);
}

/** One second of the round timer. At zero the word is revealed for no points. */
export function tick(game) {
  if (game.screen !== 'play') return;
  game.timeLeft -= 1;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    const round = currentRound(game);
    round.revealed = true;
    game.screen = 'reveal';
    game.message = `Time up — the word was ${round.word}.`;
  }
}

/** How the game ended: words solved and thieves caught, for the end screen. */
export function tally(game) {
  return {
    solved: game.rounds.filter((r) => r.solved).length,
    caught: game.rounds.filter((r) => r.caught).length,
    total: game.rounds.length,
  };
}
