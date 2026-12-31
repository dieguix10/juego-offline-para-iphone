// Partidas guardadas: tres ranuras en el móvil y un código para copiarlas a otro sitio.
import { GRID, JOBS, SITES, TECHS, TYPES } from './data.js';
import { ASKS } from './asks.js';
import { EVENTS, WEATHER } from './sim.js';
import { migrate } from './story.js';
import { SCENES, TAPES } from './script.js';

const KEYS = ['save', 'save2', 'save3']; // la primera es la de siempre: así se conservan las partidas antiguas
const read = k => { try { return JSON.parse(localStorage.getItem('ares.' + k)); } catch { return null; } };
export const store = {
  get: read,
  set(k, v) { try { localStorage.setItem('ares.' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('ares.' + k); } catch { /* sin almacenamiento */ } },
};

const num = (v, d = 0) => Number.isFinite(v) ? v : d, list = v => Array.isArray(v) ? v : [];
// Revisa una partida y arregla o quita lo que no encaje, para que nunca deje el juego colgado. Devuelve null si no es una partida.
export function check(s) {
  if (!s || typeof s !== 'object' || s.v !== 1 || !s.res || !Array.isArray(s.people) || !Array.isArray(s.buildings)) return null;
  const inGrid = (o, n) => Number.isInteger(o.x) && Number.isInteger(o.z) && o.x >= 0 && o.z >= 0 && o.x + n <= GRID && o.z + n <= GRID;
  s.buildings = s.buildings.filter(b => b && Object.hasOwn(TYPES, b.type) && inGrid(b, TYPES[b.type].size)); if (!s.buildings.some(b => b.type === 'lander')) return null;
  for (const b of s.buildings) { b.hp = num(b.hp, 100); b.prog = num(b.prog, 1); if (b.lv != null) b.lv = Math.max(1, Math.min(3, Math.floor(num(b.lv, 1)))); if (b.up != null) b.up = Math.max(0, num(b.up)); }
  s.people = s.people.filter(p => p && Object.hasOwn(JOBS, p.job) && typeof p.name === 'string'); if (!s.people.length) return null;
  s.exps = list(s.exps).filter(e => e && SITES[e.k] && Array.isArray(e.team)); s.sites = list(s.sites).filter(x => x && SITES[x.k] && Number.isFinite(x.x) && Number.isFinite(x.y));
  for (const p of s.people) { p.name = p.name.slice(0, 24); p.hp = Math.min(s.hero?.rift && p.id === s.hero.pid ? 220 : 100, num(p.hp, 100)); p.mo = num(p.mo, 60); if (p.b && !s.buildings.some(b => b.id === p.b)) p.b = 0; if (p.away && !s.exps.some(e => e.id === p.away)) p.away = 0; }
  for (const k of ['oxygen', 'water', 'food', 'metal', 'parts', 'sci']) s.res[k] = Math.max(0, num(s.res[k]));
  s.t = num(s.t, 7); s.energy = Math.max(0, num(s.energy)); s.mission = Math.max(0, Math.floor(num(s.mission))); s.nid = Math.max(num(s.nid, 1), 1 + Math.max(0, ...s.buildings.map(b => num(b.id)), ...s.people.map(p => num(p.id)), ...s.sites.map(x => num(x.id)), ...s.exps.map(x => num(x.id))));
  s.techs = list(s.techs).filter(t => Object.hasOwn(TECHS, t)); s.deposits = list(s.deposits).filter(d => d && (d.k === 'ice' || d.k === 'ore')); s.meteors = list(s.meteors).filter(m => m && Number.isFinite(m.t1));
  s.log = list(s.log).filter(l => l && typeof l.m === 'string').map(l => ({ t: num(l.t), m: l.m, k: ['bad', 'good'].includes(l.k) ? l.k : 'info' }));
  s.stats = { exp: 0, dead: 0, shot: 0, built: 0, ...s.stats }; s.asks = list(s.asks).filter(a => a && Object.hasOwn(ASKS, a.k) && (s.hero || !ASKS[a.k].hero) && s.people.some(p => p.id === a.p)); if (s.nextAsk != null) s.nextAsk = Math.min(num(s.nextAsk, s.t + 16), s.t + 50); s.power ??= { gen: 0, dem: 0 }; s.rate ??= {}; if (!['facil', 'normal', 'dura'].includes(s.diff)) s.diff = 'normal'; s.over = null;
  if (s.terra) { const T = s.terra; for (const k of ['heat', 'water', 'air', 'life']) T[k] = Math.max(0, Math.min(100, num(T[k]))); T.seeds = Math.max(0, Math.min(20, num(T.seeds))); T.rain = Math.max(0, num(T.rain)); T.trees = list(T.trees).filter(t => Array.isArray(t) && t.length > 3 && t.every(Number.isFinite)).slice(0, 220); } if (s.weather && !WEATHER[s.weather.type]) s.weather = null; if (s.next && !WEATHER[s.next.type]) s.next = null; if (!s.weather && !s.next) s.next = { type: 'dust', at: s.t + 30 };
  if (s.event?.id && !Object.hasOwn(EVENTS, s.event.id)) s.event = null;
  if (s.hero) { const h = s.hero; if (!s.people.some(p => p.id === h.pid)) { h.pid = s.people[0].id; s.people[0].hero = true; } h.nodes = list(h.nodes); h.f ??= {}; h.sk ??= {}; h.bag ??= {}; h.st = { scrap: 0, ice: 0, kills: 0, mined: 0, ...h.st }; h.own = list(h.own); if (!h.own.includes('pistol')) h.own.push('pistol'); if (!h.own.includes(h.w)) h.w = 'pistol'; if (h.rift && (!Number.isFinite(h.rift.n) || !h.rift.pk || !h.rift.up || !h.rift.loot)) h.rift = null; h.en = Math.max(0, Math.min(100, num(h.en, 0))); if (h.evT != null) h.evT = Math.min(num(h.evT, 60), 300); if (h.ev && (!['drop', 'star', 'beacon'].includes(h.ev.k) || !['x', 'z', 't', 'st'].every(k => Number.isFinite(h.ev[k])) || Math.abs(h.ev.x) > 122 || Math.abs(h.ev.z) > 122)) h.ev = null;
    migrate(s); if (h.ant != null) h.ant = Math.max(0, Math.min(100, num(h.ant, 0))); if (h.pal != null && typeof h.pal !== 'string') h.pal = null; if (h.walk && typeof h.walk !== 'object') h.walk = {}; h.seen = Object.fromEntries(Object.entries(h.seen || {}).filter(([k, v]) => Object.hasOwn(SCENES, k) && Number.isInteger(v))); h.q = list(h.q).filter(k => Object.hasOwn(SCENES, k) || /^(#[0-4]|!caida|!noche|!llega|!antena|!luces)$/.test(k)); h.tapes = [...new Set(list(h.tapes).filter(n => TAPES[n]))]; h.bond = Object.fromEntries(Object.entries(h.bond || {}).filter(([, v]) => Number.isFinite(v))); }
  return s;
}
export const slots = {
  n: KEYS.length,
  get: i => check(read(KEYS[i])),
  set: (i, s) => store.set(KEYS[i], s),
  del: i => store.del(KEYS[i]),
  all: () => KEYS.map((_, i) => slots.get(i)),
};

// --- código de partida: texto comprimido que se puede pegar en Notas o en un mensaje
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); };
const un64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
const pipe = async (u, t) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());
export async function toCode(s) {
  const u = new TextEncoder().encode(JSON.stringify(s));
  try { return 'ARES1.' + b64(await pipe(u, new CompressionStream('deflate-raw'))); } catch { return 'ARES0.' + b64(u); }
}
export async function fromCode(t) {
  const m = /ARES([01])\.([\w-]+)/.exec(String(t).replace(/\s+/g, '')); if (!m) return null;
  try { let u = un64(m[2]); if (m[1] === '1') u = await pipe(u, new DecompressionStream('deflate-raw')); return check(JSON.parse(new TextDecoder().decode(u))); } catch { return null; }
}
