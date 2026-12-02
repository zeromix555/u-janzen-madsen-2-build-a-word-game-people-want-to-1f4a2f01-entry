[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zeromix555/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zeromix555/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# LETTERFALL — words before they hit the floor

An entry for the [make.fun word-game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01): a small, complete, original word game that runs in desktop Chrome from static files, with no install and no network.

## The game

Letters rain into an 8-column well. Spell words from the tiles on the board — click tiles or type letters, then press Enter (or SUBMIT) — before any column fills past the danger line. A column that overflows bursts and costs a life; you have three.

**The twist — the chain:** after the first word, every word must *start with the last letter of the word before it*. Chains multiply your score, so you plan the ending letter, not just the word. Longer words and rare letters (Q, Z, J, X) pay more, and every 5 words the letters fall faster.

## Rules

- A word needs 3+ letters and must be in the word list.
- The word being built shows in the side panel with the letter the chain needs next.
- Scored words vanish; the letters above fall into the gaps.
- 3 lives. Game over when the last life is lost.

## Controls

- Mouse: click tiles to pick letters, click SUBMIT / CLEAR.
- Keyboard: type letters to pick them · Enter submit · Backspace undo a letter · Esc clear · P pause · R restart after game over.

## Play it

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no assets outside `game/`.

## Layout

- `game/index.html` + `game/src/` — the game (config, random, words, board, input, render, shots, audio, main).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — 4 real renders of the game (title, mid-play, mid-word, game over).
- `vendor/makefun-game.ts` — the dossier house's library, unchanged from the kit.
