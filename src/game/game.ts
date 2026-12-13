import { MAP_W, STEP, VIEW_H, VIEW_W } from './config';
import { sfx, unlockAudio } from './audio';
import { renderHud, renderOver, renderSelect, renderWorld } from './render';
import { cast, createWorld, update } from './world';
import type { HeroId, World } from './types';

const WINS_KEY = 'lol_wins';
const ORDER: HeroId[] = ['socrates', 'nietzsche', 'kant', 'confucius', 'manson'];
const FOUR: HeroId[] = ['socrates', 'nietzsche', 'kant', 'confucius'];

function loadWins(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(WINS_KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function recordWin(id: HeroId): void {
  const wins = loadWins();
  wins[id] = (wins[id] ?? 0) + 1;
  localStorage.setItem(WINS_KEY, JSON.stringify(wins));
}

export function start(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  let screen: 'select' | 'play' | 'over' = 'select';
  let world: World | null = null;
  let wins = loadWins();
  let mouseX = VIEW_W / 2;
  let mouseY = VIEW_H / 2;
  let acc = 0;
  let last = performance.now();

  const toWorld = (): { x: number; y: number } => {
    const w = world;
    return w === null ? { x: mouseX, y: mouseY } : { x: mouseX + w.camX, y: mouseY };
  };

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * VIEW_W;
    mouseY = ((e.clientY - r.top) / r.height) * VIEW_H;
    if (world !== null) {
      world.mouse.x = mouseX;
      world.mouse.y = mouseY;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    unlockAudio();
    const r = canvas.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * VIEW_W;
    const sy = ((e.clientY - r.top) / r.height) * VIEW_H;
    if (screen === 'select') {
      const allWon = FOUR.every((h) => (wins[h] ?? 0) > 0);
      ORDER.forEach((id, i) => {
        const x = 40 + i * 82;
        if (sx >= x && sx <= x + 70 && sy >= 70 && sy <= 160) {
          if (id === 'manson' && !allWon) return;
          const enemy = FOUR[Math.floor(Math.random() * FOUR.length)] ?? 'socrates';
          world = createWorld(id, enemy);
          world.mouse.x = sx;
          world.mouse.y = sy;
          screen = 'play';
          acc = 0;
        }
      });
      return;
    }
    if (screen === 'over') {
      screen = 'select';
      wins = loadWins();
      world = null;
      return;
    }
    if (world === null) return;
    const p = { x: sx + world.camX, y: sy };
    let lock = 0;
    for (const u of world.units) {
      if (u.dead || u.side === 'ally') continue;
      if (Math.hypot(u.x - p.x, u.y - p.y) < 14) lock = u.id;
    }
    const hero = world.units.find((u) => u.kind === 'hero' && u.side === 'ally');
    if (hero !== undefined) hero.lockId = lock;
  });

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'arrowleft' || key === 'arrowright') {
      if (world !== null) world.camFollow = false;
      return;
    }
    if (world !== null) {
      world.camFollow = true;
      const hero = world.units.find((u) => u.kind === 'hero' && u.side === 'ally');
      if (hero !== undefined && (key === 'q' || key === 'w' || key === 'e')) {
        const slot = key === 'q' ? 0 : key === 'w' ? 1 : 2;
        const p = toWorld();
        cast(world, hero, slot, p.x, p.y);
      }
    }
  });

  const keysDown = new Set<string>();
  window.addEventListener('keydown', (e) => keysDown.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keysDown.delete(e.key.toLowerCase()));

  function frame(now: number): void {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    if (screen === 'play' && world !== null) {
      while (acc >= STEP) {
        update(world, STEP);
        acc -= STEP;
      }
      const hero = world.units.find((u) => u.kind === 'hero' && u.side === 'ally');
      if (world.camFollow) {
        if (hero !== undefined) world.camX = Math.max(0, Math.min(MAP_W - VIEW_W, hero.x - VIEW_W / 2));
      } else {
        const dir = keysDown.has('arrowleft') ? -1 : keysDown.has('arrowright') ? 1 : 0;
        world.camX = Math.max(0, Math.min(MAP_W - VIEW_W, world.camX + dir * 240 * acc));
      }
      if (world.over !== null) {
        if (world.over === 'win') recordWin(world.heroId);
        wins = loadWins();
        screen = 'over';
        sfx(world.over === 'win' ? 'levelup' : 'death');
      }
    } else {
      acc = 0;
    }
    if (screen === 'select') renderSelect(ctx, wins);
    else if (world !== null) {
      renderWorld(ctx, world);
      if (screen === 'play') renderHud(ctx, world);
      else renderOver(ctx, world);
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}