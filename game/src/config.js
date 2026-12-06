// Shared tuning and palette for STARFALL DRIFT. The map is measured in world pixels; the
// viewport is a fixed 1280 x 800 logical frame that the renderer scales to the window.

export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;

export const MAP = { width: 2800, height: 2000, margin: 90 };

export const RUN = {
  seconds: 180,
  discoveriesToDock: 6,
};

export const STATION = {
  x: 1300,
  y: 920,
  radius: 92,
  dockRadius: 118,
  name: 'Kestrel Station',
};

export const SHIP = {
  radius: 13,
  acceleration: 205,
  boostAcceleration: 355,
  turnRate: 2.85,
  maxSpeed: 330,
  boostMaxSpeed: 525,
  drag: 0.58,
  fuelCapacity: 100,
  thrustFuelPerSecond: 1.35,
  boostFuelPerSecond: 4.9,
  collisionFuelCost: 6,
  collisionBounce: 0.58,
};

export const SCAN = {
  seconds: 1.4,
  rangePad: 92,
};

export const YIELD = {
  fuel: 18,
  relic: 50,
  discovery: 10,
};

export const PALETTE = {
  void: '#040711',
  deepNavy: '#081021',
  navy: '#0d1930',
  navySoft: '#132541',
  amber: '#ffb454',
  amberBright: '#ffd995',
  amberDim: '#b8792f',
  warm: '#ff8a45',
  red: '#ff5a62',
  ink: '#edf2fb',
  muted: '#8492ad',
  faint: '#52617c',
  panel: 'rgba(7, 13, 26, 0.84)',
  panelSolid: '#070d1a',
  line: 'rgba(255, 180, 84, 0.22)',
};

export const FONT = {
  sans: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
};

export const HUD = {
  logX: 954,
  logY: 82,
  logWidth: 302,
  logHeight: 642,
};

export const END_CARD = { x: 176, y: 82, width: 928, height: 636 };
export const RESTART_BUTTON = { x: 488, y: 632, width: 304, height: 54 };
