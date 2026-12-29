// Abre el juego compilado (docs/) en un Chrome con pantalla de iPhone y comprueba lo básico, también sin conexión.
// Usa el Chrome instalado; con CHROME=/ruta se elige otro. Con «base», «grieta» o «verde» se lanza solo esa parte.
import { chromium } from 'playwright-core'; import { createServer } from 'http'; import { readFileSync } from 'fs'; import assert from 'node:assert/strict';
const only = process.argv[2], part = k => !only || only === k;
const T = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/json' };
const srv = createServer((q, r) => { const f = q.url.split('?')[0].replace(/\/$/, '/index.html'); try { const b = readFileSync('docs' + f); r.setHeader('content-type', T[f.split('.').pop()]); r.end(b); } catch { r.statusCode = 404; r.end(); } }); await new Promise(ok => srv.listen(0, ok));
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), p = await c.newPage(), errs = []; p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const up = () => p.waitForFunction(() => !document.querySelector('#load')), step = async (n, f) => { await f(); console.log('ok', n); };
try {
  await p.addInitScript(() => localStorage.setItem('ares.q', '"baja"'));
  await step('arranca', async () => { await p.goto(`http://localhost:${srv.address().port}/`); await up(); await p.waitForSelector('#title:not([hidden])'); });
  await step('queda guardado para jugar sin internet', () => p.waitForFunction(() => /Listo/.test(document.querySelector('#off').textContent)));
  await c.setOffline(true); srv.closeAllConnections(); srv.close();
  await step('se abre sin conexión', async () => { await p.reload(); await up(); });
  if (part('base')) {
  await step('historia: el principio se ve, se puede saltar y las respuestas cuentan', async () => {
    for (const s of ['[data-a=new]', '[data-m=story]', '[data-m=normal]']) await p.click(s); await p.waitForFunction(() => ares.view.av.sv.cut?.t > .4); await p.click('#skip'); await p.waitForSelector('#card:not([hidden])'); await p.click('#skip'); await p.waitForSelector('#talk:not([hidden])'); await p.click('#skip'); await p.waitForFunction(() => !ares.tell.on);
    await p.evaluate(() => { ares.adv.x = 2; ares.adv.z = 5; }); await p.waitForSelector('#talk:not([hidden])'); await p.click('#skip'); await p.waitForSelector('#talk.q'); await p.click('[data-c="0"]'); assert.equal(await p.evaluate(() => ares.adv.h.bond.ARES), 1); await p.click('#skip'); await p.waitForFunction(() => !ares.tell.on && ares.sim.s.mission === ares.CH.chatarra); assert.equal(await p.locator('#dock [data-p=sci]').isVisible(), false);
    await p.click('#mission'); await p.click('[data-re=solo]'); await p.click('#skip'); await p.waitForFunction(() => !ares.tell.on);
  });
  await step('el personaje se mueve', async () => { const at = () => p.evaluate(() => ares.adv.x + ares.adv.z * 1000), a = await at(); await p.keyboard.down('w'); await p.waitForFunction(a => Math.abs(ares.adv.x + ares.adv.z * 1000 - a) > .5, a); await p.keyboard.up('w'); });
  await step('entra y sale de una cueva', async () => { await p.evaluate(() => { ares.sim.s.mission = ares.CH.azul; Object.assign(ares.sim.s.hero.f, { lander: 1, casa: 1, noche: 1, capsula: 1, cola: 1 }); ares.adv.h.seen.nadia = 0; ares.adv.enter('azul'); }); await p.waitForTimeout(800); await p.evaluate(() => ares.adv.leave()); await p.waitForTimeout(500); });
  await step('los menús se abren y los botones están en pantalla', async () => { await p.evaluate(() => { ares.sim.s.mission = ares.CH.hermes; }); for (const k of ['gear', 'build', 'sci', 'map', 'menu']) { await p.click(`[data-p=${k}]`); await p.waitForSelector('#panel:not([hidden])'); } const out = await p.evaluate(() => [...document.querySelectorAll('#dock button,#fire,#act,#joy')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.top < 0 || r.left < 0); }).map(e => e.id || e.dataset.p)); assert.deepEqual(out, []); await p.evaluate(() => { ares.sim.s.mission = ares.CH.azul; }); });
  await step('la partida se guarda y se recupera', async () => { await p.click('[data-a=quit]'); await p.click('[data-a=cont]'); assert.ok(await p.evaluate(() => ares.sim.s.mission === ares.CH.azul)); });
  await p.click('[data-p=menu]'); await p.click('[data-a=quit]');
  } if (part('grieta')) {
  await step('Grieta: se baja, se elige poder y se sigue tras recargar', async () => {
    await p.click('[data-a=grieta]'); await p.click('[data-m=go]'); await p.waitForFunction(() => ares.adv?.run?.n === 1 && ares.quick);
    await p.evaluate(() => { for (const e of [...ares.adv.foes]) ares.adv.dmgFoe(e, 1e5); }); await p.waitForSelector('.pw button'); await p.click('.pw button'); await p.waitForFunction(() => Object.keys(ares.adv.run.pk).length === 1); if (await p.locator('.fz').count()) await p.click('[data-m=ok]');
    await p.evaluate(() => { const A = ares.adv, d = A.d.items.find(i => i.k === 'down'); A.x = d.x; A.z = d.z + 1; }); await p.keyboard.down('e'); await p.waitForFunction(() => ares.adv.run.n === 2); await p.keyboard.up('e'); await p.evaluate(() => ares.save()); await p.reload(); await up();
    await p.click('[data-a=grieta]'); await p.click('[data-m=res]'); await p.waitForFunction(() => ares.adv?.run?.n === 2); await p.click('#floor'); await p.click('[data-m=end]'); await p.click('[data-m=end]'); await p.waitForSelector('[data-m=again]'); await p.click('[data-m=no]'); await p.waitForSelector('#title:not([hidden])'); assert.equal(await p.evaluate(() => ares.meta.best), 2); assert.equal(await p.evaluate(() => ares.slots.get(0)?.mission === ares.CH.azul), !only);
  });
  await step('un edificio sube de nivel', async () => { await p.evaluate(() => { const g = ares.Sim.create('facil'), b = g.add('solar', 13, 17, true); g.s.res.metal = g.s.res.parts = 60; ares.start(g.s, 1); ares.view.goal.set(0, 0, 7); }); await p.waitForTimeout(900); const at = await p.evaluate(() => { const b = ares.sim.s.buildings.find(b => b.type === 'solar'), v = ares.view.b.get(b.id).g.position.clone().project(ares.view.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await p.touchscreen.tap(...at); await p.waitForSelector('[data-a=lvup]'); await p.evaluate(() => document.querySelector('[data-a=lvup]').click()); await p.waitForFunction(() => ares.sim.s.buildings.find(b => b.type === 'solar').lv === 2); });
  }
  if (part('verde')) {
  await step('Marte verde: del final a la primera lluvia y al planeta verde', async () => {
    await p.evaluate(() => { const g = ares.Sim.create('facil', true), s = g.s; s.hero.f.lander = 1; s.hero.f.madre = 'ally'; s.mission = ares.CH.sube; s.hero.f.casa = s.hero.f.noche = 1; g.add('ship', 8, 9, true); ares.start(s, 1); ares.sim.launch('stay'); }); await p.waitForFunction(() => ares.view.fly?.t > 1.2); await p.touchscreen.tap(200, 400); await p.waitForSelector('#talk:not([hidden])'); await p.click('#skip'); await p.click('[data-m=stay]'); await p.waitForFunction(() => ares.sim.s.terra && document.querySelector('#mission .tb'));
    await p.evaluate(() => { const s = ares.sim.s, T = s.terra; Object.assign(T, { heat: 50, water: 50, air: 50, life: 50 }); s.next = { type: 'rain', at: s.t }; for (const k in s.res) s.res[k] = 60; ares.adv.h.nodes = []; ares.adv.x = 0; ares.adv.z = 31; s.nextEvent = s.nextAsk = s.nextPod = s.t + 900; }); await p.click('[data-m=ok]'); await p.waitForFunction(() => ares.view.gr.wet > .2 && ares.view.gr.water.visible && ares.view.gr.im.pine.count > 0);
    const n = await p.evaluate(() => ares.sim.s.terra.trees.length); await p.evaluate(() => { ares.adv.foes = []; }); await p.keyboard.down('e'); await p.waitForFunction(n => ares.sim.s.terra.trees.length > n, n); await p.keyboard.up('e');
    await p.click('[data-p=build]'); await p.click('[data-cat=Verde]'); await p.waitForSelector('.card:has-text("Fábrica de calor")'); await p.click('[data-a=close]');
    await p.evaluate(() => { const T = ares.sim.s.terra; ares.sim.s.mission = ares.sim.goals.length - 1; Object.assign(T, { heat: 100, water: 100, air: 100, life: 100 }); }); await p.waitForFunction(() => ares.view.tour); await p.waitForTimeout(1500); await p.touchscreen.tap(200, 400); await p.click('[data-m=ok]'); await p.waitForFunction(() => ares.sim.s.terra.done && ares.view.av.free === 2); await p.click('[data-p=menu]'); await p.click('[data-a=quit]'); await p.waitForFunction(() => ares.sim.s.terra?.done);
  });
  await step('el reto del día empieza con sus reglas', async () => { await p.click('[data-a=grieta]'); await p.click('[data-m=day]'); await p.click('[data-m=go]'); await p.waitForFunction(() => ares.adv?.run?.day && ares.adv.run.mod && Object.keys(ares.adv.run.pk).length === 2); });
  }
  assert.deepEqual(errs, []); console.log('todo bien');
} catch (e) { console.error(e, errs); process.exitCode = 1; } finally { await b.close(); srv.close(); }
