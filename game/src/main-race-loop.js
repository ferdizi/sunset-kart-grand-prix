// Main race loop: game states (title, countdown, racing, finished), keyboard
// and mouse input, rival updates, item events, particles and screenshot poses.

import { ALL_TRACKS, buildTrack, SEGMENT_LENGTH } from './track-sunset-coast.js';
import { createPlayerKart, updatePlayerKart, MAX_SPEED } from './kart-physics-drift.js';
import { createRivalKarts, updateRivalKart, playerPosition } from './rival-ai-racers.js';
import {
  checkItemBoxPickup, checkCoinPickup, respawnItemBoxes,
  usePlayerItem, updateProjectilesAndHazards,
} from './items-boosts.js';
import {
  VIEW_WIDTH, VIEW_HEIGHT, renderRaceWorld, drawKart,
  spawnParticles, updateParticles,
} from './render-scenic-world.js';
import { drawRaceHud, drawTitleScreen, drawFinishResults } from './hud-readable.js';
import {
  startAudioOnFirstInput, updateEngineSound, playCountdownBeep,
  playItemJingle, playCoinSound, playBoostWhoosh, playSpinSound, playFinishFanfare,
} from './audio-synth.js';
import { stageScreenshotPose } from './screenshot-staging.js';

const canvas = document.getElementById('race-screen');
const ctx = canvas.getContext('2d');

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createRace(trackIndex = 0, seed = 20261223) {
  const track = buildTrack(ALL_TRACKS[trackIndex]);
  const player = createPlayerKart();
  player.z = -SEGMENT_LENGTH * 18;
  player.totalProgress = player.z;
  player.x = 0.45;
  return {
    track, trackIndex, player,
    rivals: createRivalKarts(),
    state: 'title', time: 0, countdown: 3.2, lastCountdownStep: 4,
    totalLaps: 3, events: [], projectiles: [], hazards: [], particles: [],
    skyOffset: 0, message: null, random: seededRandom(seed),
    finishedAt: 0,
  };
}

let race = createRace(0);
const input = { up: false, down: false, left: false, right: false, drift: false };

function setMessage(text, color = '#ffd60a', seconds = 2.2) {
  race.message = { text, color, until: race.time + seconds };
}

function startCountdown() {
  const keepTrack = race.trackIndex;
  race = createRace(keepTrack, 20261223 + Math.floor(Math.random() * 100000));
  race.state = 'countdown';
  race.countdown = 3.2;
}

function handleRaceEvents() {
  for (const event of race.events) {
    if (event.type === 'item-pickup') { playItemJingle(); setMessage('ITEM GET!', '#7bf1a8', 1.1); }
    else if (event.type === 'coin') playCoinSound();
    else if (event.type === 'drift-boost') { playBoostWhoosh(); setMessage(`DRIFT BOOST x${event.tier}!`, '#4cc9f0', 1.2); }
    else if (event.type === 'boost-pad') playBoostWhoosh();
    else if (event.type === 'item-use' && (event.item === 'turbo' || event.item === 'triple' || event.item === 'star')) playBoostWhoosh();
    else if (event.type === 'spin-out' && event.isPlayer) { playSpinSound(); setMessage('SPUN OUT!', '#ff6b6b', 1.4); }
    else if (event.type === 'coconut-hit') setMessage(`${event.name} HIT!`, '#ffd60a', 1.4);
    else if (event.type === 'banana-hit') setMessage(`${event.name} SLIPPED!`, '#ffd60a', 1.4);
    else if (event.type === 'shield-block' && event.isPlayer) setMessage('SHIELD SAVED YOU!', '#4cc9f0', 1.4);
    else if (event.type === 'rival-coconut') {
      race.projectiles.push({
        kind: 'coconut', x: event.rival.x, z: event.rival.z - SEGMENT_LENGTH * 2,
        speed: Math.max(0, event.rival.speed - SEGMENT_LENGTH * 30), fromPlayer: false, life: 3,
      });
    } else if (event.type === 'lap') {
      if (event.lap === race.totalLaps) setMessage('FINAL LAP!', '#f72585', 2.4);
      else if (event.lap === race.totalLaps + 1) finishRace();
      else if (event.lap > 1) setMessage(`LAP ${event.lap}`, '#7bf1a8', 1.6);
    }
  }
  race.events = [];
}

function finishRace() {
  if (race.player.finished) return;
  race.player.finished = true;
  race.player.finishTime = race.time;
  race.state = 'finished';
  race.finishedAt = race.time;
  const place = playerPosition(race.player, race.rivals);
  playFinishFanfare(place === 1);
  spawnParticles(race, 'confetti', 90);
}

function updateRace(dt) {
  race.time += dt;
  race.skyOffset += (race.player.speed / MAX_SPEED) * dt * 26
    * (race.track.segments[Math.floor(Math.abs(race.player.z) / SEGMENT_LENGTH) % race.track.segments.length].curve || 0);

  if (race.state === 'countdown') {
    race.countdown -= dt;
    const step = Math.ceil(race.countdown);
    if (step !== race.lastCountdownStep && step >= 0) {
      race.lastCountdownStep = step;
      playCountdownBeep(step === 0);
    }
    if (race.countdown <= 0) {
      race.state = 'racing';
      setMessage('GO!', '#7bf1a8', 1.4);
    }
    updateParticles(race, dt);
    return;
  }
  if (race.state === 'title') {
    race.time += 0; // title scene holds still behind the poster text
    return;
  }

  const racing = race.state === 'racing';
  updatePlayerKart(race.player, race.track, racing ? input : { up: true, down: false, left: false, right: false, drift: false }, dt, race);
  for (const rival of race.rivals) updateRivalKart(rival, race.track, race.player, dt, race);
  updateProjectilesAndHazards(race.player, race.rivals, race, dt);
  respawnItemBoxes(race.track, race);
  if (racing) {
    checkItemBoxPickup(race.player, race.track, race, playerPosition(race.player, race.rivals));
    checkCoinPickup(race.player, race.track, race);
  }

  // Kart-to-kart bumps: gentle push apart, star power spins rivals.
  for (const rival of race.rivals) {
    if (Math.abs(rival.z - race.player.z) < SEGMENT_LENGTH * 1.1 && Math.abs(rival.x - race.player.x) < 0.42) {
      if (race.player.starTimer > 0 && rival.spinTimer <= 0) {
        rival.spinTimer = 1.15; rival.speed *= 0.25;
        setMessage(`${rival.name} BUMPED!`, '#ffea00', 1.2);
      } else {
        race.player.x += (race.player.x < rival.x ? -1 : 1) * dt * 1.4;
        if (race.player.speed > rival.speed) race.player.speed = Math.max(rival.speed, race.player.speed - MAX_SPEED * dt * 0.7);
      }
    }
  }

  if (race.player.drifting) {
    const kinds = ['smoke', 'spark-blue', 'spark-orange', 'spark-pink'];
    spawnParticles(race, kinds[race.player.driftTier], 2);
  }
  if (race.player.boostTimer > 0) spawnParticles(race, 'spark-orange', 1);
  updateParticles(race, dt);
  handleRaceEvents();
  updateEngineSound(race.player.speed / MAX_SPEED, racing || race.state === 'finished');
}

function drawPlayerKart() {
  const player = race.player;
  const bounce = player.bounce * Math.sin(race.time * 46) * 5;
  drawKart(ctx, VIEW_WIDTH / 2, VIEW_HEIGHT - 22 + bounce, 0.56, '#4361ee', '#ffd60a', {
    boosting: player.boostTimer > 0 || player.starTimer > 0,
    spinning: player.spinTimer > 0,
    shield: player.shieldTimer > 0,
    star: player.starTimer > 0,
    lean: player.steerVisual,
    time: race.time, wobble: 0,
  });
}

function drawFrame() {
  renderRaceWorld(ctx, race);
  drawPlayerKart();
  if (race.state === 'title') drawTitleScreen(ctx, race);
  else if (race.state === 'finished') drawFinishResults(ctx, race);
  else drawRaceHud(ctx, race, playerPosition(race.player, race.rivals));
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'drift', ShiftRight: 'drift', KeyX: 'drift',
};

window.addEventListener('keydown', (event) => {
  startAudioOnFirstInput();
  if (KEYMAP[event.code]) { input[KEYMAP[event.code]] = true; event.preventDefault(); }
  if (event.code === 'Space' || event.code === 'KeyE') {
    if (race.state === 'racing') usePlayerItem(race.player, race.rivals, race);
    event.preventDefault();
  }
  if (event.code === 'Enter') {
    if (race.state === 'title' || race.state === 'finished') startCountdown();
  }
  if (event.code === 'Digit1' && race.state === 'title') race = createRace(0);
  if (event.code === 'Digit2' && race.state === 'title') race = createRace(1);
  if (event.code === 'KeyM') race = createRace(race.trackIndex);
  if (event.code === 'KeyR' && race.state !== 'title') startCountdown();
});
window.addEventListener('keyup', (event) => {
  if (KEYMAP[event.code]) input[KEYMAP[event.code]] = false;
});
canvas.addEventListener('pointerdown', (event) => {
  startAudioOnFirstInput();
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) / rect.width;
  if (race.state === 'title' || race.state === 'finished') startCountdown();
  else if (px > 0.82 && event.clientY - rect.top < rect.height * 0.3) usePlayerItem(race.player, race.rivals, race);
  else input.up = true;
});
window.addEventListener('pointerup', () => { input.up = false; });

// Deterministic screenshot poses for the hand-in screenshots (?shot=cover etc).
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  race = stageScreenshotPose(shotName, createRace);
  drawFrame();
  window.__shotReady = true;
} else {
  let lastTime = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    updateRace(dt);
    drawFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
