// La Grieta: descenso por plantas con poderes que se combinan. Solo reglas, sin gráficos.
import { CELL, DN, FOES, BOSS, carve } from './hero.js';
const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], hyp = Math.hypot;
const at = (l, ...v) => v[Math.max(1, Math.min(3, l)) - 1];

// Poderes de una partida: cada uno tiene tres niveles. d(l) explica lo que hace en ese nivel.
export const PERKS = {
  fuego: { n: 'Munición incendiaria', c: '#ff8a4a', d: l => `Tus disparos queman: ${at(l, 7, 13, 20)} de daño por segundo.` },
  rayo: { n: 'Arco voltaico', c: '#b9a6ff', d: l => `${at(l, 22, 34, 46)} % de que un rayo salte a ${l + 1} máquinas más.` },
  hielo: { n: 'Nitrógeno líquido', c: '#8adcff', d: l => `Tus disparos frenan a las máquinas un ${at(l, 35, 50, 65)} %.` },
  multi: { n: 'Cañón múltiple', c: '#ffd166', d: l => `Disparas ${l + 1} proyectiles a la vez, algo más débiles.` },
  perfora: { n: 'Punta de tungsteno', c: '#d8cfc9', d: l => `Cada disparo atraviesa ${l} ${l > 1 ? 'máquinas' : 'máquina'} más.` },
  rebote: { n: 'Rebote', c: '#a4e58c', d: l => `Los disparos rebotan ${l} ${l > 1 ? 'veces' : 'vez'} en las paredes.` },
  cadencia: { n: 'Cargador rápido', c: '#ffd166', d: l => `Disparas un ${l * 18} % más rápido.` },
  potencia: { n: 'Sobrecarga', c: '#ff8a4a', d: l => `Un ${l * 22} % más de daño.` },
  crit: { n: 'Ojo clínico', c: '#ff8d72', d: l => `${at(l, 12, 20, 28)} % de dar en un punto débil: daño por 2,6.` },
  vamp: { n: 'Nanobots', c: '#6dffa8', d: l => `Cada máquina destruida te cura ${at(l, 2, 4, 6)} de salud.` },
  vida: { n: 'Blindaje extra', c: '#ff8b73', d: l => `Salud máxima +${l * 25}, y te cura 25 ahora.` },
  escudo: { n: 'Campo de fuerza', c: '#8adcff', d: l => `Para un golpe entero. Vuelve a los ${at(l, 9, 7, 5)} segundos.` },
  hojas: { n: 'Cuchillas en órbita', c: '#d8cfc9', d: l => `${l + 1} cuchillas giran a tu alrededor y cortan.` },
  clon: { n: 'Holograma', c: '#8adcff', d: l => `${l} ${l > 1 ? 'copias tuyas disparan' : 'copia tuya dispara'} contigo.` },
  estela: { n: 'Estela de plasma', c: '#cfa6ff', d: l => `Al esquivar dejas un rastro que hace ${at(l, 24, 38, 55)} de daño.` },
  boom: { n: 'Núcleo inestable', c: '#ffa23a', d: l => `Las máquinas explotan al caer: ${at(l, 24, 40, 60)} de daño alrededor.` },
  venganza: { n: 'Represalia', c: '#ff6b3d', d: l => `Cuando te golpean, una onda hace ${at(l, 40, 70, 105)} de daño.` },
};
export const CURE = { n: 'Reparación completa', c: '#6dffa8', d: () => 'Recuperas 70 de salud.' };
// Fusiones: se activan solas al tener los dos poderes
export const FUSE = [
  ['fuego', 'boom', 'Reacción en cadena', 'Las explosiones son más grandes y prenden fuego.'],
  ['rayo', 'hielo', 'Superconductor', 'Los rayos hacen el doble a las máquinas frenadas y saltan más a menudo.'],
  ['hojas', 'escudo', 'Órbita blindada', 'Las cuchillas también paran los disparos enemigos.'],
  ['clon', 'multi', 'Escuadrón', 'Tus hologramas también disparan varios proyectiles.'],
  ['vamp', 'crit', 'Hemorragia', 'Cada punto débil te cura 2 de salud.'],
  ['estela', 'fuego', 'Cometa', 'El rastro dura el doble y prende fuego.'],
];
export const fused = pk => FUSE.filter(f => pk[f[0]] && pk[f[1]]);
// Arsenal: mejoras permanentes que se compran con fragmentos
export const UPS = {
  vida: { n: 'Traje reforzado', d: '+12 de salud máxima.', cost: [15, 35, 70] },
  fuerza: { n: 'Munición pesada', d: '+8 % de daño.', cost: [20, 45, 90] },
  dados: { n: 'Volver a elegir', d: 'Una vez por descenso, cambia los poderes que te ofrecen.', cost: [25, 60] },
  inicio: { n: 'Ventaja inicial', d: 'Empiezas eligiendo un poder.', cost: [40] },
  suerte: { n: 'Abanico', d: 'Eliges entre cuatro poderes en vez de tres.', cost: [60] },
  otra: { n: 'Segunda oportunidad', d: 'La primera vez que caes, te levantas con media salud.', cost: [80] },
};
export const THEME = [
  { n: 'Galerías de óxido', look: 'roja', boss: 'queen' }, { n: 'Talleres hundidos', look: 'bunker', boss: 'worm' }, { n: 'Corazón de la red', look: 'faro', boss: 'boss' },
  { n: 'Cavernas heladas', look: 'azul', boss: 'queen' }, { n: 'Cubierta perdida', look: 'hermes', boss: 'worm' },
];
export const theme = n => THEME[(Math.ceil(n / 5) - 1) % THEME.length];
// Caminos: al limpiar una planta se abren dos compuertas y eliges cómo será la siguiente
export const WAYS = {
  tesoro: { n: 'Tesoro', c: 0xffc94a, d: 'Más cofres, y algo más de vigilancia.' },
  elite: { n: 'Élite', c: 0xff5f3a, d: 'Máquinas de élite. Los fragmentos valen el doble.' },
  fuente: { n: 'Manantial', c: 0x6dffa8, d: 'Recuperas salud y hay menos máquinas.' },
  altar: { n: 'Altar', c: 0xc49aff, d: 'Puedes cambiar salud por un poder extra.' },
};
// Reto del día: la misma arma, los mismos poderes y la misma regla para todo el día
export const MODS = {
  cristal: { n: 'Cristal', d: 'Haces el doble de daño, y te hacen el doble.', out: 2, inn: 2 },
  enjambre: { n: 'Enjambre', d: 'Muchas más máquinas, pero más frágiles.', num: 1.6, hp: .6 },
  gigantes: { n: 'Gigantes', d: 'Pocas máquinas, enormes y duras.', num: .6, hp: 1.9, big: 1.35, inn: 1.2 },
  vertigo: { n: 'Vértigo', d: 'Todo va un 20 % más rápido, tú también.', dt: 1.2 },
  penumbra: { n: 'Penumbra', d: 'Casi no hay luz. Los avisos del suelo son tu mapa.' },
  volatil: { n: 'Inestables', d: 'Todas las máquinas explotan al caer. Apártate.' },
  sangre: { n: 'Sanguijuela', d: 'No hay botiquines, pero cada máquina destruida te cura 4.' },
};
export const mod = r => MODS[r?.mod] || {};
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function daily(k = today()) { let h = 2166136261; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const nx = n => { h = Math.imul(h ^ h >>> 15, 2246822519) + 0x9e3779b9 | 0; h ^= h >>> 13; return (h >>> 0) % n; }; nx(2); const W = ['pistol', 'scatter', 'plasma', 'arc', 'rail'], P = Object.keys(PERKS), a = P.splice(nx(P.length), 1)[0], b = P[nx(P.length)], M = Object.keys(MODS); return { k, w: W[nx(5)], pk: [a, b], mod: M[nx(M.length)] }; }
export const DEPTH = 15; // el fondo «oficial»; después sigue sin fin
export const newRun = (up = {}, quick = false) => ({ n: 0, pk: {}, up: { ...up }, kills: 0, boss: 0, sh: 0, loot: {}, re: up.dados || 0, life: up.otra || 0, t: 0, open: 0, picks: 0, pick: null, quick, way: null, mod: null, day: null });

const COST = { mite: .4, wasp: .7, spider: 1, drone: 1, lancer: 1.4, nest: 1.9, brute: 4 };
const pool = n => [['mite', 4], ['spider', 3], ['drone', 3], ...(n > 1 ? [['wasp', 2]] : []), ...(n > 2 ? [['lancer', 2]] : []), ...(n > 3 ? [['nest', 1.2]] : []), ...(n > 5 ? [['brute', .8]] : [])];
const roll = L => { let t = R() * L.reduce((a, x) => a + x[1], 0); for (const [k, w] of L) if ((t -= w) < 0) return k; return L[0][0]; };

export function descend(a, way = null) { // crea la planta siguiente y coloca a todo el mundo
  const r = a.run, n = ++r.n, Md = mod(r), W = n % 5 ? way : null, big = n % 5 === 0, th = theme(n), { map, rooms } = carve(big ? 2 : Math.min(6, 3 + Math.floor(n / 3)), big ? 9 : 6, 4), items = [], c = q => [(q.cx + .5) * CELL, (q.cy + .5) * CELL], Z = rooms.at(-1);
  for (const q of rooms.slice(1)) { // columnas: dan cobertura y nunca cierran el paso
    if (q === Z && big) { for (const [i, j] of [[2, 2], [6, 2], [2, 6], [6, 6]]) map[(q.y + j) * DN + q.x + i] = 0; continue; }
    for (let t = 0, k = 0; t < 12 && k < 2; t++) { const i = q.x + 1 + Math.floor(R() * (q.w - 2)), j = q.y + 1 + Math.floor(R() * (q.h - 2)); let ok = i !== q.cx || j !== q.cy; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) if (map[(j + y) * DN + i + x] !== 1) ok = false; if (ok) { map[j * DN + i] = 0; k++; } }
  }
  const A = c(rooms[0]), spot = q => { for (let t = 0; t < 40; t++) { const x = (q.x + .5 + R() * (q.w - 1)) * CELL, z = (q.y + .5 + R() * (q.h - 1)) * CELL; if (map[Math.floor(z / CELL) * DN + Math.floor(x / CELL)] && !a.blocked(x, z, .7) && !items.some(i => (i.k === 'down' || i.k === 'altar') && hyp(i.x - x, i.z - z) < 2.8)) return [x, z]; } return c(q); };
  a.d = { key: 'grieta', look: th.look, n, map, rooms, items, seen: new Uint8Array(DN * DN) }; a.foes = []; a.shots = []; a.marks = []; a.trail = []; a.driving = false; [a.x, a.z] = A; a.vx = a.vz = 0; a.inv = Math.max(a.inv, 1.2); a.lock = 'down'; r.open = 0; r.pick = null; r.picks = 0; r.way = W;
  if (a.dog) { a.dog.x = a.x - 1.2; a.dog.z = a.z; } if (!r.quick) items.push({ id: a.id++, k: 'exit', x: A[0], z: A[1] - 2.2 }); const z = c(Z); items.push({ id: a.id++, k: 'down', x: z[0], z: z[1] });
  if ((n + 1) % 5) { const L = Object.keys(WAYS).filter(k => k !== W).sort(() => R() - .5), o = R() * 6.28, C = []; items.at(-1).way = L[0]; for (let i = 0; i < 16; i++) { const x = z[0] + Math.sin(o + i / 16 * 6.283) * 4.7, y = z[1] + Math.cos(o + i / 16 * 6.283) * 4.7; if (x > (Z.x + .7) * CELL && x < (Z.x + Z.w - .7) * CELL && y > (Z.y + .7) * CELL && y < (Z.y + Z.h - .7) * CELL) C.push([x, y]); } // la segunda compuerta, siempre despejada
    const q = C.find(q => !a.blocked(...q, 1.9)) || C[0]; if (q) { for (const i of [-1.6, 0, 1.6]) for (const j of [-1.6, 0, 1.6]) map[Math.floor((q[1] + j) / CELL) * DN + Math.floor((q[0] + i) / CELL)] ||= 1; items.push({ id: a.id++, k: 'down', x: q[0], z: q[1], way: L[1] }); } }
  if (W === 'altar') { const q = [[2.6, 0], [-2.6, 0], [0, 2.6], [1.9, 1.9], [-1.9, 1.9]].map(o => [A[0] + o[0], A[1] + o[1]]).find(q => !a.blocked(...q, 1)) || A; items.push({ id: a.id++, k: 'altar', x: q[0], z: q[1] }); }
  if (W === 'fuente') { a.p.hp = Math.min(a.hpMax, a.p.hp + a.hpMax * .4); a.fx({ k: 'heal' }); }
  if (big) a.spawn(th.boss, z[0], z[1] - (th.boss === 'worm' ? 0 : 3), { on: false });
  else {
    let b = Math.min(27, 4.5 + n * 1.25) * (W === 'fuente' ? .65 : W === 'tesoro' ? 1.15 : 1) * (Md.num || 1), brutes = 0; const rs = rooms.slice(1);
    while (b > 0 && a.foes.length < 42) { let k = roll(pool(n)); if (k === 'brute' && ++brutes > 1 + n / 8) k = 'spider'; const group = k === 'mite' ? 3 : 1, q = pick(rs), p = spot(q); for (let i = 0; i < group; i++) a.spawn(k, p[0] + (i ? rnd(-.8, .8) : 0), p[1] + (i ? rnd(-.8, .8) : 0), k !== 'nest' && k !== 'mite' && (W === 'elite' ? R() < .5 : n > 2 && R() < .06 + n * .008) ? { el: pick(['rapido', 'duro', 'volatil']) } : {}); b -= COST[k] * group * (W === 'elite' ? 1.35 : 1); }
    for (let i = 0; i < (W === 'tesoro' ? 3 : 0); i++) { const p = spot(pick(rs)); items.push({ id: a.id++, k: 'chest', x: p[0], z: p[1] }); } rs.forEach((q, i) => { if (i % 2 === 0 || R() < .3) { const p = spot(q); items.push({ id: a.id++, k: 'chest', x: p[0], z: p[1] }); } });
    if (n > 2) for (let i = 0; i < Math.min(5, 1 + n / 3); i++) { const p = spot(pick(rs)); items.push({ id: a.id++, k: 'vent', x: p[0], z: p[1], t: rnd(1, 4) }); }
  }
  a.reveal(); a.fx({ k: 'enter' });
}
export function offer(a) { // tres poderes distintos; pesan más los que ya tienes y los que completan una fusión
  const r = a.run, L = Object.keys(PERKS).filter(k => (r.pk[k] || 0) < 3).map(k => [k, 1 + (r.pk[k] ? .7 : 0) + (FUSE.some(f => f.includes(k) && !r.pk[k] && (r.pk[f[0]] || r.pk[f[1]])) ? .9 : 0)]), out = [];
  while (out.length < 3 + (r.up.suerte || 0) && L.length) { const k = roll(L); out.push(k); L.splice(L.findIndex(x => x[0] === k), 1); } if (!out.length || a.p.hp < a.hpMax * .4 && out.length > 2 && R() < .5) out[Math.max(0, out.length - 1)] = 'cura'; return out;
}
export function choose(a, k) {
  const r = a.run, p = a.p; if (!r?.pick?.includes(k)) return null; const before = fused(r.pk).length;
  if (k === 'cura') p.hp = Math.min(a.hpMax, p.hp + 70); else { r.pk[k] = (r.pk[k] || 0) + 1; if (k === 'vida') p.hp = Math.min(a.hpMax, p.hp + 25); if (k === 'escudo') a.shT = 0; }
  const F = fused(r.pk), fuse = F.length > before ? F.find(f => f[0] === k || f[1] === k) : null; if (fuse) a.h.st.fuse = 1; r.picks--; r.pick = r.picks > 0 ? offer(a) : null; a.fx({ k: 'lvl' }); return { fuse };
}
export function reroll(a) { const r = a.run; if (!r.re || !r.pick) return false; r.re--; const old = r.pick.join(); for (let i = 0; i < 8 && r.pick.join() === old; i++) r.pick = offer(a); return true; }
function cleared(a) {
  const r = a.run, n = r.n, big = n % 5 === 0, st = a.h.st; r.open = 1; a.marks = a.marks.filter(m => !m.foe); a.shots = a.shots.filter(s => s.mine); const sh = (2 + Math.floor(n / 3) + (big ? 8 + n : 0)) * (r.way === 'elite' ? 2 : 1); r.sh += sh;
  for (const [k, v] of [['metal', 6 + n], ['parts', 1 + Math.ceil(n / 2)], ['sci', 2 + Math.ceil(n / 2)]]) r.loot[k] = (r.loot[k] || 0) + v * (big ? 3 : 1);
  st.deep = Math.max(st.deep || 0, n); a.p.hp = Math.min(a.hpMax, a.p.hp + (big ? 45 : 6)); if (big && a.h.med < 5 && r.mod !== 'sangre') a.h.med++; r.picks = (r.pick ? r.picks : 0) + (big ? 2 : 1); r.pick = offer(a); a.fx({ k: 'clear', sh, big });
}
// --- poderes en acción
const P = (a, k) => a.run?.pk[k] || 0, both = (a, x, y) => P(a, x) && P(a, y);
export function power(a) { const r = a.run; return r ? (1 + P(a, 'potencia') * .22) * (1 + (r.up.fuerza || 0) * .08) * (mod(r).out || 1) : 1; }
export function altar(a) { const r = a.run, c = Math.round(a.hpMax * .3); if (r.pick || a.p.hp <= c + 5) return false; a.p.hp -= c; r.picks = 1; r.pick = offer(a); a.fx({ k: 'altar', x: a.x, z: a.z }); a.fx({ k: 'clear', first: 1 }); return true; }
const lit = (a, e, k = 1) => { e.burn = 3 * k; e.bd = at(P(a, 'fuego') || 1, 7, 13, 20) * power(a); };
export function zap(a, e, n, d) { let from = e; const done = [e]; for (let i = 0; i < n; i++) { const o = a.foes.find(o => !o.hid && !done.includes(o) && hyp(o.x - from.x, o.z - from.z) < 7.5); if (!o) break; a.fx({ k: 'arc', a: [from.x, from.z], b: [o.x, o.z] }); done.push(o); from = o; } for (const o of done.slice(1)) a.dmgFoe(o, d * (both(a, 'rayo', 'hielo') && o.slow > 0 ? 2 : 1), 0xb9a6ff); }
export function strike(a, e, d, c) { // un disparo tuyo da en una máquina
  let big = false; const cr = P(a, 'crit'); if (cr && R() * 100 < at(cr, 12, 20, 28)) { d *= 2.6; big = true; if (P(a, 'vamp')) a.p.hp = Math.min(a.hpMax, a.p.hp + 2); }
  if (P(a, 'fuego')) lit(a, e); if (P(a, 'hielo')) e.slow = 2.4; const ry = P(a, 'rayo'), hot = ry && R() * 100 < at(ry, 22, 34, 46) + (P(a, 'hielo') ? 15 : 0); a.dmgFoe(e, d, c, big); if (hot) zap(a, e, ry + 1, d * .75);
}
export function blast(a, x, z, r, d, c = 0xffa23a, fire) { a.fx({ k: 'blast', x, z, r, c }); for (const e of [...a.foes]) if (!e.hid && hyp(e.x - x, e.z - z) < r + FOES[e.k].r) { if (fire) lit(a, e); a.dmgFoe(e, d, c); } }
export function onKill(a, e) {
  const r = a.run; r.kills++; const v = P(a, 'vamp'); if (v) a.p.hp = Math.min(a.hpMax, a.p.hp + at(v, 2, 4, 6));
  const b = P(a, 'boom'); if (b && !BOSS[e.k]) { const f = both(a, 'fuego', 'boom'); blast(a, e.x, e.z, f ? 4 : 3, at(b, 24, 40, 60) * power(a), 0xffa23a, f); }
  if (r.mod === 'sangre') a.p.hp = Math.min(a.hpMax, a.p.hp + 4); if (e.el === 'volatil' || r.mod === 'volatil' && !BOSS[e.k]) a.mark(e.x, e.z, 3.2, .85, 22); if (e.el) { const n = r.way === 'elite' ? 4 : 2; r.sh += n; a.toast(`Élite destruida: +${n} fragmentos`, 'good'); }
  if (BOSS[e.k]) { r.boss++; a.h.st[e.k] = 1; a.marks = []; }
}
export function riftHurt(a) { // devuelve true si el golpe no llega
  if (P(a, 'escudo') && !(a.shT > 0)) { a.shT = at(P(a, 'escudo'), 9, 7, 5); a.inv = Math.max(a.inv, .35); a.fx({ k: 'shield' }); return true; } return false;
}
export function riftHit(a) { const v = P(a, 'venganza'); if (v && (a.vgT || 0) <= 0) { a.vgT = 1; blast(a, a.x, a.z, 4.6, at(v, 40, 70, 105) * power(a), 0xff6b3d); } }
export function blades(a) { const n = P(a, 'hojas'), out = []; for (let i = 0; i <= n && n; i++) { const g = (a.bt || 0) + i / (n + 1) * 6.283; out.push([a.x + Math.sin(g) * 2.3, a.z + Math.cos(g) * 2.3, g]); } return out; }
export function riftTick(a, dt) {
  const r = a.run, h = a.h; h.o2 = a.o2max; r.t += dt; a.shT = Math.max(0, (a.shT || 0) - dt); a.vgT = Math.max(0, (a.vgT || 0) - dt); a.bt = (a.bt || 0) + dt * 3.4;
  for (const e of [...a.foes]) { // fuego y frío
    if (e.slow > 0) e.slow -= dt; e.cut = Math.max(0, (e.cut || 0) - dt); if (e.burn > 0 && !e.hid) { e.burn -= dt; if ((e.bt = (e.bt || 0) - dt) <= 0) { e.bt = .5; a.dmgFoe(e, e.bd * .5, 0xff7a30); } } if (!a.run || a.over) return;
  }
  const B = blades(a); if (B.length) { const d = at(P(a, 'hojas'), 13, 18, 24) * power(a); for (const e of [...a.foes]) if (!e.hid && e.cut <= 0 && B.some(b => hyp(b[0] - e.x, b[1] - e.z) < FOES[e.k].r + .75)) { e.cut = .4; a.dmgFoe(e, d, 0xffffff); } if (P(a, 'escudo')) a.shots = a.shots.filter(s => s.mine || !B.some(b => hyp(b[0] - s.x, b[1] - s.z) < .9)); }
  const N = P(a, 'clon'); a.clones ??= []; while (a.clones.length > N) a.clones.pop(); while (a.clones.length < N) a.clones.push({ x: a.x, z: a.z, a: a.ang, cd: R() });
  a.clones.forEach((o, i) => { const g = a.ang + [2.3, -2.3, 3.14][i], x = a.x + Math.sin(g) * 1.9, z = a.z + Math.cos(g) * 1.9, k = 1 - Math.exp(-dt * 7); o.mv = hyp(x - o.x, z - o.z) * 7; o.x += (x - o.x) * k; o.z += (z - o.z) * k; o.a = a.aim ? Math.atan2(a.aim.x - o.x, a.aim.z - o.z) : a.ang; if ((o.cd -= dt) <= 0 && a.aim && !a.solid(o.x, o.z)) { o.cd = Math.max(.3, a.W.cd * 1.5); a.volley(o.x, o.z, o.a, .5, P(a, 'multi') ? P(a, 'multi') : 0); } });
  if (P(a, 'estela') && a.dashT > 0 && (a.tT = (a.tT || 0) - dt) <= 0) { a.tT = .05; a.trail.push({ id: a.id++, x: a.x, z: a.z, t: both(a, 'estela', 'fuego') ? 3 : 1.5 }); }
  for (const t of [...a.trail]) { t.t -= dt; if (t.t <= 0) { a.trail.splice(a.trail.indexOf(t), 1); continue; } for (const e of [...a.foes]) if (!e.hid && !(e.tr > r.t) && hyp(e.x - t.x, e.z - t.z) < FOES[e.k].r + .9) { e.tr = r.t + .8; if (P(a, 'fuego')) lit(a, e); a.dmgFoe(e, at(P(a, 'estela'), 24, 38, 55) * power(a), 0xcfa6ff); } }
  if (a.d) for (const i of a.d.items) if (i.k === 'vent' && !r.open && hyp(i.x - a.x, i.z - a.z) < 22 && (i.t -= dt) <= 0) { i.t = rnd(3.6, 5.2); a.mark(i.x, i.z, 2.1, 1.1, 16, { all: 45, c: 0xff8a30 }); }
  if (!r.open && a.foes.length < 4) for (const e of a.foes) e.on = true; // las últimas vienen a por ti
  if (!r.open && !a.foes.length) cleared(a);
}
export function openChest(a) { const r = a.run, h = a.h; if (h.med < 5 && r.mod !== 'sangre' && R() < .3) { h.med++; a.toast('Un botiquín', 'good'); } else if (a.p.hp < a.hpMax * .7 && R() < .4) { a.p.hp = Math.min(a.hpMax, a.p.hp + 25); a.fx({ k: 'heal' }); a.toast('Gel reparador: +25 de salud', 'good'); } else { const n = 1 + Math.floor(R() * 3); r.sh += n; a.toast(`+${n} ${n > 1 ? 'fragmentos' : 'fragmento'}`, 'good'); } }

// --- jefes nuevos
export function queen(a, e, dt, d, see) { // Reina de cobre: salta sobre ti, escupe y llama a sus crías
  const F = FOES.queen, fury = e.hp < e.max * .5; e.a = Math.atan2(a.x - e.x, a.z - e.z);
  if (e.jt > 0) { e.jt -= dt; const k = Math.min(1, 1 - Math.max(0, e.jt) / 1.05); e.x = e.j[0] + (e.j[2] - e.j[0]) * k; e.z = e.j[1] + (e.j[3] - e.j[1]) * k; e.h = Math.sin(k * Math.PI) * 7; if (e.jt <= 0) { e.h = 0; a.fx({ k: 'slam', x: e.x, z: e.z }); if (fury) for (let i = 0; i < 10; i++) a.bolt(e.x, e.z, i / 10 * 6.283, 7, 9); e.cd = fury && (e.nj = (e.nj || 0) + 1) % 3 ? .25 : 1.3; } return; }
  if (see && d > 5) a.move(e, Math.sin(e.a) * F.sp * a.spd1(e) * dt, Math.cos(e.a) * F.sp * a.spd1(e) * dt, F.r * .6); e.mv = d > 5 ? 1 : 0; if (d < F.range && e.cd < .9 && !(e.bite > 0)) { e.bite = 1.2; a.mark(e.x + Math.sin(e.a) * 2, e.z + Math.cos(e.a) * 2, 2.4, .5, F.dmg * .8, { by: e.id }); } e.bite = Math.max(0, (e.bite || 0) - dt); if (e.cd > 0) return;
  const m = fury && e.nj % 3 ? 1 : (e.n = (e.n || 0) + 1) % 4;
  if (m === 1 || !see) { const t = [a.x + rnd(-.6, .6), a.z + rnd(-.6, .6)]; e.j = [e.x, e.z, ...(a.blocked(...t, F.r * .5) ? [e.x, e.z] : t)]; e.jt = 1.05; e.nj ??= 0; a.mark(e.j[2], e.j[3], 3.5, 1.05, F.dmg, { by: e.id }); }
  else if (m === 2) { for (let i = -3; i < 4; i++) a.bolt(e.x, e.z, e.a + i * .19, 9.5, 10); e.cd = 1; }
  else if (m === 3) { if (a.foes.length < 12) for (let i = 0; i < (fury ? 5 : 3); i++) a.spawn('mite', e.x + rnd(-2, 2), e.z + rnd(-2, 2), { on: true }); e.cd = 1.4; a.fx({ k: 'roar', x: e.x, z: e.z }); }
  else { for (let i = 0; i < 14; i++) a.bolt(e.x, e.z, i / 14 * 6.283 + R(), 6.5, 10); e.cd = 1.2; a.fx({ k: 'slam', x: e.x, z: e.z }); }
}
export function worm(a, e, dt) { // Taladro: te sigue bajo tierra, asoma donde estás y dispara desde arriba
  const F = FOES.worm, fury = e.hp < e.max * .5; e.st ??= 'under'; e.wt = (e.wt ?? 1.6) - dt; e.a = Math.atan2(a.x - e.x, a.z - e.z); e.hid = e.st === 'under' || e.st === 'warn'; e.up = e.st === 'up' ? Math.min(1, (e.up || 0) + dt * 3) : Math.max(0, (e.up || 0) - dt * 2.6);
  if (e.st === 'under') { const l = hyp(a.x - e.x, a.z - e.z); if (l > .6) a.move(e, (a.x - e.x) / l * 8.5 * dt, (a.z - e.z) / l * 8.5 * dt, 1.2); if (R() < dt * 30) a.fx({ k: 'dig', x: e.x, z: e.z }); if (e.wt <= 0) { e.st = 'warn'; e.wt = .95; e.x = e.x + (a.x - e.x) * (l < 6 ? 1 : 0); e.z = e.z + (a.z - e.z) * (l < 6 ? 1 : 0); a.mark(e.x, e.z, 3.3, .95, F.dmg, { by: e.id }); if (fury) for (let i = 0; i < 4; i++) { const g = R() * 6.28, q = rnd(4, 8); a.mark(a.x + Math.sin(g) * q, a.z + Math.cos(g) * q, 2, 1.2, 14); } a.fx({ k: 'alarm' }); } }
  else if (e.st === 'warn') { if (e.wt <= 0) { e.st = 'up'; e.wt = fury ? 4.4 : 5.4; e.cd = .8; a.fx({ k: 'roar', x: e.x, z: e.z }); } }
  else if (e.st === 'up') { if (e.wt <= 0) { e.st = 'down'; e.wt = .6; } else if (e.cd <= 0) { e.n = (e.n || 0) + 1; if (e.n % 3 === 0) { const o = R(); for (let i = 0; i < (fury ? 18 : 12); i++) a.bolt(e.x, e.z, (i + o) / (fury ? 18 : 12) * 6.283, 7, 10); } else for (let i = -2; i < 3; i++) a.bolt(e.x, e.z, e.a + i * .22, 10, 10); e.cd = fury ? .75 : 1; if (e.n % 5 === 0 && a.foes.length < 6) for (let i = 0; i < 3; i++) a.spawn('mite', e.x + rnd(-2.4, 2.4), e.z + rnd(-2.4, 2.4), { on: true }); } }
  else if (e.wt <= 0) { e.st = 'under'; e.wt = fury ? 1.6 : 2.4; }
}
