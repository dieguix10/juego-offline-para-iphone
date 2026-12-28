import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .75, metalness: .05, flatShading: true, ...o });
export const M = {
  hull: std(0xeee7e0), grey: std(0x9a9292), dark: std(0x3b3337), red: std(0xd0472a), blue: std(0x2f7fc4),
  panel: std(0x173a78, { roughness: .25, metalness: .5, emissive: 0x0a1c44 }), metal: std(0xb9b4b2, { metalness: .6, roughness: .35 }),
  glass: std(0xa9dcec, { transparent: true, opacity: .28, roughness: .05, metalness: .1, depthWrite: false, flatShading: false }),
  win: std(0x33404a, { emissive: 0xffc98a, emissiveIntensity: .2, roughness: .3 }),
  cyan: std(0x2b8fb0, { emissive: 0x36c8f0, emissiveIntensity: 1.2 }), leaf: std(0x4f9a43), leaf2: std(0x7fbf4a), soil: std(0x4b2e24),
  ice: std(0xbfe6f5, { roughness: .15, emissive: 0x3a86a8, emissiveIntensity: .3 }), ore: std(0x4a3d49, { metalness: .55, roughness: .35 }), copper: std(0xd58a52, { metalness: .5, roughness: .4 }),
  pad: std(0x7a5448), visor: std(0x2a5d86, { metalness: .7, roughness: .1, emissive: 0x184a70 }),
};
const tf = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); return g; };
export class Kit {
  constructor() { this.p = {}; }
  put(m, g, ...t) { (this.p[m] ??= []).push(tf(g, ...t)); return this; }
  box(m, w, h, d, ...t) { return this.put(m, new THREE.BoxGeometry(w, h, d), ...t); }
  cyl(m, a, b, h, n, ...t) { return this.put(m, new THREE.CylinderGeometry(a, b, h, n), ...t); }
  ball(m, r, ...t) { return this.put(m, new THREE.SphereGeometry(r, 14, 10), ...t); }
  half(m, r, ...t) { return this.put(m, new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), ...t); }
  ico(m, r, ...t) { return this.put(m, new THREE.IcosahedronGeometry(r, 0), ...t); }
  tor(m, r, w, ...t) { return this.put(m, new THREE.TorusGeometry(r, w, 6, 20), ...t); }
  out() {
    const g = new THREE.Group();
    for (const k in this.p) { const m = new THREE.Mesh(mergeGeometries(this.p[k]), M[k]); m.castShadow = k !== 'glass'; m.receiveShadow = true; if (k === 'glass') m.renderOrder = 2; g.add(m); }
    return g;
  }
}
const H = Math.PI / 2;
export const sub = (g, name, kit, x, y, z) => { const o = kit.out(); o.name = name; o.position.set(x, y, z); g.add(o); return o; };
const tunnel = (k, r, len, y, z = 0) => { // módulo cilíndrico tumbado con anillos y ventanas
  k.cyl('hull', r, r, len, 12, 0, y, z, 0, 0, H);
  for (const s of [-1, 1]) { k.cyl('grey', r * .7, r, .28, 12, s * (len / 2 + .14), y, z, 0, 0, -s * H); k.tor('red', r, .05, s * len * .32, y, z, 0, H); }
};
export const BUILD = {
  lander() {
    const k = new Kit();
    k.cyl('hull', .75, 1.35, 1.5, 8, 0, 1.65, 0).cyl('grey', 1.4, 1.15, .4, 8, 0, .75, 0).cyl('dark', .3, .55, .5, 8, 0, .35, 0).cyl('red', .78, .82, .2, 8, 0, 2.42, 0).half('hull', .72, 0, 2.5, 0).cyl('metal', .03, .03, 1, 4, .2, 3.5, 0).ball('cyan', .08, .2, 4, 0);
    for (let i = 0; i < 4; i++) { const a = i * H + H / 2, c = Math.cos(a), s = Math.sin(a); k.box('grey', .13, 1.3, .13, c * 1.45, .6, s * 1.45, s * .5, 0, -c * .5).cyl('dark', .32, .36, .1, 8, c * 1.65, .06, s * 1.65); }
    for (let i = 0; i < 8; i++) { const a = i * H / 2 + H / 4; k.box('win', .08, .3, .38, Math.cos(a) * 1.02, 1.75, Math.sin(a) * 1.02, 0, -a, .4); }
    k.box('grey', .7, .06, 1.3, 0, .38, 1.6, .55); return k.out();
  },
  solar() {
    const k = new Kit().cyl('grey', .07, .12, 1, 6, 0, .5, 0).cyl('dark', .32, .38, .1, 8, 0, .05, 0); const g = k.out(); const p = new Kit();
    for (const s of [-1, 1]) { p.box('panel', .82, .05, 1.5, s * .45, .05, 0); for (let i = -1; i < 2; i++) p.box('metal', .82, .02, .03, s * .45, .085, i * .5); p.box('metal', .03, .02, 1.5, s * .45, .085, 0); }
    p.box('hull', .08, .09, 1.55, 0, .04, 0); sub(g, 'sunhead', p, 0, 1, 0); return g;
  },
  battery() {
    const k = new Kit().box('dark', 1.6, .14, 1.4, 0, .07, 0);
    for (let i = -1; i < 2; i++) k.box('hull', .42, .95, 1.1, i * .5, .6, 0).box('cyan', .22, .5, .03, i * .5, .65, .57).box('red', .43, .08, 1.11, i * .5, 1.02, 0); return k.out();
  },
  reactor() {
    const k = new Kit().cyl('dark', 1.75, 1.85, .2, 12, 0, .1, 0).cyl('hull', .95, 1.35, 1.6, 12, 0, 1, 0).half('hull', .95, 0, 1.8, 0).tor('red', 1.15, .07, 0, 1.1, 0, H).tor('cyan', 1.27, .06, 0, .6, 0, H);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.box('grey', .7, 1.3, .1, Math.cos(a) * 1.5, .8, Math.sin(a) * 1.5, 0, -a); } const g = k.out();
    sub(g, 'spin', new Kit().tor('cyan', .5, .05, 0, 0, 0, H).box('metal', 1, .05, .05, 0, 0, 0), 0, 2.95, 0); return g;
  },
  habitat() {
    const k = new Kit(); tunnel(k, .85, 2.7, 1); k.box('grey', 3, .25, .5, 0, .15, -.5).box('grey', 3, .25, .5, 0, .15, .5);
    for (let i = -1; i < 2; i++) k.box('win', .5, .32, .06, i * .8, 1.15, .82); k.cyl('hull', .42, .42, 1, 10, .1, .7, 1.1, H).box('dark', .5, .75, .06, .1, .6, 1.62).cyl('metal', .03, .03, .9, 4, -.9, 2.2, 0).box('blue', .5, .06, .7, .7, 1.86, 0); return k.out();
  },
  oxy() {
    const k = new Kit().cyl('dark', .85, .9, .14, 10, 0, .07, 0).ball('hull', .52, -.3, .85, -.2).ball('hull', .42, .45, .65, .35).tor('blue', .53, .05, -.3, .85, -.2, H).tor('blue', .43, .05, .45, .65, .35, H).cyl('metal', .07, .07, 1.7, 6, .45, .9, -.45).cyl('grey', .14, .1, .2, 6, .45, 1.8, -.45).box('win', .3, .3, .1, -.45, .35, .5).cyl('metal', .05, .05, .8, 6, .1, .4, .1, 0, 0, H); return k.out();
  },
  green() {
    const k = new Kit().box('grey', 3.3, .3, 2.5, 0, .15, 0).box('soil', 3, .1, 2.2, 0, .33, 0);
    for (let r = -1; r < 2; r++) for (let i = 0; i < 7; i++) k.ico((i + r) % 2 ? 'leaf' : 'leaf2', .2 + ((i * 7 + r) % 3) * .05, -1.3 + i * .43, .52, r * .65);
    k.put('glass', new THREE.CylinderGeometry(1.2, 1.2, 3.1, 14, 1, false, 0, Math.PI), 0, .3, 0, 0, 0, H);
    for (let i = 0; i < 4; i++) k.put('hull', new THREE.TorusGeometry(1.2, .045, 5, 14, Math.PI), -1.5 + i, .3, 0, 0, H); k.box('hull', 3.1, .07, .07, 0, 1.5, 0).box('cyan', 2.8, .05, .06, 0, 1.36, 0).box('hull', .5, .9, .7, 1.75, .6, 0); return k.out();
  },
  med() {
    const k = new Kit().box('hull', 1.55, .95, 1.35, 0, .6, 0).box('grey', 1.65, .16, 1.45, 0, .08, 0).box('grey', 1.6, .1, 1.4, 0, 1.1, 0).box('red', .75, .08, .24, 0, 1.18, 0).box('red', .24, .08, .75, 0, 1.18, 0).box('dark', .4, .65, .05, -.4, .45, .69).box('win', .5, .28, .05, .35, .7, .69); return k.out();
  },
  dome() {
    const k = new Kit().cyl('hull', 1.75, 1.85, .4, 18, 0, .2, 0).cyl('soil', 1.55, 1.55, .1, 18, 0, .42, 0).half('glass', 1.62, 0, .42, 0).tor('red', 1.68, .05, 0, .42, 0, H).cyl('ice', .4, .4, .06, 10, .6, .48, .5);
    for (const [x, z, h] of [[-.5, -.3, 1], [.5, -.6, .75], [-.4, .7, .6], [.9, 0, .5]]) k.cyl('soil', .04, .07, h * .7, 5, x, .45 + h * .35, z).ico('leaf', h * .38, x, .5 + h * .85, z).ico('leaf2', h * .24, x + .15, .7 + h * .95, z); return k.out();
  },
  ice() {
    const k = new Kit().box('grey', 1.5, .12, 1.5, 0, .1, 0);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box('red', .08, 1.9, .08, a * .42, 1, b * .42, -b * .2, 0, a * .2); k.box('hull', .5, .3, .5, 0, 1.95, 0).cyl('ice', .3, .3, .8, 10, .62, .55, .55).cyl('metal', .32, .32, .08, 10, .62, .98, .55); const g = k.out();
    sub(g, 'drill', new Kit().cyl('metal', .09, .02, 1.6, 5, 0, 0, 0).tor('metal', .16, .04, 0, -.3, 0, H).tor('metal', .13, .04, 0, 0, 0, H).box('cyan', .3, .08, .1, 0, .6, 0), 0, .95, 0); return g;
  },
  mine() {
    const k = new Kit().cyl('dark', .65, .75, .25, 8, -.2, .12, 0).box('hull', .6, .7, .8, .65, .4, -.35).box('win', .05, .25, .4, .97, .5, -.35).box('copper', .5, .3, .5, .65, .2, .55).ico('ore', .22, .6, .42, .5).ico('copper', .15, .8, .4, .65);
    for (const s of [-1, 1]) k.box('red', .1, 1.7, .1, -.2, .85, s * .55, -s * .25); const g = k.out();
    sub(g, 'wheel', new Kit().tor('metal', .4, .07, 0, 0, 0).box('metal', .8, .06, .06, 0, 0, 0).box('metal', .06, .8, .06, 0, 0, 0), -.2, 1.65, 0); return g;
  },
  factory() {
    const k = new Kit().box('hull', 2.9, 1.2, 2.2, 0, .7, .2).box('grey', 3.2, .16, 3, 0, .08, 0);
    for (let i = 0; i < 3; i++) k.put('red', new THREE.CylinderGeometry(.5, .5, 2.2, 3), -1 + i, 1.45, .2, H, 0, 0); k.cyl('metal', .2, .26, 1.9, 8, -1, 1, -1.2).cyl('metal', .2, .26, 1.5, 8, -.4, .8, -1.2).cyl('red', .22, .22, .15, 8, -1, 1.85, -1.2);
    for (let i = 0; i < 3; i++) k.box('win', .55, .3, .05, -.95 + i * .95, .95, 1.32); k.box('dark', .8, .6, .06, .8, .45, 1.32).box('copper', .4, .4, .4, 1.2, .3, -1.1); return k.out();
  },
  store() {
    const k = new Kit().box('grey', 1.75, .1, 1.75, 0, .05, 0); [['red', -.4, .4, -.4], ['hull', .42, .4, -.4], ['blue', -.4, .4, .45], ['hull', -.38, 1.1, -.38], ['copper', .42, .35, .45]].forEach(([m, x, y, z]) => k.box(m, .74, .66, .74, x, y, z).box('dark', .76, .06, .76, x, y, z)); return k.out();
  },
  lab() {
    const k = new Kit().cyl('grey', .85, .9, .14, 8, 0, .07, 0).cyl('hull', .78, .78, .8, 8, 0, .5, 0).half('blue', .7, 0, .9, 0).box('win', 1.0, .24, 1.35, 0, .6, 0).cyl('metal', .07, .1, .8, 6, .1, 1.6, .15, .7).box('dark', .4, .5, .05, 0, .4, .74); return k.out();
  },
  rover() {
    const k = new Kit().box('grey', 1.8, .1, 1.8, 0, .05, 0).box('hull', .1, 1.05, 1.6, -.8, .55, 0).box('hull', .1, 1.05, 1.6, .8, .55, 0).box('hull', 1.7, .95, .1, 0, .55, -.78); k.put('red', new THREE.CylinderGeometry(.86, .86, 1.65, 10, 1, false, 0, Math.PI), 0, 1, 0, 0, H, H); const g = k.out(); const r = roverModel(); r.scale.setScalar(.62); r.position.set(0, .1, .1); r.name = 'parked'; g.add(r); return g;
  },
  antenna() {
    const k = new Kit().cyl('dark', .6, .7, .14, 8, 0, .07, 0).cyl('hull', .12, .22, 1.7, 6, 0, .95, 0).box('hull', .5, .5, .4, .4, .35, .3).box('cyan', .2, .1, .03, .4, .42, .51); const g = k.out();
    const d = new Kit().put('hull', new THREE.SphereGeometry(.95, 14, 6, 0, 6.29, 0, .85), 0, .55, 0, Math.PI).cyl('metal', .03, .03, .8, 4, 0, .1, 0).ball('red', .09, 0, .52, 0); M.hull.side = THREE.DoubleSide;
    const o = sub(g, 'dish', d, 0, 1.95, 0); o.children.forEach(c => c.rotation.x = .7); return g;
  },
  turret() {
    const k = new Kit().cyl('dark', .75, .85, .2, 8, 0, .1, 0).cyl('hull', .4, .6, .8, 8, 0, .6, 0).tor('red', .45, .05, 0, .9, 0, H); const g = k.out();
    sub(g, 'gun', new Kit().ball('hull', .38, 0, 0, 0).cyl('dark', .07, .09, 1.1, 6, -.17, .15, .5, 1.1).cyl('dark', .07, .09, 1.1, 6, .17, .15, .5, 1.1).box('cyan', .18, .1, .1, 0, .3, .25), 0, 1.2, 0); return g;
  },
  ship() {
    const k = new Kit().cyl('grey', 1.8, 1.9, .2, 12, 0, .1, 0).cyl('hull', .75, .75, 3.6, 12, 0, 2.6, 0).put('red', new THREE.ConeGeometry(.75, 1.4, 12), 0, 5.1, 0).cyl('dark', .5, .7, .5, 10, 0, .6, 0).tor('blue', .76, .06, 0, 3.7, 0, H).ball('win', .24, 0, 3.4, .62);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .5; k.box('red', .9, 1.4, .1, Math.cos(a) * 1, 1.1, Math.sin(a) * 1, 0, -a, -.3); } k.box('metal', .2, 4.6, .2, -1.5, 2.3, -.8).box('metal', 1, .1, .2, -1, 3.6, -.6).box('metal', 1, .1, .2, -1, 2, -.6); return k.out();
  },
};
export function roverModel() {
  const k = new Kit().box('hull', 1, .45, 1.7, 0, .65, 0).box('visor', .8, .35, .5, 0, .95, .5).box('red', 1.02, .1, 1.72, 0, .5, 0).box('grey', .8, .2, .7, 0, .95, -.4).cyl('metal', .02, .02, .8, 4, .35, 1.4, -.6).box('win', .2, .1, .04, -.3, .65, .87).box('win', .2, .1, .04, .3, .65, .87);
  for (const x of [-.58, .58]) for (const z of [-.6, 0, .6]) k.cyl('dark', .27, .27, .2, 10, x, .27, z, 0, 0, H); return k.out();
}
const JC = { ing: 'red', geo: 'copper', bot: 'leaf2', med: 'blue', cie: 'cyan', exp: 'dark' }, pc = {};
export function personModel(job) {
  pc[job] ??= (() => { const c = JC[job]; const g = new Kit().ball('hull', .19, 0, .82, 0).box('visor', .24, .16, .12, 0, .83, .13).box('hull', .32, .36, .22, 0, .5, 0).box(c, .34, .1, .24, 0, .55, 0).box(c, .24, .34, .14, 0, .55, -.17).box('hull', .1, .32, .12, -.22, .5, 0).box('hull', .1, .32, .12, .22, .5, 0).out(); const mk = x => { const l = new Kit().box('hull', .12, .32, .14, 0, -.14, 0).box('dark', .13, .08, .2, 0, -.3, .03).out(); l.name = 'leg' + x; l.position.set(x * .09, .33, 0); g.add(l); }; mk(-1); mk(1); g.traverse(o => o.receiveShadow = false); return g; })();
  return pc[job].clone();
}
