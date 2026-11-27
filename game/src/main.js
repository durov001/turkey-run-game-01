// ROAST RUN — boot, fixed-step loop, screens, and the ?shot= / ?autoplay /
// ?playtest hooks. The game is a plain 2D canvas runner: a turkey escapes
// becoming Thanksgiving dinner, chased by a farmer, dodging the oven and
// the carving knife across five stages from the farmyard to the kitchen.
import { FIELD_H, FIELD_W } from './config.js';
import { attachInput, createInput, endFrameInput } from './input.js';
import { ensureAudio } from './audio.js';
import { createWorld, startRun, stepWorld } from './world.js';
import { drawScene } from './render.js';
import {
  autopilotInput,
  injectStepWorld,
  playtestRun,
  stageShot,
} from './shots.js';

injectStepWorld(stepWorld);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const autoplay = params.get('autoplay');
const playtest = params.get('playtest');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createWorld(seed);
const input = createInput();
attachInput(input, canvas, () => ensureAudio());

// --- Headless playtest: run the real sim synchronously, write the result
// into the DOM and the title, then flag readiness. No rendering needed.
if (playtest) {
  const result = playtestRun(seed, playtest === 'reckless', 400000);
  const el = document.getElementById('playtest');
  el.textContent = JSON.stringify(result);
  document.title = `PLAYTEST ${result.screen} score=${result.score} dist=${result.distanceM}m time=${Math.floor(result.timeMs / 1000)}s`;
  window.__shotReady = true;
  window.__playtestResult = result;
} else if (shotName) {
  // --- Staged screenshot: one deterministic frame, then readiness.
  const staged = stageShot(shotName, seed);
  Object.assign(state, staged);
  drawScene(ctx, state);
  window.__shotReady = true;
} else {
  // --- Normal play (or autopilot demo) ---
  if (autoplay) {
    startRun(state);
  }
  let last = performance.now();
  let acc = 0;
  const STEP = 1000 / 60;
  let slideHeld = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dtMs = now - last;
    last = now;
    if (dtMs > 250) dtMs = 250;
    acc += dtMs;
    while (acc >= STEP) {
      acc -= STEP;
      if (autoplay) {
        const auto = autopilotInput(state);
        if (auto.slide) slideHeld += STEP;
        else slideHeld = 0;
        auto.slideHeldMs = slideHeld;
        Object.assign(input, auto);
      }
      if (input.pause) {
        if (state.screen === 'play') state.screen = 'paused';
        else if (state.screen === 'paused') state.screen = 'play';
      }
      if (input.restart && state.screen !== 'title') startRun(state);
      if (input.start && state.screen === 'title') startRun(state);
      if (state.screen === 'title' && input.jump) startRun(state);
      if ((state.screen === 'caught' || state.screen === 'escaped') && input.jump) {
        startRun(state);
      }
      stepWorld(state, STEP / 1000, input);
      endFrameInput(input, STEP);
    }
    drawScene(ctx, state);
    if (!window.__shotReady && state.screen !== 'title') window.__shotReady = true;
  }
  // Clicking the canvas starts / restarts (mouse play, per the bounty).
  canvas.addEventListener('pointerdown', () => {
    if (state.screen === 'title') startRun(state);
    else if (state.screen === 'caught' || state.screen === 'escaped') startRun(state);
  });
  requestAnimationFrame(frame);
}
