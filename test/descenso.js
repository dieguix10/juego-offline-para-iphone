// Jugador automático para la Grieta: baja, esquiva y elige poderes. Mide hasta dónde se llega.
// Uso directo: node test/descenso.js [segundos] [arma] [torpeza 0-1] [facil|normal|dura]
import { Sim } from '../src/sim.js'; import { Adv, CELL, DN, FOES } from '../src/hero.js'; import { choose } from '../src/rift.js';
const hyp = Math.hypot, R = Math.random;
export function dive({ diff = 'normal', w = 'pistol', clumsy = .35, max = 40, up = {}, ends } = {}) {
  const g = Sim.create(diff, true), a = new Adv(g), h = a.h; g.s.quick = 1; h.w = w; h.own = [w]; h.med = 2; a.begin(up, true); let t = 0, idle = 0, side = 1, think = 0, plan = { x: 0, z: 0 }, last = 0; const times = [], why = [];
  while (!a.over && a.run.n <= max && t < 3600) {
    for (const f of g.fx.splice(0)) if (f.k === 'enter') { times.push(Math.round(t)); idle = t; } while (a.run?.pick) choose(a, a.run.pick[Math.floor(R() * a.run.pick.length)]);
    const inp = { x: 0, z: 0, fire: 1, act: 1 }; if (a.p.hp < a.hpMax * .4) a.medkit(); if ((think -= .033) <= 0) { think = .12 + clumsy * .25; if (R() < .15) side = -side;
      const T = a.target(), see = T && a.see(a.x, a.z, T.x, T.z), wide = see && [[.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]].every(o => !a.solid(a.x + o[0], a.z + o[1]) && a.see(a.x + o[0], a.z + o[1], T.x, T.z)), d = T ? hyp(T.x - a.x, T.z - a.z) : 0; let x = 0, z = 0;
      if (T) { let gx = T.x, gz = T.z; if (!wide) { const f = a.flow(T.x, T.z), n = a.follow(f, a.x, a.z); if (n) { gx = n[0]; gz = n[1]; } } const l = hyp(gx - a.x, gz - a.z) || 1, near = a.foes.length ? (d < 6.5 && see ? -1 : d > 10 || !wide ? 1 : 0) : 1; x = (gx - a.x) / l * near; z = (gz - a.z) / l * near; if (see && a.foes.length) { x += -(gz - a.z) / l * side * .8; z += (gx - a.x) / l * side * .8; } }
      for (const m of a.marks) if (hyp(m.x - a.x, m.z - a.z) < m.r + .6 && R() > clumsy) { const l = hyp(a.x - m.x, a.z - m.z) || 1; x = (a.x - m.x) / l * 2; z = (a.z - m.z) / l * 2; if (m.t < .45) inp.dash = 1; }
      for (const s of a.shots) if (!s.mine && hyp(s.x - a.x, s.z - a.z) < 3.4 && R() > clumsy) { x += -s.vz * .2 * side; z += s.vx * .2 * side; if (R() < .2) inp.dash = 1; } const l = Math.max(1, hyp(x, z)); plan = { x: x / l, z: z / l }; }
    Object.assign(inp, { x: plan.x, z: plan.z }); const hp = () => a.foes.reduce((q, e) => q + e.hp, 0), n0 = hp(), nn = a.run.n; a.update(.033, inp); t += .033; if (a.run && (a.run.n !== nn || hp() < n0 - .01)) idle = t; last = a.run?.n ?? last;
    if (t - idle > 60) return { stuck: true, n: a.run.n, foes: a.foes.map(e => [e.k, +e.x.toFixed(1), +e.z.toFixed(1), Math.round(e.hp), e.on, e.st]), at: [a.x, a.z], act: a.act?.l, T: (q => q && [q.k, +q.x.toFixed(1), +q.z.toFixed(1)])(a.target()), map: Array.from({ length: 5 }, (_, j) => Array.from({ length: 5 }, (_, i) => a.d.map[(Math.floor(a.z / CELL) + j - 2) * DN + Math.floor(a.x / CELL) + i - 2]).join('')).join('/'), open: a.run.open, pick: a.run.pick }; if (!Number.isFinite(a.x + a.z + a.p.hp)) throw new Error('NaN');
  }
  return { n: a.run.n, t: Math.round(t), kills: a.run.kills, sh: a.run.sh, boss: a.run.boss, times, pk: a.run.pk };
}
if (process.argv[1]?.endsWith('descenso.js')) {
  const end = Date.now() + (+process.argv[2] || 30) * 1000, w = process.argv[3] || 'pistol', clumsy = +(process.argv[4] ?? .35), L = []; while (Date.now() < end) L.push(dive({ w, clumsy, diff: process.argv[5] || 'normal' })); const s = L.filter(r => r.stuck), n = L.filter(r => !r.stuck).map(r => r.n).sort((a, b) => a - b), q = p => n[Math.floor((n.length - 1) * p)];
  console.log(process.argv[5] || 'normal', w, 'torpeza', clumsy, '| partidas', L.length, '| planta mín/mediana/máx', q(0), q(.5), q(1), '| minutos (mediana)', (L.filter(r => !r.stuck).map(r => r.t).sort((a, b) => a - b)[n.length >> 1] / 60).toFixed(1), '| fragmentos', Math.round(L.reduce((a, r) => a + (r.sh || 0), 0) / L.length), '| reinas/gusanos/guardianes', L.reduce((a, r) => a + (r.boss || 0), 0), '| atascos', s.length, s[0] ? JSON.stringify(s[0]).slice(0, 700) : '', '| reparto', Object.entries(n.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})).map(x => x.join(':')).join(' '));
}
