// Modelos hechos por código. Casi todo usa un único material, así cada edificio se dibuja de una vez.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { U, M, DEC } from './materials.js';
import { gemGeo, rockGeo } from './rock.js';
const H = Math.PI / 2, PI = Math.PI, col = {}, v3 = a => new THREE.Vector3(...a);
const tf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); return g; };
export class Kit {
  constructor() { this.p = {}; }
  put(m, g, ...t) {
    g = tf(g, ...t); const u = U[m]; if (u) { const n = g.attributes.position.count, c = col[m] ??= new THREE.Color(u[0]), a = new Float32Array(n * 3), f = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; f[i * 4] = u[1]; f[i * 4 + 1] = u[2]; f[i * 4 + 2] = u[3]; f[i * 4 + 3] = u[4] || 0; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('fx', new THREE.BufferAttribute(f, 4)); m = 'uber'; }
    (this.p[m] ??= []).push(g); return this;
  }
  box(m, w, h, d, ...t) { const s = Math.min(w, h, d); return this.put(m, s < .1 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(.07, s * .2)), ...t); }
  cyl(m, a, b, h, n, ...t) { return this.put(m, new THREE.CylinderGeometry(a, b, h, n), ...t); }
  ball(m, r, ...t) { return this.put(m, new THREE.SphereGeometry(r, r < .15 ? 10 : 20, r < .15 ? 7 : 14), ...t); }
  half(m, r, ...t) { return this.put(m, new THREE.SphereGeometry(r, 24, 10, 0, PI * 2, 0, H), ...t); }
  ico(m, r, ...t) { return this.put(m, new THREE.IcosahedronGeometry(r, 0), ...t); }
  tor(m, r, w, ...t) { return this.put(m, new THREE.TorusGeometry(r, w, 8, 28), ...t); }
  arc(m, r, w, a, ...t) { return this.put(m, new THREE.TorusGeometry(r, w, 6, 18, a), ...t); }
  cap(m, r, l, ...t) { return this.put(m, new THREE.CapsuleGeometry(r, l, 3, 9), ...t); }
  cone(m, r, h, n, ...t) { return this.put(m, new THREE.ConeGeometry(r, h, n), ...t); }
  lathe(m, pts, n, ...t) { return this.put(m, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), ...t); }
  pipe(m, r, ...pts) { return this.put(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3), false, 'catmullrom', .15), pts.length * 5, r, 7)); }
  bar(m, r, a, b, n = 6) { const A = v3(a), B = v3(b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const c = A.add(B).multiplyScalar(.5); return this.put(m, g, c.x, c.y, c.z); }
  uv(g, k) { const [x, y, w, h] = DEC[k], a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (x + 2 + a.getX(i) * (w - 4)) / 1024, 1 - (y + 2 + (1 - a.getY(i)) * (h - 4)) / 512); return g; }
  dec(k, w, h, ...t) { return this.put('decal', this.uv(new THREE.PlaneGeometry(w, h), k), ...t); }
  band(k, ra, rb, h, th, len, ...t) { return this.put('decal', this.uv(new THREE.CylinderGeometry(ra + .012, rb + .012, h, 20, 1, true, th - len / 2, len), k), ...t); }
  out() {
    const g = new THREE.Group();
    for (const k in this.p) { const m = new THREE.Mesh(mergeGeometries(this.p[k]), M[k]); m.castShadow = k !== 'glass' && k !== 'decal'; m.receiveShadow = k !== 'glass'; if (k === 'glass') m.renderOrder = 3; if (k === 'decal') m.renderOrder = 1; g.add(m); }
    return g;
  }
}
export const sub = (g, name, kit, x, y, z) => { const o = kit.out(); o.name = name; o.position.set(x, y, z); g.add(o); return o; };
const cache = {}; export const cached = (k, f) => (cache[k] ??= f()).clone(); // comparte geometría entre copias iguales
const ring = (n, f) => { for (let i = 0; i < n; i++) f(i / n * PI * 2, i); };
const bolts = (k, n, r, y, x = 0, z = 0) => ring(n, a => k.cyl('metal', .03, .03, .05, 6, x + Math.cos(a) * r, y, z + Math.sin(a) * r));
const door = (k, x, y, z, ry = 0, w = .6, h = .9) => { const c = Math.cos(ry), s = Math.sin(ry), at = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c, 0, ry, 0]; return k.box('grey', w + .16, h + .14, .12, ...at(0, h / 2, 0)).box('dark', w, h, .1, ...at(0, h / 2, .03)).box('red', w - .1, h * .4, .05, ...at(0, h * .3, .075)).box('win', w - .2, h * .22, .05, ...at(0, h * .72, .075)).box('amber', .06, .06, .05, ...at(w / 2 + .15, h * .6, .06)); };
const lattice = (k, m, x, z, w, y0, y1, n, top = 1) => { const P = (i, y) => { const f = 1 + (top - 1) * (y - y0) / (y1 - y0); return [x + (i & 1 ? .5 : -.5) * w * f, y, z + (i & 2 ? .5 : -.5) * w * f]; }; for (let i = 0; i < 4; i++) k.bar(m, .04, P(i, y0), P(i, y1)); for (let j = 0; j < n; j++) { const a = y0 + (y1 - y0) * j / n, b = y0 + (y1 - y0) * (j + 1) / n; for (const [p, q] of [[0, 1], [1, 3], [3, 2], [2, 0]]) k.bar('metal', .02, P(p, a), P(q, b), 4).bar(m, .025, P(p, b), P(q, b), 4); } return k; };
const plant = (k, x, y, z, h) => k.cyl('soil', .03, .06, h * .6, 6, x, y + h * .3, z).ico('leaf3', h * .32, x, y + h * .62, z, .3, h * 9).ico('leaf', h * .3, x + h * .12, y + h * .82, z - h * .06, 1, 2).ico('leaf2', h * .2, x - h * .12, y + h * .98, z + h * .08, 2, 1);

export const BUILD = {
  heater() { // dos chimeneas que abrigan el planeta
    const k = new Kit().box('dark', 3.5, .16, 3.3, 0, .08, 0).box('hull', 3.3, .1, 3.1, 0, .2, 0), tw = (x, z, s) => { k.lathe('hull', [[.82 * s, .24], [.72 * s, .7 * s], [.54 * s, 1.6 * s], [.5 * s, 2.1 * s], [.58 * s, 2.75 * s], [.62 * s, 2.8 * s], [.55 * s, 2.78 * s], [.45 * s, 2.1 * s]], 28, x, 0, z).tor('red', .52 * s, .05, x, 2.3 * s, z, H).tor('red', .6 * s, .05, x, 2.68 * s, z, H).tor('amber', .5 * s, .025, x, 2.02 * s, z, H).cyl('dark', .44 * s, .44 * s, .06, 20, x, 2.5 * s, z); ring(10, a => k.box('grey', .06, .5 * s, .1, x + Math.cos(a) * .79 * s, .48, z + Math.sin(a) * .79 * s, 0, -a, .1)); }; tw(-.78, -.5, 1.08); tw(.86, -.72, .84);
    k.box('grey', 1.5, .85, .95, .7, .66, .95).box('red', 1.54, .1, .99, .7, 1.02, .95).box('win', .9, .26, .05, .7, .72, 1.44).cyl('copper', .3, .3, 1.1, 18, -.85, .62, 1.02, 0, 0, H).tor('metal', .31, .03, -1.15, .62, 1.02, 0, H).tor('metal', .31, .03, -.55, .62, 1.02, 0, H).pipe('copper', .07, [-.3, .62, 1.02], [.02, .62, 1.02], [.02, .62, .3], [-.35, .7, .1]).pipe('metal', .06, [1.3, 1.05, .9], [1.3, 1.4, .7], [1.25, 1.4, .1], [1.1, 1.2, -.2]).dec('warn', .3, .3, .2, .58, 1.436); bolts(k, 8, 1.62, .27); return k.out();
  },
  melter() { // una resonancia gira sobre el pozo y el agua sube
    const k = new Kit().cyl('dark', .82, .88, .14, 24, 0, .07, 0).cyl('ice', .56, .56, .05, 24, 0, .19, 0).tor('grey', .6, .08, 0, .18, 0, H).tor('cyan', .7, .02, 0, .2, 0, H); ring(3, a => { const c = Math.cos(a + .5), s = Math.sin(a + .5); k.bar('hull', .055, [c * .78, .1, s * .78], [c * .2, 1.75, s * .2], 8).bar('metal', .025, [c * .62, .55, s * .62], [Math.cos(a + 2.6) * .62, .55, Math.sin(a + 2.6) * .62]).cyl('red', .1, .12, .08, 10, c * .78, .14, s * .78); }); k.cyl('grey', .26, .3, .3, 14, 0, 1.8, 0).cyl('red', .28, .28, .06, 14, 0, 1.98, 0).ball('amber', .05, 0, 2.06, 0).box('hull', .3, .42, .22, .66, .3, .5, 0, -.6).pipe('blue', .05, [.5, .16, -.4], [.8, .16, -.62], [.8, .5, -.62]); const g = k.out(), q = new Kit().cyl('copper', .07, .07, 1.2, 10, 0, 0, 0); for (let i = 0; i < 4; i++) q.tor('copper', .19 - i * .02, .03, 0, -.5 + i * .17, 0, H + .12); q.ball('amber', .1, 0, -.62, 0); sub(g, 'spin', q, 0, 1.05, 0); return g;
  },
  algae() { // tubos de cristal con algas y un estanque
    const k = new Kit().box('dark', 3.5, .14, 3.3, 0, .07, 0).box('hull', 3.3, .1, 3.1, 0, .18, 0); for (let i = 0; i < 5; i++) { const x = -1.3 + i * .65; k.cyl('glass', .24, .24, 1.55, 18, x, 1.1, -.85).cyl(i % 2 ? 'leaf2' : 'leaf', .19, .19, 1.3, 16, x, .98, -.85).cyl('grey', .27, .27, .1, 18, x, .3, -.85).cyl('red', .27, .27, .08, 18, x, 1.9, -.85).cyl('metal', .1, .1, .08, 10, x, 1.98, -.85); for (let j = 0; j < 3; j++) k.ball('lime', .035, x + (j - 1) * .08, .6 + j * .34, -.67); } k.pipe('metal', .045, [-1.3, 2.05, -.85], [-.6, 2.14, -.85], [.6, 2.14, -.85], [1.3, 2.05, -.85]);
    k.box('grey', 3, .3, 1.5, 0, .34, .62).box('soil', 2.8, .05, 1.3, 0, .47, .62).box('leaf2', 2.74, .03, 1.24, 0, .49, .62).box('metal', .05, .06, 1.3, 0, .52, .62).box('lamp', .5, .04, .05, 1.1, .58, 1.36); for (let i = 0; i < 12; i++) k.cyl(i % 3 ? 'leaf' : 'leaf3', .12 + (i % 4) * .03, .12 + (i % 4) * .03, .02, 9, -1.2 + (i * 7 % 12) * .21, .512, .15 + (i * 5 % 9) * .115); const g = k.out(), q = new Kit().box('metal', 1.1, .06, .08, 0, 0, 0).box('red', .1, .12, .3, .5, 0, 0).box('red', .1, .12, .3, -.5, 0, 0).cyl('hull', .08, .1, .22, 10, 0, .05, 0); sub(g, 'spin', q, -.7, .58, .62); return g;
  },
  nursery() { // cúpula de brotes con un dron que reparte semillas
    const k = new Kit().cyl('hull', .84, .9, .3, 24, 0, .15, 0).cyl('soil', .72, .72, .06, 20, 0, .32, 0).half('glass', .76, 0, .32, 0).tor('red', .8, .035, 0, .3, 0, H); for (let i = 0; i < 3; i++) k.arc('hull', .77, .02, PI, 0, .32, 0, 0, i * PI / 3); ring(9, (a, i) => { const r = i % 3 ? .48 : .24; plant(k, Math.cos(a) * r, .33, Math.sin(a) * r, .3 + (i % 3) * .07); }); k.cyl('grey', .14, .18, .08, 14, 0, 1.1, 0).cyl('dark', .06, .06, .16, 10, 0, 1.18, 0).box('hull', .3, .34, .24, .7, .22, .62, 0, .8).box('heal', .16, .06, .02, .79, .28, .71, 0, .8); const g = k.out(), q = new Kit().box('hull', .3, .12, .3, 0, 0, 0).box('heal', .1, .05, .02, 0, 0, .16); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) q.bar('grey', .02, [x * .1, .02, z * .1], [x * .28, .06, z * .28]).cyl('metal', .13, .13, .015, 12, x * .28, .09, z * .28); sub(g, 'spin', q, 0, 1.36, 0); return g;
  },
  lander() {
    const k = new Kit();
    k.lathe('dark', [[.4, .62], [1.1, .66], [1.5, .9], [1.5, .98]], 28).lathe('hull', [[1.5, .98], [1.52, 1.06], [1.46, 1.16], [.96, 2.3], [.92, 2.34]], 28).lathe('grey', [[.92, 2.34], [.95, 2.38], [.95, 2.5], [.9, 2.54]], 28).lathe('hull', [[.9, 2.54], [.84, 2.76], [.66, 3], [.4, 3.14], [.36, 3.15]], 28).cyl('red', .36, .4, .14, 16, 0, 3.2, 0).cyl('metal', .3, .3, .1, 16, 0, 3.3, 0);
    k.tor('red', 1.49, .035, 0, 1.08, 0, H).lathe('copper', [[.5, .62], [.42, .5], [.3, .42], [.42, .2], [.5, .14]], 20); ring(4, a => k.cyl('copper', .1, .17, .24, 12, Math.cos(a) * .82, .54, Math.sin(a) * .82));
    for (let i = 0; i < 4; i++) { const a = i * H + H / 2, c = Math.cos(a), s = Math.sin(a), P = (r, y) => [c * r, y, s * r]; k.bar('hull', .075, P(1.3, 1.25), P(1.72, .3), 10).bar('metal', .045, P(1.6, .55), P(1.82, .1), 8).bar('grey', .04, P(1, .72), P(1.72, .32)).cyl('dark', .2, .3, .08, 16, c * 1.84, .07, s * 1.84).cyl('red', .1, .1, .06, 10, c * 1.84, .13, s * 1.84); k.box('hull', .22, .3, .34, c * 1.4, 1.36, s * 1.4, 0, -a, -.3); }
    for (const a of [H, 0, PI, -H]) if (a !== H) { const c = Math.cos(a), s = Math.sin(a); k.box('dark', .14, .46, .66, c * 1.2, 1.78, s * 1.2, 0, -a, .41).box('win', .1, .32, .5, c * 1.235, 1.79, s * 1.235, 0, -a, .41); }
    ring(8, (a, i) => { if (i & 1) k.box('grey', .1, .5, .26, Math.cos(a) * 1.16, 1.86, Math.sin(a) * 1.16, 0, -a, .41); });
    k.box('grey', .86, 1.06, .3, 0, 1.44, 1.22).box('dark', .62, .86, .2, 0, 1.42, 1.32).box('lamp', .5, .05, .06, 0, 1.98, 1.36).box('grey', .72, .06, 1.3, 0, .5, 1.92, .68); for (let i = 0; i < 6; i++) k.box('metal', .6, .035, .06, 0, .84 - i * .137, 1.55 + i * .17); for (const s of [-1, 1]) k.bar('red', .025, [s * .36, 1.36, 1.4], [s * .36, .5, 2.42]).bar('red', .02, [s * .36, .9, 1.46], [s * .36, 1.36, 1.4]).bar('red', .02, [s * .36, .12, 2.42], [s * .36, .5, 2.42]);
    k.band('ares', 1.4, 1.5, .26, .62, .74, 0, 1.18, 0).band('n04', 1.4, 1.5, .24, -.62, .34, 0, 1.18, 0).pipe('metal', .03, [-.5, 3.02, 0], [-.7, 3.3, 0], [-.62, 3.7, 0]).put('hull', new THREE.SphereGeometry(.26, 16, 6, 0, 6.3, 0, 1), -.62, 3.62, 0, .5, 0, .9).cyl('metal', .015, .025, 1.1, 6, .22, 3.8, -.1).ball('eye', .05, .22, 4.36, -.1).box('blue', .5, .03, .34, .35, 2.98, .42, .5, .4); return k.out();
  },
  solar() {
    const k = new Kit().cyl('grey', .06, .1, .95, 10, 0, .5, 0).cyl('dark', .3, .36, .1, 16, 0, .06, 0).box('hull', .3, .26, .2, .34, .2, .3).box('amber', .06, .06, .03, .34, .24, .41).pipe('dark', .025, [.34, .1, .3], [.2, .06, .12], [.05, .2, .05]); bolts(k, 6, .27, .12); const g = k.out(), p = new Kit();
    for (const s of [-1, 1]) { p.put('panel', new THREE.BoxGeometry(.84, .03, 1.62), s * .47, .06, 0).box('metal', .88, .05, .035, s * .47, .05, .82).box('metal', .88, .05, .035, s * .47, .05, -.82).box('metal', .035, .05, 1.66, s * .9, .05, 0).box('metal', .03, .05, 1.66, s * .05, .05, 0); for (const z of [-.45, .45]) p.box('grey', .9, .05, .05, s * .45, 0, z); }
    p.cyl('hull', .08, .08, 1, 12, 0, 0, 0, H); sub(g, 'sunhead', p, 0, 1, 0); return g;
  },
  battery() {
    const k = new Kit().box('dark', 1.66, .14, 1.4, 0, .07, 0);
    for (let i = -1; i < 2; i++) { const x = i * .52; k.box('hull', .45, 1, 1.02, x, .64, 0).box('dark', .3, .74, .06, x, .66, .5).box('cyan', .1, .58, .04, x, .66, .53).box('red', .46, .07, 1.04, x, 1.12, 0).box('grey', .3, .05, .7, x, 1.17, 0); for (let j = 0; j < 5; j++) k.box('dark', .46, .03, .12, x, .32 + j * .14, -.5); k.cyl('copper', .05, .05, .1, 10, x, 1.24, -.2); }
    k.pipe('dark', .03, [-.52, 1.28, -.2], [-.26, 1.36, -.2], [0, 1.28, -.2], [.26, 1.36, -.2], [.52, 1.28, -.2]).dec('warn', .22, .22, .74 - .22, .32, .515); return k.out();
  },
  reactor() {
    const k = new Kit().cyl('dark', 1.78, 1.86, .18, 28, 0, .09, 0).lathe('hull', [[1.34, .18], [1.3, .3], [1.02, .95], [.88, 1.5], [.86, 1.85], [.95, 2.16], [.98, 2.18], [.9, 2.2], [.8, 1.95]], 32).cyl('dark', .82, .82, .06, 24, 0, 1.95, 0).tor('red', 1.02, .05, 0, .95, 0, H).tor('glow', 1.24, .045, 0, .46, 0, H).tor('metal', .93, .035, 0, 2.18, 0, H);
    ring(6, a => { const c = Math.cos(a), s = Math.sin(a); k.box('grey', .62, 1.05, .09, c * 1.42, .7, s * 1.42, 0, -a).box('metal', .5, .06, .14, c * 1.45, 1.2, s * 1.45, 0, -a).box('dark', .4, .7, .11, c * 1.48, .7, s * 1.48, 0, -a); }); ring(3, a => k.pipe('copper', .06, [Math.cos(a + .5) * .95, 1.4, Math.sin(a + .5) * .95], [Math.cos(a + .5) * 1.5, 1.2, Math.sin(a + .5) * 1.5], [Math.cos(a + .5) * 1.6, .2, Math.sin(a + .5) * 1.6]));
    k.box('hull', .5, .7, .4, 0, .5, 1.6).box('win', .34, .2, .04, 0, .66, 1.81).dec('warn', .3, .3, 0, .36, 1.812).band('haz', 1.8, 1.84, .1, 0, 1.4, 0, .1, 0); const g = k.out();
    sub(g, 'spin', new Kit().tor('glow', .52, .045, 0, 0, 0, H).tor('glow', .3, .03, 0, .1, 0, H).box('metal', 1.05, .06, .07, 0, 0, 0).box('metal', .07, .06, 1.05, 0, 0, 0).ball('glow', .15, 0, .05, 0), 0, 2.1, 0); return g;
  },
  habitat() {
    const k = new Kit(), R = .88; k.cyl('hull', R, R, 2.3, 28, 0, 1.04, -.15, 0, 0, H); for (const s of [-1, 1]) k.put('hull', new THREE.SphereGeometry(R, 24, 10, 0, PI * 2, 0, H), s * 1.15, 1.04, -.15, 0, 0, -s * H).tor('red', R + .01, .04, s * 1.13, 1.04, -.15, 0, H).cyl('grey', .34, .34, .2, 20, s * 1.98, 1.04, -.15, 0, 0, H).cyl('win', .22, .22, .03, 20, s * 2.09 * .995, 1.04, -.15, 0, 0, H).tor('grey', R + .015, .055, s * .42, 1.04, -.15, 0, H);
    for (const s of [-1, 1]) for (const z of [-.75, .45]) k.box('dark', .5, .5, .16, s * .8, .26, z).box('grey', .6, .08, .3, s * .8, .06, z);
    for (const x of [-.85, 0, .85]) if (x) k.box('grey', .46, .34, .1, x, 1.24, .68, -.25).box('win', .34, .22, .08, x, 1.245, .71, -.25);
    k.box('hull', .86, 1.06, .9, 0, .62, .98).box('grey', .92, .1, .96, 0, 1.17, .98); door(k, 0, .14, 1.44); k.box('metal', .7, .06, .34, 0, .07, 1.66).box('lamp', .4, .04, .05, 0, 1.12, 1.46);
    k.put('panel', new THREE.BoxGeometry(.95, .03, .7), -.62, 2.02, -.25, 0, 0, .06).box('grey', .1, .16, .1, -.62, 1.94, -.25).cyl('hull', .2, .2, .16, 16, .45, 1.95, -.2).cyl('dark', .15, .15, .05, 16, .45, 2.05, -.2).cyl('metal', .012, .02, .9, 6, .95, 2.2, -.4).ball('eye', .035, .95, 2.66, -.4); for (const x of [-.45, .45]) k.cap('red', .16, .5, x, .5, -1.12, 0, 0, H); k.pipe('metal', .03, [-.8, .5, -1.1], [-1, .8, -1.05], [-.9, 1.4, -.98]).band('hab', R, R, .5, .85, .5, -.02, 1.04, -.15, 0, 0, H); return k.out();
  },
  oxy() {
    const k = new Kit().cyl('dark', .9, .95, .12, 24, 0, .06, 0).ball('hull', .5, -.34, .82, -.22).ball('hull', .4, .46, .66, .38).tor('blue', .505, .035, -.34, .82, -.22, H).tor('blue', .405, .035, .46, .66, .38, H).tor('grey', .505, .025, -.34, .82, -.22, 0, .6);
    for (const [x, z, r, y] of [[-.34, -.22, .5, .82], [.46, .38, .4, .66]]) ring(3, a => k.bar('metal', .035, [x + Math.cos(a) * r * .75, y - r * .5, z + Math.sin(a) * r * .75], [x + Math.cos(a) * r, .1, z + Math.sin(a) * r]));
    k.cyl('metal', .1, .12, 1.7, 14, .42, .95, -.48).tor('grey', .12, .03, .42, 1.3, -.48, H).cyl('dark', .17, .11, .16, 14, .42, 1.84, -.48).box('hull', .42, .46, .3, -.42, .34, .55).box('win', .26, .14, .04, -.42, .44, .71).box('amber', .05, .05, .04, -.52, .24, .71).box('cyan', .05, .05, .04, -.4, .24, .71).pipe('copper', .04, [-.34, 1.32, -.22], [0, 1.5, -.35], [.42, 1.45, -.48]).pipe('metal', .04, [.46, .3, .38], [.1, .2, .5], [-.25, .3, .55]).band('o2', .5, .5, .24, .35, .75, -.34, .84, -.22); return k.out();
  },
  green() {
    const k = new Kit().box('grey', 3.4, .3, 2.6, 0, .15, 0).box('hull', 3.44, .08, 2.64, 0, .3, 0); for (let r = -1; r < 2; r++) { k.box('dark', 2.9, .16, .46, 0, .4, r * .74).box('soil', 2.8, .05, .38, 0, .48, r * .74); for (let i = 0; i < 9; i++) { const x = -1.3 + i * .325, h = .2 + ((i * 7 + r * 3 + 9) % 5) * .035, z = r * .74 + ((i * 5) % 3 - 1) * .05; k.ico(i % 3 ? 'leaf' : 'leaf3', h * .72, x, .5 + h * .5, z, i, r + i).ico('leaf2', h * .46, x + .05, .5 + h * 1.05, z - .04, r, i * 2); if ((i + r) % 3 === 0) k.ball('fruit', .045, x + .1, .5 + h * .7, z + .12).ball('fruit', .04, x - .08, .5 + h * .9, z + .1); } }
    k.put('glass', new THREE.CylinderGeometry(1.22, 1.22, 3.16, 24, 1, true, 0, PI), 0, .32, 0, 0, 0, H); for (let i = 0; i < 5; i++) k.arc('hull', 1.23, .035, PI, -1.56 + i * .78, .32, 0, 0, H); for (const a of [.52, 1.57, 2.62]) k.box('hull', 3.16, .04, .05, 0, .32 + Math.sin(a) * 1.23, Math.cos(a) * 1.23, 0); for (const s of [-1, 1]) k.put('glass', new THREE.CircleGeometry(1.22, 24, 0, PI), s * 1.57, .32, 0, 0, s * H);
    for (const r of [-1, 0, 1]) k.box('lamp', 2.7, .03, .05, 0, 1.3 - Math.abs(r) * .3, r * .6).box('metal', 2.7, .03, .08, 0, 1.33 - Math.abs(r) * .3, r * .6); k.box('hull', .5, .95, .78, 1.72, .62, 0); door(k, 1.98, .16, 0, H, .46, .74); k.cyl('blue', .2, .2, .7, 16, -1.55, .5, 1.12).dec('h2o', .3, .15, -1.55, .56, 1.325); return k.out();
  },
  med() {
    const k = new Kit().box('grey', 1.7, .16, 1.5, 0, .08, 0).box('hull', 1.56, .98, 1.34, 0, .64, 0).box('hull', 1.3, .14, 1.1, 0, 1.18, 0).box('red', 1.58, .1, 1.36, 0, .34, 0).box('red', .66, .07, .22, 0, 1.28, 0).box('red', .22, .07, .66, 0, 1.28, 0); door(k, -.4, .14, .68, 0, .46, .78); k.box('grey', .6, .36, .06, .36, .74, .67).box('win', .5, .26, .05, .36, .74, .69).box('grey', .3, .22, .5, -.5, 1.24, -.2).cyl('dark', .1, .1, .04, 14, -.5, 1.36, -.2).cyl('metal', .012, .016, .6, 6, .6, 1.5, -.45).ball('heal', .045, .6, 1.8, -.45).dec('med', .3, .3, .786, .7, 0, 0, H).box('win', .05, .24, .5, -.78, .74, 0); return k.out();
  },
  dome() {
    const k = new Kit(), R = 1.66; k.lathe('hull', [[1.9, 0], [1.88, .16], [1.8, .34], [1.7, .4], [1.6, .4]], 40).cyl('soil', 1.62, 1.62, .1, 32, 0, .36, 0).cyl('leaf3', 1.5, 1.5, .03, 24, 0, .42, 0).half('glass', R, 0, .4, 0).tor('red', 1.82, .035, 0, .33, 0, H); for (let i = 0; i < 4; i++) k.arc('hull', R + .01, .028, PI, 0, .4, 0, 0, i * PI / 4); for (const [y, r] of [[.62, 1.53], [1.18, 1.17]]) k.tor('hull', r + .01, .025, 0, .4 + y, 0, H); k.cyl('metal', .16, .2, .1, 12, 0, 2.07, 0);
    for (const [x, z, h] of [[-.55, -.35, 1.05], [.5, -.7, .8], [-.45, .75, .65], [.95, -.05, .55], [-1.05, .2, .5]]) plant(k, x, .4, z, h); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .5 + (i % 5) * .2; k.ico(i % 2 ? 'leaf2' : 'leaf', .09, Math.cos(a) * r, .47, Math.sin(a) * r); } k.cyl('ice', .42, .42, .03, 20, .5, .44, .5).tor('grey', .42, .04, .5, .44, .5, H).box('wood', .4, .05, .13, -.1, .56, .15, 0, .5).box('lamp', .05, .05, .05, .05, .96, .25).cyl('dark', .015, .02, .5, 6, .05, .7, .25); return k.out();
  },
  ice() {
    const k = new Kit().box('grey', 1.6, .12, 1.6, 0, .08, 0); lattice(k, 'red', 0, 0, 1.05, .12, 2, 3, .34); k.box('hull', .52, .3, .52, 0, 2.05, 0).box('amber', .08, .06, .04, 0, 2.08, .27).cyl('hull', .27, .27, .74, 20, .62, .5, .58).cyl('ice', .2, .2, .06, 16, .62, .89, .58).tor('blue', .275, .025, .62, .62, .58, H).tor('blue', .275, .025, .62, .36, .58, H).pipe('metal', .04, [0, .2, 0], [.3, .24, .3], [.62, .24, .4]).band('h2o', .27, .27, .2, .4, 1.4, .62, .48, .58).cone('ice', .12, .3, 5, -.6, .25, .6).cone('ice', .09, .22, 5, -.45, .22, .66, .3); const g = k.out();
    sub(g, 'drill', new Kit().cyl('metal', .07, .07, 1.3, 12, 0, .2, 0).cone('metal', .12, .4, 10, 0, -.62, 0, PI).tor('metal', .15, .03, 0, -.35, 0, H + .3).tor('metal', .14, .03, 0, -.12, 0, H + .3).tor('metal', .13, .03, 0, .11, 0, H + .3).box('cyan', .26, .06, .08, 0, .6, 0), 0, .95, 0); return g;
  },
  mine() {
    const k = new Kit().cyl('dark', .62, .74, .22, 20, -.2, .11, 0).cyl('basalt', .5, .5, .02, 20, -.2, .23, 0).tor('gold', .6, .035, -.2, .23, 0, H).box('hull', .56, .72, .8, .66, .42, -.4).box('win', .04, .22, .4, .95, .54, -.4).box('grey', .6, .07, .84, .66, .81, -.4).box('amber', .05, .05, .05, .94, .24, -.1);
    for (const s of [-1, 1]) k.bar('red', .055, [-.2, 1.72, s * .1], [-.2, .15, s * .62], 8).bar('red', .05, [-.2, 1.72, s * .1], [.34, .15, s * .5], 8).bar('metal', .025, [-.2, .8, s * .4], [.12, .8, s * .3]); k.box('grey', .3, .16, .34, -.2, 1.72, 0).box('rust', .22, .06, 1, .55, .5, .5, .42).box('rust', .56, .3, .46, .55, .22, .68); for (let i = 0; i < 6; i++) k.ico(i % 2 ? 'ore' : 'copper', .1 + (i % 3) * .025, .4 + (i % 3) * .15, .42, .55 + (i >> 1) * .12, i, i); k.dec('warn', .26, .26, .66, .5, .004); const g = k.out();
    sub(g, 'wheel', new Kit().tor('metal', .36, .045, 0, 0, 0).tor('red', .3, .025, 0, 0, 0).box('metal', .7, .045, .05, 0, 0, 0).box('metal', .045, .7, .05, 0, 0, 0).cyl('dark', .07, .07, .2, 12, 0, 0, 0, H), -.2, 1.78, 0); return g;
  },
  factory() {
    const k = new Kit().box('grey', 3.5, .14, 3.2, 0, .07, 0).box('hull', 2.9, 1.15, 2.1, 0, .72, .3).box('blue', 2.94, .14, 2.14, 0, .3, .3); for (let i = 0; i < 3; i++) { const x = -.97 + i * .97; k.box('red', .98, .07, 2.12, x - .02, 1.5, .3, 0, 0, .55).box('dark', .07, .54, 2.1, x + .42, 1.5, .3).box('win', .04, .32, 1.8, x + .46, 1.52, .3); }
    for (const [x, h] of [[-1.05, 2.3], [-.5, 1.8]]) k.lathe('metal', [[.27, .14], [.2, .5], [.18, h], [.23, h + .04], [.23, h + .12], [.17, h + .12]], 20, x, 0, -1.2).tor('red', .19, .03, x, h - .15, -1.2, H); k.pipe('copper', .07, [.2, .3, -1.2], [.2, .8, -1.2], [.2, 1, -.9], [.2, 1, -.7]).pipe('copper', .07, [.45, .3, -1.2], [.45, .95, -1.2], [.45, 1.15, -.9], [.45, 1.15, -.7]).cap('hull', .28, .5, 1.05, .52, -1.12, 0, 0, H).tor('red', .285, .025, 1.05, .52, -1.12, 0, H);
    k.box('grey', 1.02, .92, .1, .75, .6, 1.36).box('dark', .86, .78, .08, .75, .55, 1.39); for (let i = 0; i < 4; i++) k.box('grey', .84, .025, .03, .75, .28 + i * .19, 1.44); k.dec('haz', 1, .09, .75, 1.03, 1.42).box('lamp', .3, .04, .06, .75, 1.13, 1.42); for (const x of [-1.05, -.4]) k.box('grey', .5, .36, .06, x, .84, 1.36).box('win', .4, .26, .05, x, .84, 1.385); k.dec('n7', .44, .22, 1.462, .85, .6, 0, H).box('rust', .4, .3, .4, -1.2, .29, 1.58).box('copper', .3, .22, .3, -.8, .25, 1.6, 0, .4); return k.out();
  },
  store() {
    const k = new Kit().box('grey', 1.8, .1, 1.8, 0, .05, 0); [['red', -.42, .42, -.42, 0], ['hull', .44, .42, -.42, 0], ['blue', -.42, .42, .46, 0], ['hull', -.4, 1.08, -.38, .06], ['rust', .44, .36, .46, .05]].forEach(([m, x, y, z, r], i) => { k.box(m, .78, .62, .8, x, y, z, 0, r); for (let j = -2; j < 3; j++) k.box(m, .05, .5, .83, x + j * .15, y, z, 0, r); for (const s of [-1, 1]) k.box('dark', .82, .06, .84, x, y + s * .29, z, 0, r); if (i > 1) k.box('metal', .03, .4, .03, x + .2, y, z + .43, 0, r); });
    k.dec('arrow', .4, .2, -.42, .42, .885).dec('n04', .36, .18, -.4, 1.1, .04).cyl('gold', .16, .16, .3, 14, .5, .84, .4).cyl('gold', .16, .16, .3, 14, .28, .84, .62); return k.out();
  },
  lab() {
    const k = new Kit().cyl('grey', .9, .95, .14, 28, 0, .07, 0).cyl('hull', .8, .82, .74, 28, 0, .5, 0).cyl('win', .812, .812, .2, 28, 0, .62, 0); ring(10, a => k.box('hull', .06, .24, .09, Math.cos(a) * .81, .62, Math.sin(a) * .81, 0, -a)); k.tor('blue', .82, .03, 0, .86, 0, H).put('hull', new THREE.SphereGeometry(.76, 28, 12, .22, PI * 2 - .44, 0, H), 0, .86, 0, 0, -H).put('dark', new THREE.SphereGeometry(.72, 24, 10, 0, PI * 2, 0, H), 0, .86, 0); for (const s of [-1, 1]) k.arc('blue', .775, .025, H, 0, .86, 0, 0, -H + s * .22 + PI);
    k.cyl('metal', .1, .13, .62, 16, 0, 1.4, .3, .75).cyl('visor', .1, .1, .02, 16, 0, 1.63, .51, .75); door(k, 0, .14, .82, 0, .42, .68); k.band('lab', .82, .82, .2, 1.05, .55, 0, .34, 0).box('hull', .3, .3, .3, -.75, .28, -.55).cyl('metal', .012, .015, .9, 6, -.75, .85, -.55).ball('cyan', .04, -.75, 1.32, -.55); return k.out();
  },
  rover() {
    const k = new Kit().box('grey', 1.88, .08, 1.88, 0, .04, 0); for (const s of [-1, 1]) k.box('hull', .12, 1, 1.7, s * .82, .56, -.05).box('red', .14, .1, 1.72, s * .82, .34, -.05).box('amber', .06, .06, .05, s * .82, .92, .82); k.box('hull', 1.7, .96, .1, 0, .55, -.86).put('hull', new THREE.CylinderGeometry(.88, .88, 1.7, 24, 1, false, 0, PI), 0, 1.02, -.05, 0, H, H); for (let i = 0; i < 3; i++) k.arc('red', .895, .03, PI, 0, 1.02, -.75 + i * .7); k.arc('grey', .8, .09, PI, 0, 1.02, .81).box('lamp', .5, .04, .05, 0, 1.66, .86).dec('haz', 1.4, .1, 0, .09, .72, -H).cyl('metal', .012, .016, .6, 6, .5, 2, -.6).ball('eye', .035, .5, 2.3, -.6);
    const g = k.out(), r = roverModel(); r.scale.setScalar(.6); r.position.set(0, .08, .05); r.name = 'parked'; g.add(r); return g;
  },
  antenna() {
    const k = new Kit().cyl('dark', .7, .78, .12, 24, 0, .06, 0); lattice(k, 'hull', 0, 0, .56, .1, 1.72, 4, .5); k.box('grey', .34, .1, .34, 0, 1.76, 0).box('hull', .46, .5, .4, .5, .36, .38).box('win', .3, .13, .04, .5, .46, .59).box('cyan', .05, .05, .04, .4, .3, .59).pipe('dark', .025, [.4, .3, .2], [.2, .2, .1], [.06, .6, .06], [.05, 1.6, .05]); const g = k.out();
    const o = sub(g, 'dish', new Kit(), 0, 1.86, 0), d = new Kit().put('hull', new THREE.SphereGeometry(1, 30, 9, 0, PI * 2, 0, .84), 0, .62, 0, PI).put('grey', new THREE.SphereGeometry(.985, 30, 9, 0, PI * 2, 0, .84), 0, .64, 0, PI).tor('red', .745, .025, 0, -.05, 0, H).cyl('dark', .12, .16, .2, 14, 0, -.42, 0).ball('eye', .055, 0, .52, 0).cyl('metal', .06, .05, .14, 10, 0, .44, 0); ring(3, a => d.bar('metal', .014, [Math.cos(a) * .7, -.02, Math.sin(a) * .7], [0, .46, 0])); const q = d.out(); q.children.forEach(c => { if (c.material === M.uber) c.material = M.dish; }); q.rotation.x = .75; q.position.y = .3; o.add(q); return g;
  },
  turret() {
    const k = new Kit().cyl('dark', .8, .88, .18, 24, 0, .09, 0).lathe('hull', [[.62, .18], [.6, .3], [.44, .6], [.42, .95], [.48, 1]], 24).tor('red', .46, .04, 0, .96, 0, H).band('haz', .8, .84, .1, 0, 1.6, 0, .1, 0).dec('warn', .22, .22, 0, .5, .53, -.45); bolts(k, 10, .72, .2); const g = k.out();
    sub(g, 'gun', new Kit().box('hull', .56, .4, .62, 0, .06, -.02).box('dark', .6, .14, .4, 0, .12, 0).box('red', .3, .06, .5, 0, .28, -.04).cyl('dark', .065, .08, .9, 14, -.17, .08, .68, H).cyl('dark', .065, .08, .9, 14, .17, .08, .68, H).cyl('metal', .085, .085, .14, 14, -.17, .08, 1.1, H).cyl('metal', .085, .085, .14, 14, .17, .08, 1.1, H).box('eye', .14, .07, .06, 0, .1, .31).box('grey', .2, .3, .4, .36, .02, -.1), 0, 1.24, 0); return g;
  },
  ship() {
    const b = new Kit().cyl('grey', 1.84, 1.92, .16, 36, 0, .08, 0).cyl('dark', 1.1, 1.1, .03, 30, 0, .18, 0), k = new Kit().lathe('hull', [[.62, .85], [.78, 1.1], [.84, 1.9], [.84, 3.7], [.76, 4.5]], 32).lathe('red', [[.76, 4.5], [.6, 5.15], [.36, 5.7], [.1, 6], [0, 6.02]], 32).lathe('copper', [[.3, .85], [.34, .7], [.5, .3], [.52, .26]], 24).tor('blue', .85, .035, 0, 3.7, 0, H).tor('blue', .85, .035, 0, 1.9, 0, H).tor('metal', .77, .03, 0, 4.5, 0, H);
    for (const y of [3.15, 4.1]) k.cyl('grey', .21, .21, .1, 20, 0, y, .8, H).cyl('win', .15, .15, .12, 20, 0, y, .81, H); ring(3, a => { a += .52; const c = Math.cos(a), s = Math.sin(a), f = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 1.9], [0, .5], [.75, -.32], [.95, -.32], [.95, .3]].map(p => new THREE.Vector2(...p))), { depth: .08, bevelSize: .025, bevelThickness: .025, bevelSegments: 1 }); k.put('red', f, c * .74 - s * .04 * -1, .55, s * .74 - c * .04, 0, -a).cyl('dark', .12, .16, .2, 12, c * 1.6, .26, s * 1.6); });
    k.band('ares', .84, .84, .4, .02, 1.7, 0, 2.55, 0); lattice(b, 'gold', -1.42, -.7, .42, .1, 5.2, 9); for (const y of [2.1, 3.6, 4.7]) b.box('grey', .8, .07, .2, -1, y, -.45, 0, -.45).box('amber', .05, .05, .05, -1.42, y + .1, -.48); b.ball('eye', .06, -1.42, 5.3, -.7); const g = b.out(); sub(g, 'rocket', k, 0, 0, 0); return g; // el cohete va aparte para poder despegar
  },
};
export function roverModel() {
  const k = new Kit().box('hull', .98, .34, 1.72, 0, .64, 0).box('dark', .8, .2, 1.9, 0, .5, 0).box('hull', .9, .42, .72, 0, .96, .42).put('visor', new RoundedBoxGeometry(.78, .3, .16, 1, .05), 0, 1, .74, -.28).box('visor', .04, .22, .42, .46, 1, .42).box('visor', .04, .22, .42, -.46, 1, .42).box('red', 1, .07, 1.74, 0, .72, 0).box('grey', .86, .07, .8, 0, 1.2, .4).box('rust', .4, .26, .4, .2, .94, -.5).box('blue', .32, .2, .36, -.22, .91, -.42).cap('hull', .13, .3, 0, .95, -.8, 0, 0, H);
  for (const s of [-1, 1]) k.box('lamp', .16, .09, .04, s * .32, .66, .88).box('eye', .12, .06, .03, s * .34, .66, -.87).bar('metal', .02, [s * .42, .8, -.1], [s * .42, 1.1, -.1]).bar('metal', .02, [s * .42, 1.1, -.1], [s * .42, 1.1, -.85]).bar('metal', .02, [s * .42, 1.1, -.85], [s * .42, .8, -.85]);
  k.cyl('metal', .012, .018, .9, 6, .36, 1.5, -.75).ball('eye', .035, .36, 1.95, -.75).box('lamp', .5, .07, .05, 0, 1.28, .74).dec('n04', .4, .2, 0, .6, -.957 + .0, 0, PI);
  for (const x of [-.56, .56]) for (const z of [-.62, 0, .62]) { k.lathe('tyre', [[.16, -.12], [.27, -.11], [.29, -.06], [.29, .06], [.27, .11], [.16, .12]], 16, x, .29, z, 0, 0, H).cyl('metal', .15, .15, .2, 12, x, .29, z, 0, 0, H).cyl('red', .05, .05, .27, 8, x, .29, z, 0, 0, H); for (let i = 0; i < 9; i++) { const a = i * .698; k.box('tyre', .24, .05, .06, x, .29 + Math.cos(a) * .29, z + Math.sin(a) * .29, a); } } return k.out();
}
const JC = { ing: 'red', geo: 'copper', bot: 'lime', med: 'blue', cie: 'teal', exp: 'gold', hero: 'red' };
const HAIR = ['hair1', 'hair2', 'hair3', 'hair4'];
const tube = (pts, sx = 1, sz = 1, n = 18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n).scale(sx, 1, sz), pad = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
export const HAND = [.165, .83, .37]; // dónde se sujeta el arma
export function personModel(job, free = 0, knee = job === 'hero') { // cuerpo, brazos y piernas articulados; free > 0: sin casco, porque el aire ya se respira; knee: rodillas que se doblan
  return cached('p' + job + free + knee, () => {
    const c = JC[job], he = job === 'hero', k = new Kit();
    // torso rígido, cintura de tela y arnés
    k.put('suit', tube([[0, .5], [.1, .5], [.128, .53], [.126, .58], [.112, .63], [.118, .66]], 1.06, .84), 0, 0, 0).put('shell', tube([[.112, .645], [.136, .67], [.158, .74], [.17, .82], [.158, .89], [.118, .935], [.1, .95]], 1.06, .8, 24), 0, 0, 0).put('suit2', tube([[.128, .565], [.137, .57], [.137, .605], [.128, .61]], 1.06, .84)).box('metal', .05, .036, .02, 0, .588, .117).box('suit2', .06, .075, .035, .125, .56, .055, 0, .9).box('suit2', .05, .065, .035, -.13, .56, .045, 0, -.95);
    for (const s of [-1, 1]) k.box('suit2', .032, .2, .014, s * .078, .85, .124, -.16, 0, s * .1).box('suit2', .032, .15, .014, s * .083, .7, .126, .12, 0, -s * .04).box('metal', .036, .022, .02, s * .08, .775, .138);
    k.put('grey', pad(.13, .1, .05, .014), 0, .75, .142).put('dark', pad(.076, .05, .014, .005), -.016, .762, .168).box('cyan', .06, .034, .008, -.016, .762, .174).cyl('amber', .009, .009, .012, 8, .046, .775, .17, H).cyl('red', .009, .009, .012, 8, .046, .75, .17, H).box('metal', .09, .008, .01, 0, .717, .168).put(c, pad(.05, .032, .01, .004), .085, .85, .145, -.18, .3);
    // mochila de soporte vital
    k.put('shell', pad(.27, .37, .12, .035), 0, .79, -.185).put(c, pad(.2, .1, .02, .008), 0, .885, -.243).put('grey', pad(.15, .13, .02, .008), 0, .74, -.243).box('dark', .11, .012, .012, 0, .77, -.256).box('dark', .11, .012, .012, 0, .745, -.256).box('dark', .11, .012, .012, 0, .72, -.256).box('lamp', .03, .018, .012, .07, .64, -.248).box('eye', .03, .018, .012, -.07, .64, -.248);
    for (const s of [-1, 1]) k.cap('metal', .038, .2, s * .15, .78, -.185).cyl('suit2', .042, .042, .022, 12, s * .15, .84, -.185).cyl('suit2', .042, .042, .022, 12, s * .15, .72, -.185).pipe('suit2', .014, [s * .1, .95, -.15], [s * .155, .985, -.04], [s * .13, .9, .1], [s * .055, .79, .15]);
    if (free) {
      const hr = HAIR[free % 4], sk = 'skin' + (free % 3 + 1), hd = (r, ...a) => new THREE.SphereGeometry(r, 24, 16, ...a).scale(.9, 1.1, 1); k.put('metal', tube([[.1, .945], [.112, .955], [.112, .975], [.1, .985]], 1, .9)).put(sk, tube([[.055, .93], [.047, .98], [.052, 1.03]], 1, 1, 12)).put(sk, hd(.098), 0, 1.09, 0).put(sk, hd(.07), 0, 1.035, .022).put(hr, hd(.107, 0, PI * 2, 0, 1.5), 0, 1.1, -.014, -.38).cone(sk, .014, .035, 8, 0, 1.078, .1, .35).ball('shell', .015, -.034, 1.1, .078).ball('shell', .015, .034, 1.1, .078).ball('dark', .009, -.034, 1.1, .088).ball('dark', .009, .034, 1.1, .088).box(hr, .03, .006, .012, -.035, 1.122, .09).box(hr, .03, .006, .012, .035, 1.122, .09).ball(sk, .02, -.088, 1.085, -.005).ball(sk, .02, .088, 1.085, -.005);
      if (free % 4 === 1) k.ball(hr, .048, 0, 1.13, -.115); if (free % 4 === 3) k.cap(hr, .04, .1, 0, 1.03, -.085);
    } else {
      k.put('metal', tube([[.1, .94], [.122, .95], [.128, .965], [.122, .98], [.1, .985]], 1, .94)).put('shell', new THREE.SphereGeometry(.142, 32, 22).scale(1, 1.06, 1.05), 0, 1.085, -.006).put('dark', new THREE.SphereGeometry(.1465, 30, 14, .42, PI - .84, .86, 1.2).scale(1, 1.06, 1.05), 0, 1.085, -.005).put('visor', new THREE.SphereGeometry(.15, 30, 14, .52, PI - 1.04, .95, 1.03).scale(1, 1.06, 1.05), 0, 1.085, -.004).put(c, new THREE.TorusGeometry(.1475, .0085, 6, 22, 1.75).scale(1, 1.06, 1.05), 0, 1.085, -.006, 0, H, 0);
      for (const s of [-1, 1]) k.cyl('suit2', .036, .04, .024, 14, s * .146, 1.08, -.012, 0, 0, H).put('grey', pad(.028, .036, .06, .008), s * .148, 1.142, .03).cyl('lamp', .011, .011, .01, 10, s * .148, 1.142, .062, H);
      k.put('metal', new THREE.TorusGeometry(.1, .007, 6, 24, 2.3).scale(1.38, 1, 1), 0, 1.2, .03, -1.15, 0, .42);
    }
    if (he) k.cyl('metal', .004, .006, .26, 5, -.1, 1.09, -.21).ball('eye', .012, -.1, 1.225, -.21).dec('n04', .13, .065, 0, .885, -.2545, 0, PI);
    const g = k.out();
    for (const s of [-1, 1]) {
      const L = new Kit().put('suit', tube([[0, .03], [.06, .02], [.074, -.03], [.075, -.08], [.066, -.15], [.056, -.215], [.055, -.24]], 1, 1.04)).put('suit2', tube([[.074, -.1], [.079, -.105], [.077, -.13], [.07, -.135]], 1, 1.04, 14)).put(c, pad(.012, .05, .05, .005), s * .074, -.115, 0), S = new Kit().put('suit2', pad(.088, .085, .05, .018), 0, .002, .037, -.05).put('suit', tube([[.053, .03], [.055, 0], [.065, -.05], [.062, -.12], [.054, -.17]], 1, 1.05)).put('suit2', tube([[.058, -.155], [.068, -.16], [.068, -.195], [.06, -.2]], 1, 1.08, 14)).put('shell', pad(.1, .075, .19, .034), 0, -.215, .026).put('grey', pad(.104, .04, .07, .014), 0, -.228, .098).put('dark', pad(.106, .026, .208, .008), 0, -.25, .027);
      sub(g, 'leg' + s, L, s * .078, .505, 0); const lg = g.children.at(-1); sub(lg, 'shin' + s, S, 0, -.243, 0); if (!knee) { const p = [lg.children[0], lg.children[1].children[0]]; p[1].geometry.translate(0, -.243, 0); p[0].geometry = mergeGeometries([p[0].geometry, p[1].geometry]); lg.remove(lg.children[1]); }
      sub(g, 'arm' + s, new Kit().ball('suit2', .056, 0, 0, 0).put('shell', new THREE.SphereGeometry(.071, 18, 10, 0, PI * 2, 0, 1.5), s * .004, .004, 0, 0, 0, -s * .55).put(c, new THREE.TorusGeometry(.0715, .006, 6, 20), s * .004, .004, 0, H, s * .55, 0).put('suit', tube([[.046, -.01], [.053, -.05], [.05, -.1], [.043, -.145], [.043, -.165]], 1, 1.05, 14)).put(c, tube([[.052, -.075], [.056, -.078], [.055, -.095], [.05, -.1]], 1, 1.05, 14)).put('suit2', pad(.058, .06, .04, .014), 0, -.16, -.03, .15).put('suit', tube([[.041, .01], [.047, -.04], [.044, -.085], [.038, -.115]], 1, 1, 14), 0, -.165, 0, -.3).put('metal', tube([[.04, -.1], [.046, -.104], [.046, -.12], [.04, -.124]], 1, 1, 14), 0, -.165, 0, -.3).put('dark', pad(.05, .032, .012, .004), 0, -.225, .058, 1.27).put('suit2', pad(.052, .078, .058, .02), 0, -.325, .046, -.3).cap('suit2', .013, .03, -s * .03, -.312, .068, -.5, 0, s * .35), s * .19, .862, 0);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.parent === g || knee; }); return g;
  });
}
// ---------- Recursos del terreno
const vein = (k, n, s) => { for (let i = 0; i < n; i++) { const q = s * (.55 + (i * 37 % 10) / 15); k.put(i % 3 === 1 ? 'oreB' : 'oreA', rockGeo(i + 70, 3, .3).scale(q, q, q), Math.cos(i * 2.4) * s * i * .33, s * .3, Math.sin(i * 2.4) * s * i * .33, i * .3, i * 2, 0); } return k; };
const shard = (k, m, n, s) => { for (let i = 0; i < n; i++) { const h = s * (1 + (i * 53 % 10) / 7), a = i * 2.4, r = i ? s * .42 : 0; k.put(m, gemGeo(s * (.17 + (i * 29 % 7) * .012), h * 1.06), Math.cos(a) * r, -.04, Math.sin(a) * r, Math.sin(a) * .35, i, -Math.cos(a) * .35); } return k; };
export const NODE = {
  ore: () => vein(new Kit(), 6, .55).out(), ice: () => shard(new Kit(), 'ice', 7, .72).out(), crystal: () => shard(new Kit(), 'gemA', 6, .55).out(),
  scrap: () => new Kit().box('hull', 1, .06, .66, 0, .2, 0, .3, .4).box('foe', .42, .34, .4, .36, .2, .32, .2, .6).pipe('copper', .045, [-.5, .1, .3], [-.2, .4, .2], [.1, .2, .5], [.4, .5, .1]).cyl('red', .11, .11, .8, 14, -.3, .18, .25, H, .5).box('grey', .3, .05, .5, .1, .34, -.28, -.4, 0, .5).bar('metal', .025, [-.1, .1, -.2], [.3, .75, -.35]).out(),
  crate: () => new Kit().box('blue', .96, .58, .72, 0, .33, 0).box('hull', 1, .1, .76, 0, .62, 0).box('dark', .1, .64, .78, -.3, .34, 0).box('dark', .1, .64, .78, .3, .34, 0).box('cyan', .16, .05, .03, 0, .5, .37).dec('logo', .26, .26, 0, .28, .363).out(),
};
export const DEPOT = (k, v) => cached(k + v, () => { const t = new Kit(); if (k === 'ice') shard(t, 'ice', 5 + v, .48 + v * .06); else vein(t, 5 + v, .4 + v * .04); return t.out(); });
export function dogModel() { // Tuerca, el perro robot
  return cached('dog', () => {
    const k = new Kit().cap('hull', .17, .34, 0, .46, 0, H).box('red', .2, .05, .3, 0, .62, -.02).box('grey', .3, .12, .3, 0, .44, .02).cyl('dark', .09, .1, .12, 14, 0, .52, .3, H - .5).box('hull', .26, .22, .26, 0, .66, .42).box('dark', .2, .1, .04, 0, .68, .555).box('cyan', .05, .05, .02, -.05, .69, .58).box('cyan', .05, .05, .02, .05, .69, .58).box('grey', .13, .1, .14, 0, .6, .6).ball('dark', .03, 0, .63, .68).box('amber', .12, .03, .02, 0, .5, -.36);
    for (const s of [-1, 1]) k.box('red', .05, .16, .1, s * .12, .82, .38, -.25, 0, s * -.2); const g = k.out();
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; sub(g, 'l' + i, new Kit().ball('dark', .065, 0, 0, 0).bar('metal', .035, [0, 0, 0], [0, -.2, -.05]).bar('grey', .03, [0, -.2, -.05], [0, -.36, .02]).ball('dark', .045, 0, -.37, .03), s * .15, .4, i < 2 ? .2 : -.2); }
    sub(g, 'tail', new Kit().bar('metal', .015, [0, 0, 0], [0, .26, -.12]).ball('eye', .035, 0, .28, -.13), 0, .56, -.32); return g;
  });
}
