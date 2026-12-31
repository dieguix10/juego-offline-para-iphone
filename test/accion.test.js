// Combate y sucesos de superficie: esquiva perfecta, pulso, botín, contenedores, mulas, balizas y caminos.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js'; import { Adv, FOES } from '../src/hero.js'; import { CH } from '../src/story.js';
import { menace, pulse } from '../src/combat.js'; import { begin, quiet } from '../src/surface.js'; import { LIMIT } from '../src/terrain.js'; import { net } from '../src/paths.js'; import { GRID, TYPES } from '../src/data.js'; import { check } from '../src/saves.js';
const make = () => { const g = Sim.create('normal', true), s = g.s, h = s.hero; s.mission = CH.gente; Object.assign(h.f, { lander: 1, casa: 1, noche: 1, capsula: 1, cola: 1, azul: 1, hermes: 1 }); s.buildings[0].hp = 100; const a = new Adv(g); a.x = 60; a.z = 8; a.foes = []; h.q = []; return a; };
const run = (a, t, inp = {}, f) => { for (let i = 0; i < t * 60; i++) { a.update(1 / 60, { x: 0, z: 0, ...inp }); f?.(); } }, drop = a => a.g.fx.splice(0);
test('esquivar justo antes del golpe ralentiza todo y sin peligro no pasa nada', () => {
  const a = make(); a.update(1 / 60, { x: 1, z: 0, dash: 1 }); assert.ok(!(a.pf > 0), 'sin enemigos es una esquiva normal'); run(a, 2);
  a.spawn('spider', a.x + 1.4, a.z, { on: true }); a.foes[0].wind = .2; assert.ok(menace(a)); a.update(1 / 60, { x: 0, z: 1, dash: 1 }); assert.ok(a.pf > 2 && a.sl > 0 && a.h.st.pf === 1); a.update(1 / 60, { x: 0, z: 0 }); assert.ok(a.ts < .5); a.foes = []; run(a, 4); assert.equal(a.ts, 1); assert.equal(a.pf, 0);
});
test('el pulso pide estar cargado, aturde, borra los disparos enemigos y se gasta', () => {
  const a = make(); a.spawn('spider', a.x + 4, a.z, { on: true }); a.spawn('brute', a.x - 5, a.z, { on: true }); a.shots.push({ id: 900, x: a.x + 2, z: a.z, vx: 1, vz: 0, l: 9, dmg: 5, y: 1 }); assert.equal(pulse(a), false); a.h.en = 100; assert.ok(pulse(a)); const b = a.foes.find(e => e.k === 'brute'); assert.ok(b.stun > 1 && b.hp < b.max); assert.equal(a.shots.length, 0); assert.equal(a.h.en, 0);
  a.foes = []; a.spawn('brute', a.x + 6, a.z, { on: true }); for (let i = 0; i < 40; i++) a.dmgFoe(a.foes[0], 6); assert.ok(a.h.en > 20 && a.h.en <= 100, 'pegar carga el pulso');
});
test('el botín salta, vuela hasta ti y no se pierde al entrar en una cueva', () => {
  const a = make(); a.inv = 99; a.spawn('brute', a.x + 3, a.z, { on: true }); const was = a.bagN, brute = () => a.foes.find(e => e.k === 'brute'); a.dmgFoe(brute(), 1e4); assert.ok(a.drops.length >= 6); run(a, 4); assert.equal(a.drops.length, 0); assert.ok(a.bagN > was + 15);
  a.spawn('brute', a.x + 3, a.z, { on: true }); const n = a.bagN + a.g.s.res.metal; a.dmgFoe(brute(), 1e4); a.enter('azul'); a.foes = []; run(a, .3); assert.equal(a.drops.length, 0); assert.ok(a.bagN + a.g.s.res.metal > n + 10);
});
test('los sucesos caen en sitios a los que se puede llegar y nunca en mal momento', () => {
  for (let i = 0; i < 60; i++) { const a = make(); a.x = Math.random() * 180 - 90; a.z = Math.random() * 180 - 90; if (!begin(a, ['drop', 'star', 'beacon'][i % 3])) continue; const e = a.h.ev; assert.ok(Math.abs(e.x) < LIMIT - 6 && Math.abs(e.z) < LIMIT - 6); assert.ok(!a.blocked(e.x, e.z, 1.5)); assert.ok(Math.hypot(e.x, e.z) > 30, 'fuera de la base'); }
  const a = make(); assert.ok(quiet(a)); a.spawn('drone', 10, 10, { raid: true }); assert.ok(!quiet(a)); a.foes = []; a.enter('azul'); assert.ok(!quiet(a)); const b = make(); b.g.s.mission = CH.capsula; assert.ok(!quiet(b), 'no antes de rescatar a Nadia');
});
test('el contenedor y el meteorito se abren y dan lo prometido', () => {
  for (const k of ['drop', 'star']) { const a = make(); assert.ok(begin(a, k)); a.inv = 999; const e = a.h.ev, n = a.bagN + a.g.s.res.sci; run(a, 7); assert.equal(a.h.ev.st, 1); a.x = e.x; a.z = e.z; run(a, .5); a.foes = []; run(a, 4, { act: 1 }, () => { a.x = e.x; a.z = e.z; a.foes = []; }); assert.equal(a.h.ev, null, k); assert.equal(a.h.st.ev, 1); assert.ok(a.bagN + a.g.s.res.sci > n + 10); assert.ok(a.h.evT > 100, 'el siguiente tarda'); }
});
test('la mula huye, se puede cazar y si no, se escapa sin dejar nada a medias', () => {
  const a = make(); a.inv = 999; assert.ok(begin(a, 'mule')); const m = a.foes.find(e => e.k === 'mule'); a.x = m.x + 6; a.z = m.z; const d = 6; run(a, 2); assert.ok(Math.hypot(m.x - a.x, m.z - a.z) > d - 1, 'se aleja'); a.dmgFoe(m, 1e4); run(a, 4); assert.equal(a.h.ev, null); assert.equal(a.h.st.ev, 1);
  const b = make(); b.inv = 999; begin(b, 'mule'); b.foes = b.foes.filter(e => e.k === 'mule'); b.x = 0; b.z = 5; run(b, 90); assert.equal(b.h.ev, null); assert.ok(!b.h.st.ev); assert.ok(!b.foes.some(e => e.k === 'mule'));
});
test('la baliza se enciende, manda tres oleadas y paga al aguantar', () => {
  const a = make(); a.inv = 999; assert.ok(begin(a, 'beacon')); const e = a.h.ev; let max = 0; run(a, 60, { act: 1 }, () => { a.x = e.x; a.z = e.z; max = Math.max(max, e.n || 0); if (a.foes.length > 3) a.dmgFoe(a.foes[0], 1e4); if (Math.random() < .02 && a.foes[0]) a.dmgFoe(a.foes[0], 1e4); }); assert.equal(max, 3); assert.equal(a.h.ev, null); assert.equal(a.h.st.ev, 1);
});
test('un suceso a medias se guarda y las partidas de antes cargan sin esto', () => {
  const a = make(); begin(a, 'drop'); run(a, 7); a.pack(); const s = JSON.parse(JSON.stringify(a.g.s)), b = new Adv(new Sim(s)); assert.equal(b.h.ev.k, 'drop'); run(b, 1); const o = JSON.parse(JSON.stringify(make().g.s)); for (const k of ['ev', 'evT', 'en', 'evN']) delete o.hero[k]; const c = new Adv(new Sim(o)); run(c, 3); assert.ok(c.h.evT > 0);
  begin(a, 'mule'); a.pack(); const d = new Adv(new Sim(JSON.parse(JSON.stringify(a.g.s)))); assert.equal(d.h.ev, null, 'la mula no se guarda');
});
test('una partida dañada no rompe los sucesos', () => { const s = JSON.parse(JSON.stringify(make().g.s)); for (const ev of [{ k: 'raro', x: 1, z: 1, t: 0, st: 0 }, { k: 'drop', x: 'a', z: 1, t: 0, st: 0 }, { k: 'drop', x: 9e9, z: 1, t: 0, st: 0 }]) { const o = check(JSON.parse(JSON.stringify({ ...s, hero: { ...s.hero, ev, en: 'x', evT: 1e9 } }))); assert.equal(o.hero.ev, null); assert.equal(o.hero.en, 0); assert.ok(o.hero.evT <= 300); } });
test('los sucesos llegan solos mientras andas por fuera', () => { const a = make(); a.inv = 9999; let n = 0; run(a, 60, {}, () => { a.inv = 9; a.foes = []; a.combat = 0; if (a.h.ev) n = 1; }); assert.equal(n, 1); });
test('todos los edificios quedan unidos por caminos y ninguno los pisa', () => {
  for (let k = 0; k < 40; k++) { const g = Sim.create('normal'), L = Object.keys(TYPES).filter(t => !TYPES[t].on && !TYPES[t].unique); for (let i = 0; i < 26; i++) { const t = L[Math.floor(Math.random() * L.length)], x = Math.floor(Math.random() * 25), z = Math.floor(Math.random() * 25), n = TYPES[t].size; if (g.s.buildings.some(b => x < b.x + TYPES[b.type].size && b.x < x + n && z < b.z + TYPES[b.type].size && b.z < z + n) || g.s.deposits.some(d => d.x >= x && d.x < x + n && d.z >= z && d.z < z + n)) continue; g.add(t, x, z, true); }
    const w = net(g.s); for (const b of g.s.buildings) { const n = TYPES[b.type].size; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) assert.ok(!w[(b.z + j) * GRID + b.x + i], 'camino debajo de un edificio'); } const C = [...w].flatMap((v, i) => v ? [i] : []); if (!C.length) continue; const seen = new Set([C[0]]), q = [C[0]]; while (q.length) { const c = q.pop(), i = c % GRID; for (const m of [i < GRID - 1 ? c + 1 : -1, i ? c - 1 : -1, c + GRID, c - GRID]) if (w[m] && !seen.has(m)) { seen.add(m); q.push(m); } } assert.equal(seen.size, C.length, 'una sola red'); }
});
