import { GRID, JOBS, NAMES, TYPES, TECHS, SITES, MISSIONS } from './data.js';
import { CH, STORY } from './story.js';
import { newHero } from './hero.js';
import { askDone, askView, newAsk } from './asks.js';
import { TERRA, fit, keepFor, newTerra, storms, terraStep } from './terra.js';

export const DIFF = {
  facil: { name: 'Tranquila', use: .8, dmg: .6, first: 90, metal: 110 },
  normal: { name: 'Normal', use: 1, dmg: 1, first: 66, metal: 90 },
  dura: { name: 'Extrema', use: 1.2, dmg: 1.45, first: 46, metal: 75 },
};
export const WEATHER = {
  dust: { name: 'Tormenta de polvo', len: 16, tip: 'Los paneles casi no producen. Ahorra energía.' },
  meteor: { name: 'Lluvia de meteoros', len: 7, tip: 'Toca los meteoros en el aire para derribarlos.' },
  cold: { name: 'Ola de frío', len: 18, tip: 'Todo gasta un 40 % más de energía.' },
  rain: { name: 'Lluvia', len: 11, tip: 'Los tanques se llenan solos, pero los paneles producen menos.' },
  flare: { name: 'Llamarada solar', len: 4, tip: 'Radiación: hiere a la gente y descarga baterías.' },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GOALS = [MISSIONS, STORY], AFTER = [[...MISSIONS, ...TERRA], [...STORY, ...TERRA]];
const pick = a => a[Math.floor(Math.random() * a.length)];
export const R = Math.random;
const MUL = [1, 1.5, 2.1], EAT = [1, 1.25, 1.5]; // lo que rinde y lo que gasta un edificio según su nivel
export const lvl = b => Math.max(1, Math.min(3, b.lv || 1)), mul = b => MUL[lvl(b) - 1], use = b => EAT[lvl(b) - 1];
const FIXED = ['lander', 'rover', 'antenna', 'ship'];
const CAST = ['Nadia', 'Bruno', 'Irina', 'Vega', 'Tomás', 'Leire', 'Kofi', 'Ada', 'Yun', 'Omar', 'Grace', 'Pavel', 'Lucía', 'Hiro', 'Sven']; // nombres reservados para los personajes de la historia
export const stars = p => { const w = p.wk || 0; return w >= 15 ? 3 : w >= 8 ? 2 : w >= 3 ? 1 : 0; }; // experiencia: soles trabajados

export class Sim {
  constructor(state) { this.s = state; this.fx = []; this.recalc(); if (!state.terra && !state.over && (state.hero ? state.mission >= STORY.length : this.count('ship'))) this.green(); if (state.v) while (state.sites.length + state.exps.length < 3) this.newSite(); }
  static create(diff = 'normal', story = false) {
    const s = {
      v: 1, diff, t: 7, nid: 1, res: { oxygen: 45, water: 45, food: 36, metal: DIFF[diff].metal, parts: 8, sci: 0 },
      energy: 40, buildings: [], people: [], deposits: [], techs: [], mission: 0, log: [], sites: [], exps: [],
      weather: null, next: { type: 'dust', at: DIFF[diff].first }, warned: false, event: null, nextEvent: 40, nextPod: 80,
      meteors: [], stats: { exp: 0, dead: 0, shot: 0, built: 0 }, over: null, power: { gen: 0, dem: 0 }, grief: 0, rate: {},
    };
    const c = GRID / 2;
    const far = (x, z) => Math.hypot(x - c, z - c);
    const patch = (k, dmin, dmax, n) => {
      for (let tries = 0; tries < 400; tries++) {
        const x = 2 + Math.floor(R() * (GRID - 4)), z = 2 + Math.floor(R() * (GRID - 4)), d = far(x, z);
        if (d < dmin || d > dmax || s.deposits.some(o => Math.hypot(o.x - x, o.z - z) < 4)) continue;
        [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0]].slice(0, n).forEach(([a, b]) => s.deposits.push({ x: x + a, z: z + b, k }));
        return;
      }
    };
    patch('ice', 3, 6, 3); patch('ore', 3, 6, 3); patch('ice', 6, 10, 4); patch('ore', 6, 10, 4); patch('ore', 8, 13, 5); patch('ice', 8, 13, 4); patch('ore', 8, 13, 3);
    const sim = new Sim(s);
    sim.add('lander', c - 1, c - 1, true);
    ['ing', 'geo', 'bot', 'exp', 'geo', 'cie'].slice(0, diff === 'dura' ? 5 : 6).forEach(j => sim.person(j));
    if (story) {
      s.people.length = 0; const p = sim.person('exp'); p.name = 'Tú'; p.hero = true; s.hero = newHero(p.id);
      Object.assign(s.res, { oxygen: 32, water: 14, food: 22, metal: 0, parts: 4 }); s.energy = 0; s.buildings[0].hp = 30; s.nextPod = s.nextEvent = 9999; s.next.at += 50;
    }
    while (s.sites.length < 3) sim.newSite();
    sim.recalc();
    return sim;
  }
  get goals() { return (this.s.terra ? AFTER : GOALS)[this.s.hero ? 1 : 0]; }
  green() { const s = this.s; if (s.terra) return; s.terra = newTerra(s.t); if (s.hero) s.mission = Math.max(s.mission, STORY.length); } // después del final empieza Marte verde
  get hour() { return this.s.t % 24; }
  get sol() { return Math.floor(this.s.t / 24) + 1; }
  get sun() { return Math.max(0, Math.sin((this.hour - 6) / 12 * Math.PI)); }
  has(t) { return this.s.techs.includes(t); }
  id() { return this.s.nid++; }
  log(m, k = 'info') { this.s.log.unshift({ t: this.s.t, m, k }); this.s.log.length = Math.min(this.s.log.length, 40); this.fx.push({ k: 'toast', m, tone: k }); }
  person(job) {
    const used = new Set([...this.s.people.map(p => p.name), ...(this.s.hero ? CAST : [])]), free = NAMES.filter(n => !used.has(n));
    const p = { id: this.id(), name: free.length ? pick(free) : 'Colono ' + this.s.nid, job: job || pick(Object.keys(JOBS)), hp: 100, mo: 70, b: 0, away: 0, seed: R() };
    this.s.people.push(p); return p;
  }
  newSite() {
    const s = this.s, open = SITES.map((_, i) => i).filter(i => !s.sites.some(x => x.k === i) && !s.exps.some(x => x.k === i));
    s.sites.push({ id: this.id(), k: open.length ? pick(open) : Math.floor(R() * SITES.length), x: .1 + R() * .8, y: .12 + R() * .76 });
  }
  add(type, x, z, done) {
    const b = { id: this.id(), type, x, z, hp: 100, prog: done ? 1 : 0, on: true };
    this.s.buildings.push(b); if (this.s.terra) { const n = TYPES[type].size, c = [(x - GRID / 2) * 2 + n, (z - GRID / 2) * 2 + n]; this.s.terra.trees = this.s.terra.trees.filter(t => Math.max(Math.abs(t[0] - c[0]), Math.abs(t[1] - c[1])) > n + .6); } this.fx.push({ k: 'add', b }); return b;
  }
  B(id) { return this.s.buildings.find(b => b.id === id); }
  count(t, done = true) { return this.s.buildings.filter(b => b.type === t && (!done || b.prog >= 1)).length; }
  finish(b) { // obra terminada, la haga quien la haga
    const s = this.s, T = TYPES[b.type]; if (b.ok) return; b.prog = 1; b.ok = 1; s.stats.built++; this.recalc(); this.fx.push({ k: 'done', b });
    const own = s.hero && this.idle().find(p => p.name === { ice: 'Nadia', green: 'Bruno', lab: 'Irina' }[b.type]); if (own && this.put(b, own.id)) this.fx.push({ k: 'toast', m: `${own.name} se encarga: ${T.name.toLowerCase()}`, tone: 'good' }); // cada cual lleva lo que ha pedido
    for (let i = 0; i < T.workers && this.idle().length > 1; i++) this.assign(b, 1);
    this.log(`${T.name}: obra terminada` + (T.workers && !this.crew(b).length ? '. Falta personal' : ''), 'good');
    if (b.type === 'ship' && !s.hero) this.launch();
  }
  launch(end) { const s = this.s; if (s.over) return; if (s.hero) s.hero.f.end = end; s.over = 'win'; s.event = null; this.fx.push({ k: 'win' }); }
  crew(b) { return this.s.people.filter(p => p.b === b.id); }
  idle() { return this.s.people.filter(p => !p.b && !p.away && !p.hero && p.hp > 25); }
  deposit(x, z) { return this.s.deposits.find(d => d.x === x && d.z === z); }
  canPlace(type, x, z) {
    const T = TYPES[type], n = T.size;
    if (x < 1 || z < 1 || x + n > GRID - 1 || z + n > GRID - 1) return 'Fuera de la zona';
    for (const b of this.s.buildings) { const m = TYPES[b.type].size; if (x < b.x + m && x + n > b.x && z < b.z + m && z + n > b.z) return 'Está ocupado'; }
    if (T.on) return this.deposit(x, z)?.k === T.on ? '' : T.on === 'ice' ? 'Colócalo sobre hielo' : 'Colócalo sobre mineral';
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (this.deposit(x + i, z + j)) return 'Tapa un yacimiento';
    return '';
  }
  afford(cost) { return Object.entries(cost).every(([k, v]) => this.s.res[k] >= v); }
  locked(type) { const T = TYPES[type]; return T.tech && !this.has(T.tech) ? T.tech : (T.unique && this.count(type, false) ? 'unique' : T.green && !this.s.terra ? 'green' : ''); }
  build(type, x, z) {
    const T = TYPES[type];
    if (this.locked(type) || this.canPlace(type, x, z) || !this.afford(T.cost)) return null;
    for (const k in T.cost) this.s.res[k] -= T.cost[k];
    return this.add(type, x, z);
  }
  demolish(b) {
    if (b.type === 'lander') return;
    this.crew(b).forEach(p => p.b = 0);
    const c = TYPES[b.type].cost; for (const k in c) this.s.res[k] += c[k] * (b.prog < 1 ? 1 : .5);
    this.s.buildings.splice(this.s.buildings.indexOf(b), 1); this.fx.push({ k: 'del', id: b.id }); this.recalc();
  }
  canUp(b) { return !FIXED.includes(b.type) && b.prog >= 1 && lvl(b) < 3 && b.up == null; }
  upCost(b) { const c = TYPES[b.type].cost, l = lvl(b), n = TYPES[b.type].size; return { metal: Math.round((c.metal || 0) * .55 * l + 4 * l), parts: Math.round((c.parts || 0) * .5 * l + (n > 1 ? 5 : 3) * l) }; }
  improve(b) { // subir de nivel: el edificio sigue funcionando mientras dura la obra
    const c = this.upCost(b); if (!this.canUp(b) || !this.afford(c)) return false; for (const k in c) this.s.res[k] -= c[k]; b.up = 0; return true;
  }
  upped(b) { delete b.up; b.lv = lvl(b) + 1; const s = this.s; s.stats.up = (s.stats.up || 0) + 1; this.recalc(); this.fx.push({ k: 'done', b, lv: b.lv }); this.log(`${TYPES[b.type].name}: nivel ${b.lv}`, 'good'); }
  assign(b, d) {
    const T = TYPES[b.type], c = this.crew(b);
    if (d > 0 && c.length < T.workers) {
      const idle = this.idle(); const p = idle.find(p => p.job === T.job) || idle[0];
      if (!p) return false; p.b = b.id;
    } else if (d < 0 && c.length) { (c.find(p => p.job !== T.job) || c[0]).b = 0; } else return false;
    return true;
  }
  put(b, id) { // elegir a una persona concreta: entra, sale o cambia de sitio
    const p = this.s.people.find(p => p.id === id), n = TYPES[b.type].workers; if (!n || !p || p.away || p.hero) return false;
    if (p.b === b.id) { p.b = 0; return true; } if (p.hp <= 25) return false;
    const c = this.crew(b); if (c.length >= n) c[0].b = 0; p.b = b.id; return true;
  }
  recalc() {
    const s = this.s; this.cap = 0; this.batt = 0; this.house = 0;
    for (const b of s.buildings) if (b.prog >= 1) { const T = TYPES[b.type]; const m = mul(b); this.cap += Math.round((T.store || 0) * m); this.batt += Math.round((T.batt || 0) * m); this.house += Math.floor((T.house || 0) * m); }
  }
  working(b) { return b.prog >= 1 && b.on && b.hp >= 35; }
  research(t) {
    const T = TECHS[t], s = this.s;
    if (this.has(t) || s.res.sci < T.cost || (T.need && !this.has(T.need))) return false;
    s.res.sci -= T.cost; s.techs.push(t); this.log('Investigado: ' + T.name, 'good'); return true;
  }
  rovers() { return this.count('rover') - this.s.exps.length; }
  siteInfo(site, team = []) {
    const S = SITES[site.k], ex = team.some(p => p.job === 'exp');
    return { ...S, hours: S.h * (this.has('rover2') ? .7 : 1) * (ex ? .8 : 1), risk: S.risk * (this.has('rover2') ? .5 : 1) * (ex ? .55 : 1) * (team.length > 1 ? .75 : 1) };
  }
  send(site, ids) {
    const team = this.s.people.filter(p => ids.includes(p.id) && !p.away && !p.hero);
    if (!team.length || this.rovers() < 1) return false;
    const I = this.siteInfo(site, team), id = this.id();
    team.forEach(p => { p.b = 0; p.away = id; });
    this.s.exps.push({ id, names: team.map(p => p.name), k: site.k, x: site.x, y: site.y, team: team.map(p => p.id), start: this.s.t, end: this.s.t + I.hours, risk: I.risk });
    this.s.sites.splice(this.s.sites.indexOf(site), 1);
    this.fx.push({ k: 'rover', out: true }); return true;
  }
  give(o) { for (const k in o) this.s.res[k] = Math.max(0, this.s.res[k] + o[k]); }
  hurt(p, d, why) { p.hp -= d; if (p.hp > 0) return false; this.kill(p, why); return true; } // true si no sobrevive
  kill(p, why) {
    const i = this.s.people.indexOf(p); if (i < 0) return;
    this.s.people.splice(i, 1); (this.s.gone ??= []).push(p.name); this.s.stats.dead++; if (p.hero && this.s.people.length) { const q = this.s.people.find(x => !x.away) || this.s.people[0]; for (const e of this.s.exps) e.team = e.team.filter(i => i !== q.id); q.hero = true; q.b = q.away = 0; this.s.hero.pid = q.id; this.log(`Ahora llevas a ${q.name}`, 'info'); } this.s.grief = 30; this.log(`${p.name} ha muerto: ${why}`, 'bad'); this.fx.push({ k: 'death' });
  }
  dmgMul() { return DIFF[this.s.diff].dmg * (this.has('escudo') ? .4 : 1) * (1 - (this.s.terra?.air || 0) * .007); } // con más aire, casi todo se quema antes de llegar

  step(dt) {
    const s = this.s; if (s.over || s.event) return;
    s.t += dt; const D = DIFF[s.diff], day = dt / 24, before = { ...s.res };
    s.grief = Math.max(0, s.grief - day * 10);
    // --- energía, con prioridad para el soporte vital
    const W = s.weather?.type, sun = this.sun * (W === 'dust' ? .15 : W === 'rain' ? .5 : 1);
    let gen = 0, dem = 0; const list = [];
    for (const b of s.buildings) {
      b.pw = 0; if (!this.working(b)) continue; const T = TYPES[b.type];
      const staffed = !T.workers || this.crew(b).length;
      if (T.gen && staffed) gen += T.gen * mul(b); if (T.solar) gen += T.solar * mul(b) * sun * (this.has('solar2') ? 1.35 : 1);
      if (T.power && staffed) { b.need = T.power * use(b) * (W === 'cold' ? 1.4 : 1); dem += b.need; list.push(b); } else b.pw = 1;
    }
    let avail = gen * dt + s.energy;
    list.sort((a, b) => (TYPES[a.type].prio ?? 2) - (TYPES[b.type].prio ?? 2));
    for (const b of list) { const n = b.need * dt, g = Math.min(n, avail); b.pw = g / n; avail -= g; }
    s.energy = clamp(avail, 0, this.batt); s.power = { gen, dem };
    const dark = dem > gen && s.energy < .01;
    if (dark && !s.dark) this.log('Apagón: no hay energía para todo', 'bad'); s.dark = dark;
    // --- producción
    for (const b of s.buildings) {
      if (!this.working(b)) { b.eff = 0; continue; } const T = TYPES[b.type];
      let e = (b.pw ?? 1) * mul(b);
      if (T.workers) e *= this.crew(b).reduce((a, p) => a + (p.hp < 25 ? 0 : (p.job === T.job ? 1.4 : 1) * (.55 + p.mo / 180) * (1 + stars(p) * .08)), 0) / T.workers;
      if ((b.type === 'mine' || b.type === 'ice') && this.has('perfora')) e *= 1.35;
      if (T.green) e *= fit(s, b.type); let lim = 1; for (const k in T.uses || {}) lim = Math.min(lim, (s.res[k] - (T.green ? keepFor(s, k) : 0)) / Math.max(1e-6, T.uses[k] * e * day)); lim = clamp(lim, 0, 1);
      b.eff = e * lim;
      for (const k in T.prod || {}) { // si el almacén está lleno no se malgastan materias primas
        if (T.workers + (T.uses ? 1 : 0) && b.type !== 'lander' && Object.keys(T.prod)[0] === k && k !== 'sci' && s.res[k] >= this.cap) b.eff = 0;
      }
      for (const k in T.uses || {}) s.res[k] = Math.max(0, s.res[k] - T.uses[k] * b.eff * day);
      if (T.workers && b.eff > .02) for (const p of this.crew(b)) p.wk = (p.wk || 0) + day;
      for (const k in T.prod || {}) s.res[k] += T.prod[k] * b.eff * day * (k === 'food' && this.has('hidro') ? 1.35 : 1);
    }
    terraStep(this, dt);
    // --- supervivientes
    const n = s.people.length;
    const eat = { oxygen: 6 * D.use * (1 - (s.terra?.air || 0) * .008), water: 4 * D.use * (this.has('recicla') ? .6 : 1), food: 3 * D.use }, lack = {};
    for (const k in eat) { s.res[k] -= eat[k] * n * day; if (s.res[k] < 0) { s.res[k] = 0; lack[k] = 1; } }
    for (const k of ['oxygen', 'water', 'food']) {
      const low = s.res[k] < eat[k] * n * .5; s.low ??= {};
      if (low && !s.low[k]) this.log({ oxygen: 'Queda poco oxígeno', water: 'Queda poca agua', food: 'Queda poca comida' }[k], 'bad');
      if (low) s.low[k] = 1; else if (s.res[k] > eat[k] * n) s.low[k] = 0;
    }
    const beds = this.house, cold = s.buildings.some(b => TYPES[b.type].house && b.prog >= 1 && (b.pw ?? 1) < .5);
    const med = s.buildings.filter(b => b.type === 'med').reduce((a, b) => a + (b.eff || 0), 0);
    const target = clamp(62 + Math.min(28, s.buildings.reduce((a, b) => a + (b.type === 'dome' && this.working(b) && b.pw > .5 ? 16 * mul(b) : 0), 0)) + (s.res.food > eat.food * n * 3 ? 8 : 0) - (lack.food ? 30 : 0) - (lack.water ? 30 : 0) - (n > beds ? 18 : 0) - (cold ? 15 : 0) - s.grief, 5, 100);
    for (const p of [...s.people]) {
      p.mo += (target - p.mo) * Math.min(1, day * 1.2);
      let d = 0, why = '';
      if (!p.away) {
        if (lack.oxygen) { d += 110; why = 'sin oxígeno'; } if (lack.water) { d += 45; why ||= 'sed'; } if (lack.food) { d += 26; why ||= 'hambre'; } if (cold) { d += 14; why ||= 'frío'; }
      }
      if (d) this.hurt(p, d * day, why); else p.hp = Math.min(100, p.hp + day * (10 + med * 50) * (this.has('medic') ? 2 : 1));
    }
    // --- obras y reparaciones con quien esté libre
    const speed = (this.has('robots') ? 1.7 : 1) * this.idle().reduce((a, p) => a + (p.job === 'ing' ? 1.5 : 1), .35);
    const site = s.buildings.find(b => b.prog < 1);
    if (site) {
      site.prog += dt * speed / TYPES[site.type].work;
      if (site.prog >= 1) this.finish(site); if (s.over) return;
    } else { const u = s.buildings.find(b => b.up != null); if (u && (u.up += dt * speed / (TYPES[u.type].work * .7 * lvl(u))) >= 1) this.upped(u); }
    const hurtB = s.buildings.filter(b => b.prog >= 1 && b.hp < 100).sort((a, b) => this.urge(a) - this.urge(b))[0], free = s.res.metal <= 0; // sin metal, lo vital aún se remienda despacio
    if (hurtB && (!free || TYPES[hurtB.type].prio === 0 && hurtB.hp < 45) && (!s.hero || s.hero.f.lander)) { const h = Math.min(100 - hurtB.hp, dt * (s.hero ? 8 : 4) * speed * (free ? .35 : 1)); hurtB.hp += h; s.res.metal = Math.max(0, s.res.metal - h * .08); }
    // --- límites y ritmo
    for (const k in s.res) if (k !== 'sci' && s.res[k] > this.cap) s.res[k] = Math.max(this.cap, Math.min(before[k], s.res[k]));
    for (const k in s.res) s.rate[k] = (s.rate[k] || 0) * .9 + (s.res[k] - before[k]) / day * .1;
    this.weather(dt); this.meteors(); this.expeditions(); this.events(); this.asks();
    const M = this.goals[s.mission];
    if (M && M.g(s) >= M.n) { this.give(M.r); s.mission++; this.fx.push({ k: 'mission', m: M }); if (M.green) { s.terra.done = s.t; this.fx.push({ k: 'green' }); } }
    if (!s.people.length) { s.over = 'lose'; s.event = null; this.fx = this.fx.filter(f => f.k !== 'event'); this.fx.push({ k: 'lose' }); }
  }
  skipTo(h) { // adelanta el reloj hasta esa hora sin que pase nada por el camino
    const s = this.s, d = (h - s.t % 24 + 24) % 24; s.t += d; if (s.next) s.next.at += d; if (s.weather) { s.weather.start += d; s.weather.end += d; } for (const m of s.meteors) { m.t0 += d; m.t1 += d; } for (const e of s.exps) { e.start += d; e.end += d; } s.nextEvent += d; s.nextPod += d; if (s.nextAsk != null) s.nextAsk += d;
  }
  asks() { // encargos de la gente
    const s = this.s, L = s.asks ??= []; s.nextAsk ??= s.t + 16;
    for (const a of [...L]) {
      const p = s.people.find(p => p.id === a.p), v = askView(a); if (!p) { L.splice(L.indexOf(a), 1); continue; } if (askDone(s, a) < v.n) continue;
      L.splice(L.indexOf(a), 1); s.stats.asks = (s.stats.asks || 0) + 1; this.give(v.r); p.mo = Math.min(100, p.mo + 30); p.wk = (p.wk || 0) + 2; for (const q of s.people) q.mo = Math.min(100, q.mo + 6); this.fx.push({ k: 'asked', a, p, r: v.r, t: v.t });
    }
    if (s.t < s.nextAsk) return; s.nextAsk = s.t + 26 + R() * 18; if (s.people.length < 3 || s.hero && s.mission < CH.azul) return;
    const a = newAsk(this, this.spot); if (a) this.fx.push({ k: 'ask', p: s.people.find(p => p.id === a.p), v: askView(a) });
  }
  drop(k) { this.s.asks = this.s.asks.filter(a => a.k !== k); }
  urge(b) { return b.hp + (b.hp < 60 && TYPES[b.type].prio === 0 ? -60 : 0); }
  countOn(t) { return this.s.buildings.filter(b => b.type === t && this.working(b) && b.pw > .5).length; }
  weather(dt) {
    const s = this.s, lead = this.countOn('antenna') ? 12 : 4;
    if (s.weather) {
      const w = s.weather;
      if (w.type === 'dust') for (const b of s.buildings) b.hp = Math.max(20, b.hp - dt * .8 * this.dmgMul());
      if (w.type === 'meteor' && R() < dt * (.5 + Math.min(1.6, this.sol * .05))) this.spawnMeteor();
      if (w.type === 'rain') { this.give({ water: dt * 1.6 }); if (s.terra) { s.terra.water = Math.min(100, s.terra.water + dt * .06); s.terra.life = Math.min(100, s.terra.life + dt * .05); } }
      if (s.t >= w.end) {
        this.log(WEATHER[w.type].name + ': ha pasado', 'good'); s.weather = null; s.warned = false;
        const pool = ['dust', 'meteor', 'cold', 'meteor', 'dust']; if (this.sol > 6) pool.push('flare');
        s.next = { type: pick(storms(pool, s.terra)), at: s.t + Math.max(26, 60 - this.sol * 1.1) * (.8 + R() * .5) };
      }
    } else if (s.next && s.t >= s.next.at) {
      const t = s.next.type; s.weather = { type: t, start: s.t, end: s.t + WEATHER[t].len * (.85 + Math.min(.6, this.sol * .02)) }; s.next = null;
      if (t === 'rain') { this.log('Llueve en Marte. ' + WEATHER.rain.tip, 'good'); this.fx.push({ k: 'rain', first: !s.terra?.rain }); if (s.terra) s.terra.rain++; } else { this.log(WEATHER[t].name + '. ' + WEATHER[t].tip, 'bad'); this.fx.push({ k: 'alarm' }); }
      if (t === 'flare') { s.energy *= .4; for (const p of [...s.people]) this.hurt(p, (12 + R() * 16) * this.dmgMul(), 'radiación'); this.fx.push({ k: 'flare' }); }
    } else if (s.next && !s.warned && s.next.at - s.t < lead) { s.warned = true; const wet = s.next.type === 'rain'; if (!wet) this.fx.push({ k: 'alarm' }); this.log(`Se acerca: ${WEATHER[s.next.type].name.toLowerCase()}`, wet ? 'good' : 'bad'); }
    const T = s.terra; if (T && !T.rain && !s.weather && T.water >= 35 && T.air >= 35 && s.next?.type !== 'rain') { s.next = { type: 'rain', at: s.t + 7 }; s.warned = false; } // la primera lluvia no espera
  }
  spawnMeteor() {
    const s = this.s, b = pick(s.buildings), n = TYPES[b.type].size;
    const m = { id: this.id(), x: b.x + n / 2 + (R() - .5) * 5, z: b.z + n / 2 + (R() - .5) * 5, t0: s.t, t1: s.t + 1.1, a: R() * 6.28 };
    s.meteors.push(m); this.fx.push({ k: 'meteor', m });
    for (const t of s.buildings) if (t.type === 'turret' && this.working(t) && t.pw > .5 && Math.hypot(t.x - m.x, t.z - m.z) < 7 + 2 * lvl(t) && R() < .62 + .1 * lvl(t)) { m.kill = { at: s.t + .6 + R() * .2, by: t.id }; break; }
  }
  shoot(id) {
    const s = this.s, m = s.meteors.find(m => m.id === id); if (!m || s.energy < 2) return false;
    s.energy -= 2; s.stats.shot++; this.pop(m, s.buildings.find(b => b.type === 'lander')?.id); return true;
  }
  pop(m, by) { this.s.meteors.splice(this.s.meteors.indexOf(m), 1); this.fx.push({ k: 'pop', id: m.id, by }); if (R() < .3) this.s.res.metal += 2; }
  meteors() {
    const s = this.s;
    for (const m of [...s.meteors]) {
      if (m.kill && s.t >= m.kill.at) { this.pop(m, m.kill.by); continue; }
      if (s.t < m.t1) continue;
      s.meteors.splice(s.meteors.indexOf(m), 1); this.fx.push({ k: 'hit', m });
      for (const b of [...s.buildings]) {
        const n = TYPES[b.type].size, d = Math.hypot(b.x + n / 2 - m.x, b.z + n / 2 - m.z);
        if (d > 1 + n / 2) continue;
        b.hp -= (24 + R() * 22) * this.dmgMul();
        for (const p of this.crew(b)) if (R() < .4) this.hurt(p, (15 + R() * 25) * this.dmgMul(), 'impacto de meteoro');
        if (b.hp <= 0) { if (b.type === 'lander') b.hp = 5; else { this.crew(b).forEach(p => p.b = 0); s.buildings.splice(s.buildings.indexOf(b), 1); this.fx.push({ k: 'del', id: b.id, boom: true }); this.recalc(); this.log(`Destruido: ${TYPES[b.type].name}`, 'bad'); } }
      }
    }
  }
  expeditions() {
    const s = this.s;
    for (const e of [...s.exps]) {
      if (s.t < e.end) continue;
      s.exps.splice(s.exps.indexOf(e), 1); s.stats.exp++;
      const S = SITES[e.k], team = s.people.filter(p => p.away === e.id), txt = [];
      team.forEach(p => p.away = 0);
      if (!team.length) { // nadie ha sobrevivido al viaje, o quien quedaba ahora es el personaje
        while (s.sites.length < 3) this.newSite(); this.fx.push({ k: 'rover' }); if (!e.team.length) continue;
        s.event = { title: 'El rover vuelve solo', text: `El piloto automático lo trae de vuelta con los asientos vacíos. ${(e.names || ['El equipo']).join(' y ')} no ${(e.names || []).length > 1 ? 'volverán' : 'volverá'}.`, loot: null }; this.fx.push({ k: 'event' }); return;
      }
      let mul = 1;
      if (R() < e.risk) {
        const p = pick(team); mul = .5; const d = 30 + R() * 45;
        const dead = this.hurt(p, d, 'accidente en la expedición'); txt.push(`Un derrumbe sorprendió al equipo. ${p.name} ${dead ? 'no ha sobrevivido' : 'volvió con heridas'} y hubo que dejar parte de la carga.`);
      } else txt.push('El viaje fue bien.');
      const loot = {}; for (const k in S.loot) loot[k] = Math.round(S.loot[k] * mul * (.85 + R() * .4)); this.give(loot);
      if (S.person && R() < S.person) { const p = this.person(); p.hp = 45; txt.push(`Encontraron a ${p.name} con vida (${JOBS[p.job].toLowerCase()}) y se une a la colonia.`); }
      const back = team.filter(p => s.people.includes(p)).map(p => p.name); s.event = { title: S.n, text: `${!back.length ? 'El rover ha vuelto sin nadie a bordo.' : `${back.join(' y ')} ${back.length > 1 ? 'han' : 'ha'} vuelto.`} ${txt.join(' ')}`, loot, ch: null };
      this.fx.push({ k: 'rover' }, { k: 'event' }); while (s.sites.length < 3) this.newSite(); return;
    }
  }
  events() {
    const s = this.s; if (s.event) return;
    if (s.t > s.nextPod) {
      const ant = this.countOn('antenna'); s.nextPod = s.t + (ant ? 56 : 90) * (.8 + R() * .4);
      const n = 1 + (R() < .45 ? 1 : 0) + (ant && R() < .3 ? 1 : 0);
      s.event = { id: 'pod', n }; this.fx.push({ k: 'event' }); return;
    }
    if (s.t > s.nextEvent) { s.nextEvent = s.t + 34 + R() * 30; const ok = Object.keys(EVENTS).filter(k => k !== 'pod' && k !== s.lastEv && (!EVENTS[k].if || EVENTS[k].if(this))); const id = pick(ok); if (id) { s.lastEv = id; s.event = { id, who: some(this)?.id }; this.fx.push({ k: 'event' }); } }
  }
  eventView() {
    const e = this.s.event; if (!e) return null; if (!e.id) return { title: e.title, text: e.text, loot: e.loot, ch: [{ l: 'Seguir' }] };
    const E = EVENTS[e.id]; return { title: E.title, text: E.text(this, e), ch: E.ch(this, e) };
  }
  choose(i) {
    const e = this.s.event; if (!e) return; const c = this.eventView().ch[i]; if (c.cost && !this.afford(c.cost)) return;
    if (c.cost) for (const k in c.cost) this.s.res[k] -= c.cost[k];
    this.s.event = null; const r = c.do?.(); if (r) this.s.event = { title: this.lastTitle || 'Resultado', text: r, loot: null };
  }
}
const some = sim => pick(sim.s.people.filter(p => !p.away)) || sim.s.people[0];
const who = (g, e) => g.s.people.find(p => p.id === e.who) || some(g) || { name: 'Alguien' }; // siempre la misma persona durante todo el suceso
const mood = (sim, d) => sim.s.people.forEach(p => p.mo = clamp(p.mo + d, 0, 100));
export const EVENTS = {
  pod: { title: 'Cápsula de emergencia', text: (g, e) => `Una cápsula pide permiso para aterrizar. Dentro hay ${e.n === 1 ? 'una persona' : e.n + ' personas'}. Ahora sois ${g.s.people.length} y tenéis ${g.house} camas.`, ch: (g, e) => [
    { l: 'Acogerles', do: () => { const a = []; for (let i = 0; i < e.n; i++) { const p = g.person(); p.hp = 70; a.push(`${p.name} (${JOBS[p.job].toLowerCase()})`); } mood(g, 5); g.give({ food: 5 }); return `Bienvenida a la colonia: ${a.join(', ')}. Traían unas raciones.`; } },
    { l: 'No podemos con más gente', do: () => { mood(g, -14); return 'La cápsula sigue su rumbo en silencio. Nadie habla en la cena.'; } }] },
  fuga: { title: 'Fuga en los tanques', if: g => g.s.res.oxygen > 15, text: () => 'Una junta se ha roto y el oxígeno se escapa hacia el exterior.', ch: (g, e) => [
    { l: 'Cambiar la junta', cost: { parts: 5 }, do: () => 'Reparado en minutos. No se ha perdido casi nada.' },
    { l: 'Salir a taparla a mano', do: () => { const p = who(g, e); if (R() < .55) return `${p.name} lo consigue con cinta y mucha sangre fría.`; g.give({ oxygen: -15 }); return g.hurt(p, 40, 'fuga de oxígeno') ? `${p.name} logra taparla, pero ya no vuelve. Se pierden 15 de oxígeno.` : `${p.name} logra taparla, pero vuelve con heridas y se pierden 15 de oxígeno.`; } },
    { l: 'Cerrar el tanque', do: () => { g.give({ oxygen: -g.s.res.oxygen * .4 }); return 'Se pierde el 40 % del oxígeno, pero nadie corre peligro.'; } }] },
  plaga: { title: 'Hongos en el invernadero', if: g => g.count('green'), text: () => 'Una mancha gris avanza por las hojas. Si llega a las raíces, adiós cosecha.', ch: g => [
    { l: 'Quemar lo infectado', do: () => { g.give({ food: -g.s.res.food * .35 }); return 'Se pierde un tercio de la comida, pero la plaga termina aquí.'; } },
    { l: 'Buscar una cura', cost: { sci: 10 }, do: () => { g.give({ food: 8 }); return 'La cura funciona, y las plantas crecen con más fuerza.'; } },
    { l: 'Comerlo igualmente', do: () => { if (R() < .4) return 'Sabe a cartón mojado, pero nadie enferma.'; g.s.people.forEach(p => { p.hp = Math.max(8, p.hp - 25); }); return 'Mala idea. Toda la colonia pasa la noche enferma.'; } }] },
  pelea: { title: 'Tensión en el comedor', if: g => g.s.people.length > 3, text: (g, e) => `${who(g, e).name} acusa a los demás de acaparar raciones. Los gritos se oyen por la radio.`, ch: g => [
    { l: 'Repartir una cena especial', cost: { food: 10 }, do: () => { mood(g, 16); return 'Risas, música y una partida de cartas. Hacía falta.'; } },
    { l: 'Imponer disciplina', do: () => { mood(g, -8); return 'Se hace el silencio. El problema sigue ahí, pero todos trabajan.'; } }] },
  musica: { title: 'Mensaje de la Tierra', text: () => 'Llega un paquete de datos con 22 minutos de retraso: vídeos de las familias.', ch: g => [
    { l: 'Parar y verlos juntos', do: () => { mood(g, 20); return 'Hay lágrimas y abrazos. Mañana se trabajará mejor.'; } },
    { l: 'Usar el ancho de banda para datos', do: () => { mood(g, -6); g.give({ sci: 14 }); return 'Los datos orbitales suman 14 de ciencia.'; } }] },
  fosil: { title: 'Algo en la roca', text: (g, e) => `${who(g, e).name} encuentra una estructura en espiral. Podría ser un fósil.`, ch: (g, e) => [
    { l: 'Estudiarlo con cuidado', do: () => { g.give({ sci: 20 }); mood(g, 6); return 'No es concluyente, pero da 20 de ciencia y mucho de qué hablar.'; } },
    { l: 'Excavar toda la zona', do: () => { if (R() < .5) { g.give({ metal: 35 }); return 'Bajo la espiral había una veta: 35 de metal.'; } const p = who(g, e); return g.hurt(p, 30, 'derrumbe') ? `El suelo cede y ${p.name} no logra salir.` : `El suelo cede. ${p.name} sale con heridas.`; } }] },
  corto: { title: 'Cortocircuito', if: g => g.batt > 60, text: () => 'Salen chispas del cuadro principal. Huele a plástico quemado.', ch: g => [
    { l: 'Cambiar el cuadro', cost: { parts: 4 }, do: () => 'Como nuevo.' },
    { l: 'Cortar la corriente', do: () => { g.s.energy *= .15; return 'Fuego apagado, pero las baterías se quedan casi vacías.'; } }] },
  satelite: { title: 'Satélite a la deriva', text: () => 'Un satélite antiguo caerá cerca. Podéis desviarlo hacia una zona accesible.', ch: g => [
    { l: 'Hacer que caiga cerca', do: () => { if (R() < .65) { g.give({ parts: 14, metal: 15 }); return 'Impacto limpio a 300 metros: 14 piezas y 15 de metal.'; } const b = pick(g.s.buildings); b.hp = Math.max(15, b.hp - 50); return `Demasiado cerca. Daños serios en: ${TYPES[b.type].name}.`; } },
    { l: 'Alejarlo', do: () => 'Cruza el cielo como una estrella fugaz. Precioso.' }] },
  cumple: { title: 'Un cumpleaños', if: g => g.s.people.length > 2, text: (g, e) => `Hoy es el cumpleaños de ${who(g, e).name}. Ha intentado que nadie se entere.`, ch: g => [
    { l: 'Hacer una tarta', cost: { food: 8 }, do: () => { mood(g, 15); return 'Sabe a patata, pero lleva una vela de verdad. Hay canciones hasta tarde.'; } },
    { l: 'Felicitar y seguir', do: () => { mood(g, 3); return 'Unas palmadas en la espalda y de vuelta al trabajo.'; } }] },
  vecinos: { title: 'Colonia Tianwen', if: g => g.sol > 5, text: () => 'Una colonia al otro lado del cráter propone un trueque por radio.', ch: g => [
    { l: 'Agua por piezas', cost: { water: 20 }, do: () => { g.give({ parts: 14 }); return 'Su dron deja 14 piezas y una nota con un dibujo de las dos bases.'; } },
    { l: 'Comida por metal', cost: { food: 14 }, do: () => { g.give({ metal: 38 }); return 'Su dron deja 38 de metal. «Aquí nadie sabe cocinar», dicen.'; } },
    { l: 'Hoy no', do: () => 'Quedan en volver a llamar.' }] },
  filtros: { title: 'Polvo en los filtros', if: g => g.sol > 2, text: () => 'El polvo fino ha atascado los filtros de aire. La gente tose.', ch: g => [
    { l: 'Cambiar los filtros', cost: { parts: 3 }, do: () => 'Aire limpio otra vez.' },
    { l: 'Limpiarlos a mano', do: () => { g.s.people.forEach(p => { p.hp = Math.max(10, p.hp - 10); }); return 'Funciona, pero todo el mundo pasa mala noche.'; } }] },
  luces: { title: 'Luces en la cresta', if: g => g.sol > 3, text: (g, e) => `${who(g, e).name} ha visto luces moverse en la cresta, tres noches seguidas.`, ch: (g, e) => [
    { l: 'Ir a mirar', do: () => { const p = who(g, e); if (R() < .6) { g.give({ parts: 9, sci: 8 }); return `Era una sonda vieja que aún parpadeaba. ${p.name} vuelve con 9 piezas y 8 de ciencia.`; } return g.hurt(p, 28, 'caída en la cresta') ? `${p.name} no regresa de la cresta.` : `No había nada, y ${p.name} resbala al bajar. Vuelve con heridas.`; } },
    { l: 'Cerrar las persianas', do: () => { mood(g, -4); return 'Nadie habla del tema, pero todos miran de reojo la ventana.'; } }] },
  flor: { title: 'La primera flor', if: g => g.count('green') || g.count('dome'), text: (g, e) => `${who(g, e).name} avisa a todos por radio: ha brotado una flor entre las patatas.`, ch: g => [
    { l: 'Dejarla crecer', do: () => { mood(g, 12); return 'Le ponen nombre. Hay turnos para regarla.'; } },
    { l: 'Analizarla', do: () => { g.give({ sci: 16 }); return 'Se ha adaptado a la luz de Marte: 16 de ciencia.'; } }] },
  crecida: { title: 'Crecida', if: g => g.s.terra?.water > 30, text: () => 'El deshielo baja por la ladera más rápido de lo previsto y va directo a la base.', ch: g => [
    { l: 'Levantar un dique', cost: { metal: 30 }, do: () => { g.s.terra.water = Math.min(100, g.s.terra.water + 3); return 'El agua rodea la base y encuentra un cráter. Mañana será un lago.'; } },
    { l: 'Poner sacos y rezar', do: () => { if (R() < .5) return 'Los sacos aguantan. Las botas de todo el mundo, no.'; const L = [...g.s.buildings].sort(() => R() - .5).slice(0, 3); for (const b of L) b.hp = Math.max(18, b.hp - 45); return `El agua entra en ${L.length} edificios. Se secarán, pero toca reparar.`; } }] },
  brote: { title: 'Nadie ha plantado esto', if: g => g.s.terra?.life > 12, text: (g, e) => `${who(g, e).name} ha encontrado una planta que no sale en ningún catálogo. Tiene las hojas rojas y crece en espiral.`, ch: g => [
    { l: 'Dejarla en paz', do: () => { g.s.terra.life = Math.min(100, g.s.terra.life + 5); mood(g, 6); return 'A la semana hay cien más. Marte también quiere opinar.'; } },
    { l: 'Llevarla al laboratorio', do: () => { g.give({ sci: 30 }); return 'Su ADN no se parece a nada: 30 de ciencia y muchas preguntas.'; } }] },
  bano: { title: 'Día de playa', if: g => g.s.terra?.water > 50 && g.s.terra.heat > 50, text: (g, e) => `${who(g, e).name} ha metido los pies en el lago. Dice que el agua está «casi buena».`, ch: g => [
    { l: 'Todo el mundo al agua', do: () => { mood(g, 25); return 'Es el primer baño al aire libre en la historia de Marte. Está helada. A nadie le importa.'; } },
    { l: 'Analizar el agua antes', do: () => { g.give({ sci: 14, water: 20 }); return 'Es potable: 20 de agua y 14 de ciencia. El baño, mañana.'; } }] },
  colonos: { title: 'Una nave llena', if: g => g.s.terra?.air > 40 && g.house > g.s.people.length, text: g => `En la Tierra han visto las nubes con un telescopio. Tres familias quieren venir. Ahora sois ${g.s.people.length} y tenéis ${g.house} camas.`, ch: g => [
    { l: 'Que vengan', do: () => { const n = Math.min(4, Math.max(1, g.house - g.s.people.length)); for (let i = 0; i < n; i++) g.person(); g.give({ food: 12 }); g.s.terra.seeds = Math.min(20, g.s.terra.seeds + 6); mood(g, 8); return `Bajan ${n === 1 ? 'una persona' : n + ' personas'} con maletas pequeñas y una caja de semillas: 6 brotes más.`; } },
    { l: 'Todavía no', do: () => 'Lo entienden. Preguntan si pueden mandar libros.' }] },
  idea: { title: 'Una idea a las tres de la mañana', if: g => g.s.people.length > 3 && g.count('factory'), text: (g, e) => `${who(g, e).name} no puede dormir y ha rediseñado media fábrica en una servilleta.`, ch: g => [
    { l: 'Probarlo', cost: { metal: 15 }, do: () => { if (R() < .7) { g.give({ parts: 18 }); return 'Funciona a la primera: 18 piezas.'; } return 'Hace mucho ruido y nada más. Al menos lo habéis intentado.'; } },
    { l: 'Mañana lo vemos', do: () => 'La servilleta acaba en el corcho de la cocina.' }] },
};
