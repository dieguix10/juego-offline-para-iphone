// Partidas al azar: ninguna acción, por rara que sea, puede romper el juego.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js'; import { Adv, SKILLS, WEAPONS } from '../src/hero.js'; import { TYPES, TECHS } from '../src/data.js'; import { STORY } from '../src/story.js'; import { PERKS, UPS, WAYS, choose, daily, descend, reroll } from '../src/rift.js'; import { plant } from '../src/terra.js'; import { check } from '../src/saves.js';
const R = Math.random, pick = a => a[Math.floor(R() * a.length)], TY = Object.keys(TYPES).filter(t => t !== 'lander'), ms = +(process.env.AZAR || 12) * 1000;
function game(story) {
  let g = Sim.create(pick(['facil', 'normal', 'dura']), story), a = story ? new Adv(g) : null; const rich = R() < .6; if (story && R() < .7) { g.s.mission = 5 + Math.floor(R() * (STORY.length - 5)); g.s.hero.f.lander = 1; if (R() < .4) g.s.hero.f.dog = 1; a = new Adv(g); for (let i = 0; i < 6; i++) g.person(); g.s.nextPod = g.s.nextEvent = g.s.t + 5; }
  if (R() < .4) { if (story && !a.h.f.lander) a.h.f.lander = 1; if (story) g.s.mission = STORY.length; g.green(); for (const k of ['heat', 'water', 'air', 'life']) g.s.terra[k] = R() * 100; if (R() < .5) for (const t of ['heater', 'melter', 'algae', 'nursery']) for (let q = 0; q < 40; q++) { const x = 1 + Math.floor(R() * 25), z = 1 + Math.floor(R() * 25); if (!g.canPlace(t, x, z)) { g.add(t, x, z, true); break; } } }
  for (let i = 0; i < 6000 && !g.s.over; i++) {
    if (rich && i % 200 === 0) for (const k in g.s.res) g.s.res[k] = 60; if (!a?.d) g.step(.05); if (g.s.over) break;
    if (a) {
      a.update(.05, { x: R() * 2 - 1 + (i % 400 < 200 ? .6 : -.6), z: R() * 2 - 1, fire: R() < .5, act: i % 50 < 45, dash: R() < .02, auto: R() < .1 }); if (R() < .002 && !a.d) a.enter(pick(['azul', 'hermes', 'faro', 'roja', 'bunker', 'grieta'])); if (a.run?.pick) choose(a, pick(a.run.pick)); if (a.d && R() < .01) { const t = pick(a.d.items); a.x = t.x; a.z = t.z; } if (!a.d && R() < .01) { const n = pick(g.s.hero.nodes); a.x = n.x; a.z = n.z + 1; }
      if (R() < .01) a.upgrade(pick(Object.keys(SKILLS))); if (R() < .01) a.buy(pick(Object.keys(WEAPONS))); if (R() < .01) a.medkit(); if (R() < .01) a.craft(); if (R() < .001) a.raid(5); if (R() < .0005) a.finish(pick(['azul', 'hermes', 'roja', 'bunker', 'faro']));
    }
    g.fx.length = 0; if (g.s.event) { const v = g.eventView(); assert.doesNotMatch(v.title + v.text + JSON.stringify(v.ch), /undefined|NaN/); g.choose(Math.floor(R() * v.ch.length)); if (g.s.event && R() < .9) g.choose(0); }
    if (g.s.terra && R() < .02) plant(g, R() * 200 - 100, R() * 200 - 100); if (R() < .06) g.build(pick(TY), 1 + Math.floor(R() * 26), 1 + Math.floor(R() * 26)); if (R() < .05) g.assign(pick(g.s.buildings), R() < .75 ? 1 : -1); if (R() < .03) g.put(pick(g.s.buildings), pick(g.s.people).id); if (R() < .02) g.improve(pick(g.s.buildings)); if (R() < .002) g.demolish(pick(g.s.buildings)); if (R() < .01) g.research(pick(Object.keys(TECHS)));
    if (R() < .02 && g.rovers() > 0 && g.s.sites.length) { const p = g.s.people.filter(p => !p.away && !p.hero); if (p.length) g.send(pick(g.s.sites), [pick(p).id, pick(p).id]); }
    if (i % 60 === 0) {
      const s = g.s; for (const k in s.res) assert.ok(s.res[k] >= 0, `${k} = ${s.res[k]}`); assert.ok(s.energy >= 0); for (const p of s.people) { assert.ok(!p.b || g.B(p.b), 'trabaja en un edificio que no existe'); assert.ok(p.hp <= (p.hero && a?.run ? a.hpMax : 100) + .01, 'salud ' + p.hp); assert.ok(!p.away || s.exps.some(e => e.id === p.away), 'perdido fuera'); }
      if (s.terra) { for (const k of ['heat', 'water', 'air', 'life']) assert.ok(s.terra[k] >= 0 && s.terra[k] <= 100, k + ' ' + s.terra[k]); assert.ok(s.terra.seeds >= 0 && s.terra.seeds <= 20 && s.terra.trees.length <= 220); } for (const b of s.buildings) assert.ok(g.crew(b).length <= TYPES[b.type].workers); if (a) { assert.ok(Number.isFinite(a.x + a.z)); assert.ok(!a.d || !a.solid(a.x, a.z), 'dentro de una pared'); assert.ok(a.bagN <= a.bagMax + .01); }
    }
    if (i % 2500 === 2499) { a?.pack(); const d = !!a?.d; g = new Sim(JSON.parse(JSON.stringify(g.s))); if (a) { a = new Adv(g); assert.equal(!!a.d, d); } }
  }
}
function rift() { // descenso rápido con decisiones al azar, saltando de planta en planta
  let g = Sim.create(pick(['facil', 'normal', 'dura']), true); g.s.quick = 1; g.s.hero.f.lander = 1; g.s.hero.w = pick(Object.keys(WEAPONS)); g.s.hero.own.push(g.s.hero.w); let a = new Adv(g); a.begin(Object.fromEntries(Object.keys(UPS).map(k => [k, Math.floor(R() * (UPS[k].cost.length + 1))])), true, R() < .4 ? daily('' + R()) : null); const god = R() < .5;
  for (let i = 0; i < 5000 && !a.over; i++) {
    if (a.run.pick) { if (R() < .2) reroll(a); choose(a, pick(a.run.pick)); } if (god) a.p.hp = a.hpMax; if (R() < .01) { const k = pick(Object.keys(PERKS)); a.run.pk[k] = Math.max(a.run.pk[k] || 0, 1 + Math.floor(R() * 3)); } a.update(.05, { x: R() * 2 - 1, z: R() * 2 - 1, fire: R() < .8, act: i % 40 < 30, dash: R() < .06 }); if (a.over) break;
    if (R() < .02) { const t = pick(R() < .5 && a.foes.length ? a.foes : a.d.items); if (!a.solid(t.x, t.z + .5)) { a.x = t.x; a.z = t.z + .5; } } if (R() < .003) for (const e of [...a.foes]) a.dmgFoe(e, 1e5); if (R() < .01) a.medkit(); if (R() < .002) descend(a, pick([null, ...Object.keys(WAYS)])); g.fx.length = 0;
    if (i % 40 === 0) { assert.ok(Number.isFinite(a.x + a.z + a.p.hp + a.run.sh)); assert.ok(!a.solid(a.x, a.z), 'dentro de una pared'); assert.ok(a.p.hp <= a.hpMax + .01); assert.ok(a.foes.length < 60 && a.shots.length < 500 && a.marks.length < 80, `se acumulan: ${a.foes.length} ${a.shots.length} ${a.marks.length}`); for (const e of a.foes) assert.ok(Number.isFinite(e.x + e.z + e.hp), e.k); for (const v of Object.values(a.run.loot)) assert.ok(v >= 0); }
    if (i % 1100 === 1099) { a.pack(); const n = a.run.n; g = new Sim(check(JSON.parse(JSON.stringify(g.s)))); a = new Adv(g); assert.equal(a.run.n, n); }
  }
}
test('la Grieta al azar', () => { const end = Date.now() + ms; let n = 0; while (Date.now() < end || !n) { rift(); n++; } console.log(`# ${n} descensos`); });
for (const story of [false, true]) test(story ? 'historia al azar' : 'colonia al azar', () => { const end = Date.now() + ms; let n = 0; while (Date.now() < end || !n) { game(story); n++; } console.log(`# ${n} partidas`); });
