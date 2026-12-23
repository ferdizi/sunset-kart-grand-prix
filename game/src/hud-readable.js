// Clean readable HUD: big position and lap top-left, item slot top-right,
// speed bottom-right, a simple minimap bottom-left, centre race messages,
// the title screen and the finish results. Few elements, all large.

import { VIEW_WIDTH, VIEW_HEIGHT } from './render-scenic-world.js';
import { ITEM_CATALOG } from './items-boosts.js';
import { raceStandings } from './rival-ai-racers.js';

const FONT = 'Arial, Helvetica, sans-serif';

function panel(ctx, x, y, w, h, fill = 'rgba(20,16,48,0.62)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill(); ctx.stroke();
}

function bigText(ctx, text, x, y, size, color = '#ffffff', align = 'left') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 9);
  ctx.strokeStyle = 'rgba(20,10,40,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawRaceHud(ctx, race, position) {
  const { player } = race;
  // Position + lap, top-left, readable when shrunk.
  panel(ctx, 26, 24, 252, 118);
  bigText(ctx, `${position}`, 58, 74, 76, position === 1 ? '#ffd60a' : '#ffffff');
  bigText(ctx, '/8', 102, 96, 32, '#cfd8ff');
  bigText(ctx, `LAP ${Math.max(1, Math.min(player.lap, race.totalLaps))}/${race.totalLaps}`, 152, 52, 34, '#7bf1a8');
  bigText(ctx, formatRaceTime(race.time), 152, 98, 30, '#ffffff');

  // Item slot, top-right.
  panel(ctx, VIEW_WIDTH - 178, 24, 152, 118);
  if (player.item) {
    const item = ITEM_CATALOG[player.item];
    ctx.fillStyle = item.color;
    ctx.beginPath(); ctx.roundRect(VIEW_WIDTH - 158, 40, 112, 62, 14); ctx.fill();
    bigText(ctx, item.glyph, VIEW_WIDTH - 102, 72, 44, '#ffffff', 'center');
    bigText(ctx, item.label, VIEW_WIDTH - 102, 124, 27, '#ffffff', 'center');
  } else {
    bigText(ctx, '?', VIEW_WIDTH - 102, 70, 56, 'rgba(255,255,255,0.45)', 'center');
    bigText(ctx, 'NO ITEM', VIEW_WIDTH - 102, 124, 24, 'rgba(255,255,255,0.7)', 'center');
  }

  // Speed, bottom-right.
  const kmh = Math.round((player.speed / (200 * 62)) * 148);
  panel(ctx, VIEW_WIDTH - 238, VIEW_HEIGHT - 132, 212, 106);
  bigText(ctx, `${kmh}`, VIEW_WIDTH - 150, VIEW_HEIGHT - 82, 64, player.boostTimer > 0 ? '#ffd60a' : '#ffffff', 'center');
  bigText(ctx, 'km/h', VIEW_WIDTH - 62, VIEW_HEIGHT - 58, 26, '#cfd8ff', 'center');
  if (player.boostTimer > 0) bigText(ctx, 'BOOST!', VIEW_WIDTH - 132, VIEW_HEIGHT - 152, 34, '#ff9f1c', 'center');
  if (player.drifting && player.driftTier > 0) {
    const tierColors = ['', '#4cc9f0', '#ff9f1c', '#f72585'];
    bigText(ctx, `DRIFT x${player.driftTier}`, VIEW_WIDTH - 132, VIEW_HEIGHT - 152, 34, tierColors[player.driftTier], 'center');
  }

  // Coins, small under the position panel.
  bigText(ctx, `● ${player.coins}`, 44, 172, 32, '#ffd60a');

  drawMinimap(ctx, race);
  drawCentreMessage(ctx, race);
}

function drawMinimap(ctx, race) {
  const cx = 118, cy = VIEW_HEIGHT - 102, rx = 80, ry = 58;
  panel(ctx, 26, VIEW_HEIGHT - 212, 184, 186, 'rgba(20,16,48,0.45)');
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#5a6268'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.35, 0, Math.PI * 2); ctx.stroke();
  const plot = (progress, color, r) => {
    const t = ((progress % race.track.trackLength) + race.track.trackLength) % race.track.trackLength / race.track.trackLength;
    const ang = t * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(ang - 0.35) * rx;
    const py = cy + Math.sin(ang - 0.35) * ry;
    ctx.fillStyle = color;
    ctx.strokeStyle = '#111111'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  for (const rival of race.rivals) plot(rival.totalProgress, rival.color, 7);
  plot(race.player.totalProgress, '#ffffff', 10);
  bigText(ctx, race.track.def.name.toUpperCase(), cx, VIEW_HEIGHT - 196, 20, '#ffffff', 'center');
}

function drawCentreMessage(ctx, race) {
  if (race.message && race.time < race.message.until) {
    bigText(ctx, race.message.text, VIEW_WIDTH / 2, 196, 84, race.message.color || '#ffd60a', 'center');
  }
  if (race.state === 'countdown') {
    const step = Math.ceil(race.countdown);
    for (let i = 0; i < 3; i++) {
      const lit = race.countdown <= 3 - i;
      ctx.fillStyle = lit ? '#e63946' : 'rgba(40,40,60,0.8)';
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(VIEW_WIDTH / 2 + (i - 1) * 96, 150, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    bigText(ctx, step > 0 ? `${step}` : 'GO!', VIEW_WIDTH / 2, 262, 96, '#ffffff', 'center');
  }
}

export function formatRaceTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const tenth = Math.floor((seconds * 10) % 10);
  return `${m}:${String(s).padStart(2, '0')}.${tenth}`;
}

export function drawTitleScreen(ctx, race) {
  // Poster title over the live grid scene.
  ctx.fillStyle = 'rgba(43,16,85,0.28)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 250);
  bigText(ctx, 'SUNSET KART', VIEW_WIDTH / 2, 78, 104, '#ffd60a', 'center');
  bigText(ctx, 'GRAND PRIX', VIEW_WIDTH / 2, 168, 92, '#ffffff', 'center');
  bigText(ctx, 'drift · boost · win', VIEW_WIDTH / 2, 228, 36, '#7bf1a8', 'center');

  panel(ctx, VIEW_WIDTH / 2 - 330, VIEW_HEIGHT - 168, 660, 142);
  bigText(ctx, `Track: ${race.track.def.name}  (1 / 2 to change)`, VIEW_WIDTH / 2, VIEW_HEIGHT - 134, 33, '#ffffff', 'center');
  bigText(ctx, race.track.def.tagline, VIEW_WIDTH / 2, VIEW_HEIGHT - 98, 25, '#cfd8ff', 'center');
  bigText(ctx, 'ENTER  start race', VIEW_WIDTH / 2, VIEW_HEIGHT - 58, 38, '#ffd60a', 'center');
  bigText(ctx, 'Arrows/WASD drive · SHIFT drift · SPACE item', VIEW_WIDTH / 2, VIEW_HEIGHT - 24, 23, '#ffffff', 'center');
}

export function drawFinishResults(ctx, race) {
  const standings = raceStandings(race.player, race.rivals);
  const place = standings.findIndex((e) => e.isPlayer) + 1;
  ctx.fillStyle = 'rgba(20,10,45,0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  bigText(ctx, place === 1 ? 'YOU WIN!' : `FINISHED ${ordinal(place)}`, VIEW_WIDTH / 2, 92, 92, place === 1 ? '#ffd60a' : '#ffffff', 'center');
  panel(ctx, VIEW_WIDTH / 2 - 300, 152, 600, 420);
  standings.forEach((entry, i) => {
    const y = 196 + i * 48;
    if (entry.isPlayer) {
      ctx.fillStyle = 'rgba(255,214,10,0.28)';
      ctx.beginPath(); ctx.roundRect(VIEW_WIDTH / 2 - 284, y - 22, 568, 44, 10); ctx.fill();
    }
    bigText(ctx, `${i + 1}.`, VIEW_WIDTH / 2 - 252, y, 36, i === 0 ? '#ffd60a' : '#ffffff');
    if (entry.color) {
      ctx.fillStyle = entry.color;
      ctx.beginPath(); ctx.arc(VIEW_WIDTH / 2 - 196, y, 15, 0, Math.PI * 2); ctx.fill();
    }
    bigText(ctx, entry.isPlayer ? 'You' : entry.name, VIEW_WIDTH / 2 - 164, y, 36, '#ffffff');
    const timeText = entry.finished ? formatRaceTime(entry.finishTime) : 'racing…';
    bigText(ctx, timeText, VIEW_WIDTH / 2 + 252, y, 34, '#cfd8ff', 'right');
  });
  bigText(ctx, 'ENTER  race again      M  menu', VIEW_WIDTH / 2, VIEW_HEIGHT - 56, 34, '#ffd60a', 'center');
}

function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}
