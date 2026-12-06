// All screen-space interface: fuel, clock, six discovery pips, the running survey log, scan
// and dock prompts, the station compass, discovery toast, launch card and end card.

import { END_CARD, FONT, HUD, PALETTE, RESTART_BUTTON, RUN, SHIP, VIEW, YIELD } from './config.js';

export const RESTART_RECT = RESTART_BUTTON;

function setFont(context, size, weight = '400', family = FONT.sans) {
  context.font = `${weight} ${size}px ${family}`;
}

function roundRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

/** Draw letter-spaced text and return its width. */
function spacedText(context, value, x, y, size, spacing, color, align = 'left', weight = '600', family = FONT.sans) {
  setFont(context, size, weight, family);
  context.fillStyle = color;
  const characters = [...value];
  let width = 0;
  for (const character of characters) width += context.measureText(character).width + spacing;
  width = Math.max(0, width - spacing);
  let cursor = x;
  if (align === 'center') cursor -= width / 2;
  else if (align === 'right') cursor -= width;
  for (const character of characters) {
    context.fillText(character, cursor, y);
    cursor += context.measureText(character).width + spacing;
  }
  return width;
}

function wrapLines(context, text, maxWidth, size, weight = '400', family = FONT.sans) {
  setFont(context, size, weight, family);
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line === '' ? word : `${line} ${word}`;
    if (context.measureText(candidate).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

function drawFuel(context, state) {
  const ship = state.ship;
  const ratio = Math.max(0, Math.min(1, ship.fuel / SHIP.fuelCapacity));
  const warning = ratio < 0.2;
  const pulse = 0.68 + 0.32 * Math.sin(state.elapsed * 9);
  const x = 30;
  const y = 28;
  const width = 322;
  const height = 88;

  context.save();
  roundRect(context, x, y, width, height, 4);
  context.fillStyle = 'rgba(4, 9, 19, 0.78)';
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.18)';
  context.lineWidth = 1;
  context.stroke();

  spacedText(context, 'SURVEY SHIP  KESTREL-7', x + 16, y + 20, 8, 1.9, PALETTE.faint, 'left', '600');
  spacedText(context, 'FUEL', x + 16, y + 42, 9, 2.1, warning ? PALETTE.red : PALETTE.muted, 'left', '700');
  const percent = Math.round(ratio * 100);
  setFont(context, 13, '700', FONT.mono);
  context.fillStyle = warning ? PALETTE.red : PALETTE.ink;
  context.textAlign = 'right';
  context.fillText(`${percent}%`, x + width - 16, y + 43);
  context.textAlign = 'left';

  const barX = x + 16;
  const barY = y + 54;
  const barWidth = width - 32;
  const barHeight = 13;
  context.fillStyle = 'rgba(255, 255, 255, 0.07)';
  context.fillRect(barX, barY, barWidth, barHeight);
  const gradient = context.createLinearGradient(barX, 0, barX + barWidth, 0);
  if (warning) {
    gradient.addColorStop(0, '#ff393f');
    gradient.addColorStop(1, '#ff7860');
  } else {
    gradient.addColorStop(0, '#c47d2e');
    gradient.addColorStop(0.58, PALETTE.amber);
    gradient.addColorStop(1, PALETTE.amberBright);
  }
  context.globalAlpha = warning ? pulse : 1;
  context.fillStyle = gradient;
  context.fillRect(barX, barY, barWidth * ratio, barHeight);
  context.globalAlpha = 1;
  context.strokeStyle = warning ? 'rgba(255, 90, 98, 0.55)' : 'rgba(255, 180, 84, 0.34)';
  context.strokeRect(barX + 0.5, barY + 0.5, barWidth - 1, barHeight - 1);
  for (let tick = 1; tick < 5; tick += 1) {
    context.fillStyle = 'rgba(3, 8, 17, 0.52)';
    context.fillRect(barX + (barWidth / 5) * tick, barY, 1, barHeight);
  }
  if (warning) {
    spacedText(context, 'LOW FUEL · CACHE SEEK ADVISED', x + 16, y + 79, 7, 1.35, PALETTE.red, 'left', '700');
  } else {
    spacedText(context, ship.boosting ? 'BOOST BURN ACTIVE' : 'THRUST CAP NOMINAL', x + 16, y + 79, 7, 1.35, PALETTE.faint, 'left', '600');
  }
  context.restore();
}

function drawClockAndPips(context, state, now) {
  const timeCritical = state.timeLeft <= 30;
  const pulse = 0.72 + 0.28 * Math.sin(now * 7);
  const center = VIEW.width / 2;
  context.save();
  context.textAlign = 'center';
  spacedText(context, 'FUEL CLOCK', center, 35, 8, 2.4, PALETTE.faint, 'center', '700');
  setFont(context, 33, '700', FONT.mono);
  context.fillStyle = timeCritical ? PALETTE.red : PALETTE.ink;
  context.globalAlpha = timeCritical ? pulse : 1;
  context.fillText(formatClock(state.timeLeft), center, 68);
  context.globalAlpha = 1;

  const totalWidth = 232;
  const startX = center - totalWidth / 2;
  spacedText(context, 'DISCOVERIES', startX, 96, 7.5, 1.7, PALETTE.faint, 'left', '700');
  setFont(context, 10, '700', FONT.mono);
  context.textAlign = 'right';
  context.fillStyle = state.discoveryCount >= RUN.discoveriesToDock ? PALETTE.amberBright : PALETTE.muted;
  context.fillText(`${state.discoveryCount} / ${RUN.discoveriesToDock}`, startX + totalWidth, 97);
  context.textAlign = 'left';

  const pipStart = startX;
  const pipY = 112;
  for (let index = 0; index < RUN.discoveriesToDock; index += 1) {
    const x = pipStart + index * 38;
    const filled = index < state.discoveryCount;
    context.save();
    context.translate(x + 7, pipY);
    context.rotate(Math.PI / 4);
    if (filled) {
      context.fillStyle = PALETTE.amber;
      context.shadowColor = PALETTE.amber;
      context.shadowBlur = 7;
      context.fillRect(-4, -4, 8, 8);
    } else {
      context.strokeStyle = 'rgba(132, 146, 173, 0.55)';
      context.lineWidth = 1;
      context.strokeRect(-4, -4, 8, 8);
    }
    context.restore();
  }
  context.restore();
}

function entryHeight(context, entry) {
  const lines = wrapLines(context, entry.lore, 258, 9.2, '400');
  return 20 + lines.length * 11.5 + 10;
}

function drawLog(context, state) {
  const x = HUD.logX;
  const y = HUD.logY;
  const width = HUD.logWidth;
  const height = HUD.logHeight;

  context.save();
  roundRect(context, x, y, width, height, 5);
  context.fillStyle = PALETTE.panel;
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.20)';
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = PALETTE.amber;
  context.fillRect(x, y + 13, 3, 21);
  spacedText(context, 'SURVEY LOG', x + 18, y + 28, 10, 2.3, PALETTE.ink, 'left', '700');
  spacedText(context, 'OUTER FIELD', x + width - 16, y + 27, 7, 1.6, PALETTE.faint, 'right', '700');
  context.strokeStyle = 'rgba(255, 180, 84, 0.14)';
  context.beginPath();
  context.moveTo(x + 16, y + 42);
  context.lineTo(x + width - 16, y + 42);
  context.stroke();

  let cursorY = y + 56;
  for (const entry of state.log) {
    const entryH = entryHeight(context, entry);
    if (cursorY + entryH > y + height - 74) break;
    const isSystem = entry.kind !== 'discovery';
    context.fillStyle = isSystem ? PALETTE.faint : PALETTE.amber;
    context.fillRect(x + 16, cursorY + 3, 2, 10);
    spacedText(context, entry.name, x + 25, cursorY + 8, 9, 1.35, isSystem ? PALETTE.muted : PALETTE.amberBright, 'left', '700');
    setFont(context, 6.6, '700', FONT.sans);
    context.fillStyle = isSystem ? PALETTE.faint : PALETTE.amber;
    context.textAlign = 'right';
    context.fillText(entry.effectText, x + width - 15, cursorY + 8);
    context.textAlign = 'left';
    const lines = wrapLines(context, entry.lore, width - 42, 9.2, '400');
    setFont(context, 9.2, '400', FONT.sans);
    context.fillStyle = isSystem ? '#75829b' : '#aab6ca';
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      context.fillText(lines[lineIndex], x + 25, cursorY + 23 + lineIndex * 11.5);
    }
    cursorY += entryH;
  }

  const footerY = y + height - 58;
  context.strokeStyle = 'rgba(255, 180, 84, 0.14)';
  context.beginPath();
  context.moveTo(x + 16, footerY);
  context.lineTo(x + width - 16, footerY);
  context.stroke();
  spacedText(context, 'OBJECTIVE', x + 16, footerY + 17, 7.5, 1.7, PALETTE.faint, 'left', '700');
  setFont(context, 9, '700', FONT.mono);
  context.textAlign = 'right';
  context.fillStyle = state.discoveryCount >= RUN.discoveriesToDock ? PALETTE.amberBright : PALETTE.muted;
  context.fillText(state.discoveryCount >= RUN.discoveriesToDock ? 'RETURN TO KESTREL' : `${RUN.discoveriesToDock - state.discoveryCount} TO SURVEY`, x + width - 16, footerY + 17);
  context.textAlign = 'left';
  const progress = Math.min(1, state.discoveryCount / RUN.discoveriesToDock);
  context.fillStyle = 'rgba(255, 255, 255, 0.07)';
  context.fillRect(x + 16, footerY + 27, width - 32, 3);
  context.fillStyle = PALETTE.amber;
  context.fillRect(x + 16, footerY + 27, (width - 32) * progress, 3);
  context.restore();
}

function drawPrompt(context, state) {
  const center = VIEW.width / 2;
  let text = '';
  let progress = 0;
  let tone = PALETTE.muted;
  let detail = '';

  if (state.scanTarget) {
    const target = state.scanTarget;
    const scanning = state.scan.worldId === target.id;
    progress = scanning ? state.scan.progress / 1.4 : 0;
    text = scanning ? `SCANNING ${target.name.toUpperCase()}` : `HOLD SPACE · SCAN ${target.name.toUpperCase()}`;
    detail = scanning ? `${Math.round(progress * 100)}% · ${Math.max(0, 1.4 - state.scan.progress).toFixed(1)}s REMAINING` : 'SURVEY SWEEP READY';
    tone = PALETTE.amber;
  } else if (state.dockPrompt) {
    const ready = state.discoveryCount >= RUN.discoveriesToDock;
    text = ready ? 'PRESS SPACE · DOCK AT KESTREL' : 'KESTREL STATION · SURVEY INCOMPLETE';
    detail = ready ? 'SIX WORLDS ON THE RECORD' : `${state.discoveryCount} / ${RUN.discoveriesToDock} DISCOVERIES`;
    tone = ready ? PALETTE.amberBright : PALETTE.muted;
    progress = Math.min(1, state.discoveryCount / RUN.discoveriesToDock);
  } else {
    text = 'W THRUST  ·  A / D TURN  ·  S BRAKE  ·  SHIFT BOOST';
    detail = 'HOLD SPACE NEAR A WORLD TO SCAN';
    progress = -1;
  }

  context.save();
  setFont(context, 9.5, '700', FONT.sans);
  const width = context.measureText(text).width + 52;
  const x = center - width / 2;
  const y = VIEW.height - 54;
  roundRect(context, x, y, width, progress >= 0 ? 42 : 34, 3);
  context.fillStyle = 'rgba(4, 9, 19, 0.80)';
  context.fill();
  context.strokeStyle = progress >= 0 ? 'rgba(255, 180, 84, 0.28)' : 'rgba(132, 146, 173, 0.14)';
  context.lineWidth = 1;
  context.stroke();
  spacedText(context, text, center, y + 15, 9.5, 1.1, tone, 'center', '700');
  if (progress >= 0) {
    context.fillStyle = 'rgba(255, 255, 255, 0.07)';
    context.fillRect(x + 20, y + 25, width - 40, 2);
    context.fillStyle = tone;
    context.fillRect(x + 20, y + 25, (width - 40) * progress, 2);
    spacedText(context, detail, center, y + 36, 6.5, 1.2, PALETTE.faint, 'center', '600');
  } else {
    spacedText(context, detail, center, y + 26, 6.5, 1.2, PALETTE.faint, 'center', '600');
  }
  context.restore();
}

function drawCompass(context, state) {
  const ship = state.ship;
  const station = state.station;
  const dx = station.x - ship.x;
  const dy = station.y - ship.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= 900) return;

  const x = 74;
  const y = VIEW.height - 126;
  const radius = 39;
  const angle = Math.atan2(dy, dx);
  context.save();
  context.translate(x, y);
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fillStyle = 'rgba(4, 9, 19, 0.82)';
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.28)';
  context.stroke();
  for (let tick = 0; tick < 12; tick += 1) {
    const a = (tick / 12) * Math.PI * 2;
    context.strokeStyle = tick % 3 === 0 ? 'rgba(255, 180, 84, 0.42)' : 'rgba(132, 146, 173, 0.20)';
    context.beginPath();
    context.moveTo(Math.cos(a) * (radius - 5), Math.sin(a) * (radius - 5));
    context.lineTo(Math.cos(a) * (radius - 1), Math.sin(a) * (radius - 1));
    context.stroke();
  }
  context.rotate(angle);
  context.fillStyle = PALETTE.amber;
  context.shadowColor = PALETTE.amber;
  context.shadowBlur = 8;
  context.beginPath();
  context.moveTo(24, 0);
  context.lineTo(7, -6);
  context.lineTo(10, 0);
  context.lineTo(7, 6);
  context.closePath();
  context.fill();
  context.shadowBlur = 0;
  context.restore();

  context.textAlign = 'center';
  spacedText(context, 'KESTREL', x, y + 58, 7, 1.5, PALETTE.muted, 'center', '700');
  spacedText(context, distance > 999 ? `${(distance / 1000).toFixed(1)}k` : `${Math.round(distance)}`, x, y + 70, 8, 0.8, PALETTE.amber, 'center', '700');
  context.textAlign = 'left';
}

function drawToast(context, state) {
  const toast = state.toast;
  if (!toast) return;
  const appear = Math.min(1, toast.age / 0.38);
  const leave = toast.age > toast.life - 0.55 ? Math.max(0, (toast.life - toast.age) / 0.55) : 1;
  const eased = 1 - (1 - appear) ** 3;
  const alpha = Math.min(eased, leave);
  const width = 430;
  const height = 114;
  const x = VIEW.width / 2 - width / 2 + (1 - eased) * 46;
  const y = 128 - (1 - eased) * 18;

  context.save();
  context.globalAlpha = alpha;
  roundRect(context, x, y, width, height, 5);
  context.fillStyle = 'rgba(7, 13, 26, 0.94)';
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.52)';
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = PALETTE.amber;
  context.fillRect(x, y, 3, height);
  spacedText(context, 'DISCOVERY LOGGED', x + 20, y + 20, 7, 2.2, PALETTE.amber, 'left', '700');
  setFont(context, 8.5, '700', FONT.mono);
  context.fillStyle = PALETTE.faint;
  context.textAlign = 'right';
  context.fillText(`${state.discoveryCount} / ${RUN.discoveriesToDock}`, x + width - 18, y + 20);
  context.textAlign = 'left';
  spacedText(context, toast.title, x + 20, y + 44, 17, 2.2, PALETTE.ink, 'left', '700');
  spacedText(context, toast.message, x + 20, y + 63, 9, 1.2, PALETTE.amberBright, 'left', '700');
  const loreLines = wrapLines(context, toast.lore, width - 42, 9.4, '400');
  setFont(context, 9.4, '400', FONT.sans);
  context.fillStyle = '#9ba9c0';
  for (let index = 0; index < Math.min(2, loreLines.length); index += 1) {
    context.fillText(loreLines[index], x + 20, y + 82 + index * 11.5);
  }
  context.fillStyle = 'rgba(255, 180, 84, 0.13)';
  context.fillRect(x + 18, y + height - 8, width - 36, 1.5);
  context.fillStyle = PALETTE.amber;
  context.fillRect(x + 18, y + height - 8, (width - 36) * Math.max(0, 1 - toast.age / toast.life), 1.5);
  context.restore();
}

function drawVignette(context) {
  const gradient = context.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 280, VIEW.width / 2, VIEW.height / 2, 780);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(0.72, 'rgba(0, 0, 0, 0.15)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.62)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(context, state, now) {
  const alpha = state.titleFade;
  if (alpha <= 0.002) return;
  context.save();
  context.globalAlpha = alpha;
  const gradient = context.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, 'rgba(2, 5, 12, 0.72)');
  gradient.addColorStop(0.55, 'rgba(3, 7, 16, 0.38)');
  gradient.addColorStop(1, 'rgba(2, 5, 12, 0.84)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEW.width, VIEW.height);

  const center = VIEW.width / 2;
  spacedText(context, 'THE OUTER FIELD  ·  SURVEY 07', center, 190, 9, 3.4, PALETTE.amber, 'center', '700');
  context.fillStyle = 'rgba(255, 180, 84, 0.55)';
  context.fillRect(center - 250, 207, 500, 1);
  spacedText(context, 'STARFALL DRIFT', center, 282, 66, 8.2, PALETTE.ink, 'center', '700');
  spacedText(context, 'A HAND-FLOWN SURVEY OF THE OUTER FIELD', center, 322, 9.5, 3.0, PALETTE.amberBright, 'center', '600');

  const promptWidth = 318;
  const promptX = center - promptWidth / 2;
  const promptY = 390;
  roundRect(context, promptX, promptY, promptWidth, 48, 3);
  context.fillStyle = 'rgba(8, 14, 27, 0.72)';
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.34)';
  context.stroke();
  const pulse = 0.65 + 0.35 * Math.sin(now * 3.2);
  context.globalAlpha = alpha * pulse;
  spacedText(context, 'PRESS ENTER TO LAUNCH', center, promptY + 25, 12, 3.0, PALETTE.amber, 'center', '700');
  context.globalAlpha = alpha;
  spacedText(context, 'OR CLICK THE FIELD', center, promptY + 40, 6.2, 1.7, PALETTE.faint, 'center', '600');

  const controlsY = 505;
  context.strokeStyle = 'rgba(255, 180, 84, 0.15)';
  context.beginPath();
  context.moveTo(center - 255, controlsY - 18);
  context.lineTo(center + 255, controlsY - 18);
  context.stroke();
  spacedText(context, 'W / ↑  THRUST', center - 190, controlsY, 7.5, 1.5, PALETTE.muted, 'center', '700');
  spacedText(context, 'A D / ← →  TURN', center, controlsY, 7.5, 1.5, PALETTE.muted, 'center', '700');
  spacedText(context, 'SHIFT  BOOST', center + 190, controlsY, 7.5, 1.5, PALETTE.muted, 'center', '700');
  spacedText(context, 'HOLD SPACE TO SCAN   ·   RETURN WITH SIX DISCOVERIES   ·   DOCK AT KESTREL', center, controlsY + 32, 7.2, 1.35, PALETTE.faint, 'center', '600');
  context.restore();
}

function drawEndCard(context, state) {
  if (state.status !== 'ended') return;
  const card = END_CARD;
  const center = VIEW.width / 2;
  const ease = Math.min(1, (state.endAge ?? 1) / 0.5);
  const alpha = 1 - (1 - ease) ** 3;
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = 'rgba(2, 5, 12, 0.78)';
  context.fillRect(0, 0, VIEW.width, VIEW.height);

  roundRect(context, card.x, card.y, card.width, card.height, 6);
  const panel = context.createLinearGradient(card.x, card.y, card.x, card.y + card.height);
  panel.addColorStop(0, 'rgba(12, 22, 40, 0.98)');
  panel.addColorStop(0.55, 'rgba(7, 13, 26, 0.99)');
  panel.addColorStop(1, 'rgba(5, 9, 18, 1)');
  context.fillStyle = panel;
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.38)';
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = PALETTE.amber;
  context.fillRect(card.x + 32, card.y + 28, 82, 2);
  spacedText(context, 'KESTREL STATION  ·  SURVEY CLOSED', card.x + 32, card.y + 52, 8, 2.4, PALETTE.amber, 'left', '700');
  spacedText(context, state.endReason === 'docked' ? 'SIX WORLDS ON THE RECORD' : 'FUEL CLOCK EXPIRED', card.x + card.width - 32, card.y + 52, 7.5, 1.7, PALETTE.muted, 'right', '700');
  context.strokeStyle = 'rgba(255, 180, 84, 0.16)';
  context.beginPath();
  context.moveTo(card.x + 32, card.y + 70);
  context.lineTo(card.x + card.width - 32, card.y + 70);
  context.stroke();

  spacedText(context, 'FINAL SCORE', card.x + 40, card.y + 110, 9, 3.0, PALETTE.faint, 'left', '700');
  setFont(context, 102, '700', FONT.mono);
  context.fillStyle = PALETTE.amber;
  context.shadowColor = 'rgba(255, 180, 84, 0.28)';
  context.shadowBlur = 30;
  context.fillText(String(state.finalScore), card.x + 36, card.y + 214);
  context.shadowBlur = 0;

  const breakdown = [
    ['DISCOVERIES', `${state.discoveryCount} × ${YIELD.discovery}`, state.discoveryCount * YIELD.discovery],
    ['RELICS', `${state.relicCount} × ${YIELD.relic}`, state.relicCount * YIELD.relic],
    ['TIME REMAINING', formatClock(state.finalTime), state.finalTime],
  ];
  let rowY = card.y + 270;
  for (const [label, value, points] of breakdown) {
    spacedText(context, label, card.x + 42, rowY, 7.5, 1.6, PALETTE.faint, 'left', '700');
    setFont(context, 8.5, '600', FONT.mono);
    context.fillStyle = PALETTE.muted;
    context.textAlign = 'right';
    context.fillText(value, card.x + 252, rowY);
    context.fillStyle = PALETTE.ink;
    context.fillText(`+${points}`, card.x + 314, rowY);
    context.textAlign = 'left';
    context.strokeStyle = 'rgba(255, 180, 84, 0.10)';
    context.beginPath();
    context.moveTo(card.x + 42, rowY + 9);
    context.lineTo(card.x + 314, rowY + 9);
    context.stroke();
    rowY += 34;
  }

  spacedText(context, 'RUN NOTES', card.x + 42, card.y + 402, 7.5, 1.9, PALETTE.faint, 'left', '700');
  spacedText(context, state.endReason === 'docked' ? 'DOCKING SEAL ACCEPTED' : 'NO DOCKING MANIFEST', card.x + 42, card.y + 424, 9, 1.2, state.endReason === 'docked' ? PALETTE.amberBright : PALETTE.muted, 'left', '700');
  const note = state.ninthRevealed ? '◈  THE NINTH WAS ADDED TO THE CHART.' : '◈  THE NINTH REMAINS UNCHARTED.';
  spacedText(context, note, card.x + 42, card.y + 446, 7.2, 1.2, PALETTE.muted, 'left', '600');
  spacedText(context, 'CHART FRAGMENTS', card.x + 42, card.y + 484, 7.2, 1.5, PALETTE.faint, 'left', '700');
  spacedText(context, `${state.chartCount} RECOVERED`, card.x + 42, card.y + 501, 8.5, 1.0, PALETTE.ink, 'left', '700');

  const logX = card.x + 370;
  const logWidth = card.width - 404;
  spacedText(context, 'SURVEY LOG', logX, card.y + 104, 9, 2.4, PALETTE.amber, 'left', '700');
  spacedText(context, 'WORLD / FIND / LORE', logX + logWidth, card.y + 104, 7, 1.4, PALETTE.faint, 'right', '700');
  context.strokeStyle = 'rgba(255, 180, 84, 0.16)';
  context.beginPath();
  context.moveTo(logX, card.y + 116);
  context.lineTo(logX + logWidth, card.y + 116);
  context.stroke();

  const discoveries = state.log.filter((entry) => entry.kind === 'discovery');
  let entryY = card.y + 136;
  for (const entry of discoveries) {
    spacedText(context, entry.name, logX, entryY, 9.5, 1.4, PALETTE.amberBright, 'left', '700');
    setFont(context, 6.6, '700', FONT.sans);
    context.fillStyle = PALETTE.amber;
    context.textAlign = 'right';
    context.fillText(entry.effectText, logX + logWidth, entryY);
    context.textAlign = 'left';
    const lines = wrapLines(context, entry.lore, logWidth, 8.8, '400');
    setFont(context, 8.8, '400', FONT.sans);
    context.fillStyle = '#9caac1';
    for (let index = 0; index < Math.min(2, lines.length); index += 1) {
      context.fillText(lines[index], logX, entryY + 15 + index * 10.5);
    }
    entryY += Math.min(2, lines.length) * 10.5 + 27;
  }

  const button = RESTART_BUTTON;
  const hoverGlow = 0.88 + 0.12 * Math.sin((state.endAge ?? 1) * 4);
  roundRect(context, button.x, button.y, button.width, button.height, 4);
  context.fillStyle = PALETTE.amber;
  context.globalAlpha = alpha * hoverGlow;
  context.fill();
  context.globalAlpha = alpha;
  spacedText(context, 'RESTART SURVEY', button.x + button.width / 2, button.y + 24, 11, 2.2, '#171006', 'center', '700');
  spacedText(context, 'ENTER  /  CLICK', button.x + button.width / 2, button.y + 39, 6.2, 1.5, 'rgba(23, 16, 6, 0.66)', 'center', '700');
  context.restore();
}

/** Paint the in-flight interface. The title and end card are separate so they can cover it. */
export function drawHud(context, state, now) {
  drawVignette(context);
  drawFuel(context, state);
  drawClockAndPips(context, state, now);
  drawLog(context, state);
  drawCompass(context, state);
  drawPrompt(context, state);
  drawToast(context, state);
}

export function drawTitleCard(context, state, now) {
  drawTitle(context, state, now);
}

export function drawEndScreen(context, state) {
  drawEndCard(context, state);
}

