// The canvas painting layer: two parallax starfields, soft nebula wash, procedural worlds with
// banding, craters, rings and atmosphere rims, Kestrel Station, the amber survey ship with its
// trail and thruster particles, range rings, scan arcs, camera shake and the final composition.

import { FONT, MAP, PALETTE, SCAN, VIEW } from './config.js';
import { visibleWorlds } from './world.js';
import { drawEndScreen, drawHud, drawTitleCard } from './hud.js';

const STAR_TINTS = ['#e8f0ff', '#bcd7ff', '#ffe2b6', '#d8e8ff'];

const BODY_COLORS = {
  ice: { light: '#e9f8ff', base: '#9dc9dd', dark: '#315876', rim: '#bdebff' },
  cinder: { light: '#c3a48e', base: '#745e55', dark: '#251f20', rim: '#ffb079' },
  ruins: { light: '#a3aaba', base: '#596174', dark: '#1a202d', rim: '#ffbe7c' },
  gas: { light: '#f9e2b7', base: '#b28b54', dark: '#4f3a24', rim: '#ffdb98' },
  ocean: { light: '#77d8d3', base: '#1a6e89', dark: '#072741', rim: '#7fe7df' },
  dark: { light: '#65759b', base: '#2b3554', dark: '#050810', rim: '#788fc4' },
  volcanic: { light: '#ce7048', base: '#51231f', dark: '#140708', rim: '#ff814f' },
  ringed: { light: '#efddbd', base: '#968167', dark: '#3a3229', rim: '#ffe3a6' },
  ninth: { light: '#56458d', base: '#21193d', dark: '#020106', rim: '#a990ff' },
};

function makeStars(random, count, sizeMin, sizeMax, alphaMin, alphaMax) {
  return Array.from({ length: count }, () => ({
    x: random() * VIEW.width,
    y: random() * VIEW.height,
    size: sizeMin + random() * (sizeMax - sizeMin),
    alpha: alphaMin + random() * (alphaMax - alphaMin),
    phase: random() * Math.PI * 2,
    tint: STAR_TINTS[Math.floor(random() * STAR_TINTS.length)],
  }));
}

function makeNebulae(random) {
  const blobs = [];
  const colours = [
    [24, 54, 118],
    [58, 35, 103],
    [11, 57, 79],
    [82, 43, 35],
    [21, 45, 94],
  ];
  for (let index = 0; index < 7; index += 1) {
    blobs.push({
      x: -260 + random() * (VIEW.width + 520),
      y: -220 + random() * (VIEW.height + 440),
      radius: 210 + random() * 280,
      colour: colours[index % colours.length],
      alpha: 0.08 + random() * 0.075,
      drift: 0.45 + random() * 0.7,
    });
  }
  return blobs;
}

function makeDust(random, count) {
  return Array.from({ length: count }, () => ({
    x: random() * VIEW.width,
    y: random() * VIEW.height,
    length: 5 + random() * 15,
    alpha: 0.04 + random() * 0.09,
    phase: random() * Math.PI * 2,
  }));
}

function ringed(world) {
  return world.id === 'halcyon';
}

function planetSpriteSize(world) {
  const extra = ringed(world) ? world.radius * 0.82 + 28 : world.radius * 0.34 + 22;
  return Math.ceil((world.radius + extra) * 2);
}

function ellipsePath(context, rx, ry, start = 0, end = Math.PI * 2) {
  context.beginPath();
  context.ellipse(0, 0, rx, ry, 0, start, end);
}

function drawRingPass(context, radius, front) {
  const passes = [
    [radius * 1.72, 13, 0.20],
    [radius * 1.49, 5, 0.38],
    [radius * 1.30, 2.4, 0.26],
    [radius * 1.86, 2.4, 0.14],
  ];
  context.save();
  context.rotate(-0.23);
  context.lineCap = 'round';
  for (const [rx, width, alpha] of passes) {
    const ry = rx * 0.29;
    context.strokeStyle = `rgba(235, 214, 174, ${alpha * (front ? 1 : 0.72)})`;
    context.lineWidth = width;
    if (front) ellipsePath(context, rx, ry, 0.08, Math.PI - 0.08);
    else ellipsePath(context, rx, ry, Math.PI, Math.PI * 2);
    context.stroke();
  }
  context.restore();
}

function addCraters(context, world, random) {
  const radius = world.radius;
  const count = world.type === 'DARK ROCK' ? 34 : 48;
  for (let index = 0; index < count; index += 1) {
    const distance = Math.sqrt(random()) * radius * 0.88;
    const angle = random() * Math.PI * 2;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const size = 0.7 + random() * random() * 5.2;
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.fillStyle = `rgba(5, 8, 15, ${0.10 + random() * 0.22})`;
    context.fill();
    if (size > 2.4) {
      context.beginPath();
      context.arc(x - size * 0.1, y - size * 0.08, size * 0.78, Math.PI * 1.05, Math.PI * 1.85);
      context.strokeStyle = `rgba(255, 244, 222, ${0.08 + random() * 0.12})`;
      context.lineWidth = 0.7;
      context.stroke();
    }
  }
}

function addIceCracks(context, world, random) {
  const radius = world.radius;
  for (let index = 0; index < 13; index += 1) {
    const startAngle = random() * Math.PI * 2;
    const distance = random() * radius * 0.8;
    let x = Math.cos(startAngle) * distance;
    let y = Math.sin(startAngle) * distance;
    context.beginPath();
    context.moveTo(x, y);
    for (let step = 0; step < 4; step += 1) {
      x += (random() - 0.5) * 22;
      y += (random() - 0.5) * 18;
      context.lineTo(x, y);
    }
    context.strokeStyle = 'rgba(232, 251, 255, 0.28)';
    context.lineWidth = 0.65 + random() * 0.8;
    context.stroke();
  }
  for (let index = 0; index < 5; index += 1) {
    context.beginPath();
    context.arc((random() - 0.5) * radius, (random() - 0.5) * radius, radius * 0.16, 0, Math.PI * 2);
    context.fillStyle = 'rgba(238, 252, 255, 0.055)';
    context.fill();
  }
}

function addGasBands(context, world, random, warm) {
  const radius = world.radius;
  for (let index = -8; index <= 8; index += 1) {
    const y = (index / 8) * radius * 0.92;
    const height = radius * (0.045 + random() * 0.055);
    context.fillStyle = index % 2 === 0
      ? `rgba(255, 238, 198, ${0.08 + random() * 0.08})`
      : `rgba(64, 41, 20, ${0.06 + random() * 0.10})`;
    context.fillRect(-radius, y, radius * 2, height);
  }
  context.beginPath();
  context.ellipse(-radius * 0.18, radius * 0.17, radius * 0.34, radius * 0.16, -0.18, 0, Math.PI * 2);
  context.fillStyle = warm ? 'rgba(120, 62, 25, 0.30)' : 'rgba(255, 230, 180, 0.18)';
  context.fill();
  context.strokeStyle = 'rgba(255, 236, 197, 0.14)';
  context.lineWidth = 1.2;
  context.stroke();
}

function addOcean(context, world, random) {
  const radius = world.radius;
  context.fillStyle = 'rgba(215, 255, 245, 0.20)';
  context.beginPath();
  context.ellipse(0, -radius * 0.72, radius * 0.56, radius * 0.22, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.ellipse(0, radius * 0.81, radius * 0.48, radius * 0.15, 0, 0, Math.PI * 2);
  context.fill();
  for (let index = 0; index < 17; index += 1) {
    const y = (random() - 0.5) * radius * 1.55;
    const x = (random() - 0.5) * radius * 1.2;
    context.beginPath();
    context.moveTo(x - 12 - random() * 20, y);
    context.bezierCurveTo(x - 4, y - 5, x + 4, y + 5, x + 16 + random() * 20, y - 1);
    context.strokeStyle = `rgba(155, 238, 222, ${0.08 + random() * 0.12})`;
    context.lineWidth = 0.8 + random() * 1.4;
    context.stroke();
  }
  for (let index = 0; index < 7; index += 1) {
    context.beginPath();
    context.arc((random() - 0.5) * radius * 1.6, (random() - 0.5) * radius * 1.5, 3 + random() * 8, 0, Math.PI * 2);
    context.fillStyle = 'rgba(220, 255, 246, 0.10)';
    context.fill();
  }
}

function addRuins(context, world, random) {
  const radius = world.radius;
  for (let ring = 0; ring < 4; ring += 1) {
    const scale = 0.3 + ring * 0.17;
    context.beginPath();
    context.arc(0, 0, radius * scale, random() * 1.2 - 0.4, random() * 1.8 + 1.2);
    context.strokeStyle = `rgba(8, 12, 19, ${0.36 - ring * 0.04})`;
    context.lineWidth = 2.2 + ring * 0.8;
    context.stroke();
  }
  for (let index = 0; index < 18; index += 1) {
    const angle = random() * Math.PI * 2;
    const distance = random() * radius * 0.8;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    context.fillStyle = random() > 0.58 ? 'rgba(255, 185, 105, 0.68)' : 'rgba(10, 15, 24, 0.72)';
    context.fillRect(x, y, 1.4 + random() * 2.6, 1.6 + random() * 3.5);
  }
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2 + 0.3;
    const distance = radius * 0.57;
    context.beginPath();
    context.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 2.2, 0, Math.PI * 2);
    context.fillStyle = 'rgba(255, 180, 84, 0.64)';
    context.shadowColor = 'rgba(255, 180, 84, 0.8)';
    context.shadowBlur = 8;
    context.fill();
    context.shadowBlur = 0;
  }
}

function addVolcanic(context, world, random) {
  const radius = world.radius;
  for (let index = 0; index < 9; index += 1) {
    const angle = random() * Math.PI * 2;
    const distance = random() * radius * 0.52;
    let x = Math.cos(angle) * distance;
    let y = Math.sin(angle) * distance;
    context.beginPath();
    context.moveTo(x, y);
    for (let step = 0; step < 5; step += 1) {
      const heading = angle + (random() - 0.5) * 1.2;
      x += Math.cos(heading) * (5 + random() * 11);
      y += Math.sin(heading) * (5 + random() * 11);
      context.lineTo(x, y);
    }
    context.strokeStyle = `rgba(255, 118, 54, ${0.36 + random() * 0.35})`;
    context.lineWidth = 1 + random() * 2.2;
    context.shadowColor = 'rgba(255, 89, 33, 0.9)';
    context.shadowBlur = 8;
    context.stroke();
    context.shadowBlur = 0;
  }
  for (let index = 0; index < 8; index += 1) {
    const angle = random() * Math.PI * 2;
    const distance = random() * radius * 0.75;
    context.beginPath();
    context.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 2.4 + random() * 5.5, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 103, 45, ${0.10 + random() * 0.17})`;
    context.fill();
  }
}

function addNinthDetail(context, world) {
  const radius = world.radius;
  context.beginPath();
  context.ellipse(0, 0, radius * 0.84, radius * 0.06, -0.12, 0, Math.PI * 2);
  context.strokeStyle = 'rgba(180, 159, 255, 0.42)';
  context.lineWidth = 1;
  context.shadowColor = 'rgba(162, 138, 255, 0.9)';
  context.shadowBlur = 10;
  context.stroke();
  context.shadowBlur = 0;
  context.beginPath();
  context.arc(0, 0, radius * 0.7, Math.PI * 0.9, Math.PI * 1.52);
  context.strokeStyle = 'rgba(211, 196, 255, 0.17)';
  context.lineWidth = 0.8;
  context.stroke();
}

function makePlanetSprite(world) {
  const logicalSize = planetSpriteSize(world);
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = logicalSize * scale;
  canvas.height = logicalSize * scale;
  const context = canvas.getContext('2d');
  context.scale(scale, scale);
  const center = logicalSize / 2;
  const radius = world.radius;
  const random = (() => {
    let state = world.seed | 0;
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let value = Math.imul(state ^ (state >>> 15), 1 | state);
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const colours = BODY_COLORS[world.id === 'ninth' ? 'ninth' : world.id === 'veyra' ? 'ice' : world.id === 'khepri' ? 'cinder' : world.id === 'ossuary' ? 'ruins' : world.id === 'lodestar' ? 'gas' : world.id === 'thaw' ? 'ocean' : world.id === 'nadir' ? 'dark' : world.id === 'cinder' ? 'volcanic' : 'ringed'];

  context.save();
  context.translate(center, center);

  if (ringed(world)) drawRingPass(context, radius, false);

  const aura = context.createRadialGradient(0, 0, radius * 0.84, 0, 0, radius * 1.28);
  aura.addColorStop(0, `${colours.rim}22`);
  aura.addColorStop(0.54, `${colours.rim}12`);
  aura.addColorStop(1, `${colours.rim}00`);
  context.fillStyle = aura;
  context.beginPath();
  context.arc(0, 0, radius * 1.32, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.clip();

  const body = context.createRadialGradient(-radius * 0.38, -radius * 0.44, radius * 0.08, 0, 0, radius * 1.15);
  body.addColorStop(0, colours.light);
  body.addColorStop(0.42, colours.base);
  body.addColorStop(0.85, colours.dark);
  body.addColorStop(1, '#03060d');
  context.fillStyle = body;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);

  if (world.id === 'lodestar' || world.id === 'halcyon') addGasBands(context, world, random, world.id === 'lodestar');
  else if (world.id === 'thaw') addOcean(context, world, random);
  else if (world.id === 'ossuary') addRuins(context, world, random);
  else if (world.id === 'cinder') addVolcanic(context, world, random);
  else if (world.id === 'veyra') addIceCracks(context, world, random);
  else if (world.id === 'ninth') addNinthDetail(context, world);
  else addCraters(context, world, random);

  if (world.id !== 'thaw' && world.id !== 'lodestar' && world.id !== 'ninth') addCraters(context, world, random);
  if (world.id === 'halcyon') {
    context.fillStyle = 'rgba(255, 242, 208, 0.18)';
    context.beginPath();
    context.ellipse(0, -radius * 0.7, radius * 0.52, radius * 0.18, 0, 0, Math.PI * 2);
    context.fill();
  }

  const limb = context.createRadialGradient(-radius * 0.2, -radius * 0.24, radius * 0.55, 0, 0, radius * 1.04);
  limb.addColorStop(0, 'rgba(0, 0, 0, 0)');
  limb.addColorStop(0.72, 'rgba(1, 3, 8, 0.12)');
  limb.addColorStop(1, 'rgba(1, 3, 8, 0.78)');
  context.fillStyle = limb;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);

  const shine = context.createLinearGradient(-radius, -radius, radius * 0.35, radius * 0.5);
  shine.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  shine.addColorStop(0.42, 'rgba(255, 255, 255, 0.015)');
  shine.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
  context.fillStyle = shine;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.restore();

  context.save();
  context.translate(center, center);
  context.beginPath();
  context.arc(0, 0, radius + 0.6, 0, Math.PI * 2);
  context.strokeStyle = `${colours.rim}72`;
  context.lineWidth = 1.2;
  context.shadowColor = colours.rim;
  context.shadowBlur = 12;
  context.stroke();
  context.shadowBlur = 0;
  if (ringed(world)) drawRingPass(context, radius, true);
  context.restore();

  return { canvas, size: logicalSize, center };
}

function withAlpha(hex, alpha) {
  const clean = hex.replace('#', '');
  const value = Number.parseInt(clean, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function drawStarLayer(context, stars, camera, factor, now, twinkleScale) {
  const offsetX = (camera.x - MAP.width * 0.46) * factor;
  const offsetY = (camera.y - MAP.height * 0.46) * factor;
  for (const star of stars) {
    let x = star.x - offsetX;
    let y = star.y - offsetY;
    x = ((x % VIEW.width) + VIEW.width) % VIEW.width;
    y = ((y % VIEW.height) + VIEW.height) % VIEW.height;
    const twinkle = 0.72 + 0.28 * Math.sin(now * twinkleScale + star.phase);
    context.globalAlpha = star.alpha * twinkle;
    context.fillStyle = star.tint;
    context.beginPath();
    context.arc(x, y, star.size, 0, Math.PI * 2);
    context.fill();
    if (star.size > 1.8) {
      context.globalAlpha = star.alpha * twinkle * 0.22;
      context.fillRect(x - star.size * 3, y - 0.35, star.size * 6, 0.7);
      context.fillRect(x - 0.35, y - star.size * 3, 0.7, star.size * 6);
    }
  }
  context.globalAlpha = 1;
}

function drawSpaceBackground(context, state, now, stars, nebulae, dust) {
  const background = context.createLinearGradient(0, 0, VIEW.width * 0.4, VIEW.height);
  background.addColorStop(0, '#03060f');
  background.addColorStop(0.48, '#071022');
  background.addColorStop(1, '#050a16');
  context.fillStyle = background;
  context.fillRect(0, 0, VIEW.width, VIEW.height);

  const camera = state.camera;
  context.save();
  context.globalCompositeOperation = 'screen';
  for (const nebula of nebulae) {
    const x = nebula.x - (camera.x - MAP.width * 0.46) * 0.045 * nebula.drift;
    const y = nebula.y - (camera.y - MAP.height * 0.46) * 0.045 * nebula.drift;
    const gradient = context.createRadialGradient(x, y, 0, x, y, nebula.radius);
    const [red, green, blue] = nebula.colour;
    gradient.addColorStop(0, `rgba(${red}, ${green}, ${blue}, ${nebula.alpha})`);
    gradient.addColorStop(0.4, `rgba(${red}, ${green}, ${blue}, ${nebula.alpha * 0.6})`);
    gradient.addColorStop(1, `rgba(${red}, ${green}, ${blue}, 0)`);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, nebula.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  drawStarLayer(context, stars.far, state.camera, 0.055, now, 1.1);
  drawStarLayer(context, stars.near, state.camera, 0.135, now, 1.7);

  context.save();
  context.globalCompositeOperation = 'screen';
  for (const mote of dust) {
    const x = ((mote.x - (camera.x - MAP.width * 0.46) * 0.2 + VIEW.width) % VIEW.width + VIEW.width) % VIEW.width;
    const y = ((mote.y - (camera.y - MAP.height * 0.46) * 0.2 + VIEW.height) % VIEW.height + VIEW.height) % VIEW.height;
    context.globalAlpha = mote.alpha * (0.6 + 0.4 * Math.sin(now * 0.7 + mote.phase));
    context.strokeStyle = '#9fb8d8';
    context.lineWidth = 0.7;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x - mote.length, y + mote.length * 0.22);
    context.stroke();
  }
  context.restore();
  context.globalAlpha = 1;
}

function drawRangeRings(context, state, now) {
  context.save();
  context.strokeStyle = 'rgba(111, 142, 184, 0.075)';
  context.lineWidth = 1;
  context.setLineDash([3, 11]);
  for (const radius of [450, 900, 1350]) {
    context.beginPath();
    context.arc(state.station.x, state.station.y, radius, 0, Math.PI * 2);
    context.stroke();
  }
  context.setLineDash([]);
  context.strokeStyle = 'rgba(111, 142, 184, 0.05)';
  context.beginPath();
  context.moveTo(state.station.x - 1420, state.station.y);
  context.lineTo(state.station.x + 1420, state.station.y);
  context.moveTo(state.station.x, state.station.y - 1420);
  context.lineTo(state.station.x, state.station.y + 1420);
  context.stroke();
  context.restore();
}

function drawStation(context, state, now) {
  const station = state.station;
  const elapsed = state.elapsed + now * 0.06;
  const pulse = 0.55 + 0.45 * Math.sin(elapsed * 2.4);
  context.save();
  context.translate(station.x, station.y);

  const glow = context.createRadialGradient(0, 0, 0, 0, 0, 168);
  glow.addColorStop(0, 'rgba(255, 180, 84, 0.17)');
  glow.addColorStop(0.45, 'rgba(255, 142, 55, 0.07)');
  glow.addColorStop(1, 'rgba(255, 142, 55, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, 168, 0, Math.PI * 2);
  context.fill();

  context.rotate(elapsed * 0.055);
  context.strokeStyle = 'rgba(255, 180, 84, 0.30)';
  context.lineWidth = 1;
  context.setLineDash([18, 12]);
  context.beginPath();
  context.arc(0, 0, station.radius + 18, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);

  for (let ring = 0; ring < 3; ring += 1) {
    context.strokeStyle = ring === 0 ? 'rgba(255, 180, 84, 0.48)' : 'rgba(255, 180, 84, 0.23)';
    context.lineWidth = ring === 0 ? 2 : 1;
    context.beginPath();
    context.arc(0, 0, station.radius - ring * 20, ring === 1 ? 0.45 : 0, Math.PI * 2 - (ring === 1 ? 0.9 : 0));
    context.stroke();
  }

  for (let spoke = 0; spoke < 8; spoke += 1) {
    const angle = (spoke / 8) * Math.PI * 2;
    context.strokeStyle = spoke % 2 === 0 ? 'rgba(255, 196, 116, 0.38)' : 'rgba(255, 180, 84, 0.16)';
    context.lineWidth = spoke % 2 === 0 ? 2 : 1;
    context.beginPath();
    context.moveTo(Math.cos(angle) * 24, Math.sin(angle) * 24);
    context.lineTo(Math.cos(angle) * 84, Math.sin(angle) * 84);
    context.stroke();
  }

  context.fillStyle = 'rgba(255, 180, 84, 0.13)';
  context.beginPath();
  context.arc(0, 0, 30, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255, 208, 144, 0.72)';
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(0, 0, 29, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = PALETTE.amberBright;
  context.shadowColor = PALETTE.amber;
  context.shadowBlur = 18 * pulse;
  context.beginPath();
  context.arc(0, 0, 8 + pulse * 2, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;

  for (let beacon = 0; beacon < 4; beacon += 1) {
    const angle = elapsed * 0.7 + (beacon / 4) * Math.PI * 2;
    context.fillStyle = beacon % 2 === 0 ? PALETTE.amber : '#9fb7ff';
    context.beginPath();
    context.arc(Math.cos(angle) * 74, Math.sin(angle) * 74, 2.1, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  context.textAlign = 'center';
  context.font = `700 8px ${FONT.sans}`;
  context.fillStyle = 'rgba(255, 210, 151, 0.86)';
  context.letterSpacing = '2px';
  context.fillText('KESTREL STATION', station.x, station.y - station.radius - 32);
  context.font = `600 6.5px ${FONT.sans}`;
  context.fillStyle = 'rgba(132, 146, 173, 0.72)';
  context.fillText('DOCK  ·  SURVEY CONTROL', station.x, station.y + station.radius + 34);
  context.letterSpacing = '0px';
  context.textAlign = 'left';
}

function drawWorldLabels(context, state) {
  const camera = state.camera;
  const halfWidth = VIEW.width / 2 + 100;
  const halfHeight = VIEW.height / 2 + 100;
  for (const world of visibleWorlds(state)) {
    if (Math.abs(world.x - camera.x) > halfWidth || Math.abs(world.y - camera.y) > halfHeight) continue;
    const ringOffset = ringed(world) ? world.radius * 0.55 : 0;
    const baseY = world.y + world.radius + ringOffset + 16;
    context.textAlign = 'center';
    context.strokeStyle = 'rgba(255, 180, 84, 0.22)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(world.x, world.y + world.radius + ringOffset + 4);
    context.lineTo(world.x, baseY - 8);
    context.stroke();
    context.font = `700 9px ${FONT.sans}`;
    context.letterSpacing = '1.8px';
    context.fillStyle = world.scanned ? 'rgba(255, 214, 165, 0.76)' : 'rgba(220, 229, 244, 0.88)';
    context.fillText(world.name.toUpperCase(), world.x, baseY);
    context.font = `600 6px ${FONT.sans}`;
    context.fillStyle = world.scanned ? 'rgba(255, 180, 84, 0.52)' : 'rgba(126, 143, 171, 0.72)';
    context.letterSpacing = '1.5px';
    context.fillText(world.scanned ? `${world.type}  ·  SURVEYED` : world.type, world.x, baseY + 10);
    context.letterSpacing = '0px';
  }
  context.textAlign = 'left';
}

function drawPlanets(context, state, sprites) {
  for (const world of visibleWorlds(state)) {
    let sprite = sprites.get(world.id);
    if (!sprite) {
      sprite = makePlanetSprite(world);
      sprites.set(world.id, sprite);
    }
    context.drawImage(sprite.canvas, world.x - sprite.size / 2, world.y - sprite.size / 2, sprite.size, sprite.size);
  }
}

function drawScanRing(context, state, now) {
  const targetId = state.scan.worldId;
  if (!targetId) return;
  const world = state.worlds.find((item) => item.id === targetId);
  if (!world) return;
  const progress = Math.max(0, Math.min(1, state.scan.progress / SCAN.seconds));
  const pulse = 1 + Math.sin(now * 5.2) * 0.025;
  const radius = (world.radius + 30) * pulse;
  context.save();
  context.translate(world.x, world.y);
  context.strokeStyle = 'rgba(255, 180, 84, 0.16)';
  context.lineWidth = 1;
  context.setLineDash([2, 6]);
  context.beginPath();
  context.arc(0, 0, radius + 9, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  context.strokeStyle = 'rgba(255, 180, 84, 0.12)';
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = PALETTE.amber;
  context.lineWidth = 3.5;
  context.lineCap = 'round';
  context.shadowColor = PALETTE.amber;
  context.shadowBlur = 14;
  context.beginPath();
  context.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  context.stroke();
  context.shadowBlur = 0;
  for (let tick = 0; tick < 12; tick += 1) {
    const angle = -Math.PI / 2 + (tick / 12) * Math.PI * 2;
    const active = tick / 12 <= progress;
    context.strokeStyle = active ? 'rgba(255, 208, 145, 0.76)' : 'rgba(255, 180, 84, 0.17)';
    context.lineWidth = active ? 1.4 : 1;
    context.beginPath();
    context.moveTo(Math.cos(angle) * (radius + 13), Math.sin(angle) * (radius + 13));
    context.lineTo(Math.cos(angle) * (radius + 20), Math.sin(angle) * (radius + 20));
    context.stroke();
  }
  for (let particle = 0; particle < 3; particle += 1) {
    const angle = now * 1.5 + (particle / 3) * Math.PI * 2;
    const distance = radius + 15;
    context.fillStyle = `rgba(255, 204, 136, ${0.35 + progress * 0.5})`;
    context.beginPath();
    context.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 1.5, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawScanTether(context, state, now) {
  if (!state.scan.worldId) return;
  const world = state.worlds.find((item) => item.id === state.scan.worldId);
  if (!world) return;
  const ship = state.ship;
  const dx = world.x - ship.x;
  const dy = world.y - ship.y;
  const length = Math.hypot(dx, dy) || 1;
  const start = world.radius + 30;
  const end = length - 15;
  context.save();
  context.strokeStyle = 'rgba(255, 180, 84, 0.26)';
  context.lineWidth = 1;
  context.setLineDash([4, 8]);
  context.lineDashOffset = -now * 26;
  context.beginPath();
  context.moveTo(ship.x + (dx / length) * 15, ship.y + (dy / length) * 15);
  context.lineTo(world.x - (dx / length) * start, world.y - (dy / length) * start);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = 'rgba(255, 205, 137, 0.66)';
  const packet = (now * 0.7) % 1;
  const packetDistance = 15 + (end - 15) * packet;
  context.beginPath();
  context.arc(ship.x + (dx / length) * packetDistance, ship.y + (dy / length) * packetDistance, 1.6, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawShip(context, state, now) {
  const ship = state.ship;
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.lineCap = 'round';
  const tail = ship.trail[ship.trail.length - 1];
  const trailGradient = context.createLinearGradient(ship.x, ship.y, tail.x, tail.y);
  trailGradient.addColorStop(0, 'rgba(255, 198, 116, 0.48)');
  trailGradient.addColorStop(0.55, 'rgba(255, 136, 57, 0.18)');
  trailGradient.addColorStop(1, 'rgba(255, 99, 38, 0)');
  for (const [width, alpha] of [[8, 0.24], [1.8, 1]]) {
    context.globalAlpha = alpha;
    context.strokeStyle = trailGradient;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(ship.x, ship.y);
    for (let index = 1; index < ship.trail.length; index += 1) {
      const point = ship.trail[index];
      if (point.life <= 0) break;
      context.lineTo(point.x, point.y);
    }
    context.stroke();
  }
  context.globalAlpha = 1;
  for (const particle of ship.particles) {
    if (particle.life <= 0) continue;
    const fade = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = `rgba(255, ${Math.floor(100 + fade * 110)}, ${Math.floor(38 + fade * 80)}, ${fade * 0.72})`;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size * fade, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  context.save();
  context.translate(ship.x, ship.y);
  context.rotate(ship.angle);
  const flame = ship.thrusting ? (ship.boosting ? 1 : 0.7) : 0;
  if (flame > 0) {
    const flicker = 0.75 + 0.25 * Math.sin(now * 33);
    context.save();
    context.globalCompositeOperation = 'lighter';
    const exhaust = context.createLinearGradient(-11, 0, -11 - 46 * flame * flicker, 0);
    exhaust.addColorStop(0, 'rgba(255, 230, 175, 0.9)');
    exhaust.addColorStop(0.3, 'rgba(255, 160, 66, 0.52)');
    exhaust.addColorStop(1, 'rgba(255, 106, 35, 0)');
    context.fillStyle = exhaust;
    context.beginPath();
    context.moveTo(-9, -5.2);
    context.quadraticCurveTo(-24 - flame * 16, 0, -9, 5.2);
    context.closePath();
    context.fill();
    context.restore();
  }

  context.shadowColor = 'rgba(255, 170, 76, 0.72)';
  context.shadowBlur = 14;
  const hull = context.createLinearGradient(-12, -8, 18, 8);
  hull.addColorStop(0, '#d98a35');
  hull.addColorStop(0.45, '#ffbd68');
  hull.addColorStop(1, '#ffdda0');
  context.fillStyle = hull;
  context.beginPath();
  context.moveTo(19, 0);
  context.lineTo(4, -10);
  context.lineTo(-11, -8);
  context.lineTo(-7, 0);
  context.lineTo(-11, 8);
  context.lineTo(4, 10);
  context.closePath();
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = 'rgba(255, 241, 205, 0.94)';
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = '#fff2d1';
  context.beginPath();
  context.moveTo(17, 0);
  context.lineTo(7, -2.2);
  context.lineTo(7, 2.2);
  context.closePath();
  context.fill();
  context.fillStyle = '#142036';
  context.beginPath();
  context.ellipse(2.5, 0, 5.6, 3.1, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255, 212, 144, 0.58)';
  context.lineWidth = 0.7;
  context.stroke();
  context.fillStyle = '#ff9b45';
  context.fillRect(-8, -8.4, 5, 2);
  context.fillRect(-8, 6.4, 5, 2);
  if (state.scan.worldId) {
    context.strokeStyle = `rgba(255, 180, 84, ${0.18 + 0.12 * Math.sin(now * 4)})`;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, 27 + Math.sin(now * 4) * 3, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();
}

function drawScene(context, state, now, sprites) {
  drawSpaceBackground(context, state, now, state.stars, state.nebulae, state.dust);
  const shake = state.shakeTime > 0 ? state.shake : 0;
  const shakeX = shake > 0.01 ? Math.sin(now * 78) * shake : 0;
  const shakeY = shake > 0.01 ? Math.cos(now * 61) * shake * 0.65 : 0;
  context.save();
  context.translate(VIEW.width / 2 - state.camera.x + shakeX, VIEW.height / 2 - state.camera.y + shakeY);
  drawRangeRings(context, state, now);
  drawStation(context, state, now);
  drawPlanets(context, state, sprites);
  drawWorldLabels(context, state);
  drawScanRing(context, state, now);
  drawScanTether(context, state, now);
  drawShip(context, state, now);
  context.restore();
}

export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, offsetX: 0, offsetY: 0, pixelRatio: 1 };
  const sprites = new Map();
  const stars = {
    far: makeStars(random, 185, 0.35, 1.15, 0.18, 0.58),
    near: makeStars(random, 105, 0.7, 2.15, 0.28, 0.92),
  };
  const nebulae = makeNebulae(random);
  const dust = makeDust(random, 34);

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.pixelRatio = ratio;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.offsetX = (width - VIEW.width * view.scale) / 2;
    view.offsetY = (height - VIEW.height * view.scale) / 2;
  }

  function draw(state, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#02040b';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
    drawScene(context, state, now, sprites);
    if (state.status !== 'title' && state.status !== 'ended') drawHud(context, state, now);
    if (state.status === 'title') drawTitleCard(context, state, now);
    if (state.status === 'ended') drawEndScreen(context, state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, view, stars, nebulae, dust };
}
