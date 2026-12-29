// Compañeros: Nadia, Bruno o Irina van contigo a pie, luchan y echan una mano. En la última batalla salen todos.
import { FOES, BOSS, CELL } from './hero.js';
import { STORY, CH } from './story.js';
import { PALK } from './script.js';
const R = Math.random, hyp = Math.hypot, pick = a => a[Math.floor(R() * a.length)];
export const PALS = {
  Nadia: { n: 'Cargas de mina', d: 'Lanza explosivos a los grupos de máquinas.', cd: 11, sp: 5.9 },
  Bruno: { n: 'Primeros auxilios', d: 'Te cura cuando tienes poca salud.', cd: 22, sp: 5.7 },
  Irina: { n: 'Interferencia', d: 'Bloquea unos segundos a la máquina más peligrosa.', cd: 12, sp: 5.8 },
};
const HP = 90;
export const canCome = (a, n) => a.g.s.people.some(p => p.name === n && !p.hero && !p.away);
const met = { Nadia: 'capsula', Bruno: 'azul', Irina: 'hermes' }; // desde cuándo se le conoce
export const known = (a, n) => !!a.h.f[met[n]] && canCome(a, n);
export function choose(a, n) { a.h.pal = n && known(a, n) ? n : null; a.palT = 0; gather(a); return a.h.pal; }
function wanted(a) { // quién debería estar contigo ahora mismo
  const h = a.h, s = a.g.s, M = STORY[s.mission]; if (a.run || !h.f.lander) return []; const L = Object.keys(PALS).filter(n => known(a, n));
  if (h.pal === undefined && s.mission >= CH.cola && !a.d && ('nadia' in h.seen || h.f.vieja) && L.length) { h.pal = L[0]; a.toast(`${L[0]} va contigo. Puedes cambiarlo en Equipo`, 'good'); }
  if (M?.fin && (a.raiding || a.h.st.fin) && !a.d) return L; return h.pal && L.includes(h.pal) ? [h.pal] : [];
}
function near(a, i, r = 1.7) { for (let k = 0; k < 10; k++) { const an = a.ang + Math.PI + (i - .5) * .9 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * .6, x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r; if (!a.blocked(x, z, .4) && a.see(a.x, a.z, x, z)) return [x, z]; } return [a.x, a.z]; }
export function gather(a) { (a.pals || []).forEach((q, i) => { [q.x, q.z] = near(a, i); q.mv = 0; q.spot = null; }); }
export function team(a, dt) {
  if ((a.palT = (a.palT || 0) - dt) <= 0) {
    a.palT = .5; const W = wanted(a), old = a.pals; a.pals = W.map(n => old.find(q => q.who === n) || { who: n, pal: 1, id: n, hp: HP, down: 0, cd: 1 + R(), ab: 3 + R() * 4, a: a.ang, mv: 0, x: 0, z: 0, fresh: 1 }); a.pals.forEach((q, i) => { if (q.fresh) { q.fresh = 0; [q.x, q.z] = near(a, i, 2.4); } });
    const C = a.d || a.raiding || hyp(a.x, a.z) > 17 ? [] : a.chats(); for (const q of a.pals) { const c = C.find(c => c.who === q.who); q.chat = c ? 1 : 0; q.cid = c?.id; q.spot = c ? q.spot || spot(a, q.who) : null; } // en la base, si quiere hablar, te espera quieto
  }
  a.pals.forEach((q, i) => step(a, q, i, dt)); chatter(a, dt);
}
export function spot(a, who) { const o = { Nadia: 2.5, Bruno: .75, Irina: 4 }[who]; for (let i = 0; i < 24; i++) { const n = o + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .3, r = 4.7 + (i > 12 ? 1.6 : 0), x = Math.cos(n) * r, z = Math.sin(n) * r; if (!a.blocked(x, z, .5)) return [x, z]; } return null; }
function step(a, q, i, dt) {
  q.cd -= dt; q.ab -= dt; q.hit = Math.max(0, (q.hit || 0) - dt); if (q.down > 0) { q.mv = 0; if ((q.down -= dt) <= 0) rise(a, q, 45); return; } if (a.combat <= 0) q.hp = Math.min(HP, q.hp + dt * 9);
  const far = hyp(q.x - a.x, q.z - a.z); if (a.driving || far > 26) { [q.x, q.z] = near(a, i); q.mv = 0; return; }
  let foe = null, bd = 13; if (far < 15) for (const e of a.foes) { const d = hyp(e.x - q.x, e.z - q.z); if (e.on && !e.hid && !a.dozing(e) && d < bd && a.see(q.x, q.z, e.x, e.z)) { bd = d; foe = e; } }
  let tx = a.x, tz = a.z, stop = 2.3 + i * .8, side = 0; if (q.spot && !foe) { [tx, tz] = q.spot; stop = .25; } else if (foe && far < 9) { tx = foe.x; tz = foe.z; stop = BOSS[foe.k] ? 8 : 5.5; side = Math.sin(a.g.s.t * 5 + i * 2 + a.id * .01) > 0 ? .7 : -.7; }
  const l = hyp(tx - q.x, tz - q.z) || 1; let x = 0, z = 0; if (l > stop) { x = (tx - q.x) / l; z = (tz - q.z) / l; } else if (foe && l < stop - 2) { x = -(tx - q.x) / l; z = -(tz - q.z) / l; } if (side) { x += -(tz - q.z) / l * side; z += (tx - q.x) / l * side; }
  if (a.d && (x || z) && a.ff && !a.see(q.x, q.z, tx, tz)) { const w = a.follow(a.ff, q.x, q.z); if (w) { const m = hyp(w[0] - q.x, w[1] - q.z) || 1; x = (w[0] - q.x) / m; z = (w[1] - q.z) / m; } }
  for (const o of a.pals) if (o !== q) { const m = hyp(o.x - q.x, o.z - q.z); if (m < 1.3 && m > .01) { x += (q.x - o.x) / m * .6; z += (q.z - o.z) / m * .6; } }
  for (const m of a.marks) if (m.foe && m.dmg && hyp(q.x - m.x, q.z - m.z) < m.r + .4) { const n = hyp(q.x - m.x, q.z - m.z) || 1; x = (q.x - m.x) / n; z = (q.z - m.z) / n; } // sale de los círculos rojos
  const n = hyp(x, z), sp = n > .1 ? (foe ? PALS[q.who].sp * .8 : Math.min(PALS[q.who].sp + Math.max(0, far - 5) * .8, 2.2 + Math.max(0, l - stop) * 3)) : 0, ox = q.x, oz = q.z; if (sp) a.move(q, x / n * sp * dt, z / n * sp * dt, .36); q.mv = sp ? hyp(q.x - ox, q.z - oz) / dt : 0;
  if (sp && q.mv < sp * .2 && far > 5) { if ((q.stk = (q.stk || 0) + dt) > 2.5) { q.stk = 0; [q.x, q.z] = near(a, i); } } else q.stk = 0;
  const an = foe ? Math.atan2(foe.x - q.x, foe.z - q.z) : q.mv > .4 ? Math.atan2(x, z) : q.spot || l < 4 ? Math.atan2(a.x - q.x, a.z - q.z) : q.a; q.a += Math.atan2(Math.sin(an - q.a), Math.cos(an - q.a)) * Math.min(1, dt * 10); q.foe = !!foe;
  if (foe && q.cd <= 0) { q.cd = .55 + R() * .15; const g = Math.atan2(foe.x - q.x, foe.z - q.z); a.shots.push({ id: a.id++, mine: true, pal: 1, x: q.x + Math.sin(g) * .6, z: q.z + Math.cos(g) * .6, vx: Math.sin(g) * 25, vz: Math.cos(g) * 25, l: .7, dmg: 7 + a.h.lvl * .8, c: { Nadia: 0xffc07a, Bruno: 0xc6f08a, Irina: 0xd0b0ff }[q.who], y: FOES[foe.k].fly ? 1.5 : 1, pi: 0, bo: 0, hit: null }); a.fx({ k: 'pshot', x: q.x, z: q.z }); }
  if (q.ab <= 0) ability(a, q, foe);
}
function ability(a, q, foe) {
  const P = PALS[q.who]; if (q.who === 'Bruno') { if (a.p.hp < a.hpMax * .5 && a.combat > 0 && hyp(q.x - a.x, q.z - a.z) < 12) { a.p.hp = Math.min(a.hpMax, a.p.hp + 32); q.ab = P.cd; a.fx({ k: 'heal' }); a.fx({ k: 'care', x: q.x, z: q.z }); talk(a, q.who, 'use'); } return; }
  if (!foe) return; if (q.who === 'Nadia') { const m = a.mark(foe.x, foe.z, 3.1, .95, 0, { c: 0xffa23a, foe: 0, pal: 46 + a.h.lvl * 4 }); q.ab = P.cd; talk(a, q.who, 'use'); return m; }
  let b = null, bs = 0; for (const e of a.foes) if (e.on && !e.hid && !BOSS[e.k] && e.k !== 'nest' && hyp(e.x - q.x, e.z - q.z) < 14 && a.see(q.x, q.z, e.x, e.z) && e.hp > bs) { bs = e.hp; b = e; } if (!b || bs < 30) return; b.stun = b.k === 'brute' ? 3 : 4; b.wind = 0; b.lt = 0; q.ab = P.cd; a.fx({ k: 'jam', x: b.x, z: b.z, a: [q.x, q.z] }); talk(a, q.who, 'use');
}
export function harm(a, q, d) { if (q.down > 0 || d <= 0 || q.hit > 0) return; q.hit = .35; q.hp -= d * { facil: .5, normal: .8, dura: 1 }[a.g.s.diff]; a.fx({ k: 'spark', x: q.x, z: q.z, c: 0xffd0a0 }); if (q.hp > 0) return; q.hp = 0; q.down = 14; a.toast(`${q.who} ha caído. Acércate para levantarle`, 'bad'); talk(a, q.who, 'down', 1); }
export function rise(a, q, hp) { q.down = 0; q.hp = hp; q.cd = .6; a.fx({ k: 'care', x: q.x, z: q.z }); }
export function help(a) { // levantar a quien ha caído
  const q = a.pals.find(q => q.down > 0 && hyp(q.x - a.x, q.z - a.z) < 2.3); return q && { l: `Levantar a ${q.who}`, t: 1, key: 'up' + q.who, do: () => { rise(a, q, 80); a.xp(4); talk(a, q.who, 'up', 1); if (!a.h.f['up' + q.who]) { a.h.f['up' + q.who] = 1; a.like(q.who, 1); } } };
}
export const mates = (a, r = 7) => a.pals.some(q => !q.down && hyp(q.x - a.x, q.z - a.z) < r); // con alguien al lado se trabaja más rápido
// --- lo que dicen por el camino
export function talk(a, who, k, now) { const L = PALK[who]?.[k]; if (!L || !now && (a.sayT || 0) > 0) return; a.sayT = now ? 6 : k === 'use' ? 40 : 22; a.fx({ k: 'say', m: [who, Array.isArray(L) ? pick(L) : L], soft: 1 }); }
function chatter(a, dt) { // un comentario de vez en cuando, y cada uno solo una vez por partida
  a.sayT = Math.max(0, (a.sayT ?? 12) - dt); if (!a.pals.length || a.combat > 0 || a.sayT > 0 || a.pals[0].down > 0 || a.auto || a.h.q.length) return; const q = a.pals[0], h = a.h, L = PALK[q.who];
  if (a.d) { const k = q.who + a.d.key; if (L.in[a.d.key] && !h.f['s' + k] && !a.d.again) { h.f['s' + k] = 1; a.sayT = 30; a.fx({ k: 'say', m: [q.who, L.in[a.d.key]], soft: 1 }); } return; }
  if (hyp(a.x, a.z) < 26 || a.spd < 2) return; const n = h.walk?.[q.who] || 0; if (n >= L.walk.length) return; (h.walk ??= {})[q.who] = n + 1; a.sayT = 48; a.fx({ k: 'say', m: [q.who, L.walk[n]], soft: 1 });
}
