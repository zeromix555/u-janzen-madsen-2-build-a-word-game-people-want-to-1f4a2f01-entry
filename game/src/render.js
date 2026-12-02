// Drawing only: the board's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat rounded tiles and canvas text; the side panel carries the word being built,
// the chain, the last feedback and the how-to-play box, so the screenshots explain the game.
import { FIELD, FONT, LEVEL, LIVES, PALETTE, WELL } from './config.js';
import { dropInterval, requiredLetter } from './board.js';
import { BUTTONS } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { x: 620, y: 118, width: 596, height: 570 };
const TILE_RADIUS = 9;

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.arcTo(x + width, y, x + width, y + radius, radius);
  context.lineTo(x + width, y + height - radius);
  context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  context.lineTo(x + radius, y + height);
  context.arcTo(x, y + height, x, y + height - radius, radius);
  context.lineTo(x, y + radius);
  context.arcTo(x, y, x + radius, y, radius);
  context.closePath();
}

function text(context, value, x, y, size, color, align = 'left', bold = false) {
  context.fillStyle = color;
  context.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillText(value, x, y);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.scale = scale;
    view.x = (width - FIELD.width * scale) / 2;
    view.y = (height - FIELD.height * scale) / 2;
  }

  function tileXY(col, rowFromBottom) {
    const span = WELL.tile + WELL.gap;
    const rowFromTop = WELL.rows - 1 - rowFromBottom;
    return { x: WELL.x + col * span, y: WELL.y + rowFromTop * span };
  }

  function drawTile(board, col, row) {
    const column = board.columns[col];
    const tile = column[row];
    if (!tile) return;
    const { x, y } = tileXY(col, row);
    const selected = board.selected.some((entry) => entry.tile.id === tile.id);
    const danger = row >= WELL.rows - 2;
    context.save();
    if (selected) {
      context.shadowColor = PALETTE.tileSelected;
      context.shadowBlur = 14;
    }
    roundRect(context, x, y, WELL.tile, WELL.tile, TILE_RADIUS);
    if (tile.fresh > 0) {
      context.fillStyle = PALETTE.tileFresh;
      context.globalAlpha = 0.25 + 0.45 * tile.fresh;
    } else if (danger) {
      context.fillStyle = PALETTE.tileDanger;
      context.globalAlpha = 0.3;
    } else {
      context.fillStyle = PALETTE.tile;
      context.globalAlpha = 1;
    }
    context.fill();
    context.globalAlpha = 1;
    context.lineWidth = selected ? 3 : 1.5;
    context.strokeStyle = selected ? PALETTE.tileSelected : danger ? PALETTE.tileDanger : PALETTE.tileEdge;
    context.stroke();
    context.restore();
    text(context, tile.letter, x + WELL.tile / 2, y + 40, 30, PALETTE.text, 'center', true);
    text(context, String(tile.value), x + WELL.tile - 8, y + WELL.tile - 8, 12, PALETTE.muted, 'right');
  }

  function drawWell(board) {
    roundRect(context, WELL.x - 12, WELL.y - 12, WELL.cols * (WELL.tile + WELL.gap) - WELL.gap + 24, WELL.rows * (WELL.tile + WELL.gap) - WELL.gap + 24, 14);
    context.fillStyle = PALETTE.board;
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();
    // The overflow line: any tile reaching it puts the column one drop from a lost life.
    context.save();
    context.setLineDash([8, 6]);
    context.strokeStyle = PALETTE.tileDanger;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(WELL.x - 4, WELL.y - 4);
    context.lineTo(WELL.x + WELL.cols * (WELL.tile + WELL.gap) - WELL.gap + 4, WELL.y - 4);
    context.stroke();
    context.restore();
    text(context, 'DANGER LINE — a full column costs a life', WELL.x, WELL.y - 20, 13, PALETTE.bad, 'left');
    for (let col = 0; col < WELL.cols; col += 1) {
      for (let row = 0; row < board.columns[col].length; row += 1) drawTile(board, col, row);
    }
    if (board.overflowTimer > 0 && board.overflowCol >= 0) {
      const x = WELL.x + board.overflowCol * (WELL.tile + WELL.gap);
      context.fillStyle = PALETTE.tileDanger;
      context.globalAlpha = 0.25 + 0.25 * Math.sin(board.overflowTimer * 12);
      roundRect(context, x - 4, WELL.y - 4, WELL.tile + 8, WELL.rows * (WELL.tile + WELL.gap) - WELL.gap + 8, 10);
      context.fill();
      context.globalAlpha = 1;
    }
  }

  function drawTopBar(board, best) {
    text(context, 'LETTERFALL', 64, 52, 34, PALETTE.accent, 'left', true);
    text(context, 'words before they hit the floor', 268, 50, 16, PALETTE.muted, 'left');
    text(context, `SCORE ${board.score}`, 640, 52, 28, PALETTE.text, 'left', true);
    text(context, `BEST ${Math.max(best, board.score)}`, 860, 50, 18, PALETTE.muted, 'left');
    const hearts = '♥'.repeat(Math.max(0, board.lives)) + '♡'.repeat(Math.max(0, LIVES - board.lives));
    text(context, hearts, 1000, 50, 22, PALETTE.bad, 'left');
    text(context, `LEVEL ${board.level}`, 1140, 50, 18, PALETTE.text, 'left', true);
    // Next-drop timer: the thin bar under the title drains toward the next falling letter.
    const fraction = 1 - board.dropTimer / dropInterval(board);
    context.fillStyle = PALETTE.panel;
    roundRect(context, 64, 66, 1152, 6, 3);
    context.fill();
    context.fillStyle = PALETTE.chain;
    roundRect(context, 64, 66, Math.max(0, Math.min(1, fraction)) * 1152, 6, 3);
    context.fill();
  }

  function drawButton(box, label, enabled) {
    context.save();
    roundRect(context, box.x, box.y, box.width, box.height, 10);
    context.fillStyle = enabled ? PALETTE.accent : PALETTE.panel;
    context.fill();
    context.restore();
    text(context, label, box.x + box.width / 2, box.y + 37, 22, enabled ? '#14101d' : PALETTE.muted, 'center', true);
  }

  function drawPanel(board) {
    const { x, y, width, height } = PANEL;
    roundRect(context, x, y, width, height, 14);
    context.fillStyle = PALETTE.panel;
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();

    const need = requiredLetter(board);
    text(context, 'YOUR WORD', x + 24, y + 36, 15, PALETTE.muted, 'left', true);
    const shown = board.current === '' ? '—' : board.current;
    text(context, shown, x + 24, y + 92, 52, board.current === '' ? PALETTE.muted : PALETTE.text, 'left', true);
    if (need !== '') {
      const hint = `CHAIN x${board.chain} — next word must start with `;
      context.fillStyle = PALETTE.chain;
      context.font = `400 16px ${FONT}`;
      context.textAlign = 'left';
      context.textBaseline = 'alphabetic';
      context.fillText(hint, x + 24, y + 128);
      const hintWidth = context.measureText(hint).width;
      text(context, need, x + 24 + hintWidth, y + 128, 22, PALETTE.chain, 'left', true);
    } else {
      text(context, 'First word is free — any word starts the chain.', x + 24, y + 128, 16, PALETTE.chain, 'left');
    }

    BUTTONS.submit = { x: x + 24, y: y + 148, width: 220, height: 56 };
    BUTTONS.clear = { x: x + 260, y: y + 148, width: 130, height: 56 };
    drawButton(BUTTONS.submit, 'SUBMIT ⏎', board.current.length >= 3);
    drawButton(BUTTONS.clear, 'CLEAR', board.current.length > 0);

    if (board.lastWord !== '') {
      text(context, `+${board.lastScore}  "${board.lastWord}" — chain ${board.chain} long`, x + 24, y + 244, 19, PALETTE.good, 'left', true);
    } else if (board.lastReason !== '') {
      text(context, board.lastReason, x + 24, y + 244, 17, PALETTE.bad, 'left');
    } else {
      text(context, 'Spell a word from the tiles, then SUBMIT.', x + 24, y + 244, 17, PALETTE.muted, 'left');
    }
    text(context, `${board.wordsPlayed} words played · next level at ${(Math.floor(board.wordsPlayed / LEVEL.wordsPerLevel) + 1) * LEVEL.wordsPerLevel} words`, x + 24, y + 274, 15, PALETTE.muted, 'left');

    // The how-to box: rules, controls and the twist, on screen in every frame.
    const boxY = y + 300;
    context.fillStyle = PALETTE.board;
    roundRect(context, x + 24, boxY, width - 48, 246, 10);
    context.fill();
    text(context, 'HOW TO PLAY — THE TWIST', x + 44, boxY + 30, 16, PALETTE.accent, 'left', true);
    const lines = [
      '1. Click tiles (or type letters) to spell a word, 3+ letters.',
      '2. SUBMIT it: the tiles vanish and the letters above fall.',
      '3. THE CHAIN: every word after the first must START with',
      '    the last letter of the word before it. Chains multiply',
      '    your score — plan the ending letter, not just the word.',
      '4. Letters keep raining in. A column that fills past the',
      '    danger line bursts and costs a life. Three lives.',
      '5. Longer words and rare letters (Q, Z, J, X) pay more.',
      '',
      'Controls: mouse click tiles · type letters · Enter submit',
      'Backspace undo a letter · Esc clear · P pause',
    ];
    lines.forEach((line, index) => {
      text(context, line, x + 44, boxY + 58 + index * 20, 15, index === 2 || index === 3 ? PALETTE.chain : PALETTE.text, 'left');
    });
  }

  function drawOverlay(title, lines, prompt, promptColor) {
    context.fillStyle = 'rgba(10, 7, 18, 0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const width = 780;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    roundRect(context, x, y, width, height, 16);
    context.fillStyle = PALETTE.panel;
    context.fill();
    context.strokeStyle = PALETTE.accent;
    context.lineWidth = 2;
    context.stroke();
    text(context, title, FIELD.width / 2, y + 62, 40, PALETTE.accent, 'center', true);
    lines.forEach((line, index) => {
      text(context, line.text, FIELD.width / 2, y + 112 + index * 34, 19, line.color ?? PALETTE.text, 'center', line.bold ?? false);
    });
    text(context, prompt, FIELD.width / 2, y + height - 30, 18, promptColor, 'center', true);
  }

  function draw(state, screen, best) {
    resize();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawTopBar(state, best);
    drawWell(state);
    drawPanel(state);
    if (screen === SCREEN_TITLE) {
      drawOverlay('LETTERFALL', [
        { text: 'Letters rain into the well. Spell words from the tiles', color: PALETTE.text },
        { text: 'before any column fills past the danger line.', color: PALETTE.text },
        { text: 'THE TWIST: each word must start with the last letter', color: PALETTE.chain, bold: true },
        { text: 'of the word before it — chains multiply your score.', color: PALETTE.chain, bold: true },
        { text: 'Click tiles or type letters · Enter submits · 3 lives', color: PALETTE.muted },
      ], 'Click or press Enter to play', PALETTE.accent);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('PAUSED', [
        { text: 'The letters wait for you.', color: PALETTE.text },
      ], 'Press P or Enter to resume', PALETTE.accent);
    } else if (screen === SCREEN_OVER) {
      drawOverlay('GAME OVER', [
        { text: `Final score ${state.score} — best chain ${state.chain} words`, color: PALETTE.text, bold: true },
        { text: `${state.wordsPlayed} words played · reached level ${state.level}`, color: PALETTE.text },
        { text: `Best score ${Math.max(best, state.score)}`, color: PALETTE.muted },
      ], 'Press R to play again', PALETTE.accent);
    }
  }

  return { draw, resize };
}
