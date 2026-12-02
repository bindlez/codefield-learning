// Shared live execution scene.
//
// The scene is the visual counterpart to a canonical trace: source code on the
// left, the current values blooming on the right, and the run itself traced
// along the bottom. It is deliberately data-driven so Practice, LeetCode and
// the editor can all light the same canvas from the same steps.

import {buildSceneModel, sceneSummary} from './execution-scene-model.js';

const TAU = Math.PI * 2;
const COLORS = Object.freeze({
  bg: '#071118',
  ink: '#e9fff7',
  muted: '#8aa6a2',
  faint: '#526a70',
  mint: '#8bffda',
  violet: '#b7a7ff',
  gold: '#ffd28a',
  coral: '#ff8f9e',
  blue: '#8ccfff',
  line: '#263d43'
});

const TONE_COLORS = Object.freeze({
  mint: COLORS.mint,
  violet: COLORS.violet,
  gold: COLORS.gold,
  blue: COLORS.blue,
  coral: COLORS.coral,
  slate: '#a7bfc3'
});

let stylesheet = false;

function ensureStyles() {
  if (stylesheet || typeof document === 'undefined') return;
  stylesheet = true;
  if (document.querySelector('link[data-execution-scene], link[href$="execution-scene.css"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.executionScene = '';
  link.href = new URL('./execution-scene.css', import.meta.url).href;
  document.head.append(link);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function button(label, className, action) {
  const node = element('button', className, label);
  node.type = 'button';
  node.onclick = action;
  return node;
}

function roundedRect(context, x, y, width, height, radius = 8) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function fitText(context, text, maxWidth) {
  const value = String(text ?? '');
  if (context.measureText(value).width <= maxWidth) return value;
  let cut = value;
  while (cut.length > 1 && context.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
  return cut + '…';
}

function alpha(hex, opacity) {
  const match = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!match) return 'rgba(139, 255, 218, ' + opacity + ')';
  const [red, green, blue] = [0, 2, 4].map(offset => parseInt(match[1].slice(offset, offset + 2), 16));
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function hashAt(seed, index) {
  let value = (seed ^ Math.imul(index + 1, 374761393)) >>> 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function seedFor(text) {
  let hash = 2166136261;
  for (const character of String(text || 'scene')) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function drawBackdrop(context, width, height, time) {
  const wash = context.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, '#08131b');
  wash.addColorStop(0.5, COLORS.bg);
  wash.addColorStop(1, '#0a171d');
  context.fillStyle = wash;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalCompositeOperation = 'screen';
  const aurora = context.createRadialGradient(width * 0.74, height * 0.28, 0, width * 0.74, height * 0.28, Math.max(width, height) * 0.58);
  aurora.addColorStop(0, 'rgba(96, 170, 150, .13)');
  aurora.addColorStop(0.45, 'rgba(72, 104, 160, .05)');
  aurora.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.fillStyle = aurora;
  context.fillRect(0, 0, width, height);
  const violet = context.createRadialGradient(width * 0.18, height * 0.88, 0, width * 0.18, height * 0.88, width * 0.5);
  violet.addColorStop(0, 'rgba(127, 99, 178, .09)');
  violet.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.fillStyle = violet;
  context.fillRect(0, 0, width, height);
  context.restore();

  const step = 42;
  const offset = (time * 2.4) % step;
  context.save();
  context.strokeStyle = 'rgba(139, 255, 218, .055)';
  context.lineWidth = 1;
  context.beginPath();
  for (let x = -offset; x < width + step; x += step) {
    context.moveTo(x + 0.5, 0);
    context.lineTo(x + 0.5, height);
  }
  for (let y = -offset; y < height + step; y += step) {
    context.moveTo(0, y + 0.5);
    context.lineTo(width, y + 0.5);
  }
  context.stroke();
  context.restore();

  const seed = seedFor('execution-scene');
  context.save();
  for (let index = 0; index < 34; index++) {
    const x = (hashAt(seed, index) * width + time * (2 + hashAt(seed, index + 1) * 5)) % width;
    const y = (hashAt(seed, index + 2) * height + Math.sin(time * 0.32 + index) * 7 + height) % height;
    const radius = 0.4 + hashAt(seed, index + 3) * 1.35;
    context.fillStyle = alpha(index % 4 === 0 ? COLORS.violet : COLORS.mint, 0.08 + hashAt(seed, index + 4) * 0.22);
    context.beginPath();
    context.arc(x, y, radius, 0, TAU);
    context.fill();
  }
  context.restore();

  const sweep = ((time * 26) % (width + 180)) - 90;
  const band = context.createLinearGradient(sweep - 80, 0, sweep + 80, 0);
  band.addColorStop(0, 'rgba(139, 255, 218, 0)');
  band.addColorStop(0.5, 'rgba(139, 255, 218, .035)');
  band.addColorStop(1, 'rgba(139, 255, 218, 0)');
  context.fillStyle = band;
  context.fillRect(sweep - 80, 0, 160, height);

  const shade = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.24, width / 2, height / 2, Math.max(width, height) * 0.75);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, .36)');
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
}

function drawOrbit(context, centerX, centerY, radius, time, color = COLORS.mint) {
  radius = Math.max(1, radius);
  context.save();
  const glow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
  glow.addColorStop(0, alpha(color, .11));
  glow.addColorStop(0.55, alpha(color, .035));
  glow.addColorStop(1, alpha(color, 0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, TAU);
  context.fill();

  for (let index = 0; index < 3; index++) {
    const orbit = radius * (0.42 + index * 0.17);
    context.beginPath();
    context.ellipse(centerX, centerY, orbit, orbit * (0.56 + index * 0.07), time * 0.08 + index * 0.5, 0, TAU);
    context.strokeStyle = alpha(color, 0.12 - index * 0.025);
    context.lineWidth = 1;
    context.setLineDash(index === 0 ? [2, 7] : [1, 11]);
    context.stroke();
  }
  context.setLineDash([]);
  for (let index = 0; index < 5; index++) {
    const angle = time * (0.28 + index * 0.035) + index * 1.7;
    const x = centerX + Math.cos(angle) * radius * 0.56;
    const y = centerY + Math.sin(angle) * radius * 0.34;
    context.fillStyle = alpha(index % 2 ? COLORS.violet : color, .28);
    context.beginPath();
    context.arc(x, y, 1.4 + (index % 3) * 0.7, 0, TAU);
    context.fill();
  }
  const core = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, 14);
  core.addColorStop(0, alpha('#ffffff', .8));
  core.addColorStop(0.28, alpha(color, .46));
  core.addColorStop(1, alpha(color, 0));
  context.fillStyle = core;
  context.beginPath();
  context.arc(centerX, centerY, 14, 0, TAU);
  context.fill();
  context.restore();
}

function drawCodePane(context, model, box, time) {
  roundedRect(context, box.x, box.y, box.w, box.h, 10);
  context.fillStyle = 'rgba(6, 17, 22, .78)';
  context.fill();
  context.strokeStyle = alpha(COLORS.mint, .15);
  context.lineWidth = 1;
  context.stroke();

  context.save();
  context.font = '750 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.mint, .62);
  context.letterSpacing = '1.4px';
  context.fillText('SOURCE', box.x + 11, box.y + 16);
  context.letterSpacing = '0px';
  context.font = '500 8.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.muted, .78);
  const lineLabel = model.empty ? 'waiting' : 'line ' + model.activeLine + ' / ' + model.code.total;
  context.textAlign = 'right';
  context.fillText(lineLabel, box.x + box.w - 11, box.y + 16);
  context.textAlign = 'left';
  context.strokeStyle = alpha(COLORS.mint, .08);
  context.beginPath();
  context.moveTo(box.x + 10, box.y + 24.5);
  context.lineTo(box.x + box.w - 10, box.y + 24.5);
  context.stroke();

  const lineHeight = 16;
  const available = Math.max(2, Math.floor((box.h - 38) / lineHeight));
  let lines = model.code.lines;
  if (lines.length > available) {
    const activeIndex = Math.max(0, lines.findIndex(line => line.active));
    const from = Math.max(0, Math.min(lines.length - available, activeIndex - Math.floor(available / 2)));
    lines = lines.slice(from, from + available);
  }
  const active = lines.find(line => line.active);
  if (active) {
    const row = lines.indexOf(active);
    const activeY = box.y + 31 + row * lineHeight;
    const breathe = 0.055 + 0.025 * Math.sin(time * 2.6);
    context.fillStyle = alpha(COLORS.mint, breathe);
    roundedRect(context, box.x + 7, activeY - 2, box.w - 14, lineHeight - 1, 4);
    context.fill();
    context.fillStyle = alpha(COLORS.mint, .85);
    context.fillRect(box.x + 7, activeY - 1, 2, lineHeight - 3);
  }

  lines.forEach((line, index) => {
    const y = box.y + 31 + index * lineHeight;
    const lineNumberWidth = 24;
    context.font = '500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = line.active ? alpha(COLORS.mint, .92) : alpha(COLORS.faint, .82);
    context.fillText(String(line.number).padStart(2, '0'), box.x + 11, y + 8.5);
    context.font = '500 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = line.active ? COLORS.ink : alpha(COLORS.muted, .82);
    const text = fitText(context, line.text || ' ', box.w - lineNumberWidth - 26);
    context.fillText(text, box.x + 10 + lineNumberWidth, y + 8.5);
    if (line.visits) {
      context.fillStyle = line.active ? COLORS.mint : alpha(COLORS.violet, .5);
      context.beginPath();
      context.arc(box.x + box.w - 12, y + 6, 1.7, 0, TAU);
      context.fill();
    }
  });

  if (!model.code.lines.length) {
    context.font = '500 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.muted, .7);
    context.fillText('Source appears here after a run.', box.x + 11, box.y + 44);
  }
  context.restore();
}

function valueTone(value) {
  if (value.missing) return 'coral';
  if (value.changed) return 'mint';
  if (value.kind === 'string') return 'violet';
  if (value.kind === 'number') return 'gold';
  if (value.kind === 'array') return 'blue';
  return 'slate';
}

function drawIterationCell(context, text, x, y, width, height, color, active, pulse = 0) {
  roundedRect(context, x, y, width, height, 3.5);
  context.fillStyle = alpha(color, active ? .24 + pulse * .12 : .09);
  context.fill();
  context.strokeStyle = alpha(color, active ? .92 : .2);
  context.lineWidth = active ? 1.4 : 1;
  if (active) {
    context.shadowColor = color;
    context.shadowBlur = 9 + pulse * 6;
  }
  context.stroke();
  context.shadowBlur = 0;
  context.font = '700 ' + Math.max(7, Math.min(9, height - 5)) + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = active ? COLORS.ink : alpha(COLORS.ink, .82);
  context.textAlign = 'center';
  context.fillText(fitText(context, text === ' ' ? '·' : text, Math.max(3, width - 3)), x + width / 2, y + height / 2 + 2.6);
  context.textAlign = 'left';
}

function drawIterationBlock(context, iteration, box, time, output = '') {
  const parent = iteration.parent;
  const item = iteration.item;
  const parentColor = parent.kind === 'string' ? COLORS.violet : COLORS.blue;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  const active = new Set(iteration.activeIndexes || []);
  const parentText = parent.kind === 'array' ? parent.cells || [] : parent.kind === 'string' ? parent.characters || [] : [];
  const itemCells = item.kind === 'array' ? item.cells : item.kind === 'string' ? item.characters : null;
  const compact = box.h < 100;
  const subHeight = compact ? Math.max(32, Math.floor(box.h * 0.4)) : Math.min(48, Math.max(36, box.h * 0.34));
  const subY = box.y + box.h - subHeight - (compact ? 6 : 8);
  const headerY = box.y + (compact ? 11 : 13);
  const nameY = box.y + (compact ? 24 : 28);
  const parentTop = box.y + (compact ? 30 : 34);
  const subLabelY = subY + (compact ? 10 : 12);
  const subCellTop = subY + (compact ? 17 : 19);

  context.save();
  roundedRect(context, box.x, box.y, box.w, box.h, 9);
  context.fillStyle = 'rgba(8, 24, 28, .93)';
  context.fill();
  context.strokeStyle = alpha(COLORS.mint, .32);
  context.lineWidth = 1.15;
  context.stroke();

  context.font = '750 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.mint, .72);
  context.fillText('ITERATION', box.x + 10, headerY);
  context.textAlign = 'right';
  context.fillStyle = alpha(output ? COLORS.blue : parentColor, output ? .9 : .76);
  context.fillText(fitText(context, output ? 'OUT ' + output : parent.type, box.w - 70), box.x + box.w - 10, headerY);
  context.textAlign = 'left';

  const nameWidth = Math.max(24, box.w - 74);
  context.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = COLORS.ink;
  const name = fitText(context, parent.name, nameWidth * 0.46);
  context.fillText(name, box.x + 10, nameY);
  const nameRight = box.x + 10 + context.measureText(name).width + 7;
  context.font = '500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.ink, .62);
  context.fillText(fitText(context, parent.display, box.x + box.w - 12 - nameRight), nameRight, nameY);

  if (parentText.length) {
    const gap = 3;
    const height = Math.max(12, Math.min(compact ? 14 : 20, subY - parentTop - (compact ? 4 : 8)));
    const width = Math.max(7, Math.min(22, (box.w - 20 - (parentText.length - 1) * gap) / parentText.length));
    parentText.forEach((cell, index) => {
      drawIterationCell(context, cell, box.x + 10 + index * (width + gap), parentTop, width, height, parentColor, active.has(index), pulse);
    });
  }

  roundedRect(context, box.x + 8, subY, box.w - 16, subHeight, 6);
  context.fillStyle = 'rgba(28, 24, 13, .4)';
  context.fill();
  context.strokeStyle = alpha(COLORS.gold, .26);
  context.lineWidth = 1;
  context.stroke();

  context.font = '700 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.gold, .8);
  context.fillText(fitText(context, '↳ CURRENT · ' + item.name, box.w * .48), box.x + 15, subLabelY);
  context.textAlign = 'right';
  context.font = '500 8.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.ink, .66);
  const body = iteration.expression ? 'BODY ' + iteration.expression : valueTransition(item);
  context.fillText(fitText(context, body, box.w * .46), box.x + box.w - 15, subLabelY);
  context.textAlign = 'left';

  const cellTop = subCellTop;
  const cellHeight = Math.max(10, Math.min(17, subHeight - 24));
  if (itemCells?.length) {
    const gap = 3;
    const width = Math.max(7, Math.min(20, (box.w - 40 - (itemCells.length - 1) * gap) / itemCells.length));
    itemCells.forEach((cell, index) => {
      drawIterationCell(context, cell, box.x + 15 + index * (width + gap), cellTop, width, cellHeight, COLORS.gold, index === 0, 0);
    });
  } else if (item.display) {
    const width = Math.min(76, Math.max(20, context.measureText(item.display).width + 14));
    drawIterationCell(context, item.display, box.x + 15, cellTop, width, cellHeight, COLORS.gold, true, 0);
  }
  context.restore();
}

function drawValueCard(context, value, box, time) {
  const tone = valueTone(value);
  const color = TONE_COLORS[tone];
  const pulse = value.changed ? 0.5 + 0.5 * Math.sin(time * 4.2) : 0;
  const contentTop = box.y + Math.max(0, (box.h - 58) / 2);
  context.save();
  roundedRect(context, box.x, box.y, box.w, box.h, 8);
  context.fillStyle = 'rgba(8, 23, 27, .88)';
  context.fill();
  context.lineWidth = value.changed ? 1.25 : 1;
  context.strokeStyle = alpha(color, value.changed ? .58 + pulse * .2 : value.missing ? .2 : .18);
  context.stroke();
  if (value.changed) {
    context.shadowColor = color;
    context.shadowBlur = 10 + pulse * 8;
    context.stroke();
    context.shadowBlur = 0;
  }

  context.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = value.missing ? alpha(COLORS.coral, .55) : COLORS.ink;
  context.fillText(fitText(context, value.name, box.w - 62), box.x + 9, contentTop + 15);

  context.textAlign = 'right';
  context.font = '650 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(color, .8);
  context.fillText(fitText(context, value.missing ? 'gone' : value.type, 58), box.x + box.w - 9, contentTop + 15);
  context.textAlign = 'left';

  context.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = value.missing ? alpha(COLORS.coral, .58) : alpha(COLORS.ink, .83);
  context.fillText(fitText(context, valueTransition(value), box.w - 18), box.x + 9, contentTop + 31);

  const visualTop = contentTop + 39;
  const innerWidth = box.w - 18;
  if (value.kind === 'array' && value.cells.length) {
    const cellGap = 3;
    const cellSize = Math.max(8, Math.min(20, (innerWidth - (value.cells.length - 1) * cellGap) / value.cells.length));
    value.cells.forEach((cell, index) => {
      const x = box.x + 9 + index * (cellSize + cellGap);
      roundedRect(context, x, visualTop + 1, cellSize, 17, 3.5);
      context.fillStyle = alpha(COLORS.blue, index % 2 ? .09 : .15);
      context.fill();
      context.strokeStyle = alpha(COLORS.blue, .22);
      context.lineWidth = 1;
      context.stroke();
      context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      context.fillStyle = alpha(COLORS.ink, .9);
      context.textAlign = 'center';
      context.fillText(fitText(context, cell, cellSize - 3), x + cellSize / 2, visualTop + 12);
      context.textAlign = 'left';
    });
  } else if (value.kind === 'string' && value.characters.length) {
    const cellGap = 2;
    const cellSize = Math.max(8, Math.min(18, (innerWidth - (value.characters.length - 1) * cellGap) / value.characters.length));
    value.characters.forEach((character, index) => {
      const x = box.x + 9 + index * (cellSize + cellGap);
      roundedRect(context, x, visualTop + 2, cellSize, 15, 3);
      context.fillStyle = alpha(COLORS.violet, .1 + (index % 2) * .04);
      context.fill();
      context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      context.fillStyle = alpha(COLORS.ink, .88);
      context.textAlign = 'center';
      context.fillText(character === ' ' ? '·' : fitText(context, character, cellSize - 2), x + cellSize / 2, visualTop + 12);
      context.textAlign = 'left';
    });
  } else if (value.kind === 'number') {
    const width = innerWidth * value.magnitude;
    context.fillStyle = alpha(COLORS.gold, .12);
    roundedRect(context, box.x + 9, visualTop + 7, innerWidth, 5, 3);
    context.fill();
    if (width > 0) {
      context.fillStyle = alpha(COLORS.gold, .7);
      roundedRect(context, box.x + 9, visualTop + 7, Math.max(2, width), 5, 3);
      context.fill();
    }
  } else if (value.kind === 'boolean') {
    roundedRect(context, box.x + 9, visualTop + 3, 48, 16, 8);
    context.fillStyle = alpha(value.boolean ? COLORS.mint : COLORS.faint, .13);
    context.fill();
    context.strokeStyle = alpha(value.boolean ? COLORS.mint : COLORS.faint, .32);
    context.stroke();
    context.font = '650 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = value.boolean ? COLORS.mint : COLORS.muted;
    context.fillText(value.boolean ? 'TRUE' : 'FALSE', box.x + 16, visualTop + 14);
  } else if (value.kind === 'collection') {
    context.font = '600 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.muted, .7);
    context.fillText(value.label || 'collection', box.x + 9, visualTop + 12);
  }

  if (value.changed) {
    context.fillStyle = alpha(color, .85);
    context.beginPath();
    context.arc(box.x + box.w - 9, box.y + box.h - 8, 2.2 + pulse, 0, TAU);
    context.fill();
  }
  context.restore();
}

function valueTransition(value) {
  const display = String(value?.display ?? '');
  if (!value?.changed || !value.previous || value.previous === display) return display;
  return value.previous + ' → ' + display;
}

function drawCondition(context, condition, box, time, label = 'CONDITION') {
  const color = condition.truth ? COLORS.mint : COLORS.coral;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  context.save();
  roundedRect(context, box.x, box.y, box.w, box.h, 7);
  context.fillStyle = alpha(color, condition.truth ? .13 : .1);
  context.fill();
  context.strokeStyle = alpha(color, condition.truth ? .5 + pulse * .12 : .42);
  context.lineWidth = 1.1;
  context.stroke();

  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(color, .92);
  context.fillText(label, box.x + 9, box.y + 10);
  context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.ink, .86);
  context.fillText(fitText(context, condition.text, box.w - 65), box.x + 9, box.y + 22);

  const badgeWidth = 42;
  const badgeX = box.x + box.w - badgeWidth - 7;
  roundedRect(context, badgeX, box.y + 7, badgeWidth, 16, 8);
  context.fillStyle = alpha(color, condition.truth ? .22 : .16);
  context.fill();
  context.strokeStyle = alpha(color, .5);
  context.lineWidth = 1;
  context.stroke();
  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = color;
  context.textAlign = 'center';
  context.fillText(condition.truth ? 'TRUE' : 'FALSE', badgeX + badgeWidth / 2, box.y + 17);
  context.textAlign = 'left';
  context.restore();
}

function drawOutput(context, text, box) {
  context.save();
  roundedRect(context, box.x, box.y, box.w, box.h, 6);
  context.fillStyle = alpha(COLORS.blue, .09);
  context.fill();
  context.strokeStyle = alpha(COLORS.blue, .32);
  context.lineWidth = 1;
  context.stroke();
  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.blue, .9);
  context.fillText('OUTPUT', box.x + 9, box.y + box.h / 2 + 2.5);
  context.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.ink, .88);
  context.fillText(fitText(context, text, box.w - 52), box.x + 46, box.y + box.h / 2 + 3);
  context.restore();
}

function drawTrail(context, model, width, height, padding, time) {
  const y = height - padding - 13;
  const left = padding;
  const right = width - padding;
  context.save();
  context.strokeStyle = alpha(COLORS.mint, .1);
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(left, y + 0.5);
  context.lineTo(right, y + 0.5);
  context.stroke();
  if (!model.trail.length) {
    context.font = '650 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.faint, .62);
    context.fillText('NO RUN YET', left, y - 6);
    context.restore();
    return;
  }
  const span = Math.max(1, right - left);
  model.trail.forEach((point, index) => {
    const x = left + (model.trail.length === 1 ? span / 2 : span * index / (model.trail.length - 1));
    const color = TONE_COLORS[point.tone] || COLORS.muted;
    const active = point.active;
    if (point.changed) {
      context.fillStyle = alpha(color, .12);
      context.beginPath();
      context.arc(x, y, active ? 8 : 5, 0, TAU);
      context.fill();
    }
    context.beginPath();
    context.arc(x, y, active ? 3.2 : 1.7, 0, TAU);
    context.fillStyle = alpha(color, active ? .95 : .45);
    context.fill();
    if (active) {
      const ring = 5 + Math.sin(time * 3) * 1.2;
      context.beginPath();
      context.arc(x, y, ring, 0, TAU);
      context.strokeStyle = alpha(color, .55);
      context.lineWidth = 1;
      context.stroke();
    }
  });
  context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.muted, .62);
  context.textAlign = 'right';
  context.fillText('STEP ' + (model.index + 1) + ' / ' + model.total, right, y - 7);
  context.textAlign = 'left';
  context.restore();
}

function drawEmpty(context, model, width, height, time, padding) {
  const centerX = width * 0.68;
  const centerY = height * 0.46;
  drawOrbit(context, centerX, centerY, Math.min(width, height) * 0.27, time, COLORS.mint);
}

function drawScene(context, model, width, height, time, padding, full = false) {
  drawBackdrop(context, width, height, time);
  const compact = width < 560;
  const codeWidth = compact ? 0 : full
    ? Math.min(520, Math.max(300, width * 0.38))
    : Math.min(326, Math.max(190, width * 0.31));
  const paneTop = padding;
  const paneHeight = height - padding * 2 - 28;

  if (model.empty) {
    if (codeWidth) {
      drawCodePane(context, model, {x: padding, y: paneTop, w: codeWidth, h: paneHeight}, time);
    }
    drawEmpty(context, model, width, height, time, padding);
    return;
  }

  const valuesX = codeWidth ? padding + codeWidth + 14 : padding;
  const valuesWidth = width - valuesX - padding;
  const eventHeight = 30;
  const condition = model.condition || model.recentCondition;
  const conditionHeight = condition ? 30 : 0;
  const conditionGap = condition ? 6 : 0;
  const iteration = model.iteration;
  const output = model.output;
  const outputHeight = output && !iteration ? 25 : 0;
  const outputGap = outputHeight ? 6 : 0;
  const contentTop = paneTop + eventHeight + 8 + conditionHeight + conditionGap + outputHeight + outputGap;
  const contentHeight = paneHeight - eventHeight - 8 - conditionHeight - conditionGap - outputHeight - outputGap;
  const iterationHeight = iteration
    ? Math.min(full ? 138 : 118, Math.max(88, contentHeight * (model.variables.length <= 2 ? .62 : .5)))
    : 0;
  const iterationGap = iteration ? 8 : 0;
  const cardsTop = contentTop + (iteration ? iterationHeight + iterationGap : 0);
  const cardsHeight = contentHeight - (iteration ? iterationHeight + iterationGap : 0);
  const desiredColumns = valuesWidth >= (full ? 330 : 420) ? 2 : 1;
  const hiddenNames = iteration ? new Set([iteration.parent.name, iteration.item.name]) : null;
  const cardValues = hiddenNames ? model.variables.filter(value => !hiddenNames.has(value.name)) : model.variables;
  const columns = Math.min(desiredColumns, Math.max(1, cardValues.length || 1));
  const gap = 7;
  const rowCapacity = Math.max(0, Math.floor((cardsHeight + gap) / 65));
  const maxCards = Math.max(0, Math.min(full ? 8 : compact ? 4 : 6, rowCapacity * columns));
  const shown = cardValues.slice(0, maxCards);
  const rows = Math.max(1, Math.ceil(shown.length / columns));
  const cardHeight = Math.min(full ? 140 : 82, Math.max(58, (cardsHeight - gap * (rows - 1)) / rows));
  const columnWidth = (valuesWidth - gap * (columns - 1)) / columns;
  const cardWidth = columns === 1 && full ? Math.min(valuesWidth, 560) : columnWidth;
  const gridWidth = columns * cardWidth + gap * (columns - 1);
  const gridLeft = valuesX + Math.max(0, (valuesWidth - gridWidth) / 2);
  const gridHeight = rows * cardHeight + gap * (rows - 1);
  const gridTop = full ? cardsTop + Math.max(0, (cardsHeight - gridHeight) * 0.5) : cardsTop;
  const cards = shown.map((value, index) => ({
    value,
    x: gridLeft + (index % columns) * (cardWidth + gap),
    y: gridTop + Math.floor(index / columns) * (cardHeight + gap),
    w: cardWidth,
    h: cardHeight
  }));

  const coreX = valuesX + valuesWidth * 0.58;
  const coreY = paneTop + paneHeight * 0.48;
  drawOrbit(context, coreX, coreY, Math.min(valuesWidth, paneHeight) * 0.44, time, TONE_COLORS[model.tone] || COLORS.mint);
  const blockWidth = iteration ? (full ? Math.min(valuesWidth, 680) : valuesWidth) : 0;
  const blockX = valuesX + Math.max(0, (valuesWidth - blockWidth) / 2);

  if (codeWidth) {
    drawCodePane(context, model, {x: padding, y: paneTop, w: codeWidth, h: paneHeight}, time);
    const available = Math.max(2, Math.floor((paneHeight - 38) / 16));
    let activeRow = model.code.lines.findIndex(line => line.active);
    if (model.code.lines.length > available) {
      const from = Math.max(0, Math.min(model.code.lines.length - available, activeRow - Math.floor(available / 2)));
      activeRow -= from;
    }
    const activeY = paneTop + 31 + Math.max(0, activeRow) * 16 + 7;
    const targets = iteration
      ? [{x: blockX, y: contentTop + iterationHeight / 2, changed: true}]
      : [];
    targets.push(...cards.map(card => ({x: card.x, y: card.y + card.h / 2, changed: card.value.changed})));
    for (const target of targets) {
      context.save();
      context.beginPath();
      context.moveTo(padding + codeWidth, activeY);
      context.bezierCurveTo(padding + codeWidth + 24, activeY, target.x - 18, target.y, target.x, target.y);
      context.strokeStyle = alpha(TONE_COLORS[model.tone] || COLORS.mint, target.changed ? .2 : .065);
      context.lineWidth = 1;
      context.setLineDash([2, 9]);
      context.lineDashOffset = -time * 18;
      context.stroke();
      context.restore();
    }
  }

  roundedRect(context, valuesX, paneTop, valuesWidth, eventHeight, 8);
  context.fillStyle = 'rgba(7, 20, 24, .66)';
  context.fill();
  context.strokeStyle = alpha(COLORS.mint, .09);
  context.lineWidth = 1;
  context.stroke();
  const tone = TONE_COLORS[model.tone] || COLORS.mint;
  context.fillStyle = tone;
  context.beginPath();
  context.arc(valuesX + 11, paneTop + 15, 2.6 + Math.sin(time * 3) * 0.5, 0, TAU);
  context.fill();
  context.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = COLORS.ink;
  context.fillText((model.eventLabel || 'STEP').toUpperCase(), valuesX + 20, paneTop + 18);
  context.font = '500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.muted, .8);
  context.fillText('LINE ' + model.activeLine, valuesX + 98, paneTop + 18);
  if (valuesWidth > 260) {
    context.fillStyle = alpha(model.changed ? COLORS.mint : COLORS.muted, model.changed ? .8 : .58);
    context.textAlign = 'right';
    const more = cardValues.length > shown.length ? '+' + (cardValues.length - shown.length) + ' MORE' : '';
    const detail = [model.changed ? model.changed + ' CHANGED' : '', more].filter(Boolean).join(' · ');
    if (detail) context.fillText(detail, valuesX + valuesWidth - 10, paneTop + 18);
    context.textAlign = 'left';
  }

  if (condition) {
    drawCondition(context, condition, {x: valuesX, y: paneTop + eventHeight + 5, w: valuesWidth, h: conditionHeight}, time, model.condition ? 'CONDITION' : 'LAST CONDITION');
  }
  if (output && !iteration) {
    const outputY = paneTop + eventHeight + 5 + (condition ? conditionHeight + conditionGap : 0);
    drawOutput(context, output, {x: valuesX, y: outputY, w: valuesWidth, h: outputHeight});
  }

  if (iteration) {
    drawIterationBlock(context, iteration, {x: blockX, y: contentTop, w: blockWidth, h: iterationHeight}, time, output);
  } else if (!shown.length) {
    context.save();
    context.textAlign = 'center';
    context.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.muted, .7);
    context.fillText('No local values at this beat.', valuesX + valuesWidth / 2, cardsTop + cardsHeight / 2);
    context.restore();
  }
  for (const card of cards) drawValueCard(context, card.value, card, time);
  drawTrail(context, model, width, height, padding, time);
}

export function mountExecutionScene(host, options = {}) {
  if (!host) throw new Error('An execution scene needs a host element.');
  ensureStyles();
  const modal = Boolean(options.modal);
  const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  const listeners = new AbortController();
  const wrapper = modal ? element('div', 'xscene-overlay') : null;
  if (wrapper) {
    wrapper.hidden = true;
    document.body.append(wrapper);
  }

  const section = element('section', 'xscene' + (modal ? ' xscene--modal' : '') + (options.className ? ' ' + options.className : ''));
  section.setAttribute('aria-label', options.label || 'Live execution scene');
  const head = element('header', 'xscene-head');
  const heading = element('div', 'xscene-heading');
  heading.append(
    element('p', 'xscene-kicker', 'EXECUTION SCENE'),
    element('h3', 'xscene-title', options.title || 'The shape of this run'),
    element('p', 'xscene-subtitle', options.subtitle || 'Every value writes into the live picture.')
  );
  const stateChip = element('span', 'xscene-state', 'IDLE');
  stateChip.dataset.state = 'idle';
  heading.querySelector('.xscene-title').prepend(stateChip);
  const actions = element('div', 'xscene-actions');
  const expandButton = button('Expand', 'xscene-button xscene-expand', () => toggleExpanded());
  expandButton.hidden = modal;
  const closeButton = button('Close', 'xscene-button xscene-close', () => modal ? close() : collapse());
  closeButton.hidden = !modal;
  actions.append(expandButton, closeButton);
  head.append(heading, actions);

  const stage = element('div', 'xscene-stage');
  const canvas = document.createElement('canvas');
  canvas.className = 'xscene-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'No execution yet. Run the code to wake the scene.');
  const empty = element('div', 'xscene-empty');
  const emptyMark = element('span', 'xscene-empty-mark', '✦');
  const emptyTitle = element('strong', undefined, 'The scene is waiting.');
  const emptyCopy = element('p', undefined, 'Run the code, then step through what changed.');
  const traceButton = button(options.traceLabel || 'Trace a run', 'xscene-trace', () => {
    const action = options.onTrace || options.onRecord;
    if (action) action();
  });
  traceButton.hidden = !(options.onTrace || options.onRecord);
  empty.append(emptyMark, emptyTitle, emptyCopy, traceButton);
  const cornerTop = element('span', 'xscene-corner xscene-corner-top', 'LIVE / COMPOSITE');
  const cornerBottom = element('span', 'xscene-corner xscene-corner-bottom', '↳ values write straight into the scene');
  stage.append(canvas, empty, cornerTop, cornerBottom);

  const foot = element('footer', 'xscene-foot');
  const transport = element('div', 'xscene-transport');
  const previousButton = button('←', 'xscene-icon', () => setIndex(index - 1));
  previousButton.setAttribute('aria-label', 'Previous execution step');
  const playButton = button('▶', 'xscene-play', () => togglePlay());
  playButton.setAttribute('aria-label', 'Play execution');
  const nextButton = button('→', 'xscene-icon', () => setIndex(index + 1));
  nextButton.setAttribute('aria-label', 'Next execution step');
  transport.append(previousButton, playButton, nextButton);
  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = '0';
  range.value = '0';
  range.className = 'xscene-range';
  range.setAttribute('aria-label', 'Execution step');
  range.oninput = () => setIndex(Number(range.value));
  const meta = element('div', 'xscene-meta');
  const stepLabel = element('span', 'xscene-step', 'Step 0 / 0');
  const lineLabel = element('span', 'xscene-line', 'Waiting for a run');
  meta.append(stepLabel, lineLabel);
  foot.append(transport, range, meta);
  const live = element('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  section.append(head, stage, foot, live);
  (wrapper || host).append(section);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw the execution scene.');
  let steps = Array.isArray(options.steps) ? options.steps : [];
  let source = String(options.source || '');
  let index = 0;
  let model = buildSceneModel({source, steps, index});
  let pending = false;
  let pendingMessage = '';
  let emptyMessage = '';
  let playing = false;
  let playbackTimer = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = 0;
  let last = 0;
  let frame = 0;
  let expanded = false;
  let destroyed = false;
  let lastFocus = null;
  let observer = null;

  function chooseInitialIndex(list) {
    if (!list.length) return 0;
    let next = list.length - 1;
    while (next > 0 && list[next].event === 'end') next--;
    return next;
  }

  function syncUI() {
    const emptyState = model.empty;
    stateChip.textContent = emptyState ? (pending ? 'TRACING' : 'IDLE') : 'LIVE';
    stateChip.dataset.state = emptyState ? (pending ? 'pending' : 'idle') : 'live';
    section.dataset.state = emptyState ? (pending ? 'pending' : 'idle') : 'live';
    empty.hidden = !emptyState;
    if (emptyState) {
      emptyTitle.textContent = pending ? 'Tracing this run…' : 'The scene is waiting.';
      emptyCopy.textContent = pendingMessage || emptyMessage || 'Run the code, then step through what changed.';
    }
    traceButton.hidden = !(options.onTrace || options.onRecord);
    const max = Math.max(0, model.total - 1);
    range.max = String(max);
    range.value = String(model.index);
    range.disabled = emptyState;
    previousButton.disabled = emptyState || model.index <= 0;
    nextButton.disabled = emptyState || model.index >= max;
    playButton.disabled = emptyState;
    playButton.textContent = playing ? '❚❚' : '▶';
    playButton.setAttribute('aria-label', playing ? 'Pause execution' : 'Play execution');
    stepLabel.textContent = emptyState ? 'Step 0 / 0' : 'Step ' + (model.index + 1) + ' / ' + model.total;
    lineLabel.textContent = emptyState ? 'Waiting for a run' : 'Line ' + model.activeLine + ' · ' + model.eventLabel;
    const summary = pending ? pendingMessage || 'Tracing this run.' : sceneSummary(model);
    canvas.setAttribute('aria-label', summary);
    if (live.textContent !== summary) live.textContent = summary;
  }

  function measure() {
    if (destroyed) return;
    const box = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.round(box.width));
    const nextHeight = Math.max(1, Math.round(box.height));
    const nextDpr = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }

  function paint() {
    if (destroyed || width < 2 || height < 2) return;
    context.clearRect(0, 0, width, height);
    drawScene(context, model, width, height, time, Math.max(10, Math.min(18, width * 0.025)), expanded || modal);
  }

  function loop(now) {
    if (destroyed) return;
    if (!last) last = now;
    time += Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    paint();
    frame = requestAnimationFrame(loop);
  }

  function startAnimation() {
    if (reduceMotion || destroyed || frame) return;
    last = 0;
    frame = requestAnimationFrame(loop);
  }

  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  function rebuild() {
    model = buildSceneModel({source, steps, index});
    syncUI();
    measure();
    paint();
  }

  function notify() {
    if (typeof options.onSelect === 'function') options.onSelect(model.index, model.step);
  }

  function setIndex(next, silent = false) {
    const list = steps;
    if (!list.length) return;
    const target = Math.max(0, Math.min(list.length - 1, Math.floor(Number(next) || 0)));
    if (target === index && model.total === list.length) {
      syncUI();
      return;
    }
    index = target;
    rebuild();
    if (!silent) notify();
  }

  function syncIndex(next) {
    setIndex(next, true);
  }

  function setSteps(nextSteps, nextSource = source, nextIndex = null) {
    stopPlayback();
    steps = Array.isArray(nextSteps) ? nextSteps.filter(step => step && typeof step === 'object') : [];
    source = String(nextSource || '');
    pending = false;
    pendingMessage = '';
    emptyMessage = '';
    index = nextIndex === null || nextIndex === undefined ? chooseInitialIndex(steps) : Math.max(0, Math.min(Math.max(0, steps.length - 1), Math.floor(Number(nextIndex) || 0)));
    rebuild();
  }

  function setTrace(trace, {autoplay = false} = {}) {
    if (!trace || !Array.isArray(trace.steps) || !trace.steps.length) {
      clear('Run the code to wake the scene.');
      return;
    }
    setSteps(trace.steps, trace.source || source, null);
    if (autoplay) play({restart: true});
  }

  function clear(message = 'Run the code to wake the scene.', nextSource = source) {
    stopPlayback();
    steps = [];
    source = String(nextSource || '');
    index = 0;
    pending = false;
    pendingMessage = '';
    emptyMessage = message;
    model = buildSceneModel({source, steps: [], index: 0});
    syncUI();
    measure();
    paint();
  }

  function setPending(message = 'Tracing this run…', nextSource = source) {
    stopPlayback();
    steps = [];
    source = String(nextSource || '');
    index = 0;
    pending = true;
    pendingMessage = message;
    emptyMessage = '';
    model = buildSceneModel({source, steps: [], index: 0});
    syncUI();
    measure();
    paint();
  }

  function setEmptyMessage(message) {
    emptyMessage = message || '';
    if (model.empty && !pending) {
      emptyCopy.textContent = emptyMessage || 'Run the code, then step through what changed.';
    }
  }

  function play({restart = false} = {}) {
    if (!steps.length) return;
    if (playing) return;
    if (restart || index >= steps.length - 1) setIndex(0, true);
    playing = true;
    syncUI();
    clearInterval(playbackTimer);
    playbackTimer = setInterval(() => {
      if (!steps.length || index >= steps.length - 1) {
        stopPlayback();
        syncUI();
        return;
      }
      setIndex(index + 1);
    }, 760);
  }

  function togglePlay() {
    if (playing) {
      stopPlayback();
      syncUI();
      return;
    }
    play();
  }

  function stopPlayback() {
    playing = false;
    clearInterval(playbackTimer);
    playbackTimer = 0;
    syncUI();
  }

  function onKeydown(event) {
    if (event.key !== 'Escape') return;
    if (modal) close();
    else if (expanded) collapse();
  }

  function open() {
    if (!modal) return;
    lastFocus = document.activeElement;
    wrapper.hidden = false;
    document.body.classList.add('xscene-modal-open');
    document.addEventListener('keydown', onKeydown);
    measure();
    startAnimation();
    requestAnimationFrame(() => {
      measure();
      playButton.focus();
    });
  }

  function close() {
    if (!modal) return;
    wrapper.hidden = true;
    document.body.classList.remove('xscene-modal-open');
    stopAnimation();
    document.removeEventListener('keydown', onKeydown);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({preventScroll: true});
  }

  function expand() {
    if (modal || expanded) return;
    expanded = true;
    lastFocus = document.activeElement;
    section.classList.add('is-expanded');
    closeButton.hidden = true;
    expandButton.textContent = 'Shrink';
    document.body.classList.add('xscene-expanded');
    document.addEventListener('keydown', onKeydown);
    measure();
    requestAnimationFrame(() => {
      measure();
      closeButton.focus();
    });
  }

  function collapse() {
    if (!expanded) return;
    expanded = false;
    section.classList.remove('is-expanded');
    document.body.classList.remove('xscene-expanded');
    closeButton.hidden = true;
    expandButton.textContent = 'Expand';
    document.removeEventListener('keydown', onKeydown);
    measure();
    requestAnimationFrame(measure);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({preventScroll: true});
  }

  function toggleExpanded() {
    if (expanded) collapse();
    else expand();
  }

  function destroy() {
    destroyed = true;
    stopPlayback();
    stopAnimation();
    document.removeEventListener('keydown', onKeydown);
    document.body.classList.remove('xscene-expanded', 'xscene-modal-open');
    listeners.abort();
    observer?.disconnect();
    wrapper?.remove();
    if (!modal) section.remove();
  }

  section.addEventListener('keydown', event => {
    if (event.key === 'Escape') onKeydown(event);
  }, {signal: listeners.signal});

  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(measure);
    observer.observe(canvas);
  }
  globalThis.addEventListener?.('resize', measure, {signal: listeners.signal});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    measure();
    if (!modal || !wrapper.hidden) startAnimation();
  }, {signal: listeners.signal});

  index = chooseInitialIndex(steps);
  model = buildSceneModel({source, steps, index});
  if (!steps.length) emptyMessage = 'Run the code to wake the scene.';
  syncUI();
  measure();
  globalThis.requestAnimationFrame?.(() => { measure(); paint(); });
  if (!modal) startAnimation();

  return {
    element: section,
    open,
    close,
    expand,
    collapse,
    setSteps,
    setTrace,
    play,
    setIndex,
    syncIndex,
    setPending,
    clear,
    setEmptyMessage,
    refresh: rebuild,
    isOpen: () => modal && !wrapper.hidden,
    isExpanded: () => expanded,
    destroy
  };
}
