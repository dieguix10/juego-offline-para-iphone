// El guardián del Faro: tres fases, rayos que barren la sala, ondas que se saltan esquivando y un núcleo que se abre.
import { FOES, CELL } from './hero.js';
import { harm } from './pals.js';
const hyp = Math.hypot, R = Math.random;
const reach = (a, x, z, s, c, m = 26) => { let l = 1; while (l < m && !a.solid(x + s * l, z + c * l)) l += .5; return l; };
export function guardian(a, e, dt, d, see) { // devuelve true si este instante ya está decidido
  const h = a.h, F = FOES.boss; if (!h.f.gd && !a.left('rel') && see && d < 15) { h.f.gd = 1; e.cd = 1.4; e.ch = 0; e.warn = false; a.shots = []; a.talk('!guardian'); return true; }
  if (a.left('rel')) { e.mv = 0; e.cd = 1; return true; } if (!h.f.gd) return false; const k = e.hp / e.max, p = k > .66 ? 1 : k > .33 ? 2 : 3;
  if (p > (e.fase || 1)) { e.fase = p; e.sw = null; e.open = 0; e.ch = 0; e.warn = false; e.cd = 1.7; e.n = 0; a.fx({ k: 'roar', x: e.x, z: e.z }); a.bark('fase' + p); ring(a, e.x, e.z); if (a.foes.length < 5) for (let i = 0; i < 2; i++) a.spawn(p === 2 ? 'drone' : 'wasp', e.x + (i ? 2.5 : -2.5), e.z, { on: true, hp: 24 }); return true; }
  if (e.open > 0) { e.open -= dt; e.mv = 0; e.ch = 0; e.cd = Math.max(e.cd, .5); return true; }
  if (e.sw) { const w = e.sw; e.mv = 0; e.a += w.v * dt * .4; if (w.w > 0) { w.w -= dt; if (w.w <= 0) a.fx({ k: 'laserOn', x: e.x, z: e.z }); return true; } w.a += w.v * dt; w.t -= dt;
    for (let i = 0; i < w.n; i++) { const g = w.a + i / w.n * 6.283, s = Math.sin(g), c = Math.cos(g), L = w.L[i] = reach(a, e.x, e.z, s, c), hit = o => { const x = o.x - e.x, z = o.z - e.z, f = x * s + z * c; return f > 0 && f < L && Math.abs(x * c - z * s) < .55; }; if (a.inv <= 0 && hit(a)) { a.hurt(17); a.inv = Math.max(a.inv, .7); if (!a.d) return true; } for (const q of a.pals) if (hit(q)) harm(a, q, 24); }
    if (p === 3 && (w.b = (w.b || .9) - dt) <= 0) { w.b = 1.1; for (let i = -1; i < 2; i++) a.bolt(e.x, e.z, Math.atan2(a.x - e.x, a.z - e.z) + i * .3, 8, 10); }
    if (w.t <= 0) { e.sw = null; e.open = 3.4 + (a.pals.some(q => q.who === 'Irina' && !q.down) ? 1.4 : 0); a.fx({ k: 'core', x: e.x, z: e.z }); if (!h.f.core) { h.f.core = 1; a.toast('El núcleo está abierto: recibe el doble de daño', 'good'); } } return true; }
  if ((e.fase || 1) < 2 || e.ch > 0 || e.cd > 0 || !see) return false; e.m = (e.m || 0) + 1;
  if (e.m % 3 === 1) { const n = p === 3 ? 2 : 1, g = e.a + Math.PI * .5; e.sw = { w: 1.25, t: p === 3 ? 4.6 : 4.2, a: g, v: (R() < .5 ? -1 : 1) * (p === 3 ? .82 : .95), n, L: [] }; for (let i = 0; i < n; i++) e.sw.L[i] = reach(a, e.x, e.z, Math.sin(g + i * Math.PI), Math.cos(g + i * Math.PI)); e.cd = 1; a.fx({ k: 'alarm' }); return true; }
  if (e.m % 3 === 2) { ring(a, e.x, e.z); if (p === 3) setRing(e); e.cd = p === 3 ? 1.2 : 1; return true; } return false;
}
const setRing = e => { e.rg = 2; e.rt = .75; };
export function ring(a, x, z) { (a.rings ??= []).push({ id: a.id++, x, z, r: 1.6, v: 7.2 }); a.fx({ k: 'slam', x, z }); }
export function ringStep(a, dt) { // la onda recorre el suelo: se pasa esquivando a través de ella
  const b = a.foes.find(e => e.k === 'boss'); if (b?.rg > 0 && (b.rt -= dt) <= 0) { b.rg--; b.rt = .85; ring(a, b.x, b.z); } if (!a.rings?.length) return; if (!a.d) { a.rings = []; return; }
  for (const r of [...a.rings]) { r.r += r.v * dt; if (r.r > 15) { a.rings.splice(a.rings.indexOf(r), 1); continue; } if (Math.abs(hyp(a.x - r.x, a.z - r.z) - r.r) < .5 && a.inv <= 0 && a.see(r.x, r.z, a.x, a.z)) { a.hurt(13); if (!a.d) { a.rings = []; return; } a.inv = Math.max(a.inv, .5); } for (const q of a.pals) if (Math.abs(hyp(q.x - r.x, q.z - r.z) - r.r) < .4) harm(a, q, 9); }
}
