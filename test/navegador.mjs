// Abre el juego compilado (docs/) en un Chrome con pantalla de iPhone y comprueba lo básico, también sin conexión.
// Usa el Chrome instalado; con CHROME=/ruta se elige otro.
import { chromium } from 'playwright-core'; import { createServer } from 'http'; import { readFileSync } from 'fs'; import assert from 'node:assert/strict';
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
  await step('historia: empieza y el personaje se mueve', async () => { for (const s of ['[data-a=new]', '[data-m=story]', '[data-m=normal]']) await p.click(s); const at = () => p.evaluate(() => ares.adv.x + ares.adv.z * 1000), a = await at(); await p.keyboard.down('w'); await p.waitForFunction(a => Math.abs(ares.adv.x + ares.adv.z * 1000 - a) > .5, a); await p.keyboard.up('w'); });
  await step('entra y sale de una cueva', async () => { await p.evaluate(() => { ares.sim.s.mission = 8; ares.sim.s.hero.f.lander = 1; ares.adv.enter('azul'); }); await p.waitForTimeout(800); await p.evaluate(() => ares.adv.leave()); await p.waitForTimeout(500); });
  await step('los menús se abren y los botones están en pantalla', async () => { for (const k of ['gear', 'build', 'sci', 'map', 'menu']) { await p.click(`[data-p=${k}]`); await p.waitForSelector('#panel:not([hidden])'); } const out = await p.evaluate(() => [...document.querySelectorAll('#dock button,#fire,#act,#joy')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.top < 0 || r.left < 0); }).map(e => e.id || e.dataset.p)); assert.deepEqual(out, []); });
  await step('la partida se guarda y se recupera', async () => { await p.click('[data-a=quit]'); await p.click('[data-a=cont]'); assert.equal(await p.evaluate(() => ares.sim.s.mission), 8); });
  assert.deepEqual(errs, []); console.log('todo bien');
} catch (e) { console.error(e, errs); process.exitCode = 1; } finally { await b.close(); srv.close(); }
