// Ember Clash — arena, fighter and move tuning. One place for every number
// the fight is balanced on, so a tweak here is a tweak everywhere.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GROUND_Y = 612;
export const ARENA = { left: 70, right: 1210 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;

export const WALK_SPEED = 3.6;
export const DASH_SPEED = 10.5;
export const DASH_TIME = 12; // frames
export const JUMP_VELOCITY = 14.5;
export const GRAVITY = 0.85;
export const BODY_W = 56; // fighter body half-width used for push-apart
export const BODY_H = 148;

// Move table: every move has a distinct reach and recovery, which is the
// whole matchup. range is measured from the attacker's chest to the foe's
// chest; startup/active/recovery are in frames at 60 fps.
export const MOVES = {
  jab: {
    label: 'Jab', startup: 4, active: 3, recovery: 7,
    range: 78, damage: 5, knockback: 70, hitstun: 10, blockstun: 6,
    meterGain: 9, meterCost: 0, launch: 0, projectile: false,
  },
  kick: {
    label: 'Kick', startup: 7, active: 4, recovery: 11,
    range: 108, damage: 7, knockback: 170, hitstun: 13, blockstun: 8,
    meterGain: 11, meterCost: 0, launch: 0, projectile: false,
  },
  heavy: {
    label: 'Heavy Cross', startup: 12, active: 4, recovery: 18,
    range: 132, damage: 9, knockback: 280, hitstun: 16, blockstun: 10,
    meterGain: 13, meterCost: 0, launch: 0, projectile: false,
  },
  uppercut: {
    label: 'Uppercut', startup: 9, active: 4, recovery: 20,
    range: 88, damage: 12, knockback: 200, hitstun: 20, blockstun: 12,
    meterGain: 6, meterCost: 25, launch: 11, projectile: false,
  },
  special: {
    label: 'Special', startup: 14, active: 2, recovery: 22,
    range: 0, damage: 10, knockback: 120, hitstun: 14, blockstun: 9,
    meterGain: 0, meterCost: 100, launch: 0, projectile: true,
  },
};

export const FIGHTER_DEFS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'Crimson Fox of the Pier',
    body: '#e23b2e', bodyDark: '#8f130c', trim: '#ffb347', hair: '#ff7a1a',
    skin: '#f2c9a0', pants: '#3a2a4a', accent: '#ffcf5c',
    projectile: { color: '#ff7a1a', core: '#ffe08a', name: 'Ember Burst' },
  },
  tide: {
    id: 'tide',
    name: 'Tide',
    title: 'Wave Warden of the Deep',
    body: '#1f6fd6', bodyDark: '#0d3f8f', trim: '#7fe3ff', hair: '#123a6b',
    skin: '#cfe8ff', pants: '#12263f', accent: '#7fe3ff',
    projectile: { color: '#2fb7ff', core: '#c9f4ff', name: 'Tide Wave' },
  },
};

export const PROJECTILE_SPEED = 9;
export const PROJECTILE_R = 16;
