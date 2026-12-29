// Pantallas de la Grieta: menú, arsenal, elección de poderes y resultados.
import { store, check } from './saves.js';
import { WEAPONS } from './hero.js';
import { CURE, FUSE, PERKS, THEME, UPS, choose, fused, reroll, theme } from './rift.js';
import { DIFF } from './sim.js';
const PI = { // iconos de los poderes, 24 x 24
  fuego: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>', rayo: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>', hielo: '<path d="M12 3v18M4 7.500l16 9M20 7.500l-16 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>', multi: '<path d="M12 20V6M6 20L4 8M18 20l2-12M9.500 8.500L12 5l2.500 3.500"/>', perfora: '<path d="M2 12h17M14 7l6 5-6 5M8 5v14"/>', rebote: '<path d="M3 5l7 13 5-9 5 9M20 18l-4-1.500M20 18l1-4.500"/>',
  cadencia: '<path d="M4 6l6 6-6 6M10 6l6 6-6 6M16 6l5 6-5 6"/>', potencia: '<path d="M12 3l3 6 6 1-4.500 4.500L18 21l-6-3-6 3 1.500-6.500L3 10l6-1z"/>', crit: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', vamp: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11zM12 9.500v5M9.500 12h5"/>', vida: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 9v6M9 12h6"/>', escudo: '<circle cx="12" cy="12" r="9"/><path d="M7 8.500A6 6 0 0 1 11 6"/><circle cx="12" cy="13" r="2.500"/>',
  hojas: '<circle cx="12" cy="12" r="2"/><path d="M12 3c4 0 7 2 8 6-3-1-5-2-8-6zM4 17c-2-4-1-7 1.500-10 .5 3 .5 6-1.500 10zM20 17c-2 4-5 5-9 4.500 3-2 5-4 9-4.500z"/>', clon: '<circle cx="8.500" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6.500 6-6.500s6 2.500 6 6.500M14 4.700a3.500 3.500 0 1 1 1.500 6.700M17.500 14c2.500.8 4 3 4 6"/>', estela: '<path d="M21 6c-6 0-7 5-12 5H3M21 12c-5 0-6 4-10 4H6M21 18h-7"/>', boom: '<path d="M12 2l2 6 6-3-3 6 5 3-6 1 1 7-5-5-5 5 1-7-6-1 5-3-3-6 6 3z"/>', venganza: '<circle cx="12" cy="12" r="3"/><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>', cura: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', shard: '<path d="M12 2l6 8-6 12L6 10zM6 10h12M12 2v20"/>',
};
export const PIc = (k, c = '') => `<svg class="i du ${c}" viewBox="0 0 24 24" aria-hidden="true">${PI[k]}</svg>`;
export const GUNS = { pistol: 0, scatter: 5, plasma: 8, arc: 12, rail: 15 }; // récord que abre cada arma
const base = { sh: 0, up: {}, best: 0, runs: 0, w: 'pistol', d: 'normal' };
export const meta = (() => { // progreso de la Grieta: es del jugador, no de una partida
  const m = store.get('grieta') || {}, n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, up = {}; for (const k in UPS) up[k] = Math.min(UPS[k].cost.length, n(m.up?.[k])); return { ...base, sh: n(m.sh), best: n(m.best), runs: n(m.runs), up, w: n(m.best) >= (GUNS[m.w] ?? 99) ? m.w : 'pistol', d: DIFF[m.d] ? m.d : 'normal' };
})();
export const keep = () => store.set('grieta', meta);
export const pending = () => { const s = check(store.get('riftrun')); return s?.hero?.run && s.hero.rift ? s : null; };
export function settle(r) { meta.sh += r.sh; meta.runs++; const rec = r.n > meta.best; meta.best = Math.max(meta.best, r.n); const gun = Object.keys(GUNS).filter(k => GUNS[k] && r.n >= GUNS[k] && meta.best === r.n && rec); keep(); return { rec, gun: gun.length ? gun : null }; }
const chip = (k, n) => { const p = k === 'cura' ? CURE : PERKS[k]; return `<span class="pk" style="--pc:${p.c}">${PIc(k)}${n ? `<b>${n}</b>` : ''}</span>`; };
export const strip = r => Object.entries(r.pk).map(([k, l]) => chip(k, l)).join('');
export const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export function riftMenu(ui) { // ui: { modal, unmodal, go, back }
  const p = pending(), W = WEAPONS[meta.w], next = Object.entries(GUNS).find(([, n]) => n > meta.best), draw = () => riftMenu(ui);
  ui.modal(`<h2>La Grieta</h2><p>Un descenso sin fondo. Limpia cada planta, elige poderes que se combinan y aguanta hasta donde puedas. Partidas de 5 a 10 minutos.</p><div class="facts"><span><b>${meta.best || '—'}</b>mejor planta</span><span><b>${meta.sh}</b>fragmentos</span><span><b>${meta.runs}</b>descensos</span></div>${next && meta.best ? `<p class="sum">Siguiente arma, en la planta ${next[1]}: ${WEAPONS[next[0]].n.toLowerCase()}.</p>` : ''}<div class="stack">${p ? `<button class="pri" data-m="res">Seguir el descenso<small>Planta ${p.hero.rift.n}</small></button>` : ''}<button class="${p ? '' : 'pri'}" data-m="go">Bajar${p ? '<small>Empieza uno nuevo y abandona el otro</small>' : ''}</button><div class="two"><button data-m="gun">Arma<small>${W.n}</small></button><button data-m="dif">Dificultad<small>${DIFF[meta.d].name}</small></button></div><button data-m="ars">Arsenal<small>Mejoras para siempre a cambio de fragmentos</small></button><button data-m="no" class="ghost">Volver</button></div>`, m => {
    if (m === 'no') return ui.back(); if (m === 'res') return ui.go(p); if (m === 'go') return ui.go(null); if (m === 'ars') return arsenal(ui); if (m === 'gun') return guns(ui); if (m === 'dif') { const L = Object.keys(DIFF); meta.d = L[(L.indexOf(meta.d) + 1) % L.length]; keep(); draw(); }
  });
}
function guns(ui) {
  ui.modal(`<h2>Elige arma</h2><div class="stack top">${Object.entries(GUNS).map(([k, n]) => { const W = WEAPONS[k], ok = meta.best >= n; return `<button data-m="${k}" class="${meta.w === k ? 'pri' : ''}" ${ok ? '' : 'disabled'}>${W.n}<small>${ok ? W.d : `Llega a la planta ${n}`}</small></button>`; }).join('')}<button data-m="no" class="ghost">Volver</button></div>`, m => { if (m !== 'no') { meta.w = m; keep(); } riftMenu(ui); });
}
function arsenal(ui) {
  ui.modal(`<h2>Arsenal<small>Tienes ${meta.sh} fragmentos</small></h2><div class="ars">${Object.entries(UPS).map(([k, U]) => { const l = meta.up[k] || 0, c = U.cost[l]; return `<div class="row"><span class="g"><b>${U.n}</b><small>${U.d}</small><span class="pips">${U.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></span>${c ? `<button class="go" data-m="${k}" ${meta.sh >= c ? '' : 'disabled'}>${PIc('shard')}${c}</button>` : '<span class="tick"><svg class="i" viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg></span>'}</div>`; }).join('')}</div><p class="sum">También sirven cuando bajas desde la historia.</p><div class="stack"><button data-m="no" class="pri">Volver</button></div>`, m => {
    if (m === 'no') return riftMenu(ui); const c = UPS[m].cost[meta.up[m] || 0]; if (!c || meta.sh < c) return; meta.sh -= c; meta.up[m] = (meta.up[m] || 0) + 1; keep(); ui.play('done'); arsenal(ui);
  });
}
export function powers(ui, adv, first) { // elegir un poder al limpiar la planta
  const r = adv.run; if (!r?.pick) return ui.unmodal(); const now = fused(r.pk);
  ui.modal(`<h2>${first ? 'Ventaja inicial' : r.n % 5 ? 'Planta ' + r.n + ' limpia' : 'Jefe vencido'}<small>${r.picks > 1 ? `Elige un poder. Te quedan ${r.picks}` : 'Elige un poder'}</small></h2><div class="pw">${r.pick.map(k => { const p = k === 'cura' ? CURE : PERKS[k], l = r.pk[k] || 0, F = l ? null : FUSE.find(f => !now.includes(f) && (f[0] === k && r.pk[f[1]] || f[1] === k && r.pk[f[0]])); return `<button data-m="${k}" style="--pc:${p.c}">${chip(k)}<span><b>${p.n}</b>${k === 'cura' ? '' : `<i class="lvs" aria-label="Nivel ${l + 1}">${[0, 1, 2].map(i => `<u class="${i <= l ? i === l ? 'new' : 'on' : ''}"></u>`).join('')}</i>`}<small>${p.d(l + 1)}</small>${F ? `<em>Fusión: ${F[2]}</em>` : ''}</span></button>`; }).join('')}</div>${r.re > 0 ? `<button class="wide" data-m="re">Ver otros poderes<small>Te ${r.re > 1 ? `quedan ${r.re} cambios` : 'queda 1 cambio'}</small></button>` : ''}`, m => {
    if (m === 're') { reroll(adv); return powers(ui, adv, first); } const q = choose(adv, m); if (!q) return; ui.play('lvl'); if (q.fuse) { ui.play('award'); return ui.modal(`<h2 class="fuse">Fusión: ${q.fuse[2]}</h2><div class="fz">${chip(q.fuse[0])}${chip(q.fuse[1])}</div><p>${q.fuse[3]}</p><button class="pri wide" data-m="ok">Seguir</button>`, () => powers(ui, adv, first), 'mid'); } powers(ui, adv, first); if (!adv.run?.pick) ui.save();
  });
}
export function riftPause(ui, adv) {
  const r = adv.run, F = fused(r.pk), L = Object.entries(r.pk); let sure = false;
  ui.modal(`<h2>Planta ${r.n}<small>${theme(r.n).n}</small></h2><div class="facts"><span><b>${r.kills}</b>máquinas</span><span><b>${r.sh}</b>fragmentos</span><span><b>${clock(r.t)}</b>tiempo</span></div>${L.length ? `<div class="plist">${L.map(([k, l]) => `<div>${chip(k, l)}<span><b>${PERKS[k].n}</b><small>${PERKS[k].d(l)}</small></span></div>`).join('')}${F.map(f => `<div class="fu"><span class="pk" style="--pc:#ffd166">${PIc('potencia')}</span><span><b>${f[2]}</b><small>${f[3]}</small></span></div>`).join('')}</div>` : '<p>Aún no tienes poderes. Limpia la planta para elegir el primero.</p>'}<div class="stack"><button class="pri" data-m="ok">Seguir</button>${r.quick ? '<div class="two"><button data-m="out">Guardar y salir</button><button data-m="end" class="red">Terminar</button></div>' : '<p class="sum">Para volver a la superficie, usa la plataforma del principio de cada planta.</p>'}</div>`, m => {
    if (m === 'ok') return ui.unmodal(); if (m === 'out') { ui.unmodal(); return ui.quit(); } if (m === 'end') { if (!sure) { sure = true; document.querySelector('#modal [data-m="end"]').textContent = 'Toca otra vez'; return; } ui.unmodal(); adv.end(false); }
  });
}
export function riftResult(ui, r, ok, res, I) { // recuento final
  const loot = Object.entries(r.loot).filter(x => x[1] > 0);
  ui.modal(`<h2>${res.rec ? 'Récord: planta ' + r.n : ok ? 'Has vuelto a la superficie' : 'Caíste en la planta ' + r.n}</h2><div class="facts"><span><b>${r.n}</b>planta</span><span><b>${r.kills}</b>máquinas</span><span><b>${r.boss}</b>${r.boss === 1 ? 'jefe' : 'jefes'}</span><span><b>${clock(r.t)}</b>tiempo</span></div>${Object.keys(r.pk).length ? `<div class="pks">${strip(r)}</div>` : ''}<div class="loot"><span class="sh">${PIc('shard')}+${r.sh}</span>${r.quick ? '' : loot.map(([k, v]) => `<span>${I(k)}+${v}</span>`).join('')}</div>${!r.quick && !ok && loot.length ? '<p class="sum">Al caer pierdes la mitad del botín.</p>' : ''}${res.gun ? `<p class="st ok">Arma nueva: ${res.gun.map(k => WEAPONS[k].n.toLowerCase()).join(' y ')}.</p>` : ''}<div class="stack">${r.quick ? '<button class="pri" data-m="again">Otra vez</button><button data-m="menu">Arma y arsenal</button><button data-m="no" class="ghost">Volver al inicio</button>' : '<button class="pri" data-m="no">Seguir</button>'}</div>`, m => ui.done(m));
}
export { THEME, theme };
