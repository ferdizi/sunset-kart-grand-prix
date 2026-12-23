// Rival racers: seven AI karts with names, colours, rubber-band pace, lane changes,
// item use of their own, spin-outs and finish times. They race the same 3 laps.

import { SEGMENT_LENGTH, findSegment } from './track-sunset-coast.js';
import { MAX_SPEED } from './kart-physics-drift.js';

export const RIVAL_ROSTER = [
  { name: 'Mango', color: '#ff9f1c', helmet: '#2ec4b6', skill: 0.958 },
  { name: 'Pepper', color: '#e63946', helmet: '#f1fa8c', skill: 0.947 },
  { name: 'Lagoon', color: '#118ab2', helmet: '#ffd166', skill: 0.936 },
  { name: 'Kiwi', color: '#06d6a0', helmet: '#ef476f', skill: 0.925 },
  { name: 'Plum', color: '#9d4edd', helmet: '#ffea00', skill: 0.912 },
  { name: 'Coral', color: '#ff6b6b', helmet: '#4ecdc4', skill: 0.898 },
  { name: 'Slate', color: '#577590', helmet: '#f9c74f', skill: 0.882 },
];

export function createRivalKarts() {
  return RIVAL_ROSTER.map((r, i) => ({
    name: r.name, color: r.color, helmet: r.helmet, skill: r.skill,
    x: (i % 2 === 0 ? -0.45 : 0.45), z: -(i + 1) * SEGMENT_LENGTH * 2.2,
    gridSlot: i + 1, speed: 0, lap: 0, totalProgress: -(i + 1) * SEGMENT_LENGTH * 2.2,
    laneTarget: (i % 2 === 0 ? -0.45 : 0.45), laneTimer: 2 + i,
    boostTimer: 0, starTimer: 0, shieldTimer: 0, spinTimer: 0,
    itemTimer: 9 + i * 3.5, finished: false, finishTime: 0, wobble: i * 1.7,
  }));
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function updateRivalKart(rival, track, player, dt, race) {
  const segment = findSegment(track, rival.z);
  rival.wobble += dt * 3;
  rival.laneTimer -= dt;
  if (rival.laneTimer <= 0) {
    rival.laneTimer = 2.5 + race.random() * 3.5;
    rival.laneTarget = clamp((race.random() * 2 - 1) * 0.72 - segment.curve * 0.06, -0.85, 0.85);
  }
  rival.x += clamp(rival.laneTarget - rival.x, -dt * 0.55, dt * 0.55);

  const gap = rival.totalProgress - player.totalProgress;
  let pace = rival.skill;
  if (gap > SEGMENT_LENGTH * 90) pace -= 0.045;       // leaders ease off a touch
  if (gap < -SEGMENT_LENGTH * 90) pace += 0.04;       // trailers catch up: comebacks happen
  if (player.lap >= 3 && gap < 0) pace += 0.012;      // final-lap pressure

  let cap = MAX_SPEED * pace * (1 - Math.min(0.16, Math.abs(segment.curve) * 0.028));
  if (rival.boostTimer > 0 || rival.starTimer > 0) cap = MAX_SPEED * 1.24;
  if (segment.boostPad) rival.boostTimer = Math.max(rival.boostTimer, 0.8);
  if (rival.spinTimer > 0) {
    rival.spinTimer -= dt;
    rival.speed = Math.max(0, rival.speed - MAX_SPEED * dt * 0.8);
  } else {
    rival.speed += clamp(cap - rival.speed, -MAX_SPEED * dt, MAX_SPEED * dt / 3.4);
  }
  rival.boostTimer = Math.max(0, rival.boostTimer - dt);
  rival.starTimer = Math.max(0, rival.starTimer - dt);
  rival.shieldTimer = Math.max(0, rival.shieldTimer - dt);

  rival.itemTimer -= dt;
  if (rival.itemTimer <= 0 && rival.spinTimer <= 0) {
    rival.itemTimer = 11 + race.random() * 9;
    const roll = race.random();
    if (roll < 0.45) rival.boostTimer = 1.1;
    else if (roll < 0.65) rival.shieldTimer = 6;
    else if (roll < 0.8 && gap < SEGMENT_LENGTH * 26 && gap > 0) {
      race.events.push({ type: 'rival-coconut', rival });
    } else rival.boostTimer = 0.7;
  }

  const before = ((rival.z % track.trackLength) + track.trackLength) % track.trackLength;
  rival.z += rival.speed * dt;
  rival.totalProgress += rival.speed * dt;
  const after = ((rival.z % track.trackLength) + track.trackLength) % track.trackLength;
  if (before > track.trackLength * 0.8 && after < track.trackLength * 0.2 && rival.speed > 0) rival.lap += 1;
  if (!rival.finished && rival.lap > race.totalLaps) {
    rival.finished = true;
    rival.finishTime = race.time;
  }
}

export function raceStandings(player, rivals) {
  const all = [{ name: 'You', isPlayer: true, progress: player.totalProgress, finished: player.finished, finishTime: player.finishTime }];
  for (const r of rivals) all.push({ name: r.name, isPlayer: false, progress: r.totalProgress, finished: r.finished, finishTime: r.finishTime, color: r.color });
  all.sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  return all;
}

export function playerPosition(player, rivals) {
  return raceStandings(player, rivals).findIndex((e) => e.isPlayer) + 1;
}
