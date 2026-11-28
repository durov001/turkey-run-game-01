// Staged screenshot scenes (?shot=) and the autopilot used for playtesting.
// A staged shot builds a deterministic world state, draws one frame, and
// sets window.__shotReady — the numbers on the HUD always come from the
// same scoring formula as the live game, never typed by hand.
import { LANES, TURKEY_X, computeScore } from './config.js';
import { FARMER_CHASE, FARMER_SEARCH, FARMER_SPOTTED } from './farmer.js';
import { createWorld } from './world.js';

// The autopilot: look ahead, dodge, jump, slide, burst. It plays the real
// game through the real input, so a playtest proves the game is winnable.
export function autopilotInput(state) {
  const input = {
    left: false,
    right: false,
    jump: false,
    slide: false,
    slideHeldMs: 0,
    burst: false,
    pause: false,
    restart: false,
    start: false,
    clickLane: 0,
    clickJump: false,
  };
  const t = state.turkey;
  if (state.screen !== 'play' || t.hidden) return input;
  // The stage-gate fence comes first: be in the gap lane before it arrives.
  if (state.gate && state.gate.x < 760 && state.gate.x > TURKEY_X) {
    if (t.lane < state.gate.gapLane) input.right = true;
    else if (t.lane > state.gate.gapLane) input.left = true;
    return input;
  }
  // Burst when the farmer is nearly on the turkey.
  if (state.burst >= 100 && state.farmerGap < 4) {
    input.burst = true;
    return input;
  }
  // Nearest threat in the turkey's lane.
  const threats = state.hazards
    .filter((h) => h.x > TURKEY_X - 40 && h.x < TURKEY_X + 340)
    .sort((a, b) => a.x - b.x);
  for (const h of threats) {
    if (h.kind === 'oven') {
      if (h.x - TURKEY_X < 190 && t.grounded) input.jump = true;
      return input;
    }
    if (h.lane !== t.lane) continue;
    if (h.kind === 'rack') {
      if (h.x - TURKEY_X < 170 && t.grounded) input.slide = true;
      return input;
    }
    if (h.kind === 'knife' || h.kind === 'counterknife') {
      // Falling knife: leave the lane if a neighbour lane is clear.
      const safe = [0, 1, 2].find(
        (l) =>
          l !== t.lane &&
          !state.hazards.some(
            (o) => o.lane === l && o.x > TURKEY_X - 40 && o.x < TURKEY_X + 300,
          ),
      );
      if (safe !== undefined) {
        if (safe < t.lane) input.left = true;
        else input.right = true;
      }
      return input;
    }
    // Ground hazard: jump if close, else sidestep.
    if (h.x - TURKEY_X < 175) {
      if (t.grounded) input.jump = true;
      return input;
    }
  }
  return input;
}

// Run the sim headlessly (no rendering) with the autopilot until the run
// ends or the time cap hits. Returns the run's result for playtesting.
export function playtestRun(seed, reckless, capMs) {
  const state = createWorld(seed);
  state.screen = 'play';
  let slideHeld = 0;
  const dt = 1 / 60;
  const cap = capMs || 400000;
  while (state.screen === 'play' && state.time < cap) {
    const input = reckless
      ? {
          left: false, right: false, jump: false, slide: false, slideHeldMs: 0,
          burst: false, pause: false, restart: false, start: false,
          clickLane: 0, clickJump: false,
        }
      : autopilotInput(state);
    if (input.slide) slideHeld += 1000 / 60;
    else slideHeld = 0;
    input.slideHeldMs = slideHeld;
    // stepWorld is imported by main.js; here we call it through the world module.
    stepWorldRef(state, dt, input);
  }
  return {
    screen: state.screen,
    reason: state.result ? state.result.reason : null,
    distanceM: Math.floor(state.distanceM),
    score: computeScore(state),
    feathers: state.feathers,
    corn: state.corn,
    cranberry: state.cranberry,
    nearMiss: state.nearMiss,
    burstsUsed: state.burstsUsed,
    timeMs: Math.floor(state.time),
  };
}

// stepWorld is injected by main.js to avoid a circular import.
let stepWorldRef = () => {
  throw new Error('stepWorld not injected');
};
export function injectStepWorld(fn) {
  stepWorldRef = fn;
}

// --- Staged shots ---
function baseStaged(seed, distanceM, stageExtras) {
  const state = createWorld(seed);
  state.screen = 'play';
  state.distanceM = distanceM;
  state.stageIndex = Math.min(4, Math.floor(distanceM / 400));
  state.stagesCleared = Math.floor(distanceM / 400);
  state.speed = 8.2;
  Object.assign(state, stageExtras);
  state.score = computeScore(state);
  return state;
}

// The cover: stage 5 KITCHEN, ~1,850 m, the climax frame — the turkey
// BIG and visibly airborne over a WIDE glowing grate, the farmer right on
// its tail having just SPOTTED it, knives in flight, the oven lit.
export function stageCover(seed) {
  const state = baseStaged(seed, 1850, {
    corn: 24,
    cranberry: 4,
    nearMiss: 6,
    feathers: 3,
    burst: 70,
    farmerGap: 4,
  });
  state.turkeyScale = 1.6;
  state.farmer.state = FARMER_SPOTTED;
  // Front lane, high jump over the wide grate at x=300: the turkey's feet
  // (612 - 80 = 532) clear the grate top (570) by 38 px — visibly airborne.
  state.turkey.lane = 2;
  state.turkey.jumpY = 80;
  state.turkey.grounded = false;
  state.turkey.runPhase = 1.1;
  state.hazards = [
    { kind: 'oven', lane: -1, x: 300, passed: false, hit: false, w: 320 },
    { kind: 'knife', lane: 0, x: 560, y: 320, vy: 600, passed: false, hit: false, spin: 0.4 },
    { kind: 'knife', lane: 2, x: 700, y: 150, vy: 640, passed: false, hit: false, spin: 1.1 },
    { kind: 'counterknife', lane: 1, x: 880, y: 250, vy: 620, passed: false, hit: false, spin: 0.8 },
    { kind: 'knife', lane: 0, x: 1020, y: 310, vy: 600, passed: false, hit: false, spin: 1.4 },
  ];
  state.pickups = [
    { kind: 'corn', lane: 1, x: 460, y: LANES[1] - 30, taken: false, bob: 0.5 },
    { kind: 'corn', lane: 1, x: 524, y: LANES[1] - 30, taken: false, bob: 1.2 },
    { kind: 'cranberry', lane: 1, x: 640, y: LANES[1] - 120, taken: false, bob: 2.1 },
  ];
  return state;
}

// The hide moment: stage 2 Barn, the turkey in a haystack with tail and eyes
// peeking out, a big HIDDEN label, the farmer SEARCHING with a "?".
export function stageHide(seed) {
  const state = baseStaged(seed, 640, {
    corn: 8,
    cranberry: 1,
    nearMiss: 2,
    feathers: 3,
    burst: 40,
    farmerGap: 5,
  });
  state.farmer.state = FARMER_SEARCH;
  state.turkey.lane = 1;
  state.turkey.hidden = true;
  state.turkey.hideMs = 2500;
  const stack = { lane: 1, x: TURKEY_X, w: 150 };
  state.haystacks = [stack];
  state.turkey.hideStack = stack;
  // The next stage-gate fence glimpsed at the right: the run continues.
  state.gate = { x: 1080, gapLane: 1 };
  state.hazards = [
    { kind: 'pumpkin', lane: 0, x: 720, y: LANES[0], passed: false, hit: false, spin: 1.0 },
  ];
  state.pickups = [
    { kind: 'corn', lane: 2, x: 500, y: LANES[2] - 30, taken: false, bob: 0.8 },
  ];
  return state;
}

// The end screen, ESCAPED: out the kitchen door, stats and restart.
// burstsUsed 3 matches the autopilot's real escaped run (3 bursts).
export function stageEnd(seed) {
  const state = baseStaged(seed, 2000, {
    corn: 31,
    cranberry: 6,
    nearMiss: 9,
    feathers: 2,
    burst: 15,
    farmerGap: 11,
    burstsUsed: 3,
  });
  state.stagesCleared = 5;
  state.score = computeScore(state);
  state.screen = 'escaped';
  state.result = { kind: 'escaped', reason: 'reached the kitchen door', score: state.score };
  state.best = Math.max(state.best, state.score);
  return state;
}

// The end screen, CAUGHT: for playtesting the losing path.
export function stageCaught(seed) {
  const state = baseStaged(seed, 1240, {
    corn: 15,
    cranberry: 2,
    nearMiss: 4,
    feathers: 0,
    burst: 30,
    farmerGap: 0,
  });
  state.stagesCleared = 3;
  state.score = computeScore(state);
  state.screen = 'caught';
  state.result = { kind: 'caught', reason: 'the farmer ran you down', score: state.score };
  return state;
}

export function stageShot(name, seed) {
  if (name === 'title') {
    const state = createWorld(seed);
    state.screen = 'title';
    return state;
  }
  if (name === 'play') return stageCover(seed);
  if (name === 'hide') return stageHide(seed);
  if (name === 'end') return stageEnd(seed);
  if (name === 'caught') return stageCaught(seed);
  return stageCover(seed);
}
