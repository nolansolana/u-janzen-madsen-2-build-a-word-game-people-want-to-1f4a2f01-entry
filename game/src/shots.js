// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh game, steered by a scripted player that types the true letters, so every frame is what
// a short game really looks like and the same seed always gives the same frame.
import { currentRound, guessStolen, nextRound, placeLetter, startRound, submitGuess } from './thief.js';

/** Type a whole word from the tiles and keyboard, then check it. */
function typeWord(game, word) {
  for (const letter of word) placeLetter(game, letter);
  submitGuess(game);
}

/** A wrong guess: the word with its first letter swapped for one that is not in it. */
function wrongGuess(game) {
  const round = currentRound(game);
  const swap = 'ZXQJKVW'.split('').find((letter) => !round.word.includes(letter));
  return swap + round.word.slice(1);
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw. The play scene solves round 1, catches its thief, then leaves round 2
 * mid-guess with one wrong try on the board; the end scene solves all five rounds.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    startRound(game);
    game.timeLeft = 48;
    typeWord(game, currentRound(game).word);
    guessStolen(game, currentRound(game).stolen);
    nextRound(game);
    game.timeLeft = 37;
    typeWord(game, wrongGuess(game));
    return 'play';
  }
  if (name === 'end') {
    startRound(game);
    for (let i = 0; i < 5; i += 1) {
      game.timeLeft = 41;
      typeWord(game, currentRound(game).word);
      guessStolen(game, currentRound(game).stolen);
      if (i < 4) nextRound(game);
    }
    game.screen = 'end';
    return 'end';
  }
  game.screen = 'title';
  return 'title';
}
