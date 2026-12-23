// Track building: two scenic circuits made of road segments with curves and hills.
// Each segment knows its curve, height, roadside scenery, item boxes and boost pads.

export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2100;
export const RUMBLE_LENGTH = 3;

export const TRACK_SUNSET_COAST = {
  id: 'sunset-coast',
  name: 'Sunset Coast',
  tagline: 'Sea breeze, palm shade, one lighthouse shortcut',
  skyTop: '#3a1c71', skyMid: '#d76d77', skyLow: '#ffaf7b',
  sunColor: '#ffd93d', seaColor: '#1b9aaa', sandColor: '#f4d58d',
  grassLight: '#6fd598', grassDark: '#4cb944',
  roadLight: '#6c757d', roadDark: '#5a6268',
  mountainColor: '#5e548e', hillColor: '#2a9d8f',
  sections: [
    ['straight', 26, 0, 0], ['curve', 30, 2.2, 6], ['straight', 18, 0, -4],
    ['curve', 34, -3.4, 10], ['hill', 26, -1.2, 26], ['curve', 30, 4.2, -14],
    ['straight', 16, 0, -6], ['curve', 36, -2.6, 8], ['hill', 24, 1.6, 30],
    ['curve', 32, 3.6, -22], ['straight', 22, 0, -4], ['curve', 28, -4.4, 4],
  ],
};

export const TRACK_PALM_CANYON = {
  id: 'palm-canyon',
  name: 'Palm Canyon',
  tagline: 'Red rock walls, river bends, dust on every drift',
  skyTop: '#4361ee', skyMid: '#4cc9f0', skyLow: '#caf0f8',
  sunColor: '#fff3b0', seaColor: '#48cae4', sandColor: '#e9c46a',
  grassLight: '#e9c46a', grassDark: '#d9a441',
  roadLight: '#8d6e63', roadDark: '#795548',
  mountainColor: '#9d4edd', hillColor: '#bc4749',
  sections: [
    ['straight', 22, 0, 0], ['curve', 34, -4.6, 12], ['hill', 24, 2.0, 34],
    ['curve', 30, 3.2, -18], ['straight', 16, 0, -6], ['curve', 38, -3.8, 16],
    ['hill', 26, -1.6, 28], ['curve', 30, 4.8, -24], ['straight', 20, 0, -8],
    ['curve', 34, -2.8, 10], ['hill', 22, 1.2, 22], ['curve', 28, 4.0, -18],
  ],
};

export const ALL_TRACKS = [TRACK_SUNSET_COAST, TRACK_PALM_CANYON];

const SCENERY_KINDS = ['palm', 'palm', 'sign', 'rock', 'lamp', 'palm', 'bush', 'sign'];

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { x: 0, y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    sprites: [],
    itemBoxes: [],
    boostPad: false,
    coins: [],
    colorBand: Math.floor(n / RUMBLE_LENGTH) % 2,
  });
}

function easeInOut(a, b, t) { return a + (b - a) * ((-Math.cos(t * Math.PI) / 2) + 0.5); }

function addRoad(segments, enter, hold, leave, curve, hillY) {
  const startY = lastY(segments);
  const endY = startY + hillY * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

function decorateRoadside(segments, track) {
  for (let n = 8; n < segments.length; n += 2) {
    const seg = segments[n];
    const side = (n % 4 === 0) ? -1 : 1;
    const kind = SCENERY_KINDS[(n * 7 + track.id.length) % SCENERY_KINDS.length];
    seg.sprites.push({ kind, offset: side * (2.1 + ((n * 13) % 10) / 6), scale: 0.9 + ((n * 29) % 10) / 22 });
    if (n % 6 === 0) seg.sprites.push({ kind: 'palm', offset: -side * (3.4 + ((n * 11) % 10) / 5), scale: 1.15 });
    if (n % 46 === 20) seg.sprites.push({ kind: 'lighthouse', offset: -3.2, scale: 1.6 });
    if (n % 58 === 30) seg.sprites.push({ kind: 'grandstand', offset: 3.6, scale: 1.5 });
    if (n % 64 === 44) seg.sprites.push({ kind: 'balloon', offset: -4.5, scale: 1.3 });
  }
}

function placePickups(segments) {
  for (let n = 30; n < segments.length - 10; n += 44) {
    for (const off of [-0.55, 0, 0.55]) segments[n].itemBoxes.push({ offset: off, taken: false, respawnAt: 0 });
  }
  for (let n = 52; n < segments.length - 10; n += 72) {
    segments[n].boostPad = true;
    segments[n + 1].boostPad = true;
  }
  for (let n = 20; n < segments.length - 10; n += 38) {
    const off = ((n * 17) % 3 - 1) * 0.5;
    for (let k = 0; k < 5; k++) segments[n + k].coins.push({ offset: off, taken: false });
  }
}

export function buildTrack(trackDef) {
  const segments = [];
  for (const [kind, length, curve, hill] of trackDef.sections) {
    if (kind === 'straight') addRoad(segments, length, length, length, 0, hill);
    else if (kind === 'curve') addRoad(segments, length, length, length, curve, hill);
    else addRoad(segments, length, length, length, curve, hill);
  }
  decorateRoadside(segments, trackDef);
  placePickups(segments);
  const trackLength = segments.length * SEGMENT_LENGTH;
  // Flatten the seam so the loop joins smoothly at the start line.
  const seamY = segments[segments.length - 1].p2.world.y;
  for (let n = 0; n < segments.length; n++) {
    const t = n / segments.length;
    segments[n].p1.world.y -= seamY * t;
    segments[n].p2.world.y -= seamY * ((n + 1) / segments.length);
  }
  for (let n = 0; n < 6; n++) segments[n].startBand = true;
  return { def: trackDef, segments, trackLength };
}

export function findSegment(track, z) {
  const wrapped = ((z % track.trackLength) + track.trackLength) % track.trackLength;
  return track.segments[Math.floor(wrapped / SEGMENT_LENGTH) % track.segments.length];
}

export function wrapDistance(track, z) {
  return ((z % track.trackLength) + track.trackLength) % track.trackLength;
}
