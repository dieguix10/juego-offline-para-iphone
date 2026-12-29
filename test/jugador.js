// Jugador automático: sirve para comprobar que la historia se puede terminar y medir la dificultad.
// Uso directo: node test/jugador.js [facil|normal|dura] [partidas]
import { Sim } from '../src/sim.js';
import { Adv } from '../src/hero.js';
import { GRID, TYPES } from '../src/data.js';
import { CH, STORY } from '../src/story.js';

const place = (g, t) => { let best = null, bd = 99; for (let x = 1; x < GRID - 1; x++) for (let z = 1; z < GRID - 1; z++) if (!g.canPlace(t, x, z)) { const d = Math.hypot(x - 14, z - 14); if (d < bd) { bd = d; best = [x, z]; } } return best && g.build(t, ...best); };
function want(g) { // siguiente edificio de la lista; lo que pide el capítulo va antes
  const n = g.s.people.length, c = t => g.count(t, false), title = g.goals[g.s.mission]?.t || '', first = /reactor/.test(title) ? [['reactor', 1]] : /Construye la lanzadera/.test(title) ? [['store', 3], ['ship', 1]] : [];
  const L = [['solar', 2], ['ice', 1], ['oxy', 1], ['green', 1], ['solar', 5], ['mine', 1], ['battery', 1], ['rover', 1], ['habitat', 1], ['store', 1], ['solar', 7], ['antenna', 1], ['lab', 1], ['green', Math.ceil(n / 6)], ['oxy', Math.ceil(n / 5)], ['habitat', Math.ceil((n - 2) / 4)], ['battery', 3], ['ice', Math.ceil(n / 6)], ['factory', 1], ['turret', 1], ...first, ['mine', 2], ['store', 3], ['med', 1], ['solar', 11], ['turret', 2], ['reactor', 1], ['dome', 1], ['store', 4], ['ship', 1]];
  for (const [t, k] of L) if (c(t) < k && !g.locked(t)) return t;
}
export function play(diff, maxSol = 80) {
  const g = Sim.create(diff, true), a = new Adv(g), h = a.h, days = {}; let i = 0, wait = 0, faints = 0, m = -1; const why = {}, kill = g.kill.bind(g); g.kill = (p, w) => { why[w] = (why[w] || 0) + 1; kill(p, w); };
  h.f.lander = h.f.capsula = 1; g.s.buildings[0].hp = 100; h.f.casa = h.f.noche = 1; h.seen.nadia = 0; g.s.mission = CH.ice; g.s.t = 30; g.person('geo').name = 'Nadia'; g.s.nextPod = 60; g.s.nextEvent = 50; Object.assign(g.s.res, { metal: 35, parts: 8, water: 22, food: 20, oxygen: 35 }); a.x = 3; a.z = 5;
  while (!g.s.over && g.sol < maxSol) {
    g.step(.1); if (g.s.over) break; if (a.p) { a.update(a.raiding ? .1 / .25 : .1, { x: 0, z: 0, auto: true }); if (h.pts) a.upgrade(['gun', 'suit'][h.lvl % 2]); } for (const f of g.fx.splice(0)) if (f.k === 'faint') faints++;
    if (g.s.event) { const c = g.eventView().ch; let k = c.findIndex(x => !x.cost || g.afford(x.cost)); if (g.s.event.id === 'pod' && g.s.people.length > g.house + 2) k = 1; g.choose(k); }
    for (const q of [...g.s.meteors]) if (Math.random() < .04) g.shoot(q.id);
    if (g.hour > 8 && g.hour < 18 && i % 30 === 0) { g.give({ metal: 5 }); if (g.s.res.water < 25) g.give({ water: 7 }); }
    const goal = STORY[g.s.mission], w = goal?.w; if (['azul', 'hermes', 'faro', 'roja', 'bunker', 'cola'].includes(w) && !h.f[w] && ++wait > 40) { wait = 0; if (w === 'cola') h.f.cola = 1; else if (w === 'faro') a.judge('ally'); else a.finish(w); } if (goal?.id === 'confesion') h.f.confesion = 1; if (goal?.id === 'antena') h.ant = 100; h.q = []; if (w === 'ship') g.launch('home');
    if (g.s.mission !== m) { m = g.s.mission; days[m] = g.sol; }
    if (i++ % 10 === 0) {
      const t = want(g); if (t && !g.s.buildings.some(b => b.prog < 1) && g.afford(TYPES[t].cost)) place(g, t);
      for (const t of ['ice', 'green', 'mine', 'reactor', 'lab', 'factory', 'med']) for (const b of g.s.buildings) if (b.type === t && b.prog >= 1 && g.idle().length && g.crew(b).length < TYPES[t].workers) g.assign(b, 1);
      const T = goal?.t || '', order = [...(/reactor/.test(T) ? ['reactor'] : /Investiga la lanzadera/.test(T) ? ['lanzadera'] : []), 'defensa', 'solar2', 'perfora', 'hidro', 'robots', 'reactor', 'recicla', 'lanzadera', 'escudo', 'bio']; for (const t of order) if (!g.has(t)) { g.research(t); break; }
    }
  }
  return { fin: g.s.over || 'tiempo', sol: g.sol, capitulo: g.s.mission, gente: g.s.people.length, muertes: g.s.stats.dead, faints, days, why };
}
if (process.argv[1]?.endsWith('jugador.js')) { const d = process.argv[2] || 'normal', R = Array.from({ length: +process.argv[3] || 4 }, () => play(d)); console.log(d, 'ganadas', R.filter(r => r.fin === 'win').length + '/' + R.length, '| soles', R.map(r => r.sol).join(' '), '| muertes', R.map(r => r.muertes).join(' '), '| capítulos', Object.entries(R[0].days).map(x => x.join('@')).join(' '), '|', JSON.stringify(R.filter(r => r.fin !== 'win').map(r => r.why))); }
