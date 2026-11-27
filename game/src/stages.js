// Stage boundaries and the stage-gate fence. At every 400 m boundary a
// fence blocks the path: it has ONE open gap (one lane, marked with a gold
// arrow), and the turkey must be in that lane — or smash through with a
// GOBBLE BURST — when the fence reaches it. While the fence is on screen the
// farmer closes twice as fast, so a gate is a real cornering moment, not a
// decoration. cornerFarmerAtGate (farmer.js) is what happens when he runs
// the turkey down against a shut fence.
import { FIELD_W, STAGE_LENGTH_M, GATE_OPEN_MS, TURKEY_X } from './config.js';

export function boundaryCrossed(prevDistanceM, nextDistanceM) {
  return Math.floor(nextDistanceM / STAGE_LENGTH_M) > Math.floor(prevDistanceM / STAGE_LENGTH_M);
}

export function createGate(rng) {
  return {
    x: FIELD_W + 120,
    gapLane: Math.floor(rng() * 3),
    resolved: false,
    openMs: GATE_OPEN_MS,
  };
}

export function updateGate(state, gate, dt) {
  gate.x -= state.speed * 55 * dt;
  return gate;
}

// The fence is at the turkey: did it pass through the gap, or get cornered?
// Returns 'passed' | 'smashed' | 'cornered'.
export function resolveGate(state, gate) {
  const t = state.turkey;
  const bursting = state.time < t.burstUntil;
  if (bursting) return 'smashed';
  if (t.lane === gate.gapLane) return 'passed';
  return 'cornered';
}

export function gateAtTurkey(gate) {
  return Math.abs(gate.x - TURKEY_X) < 70;
}
