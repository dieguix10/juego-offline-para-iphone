// Un caso por cada fallo que ya se ha corregido, para que no vuelva.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
const { Sim } = await import('../src/sim.js'), { Adv } = await import('../src/hero.js'), { check, fromCode, slots, toCode } = await import('../src/saves.js'), { AWARDS } = await import('../src/awards.js'), { TYPES, SITES } = await import('../src/data.js'), { CH, STORY } = await import('../src/story.js'), { w2 } = await import('../src/terrain.js');
const times = (n, f) => { for (let i = 0; i < n; i++) f(i); }, story = (m = CH.azul) => { const g = Sim.create('normal', true); g.s.hero.f.lander = 1; g.s.buildings[0].hp = 100; g.s.mission = m; return [g, new Adv(g)]; };

test('una expedición sin supervivientes no rompe nada y se explica', () => times(100, () => {
  const g = Sim.create(); g.add('rover', 2, 2, true); const p = g.s.people[0]; g.send(g.s.sites[0], [p.id]); const e = g.s.exps[0]; g.hurt(p, 999, 'prueba'); g.s.t = e.end + .01; g.expeditions(); assert.match(g.s.event.text, new RegExp(p.name)); assert.equal(g.s.sites.length, 3);
}));
test('quien muere no «vuelve con heridas»', () => times(400, () => {
  const g = Sim.create(); g.add('rover', 2, 2, true); const p = g.s.people[0]; p.hp = 40; g.send(g.s.sites[0], [p.id]); g.s.t = g.s.exps[0].end + .01; g.expeditions(); if (!g.s.people.includes(p)) assert.doesNotMatch(g.s.event.text, /volvió con heridas/);
}));
test('un suceso habla siempre de la misma persona', () => { const g = Sim.create(); g.s.event = { id: 'fosil', who: g.s.people[3].id }; assert.equal(new Set(Array.from({ length: 20 }, () => g.eventView().text)).size, 1); });
test('muchas expediciones a la vez no dejan destinos sin tipo', () => {
  const g = Sim.create(); times(12, i => g.add('rover', 2 + i, 2, true)); times(14, () => g.person()); times(60, () => { while (g.s.sites.length && g.rovers() > 0) { const p = g.s.people.find(p => !p.away); if (!p) break; p.hp = 100; g.send(g.s.sites[0], [p.id]); } g.s.t = Math.min(...g.s.exps.map(e => e.end)) + .01; g.s.event = null; g.expeditions(); assert.ok(g.s.sites.every(x => SITES[x.k])); });
});
test('una obra hecha a mano termina aunque haya otra empezada', () => {
  const [g, a] = story(); g.add('green', 2, 2); const b = g.add('solar', 13, 18), x = w2(13), z = w2(18) + 1.6; for (let t = 0; t < 40 && b.prog < 1; t += .05) { a.x = x; a.z = z; a.h.o2 = 100; a.update(.05, { x: 0, z: 0 }); } assert.equal(b.prog, 1); assert.equal(g.s.stats.built, 1);
});
test('con la mochila llena no se pierde el botín', () => {
  const [g, a] = story(); const total = () => Object.values(g.s.res).reduce((x, y) => x + y, 0) + a.bagN; a.h.bag = { metal: 40 }; a.enter('azul'); const c = a.d.items.find(i => i.k === 'chest'), n0 = total(); a.x = c.x; a.z = c.z; a.near().do(); assert.ok(total() > n0);
  a.leave(); a.h.bag = { metal: 38 }; const n = a.h.nodes.find(n => n.k === 'ore' || n.k === 'scrap'); a.take(n); assert.ok(a.h.nodes.includes(n)); assert.equal(a.bagN, 40); a.h.bag = {}; a.take(n); assert.ok(!a.h.nodes.includes(n));
});
test('una cueva a medias se guarda y se recupera', () => {
  const [g, a] = story(); a.enter('hermes'); a.d.items[1].used = true; a.x += .5; a.foes.pop(); a.pack(); const b = new Adv(new Sim(check(JSON.parse(JSON.stringify(g.s))))); assert.equal(b.d.key, 'hermes'); assert.deepEqual([...b.d.map], [...a.d.map]); assert.equal(b.foes.length, a.foes.length); assert.equal(b.d.items[1].used, true); assert.equal(b.x, a.x);
});
test('la decisión de MADRE no se pierde si se cierra la app', () => { const [g, a] = story(CH.faro); a.enter('faro'); a.foes.length = 0; a.pack(); const s = new Sim(JSON.parse(JSON.stringify(g.s))); new Adv(s); assert.ok(s.fx.some(f => f.k === 'madre')); });
test('no se puede entrar en una cueva para librarse de un ataque', () => { const [, a] = story(CH.lab); a.raid(5); a.x = -58; a.z = 33; assert.equal(a.near().off, true); });
test('los nombres de la historia no se repiten', () => times(200, () => { const [g] = story(); times(8, () => g.person()); assert.ok(!g.s.people.some(p => ['Nadia', 'Bruno', 'Irina'].includes(p.name))); }));
test('sin metal, el módulo se repara lo justo para seguir funcionando', () => { const g = Sim.create(); g.s.res.metal = 0; g.s.buildings[0].hp = 25; g.s.next.at = g.s.nextEvent = g.s.nextPod = 1e9; times(200, () => g.step(.05)); assert.ok(g.s.buildings[0].hp >= 35); });
test('elegir personal: poner, quitar, cambiar y respetar el límite', () => {
  const g = Sim.create(), m = g.add('mine', 3, 3, true), i = g.add('ice', 6, 6, true), [a, b, c] = g.s.people; g.put(m, a.id); g.put(m, b.id); g.put(m, c.id); assert.equal(g.crew(m).length, TYPES.mine.workers); assert.ok(g.crew(m).includes(c)); g.put(i, c.id); assert.equal(c.b, i.id); g.put(i, c.id); assert.equal(c.b, 0);
});
test('el código de una partida la recupera y rechaza basura', async () => {
  const [g, a] = story(); a.pack(); const code = await toCode(g.s), s = await fromCode(`Mi partida: ${code.slice(0, 40)}\n${code.slice(40)}`); assert.equal(s.people.length, g.s.people.length); assert.equal(s.t, g.s.t); for (const x of ['', 'hola', 'ARES1.abc', code.slice(0, 80), 'ARES0.e30']) assert.equal(await fromCode(x), null);
});
test('una partida dañada se arregla o se descarta', () => {
  const g = Sim.create(), s = JSON.parse(JSON.stringify(g.s)); delete s.sites[0].k; s.buildings.push({ type: 'constructor', x: 1, z: 1 }, { type: 'solar', x: 99, z: 1 }); s.people[0].hp = null; s.people[1].b = 777; s.event = { id: 'nada' }; s.res.metal = null; const c = check(s); assert.equal(c.sites.length, 2); assert.equal(c.buildings.length, 1); assert.equal(c.people[1].b, 0); assert.equal(c.event, null); const r = new Sim(c); assert.equal(r.s.sites.length, 3); times(50, () => r.step(.05));
  for (const bad of [null, 1, {}, { v: 2 }, { v: 1, res: {}, people: [], buildings: [] }]) assert.equal(check(bad), null);
});
test('las tres ranuras son independientes y la primera es la de siempre', () => { const g = Sim.create(); slots.set(0, g.s); assert.ok(localStorage.d['ares.save']); slots.set(2, g.s); slots.del(0); assert.deepEqual(slots.all().map(Boolean), [false, false, true]); });
test('una partida de antes de esta versión se sigue pudiendo abrir', () => { const g = Sim.create('normal', true), a = new Adv(g); g.s.mission = 17; const s = JSON.parse(JSON.stringify(g.s)); for (const k of ['run', 'foes', 'sv', 'bond', 'seen', 'tapes', 'q', 'mid']) delete s.hero[k]; s.people.forEach(p => delete p.wk); const r = new Sim(check(s)), b = new Adv(r); times(100, () => { r.step(.05); b.update(.05, { x: 1, z: 0 }); }); assert.ok(a && b.p); assert.equal(STORY[r.s.mission].id, 'roja'); });
test('la historia termina subiendo a la nave, no al acabarla', () => { const [g, a] = story(CH.ship); const b = g.add('ship', 17, 12); g.finish(b); assert.equal(g.s.over, null); g.s.mission = STORY.length - 1; a.x = w2(17, 2); a.z = w2(12, 2) + 3; assert.equal(a.near().l, 'Despegar'); g.launch('stay'); assert.equal(g.s.over, 'win'); assert.ok(AWARDS.final[2](g.s)); });
test('en la colonia clásica, acabar la lanzadera es ganar', () => { const g = Sim.create(); g.finish(g.add('ship', 17, 12)); assert.equal(g.s.over, 'win'); });
test('Tuerca se une en el búnker, trae cosas y muerde', () => {
  const [g, a] = story(CH.bunker); a.finish('bunker'); a.x = a.z = 5; a.h.nodes = [{ id: 9999, k: 'ore', x: 12, z: 5 }]; for (let t = 0; t < 12; t += .05) a.update(.05, { x: 0, z: 0 }); assert.ok(a.bagN > 0 || g.s.res.metal > 0); assert.ok(!a.h.nodes.some(n => n.id === 9999)); const e = a.spawn('brute', a.x + 3, a.z, { on: true }), hp = e.hp; for (let t = 0; t < 4; t += .05) { a.inv = 1; a.update(.05, { x: 0, z: 0 }); } assert.ok(e.hp < hp);
});
test('las máquinas de un ataque llegan siempre, aunque haya rocas en medio', () => {
  const [, a] = story(CH.fin); a.h.nodes = []; let late = 0; for (let i = 0; i < 240; i++) { a.foes = []; const b = i / 240 * 6.283, e = a.spawn(i % 3 ? 'spider' : 'brute', Math.cos(b) * (34 + i % 9), Math.sin(b) * (34 + i % 9), { raid: true, on: true }); let t = 0; for (; t < 60 && Math.hypot(e.x, e.z) > 15; t += .05) { a.x = a.z = 0; a.inv = 1; a.foeStep(.05); if (!a.foes.length) break; } if (t >= 60) late++; } assert.equal(late, 0);
});
test('no se puede poner a nadie en un edificio sin puestos', () => { const g = Sim.create(), b = g.add('solar', 3, 3, true); assert.equal(g.put(b, g.s.people[0].id), false); });
