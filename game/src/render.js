// Every pixel of TANGGA KATA, drawn on one canvas: the night-teal room,
// the staircase of words, the typed tiles, the buttons, the feedback
// banner, and the title / pause / end screens. No images, no fonts from
// the network — everything is drawn in code.
import { FIELD, PALETTE, FONT, STEP_LENGTHS, TIME_LIMIT } from './config.js';
import { candidates, firstCandidate } from './validate.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Clickable buttons, fixed layout so main.js can hit-test them. */
export const BUTTONS = {
  submit: { x: 1020, y: 556, w: 160, h: 62, label: 'SUBMIT' },
  hint: { x: 880, y: 556, w: 120, h: 62, label: 'HINT −15' },
  start: { x: 440, y: 616, w: 400, h: 56, label: 'CLIMB  •  SPACE' },
  again: { x: 490, y: 556, w: 300, h: 56, label: 'CLIMB AGAIN  •  R' },
  sound: { x: 1130, y: 694, w: 102, h: 22, label: 'SOUND' },
};

const STEP_W = 176;
const STEP_H = 58;
const STEP_DX = 192;
const STEP_RISE = 56;
const STEP_BASE_Y = 420;

/** A real chain from the game's own dictionary, for the title screen. */
export function exampleChain() {
  const used = new Set(['cat']);
  const chain = ['CAT'];
  let last = 'cat';
  for (let length = 4; length <= 8; length += 1) {
    const next = firstCandidate(last[last.length - 1], length, used);
    if (next) {
      chain.push(next.toUpperCase());
      used.add(next);
      last = next;
    } else {
      const land = firstCandidate(last[last.length - 1], length - 1, used);
      if (!land) break;
      chain.push(`${land.toUpperCase()}~`);
      used.add(land);
      last = land;
    }
  }
  return chain;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBatik(ctx) {
  // A quiet batik diamond border along the top and bottom edges.
  ctx.save();
  ctx.fillStyle = 'rgba(127, 196, 184, 0.16)';
  const size = 14;
  for (let x = 7; x < FIELD.width; x += 28) {
    for (const y of [7, FIELD.height - 21]) {
      ctx.beginPath();
      ctx.moveTo(x + size / 2, y);
      ctx.lineTo(x + size, y + size / 2);
      ctx.lineTo(x + size / 2, y + size);
      ctx.lineTo(x, y + size / 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawHeader(ctx, state) {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.panel;
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('TANGGA KATA', 48, 46);
  ctx.fillStyle = PALETTE.tealLight;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('W O R D   S T A I R C A S E', 48, 66);

  // The rope: a timer bar in the middle.
  const ratio = Math.max(0, state.timeLeft / TIME_LIMIT);
  const barX = 490;
  const barW = 300;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('ROPE', barX - 12, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, barX, 30, barW, 18, 9);
  ctx.fill();
  ctx.fillStyle = ratio > 0.5 ? PALETTE.green : ratio > 0.25 ? PALETTE.amber : PALETTE.red;
  roundRect(ctx, barX, 30, Math.max(18, barW * ratio), 18, 9);
  ctx.fill();
  const seconds = Math.ceil(state.timeLeft);
  ctx.fillStyle = PALETTE.panel;
  ctx.font = `800 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, barX + barW + 12, 47);

  // Score, best and streak on the right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.panel;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(`SCORE ${state.score}`, 1232, 46);
  ctx.fillStyle = PALETTE.tealLight;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(`BEST ${state.best}   •   STREAK ×${state.streak}`, 1232, 66);
}

function stepPosition(index, steps) {
  let rise = 0;
  for (let i = 1; i <= index; i += 1) {
    if (!steps[i] || !steps[i].landing) rise += 1;
  }
  return {
    x: 56 + index * STEP_DX,
    y: STEP_BASE_Y - rise * STEP_RISE,
  };
}

function drawSteps(ctx, state, now) {
  const steps = state.steps;
  for (let i = 0; i < STEP_LENGTHS.length; i += 1) {
    const pos = stepPosition(i, steps);
    const done = steps[i];
    const isCurrent = i === steps.length && state.mode === MODE_PLAY;
    const label = `${STEP_LENGTHS[i]}`;
    // Connector from the previous step.
    if (i > 0) {
      const prev = stepPosition(i - 1, steps);
      ctx.strokeStyle = 'rgba(127, 196, 184, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(prev.x + STEP_W - 6, prev.y + 6);
      ctx.lineTo(pos.x + 10, pos.y + STEP_H - 4);
      ctx.stroke();
    }
    // The step tile.
    if (done) {
      ctx.fillStyle = done.landing ? PALETTE.amber : PALETTE.stepDone;
      roundRect(ctx, pos.x, pos.y, STEP_W, STEP_H, 12);
      ctx.fill();
      ctx.fillStyle = '#fffaf0';
      ctx.font = `800 ${done.word.length >= 7 ? 26 : 30}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(done.word, pos.x + STEP_W / 2, pos.y + 38);
      ctx.fillStyle = 'rgba(255,250,240,0.85)';
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`+${done.points}`, pos.x + STEP_W - 10, pos.y + 16);
      if (done.landing) {
        ctx.fillStyle = PALETTE.amberDeep;
        ctx.font = `800 12px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText('LANDING', pos.x + 10, pos.y + 16);
      }
    } else if (isCurrent) {
      const pulse = 0.55 + 0.45 * Math.sin(now / 280);
      ctx.fillStyle = 'rgba(232, 163, 61, 0.16)';
      roundRect(ctx, pos.x, pos.y, STEP_W, STEP_H, 12);
      ctx.fill();
      ctx.strokeStyle = `rgba(232, 163, 61, ${pulse})`;
      ctx.lineWidth = 3;
      roundRect(ctx, pos.x, pos.y, STEP_W, STEP_H, 12);
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      ctx.font = `800 30px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('?', pos.x + STEP_W / 2, pos.y + 38);
    } else {
      ctx.strokeStyle = 'rgba(127, 196, 184, 0.4)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      roundRect(ctx, pos.x, pos.y, STEP_W, STEP_H, 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(127, 196, 184, 0.75)';
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${label} LETTERS`, pos.x + STEP_W / 2, pos.y + 35);
    }
    // Step number under the tile.
    ctx.fillStyle = PALETTE.tealLight;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`STEP ${i + 1}`, pos.x + STEP_W / 2, pos.y + STEP_H + 18);
  }
}

function drawNextBanner(ctx, state) {
  if (state.mode !== MODE_PLAY || state.steps.length >= STEP_LENGTHS.length) return;
  const letter = state.steps[state.steps.length - 1].word.slice(-1);
  const need = STEP_LENGTHS[state.steps.length];
  const landing = state.steps.length > 0 && candidates(letter, need, state.used).length === 0;
  ctx.fillStyle = 'rgba(246, 234, 210, 0.08)';
  roundRect(ctx, 56, 500, 1168, 40, 10);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `800 25px ${FONT}`;
  ctx.fillText(
    landing
      ? `NEXT: ${need - 1} LETTERS FROM ${letter} — A LANDING (NO ${need}-LETTER WORD STARTS WITH ${letter})`
      : `NEXT WORD: ${need} LETTERS  •  STARTS WITH ${letter}`,
    640,
    528,
  );
}

function drawInputRow(ctx, state, now) {
  const need = state.mode === MODE_PLAY ? STEP_LENGTHS[state.steps.length] ?? 8 : 8;
  const typed = state.typed;
  const tileW = 52;
  const gap = 8;
  const total = need * (tileW + gap) - gap;
  let x = 80;
  for (let i = 0; i < need; i += 1) {
    const ch = typed[i] ?? '';
    const isCursor = i === typed.length && state.mode === MODE_PLAY;
    ctx.fillStyle = ch ? PALETTE.tile : 'rgba(255,250,240,0.10)';
    roundRect(ctx, x, 556, tileW, 62, 10);
    ctx.fill();
    if (isCursor && Math.floor(now / 450) % 2 === 0) {
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 3;
      roundRect(ctx, x, 556, tileW, 62, 10);
      ctx.stroke();
    } else {
      ctx.strokeStyle = PALETTE.tileEdge;
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, 556, tileW, 62, 10);
      ctx.stroke();
    }
    if (ch) {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '800 34px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(ch, x + tileW / 2, 600);
    }
    x += tileW + gap;
  }
  // Buttons.
  for (const key of ['hint', 'submit']) {
    const b = BUTTONS[key];
    const enabled = state.mode === MODE_PLAY;
    ctx.fillStyle = enabled ? (key === 'submit' ? PALETTE.green : PALETTE.amber) : 'rgba(255,255,255,0.12)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.fillStyle = enabled ? '#fffaf0' : 'rgba(255,255,255,0.45)';
    ctx.font = '800 20px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 39);
  }
  void total;
}

function drawFeedback(ctx, state) {
  const fb = state.feedback;
  const colors = {
    good: PALETTE.green,
    bad: PALETTE.red,
    hint: PALETTE.amber,
    info: PALETTE.teal,
  };
  ctx.fillStyle = colors[fb.kind] ?? PALETTE.teal;
  roundRect(ctx, 40, 636, 1200, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.font = '700 23px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(fb.text, 640, 667);
}

function drawFooter(ctx, muted) {
  ctx.fillStyle = PALETTE.tealLight;
  ctx.font = `600 16px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    'TWIST: every word starts with the last letter of the one before — and grows one letter longer.  •  Type • Enter submit • ? hint • Esc pause',
    48,
    708,
  );
  // The SOUND chip, clickable on every screen.
  const b = BUTTONS.sound;
  ctx.fillStyle = muted ? 'rgba(255,255,255,0.12)' : 'rgba(127, 196, 184, 0.25)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  ctx.fillStyle = muted ? 'rgba(255,255,255,0.5)' : PALETTE.tealLight;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(muted ? 'SOUND OFF' : 'SOUND ON', b.x + b.w / 2, b.y + 16);
}

function drawTitle(ctx, state, now) {
  ctx.fillStyle = 'rgba(10, 35, 32, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText('TANGGA KATA', 640, 132);
  ctx.fillStyle = PALETTE.panel;
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText('WORD STAIRCASE — climb words, one letter longer each time', 640, 172);

  // How-to-play panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 240, 200, 800, 268, 16);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('HOW TO PLAY', 272, 236);
  const rules = [
    ['1', 'The game gives you a 3-letter word. Climb 6 steps to the summit.'],
    ['2', 'Each next word must START with the last letter of the word below it.'],
    ['3', 'Each next word is ONE LETTER LONGER: 3 → 4 → 5 → 6 → 7 → 8.'],
    ['4', 'Rare letters (J Q X Z) pay more. Streaks pay more. Hints cost 15.'],
  ];
  ctx.font = `600 19px ${FONT}`;
  rules.forEach(([n, text], i) => {
    const y = 272 + i * 34;
    ctx.fillStyle = PALETTE.amberDeep;
    ctx.beginPath();
    ctx.arc(288, y - 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(n, 288, y - 1);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(text, 312, y);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('No longer word from that letter? A same-length word counts as a LANDING for half points.', 272, 424);
  ctx.fillText('You have 120 seconds on the rope. Type, press Enter, and climb!', 272, 448);

  // Example chain, from the game's own dictionary. Tiles grow with the
  // word, so an 8-letter word is never squeezed into a short tile.
  const chain = exampleChain();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealLight;
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText('ONE WAY UP:', 640, 500);
  const widths = chain.map((word) => 46 + word.replace('~', '').length * 13);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + (chain.length - 1) * 20;
  let x = 640 - totalWidth / 2;
  chain.forEach((word, i) => {
    const clean = word.replace('~', '');
    const w = widths[i];
    ctx.fillStyle = i === 0 ? PALETTE.amber : PALETTE.tile;
    roundRect(ctx, x, 516, w, 44, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `800 ${clean.length >= 7 ? 18 : 22}px ${FONT}`;
    ctx.fillText(clean, x + w / 2, 546);
    if (i < chain.length - 1) {
      ctx.fillStyle = PALETTE.amber;
      ctx.font = '800 22px ' + FONT;
      ctx.fillText('↗', x + w + 10, 548);
    }
    x += w + 20;
  });

  // Start button.
  const b = BUTTONS.start;
  const pulse = 0.7 + 0.3 * Math.sin(now / 300);
  ctx.fillStyle = `rgba(46, 158, 107, ${pulse})`;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.font = '800 22px ' + FONT;
  ctx.fillText(b.label, b.x + b.w / 2, b.y + 36);
  ctx.fillStyle = PALETTE.tealLight;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText(`BEST SCORE ${state.best}`, 640, 700);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 35, 32, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.panel;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('PAUSED', 640, 330);
  ctx.fillStyle = PALETTE.tealLight;
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText('Press Esc or click to keep climbing.', 640, 380);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 35, 32, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const panel = { x: 290, y: 96, w: 700, h: 500 };
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  if (state.summit) {
    ctx.fillStyle = PALETTE.amberDeep;
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('SUMMIT!', 640, 176);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('You climbed all six steps — the staircase is yours.', 640, 210);
  } else {
    ctx.fillStyle = PALETTE.redDeep;
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText("TIME'S UP", 640, 176);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText(`The rope ran out on step ${state.steps.length} of 6.`, 640, 210);
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(`${state.score}`, 640, 292);
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`POINTS   •   BEST ${state.best}`, 640, 322);
  // The words climbed, as a row of tiles.
  let x = 640 - ((state.steps.length * 104 - 16) / 2);
  state.steps.forEach((step) => {
    ctx.fillStyle = step.landing ? PALETTE.amber : PALETTE.stepDone;
    roundRect(ctx, x, 344, 88, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.font = `800 ${step.word.length >= 7 ? 16 : 19}px ${FONT}`;
    ctx.fillText(step.word, x + 44, 371);
    x += 104;
  });
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 19px ${FONT}`;
  const stats = state.summit
    ? `Summit bonus +${state.summitBonus}  •  Hints used ${state.hintsUsed}  •  Wrong guesses ${state.wrongCount}`
    : `Steps climbed ${state.steps.length} of 6  •  Hints used ${state.hintsUsed}  •  Wrong guesses ${state.wrongCount}`;
  ctx.fillText(stats, 640, 424);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText('Rare letters J Q X Z pay +8, K V pay +4. Streaks pay +5 a step.', 640, 452);
  const b = BUTTONS.again;
  ctx.fillStyle = PALETTE.green;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.font = '800 22px ' + FONT;
  ctx.fillText(b.label, b.x + b.w / 2, b.y + 36);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.backdrop);
  gradient.addColorStop(1, PALETTE.backdropDeep);

  return {
    draw(state, muted = false) {
      const now = performance.now();
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawBatik(ctx);
      drawHeader(ctx, state);
      if (state.mode === MODE_TITLE) {
        drawTitle(ctx, state, now);
        return;
      }
      drawSteps(ctx, state, now);
      drawNextBanner(ctx, state);
      drawInputRow(ctx, state, now);
      drawFeedback(ctx, state);
      drawFooter(ctx, muted);
      if (state.mode === MODE_PAUSED) drawPaused(ctx);
      if (state.mode === MODE_OVER) drawOver(ctx, state);
    },
  };
}

// Re-exported for main.js so it can name the screens it switches between.
export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_OVER = 'over';
