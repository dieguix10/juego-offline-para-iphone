// Encargos: lo que te piden los supervivientes. c(s, a) cuenta; si no es «abs», se cuenta desde que lo piden.
import { CH } from './story.js';
const cnt = (s, t) => s.buildings.filter(b => b.type === t && b.prog >= 1).length, R = Math.random, pick = a => a[Math.floor(R() * a.length)];
const LOST = [['la foto de su familia', 'Se me cayó la foto de mi familia el día que llegamos.'], ['un reloj parado', 'Perdí el reloj de mi padre ahí fuera. No anda, pero es suyo.'], ['la armónica de su abuelo', 'Mi armónica salió volando en el aterrizaje. Esto está muy callado sin ella.'], ['un cuaderno de dibujos', 'Dibujé Marte desde la ventanilla. El cuaderno sigue ahí fuera.']];
export const ASKS = {
  luz: { t: 'Un poco más de luz', d: 'Construye 2 paneles solares.', say: 'Con dos paneles más dormiríamos sin mirar la batería.', n: 2, c: s => cnt(s, 'solar'), r: { parts: 5, sci: 6 }, if: s => s.buildings.length < 26 },
  noche: { t: 'Miedo a la oscuridad', d: 'Construye una batería.', say: 'La otra noche oí cómo se paraban los ventiladores. ¿Ponemos otra batería?', n: 1, c: s => cnt(s, 'battery'), r: { metal: 25 }, if: s => cnt(s, 'battery') < 7 },
  nivel: { t: 'Hacerlo mejor', d: 'Sube de nivel un edificio.', say: 'No hace falta construir más. Podemos mejorar lo que ya tenemos.', n: 1, c: s => s.stats.up || 0, r: { parts: 8, sci: 8 }, if: s => s.buildings.some(b => b.prog >= 1 && !(b.lv > 2) && b.type !== 'lander') },
  verde: { t: 'Algo verde', d: 'Construye una cúpula jardín.', say: 'Llevo semanas soñando con un árbol. Uno solo.', n: 1, c: s => cnt(s, 'dome'), r: { food: 30, sci: 15 }, if: s => !cnt(s, 'dome') && s.techs.includes('bio') },
  cielo: { t: 'Puntería', d: 'Derriba 4 meteoros.', say: 'Desde que cayó aquel meteoro no pego ojo. Que no llegue ninguno más.', n: 4, c: s => s.stats.shot, r: { metal: 30, sci: 6 }, if: s => s.t > 60 },
  cena: { t: 'Una cena de verdad', d: 'Ten 55 de comida a la vez.', say: 'Hoy hace un año del despegue. ¿Y si cenamos todos juntos, sin contar raciones?', n: 55, abs: 1, c: s => s.res.food, r: { sci: 14 }, if: s => s.res.food < 45 },
  viaje: { t: 'Salir a ver mundo', d: 'Completa una expedición.', say: 'Desde el tejado se ven unas mesetas. Alguien debería ir a mirar.', n: 1, c: s => s.stats.exp, r: { parts: 10 }, if: s => cnt(s, 'rover') > 0 },
  saber: { t: 'Aprender algo nuevo', d: 'Investiga una tecnología.', say: 'Tengo una idea dando vueltas. Dame tiempo en el laboratorio.', n: 1, c: s => s.techs.length, r: { metal: 30, parts: 5 }, if: s => cnt(s, 'lab') > 0 && s.techs.length < 11 },
  caza: { t: 'Dormir tranquilos', d: 'Destruye 12 máquinas.', say: 'Las oigo rascar ahí fuera. Haz que sean menos, por favor.', n: 12, c: s => s.hero.st.kills, r: { parts: 10, metal: 20 }, hero: 1 },
  hielo: { t: 'Agua limpia', d: 'Pica 6 bloques de hielo.', say: 'El hielo de los alrededores es el más puro. ¿Traes un poco?', n: 6, c: s => s.hero.st.ice, r: { food: 18, oxygen: 12 }, hero: 1 },
  perdido: { t: 'Objeto perdido', n: 1, abs: 1, c: (s, a) => a.done ? 1 : 0, r: { sci: 16 }, hero: 1 },
  hondo: { t: 'Lo que hay abajo', n: 0, abs: 1, c: s => s.hero.st.deep || 0, r: { parts: 14, sci: 14 }, hero: 1, if: s => s.mission >= CH.green && (s.hero.st.deep || 0) < 15 },
};
export const askView = a => { const A = ASKS[a.k]; return { t: A.t, d: a.d || A.d, say: a.say || A.say, n: a.n || A.n, r: A.r }; };
export const askDone = (s, a) => { const A = ASKS[a.k]; return Math.max(0, A.c(s, a) - (A.abs ? 0 : a.b)); };
export function newAsk(sim, spot) { // spot: da un sitio libre del mapa para los objetos perdidos
  const s = sim.s, L = s.asks ??= [], who = s.people.filter(p => !p.hero && !p.away && !L.some(a => a.p === p.id)); if (L.length >= 2 || !who.length) return null;
  const pool = Object.keys(ASKS).filter(k => { const A = ASKS[k]; return !L.some(a => a.k === k) && s.lastAsk !== k && (!A.hero || s.hero && spot) && (!A.if || A.if(s)); }); if (!pool.length) return null;
  const k = pick(pool), a = { k, p: pick(who).id, b: ASKS[k].c(s, {}) }; if (k === 'perdido') { const o = pick(LOST), q = spot(); if (!q) return null; a.x = q[0]; a.z = q[1]; a.d = `Busca ${o[0]}. Está marcado en el mapa.`; a.say = o[1]; } if (k === 'hondo') { a.n = Math.min(15, (s.hero.st.deep || 0) + 3); a.d = `Llega a la planta ${a.n} de la Grieta.`; a.say = 'De la Grieta sale aire templado. Hay algo encendido ahí abajo.'; }
  L.push(a); s.lastAsk = k; return a;
}
