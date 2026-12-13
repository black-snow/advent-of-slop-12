export type Side = 'ally' | 'enemy';
export type HeroId = 'socrates' | 'nietzsche' | 'kant' | 'confucius' | 'manson';
export type Kind = 'creep' | 'summon' | 'tower' | 'ancient' | 'hero';

export interface Fx {
  x: number;
  y: number;
  t: number;
  kind: 'hit' | 'dodge' | 'stun' | 'heal' | 'cast';
}

export interface Projectile {
  side: Side;
  x: number;
  y: number;
  targetId: number;
  speed: number;
  dmg: number;
  sprite: string;
  pal: Side;
  stun: number;
  slow: number;
  srcId: number;
}

export interface Unit {
  id: number;
  side: Side;
  kind: Kind;
  hero: HeroId | null;
  x: number;
  y: number;
  r: number;
  hp: number;
  maxHp: number;
  dmg: number;
  range: number;
  atkCd: number;
  atkT: number;
  speed: number;
  facingX: number;
  facingY: number;
  stunT: number;
  slowT: number;
  slowF: number;
  shield: number;
  shieldT: number;
  moraleT: number;
  dead: boolean;
  respawnT: number;
  level: number;
  xp: number;
  lastHitT: number;
  lastHitBy: number;
  cds: number[];
  lockId: number;
  buffs: Record<string, number>;
  partyBuffed: boolean;
  nihilId: number;
  nihilT: number;
  wp: number;
  lifeT: number;
  huntId: number;
  pal: string;
}

export interface World {
  t: number;
  units: Unit[];
  projs: Projectile[];
  fx: Fx[];
  wave: number;
  nextWaveT: number;
  towersDown: number;
  heroId: HeroId;
  enemyHeroId: HeroId;
  camX: number;
  camFollow: boolean;
  mouse: { x: number; y: number };
  over: 'win' | 'lose' | null;
  nextId: number;
}