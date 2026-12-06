// The outer field and the rules of the survey: eight charted worlds, the hidden Ninth, scan
// charges, lore, fuel caches, relics, chart fragments, the 180-second clock, docking and score.
// Everything here is simulation state; drawing lives in render.js and hud.js.

import { MAP, RUN, SCAN, SHIP, STATION, VIEW, YIELD } from './config.js';
import { createShip, resetShip, updateShip, bounceShip } from './ship.js';

export const STATUS_TITLE = 'title';
export const STATUS_PLAYING = 'playing';
export const STATUS_PAUSED = 'paused';
export const STATUS_ENDED = 'ended';

const WORLD_BLUEPRINTS = [
  {
    id: 'veyra', name: 'Veyra', type: 'ICE WORLD', x: 900, y: 560, radius: 54, seed: 11,
    yield: 'fuel',
    lore: 'Ice sings under the survey lamps. A frozen sea remembers a warmer sun.',
  },
  {
    id: 'khepri', name: 'Khepri', type: 'CINDER WORLD', x: 1750, y: 540, radius: 43, seed: 17,
    yield: 'relic',
    lore: 'Ash winds comb the black glass. Someone left a compass pointing down.',
  },
  {
    id: 'ossuary', name: 'Ossuary', type: 'RUIN WORLD', x: 850, y: 1180, radius: 58, seed: 23,
    yield: 'chart',
    lore: 'Nine pillars, eight names. The last was chiselled away, not weathered.',
  },
  {
    id: 'lodestar', name: 'Lodestar', type: 'GAS GIANT', x: 1900, y: 1300, radius: 88, seed: 29,
    yield: 'fuel',
    lore: 'A gas giant with a slow golden eye. Its storms turn like an old clock.',
  },
  {
    id: 'thaw', name: 'The Thaw', type: 'OCEAN WORLD', x: 2100, y: 720, radius: 66, seed: 31,
    yield: 'relic',
    lore: 'The ocean is waking. Meltwater climbs the cliffs in silver threads.',
  },
  {
    id: 'nadir', name: 'Nadir', type: 'DARK ROCK', x: 1300, y: 1700, radius: 48, seed: 37,
    yield: 'relic',
    lore: 'No light reaches the basin floor. The rock still hums with tidal heat.',
  },
  {
    id: 'cinder', name: 'Cinder', type: 'VOLCANIC WORLD', x: 560, y: 880, radius: 52, seed: 41,
    yield: 'fuel',
    lore: 'Lava rivers braid the calderas. The air tastes of iron and lightning.',
  },
  {
    id: 'halcyon', name: 'Halcyon', type: 'RINGED WORLD', x: 1300, y: 260, radius: 62, seed: 43,
    yield: 'relic',
    lore: 'Rings of pale dust, a world at peace. The station\'s oldest signal came from here.',
  },
  {
    id: 'ninth', name: 'The Ninth', type: 'UNCHARTED', x: 2330, y: 1600, radius: 35, seed: 47,
    yield: 'relic', hidden: true,
    lore: 'A world omitted from every chart. It answers the survey ping in your own voice.',
  },
];

const YIELD_LABEL = {
  fuel: `FUEL CACHE +${YIELD.fuel}`,
  relic: `RELIC RECOVERED +${YIELD.relic}`,
  chart: 'CHART FRAGMENT · THE NINTH REVEALED',
};

function makeWorlds() {
  return WORLD_BLUEPRINTS.map((blueprint) => ({
    ...blueprint,
    hidden: Boolean(blueprint.hidden),
    scanned: false,
  }));
}

export function createWorld(random) {
  const state = {
    status: STATUS_TITLE,
    random,
    station: { ...STATION },
    ship: createShip(),
    worlds: makeWorlds(),
    log: [],
    discoveryCount: 0,
    relicCount: 0,
    chartCount: 0,
    ninthRevealed: false,
    timeLeft: RUN.seconds,
    elapsed: 0,
    camera: { x: STATION.x, y: STATION.y },
    titleFade: 1,
    shake: 0,
    shakeTime: 0,
    toast: null,
    scan: { worldId: null, progress: 0, pulse: 0, holding: false },
    scanTarget: null,
    dockPrompt: false,
    boostHeat: 0,
    endReason: '',
    finalTime: 0,
    finalScore: 0,
    endAge: 0,
    pausedAt: 0,
    introLogged: false,
  };
  resetWorld(state);
  return state;
}

export function resetWorld(state) {
  state.status = STATUS_TITLE;
  const angle = Math.PI;
  resetShip(state.ship, STATION.x + 124, STATION.y + 6, angle);
  state.worlds = makeWorlds();
  state.log = [];
  state.discoveryCount = 0;
  state.relicCount = 0;
  state.chartCount = 0;
  state.ninthRevealed = false;
  state.timeLeft = RUN.seconds;
  state.elapsed = 0;
  state.camera.x = STATION.x - 12;
  state.camera.y = STATION.y;
  state.titleFade = 1;
  state.shake = 0;
  state.shakeTime = 0;
  state.toast = null;
  state.scan.worldId = null;
  state.scan.progress = 0;
  state.scan.pulse = 0;
  state.scan.holding = false;
  state.scanTarget = null;
  state.dockPrompt = false;
  state.boostHeat = 0;
  state.endReason = '';
  state.finalTime = 0;
  state.finalScore = 0;
  state.endAge = 0;
  state.introLogged = false;
  for (const world of state.worlds) world.scanned = false;
}

export function launchRun(state) {
  if (state.status !== STATUS_TITLE) return;
  state.status = STATUS_PLAYING;
  state.titleFade = 1;
  if (!state.introLogged) {
    state.introLogged = true;
    state.log.push({
      kind: 'departure',
      worldId: 'station',
      name: 'KESTREL STATION',
      lore: 'Survey launch logged. Eight worlds wait in the outer field.',
      effectText: 'SURVEY OPEN',
    });
  }
}

export function pauseRun(state) {
  if (state.status === STATUS_PLAYING) state.status = STATUS_PAUSED;
}

export function resumeRun(state) {
  if (state.status === STATUS_PAUSED) state.status = STATUS_PLAYING;
}

export function visibleWorlds(state) {
  return state.worlds.filter((world) => !world.hidden || state.ninthRevealed);
}

export function nearestScannableWorld(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const world of visibleWorlds(state)) {
    if (world.scanned) continue;
    const distance = Math.hypot(state.ship.x - world.x, state.ship.y - world.y);
    if (distance < world.radius + SCAN.rangePad && distance < bestDistance) {
      best = world;
      bestDistance = distance;
    }
  }
  return best;
}

export function distanceToStation(state) {
  return Math.hypot(state.ship.x - state.station.x, state.ship.y - state.station.y);
}

export function currentScore(state) {
  return state.discoveryCount * YIELD.discovery + state.relicCount * YIELD.relic + Math.max(0, Math.floor(state.timeLeft));
}

function addToast(state, title, message, lore) {
  state.toast = {
    title,
    message,
    lore,
    age: 0,
    life: 5.4,
  };
}

function completeScan(state, world) {
  world.scanned = true;
  state.discoveryCount += 1;
  const effectText = YIELD_LABEL[world.yield];
  let extraLore = world.lore;

  if (world.yield === 'fuel') {
    state.ship.fuel = Math.min(SHIP.fuelCapacity, state.ship.fuel + YIELD.fuel);
  } else if (world.yield === 'relic') {
    state.relicCount += 1;
  } else if (world.yield === 'chart') {
    state.chartCount += 1;
    state.ninthRevealed = true;
    const ninth = state.worlds.find((item) => item.id === 'ninth');
    if (ninth) ninth.hidden = false;
    extraLore = `${world.lore} A ninth orbit is cut into the chart.`;
  }

  state.log.push({
    kind: 'discovery',
    worldId: world.id,
    name: world.name.toUpperCase(),
    lore: extraLore,
    effectText,
  });
  addToast(state, world.name.toUpperCase(), effectText, extraLore);

  if (world.yield === 'chart') {
    state.log.push({
      kind: 'system',
      worldId: 'ninth',
      name: 'THE NINTH',
      lore: 'A hidden orbit resolves beyond Nadir. The chart has a new edge.',
      effectText: 'NEW WORLD CHARTED',
    });
  }
}

function collideWithWorlds(state) {
  for (const world of visibleWorlds(state)) {
    const combined = world.radius + SHIP.radius;
    const distance = Math.hypot(state.ship.x - world.x, state.ship.y - world.y);
    if (distance >= combined) continue;
    const impact = bounceShip(state.ship, world.x, world.y, combined + 2);
    state.shake = Math.max(state.shake, 5 + impact * 10);
    state.shakeTime = Math.max(state.shakeTime, 0.22 + impact * 0.18);
    if (state.ship.fuel <= 0) addToast(state, 'TANK DRY', 'No fuel remains for main thrust', 'Coast to Kestrel Station and dock to close the survey.');
  }
}

function updateCamera(state, dt) {
  const targetX = state.ship.x + state.ship.vx * 0.32;
  const targetY = state.ship.y + state.ship.vy * 0.32;
  const halfWidth = VIEW.width / 2;
  const halfHeight = VIEW.height / 2;
  const clampedX = Math.min(MAP.width - halfWidth, Math.max(halfWidth, targetX));
  const clampedY = Math.min(MAP.height - halfHeight, Math.max(halfHeight, targetY));
  const ease = 1 - Math.exp(-4.6 * dt);
  state.camera.x += (clampedX - state.camera.x) * ease;
  state.camera.y += (clampedY - state.camera.y) * ease;
}

export function snapCamera(state) {
  state.camera.x = Math.min(MAP.width - VIEW.width / 2, Math.max(VIEW.width / 2, state.ship.x + state.ship.vx * 0.32));
  state.camera.y = Math.min(MAP.height - VIEW.height / 2, Math.max(VIEW.height / 2, state.ship.y + state.ship.vy * 0.32));
}

function finishRun(state, reason) {
  if (state.status === STATUS_ENDED) return;
  state.status = STATUS_ENDED;
  state.endReason = reason;
  state.finalTime = Math.max(0, Math.floor(state.timeLeft));
  state.finalScore = currentScore(state);
}

/** Advance the survey one fixed step. `control` is {turn, thrust, brake, boost, scan, confirmPressed}. */
export function updateWorld(state, dt, control) {
  if (state.status === STATUS_TITLE) state.titleFade = Math.min(1, state.titleFade + dt * 2);
  else state.titleFade = Math.max(0, state.titleFade - dt * 2.6);
  if (state.toast) {
    state.toast.age += dt;
    if (state.toast.age > state.toast.life) state.toast = null;
  }
  state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.shakeTime === 0) state.shake *= Math.exp(-8 * dt);
  state.scan.pulse += dt;

  if (state.status === STATUS_TITLE) {
    state.camera.x += (state.station.x - 8 - state.camera.x) * 0.04;
    state.camera.y += (state.station.y - state.camera.y) * 0.04;
    updateShip(state.ship, { turn: 0, thrust: false, brake: true, boost: false }, dt, state.random);
    return;
  }
  if (state.status === STATUS_PAUSED || state.status === STATUS_ENDED) {
    state.endAge += dt;
    updateCamera(state, dt);
    return;
  }

  state.elapsed += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);

  updateShip(state.ship, control, dt, state.random);
  collideWithWorlds(state);
  updateCamera(state, dt);

  const nearest = nearestScannableWorld(state);
  state.scanTarget = nearest ? { id: nearest.id, name: nearest.name, radius: nearest.radius, x: nearest.x, y: nearest.y } : null;
  state.dockPrompt = distanceToStation(state) <= state.station.dockRadius;

  if (control.scan && nearest) {
    if (state.scan.worldId !== nearest.id) {
      state.scan.worldId = nearest.id;
      state.scan.progress = 0;
    }
    state.scan.holding = true;
    state.scan.progress = Math.min(SCAN.seconds, state.scan.progress + dt);
    if (state.scan.progress >= SCAN.seconds) {
      completeScan(state, nearest);
      state.scan.worldId = null;
      state.scan.progress = 0;
      state.scan.holding = false;
    }
  } else {
    state.scan.holding = false;
    state.scan.progress = Math.max(0, state.scan.progress - dt * 2.4);
    if (state.scan.progress === 0) state.scan.worldId = null;
  }

  if (control.confirmPressed && state.dockPrompt) {
    if (state.discoveryCount >= RUN.discoveriesToDock) {
      finishRun(state, 'docked');
      state.log.push({
        kind: 'system',
        worldId: 'station',
        name: 'KESTREL STATION',
        lore: 'Survey closed. The outer field is charted, and the Ninth is on the record.',
        effectText: 'DOCKING SEALED',
      });
    } else {
      const remaining = RUN.discoveriesToDock - state.discoveryCount;
      addToast(state, 'SURVEY INCOMPLETE', `${remaining} MORE DISCOVER${remaining === 1 ? 'Y' : 'IES'} REQUIRED`, 'Kestrel Station will not seal the run until six worlds are on the record.');
    }
  }

  if (state.timeLeft <= 0) finishRun(state, 'clock');
}
