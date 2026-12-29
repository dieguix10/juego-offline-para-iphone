// Marte verde en pantalla: lagos, musgo, plantas, lluvia y pájaros. Todo crece con las barras de la partida.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TYPES } from './data.js';
import { G, tex } from './materials.js';
import { LAKES, POIS, height, level, noise, waterAt, w2 } from './terrain.js';
import { thaw } from './terra.js';
const PI = Math.PI, O = new THREE.Object3D(), C = new THREE.Color(), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let sd = 99; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + rn() * (b - a);
const tint = (g, c, jit = .06) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { C.set(c).offsetHSL(0, 0, (rn() - .5) * jit); for (let j = 0; j < 3; j++) a.set([C.r, C.g, C.b], (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
const blob = (r, x, y, z, c, sy = .85) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + noise(p.getX(i) * 3 / r + 9 + x, p.getZ(i) * 3 / r + p.getY(i) * 2 / r + 9) * .4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sy, p.getZ(i) * k); } return tint(g.translate(x, y, z), c); };
const trunk = (a, b, h) => tint(new THREE.CylinderGeometry(a, b, h, 6).translate(0, h / 2, 0), 0x5b3a28);
const PLANTS = { // forma de cada planta
  pine: () => [trunk(.07, .13, .8), ...[0, 1, 2, 3].map(i => tint(new THREE.ConeGeometry(.82 - i * .18, .95 - i * .1, 8, 1).rotateY(i).translate(0, 1 + i * .52, 0), [0x24502a, 0x2c5f30, 0x357038, 0x448545][i]))],
  oak: () => [trunk(.09, .16, 1.2), blob(.78, 0, 1.75, 0, 0x4d8a32), blob(.52, .5, 1.45, .15, 0x3f7a2c), blob(.48, -.42, 1.5, -.25, 0x5b9a3a), blob(.44, .1, 2.25, -.1, 0x6fae45)],
  bloom: () => [trunk(.07, .13, 1.1), blob(.62, 0, 1.6, 0, 0xe48aa0), blob(.46, .42, 1.4, .1, 0xf0a8b4), blob(.42, -.36, 1.45, -.2, 0xd8728e), blob(.36, .05, 2.02, .05, 0xf7c4c8)],
  bush: () => [blob(.34, 0, .22, 0, 0x4a7f30, .75), blob(.25, .28, .16, .1, 0x5f9a3a, .75), blob(.22, -.22, .15, .14, 0x3d6f2a, .75)],
  grass: () => [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * .9, h = .3 + (i * 7 % 5) * .07, g = new THREE.BufferGeometry(), w = .035, x = Math.cos(a) * .1, z = Math.sin(a) * .1, l = .16; g.setAttribute('position', new THREE.Float32BufferAttribute([x - w * Math.sin(a), 0, z + w * Math.cos(a), x + w * Math.sin(a), 0, z - w * Math.cos(a), x + Math.cos(a) * l, h, z + Math.sin(a) * l], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(6, 2)); return tint(g, i % 2 ? 0x7fae3f : 0x5c9434, .1); }),
  flower: () => [tint(new THREE.CylinderGeometry(.012, .015, .3, 4).translate(0, .15, 0), 0x4f8a34), ...[0, 1, 2, 3, 4].map(i => tint(new THREE.ConeGeometry(.045, .12, 4).rotateZ(PI / 2).translate(.06, 0, 0).rotateY(i * 1.257).translate(0, .31, 0), 0xffffff, .02)), tint(new THREE.IcosahedronGeometry(.035, 0).translate(0, .32, 0), 0xffd35a)],
};
const PETAL = [0xf6c445, 0xf08a5a, 0xe7e2f5, 0xb48cf0, 0xf27ba0], SPOT = 220; // hueco para los árboles plantados a mano
export class GreenView {
  constructor(v) {
    this.v = v; this.g = new THREE.Group(); this.g.visible = false; v.out.add(this.g); this.key = ''; this.uT = G.terra;
    const m = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide, envMapIntensity: .55 }); m.onBeforeCompile = s => { s.uniforms.uTm = G.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTm;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5,sw=(sin(uTm*1.5+ph)+sin(uTm*3.7+ph*2.)*.35)*.022*min(position.y*position.y,3.);transformed.x+=sw;transformed.z+=sw*.6;\n#endif'); }; m.customProgramCacheKey = () => 'flora'; m.userData.ei = .55;
    this.spots(); this.im = {}; for (const k in PLANTS) { const n = this.at[k].length + (['pine', 'oak', 'bloom'].includes(k) ? SPOT : 0), i = this.im[k] = new THREE.InstancedMesh(mergeGeometries(PLANTS[k]()), m, n); i.count = 0; i.frustumCulled = false; i.receiveShadow = true; i.castShadow = !['grass', 'flower'].includes(k); if (k === 'flower') { i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); } this.g.add(i); }
    this.lakes(); this.rain(); this.birds();
  }
  spots() { // dónde puede salir cada planta y con cuánta vida
    const at = this.at = { pine: [], oak: [], bloom: [], bush: [], grass: [], flower: [] }, P = Object.values(POIS), N = { pine: 190, oak: 150, bloom: 46, bush: 170, grass: 1150, flower: 260 };
    for (const k in N) { const tall = ['pine', 'oak', 'bloom'].includes(k), low = k === 'grass' || k === 'flower'; for (let t = 0; t < N[k] * 6 && at[k].length < N[k]; t++) {
      const a = rn() * 6.283, home = low && rn() < .38, d = home ? 0 : 30 + 84 * rn() ** (low ? 2.2 : 1.5); let x = home ? rr(-27, 27) : Math.cos(a) * d, z = home ? rr(-27, 27) : Math.sin(a) * d; if (!home && rn() < .3) { const l = LAKES[Math.floor(rn() * LAKES.length)], q = l.r * rr(1.02, 1.35); x = l.x + Math.cos(a) * q; z = l.z + Math.sin(a) * q; } // a las plantas les gusta la orilla
      if (Math.max(Math.abs(x), Math.abs(z)) > 118 || !home && Math.max(Math.abs(x), Math.abs(z)) < 29 || waterAt(x, z, 1) > -90 || P.some(p => Math.hypot(p.x - x, p.z - z) < 10)) continue; const sl = Math.abs(height(x + .6, z) - height(x - .6, z)) + Math.abs(height(x, z + .6) - height(x, z - .6)); if (sl > (tall ? 1.1 : 1.5) || tall && noise(x * .06 + 5, z * .06) < .38) continue;
      at[k].push([x, z, cl((home ? .3 : .08) + (tall ? .07 : 0) + d / 118 * .4 + rr(-.08, .28), .03, .96), rr(.75, 1.3) * (tall ? 1.35 : low ? 1.25 : 1.2), rn() * 6.3, home]);
    } }
  }
  lakes() { // un disco por cráter; la profundidad da el color y la orilla
    const R = 9, S = 34, pos = [], lk = [], ix = []; for (const l of LAKES) { const o = pos.length / 3; for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) { const q = l.r * 1.04 * (i / R) ** .7, x = l.x + Math.cos(j / S * 2 * PI) * q, z = l.z + Math.sin(j / S * 2 * PI) * q; pos.push(x, 0, z); lk.push(level(l, 0), l.h, height(x, z)); } for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = o + i * S + j, b = o + i * S + (j + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lk', new THREE.Float32BufferAttribute(lk, 3)); g.setIndex(ix); const v = this.v, f = value => ({ value });
    this.wu = { f: f(0), t: G.time, a: v.skyU.a, b: v.skyU.b, s: v.skyU.s, g: v.skyU.g, n: { get value() { return tex('sand'); } }, fc: f(v.scene.fog.color), fn: f(new THREE.Vector2()), lit: f(1), rn: f(0) };
    this.water = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.wu, vertexShader: 'attribute vec3 lk;uniform float f,t;varying vec3 w;varying float dp;void main(){w=position;w.y=mix(lk.x,lk.y,f);dp=w.y-lk.z;w.y+=sin(w.x*.9+t*1.1)*sin(w.z*.8+t*.9)*.03;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `uniform vec3 a,b,s,g,fc;uniform vec2 fn;uniform float t,lit,rn;uniform sampler2D n;varying vec3 w;varying float dp;void main(){if(dp<0.)discard;vec2 p=w.xz*.07;vec2 q=(texture2D(n,p+vec2(t*.011,t*.007)).xy+texture2D(n,p*1.9-vec2(t*.013,-t*.009)).xy-1.);vec3 N=normalize(vec3(q.x*(.5+rn),1.,q.y*(.5+rn))),V=normalize(cameraPosition-w),r=reflect(-V,N);r.y=abs(r.y);float fr=.04+.96*pow(1.-max(dot(N,V),0.),4.);
      vec3 sky=mix(b,a,pow(r.y,.5)),deep=mix(vec3(.05,.27,.27),vec3(.008,.07,.10),smoothstep(0.,2.,dp))*lit;vec3 c=mix(deep,sky,fr*.85)+g*pow(max(dot(r,s),0.),260.)*3.;float e=.5+.5*sin(dp*26.-t*1.6+q.x*9.),fo=smoothstep(.2,.03,dp)*(.35+.4*e);c=mix(c,vec3(.85)*lit,fo*.6);float d=distance(cameraPosition,w);c=mix(c,fc,smoothstep(fn.x,fn.y,d));gl_FragColor=vec4(c,mix(.55,.95,smoothstep(0.,.9,dp))*smoothstep(0.,.05,dp));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.water.renderOrder = 1; this.water.frustumCulled = false; this.g.add(this.water);
  }
  rain() {
    const n = 620, p = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = rr(-24, 24), z = rr(-24, 24), y = rn() * 20; p.set([x, y, z, x, y, z], i * 6); k[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    this.ru = { t: G.time, o: { value: 0 }, c: { value: new THREE.Vector3() }, l: { value: 1 } }; this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.ru, vertexShader: 'attribute float k;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*21.,20.)-2.;p.xz=mod(p.xz-c.xz+24.,48.)-24.+c.xz;p.y+=c.y+k*1.05;p.x+=k*.14;a=.25+.75*k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float o,l;varying float a;void main(){gl_FragColor=vec4(vec3(.72,.84,.95)*l,o*a);\n#include <colorspace_fragment>\n}' })); this.drops.frustumCulled = false; this.drops.renderOrder = 7; this.drops.visible = false; this.v.out.add(this.drops);
  }
  birds() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .18, 0, 0, -.16, .62, 0, -.1, 0, 0, .18, -.62, 0, -.1, 0, 0, -.16], 3)); this.flock = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: G.time, l: this.ru.l }, vertexShader: 'uniform float t;varying float y;void main(){vec3 p=position;p.y+=abs(p.x)*sin(t*9.+instanceMatrix[3].x)*.75;y=p.y;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);}', fragmentShader: 'uniform float l;varying float y;void main(){gl_FragColor=vec4(vec3(.9,.88,.84)*(.55+y*.5)*l,1.);\n#include <colorspace_fragment>\n}' }), 16); this.flock.frustumCulled = false; this.g.add(this.flock);
  }
  sea(x, z) { const T = this.v.sim?.s.terra; return T && T.water > 1 ? waterAt(x, z, thaw(T)) : -99; }
  // Recalcula las plantas cuando sube la vida, se construye algo o crecen los brotes
  grow(s) {
    const T = s.terra, L = T.life / 100, few = this.v.lv > 0 ? 1 : .55, B = s.buildings.map(b => { const n = TYPES[b.type].size; return [w2(b.x, n), w2(b.z, n), n + .25]; }), kinds = ['pine', 'oak', 'bloom'];
    for (const k in this.im) {
      const im = this.im[k], A = this.at[k]; let i = 0; for (let j = 0; j < A.length * few; j++) { const [x, z, t, sc, r, home] = A[j], e = ss(t - .02, t + .16, L); if (e <= .02 || home && B.some(b => Math.abs(b[0] - x) < b[2] && Math.abs(b[1] - z) < b[2])) continue; this.put(im, i, x, z, r, sc * e); if (k === 'flower') im.setColorAt(i, C.set(PETAL[j % 5])); i++; }
      const q = kinds.indexOf(k); if (q >= 0) for (const t of T.trees) if (t[3] === q) this.put(im, i++, t[0], t[1], t[0] * 9, 1.25 * cl(.28 + (s.t - t[2]) / 110, .28, 1)); im.count = i; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  }
  put(im, i, x, z, r, s) { O.position.set(x, height(x, z) - .03, z); O.rotation.set(0, r, 0); O.scale.setScalar(s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }
  frame(dt, D) {
    const v = this.v, s = v.sim.s, T = s.terra, u = this.uT.value, on = !!T && T.heat + T.water + T.air + T.life > 0; this.g.visible = on && !D; const W = s.weather?.type === 'rain' ? 1 : 0; this.wet = (this.wet ?? 0) + (W - (this.wet ?? 0)) * Math.min(1, dt * .6); this.drops.visible = this.wet > .03 && !D; if (this.sim !== s) { this.sim = s; this.key = ''; this.wet = W; if (T) u.set(T.heat, T.air, T.water, T.life).multiplyScalar(.01); else u.set(0, 0, 0, 0); }
    if (T) { const k = Math.min(1, dt * .8); u.x += (T.heat / 100 - u.x) * k; u.y += (T.air / 100 - u.y) * k; u.z += (T.water / 100 - u.z) * k; u.w += (T.life / 100 - u.w) * k; }
    if (this.drops.visible) { this.ru.o.value = this.wet * .62; this.ru.c.value.copy(v.t); this.ru.l.value = .35 + (1 - v.ni) * .65; } if (!this.g.visible) return; this.ru.l.value = .3 + (1 - (v.ni ?? 0)) * .7;
    const key = [Math.floor(T.life * 2), s.buildings.length, T.trees.length, v.lv > 0, T.trees.some(t => s.t - t[2] < 90) ? Math.floor(s.t / 2) : 0].join(); if (key !== this.key) { this.key = key; this.grow(s); }
    const w = this.wu; w.f.value = Math.min(1, u.z / .9); this.water.visible = u.z > .015; w.fn.value.set(v.scene.fog.near, v.scene.fog.far); w.lit.value = .16 + (1 - (v.ni ?? 0)) * .84; w.rn.value = this.wet;
    this.flock.visible = T.life > 45 && v.ni < .6 && !W; if (this.flock.visible) for (let i = 0; i < 16; i++) { const q = i < 9 ? 0 : 1, a = v.time * (.16 + q * .05) * (q ? -1 : 1) + q * 2, R = 30 + q * 16, n = i - (q ? 9 : 0), row = Math.ceil(n / 2), sd = n % 2 ? 1 : -1, x = v.t.x * .5 + Math.cos(a - row * .045) * (R + sd * row * 1.1), z = v.t.z * .5 + Math.sin(a - row * .045) * (R + sd * row * 1.1); O.position.set(x, 12 + q * 4 + Math.sin(v.time * .7 + i) * .5, z); O.rotation.set(0, -a + (q ? PI : 0), 0); O.scale.setScalar(1.1); O.updateMatrix(); this.flock.setMatrixAt(i, O.matrix); } this.flock.instanceMatrix.needsUpdate = true;
  }
}
