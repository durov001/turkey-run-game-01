// Procedural WebAudio sounds — no audio files, so the game stays offline and
// the dossier stays small. Every sound is a named function, so the outline
// shows the sound design clearly.
// Audio starts on the first user gesture (browser autoplay policy), never on load.
let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return true;
  } catch (_e) {
    return false;
  }
}

function tone(freq, durMs, type, vol, slideTo) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + durMs / 1000);
    gain.gain.setValueAtTime(vol || 0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + durMs / 1000);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.02);
  } catch (_e) {}
}

function noiseBurst(durMs, vol, filterFreq) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * (durMs / 1000));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.value = vol || 0.4;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  } catch (_e) {}
}

// The turkey's own voice: two quick low gobbles.
export function gobble() {
  tone(180, 90, 'square', 0.35, 120);
  setTimeout(() => tone(150, 110, 'square', 0.35, 95), 110);
}

// A carving knife whistling past.
export function knifeWhoosh() {
  noiseBurst(180, 0.5, 2600);
}

// The farmer spots the turkey and shouts.
export function farmerShout() {
  tone(220, 140, 'sawtooth', 0.4, 330);
  setTimeout(() => tone(330, 120, 'sawtooth', 0.35, 220), 130);
}

// Caught: a sad little descending sting.
export function caughtSting() {
  tone(392, 160, 'triangle', 0.5, 370);
  setTimeout(() => tone(311, 160, 'triangle', 0.5, 294), 160);
  setTimeout(() => tone(233, 320, 'triangle', 0.5, 196), 320);
}

// Escaped: a bright little win jingle.
export function winJingle() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 180, 'triangle', 0.45), i * 130));
}

// GOBBLE BURST fanfare: a rising rush.
export function burstFanfare() {
  noiseBurst(320, 0.45, 900);
  tone(262, 320, 'sawtooth', 0.3, 784);
}

// Corn collected: a happy pop.
export function cornPop() {
  tone(880, 70, 'sine', 0.4, 1320);
}

// Jump: a light whoosh.
export function jumpWhoosh() {
  noiseBurst(120, 0.25, 1800);
}

// The stage-gate fence slams shut.
export function gateClang() {
  tone(98, 200, 'square', 0.5, 65);
  noiseBurst(120, 0.4, 500);
}
