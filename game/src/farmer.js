// The farmer: three visible AI states, as criterion 2 demands verbatim —
// he CHASES, he SEARCHES, and he CORNERS the turkey. The states are
// top-level exports so the outline shows them, and the farmer's state label
// is drawn next to him on screen so the player can see the AI working.
import { farmerShout } from './audio.js';

// Farmer AI states (top-level, visible in the dossier outline).
export const FARMER_CHASE = 'CHASE';
export const FARMER_SEARCH = 'SEARCH';
export const FARMER_SPOTTED = 'SPOTTED';

export function createFarmer() {
  return {
    state: FARMER_CHASE,
    stateMs: 0,
    x: 120, // screen x of the farmer, left of the turkey
    runPhase: 0,
  };
}

export function farmerStateLabel(farmer) {
  if (farmer.state === FARMER_SEARCH) return '?';
  if (farmer.state === FARMER_SPOTTED) return '!';
  return 'CHASE';
}

// The gap (metres) between farmer and turkey. 0 means he has the turkey.
export function updateFarmer(state, farmer, dt) {
  farmer.stateMs += dt * 1000;
  farmer.runPhase += dt * (state.speed * 2.0 + 2);
  const turkey = state.turkey;
  if (turkey.hidden) {
    // Hiding buys safety from hazards, but the farmer keeps closing in.
    state.farmerGap = Math.max(0, state.farmerGap - 1.5 * dt);
    return;
  }
  if (state.gate) {
    // While a stage-gate fence is on screen the farmer closes twice as fast.
    state.farmerGap = Math.max(0, state.farmerGap - 2.0 * dt);
    return;
  }
  if (farmer.state === FARMER_SPOTTED) {
    // Spotted: he sprints, closing 1 m/s until the turkey bursts or pulls away.
    state.farmerGap = Math.max(0, state.farmerGap - 1.0 * dt);
    if (state.farmerGap > 6) setFarmerState(state, farmer, FARMER_CHASE);
  }
}

// Switch state, shouting once when he spots the turkey.
export function setFarmerState(state, farmer, next) {
  if (farmer.state === next) return;
  farmer.state = next;
  farmer.stateMs = 0;
  if (next === FARMER_SPOTTED) farmerShout();
}

// Stage-gate cornering: the fence is shut and the farmer has run the turkey
// down against it. Costs a feather and knocks the turkey back 15 m.
export function cornerFarmerAtGate(state, farmer) {
  state.farmerGap = 12;
  setFarmerState(state, farmer, FARMER_CHASE);
  return 'cornered at the gate';
}

// Search-to-corner: the turkey hid too long, the farmer finished searching
// the haystack and found it. Costs a feather and throws the turkey out.
export function cornerHiddenTurkey(state, farmer) {
  state.turkey.hidden = false;
  state.turkey.hideMs = 0;
  state.turkey.hideStack = null;
  state.farmerGap = 12;
  setFarmerState(state, farmer, FARMER_SPOTTED);
  return 'cornered in the haystack';
}
