// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The letter well: 8 columns, 9 rows. A tile is 58 px with a 6 px gap. */
export const WELL = {
  cols: 8,
  rows: 9,
  tile: 58,
  gap: 6,
  x: 64,
  y: 118,
};

/** A word needs at least this many letters to score. */
export const MIN_WORD = 3;

/** Lives: a column that overflows costs one. */
export const LIVES = 3;

/** Seconds between falling letters at level 1, and how much faster each level gets. */
export const DROP = { interval: 2.6, perLevel: 0.85, minInterval: 0.9 };

/** Scored words per level-up. */
export const LEVEL = { wordsPerLevel: 5, max: 12 };

/** Letter values, Scrabble-style. Rare letters pay more. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** How often each letter falls, roughly English frequency, so the well stays spellable. */
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIII' +
  'IIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTT' +
  'UUUVVWWXYYZ';

export const PALETTE = {
  backdrop: '#14101d',
  panel: '#1e1830',
  panelEdge: '#3a2f5c',
  board: '#171224',
  tile: '#2c2350',
  tileEdge: '#4a3d80',
  tileSelected: '#f2c94c',
  tileDanger: '#e5534b',
  tileFresh: '#7ee081',
  text: '#f2eefc',
  muted: '#9a90b8',
  accent: '#f2c94c',
  chain: '#7dd3fc',
  good: '#7ee081',
  bad: '#ff7a6e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterfall.best';
