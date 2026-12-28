// Partidas al azar: ninguna acción, por rara que sea, puede romper el juego.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js'; import { Adv, SKILLS, WEAPONS } from '../src/hero.js'; import { TYPES, TECHS } from '../src/data.js'; import { STORY } from '../src/story.js';
const R = Math.random, pick = a => a[Math.floor(R() * a.length)], TY = Object.keys(TYPES).filter(t => t !== 'lander'), ms = +(process.env.AZAR || 12) * 1000;
function game(story) {
  let g = Sim.create(pick(['facil', 'normal', 'dura']), story), a = story ? new Adv(g) : null; const rich = R() < .6; if (story && R() < .7) { g.s.mission = 5 + Math.floor(R() * (STORY.length - 5)); g.s.hero.f.lander = 1; if (R() < .4) g.s.hero.f.dog = 1; a = new Adv(g); for (let i = 0; i < 6; i++) g.person(); g.s.nextPod = g.s.nextEvent = g.s.t + 5; }
  for (let i = 0; i < 6000 && !g.s.over; i++) {
    if (rich && i % 200 === 0) for (const k in g.s.res) g.s.res[k] = 60; if (!a?.d) g.step(.05); if (g.s.over) break;
    if (a) {
      a.update(.05, { x: R() * 2 - 1 + (i % 400 < 200 ? .6 : -.6), z: R() * 2 - 1, fire: R() < .5, act: i % 50 < 45, dash: R() < .02, auto: R() < .1 }); if (R() < .002 && !a.d) a.enter(pick(['azul', 'hermes', 'faro', 'roja', 'bunker'])); if (a.d && R() < .01) { const t = pick(a.d.items); a.x = t.x; a.z = t.z; } if (!a.d && R() < .01) { const n = pick(g.s.hero.nodes); a.x = n.x; a.z = n.z + 1; }
      if (R() < .01) a.upgrade(pick(Object.keys(SKILLS))); if (R() < .01) a.buy(pick(Object.keys(WEAPONS))); if (R() < .01) a.medkit(); if (R() < .01) a.craft(); if (R() < .001) a.raid(5); if (R() < .0005) a.finish(pick(['azul', 'hermes', 'roja', 'bunker', 'faro']));
    }
    g.fx.length = 0; if (g.s.event) { const v = g.eventView(); assert.doesNotMatch(v.title + v.text + JSON.stringify(v.ch), /undefined|NaN/); g.choose(Math.floor(R() * v.ch.length)); if (g.s.event && R() < .9) g.choose(0); }
    if (R() < .06) g.build(pick(TY), 1 + Math.floor(R() * 26), 1 + Math.floor(R() * 26)); if (R() < .05) g.assign(pick(g.s.buildings), R() < .75 ? 1 : -1); if (R() < .03) g.put(pick(g.s.buildings), pick(g.s.people).id); if (R() < .002) g.demolish(pick(g.s.buildings)); if (R() < .01) g.research(pick(Object.keys(TECHS)));
    if (R() < .02 && g.rovers() > 0 && g.s.sites.length) { const p = g.s.people.filter(p => !p.away && !p.hero); if (p.length) g.send(pick(g.s.sites), [pick(p).id, pick(p).id]); }
    if (i % 60 === 0) {
      const s = g.s; for (const k in s.res) assert.ok(s.res[k] >= 0, `${k} = ${s.res[k]}`); assert.ok(s.energy >= 0); for (const p of s.people) { assert.ok(!p.b || g.B(p.b), 'trabaja en un edificio que no existe'); assert.ok(p.hp <= 100.01, 'salud ' + p.hp); assert.ok(!p.away || s.exps.some(e => e.id === p.away), 'perdido fuera'); }
      for (const b of s.buildings) assert.ok(g.crew(b).length <= TYPES[b.type].workers); if (a) { assert.ok(Number.isFinite(a.x + a.z)); assert.ok(!a.d || !a.solid(a.x, a.z), 'dentro de una pared'); assert.ok(a.bagN <= a.bagMax + .01); }
    }
    if (i % 2500 === 2499) { a?.pack(); const d = !!a?.d; g = new Sim(JSON.parse(JSON.stringify(g.s))); if (a) { a = new Adv(g); assert.equal(!!a.d, d); } }
  }
}
for (const story of [false, true]) test(story ? 'historia al azar' : 'colonia al azar', () => { const end = Date.now() + ms; let n = 0; while (Date.now() < end || !n) { game(story); n++; } console.log(`# ${n} partidas`); });
