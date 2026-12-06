// Boot and the single loop. A fixed 1/60 s simulation keeps flight identical on every display;
// the title, flight, pause and end screens are state on the world. A URL like ?shot=scan&seed=1
// stages a deterministic frame and sets window.__shotReady after two paints for headless capture.

import { STEP, VIEW } from './config.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { RESTART_RECT } from './hud.js';
import { stageShot } from './shots.js';
import {
  createWorld,
  launchRun,
  pauseRun,
  resetWorld,
  resumeRun,
  STATUS_ENDED,
  STATUS_PAUSED,
  STATUS_PLAYING,
  STATUS_TITLE,
  updateWorld,
} from './world.js';

const MAX_FRAME = 0.2;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));
state.stars = renderer.stars;
state.nebulae = renderer.nebulae;
state.dust = renderer.dust;

function announce(message) {
  status.textContent = message;
}

function startRun() {
  resetWorld(state);
  launchRun(state);
  announce('Survey launched. Six discoveries, then return to Kestrel Station.');
}

function restartRun() {
  resetWorld(state);
  launchRun(state);
  announce('New survey launched.');
}

function runShot(name) {
  stageShot(name, state);
  const shotTime = 3.2;
  function paint() {
    renderer.draw(state, shotTime);
  }
  window.__paintShot = paint;
  paint();
  window.__shotReady = true;
  document.title = `STARFALL DRIFT · ${name} ready`;
  requestAnimationFrame(() => requestAnimationFrame(paint));
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let previousDiscoveries = 0;

  function handleActions(actions) {
    if (state.status === STATUS_TITLE && actions & ACTION_CONFIRM) {
      startRun();
      return;
    }
    if (state.status === STATUS_ENDED && actions & ACTION_CONFIRM) {
      const pointer = input.pointer;
      const clicked = pointer.x >= RESTART_RECT.x && pointer.x <= RESTART_RECT.x + RESTART_RECT.width
        && pointer.y >= RESTART_RECT.y && pointer.y <= RESTART_RECT.y + RESTART_RECT.height;
      if (clicked || !pointer.down) restartRun();
      return;
    }
    if (state.status === STATUS_PLAYING && actions & ACTION_PAUSE) {
      pauseRun(state);
      announce('Survey paused.');
    } else if (state.status === STATUS_PAUSED && actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      resumeRun(state);
      announce('Survey resumed.');
    }
  }

  function buildControl() {
    const keys = input.read();
    const control = {
      turn: keys.turn,
      thrust: keys.thrust,
      brake: keys.brake,
      boost: keys.boost,
      scan: keys.scan,
      confirmPressed: false,
    };
    if (input.pointer.down && input.pointer.inside && state.status === STATUS_PLAYING) {
      const shipScreenX = VIEW.width / 2 - (state.camera.x - state.ship.x);
      const shipScreenY = VIEW.height / 2 - (state.camera.y - state.ship.y);
      const wanted = Math.atan2(input.pointer.y - shipScreenY, input.pointer.x - shipScreenX);
      let difference = wanted - state.ship.angle;
      while (difference > Math.PI) difference -= Math.PI * 2;
      while (difference < -Math.PI) difference += Math.PI * 2;
      control.turn = Math.max(-1, Math.min(1, difference * 2.4));
      control.thrust = true;
    }
    return control;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    handleActions(actions);
    if (state.status === STATUS_TITLE || state.status === STATUS_PLAYING || state.status === STATUS_PAUSED) {
      while (accumulator >= STEP) {
        const control = buildControl();
        control.confirmPressed = Boolean(actions & ACTION_CONFIRM);
        updateWorld(state, STEP, control);
        accumulator -= STEP;
        if (state.status === STATUS_ENDED) break;
      }
    } else {
      accumulator = 0;
      updateWorld(state, Math.min((now - last) / 1000, 0.033), { turn: 0, thrust: false, brake: false, boost: false, scan: false, confirmPressed: false });
    }
    if (state.discoveryCount !== previousDiscoveries) {
      previousDiscoveries = state.discoveryCount;
      announce(`${state.discoveryCount} discoveries. ${state.log[state.log.length - 1]?.name ?? ''} logged.`);
    }
    renderer.draw(state, now / 1000);
  }

  announce('STARFALL DRIFT. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
