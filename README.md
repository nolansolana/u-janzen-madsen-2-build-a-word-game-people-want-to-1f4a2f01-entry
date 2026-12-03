# LETTER THIEF — a word game with a thief in it

One small, complete, original word game that runs in desktop Chrome from static files, with no
install and no network.

## The twist

Every word has a thief. He steals **one letter** from each word — and hides it. Unscramble the
letters you have, guess the word, then name the stolen letter to catch him.

## How to play

1. **Spell the word.** Five rounds, one hidden word each (4–7 letters, with a clue). Click the
   letter tiles — or type A–Z — to fill the slots, then press **CHECK**.
2. **Read the colours.** Green: right letter, right place. Amber: right letter, wrong place.
   Grey: not in the word. A wrong guess costs 10 points; you get 5 guesses and 60 seconds a
   round. Repeating a guess you already tried costs nothing — it just does not count.
3. **Catch the thief.** One slot is marked **?** — its letter was stolen and is on no tile, so
   type it from your keyboard. After you crack the word, name the stolen letter: right, and the
   thief is caught for **+50 points**.
4. **Score.** A word is worth 100 + 25 per letter, plus 2 points for every second left on the
   clock. The end screen gives you a rank, from "Rookie on the Trail" to "Master Detective".

**Controls** — Mouse: click tiles and slots · Keyboard: A–Z to place a letter, Backspace to take
one back, Enter to check.

## Play it locally

Serve `game/` with any static server and open `index.html`, for example:

```sh
node serve.ts        # if you copied the kit's starter serve.ts beside game/
```

`?seed=N` fixes the word draw, the stolen letters and the tile shuffles, so a game is
reproducible. `?shot=start|play|end&seed=N` stages one of the three screenshot scenes instead
of running the game.

## Files

- `game/index.html` — the page; `game/styles.css` — the look.
- `game/src/words.js` — the 40-word pool with clues.
- `game/src/random.js` — seeded random (mulberry32) and shuffles.
- `game/src/thief.js` — the rules: rounds, guesses, feedback, scoring, the thief.
- `game/src/render.js` — every screen as DOM, rebuilt from the game state.
- `game/src/shots.js` — the three screenshot scenes, played by a scripted player.
- `game/src/main.js` — boot, input, timer.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).
- `screenshots/` — 1-start, 2-play and 3-end, real renders of the game in a browser.

## Licence

MIT — see LICENSE.
