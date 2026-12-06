// Deterministic scenes behind ?shot=map|start|scan|end. They use the real world objects and HUD,
// placing the ship, log, scan charge, toast and score where the best frame of a real run would be.

import { SCAN, SHIP, STATION, STEP } from './config.js';
import { resetShip, updateShip } from './ship.js';
import { launchRun, resetWorld, snapCamera, STATUS_ENDED, STATUS_PLAYING } from './world.js';

const INTRO_ENTRY = {
  kind: 'departure',
  worldId: 'station',
  name: 'KESTREL STATION',
  lore: 'Survey launch logged. Eight worlds wait in the outer field.',
  effectText: 'SURVEY OPEN',
};

function discoveryEntry(world, effectText, lore = world.lore) {
  return {
    kind: 'discovery',
    worldId: world.id,
    name: world.name.toUpperCase(),
    lore,
    effectText,
  };
}

function prepare(state) {
  resetWorld(state);
  launchRun(state);
  state.titleFade = 0;
}

function seedFlightTrail(state, length) {
  const ship = state.ship;
  for (let index = 0; index < ship.trail.length; index += 1) {
    const point = ship.trail[index];
    point.x = ship.x - Math.cos(ship.angle) * index * (length / ship.trail.length);
    point.y = ship.y - Math.sin(ship.angle) * index * (length / ship.trail.length);
    point.life = Math.max(0, 0.75 - index * 0.021);
  }
  const random = state.random;
  for (const particle of ship.particles) {
    const back = ship.angle + Math.PI + (random() - 0.5) * 0.72;
    const distance = 9 + random() * 64;
    particle.x = ship.x + Math.cos(back) * distance;
    particle.y = ship.y + Math.sin(back) * distance;
    particle.vx = 0;
    particle.vy = 0;
    particle.maxLife = 0.34 + random() * 0.35;
    particle.life = particle.maxLife * (0.12 + random() * 0.55);
    particle.size = 0.8 + random() * 1.8;
  }
}

function stageMap(state) {
  prepare(state);
  state.timeLeft = 176.8;
  state.elapsed = 2.6;
  const ship = state.ship;
  resetShip(ship, STATION.x - 118, STATION.y + 4, Math.PI);
  for (let step = 0; step < 42; step += 1) {
    updateShip(ship, { turn: 0, thrust: true, brake: false, boost: false }, STEP, state.random);
  }
  ship.fuel = 94.6;
  state.log.push({
    kind: 'system',
    worldId: 'station',
    name: 'SURVEY BRIEF',
    lore: 'Six discoveries open the docking seal. Kestrel clock: three minutes.',
    effectText: '180 SEC',
  });
  state.scanTarget = null;
  state.dockPrompt = false;
  snapCamera(state);
  state.camera.x = ship.x - 38;
  state.camera.y = ship.y - 80;
}

function stageScan(state) {
  prepare(state);
  state.timeLeft = 134.4;
  state.elapsed = 46.2;
  state.discoveryCount = 2;
  state.relicCount = 1;
  const veyra = state.worlds.find((world) => world.id === 'veyra');
  const khepri = state.worlds.find((world) => world.id === 'khepri');
  const ossuary = state.worlds.find((world) => world.id === 'ossuary');
  veyra.scanned = true;
  khepri.scanned = true;
  state.log.push(discoveryEntry(veyra, 'FUEL CACHE +18'));
  state.log.push(discoveryEntry(khepri, 'RELIC RECOVERED +50'));

  const ship = state.ship;
  resetShip(ship, ossuary.x - 143, ossuary.y + 7, 0.026);
  ship.vx = 13;
  ship.vy = -1;
  ship.fuel = 72.8;
  seedFlightTrail(state, 62);

  state.scan.worldId = 'ossuary';
  state.scan.progress = SCAN.seconds * 0.51;
  state.scan.holding = true;
  state.scanTarget = { id: ossuary.id, name: ossuary.name, radius: ossuary.radius, x: ossuary.x, y: ossuary.y };
  state.toast = {
    title: 'KHEPRI',
    message: 'RELIC RECOVERED +50',
    lore: khepri.lore,
    age: 1.15,
    life: 5.4,
  };
  state.dockPrompt = false;
  snapCamera(state);
  state.camera.x = ship.x + 38;
  state.camera.y = ship.y - 8;
}

function stageEnd(state) {
  prepare(state);
  const ids = ['veyra', 'khepri', 'ossuary', 'lodestar', 'thaw', 'nadir'];
  const effects = ['FUEL CACHE +18', 'RELIC RECOVERED +50', 'CHART FRAGMENT · THE NINTH REVEALED', 'FUEL CACHE +18', 'RELIC RECOVERED +50', 'RELIC RECOVERED +50'];
  for (let index = 0; index < ids.length; index += 1) {
    const world = state.worlds.find((item) => item.id === ids[index]);
    world.scanned = true;
    state.log.push(discoveryEntry(world, effects[index], world.id === 'ossuary' ? `${world.lore} A ninth orbit is cut into the chart.` : world.lore));
  }
  state.discoveryCount = 6;
  state.relicCount = 3;
  state.chartCount = 1;
  state.ninthRevealed = true;
  const ninth = state.worlds.find((world) => world.id === 'ninth');
  ninth.hidden = false;
  state.log.push({
    kind: 'system',
    worldId: 'ninth',
    name: 'THE NINTH',
    lore: 'A hidden orbit resolves beyond Nadir. The chart has a new edge.',
    effectText: 'NEW WORLD CHARTED',
  });
  state.log.push({
    kind: 'system',
    worldId: 'station',
    name: 'KESTREL STATION',
    lore: 'Survey closed. The outer field is charted, and the Ninth is on the record.',
    effectText: 'DOCKING SEALED',
  });
  state.timeLeft = 138.2;
  state.elapsed = 43.4;
  state.finalTime = 138;
  state.finalScore = 6 * 10 + 3 * 50 + 138;
  state.endReason = 'docked';
  state.status = STATUS_ENDED;
  state.endAge = 1.4;
  state.titleFade = 0;
  resetShip(state.ship, STATION.x + STATION.radius + 27, STATION.y + 4, Math.PI);
  state.ship.fuel = 41.7;
  state.camera.x = STATION.x + 34;
  state.camera.y = STATION.y;
  state.toast = null;
  state.scan.worldId = null;
  state.scan.progress = 0;
  state.scanTarget = null;
}

export function stageShot(name, state) {
  if (name === 'scan') stageScan(state);
  else if (name === 'end') stageEnd(state);
  else stageMap(state);
  return state;
}
