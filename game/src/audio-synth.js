// Synthesized audio: engine hum that follows speed, countdown beeps, item
// jingles, boost whoosh and a finish fanfare. No audio files, all WebAudio.

let audioCtx = null;
let engineOsc = null;
let engineGain = null;

export function startAudioOnFirstInput() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audioCtx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = audioCtx.createGain();
    engineGain.gain.value = 0;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(audioCtx.destination);
    engineOsc.start();
  } catch { audioCtx = null; }
}

export function updateEngineSound(speedRatio, racing) {
  if (!audioCtx || !engineOsc) return;
  const t = audioCtx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.06);
  engineGain.gain.setTargetAtTime(racing ? 0.028 + speedRatio * 0.03 : 0, t, 0.1);
}

function tone(freq, startOffset, duration, type = 'square', volume = 0.06) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + startOffset;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + duration + 0.02);
}

export function playCountdownBeep(final) {
  tone(final ? 880 : 440, 0, final ? 0.5 : 0.18, 'square', 0.07);
}

export function playItemJingle() {
  tone(660, 0, 0.12); tone(880, 0.09, 0.12); tone(1320, 0.18, 0.2);
}

export function playCoinSound() { tone(1568, 0, 0.09, 'sine', 0.05); tone(2093, 0.06, 0.14, 'sine', 0.05); }

export function playBoostWhoosh() {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(180, t0);
  osc.frequency.exponentialRampToValueAtTime(720, t0 + 0.45);
  gain.gain.setValueAtTime(0.055, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + 0.55);
}

export function playSpinSound() {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(600, t0);
  osc.frequency.exponentialRampToValueAtTime(120, t0 + 0.6);
  gain.gain.setValueAtTime(0.07, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + 0.7);
}

export function playFinishFanfare(won) {
  const notes = won ? [523, 659, 784, 1047, 784, 1047] : [392, 523, 659, 784];
  notes.forEach((freq, i) => tone(freq, i * 0.16, 0.34, 'triangle', 0.08));
}
