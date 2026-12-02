// Starlight Salvage — tuning constants. One place for every number the
// game balances on, so a wave or a speed is a single edit, not a hunt.
export const FIELD = { width: 960, height: 540 };

export const SHIP = {
  radius: 12,
  thrust: 1500, // px/s^2 toward the pointer or the keys
  maxSpeed: 340,
  drag: 0.55, // exponential damping per second while coasting
  turn: 14, // how fast the nose follows the velocity
  invulnerableSeconds: 2,
};

export const CORE = { x: 480, y: 270, radius: 46, hotRadius: 150 };

export const POD = {
  radius: 9,
  value: 10,
  driftMin: 20,
  driftMax: 42,
  lifeSeconds: 12,
  spawnEverySeconds: 1.15,
  maxOnField: 7,
};

export const GOLDEN_POD = {
  radius: 11,
  value: 50,
  spawnEverySeconds: 7,
  lifeSeconds: 8,
};

export const DEBRIS = {
  radiusMin: 10,
  radiusMax: 22,
  speedMin: 30,
  speedMax: 95,
  spinMax: 2.2, // rad/s
  baseCount: 4,
  perWave: 2,
  maxCount: 14,
  speedPerWave: 0.08, // +8% per wave
};

export const COMBO = {
  windowSeconds: 3,
  max: 5,
};

export const WAVE = {
  // pods to collect before the next wave starts
  quota: (wave) => 6 + wave * 2,
};

export const LIVES = 3;

export const COLORS = {
  space: '#070b1d',
  star: '#cfe4ff',
  coreRing: '#ff9d5c',
  coreGlow: '#ffb347',
  pod: '#39e6c3',
  podGlow: '#7dffec',
  golden: '#ffd94d',
  goldenGlow: '#fff3a0',
  debris: '#8d97ad',
  debrisDark: '#5b6376',
  ship: '#e8f4ff',
  shipAccent: '#ff5d73',
  flame: '#ffb347',
  text: '#eef4ff',
  dim: '#8fa3c8',
  danger: '#ff5d73',
  banner: '#ffd94d',
};
