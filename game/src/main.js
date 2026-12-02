// Boot and the one loop: input is read every frame, the board advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=start|play|action|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP, WELL } from './config.js';
import { createRandom } from './random.js';
import { EVENT_BAD_WORD, EVENT_LEVEL, EVENT_OVER, EVENT_OVERFLOW, EVENT_SCORED, backspace, clearSelection, createBoard, seedBoard, stepBoard, submitWord } from './board.js';
import { ACTION_BACKSPACE, ACTION_CLEAR, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SUBMIT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const board = createBoard(createRandom(seed));
const renderer = createRenderer(canvas);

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

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, board);
  let painted = 0;
  function paint() {
    renderer.draw(board, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, board, { onAction });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    board.score = 0;
    board.chain = 0;
    board.lastLetter = '';
    board.lastWord = '';
    board.lastScore = 0;
    board.lastReason = '';
    board.lives = LIVES;
    board.level = 1;
    board.wordsPlayed = 0;
    board.over = false;
    board.dropFlash = 0;
    board.overflowCol = -1;
    board.overflowTimer = 0;
    board.columns = Array.from({ length: WELL.cols }, () => []);
    board.selected = [];
    board.current = '';
    board.dropTimer = 2.6;
    seedBoard(board);
    screen = SCREEN_PLAY;
    announce('LETTERFALL: spell a word from the tiles, then press Enter to submit it.');
  }

  function onAction(action) {
    if (screen === SCREEN_TITLE) {
      if (action === ACTION_CONFIRM || action === 'pick') startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (action === ACTION_CONFIRM) startGame();
      return;
    }
    if (action === ACTION_PAUSE) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (action === ACTION_CONFIRM) screen = SCREEN_PLAY;
      return;
    }
    if (action === ACTION_SUBMIT || action === ACTION_CONFIRM) {
      const events = submitWord(board);
      if (events & EVENT_SCORED) {
        sfx.scored();
        announce(`+${board.lastScore} for "${board.lastWord}". Chain ${board.chain}. Next word must start with ${board.lastLetter}.`);
        if (events & EVENT_LEVEL) { sfx.level(); announce(`Level ${board.level}! The letters fall faster now.`); }
      } else if (events & EVENT_BAD_WORD) {
        sfx.bad();
        announce(board.lastReason);
      }
    } else if (action === ACTION_CLEAR) {
      clearSelection(board);
    } else if (action === ACTION_BACKSPACE) {
      backspace(board);
    } else if (action === 'pick') {
      sfx.pick();
    }
  }

  window.addEventListener('keydown', (event) => {
    if (screen === SCREEN_OVER && (event.key === 'r' || event.key === 'R')) startGame();
  });

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = stepBoard(board, STEP);
        if (events & EVENT_OVERFLOW) sfx.overflow();
        if (events & EVENT_OVER) {
          screen = SCREEN_OVER;
          if (board.score > best) { best = board.score; saveBest(best); }
          announce(`Game over. Final score ${board.score}. Press R to play again.`);
        }
      }
    }
    renderer.draw(board, screen, best);
    requestAnimationFrame(frame);
  }

  seedBoard(board);
  renderer.draw(board, screen, best);
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
