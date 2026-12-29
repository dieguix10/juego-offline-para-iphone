// Marte verde: lo que pasa después del final. Cuatro barras de 0 a 100 que suben con edificios nuevos y cambian el planeta.
import { TYPES } from './data.js';
import { waterAt } from './terrain.js';
const R = Math.random, cnt = (s, t) => s.buildings.filter(b => b.type === t && b.prog >= 1).length, bar = k => s => Math.floor(s.terra?.[k] || 0), cl = v => Math.max(0, Math.min(1, v));
export const BARS = { heat: 'Calor', water: 'Agua', air: 'Aire', life: 'Vida' };
export const newTerra = t => ({ heat: 0, water: 0, air: 0, life: 0, t0: t, seeds: 3, trees: [], rain: 0 });
export const TERRA = [
  { t: 'Levanta 2 fábricas de calor', d: 'Están en Construir, en la pestaña Verde.', g: s => cnt(s, 'heater'), n: 2, r: { parts: 25 }, w: 'site', say: ['Irina', 'He vuelto a mirar la espiral. No solo medía el agua: explica cómo hacer que vuelva. Alguien quiso despertar este planeta. Podemos terminarlo nosotros.'] },
  { t: 'Calienta Marte', d: 'Llega a 30 de calor. Mejorar las fábricas va más rápido.', g: bar('heat'), n: 30, r: { metal: 40, parts: 15 }, say: ['Bruno', 'Medio grado más desde ayer. Ya sé que no parece nada. A mí me ha hecho llorar un poco.'] },
  { t: 'Funde el hielo', d: 'Construye fundidores y llega a 25 de agua.', g: bar('water'), n: 25, r: { water: 40, parts: 10 }, say: ['Nadia', 'Bajo tus botas hay un océano congelado. Lleva tres mil millones de años esperando a que alguien encienda la calefacción.'] },
  { t: 'Haz respirable el aire', d: 'Los estanques de algas lo consiguen. Llega a 35 de aire.', g: bar('air'), n: 35, r: { oxygen: 40, sci: 20 }, say: ['Bruno', 'Las algas no piden mucho: agua, luz y que nadie las pise. A cambio, fabrican cielo.'] },
  { t: 'Espera la primera lluvia', d: 'Caerá cuando haya 35 de agua y 35 de aire.', g: s => s.terra?.rain || 0, n: 1, r: { food: 30 }, say: ['Irina', 'Los sensores marcan algo imposible: nubes que pesan. Dejad los cubos fuera, por si acaso.'] },
  { t: 'Haz crecer un bosque', d: 'Construye un vivero y llega a 45 de vida. En persona puedes plantar árboles.', g: bar('life'), n: 45, r: { metal: 50, parts: 25 }, say: ['Nadia', 'He metido la mano en el barro. Barro de verdad. Trae semillas, que esto ya no hay quien lo pare.'] },
  { t: 'Marte verde', d: 'Lleva las cuatro barras a 100.', g: s => Math.floor(Math.min(...Object.keys(BARS).map(k => s.terra?.[k] || 0))), n: 100, r: {}, green: 1, say: ['Bruno', 'Los niños de la próxima nave preguntarán por qué lo llaman el planeta rojo.'] },
];
const NEED = { melter: ['heat', 15], algae: ['water', 12], nursery: ['air', 20] }; // cada máquina necesita que la anterior haya hecho su parte
export const needs = (s, type) => { const n = NEED[type]; return n && s.terra && s.terra[n[0]] < n[1] ? `Necesita ${n[1]} de ${BARS[n[0]].toLowerCase()} para funcionar.` : ''; };
export const fit = (s, type) => { const n = NEED[type]; return !n ? 1 : !s.terra ? 0 : cl((s.terra[n[0]] - n[1] + 3) / 18); };
export const keepFor = (s, k) => k === 'water' ? 18 + s.people.length * 2.5 : 10; // lo que las máquinas verdes no tocan: primero, la gente
export const thirsty = (s, T) => T.green && Object.keys(T.uses || {}).find(k => s.res[k] < keepFor(s, k) + 1);
export function terraStep(sim, dt) {
  const s = sim.s, T = s.terra, day = dt / 24; if (!T) return;
  for (const b of s.buildings) { const Q = TYPES[b.type].terra; if (!Q || !(b.eff > 0)) continue; for (const k in Q) T[k] = Math.min(100, T[k] + Q[k] * b.eff * day); if (b.type === 'nursery') T.seeds = Math.min(20, T.seeds + 7 * b.eff * day); }
  if (T.water > 25) sim.give({ water: day * (T.water - 25) * .45 }); // los lagos llenan los depósitos
  if (T.life > 35) sim.give({ food: day * (T.life - 35) * .4 }); // y la tierra empieza a dar de comer
  if (T.water > 20 && T.air > 20) T.life = Math.min(100, T.life + day * T.life * .035); // la vida se abre paso sola
}
export const thaw = T => T ? cl(T.water / 90) : 0; // llenado de los lagos
export function canPlant(sim, x, z) { const T = sim.s.terra; return !!T && T.seeds >= 1 && T.air >= 15 && T.water >= 15 && T.trees.length < 220 && waterAt(x, z, thaw(T)) < -90 && !T.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 2.6); }
export function plant(sim, x, z) { const T = sim.s.terra; if (!canPlant(sim, x, z)) return false; T.seeds--; T.trees.push([+x.toFixed(1), +z.toFixed(1), Math.round(sim.s.t), Math.floor(R() * 3)]); T.life = Math.min(100, T.life + .5); sim.s.stats.trees = (sim.s.stats.trees || 0) + 1; return true; }
export function storms(pool, T) { // el planeta se calma a medida que cambia
  if (!T) return pool; const wet = T.water >= 35 && T.air >= 35; return pool.map(k => k === 'dust' || k === 'cold' && T.heat > 60 || k === 'flare' && T.air > 50 || k === 'meteor' && T.air > 85 ? wet ? 'rain' : 'dust' : k);
}
