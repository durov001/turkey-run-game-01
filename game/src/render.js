// All canvas drawing for ROAST RUN: the farm, the kitchen, the turkey, the
// farmer, the oven, and the HUD. Art is procedural — no image files, so the
// game stays offline and every pixel is the entry's own.
import {
  FIELD_H,
  FIELD_W,
  GROUND_Y,
  LANES,
  PALETTE,
  STAGES,
  TURKEY_X,
  computeScore,
  stageForDistance,
} from './config.js';
import { FARMER_SEARCH, FARMER_SPOTTED, farmerStateLabel } from './farmer.js';
import { isBursting, isInvulnerable, isSliding, turkeyFeetY } from './turkey.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.font = `${weight || 700} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// --- Background: sky, sun, distant silhouettes, ground, lane lines ---
// opts.plain skips the stage props (the end screen's text sits over it).
function drawBackground(ctx, state, opts) {
  const stage = stageForDistance(state.distanceM).def;
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_W, GROUND_Y + 4);
  // Sun — only for the outdoor stages and the kitchen (where the window
  // frames it). Interiors (barn, hall) have their own light instead.
  if (state.stageIndex !== 1 && state.stageIndex !== 3) {
    ctx.fillStyle = 'rgba(255, 236, 180, 0.95)';
    ctx.beginPath();
    ctx.arc(1080, 96, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 236, 180, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 96, 62, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant silhouettes, parallax by stage. Plain mode (the end screen)
  // skips them: the text card sits over this background, and dark props
  // crossing the text would hurt legibility.
  if (!opts || !opts.plain) {
  ctx.fillStyle = 'rgba(90, 45, 15, 0.35)';
  if (state.stageIndex === 0) {
    // Fence posts + a barn on the horizon.
    for (let i = 0; i < 9; i++) ctx.fillRect(60 + i * 140, 420, 10, 90);
    ctx.fillRect(60, 500, 1240, 8);
    ctx.fillRect(980, 380, 180, 130);
    ctx.beginPath();
    ctx.moveTo(960, 382);
    ctx.lineTo(1070, 330);
    ctx.lineTo(1180, 382);
    ctx.closePath();
    ctx.fill();
  } else if (state.stageIndex === 1) {
    // Barn interior: timber beams, posts, and a hanging lantern.
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(0, 96, FIELD_W, 20);
    ctx.fillRect(60, 116, 26, 424);
    ctx.fillRect(1194, 116, 26, 424);
    // Lantern hanging right of centre, warm glow.
    ctx.strokeStyle = '#3f2712';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(950, 116);
    ctx.lineTo(950, 152);
    ctx.stroke();
    const lamp = ctx.createRadialGradient(950, 176, 6, 950, 176, 90);
    lamp.addColorStop(0, 'rgba(255, 200, 100, 0.4)');
    lamp.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(950, 176, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c1c0c';
    roundRect(ctx, 934, 152, 32, 44, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, 940, 160, 20, 28, 4);
    ctx.fill();
  } else if (state.stageIndex === 2) {
    // Cornfield stalks.
    for (let i = 0; i < 26; i++) {
      const x = 30 + i * 50;
      ctx.fillRect(x, 400, 8, 120);
      ctx.beginPath();
      ctx.ellipse(x + 4, 396, 16, 26, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.stageIndex === 3) {
    // Farmhouse hall: a lit doorway, a window with a light shaft, a picture.
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(1010, 170, 200, 380);
    const doorGlow = ctx.createLinearGradient(1020, 180, 1200, 550);
    doorGlow.addColorStop(0, '#ffcf8a');
    doorGlow.addColorStop(1, '#c97b2d');
    ctx.fillStyle = doorGlow;
    ctx.fillRect(1024, 184, 172, 366);
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath();
    ctx.moveTo(1024, 184);
    ctx.lineTo(1100, 240);
    ctx.lineTo(1100, 550);
    ctx.lineTo(1024, 550);
    ctx.closePath();
    ctx.fill();
    // Window top-left + slanting light shaft.
    ctx.fillStyle = '#3f2712';
    ctx.fillRect(84, 64, 192, 136);
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(96, 76, 168, 112);
    ctx.fillStyle = '#3f2712';
    ctx.fillRect(176, 76, 8, 112);
    ctx.fillRect(96, 126, 168, 8);
    ctx.fillStyle = 'rgba(255, 240, 200, 0.10)';
    ctx.beginPath();
    ctx.moveTo(96, 188);
    ctx.lineTo(264, 188);
    ctx.lineTo(560, 648);
    ctx.lineTo(300, 648);
    ctx.closePath();
    ctx.fill();
    // Framed picture on the wall.
    ctx.fillStyle = '#3f2712';
    ctx.fillRect(560, 120, 120, 90);
    ctx.fillStyle = '#c97b2d';
    ctx.fillRect(570, 130, 100, 70);
    ctx.fillStyle = '#7ed957';
    ctx.beginPath();
    ctx.arc(600, 178, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(648, 186, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.stageIndex === 4) {
    // Kitchen: wide tiles, a window framing the sun, hanging pans on a
    // rail, a shelf with jars — plus the oven unit on the right, grounded.
    ctx.fillStyle = 'rgba(255, 220, 180, 0.20)';
    for (let y = 60; y < 420; y += 110) ctx.fillRect(0, y, FIELD_W, 5);
    for (let x = 0; x < FIELD_W; x += 130) ctx.fillRect(x, 40, 5, 380);
    // Window frame around the sun (drawn at 1080, 96).
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(1000, 24, 160, 144);
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(1012, 36, 136, 120);
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(1076, 36, 8, 120);
    ctx.fillRect(1012, 90, 136, 8);
    // Hanging pans on a rail across the middle band.
    ctx.fillStyle = '#3a3f45';
    ctx.fillRect(470, 164, 450, 8);
    drawPan(ctx, 530, 212, 26, '#b87333');
    drawPan(ctx, 665, 226, 32, '#9aa3ab');
    drawPan(ctx, 800, 208, 24, '#b87333');
    // Shelf with jars.
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(470, 392, 480, 12);
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, 516, 352, 34, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#8a9a3b';
    roundRect(ctx, 616, 344, 30, 48, 6);
    ctx.fill();
    ctx.fillStyle = '#e8b88a';
    roundRect(ctx, 712, 358, 36, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(872, 384 - i * 8, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawOvenUnit(ctx, 960, 420);
  }
  } // plain mode skips the stage props above
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, FIELD_W, FIELD_H - GROUND_Y);
  ctx.fillStyle = stage.groundLine;
  ctx.fillRect(0, GROUND_Y, FIELD_W, 6);
  // Lane guides.
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 22]);
  for (const y of LANES) {
    ctx.beginPath();
    ctx.moveTo(0, y + 34);
    ctx.lineTo(FIELD_W, y + 34);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

// A pan hanging from the kitchen rail: hook line, round pan, inner shading.
function drawPan(ctx, x, y, r, color) {
  ctx.strokeStyle = '#3a3f45';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, 172);
  ctx.lineTo(x, y - r);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, r - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

// The oven itself: a steel box with a door, a handle, and orange light
// glowing from inside — it must read as an oven, not a hot strip.
function drawOvenUnit(ctx, x, y) {
  // Warm halo + light spill on the floor, so the oven reads as LIT.
  const halo = ctx.createRadialGradient(x + 130, y + 110, 20, x + 130, y + 110, 220);
  halo.addColorStop(0, 'rgba(255, 122, 26, 0.22)');
  halo.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x + 130, y + 110, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d838a';
  roundRect(ctx, x, y, 260, 220, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenSteel;
  roundRect(ctx, x + 12, y + 12, 236, 196, 8);
  ctx.fill();
  // Door window with glow.
  ctx.fillStyle = '#2a1408';
  roundRect(ctx, x + 40, y + 70, 180, 100, 8);
  ctx.fill();
  const glow = ctx.createLinearGradient(x + 40, y + 70, x + 220, y + 170);
  glow.addColorStop(0, PALETTE.ovenHot);
  glow.addColorStop(1, PALETTE.ovenGlow);
  ctx.fillStyle = glow;
  roundRect(ctx, x + 52, y + 82, 156, 76, 6);
  ctx.fill();
  // Bright inner firebox, so the door reads as open and hot.
  ctx.fillStyle = 'rgba(255, 232, 150, 0.9)';
  roundRect(ctx, x + 72, y + 98, 116, 44, 5);
  ctx.fill();
  // Handle + knobs.
  ctx.fillStyle = '#5d636a';
  roundRect(ctx, x + 30, y + 34, 200, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x + 60, y + 196, 7, 0, Math.PI * 2);
  ctx.arc(x + 130, y + 196, 7, 0, Math.PI * 2);
  ctx.arc(x + 200, y + 196, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'OVEN', x + 130, y + 58, 20, '#3a3f45', 800, 'center');
  // Light spill on the floor in front of the oven.
  ctx.fillStyle = 'rgba(255, 122, 26, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 130, GROUND_Y + 12, 170, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

// --- The turkey ---
// scale: 1 in live play; staged shots may draw it bigger (the cover).
function drawTurkey(ctx, state, scale) {
  scale = scale || 1;
  const t = state.turkey;
  if (t.hidden) return; // hidden: only the tail + eyes show, drawn at the haystack
  const feetY = turkeyFeetY(t);
  const x = TURKEY_X;
  const bob = Math.sin(t.runPhase) * 3;
  const sliding = isSliding(state, t);
  const blink = isInvulnerable(state, t) && Math.floor(state.time / 120) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  ctx.translate(x, feetY + bob);
  ctx.scale(scale, scale);
  if (sliding) ctx.scale(1.25, 0.62);
  // Fan tail.
  ctx.fillStyle = PALETTE.turkeyTail;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-34, -26);
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyTailTip;
    ctx.beginPath();
    ctx.ellipse(0, -48, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyTail;
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -30, 34, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-6, -28, 20, 14, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Legs (running cycle).
  const legSwing = Math.sin(t.runPhase) * 10;
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -6);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Head + beak + wattle + eye.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.arc(26, -58, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(38, -60);
  ctx.lineTo(54, -55);
  ctx.lineTo(38, -50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(34, -44, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0d05';
  ctx.beginPath();
  ctx.arc(30, -62, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Burst aura.
  if (isBursting(state, t)) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, feetY - 34 * scale, (62 + Math.sin(state.time / 60) * 6) * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// --- The farmer: big, running, arm reaching for the turkey ---
// opts.hideLabel suppresses the state label (the title screen draws him
// as art, not as the live AI — a CHASE label there leaks the wrong state).
function drawFarmer(ctx, state, opts) {
  const f = state.farmer;
  // Screen x follows the gap: 10 m behind = far left, 0 m = on the turkey.
  const x = TURKEY_X - 62 - state.farmerGap * 13;
  const y = LANES[1] + 8;
  const phase = f.runPhase;
  const legSwing = Math.sin(phase) * 22;
  const S = 1.7; // the farmer is BIG: ~20% of the frame wide, running
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(S, S);
  ctx.rotate(0.08); // leaning forward into the chase
  // Motion lines behind him when he has SPOTTED the turkey.
  if (f.state === FARMER_SPOTTED) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 4;
    for (const [my, len] of [[-120, 30], [-160, 40], [-200, 26]]) {
      ctx.beginPath();
      ctx.moveTo(-78, my);
      ctx.lineTo(-78 - len, my);
      ctx.stroke();
    }
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dust puffs at his feet.
  ctx.fillStyle = 'rgba(220, 190, 140, 0.5)';
  const puff = (Math.sin(phase) + 1) / 2;
  ctx.beginPath();
  ctx.arc(-20 - puff * 14, -2, 6 + puff * 4, 0, Math.PI * 2);
  ctx.arc(14 + puff * 10, 2, 5 + puff * 3, 0, Math.PI * 2);
  ctx.arc(-42 - puff * 18, 4, 4 + puff * 3, 0, Math.PI * 2);
  ctx.fill();
  // Legs, bent run-cycle: thigh + shin, opposite phases.
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -84);
  ctx.lineTo(-6 + legSwing * 0.5, -42);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -84);
  ctx.lineTo(6 - legSwing * 0.5, -42);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // Overalls + apron pocket + shoulder straps.
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, -30, -168, 60, 92, 12);
  ctx.fill();
  ctx.fillStyle = '#46648f';
  roundRect(ctx, -16, -128, 32, 26, 4);
  ctx.fill();
  ctx.strokeStyle = '#2f4a6e';
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -128, 32, 26);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-24, -196, 9, 30);
  ctx.fillRect(15, -196, 9, 30);
  // Shirt + reaching arm.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -32, -196, 64, 40, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(24, -186);
  ctx.lineTo(66, -168 + Math.sin(phase) * 6);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(70, -166 + Math.sin(phase) * 6, 9, 0, Math.PI * 2);
  ctx.fill();
  // Head + straw hat with a band.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -216, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -232, 40, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -240, 24, 12, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-24, -238, 48, 5);
  // Face: brows, eyes, nose, bushy moustache, open shouting mouth.
  ctx.strokeStyle = '#3a2a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -226);
  ctx.lineTo(12, -228);
  ctx.moveTo(16, -228);
  ctx.lineTo(26, -226);
  ctx.stroke();
  ctx.fillStyle = '#1a0d05';
  ctx.beginPath();
  ctx.arc(8, -218, 3, 0, Math.PI * 2);
  ctx.arc(18, -218, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d89a6a';
  ctx.beginPath();
  ctx.moveTo(14, -216);
  ctx.lineTo(20, -210);
  ctx.lineTo(13, -209);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3a1e';
  ctx.beginPath();
  ctx.ellipse(7, -203, 9, 4, -0.2, 0, Math.PI * 2);
  ctx.ellipse(20, -203, 9, 4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d1a12';
  ctx.beginPath();
  ctx.ellipse(13, -193, 5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // State label above the farmer — the AI must be readable at a glance.
  // The scaled hat tops out near y - 240*S, so the label sits above that.
  if (opts && opts.hideLabel) return;
  const label = farmerStateLabel(f);
  const labelColor = f.state === FARMER_SPOTTED ? '#ff5a3c' : f.state === FARMER_SEARCH ? '#ffd166' : '#fff3d6';
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,12,4,0.85)';
  const w = ctx.measureText(label).width + 26;
  const labelY = y - 240 * S - 64;
  roundRect(ctx, x - w / 2, labelY, w, 40, 8);
  ctx.fill();
  text(ctx, label, x, labelY + 28, 30, labelColor, 800, 'center');
}

// --- Hazards, pickups, haystacks, gate ---
function drawHazard(ctx, h) {
  if (h.kind === 'haybale') {
    ctx.fillStyle = '#d9b45b';
    ctx.beginPath();
    ctx.arc(h.x, h.y - 22, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87f2e';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(h.x, h.y - 22, 30, i * 0.9, i * 0.9 + 0.5);
      ctx.stroke();
    }
  } else if (h.kind === 'pumpkin') {
    ctx.save();
    ctx.translate(h.x, h.y - 24);
    ctx.rotate(h.spin);
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b35c14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4c7a1e';
    ctx.fillRect(-4, -32, 8, 12);
    ctx.restore();
  } else if (h.kind === 'knife' || h.kind === 'counterknife') {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#d7dde2';
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(8, -34);
    ctx.lineTo(4, 22);
    ctx.lineTo(-4, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(-7, 22, 14, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-5, -30, 3, 44);
    ctx.restore();
  } else if (h.kind === 'trap') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(h.x - 34, h.y - 8, 68, 10);
    ctx.fillStyle = '#c0c6cc';
    ctx.beginPath();
    ctx.arc(h.x, h.y - 8, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(h.x, h.y - 8, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === 'rack') {
    ctx.strokeStyle = '#5d3a1e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(h.x - 40, h.y - 30);
    ctx.lineTo(h.x + 40, h.y - 30);
    ctx.stroke();
    ctx.fillStyle = '#c0c6cc';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(h.x + i * 28 - 6, h.y - 30);
      ctx.lineTo(h.x + i * 28 + 6, h.y - 30);
      ctx.lineTo(h.x + i * 28, h.y + 6);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, 'DUCK!', h.x, h.y - 44, 16, '#ffd166', 800, 'center');
  } else if (h.kind === 'oven') {
    // A tall glowing floor grate at the front of the playfield: jump it,
    // timed. Its top sits 78 px above the ground, so a jump of 42+ px
    // clears it — the same rule the collision check uses. The drawn width
    // comes from h.w (live spawns always use 150); staged shots may widen
    // it for the cover. The collision rule never reads h.w.
    const w = h.w || 150;
    const glow = 0.55 + Math.sin(Date.now() / 180) * 0.2;
    ctx.fillStyle = `rgba(255, 122, 26, ${glow})`;
    ctx.fillRect(h.x - w / 2, GROUND_Y - 78, w, 78);
    ctx.fillStyle = '#3a3f45';
    const bars = Math.max(4, Math.round(w / 26));
    for (let i = 0; i < bars; i++) {
      ctx.fillRect(h.x - w / 2 + 3 + (i * (w - 6)) / bars, GROUND_Y - 78, 8, 78);
    }
    ctx.strokeStyle = '#ff5a3c';
    ctx.lineWidth = 3;
    ctx.strokeRect(h.x - w / 2, GROUND_Y - 78, w, 78);
    text(ctx, 'HOT!', h.x, GROUND_Y - 90, 18, '#ff5a3c', 800, 'center');
    // Embers rising off the grate.
    ctx.fillStyle = 'rgba(255, 180, 60, 0.9)';
    for (let i = 0; i < 5; i++) {
      const rise = (Date.now() / 900 + i * 0.37) % 1;
      const ex = h.x - w / 2 + 20 + ((i * 53) % Math.max(20, w - 40));
      const ey = GROUND_Y - 78 - rise * 70;
      ctx.globalAlpha = 0.9 * (1 - rise);
      ctx.beginPath();
      ctx.arc(ex, ey, 3.5 - rise, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawPickup(ctx, p) {
  const bobY = Math.sin(p.bob) * 4;
  if (p.kind === 'corn') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + bobY, 12, 18, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c7a1e';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + bobY - 18, 8, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'cranberry') {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(p.x, p.y + bobY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(p.x - 4, p.y + bobY - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'gravy') {
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + bobY, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(p.x + 14, p.y + bobY - 4, 14, 4);
    text(ctx, 'SHIELD', p.x, p.y + bobY - 18, 12, '#ffd166', 800, 'center');
  }
}

function drawHaystack(ctx, state, s) {
  ctx.fillStyle = '#d9b45b';
  ctx.beginPath();
  ctx.moveTo(s.x - 75, LANES[s.lane] + 34);
  ctx.lineTo(s.x, LANES[s.lane] - 74);
  ctx.lineTo(s.x + 75, LANES[s.lane] + 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a87f2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s.x - 40, LANES[s.lane] + 10);
  ctx.lineTo(s.x - 10, LANES[s.lane] - 40);
  ctx.moveTo(s.x + 20, LANES[s.lane] + 10);
  ctx.lineTo(s.x + 44, LANES[s.lane] - 34);
  ctx.stroke();
  if (state.turkey.hidden && state.turkey.hideStack === s) {
    // The hidden turkey must stay readable: tail feathers + eyes peek out.
    ctx.fillStyle = PALETTE.turkeyTail;
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.translate(s.x + i * 16, LANES[s.lane] - 66);
      ctx.rotate(i * 0.3);
      ctx.beginPath();
      ctx.ellipse(0, -16, 8, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#1a0d05';
    ctx.beginPath();
    ctx.arc(s.x - 8, LANES[s.lane] - 30, 4, 0, Math.PI * 2);
    ctx.arc(s.x + 8, LANES[s.lane] - 30, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGate(ctx, gate) {
  // A fence across all lanes with ONE open gap, marked with a gold arrow.
  for (let lane = 0; lane < 3; lane++) {
    if (lane === gate.gapLane) continue;
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(gate.x - 14, LANES[lane] - 110, 28, 150);
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(gate.x - 40, LANES[lane] - 100, 80, 10);
    ctx.fillRect(gate.x - 40, LANES[lane] - 50, 80, 10);
  }
  const gy = LANES[gate.gapLane];
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(gate.x - 30, gy - 130);
  ctx.lineTo(gate.x + 30, gy - 130);
  ctx.lineTo(gate.x, gy - 100);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'GAP!', gate.x, gy - 142, 22, '#ffd166', 800, 'center');
}

// --- HUD: score, distance, feathers, stage, farmer gap, burst meter ---
function drawFeatherIcon(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#ffd166' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 16, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#b35c14' : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x + 4, y + 14);
  ctx.stroke();
}

function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(24, 12, 4, 0.88)';
  ctx.fillRect(0, 0, FIELD_W, 66);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 66, FIELD_W, 4);
  const stage = stageForDistance(state.distanceM);
  text(ctx, 'SCORE', 20, 26, 15, '#e8b88a', 800);
  text(ctx, String(computeScore(state)), 20, 58, 34, '#ffd166', 800);
  text(ctx, 'DISTANCE', 210, 26, 15, '#e8b88a', 800);
  text(ctx, `${Math.floor(state.distanceM)} m`, 210, 58, 34, '#fff3d6', 800);
  text(ctx, `STAGE ${stage.index + 1} ${stage.def.name}`, 420, 26, 15, '#e8b88a', 800);
  text(ctx, `${Math.floor(state.distanceM)}/${2000} m to the door`, 420, 52, 20, '#fff3d6', 700);
  // Farmer gap meter.
  text(ctx, `FARMER ${Math.max(0, Math.floor(state.farmerGap))}m BEHIND`, 700, 26, 15, '#e8b88a', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, 700, 36, 170, 16, 8);
  ctx.fill();
  ctx.fillStyle = state.farmerGap < 4 ? '#ff5a3c' : '#ffd166';
  roundRect(ctx, 700, 36, 170 * Math.min(1, state.farmerGap / 16), 16, 8);
  ctx.fill();
  // Burst meter.
  text(ctx, 'GOBBLE BURST', 900, 26, 15, '#e8b88a', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, 900, 36, 170, 16, 8);
  ctx.fill();
  ctx.fillStyle = state.burst >= 100 ? '#7ed957' : '#e8862e';
  roundRect(ctx, 900, 36, 170 * (state.burst / 100), 16, 8);
  ctx.fill();
  if (state.burst >= 100) text(ctx, 'READY — press G!', 900, 62, 13, '#7ed957', 800);
  // Feathers (lives) + shield.
  for (let i = 0; i < 3; i++) drawFeatherIcon(ctx, 1120 + i * 26, 34, i < state.feathers);
  if (state.shield) {
    ctx.fillStyle = '#7ed957';
    ctx.beginPath();
    ctx.arc(1216, 34, 16, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'S', 1216, 40, 18, '#241207', 800, 'center');
  }
  // Flash feedback (HIT! / CORNERED! / SHIELD! / GATE SMASHED!).
  if (state.flashText && state.time < state.flashUntil) {
    ctx.font = '800 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(state.flashText).width + 40;
    ctx.fillStyle = 'rgba(24,12,4,0.85)';
    roundRect(ctx, FIELD_W / 2 - w / 2, 84, w, 58, 10);
    ctx.fill();
    text(ctx, state.flashText, FIELD_W / 2, 126, 44, '#ff5a3c', 800, 'center');
  }
  // Hidden label — big, because a hidden turkey is otherwise invisible.
  if (state.turkey.hidden) {
    ctx.font = '800 52px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText('HIDDEN').width + 48;
    ctx.fillStyle = 'rgba(24,12,4,0.85)';
    roundRect(ctx, FIELD_W / 2 - w / 2, 150, w, 70, 12);
    ctx.fill();
    text(ctx, 'HIDDEN', FIELD_W / 2, 202, 52, '#ffd166', 800, 'center');
    text(ctx, 'the farmer is closing in — get out before he searches!', FIELD_W / 2, 236, 20, '#fff3d6', 700, 'center');
  }
}

// --- Screens ---
function drawTitle(ctx, state) {
  drawBackground(ctx, state);
  // The turkey and the farmer, big, on the title art. The farmer's state
  // label stays off here: he is title art, not the live AI.
  drawTurkey(ctx, { ...state, turkey: { ...state.turkey, lane: 2, jumpY: 0, runPhase: 0.6, hidden: false, slidingUntil: 0, invulnerableUntil: 0, burstUntil: 0 } });
  drawFarmer(ctx, { ...state, farmerGap: 9, farmer: { ...state.farmer, state: 'CHASE', runPhase: 1.2 } }, { hideLabel: true });
  ctx.fillStyle = 'rgba(24, 12, 4, 0.42)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  text(ctx, 'ROAST RUN', FIELD_W / 2, 190, 110, '#ffd166', 800, 'center');
  text(ctx, 'Outrun the farmer. Dodge the oven. Escape the table.', FIELD_W / 2, 240, 30, '#fff3d6', 700, 'center');
  text(ctx, '5 stages  ·  3 lives  ·  1 farmer who never stops', FIELD_W / 2, 286, 24, '#e8b88a', 700, 'center');
  text(ctx, 'PRESS SPACE OR CLICK TO START', FIELD_W / 2, 380, 30, '#7ed957', 800, 'center');
  text(ctx, '← → switch lane    ↑ / SPACE jump    ↓ slide — hold ↓ by a haystack to hide    G burst', FIELD_W / 2, 440, 20, '#fff3d6', 700, 'center');
  text(ctx, 'Dodge the knives. Jump the oven grate. Slip through the gate gap.', FIELD_W / 2, 472, 20, '#fff3d6', 700, 'center');
  if (state.best > 0) text(ctx, `BEST SCORE ${state.best}`, FIELD_W / 2, 520, 22, '#ffd166', 800, 'center');
}

function drawEnd(ctx, state) {
  drawBackground(ctx, state, { plain: true });
  const escaped = state.screen === 'escaped';
  const r = state.result || { score: computeScore(state) };
  ctx.fillStyle = 'rgba(24, 12, 4, 0.6)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  // The kitchen oven stays LIT behind the end card: re-draw it bright
  // over the dim overlay, so the escape reads as "out of the oven's room".
  if (state.stageIndex === 4) drawOvenUnit(ctx, 960, 420);
  if (escaped) {
    text(ctx, 'ESCAPED!', FIELD_W / 2, 210, 96, '#7ed957', 800, 'center');
    text(ctx, 'The turkey made it out the kitchen door — free!', FIELD_W / 2, 260, 26, '#fff3d6', 700, 'center');
  } else {
    text(ctx, 'CAUGHT!', FIELD_W / 2, 210, 96, '#ff5a3c', 800, 'center');
    text(ctx, 'The farmer got his Thanksgiving dinner after all.', FIELD_W / 2, 260, 26, '#fff3d6', 700, 'center');
  }
  text(ctx, `SCORE ${r.score}`, FIELD_W / 2, 340, 44, '#ffd166', 800, 'center');
  // Stats: only the ones that actually happened — never a "Bursts 0".
  const statsParts = [`Distance ${Math.floor(state.distanceM)} m`];
  if (state.corn > 0) statsParts.push(`Corn ${state.corn}`);
  if (state.cranberry > 0) statsParts.push(`Cranberries ${state.cranberry}`);
  if (state.nearMiss > 0) statsParts.push(`Near misses ${state.nearMiss}`);
  if (state.burstsUsed > 0) statsParts.push(`Bursts ${state.burstsUsed}`);
  text(ctx, statsParts.join('  ·  '), FIELD_W / 2, 392, 22, '#fff3d6', 700, 'center');
  text(ctx, `BEST ${Math.max(state.best, r.score)}`, FIELD_W / 2, 428, 22, '#e8b88a', 700, 'center');
  text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', FIELD_W / 2, 500, 30, '#7ed957', 800, 'center');
}

export function drawScene(ctx, state) {
  ctx.clearRect(0, 0, FIELD_W, FIELD_H);
  if (state.shakeMs > 0) {
    ctx.save();
    ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8);
  }
  if (state.screen === 'title') {
    drawTitle(ctx, state);
  } else if (state.screen === 'caught' || state.screen === 'escaped') {
    drawEnd(ctx, state);
  } else {
    drawBackground(ctx, state);
    if (state.gate) drawGate(ctx, state.gate);
    for (const s of state.haystacks) drawHaystack(ctx, state, s);
    for (const p of state.pickups) drawPickup(ctx, p);
    for (const h of state.hazards) drawHazard(ctx, h);
    drawFarmer(ctx, state);
    drawTurkey(ctx, state, state.turkeyScale || 1);
    drawHUD(ctx, state);
    if (state.screen === 'paused') {
      ctx.fillStyle = 'rgba(24, 12, 4, 0.6)';
      ctx.fillRect(0, 0, FIELD_W, FIELD_H);
      text(ctx, 'PAUSED', FIELD_W / 2, 340, 72, '#ffd166', 800, 'center');
      text(ctx, 'Press P to keep running', FIELD_W / 2, 392, 26, '#fff3d6', 700, 'center');
    }
  }
  if (state.shakeMs > 0) ctx.restore();
}
