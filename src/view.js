import * as THREE from 'three';
import { GRID, TYPES } from './data.js';
import { BUILD, M, roverModel, personModel } from './models.js';
import { height, noise, hash, ROCKS, w2 } from './terrain.js';
import { AdvView } from './advview.js';
export { w2 };
const C = GRID / 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const KEYS = [ // hora, cielo alto, horizonte, luz, intensidad, ambiente
  [0, 0x070510, 0x1a0f1c, 0x8fa4e0, .55, .55], [5, 0x0d0a1c, 0x2b1a2c, 0x8fa4e0, .55, .55], [6.3, 0x4a4a6b, 0x86b4d6, 0xbcd6f5, 1.2, .8],
  [8.5, 0xa8694c, 0xe0a57c, 0xffe3c4, 2.9, 1.15], [13, 0xb57650, 0xe8b288, 0xfff0dc, 3.4, 1.3], [16.5, 0x9c5d46, 0xe09a72, 0xffd2a4, 2.7, 1.1],
  [18, 0x3c3f66, 0x6fa9d8, 0xa8cdf5, 1.3, .8], [19.6, 0x0f0c22, 0x2c1f38, 0x8fa4e0, .55, .6], [24, 0x070510, 0x1a0f1c, 0x8fa4e0, .55, .55]];
const c1 = new THREE.Color(), c2 = new THREE.Color(), V = new THREE.Vector3();

export class View {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(42, 1, .5, 420); this.scene.fog = new THREE.Fog(0xe0a57c, 45, 190);
    this.t = new THREE.Vector3(0, 0, 0); this.goal = this.t.clone(); this.yaw = .7; this.dist = 30; this.gdist = 30; this.pitch = .85; this.shake = 0; this.time = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .05;
    this.hemi = new THREE.HemisphereLight(0xffd8b8, 0x7a4030, 1); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.out = new THREE.Group(); this.scene.add(this.out); this.world = new THREE.Group(); this.out.add(this.world);
    this.sky(); this.ground(); this.particles();
    this.b = new Map(); this.p = new Map(); this.m = new Map(); this.trucks = []; this.beams = []; this.ray = new THREE.Raycaster();
    this.glowT = this.glowTex(); this.addGhost(); this.av = new AdvView(this); this.person = false; this.k = 0; this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 50 : 38; this.cam.updateProjectionMatrix(); }
  glowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  sky() {
    this.skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: new THREE.Vector3(0, 1, 0) }, g: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,g,s;varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(b,a,pow(min(h*1.9,1.),.55));float k=max(dot(n,s),0.);c+=g*(pow(k,900.)*3.+pow(k,14.)*.35);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 14), m); this.out.add(this.dome);
    const p = []; for (let i = 0; i < 900; i++) { V.randomDirection(); V.y = Math.abs(V.y) + .03; V.normalize().multiplyScalar(280); p.push(V.x, V.y, V.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); this.out.add(this.stars);
    const mm = new THREE.MeshBasicMaterial({ color: 0xd9cfc8, fog: false, transparent: true }); this.moons = new THREE.Group(); const a = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 1), mm), b = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), mm); a.position.set(-120, 90, -200); b.position.set(110, 130, -190); this.moons.add(a, b); this.out.add(this.moons);
  }
  ground() {
    const g = new THREE.PlaneGeometry(300, 300, 130, 130).toNonIndexed(); g.rotateX(-H2); const p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(0xd8794c), B = new THREE.Color(0xb85c3a), D = new THREE.Color(0xf0b07c);
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    for (let i = 0; i < p.count; i += 3) { const x = p.getX(i), z = p.getZ(i), n = noise(x * .07, z * .07), f = hash(x, z) * .14; c1.copy(B).lerp(A, clamp(n * 1.3 + f, 0, 1)).lerp(D, clamp(noise(x * .16 + 40, z * .16) * 1.5 - .85, 0, .8)); for (let j = 0; j < 3; j++) c1.toArray(col, (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.receiveShadow = true; this.out.add(m);
    const rg = new THREE.DodecahedronGeometry(1, 0), n = ROCKS.length, im = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), n), o = new THREE.Object3D();
    ROCKS.forEach((k, i) => { o.position.set(k.x, height(k.x, k.z) + k.s * .15, k.z); o.rotation.set(...k.r); o.scale.set(k.s, k.s * k.q[0], k.s * k.q[1]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c1.set(0x8a4530).lerp(D, k.c * .5)); });
    im.castShadow = im.receiveShadow = true; this.out.add(im);
    const pg = new THREE.InstancedMesh(rg, im.material, 260); for (let i = 0; i < 260; i++) { const s = rnd(.05, .16); o.position.set(rnd(-28, 28), .03, rnd(-28, 28)); o.scale.set(s, s * .6, s); o.rotation.y = rnd(0, 6); o.updateMatrix(); pg.setMatrixAt(i, o.matrix); pg.setColorAt(i, c1.set(0x7d3e2b).lerp(D, Math.random() * .3)); } this.out.add(pg);
  }
  particles() {
    const N = this.PN = 420; this.pp = new Float32Array(N * 3).fill(-99); this.pc = new Float32Array(N * 3); this.ps = new Float32Array(N); this.pd = Array.from({ length: N }, () => ({ l: 0 })); this.pi = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.ps, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, vertexShader: 'attribute float size;varying vec3 c;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=size*600./-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.1,d)*.75);\n#include <colorspace_fragment>\n}' });
    this.pts = new THREE.Points(g, mat); this.pts.frustumCulled = false; this.scene.add(this.pts);
    const D = 700, dp = new Float32Array(D * 3); for (let i = 0; i < D; i++) { dp[i * 3] = rnd(-40, 40); dp[i * 3 + 1] = rnd(0, 16); dp[i * 3 + 2] = rnd(-40, 40); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xf0b98c, size: .22, transparent: true, opacity: .15, depthWrite: false })); this.dust.frustumCulled = false; this.scene.add(this.dust); this.storm = 0;
  }
  puff(x, y, z, n, o = {}) { for (let k = 0; k < n; k++) { const i = this.pi = (this.pi + 1) % this.PN, s = o.v ?? 1, d = this.pd[i]; d.v = [rnd(-s, s), rnd(0, s) * (o.up ?? 1), rnd(-s, s)]; d.l = d.L = rnd(.5, 1) * (o.life ?? 1); d.s = (o.s ?? .3) * rnd(.6, 1.3); d.g = o.g ?? 0; this.pp.set([x, y, z], i * 3); c1.set(o.c ?? 0xd9935f); this.pc.set([c1.r, c1.g, c1.b], i * 3); } }
  addGhost() {
    this.ghost = new THREE.Group(); this.ghost.visible = false; this.scene.add(this.ghost);
    this.gm = new THREE.MeshBasicMaterial({ color: 0x39c0ff, transparent: true, opacity: .45, depthWrite: false }); this.gpad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-H2), this.gm); this.gpad.position.y = .06; this.ghost.add(this.gpad);
    this.grid = new THREE.GridHelper(GRID * 2 - 4, GRID - 2, 0xffffff, 0xffffff); this.grid.material.transparent = true; this.grid.material.opacity = .13; this.grid.position.y = .04; this.grid.visible = false; this.scene.add(this.grid);
    this.sel = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 40).rotateX(-H2), new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: .9, depthWrite: false })); this.sel.visible = false; this.sel.position.y = .1; this.scene.add(this.sel);
  }
  setGhost(type, x, z, ok) {
    if (!type) { this.ghost.visible = this.grid.visible = false; this.gt = null; return; } const n = TYPES[type].size;
    if (this.gt !== type) { if (this.gmod) this.ghost.remove(this.gmod); this.gmod = BUILD[type](); this.ghost.add(this.gmod); this.gt = type; }
    this.ghost.visible = this.grid.visible = true; this.ghost.position.set(w2(x, n), 0, w2(z, n)); this.gpad.scale.setScalar(n * 2); this.gm.color.set(ok ? 0x39c0ff : 0xff3322);
  }
  load(sim, adv) {
    this.sim = sim; this.adv = adv; this.av.load(adv); this.person = !!adv; this.k = adv ? 1 : 0; if (adv) { this.yaw = .5; this.t.set(adv.x, 0, adv.z); } this.world.clear(); this.b.clear(); this.p.clear(); this.m.clear(); this.trucks = []; this.beams = []; this.select(null); this.setGhost(null);
    for (const d of sim.s.deposits) { const g = new THREE.Group(), n = 6; for (let i = 0; i < n; i++) { const m = d.k === 'ice' ? M.ice : i % 3 === 0 ? M.copper : M.ore, s = rnd(.18, .42), o = new THREE.Mesh(d.k === 'ice' ? CONE : ICO, m); o.scale.set(s, s * (d.k === 'ice' ? rnd(1, 2.2) : rnd(.6, 1)), s); o.position.set(rnd(-.75, .75), s * .35, rnd(-.75, .75)); o.rotation.set(rnd(-.3, .3), rnd(0, 6), rnd(-.3, .3)); o.castShadow = true; g.add(o); } g.position.set(w2(d.x), 0, w2(d.z)); d.x0 = 1; this.world.add(g); g.userData.dep = d.x + ',' + d.z; }
    sim.s.buildings.forEach(b => this.addB(b)); for (const m of sim.s.meteors) this.addM(m);
    this.goal.set(0, 0, 0); this.gdist = 26;
  }
  addB(b) {
    const T = TYPES[b.type], g = BUILD[b.type](), n = T.size; g.position.set(w2(b.x, n), 0, w2(b.z, n));
    const pad = new THREE.Mesh(PLANE, M.pad); pad.scale.set(n * 2 - .15, 1, n * 2 - .15); pad.position.y = .025; pad.receiveShadow = true; g.add(pad);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: b.type === 'green' ? 0x9fe8ff : 0xffb870, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); gl.scale.setScalar(n * 3.2); gl.position.y = .9; g.add(gl);
    const bar = new THREE.Group(); const bg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x24121a, depthTest: false })), fg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x4fc3ff, depthTest: false })); bg.scale.set(1.7, .26, 1); fg.center.set(0, .5); fg.position.x = 0; bar.add(bg, fg); bg.renderOrder = 8; fg.renderOrder = 9; bar.position.y = 3.2; bar.visible = false; g.add(bar);
    const parts = {}; g.traverse(o => { if (o.name) parts[o.name] = o; }); this.world.add(g); this.b.set(b.id, { g, b, gl, bar, fg, parts, n });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.world.children.forEach(o => { if (o.userData.dep === (b.x + i) + ',' + (b.z + j)) o.scale.setScalar(.55); });
  }
  addM(m) { const g = new THREE.Group(), o = new THREE.Mesh(ICO, new THREE.MeshStandardMaterial({ color: 0x33201c, emissive: 0xff5a1e, emissiveIntensity: 1.6, flatShading: true })); o.scale.setScalar(.5); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: 0xff8a3a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(5); g.add(o, s); const tg = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 28).rotateX(-H2), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, depthWrite: false })); tg.position.set(w2(m.x, 0), .12, w2(m.z, 0)); this.world.add(g, tg); this.m.set(m.id, { g, m, tg }); }
  beam(a, b, c = 0x7fe3ff) { const d = a.distanceTo(b), o = new THREE.Mesh(BEAM, new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); o.scale.set(1, 1, d); o.position.copy(a); o.lookAt(b); this.scene.add(o); this.beams.push({ o, l: .22 }); }
  fx(f) {
    this.av.fx(f);
    if (f.k === 'add') this.addB(f.b);
    if (f.k === 'del') { const e = this.b.get(f.id); if (e) { this.world.remove(e.g); this.b.delete(f.id); this.puff(e.g.position.x, .8, e.g.position.z, f.boom ? 40 : 16, { v: 3, s: .6 }); this.world.children.forEach(o => { if (o.userData.dep === e.b.x + ',' + e.b.z) o.scale.setScalar(1); }); } }
    if (f.k === 'done') { const e = this.b.get(f.b.id); if (e) this.puff(e.g.position.x, .3, e.g.position.z, 26, { v: 2.5, s: .5, up: .5 }); }
    if (f.k === 'meteor') this.addM(f.m);
    if (f.k === 'hit' || f.k === 'pop') {
      const e = this.m.get(f.id ?? f.m.id); if (e) {
        const p = e.g.position; if (f.k === 'pop') { const s = this.b.get(f.by); if (s) { const a = s.g.position.clone(); a.y = s.b.type === 'lander' ? 4 : 1.4; this.beam(a, p); if (s.parts.gun) s.parts.gun.lookAt(p); } this.puff(p.x, p.y, p.z, 26, { v: 4, s: .4, c: 0xffb060, up: 0, g: 3 }); }
        else { this.puff(p.x, .4, p.z, 34, { v: 5, s: .7, up: 1.4, g: 5 }); this.puff(p.x, .4, p.z, 16, { v: 3, s: .5, c: 0xff8a3a }); this.shake = .6; } this.world.remove(e.g, e.tg); this.m.delete(e.m.id);
      }
    }
    if (f.k === 'rover') { const s = [...this.b.values()].find(e => e.b.type === 'rover'); if (s) { const o = roverModel(), a = rnd(0, 6.28), far = new THREE.Vector3(Math.cos(a) * 60, 0, Math.sin(a) * 60), near = s.g.position.clone().add(new THREE.Vector3(0, 0, 1.6)); o.position.copy(f.out ? near : far); this.world.add(o); this.trucks.push({ o, to: f.out ? far : near }); } }
    if (f.k === 'flare') this.flash = 1;
  }
  select(id) { this.selId = id; }
  toGround(px, py) { this.ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: -py / innerHeight * 2 + 1 }, this.cam); const r = this.ray.ray, t = -r.origin.y / r.direction.y; return t > 0 ? r.origin.clone().addScaledVector(r.direction, t) : null; }
  pick(px, py) {
    let best = null, bd = 48; for (const e of this.m.values()) { V.copy(e.g.position).project(this.cam); const d = Math.hypot((V.x + 1) / 2 * innerWidth - px, (1 - V.y) / 2 * innerHeight - py); if (d < bd) { bd = d; best = { meteor: e.m.id }; } } if (best) return best;
    this.ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: -py / innerHeight * 2 + 1 }, this.cam); let bt = 1e9; const box = new THREE.Box3(), hit = new THREE.Vector3();
    for (const e of this.b.values()) { const q = e.g.position; box.min.set(q.x - e.n * .95, 0, q.z - e.n * .95); box.max.set(q.x + e.n * .95, e.b.type === 'ship' ? 5 : 1.5 + e.n * .4, q.z + e.n * .95); if (this.ray.ray.intersectBox(box, hit)) { const d = hit.distanceTo(this.cam.position); if (d < bt) { bt = d; best = { b: e.b.id }; } } } return best;
  }
  pan(dx, dy) { const k = this.dist * .0017 * (900 / Math.max(500, innerHeight)) * 1.1, c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.goal.x = clamp(this.goal.x - (dx * c + dy * s) * k, -28, 28); this.goal.z = clamp(this.goal.z - (-dx * s + dy * c) * k, -28, 28); }
  people(dt, hour) {
    const s = this.sim.s, seen = new Set(), night = hour < 5.5 || hour > 20.5;
    for (const p of s.people) {
      if (p.hero) continue; seen.add(p.id); let e = this.p.get(p.id);
      if (!e) { const o = personModel(p.job); o.scale.setScalar(1.05); o.position.set(rnd(-3, 3), 0, rnd(2, 4)); this.world.add(o); e = { o, wait: rnd(0, 4), to: o.position.clone(), leg: [o.getObjectByName('leg-1'), o.getObjectByName('leg1')], ph: 0 }; this.p.set(p.id, e); }
      e.o.visible = !p.away && !(e.inside && e.wait > 0); if (p.away) continue;
      e.wait -= dt; const q = e.o.position; let dx = e.to.x - q.x, dz = e.to.z - q.z, d = Math.hypot(dx, dz);
      if (d < .25) {
        if (!e.arr) { e.arr = true; e.wait = e.enter ? rnd(5, 14) : rnd(1, 4); e.inside = e.enter; }
        if (e.wait <= 0) { e.inside = e.arr = false; const site = s.buildings.find(b => b.prog < 1), homes = s.buildings.filter(b => TYPES[b.type].house && b.prog >= 1); let b = this.sim.B(p.b); if (!b && site) b = site; const rest = night && b !== site || !b || Math.random() < .25; if (rest && homes.length) b = homes[Math.floor(p.seed * homes.length)]; e.enter = !(b === site) && Math.random() < .7; const n = TYPES[b.type].size, a = rnd(0, 6.28); e.to.set(w2(b.x, n), 0, w2(b.z, n)); if (e.enter) e.to.z += n + .2; else e.to.add(V.set(Math.cos(a) * (n + .5), 0, Math.sin(a) * (n + .5))); }
      } else {
        dx /= d; dz /= d; for (const o of this.b.values()) { const ox = q.x - o.g.position.x, oz = q.z - o.g.position.z, od = Math.hypot(ox, oz), rad = o.n + .25; if (od < rad && d > 1) { const k = (rad - od) / rad * 3, sgn = (dx * oz - dz * ox) > 0 ? 1 : -1; dx += ox / od * k - oz / od * k * sgn; dz += oz / od * k + ox / od * k * sgn; } }
        const v = 1.5 * dt, l = Math.hypot(dx, dz) || 1; q.x += dx / l * v; q.z += dz / l * v; const ty = Math.atan2(dx, dz); e.o.rotation.y += Math.atan2(Math.sin(ty - e.o.rotation.y), Math.cos(ty - e.o.rotation.y)) * Math.min(1, dt * 8); e.ph += dt * 9; q.y = Math.abs(Math.sin(e.ph)) * .06; e.leg[0].rotation.x = Math.sin(e.ph) * .6; e.leg[1].rotation.x = -Math.sin(e.ph) * .6;
      }
    }
    for (const [id, e] of this.p) if (!seen.has(id)) { this.world.remove(e.o); this.p.delete(id); }
  }
  frame(dt, speed) {
    const sim = this.sim; this.time += dt; const T = this.time, adt = dt * Math.min(speed, 3); if (!sim) return; const s = sim.s, h = sim.hour, W = s.weather?.type;
    // cámara: desde arriba o detrás del personaje, con transición
    const A = this.adv, per = A && this.person && !this.gt; this.k = lerp(this.k, per ? 1 : 0, 1 - Math.exp(-dt * 6)); if (A?.d !== this.lastD) { this.lastD = A?.d; if (A) this.t.set(A.x, 0, A.z); }
    if (per) { V.set(A.x + Math.sin(A.ang) * (A.driving ? 2.5 : .6), A.d ? 0 : height(A.x, A.z), A.z + Math.cos(A.ang) * (A.driving ? 2.5 : .6)); this.t.lerp(V, 1 - Math.exp(-dt * 9)); } else { this.goal.y = 0; this.t.lerp(this.goal, 1 - Math.exp(-dt * 10)); }
    const near = A?.d ? 16 : A?.driving ? 22 : 17; this.dist = lerp(this.dist, per ? near : this.gdist, 1 - Math.exp(-dt * 6)); const pit = lerp(clamp(.42 + this.dist * .013, .5, 1.05), A?.d ? 1 : .66, this.k), cp = Math.cos(pit), sh = this.shake = Math.max(0, this.shake - dt * 1.5);
    this.cam.position.set(this.t.x + Math.sin(this.yaw) * cp * this.dist + rnd(-sh, sh) * .4, this.t.y + Math.sin(pit) * this.dist, this.t.z + Math.cos(this.yaw) * cp * this.dist + rnd(-sh, sh) * .4); if (per && !A.d) this.cam.position.y = Math.max(this.cam.position.y, height(this.cam.position.x, this.cam.position.z) + 1.5); this.cam.lookAt(this.t.x, this.t.y + .5 + this.k * .8, this.t.z);
    // cielo y luz
    let i = 0; while (KEYS[i + 1][0] < h) i++; const a = KEYS[i], b = KEYS[i + 1], f = (h - a[0]) / (b[0] - a[0]); this.storm = lerp(this.storm, W === 'dust' ? 1 : 0, dt * .5);
    const st = this.storm, u = this.skyU, day = clamp(sim.sun * 3, 0, 1); u.a.value.set(a[1]).lerp(c2.set(b[1]), f); u.b.value.set(a[2]).lerp(c2.set(b[2]), f); const sc = c2.set(0x9a4f2c).multiplyScalar(.25 + day * .75); u.a.value.lerp(sc, st * .9); u.b.value.lerp(sc, st * .9);
    if (W === 'cold') u.b.value.lerp(c2.set(0x9cc4dd).multiplyScalar(.3 + day * .7), .5);
    this.scene.fog.color.copy(u.b.value); this.scene.fog.near = lerp(45, 12, st); this.scene.fog.far = lerp(190, 75, st);
    const ang = (h - 6) / 12 * Math.PI, isDay = h > 5.8 && h < 18.2; V.set(Math.cos(ang), Math.sin(ang), .45).normalize(); if (isDay) V.y = Math.max(V.y, .12); else V.set(-.4, .8, -.45).normalize(); u.s.value.copy(V); u.g.value.set(isDay ? a[3] : 0x000000).multiplyScalar(1 - st * .8);
    this.sun.color.set(a[3]).lerp(c2.set(b[3]), f); this.sun.intensity = lerp(a[4], b[4], f) * (1 - st * .7) + (this.flash = Math.max(0, (this.flash || 0) - dt * .4)) * 8; this.hemi.intensity = lerp(a[5], b[5], f) * 1.1; this.hemi.color.copy(u.b.value).lerp(c2.set(0xffffff), .35);
    const sr = clamp(this.dist * .85, 16, 42); if (Math.abs((this.sr || 0) - sr) > 2) { this.sr = sr; const c = this.sun.shadow.camera; c.left = c.bottom = -sr; c.right = c.top = sr; c.near = 5; c.far = 160; c.updateProjectionMatrix(); }
    this.sun.position.copy(V.normalize()).multiplyScalar(80).add(this.t); this.sun.target.position.copy(this.t); this.dome.position.copy(this.t); this.stars.position.copy(this.t); this.moons.position.copy(this.t); const ni = 1 - clamp(sim.sun * 4 + (isDay ? .3 : 0), 0, 1); this.stars.material.opacity = ni * (1 - st); this.moons.children[0].material.opacity = .25 + ni * .75; this.moons.visible = st < .5; this.ni = ni; this.dust.visible = !A?.d; if (A?.d) { this.scene.fog.color.set(0x120c12); this.scene.fog.near = 16; this.scene.fog.far = 42; this.sun.intensity = .25; this.hemi.intensity = .75; this.hemi.color.set(A.d.key === 'azul' ? 0x6fb8e0 : A.d.key === 'roja' ? 0xe08060 : 0xaab4c8); } this.r.setClearColor(A?.d ? 0x120c12 : 0, 1);
    M.win.emissiveIntensity = .15 + ni * 1.6 * (s.dark ? .1 : 1); M.cyan.emissiveIntensity = s.dark ? .1 : 1 + ni;
    // edificios
    for (const e of this.b.values()) {
      const B = e.b, on = B.prog >= 1 && B.on && B.hp >= 35 && (B.pw ?? 1) > .2, sy = B.prog < 1 ? .12 + .88 * B.prog : 1; e.g.scale.set(1, sy, 1); e.gl.material.opacity = on ? ni * .22 : 0;
      const show = B.prog < 1 || B.hp < 70; e.bar.visible = show; if (show) { const v = B.prog < 1 ? B.prog : B.hp / 100; e.fg.scale.set(1.6 * v + .01, .16, 1); e.fg.center.set(.5 / Math.max(v, .01), .5); e.fg.material.color.set(B.prog < 1 ? 0x4fc3ff : 0xff5038); e.bar.position.y = 3.2 / sy; e.bar.scale.set(1, 1 / sy, 1); }
      if (B.prog < 1 && Math.random() < adt * 5) this.puff(e.g.position.x + rnd(-e.n, e.n), .2, e.g.position.z + rnd(-e.n, e.n), 1, { s: .35, v: .5 });
      if (B.prog >= 1 && B.hp < 45 && Math.random() < adt * 6) this.puff(e.g.position.x, 1.2, e.g.position.z, 1, { c: 0x3a2c2c, s: .5, v: .5, up: 3, life: 2 });
      const P = e.parts, act = on && (B.eff ?? 1) > .02; if (P.sunhead) { P.sunhead.rotation.z = isDay ? clamp(Math.PI / 2 - ang, -1, 1) * -.8 : 0; }
      if (act) { if (P.spin) P.spin.rotation.y += adt * 3; if (P.drill) { P.drill.rotation.y += adt * 8; P.drill.position.y = .95 + Math.sin(T * 2) * .12; } if (P.wheel) P.wheel.rotation.z += adt * 2.5; if (P.dish) P.dish.rotation.y += adt * .35; if (P.gun && !this.m.size) P.gun.rotation.set(0, P.gun.rotation.y + adt * .5, 0); if (B.type === 'factory' && Math.random() < adt * 4) this.puff(e.g.position.x - 1, 2.1, e.g.position.z - 1.2, 1, { c: 0xe8dcd4, s: .4, v: .35, up: 4, life: 2 }); }
      if (P.parked) P.parked.visible = !(A && A.h.rover) && [...this.b.values()].filter(x => x.b.type === 'rover').indexOf(e) >= s.exps.length;
    }
    const se = this.b.get(this.selId); this.sel.visible = !!se; if (se) { this.sel.position.x = se.g.position.x; this.sel.position.z = se.g.position.z; this.sel.scale.setScalar(se.n * 1.35 + Math.sin(T * 4) * .06); }
    for (const e of this.m.values()) { const k = clamp((s.t - e.m.t0) / (e.m.t1 - e.m.t0), 0, 1), y = (1 - k) * 26, o = (1 - k) * 14, p = e.g.position; p.set(w2(e.m.x, 0) + Math.cos(e.m.a) * o, y + .3, w2(e.m.z, 0) + Math.sin(e.m.a) * o); e.g.children[0].rotation.x += dt * 5; e.tg.scale.setScalar(2.6 - k * 1.6); e.tg.material.opacity = .3 + k * .7; if (speed) this.puff(p.x, p.y, p.z, 1, { c: 0xff9a4a, s: .55, v: .4, life: .7 }); }
    this.people(adt, h);
    for (const t of [...this.trucks]) { const q = t.o.position, d = q.distanceTo(t.to); if (d < .4) { this.world.remove(t.o); this.trucks.splice(this.trucks.indexOf(t), 1); continue; } V.copy(t.to).sub(q).normalize(); q.addScaledVector(V, Math.min(d, adt * 6)); q.y = height(q.x, q.z); t.o.rotation.y = Math.atan2(V.x, V.z); if (Math.random() < adt * 14) this.puff(q.x, q.y + .2, q.z, 1, { s: .5, v: .5 }); }
    for (const e of [...this.beams]) { e.l -= dt; e.o.material.opacity = e.l / .22; if (e.l <= 0) { this.scene.remove(e.o); this.beams.splice(this.beams.indexOf(e), 1); } }
    for (let i = 0; i < this.PN; i++) { const d = this.pd[i]; if (d.l <= 0) { this.ps[i] = 0; continue; } d.l -= dt; d.v[1] -= d.g * dt; for (let j = 0; j < 3; j++) this.pp[i * 3 + j] += d.v[j] * dt; this.ps[i] = d.s * Math.min(1, d.l / d.L * 1.6) * this.r.getPixelRatio() * .9; }
    for (const k of ['position', 'color', 'size']) this.pts.geometry.attributes[k].needsUpdate = true;
    const dp = this.dust.geometry.attributes.position, v = dt * (1.2 + st * 26) * (speed ? 1 : .2); for (let i = 0; i < dp.count; i++) { let x = dp.getX(i) + v * (1 + (i % 5) * .15); if (x > 40) x -= 80; dp.setX(i, x); if (W === 'cold') { let y = dp.getY(i) - dt; dp.setY(i, y < 0 ? 16 : y); } } dp.needsUpdate = true; this.dust.position.set(this.t.x, this.t.y, this.t.z); this.dust.material.opacity = .12 + st * .6 + (W === 'cold' ? .5 : 0); this.dust.material.color.set(W === 'cold' ? 0xffffff : 0xf0b98c).multiplyScalar(.35 + day * .65);
    this.av.frame(dt, per);
    this.r.render(this.scene, this.cam);
  }
}
const H2 = Math.PI / 2, ICO = new THREE.IcosahedronGeometry(1, 0), CONE = new THREE.ConeGeometry(.6, 1.6, 5), PLANE = new THREE.BoxGeometry(1, .05, 1), BEAM = new THREE.BoxGeometry(.12, .12, 1).translate(0, 0, .5);
