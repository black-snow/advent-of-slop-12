import {
  ANCIENT, ANCIENT_HP, ANCIENT_R, AURA_HOT, AURA_MUL, AURA_R, AURA_T, CREEP, DODGE_CHANCE, DODGE_T,
  ENEMY_HERO_WAVE, HEROES, INVIS, MAP_H, MAP_W, MORALE_MUL, MORALE_T, NGF_T, PARTAFTER_MUL, PARTAFTER_T,
  PATH, RESPAWN_ENEMY, RESPAWN_PLAYER, SUMMON, TAUNT_T, TOWER, TOWER_SPOTS, WAVE_T, XP_ANCIENT, XP_CREEP,
  XP_HERO, XP_LEVEL, XP_TOWER,
} from './config';
import { sfx } from './audio';
import type { HeroId, Side, Unit, World } from './types';

const CREP_PALS = ['socrates', 'nietzsche', 'kant', 'confucius'];

function at<T>(arr: readonly T[], i: number): T {
  return arr[Math.max(0, Math.min(i, arr.length - 1))] as T;
}

function mk(w: World, side: Side, kind: Unit['kind'], x: number, y: number): Unit {
  const u: Unit = {
    id: w.nextId++, side, kind, hero: null, x, y, r: 5, hp: 1, maxHp: 1, dmg: 0, range: 0, atkCd: 1,
    atkT: 0, speed: 0, facingX: side === 'ally' ? 1 : -1, facingY: 0, stunT: 0, slowT: 0, slowF: 1,
    shield: 0, shieldT: 0, moraleT: 0, dead: false, respawnT: 0, level: 1, xp: 0, lastHitT: -99,
    cds: [0, 0, 0], lockId: 0, buffs: {}, partyBuffed: false, nihilId: -1, nihilT: 0, wp: 0, lastHitBy: -1,
    lifeT: 0, huntId: -1, pal: '',
  };
  w.units.push(u);
  return u;
}

function mkHero(w: World, side: Side, hero: HeroId): Unit {
  const d = HEROES[hero];
  const p = ANCIENT[side];
  const u = mk(w, side, 'hero', p.x + (side === 'ally' ? 20 : -20), p.y);
  u.hero = hero;
  u.r = 6;
  u.hp = u.maxHp = d.hp;
  u.speed = d.speed;
  u.range = d.range;
  u.dmg = d.dmg;
  u.atkCd = d.atkCd;
  u.pal = side === 'enemy' ? 'enemy' : hero;
  return u;
}

export function createWorld(heroId: HeroId, enemyHeroId: HeroId): World {
  const w: World = {
    t: 0, units: [], projs: [], fx: [], wave: 0, nextWaveT: 3, towersDown: 0, heroId, enemyHeroId,
    camX: 0, camFollow: true, mouse: { x: 100, y: 135 }, over: null, nextId: 1,
  };
  for (const side of ['ally', 'enemy'] as Side[]) {
    const a = mk(w, side, 'ancient', ANCIENT[side].x, ANCIENT[side].y);
    a.hp = a.maxHp = ANCIENT_HP;
    a.r = ANCIENT_R;
  }
  for (const s of TOWER_SPOTS) {
    const u = mk(w, s.side, 'tower', s.x, s.y);
    u.hp = u.maxHp = TOWER.hp;
    u.dmg = TOWER.dmg;
    u.range = TOWER.range;
    u.atkCd = TOWER.atkCd;
    u.r = TOWER.r;
  }
  mkHero(w, 'ally', heroId);
  return w;
}

const ENEMY_PATH: { x: number; y: number }[] = [...PATH].reverse();

function march(w: World, u: Unit, dt: number): void {
  const path = u.side === 'ally' ? PATH : ENEMY_PATH;
  const p = at(path, u.wp);
  const dx = p.x - u.x;
  const dy = p.y - u.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) {
    u.wp = Math.min(u.wp + 1, path.length - 1);
    return;
  }
  const sp = u.speed * (u.slowT > 0 ? u.slowF : 1) * creepMul(w, u);
  u.facingX = dx / d;
  u.facingY = dy / d;
  u.x += (dx / d) * sp * dt;
  u.y += (dy / d) * sp * dt;
}

function creepMul(w: World, u: Unit): number {
  if (u.kind !== 'creep' || u.side !== 'ally') return 1;
  let m = u.moraleT > 0 ? MORALE_MUL : 1;
  const man = heroOf(w, 'ally');
  if (man !== null && man.hero === 'manson' && !man.dead && man.buffs.aura !== undefined && man.buffs.aura > 0) {
    if (Math.hypot(man.x - u.x, man.y - u.y) < AURA_R) m *= AURA_MUL;
  }
  return m;
}

function heroOf(w: World, side: Side): Unit | null {
  for (const u of w.units) if (u.kind === 'hero' && u.side === side && !u.dead) return u;
  return null;
}

function nearestOfKinds(w: World, u: Unit, range: number, kinds: Unit['kind'][], allowInvis = false): Unit | null {
  let best: Unit | null = null;
  let bd = range;
  for (const t of w.units) {
    if (t.dead || t.side === u.side || !kinds.includes(t.kind)) continue;
    if (!allowInvis && t.kind === 'hero' && (t.buffs.invis ?? 0) > 0) continue;
    const d = Math.hypot(t.x - u.x, t.y - u.y) - t.r;
    if (d < bd) {
      bd = d;
      best = t;
    }
  }
  return best;
}

function nearestFoe(w: World, u: Unit, range: number, allowInvis = false): Unit | null {
  let best: Unit | null = null;
  let bd = range;
  for (const t of w.units) {
    if (t.dead || t.side === u.side) continue;
    if (!allowInvis && t.kind === 'hero' && (t.buffs.invis ?? 0) > 0) continue;
    const d = Math.hypot(t.x - u.x, t.y - u.y) - t.r;
    if (d < bd) {
      bd = d;
      best = t;
    }
  }
  return best;
}

function addFx(w: World, x: number, y: number, kind: 'hit' | 'dodge' | 'stun' | 'heal' | 'cast'): void {
  w.fx.push({ x, y, t: 0.35, kind });
}

function growLevel(w: World, src: Unit): void {
  src.level += 1;
  src.maxHp = Math.round(src.maxHp * 1.1);
  src.dmg = Math.round(src.dmg * 1.08 * 10) / 10;
  src.hp = Math.min(src.maxHp, src.hp + src.maxHp * 0.3);
  addFx(w, src.x, src.y - 10, 'heal');
  sfx('levelup');
}

function addXp(w: World, src: Unit, amount: number): void {
  if (src.kind !== 'hero') return;
  src.xp += amount;
  while (Math.floor(src.xp / XP_LEVEL) + 1 > src.level) growLevel(w, src);
}

function completeLevel(w: World, src: Unit): void {
  src.xp = src.level * XP_LEVEL - 1;
  growLevel(w, src);
}

function applyDamage(w: World, target: Unit, dmg: number, srcId: number): void {
  if (target.dead) return;
  if (target.kind === 'hero' && (target.buffs.ngf ?? 0) > 0) {
    addFx(w, target.x, target.y, 'dodge');
    return;
  }
  if (target.kind === 'hero' && (target.buffs.dodge ?? 0) > 0 && Math.random() < DODGE_CHANCE) {
    addFx(w, target.x, target.y, 'dodge');
    return;
  }
  if (target.shieldT > 0 && target.shield > 0) {
    const abs = Math.min(target.shield, dmg);
    target.shield -= abs;
    dmg -= abs;
  }
  target.hp -= dmg;
  target.lastHitT = w.t;
  if (srcId >= 0) target.lastHitBy = srcId;
  addFx(w, target.x, target.y, 'hit');
  if (target.hp <= 0) kill(w, target, srcId);
}

function kill(w: World, u: Unit, srcId: number): void {
  u.dead = true;
  u.hp = 0;
  if (u.kind === 'hero') {
    u.respawnT = u.side === 'enemy' ? RESPAWN_ENEMY : RESPAWN_PLAYER;
    sfx('death');
    if (u.side === 'enemy') {
      for (const c of w.units) if (c.kind === 'creep' && c.side === 'ally') c.moraleT = MORALE_T;
    }
  } else if (u.kind === 'creep' || u.kind === 'summon') sfx('creepdie');
  else if (u.kind === 'tower') {
    sfx('towerhit');
    w.towersDown += 1;
    const src = w.units.find((s) => s.id === srcId);
    if (src !== undefined && src.kind === 'hero') {
      completeLevel(w, src);
      const c = mk(w, src.side, 'creep', u.x, u.y);
      c.pal = src.side === 'ally' ? at(CREP_PALS, u.id % 4) : 'sophist';
      c.hp = c.maxHp = CREEP.hp;
      c.dmg = CREEP.dmg;
      c.range = CREEP.range;
      c.atkCd = CREEP.atkCd;
      c.speed = CREEP.speed;
      c.r = CREEP.r;
    }
  }
  else if (u.kind === 'ancient') {
    sfx('ancientfall');
    w.over = u.side === 'enemy' ? 'win' : 'lose';
  }
  const src = w.units.find((s) => s.id === srcId);
  if (src !== undefined) {
    if (u.kind === 'creep') addXp(w, src, XP_CREEP);
    else if (u.kind === 'tower') addXp(w, src, XP_TOWER);
    else if (u.kind === 'ancient') addXp(w, src, XP_ANCIENT);
    else if (u.kind === 'hero') addXp(w, src, XP_HERO);
  }
}

function attack(w: World, u: Unit, target: Unit): void {
  let dmg = u.dmg * creepMul(w, u);
  if (u.hero === 'confucius') {
    const d = Math.hypot(target.x - u.x, target.y - u.y) || 1;
    const dot = ((u.x - target.x) / d) * target.facingX + ((u.y - target.y) / d) * target.facingY;
    if (dot < -0.33) dmg *= 2;
  }
  if (u.hero === 'nietzsche') {
    if ((u.buffs.infused ?? 0) > 0) {
      dmg *= 1.8;
      u.buffs.infused = 0;
    }
    if (u.nihilId === target.id && u.nihilT > 0) {
      dmg *= 2.5;
      u.nihilId = -1;
    }
  }
  u.atkT = u.atkCd;
  u.facingX = (target.x - u.x) / (Math.hypot(target.x - u.x, target.y - u.y) || 1);
  u.facingY = (target.y - u.y) / (Math.hypot(target.x - u.x, target.y - u.y) || 1);
  if (u.range > 40 || u.kind === 'tower' || u.kind === 'creep') {
    w.projs.push({
      side: u.side, x: u.x, y: u.y, targetId: target.id, speed: 220, dmg,
      sprite: u.kind === 'tower' || u.kind === 'creep' ? 'bubble' : u.hero === 'manson' ? 'mug' : 'bolt',
      pal: u.side, stun: 0, slow: u.hero === 'manson' ? 1 : 0,
      srcId: u.id,
    });
  } else {
    applyDamage(w, target, dmg, u.id);
    sfx('hit');
    if (u.hero === 'nietzsche') lifesteal(w, u, dmg);
  }
}

function lifesteal(w: World, u: Unit, dmg: number): void {
  const rate = (u.buffs.zara ?? 0) > 0 ? 0.4 : 0.2;
  const heal = dmg * rate;
  u.hp = Math.min(u.maxHp, u.hp + heal);
  if ((u.buffs.zara ?? 0) > 0) {
    for (const c of w.units) {
      if (c.kind === 'creep' && c.side === 'ally' && Math.hypot(c.x - u.x, c.y - u.y) < 80) {
        c.hp = Math.min(c.maxHp, c.hp + heal * 0.5);
      }
    }
  }
}

function collide(w: World, u: Unit, dt: number, moveX: number, moveY: number): void {
  if ((u.buffs.ngf ?? 0) > 0) {
    u.x += moveX;
    u.y += moveY;
  } else {
    u.x += moveX;
    u.y += moveY;
    for (const s of w.units) {
      if (s.dead || (s.kind !== 'tower' && s.kind !== 'ancient')) continue;
      const dx = u.x - s.x;
      const dy = u.y - s.y;
      const d = Math.hypot(dx, dy);
      const min = u.r + s.r;
      if (d < min && d > 0) {
        u.x = s.x + (dx / d) * min;
        u.y = s.y + (dy / d) * min;
      }
    }
  }
  u.x = Math.max(8, Math.min(MAP_W - 8, u.x));
  u.y = Math.max(8, Math.min(MAP_H - 8, u.y));
  void dt;
}

function tier(u: Unit, slot: number): number {
  const def = HEROES[u.hero as HeroId];
  const unlock = def.unlock[slot] ?? 0;
  const arr = def.cds[slot] ?? [0];
  return Math.max(0, Math.min(arr.length - 1, u.level - unlock));
}

export function cast(w: World, u: Unit, slot: number, aimX: number, aimY: number): boolean {
  if (u.dead || u.stunT > 0) return false;
  const def = HEROES[u.hero as HeroId];
  if (u.level < (def.unlock[slot] ?? 0) || (u.cds[slot] ?? 0) > 0) return false;
  const t = tier(u, slot);
  u.cds[slot] = at(def.cds[slot] ?? [0], t);
  addFx(w, u.x, u.y, 'cast');
  const foe = (range: number) => nearestFoe(w, u, range, true);
  switch (u.hero) {
    case 'socrates': {
      if (slot === 0) {
        const target = nearestTo(w, aimX, aimY, 140, u.side);
        if (target === null) return undoCast(w, u, slot, t);
        w.projs.push({ side: u.side, x: u.x, y: u.y, targetId: target.id, speed: 240, dmg: 12, sprite: 'bolt', pal: u.side, stun: 2, slow: 0, srcId: u.id });
        sfx('cast');
      } else if (slot === 1) {
        const target = nearestTo(w, aimX, aimY, 160, u.side);
        if (target === null) return undoCast(w, u, slot, t);
        for (const pal of ['plato', 'xenophon']) {
          const s = mk(w, u.side, 'summon', u.x, u.y);
          s.pal = pal;
          s.hp = s.maxHp = SUMMON.hp;
          s.dmg = SUMMON.dmg;
          s.range = SUMMON.range;
          s.atkCd = SUMMON.atkCd;
          s.speed = SUMMON.speed;
          s.lifeT = SUMMON.life;
          s.huntId = target.id;
        }
        sfx('cast');
      } else {
        u.shield = at([25, 35, 45], t);
        u.shieldT = at([2, 3, 4], t);
        sfx('cast');
      }
      return true;
    }
    case 'nietzsche': {
      if (slot === 0) {
        const d = Math.hypot(aimX - u.x, aimY - u.y) || 1;
        const dx = ((aimX - u.x) / d) * 70;
        const dy = ((aimY - u.y) / d) * 70;
        collide(w, u, 0, dx, dy);
        for (const e of w.units) {
          if (e.dead || e.side === u.side) continue;
          if (Math.hypot(e.x - u.x, e.y - u.y) < 34) {
            applyDamage(w, e, 10, u.id);
            if (!e.dead) {
              e.x += (dx / 70) * 30;
              e.y += (dy / 70) * 30;
            }
          }
        }
        sfx('hit');
      } else if (slot === 1) {
        u.buffs.zara = at([16, 14, 12], t);
        sfx('cast');
      } else {
        u.hp -= u.maxHp * 0.1;
        u.buffs.infused = 3;
        const target = nearestTo(w, aimX, aimY, 60, u.side);
        u.nihilId = target === null ? -1 : target.id;
        u.nihilT = 2;
        sfx('cast');
      }
      return true;
    }
    case 'kant': {
      if (slot === 0) {
        for (const e of w.units) {
          if (e.dead || e.side === u.side) continue;
          if (Math.hypot(e.x - u.x, e.y - u.y) < 46) applyDamage(w, e, 12, u.id);
          if (e.kind === 'creep' && e.side !== u.side && Math.hypot(e.x - u.x, e.y - u.y) < 80) {
            e.buffs.tauntT = TAUNT_T;
            e.buffs.tauntId = u.id;
          }
        }
        sfx('towerhit');
      } else if (slot === 1) {
        u.shield = 40;
        u.shieldT = 5;
        for (const c of w.units) {
          if (c.kind === 'creep' && c.side === u.side && Math.hypot(c.x - u.x, c.y - u.y) < 80) {
            c.shield = 40;
            c.shieldT = 5;
          }
        }
        sfx('cast');
      } else {
        const st = at([1, 1.2, 2], t);
        for (const e of w.units) {
          if (e.dead || e.side === u.side) continue;
          if (Math.hypot(e.x - u.x, e.y - u.y) < 90) {
            e.stunT = Math.max(e.stunT, st);
            addFx(w, e.x, e.y, 'stun');
          }
        }
        sfx('cast');
      }
      return true;
    }
    case 'confucius': {
      if (slot === 0) {
        const target = nearestTo(w, aimX, aimY, 110, u.side);
        if (target === null) return undoCast(w, u, slot, t);
        u.x = target.x - target.facingX * 20;
        u.y = target.y - target.facingY * 20;
        applyDamage(w, target, u.dmg, u.id);
        sfx('hit');
      } else if (slot === 1) {
        u.buffs.invis = at(INVIS, t);
        sfx('cast');
      } else {
        let best: Unit | null = null;
        let bd = 90;
        for (const e of w.units) {
          if (e.dead || e.side === u.side || e.kind !== 'creep') continue;
          const d = Math.hypot(e.x - aimX, e.y - aimY);
          if (d < bd) {
            bd = d;
            best = e;
          }
        }
        if (best === null) return undoCast(w, u, slot, t);
        best.side = 'ally';
        best.pal = at(CREP_PALS, best.id % 4);
        let bi = 0;
        let bdist = Infinity;
        for (let i = 0; i < PATH.length; i++) {
          const p = at(PATH, i);
          const d = Math.hypot(p.x - best.x, p.y - best.y);
          if (d < bdist) {
            bdist = d;
            bi = i;
          }
        }
        best.wp = bi;
        sfx('cast');
      }
      return true;
    }
    case 'manson': {
      if (slot === 0) {
        u.buffs.party = DODGE_T;
        u.partyBuffed = false;
        sfx('party');
      } else if (slot === 1) {
        u.buffs.aura = AURA_T;
        sfx('subscribe');
      } else {
        u.buffs.ngf = NGF_T;
        sfx('ngf');
      }
      return true;
    }
    default:
      return false;
  }
}

function undoCast(w: World, u: Unit, slot: number, t: number): boolean {
  u.cds[slot] = 0;
  void w;
  void t;
  return false;
}

function nearestTo(w: World, x: number, y: number, range: number, side: Side): Unit | null {
  let best: Unit | null = null;
  let bd = range;
  for (const t of w.units) {
    if (t.dead || t.side === side) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < bd) {
      bd = d;
      best = t;
    }
  }
  return best;
}

function spawnWave(w: World): void {
  w.wave += 1;
  const count = Math.min(20, 4 + Math.floor(w.wave / 2)) + w.towersDown;
  for (let i = 0; i < count; i++) {
    const off = (i - count / 2) * 7;
    const a = mk(w, 'ally', 'creep', ANCIENT.ally.x + 10, ANCIENT.ally.y + off * 0.4);
    a.pal = at(CREP_PALS, i % 4);
    const e = mk(w, 'enemy', 'creep', ANCIENT.enemy.x - 10, ANCIENT.enemy.y + off * 0.4);
    e.pal = 'sophist';
    for (const u of [a, e]) {
      u.hp = u.maxHp = CREEP.hp;
      u.dmg = CREEP.dmg;
      u.range = CREEP.range;
      u.atkCd = CREEP.atkCd;
      u.speed = CREEP.speed;
      u.r = CREEP.r;
    }
  }
  if (w.wave >= ENEMY_HERO_WAVE && heroOf(w, 'enemy') === null) {
    mkHero(w, 'enemy', w.enemyHeroId);
  }
}

function updateCreep(w: World, u: Unit, dt: number): void {
  if (u.stunT > 0) return;
  let target: Unit | null = null;
  if ((u.buffs.tauntT ?? 0) > 0) {
    const t = w.units.find((s) => s.id === u.buffs.tauntId && !s.dead);
    if (t !== undefined) target = t;
  }
  if (target === null) target = nearestOfKinds(w, u, 46, ['creep', 'summon']);
  if (target === null) target = nearestOfKinds(w, u, 46, ['tower', 'ancient']);
  if (target === null) target = nearestOfKinds(w, u, 46, ['hero']);
  if (target !== null) {
    const d = Math.hypot(target.x - u.x, target.y - u.y);
    if (d <= u.range + target.r) {
      u.facingX = (target.x - u.x) / d;
      u.facingY = (target.y - u.y) / d;
      if (u.atkT <= 0) attack(w, u, target);
      return;
    }
  }
  march(w, u, dt);
}

function updateSummon(w: World, u: Unit, dt: number): void {
  u.lifeT -= dt;
  if (u.lifeT <= 0) {
    u.dead = true;
    return;
  }
  if (u.stunT > 0) return;
  const hunt = w.units.find((s) => s.id === u.huntId && !s.dead);
  if (hunt !== undefined) {
    const d = Math.hypot(hunt.x - u.x, hunt.y - u.y);
    if (d < 12) {
      if (hunt.kind === 'creep') applyDamage(w, hunt, 999, u.id);
      else if (hunt.kind === 'hero') {
        applyDamage(w, hunt, 15, u.id);
        hunt.slowT = 2;
        hunt.slowF = 0.6;
      }
      u.huntId = -1;
      return;
    }
    u.x += ((hunt.x - u.x) / d) * u.speed * dt;
    u.y += ((hunt.y - u.y) / d) * u.speed * dt;
    return;
  }
  const target = nearestFoe(w, u, 60);
  if (target !== null) {
    const d = Math.hypot(target.x - u.x, target.y - u.y);
    if (d <= u.range + target.r) {
      if (u.atkT <= 0) attack(w, u, target);
      return;
    }
    u.x += ((target.x - u.x) / d) * u.speed * dt;
    u.y += ((target.y - u.y) / d) * u.speed * dt;
    return;
  }
  march(w, u, dt);
}

function enemyAi(w: World, u: Unit, dt: number): void {
  if (u.stunT > 0) return;
  const ownNear = w.units.filter((c) => !c.dead && c.side === u.side && c.kind === 'creep' && Math.hypot(c.x - u.x, c.y - u.y) < 60).length;
  const foeNear = w.units.filter((c) => !c.dead && c.side !== u.side && c.kind === 'creep' && Math.hypot(c.x - u.x, c.y - u.y) < 90).length;
  const home = ANCIENT[u.side];
  const retreat = u.hp < u.maxHp * 0.25 || (ownNear === 0 && foeNear > 0);
  let tx = home.x;
  let ty = home.y;
  let fight: Unit | null = null;
  const player = heroOf(w, u.side === 'ally' ? 'enemy' : 'ally');
  if (!retreat && player !== null) {
    const d = Math.hypot(player.x - u.x, player.y - u.y);
    const hidden = player.kind === 'hero' && (player.buffs.invis ?? 0) > 0;
    if (d < 150 && !hidden) fight = player;
  }
  if (!retreat && fight === null) {
    const creep = nearestFoe(w, u, 110);
    if (creep !== null && creep.kind === 'creep') fight = creep;
  }
  if (!retreat && fight === null) {
    for (const s of w.units) {
      if (s.dead || s.side === u.side) continue;
      if (s.kind !== 'tower' && s.kind !== 'ancient') continue;
      const ownCreepsNear = w.units.some(
        (c) => !c.dead && c.side === u.side && c.kind === 'creep' && Math.hypot(c.x - s.x, c.y - s.y) < 90,
      );
      if (ownCreepsNear) {
        fight = s;
        break;
      }
    }
  }
  if (fight !== null) {
    const d = Math.hypot(fight.x - u.x, fight.y - u.y);
    if (d <= u.range + fight.r) {
      u.facingX = (fight.x - u.x) / d;
      u.facingY = (fight.y - u.y) / d;
      if (u.atkT <= 0) attack(w, u, fight);
      for (let slot = 0; slot < 3; slot++) {
        if ((u.cds[slot] ?? 0) <= 0 && d < 120) cast(w, u, slot, fight.x, fight.y);
      }
      return;
    }
    tx = fight.x;
    ty = fight.y;
  } else if (!retreat) {
    const path = u.side === 'ally' ? PATH : ENEMY_PATH;
    const p = at(path, u.wp);
    tx = p.x;
    ty = p.y;
    u.wp = Math.min(u.wp + 1, path.length - 1);
  }
  const d = Math.hypot(tx - u.x, ty - u.y);
  if (d > 4) {
    u.facingX = (tx - u.x) / d;
    u.facingY = (ty - u.y) / d;
    const sp = u.speed * (u.slowT > 0 ? u.slowF : 1);
    collide(w, u, dt, ((tx - u.x) / d) * sp * dt, ((ty - u.y) / d) * sp * dt);
  }
}

function updateHero(w: World, u: Unit, dt: number): void {
  if (u.dead) {
    u.respawnT -= dt;
    if (u.respawnT <= 0) {
      const p = ANCIENT[u.side];
      u.x = p.x + (u.side === 'ally' ? 20 : -20);
      u.y = p.y;
      u.dead = false;
      u.hp = u.maxHp;
      u.shield = 0;
      u.shieldT = 0;
      u.atkT = 0;
      u.stunT = 0;
      u.slowT = 0;
      u.nihilT = 0;
      u.nihilId = -1;
      u.partyBuffed = false;
      u.buffs = {};
    }
    return;
  }
  if (u.hero === 'manson') {
    if ((u.buffs.party ?? 0) <= 0 && !u.partyBuffed && u.buffs.after === undefined) {
      u.partyBuffed = true;
      u.buffs.after = PARTAFTER_T;
      u.buffs.dmgMul = PARTAFTER_MUL;
    }
    if ((u.buffs.aura ?? 0) > 0) {
      for (const c of w.units) {
        if (c.kind === 'creep' && c.side === u.side && Math.hypot(c.x - u.x, c.y - u.y) < AURA_R) {
          c.hp = Math.min(c.maxHp, c.hp + AURA_HOT * dt);
        }
      }
    }
  }
  if (u.stunT > 0) return;
  if (u.side === 'enemy') {
    enemyAi(w, u, dt);
  } else {
    const mx = w.mouse.x + w.camX;
    const my = w.mouse.y;
    const dx = mx - u.x;
    const dy = my - u.y;
    const d = Math.hypot(dx, dy);
    u.facingX = d > 1 ? dx / d : u.facingX;
    u.facingY = d > 1 ? dy / d : u.facingY;
    if (d > 8) {
      const sp = u.speed * (u.slowT > 0 ? u.slowF : 1);
      collide(w, u, dt, (dx / d) * sp * dt, (dy / d) * sp * dt);
    }
    let target: Unit | null = null;
    const lock = w.units.find((s) => s.id === u.lockId && !s.dead && s.side !== u.side);
    if (lock !== undefined) target = lock;
    else target = nearestFoe(w, u, u.range);
    if (target !== null) {
      const dd = Math.hypot(target.x - u.x, target.y - u.y);
      if (dd <= u.range + target.r && u.atkT <= 0) attack(w, u, target);
    }
    const front = w.units
      .filter((s) => !s.dead && s.side === 'ally' && (s.kind === 'creep' || s.kind === 'tower'))
      .reduce((m, s) => Math.max(m, s.x), 0);
    if (u.x < front && w.t - u.lastHitT > 8 && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + (u.maxHp / 8) * dt);
    }
  }
}

export function update(w: World, dt: number): void {
  w.t += dt;
  w.nextWaveT -= dt;
  if (w.nextWaveT <= 0) {
    spawnWave(w);
    w.nextWaveT = WAVE_T;
  }
  for (const u of w.units) {
    if (u.dead) {
      if (u.kind === 'hero') updateHero(w, u, dt);
      continue;
    }
    u.atkT -= dt;
    u.stunT -= dt;
    u.slowT -= dt;
    u.shieldT -= dt;
    u.moraleT -= dt;
    u.nihilT -= dt;
    for (const k of Object.keys(u.buffs)) if (k !== 'tauntId') u.buffs[k] = (u.buffs[k] ?? 0) - dt;
    for (let i = 0; i < 3; i++) u.cds[i] = (u.cds[i] ?? 0) - dt;
    if (u.kind === 'hero') updateHero(w, u, dt);
    else if (u.kind === 'creep') updateCreep(w, u, dt);
    else if (u.kind === 'summon') updateSummon(w, u, dt);
    else if (u.kind === 'tower') {
      if (u.stunT > 0) continue;
      let target: Unit | null = null;
      if (u.lastHitBy >= 0 && w.t - u.lastHitT < 3) {
        const attacker = w.units.find((s) => s.id === u.lastHitBy && !s.dead && s.side !== u.side);
        if (attacker !== undefined) target = attacker;
      }
      if (target === null) target = nearestOfKinds(w, u, u.range, ['creep', 'summon']);
      if (target === null) target = nearestOfKinds(w, u, u.range, ['hero']);
      if (target !== null && u.atkT <= 0) attack(w, u, target);
    }
  }
  for (const p of w.projs) {
    const target = w.units.find((s) => s.id === p.targetId && !s.dead);
    if (target === undefined) {
      p.speed = -1;
      continue;
    }
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 6) {
      applyDamage(w, target, p.dmg, p.srcId);
      if (p.stun > 0) target.stunT = Math.max(target.stunT, p.stun);
      if (p.slow > 0) {
        target.slowT = p.slow;
        target.slowF = 0.6;
      }
      p.speed = -1;
    } else {
      p.x += (dx / d) * p.speed * dt;
      p.y += (dy / d) * p.speed * dt;
    }
  }
  w.projs = w.projs.filter((p) => p.speed > 0);
  for (const f of w.fx) f.t -= dt;
  w.fx = w.fx.filter((f) => f.t > 0);
}