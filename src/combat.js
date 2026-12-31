// Lo que da gusto al pelear: esquiva perfecta, críticos, el pulso y el botín que salta al suelo.
import { FOES, BOSS } from './hero.js';
import { power } from './rift.js';
const R = Math.random, rnd = (a, b) => a + R() * (b - a), hyp = Math.hypot;
export function menace(a) { // ¿hay algo a punto de darte?
  for (const e of a.foes) { if (e.hid || !e.on) continue; const F = FOES[e.k], d = hyp(e.x - a.x, e.z - a.z); if (e.wind > 0 && d < F.range + 1.6 || F.boom && d < 3.2 || e.lt > 0 && e.lt < .5 || e.ch > 0 && d < 7) return true; }
  return a.shots.some(s => { const x = a.x - s.x, z = a.z - s.z; return !s.mine && hyp(x, z) < 3.6 && x * s.vx + z * s.vz > 0; }) || a.marks.some(m => m.foe && m.t < .6 && hyp(m.x - a.x, m.z - a.z) < m.r + .4);
}
export function perfect(a) { // esquivar en el último momento: todo se ralentiza y tus disparos pegan más
  const st = a.h.st; st.pf = (st.pf || 0) + 1; a.sl = .8; a.pf = 2.6; a.inv = Math.max(a.inv, .55); charge(a, 24); a.fx({ k: 'perfect', x: a.x, z: a.z }); if (st.pf === 1) a.toast('Esquiva perfecta: durante un momento, todos tus disparos son críticos', 'good');
}
export function charge(a, n) { const h = a.h, was = h.en || 0; if (was >= 100 || a.auto) return; h.en = Math.min(100, was + n); if (h.en >= 100) { a.fx({ k: 'ready' }); if (!h.f.pul) { h.f.pul = 1; a.toast('Pulso cargado: tócalo para aturdir a todo lo que te rodea', 'good'); } } }
export function pulse(a) {
  const h = a.h; if ((h.en || 0) < 100 || a.driving || a.over) return false; h.en = 0; a.hs = .07; a.inv = Math.max(a.inv, .6); a.shots = a.shots.filter(s => s.mine); a.fx({ k: 'nova', x: a.x, z: a.z }); const d = (38 + h.lvl * 5) * (a.run ? power(a) : 1);
  for (const e of [...a.foes]) { const l = hyp(e.x - a.x, e.z - a.z); if (e.hid || a.dozing(e) || l > 8.5) continue; if (!BOSS[e.k]) { e.stun = Math.max(e.stun || 0, 1.9); e.wind = e.lt = 0; push(a, e, 1.6); } a.dmgFoe(e, d, 0x7fe3ff, true); if (!a.foes.length) break; } h.en = 0; return true;
}
export function push(a, e, n) { const F = FOES[e.k], x = e.x - a.x, z = e.z - a.z, l = hyp(x, z) || 1; if (BOSS[e.k] || !F.sp) return; n /= Math.max(.6, F.r * 1.7); if (F.fly && !a.d) { e.x += x / l * n; e.z += z / l * n; } else a.move(e, x / l * n, z / l * n, F.r * .7); }
// ---------- Botín: salta del enemigo y vuela hacia ti
const LOOT = { mule: [['metal', 9], ['metal', 9], ['metal', 9], ['parts', 4], ['parts', 4], ['sci', 8], ['hp', 25]], brute: [['metal', 5], ['metal', 5], ['metal', 5], ['parts', 3], ['parts', 3], ['hp', 18]] };
export function spill(a, e) {
  const L = LOOT[e.k] ? LOOT[e.k].filter(o => !a.run || o[0] !== 'hp') : []; if (!L.length && e.k !== 'mite') { if (R() < .45) L.push(['metal', 3]); if (R() < .17) L.push(['parts', 1]); if (a.p && a.p.hp < 75 && R() < (a.run ? .07 : .22)) L.push(['hp', 12]); }
  for (const [k, n] of L) { const q = R() * 6.28, v = rnd(2.4, 5); (a.drops ??= []).push({ id: a.id++, k, n, x: e.x, z: e.z, vx: Math.sin(q) * v, vz: Math.cos(q) * v, t: 0, d: a.d }); }
}
const grab = (a, o) => { if (o.k === 'hp') { if (a.p) a.p.hp = Math.min(a.hpMax, Math.max(a.p.hp, 0) + o.n); a.fx({ k: 'pick', c: 'hp', x: a.x, z: a.z }); } else { a.gain({ [o.k]: o.n }, true); a.fx({ k: 'pick', c: o.k, x: a.x, z: a.z }); } };
export function dropStep(a, dt) {
  const D = a.drops; if (!D?.length) return;
  for (const o of [...D]) {
    if (o.d !== a.d) { D.splice(D.indexOf(o), 1); grab(a, o); continue; } // has entrado o salido de una cueva: te lo llevas
    o.t += dt; const x = a.x - o.x, z = a.z - o.z, l = hyp(x, z) || .01; if (o.t > .5 && (l < 6 || o.t > 7)) { const v = 5 + (o.t - .5) * 16 + (o.t > 7 ? l : 0); o.vx += (x / l * v - o.vx) * Math.min(1, dt * 12); o.vz += (z / l * v - o.vz) * Math.min(1, dt * 12); } else { o.vx *= Math.exp(-dt * 5); o.vz *= Math.exp(-dt * 5); }
    o.x += o.vx * dt; o.z += o.vz * dt; if (o.t > .5 && l < .8 + dt * 9) { D.splice(D.indexOf(o), 1); grab(a, o); }
  }
}
