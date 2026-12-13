import { AURA_R, HEROES, PATH, VIEW_H, VIEW_W } from './config';
import { ANCIENT_PAL, BUBBLE_PAL, SOPHIST_PAL, TOWER_PAL, heroPal, sprite } from './sprites';
import type { HeroId, Unit, World } from './types';

const SELECT_ORDER: HeroId[] = ['socrates', 'nietzsche', 'kant', 'confucius', 'manson'];

function palFor(u: Unit): Record<string, string> {
  if (u.kind === 'tower') return TOWER_PAL;
  if (u.kind === 'ancient') return ANCIENT_PAL[u.side];
  if (u.pal === 'sophist') return SOPHIST_PAL;
  return heroPal(u.pal);
}

function gridFor(u: Unit): { name: string; scale: number } {
  if (u.kind === 'tower') return { name: 'tower', scale: 2 };
  if (u.kind === 'ancient') return { name: 'ancient', scale: 2 };
  return { name: 'hero', scale: 1 };
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frac: number, color: string): void {
  ctx.fillStyle = '#000';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#333';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.round(w * frac)), h);
}

export function renderWorld(ctx: CanvasRenderingContext2D, w: World): void {
  ctx.fillStyle = '#16211a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-Math.round(w.camX), 0);
  ctx.strokeStyle = '#2c3a2c';
  ctx.lineWidth = 16;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  PATH.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  const man = w.units.find((u) => u.kind === 'hero' && u.side === 'ally' && u.hero === 'manson');
  if (man !== undefined && !man.dead && (man.buffs.aura ?? 0) > 0) {
    ctx.strokeStyle = '#ff5e8a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(man.x, man.y, AURA_R, 0, Math.PI * 2);
    ctx.stroke();
  }
  const units = w.units.filter((u) => !u.dead).sort((a, b) => a.y - b.y);
  for (const u of units) {
    const g = gridFor(u);
    const img = sprite(g.name, palFor(u), g.scale, u.facingX < 0);
    const hidden = u.kind === 'hero' && (u.buffs.invis ?? 0) > 0;
    ctx.globalAlpha = hidden ? 0.35 : 1;
    ctx.drawImage(img, Math.round(u.x - img.width / 2), Math.round(u.y - img.height / 2));
    ctx.globalAlpha = 1;
    if (u.kind !== 'creep' || u.hp < u.maxHp) {
      bar(ctx, u.x - 8, u.y - u.r - 8, 16, 2, u.hp / u.maxHp, u.side === 'ally' ? '#4caf50' : '#e05252');
    }
    if (u.shieldT > 0 && u.shield > 0) {
      ctx.strokeStyle = '#9ad0ff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(u.x, u.y, u.r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (u.stunT > 0) {
      ctx.fillStyle = '#ffd75e';
      ctx.fillRect(u.x - 3, u.y - u.r - 12, 2, 2);
      ctx.fillRect(u.x + 1, u.y - u.r - 14, 2, 2);
    }
  }
  for (const p of w.projs) {
    const img = sprite(p.sprite, BUBBLE_PAL[p.pal]);
    ctx.drawImage(img, Math.round(p.x - img.width / 2), Math.round(p.y - img.height / 2));
  }
  for (const f of w.fx) {
    ctx.strokeStyle = f.kind === 'hit' ? '#fff' : f.kind === 'dodge' ? '#9ad0ff' : f.kind === 'heal' ? '#4caf50' : '#ffd75e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 4 + (0.35 - f.t) * 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderHud(ctx: CanvasRenderingContext2D, w: World): void {
  const h = w.units.find((u) => u.kind === 'hero' && u.side === 'ally');
  if (h === undefined) return;
  const def = HEROES[h.hero as HeroId];
  if (h.dead) {
    ctx.font = '12px monospace';
    ctx.fillStyle = '#e05252';
    ctx.fillText(`respawn in ${Math.ceil(h.respawnT)}s`, VIEW_W / 2 - 52, VIEW_H / 2);
    ctx.font = '8px monospace';
  }
  ctx.font = '8px monospace';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${def.name} lv${h.level}`, 6, 12);
  bar(ctx, 6, 16, 90, 5, h.hp / h.maxHp, '#4caf50');
  bar(ctx, 6, 24, 90, 3, (h.xp % 100) / 100, '#9ad0ff');
  ctx.fillText(`wave ${w.wave}`, VIEW_W - 46, 12);
  const letters = ['Q', 'W', 'E'];
  for (let slot = 0; slot < 3; slot++) {
    const x = VIEW_W / 2 - 42 + slot * 30;
    const y = VIEW_H - 26;
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 1, y - 1, 24, 24);
    ctx.fillStyle = '#222';
    ctx.fillRect(x, y, 22, 22);
    const unlock = def.unlock[slot] ?? 0;
    if (h.level < unlock) {
      ctx.fillStyle = '#888';
      ctx.fillText(`lv${unlock}`, x + 3, y + 14);
    } else {
      ctx.fillStyle = '#fff';
      ctx.fillText(letters[slot] ?? '?', x + 8, y + 14);
      const cd = h.cds[slot] ?? 0;
      if (cd > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        const cdsArr = def.cds[slot] ?? [1];
        ctx.fillRect(x, y, 22, 22 * Math.min(1, cd / (cdsArr[0] ?? 1)));
      }
    }
  }
}

export function renderSelect(ctx: CanvasRenderingContext2D, wins: Record<string, number>): void {
  ctx.fillStyle = '#16211a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('League of Logos', VIEW_W / 2 - 70, 40);
  ctx.font = '8px monospace';
  const allWon = SELECT_ORDER.slice(0, 4).every((h) => (wins[h] ?? 0) > 0);
  SELECT_ORDER.forEach((id, i) => {
    const locked = id === 'manson' && !allWon;
    const x = 40 + i * 82;
    const y = 70;
    ctx.fillStyle = locked ? '#101010' : '#222';
    ctx.fillRect(x, y, 70, 90);
    ctx.strokeStyle = '#444';
    ctx.strokeRect(x, y, 70, 90);
    const img = sprite('hero', heroPal(id === 'manson' && locked ? 'enemy' : id), 2);
    ctx.globalAlpha = locked ? 0.25 : 1;
    ctx.drawImage(img, x + 35 - img.width / 2, y + 8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.fillText(locked ? '???' : HEROES[id].name, x + 8, y + 62);
    ctx.fillStyle = '#aaa';
    ctx.fillText(locked ? 'win all four' : HEROES[id].role, x + 8, y + 74);
    if ((wins[id] ?? 0) > 0) {
      ctx.fillStyle = '#4caf50';
      ctx.fillText('won', x + 8, y + 84);
    }
  });
  ctx.fillStyle = '#aaa';
  ctx.fillText('mouse: move + aim   click: target   Q W E: abilities', 60, 190);
  ctx.fillText('click a hero to start', 60, 202);
}

export function renderOver(ctx: CanvasRenderingContext2D, w: World): void {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.font = '16px monospace';
  ctx.fillStyle = w.over === 'win' ? '#4caf50' : '#e05252';
  ctx.fillText(w.over === 'win' ? 'Victory' : 'Defeat', VIEW_W / 2 - 30, VIEW_H / 2 - 10);
  ctx.font = '8px monospace';
  ctx.fillStyle = '#fff';
  ctx.fillText('click to return', VIEW_W / 2 - 40, VIEW_H / 2 + 8);
}