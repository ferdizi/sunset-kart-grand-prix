// Screenshot staging: ?shot=cover|race|drift|finish poses real game state
// (grid, racing, drifting, results) so hand-in screenshots are true renders.

import { SEGMENT_LENGTH } from './track-sunset-coast.js';
import { MAX_SPEED } from './kart-physics-drift.js';
import { spawnParticles } from './render-scenic-world.js';

function placeKart(kart, segmentIndex, x, progressOffset = 0) {
  kart.z = segmentIndex * SEGMENT_LENGTH + progressOffset;
  kart.totalProgress = kart.z;
  kart.x = x;
}

function poseGridOnTitleScreen(race) {
  race.state = 'title';
  race.time = 12.4;
  placeKart(race.player, -16, 0);
  race.rivals.forEach((rival, i) => {
    placeKart(rival, -1.5 - i * 1.4, i % 2 === 0 ? -0.55 : 0.55);
    rival.speed = 0;
  });
  race.player.item = null;
}

function poseRacingPastItemBoxes(race) {
  race.state = 'racing';
  race.time = 74.6;
  race.player.lap = 2;
  placeKart(race.player, 66, -0.18);
  race.player.totalProgress += race.track.trackLength;
  race.player.speed = MAX_SPEED * 0.94;
  race.player.boostTimer = 1.2;
  race.player.item = 'coconut';
  race.player.coins = 7;
  const spots = [[79, 0.45], [85, -0.5], [93, 0.1], [101, -0.35], [60, 0.6], [54, -0.65], [46, 0.25]];
  race.rivals.forEach((rival, i) => {
    placeKart(rival, spots[i][0], spots[i][1]);
    rival.totalProgress += race.track.trackLength;
    rival.lap = 2;
    rival.speed = MAX_SPEED * 0.92;
    if (i === 0) rival.boostTimer = 1;
    if (i === 3) rival.shieldTimer = 5;
  });
  race.message = { text: 'LAP 2', color: '#7bf1a8', until: race.time + 5 };
  spawnParticles(race, 'spark-orange', 26);
}

function poseDriftBoostInCurve(race) {
  race.state = 'racing';
  race.time = 121.8;
  race.player.lap = 3;
  placeKart(race.player, 150, 0.34);
  race.player.totalProgress += race.track.trackLength * 2;
  race.player.speed = MAX_SPEED * 0.88;
  race.player.drifting = true;
  race.player.driftTier = 3;
  race.player.driftCharge = 1.9;
  race.player.steerVisual = 1.6;
  race.player.item = 'star';
  race.player.coins = 12;
  const spots = [[161, -0.35], [169, 0.42], [179, -0.1], [140, 0.5], [134, -0.55], [126, 0.25], [118, -0.2]];
  race.rivals.forEach((rival, i) => {
    placeKart(rival, spots[i][0], spots[i][1]);
    rival.totalProgress += race.track.trackLength * 2;
    rival.lap = 3;
    rival.speed = MAX_SPEED * 0.9;
    if (i === 0) rival.spinTimer = 0.8;
  });
  race.hazards.push({ kind: 'banana', x: -0.4, z: 159 * SEGMENT_LENGTH, life: 30, droppedAt: 0 });
  race.projectiles.push({
    kind: 'coconut', x: 0.1, z: 158 * SEGMENT_LENGTH,
    speed: MAX_SPEED, fromPlayer: true, life: 3,
  });
  race.message = { text: 'FINAL LAP!', color: '#f72585', until: race.time + 5 };
  spawnParticles(race, 'smoke', 30);
  spawnParticles(race, 'spark-pink', 34);
}

function poseFinishResults(race) {
  race.state = 'finished';
  race.time = 186.4;
  race.player.lap = 4;
  placeKart(race.player, 14, 0);
  race.player.totalProgress += race.track.trackLength * 3;
  race.player.speed = MAX_SPEED * 0.7;
  race.player.boostTimer = 1;
  race.player.finished = true;
  race.player.finishTime = 186.4;
  race.player.coins = 15;
  const gaps = [2.8, 5.1, 8.4, 12.0, 16.5, 21.2, 27.9];
  race.rivals.forEach((rival, i) => {
    placeKart(rival, 10 - i, i % 2 === 0 ? -0.5 : 0.5);
    rival.totalProgress += race.track.trackLength * 3 - (i + 1) * SEGMENT_LENGTH * 6;
    rival.finished = true;
    rival.finishTime = 186.4 + gaps[i];
    rival.speed = MAX_SPEED * 0.65;
  });
  spawnParticles(race, 'confetti', 70);
}

export function stageScreenshotPose(shotName, createRace) {
  const race = createRace(0, 987654321);
  if (shotName === 'cover') poseGridOnTitleScreen(race);
  else if (shotName === 'race') poseRacingPastItemBoxes(race);
  else if (shotName === 'drift') poseDriftBoostInCurve(race);
  else if (shotName === 'finish') poseFinishResults(race);
  return race;
}
