// Logros: se conservan entre partidas.
import { store } from './saves.js';
const cnt = (s, t) => s.buildings.filter(b => b.type === t && b.prog >= 1).length;
export const AWARDS = {
  noche: ['Primera noche', 'Llega vivo al sol 2.', s => s.t >= 30],
  diez: ['Diez soles', 'Aguanta hasta el sol 10.', s => s.t >= 24 * 9],
  gente: ['Ya somos muchos', 'Reúne a 14 supervivientes.', s => s.people.length >= 14],
  cielo: ['Cielo despejado', 'Derriba 25 meteoros en una partida.', s => s.stats.shot >= 25],
  jardin: ['Verde en Marte', 'Construye una cúpula jardín.', s => cnt(s, 'dome') > 0],
  ciencia: ['Sin secretos', 'Investiga todas las tecnologías.', s => s.techs.length >= 12],
  mundo: ['Espíritu explorador', 'Completa 8 expediciones.', s => s.stats.exp >= 8],
  maestro: ['Manos expertas', 'Alguien llega a tres estrellas en su trabajo.', s => s.people.some(p => (p.wk || 0) >= 15)],
  chatarra: ['Chatarrero', 'Destruye 100 máquinas.', s => s.hero?.st.kills >= 100],
  nivel: ['Veterano de Marte', 'Llega al nivel 12.', s => s.hero?.lvl >= 12],
  reflejos: ['Reflejos de máquina', 'Haz 10 esquivas perfectas.', s => (s.hero?.st.pf || 0) >= 10],
  oportuno: ['Quien llega primero', 'Completa 6 sucesos de la superficie.', s => (s.hero?.st.ev || 0) >= 6],
  tuerca: ['Buen perro', 'Encuentra a Tuerca.', s => !!s.hero?.f.dog],
  madre: ['Cara a cara', 'Vence al guardián de MADRE.', s => !!s.hero?.f.madre],
  lugares: ['Hasta el último rincón', 'Explora los cinco lugares por dentro.', s => !!s.hero && ['azul', 'hermes', 'faro', 'roja', 'bunker'].every(k => s.hero.f[k])],
  voces: ['Las voces de Hermes', 'Encuentra las 12 grabaciones.', s => (s.hero?.tapes?.length || 0) >= 12],
  confianza: ['Buena compañía', 'Gánate a Nadia, Bruno, Irina y ARES.', s => ['Nadia', 'Bruno', 'Irina', 'ARES'].every(n => (s.hero?.bond?.[n] || 0) >= 3)],
  mejor: ['De primera', 'Sube un edificio al nivel 3.', s => s.buildings.some(b => b.lv > 2)],
  favor: ['Alguien en quien confiar', 'Cumple 6 encargos en una partida.', s => (s.stats.asks || 0) >= 6],
  bajar: ['Vértigo', 'Limpia la planta 5 de la Grieta.', s => s.hero?.st.deep >= 5],
  fondo: ['Donde nadie ha llegado', 'Limpia la planta 15 de la Grieta.', s => s.hero?.st.deep >= 15],
  retos: ['Uno al día', 'Supera 5 retos del día de la Grieta.', () => (store.get('grieta')?.days || 0) >= 5],
  reina: ['Jaque a la reina', 'Vence a la Reina de cobre.', s => !!s.hero?.st.queen],
  gusano: ['Pesca mayor', 'Vence al Taladro.', s => !!s.hero?.st.worm],
  fusion: ['Reacción', 'Consigue una fusión de poderes.', s => !!s.hero?.st.fuse],
  lluvia: ['Que llueva', 'Vive la primera lluvia de Marte.', s => (s.terra?.rain || 0) > 0],
  bosque: ['Manos en la tierra', 'Planta 20 árboles en persona.', s => (s.stats.trees || 0) >= 20],
  verde: ['El planeta que fue rojo', 'Completa Marte verde.', s => !!s.terra?.done],
  final: ['Volver a casa', 'Termina la lanzadera.', s => s.over === 'win'],
  todos: ['Nadie se queda atrás', 'Gana sin perder a nadie.', s => s.over === 'win' && !s.stats.dead],
  extrema: ['Hecho de hierro', 'Gana en dificultad Extrema.', s => s.over === 'win' && s.diff === 'dura'],
};
let got = new Set((store.get('awards') || []).filter(k => k in AWARDS));
export const awarded = () => got;
export function award(s) { // devuelve los que se acaban de conseguir
  const now = Object.keys(AWARDS).filter(k => !got.has(k) && AWARDS[k][2](s)); if (now.length) { now.forEach(k => got.add(k)); store.set('awards', [...got]); } return now;
}
