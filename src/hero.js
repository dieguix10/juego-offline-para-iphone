// Aventura en persona: movimiento, combate, mazmorras y mejoras. Sin gráficos, para poder probarla sola.
import { TYPES } from './data.js';
import { POIS, ROCKS, LIMIT, w2 } from './terrain.js';
import { canPlant, plant } from './terra.js';
import { CH, STORY, VER } from './story.js';
import { BARKS, BOND, CHATS, SCENES, TAPES, TRUST, speaks } from './script.js';
import { gather, harm, help, mates, spot, team } from './pals.js';
import { guardian, ringStep } from './guardian.js';
import { charge, dropStep, menace, perfect, pulse, push, spill } from './combat.js';
import { mule, surfNear, surfStep } from './surface.js';
import { MODS, WAYS, altar, blast, descend, mod, newRun, onKill, openChest, power, queen, riftHit, riftHurt, riftTick, strike, worm } from './rift.js';
const R = Math.random, rnd = (a, b) => a + R() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(R() * a.length)], hyp = Math.hypot;
export const CELL = 3, DN = 27;
export const SKILLS = {
  suit: { n: 'Blindaje', d: 'Recibes menos daño.' }, tank: { n: 'Tanque de aire', d: '+35 de oxígeno en el traje.' }, gun: { n: 'Puntería', d: '+25 % de daño.' },
  drill: { n: 'Taladro', d: 'Recoges más rápido y llevas +15 en la mochila.' }, boots: { n: 'Propulsores', d: 'Corres más y esquivas más a menudo.' }, eng: { n: 'Ingenio', d: 'Construyes y reparas a mano mucho más rápido.' },
};
export const WEAPONS = {
  pistol: { n: 'Pistola de clavos', d: 'Fiable. No falla nunca.', dmg: 13, cd: .32, sp: 26 },
  plasma: { n: 'Rifle de plasma', d: 'Ráfagas muy rápidas.', dmg: 11, cd: .14, sp: 32, cost: { parts: 25, metal: 30 }, c: 0x6fffb0 },
  arc: { n: 'Cañón de arco', d: 'El rayo salta a dos enemigos más.', dmg: 34, cd: .5, sp: 40, cost: { parts: 45, sci: 30 }, c: 0x9fb4ff, chain: 2 },
  scatter: { n: 'Escopeta de tuercas', d: 'Seis impactos a la vez. Demoledora de cerca.', dmg: 9, cd: .68, sp: 28, n6: 6, sw: .1, l: .42, cost: { parts: 20, metal: 45 }, c: 0xffc070 },
  rail: { n: 'Lanza de riel', d: 'Lenta, pero atraviesa todo lo que pilla en fila.', dmg: 78, cd: .82, sp: 62, l: .4, pierce: 9, cost: { parts: 60, sci: 45 }, c: 0xff7ad0 },
};
export const FOES = {
  drone: { hp: 32, sp: 3.6, r: .5, fly: 1.7, xp: 8, range: 9, dmg: 8, cd: 1.7 }, spider: { hp: 46, sp: 4.1, r: .6, xp: 10, range: 1.3, dmg: 11, cd: 1 },
  wasp: { hp: 16, sp: 6.2, r: .4, fly: 1.2, xp: 6, range: 1.4, dmg: 14, cd: 1, boom: 1 },
  mite: { hp: 11, sp: 5, r: .35, xp: 2, range: 1, dmg: 5, cd: .9 }, lancer: { hp: 40, sp: 2.8, r: .55, fly: 1.9, xp: 14, range: 15, dmg: 20, cd: 2.6 }, nest: { hp: 95, sp: 0, r: .95, xp: 16, range: 0, dmg: 0, cd: 3 },
  mule: { hp: 170, sp: 4.5, r: .95, xp: 30, range: 0, dmg: 0, cd: 9 },
  brute: { hp: 260, sp: 2.4, r: 1.1, xp: 45, range: 2.2, dmg: 24, cd: 1.8 }, boss: { hp: 1500, sp: 2.2, r: 1.9, xp: 200, range: 3.2, dmg: 26, cd: 1.6 }, queen: { hp: 1150, sp: 3, r: 1.8, xp: 160, range: 4, dmg: 24, cd: 1.4 }, worm: { hp: 1300, sp: 0, r: 1.7, xp: 180, range: 0, dmg: 28, cd: 1 },
};
export const BOSS = { boss: 'Guardián de MADRE', queen: 'Reina de cobre', worm: 'Taladro, el gusano' };
const NODES = { scrap: { res: { metal: 8 }, t: .9, l: 'Recoger chatarra' }, ore: { res: { metal: 14 }, t: 2, l: 'Picar mineral' }, ice: { res: { water: 10 }, t: 1.6, l: 'Picar hielo' }, crate: { res: { parts: 4, food: 5 }, t: .8, l: 'Abrir caja' }, crystal: { res: { sci: 7 }, t: 1.4, l: 'Tomar muestra' } };
const DUNG = { azul: { rooms: 5, foes: ['spider', 'spider', 'drone'], n: 1.3 }, hermes: { rooms: 7, foes: ['drone', 'spider', 'drone'], n: 1.8, end: 'brute' }, faro: { rooms: 7, foes: ['drone', 'spider', 'wasp', 'brute'], n: 1.8, end: 'boss' }, roja: { rooms: 6, foes: ['spider', 'spider', 'wasp', 'nest'], n: 2.1, end: 'brute' }, bunker: { rooms: 6, foes: ['drone', 'drone', 'lancer'], n: 2, end: 'brute' }, grieta: {} };
export function carve(n, big = 6, min = 3) { // salas unidas por pasillos; la última, más grande
  for (let go = 0; ; go++) {
    const map = new Uint8Array(DN * DN), rooms = [];
    for (let t = 0; t < 900 && rooms.length < n; t++) { const last = rooms.length === n - 1, w = last ? big : min + Math.floor(R() * 3), h = last ? big : min + Math.floor(R() * 3), x = 1 + Math.floor(R() * (DN - w - 2)), y = 1 + Math.floor(R() * (DN - h - 2)); if (rooms.some(r => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y)) continue; const q = rooms.at(-1); if (q && t < 600 && Math.abs(q.x - x) + Math.abs(q.y - y) > 14) continue; rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) }); }
    if (rooms.length < n && (go < 40 || rooms.length < 2)) continue; for (const r of rooms) for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) map[(r.y + j) * DN + r.x + i] = 1;
    for (let i = 1; i < rooms.length; i++) { let { cx: x, cy: y } = rooms[i - 1]; const { cx, cy } = rooms[i]; while (x !== cx) { map[y * DN + x] ||= 2; x += Math.sign(cx - x); } while (y !== cy) { map[y * DN + x] ||= 2; y += Math.sign(cy - y); } } return { map, rooms };
  }
}

export const newHero = pid => ({ pid, x: 4, z: 6, o2: 100, xp: 0, lvl: 1, pts: 0, sk: {}, w: 'pistol', own: ['pistol'], med: 1, bag: {}, nodes: [], f: {}, st: { scrap: 0, ice: 0, kills: 0, mined: 0 }, rover: null, raid: 0, sv: VER, bond: {}, seen: {}, tapes: [], q: [] });

const h2 = a => a.h.ant > 0 && a.h.ant < 100;
export class Adv {
  constructor(sim) { this.g = sim; sim.spot = () => this.spot(); this.h = sim.s.hero; this.x = this.h.x; this.z = this.h.z; this.ang = 0; this.foes = []; this.shots = []; this.d = null; this.driving = false; this.cd = 0; this.dashCd = 0; this.dashT = 0; this.inv = 0; this.prog = 0; this.act = null; this.id = 1; this.vx = this.vz = 0; this.combat = 0; this.flowT = 0; this.marks = []; this.trail = []; this.clones = []; this.over = false; this.cast = []; this.castT = 0; this.echo = null; for (const [k, v] of [['bond', {}], ['seen', {}], ['tapes', []], ['q', []]]) this.h[k] ??= v; this.restore(); while (this.h.nodes.length < 34) this.node(this.h.nodes.length < 6 ? 'scrap' : this.h.nodes.length < 10 ? 'ice' : 0, this.h.nodes.length < 10); }
  // --- guardar y recuperar lo que está pasando: cueva a medias, ataque en marcha
  pack() {
    const h = this.h, d = this.d, foe = e => ({ k: e.k, x: +e.x.toFixed(1), z: +e.z.toFixed(1), hp: Math.round(e.hp), max: Math.round(e.max), on: e.on, raid: e.raid, sab: e.sab, el: e.el });
    if (this.over) { h.run = h.rift = null; h.foes = []; return; } h.run = d ? { key: d.key, look: d.look, n: d.n, map: d.map.join(''), seen: d.seen.join(''), items: d.items, again: d.again, x: this.x, z: this.z } : null;
    h.foes = this.foes.filter(e => d || e.raid).map(foe);
  }
  restore() {
    const h = this.h, r = h.run; if (h.f.bunker) h.f.dog = 1;
    if (r && DUNG[r.key] && r.map?.length === DN * DN) { const bits = s => Uint8Array.from(s, Number); this.d = { key: r.key, look: r.look, n: r.n, map: bits(r.map), seen: bits(r.seen), items: r.items, again: r.again }; this.x = r.x; this.z = r.z; this.id = 1 + Math.max(0, ...r.items.map(i => i.id)); }
    for (const e of h.foes || []) if (FOES[e.k]) this.foes.push({ id: this.id++, cd: 1, a: 0, ph: 0, ...e });
    if (!this.d || this.d.key !== 'grieta') h.rift = null; else if (!h.rift) { this.d = null; this.foes = []; this.x = 0; this.z = 5; } if (h.rift?.pick) this.fx({ k: 'clear', again: 1 });
    h.run = null; h.foes = []; this.drops = []; if (h.ev && (h.ev.k === 'mule' || h.ev.st === 2)) h.ev = null; this.pals = []; this.rings = []; if (h.f.dog && !h.rift?.quick) this.dog = { x: this.x - 1.5, z: this.z, a: 0, cd: 0, mv: 0 };
    if (this.d?.key === 'faro' && !h.f.madre && !this.foes.some(e => e.k === 'boss')) this.fx({ k: 'madre' });
  }
  get run() { return this.h.rift; }
  get hpMax() { const r = this.run; return r ? 100 + (r.pk.vida || 0) * 25 + (r.up.vida || 0) * 12 : 100; }
  spd1(e) { const q = this.run?.pk.hielo || 0; return (e.slow > 0 ? 1 - [.35, .5, .65][Math.max(0, q - 1)] * (BOSS[e.k] ? .5 : 1) : 1) * (e.el === 'rapido' ? 1.4 : 1); } // frío y élites
  get raiding() { return !this.d && this.foes.some(e => e.raid); }
  get p() { return this.g.s.people.find(p => p.id === this.h.pid); }
  sk(k) { return this.h.sk[k] || 0; }
  get o2max() { return 100 + this.sk('tank') * 35; }
  get bagMax() { return 40 + this.sk('drill') * 15; }
  get bagN() { return Object.values(this.h.bag).reduce((a, b) => a + b, 0); }
  get need() { return 40 + this.h.lvl * 30; }
  get W() { return WEAPONS[this.h.w]; }
  fx(o) { this.g.fx.push(o); }
  toast(m, tone = 'info') { this.fx({ k: 'toast', m, tone }); }
  node(k, near) {
    for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = near ? rnd(k === 'ice' ? 24 : 9, k === 'ice' ? 38 : 24) : rnd(34, 115), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) > LIMIT - 4 || Math.abs(z) > LIMIT - 4 || hyp(x - this.x, z - this.z) < 7 || this.blocked(x, z, 1) || this.h.nodes.some(n => hyp(n.x - x, n.z - z) < 3)) continue; this.h.nodes.push({ id: this.g.id(), k: k || pick(['scrap', 'scrap', 'ore', 'ore', 'ice', 'crate', 'crystal']), x, z }); return; }
  }
  spot() { // un sitio libre a media distancia, para objetos perdidos
    for (let i = 0; i < 80; i++) { const a = R() * 6.28, d = rnd(36, 78), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!this.blocked(x, z, 1.2) && Object.values(POIS).every(p => hyp(p.x - x, p.z - z) > 10)) return [Math.round(x), Math.round(z)]; } return null;
  }
  // --- choques
  solid(x, z) { const d = this.d, i = Math.floor(x / CELL), j = Math.floor(z / CELL); return i < 0 || j < 0 || i >= DN || j >= DN || !d.map[j * DN + i]; }
  blocked(x, z, r) {
    if (this.d) return this.solid(x - r, z - r) || this.solid(x + r, z - r) || this.solid(x - r, z + r) || this.solid(x + r, z + r);
    if (Math.abs(x) > LIMIT || Math.abs(z) > LIMIT || hyp(x - POIS.antena.x, z - POIS.antena.z) < 3.5 + r * .6) return true;
    for (const b of this.g.s.buildings) { const n = TYPES[b.type].size; if (hyp(x - w2(b.x, n), z - w2(b.z, n)) < n * .85 + r * .6) return true; }
    for (const k of ROCKS) if (k.s > 1 && Math.abs(k.x - x) < 6 && hyp(x - k.x, z - k.z) < k.s * .8 + r) return true; return false;
  }
  move(o, dx, dz, r) { // resbala por las paredes; si algo aparece encima, deja salir
    if (this.blocked(o.x, o.z, r)) { o.x += dx; o.z += dz; if (this.d && this.solid(o.x, o.z)) { o.x -= dx; o.z -= dz; } return; }
    if (!this.blocked(o.x + dx, o.z, r)) o.x += dx; else if (!this.d && !this.blocked(o.x, o.z + Math.abs(dx) * .7, r)) o.z += Math.abs(dx) * (dz < 0 ? -.7 : .7);
    if (!this.blocked(o.x, o.z + dz, r)) o.z += dz; else if (!this.d && !this.blocked(o.x + Math.abs(dz) * .7, o.z, r)) o.x += Math.abs(dz) * (dx < 0 ? -.7 : .7);
    if (this.blocked(o.x, o.z, r * .5) && !this.d) { o.x -= dx * .5; o.z -= dz * .5; }
  }
  see(ax, az, bx, bz) { if (!this.d) return true; const n = Math.ceil(hyp(bx - ax, bz - az) / .8); for (let i = 1; i < n; i++) if (this.solid(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
  flow(tx, tz) { const f = new Int16Array(DN * DN).fill(-1), q = [Math.floor(tz / CELL) * DN + Math.floor(tx / CELL)]; f[q[0]] = 0; for (let h = 0; h < q.length; h++) { const c = q[h], i = c % DN, j = (c - i) / DN; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, k = y * DN + x; if (x >= 0 && y >= 0 && x < DN && y < DN && this.d.map[k] && f[k] < 0) { f[k] = f[c] + 1; q.push(k); } } } return f; }
  follow(f, x, z) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL); let best = f[j * DN + i], t = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = f[(j + b) * DN + i + a]; if (v >= 0 && v < best) { best = v; t = [(i + a + .5) * CELL, (j + b + .5) * CELL]; } } return t; }
  // --- enemigos
  spawn(k, x, z, o = {}) { if (this.d && this.blocked(x, z, Math.min(1.2, FOES[k].r * .8))) for (let i = 1; i < 40; i++) { const a = i * 2.4, q = Math.sqrt(i) * .55, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; if (!this.blocked(X, Z, Math.min(1.2, FOES[k].r * .8))) { x = X; z = Z; break; } } // nunca dentro de una pared
    const F = FOES[k], m = (BOSS[k] ? 1.15 : this.run || this.g.s.mission >= CH.azul ? 1.1 : 1) * (this.run ? (.8 + this.run.n * .13 + Math.max(0, this.run.n - 8) ** 2 * .035) * (o.el ? 2.4 : 1) * { facil: .85, normal: 1, dura: 1.2 }[this.g.s.diff] * (BOSS[k] ? 1 : mod(this.run).hp || 1) : 1 + Math.min(1.2, this.g.sol * .025) - (this.g.s.diff === 'facil' ? .25 : 0) + (this.g.s.diff === 'dura' ? .3 : 0)); const e = { id: this.id++, k, x, z, hp: F.hp * m, max: F.hp * m, cd: rnd(.5, 1.5), a: 0, on: false, ph: 0, ...o }; this.foes.push(e); return e; }
  raid(n) { const a = R() * 6.28; this.toast(n > 3 ? `Ataque: ${n} máquinas se acercan` : 'Máquinas hostiles cerca', 'bad'); this.fx({ k: 'alarm' }); for (let i = 0; i < n; i++) { const b = a + rnd(-.5, .5) + (n > 5 && i % 2 ? 2.4 : 0), early = this.g.s.mission < CH.ice; let d = rnd(34, 42); while (d > 26 && this.blocked(Math.cos(b) * d, Math.sin(b) * d, 1)) d -= 1; this.spawn(early ? 'drone' : i % 7 === 6 && this.g.sol > 8 ? 'brute' : pick(this.g.sol > 6 ? ['drone', 'spider', 'wasp'] : ['drone', 'spider']), Math.cos(b) * d, Math.sin(b) * d, { raid: true, on: true, sab: !early && i % 2 === 0 }); } }
  dmgFoe(e, d, c, big) { if (e.hp <= 0) return; if (e.el === 'duro') d *= .65; if (e.k === 'boss' && this.left('rel')) { d = 0; if (!((this.shT ??= 0) > 0)) { this.shT = 5; this.toast(`Tiene un escudo: apaga ${this.left('rel') === 1 ? 'el relé que queda' : 'los relés'}`, 'bad'); } } if (e.open > 0) { d *= 2; big = true; } e.hp -= d; e.on = true; if (d > 3) { charge(this, Math.min(7, d * .11)); push(this, e, Math.min(.34, d * .012)); } if (!(e.hc > 0)) { e.hit = BOSS[e.k] ? .07 : .12; e.hc = BOSS[e.k] ? .4 : 0; } if (R() < .3) e.sab = false; this.fx({ k: 'spark', x: e.x, z: e.z, c, d, big, h: FOES[e.k].r }); if (e.hp > 0) return; const i = this.foes.indexOf(e); if (i < 0) return; this.foes.splice(i, 1); this.h.st.kills++; if (STORY[this.g.s.mission]?.fin && !this.d) this.fell(e); if (e.raid && STORY[this.g.s.mission]?.night) this.h.st.night = (this.h.st.night || 0) + 1; this.fx({ k: 'foeDie', x: e.x, z: e.z, big: !!BOSS[e.k] || e.k === 'brute', small: e.k === 'mite' }); if (!this.auto && (!(this.hk > 0) || BOSS[e.k])) this.hk = .25 + (this.hs =  BOSS[e.k] ? .16 : e.k === 'brute' || e.k === 'mule' ? .09 : .028); if (this.run) { if (!this.run.quick) this.xp(Math.ceil(FOES[e.k].xp / 2)); onKill(this, e); if (BOSS[e.k]) { this.foes.length = 0; this.shots = this.shots.filter(s => s.mine); } return; } this.xp(FOES[e.k].xp); if (e.k === 'mule') this.muled = true; spill(this, e); if (e.k === 'boss') { this.foes.length = 0; this.shots = this.shots.filter(s => s.mine); this.rings = []; if (!this.h.f.madre) { this.fallen = { x: e.x, z: e.z, a: e.a }; this.h.q.push('!cae'); } this.fx({ k: 'madre' }); } }
  hurt(d, why = 'bad') { const p = this.p, r = this.run; if (!p || this.inv > 0 || d <= 0 || this.over || r && riftHurt(this)) return; const dm = { facil: .6, normal: 1, dura: 1.35 }[this.g.s.diff] * (r ? .85 + r.n * .07 + Math.max(0, r.n - 10) * .06 : 1) * (mod(r).inn || 1); p.hp -= d * dm / (1 + this.sk('suit') * .3) * (this.auto ? .5 : 1); this.fx({ k: 'ouch', why }); if (p.hp <= 0) { if (r) this.fall(); else this.faint(); } else if (r) riftHit(this); }
  fall() { // caer en la Grieta: segunda oportunidad o fin del descenso
    const p = this.p, r = this.run; if (r.life > 0) { r.life--; p.hp = this.hpMax * .5; this.inv = 2.5; blast(this, this.x, this.z, 6, 120, 0x6dffa8); this.fx({ k: 'heal' }); this.toast('Segunda oportunidad: sigues en pie', 'good'); return; }
    if (r.quick) { p.hp = 1; this.end(false); return; } this.end(false); this.faint(); }
  begin(up, quick, day) { this.h.x = this.x; this.h.z = this.z; const r = this.h.rift = newRun(up, quick); if (day) { r.day = day.k; r.mod = day.mod; for (const k of day.pk) r.pk[k] = 1; if (day.mod === 'sangre') this.h.med = 0; this.toast(`Reto: ${MODS[day.mod].n}. ${MODS[day.mod].d}`); } this.p.hp = this.hpMax; this.h.o2 = this.o2max; descend(this); if (up?.inicio) { this.run.picks = 1; this.run.pick = ['fuego', 'rayo', 'hielo', 'multi', 'hojas', 'clon'].sort(() => R() - .5).slice(0, 3); this.fx({ k: 'clear', first: 1 }); } }
  end(ok) { // recuento: entero si sales por tu pie, la mitad del botín si caes
    const r = this.run; if (!r || this.over) return; if (!ok) for (const k in r.loot) r.loot[k] = Math.floor(r.loot[k] / 2); if (!r.quick) this.g.give(r.loot); this.p.hp = Math.min(100, this.p.hp); this.marks = []; this.trail = []; this.clones = []; this.fx({ k: 'riftEnd', r, ok }); if (r.quick) { this.over = true; this.foes = []; this.shots = []; } else this.h.rift = null; }
  faint() { const p = this.p; p.hp = 45; this.h.o2 = this.o2max; for (const k in this.h.bag) this.h.bag[k] = Math.floor(this.h.bag[k] / 2); this.d = null; this.marks = []; this.driving = false; this.foes = this.foes.filter(e => e.raid); this.shots = []; this.x = 0; this.z = 3.6; this.inv = 3; this.prog = 0; this.rings = []; for (const q of this.pals) { q.down = 0; q.hp = 60; } gather(this); this.h.q = this.h.q.filter(q => q !== '!llega'); this.fx({ k: 'faint' }); this.toast('Te desmayaste. Has perdido media mochila', 'bad'); }
  xp(n) { const h = this.h; h.xp += n; while (h.xp >= this.need) { h.xp -= this.need; h.lvl++; h.pts++; this.p.hp = Math.max(this.p.hp, Math.min(100, this.p.hp + 40)); this.fx({ k: 'lvl' }); this.toast(`Nivel ${h.lvl}. Tienes un punto de mejora`, 'good'); } }
  upgrade(k) { if (!this.h.pts || this.sk(k) >= 5) return false; this.h.pts--; this.h.sk[k] = this.sk(k) + 1; return true; }
  buy(k) { const W = WEAPONS[k]; if (this.h.own.includes(k)) { this.h.w = k; return true; } if (!this.g.afford(W.cost)) return false; for (const r in W.cost) this.g.s.res[r] -= W.cost[r]; this.h.own.push(k); this.h.w = k; return true; }
  medkit() { const p = this.p; if (this.h.med < 1 || p.hp > this.hpMax - 5) return false; this.h.med--; p.hp = Math.min(this.hpMax, p.hp + (this.trust('Bruno') ? 95 : 55)); this.fx({ k: 'heal' }); return true; }
  craft() { if (this.g.s.res.parts < 4 || this.h.med >= 5) return false; this.g.s.res.parts -= 4; this.h.med++; return true; }
  gain(o, send) { // devuelve lo que no cabe en la mochila; con send, un dron lo lleva a la base
    const t = [], left = {}, s = this.g.s; for (const k in o) { const n = Math.max(0, Math.min(o[k], Math.floor(this.bagMax - this.bagN))); if (n > 0) { this.h.bag[k] = (this.h.bag[k] || 0) + n; t.push([k, n]); } if (o[k] > n) left[k] = o[k] - n; }
    if (t.length) this.fx({ k: 'gain', t }); if (!Object.keys(left).length) return null;
    if (send) for (const k in left) s.res[k] = k === 'sci' ? s.res[k] + left[k] : Math.max(s.res[k], Math.min(this.g.cap, s.res[k] + left[k])); return left;
  }
  take(b, dog) { // recoger un recurso del suelo; si no cabe todo, el resto se queda ahí
    const h = this.h, s = this.g.s, k = this.trust('Nadia') ? 1.25 : 1, left = this.gain(b.left || Object.fromEntries(Object.entries(NODES[b.k].res).map(([r, n]) => [r, Math.round(n * k)]))); if (left) { b.left = left; if (!dog) this.toast('Mochila llena: el resto se queda aquí'); return; }
    h.nodes.splice(h.nodes.indexOf(b), 1); if (b.k === 'scrap' || b.k === 'ore') h.st.scrap++; if (b.k === 'ice') h.st.ice++; h.st.mined++; if (!dog) this.xp(5); this.fx({ k: 'mined', x: b.x, z: b.z, c: b.k });
    const near = s.mission < CH.noche; this.node(near ? pick(['scrap', 'ice']) : 0, near);
  }
  // --- mazmorras
  enter(key) { // cada lugar tiene su reto: generadores, tarjeta, relés o la espiral. Al volver solo queda botín
    if (key === 'grieta') return this.begin({}); const D = DUNG[key], { map, rooms } = carve(D.rooms), h = this.h, again = !!h.f[key], c = r => [(r.cx + .5) * CELL, (r.cy + .5) * CELL], items = [], add = (k, x, z, o) => items.push({ id: this.id++, k, x, z, ...o }), A = c(rooms[0]), Z = c(rooms.at(-1)), special = {}; h.x = this.x; h.z = this.z;
    this.d = { key, map, rooms, items, again, seen: new Uint8Array(DN * DN) }; this.foes = []; this.shots = []; this.driving = false; this.echo = null; [this.x, this.z] = A; add('exit', A[0], A[1] - 2.2); this.rings = []; gather(this);
    if (!again) { for (const [k, L] of Object.entries({ hermes: { gen: [2, 4] }, bunker: { key: [3] }, faro: { rel: [1, 3, 5] } }[key] || {})) for (const i of L) { special[i] = 1; add(k, ...c(rooms[i])); } if (key === 'roja') [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], n) => add('rune', Z[0] + a * 4.4, Z[1] + 1.4 + b * 4, { n })); }
    const spot = (r, clear) => { let x, z, t = 0; do { x = (r.x + .5 + R() * (r.w - 1)) * CELL; z = (r.y + .5 + R() * (r.h - 1)) * CELL; } while (t++ < 30 && (clear && hyp(x - c(r)[0], z - c(r)[1]) < 2.6 || items.some(i => hyp(i.x - x, i.z - z) < 1.8))); return [x, z]; };
    rooms.slice(1).forEach((r, i) => { const last = i === rooms.length - 2, sp = special[i + 1]; if (!last || !D.end) for (let n = Math.round(D.n + R() + i * .25); n--;) this.spawn(pick(D.foes), ...spot(r)); if (last && !again && key === 'roja') return; add(i % 2 ? 'chest' : 'air', ...spot(r, sp || last)); if (!last && R() < .6) add('chest', ...spot(r, sp)); });
    TAPES.map((t, n) => n).filter(n => TAPES[n].in === key && !h.tapes.includes(n)).forEach((n, i) => add('tape', ...spot(rooms[1 + i * 2 % (rooms.length - 2)], 1), { n }));
    if (D.end && (again || key !== 'hermes')) this.spawn(D.end, ...Z); add(again ? 'chest' : 'goal', Z[0], Z[1] + 2); add('exit', Z[0] - 3.2, Z[1] + 2, { hid: !again }); this.fx({ k: 'enter' }); if (!again) this.h.q.unshift('!llega');
  }
  dozing(e) { return e.k === 'boss' && this.left('rel') > 0; } // el guardián del Faro no despierta hasta que apagas los relés
  left(k) { return this.d ? this.d.items.reduce((a, i) => a + (i.k === k && !i.used ? 1 : 0), 0) : 0; }
  bark(k) { const b = BARKS[k]; if (b && speaks(this.g.s, b[0])) this.fx({ k: 'say', m: b }); }
  leave() { const P = POIS[this.d.key]; this.end(true); this.marks = []; this.d = null; this.foes = []; this.shots = []; this.x = P.x + (P.x > 0 ? -5 : 5); this.z = P.z + 3; this.inv = 2; this.rings = []; gather(this); this.fx({ k: 'leave' }); }
  finish(key) { // al fondo de cada lugar: quién se une, qué te llevas y qué se cuenta
    const g = this.g, h = this.h; h.f[key] = 1; this.xp(60); for (const q of this.pals) this.like(q.who, 1); const join = { azul: ['Bruno', 'bot'], hermes: ['Irina', 'cie'] }[key]; if (join) g.person(join[1]).name = join[0];
    if (key === 'roja') g.give({ sci: 45 }); if (key === 'bunker') { g.give({ metal: 60, parts: 25, food: 25 }); h.f.dog = 1; this.dog ||= { x: this.x + 2, z: this.z, a: 0, cd: 0, mv: 0 }; }
    if (this.d) for (const i of this.d.items) i.hid = false; const id = { azul: 'bruno', hermes: 'irina', roja: 'espiral', bunker: 'tuerca' }[key]; this.castT = 0; this.cast = this.casting(); if (id) this.talk(id);
  }
  // --- conversaciones y confianza
  talk(id) { if (!this.h.q.includes(id)) this.h.q.push(id); this.fx({ k: 'talk', id }); } // queda apuntada: si la app se cierra a medias, vuelve a sonar
  trust(n) { return (this.h.bond?.[n] || 0) >= TRUST; }
  like(n, k) { const b = this.h.bond, o = b[n] || 0; if (n !== 'ARES' && !this.g.s.people.some(p => p.name === n)) return; b[n] = Math.min(TRUST, o + k); if (b[n] > o) this.fx({ k: 'bond', n, full: b[n] >= TRUST }); }
  answer(id, i) { // lo que contestas cuenta: a alguien le gusta, cambia una marca o decide el destino de MADRE
    const h = this.h, o = SCENES[id].L.find(x => x.q)?.q[i]; if (!o || h.seen[id] >= 0) return; h.seen[id] = i; for (const n in o.b) this.like(n, o.b[n]); if (o.f) h.f[o.f[0]] = o.f[1]; if (o.j) this.judge(o.j);
  }
  told(id) { const h = this.h; if (id === '!llega' && this.d) this.bark(this.d.key + 'In'); if (/^\w/.test(id)) h.seen[id] ??= -1; h.q = h.q.filter(q => q !== id); this.castT = 0; this.cast = this.casting(); }
  judge(k) { // despiertan dos de Hermes en los dos casos; lo demás depende de la decisión
    const g = this.g, h = this.h; if (h.f.madre) return; h.f.madre = k; this.finish('faro'); g.person('med'); g.person('ing'); if (k === 'ally') { if (!g.has('robots')) g.s.techs.push('robots'); g.give({ sci: 70 }); } else g.give({ parts: 45, sci: 25 });
  }
  tape(n) { const h = this.h; if (h.tapes.includes(n)) return; h.tapes.push(n); this.xp(12); this.g.give({ sci: 8 }); const all = h.tapes.length === TAPES.length; if (all) { h.pts += 3; this.toast('Las doce grabaciones: tres puntos de mejora', 'good'); } this.fx({ k: 'tape', n, all }); }
  chats() { // una charla pendiente por persona
    const s = this.g.s, h = this.h, L = []; if (this.run || !h.f.lander) return L; for (const [id, who, from] of CHATS) if (s.mission >= CH[from] && !(id in h.seen) && !L.some(c => c.who === who) && (who === 'ARES' ? h.f.cola : s.people.some(p => p.name === who && !p.away && !p.hero))) L.push({ id, who }); return L;
  }
  casting() { // personajes de la historia que se ven ahora mismo y dónde están
    const h = this.h, d = this.d, L = []; if (this.run) return L;
    const add = c => { if (!this.pals.some(q => q.who === c.who)) L.push(c); }, out = () => { L.push(...this.pals); return L; };
    if (d) { const g = d.items.find(i => i.k === 'goal'); if (g && d.key === 'azul' && !d.again) add({ who: 'Bruno', x: g.x + .2, z: g.z - .4 }); if (g?.used && d.key === 'hermes') add({ who: 'Irina', x: g.x, z: g.z - 1.5 }); return out(); }
    if (this.g.s.mission >= CH.capsula && !(h.f.vieja && h.f.capsula) && !('nadia' in h.seen)) L.push({ who: 'Nadia', x: POIS.capsula.x + 1.7, z: POIS.capsula.z + 2.6 });
    for (const c of this.chats()) if (c.who !== 'ARES') { const p = spot(this, c.who); if (p) add({ who: c.who, cid: c.id, x: p[0], z: p[1], chat: 1 }); }
    return out();
  }
  nightfall() { // cae la primera noche: el reloj salta, vuelves a la nave y llegan las máquinas
    const h = this.h; if (h.f.noche) return; h.f.noche = 1; this.g.skipTo(20.8); this.driving = false; this.x = 1.6; this.z = 5.2; this.ang = Math.PI; this.vx = this.vz = 0; h.o2 = this.o2max; this.p.hp = Math.max(this.p.hp, 80); this.foes = []; this.shots = []; this.raid(3); const a = Math.atan2(this.foes[0].z, this.foes[0].x), c = Math.cos(a), s = Math.sin(a); this.foes.forEach((e, i) => { e.x = c * (36 + i % 2 * 3) - s * (i - 1) * 2.3; e.z = s * (36 + i % 2 * 3) + c * (i - 1) * 2.3; }); // en formación, para que se vean llegar
  }
  home() { this.x = 2.2; this.z = 5.4; this.ang = 0; this.driving = false; this.vx = this.vz = 0; this.foes = this.foes.filter(e => e.raid); this.shots = []; this.h.o2 = this.o2max; gather(this); }
  // --- la espiral: repite el orden en que se encienden los pilares
  listen(r) { const seq = []; while (seq.length < 3 + r) { const n = Math.floor(R() * 4); if (n !== seq.at(-1)) seq.push(n); } this.echo = { r, seq, i: -1, t: .7, step: 0, play: false, lit: -1 }; }
  echoStep(dt) {
    const e = this.echo; if (!e) return; if (this.d?.key !== 'roja') { this.echo = null; return; } if ((e.t -= dt) > 0) return; e.lit = -1; if (e.play) return;
    if (++e.i >= e.seq.length) { e.play = true; this.toast('Ahora tú: toca los pilares en el mismo orden'); return; } this.ringRune(e.seq[e.i], .78);
  }
  ringRune(n, t) { const e = this.echo, i = this.d.items.find(i => i.k === 'rune' && i.n === n); e.lit = n; e.t = t; this.fx({ k: 'rune', n, x: i.x, z: i.z }); }
  touch(n) {
    const e = this.echo; if (!e?.play) return; if (n !== e.seq[e.step]) { this.inv = 0; this.hurt(7); this.fx({ k: 'wrong' }); this.toast('Ese no era. Escucha otra vez', 'bad'); this.listen(e.r); this.echo.t = 1.3; return; }
    this.ringRune(n, .5); if (++e.step < e.seq.length) return; if (e.r < 1) { this.toast('Bien. Una vez más', 'good'); this.listen(e.r + 1); this.echo.t = 1.4; return; } this.echo = null; for (const i of this.d.items) if (i.k === 'goal' || i.k === 'rune') i.used = true; this.finish('roja');
  }
  // --- qué se puede hacer aquí
  near() {
    const h = this.h, at = (o, r) => hyp(o.x - this.x, o.z - this.z) < r, s = this.g.s;
    if (this.driving) return { l: 'Bajar del rover', t: .01, key: 'out', do: () => { this.driving = false; h.rover = { x: this.x, z: this.z, a: this.ang }; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!this.blocked(h.rover.x + a, h.rover.z + b, .4)) { this.x += a; this.z += b; break; } } };
    const up = help(this); if (up) return up; if (this.run) return this.nearRift(at); if (this.d) return this.nearIn(at); const sv = surfNear(this, at); if (sv) return sv;
    if (!h.f.lander && at({ x: 0, z: 0 }, 4)) { const m = s.res.metal + (h.bag.metal || 0); return m >= 15 ? { l: 'Reparar la nave', t: 2.5, key: 'lander', do: () => { h.f.lander = 1; s.res.metal -= 15; const b = s.buildings.find(b => b.type === 'lander'); b.hp = 100; s.energy = 35; this.fx({ k: 'done', b }); this.xp(15); } } : { l: `Falta metal: ${Math.floor(m)}/15`, t: 0, key: 'no', off: true }; }
    if (at({ x: 0, z: 0 }, 4.2) && !this.raiding) { if (s.mission === CH.confesion && !h.f.confesion) return { l: 'Hablar con ARES', t: .3, key: 'ares', do: () => { h.f.confesion = 1; this.talk('confesion'); } }; }
    const who = !this.raiding && this.cast.find(c => c.chat && at(c, 2.3)); if (who) return { l: `Hablar con ${who.who}`, t: .3, key: 'chat' + who.cid, do: () => this.talk(who.cid) };
    if (at({ x: 0, z: 0 }, 3.6) && !this.raiding && !this.bagN) { const c = this.chats().find(c => c.who === 'ARES'); if (c) return { l: 'Hablar con ARES', t: .3, key: 'chat' + c.id, do: () => this.talk(c.id) }; }
    const tp = TAPES.findIndex((t, n) => t.x != null && !h.tapes.includes(n) && at(t, 2.4)); if (tp >= 0) return { l: 'Escuchar grabación', t: .6, key: 'tape' + tp, do: () => this.tape(tp) };
    if (STORY[s.mission]?.w === 'ship') { const b = s.buildings.find(b => b.type === 'ship' && b.prog >= 1); if (b && at({ x: w2(b.x, 2), z: w2(b.z, 2) }, 4.6)) return { l: 'Despegar', t: 1.2, key: 'ship', do: () => this.fx({ k: 'launch' }) }; }
    const P = Object.entries(POIS).find(([k, p]) => at(p, 5.5)); if (P) { const [k, p] = P; if (k === 'capsula') { if (!h.f.capsula) return s.mission < CH.capsula ? null : this.foes.some(e => hyp(e.x - p.x, e.z - p.z) < 16) ? { l: 'Elimina las máquinas', t: 0, key: 'no', off: true } : { l: 'Rescatar', t: 2.5, key: 'cap', do: () => { h.f.capsula = 1; const q = this.g.person('geo'); q.name = 'Nadia'; s.nextPod = s.t + 30; s.nextEvent = s.t + 20; this.xp(30); this.talk('nadia'); } }; } else if (k === 'cola') { if (!h.f.cola && s.mission >= CH.cola) return this.foes.some(e => hyp(e.x - p.x, e.z - p.z) < 16) ? { l: 'Elimina las máquinas', t: 0, key: 'no', off: true } : { l: 'Abrir la caja negra', t: 1.8, key: 'cola', do: () => { h.f.cola = 1; this.xp(25); this.talk('caja'); } }; } else if (k === 'antena') { if (s.mission === CH.antena && !h.ant) return { l: 'Girar la antena', t: 1.6, key: 'ant', do: () => this.dish() }; } else { const lock = { azul: CH.azul, hermes: CH.rover, faro: CH.faro, roja: CH.roja, bunker: CH.rover, grieta: CH.green }[k]; if (this.raiding) return { l: 'La base está bajo ataque', t: 0, key: 'no', off: true }; return s.mission < lock && !h.f[k] ? { l: k === 'faro' ? 'Sellado: falta descifrar la señal' : 'Cerrado por ahora', t: 0, key: 'no', off: true } : { l: `Entrar: ${p.n}`, t: .7, key: 'poi' + k, do: () => k === 'grieta' ? this.fx({ k: 'riftAsk' }) : this.enter(k) }; } }
    const lost = s.asks?.find(a => a.x != null && !a.done && at(a, 2.4)); if (lost) return { l: 'Recoger', t: .7, key: 'ask', do: () => { lost.done = 1; this.xp(12); this.fx({ k: 'heal' }); } };
    if (h.rover && at(h.rover, 3)) return { l: 'Conducir', t: .3, key: 'rov', do: () => { this.driving = true; this.x = h.rover.x; this.z = h.rover.z; } };
    let b = null, bd = 2.3; for (const n of h.nodes) { const d = hyp(n.x - this.x, n.z - this.z); if (d < bd) { bd = d; b = n; } } if (!b) return !this.raiding && !this.blocked(this.x, this.z, 1) && canPlant(this.g, this.x, this.z) ? { l: `Plantar (${Math.floor(s.terra.seeds)})`, t: .9, key: 'plant' + s.terra.trees.length, soil: 1, do: () => { if (plant(this.g, this.x + Math.sin(this.ang) * .9, this.z + Math.cos(this.ang) * .9) || plant(this.g, this.x, this.z)) { this.xp(4); this.fx({ k: 'planted', x: this.x, z: this.z }); } } } : null; const N = NODES[b.k];
    if (this.bagN >= this.bagMax) return { l: 'Mochila llena: vuelve a la nave', t: 0, key: 'full', off: true };
    return { l: N.l, t: N.t / (1 + this.sk('drill') * .35), key: 'n' + b.id, mine: b, do: () => this.take(b) };
  }
  nearIn(at) { // dentro de los lugares de la historia
    const h = this.h, d = this.d, off = l => ({ l, t: 0, key: 'no', off: true });
    const far = i => hyp(i.x - this.x, i.z - this.z); for (const i of d.items.filter(i => !i.used && !i.hid && at(i, 2.3)).sort((p, q) => far(p) - far(q))) { // lo que tengas más cerca
      const key = 'i' + i.id, use = (l, t, f) => ({ l, t, key, do: () => { i.used = true; f(); } });
      if (i.k === 'goal') {
        if (d.key === 'faro') continue; if (this.foes.some(e => e.k === 'brute' || e.k === 'boss')) return off('Vence al guardián'); const n = this.left('gen'); if (n) return off(`Sin corriente: ${n === 1 ? 'falta un generador' : 'faltan dos generadores'}`); if (this.left('key')) return off('Falta la tarjeta');
        if (d.key === 'roja') return this.echo ? off(this.echo.play ? 'Repite el orden' : 'Escucha…') : { l: 'Escuchar la espiral', t: .6, key, do: () => this.listen(0) };
        return use({ azul: 'Hablar con Bruno', hermes: 'Abrir la cápsula', bunker: 'Abrir la cámara' }[d.key], d.key === 'azul' ? .4 : 1.5, () => this.finish(d.key));
      }
      if (i.k === 'rune') { if (!this.echo?.play) continue; return { l: 'Tocar', t: .1, key, do: () => this.touch(i.n) }; }
      if (i.k === 'exit') return { l: 'Salir', t: .5, key: 'exit', do: () => this.leave() };
      if (i.k === 'gen') return use('Encender generador', 2, () => { const n = this.left('gen'); this.fx({ k: 'gen', x: i.x, z: i.z }); this.bark(n ? 'gen1' : 'gen2'); this.ambush(i, ['spider', 'drone']); if (!n) { const g = d.items.find(i => i.k === 'goal'); this.spawn('brute', g.x, g.z - 3); } });
      if (i.k === 'rel') return use('Apagar relé', 1.6, () => { this.fx({ k: 'gen', x: i.x, z: i.z }); this.bark('rel' + (3 - this.left('rel'))); this.ambush(i, ['wasp', 'drone']); });
      if (i.k === 'key') return use('Coger la tarjeta', .7, () => { this.fx({ k: 'gen', x: i.x, z: i.z }); this.bark('key'); this.ambush(i, ['lancer', 'drone']); });
      if (i.k === 'tape') return use('Escuchar grabación', .6, () => this.tape(i.n));
      if (i.k === 'air') return use('Usar bombona', .5, () => { h.o2 = this.o2max; this.fx({ k: 'heal' }); });
      return use('Abrir', .8, () => { if (this.gain(pick([{ parts: 5, metal: 6 }, { metal: 14 }, { sci: 9 }, { food: 8, water: 6 }]), true)) this.toast('Mochila llena: un dron lleva el resto a la base'); if (R() < .3 && h.med < 5) { h.med++; this.toast('Has encontrado un botiquín', 'good'); } this.xp(6); });
    }
    return null;
  }
  ambush(i, L) { L.forEach((k, n) => { const a = R() * 6.28 + n * 3; this.spawn(k, i.x + Math.cos(a) * 4, i.z + Math.sin(a) * 4, { on: true, cd: 1.6 }); }); }
  nearRift(at) {
    const r = this.run, i = this.d.items.find(i => !i.used && i.k !== 'vent' && at(i, i.k === 'chest' ? 2 : 2.5)); if (!i) return null;
    if (i.k === 'down' && r.open && !r.pick && i.way && !i.said) { i.said = 1; this.toast(`${WAYS[i.way].n}: ${WAYS[i.way].d}`); }
    if (i.k === 'down') return r.open ? r.pick ? null : { l: i.way ? `Bajar: ${WAYS[i.way].n}` : `Bajar a la planta ${r.n + 1}`, t: .45, key: 'down' + i.id, do: () => descend(this, i.way) } : { l: `Quedan ${this.foes.length}`, t: 0, key: 'no', off: true };
    if (i.k === 'altar') return r.pick ? null : this.p.hp > this.hpMax * .3 + 5 ? { l: `Dar ${Math.round(this.hpMax * .3)} de salud`, t: 1, key: 'altar', do: () => { if (altar(this)) i.used = true; } } : { l: 'Poca salud', t: 0, key: 'no', off: true };
    if (i.k === 'exit') return { l: 'Salir con el botín', t: 1, key: 'exit', do: () => this.leave() }; return { l: 'Abrir', t: .5, key: 'i' + i.id, do: () => { i.used = true; openChest(this); } };
  }
  target() { // a dónde apunta la brújula
    if (this.run) { const far = e => { const l = hyp(e.x - this.x, e.z - this.z), w = this.ff?.[Math.floor(e.z / CELL) * DN + Math.floor(e.x / CELL)]; return w > 2 ? Math.max(l, w * CELL) : l; }; let b = this.foes.find(e => e.id === this.tg), bd = b ? far(b) - 7 : 1e9; for (const e of this.foes) { const d = far(e); if (d < bd) { bd = d; b = e; } } // cuenta los pasillos, no la línea recta
      this.tg = b?.id; return b || this.d.items.filter(i => i.k === 'down').sort((p, q) => hyp(p.x - this.x, p.z - this.z) - hyp(q.x - this.x, q.z - this.z))[0]; }
    if (this.d) { const D = this.d, far = i => (this.ff?.[Math.floor(i.z / CELL) * DN + Math.floor(i.x / CELL)] ?? 0) * CELL + hyp(i.x - this.x, i.z - this.z) * .01, q = D.items.filter(i => !i.used && (i.k === 'gen' || i.k === 'key' || i.k === 'rel')).sort((a, b) => far(a) - far(b))[0]; if (q) return q; if (this.echo) { const e = this.echo; return D.items.find(i => i.k === 'goal'); }
      const G = !D.again && D.items.find(i => i.k === 'goal' && !i.used); if (G) return this.foes.find(e => e.k === 'brute' || e.k === 'boss') || G; return D.items.filter(i => i.k === 'exit' && !i.hid).at(-1); } const M = STORY[this.g.s.mission], w = M?.w; if (M?.raid) return this.foes[0]; if (!w) return null; if (w === 'lander') return { x: 0, z: 0 }; if (w === 'site' || w === 'ship') { const b = this.g.s.buildings.find(b => w === 'ship' ? b.type === 'ship' : b.prog < 1); return b ? { x: w2(b.x, TYPES[b.type].size), z: w2(b.z, TYPES[b.type].size) } : null; }
    if (w === 'antena' && h2(this) && this.foes.length) return this.foes.reduce((b, e) => hyp(e.x - this.x, e.z - this.z) < hyp(b.x - this.x, b.z - this.z) ? e : b);
    if (w.startsWith('node:')) { let b = null, bd = 1e9; for (const n of this.h.nodes) if (NODES[n.k].res[w.slice(5)]) { const d = hyp(n.x - this.x, n.z - this.z); if (d < bd) { bd = d; b = n; } } return b; } return POIS[w];
  }
  // --- la antena de Hermes: gira despacio mientras la defiendes
  dish() { const h = this.h; h.ant = 1; h.antw = 0; this.xp(10); this.bark('ant1'); this.fx({ k: 'gen', x: POIS.antena.x, z: POIS.antena.z }); }
  dishStep(dt) {
    const h = this.h, s = this.g.s, P = POIS.antena; if (s.mission !== CH.antena || !h.ant || h.ant >= 100) return; const at = hyp(this.x - P.x, this.z - P.z) < 15; this.dishOn = at; if (!at) return; h.ant = Math.min(100, h.ant + dt * 100 / 52);
    const W = [[3, ['drone', 'drone']], [28, ['spider', 'wasp', 'spider']], [52, ['drone', 'lancer', 'wasp']], [72, ['spider', 'brute', 'drone']]], w = W[h.antw || 0]; if (w && h.ant >= w[0]) { h.antw = (h.antw || 0) + 1; const a = R() * 6.28; w[1].forEach((k, i) => { let r = 23; const b = a + (i - 1) * .35; while (r > 12 && this.blocked(P.x + Math.cos(b) * r, P.z + Math.sin(b) * r, 1)) r--; this.spawn(k, P.x + Math.cos(b) * r, P.z + Math.sin(b) * r, { on: true, cd: 1.5 }); }); this.fx({ k: 'alarm' }); if (h.antw === 3) this.bark('ant2'); if (h.antw === 4) this.bark('ant3'); }
    if (h.ant >= 100) { this.fx({ k: 'pulse', x: P.x, z: P.z }); this.foes = this.foes.filter(e => e.raid); this.shots = []; this.combat = 0; this.xp(40); h.q.push('!antena'); this.talk('tierra'); }
  }
  update(dt, inp) { // en pasos cortos, para que nada atraviese a nada aunque el móvil vaya lento
    this.ts = 1; this.hk = Math.max(0, (this.hk || 0) - dt); if (this.hs > 0) { this.hs -= dt; this.ts = .07; } else if (this.sl > 0) { this.sl -= dt; this.ts = .42; } dt *= this.ts * (mod(this.run).dt || 1); if (inp.pulse) pulse(this); const n = Math.max(1, Math.ceil(dt / .034)); for (let i = 0; i < n; i++) this.tick(dt / n, i ? { ...inp, dash: 0 } : inp);
  }
  tick(dt, inp) {
    if (this.over || !this.p) return; this.auto = !!inp.auto; if (inp.auto) inp = { ...inp, ...this.pilot() };
    const h = this.h, s = this.g.s, p = this.p; if (!p) return; this.inv = Math.max(0, this.inv - dt); this.cd -= dt; this.dashCd -= dt; this.dashT -= dt; this.pf = Math.max(0, (this.pf || 0) - dt); this.combat = Math.max(0, this.combat - dt);
    // movimiento
    const m = hyp(inp.x, inp.z), sp = this.driving ? 15 : this.dashT > 0 ? 17 : (5.6 + this.sk('boots') * .45) * (this.sl > 0 ? 1.5 : 1); if (inp.dash && this.dashCd <= 0 && !this.driving) { if (menace(this)) perfect(this); this.dashT = .2; this.inv = Math.max(this.inv, .32); this.dashCd = 1.5 - this.sk('boots') * .18; this.dd = m > .1 ? [inp.x / m, inp.z / m] : [Math.sin(this.ang), Math.cos(this.ang)]; this.fx({ k: 'dash' }); }
    let tx = m > .08 ? inp.x / Math.max(1, m) * sp : 0, tz = m > .08 ? inp.z / Math.max(1, m) * sp : 0; if (this.dashT > 0) { tx = this.dd[0] * sp; tz = this.dd[1] * sp; } const k = 1 - Math.exp(-dt * (this.driving ? 3 : 14)); this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k; this.move(this, this.vx * dt, this.vz * dt, this.driving ? 1.1 : .42); this.spd = hyp(this.vx, this.vz);
    this.ft = Math.max(0, (this.ft || 0) - dt); if (this.spd > .4 && !(this.ft > 0 && this.aim)) { const a = Math.atan2(this.vx, this.vz); this.ang += Math.atan2(Math.sin(a - this.ang), Math.cos(a - this.ang)) * Math.min(1, dt * (this.driving ? 5 : 12)); }
    if (this.driving) { h.rover = { x: this.x, z: this.z, a: this.ang }; if (this.spd > 6) for (const e of [...this.foes]) if (hyp(e.x - this.x, e.z - this.z) < 2) this.dmgFoe(e, 90 * dt * 6); }
    if (!h.rover && !this.d) { const b = s.buildings.find(b => b.type === 'rover' && b.prog >= 1); if (b) h.rover = { x: w2(b.x), z: w2(b.z) + 2.8, a: 0 }; }
    // aire, descarga y curación
    const base = !this.d && s.buildings.some(b => (TYPES[b.type].house || b.type === 'oxy') && b.prog >= 1 && hyp(w2(b.x, 2) - this.x, w2(b.z, 2) - this.z) < 6.5); this.base = base;
    if (base || this.driving) h.o2 = Math.min(this.o2max, h.o2 + dt * 25); else { h.o2 -= dt * (this.trust('ARES') ? .8 : 1) * (this.d ? .6 : .8 * Math.max(0, 1 - (s.terra?.air || 0) / 85)); if (h.o2 <= 0) { h.o2 = 0; this.inv = 0; this.hurt(dt * 7, 'air'); if (!this.p) return; } }
    if (base) { p.hp = Math.min(100, p.hp + dt * 3); if (this.bagN) { const t = Object.entries(h.bag).filter(a => a[1]); for (const [r, n] of t) s.res[r] = r === 'sci' ? s.res[r] + n : Math.max(s.res[r], Math.min(this.g.cap, s.res[r] + n)); h.bag = {}; this.fx({ k: 'drop', t }); } }
    // obra a mano
    if (!this.d) for (const b of s.buildings) if (b.prog < 1) { const n = TYPES[b.type].size; if (hyp(w2(b.x, n) - this.x, w2(b.z, n) - this.z) < n + 2.6) { b.prog += dt * (.65 + this.sk('eng') * .45) / TYPES[b.type].work; if (b.prog >= 1) this.g.finish(b); this.fx({ k: 'weld', x: w2(b.x, n), z: w2(b.z, n) }); break; } } else if (b.up != null) { const n = TYPES[b.type].size; if (hyp(w2(b.x, n) - this.x, w2(b.z, n) - this.z) < n + 1.8) { b.up += dt * (.65 + this.sk('eng') * .45) / (TYPES[b.type].work * .7 * (b.lv || 1)); if (b.up >= 1) this.g.upped(b); this.fx({ k: 'weld', x: w2(b.x, n), z: w2(b.z, n) }); break; } }
    if (!this.d && !this.driving && h.f.lander && this.combat <= 0 && s.res.metal > 1) for (const b of s.buildings) if (b.prog >= 1 && b.hp < 99) { const n = TYPES[b.type].size; if (hyp(w2(b.x, n) - this.x, w2(b.z, n) - this.z) < n + 1.8) { b.hp = Math.min(100, b.hp + dt * (9 + this.sk('eng') * 5)); s.res.metal -= dt * .6; this.fx({ k: 'weld', x: w2(b.x, n), z: w2(b.z, n) }); break; } }
    // acción contextual
    const a = this.act = this.near(); if (a && !a.off && inp.act && (this.lock !== a.key)) { if (this.pk !== a.key) { this.pk = a.key; this.prog = 0; } this.prog += dt * (this.pals.length && mates(this) ? 1.3 : 1) / Math.max(.01, a.t); if (a.mine && R() < dt * 9) this.fx({ k: 'chip', x: a.mine.x, z: a.mine.z }); if (this.prog >= 1) { this.prog = 0; this.pk = null; this.lock = a.mine ? null : a.key; a.do(); } } else { this.prog = 0; this.pk = null; if (!inp.act) this.lock = null; else if (!a) this.lock = null; }
    // disparo con apuntado automático
    let best = null, bd = 17; for (const e of this.foes) { if (e.hid || this.dozing(e)) continue; const d = hyp(e.x - this.x, e.z - this.z); if (d < bd && this.see(this.x, this.z, e.x, e.z)) { bd = d; best = e; } } this.aim = best; if (best) this.combat = 3; const W = this.W;
    if ((inp.fire || inp.auto && best) && this.cd <= 0 && !this.driving) { this.cd = W.cd / (1 + (this.run?.pk.cadencia || 0) * .18); const an = best ? Math.atan2(best.x - this.x, best.z - this.z) : this.ang; this.ang = an; this.ft = .7; this.volley(this.x, this.z, an, 1, this.run?.pk.multi || 0); this.fx({ k: 'shot', w: h.w }); }
    if (this.shT > 0) this.shT -= dt; this.echoStep(dt); if ((this.castT -= dt) <= 0) { this.castT = .5; this.cast = this.casting(); } this.dogStep(dt); team(this, dt); this.foeStep(dt); this.shotStep(dt); this.markStep(dt); dropStep(this, dt); ringStep(this, dt); if (this.run) riftTick(this, dt); if (this.over) return; if (this.d) this.reveal(); else { h.x = this.x; h.z = this.z; this.world(dt); }
  }
  volley(x, z, an, k, multi) { // un disparo: los poderes y el arma deciden cuántos proyectiles salen
    const cr = this.pf > 0 || R() < .08, W = this.W, r = this.run, n = (W.n6 || 1) + multi, sw = W.sw || .1, d = W.dmg * (this.trust('Irina') ? 1.15 : 1) * (1 + this.sk('gun') * .25) * power(this) * k * (W.n6 ? 1 : [1, .75, .65, .6][multi]), c = r?.pk.fuego ? 0xff8a3a : r?.pk.hielo ? 0x7fdcff : W.c ?? 0xfff0a0;
    for (let i = 0; i < n; i++) { const a = an + (i - (n - 1) / 2) * sw + (W.n6 ? rnd(-.04, .04) : 0); this.shots.push({ id: this.id++, mine: true, x: x + Math.sin(a) * .6, z: z + Math.cos(a) * .6, vx: Math.sin(a) * W.sp, vz: Math.cos(a) * W.sp, l: W.l ?? .8, dmg: d * (cr ? 1.8 : 1), cr, c, y: this.aim && FOES[this.aim.k].fly ? 1.5 : 1, pi: (W.pierce || 0) + (r?.pk.perfora || 0), bo: r?.pk.rebote || 0, hit: null }); }
  }
  mark(x, z, r, t, dmg, o = {}) { this.marks.push({ id: this.id++, x, z, r, t, T: t, dmg, foe: 1, ...o }); } // aviso en el suelo: cuando se llena, golpea
  markStep(dt) {
    for (const m of [...this.marks]) { m.t -= dt; if (m.by && !this.foes.some(e => e.id === m.by)) m.t = -9; if (m.t > 0) continue; const i = this.marks.indexOf(m); if (i < 0) return; this.marks.splice(i, 1); if (m.t < -5) continue; this.fx({ k: 'slam', x: m.x, z: m.z, r: m.r, c: m.c }); if (m.foe) for (const q of this.pals) if (hyp(q.x - m.x, q.z - m.z) < m.r) harm(this, q, m.dmg); if (hyp(this.x - m.x, this.z - m.z) < m.r + .2) this.hurt(m.dmg); if (m.pal) for (const e of [...this.foes]) if (!e.hid && hyp(e.x - m.x, e.z - m.z) < m.r + .3) this.dmgFoe(e, m.pal, m.c); if (m.all && this.run) for (const e of [...this.foes]) if (!e.hid && !BOSS[e.k] && hyp(e.x - m.x, e.z - m.z) < m.r) this.dmgFoe(e, m.all, m.c); if (!this.marks.length) return; }
  }
  dogStep(dt) { // Tuerca: muerde a lo que se acerque y trae lo que encuentra
    const o = this.dog; if (!o) return; o.cd -= dt; const d = hyp(o.x - this.x, o.z - this.z); if (d > 24 || this.driving) { o.x = this.x - Math.sin(this.ang) * 1.6; o.z = this.z - Math.cos(this.ang) * 1.6; o.mv = 0; o.n = null; return; }
    let g = null, stop = 2.4, foe = null, bd = 9; for (const e of this.foes) { const q = hyp(e.x - this.x, e.z - this.z); if (e.on && !e.hid && !this.dozing(e) && q < bd && this.see(o.x, o.z, e.x, e.z)) { bd = q; foe = e; } }
    if (foe) { g = foe; stop = FOES[foe.k].r + .7; o.n = null; } else if (!this.d && this.combat <= 0 && this.bagN < this.bagMax - 14) { if (o.n && !this.h.nodes.includes(o.n)) o.n = null; if (!o.n && o.cd <= 0) { o.cd = .7; let nd = 13; for (const n of this.h.nodes) { const q = hyp(n.x - this.x, n.z - this.z); if (q < nd && q > 2.4) { nd = q; o.n = n; } } } if (o.n) { g = o.n; stop = 1.1; } }
    const t = g || this, l = hyp(t.x - o.x, t.z - o.z) || 1, v = l > stop ? Math.min(7.6, 2 + (l - stop) * 4) : 0; o.mv = v; if (v) { let x = (t.x - o.x) / l, z = (t.z - o.z) / l; if (this.d && !g && !this.see(o.x, o.z, this.x, this.z) && this.ff) { const w = this.follow(this.ff, o.x, o.z); if (w) { const q = hyp(w[0] - o.x, w[1] - o.z) || 1; x = (w[0] - o.x) / q; z = (w[1] - o.z) / q; } } this.move(o, x * v * dt, z * v * dt, .3); } if (l > .3) o.a = Math.atan2(t.x - o.x, t.z - o.z);
    if (foe && !v && o.cd <= 0) { o.cd = .75; o.bite = .2; this.dmgFoe(foe, 12 + this.h.lvl * 1.5, 0xffd060); } o.bite = Math.max(0, (o.bite || 0) - dt);
    if (o.n && !v) { o.dig = (o.dig || 0) + dt; if (o.dig > 1.1) { const n = o.n; o.dig = 0; o.n = null; o.cd = .5; this.take(n, true); } } else o.dig = 0;
  }
  pilot() { // con la vista de colonia, el personaje se defiende solo sin alejarse de la base
    const b = this.aim; if (this.driving || this.d) return {}; if (this.p.hp < 35 && this.h.med) this.medkit(); let x = 0, z = 0; const hx = -this.x, hz = 5 - this.z, l = hyp(hx, hz) || 1;
    if (b) { const d = hyp(b.x - this.x, b.z - this.z) || 1, k = d < 6 ? -1 : d > 11 ? .6 : 0, s = Math.sin(this.g.s.t * 4) > 0 ? .7 : -.7; x = (b.x - this.x) / d * k - (b.z - this.z) / d * s; z = (b.z - this.z) / d * k + (b.x - this.x) / d * s; if (l > 14) { x += hx / l; z += hz / l; } } else if (l > 7) { x = hx / l; z = hz / l; } return { x, z };
  }
  reveal() { const i = Math.floor(this.x / CELL), j = Math.floor(this.z / CELL); for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) { const k = (j + b) * DN + i + a; if (i + a >= 0 && i + a < DN && k >= 0 && k < DN * DN) this.d.seen[k] = 1; } }
  world(dt) {
    const h = this.h, s = this.g.s, t = s.t % 24, M = STORY[s.mission]; if (this.combat > 0) { s.nextEvent = Math.max(s.nextEvent, s.t + 1.5); s.nextPod = Math.max(s.nextPod, s.t + 1.5); }
    if (M?.w?.startsWith('node:') && !this.target()) this.node(M.w === 'node:water' ? 'ice' : 'scrap', true); // lo que pide el capítulo no puede faltar
    if (!h.f.casa && this.base) h.f.casa = 1; if (M?.mid && !(h.mid ??= {})[M.id] && M.g(s) >= M.mid.n) { h.mid[M.id] = 1; this.fx({ k: 'say', m: M.mid.say }); }
    if (M?.night && !h.f.noche && (this.nt = (this.nt || 0) + dt) > 3) this.nightfall(); // normalmente lo lanza la escena; esto es por si no llega a verse
    if (M?.raid && !this.foes.length && (!M.night || h.f.noche) && (!M.fin || (this.calm = (this.calm ?? 2) - dt) < 0)) { this.calm = 5; const n = M.raid - M.g(s); if (M.fin && n <= 4 && !h.f.reina) this.matriarch(); else this.raid(M.fin ? clamp(n - 4, 1, 7) : n || 1); }
    if (M?.fin && h.f.madre === 'ally' && (this.at = (this.at || 0) - dt) < 0) { this.at = 1.3; const b = s.buildings.find(b => b.type === 'ship') || s.buildings[0], e = this.foes.find(e => hyp(e.x, e.z) < 32); if (e) { this.fx({ k: 'turret', id: b.id, x: e.x, z: e.z }); this.dmgFoe(e, 20); } }
    if (s.mission === CH.cola && !h.f.cola && !h.f.cguard && hyp(this.x - POIS.cola.x, this.z - POIS.cola.z) < 24) { h.f.cguard = 1; for (const [k, a, b] of [['wasp', 5, 3], ['wasp', -5, 2], ['drone', 1, 7]]) this.spawn(k, POIS.cola.x + a, POIS.cola.z + b); }
    surfStep(this, dt); this.dishStep(dt); if (s.mission === CH.capsula && !h.f.capsula && !h.f.guard && hyp(this.x - 46, this.z + 18) < 24) { h.f.guard = 1; this.spawn('drone', 50, -14); this.spawn('spider', 43, -23); }
    if (s.mission > CH.ice && !h.f.madre && t > 20.5 && h.raid < this.g.sol && this.g.sol >= h.raid + (this.g.sol > 12 ? 3 : 2)) { h.raid = this.g.sol; this.raid(Math.min(14, 4 + Math.floor(this.g.sol * .45))); }
    if (this.foes.length && t > 6.5 && t < 8 && s.mission > CH.ice && !M?.raid) { const n = this.foes.length; this.foes = this.foes.filter(e => !e.raid || hyp(e.x - this.x, e.z - this.z) < 18); if (n && !this.foes.length) this.toast('Al amanecer, las máquinas se retiran', 'good'); }
    if (this.combat <= 0 && R() < dt * .012 && s.mission > CH.capsula && !h.f.madre && Math.max(Math.abs(this.x), Math.abs(this.z)) > 40 && this.foes.length < 3) { const a = R() * 6.28; for (let i = 0; i < 2; i++) this.spawn(pick(['drone', 'spider']), this.x + Math.cos(a) * 20 + i * 2, this.z + Math.sin(a) * 20, { on: true }); }
    this.tt = (this.tt || 0) - dt; if (this.tt <= 0 && this.foes.length) { this.tt = .55; for (const b of s.buildings) if (b.type === 'turret' && this.g.working(b) && b.pw > .5) { const x = w2(b.x), z = w2(b.z), e = this.foes.find(e => hyp(e.x - x, e.z - z) < 20); if (e) { this.fx({ k: 'turret', id: b.id, x: e.x, z: e.z }); this.dmgFoe(e, [22, 34, 48][Math.min(3, b.lv || 1) - 1]); } } }
  }
  foeStep(dt) {
    this.flowT -= dt; if (this.d && this.flowT <= 0) { this.flowT = .4; this.ff = this.flow(this.x, this.z); }
    for (const e of [...this.foes]) {
      if (!this.foes.includes(e)) continue; const F = FOES[e.k]; e.hit = Math.max(0, (e.hit || 0) - dt); e.hc = Math.max(0, (e.hc || 0) - dt); if (e.stun > 0) { e.stun -= dt; e.mv = 0; continue; } e.cd -= dt; let T = this, tx = this.x, tz = this.z, d = hyp(tx - e.x, tz - e.z); if (e.on && this.pals.length && !BOSS[e.k] && e.k !== 'lancer') for (const q of this.pals) { const l = hyp(q.x - e.x, q.z - e.z); if (!q.down && l < d * .6 && e.id % 3) { d = l; T = q; tx = q.x; tz = q.z; } } const see = d < 26 && this.see(e.x, e.z, tx, tz); if (!e.on) { if (d < 13 && see) e.on = true; else continue; } if (d > 60 && !e.raid && !this.d) { this.foes.splice(this.foes.indexOf(e), 1); continue; }
      let tb = null; if (e.raid && d > (this.g.s.mission < CH.ice ? 99 : e.sab ? 3.5 : 14)) { let bd = 1e9; for (const b of this.g.s.buildings) { const n = TYPES[b.type].size, q = hyp(w2(b.x, n) - e.x, w2(b.z, n) - e.z) + (b.hp < (TYPES[b.type].house || TYPES[b.type].prio === 0 ? 46 : 26) ? 40 : 0); if (q < bd) { bd = q; tb = b; } } if (tb) { const n = TYPES[tb.type].size; tx = w2(tb.x, n); tz = w2(tb.z, n); d = Math.max(0, hyp(tx - e.x, tz - e.z) - n * .85); } }
      if (e.k === 'boss') { this.boss(e, dt, d, see); continue; } if (e.k === 'queen') { queen(this, e, dt, d, see); continue; } if (e.k === 'worm') { worm(this, e, dt); continue; } if (e.k === 'mule') { mule(this, e, dt); continue; }
      if (e.k === 'nest') { if (e.cd <= 0) { e.cd = F.cd * rnd(.9, 1.3); if (this.foes.filter(o => o.nid === e.id).length < 5 && this.foes.length < 34) { this.spawn('mite', e.x + rnd(-1.2, 1.2), e.z + rnd(-1.2, 1.2), { on: true, nid: e.id }); this.fx({ k: 'pop2', x: e.x, z: e.z }); } } continue; }
      if (e.k === 'lancer' && e.lt > 0) { e.lt -= dt; if (e.lt > .3) e.la = e.a = Math.atan2(this.x - e.x, this.z - e.z); if (e.lt <= 0) { const s = Math.sin(e.la), c = Math.cos(e.la), f = (this.x - e.x) * s + (this.z - e.z) * c, w = Math.abs((this.x - e.x) * c - (this.z - e.z) * s); let l = 1; while (l < 22 && !(this.d && this.solid(e.x + s * l, e.z + c * l))) l += .5; this.fx({ k: 'laser', a: [e.x, e.z], b: [e.x + s * l, e.z + c * l] }); if (f > 0 && f < l && w < .75) this.hurt(F.dmg); e.cd = F.cd * rnd(.85, 1.2); } continue; }
      let gx = tx - e.x, gz = tz - e.z; if (this.d && !see && this.ff) { const t = this.follow(this.ff, e.x, e.z); if (t) { gx = t[0] - e.x; gz = t[1] - e.z; } } const l = hyp(gx, gz) || 1, keep = F.boom ? 0 : e.k === 'lancer' ? 9.5 : F.fly ? 6 : F.range * .75, SP = F.sp * this.spd1(e); e.a = Math.atan2(tx - e.x, tz - e.z); let v = d > keep || (this.d && !see) ? 1 : F.fly && !F.boom && d < 4 ? -.7 : 0; if (e.wind > 0) v = 0; let mx = gx / l * v, mz = gz / l * v; if (F.fly) { e.ph += dt; mx += -gz / l * Math.sin(e.ph * .9 + e.id) * .6; mz += gx / l * Math.sin(e.ph * .9 + e.id) * .6; }
      for (const o of this.foes) if (o !== e) { const q = hyp(o.x - e.x, o.z - e.z); if (q < 1.4 && q > .01) { mx += (e.x - o.x) / q * .7; mz += (e.z - o.z) / q * .7; } }
      if (F.fly && !this.d) { e.x += mx * SP * dt; e.z += mz * SP * dt; } else { if (!this.d) [mx, mz] = this.dodge(e, mx, mz, v > 0 ? SP : 0, dt); if (e.climb > 0) { e.x += mx * SP * dt; e.z += mz * SP * dt; } else this.move(e, mx * SP * dt, mz * SP * dt, F.r * .8); } e.mv = hyp(mx, mz);
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0 && !tb && e.k !== 'brute') { for (const q of this.pals) if (hyp(q.x - e.x, q.z - e.z) < F.range + .5) harm(this, q, F.dmg); if (hyp(this.x - e.x, this.z - e.z) < F.range + .5) this.hurt(F.dmg); } continue; }
      if (F.boom && d < F.range && (see || tb)) { if (tb) this.dent(tb, F.dmg * 1.5); else if (T !== this) harm(this, T, F.dmg * 1.5); else this.hurt(F.dmg); this.foes.splice(this.foes.indexOf(e), 1); if (STORY[this.g.s.mission]?.fin) this.fell(e); this.fx({ k: 'foeDie', x: e.x, z: e.z }); if (!this.foes.length) return; continue; }
      if (e.cd <= 0 && d < F.range && (see || tb)) { e.cd = F.cd * rnd(.85, 1.2); if (tb) { this.dent(tb, F.dmg); this.fx({ k: 'spark', x: tx, z: tz, c: 0xff5030 }); } else if (e.k === 'lancer') { e.lt = 1.15; e.la = e.a; } else if (F.fly) this.bolt(e.x, e.z, e.a, 9, F.dmg); else { e.wind = e.k === 'brute' ? .7 : .32; if (e.k === 'brute') this.mark(e.x + Math.sin(e.a) * 1.4, e.z + Math.cos(e.a) * 1.4, 2.5, .7, F.dmg, { by: e.id }); } }
    }
  }
  dodge(e, mx, mz, sp, dt) { // si una máquina lleva dos segundos sin avanzar, rodea el obstáculo; a la tercera, trepa por encima
    e.climb = Math.max(0, (e.climb || 0) - dt); e.side = Math.max(0, (e.side || 0) - dt); if (!sp) { e.look = 0; return [mx, mz]; }
    e.look = (e.look || 0) + dt; if (e.lx === undefined) { e.lx = e.x; e.lz = e.z; } if (e.look >= 2) { if (hyp(e.x - e.lx, e.z - e.lz) < sp * .5) { e.tries = (e.tries || 0) + 1; e.turn = -(e.turn || 1); if (e.tries % 3) e.side = 1.4; else e.climb = 2; } else if (!e.side) e.tries = 0; e.look = 0; e.lx = e.x; e.lz = e.z; }
    return e.side > 0 && !e.climb ? [mx * .2 - mz * e.turn, mz * .2 + mx * e.turn] : [mx, mz];
  }
  matriarch() { // la última oleada llega con la dueña del enjambre
    const h = this.h; h.f.reina = 1; this.raid(3); const f = this.foes.at(-1), l = hyp(f.x, f.z) || 1, hp = 620 * { facil: .7, normal: 1, dura: 1.25 }[this.g.s.diff]; this.spawn('queen', f.x / l * 30, f.z / l * 30, { raid: true, on: true, hp, max: hp, cd: 2.2 }); this.h.q.push('!reina'); }
  fell(e) { // cuenta las bajas de la última batalla: no termina mientras la reina siga en pie
    const h = this.h, t = h.st; if (e.k === 'queen') { h.f.reina = 2; t.fin = 99; for (const o of this.foes) this.fx({ k: 'foeDie', x: o.x, z: o.z }); this.foes.length = 0; this.shots = this.shots.filter(s => s.mine); } else if (e.k !== 'mite') t.fin = Math.min(h.f.reina === 2 ? 99 : 17, (t.fin || 0) + 1); }
  dent(b, d) { const vital = TYPES[b.type].house || TYPES[b.type].prio === 0; b.hp = Math.max(Math.min(b.hp, vital ? 42 : 22), b.hp - d * .5 * { facil: .6, normal: 1, dura: 1.2 }[this.g.s.diff]); } // lo vital nunca llega a pararse por un ataque
  bolt(x, z, a, sp, dmg) { this.shots.push({ id: this.id++, x, z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, l: 3, dmg, c: 0xff4a30, y: 1 }); }
  boss(e, dt, d, see) { // si perdonaste a ARES, congela al guardián a media vida; si no, el virus de Irina lo debilita desde el principio
    const ar = this.d?.key === 'faro' && this.h.f.ares; if (ar === 'no' && !e.vir && !this.left('rel')) { e.vir = 1; e.hp *= .72; this.bark('virus'); } if (ar === 'si' && !e.ice && e.hp < e.max * .55) { e.ice = 4; e.ch = 0; e.warn = false; this.bark('freeze'); this.fx({ k: 'freeze', x: e.x, z: e.z }); } if (e.ice > 0) { e.ice = Math.max(-1, e.ice - dt) || -1; e.mv = 0; e.cd = 1; e.sw = null; return; } if (this.d?.key === 'faro' && guardian(this, e, dt, d, see)) return;
    const F = FOES.boss, fury = e.hp < e.max * .5; e.a = Math.atan2(this.x - e.x, this.z - e.z);
    if (e.ch > 0) { e.ch -= dt; if (e.ch < .55) { this.move(e, e.cx * 15 * dt, e.cz * 15 * dt, F.r * .7); if (hyp(this.x - e.x, this.z - e.z) < 2.6) this.hurt(F.dmg), this.inv = Math.max(this.inv, .5); } e.warn = e.ch > .55; return; } e.warn = false;
    if (see && d > 4) this.move(e, Math.sin(e.a) * F.sp * dt, Math.cos(e.a) * F.sp * dt, F.r * .7); e.mv = 1;
    if (e.cd > 0 || !see) return; e.n = (e.n || 0) + 1; const m = e.n % 4;
    if (m === 1 || (m === 3 && fury)) { const n = fury ? 18 : 12, o = R(); for (let i = 0; i < n; i++) this.bolt(e.x, e.z, (i + o) / n * 6.283, 7, 11); e.cd = 1.5; this.fx({ k: 'slam', x: e.x, z: e.z }); }
    else if (m === 2) { e.ch = 1.35; e.cx = Math.sin(e.a); e.cz = Math.cos(e.a); e.cd = 1; this.fx({ k: 'alarm' }); }
    else if (m === 3) { for (let i = -2; i < 3; i++) this.bolt(e.x, e.z, e.a + i * .2, 10, 10); e.cd = 1.1; }
    else { if (this.foes.length < 5) for (let i = 0; i < 2; i++) this.spawn('spider', e.x + (i ? 1.5 : -1.5), e.z, { on: true, hp: 30 }); e.cd = 1.8; }
  }
  shotStep(dt) {
    for (const s of [...this.shots]) {
      s.x += s.vx * dt; s.z += s.vz * dt; s.l -= dt; let dead = s.l <= 0; if (!dead && this.d && this.solid(s.x, s.z)) { if (s.bo > 0) { s.bo--; const px = s.x - s.vx * dt, pz = s.z - s.vz * dt, hx = this.solid(s.x, pz), hz = this.solid(px, s.z); if (hx || !hz) s.vx *= -1; if (hz || !hx) s.vz *= -1; s.x = px; s.z = pz; s.l = Math.max(s.l, .35); s.hit = null; } else dead = true; }
      if (!dead && s.mine) { for (const e of this.foes) if (!e.hid && !s.hit?.includes(e.id) && hyp(e.x - s.x, e.z - s.z) < FOES[e.k].r * (e.el ? 1.25 : 1) + .45) { if (s.pi > 0) { s.pi--; (s.hit ??= []).push(e.id); } else dead = true; const ch = !s.pal && this.W.chain; if (ch) { let from = e; const done = [e]; for (let i = 0; i < ch; i++) { const n = this.foes.find(o => !o.hid && !done.includes(o) && hyp(o.x - from.x, o.z - from.z) < 7); if (!n) break; this.fx({ k: 'arc', a: [from.x, from.z], b: [n.x, n.z] }); done.push(n); from = n; } done.slice(1).forEach(o => this.dmgFoe(o, s.dmg * .6, s.c)); } if (this.run) strike(this, e, s.dmg, s.c, s.cr); else this.dmgFoe(e, s.dmg, s.c, s.cr); break; } }
      else if (!dead && this.pals.some(q => !q.down && hyp(q.x - s.x, q.z - s.z) < .5 && (harm(this, q, s.dmg), 1))) dead = true;
      else if (!dead && hyp(this.x - s.x, this.z - s.z) < (this.driving ? 1.4 : .6)) { dead = true; this.hurt(this.driving ? s.dmg * .4 : s.dmg); if (!this.shots.length) return; }
      if (dead) { const i = this.shots.indexOf(s); if (i >= 0) this.shots.splice(i, 1); }
    }
  }
}
