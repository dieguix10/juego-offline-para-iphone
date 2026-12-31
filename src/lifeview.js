// La colonia por fuera: caminos con farolas entre los edificios y drones que llevan carga de uno a otro.
import * as THREE from 'three';
import { GRID, TYPES } from './data.js';
import { M, SPR } from './materials.js';
import { Kit, cached } from './models.js';
import { D4, LONE, net } from './paths.js';
import { w2 } from './terrain.js';
import { LIGHTEN } from './view.js';
const lerp = (a, b, t) => a + (b - a) * t, ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, O = new THREE.Object3D(), C = new THREE.Color(), rnd = (a, b) => a + Math.random() * (b - a);
const TILE = new THREE.BoxGeometry(1, .05, 1), FLAT = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const inst = (g, m, n, col) => { const i = new THREE.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false; if (col) i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); return i; };
const LAMP = () => new Kit().cyl('dark', .085, .11, .1, 10, 0, .05, 0).cyl('hull', .05, .06, .62, 10, 0, .38, 0).cyl('lamp', .075, .075, .12, 10, 0, .72, 0).cyl('dark', .1, .085, .05, 10, 0, .8, 0).out();
const CARGO = () => { const k = new Kit().box('hull', .62, .2, .82, 0, 0, 0).box('blue', .66, .07, .5, 0, .04, 0).box('dark', .3, .1, .2, 0, .02, .42).box('cyan', .22, .05, .03, 0, .03, .53).box('blue', .5, .36, .5, 0, -.32, 0).box('hull', .53, .06, .53, 0, -.3, 0).box('dark', .06, .37, .52, -.14, -.32, 0).box('dark', .06, .37, .52, .14, -.32, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) k.bar('dark', .03, [x * .25, .04, z * .3], [x * .62, .12, z * .62]).cyl('metal', .06, .06, .14, 10, x * .62, .14, z * .62).tor('hull', .3, .022, x * .62, .2, z * .62, Math.PI / 2).box('metal', .56, .012, .05, x * .62, .22, z * .62, 0, x * z, 0); return k.box('red', .08, .04, .04, -.3, .02, -.42).box('cyan', .08, .04, .04, .3, .02, -.42).out(); };
export class Life {
  constructor(v) {
    this.v = v; this.g = new THREE.Group(); v.out.add(this.g); this.tiles = inst(TILE, M.slab, 900, 1); this.tiles.receiveShadow = true; this.lamps = LAMP().children.map(m => { const i = inst(m.geometry, m.material, 170); i.castShadow = true; return i; });
    this.pm = new THREE.MeshBasicMaterial({ map: SPR.pool, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...LIGHTEN }); this.pool = inst(FLAT, this.pm, 170); this.pool.renderOrder = 2; this.g.add(this.tiles, ...this.lamps, this.pool); this.load();
  }
  load() { this.key = ''; for (const d of this.dr || []) this.g.remove(d.o); this.dr = []; this.tiles.count = this.pool.count = 0; for (const l of this.lamps) l.count = 0; }
  build(s) {
    const way = net(s), T = this.tiles; let n = 0, p = 0; const put = (x, z, w, l, k) => { if (n >= 900) return; O.position.set(x, .012, z); O.rotation.set(0, 0, 0); O.scale.set(w, 1, l); O.updateMatrix(); T.setMatrixAt(n, O.matrix); T.setColorAt(n++, C.setScalar(.72 + k * .16)); };
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) if (way[j * GRID + i]) {
      const x = w2(i), z = w2(j), h = (i * 73 + j * 151) % 97 / 97; put(x, z, 1.18, 1.18, h); D4.forEach(([a, b], q) => { const I = i + a, J = j + b, k = J * GRID + I; if (I < 0 || J < 0 || I >= GRID || J >= GRID || !way[k] && !this.door(s, I, J)) return; const e = way[k] ? .41 : .41; put(x + a * .795, z + b * .795, a ? e - .04 : 1.18, b ? e - .04 : 1.18, (h * 7 + q * .31) % 1); });
      if ((i + j * 2) % 3 === 0 && p < 170) { const u = (i * 5 + j) % 2 ? .8 : -.8, w = (i + j * 3) % 2 ? .8 : -.8; O.position.set(x + u, 0, z + w); O.scale.setScalar(1); O.updateMatrix(); for (const l of this.lamps) l.setMatrixAt(p, O.matrix); O.position.y = .075; O.scale.set(5.4, 1, 5.4); O.updateMatrix(); this.pool.setMatrixAt(p++, O.matrix); }
    }
    T.count = n; this.pool.count = p; for (const l of this.lamps) { l.count = p; l.instanceMatrix.needsUpdate = true; } T.instanceMatrix.needsUpdate = this.pool.instanceMatrix.needsUpdate = true; if (T.instanceColor) T.instanceColor.needsUpdate = true;
  }
  door(s, i, j) { return s.buildings.some(b => { const n = TYPES[b.type].size; return !LONE.has(b.type) && b.prog > 0 && i >= b.x && i < b.x + n && j >= b.z && j < b.z + n; }); }
  frame(dt, o) { // o: ni noche, st tormenta, dk apagón
    const v = this.v, s = v.sim.s; let k = ''; for (const b of s.buildings) k += b.type[0] + b.x + ',' + b.z + (b.prog > 0 ? '' : '!'); if (k !== this.key) { this.key = k; this.build(s); }
    this.pool.visible = o.ni > .03 && this.pool.count > 0; this.pm.color.set(0xffc890).multiplyScalar(o.ni * .75 * o.dk);
    const hubs = [...v.b.values()].filter(e => e.b.prog >= 1 && !LONE.has(e.b.type)), want = o.st > .45 || hubs.length < 4 ? 0 : Math.min(v.lv < 1 ? 2 : 4, Math.floor(hubs.length / 3)); while (this.dr.length < want) { const a = hubs[Math.floor(Math.random() * hubs.length)], m = cached('cargo', CARGO); m.scale.setScalar(.72); this.g.add(m); this.dr.push({ o: m, a, b: null, t: rnd(-4, 0), y: 0, s: rnd(0, 9) }); }
    while (this.dr.length > want && this.dr.at(-1).t <= 0) this.g.remove(this.dr.pop().o); if (!dt) return;
    for (const d of this.dr) {
      const p = d.o.position; if (!hubs.includes(d.a)) d.a = hubs[0]; if (!d.a) { d.o.visible = false; continue; } d.o.visible = true; d.t += dt; const A = d.a.g.position, ha = d.a.h + .75; if (!d.b) { p.set(A.x, ha + Math.sin(v.time * 2 + d.s) * .05, A.z); if (d.t > 0 && want) { const L = hubs.filter(h => h !== d.a); d.b = L[Math.floor(Math.random() * L.length)]; d.t = 0; } continue; }
      if (!hubs.includes(d.b)) { d.b = d.a; } const B = d.b.g.position, l = Math.hypot(B.x - A.x, B.z - A.z), T = l / 3.4, up = 1.8, f = ss((d.t - up * .6) / T), top = 6.4 + d.s * .16, y = d.t < up ? lerp(ha, top, ss(d.t / up)) : lerp(top, d.b.h + .75, ss((d.t - up * .2 - T) / up)); const a = Math.atan2(B.x - A.x, B.z - A.z), sp = Math.sin(Math.min(1, Math.max(0, (d.t - up * .6) / T)) * Math.PI);
      p.set(lerp(A.x, B.x, f), y + Math.sin(v.time * 2.4 + d.s) * .06, lerp(A.z, B.z, f)); d.o.rotation.y += Math.atan2(Math.sin(a - d.o.rotation.y), Math.cos(a - d.o.rotation.y)) * Math.min(1, dt * 3); d.o.rotation.x = sp * .2; if (d.t > T + up * 1.4) { d.a = d.b; d.b = null; d.t = -rnd(2, 6); }
      if (o.ni > .3 && (v.time + d.s) % 1.2 < dt) v.puff(p.x, p.y + .1, p.z, 1, { c: 0xff5a40, a: 1, s: .5, v: 0, life: .16 });
    }
  }
}
