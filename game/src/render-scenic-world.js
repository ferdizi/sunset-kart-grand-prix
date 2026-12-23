// Scenic renderer: sunset sky, sea and mountains behind a pseudo-3D road,
// big readable karts, palm trees, a lighthouse, the finish arch and particles.

import { SEGMENT_LENGTH, ROAD_WIDTH, findSegment, wrapDistance } from './track-sunset-coast.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
const CAMERA_HEIGHT = 1150;
const CAMERA_DEPTH = 0.84;
const DRAW_DISTANCE = 110;
const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function project(point, cameraX, cameraY, cameraZ) {
  const dz = point.world.z - cameraZ;
  point.camera.x = point.world.x - cameraX;
  point.camera.y = point.world.y - cameraY;
  point.camera.z = dz;
  point.screen.scale = CAMERA_DEPTH / Math.max(1, dz);
  point.screen.x = Math.round(VIEW_WIDTH / 2 + point.screen.scale * point.camera.x * VIEW_WIDTH / 2);
  point.screen.y = Math.round(VIEW_HEIGHT / 2 - point.screen.scale * point.camera.y * VIEW_HEIGHT / 2);
  point.screen.w = Math.round(point.screen.scale * ROAD_WIDTH * VIEW_WIDTH / 2);
}

export function drawSkyAndSea(ctx, track, skyOffset, time) {
  const def = track.def;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT * 0.62);
  sky.addColorStop(0, def.skyTop); sky.addColorStop(0.55, def.skyMid); sky.addColorStop(1, def.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Big low sun with a soft halo, the poster focal point.
  const sunX = VIEW_WIDTH * 0.72 - skyOffset * 0.25;
  const sunY = VIEW_HEIGHT * 0.34;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  halo.addColorStop(0, 'rgba(255,217,61,0.85)'); halo.addColorStop(1, 'rgba(255,217,61,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = def.sunColor;
  ctx.beginPath(); ctx.arc(sunX, sunY, 74, 0, Math.PI * 2); ctx.fill();

  // Clouds as chunky rounded bars.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 260 + 90 - skyOffset * (0.4 + i * 0.06)) % (VIEW_WIDTH + 320) + VIEW_WIDTH + 320) % (VIEW_WIDTH + 320) - 160;
    const cy = 52 + (i % 3) * 46;
    roundedBar(ctx, cx, cy, 150 + (i % 3) * 50, 26);
    roundedBar(ctx, cx + 34, cy - 18, 92, 24);
  }

  // Mountain ridge, then nearer green hills.
  ridge(ctx, VIEW_HEIGHT * 0.52, 120, skyOffset * 0.8, def.mountainColor, 0.9);
  ridge(ctx, VIEW_HEIGHT * 0.58, 74, skyOffset * 1.6 + 300, def.hillColor, 1.7);

  // Sea band on the horizon with sun glitter.
  ctx.fillStyle = def.seaColor;
  ctx.fillRect(0, VIEW_HEIGHT * 0.565, VIEW_WIDTH, VIEW_HEIGHT * 0.045);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 26; i++) {
    const gx = sunX - 130 + ((i * 47 + Math.floor(time * 30)) % 260);
    ctx.fillRect(gx, VIEW_HEIGHT * 0.572 + (i % 4) * 7, 22, 3);
  }
}

function roundedBar(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
}

function ridge(ctx, baseY, amp, offset, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW_WIDTH; x += 32) {
    const t = (x + offset) / 190;
    const y = baseY - Math.abs(Math.sin(t * seed) * amp) - Math.abs(Math.sin(t * 2.7 + seed)) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_WIDTH, baseY + 40); ctx.lineTo(0, baseY + 40);
  ctx.closePath(); ctx.fill();
}

function drawSegment(ctx, track, seg, x1, y1, w1, x2, y2, w2) {
  const def = track.def;
  const band = seg.colorBand === 0;
  ctx.fillStyle = band ? def.grassLight : def.grassDark;
  ctx.fillRect(0, y2, VIEW_WIDTH, y1 - y2);
  const r1 = w1 / 7, r2 = w2 / 7;
  const curb = band ? '#e63946' : '#ffffff';
  polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, curb);
  polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, curb);
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, band ? def.roadLight : def.roadDark);
  if (seg.startBand) {
    const cells = 8;
    for (let i = 0; i < cells; i++) {
      const a1 = x1 - w1 + (2 * w1 * i) / cells, a2 = x1 - w1 + (2 * w1 * (i + 1)) / cells;
      const b1 = x2 - w2 + (2 * w2 * i) / cells, b2 = x2 - w2 + (2 * w2 * (i + 1)) / cells;
      polygon(ctx, a1, y1, a2, y1, b2, y2, b1, y2, (i + seg.index) % 2 ? '#111111' : '#ffffff');
    }
  } else if (band) {
    const l1 = w1 / 40, l2 = w2 / 40;
    polygon(ctx, x1 - l1, y1, x1 + l1, y1, x2 + l2, y2, x2 - l2, y2, 'rgba(255,255,255,0.85)');
  }
  if (seg.boostPad) {
    const p1 = w1 * 0.52, p2 = w2 * 0.52;
    polygon(ctx, x1 - p1, y1, x1 + p1, y1, x2 + p2, y2, x2 - p2, y2, '#ffb703');
    polygon(ctx, x1 - p1 * 0.55, y1, x1 + p1 * 0.55, y1, x2 + p2 * 0.55, y2, x2 - p2 * 0.55, y2, '#fb8500');
  }
}

export function renderRaceWorld(ctx, race) {
  const { track, player } = race;
  drawSkyAndSea(ctx, track, race.skyOffset, race.time);

  const baseSegment = findSegment(track, player.z);
  const basePercent = (wrapDistance(track, player.z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = findSegment(track, player.z + PLAYER_Z);
  const playerPercent = ((player.z + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;

  let maxY = VIEW_HEIGHT;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const drawn = [];

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = track.segments[(baseSegment.index + n) % track.segments.length];
    const looped = seg.index < baseSegment.index;
    const fog = Math.pow(n / DRAW_DISTANCE, 2) * 0.55;
    const cameraZ = wrapDistance(track, player.z) - (looped ? track.trackLength : 0);
    project(seg.p1, player.x * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, cameraZ);
    project(seg.p2, player.x * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, cameraZ);
    x += dx;
    dx += seg.curve;
    seg.looped = looped;
    seg.fog = fog;
    seg.clip = maxY;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawSegment(ctx, track, seg, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w, seg.p2.screen.x, seg.p2.screen.y, seg.p2.screen.w);
    if (fog > 0.02) {
      ctx.fillStyle = `rgba(255,175,123,${fog * 0.5})`;
      ctx.fillRect(0, seg.p2.screen.y, VIEW_WIDTH, seg.p1.screen.y - seg.p2.screen.y);
    }
    maxY = seg.p1.screen.y;
    drawn.push(seg);
  }

  // Sprites, pickups and rival karts, far to near.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    const destX = seg.p1.screen.x;
    const destY = seg.p1.screen.y;
    for (const sprite of seg.p1.camera.z > 420 ? seg.sprites : []) {
      const sx = destX + scale * sprite.offset * ROAD_WIDTH * VIEW_WIDTH / 2;
      drawRoadsideSprite(ctx, sprite.kind, sx, destY, scale * sprite.scale, seg.clip);
    }
    for (const box of seg.itemBoxes) {
      if (!box.taken) drawItemBox(ctx, destX + scale * box.offset * ROAD_WIDTH * VIEW_WIDTH / 2, destY, scale, race.time);
    }
    for (const coin of seg.coins) {
      if (!coin.taken) drawCoin(ctx, destX + scale * coin.offset * ROAD_WIDTH * VIEW_WIDTH / 2, destY, scale, race.time);
    }
    if (seg.index === 2) drawFinishArch(ctx, destX, destY, scale);
    for (const rival of race.rivals) {
      const rivalSeg = findSegment(track, rival.z);
      if (rivalSeg.index === seg.index) {
        const pct = ((rival.z % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH / SEGMENT_LENGTH;
        const rx = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct
          + scale * rival.x * ROAD_WIDTH * VIEW_WIDTH / 2;
        const ry = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
        drawKart(ctx, rx, ry, scale * ROAD_WIDTH * 0.33, rival.color, rival.helmet, {
          name: rival.name, boosting: rival.boostTimer > 0 || rival.starTimer > 0,
          spinning: rival.spinTimer > 0, shield: rival.shieldTimer > 0,
          star: rival.starTimer > 0, time: race.time, wobble: rival.wobble,
        });
      }
    }
    for (const hazard of race.hazards) {
      if (findSegment(track, hazard.z).index === seg.index) {
        drawBananaPeel(ctx, destX + scale * hazard.x * ROAD_WIDTH * VIEW_WIDTH / 2, destY, scale);
      }
    }
    for (const shot of race.projectiles) {
      if (findSegment(track, shot.z).index === seg.index) {
        drawCoconutShot(ctx, destX + scale * shot.x * ROAD_WIDTH * VIEW_WIDTH / 2, destY, scale);
      }
    }
  }

  drawParticles(ctx, race);
  return { playerSegment, speedRatio: player.speed / (SEGMENT_LENGTH * 62) };
}

function clipTo(ctx, clipY, draw) {
  if (clipY >= VIEW_HEIGHT) { draw(); return; }
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW_WIDTH, clipY); ctx.clip();
  draw();
  ctx.restore();
}

function drawRoadsideSprite(ctx, kind, x, groundY, scale, clipY) {
  const s = scale * ROAD_WIDTH * VIEW_WIDTH * 0.36;
  if (s < 2) return;
  clipTo(ctx, clipY, () => {
    if (kind === 'palm') drawPalmTree(ctx, x, groundY, s);
    else if (kind === 'sign') drawArrowSign(ctx, x, groundY, s);
    else if (kind === 'rock') drawRock(ctx, x, groundY, s);
    else if (kind === 'lamp') drawLamp(ctx, x, groundY, s);
    else if (kind === 'bush') drawBush(ctx, x, groundY, s);
    else if (kind === 'lighthouse') drawLighthouse(ctx, x, groundY, s);
    else if (kind === 'grandstand') drawGrandstand(ctx, x, groundY, s);
    else if (kind === 'balloon') drawBalloon(ctx, x, groundY, s);
  });
}

function drawPalmTree(ctx, x, y, s) {
  ctx.strokeStyle = '#8d5524';
  ctx.lineWidth = Math.max(2, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + s * 0.06, y - s * 0.34, x + s * 0.16, y - s * 0.52);
  ctx.stroke();
  const topX = x + s * 0.16, topY = y - s * 0.52;
  ctx.strokeStyle = '#1b873b';
  ctx.lineWidth = Math.max(2, s * 0.035);
  for (let i = 0; i < 6; i++) {
    const ang = Math.PI * (0.08 + i * 0.17);
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(topX + Math.cos(ang) * s * 0.3, topY - Math.sin(ang) * s * 0.22,
      topX + Math.cos(ang) * s * 0.44, topY - Math.sin(ang) * s * 0.1 + s * 0.12);
    ctx.stroke();
  }
  ctx.fillStyle = '#6f4518';
  ctx.beginPath(); ctx.arc(topX - s * 0.04, topY + s * 0.03, s * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(topX + s * 0.05, topY + s * 0.04, s * 0.04, 0, Math.PI * 2); ctx.fill();
}

function drawArrowSign(ctx, x, y, s) {
  ctx.fillStyle = '#6c757d';
  ctx.fillRect(x - s * 0.02, y - s * 0.34, s * 0.04, s * 0.34);
  ctx.fillStyle = '#ffd60a';
  ctx.strokeStyle = '#111111'; ctx.lineWidth = Math.max(1.5, s * 0.015);
  ctx.beginPath(); ctx.roundRect(x - s * 0.2, y - s * 0.52, s * 0.4, s * 0.2, s * 0.03); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.11, y - s * 0.47); ctx.lineTo(x + s * 0.05, y - s * 0.47);
  ctx.lineTo(x + s * 0.05, y - s * 0.52); ctx.lineTo(x + s * 0.14, y - s * 0.42);
  ctx.lineTo(x + s * 0.05, y - s * 0.32); ctx.lineTo(x + s * 0.05, y - s * 0.37);
  ctx.lineTo(x - s * 0.11, y - s * 0.37); ctx.closePath(); ctx.fill();
}

function drawRock(ctx, x, y, s) {
  ctx.fillStyle = '#8a817c';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.22, y); ctx.lineTo(x - s * 0.12, y - s * 0.26);
  ctx.lineTo(x + s * 0.08, y - s * 0.34); ctx.lineTo(x + s * 0.24, y - s * 0.1);
  ctx.lineTo(x + s * 0.26, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.12, y - s * 0.26); ctx.lineTo(x + s * 0.08, y - s * 0.34);
  ctx.lineTo(x + s * 0.1, y - s * 0.12); ctx.lineTo(x - s * 0.04, y - s * 0.08);
  ctx.closePath(); ctx.fill();
}

function drawLamp(ctx, x, y, s) {
  ctx.strokeStyle = '#343a40'; ctx.lineWidth = Math.max(2, s * 0.03);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 0.58); ctx.stroke();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath(); ctx.arc(x, y - s * 0.62, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#343a40'; ctx.lineWidth = Math.max(1.5, s * 0.015);
  ctx.stroke();
}

function drawBush(ctx, x, y, s) {
  ctx.fillStyle = '#1b873b';
  for (const [ox, oy, r] of [[-0.14, -0.1, 0.16], [0.02, -0.18, 0.2], [0.17, -0.09, 0.14]]) {
    ctx.beginPath(); ctx.arc(x + s * ox, y + s * oy, s * r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ff5d8f';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(x + s * (-0.16 + i * 0.09), y - s * (0.14 + (i % 2) * 0.08), s * 0.025, 0, Math.PI * 2); ctx.fill();
  }
}

function drawLighthouse(ctx, x, y, s) {
  const w = s * 0.3, h = s * 1.15;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
    const yy = y - (h * i) / 5, hh = h / 5;
    const inset = (i / 5) * w * 0.18;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + inset, yy); ctx.lineTo(x + w / 2 - inset, yy);
    ctx.lineTo(x + w / 2 - inset - w * 0.04, yy - hh); ctx.lineTo(x - w / 2 + inset + w * 0.04, yy - hh);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#212529';
  ctx.fillRect(x - w * 0.3, y - h - s * 0.14, w * 0.6, s * 0.14);
  ctx.fillStyle = '#ffe66d';
  ctx.fillRect(x - w * 0.18, y - h - s * 0.11, w * 0.36, s * 0.08);
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.38, y - h - s * 0.14); ctx.lineTo(x, y - h - s * 0.3); ctx.lineTo(x + w * 0.38, y - h - s * 0.14);
  ctx.closePath(); ctx.fill();
}

function drawGrandstand(ctx, x, y, s) {
  ctx.fillStyle = '#4361ee';
  ctx.fillRect(x - s * 0.55, y - s * 0.62, s * 1.1, s * 0.62);
  ctx.fillStyle = '#f72585';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.65, y - s * 0.62); ctx.lineTo(x, y - s * 0.92); ctx.lineTo(x + s * 0.65, y - s * 0.62);
  ctx.closePath(); ctx.fill();
  const crowd = ['#ffd166', '#06d6a0', '#ffffff', '#ff9f1c', '#4cc9f0'];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      ctx.fillStyle = crowd[(row * 12 + col * 7) % crowd.length];
      ctx.beginPath();
      ctx.arc(x - s * 0.46 + col * s * 0.084, y - s * 0.52 + row * s * 0.13, s * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBalloon(ctx, x, y, s) {
  const by = y - s * 1.05;
  const stripes = ['#e63946', '#ffd60a', '#118ab2', '#06d6a0'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = stripes[i];
    ctx.beginPath();
    ctx.ellipse(x, by, s * (0.34 - i * 0.07), s * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#343a40'; ctx.lineWidth = Math.max(1.5, s * 0.012);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.14, by + s * 0.34); ctx.lineTo(x - s * 0.08, by + s * 0.58);
  ctx.moveTo(x + s * 0.14, by + s * 0.34); ctx.lineTo(x + s * 0.08, by + s * 0.58);
  ctx.stroke();
  ctx.fillStyle = '#8d5524';
  ctx.fillRect(x - s * 0.11, by + s * 0.58, s * 0.22, s * 0.16);
}

export function drawFinishArch(ctx, x, groundY, scale) {
  const w = scale * ROAD_WIDTH * VIEW_WIDTH / 2;
  if (w < 30) return;
  const postH = w * 0.62;
  ctx.fillStyle = '#212529';
  ctx.fillRect(x - w - w * 0.045, groundY - postH, w * 0.09, postH);
  ctx.fillRect(x + w - w * 0.045, groundY - postH, w * 0.09, postH);
  // Checkered banner with the race name, readable from far away.
  const bannerH = w * 0.17;
  const bannerY = groundY - postH - bannerH * 0.4;
  ctx.fillStyle = '#111111';
  ctx.fillRect(x - w - w * 0.07, bannerY, (w + w * 0.07) * 2, bannerH);
  const cells = 16;
  for (let i = 0; i < cells; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#111111';
    ctx.fillRect(x - w - w * 0.07 + ((w + w * 0.07) * 2 * i) / cells, bannerY, ((w + w * 0.07) * 2) / cells, bannerH * 0.22);
    ctx.fillStyle = i % 2 ? '#111111' : '#ffffff';
    ctx.fillRect(x - w - w * 0.07 + ((w + w * 0.07) * 2 * i) / cells, bannerY + bannerH * 0.78, ((w + w * 0.07) * 2) / cells, bannerH * 0.22);
  }
  ctx.fillStyle = '#ffd60a';
  ctx.font = `900 ${Math.max(10, bannerH * 0.42)}px Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SUNSET GP', x, bannerY + bannerH * 0.52);
  // Flags on top.
  for (const side of [-1, 1]) {
    const fx = x + side * (w + w * 0.02);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, w * 0.012);
    ctx.beginPath(); ctx.moveTo(fx, bannerY); ctx.lineTo(fx, bannerY - bannerH * 0.75); ctx.stroke();
    ctx.fillStyle = side < 0 ? '#e63946' : '#118ab2';
    ctx.beginPath();
    ctx.moveTo(fx, bannerY - bannerH * 0.75);
    ctx.lineTo(fx + side * bannerH * 0.85, bannerY - bannerH * 0.52);
    ctx.lineTo(fx, bannerY - bannerH * 0.3);
    ctx.closePath(); ctx.fill();
  }
}

function drawItemBox(ctx, x, groundY, scale, time) {
  const s = scale * ROAD_WIDTH * VIEW_WIDTH * 0.06;
  if (s < 4) return;
  const bob = Math.sin(time * 3 + x * 0.01) * s * 0.06;
  const cy = groundY - s * 0.42 + bob;
  const hue = (time * 140 + x) % 360;
  ctx.save();
  ctx.translate(x, cy);
  ctx.rotate(Math.sin(time * 2.2) * 0.12);
  ctx.fillStyle = `hsla(${hue}, 95%, 62%, 0.92)`;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, s * 0.05);
  ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${s * 0.72}px Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.04);
  ctx.restore();
}

function drawCoin(ctx, x, groundY, scale, time) {
  const s = scale * ROAD_WIDTH * VIEW_WIDTH * 0.055;
  if (s < 3) return;
  const squash = Math.abs(Math.sin(time * 4 + x * 0.02));
  ctx.fillStyle = '#ffd60a';
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = Math.max(1.5, s * 0.06);
  ctx.beginPath();
  ctx.ellipse(x, groundY - s * 0.55, s * (0.16 + squash * 0.3), s * 0.46, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
}

function drawBananaPeel(ctx, x, groundY, scale) {
  const s = scale * ROAD_WIDTH * VIEW_WIDTH * 0.055;
  if (s < 3) return;
  ctx.fillStyle = '#ffd60a';
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = Math.max(1.5, s * 0.05);
  for (const ang of [-0.8, -0.25, 0.3, 0.85]) {
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(ang) * s * 0.3, groundY - s * 0.14, s * 0.13, s * 0.3, ang, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

function drawCoconutShot(ctx, x, groundY, scale) {
  const s = scale * ROAD_WIDTH * VIEW_WIDTH * 0.045;
  if (s < 3) return;
  ctx.fillStyle = '#6f4518';
  ctx.beginPath(); ctx.arc(x, groundY - s * 0.4, s * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x - s * 0.14, groundY - s * 0.54, s * 0.1, 0, Math.PI * 2); ctx.fill();
}

export function drawKart(ctx, x, groundY, scale, bodyColor, helmetColor, opts = {}) {
  const w = scale * VIEW_WIDTH * 0.34;
  if (w < 5) return;
  const h = w * 0.72;
  const bounce = Math.sin((opts.time || 0) * 18 + (opts.wobble || 0)) * h * 0.012;
  const y = groundY + bounce;
  ctx.save();
  ctx.translate(x, y);
  if (opts.spinning) ctx.rotate(Math.sin((opts.time || 0) * 22) * 0.5);
  if (opts.lean) ctx.rotate(opts.lean * 0.09);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, h * 0.03, w * 0.52, h * 0.1, 0, 0, Math.PI * 2); ctx.fill();

  if (opts.boosting) {
    for (const side of [-1, 1]) {
      const flame = h * (0.34 + Math.sin((opts.time || 0) * 40 + side) * 0.1);
      const grad = ctx.createLinearGradient(0, -h * 0.18, 0, flame);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, '#ffd60a'); grad.addColorStop(1, 'rgba(251,133,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(side * w * 0.2 - w * 0.07, -h * 0.16);
      ctx.lineTo(side * w * 0.2 + w * 0.07, -h * 0.16);
      ctx.lineTo(side * w * 0.2, flame);
      ctx.closePath(); ctx.fill();
    }
  }

  // Rear wheels, big and chunky
  ctx.fillStyle = '#141414';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.roundRect(side * w * 0.5 - w * 0.13, -h * 0.42, w * 0.26, h * 0.42, w * 0.07); ctx.fill();
    ctx.fillStyle = '#e9ecef';
    ctx.beginPath(); ctx.arc(side * w * 0.5, -h * 0.2, w * 0.065, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#141414';
  }
  // Kart body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(1.5, w * 0.012);
  ctx.beginPath(); ctx.roundRect(-w * 0.42, -h * 0.52, w * 0.84, h * 0.42, w * 0.12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.roundRect(-w * 0.42, -h * 0.52, w * 0.84, h * 0.13, w * 0.06); ctx.fill();
  // Low rear spoiler behind the driver
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-w * 0.5, -h * 0.66, w * 1.0, h * 0.1);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-w * 0.34, -h * 0.57, w * 0.07, h * 0.18);
  ctx.fillRect(w * 0.27, -h * 0.57, w * 0.07, h * 0.18);
  // Exhausts
  ctx.fillStyle = '#495057';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * w * 0.2, -h * 0.17, w * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#212529';
    ctx.beginPath(); ctx.arc(side * w * 0.2, -h * 0.17, w * 0.032, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#495057';
  }
  // Driver: suit in kart colour, arms to the wheel, smaller helmet with visor
  ctx.fillStyle = bodyColor;
  ctx.beginPath(); ctx.roundRect(-w * 0.19, -h * 0.76, w * 0.38, h * 0.34, w * 0.1); ctx.fill();
  ctx.strokeStyle = bodyColor; ctx.lineWidth = w * 0.085; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.17, -h * 0.66); ctx.lineTo(-w * 0.32, -h * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.17, -h * 0.66); ctx.lineTo(w * 0.32, -h * 0.5); ctx.stroke();
  ctx.fillStyle = helmetColor;
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = Math.max(1.5, w * 0.012);
  ctx.beginPath(); ctx.arc(0, -h * 0.9, w * 0.155, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.roundRect(-w * 0.038, -h * 1.05, w * 0.076, h * 0.22, w * 0.03); ctx.fill();
  ctx.fillStyle = '#212529';
  ctx.beginPath(); ctx.roundRect(-w * 0.125, -h * 0.95, w * 0.25, h * 0.085, w * 0.035); ctx.fill();

  if (opts.shield) {
    ctx.strokeStyle = 'rgba(76,201,240,0.9)';
    ctx.fillStyle = 'rgba(76,201,240,0.18)';
    ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (opts.star) {
    ctx.fillStyle = 'rgba(255,234,0,0.35)';
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.66, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  if (opts.name && w > 46) {
    ctx.font = `800 ${Math.min(30, Math.max(13, w * 0.16))}px Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    const labelY = groundY - h * 1.32;
    ctx.strokeText(opts.name, x, labelY);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(opts.name, x, labelY);
  }
}

export function spawnParticles(race, kind, count) {
  for (let i = 0; i < count; i++) {
    race.particles.push({
      kind,
      x: VIEW_WIDTH / 2 + (race.random() * 2 - 1) * 90,
      y: kind === 'confetti' ? 110 + race.random() * 320 : VIEW_HEIGHT - 70 + race.random() * 30,
      vx: (race.random() * 2 - 1) * 160,
      vy: -40 - race.random() * 130,
      life: 0.5 + race.random() * 0.5,
      size: 5 + race.random() * 11,
    });
  }
}

function drawParticles(ctx, race) {
  for (const p of race.particles) {
    const alpha = Math.max(0, Math.min(1, p.life * 1.6));
    if (p.kind === 'smoke') ctx.fillStyle = `rgba(240,240,240,${alpha * 0.75})`;
    else if (p.kind === 'spark-blue') ctx.fillStyle = `rgba(76,201,240,${alpha})`;
    else if (p.kind === 'spark-orange') ctx.fillStyle = `rgba(255,150,0,${alpha})`;
    else if (p.kind === 'spark-pink') ctx.fillStyle = `rgba(247,37,133,${alpha})`;
    else if (p.kind === 'confetti') ctx.fillStyle = `hsla(${Math.floor(p.x * 7 + p.y * 3) % 360}, 95%, 62%, ${alpha})`;
    else ctx.fillStyle = `rgba(255,214,10,${alpha})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
}

export function updateParticles(race, dt) {
  for (const p of race.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 60 * dt; p.life -= dt;
  }
  race.particles = race.particles.filter((p) => p.life > 0);
}
