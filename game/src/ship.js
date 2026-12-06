// The hand-flown survey ship: rotation, inertial thrust, fuel burn, boost, drift trail and
// collision response. It knows nothing about planets or the HUD; world.js gives it a control
// object and reads back fuel, speed and position.

import { MAP, SHIP } from './config.js';

const TRAIL_POINTS = 34;
const THRUST_PARTICLES = 70;

export function createShip() {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    fuel: SHIP.fuelCapacity,
    speed: 0,
    boosting: false,
    thrusting: false,
    trail: Array.from({ length: TRAIL_POINTS }, () => ({ x: 0, y: 0, life: 0 })),
    particles: Array.from({ length: THRUST_PARTICLES }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 1 })),
    particleCursor: 0,
  };
}

export function resetShip(ship, x, y, angle) {
  ship.x = x;
  ship.y = y;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = angle;
  ship.fuel = SHIP.fuelCapacity;
  ship.speed = 0;
  ship.boosting = false;
  ship.thrusting = false;
  for (const point of ship.trail) point.life = 0;
  for (const particle of ship.particles) particle.life = 0;
}

function spawnThrustParticle(ship, random) {
  const particle = ship.particles[ship.particleCursor];
  ship.particleCursor = (ship.particleCursor + 1) % ship.particles.length;
  const spread = (random() - 0.5) * 0.55;
  const back = ship.angle + Math.PI;
  const speed = 60 + random() * 95 + (ship.boosting ? 55 : 0);
  particle.x = ship.x - Math.cos(ship.angle) * 12;
  particle.y = ship.y - Math.sin(ship.angle) * 12;
  particle.vx = ship.vx + Math.cos(back + spread) * speed * 0.5;
  particle.vy = ship.vy + Math.sin(back + spread) * speed * 0.5;
  particle.life = 0.3 + random() * 0.4;
  particle.maxLife = particle.life;
  particle.size = 1.2 + random() * 2.6 + (ship.boosting ? 1.2 : 0);
}

/** Advance the ship by one fixed step. `control` has turn, thrust, brake and boost. */
export function updateShip(ship, control, dt, random) {
  const turn = Math.max(-1, Math.min(1, control.turn ?? 0));
  ship.angle += turn * SHIP.turnRate * dt;

  const wantsThrust = Boolean(control.thrust);
  ship.boosting = Boolean(control.boost && wantsThrust && ship.fuel > 0.001);
  ship.thrusting = wantsThrust && ship.fuel > 0.001;

  if (ship.thrusting) {
    const acceleration = ship.boosting ? SHIP.boostAcceleration : SHIP.acceleration;
    ship.vx += Math.cos(ship.angle) * acceleration * dt;
    ship.vy += Math.sin(ship.angle) * acceleration * dt;
    ship.fuel -= (SHIP.thrustFuelPerSecond + (ship.boosting ? SHIP.boostFuelPerSecond : 0)) * dt;
    if (random() < (ship.boosting ? 0.95 : 0.62)) spawnThrustParticle(ship, random);
  }

  if (control.brake) {
    ship.vx *= Math.exp(-1.8 * dt);
    ship.vy *= Math.exp(-1.8 * dt);
  }

  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const cap = ship.boosting ? SHIP.boostMaxSpeed : SHIP.maxSpeed;
  const rawSpeed = Math.hypot(ship.vx, ship.vy);
  if (rawSpeed > cap) {
    ship.vx = (ship.vx / rawSpeed) * cap;
    ship.vy = (ship.vy / rawSpeed) * cap;
  }

  ship.fuel = Math.max(0, ship.fuel);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.speed = Math.hypot(ship.vx, ship.vy);

  if (ship.x < MAP.margin) { ship.x = MAP.margin; ship.vx = Math.abs(ship.vx) * 0.55; }
  if (ship.x > MAP.width - MAP.margin) { ship.x = MAP.width - MAP.margin; ship.vx = -Math.abs(ship.vx) * 0.55; }
  if (ship.y < MAP.margin) { ship.y = MAP.margin; ship.vy = Math.abs(ship.vy) * 0.55; }
  if (ship.y > MAP.height - MAP.margin) { ship.y = MAP.height - MAP.margin; ship.vy = -Math.abs(ship.vy) * 0.55; }

  const trailHead = ship.trail[0];
  trailHead.x = ship.x;
  trailHead.y = ship.y;
  trailHead.life = 0.75;
  for (let index = ship.trail.length - 1; index > 0; index -= 1) {
    ship.trail[index].x = ship.trail[index - 1].x;
    ship.trail[index].y = ship.trail[index - 1].y;
    ship.trail[index].life = ship.trail[index - 1].life * 0.965;
  }

  for (const particle of ship.particles) {
    if (particle.life <= 0) continue;
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= Math.exp(-2.4 * dt);
    particle.vy *= Math.exp(-2.4 * dt);
  }
}

/** Bounce off a world and charge the collision in fuel. Returns impact strength (0-1). */
export function bounceShip(ship, originX, originY, radius) {
  const dx = ship.x - originX;
  const dy = ship.y - originY;
  const distance = Math.hypot(dx, dy) || 1;
  const nx = dx / distance;
  const ny = dy / distance;
  const overlap = radius - distance;
  ship.x += nx * (overlap + 1);
  ship.y += ny * (overlap + 1);
  const inward = ship.vx * nx + ship.vy * ny;
  if (inward < 0) {
    ship.vx -= (1 + SHIP.collisionBounce) * inward * nx;
    ship.vy -= (1 + SHIP.collisionBounce) * inward * ny;
  }
  ship.vx *= 0.72;
  ship.vy *= 0.72;
  ship.fuel = Math.max(0, ship.fuel - SHIP.collisionFuelCost);
  return Math.min(1, Math.abs(inward) / 330 + 0.25);
}

