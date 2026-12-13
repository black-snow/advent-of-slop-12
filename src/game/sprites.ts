export type Palette = Record<string, string>;

const GRIDS: Record<string, string[]> = {
  hero: [
    '....bbbb........',
    '...bkkskb.......',
    '...kkkkkk.......',
    '....keek........',
    '...rrrrrr.......',
    '..rrrrrrrr......',
    '..rrrrrrrr......',
    '..r.rrrr.r......',
    '....rrrr........',
    '....rrrr........',
    '...rr..rr.......',
    '...oo..oo.......',
  ],
  creep: [
    '..bbbb..',
    '.bkkskb.',
    '.kkkkkk.',
    '..rrrr..',
    '.rrrrrr.',
    '..r..r..',
    '..o..o..',
  ],
  tower: [
    '.r.r.r.r....',
    '.rrrrrrr....',
    '..rrrrr.....',
    '..rrrrr.....',
    '..rrrrr.....',
    '..rrrrr.....',
    '.rrrrrrr....',
  ],
  ancient: [
    '....aa......',
    '...aaaa.....',
    '..rrrrrr....',
    '.rr.rr.rr...',
    '.rr.rr.rr...',
    '.rr.rr.rr...',
    '.rrrrrrrr...',
    '..rrrrrr....',
  ],
  bubble: ['.www.', 'w...w', '.www.', '..w...'],
  bolt: ['.www.', 'wwwww'],
  mug: ['.www.', '.w.w.', '.www.'],
};

const cache = new Map<string, HTMLCanvasElement>();

export function sprite(name: string, pal: Palette, scale = 1, flip = false): HTMLCanvasElement {
  const key = `${name}|${JSON.stringify(pal)}|${scale}|${flip}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const grid = GRIDS[name] ?? [];
  const w = Math.max(...grid.map((r) => r.length));
  const h = grid.length;
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const g = c.getContext('2d');
  if (g === null) return c;
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x] ?? '.';
      if (ch === '.') continue;
      const col = pal[ch];
      if (col === undefined) continue;
      g.fillStyle = col;
      const px = flip ? w - 1 - x : x;
      g.fillRect(px * scale, y * scale, scale, scale);
    }
  });
  cache.set(key, c);
  return c;
}

const skin = '#e0b089';
const dark = '#e0b089';

export const HERO_PAL: Record<string, Palette> = {
  socrates: { b: '#d8d8d8', k: skin, r: '#4a6fa5', o: '#3a3a42', e: '#fff', a: '#ffd75e' },
  nietzsche: { b: '#5a4632', k: skin, r: '#7a2b2b', o: '#2b1c1c', e: '#fff', a: '#c94f4f' },
  kant: { b: '#8a8a92', k: skin, r: '#55565e', o: '#26262b', e: '#fff', a: '#9ad0ff' },
  confucius: { b: '#26262b', k: skin, r: '#2e6b4f', o: '#1c3a2c', e: '#fff', a: '#7ee0a8' },
  manson: { b: '#6b4a2f', k: skin, r: '#1c1c1c', o: '#3a2a1a', e: '#fff', a: '#ff5e8a' },
  enemy: { b: '#241430', k: dark, r: '#3a1f4d', o: '#180b22', e: '#e3c8ff', a: '#a05eff' },
  plato: { b: '#d8d8d8', k: skin, r: '#35618f', o: '#22303f', e: '#fff', a: '#8ab4ff' },
  xenophon: { b: '#4a3a2a', k: skin, r: '#4f7a3a', o: '#243a1c', e: '#fff', a: '#a8e08a' },
};

export const SOPHIST_PAL: Palette = { b: '#1d1027', k: '#d8c0a8', r: '#4b2a63', o: '#241430', e: '#e3c8ff', a: '#a05eff' };

const FALLBACK: Palette = { b: '#888888', k: '#e0b089', r: '#666666', o: '#333333', e: '#ffffff', a: '#ffffff' };

export function heroPal(key: string): Palette {
  return HERO_PAL[key] ?? FALLBACK;
}

export const TOWER_PAL: Palette = { r: '#8b8b93', a: '#c9c9d1' };
export const ANCIENT_PAL = {
  ally: { r: '#c9b458', a: '#ffe9a8' },
  enemy: { r: '#7a4a8a', a: '#c98aff' },
};
export const BUBBLE_PAL = {
  ally: { w: '#ffffff' },
  enemy: { w: '#c9a6ff' },
};