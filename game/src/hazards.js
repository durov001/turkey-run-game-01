// Hazards and pickups. Five hazard kinds, one per stage, so the game visibly
// grows harder from the farmyard to the kitchen:
//   haybale ... stage 1, on the ground — jump it or change lane
//   pumpkin .. stage 2, rolling on the ground — jump it or change lane
//   knife .... stage 3, thrown from above — change lane (jumping into it hurts)
//   trap ..... stage 4, a mouse trap on the floor — jump it or change lane
//   rack ..... stage 4, a low-hanging rack — SLIDE under it (jumping hits it)
//   oven ..... stage 5, a glowing grate across all lanes — jump it, timed
//   counterknife .. stage 5, a knife off the counter — change lane
// Pickups: corn (+10), cranberry (+25, mid-air), gravy boat (one-hit shield).
import { FIELD_W, LANES, TURKEY_X } from './config.js';
import { pick, range, chance } from './random.js';

export function makeHazard(kind, lane, x, rng) {
  const h = { kind, lane, x, passed: false, hit: false, spin: rng() * Math.PI * 2 };
  if (kind === 'knife' || kind === 'counterknife') {
    h.y = -40;
    h.vy = 520 + rng() * 160;
  } else if (kind === 'rack') {
    h.y = LANES[lane] - 96;
  } else {
    h.y = LANES[lane];
  }
  return h;
}

export function makePickup(kind, lane, x, high) {
  return {
    kind,
    lane,
    x,
    y: high ? LANES[lane] - 120 : LANES[lane] - 30,
    taken: false,
    bob: Math.random() * Math.PI * 2,
  };
}

export function makeHaystack(lane, x) {
  return { lane, x, w: 150 };
}

// One spawn tick: what appears ahead, by stage. Density rises per stage.
export function spawnTick(state) {
  const rng = state.rng;
  const stage = state.stageIndex;
  const x = FIELD_W + 80;
  const roll = rng();
  if (roll < 0.16 && state.stageIndex < 4) {
    // A haystack to hide in (not in the kitchen — nowhere to hide there).
    state.haystacks.push(makeHaystack(Math.floor(rng() * 3), x));
    return;
  }
  if (roll < 0.52) {
    // A pickup line: 1–3 corn, sometimes a cranberry above them.
    const lane = Math.floor(rng() * 3);
    const n = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) state.pickups.push(makePickup('corn', lane, x + i * 64, false));
    if (chance(rng, 0.3)) state.pickups.push(makePickup('cranberry', lane, x + 40, true));
    if (chance(rng, 0.08)) state.pickups.push(makePickup('gravy', (lane + 1) % 3, x + 130, false));
    return;
  }
  // A hazard of this stage's kind (kitchen mixes oven grates and knives).
  let kind = ['haybale', 'pumpkin', 'knife', 'trap', 'oven'][stage];
  if (stage === 3 && chance(rng, 0.35)) kind = 'rack';
  if (stage === 4 && chance(rng, 0.4)) kind = 'counterknife';
  if (kind === 'oven') {
    state.hazards.push({ kind: 'oven', lane: -1, x, passed: false, hit: false, w: 150 });
  } else {
    state.hazards.push(makeHazard(kind, Math.floor(rng() * 3), x, rng));
  }
}

// Move everything left with the scroll; falling knives drop.
export function updateHazards(state, dt) {
  const scrollPx = state.speed * 55 * dt;
  for (const h of state.hazards) {
    h.x -= scrollPx;
    if (h.kind === 'knife' || h.kind === 'counterknife') h.y += h.vy * dt;
    if (h.kind === 'pumpkin') h.spin += dt * 6;
  }
  for (const p of state.pickups) {
    p.x -= scrollPx;
    p.bob += dt * 4;
  }
  for (const s of state.haystacks) s.x -= scrollPx;
  state.hazards = state.hazards.filter((h) => h.x > -220);
  state.pickups = state.pickups.filter((p) => p.x > -80);
  state.haystacks = state.haystacks.filter((s) => s.x > -220);
}

// Does this hazard hit the turkey right now? Returns 'hit', 'near' or null.
// Jump clears ground hazards; sliding clears low racks; falling knives must
// be dodged by lane; the oven grate must be jumped while crossing it.
export function hazardHit(state, h) {
  const t = state.turkey;
  if (h.hit || h.passed) return null;
  const dx = Math.abs(h.x - TURKEY_X);
  if (h.kind === 'oven') {
    // The grate spans all lanes; the turkey must be airborne over it.
    // Its top sits 78 px above the ground (front-lane feet are 36 px
    // above the ground), so a jump of 42+ px clears it.
    if (dx < 95 && t.jumpY < 42) return 'hit';
    if (dx < 150 && t.jumpY >= 42) return 'near';
    return null;
  }
  if (h.lane !== t.lane) return null;
  if (dx > 62) {
    if (dx < 110 && !h.passed) return 'near';
    return null;
  }
  if (h.kind === 'knife' || h.kind === 'counterknife') {
    const feetY = LANES[t.lane] - t.jumpY;
    if (Math.abs(h.y - feetY) < 70) return 'hit';
    return null;
  }
  if (h.kind === 'rack') {
    // Low rack: sliding passes under; standing or jumping into it hurts.
    const sliding = state.time < t.slidingUntil;
    if (!sliding && t.jumpY < 96) return 'hit';
    if (sliding) return 'near';
    return null;
  }
  // Ground hazards: haybale, pumpkin, trap.
  if (t.jumpY > 52) return 'near';
  return 'hit';
}
