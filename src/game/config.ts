import type { HeroId, Side } from './types';

export const VIEW_W = 480;
export const VIEW_H = 270;
export const MAP_W = 1440;
export const MAP_H = 270;
export const STEP = 1 / 60;

export interface Pt {
  x: number;
  y: number;
}

export const PATH: Pt[] = [
  { x: 60, y: 135 },
  { x: 300, y: 135 },
  { x: 450, y: 70 },
  { x: 720, y: 70 },
  { x: 990, y: 200 },
  { x: 1140, y: 200 },
  { x: 1380, y: 135 },
];

export const TOWER_SPOTS: { x: number; y: number; side: Side }[] = [
  { x: 240, y: 135, side: 'ally' },
  { x: 560, y: 82, side: 'ally' },
  { x: 1200, y: 135, side: 'enemy' },
  { x: 880, y: 188, side: 'enemy' },
];

export const ANCIENT: Record<Side, Pt> = {
  ally: { x: 60, y: 135 },
  enemy: { x: 1380, y: 135 },
};

export interface HeroDef {
  name: string;
  role: string;
  hp: number;
  speed: number;
  range: number;
  dmg: number;
  atkCd: number;
  ranged: boolean;
  unlock: [number, number, number];
  cds: [number[], number[], number[]];
}

export const HEROES: Record<HeroId, HeroDef> = {
  socrates: {
    name: 'Socrates', role: 'wizard', hp: 90, speed: 62, range: 80, dmg: 8, atkCd: 0.9, ranged: true,
    unlock: [2, 4, 6], cds: [[10, 8, 5], [20, 18, 15], [18, 15, 12]],
  },
  nietzsche: {
    name: 'Nietzsche', role: 'leech', hp: 120, speed: 66, range: 26, dmg: 10, atkCd: 0.8, ranged: false,
    unlock: [2, 4, 6], cds: [[8, 7, 6], [16, 14, 12], [12, 10, 8]],
  },
  kant: {
    name: 'Kant', role: 'tank', hp: 160, speed: 54, range: 26, dmg: 11, atkCd: 1.0, ranged: false,
    unlock: [2, 4, 6], cds: [[6, 5, 4], [14, 12, 10], [30, 25, 20]],
  },
  confucius: {
    name: 'Confucius', role: 'rogue', hp: 100, speed: 70, range: 26, dmg: 9, atkCd: 0.7, ranged: false,
    unlock: [2, 4, 6], cds: [[10, 8, 6], [14, 12, 10], [16, 14, 12]],
  },
  manson: {
    name: 'Mark Manson', role: 'whatever', hp: 110, speed: 64, range: 70, dmg: 7, atkCd: 0.8, ranged: true,
    unlock: [2, 4, 6], cds: [[12, 10, 8], [16, 14, 12], [20, 18, 15]],
  },
};

export const CREEP = { hp: 40, dmg: 6, speed: 40, range: 30, atkCd: 1.1, r: 4 };
export const SUMMON = { hp: 60, dmg: 8, speed: 60, range: 14, atkCd: 1.0, r: 4, life: 12 };
export const TOWER = { hp: 500, dmg: 12, range: 130, atkCd: 1.2, r: 9 };
export const ANCIENT_HP = 1200;
export const ANCIENT_R = 11;

export const WAVE_T = 25;
export const XP_CREEP = 8;
export const XP_TOWER = 60;
export const XP_ANCIENT = 200;
export const XP_HERO = 150;
export const XP_LEVEL = 100;

export const RESPAWN_PLAYER = 6;
export const RESPAWN_ENEMY = 20;
export const ENEMY_HERO_WAVE = 3;

export const MORALE_T = 10;
export const MORALE_MUL = 1.1;
export const DODGE_T = 5;
export const DODGE_CHANCE = 0.35;
export const PARTAFTER_T = 4;
export const PARTAFTER_MUL = 1.25;
export const AURA_R = 100;
export const AURA_T = 6;
export const AURA_MUL = 1.2;
export const AURA_HOT = 2;
export const NGF_T = 3;
export const INVIS: [number, number, number] = [2, 2.5, 3];
export const HEAL_DELAY = 8;
export const TAUNT_T = 2;