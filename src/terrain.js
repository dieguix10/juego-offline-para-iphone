// Terreno, lugares y rocas: compartido entre las reglas y los gráficos.
import { GRID } from './data.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = t => t * t * (3 - 2 * t); return lerp(lerp(hash(i, j), hash(i + 1, j), s(u)), lerp(hash(i, j + 1), hash(i + 1, j + 1), s(u)), s(v)); };
export const LIMIT = 122;
export const POIS = { // d: mazmorra a la que lleva
  capsula: { x: 46, z: -18, n: 'Cápsula de Nadia' }, azul: { x: -58, z: 30, n: 'Cueva azul', d: 'azul' }, hermes: { x: 72, z: 60, n: 'Base Hermes', d: 'hermes' },
  faro: { x: -72, z: -82, n: 'El Faro', d: 'faro' }, roja: { x: 28, z: -92, n: 'Gruta roja', d: 'roja' }, bunker: { x: -100, z: 2, n: 'Búnker 7', d: 'bunker' },
};
const PL = Object.values(POIS);
export function height(x, z) {
  const d = Math.pow(x ** 4 + z ** 4, .25), r = clamp((d - 31) / 34, 0, 1), rim = Math.sin(clamp((d - 31) / 30, 0, 1) * Math.PI);
  let h = r * r * 13 * noise(x * .035 + 9, z * .035) + rim * 5 * noise(x * .09, z * .09 + 4) + r * 3 * noise(x * .22, z * .22) - (d > 95 ? (d - 95) * .02 : 0);
  for (const p of PL) { const q = Math.hypot(x - p.x, z - p.z); if (q < 20) { const k = clamp((q - 8) / 12, 0, 1); h = lerp(3, h, k * k * (3 - 2 * k)); } }
  return h;
}
let seed = 4242; const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const ROCKS = [];
while (ROCKS.length < 420) {
  const x = rng() * 260 - 130, z = rng() * 260 - 130, d = Math.max(Math.abs(x), Math.abs(z)); if (d < 28.5 || PL.some(p => Math.hypot(p.x - x, p.z - z) < 11)) continue;
  const s = Math.pow(rng(), 3) * (d > 40 ? 4.5 : 1.8) + .25; ROCKS.push({ x, z, s, r: [rng() * 6, rng() * 6, rng() * 6], q: [.5 + rng() * .5, .7 + rng() * .4], c: rng() });
}
export const w2 = (g, n = 1) => (g - GRID / 2) * 2 + n;
