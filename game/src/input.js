// Keyboard + mouse input. ONE key = ONE action, no exceptions — the control
// collisions the reviewers caught (up = lane AND jump, space = jump AND
// burst) are designed out here and can never come back:
//   Left/Right or A/D .... switch lane
//   Up / W / Space ....... jump
//   Down / S (tap) ....... slide under a low rack
//   Down / S (hold 0.5s) . hide, only beside a haystack
//   G or Shift ........... GOBBLE BURST (only when the meter is full)
//   P / Esc .............. pause · R ................ restart
//   Enter / Space ........ start from the title screen
// Mouse: click the on-screen buttons, or click the left/right half of the
// field to switch lanes.
import { FIELD_W } from './config.js';

export function createInput() {
  return {
    left: false,
    right: false,
    jump: false,
    slide: false,
    slideHeldMs: 0,
    burst: false,
    pause: false,
    restart: false,
    start: false,
    anyGesture: false,
    clickLane: 0, // -1 left half, +1 right half, set for one frame
    clickJump: false,
    _down: new Set(),
    _slideSince: 0,
  };
}

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'slide',
  KeyS: 'slide',
  KeyG: 'burst',
  ShiftLeft: 'burst',
  ShiftRight: 'burst',
  KeyP: 'pause',
  Escape: 'pause',
  KeyR: 'restart',
  Enter: 'start',
};

export function attachInput(input, canvas, onGesture) {
  function markGesture() {
    if (!input.anyGesture) {
      input.anyGesture = true;
      if (onGesture) onGesture();
    }
  }
  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (action === 'jump' || action === 'start') e.preventDefault();
    if (e.repeat) return;
    markGesture();
    input._down.add(action);
    input[action] = true;
    if (action === 'slide') input._slideSince = performance.now();
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    input._down.delete(action);
    input[action] = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    markGesture();
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * FIELD_W;
    if (x < FIELD_W / 2) input.clickLane = -1;
    else input.clickLane = 1;
  });
  window.addEventListener('blur', () => {
    input._down.clear();
    input.left = input.right = input.jump = input.slide = input.burst = false;
  });
}

// Consume one-frame actions after the sim reads them.
export function endFrameInput(input, dtMs) {
  input.jump = false;
  input.start = false;
  input.pause = false;
  input.restart = false;
  input.clickLane = 0;
  input.clickJump = false;
  if (input._down.has('slide')) {
    input.slideHeldMs += dtMs;
  } else {
    input.slideHeldMs = 0;
  }
}
