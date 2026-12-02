// The letter well: the whole game state. Columns hold tiles bottom-up; letters rain in
// from the top on a timer; the player spells words from the tiles on the board.
//
// The twist is the CHAIN: after the first word, every word must start with the last letter
// of the previous word. A chain of words multiplies the score, so a player plans ahead
// instead of grabbing the first word they see. A column that fills to the top costs a life.
import { DROP, LEVEL, LIVES, MIN_WORD, WELL } from './config.js';
import { drawLetter, isWord, letterValue } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_SCORED = 1;
export const EVENT_BAD_WORD = 2;
export const EVENT_OVERFLOW = 4;
export const EVENT_OVER = 8;
export const EVENT_LEVEL = 16;

let nextTileId = 1;

/** A fresh, empty board. */
export function createBoard(random) {
  return {
    random,
    columns: Array.from({ length: WELL.cols }, () => []),
    selected: [],
    current: '',
    chain: 0,
    lastLetter: '',
    lastWord: '',
    lastScore: 0,
    lastReason: '',
    score: 0,
    best: 0,
    lives: LIVES,
    level: 1,
    wordsPlayed: 0,
    dropTimer: DROP.interval,
    dropFlash: 0,
    overflowCol: -1,
    overflowTimer: 0,
    over: false,
    started: false,
  };
}

/** Fill the well with a starting scatter so the first word is findable. */
export function seedBoard(board) {
  for (let col = 0; col < WELL.cols; col += 1) {
    const height = 3 + Math.floor(board.random() * 2);
    for (let row = 0; row < height; row += 1) {
      board.columns[col].push(makeTile(board, drawLetter(board.random)));
    }
  }
  board.started = true;
}

function makeTile(board, letter) {
  return { id: nextTileId++, letter, value: letterValue(letter), fresh: 0.6 };
}

/** The letter the next word must start with, or '' when any letter is allowed. */
export function requiredLetter(board) {
  return board.chain > 0 ? board.lastLetter : '';
}

/** The drop interval right now (faster at higher levels). */
export function dropInterval(board) {
  return Math.max(DROP.minInterval, DROP.interval * Math.pow(DROP.perLevel, board.level - 1));
}

/** Advance the world by `dt` seconds. Returns an event bitmask. */
export function stepBoard(board, dt) {
  if (board.over || !board.started) return EVENT_NONE;
  let events = EVENT_NONE;
  for (const column of board.columns) {
    for (const tile of column) tile.fresh = Math.max(0, tile.fresh - dt);
  }
  if (board.dropFlash > 0) board.dropFlash = Math.max(0, board.dropFlash - dt);
  if (board.overflowTimer > 0) board.overflowTimer = Math.max(0, board.overflowTimer - dt);
  board.dropTimer -= dt;
  if (board.dropTimer <= 0) {
    board.dropTimer += dropInterval(board);
    events |= dropLetter(board);
  }
  return events;
}

/** Rain one letter into a random column. A full column overflows: lose a life. */
export function dropLetter(board) {
  const col = Math.floor(board.random() * WELL.cols);
  const column = board.columns[col];
  if (column.length >= WELL.rows) {
    board.lives -= 1;
    board.overflowCol = col;
    board.overflowTimer = 1.2;
    board.dropFlash = 0.4;
    // The column bursts: its top three tiles clear so play can continue.
    column.splice(-3, 3);
    clearSelection(board);
    board.lastReason = `Column ${col + 1} overflowed — a life lost`;
    if (board.lives <= 0) {
      board.over = true;
      return EVENT_OVERFLOW | EVENT_OVER;
    }
    return EVENT_OVERFLOW;
  }
  column.push(makeTile(board, drawLetter(board.random)));
  return EVENT_NONE;
}

/** The tile at (col, row-from-bottom), or null. */
export function tileAt(board, col, row) {
  const column = board.columns[col];
  if (!column || row < 0 || row >= column.length) return null;
  return column[row];
}

/** Is this tile already part of the word being built? */
export function isSelected(board, tile) {
  return board.selected.some((entry) => entry.tile.id === tile.id);
}

/** Click a tile: add its letter to the word, or remove it again if already picked. */
export function toggleTile(board, col, row) {
  const tile = tileAt(board, col, row);
  if (!tile || board.over) return;
  const index = board.selected.findIndex((entry) => entry.tile.id === tile.id);
  if (index >= 0) {
    board.selected.splice(index, 1);
  } else if (board.selected.length < 8) {
    board.selected.push({ col, row, tile });
  }
  board.current = board.selected.map((entry) => entry.tile.letter).join('');
}

/** Type a letter: pick the lowest free tile carrying it, if there is one. */
export function typeLetter(board, letter) {
  if (board.over) return;
  let best = null;
  for (let col = 0; col < WELL.cols; col += 1) {
    const column = board.columns[col];
    for (let row = 0; row < column.length; row += 1) {
      const tile = column[row];
      if (tile.letter === letter && !isSelected(board, tile)) {
        if (best === null || row < best.row) best = { col, row, tile };
      }
    }
  }
  if (best !== null && board.selected.length < 8) {
    board.selected.push(best);
    board.current = board.selected.map((entry) => entry.tile.letter).join('');
  }
}

/** Drop the last picked letter. */
export function backspace(board) {
  board.selected.pop();
  board.current = board.selected.map((entry) => entry.tile.letter).join('');
}

/** Clear the word being built. */
export function clearSelection(board) {
  board.selected = [];
  board.current = '';
}

/** Score one word: its letter values, plus a length bonus, times the chain multiplier. */
export function scoreWord(board, word) {
  const letters = word.split('').reduce((sum, letter) => sum + letterValue(letter), 0);
  const lengthBonus = Math.max(0, word.length - MIN_WORD) * 5;
  const chainMultiplier = 1 + 0.25 * Math.min(board.chain, 8);
  return Math.round((letters + lengthBonus) * chainMultiplier);
}

/**
 * Submit the word being built. A valid word scores, its tiles vanish, the letters above
 * fall, and the chain continues from its last letter. Anything else is rejected with a
 * reason the player can read and fix.
 */
export function submitWord(board) {
  const word = board.current;
  if (word.length < MIN_WORD) {
    board.lastReason = `"${word || '…'}" is too short — words need ${MIN_WORD}+ letters`;
    clearSelection(board);
    return EVENT_BAD_WORD;
  }
  const need = requiredLetter(board);
  if (need !== '' && word[0] !== need) {
    board.lastReason = `The chain needs a word starting with ${need}`;
    clearSelection(board);
    return EVENT_BAD_WORD;
  }
  if (!isWord(word)) {
    board.lastReason = `"${word}" is not in the word list — try another`;
    clearSelection(board);
    return EVENT_BAD_WORD;
  }
  const points = scoreWord(board, word);
  board.score += points;
  board.lastWord = word;
  board.lastScore = points;
  board.lastLetter = word[word.length - 1];
  board.chain += 1;
  board.wordsPlayed += 1;
  board.lastReason = '';
  // Remove the used tiles; the letters above fall into the gaps.
  const used = new Set(board.selected.map((entry) => entry.tile.id));
  for (let col = 0; col < WELL.cols; col += 1) {
    board.columns[col] = board.columns[col].filter((tile) => !used.has(tile.id));
  }
  clearSelection(board);
  let events = EVENT_SCORED;
  if (board.wordsPlayed % LEVEL.wordsPerLevel === 0 && board.level < LEVEL.max) {
    board.level += 1;
    events |= EVENT_LEVEL;
  }
  return events;
}

/** Every word the board currently allows (used by the screenshot autopilot). */
export function findWordOnBoard(board, words, maxLength, ignoreChain = false) {
  const counts = {};
  for (const column of board.columns) {
    for (const tile of column) counts[tile.letter] = (counts[tile.letter] ?? 0) + 1;
  }
  const need = ignoreChain ? '' : requiredLetter(board);
  const candidates = [...words].filter((word) => word.length >= MIN_WORD && word.length <= maxLength && (need === '' || word[0] === need));
  candidates.sort((a, b) => b.length - a.length);
  for (const word of candidates) {
    const used = {};
    let ok = true;
    for (const letter of word) {
      used[letter] = (used[letter] ?? 0) + 1;
      if (used[letter] > (counts[letter] ?? 0)) { ok = false; break; }
    }
    if (ok) return word;
  }
  return null;
}
