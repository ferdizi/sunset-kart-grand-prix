// Player kart physics: acceleration, steering, off-road drag, drift boost tiers,
// boost pads, item effects on speed, and collision slowdowns. Pure state updates.

import { SEGMENT_LENGTH, findSegment, wrapDistance } from './track-sunset-coast.js';

export const MAX_SPEED = SEGMENT_LENGTH * 62;
export const BOOST_SPEED = SEGMENT_LENGTH * 82;
export const OFFROAD_SPEED = SEGMENT_LENGTH * 26;
const ACCEL = MAX_SPEED / 4.2;
const BRAKE = -MAX_SPEED * 0.9;
const DECEL = -MAX_SPEED / 6;
const CENTRIFUGAL = 0.31;

export function createPlayerKart() {
  return {
    x: 0, z: 0, speed: 0, lap: 0, totalProgress: 0,
    drifting: false, driftDirection: 0, driftCharge: 0, driftTier: 0,
    boostTimer: 0, starTimer: 0, shieldTimer: 0, spinTimer: 0,
    item: null, coins: 0, finished: false, finishTime: 0,
    steerVisual: 0, bounce: 0,
  };
}

function accelerate(speed, accel, dt) { return speed + accel * dt; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function driftTierForCharge(charge) {
  if (charge >= 1.7) return 3;
  if (charge >= 1.05) return 2;
  if (charge >= 0.45) return 1;
  return 0;
}

export function updatePlayerKart(player, track, input, dt, race) {
  const segment = findSegment(track, player.z);
  const speedRatio = player.speed / MAX_SPEED;
  const dx = dt * 2.1 * speedRatio;

  if (player.spinTimer > 0) {
    player.spinTimer -= dt;
    player.speed = accelerate(player.speed, BRAKE * 0.55, dt);
  } else {
    if (input.left) { player.x -= dx; player.steerVisual = -1; }
    else if (input.right) { player.x += dx; player.steerVisual = 1; }
    else player.steerVisual *= 0.8;
    player.x -= dx * speedRatio * segment.curve * CENTRIFUGAL;
  }

  const wantsDrift = input.drift && player.speed > MAX_SPEED * 0.42 && (input.left || input.right) && player.spinTimer <= 0;
  if (wantsDrift && !player.drifting) {
    player.drifting = true;
    player.driftDirection = input.left ? -1 : 1;
    player.driftCharge = 0;
  }
  if (player.drifting) {
    if (!input.drift || player.speed < MAX_SPEED * 0.3 || player.spinTimer > 0) {
      const tier = driftTierForCharge(player.driftCharge);
      if (tier > 0) {
        player.boostTimer = Math.max(player.boostTimer, 0.55 + tier * 0.45);
        race.events.push({ type: 'drift-boost', tier });
      }
      player.drifting = false;
      player.driftCharge = 0;
    } else {
      player.driftCharge += dt * (Math.abs(segment.curve) > 2 ? 1.25 : 1);
      player.x += player.driftDirection * dx * 0.55;
      player.steerVisual = player.driftDirection * 1.6;
    }
  }
  player.driftTier = player.drifting ? driftTierForCharge(player.driftCharge) : 0;

  const offRoad = Math.abs(player.x) > 1;
  let speedCap = MAX_SPEED;
  if (player.boostTimer > 0 || player.starTimer > 0) speedCap = BOOST_SPEED;
  if (offRoad && player.starTimer <= 0) speedCap = Math.min(speedCap, OFFROAD_SPEED);

  if (segment.boostPad && !offRoad && player.speed > MAX_SPEED * 0.3) {
    if (player.boostTimer < 0.7) race.events.push({ type: 'boost-pad' });
    player.boostTimer = Math.max(player.boostTimer, 0.85);
  }

  if (input.up) player.speed = accelerate(player.speed, ACCEL * (player.boostTimer > 0 ? 1.7 : 1), dt);
  else if (input.down) player.speed = accelerate(player.speed, BRAKE, dt);
  else player.speed = accelerate(player.speed, DECEL, dt);
  if (offRoad && player.speed > OFFROAD_SPEED && player.starTimer <= 0) {
    player.speed = accelerate(player.speed, -MAX_SPEED * 0.75, dt);
    player.bounce = Math.min(1, player.bounce + dt * 6);
  } else player.bounce = Math.max(0, player.bounce - dt * 5);

  player.speed = clamp(player.speed, 0, speedCap);
  player.boostTimer = Math.max(0, player.boostTimer - dt);
  player.starTimer = Math.max(0, player.starTimer - dt);
  player.shieldTimer = Math.max(0, player.shieldTimer - dt);
  player.x = clamp(player.x, -2.6, 2.6);

  const before = wrapDistance(track, player.z);
  player.z += player.speed * dt;
  player.totalProgress += player.speed * dt;
  const after = wrapDistance(track, player.z);
  if (before > track.trackLength * 0.8 && after < track.trackLength * 0.2 && player.speed > 0) {
    player.lap += 1;
    race.events.push({ type: 'lap', lap: player.lap });
  }
  return segment;
}

export function spinOutKart(kart, race, isPlayer) {
  if (kart.starTimer > 0 || kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    race.events.push({ type: 'shield-block', isPlayer });
    return false;
  }
  kart.spinTimer = 1.15;
  kart.speed *= 0.25;
  race.events.push({ type: 'spin-out', isPlayer });
  return true;
}
