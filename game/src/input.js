// Input only: keyboard and mouse, turned into game actions. The canvas listens for clicks
// on tiles and on the SUBMIT / CLEAR buttons; the keyboard types letters, Enter submits,
// Backspace undoes a pick, Escape clears, and Space or Enter starts from the title screen.
import { toggleTile, typeLetter } from './board.js';
import { WELL } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_SUBMIT = 'submit';
export const ACTION_CLEAR = 'clear';
export const ACTION_BACKSPACE = 'backspace';
export const ACTION_PAUSE = 'pause';

/** Where the SUBMIT and CLEAR buttons live, in logical-field coordinates. Set by the renderer. */
export const BUTTONS = {
  submit: { x: 0, y: 0, width: 0, height: 0 },
  clear: { x: 0, y: 0, width: 0, height: 0 },
};

/** Convert a mouse event's client position into logical-field coordinates. */
function toField(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = 1280 / rect.width;
  const scaleY = 720 / rect.height;
  return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
}

function inside(point, box) {
  return point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;
}

/** Which tile, if any, sits under a logical-field point. Row 0 is the bottom of the well. */
export function tileAtPoint(point) {
  const span = WELL.tile + WELL.gap;
  const col = Math.floor((point.x - WELL.x) / span);
  const rowFromTop = Math.floor((point.y - WELL.y) / span);
  if (col < 0 || col >= WELL.cols || rowFromTop < 0 || rowFromTop >= WELL.rows) return null;
  const withinX = point.x - WELL.x - col * span;
  const withinY = point.y - WELL.y - rowFromTop * span;
  if (withinX > WELL.tile || withinY > WELL.tile) return null;
  return { col, row: WELL.rows - 1 - rowFromTop };
}

export function createInput(canvas, board, hooks) {
  function onClick(event) {
    const point = toField(canvas, event);
    if (inside(point, BUTTONS.submit)) { hooks.onAction(ACTION_SUBMIT); return; }
    if (inside(point, BUTTONS.clear)) { hooks.onAction(ACTION_CLEAR); return; }
    const hit = tileAtPoint(point);
    if (hit !== null) {
      toggleTile(board, hit.col, hit.row);
      hooks.onAction('pick');
    }
  }

  function onKey(event) {
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      hooks.onAction(ACTION_CONFIRM);
      event.preventDefault();
    } else if (key === 'Escape') {
      hooks.onAction(ACTION_CLEAR);
    } else if (key === 'Backspace') {
      hooks.onAction(ACTION_BACKSPACE);
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      typeLetter(board, key.toUpperCase());
      hooks.onAction('pick');
    } else if (key === 'p' || key === 'P') {
      hooks.onAction(ACTION_PAUSE);
    }
  }

  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  return {
    destroy() {
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    },
  };
}
