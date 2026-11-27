// The turkey: a three-lane runner who can jump, slide, hide and burst.
// Jump height and gravity are tuned so a full jump clears a hay bale and an
// oven grate, but not a falling knife — those must be dodged by lane.
import { LANES, TURKEY_X, SPEEDS } from './config.js';
import { jumpWhoosh } from './audio.js';

export const JUMP_VELOCITY = 780; // px/s upward
export const GRAVITY = 2400; // px/s^2
export const SLIDE_MS = 520;
export const HIDE_HOLD_MS = 500; // hold Down/S this long beside a haystack

export function createTurkey() {
  return {
    lane: 1,
    x: TURKEY_X,
    jumpY: 0, // px above the lane line; 0 = on the ground
    vy: 0,
    grounded: true,
    slidingUntil: 0,
    hidden: false,
    hideMs: 0,
    invulnerableUntil: 0,
    burstUntil: 0,
    runPhase: 0, // leg-cycle phase for the run animation
  };
}

export function turkeyFeetY(turkey) {
  return LANES[turkey.lane] - turkey.jumpY;
}

export function isSliding(state, turkey) {
  return state.time < turkey.slidingUntil;
}

export function isBursting(state, turkey) {
  return state.time < turkey.burstUntil;
}

export function isInvulnerable(state, turkey) {
  return state.time < turkey.invulnerableUntil;
}

// Lane switching: Left/Right or A/D, one lane per press.
export function switchLane(turkey, dir) {
  const next = Math.max(0, Math.min(2, turkey.lane + dir));
  if (next !== turkey.lane && turkey.grounded) {
    turkey.lane = next;
    return true;
  }
  return false;
}

export function tryJump(state, turkey) {
  if (!turkey.grounded || turkey.hidden) return false;
  turkey.vy = JUMP_VELOCITY;
  turkey.grounded = false;
  turkey.slidingUntil = 0;
  jumpWhoosh();
  return true;
}

export function trySlide(state, turkey) {
  if (!turkey.grounded || turkey.hidden) return false;
  turkey.slidingUntil = state.time + SLIDE_MS;
  return true;
}

// Hiding: only while standing beside a haystack in the same lane. While
// hidden the distance meter freezes and the farmer closes in — a real
// trade-off, not a free pause.
export function tryHide(state, turkey) {
  if (turkey.hidden || !turkey.grounded) return false;
  const stack = state.haystacks.find(
    (h) => h.lane === turkey.lane && Math.abs(h.x - turkey.x) < 110,
  );
  if (!stack) return false;
  turkey.hidden = true;
  turkey.hideMs = 0;
  turkey.hideStack = stack;
  return true;
}

export function exitHide(state, turkey) {
  if (!turkey.hidden) return false;
  turkey.hidden = false;
  turkey.hideMs = 0;
  turkey.hideStack = null;
  return true;
}

export function updateTurkey(state, turkey, dt, input) {
  // Vertical physics.
  if (!turkey.grounded) {
    turkey.vy -= GRAVITY * dt;
    turkey.jumpY += turkey.vy * dt;
    if (turkey.jumpY <= 0) {
      turkey.jumpY = 0;
      turkey.vy = 0;
      turkey.grounded = true;
    }
  }
  // Run-cycle animation advances with speed, never while hidden.
  if (!turkey.hidden) {
    turkey.runPhase += dt * (state.speed * 2.2);
  }
  // Hiding accumulates time for the farmer's search-then-corner.
  if (turkey.hidden) {
    turkey.hideMs += dt * 1000;
  }
}
