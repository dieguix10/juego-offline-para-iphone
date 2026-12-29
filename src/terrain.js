// Terreno, lugares y rocas: compartido entre las reglas y los gráficos.
import { GRID } from './data.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = t => t * t * (3 - 2 * t); return lerp(lerp(hash(i, j), hash(i + 1, j), s(u)), lerp(hash(i, j + 1), hash(i + 1, j + 1), s(u)), s(v)); };
export const LIMIT = 122;
export const POIS = { // d: mazmorra a la que lleva
  capsula: { x: 46, z: -18, n: 'Cápsula de Nadia' }, azul: { x: -58, z: 30, n: 'Cueva azul', d: 'azul' }, hermes: { x: 72, z: 60, n: 'Base Hermes', d: 'hermes' },
  faro: { x: -72, z: -82, n: 'El Faro', d: 'faro' }, roja: { x: 28, z: -92, n: 'Gruta roja', d: 'roja' }, bunker: { x: -100, z: 2, n: 'Búnker 7', d: 'bunker' }, grieta: { x: 10, z: -52, n: 'La Grieta', d: 'grieta' }, cola: { x: 27, z: 47, n: 'Cola de la nave', s: [6, 15, 9] }, antena: { x: 91, z: -36, n: 'Antena de Hermes', s: [14, 26, 16] }, // s: radio llano, donde acaba la explanada y zona sin rocas grandes
};
const PL = Object.values(POIS);
// Cráteres repartidos lejos de la base y de los lugares importantes: [x, z, radio]
const CR = [[52, 26, 12], [-44, -38, 10], [8, 62, 13], [-24, 84, 11], [62, -58, 14], [-86, -34, 12], [98, 18, 13], [-60, 78, 9], [38, 98, 10], [-28, -66, 9], [104, -84, 14], [-108, 62, 13], [84, -8, 7], [-46, 4, 6]];
function raw(x, z) {
  const d = Math.pow(x ** 4 + z ** 4, .25), r = clamp((d - 31) / 34, 0, 1), rim = Math.sin(clamp((d - 31) / 30, 0, 1) * Math.PI);
  let h = r * r * 13 * noise(x * .035 + 9, z * .035) + rim * 5 * noise(x * .09, z * .09 + 4) + r * 3 * noise(x * .22, z * .22) - (d > 95 ? (d - 95) * .02 : 0);
  for (const [a, b, r] of CR) { const q = Math.hypot(x - a, z - b) / r; if (q < 1.7) h += q < 1 ? (q * q * 1.35 - 1) * r * .2 : (1 - (q - 1) / .7) ** 2 * r * .07; }
  for (const p of PL) { const c = p.s, q = Math.hypot(x - p.x, z - p.z); if (q < (c ? c[1] : 20)) { const k = clamp(c ? (q - c[0]) / (c[1] - c[0]) : (q - 8) / 12, 0, 1); h = lerp(3, h, k * k * (3 - 2 * k)); } }
  return h;
}
// Cuencas: los cráteres y dos hondonadas junto a la base tienen el borde nivelado, para que el agua no se salga cuando el hielo se funda. b es el fondo y h el nivel máximo
export const LAKES = [...CR, [39, -2, 6.5], [-18, 42, 8]].map(([x, z, r]) => { let h = 0; for (let i = 0; i < 24; i++) h += raw(x + Math.cos(i / 24 * 6.283) * r, z + Math.sin(i / 24 * 6.283) * r) / 24; const deep = Math.min(2.9, .9 + r * .17); return { x, z, r, h, b: h - deep }; });
export function height(x, z) {
  let h = raw(x, z);
  for (const l of LAKES) { const dx = x - l.x, dz = z - l.z, m = l.r * 1.6; if (dx > m || dx < -m || dz > m || dz < -m) continue; const q = Math.hypot(dx, dz) / l.r; const e = l.h + .3; if (q < 1) h = e - (1 - q * q) * (e - l.b); else if (q < 1.6) { const k = (q - 1) / .6; h = lerp(e, h, k * k * (3 - 2 * k)); } }
  return h;
}
export const level = (l, f) => l.b - .1 + (l.h - l.b + .1) * clamp(f, 0, 1);
export const waterAt = (x, z, f) => { if (f > 0) for (const l of LAKES) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.05) { const y = level(l, f); if (y > height(x, z)) return y; } return -99; };
// Lo que se ve a lo lejos, fuera de la zona jugable: sierras y mesetas
export function vista(x, z) {
  const d = Math.hypot(x, z), h = height(x, z); if (d < 132) return h; const k = clamp((d - 132) / 130, 0, 1), r = (a, b, s) => 1 - Math.abs(2 * noise(a * s + 31, b * s + 7) - 1);
  return h + k * k * (3 - 2 * k) * (Math.pow(r(x, z, .012), 2) * 62 + r(x, z, .034) * 15 + noise(x * .1, z * .1) * 5 - 12);
}
let seed = 4242; const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const ROCKS = [];
while (ROCKS.length < 420) {
  const x = rng() * 260 - 130, z = rng() * 260 - 130, d = Math.max(Math.abs(x), Math.abs(z)); if (d < 28.5 || PL.some(p => p !== POIS.grieta && !p.s && Math.hypot(p.x - x, p.z - z) < 11)) continue;
  const s = Math.pow(rng(), 3) * (d > 40 ? 4.5 : 1.8) + .25, far = x < -24 && x > -80 && z > 2 && z < 48; ROCKS.push({ x, z, s: far ? Math.min(s, 1.4) : s, r: [rng() * 6, rng() * 6, rng() * 6], q: [.5 + rng() * .5, .7 + rng() * .4], c: rng() });
}
for (const k of ROCKS) if (Math.hypot(k.x - POIS.grieta.x, k.z - POIS.grieta.z) < 11 || PL.some(p => p.s && Math.hypot(k.x - p.x, k.z - p.z) < p.s[2]) || Math.hypot(k.x - 16, k.z - 31) < 4) k.s = Math.min(k.s, .5); // la Grieta y la cola de la nave llegaron después: el resto de rocas sigue donde estaba en las partidas antiguas
export const w2 = (g, n = 1) => (g - GRID / 2) * 2 + n;
