// Marte verde en pantalla: lagos, musgo, plantas, lluvia y pájaros. Todo crece con las barras de la partida.
import * as THREE from 'three';
import { PLANTS, plantGeo, plantMat } from './flora.js';
import { TYPES } from './data.js';
import { G, tex } from './materials.js';
import { LAKES, POIS, height, level, noise, waterAt, w2 } from './terrain.js';
import { thaw } from './terra.js';
const PI = Math.PI, O = new THREE.Object3D(), C = new THREE.Color(), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let sd = 99; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + rn() * (b - a);
const PETAL = [0xf6c445, 0xf08a5a, 0xe7e2f5, 0xb48cf0, 0xf27ba0], SPOT = 220; // hueco para los árboles plantados a mano
export class GreenView {
  constructor(v) {
    this.v = v; this.g = new THREE.Group(); this.g.visible = false; v.out.add(this.g); this.key = ''; this.uT = G.terra;
    const m = this.mat = plantMat(G.time);
    this.spots(); this.im = {}; for (const k in PLANTS) { const n = this.at[k].length + (['pine', 'oak', 'bloom'].includes(k) ? SPOT : 0), i = this.im[k] = new THREE.InstancedMesh(plantGeo(k), m, n); i.count = 0; i.frustumCulled = false; i.receiveShadow = true; i.castShadow = !['grass', 'flower'].includes(k); if (k === 'flower') { i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); } this.g.add(i); }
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
    this.wu = { f: f(0), t: G.time, a: v.skyU.a, b: v.skyU.b, s: v.skyU.s, g: v.skyU.g, n: { get value() { return tex('water'); } }, fc: f(v.scene.fog.color), fn: f(new THREE.Vector2()), lit: f(1), rn: f(0) };
    this.water = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.wu, vertexShader: 'attribute vec3 lk;uniform float f,t;varying vec3 w;varying float dp;void main(){w=position;w.y=mix(lk.x,lk.y,f);dp=w.y-lk.z;w.y+=sin(w.x*.9+t*1.1)*sin(w.z*.8+t*.9)*.03;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `uniform vec3 a,b,s,g,fc;uniform vec2 fn;uniform float t,lit,rn;uniform sampler2D n;varying vec3 w;varying float dp;void main(){if(dp<0.)discard;vec2 p=w.xz*.085;float d=distance(cameraPosition,w),fr0=smoothstep(90.,12.,d);vec4 n1=texture2D(n,p+vec2(t*.012,t*.008)),n2=texture2D(n,p.yx*2.3-vec2(t*.017,-t*.012)),n3=texture2D(n,p*5.1+vec2(-t*.03,t*.026));vec2 q=(n1.xy-.5)*1.1+(n2.xy-.5)*.9+(n3.xy-.5)*(.5+rn)*fr0;vec3 N=normalize(vec3(q.x*(.42+rn*.4),1.,q.y*(.42+rn*.4))),V=normalize(cameraPosition-w),r=reflect(-V,N);r.y=abs(r.y);float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);
      float ry=pow(r.y,.45),hl=smoothstep(.0,.16,r.y);vec3 sky=mix(b*mix(.62,1.,hl),a,ry),sh=mix(vec3(.10,.40,.34),vec3(.03,.24,.27),smoothstep(0.,.9,dp)),deep=mix(sh,vec3(.006,.055,.09),smoothstep(.4,2.4,dp))*lit;float ca=(n1.a*n2.a*2.6+n2.a*.2)*smoothstep(1.7,.15,dp);deep+=vec3(.6,.85,.7)*ca*lit*.42;vec3 c=mix(deep,sky,fr);float sp=max(dot(r,s),0.);c+=g*(pow(sp,420.)*7.+pow(sp,40.)*.14+step(.86,n3.b*n2.b*2.1+pow(sp,14.)*.5)*pow(sp,14.)*2.);
      float e=.5+.5*sin(dp*24.-t*1.5+q.x*7.),fo=smoothstep(.26,.0,dp-(n2.b-.5)*.25)*(.3+.7*smoothstep(.45,.75,n3.b+e*.3))+smoothstep(.62,.9,n1.b*n2.b*2.2)*.1;c=mix(c,vec3(.9,.95,.95)*lit,clamp(fo,0.,1.)*.75);c=mix(c,fc,smoothstep(fn.x,fn.y,d));gl_FragColor=vec4(c,mix(.35,.97,smoothstep(0.,.8,dp))*smoothstep(0.,.05,dp)+fr*.2);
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
