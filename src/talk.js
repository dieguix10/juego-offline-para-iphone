// Escenas en pantalla: conversaciones con respuestas, rótulos de acto, subtítulos de cine y el diario.
import { ACTS, STORY } from './story.js';
import { BOND, CASTING, SCENES, TAPES, TRUST, epilogue, speaks } from './script.js';
import { blip, play } from './audio.js';
const $ = q => document.querySelector(q), wait = t => new Promise(r => setTimeout(r, t));
const COL = { ARES: '#6ec1ff', MADRE: '#ff6257', Nadia: '#ffb27a', Bruno: '#5fe08a', Irina: '#c0a8ff', Vega: '#f1f4f4', Tierra: '#86d8ff' };
const TIMES = ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'];
const CUTS = { '!llega': 'arrive', '!guardian': 'guard', '!cae': 'collapse', '!reina': 'swarm', '!antena': 'signal', '!luces': 'lights' }, FAST = ['!llega', '!guardian', '!cae', '!reina']; // las de FAST no esperan a que haya calma
export class Teller {
  constructor(o) { Object.assign(this, o); this.now = null; this.late = null; $('#talk').addEventListener('click', e => { if (!e.target.closest('button')) this.next(); }); } // o: { faces(), game() → {adv, sim, view}, clear(), save() }
  get on() { return !!this.now; }
  get mood() { return this.now?.soft ? 'soft' : this.now?.k === 'cut' ? 'dung' : null; }
  reset() { this.now?.stop?.(); this.now = null; this.late = null; for (const k of ['#talk', '#cine', '#card']) $(k).hidden = true; document.body.classList.remove('scene', 'dim'); $('#talk .ask').innerHTML = ''; $('#talk').classList.remove('q', 'full'); this.black(0, 0); this.cap(); this.view?.av.sv.talk(null); }
  get adv() { return this.game().adv; }
  get view() { return this.game().view; }
  face(n) { const f = this.faces(); return n === 'MADRE' ? '<span class="face mother"></span>' : n === 'ARES' ? '<span class="face ares"></span>' : n === 'Tierra' ? '<span class="face earth"></span>' : `<img class="face" style="background:${COL[n] || '#6ec1ff'}" src="${f[CASTING[n]] || f.ing}" alt="">`; }
  black(v, t = .8) { const e = $('#fade'); e.style.transition = t ? `opacity ${t}s` : 'none'; e.style.opacity = v; }
  flash(v) { const e = $('#flash'); e.style.transition = 'none'; e.style.opacity = v; void e.offsetWidth; e.style.transition = 'opacity .9s'; e.style.opacity = 0; }
  open(o) { this.now = o; this.clear(); document.body.classList.add('scene'); }
  close(id) { this.now = null; for (const k of ['#talk', '#cine', '#card']) $(k).hidden = true; document.body.classList.remove('scene', 'dim'); this.view.av.sv.talk(null); if (id) { this.adv?.told(id); this.save(); } }
  cap(who, m) { const e = $('#cap'); e.className = who ? 'who' : ''; e.innerHTML = m ? (who ? `<b style="color:${COL[who] || '#f1f4f4'}">${who}</b>` : '') + m : ''; if (m) { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; if (who) blip(who, 5); } }
  // --- lo siguiente que hay que contar
  chapter(M) { const i = STORY.indexOf(M), P = STORY[i - 1], q = this.adv.h.q, put = x => { if (!q.includes(x)) q.push(x); }; if (P && P.a !== M.a) put('#' + M.a); if (P?.id === 'reactor') put('!luces'); if (M.night) put('!noche'); if (M.talk) put(M.talk); this.late = M.say || null; }
  tick(free) {
    const A = this.adv; if (this.now) return; if (!A || !free || A.run) return; const id = A.h.q.find(q => FAST.includes(q)) || A.h.q[0]; if (!id) { if (this.late) { const l = this.late; this.late = null; this.radio(...l); } return; }
    if (FAST.includes(id)) return this.short(id); if (!A.d && (A.combat > 1.6 || A.foes.some(e => e.on && Math.hypot(e.x - A.x, e.z - A.z) < 20))) return; if (id === '!caida') return this.fall(); if (CUTS[id]) { if ((id === '!antena' || id === '!luces') && A.d) return; return this.short(id); } if (id === '!noche') return this.night(); if (id[0] === '#') return this.card(+id[1]); if (!SCENES[id]) { A.told(id); return; } this.scene(id);
  }
  // --- cine
  cut(run) { $('#cine').hidden = false; run({ line: (w, m) => this.cap(w, m), black: v => this.black(v, 0), flash: v => this.flash(v), sound: play }); }
  fall() { this.black(1, 0); this.cap(); this.open({ k: 'cut', skip: () => this.view.av.sv.skip() }); this.cut(ui => this.view.av.sv.intro({ ...ui, done: async () => { this.black(1, 0); this.cap(); const n = this.now; n.skip = null; $('#cine').hidden = true; await wait(700); if (this.now === n) { this.view.av.sv.wake(); this.close('!caida'); } } })); requestAnimationFrame(() => this.black(0, 1.6)); }
  async night() {
    const n = { k: 'cut' }; this.black(1, .7); this.cap(); this.open(n); await wait(750); if (this.now !== n) return; const A = this.adv, sv = this.view.av.sv; A.nightfall(); this.view.t.set(A.x, 0, A.z); const T = [.3, 3.6, 8.6]; n.skip = () => sv.skip();
    this.cut(ui => sv.night({ ...ui, lines: SCENES.noche.L.map((l, i) => [T[i], ...l]), done: () => { this.cap(); this.black(1, 0); A.told('noche'); this.close('!noche'); this.look(-A.foes.reduce((s, e) => s + e.x, 0), -A.foes.reduce((s, e) => s + e.z, 0)); setTimeout(() => this.black(0, .8), 60); } })); this.black(0, .8);
  }
  place(n, m) { const e = $('#card'); if (!n) { e.hidden = true; return; } e.className = 'place'; e.innerHTML = `<h2>${n}</h2><p>${m || ''}</p>`; e.hidden = false; }
  async short(id) { // escena corta en mitad de la partida
    const n = { k: 'cut' }, sv = this.view.av.sv, soft = id === '!antena' || id === '!luces', out = () => { this.cap(); this.place(); if (soft) { this.black(1, 0); setTimeout(() => this.black(0, .7), 60); } this.close(id); if (id === '!guardian' || id === '!reina') { const e = this.adv?.foes.find(e => e.k === (id === '!reina' ? 'queen' : 'boss')); if (e) this.look(this.adv.x - e.x, this.adv.z - e.z); } if (id === '!reina') this.adv.bark('reina'); };
    this.cap(); this.open(n); if (soft) { this.black(1, .4); await wait(430); if (this.now !== n) return; } n.skip = () => sv.skip(); $('#cine').hidden = false; const ok = sv[CUTS[id]]({ line: (w, m) => this.cap(w && !speaks(this.adv.g.s, w) ? 0 : w, w && !speaks(this.adv.g.s, w) ? '' : m), black: v => this.black(v, 0), flash: v => this.flash(v), sound: play, place: (a, b) => this.place(a, b), done: out }); if (ok === false) return out(); if (soft) this.black(0, .6);
  }
  look(x, z) { if (x || z) this.view.yaw = Math.atan2(x, z); } // cámara detrás del personaje, mirando a lo que importa
  async card(a) {
    const n = { k: 'card', a }; let go; n.skip = () => go(); this.open(n); const e = $('#card'); e.className = a ? '' : 'solid'; e.innerHTML = `<p class="kick">Acto ${TIMES[a].toLowerCase()}</p><h2>${ACTS[a]}</h2>`; e.hidden = false; play('card'); await Promise.race([wait(3400), new Promise(r => { go = r; })]); if (this.now !== n) return; e.hidden = true; this.close('#' + a); if (!a) this.black(0, 1.8);
  }
  // --- conversaciones
  scene(id, again) {
    const S = SCENES[id], A = this.adv, s = A.g.s, L = S.L.filter(l => l.q || !l[0] || speaks(s, l[0])); if (again) { const i = L.findIndex(l => l.q); if (i >= 0) { const o = L[i].q[A.h.seen[id]]; L.splice(i, 1, ...(o ? [['Tú', o.l], ...o.L.filter(l => !l[0] || speaks(s, l[0]))] : [])); } }
    this.talk({ id, L, soft: S.soft, again, title: again ? S.t : '', npc: again ? null : A.cast.find(c => S.L.some(l => l[0] === c.who) && Math.hypot(c.x - A.x, c.z - A.z) < 7)?.who });
  }
  talk(o) { // o: { id, L, npc, done }
    this.open({ k: 'talk', i: -1, ...o }); if (o.dim || o.again) document.body.classList.add('dim'); $('#talk').hidden = false; $('#talk header').textContent = o.title || ''; if (!o.again && !o.dim && this.view.person) this.view.av.sv.talk(null, o.npc || 0), this.cam = true; else this.cam = false; this.next();
  }
  tape(n, again) { const t = TAPES[n], h = this.adv.h; this.talk({ k: 'talk', L: [[t.w, `«Día ${t.d}. ${t.m}»`]], title: `Grabación de Hermes, ${h.tapes.length} de ${TAPES.length}`, tape: 1, again, dim: again }); }
  epilogue(done) { this.talk({ L: epilogue(this.adv.g.s), soft: 1, dim: 1, done }); }
  next() {
    const n = this.now; if (n?.k !== 'talk') return; if (n.txt && n.c < n.txt.length) { n.c = 1e4; this.type(0); return; } if (n.ask) return; const l = n.L[++n.i]; if (!l) return this.end();
    if (n.id === 'despertar' && n.i === 1) this.view.av.sv.rise = true; const e = $('#talk .say');
    if (l.q) { n.ask = l.q; n.txt = null; $('#talk .ask').innerHTML = l.q.map((o, i) => `<button data-c="${i}">${o.l}${o.h ? `<small>${o.h}</small>` : ''}</button>`).join(''); $('#talk').classList.add('q'); this.view.av.sv.who = null; return; }
    const [w, m] = l; $('#talk').classList.toggle('nar', !w); $('#talk .pic').innerHTML = !w ? '' : n.tape ? this.face(w === 'MADRE' ? w : 'Tomás') : this.face(w); $('#talk .nm').textContent = w || ''; $('#talk .nm').style.color = COL[w] || ''; e.innerHTML = '<span></span><i></i>'; n.txt = m; n.c = 0; n.who = w; $('#talk .bond').textContent = ''; $('#talk').classList.remove('full'); this.view.av.sv.who = w; this.type(0);
  }
  type(dt) { // el texto se escribe solo; un toque lo completa
    const n = this.now; if (n?.k !== 'talk' || !n.txt || n.c > n.txt.length && n.full === n.i) return; const o = Math.floor(n.c); n.c = Math.min(n.txt.length + 1, n.c + dt * (n.who ? 52 : 44)); const c = Math.floor(n.c), [a, b] = $('#talk .say').children; a.textContent = n.txt.slice(0, c); b.textContent = n.txt.slice(c); if (n.who && Math.floor(c / 4) !== Math.floor(o / 4) && c < n.txt.length) blip(n.who); if (c >= n.txt.length) { n.full = n.i; $('#talk').classList.add('full'); this.view.av.sv.who = null; }
  }
  pick(i) { const n = this.now, o = n?.ask?.[i]; if (!o) return; n.ask = null; $('#talk .ask').innerHTML = ''; $('#talk').classList.remove('q'); this.adv.answer(n.id, i); n.L.splice(n.i + 1, 0, ...o.L.filter(l => !l[0] || speaks(this.adv.g.s, l[0]))); this.next(); }
  liked(n, full) { const m = full ? `${n} confía del todo en ti` : `${n} lo recordará`; if (this.now?.k === 'talk') { setTimeout(() => { $('#talk .bond').textContent = m; }, 0); return true; } return false; }
  skip() { const n = this.now; if (!n) return; if (n.k !== 'talk') return n.skip?.(); const q = n.L.findIndex((l, i) => i > n.i && l.q); if (n.id === 'despertar') this.view.av.sv.rise = true; if (n.ask) return; n.txt = null; if (q < 0) return this.end(); if (q - 1 > n.i) { n.i = q - 2; this.next(); } n.c = 1e4; n.txt ??= ''; this.type(0); n.i = q - 1; this.next(); }
  async end() {
    const n = this.now; if (n.done) { this.close(); return n.done(); } if (n.again || !n.id) return this.close();
    if (n.id === 'nadia') { this.black(1, .6); n.txt = null; n.i = 1e3; n.k = 'cut'; await wait(700); if (this.now !== n) return; this.adv.home(); this.view.t.set(this.adv.x, 0, this.adv.z); this.close(n.id); this.black(0, 1.2); return; } // de vuelta en la base
    this.close(n.id); if (n.id === 'despertar') this.look(this.adv.x, this.adv.z);
  }
  // --- diario
  diary(head) {
    const A = this.adv, h = A.h, s = A.g.s, M = STORY[s.mission], a = M?.a ?? ACTS.length - 1, dots = n => `<span class="tr" aria-label="${n} de ${TRUST}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`, known = { ARES: 1, Nadia: h.f.capsula, Bruno: h.f.azul, Irina: h.f.hermes };
    const who = Object.keys(BOND).filter(n => known[n]).map(n => { const b = h.bond[n] || 0, dead = (s.gone || []).includes(n); return `<div class="row">${this.face(n)}<span class="g"><b>${n}</b>${dead ? '' : dots(b)}<small>${dead ? 'Ya no está. Su nombre sigue en el casco de la nave.' : b >= TRUST ? BOND[n] : `Si confía en ti: ${BOND[n][0].toLowerCase()}${BOND[n].slice(1)}`}</small></span></div>`; }).join('');
    const talks = Object.keys(SCENES).filter(k => k in h.seen).map(k => `<button data-re="${k}">${SCENES[k].t}</button>`).join(''), tp = TAPES.map((t, n) => h.tapes.includes(n) ? `<button data-tape="${n}">Día ${t.d}<small>${t.w}</small></button>` : '').join('');
    return head('Diario') + `<div class="body"><p class="kick2">${s.terra ? 'Después del final' : `Acto ${TIMES[a].toLowerCase()}`}</p><h3 class="first">${s.terra ? 'Marte verde' : ACTS[a]}</h3>${M ? `<p class="sum"><b>${M.t}.</b> ${M.d}</p>` : ''}<h3>Confianza</h3>${who}<h3>Voces de Hermes<small>${h.tapes.length} de ${TAPES.length}. Las cuatro de fuera brillan en rosa en el mapa cuando estás cerca.</small></h3>${tp ? `<div class="chips dia">${tp}</div>` : '<p class="sum">Todavía no has encontrado ninguna grabación.</p>'}${talks ? `<h3>Conversaciones</h3><div class="chips dia">${talks}</div>` : ''}</div>`;
  }
}
