// Items: rainbow item boxes, a comeback-weighted item roll, coconut shots,
// banana peels, turbo cans, sun stars and bubble shields.

import { SEGMENT_LENGTH, findSegment } from './track-sunset-coast.js';
import { spinOutKart } from './kart-physics-drift.js';

export const ITEM_CATALOG = {
  turbo:  { label: 'TURBO',  name: 'Turbo Can',    color: '#ff8500', glyph: '»' },
  coconut:{ label: 'COCONUT',name: 'Coconut',      color: '#8d5524', glyph: '●' },
  banana: { label: 'BANANA', name: 'Banana Peel',  color: '#ffd60a', glyph: '☾' },
  star:   { label: 'STAR',   name: 'Sun Star',     color: '#ffea00', glyph: '★' },
  shield: { label: 'SHIELD', name: 'Bubble Shield',color: '#4cc9f0', glyph: '○' },
  triple: { label: 'TRIPLE', name: 'Triple Turbo', color: '#f72585', glyph: '»»' },
};

export function rollItemForPosition(position, random) {
  const r = random();
  if (position === 1) return r < 0.4 ? 'banana' : r < 0.7 ? 'shield' : r < 0.9 ? 'coconut' : 'turbo';
  if (position <= 3) return r < 0.3 ? 'coconut' : r < 0.55 ? 'turbo' : r < 0.75 ? 'shield' : r < 0.9 ? 'banana' : 'star';
  if (position <= 5) return r < 0.3 ? 'turbo' : r < 0.55 ? 'star' : r < 0.75 ? 'coconut' : r < 0.9 ? 'triple' : 'shield';
  return r < 0.35 ? 'star' : r < 0.65 ? 'triple' : r < 0.85 ? 'turbo' : 'coconut';
}

export function checkItemBoxPickup(player, track, race, position) {
  if (player.item) return;
  const segment = findSegment(track, player.z);
  for (const box of segment.itemBoxes) {
    if (!box.taken && Math.abs(player.x - box.offset) < 0.42) {
      box.taken = true;
      box.respawnAt = race.time + 6;
      player.item = rollItemForPosition(position, race.random);
      race.events.push({ type: 'item-pickup', item: player.item });
      return;
    }
  }
}

export function respawnItemBoxes(track, race) {
  for (const seg of track.segments) {
    for (const box of seg.itemBoxes) {
      if (box.taken && race.time >= box.respawnAt) box.taken = false;
    }
  }
}

export function checkCoinPickup(player, track, race) {
  const segment = findSegment(track, player.z);
  for (const coin of segment.coins) {
    if (!coin.taken && Math.abs(player.x - coin.offset) < 0.4) {
      coin.taken = true;
      player.coins += 1;
      race.events.push({ type: 'coin', coins: player.coins });
    }
  }
}

export function usePlayerItem(player, rivals, race) {
  if (!player.item || player.spinTimer > 0) return;
  const item = player.item;
  player.item = null;
  if (item === 'turbo') player.boostTimer = Math.max(player.boostTimer, 1.5);
  else if (item === 'triple') player.boostTimer = Math.max(player.boostTimer, 3.2);
  else if (item === 'star') { player.starTimer = 6; player.boostTimer = Math.max(player.boostTimer, 6); }
  else if (item === 'shield') player.shieldTimer = 9;
  else if (item === 'coconut') {
    race.projectiles.push({ kind: 'coconut', x: player.x, z: player.z + SEGMENT_LENGTH * 2, speed: player.speed + SEGMENT_LENGTH * 46, fromPlayer: true, life: 4 });
  } else if (item === 'banana') {
    race.hazards.push({ kind: 'banana', x: player.x, z: player.z - SEGMENT_LENGTH * 2, life: 40, droppedAt: race.time });
  }
  race.events.push({ type: 'item-use', item });
}

export function updateProjectilesAndHazards(player, rivals, race, dt) {
  for (const shot of race.projectiles) {
    shot.z += shot.speed * dt;
    shot.life -= dt;
    if (shot.fromPlayer) {
      for (const rival of rivals) {
        if (Math.abs(rival.z - shot.z) < SEGMENT_LENGTH * 1.4 && Math.abs(rival.x - shot.x) < 0.55) {
          spinOutKart(rival, race, false);
          shot.life = 0;
          race.events.push({ type: 'coconut-hit', name: rival.name });
          break;
        }
      }
    } else if (Math.abs(player.z - shot.z) < SEGMENT_LENGTH * 1.4 && Math.abs(player.x - shot.x) < 0.55) {
      spinOutKart(player, race, true);
      shot.life = 0;
    }
  }
  race.projectiles = race.projectiles.filter((s) => s.life > 0);

  for (const hazard of race.hazards) {
    hazard.life -= dt;
    for (const rival of rivals) {
      if (hazard.life > 0 && Math.abs(rival.z - hazard.z) < SEGMENT_LENGTH && Math.abs(rival.x - hazard.x) < 0.45) {
        if (spinOutKart(rival, race, false)) race.events.push({ type: 'banana-hit', name: rival.name });
        hazard.life = 0;
      }
    }
    if (hazard.life > 0 && Math.abs(player.z - hazard.z) < SEGMENT_LENGTH && Math.abs(player.x - hazard.x) < 0.45 && player.speed > 0) {
      // Your own peel is harmless for the first moments after dropping it.
      if (race.time - (hazard.droppedAt || 0) > 2.5) { spinOutKart(player, race, true); hazard.life = 0; }
    }
  }
  race.hazards = race.hazards.filter((h) => h.life > 0);
}
