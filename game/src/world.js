// The simulation: one fixed step advances the run — input, turkey, farmer,
// spawning, hazards, pickups, gates, scoring, win/lose. Nothing here draws;
// render.js reads this state and draws it.
import {
  BEST_KEY,
  BURST_GAIN_CORN,
  BURST_GAIN_CRANBERRY,
  BURST_MAX,
  GATE_OPEN_MS,
  HIT_FARMER_CLOSE_M,
  HIDE_CORNER_AFTER_MS,
  HIDE_SEARCH_AFTER_MS,
  INVULNERABLE_MS,
  SPEEDS,
  START_FARMER_GAP_M,
  START_LIVES,
  TOTAL_DISTANCE_M,
  computeScore,
  speedForStage,
  stageForDistance,
} from './config.js';
import { makeRng } from './random.js';
import {
  HIDE_HOLD_MS,
  createTurkey,
  exitHide,
  isBursting,
  isInvulnerable,
  isSliding,
  switchLane,
  tryHide,
  tryJump,
  trySlide,
  updateTurkey,
} from './turkey.js';
import {
  FARMER_CHASE,
  FARMER_SEARCH,
  FARMER_SPOTTED,
  cornerFarmerAtGate,
  cornerHiddenTurkey,
  createFarmer,
  setFarmerState,
  updateFarmer,
} from './farmer.js';
import { hazardHit, spawnTick, updateHazards } from './hazards.js';
import { boundaryCrossed, createGate, gateAtTurkey, resolveGate, updateGate } from './stages.js';
import {
  burstFanfare,
  caughtSting,
  cornPop,
  gobble,
  knifeWhoosh,
  winJingle,
} from './audio.js';

export function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch (_e) {
    return 0;
  }
}

export function saveBest(score) {
  try {
    const prev = loadBest();
    if (score > prev) window.localStorage.setItem(BEST_KEY, String(score));
  } catch (_e) {}
}

export function createWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    time: 0, // ms since the run started
    screen: 'title',
    distanceM: 0,
    speed: speedForStage(0),
    stageIndex: 0,
    stagesCleared: 0,
    corn: 0,
    cranberry: 0,
    nearMiss: 0,
    burstsUsed: 0,
    score: 0,
    feathers: START_LIVES,
    burst: 0,
    shield: false,
    farmerGap: START_FARMER_GAP_M,
    turkey: createTurkey(),
    farmer: createFarmer(),
    hazards: [],
    pickups: [],
    haystacks: [],
    gate: null,
    spawnTimerMs: 900,
    best: loadBest(),
    result: null, // { kind: 'escaped' | 'caught', reason }
    shakeMs: 0,
    flashText: null,
    flashUntil: 0,
  };
}

export function startRun(state) {
  const seed = (state.seed + 1) >>> 0;
  const best = state.best;
  const fresh = createWorld(seed);
  fresh.best = best;
  Object.assign(state, fresh);
  state.screen = 'play';
}

// Lose a feather. A gravy shield absorbs one hit instead. Returns the
// outcome so the caller can flash the right feedback.
export function loseFeather(state, reason) {
  const t = state.turkey;
  if (state.shield) {
    state.shield = false;
    state.flashText = 'SHIELD!';
    state.flashUntil = state.time + 900;
    return 'shield';
  }
  if (isInvulnerable(state, t)) return 'invulnerable';
  state.feathers -= 1;
  t.invulnerableUntil = state.time + INVULNERABLE_MS;
  state.farmerGap = Math.max(0, state.farmerGap - HIT_FARMER_CLOSE_M);
  state.distanceM = Math.max(0, state.distanceM - 10);
  state.shakeMs = 220;
  state.flashText = 'HIT!';
  state.flashUntil = state.time + 900;
  setFarmerState(state, state.farmer, FARMER_SPOTTED);
  if (state.feathers <= 0) {
    endRun(state, 'caught', reason);
    return 'caught';
  }
  return 'hit';
}

export function tryBurst(state) {
  const t = state.turkey;
  if (state.burst < BURST_MAX || isBursting(state, t) || t.hidden) return false;
  t.burstUntil = state.time + SPEEDS.burstDurationMs;
  state.burst = 0;
  state.burstsUsed += 1;
  state.farmerGap = Math.min(16, state.farmerGap + 5);
  setFarmerState(state, state.farmer, FARMER_CHASE);
  burstFanfare();
  return true;
}

function endRun(state, kind, reason) {
  state.screen = kind;
  state.score = computeScore(state);
  state.result = { kind, reason, score: state.score };
  if (kind === 'escaped') {
    saveBest(state.score);
    state.best = loadBest();
    winJingle();
  } else {
    caughtSting();
  }
}

export function stepWorld(state, dt, input) {
  if (state.screen !== 'play') return;
  const t = state.turkey;
  state.time += dt * 1000;
  if (state.shakeMs > 0) state.shakeMs -= dt * 1000;

  // --- Input (each press consumed once) ---
  if (input.left) {
    if (exitHide(state, t)) setFarmerState(state, state.farmer, FARMER_SPOTTED);
    switchLane(t, -1);
    input.left = false;
  }
  if (input.right) {
    if (exitHide(state, t)) setFarmerState(state, state.farmer, FARMER_SPOTTED);
    switchLane(t, 1);
    input.right = false;
  }
  if (input.clickLane) {
    if (exitHide(state, t)) setFarmerState(state, state.farmer, FARMER_SPOTTED);
    switchLane(t, input.clickLane);
    input.clickLane = 0;
  }
  if (input.jump) {
    if (exitHide(state, t)) setFarmerState(state, state.farmer, FARMER_SPOTTED);
    tryJump(state, t);
  }
  if (input.burst) {
    tryBurst(state);
    input.burst = false;
  }
  // Slide is a held action; holding it beside a haystack hides the turkey.
  if (input.slide && t.grounded && !t.hidden) {
    trySlide(state, t);
    if (input.slideHeldMs >= HIDE_HOLD_MS) {
      if (tryHide(state, t)) setFarmerState(state, state.farmer, FARMER_SEARCH);
    }
  }

  // --- Speed, distance, stages ---
  const bursting = isBursting(state, t);
  state.speed = bursting ? SPEEDS.burst : speedForStage(state.stageIndex);
  const prevDistance = state.distanceM;
  if (!t.hidden) {
    state.distanceM += state.speed * dt;
    if (boundaryCrossed(prevDistance, state.distanceM)) {
      state.stagesCleared += 1;
      state.score = computeScore(state);
      if (state.distanceM < TOTAL_DISTANCE_M) {
        state.gate = createGate(state.rng);
        gobble();
      }
    }
  }
  state.stageIndex = stageForDistance(state.distanceM).index;
  state.score = computeScore(state);

  // --- Win ---
  if (state.distanceM >= TOTAL_DISTANCE_M) {
    state.distanceM = TOTAL_DISTANCE_M;
    endRun(state, 'escaped', 'reached the kitchen door');
    return;
  }

  // --- Turkey + farmer ---
  updateTurkey(state, t, dt, input);
  if (t.hidden) {
    if (t.hideMs > HIDE_CORNER_AFTER_MS) {
      cornerHiddenTurkey(state, state.farmer);
      loseFeather(state, 'cornered in the haystack');
    } else if (t.hideMs > HIDE_SEARCH_AFTER_MS) {
      setFarmerState(state, state.farmer, FARMER_SEARCH);
    }
  }
  updateFarmer(state, state.farmer, dt);

  // --- Spawning ---
  state.spawnTimerMs -= dt * 1000;
  if (state.spawnTimerMs <= 0 && !t.hidden) {
    spawnTick(state);
    const stage = stageForDistance(state.distanceM).def;
    state.spawnTimerMs = stage.spawnEveryMs * (0.85 + state.rng() * 0.3);
  }

  // --- Gate ---
  if (state.gate) {
    updateGate(state, state.gate, dt);
    if (gateAtTurkey(state.gate) && !state.gate.resolved) {
      state.gate.resolved = true;
      const outcome = resolveGate(state, state.gate);
      if (outcome === 'cornered') {
        cornerFarmerAtGate(state, state.farmer);
        loseFeather(state, 'cornered at the gate');
        // Set the flash after loseFeather so it is not overwritten by 'HIT!'.
        state.flashText = 'CORNERED!';
        state.flashUntil = state.time + 1100;
      } else if (outcome === 'smashed') {
        state.flashText = 'GATE SMASHED!';
        state.flashUntil = state.time + 900;
      }
      state.gate = null;
    } else if (state.gate.x < -200) {
      state.gate = null;
    }
  }

  // --- Hazards + pickups ---
  updateHazards(state, dt);
  for (const h of state.hazards) {
    const hit = hazardHit(state, h);
    if (hit === 'hit') {
      h.hit = true;
      if (h.kind === 'knife' || h.kind === 'counterknife') knifeWhoosh();
      loseFeather(state, `hit by ${h.kind}`);
      if (state.screen !== 'play') return;
    } else if (hit === 'near' && !h.passed) {
      h.passed = true;
      state.nearMiss += 1;
      state.score = computeScore(state);
    }
  }
  for (const p of state.pickups) {
    if (p.taken) continue;
    const laneY = [468, 540, 612][t.lane] - t.jumpY;
    if (p.lane === t.lane && Math.abs(p.x - t.x) < 56 && Math.abs(p.y - laneY) < 64) {
      p.taken = true;
      if (p.kind === 'corn') {
        state.corn += 1;
        state.burst = Math.min(BURST_MAX, state.burst + BURST_GAIN_CORN);
        cornPop();
      } else if (p.kind === 'cranberry') {
        state.cranberry += 1;
        state.burst = Math.min(BURST_MAX, state.burst + BURST_GAIN_CRANBERRY);
        cornPop();
      } else if (p.kind === 'gravy') {
        state.shield = true;
        cornPop();
      }
      state.score = computeScore(state);
    }
  }
  state.pickups = state.pickups.filter((p) => !p.taken);
}
