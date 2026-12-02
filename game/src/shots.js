// The screenshot scenes behind ?shot=start|play|action|end. Each one plays the real rules
// forward from a fresh board for a fixed number of steps, steered by a simple autopilot
// that finds a real word on the board and spells it, so every frame is what a short game
// really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, findWordOnBoard, seedBoard, stepBoard, submitWord, toggleTile } from './board.js';
import { WORDS } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_STEPS = 5 * 60;
const PLAY_STEPS = 42 * 60;
const END_STEPS = 600 * 60;

/** Spell `word` on the board by clicking its tiles, lowest tile first for each letter. */
function spellWord(board, word) {
  for (const letter of word) {
    let best = null;
    for (let col = 0; col < board.columns.length; col += 1) {
      const column = board.columns[col];
      for (let row = 0; row < column.length; row += 1) {
        const tile = column[row];
        if (tile.letter !== letter) continue;
        const taken = board.selected.some((entry) => entry.tile.id === tile.id);
        if (!taken && (best === null || row < best.row)) best = { col, row };
      }
    }
    if (best === null) return false;
    toggleTile(board, best.col, best.row);
  }
  return true;
}

/** One autopilot turn: find a word the board allows, spell it, submit it. */
function autopilotTurn(board) {
  const word = findWordOnBoard(board, WORDS, 8);
  if (word === null) return;
  if (spellWord(board, word)) submitWord(board);
}

/**
 * Set `board` to the named scene (start, play, action or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, board) {
  seedBoard(board);
  if (name !== 'play' && name !== 'action' && name !== 'end') {
    for (let index = 0; index < START_STEPS; index += 1) stepBoard(board, STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_STEPS : PLAY_STEPS;
  // The end scene's pilot plays well for a while, then stops submitting: the well fills
  // until a column overflows, so the frame shows a real game over with a real score.
  const recklessAfter = name === 'end' ? 30 * 60 : Infinity;
  let steps = 0;
  for (let index = 0; index < limit; index += 1) {
    steps += 1;
    const events = stepBoard(board, STEP);
    if (events & EVENT_OVER) break;
    if (steps < recklessAfter && steps % 90 === 0) autopilotTurn(board);
  }
  if (name === 'action') {
    // Leave a word half-spelled on the board: the player is mid-word, chain live.
    // Fall back to any word the board allows when the chain's letter is not on it.
    const word = findWordOnBoard(board, WORDS, 6) ?? findWordOnBoard(board, WORDS, 6, true);
    if (word !== null) {
      const letters = word.slice(0, Math.min(3, word.length - 1)).split('');
      for (const letter of letters) {
        let best = null;
        for (let col = 0; col < board.columns.length; col += 1) {
          const column = board.columns[col];
          for (let row = 0; row < column.length; row += 1) {
            const tile = column[row];
            if (tile.letter !== letter) continue;
            const taken = board.selected.some((entry) => entry.tile.id === tile.id);
            if (!taken && (best === null || row < best.row)) best = { col, row };
          }
        }
        if (best !== null) toggleTile(board, best.col, best.row);
      }
    }
  }
  const over = board.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: board.score };
}
