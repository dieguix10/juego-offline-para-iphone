import { GRID, TYPES } from './data.js';
export const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]], LONE = new Set(['solar', 'turret', 'battery', 'melter', 'heater']);
// Red de caminos: cada edificio se une por lo más corto a lo que ya está unido
export function net(s) {
  const occ = new Uint8Array(GRID * GRID), way = new Uint8Array(GRID * GRID), at = (i, j) => i < 0 || j < 0 || i >= GRID || j >= GRID ? -1 : j * GRID + i, L = s.buildings.filter(b => b.prog > 0); for (const b of s.buildings) { const n = TYPES[b.type].size; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = at(b.x + i, b.z + j); if (k >= 0) occ[k] = 1; } } for (const d of s.deposits) { const k = at(d.x, d.z); if (k >= 0) occ[k] = 1; }
  const doors = b => { const n = TYPES[b.type].size, m = (n - 1) >> 1, c = [[b.x + m, b.z + n], [b.x + n, b.z + m], [b.x - 1, b.z + m], [b.x + m, b.z - 1]].map(q => at(...q)).filter(k => k >= 0 && !occ[k]); return c; }, mid = b => Math.hypot(b.x + TYPES[b.type].size / 2 - GRID / 2, b.z + TYPES[b.type].size / 2 - GRID / 2);
  const Q = L.filter(b => !LONE.has(b.type)).sort((a, b) => mid(a) - mid(b)); if (Q.length < 2) return way; const first = doors(Q[0]); if (!first.length) return way; way[first[0]] = 1;
  for (const b of Q.slice(1)) { const D = doors(b); if (!D.length || D.some(k => way[k])) continue; const from = new Int32Array(GRID * GRID).fill(-2), q = [D[0]]; from[D[0]] = -1; let hit = -1; for (let h = 0; h < q.length && hit < 0; h++) { const k = q[h], i = k % GRID, j = (k - i) / GRID, p = from[k] >= 0 ? k - from[k] : 0, o = [...D4].sort((a, b) => (Math.abs(b[0] + b[1] * GRID - p) < 1) - (Math.abs(a[0] + a[1] * GRID - p) < 1)); for (const [a, c] of o) { const m = at(i + a, j + c); if (m < 0 || occ[m] || from[m] !== -2) continue; from[m] = k; if (way[m]) { hit = m; break; } q.push(m); } } for (let k = hit; k >= 0; k = from[k]) way[k] = 1; }
  return way;
}
