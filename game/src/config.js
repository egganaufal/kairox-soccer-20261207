// Comet Cup: tuning constants and team data. One place for every number the
// pitch, the players, the ball and the match clock share.
export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the stands; the scoreboard floats above it.
export const PITCH = {
  left: 96,
  top: 104,
  right: 1184,
  bottom: 616,
};
export const GOAL = { mouth: 150, depth: 26, post: 5 };

// A match is two halves of 45 game-minutes; one real second is one game-minute,
// so a full match lasts 90 real seconds and always reaches full time.
export const MATCH = {
  halfMinutes: 45,
  halves: 2,
  kickoffCountdownSeconds: 2.2,
  goalCelebrationSeconds: 2.6,
  halftimeSeconds: 3.5,
};

export const PLAYER = {
  radius: 13,
  walkSpeed: 215,
  sprintSpeed: 305,
  aiSpeed: 205,
  staminaMax: 100,
  sprintDrainPerSecond: 30,
  staminaRegenPerSecond: 15,
  dribbleDistance: 20,
  stealCooldownSeconds: 1.5,
};

export const BALL = {
  radius: 8,
  frictionPerSecond: 1.15,
  passSpeed: 430,
  shootSpeed: 790,
  shotRiseSpeed: 250,
  gravityPerSecond: 620,
  maxSpeed: 950,
};

// Five a side: a keeper, two defenders and two forwards per team.
export const TEAMS = [
  {
    id: 0,
    name: 'Crimson Comets',
    short: 'COM',
    shirt: '#e63946',
    shirtDark: '#a8232f',
    shorts: '#ffffff',
    socks: '#e63946',
    attacksRight: true,
    players: [
      { name: 'Riko Vale', number: 1, role: 'keeper' },
      { name: 'Dara Quinn', number: 4, role: 'defender' },
      { name: 'Bima Oka', number: 5, role: 'defender' },
      { name: 'Sinta Mara', number: 9, role: 'forward' },
      { name: 'Juna Park', number: 11, role: 'forward' },
    ],
  },
  {
    id: 1,
    name: 'Azure Arrows',
    short: 'AZU',
    shirt: '#2a6fdb',
    shirtDark: '#1d4f9e',
    shorts: '#ffffff',
    socks: '#2a6fdb',
    attacksRight: false,
    players: [
      { name: 'Tomas Reed', number: 1, role: 'keeper' },
      { name: 'Igor Venn', number: 3, role: 'defender' },
      { name: 'Lena Frost', number: 6, role: 'defender' },
      { name: 'Omar Diaz', number: 10, role: 'forward' },
      { name: 'Petra Sol', number: 7, role: 'forward' },
    ],
  },
];

// Home-team formation spots, as fractions of the pitch (x across, y down),
// for the side attacking right; the away team mirrors them.
export const FORMATION = [
  { x: 0.06, y: 0.5 }, // keeper
  { x: 0.28, y: 0.24 }, // defender
  { x: 0.28, y: 0.76 }, // defender
  { x: 0.58, y: 0.32 }, // forward
  { x: 0.58, y: 0.68 }, // forward
];
