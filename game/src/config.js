// ROAST RUN — all tuning numbers, the autumn palette, and the five stages.
// Every number the HUD shows (stage length, total distance, lives) comes from
// here, so a screenshot can never disagree with the game itself.
export const FIELD_W = 1280;
export const FIELD_H = 720;
export const GROUND_Y = 648;
export const LANES = [468, 540, 612]; // lane centre y, back to front
export const TURKEY_X = 300;
export const STAGE_LENGTH_M = 400;
export const TOTAL_DISTANCE_M = 2000;
export const STAGE_COUNT = 5;
export const START_LIVES = 3;
export const START_FARMER_GAP_M = 10;
export const BURST_MAX = 100;
export const BURST_GAIN_CORN = 12;
export const BURST_GAIN_CRANBERRY = 25;
export const BURST_PUSHBACK_M = 5;
export const HIT_FARMER_CLOSE_M = 3;
export const INVULNERABLE_MS = 1500;
export const HIDE_SEARCH_AFTER_MS = 4000;
export const HIDE_CORNER_AFTER_MS = 6000;
export const GATE_OPEN_MS = 2500;
export const METER_PER_PX = 1 / 55; // 55 px of scroll = 1 metre

export const SPEEDS = {
  base: 7.0, // m/s in stage 1
  perStage: 0.6, // +m/s per stage
  burst: 13.5, // m/s while GOBBLE BURST runs
  burstDurationMs: 1800,
};

export const SCORE = {
  corn: 10,
  cranberry: 25,
  stageBonus: 100,
  nearMiss: 5,
};

// Autumn palette — one coherent identity: harvest gold, pumpkin orange,
// brick red, timber brown, cornfield green.
export const PALETTE = {
  gold: '#ffd166',
  goldDeep: '#f7b731',
  pumpkin: '#e8862e',
  brick: '#c0392b',
  brickDark: '#8e2f23',
  timber: '#7a4a26',
  timberDark: '#5d3a1e',
  cornGreen: '#8a9a3b',
  cream: '#fff3d6',
  ink: '#241207',
  hudBg: 'rgba(24, 12, 4, 0.88)',
  hudEdge: '#ffd166',
  turkeyBody: '#6b4226',
  turkeyWing: '#54331d',
  turkeyTail: '#8a5a2b',
  turkeyTailTip: '#d9a441',
  wattle: '#c0392b',
  beak: '#f7b731',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#3b5b8c',
  farmerHat: '#d9b45b',
  farmerSkin: '#e8b88a',
  ovenSteel: '#9aa3ab',
  ovenGlow: '#ff7a1a',
  ovenHot: '#ffb347',
};

// Five stages, farmyard to kitchen. Each stage owns one hazard type, so the
// game visibly grows harder and the kitchen — with its oven — is the climax.
export const STAGES = [
  {
    name: 'FARMYARD',
    sub: 'Stage 1 · dawn gold',
    skyTop: '#f7c873',
    skyBottom: '#e8862e',
    ground: '#8a5a2b',
    groundLine: '#5d3a1e',
    hazard: 'haybale',
    hazardLabel: 'HAY BALES',
    spawnEveryMs: 1150,
  },
  {
    name: 'BARN',
    sub: 'Stage 2 · amber',
    skyTop: '#e8a94e',
    skyBottom: '#c97b2d',
    ground: '#7a4a26',
    groundLine: '#54331d',
    hazard: 'pumpkin',
    hazardLabel: 'ROLLING PUMPKINS',
    spawnEveryMs: 1050,
  },
  {
    name: 'CORNFIELD',
    sub: 'Stage 3 · green-gold',
    skyTop: '#d9c25a',
    skyBottom: '#8a9a3b',
    ground: '#6e7d2e',
    groundLine: '#4c5a1e',
    hazard: 'knife',
    hazardLabel: 'FALLING KNIVES',
    spawnEveryMs: 950,
  },
  {
    name: 'FARMHOUSE HALL',
    sub: 'Stage 4 · warm wood',
    skyTop: '#c98a4a',
    skyBottom: '#8a5a2b',
    ground: '#6b4226',
    groundLine: '#4a2c17',
    hazard: 'trap',
    hazardLabel: 'MOUSE TRAPS + RACKS',
    spawnEveryMs: 880,
  },
  {
    name: 'KITCHEN',
    sub: 'Stage 5 · red-hot',
    skyTop: '#d95d3a',
    skyBottom: '#a83c22',
    ground: '#5d3a1e',
    groundLine: '#3f2712',
    hazard: 'oven',
    hazardLabel: 'OVEN GRATES + KNIVES',
    spawnEveryMs: 800,
  },
];

export function stageForDistance(distanceM) {
  const i = Math.min(STAGE_COUNT - 1, Math.floor(distanceM / STAGE_LENGTH_M));
  return { index: i, def: STAGES[i] };
}

export function speedForStage(stageIndex) {
  return SPEEDS.base + SPEEDS.perStage * stageIndex;
}

// Score is always computed from the same formula, never typed by hand.
export function computeScore(s) {
  return (
    Math.floor(s.distanceM) +
    s.corn * SCORE.corn +
    s.cranberry * SCORE.cranberry +
    s.stagesCleared * SCORE.stageBonus +
    s.nearMiss * SCORE.nearMiss
  );
}

export const BEST_KEY = 'roast-run-best';
