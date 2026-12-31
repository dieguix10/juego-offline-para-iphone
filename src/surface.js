// Sucesos de superficie: cosas que pasan ahí fuera mientras andas y que merece la pena ir a ver.
import { CH, STORY } from './story.js';
import { FOES } from './hero.js';
import { LAKES, LIMIT, POIS } from './terrain.js';
const R = Math.random, rnd = (a, b) => a + R() * (b - a), hyp = Math.hypot, pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FALL = { drop: 6, star: 2.6 }, WAVES = [['drone', 'spider'], ['wasp', 'spider', 'drone'], ['lancer', 'spider', 'wasp', 'drone']];
const side = (x, z) => { const a = Math.atan2(x, -z) / Math.PI * 4; return ['al norte', 'al noreste', 'al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste'][(Math.round(a) + 8) % 8]; };
const SAY = {
  drop: d => [`Un contenedor de la Tierra está cayendo ${d}. Las máquinas también lo han visto.`, `Señal de paracaídas ${d}. Iba en la carga de la Hermes y nadie lo reclamó.`],
  star: d => [`Meteorito pequeño ${d}. Lo que queda dentro vale más que un mes de laboratorio.`, `Impacto ${d}. Sigue caliente y brilla. Yo iría a mirar.`],
  mule: d => [`Una mula de carga de MADRE pasa ${d}. Lleva de todo y corre poco menos que tú.`, `Veo un robot de carga ${d}, con escolta. Si te das prisa, lo que lleva es tuyo.`],
  beacon: d => [`Hay una baliza vieja ${d}. Si la enciendes, vendrán máquinas. Si aguantas, sabré dónde esconden las piezas.`, `Una baliza de la Hermes sigue viva ${d}. Encenderla hace mucho ruido.`],
};
function place(a, lo, hi) { // un sitio llano y libre, ni pegado a la base ni encima de otra cosa
  for (let i = 0; i < 60; i++) { const q = R() * 6.28, r = rnd(lo, hi), x = clamp(a.x + Math.sin(q) * r, 8 - LIMIT, LIMIT - 8), z = clamp(a.z + Math.cos(q) * r, 8 - LIMIT, LIMIT - 8); if (hyp(x, z) > 31 && hyp(x - a.x, z - a.z) > lo * .7 && !a.blocked(x, z, 2.4) && !Object.values(POIS).some(p => hyp(p.x - x, p.z - z) < 11) && !LAKES.some(l => hyp(l.x - x, l.z - z) < l.r + 2)) return { x, z }; } return null;
}
export const quiet = a => { const s = a.g.s, M = STORY[s.mission]; return !a.d && !a.auto && !a.over && s.mission > CH.capsula && !M?.raid && !M?.night && !M?.fin && !(M?.w === 'antena' && a.h.ant > 0) && a.combat <= 0 && !a.raiding; };
export function begin(a, k) {
  const p = place(a, 24, 46); if (!p) return false; const h = a.h, d = side(p.x - a.x, p.z - a.z); h.ev = { k, ...p, t: 0, st: 0 }; h.evN = (h.evN || 0) + 1; a.fx({ k: 'say', m: ['ARES', pick(SAY[k](d))] }); a.fx({ k: 'news', e: k });
  if (k === 'mule') { h.ev.st = 1; a.spawn('mule', p.x, p.z, { on: true, life: 80 }); a.spawn('drone', p.x + 2, p.z + 2); a.spawn('drone', p.x - 2, p.z - 2); } return true;
}
const end = (a, ok) => { const h = a.h; if (ok) h.st.ev = (h.st.ev || 0) + 1; h.ev = null; h.evT = rnd(130, 230); };
const wave = (a, L, x, z, r) => { const q = R() * 6.28; L.forEach((k, i) => { const b = q + (i - 1) * .5; let l = r; while (l > 7 && a.blocked(x + Math.cos(b) * l, z + Math.sin(b) * l, 1)) l--; a.spawn(k, x + Math.cos(b) * l, z + Math.sin(b) * l, { on: true, cd: 1.4 }); }); };
export function surfStep(a, dt) {
  const h = a.h, e = h.ev; if (!e) { h.evT ??= 40; if (quiet(a) && (h.evT -= dt) <= 0) { const n = a.g.s.t % 24, L = ['drop', 'mule', 'beacon', n > 18 || n < 6 ? 'star' : 'drop', 'star'].filter(k => k !== h.evL); h.evL = pick(L); if (!begin(a, h.evL)) h.evT = 20; } return; }
  e.t += dt; const d = hyp(e.x - a.x, e.z - a.z);
  if (e.k === 'mule') { if (!a.foes.some(f => f.k === 'mule')) end(a, a.muled); a.muled = false; return; }
  if (!e.st) { if (e.k === 'beacon' || e.t > FALL[e.k]) { e.st = 1; if (e.k !== 'beacon') a.fx({ k: 'land', e: e.k, x: e.x, z: e.z }); } return; }
  if (e.k === 'drop' && !e.g && d < 22) { e.g = 1; const n = a.g.sol; wave(a, n > 14 ? ['brute', 'drone', 'wasp'] : n > 6 ? ['spider', 'drone', 'spider'] : ['spider', 'drone'], e.x, e.z, 8); }
  if (e.k === 'beacon' && e.st === 2) { if (d > 30) { e.st = 1; e.n = 0; a.toast('Te has alejado y la baliza se ha apagado', 'bad'); return; } e.w -= dt; const near = a.foes.some(f => hyp(f.x - e.x, f.z - e.z) < 30); if (e.w <= 0 || e.n && !near && e.w < 11) { if (e.n < 3) { wave(a, WAVES[e.n++], e.x, e.z, 20); e.w = 13; a.fx({ k: 'alarm' }); } else if (!near) { a.xp(45); a.gain({ parts: 9, sci: 10, metal: 12 }, true); if (h.med < 5) h.med++; a.fx({ k: 'pulse', x: e.x, z: e.z }); a.toast('Baliza asegurada: piezas, ciencia y un botiquín', 'good'); end(a, true); return; } } }
  if (e.t > 300 && d > 30) end(a, false);
}
export function surfNear(a, at) { // la acción que ofrece, si estás al lado
  const h = a.h, e = h.ev; if (!e || e.st !== 1 || e.k === 'mule' || !at(e, 3)) return null; const foes = a.foes.some(f => f.on && hyp(f.x - e.x, f.z - e.z) < 15), off = { l: 'Elimina las máquinas', t: 0, key: 'no', off: true };
  if (e.k === 'drop') return foes ? off : { l: 'Abrir suministros', t: 1.3, key: 'evd', do: () => { a.xp(22); a.gain({ parts: 7, metal: 18, food: 14 }, true); if (h.med < 5) h.med++; a.fx({ k: 'open', x: e.x, z: e.z }); a.toast('Suministros: comida, metal, piezas y un botiquín', 'good'); end(a, true); } };
  if (e.k === 'star') return { l: 'Extraer el núcleo', t: 2.4, key: 'evs', mine: { x: e.x, z: e.z }, do: () => { a.xp(25); a.gain({ sci: 18 }, true); h.en = 100; a.fx({ k: 'ready' }); a.fx({ k: 'mined', x: e.x, z: e.z, c: 'crystal' }); a.toast('Núcleo del meteorito: ciencia y el pulso cargado', 'good'); end(a, true); } };
  return { l: 'Encender la baliza', t: 1.2, key: 'evb', do: () => { e.st = 2; e.n = 0; e.w = 2.5; a.xp(5); a.fx({ k: 'gen', x: e.x, z: e.z }); a.toast('Aguanta tres oleadas cerca de la baliza'); } };
}
export function mule(a, e, dt) { // huye de ti; si no la alcanzas a tiempo, se entierra
  const F = FOES.mule, x = e.x - a.x, z = e.z - a.z, d = hyp(x, z) || 1; e.life -= dt; if (h2(e)) { e.x = clamp(e.x, 5 - LIMIT, LIMIT - 5); e.z = clamp(e.z, 5 - LIMIT, LIMIT - 5); }
  if (e.life <= 0) { a.foes.splice(a.foes.indexOf(e), 1); a.fx({ k: 'pop2', x: e.x, z: e.z }); a.toast('La mula se ha escapado'); return; }
  const w = Math.sin(a.g.s.t * 5 + e.id) * .7; let mx = x / d * (d < 30 ? 1 : .2) - e.x / LIMIT * 1.1, mz = z / d * (d < 30 ? 1 : .2) - e.z / LIMIT * 1.1; [mx, mz] = [mx - mz * w, mz + mx * w]; const l = hyp(mx, mz) || 1, v = F.sp * (d < 20 ? 1 : .5); [mx, mz] = a.dodge(e, mx / l, mz / l, v, dt); if (e.climb > 0) { e.x += mx * v * dt; e.z += mz * v * dt; } else a.move(e, mx * v * dt, mz * v * dt, F.r * .8); e.mv = v / F.sp; const q = Math.atan2(mx, mz); e.a = q;
}
const h2 = e => Math.max(Math.abs(e.x), Math.abs(e.z)) > LIMIT - 5;
