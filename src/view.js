// El mundo en 3D: cámara, cielo, terreno, edificios, gente y efectos.
import * as THREE from 'three';
import { GRID, TYPES } from './data.js';
import { G, M, SPR, U, groundMat, initMaterials, makeEnvs } from './materials.js';
import { BUILD, DEPOT, Kit, cached, personModel, roverModel } from './models.js';
import { height, vista, noise, hash, ROCKS, w2 } from './terrain.js';
import { BOSS } from './hero.js';
import { AdvView } from './advview.js';
import { Post } from './post.js';
import { GreenView } from './greenview.js';
export { w2 };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const KEYS = [ // hora, cielo alto, horizonte, luz, intensidad, ambiente
  [0, 0x0a1030, 0x2a2440, 0x8ea6f0, .85, .5], [4.8, 0x0c1234, 0x33284a, 0x8ea6f0, .85, .5], [6, 0x35395f, 0xa98f94, 0xcfe0ff, 1.3, .65], [7.4, 0x6f5a62, 0xe3b697, 0xffdcb4, 3, .85],
  [10, 0x9c6f58, 0xeec39c, 0xfff0d9, 4.1, .95], [14, 0xa57557, 0xf0c69e, 0xfff2de, 4.3, 1], [16.4, 0x8d5f52, 0xeab08a, 0xffd3a2, 3.6, .85],
  [17.7, 0x4a456a, 0xd69a86, 0xffc49a, 2.4, .7], [18.6, 0x20244a, 0x86708c, 0xa9c4ff, 1.1, .6], [20, 0x0c1234, 0x33284a, 0x8ea6f0, .85, .5], [24, 0x0a1030, 0x2a2440, 0x8ea6f0, .85, .5]];
const c1 = new THREE.Color(), c2 = new THREE.Color(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), O = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0), H2 = Math.PI / 2;
const PLANE = new THREE.BoxGeometry(1, .05, 1), BEAM = new THREE.BoxGeometry(.09, .09, 1).translate(0, 0, .5), FLAT = new THREE.PlaneGeometry(1, 1).rotateX(-H2), ICO = new THREE.IcosahedronGeometry(1, 1);
export const LEVELS = [{ dpr: 1.5, sh: 1024 }, { dpr: 1.35, post: 1, ms: 2, sh: 1024 }, { dpr: 1.7, post: 1, ms: 4, sh: 2048 }, { dpr: 2, post: 1, ms: 4, sh: 2048 }];
const FRAGEND = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const METEOR = {}; // todos los meteoros comparten forma y material
export const rockGeo = (seed, det = 1, amp = .34) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const n = noise(V.x * 1.7 + seed * 9 + 20, V.y * 1.7 + V.z * 1.3 + 20) + noise(V.z * 3.1 + 40 + seed, V.x * 2.6 - V.y * 2.2 + 40) * .5; V.multiplyScalar(1 - amp + n * amp * 1.25); if (V.y < -.45) V.y = -.45; p.setXYZ(i, V.x, V.y, V.z); } g.computeVertexNormals(); return g; };
const inst = (g, m, n, col) => { const i = new THREE.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false; if (col) i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); return i; };
const flatM = (map, color, o = {}) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o });

export class View {
  constructor(canvas, q = 'auto') {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: q === 'baja', powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = this.ex = 1.02;
    initMaterials(); this.envs = makeEnvs(r); this.post = new Post(r); this.hdr = this.testHdr();
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(42, 1, .4, 700); this.scene.fog = new THREE.Fog(0xe0a57c, 45, 190);
    this.t = new THREE.Vector3(0, 0, 0); this.goal = this.t.clone(); this.yaw = .7; this.dist = 30; this.gdist = 30; this.pitch = .85; this.hp = .43; this.shake = 0; this.time = 0; this.cine = false; this.fly = null;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .045;
    this.hemi = new THREE.HemisphereLight(0xffd8b8, 0x7a4030, 1); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.out = new THREE.Group(); this.scene.add(this.out); this.world = new THREE.Group(); this.out.add(this.world);
    this.sky(); this.ground(); this.particles(); this.decals();
    this.b = new Map(); this.p = new Map(); this.m = new Map(); this.trucks = []; this.beams = []; this.ray = new THREE.Raycaster();
    this.addGhost(); this.gr = new GreenView(this); this.av = new AdvView(this); this.person = false; this.k = 0; this.setQ(q); addEventListener('resize', () => this.resize());
  }
  testHdr() { const r = this.r, gl = r.getContext(); try { if (!r.extensions.has('EXT_color_buffer_half_float') && !r.extensions.has('EXT_color_buffer_float')) return false; const t = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }); while (gl.getError()); r.setRenderTarget(t); r.clear(); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError(); r.setRenderTarget(null); t.dispose(); return ok; } catch { return false; } }
  // Calidad: «auto» empieza alta y baja sola si el móvil no llega
  setQ(q) { this.q = q; this.lv = -1; this.perf = { n: 0, t: 0, skip: 60, cap: 25, last: 0 }; this.level(q === 'baja' || !this.hdr ? 0 : devicePixelRatio > 1.7 ? 3 : 2); }
  level(n) { if (n === this.lv) return; this.lv = n; const L = LEVELS[n], s = this.sun.shadow; if (s.mapSize.x !== L.sh) { s.mapSize.set(L.sh, L.sh); s.map?.dispose(); s.map = null; } this.resize(); }
  measure() {
    const P = this.perf, now = performance.now(), d = now - P.last; P.last = now; if (this.paused) { P.skip = 20; return; } if (this.q !== 'auto' || d > 400 || document.hidden) return; if (P.skip-- > 0) return; P.t += d; if (++P.n < 80) return; const avg = P.t / P.n; P.n = P.t = 0;
    if (P.from !== undefined) { const gain = P.from / avg; const back = P.prev; P.from = undefined; if (gain < 1.12 && avg > 30 && avg < 37) { P.cap = 38; this.level(back); P.skip = 30; return; } } // el móvil va limitado a 30 por ahorro de batería
    if (avg > P.cap && this.lv > 0) { P.from = avg; P.prev = this.lv; this.level(this.lv - 1); P.skip = 30; }
  }
  resize() { const w = innerWidth, h = innerHeight, L = LEVELS[Math.max(0, this.lv)], d = Math.min(devicePixelRatio, L.dpr); this.r.setPixelRatio(d); this.r.setSize(w, h, false); if (L.post) this.post.size(Math.round(w * d), Math.round(h * d), L.ms); else this.post.free(); this.cam.aspect = w / h; this.cam.fov = w < h ? 50 : 38; this.cam.updateProjectionMatrix(); this.pu.H.value = h * d / (2 * Math.tan(this.cam.fov * Math.PI / 360)); }
  sea(x, z) { return this.gr.sea(x, z); }
  sky() {
    const f = v => ({ value: v }); this.skyU = { a: f(new THREE.Color()), b: f(new THREE.Color()), s: f(new THREE.Vector3(0, 1, 0)), g: f(new THREE.Color()), n: f(0), st: f(0), t: f(0), cd: f(0) };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: `uniform vec3 a,b,s,g;uniform float n,st,t,cd;varying vec3 d;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
      float fb(vec2 p){float v=0.,k=.5;for(int i=0;i<4;i++){v+=k*vn(p);p=p*2.03+17.;k*=.5;}return v;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.),k=max(dot(v,s),0.),cl=1.-st;vec3 c=mix(b,a,pow(y,.5));c+=g*(pow(k,5.)*.2+pow(k,48.)*.5)*(1.-st*.6);c+=g*smoothstep(.9988,.9993,k)*7.*cl;
      vec2 q=v.xz/(v.y+.13);float fq=fb(q*mix(vec2(.8,2.3),vec2(.9,1.2),cd)+vec2(t*.008,3.)),w=smoothstep(.46-cd*.02,.82-cd*.14,fq)*smoothstep(.03,.3,v.y)*cl;vec3 cw=mix(b*1.2,mix(b,vec3(1.),.45)*(.62+.6*smoothstep(.8,.45,fq)),cd);c=mix(c,cw+g*(.06+pow(k,8.)*.5),w*mix(.42,.86,cd)*(1.-n*.75));
      if(n>.01){float mw=pow(max(0.,1.-abs(dot(v,normalize(vec3(.55,.42,-.72)))*2.6)),2.);c+=n*cl*mw*(vec3(.10,.09,.17)*fb(v.xy*5.+v.z*4.)+vec3(.05,.035,.05))*smoothstep(0.,.35,v.y);}
      gl_FragColor=vec4(c,1.);` + FRAGEND });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), m); this.dome.renderOrder = 2; this.dome.frustumCulled = false; this.out.add(this.dome);
    const p = [], z = [], cc = []; for (let i = 0; i < 1100; i++) { V.randomDirection(); V.y = Math.abs(V.y) + .02; V.normalize().multiplyScalar(480); p.push(V.x, V.y, V.z); const b = Math.random() ** 5; z.push(1 + b * 2.6, Math.random() * 6.3); c1.setHSL(Math.random() < .3 ? .07 : .6, .5, .8).multiplyScalar(.45 + b * 2.4); cc.push(c1.r, c1.g, c1.b); }
    V.set(-.34, .4, -.85).normalize().multiplyScalar(478); p.push(V.x, V.y, V.z); z.push(6.5, 0); cc.push(1.1, 2.3, 5); // la Tierra
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('z', new THREE.Float32BufferAttribute(z, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    this.starU = { t: { value: 0 }, o: { value: 0 }, d: { value: 1 } }; this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, vertexColors: true, blending: THREE.AdditiveBlending, uniforms: this.starU, vertexShader: 'attribute vec2 z;uniform float t,d;varying vec3 c;void main(){c=color*(.72+.28*sin(t*2.3+z.y*7.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=z.x*d;}', fragmentShader: 'uniform float o;varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*o*smoothstep(1.,.1,r),1.);' + FRAGEND })); this.stars.frustumCulled = false; this.stars.renderOrder = 3; this.out.add(this.stars);
    this.moonU = { s: this.skyU.s, o: { value: 1 }, b: this.skyU.b }; const mm = new THREE.ShaderMaterial({ transparent: true, fog: false, depthWrite: false, uniforms: this.moonU, vertexShader: 'varying vec3 n,p;void main(){n=mat3(modelMatrix)*normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 b;uniform float o;varying vec3 n,p;void main(){vec3 q=p*3.;float c=sin(q.x*2.1+sin(q.y*3.)*1.3)*sin(q.y*2.7+q.z)*.5+.5,l=max(dot(normalize(n),normalize(vec3(.75,.35,.4))),0.);gl_FragColor=vec4(vec3(.86,.78,.72)*(.05+l*1.15)*mix(.6,1.,c),o*clamp(l*3.+.1,0.,1.));' + FRAGEND });
    this.moons = new THREE.Group(); for (const [s, x, y, z] of [[17, 200, 172, -330], [6, -215, 235, -260]]) { const o = new THREE.Mesh(rockGeo(s, 3, .2), mm); o.scale.setScalar(s); o.position.set(x, y, z); o.renderOrder = 4; this.moons.add(o); } this.out.add(this.moons);
  }
  ground() {
    const N = 196, g = new THREE.PlaneGeometry(2, 2, N, N).rotateX(-H2), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(0xcc7448), B = new THREE.Color(0xab5637), D = new THREE.Color(0xe6a676), K = new THREE.Color(0x8d4c38), q = u => u * 118 + Math.sign(u) * Math.abs(u) ** 5 * 330; g.deleteAttribute('uv');
    for (let i = 0; i < p.count; i++) { const x = q(p.getX(i)), z = q(p.getZ(i)), h = vista(x, z); p.setXYZ(i, x, h, z); c1.copy(B).lerp(A, clamp(noise(x * .06, z * .06) * 1.4, 0, 1)).lerp(D, clamp(noise(x * .13 + 40, z * .13) * 1.5 - .8, 0, .7)).lerp(K, clamp(noise(x * .035 + 80, z * .035 + 12) * 2.4 - 1.35, 0, .6)); const f = clamp(1 - Math.max(Math.abs(x), Math.abs(z)) / 26, 0, 1); c1.lerp(A, f * .5); col.set([c1.r, c1.g, c1.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = this.gmat = groundMat(); m.userData.ei = m.envMapIntensity; const gm = new THREE.Mesh(g, m); gm.receiveShadow = true; gm.frustumCulled = false; this.out.add(gm);
    const kind = (k, i) => (k.s > 1.1 ? 0 : 2) + i % 2, half = [0, 1, 2, 3].map(s => new THREE.InstancedMesh(rockGeo(s, s < 2 ? 2 : 1, [.34, .42, .3, .38][s]), M.rock, ROCKS.filter((k, i) => kind(k, i) === s).length)), at = [0, 0, 0, 0];
    ROCKS.forEach((k, i) => { const q = kind(k, i), im = half[q], j = at[q]++; O.position.set(k.x, height(k.x, k.z) + k.s * .06, k.z); O.rotation.set((k.r[0] % 1 - .5) * .7, k.r[1], (k.r[2] % 1 - .5) * .7); O.scale.set(k.s * 1.05, k.s * k.q[0] * 1.15, k.s * k.q[1] * 1.1); O.updateMatrix(); im.setMatrixAt(j, O.matrix); im.setColorAt(j, c1.set(0x7c4634).lerp(c2.set(0xc98a62), k.c * .7)); });
    half.forEach(im => { im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.out.add(im); });
    const pg = new THREE.InstancedMesh(rockGeo(5, 0, .3), M.rock, 700); for (let i = 0; i < 700; i++) { const far = i > 330, s = rnd(.05, .16) * (far ? 1.7 : 1), x = rnd(-1, 1) * (far ? 90 : 29), z = rnd(-1, 1) * (far ? 90 : 29); O.position.set(x, height(x, z) + s * .2, z); O.scale.set(s, s * .7, s); O.rotation.set(0, rnd(0, 6), 0); O.updateMatrix(); pg.setMatrixAt(i, O.matrix); pg.setColorAt(i, c1.set(0x7c4634).lerp(c2.set(0xc98a62), Math.random() * .8)); } pg.receiveShadow = true; pg.frustumCulled = false; this.out.add(pg);
  }
  particles() {
    const N = this.PN = 520; this.pp = new Float32Array(N * 3).fill(-99); this.pc = new Float32Array(N * 4); this.ps = new Float32Array(N * 3); this.pd = Array.from({ length: N }, () => ({ l: 0 })); this.pi = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('q', new THREE.BufferAttribute(this.pc, 4)); g.setAttribute('w', new THREE.BufferAttribute(this.ps, 3)); this.pu = { m: { value: SPR.smoke }, H: { value: 900 }, L: { value: new THREE.Color(1, 1, 1) } };
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.pu, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 q;attribute vec3 w;uniform float H;varying vec4 c;varying vec2 r;void main(){c=q;r=vec2(cos(w.y),sin(w.y));vec4 p=modelViewMatrix*vec4(position,1.);c.a=w.z;gl_PointSize=min(w.x*H/max(.5,-p.z),480.);gl_Position=projectionMatrix*p;if(w.x<=0.)gl_Position=vec4(9.,9.,9.,1.);}',
      fragmentShader: 'uniform sampler2D m;uniform vec3 L;varying vec4 c;varying vec2 r;void main(){vec2 p=gl_PointCoord-.5;p=mat2(r.x,r.y,-r.y,r.x)*p;if(c.a<0.){float d=length(p)*2.,k=smoothstep(1.,0.,d);gl_FragColor=vec4(c.rgb*(k*k*3.+smoothstep(.35,.0,d)*5.)*-c.a,0.);}else{vec4 t=texture2D(m,p*.98+.5);float a=t.a*c.a;gl_FragColor=vec4(c.rgb*L*t.r*a,a);}' + FRAGEND });
    this.pts = new THREE.Points(g, mat); this.pts.frustumCulled = false; this.pts.renderOrder = 6; this.scene.add(this.pts);
    const D = 760, dp = new Float32Array(D * 3); for (let i = 0; i < D; i++) { dp[i * 3] = rnd(-40, 40); dp[i * 3 + 1] = rnd(0, 16); dp[i * 3 + 2] = rnd(-40, 40); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: SPR.glow, color: 0xf0b98c, size: .3, transparent: true, opacity: .15, depthWrite: false })); this.dust.frustumCulled = false; this.dust.renderOrder = 5; this.scene.add(this.dust);
  }
  // o: v velocidad, up empuje hacia arriba, g gravedad, s tamaño, life duración, c color, a chispa luminosa, o opacidad
  puff(x, y, z, n, o = {}) { for (let k = 0; k < n; k++) { const i = this.pi = (this.pi + 1) % this.PN, s = o.v ?? 1, d = this.pd[i]; d.v = [rnd(-s, s), rnd(0, s) * (o.up ?? 1), rnd(-s, s)]; d.l = d.L = rnd(.5, 1) * (o.life ?? 1); d.s = (o.s ?? .3) * rnd(.7, 1.3) * (o.a ? .75 : 1.7); d.g = o.g ?? 0; d.a = o.a; d.r = rnd(-1, 1); d.o = o.o ?? .75; this.ps[i * 3 + 1] = rnd(0, 6.3); this.pp.set([x, y, z], i * 3); c1.set(o.c ?? 0xd99a6c); this.pc.set([c1.r, c1.g, c1.b, 1], i * 4); } }
  decals() { // losas, sombras de contacto, luz en el suelo, huellas y rodadas: una llamada de dibujo cada una
    this.pads = inst(PLANE, M.slab, 260); this.pads.receiveShadow = true; this.aos = inst(FLAT, flatM(SPR.ao, 0x1c0c0a, { opacity: .62 }), 260); this.pools = inst(FLAT, flatM(SPR.glow, 0xffffff, { blending: THREE.AdditiveBlending }), 260, 1); this.pools.renderOrder = 2;
    this.steps = inst(FLAT, flatM(SPR.step, 0x3b1a12, { opacity: .42 }), 150); this.tyres = inst(FLAT, flatM(SPR.tyre, 0x3b1a12, { opacity: .4 }), 260); this.sI = this.tI = 0; this.world2 = new THREE.Group(); this.world2.add(this.aos, this.pads, this.pools, this.steps, this.tyres); this.out.add(this.world2);
  }
  stamp(im, i, x, z, a, w, l, off = .035) { const h = height(x, z), e = .6; V.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); O.quaternion.setFromUnitVectors(UP, V); O.position.set(x, h + off, z); O.rotateY(a); O.scale.set(w, 1, l); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.instanceMatrix.needsUpdate = true; im.count = Math.max(im.count, i + 1); O.rotation.set(0, 0, 0); }
  foot(x, z, a) { this.stamp(this.steps, this.sI, x, z, a, .34, .62); this.sI = (this.sI + 1) % 150; }
  tyre(x, z, a) { this.stamp(this.tyres, this.tI, x, z, a, 1.72, .8); this.tI = (this.tI + 1) % 260; }
  repad() { let i = 0; for (const e of this.b.values()) { if (i > 259) break; const q = e.g.position, s = e.n * 2; e.i = i; O.rotation.set(0, 0, 0); O.position.set(q.x, .025, q.z); O.scale.set(s - .16, 1, s - .16); O.updateMatrix(); this.pads.setMatrixAt(i, O.matrix); O.position.y = .014; O.scale.set(s * 1.42, 1, s * 1.42); O.updateMatrix(); this.aos.setMatrixAt(i, O.matrix); O.position.y = .07; O.scale.set(s * 2.5, 1, s * 2.5); O.updateMatrix(); this.pools.setMatrixAt(i++, O.matrix); } for (const m of [this.pads, this.aos, this.pools]) { m.count = i; m.instanceMatrix.needsUpdate = true; } this.poolK = null; }
  addGhost() {
    this.ghost = new THREE.Group(); this.ghost.visible = false; this.scene.add(this.ghost); const hu = this.holoU = { c: { value: new THREE.Color() }, t: { value: 0 } };
    this.holo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: hu, vertexShader: 'varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;y=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float t;varying vec3 n,v;varying float y;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6),l=.75+.25*sin(y*38.-t*5.);gl_FragColor=vec4(c*(.16+f*1.1)*l,1.);' + FRAGEND });
    this.gm = flatM(SPR.mark, 0x39c0ff, { opacity: .95 }); this.gpad = new THREE.Mesh(FLAT, this.gm); this.gpad.position.y = .09; this.gpad.renderOrder = 3; this.ghost.add(this.gpad);
    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(GRID * 2 - 4, GRID * 2 - 4).rotateX(-H2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { p: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 w;void main(){w=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec2 p;varying vec2 w;void main(){vec2 g=abs(fract(w*.5+.5)-.5)*2.,f=fwidth(w)*1.1;float l=max(smoothstep(f.x,0.,1.-g.x),smoothstep(f.y,0.,1.-g.y)),a=l*(.12+.5*smoothstep(13.,1.,distance(w,p)));gl_FragColor=vec4(vec3(1.),a);' + FRAGEND })); this.grid.position.y = .06; this.grid.visible = false; this.scene.add(this.grid);
    this.sel = new THREE.Mesh(FLAT, flatM(SPR.mark, 0x8fdcff)); this.sel.visible = false; this.sel.position.y = .1; this.sel.renderOrder = 3; this.scene.add(this.sel);
  }
  setGhost(type, x, z, ok) {
    if (!type) { this.ghost.visible = this.grid.visible = false; this.gt = null; return; } const n = TYPES[type].size;
    if (this.gt !== type) { if (this.gmod) this.ghost.remove(this.gmod); this.gmod = cached('b' + type, BUILD[type]); this.gmod.traverse(o => { if (o.isMesh) { o.material = this.holo; o.castShadow = o.receiveShadow = false; } }); this.ghost.add(this.gmod); this.gt = type; }
    this.ghost.visible = this.grid.visible = true; this.ghost.position.set(w2(x, n), 0, w2(z, n)); this.grid.material.uniforms.p.value.set(w2(x, n), w2(z, n)); this.gpad.scale.setScalar(n * 2.1); this.gm.color.set(ok ? 0x6fd8ff : 0xff4a30); this.holoU.c.value.set(ok ? 0x4fc3ff : 0xff3a20);
  }
  load(sim, adv) {
    this.land(); this.tour = null; this.sim = sim; this.adv = adv; this.cine = false; this.av.load(adv); this.person = !!adv; this.k = adv ? 1 : 0; this.hp = .43; if (adv) { this.yaw = .5; this.t.set(adv.x, 0, adv.z); } this.world.clear(); this.b.clear(); this.p.clear(); this.m.clear(); this.trucks = []; this.beams = []; this.select(null); this.setGhost(null); this.steps.count = this.tyres.count = this.sI = this.tI = 0; this.envK = null;
    for (const d of sim.s.deposits) { const g = DEPOT(d.k, Math.floor(hash(d.x, d.z) * 3)); g.rotation.y = hash(d.z, d.x) * 6.3; g.position.set(w2(d.x), 0, w2(d.z)); this.world.add(g); g.userData.dep = d.x + ',' + d.z; }
    sim.s.buildings.forEach(b => this.addB(b)); this.repad(); for (const m of sim.s.meteors) this.addM(m);
    this.goal.set(0, 0, 0); this.gdist = 26;
  }
  showcase() { // portada: la colonia al atardecer, vista por encima del hombro
    this.cine = true; this.goal.set(-1, 0, .5); this.t.copy(this.goal); this.dist = this.gdist = 21; const o = this.star = personModel('hero'); o.scale.setScalar(1.3); this.world.add(o); this.star.getObjectByName('arm-1').rotation.set(-.15, 0, -.12); this.star.getObjectByName('arm1').rotation.set(-.1, 0, .12);
  }
  scaf(n) { return cached('sc' + n, () => { const k = new Kit(), r = n - .06, h = n > 1 ? 2.3 : 1.7; for (const x of [-r, r]) for (const z of [-r, r]) k.bar('grey', .035, [x, 0, z], [x, h, z]); for (const y of [h * .5, h]) for (const s of [-r, r]) k.bar('red', .025, [-r, y, s], [r, y, s]).bar('red', .025, [s, y, -r], [s, y, r]); for (const s of [-r, r]) k.bar('metal', .018, [-r, 0, s], [r, h * .5, s]).bar('metal', .018, [s, h * .5, -r], [s, h, r]); return k.box('amber', .1, .1, .1, r, h + .06, r).box('amber', .1, .1, .1, -r, h + .06, -r).out(); }); }
  addB(b) {
    const T = TYPES[b.type], g = cached('b' + b.type, BUILD[b.type]), n = T.size; g.position.set(w2(b.x, n), 0, w2(b.z, n));
    const bar = new THREE.Group(), sp = (c, o) => new THREE.Sprite(new THREE.SpriteMaterial({ color: c, opacity: o, transparent: true, depthTest: false, fog: false })), bg = sp(0x120a0c, .72), fg = sp(0x4fc3ff, 1); bg.scale.set(1.5, .2, 1); bar.add(bg, fg); bg.renderOrder = 8; fg.renderOrder = 9; bar.visible = false;
    const parts = {}; g.traverse(o => { if (o.name) parts[o.name] = o; }); const e = { g, b, bar, fg, parts, n, h: { ship: 6.4, lander: 4.8, antenna: 3.4, reactor: 3, factory: 2.9, dome: 2.8 }[b.type] ?? 2.6 }; bar.position.set(g.position.x, e.h, g.position.z); if (b.prog < 1) { e.sc = this.scaf(n); e.sc.position.copy(g.position); this.world.add(e.sc); }
    this.dress(e); this.world.add(g, bar); this.b.set(b.id, e); if (this.b.size > 1) this.repad();
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.world.children.forEach(o => { if (o.userData.dep === (b.x + i) + ',' + (b.z + j)) { o.scale.setScalar(.5); if (b.type !== 'ice' && b.type !== 'mine') o.visible = false; } });
  }
  dress(e) { // lo que se añade a un edificio al subir de nivel: torres de esquina, luces y remates dorados
    const l = e.b.lv || 1; if (e.lv === l) return; e.lv = l; if (e.lo) e.g.remove(e.lo); e.lo = null; if (l < 2) return; const n = e.n;
    e.lo = cached('lv' + n + l, () => { const k = new Kit(), r = n - .1, h = l > 2 ? 1.05 : .7; for (const x of [-r, r]) for (const z of [-r, r]) { k.cyl('grey', .1, .13, h, 10, x, h / 2, z).cyl('cyan', .105, .105, .07, 10, x, h * .72, z).cyl(l > 2 ? 'gold' : 'metal', .13, .13, .06, 10, x, h, z); if (l > 2) k.cone('gold', .09, .3, 8, x, h + .17, z).ball('cyan', .05, x, h + .36, z); } for (const s of [-r, r]) k.box('metal', r * 2, .09, .09, 0, .1, s).box('metal', .09, .09, r * 2, s, .1, 0).box('cyan', r * 1.5, .03, .03, 0, .17, s).box('cyan', .03, .03, r * 1.5, s, .17, 0); if (l > 2) for (const s of [-r, r]) k.box('gold', r * 2, .05, .05, 0, h * .9, s); return k.out(); }); e.g.add(e.lo);
  }
  addM(m) { const g = new THREE.Group(), o = new THREE.Mesh(METEOR.g ??= rockGeo(3, 1, .4), METEOR.m ??= new THREE.MeshStandardMaterial({ color: 0x2a1a16, emissive: 0xff4a12, emissiveIntensity: 3, flatShading: true })); o.scale.setScalar(.6); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SPR.glow, color: c1.set(0xff7a2a).multiplyScalar(2.4).clone(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(5.5); g.add(o, s); const tg = new THREE.Mesh(FLAT, flatM(SPR.mark, 0xff4a2a)); tg.position.set(w2(m.x, 0), .12, w2(m.z, 0)); tg.renderOrder = 3; this.world.add(g, tg); this.m.set(m.id, { g, m, tg }); }
  beam(a, b, c = 0x7fe3ff) { const d = a.distanceTo(b), o = new THREE.Mesh(BEAM, new THREE.MeshBasicMaterial({ color: c1.set(c).multiplyScalar(3.5).clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.scale.set(1, 1, d); o.position.copy(a); o.lookAt(b); this.scene.add(o); this.beams.push({ o, l: .22 }); }
  fx(f) {
    this.av.fx(f);
    if (f.k === 'add') this.addB(f.b);
    if (f.k === 'del') { const e = this.b.get(f.id); if (e) { this.world.remove(e.g, e.bar); if (e.sc) this.world.remove(e.sc); this.b.delete(f.id); this.repad(); const q = e.g.position; this.puff(q.x, .8, q.z, f.boom ? 34 : 14, { v: 3, s: .9, life: 1.6 }); if (f.boom) this.puff(q.x, .9, q.z, 24, { v: 6, s: .3, c: 0xff8a3a, a: 1, g: 6 }); for (let i = 0; i < e.n; i++) for (let j = 0; j < e.n; j++) this.world.children.forEach(o => { if (o.userData.dep === (e.b.x + i) + ',' + (e.b.z + j)) { o.scale.setScalar(1); o.visible = true; } }); } }
    if (f.k === 'done') { const e = this.b.get(f.b.id); if (e) { this.puff(e.g.position.x, .3, e.g.position.z, 18, { v: 2.5, s: .7, up: .4, life: 1.4 }); this.puff(e.g.position.x, 1.4, e.g.position.z, 16, { v: 2.5, s: .16, c: 0xffe2a0, a: 1, g: 4 }); } }
    if (f.k === 'meteor') this.addM(f.m);
    if (f.k === 'hit' || f.k === 'pop') {
      const e = this.m.get(f.id ?? f.m.id); if (e) {
        const p = e.g.position; if (f.k === 'pop') { const s = this.b.get(f.by); if (s) { const a = s.g.position.clone(); a.y = s.b.type === 'lander' ? 4.3 : 1.4; this.beam(a, p); if (s.parts.gun) s.parts.gun.lookAt(p); } this.puff(p.x, p.y, p.z, 26, { v: 5, s: .35, c: 0xffa050, a: 1, up: 0, g: 3 }); this.puff(p.x, p.y, p.z, 8, { v: 1.4, s: .9, c: 0x5a4640, life: 1.6 }); }
        else { this.puff(p.x, .4, p.z, 26, { v: 5, s: 1.1, up: 1.2, g: 2, life: 2 }); this.puff(p.x, .4, p.z, 26, { v: 6, s: .35, c: 0xff7a2a, a: 1, up: 1.6, g: 8 }); this.shake = .6; } this.world.remove(e.g, e.tg); this.m.delete(e.m.id);
      }
    }
    if (f.k === 'rover') { const s = [...this.b.values()].find(e => e.b.type === 'rover'); if (s) { const o = cached('rover', roverModel), a = rnd(0, 6.28), far = new THREE.Vector3(Math.cos(a) * 60, 0, Math.sin(a) * 60), near = s.g.position.clone().add(new THREE.Vector3(0, 0, 1.6)); o.position.copy(f.out ? near : far); this.world.add(o); this.trucks.push({ o, to: f.out ? far : near, d: 0 }); } }
    if (f.k === 'flare') this.flash = 1;
  }
  // --- despegue: la cámara se queda en tierra y sigue al cohete
  launch(end, done) {
    const e = [...this.b.values()].find(e => e.b.type === 'ship'); if (!e?.parts.rocket) return done(); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SPR.glow, color: c1.set(0xff9a4a).multiplyScalar(3).clone(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); glow.scale.setScalar(.01); e.parts.rocket.add(glow); glow.position.y = .1;
    this.fly = { t: 0, e, glow, end, done, yaw: this.yaw };
  }
  land() { const f = this.fly; if (!f) return; this.fly = null; f.e.parts.rocket.position.y = 0; f.e.parts.rocket.remove(f.glow); f.glow.material.dispose(); }
  skip() { for (const f of [this.fly, this.tour]) if (f?.done && f.t > 1) f.t = 99; }
  flyStep(dt) {
    const f = this.fly, r = f.e.parts.rocket, p = f.e.g.position, t = f.t += dt, u = Math.max(0, t - 2.4), y = r.position.y = Math.min(400, u * u * 1.5), on = Math.min(1, t / 1.6);
    f.glow.scale.setScalar((2.2 + Math.random() * .8) * on * (1 + Math.min(2.5, u * .5))); this.shake = Math.max(0, .34 * on - u * .045);
    if (y < 60) { if (Math.random() < dt * 60) this.puff(p.x + rnd(-.4, .4), y + .4, p.z + rnd(-.4, .4), 3, { c: 0xffa040, a: 1, s: .9, v: 1.6, up: -2.5, life: .5 }); if (y < 16 && Math.random() < dt * 60) this.puff(p.x + rnd(-1, 1), .3, p.z + rnd(-1, 1), 3, { c: 0xd8b8a4, s: 1.6, v: 5.5 * on, up: .12, life: 2.6, o: .55 }); if (Math.random() < dt * 40) this.puff(p.x + rnd(-.2, .2), y, p.z + rnd(-.2, .2), 1, { c: 0xe8dcd4, s: 1.1, v: .5, life: 3, o: .5 }); }
    const a = f.yaw + .25 + t * .035, d = 14 + Math.min(5, u * .8); this.cam.position.set(p.x + Math.sin(a) * d + rnd(-1, 1) * this.shake * .3, 2.1 + rnd(-1, 1) * this.shake * .3, p.z + Math.cos(a) * d); this.cam.lookAt(p.x, 2.6 + y * .97, p.z);
    if (t > 9.4 && f.done) { const g = f.done; f.done = null; g(); }
  }
  // --- Marte verde: paseo por encima de la colonia cuando el planeta despierta
  bloom(done) { this.tour = { t: 0, done, yaw: this.yaw }; }
  tourStep(dt) { const f = this.tour, t = f.t += dt, k = ss(0, 9, t), a = f.yaw + t * .13, d = lerp(13, 46, k), y = lerp(2.4, 17, k * k); this.cam.position.set(Math.sin(a) * d, y, Math.cos(a) * d); this.cam.position.y = Math.max(y, height(this.cam.position.x, this.cam.position.z) + 2); this.cam.lookAt(0, lerp(4.5, 2, k), 0); if (Math.random() < dt * 30) this.puff(rnd(-20, 20), rnd(2, 9), rnd(-20, 20), 1, { c: [0xf6b8c4, 0xfbe3a0, 0xffffff][Math.floor(Math.random() * 3)], s: .16, v: .8, life: 4, o: .9, g: .15 }); if (t > 10.5 && f.done) { const g = f.done; f.done = null; this.tour = null; g(); } }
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
      const fr = s.terra?.done ? 1 + p.id % 12 : 0; if (e && e.fr !== fr) { this.world.remove(e.o); this.p.delete(p.id); fr && this.puff(e.o.position.x, 1.2, e.o.position.z, 10, { c: 0xffe2a0, a: 1, s: .14, v: 1.6, g: 3 }); this.oldP = e.o.position; e = null; }
      if (!e) { const o = personModel(p.job, fr), q = n => o.getObjectByName(n); o.scale.setScalar(1.08); o.position.set(rnd(-3, 3), 0, rnd(2, 4)); if (this.oldP) { o.position.copy(this.oldP); this.oldP = null; } this.world.add(o); e = { o, fr, wait: rnd(0, 4), to: o.position.clone(), leg: [q('leg-1'), q('leg1')], arm: [q('arm-1'), q('arm1')], ph: 0, d: 0 }; this.p.set(p.id, e); }
      e.o.visible = !p.away && !(e.inside && e.wait > 0) && !this.adv?.cast?.some(c => c.who === p.name); if (p.away) continue;
      e.wait -= dt; const q = e.o.position; let dx = e.to.x - q.x, dz = e.to.z - q.z, d = Math.hypot(dx, dz);
      if (d < .25) {
        if (!e.arr) { e.arr = true; e.wait = e.enter ? rnd(5, 14) : rnd(1, 4); e.inside = e.enter; }
        const w = e.site?.prog < 1; for (const i of [0, 1]) { e.leg[i].rotation.x *= .8; e.arm[i].rotation.x = lerp(e.arm[i].rotation.x, w ? -1.15 + Math.sin(this.time * 9 + i * 2) * .16 : 0, Math.min(1, dt * 6)); } if (w && e.o.visible && dt && Math.random() < dt * 9) this.puff(q.x + Math.sin(e.o.rotation.y) * .5, .75, q.z + Math.cos(e.o.rotation.y) * .5, 2, { c: 0xbfe8ff, a: 1, s: .1, v: 1.8, g: 7, life: .4 });
        if (e.wait <= 0) { e.inside = e.arr = false; const site = s.buildings.find(b => b.prog < 1), homes = s.buildings.filter(b => TYPES[b.type].house && b.prog >= 1); let b = this.sim.B(p.b); if (!b && site) b = site; const rest = night && b !== site || !b || Math.random() < .25; if (rest && homes.length) b = homes[Math.floor(p.seed * homes.length)]; if (!b) { e.wait = 2; continue; } e.site = b; e.enter = !(b === site) && Math.random() < .7; const n = TYPES[b.type].size, a = rnd(0, 6.28); e.to.set(w2(b.x, n), 0, w2(b.z, n)); if (e.enter) e.to.z += n + .2; else e.to.add(V.set(Math.cos(a) * (n + .5), 0, Math.sin(a) * (n + .5))); }
      } else {
        dx /= d; dz /= d; for (const o of this.b.values()) { const ox = q.x - o.g.position.x, oz = q.z - o.g.position.z, od = Math.hypot(ox, oz), rad = o.n + .25; if (od < rad && d > 1) { const k = (rad - od) / rad * 3, sgn = (dx * oz - dz * ox) > 0 ? 1 : -1; dx += ox / od * k - oz / od * k * sgn; dz += oz / od * k + ox / od * k * sgn; } }
        const v = 1.5 * dt, l = Math.hypot(dx, dz) || 1; q.x += dx / l * v; q.z += dz / l * v; const ty = Math.atan2(dx, dz); e.o.rotation.y += Math.atan2(Math.sin(ty - e.o.rotation.y), Math.cos(ty - e.o.rotation.y)) * Math.min(1, dt * 8); e.ph += dt * 8; q.y = Math.abs(Math.sin(e.ph)) * .05; const w = Math.sin(e.ph) * .55; e.leg[0].rotation.x = w; e.leg[1].rotation.x = -w; e.arm[0].rotation.x = -w * .8; e.arm[1].rotation.x = w * .8;
        if ((e.d += v) > .8) { e.d = 0; if (this.dist < 34) this.foot(q.x, q.z, e.o.rotation.y); }
      }
    }
    for (const [id, e] of this.p) if (!seen.has(id)) { this.world.remove(e.o); this.p.delete(id); }
  }
  env(dt, k, i) { // reflejos: cambia de cielo con un fundido
    if (!this.envK) { this.envK = k; this.ef = 1; this.envA = null; } if (this.envK !== k) { this.ef -= dt * 1.2; if (this.ef <= 0) { this.envK = k; this.ef = 0; } } else this.ef = Math.min(1, this.ef + dt * 1.2);
    const e = this.envs[this.envK], v = i * this.ef; for (const q of [...Object.values(M), this.gmat, this.gr.mat]) { if (q.envMap !== e) { const first = !q.envMap; q.envMap = e; if (first) q.needsUpdate = true; } q.envMapIntensity = (q.userData.ei ?? 1) * v; }
  }
  frame(dt, speed) {
    const sim = this.sim; this.time += dt; const T = this.time, adt = dt * Math.min(speed, 3); if (!sim) return; this.measure(); const CUT = this.av.sv.cut, TWO = this.av.sv.two, s = sim.s, h = CUT?.h ?? sim.hour, SUN = Math.max(0, Math.sin((h - 6) / 12 * Math.PI)), W = s.weather?.type;
    // cámara: desde arriba, detrás del personaje o de cine en la portada
    const A = this.adv, per = A && this.person && !this.gt; this.k = lerp(this.k, per ? 1 : 0, 1 - Math.exp(-dt * 6)); if (A?.d !== this.lastD) { this.lastD = A?.d; if (A) this.t.set(A.x, 0, A.z); }
    if (per) { V.set(A.x + Math.sin(A.ang) * (A.driving ? 2.5 : .6), A.d ? 0 : Math.max(height(A.x, A.z), this.sea(A.x, A.z) - .75), A.z + Math.cos(A.ang) * (A.driving ? 2.5 : .6)); this.t.lerp(V, 1 - Math.exp(-dt * 9)); } else { this.goal.y = 0; this.t.lerp(this.goal, 1 - Math.exp(-dt * 10)); }
    const fight = per && !A.d && A.foes.some(e => Math.hypot(e.x - A.x, e.z - A.z) < 16), near = A?.d ? A.foes.some(e => BOSS[e.k] && e.on) ? 19.5 : 15 : A?.driving ? 19 : fight ? 15.5 : 13; this.fp = lerp(this.fp ?? 0, fight ? .14 : 0, 1 - Math.exp(-dt * 2)); this.dist = lerp(this.dist, per ? near : this.gdist, 1 - Math.exp(-dt * 5)); if (this.cine) { this.yaw = 1.97 + Math.sin(T * .09) * .1; const y = 1.97, q = this.dist * .53; this.star.position.set(this.t.x + Math.sin(y) * q + Math.cos(y) * 1.5, Math.sin(T * 1.8) * .006, this.t.z + Math.cos(y) * q - Math.sin(y) * 1.5); this.star.rotation.y = y + Math.PI + .22; } const pit = this.cine ? .1 : lerp(clamp(.42 + this.dist * .013, .5, 1.05), A?.d ? 1 : this.hp + this.fp, this.k), cp = Math.cos(pit), sh = this.shake = Math.max(0, this.shake - dt * 1.5);
    this.cam.position.set(this.t.x + Math.sin(this.yaw) * cp * this.dist + rnd(-sh, sh) * .4, this.t.y + Math.sin(pit) * this.dist, this.t.z + Math.cos(this.yaw) * cp * this.dist + rnd(-sh, sh) * .4); if (per && !A.d) this.cam.position.y = Math.max(this.cam.position.y, Math.max(height(this.cam.position.x, this.cam.position.z), this.sea(this.cam.position.x, this.cam.position.z)) + 1.5); this.cam.lookAt(this.t.x, this.t.y + (this.cine ? 3.1 : .5 + this.k * (A?.d ? .8 : 1.75)), this.t.z);
    if (this.fly) this.flyStep(dt); if (this.tour) this.tourStep(dt); if (CUT) this.av.sv.step(dt); else if (TWO) this.av.sv.talkStep(dt);
    // cielo y luz
    let i = 0; while (KEYS[i + 1][0] < h) i++; const a = KEYS[i], b = KEYS[i + 1], f = (h - a[0]) / (b[0] - a[0]); this.storm = lerp(this.storm ?? 0, W === 'dust' ? 1 : 0, dt * .5);
    const st = this.storm, u = this.skyU, day = clamp(SUN * 3, 0, 1), D = A?.d; u.a.value.set(a[1]).lerp(c2.set(b[1]), f); u.b.value.set(a[2]).lerp(c2.set(b[2]), f); const sc = c2.set(0xb0603a).multiplyScalar(.16 + day * .7); u.a.value.lerp(sc, st * .88); u.b.value.lerp(sc, st * .92);
    const TR = G.terra.value, wet = this.gr.wet || 0, blu = TR.y * (1 - st); if (blu > .01) { const dl = .1 + day * .9; u.a.value.lerp(c2.set(0x3f7fc6).multiplyScalar(dl), blu * (.35 + day * .6)); u.b.value.lerp(c2.set(0xc4dcea).multiplyScalar(dl), blu * (.15 + day * .7)); } if (wet > .01) { const g = .16 + day * .6; u.a.value.lerp(c2.set(0x6b7886).multiplyScalar(g), wet * .85); u.b.value.lerp(c2.set(0xa3b0ba).multiplyScalar(g), wet * .85); } u.cd.value = clamp(Math.max(TR.y * .55 + TR.z * .45, wet), 0, 1);
    if (W === 'cold') u.b.value.lerp(c2.set(0x9cc4dd).multiplyScalar(.25 + day * .6), .5);
    this.scene.fog.color.copy(u.b.value); this.scene.fog.near = lerp(34, 6, st) - wet * 16; this.scene.fog.far = lerp(330 + blu * 90, 78, st) - wet * 190;
    const ang = (h - 6) / 12 * Math.PI, isDay = h > 5.8 && h < 18.2; V.set(Math.cos(ang), Math.sin(ang) * .92, .42).normalize(); const real = V2.copy(V); if (isDay) V.y = Math.max(V.y, .13); else V.set(-.4, .8, -.45); V.normalize(); u.s.value.copy(isDay ? real.setY(Math.max(real.y, .015)).normalize() : V); u.g.value.set(a[3]).lerp(c2.set(b[3]), f).multiplyScalar(isDay ? 1 : 0);
    this.sun.color.set(a[3]).lerp(c2.set(b[3]), f); this.flash = Math.max(0, (this.flash || 0) - dt * .4); this.sun.intensity = lerp(a[4], b[4], f) * (1 - st * .72) * (1 - wet * .62) * (isDay ? ss(5.8, 6.3, h) * ss(18.2, 17.7, h) * .8 + .2 : 1) + this.flash * 8; this.hemi.intensity = lerp(a[5], b[5], f) * (1 + st * .4); this.hemi.color.copy(u.b.value).lerp(c2.set(0xffffff), .3); this.hemi.groundColor.set(0x8a4a34).lerp(c2.set(0x5c6b35), TR.w * .8);
    this.pu.L.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * .095).add(c2.copy(this.hemi.color).multiplyScalar(this.hemi.intensity * .22));
    const sr = clamp(this.dist * .85, 14, 42), S = this.sun.shadow; if (Math.abs((this.sr || 0) - sr) > 2) { this.sr = sr; const c = S.camera; c.left = c.bottom = -sr; c.right = c.top = sr; c.near = 5; c.far = 170; c.updateProjectionMatrix(); }
    { const px = 2 * this.sr / S.mapSize.x * 4, X = c3.crossVectors(UP, V).normalize(), Y = c4.crossVectors(V, X), tx = this.t.dot(X), ty = this.t.dot(Y); this.sun.target.position.copy(this.t).addScaledVector(X, Math.round(tx / px) * px - tx).addScaledVector(Y, Math.round(ty / px) * px - ty); } // sin temblor en las sombras
    this.sun.position.copy(V).multiplyScalar(80).add(this.sun.target.position); for (const o of [this.dome, this.stars, this.moons]) o.position.copy(this.cam.position); const ni = 1 - clamp(SUN * 4 + (isDay ? .3 : 0), 0, 1); u.n.value = ni; u.st.value = st; u.t.value = T; this.starU.o.value = ni * (1 - st); this.starU.t.value = T; this.starU.d.value = this.r.getPixelRatio(); this.stars.visible = ni > .02; this.moonU.o.value = (.16 + ni * .84) * (1 - st); this.ni = ni; this.dust.visible = !D; G.time.value = T; G.dustC.value.set(0xc4724a).lerp(c2.set(0x5f7a30), D ? 0 : TR.w * .85); G.dustA.value = D ? .35 : (1 + st * .5) * (1 - TR.w * .35);
    if (D) { const k = { azul: 0x6fb8e0, roja: 0xe08060, faro: 0x7fc4e8 }[D.look || D.key] ?? 0xb4bccb; this.scene.fog.color.set(0x0b0709); this.scene.fog.near = 13; this.scene.fog.far = 34; this.sun.intensity = .35; this.sun.color.set(k); this.hemi.intensity = .5; this.hemi.color.set(k); this.hemi.groundColor.set(0x1c1416); this.pu.L.value.set(k).multiplyScalar(.5); if (this.av?.adv?.run?.mod === 'penumbra') { this.scene.fog.near = 9; this.scene.fog.far = 23; this.sun.intensity = .04; this.hemi.intensity = .1; } } this.r.setClearColor(D ? 0x0b0709 : 0, 1);
    this.env(dt, D ? 'cave' : h > 7.2 && h < 16.9 ? TR.y > .5 ? 'dayb' : 'day' : h > 5.4 && h < 19 ? 'dusk' : 'night', D ? .4 : (.75 + ni * .35) * (1 - st * .35)); const E = G.em.value, dk = s.dark ? .06 : 1; E[1] = D ? 2.2 : (.12 + ni * 3.1) * dk; E[2] = (1.3 + ni * 1.4) * dk; E[4] = 2.2 + Math.sin(T * 1.7) * .4;
    this.gr.frame(dt, D);
    // edificios
    let pk = Math.round(ni * 20) + '' + dk; for (const e of this.b.values()) {
      const B = e.b, on = B.prog >= 1 && B.on && B.hp >= 35 && (B.pw ?? 1) > .2; e.g.scale.set(1, B.prog < 1 ? .1 + .9 * B.prog : 1, 1); e.lit = on; pk += on ? 1 : 0; if ((B.lv || 1) !== e.lv) this.dress(e); if (e.sc && B.prog >= 1) { this.world.remove(e.sc); e.sc = null; }
      const upg = B.up != null, show = B.prog < 1 || upg || B.hp < 70; e.bar.visible = show; if (show) { const v = clamp(B.prog < 1 ? B.prog : upg ? B.up : B.hp / 100, .01, 1); e.fg.scale.set(1.42 * v, .12, 1); e.fg.center.set(.5 / v, .5); e.fg.material.color.set(B.prog < 1 ? 0x6fd8ff : upg ? 0xffc85a : 0xff5a3c); if (upg && Math.random() < adt * 5) this.puff(e.g.position.x + rnd(-.8, .8) * e.n * .6, rnd(.4, 1.6), e.g.position.z + rnd(-.8, .8) * e.n * .6, 3, { c: 0xbfe8ff, a: 1, s: .11, v: 2, g: 8, life: .4 }); }
      if (B.prog < 1 && Math.random() < adt * 4) this.puff(e.g.position.x + rnd(-e.n, e.n), .2, e.g.position.z + rnd(-e.n, e.n), 1, { s: .5, v: .5, o: .5 });
      if (B.prog >= 1 && B.hp < 45) { if (Math.random() < adt * 5) this.puff(e.g.position.x, 1.2, e.g.position.z, 1, { c: 0x2c2224, s: .7, v: .45, up: 3.5, life: 2.4 }); if (Math.random() < adt * 2) this.puff(e.g.position.x + rnd(-.6, .6), 1, e.g.position.z + rnd(-.6, .6), 5, { c: 0xffc070, a: 1, s: .12, v: 2.4, g: 8, life: .5 }); }
      const P = e.parts, act = on && (B.eff ?? 1) > .02; if (P.sunhead) P.sunhead.rotation.z = lerp(P.sunhead.rotation.z, isDay ? clamp(Math.PI / 2 - ang, -1, 1) * -.8 : 0, Math.min(1, dt * 2));
      if (act) { if (P.spin) P.spin.rotation.y += adt * 3; if (P.drill) { P.drill.rotation.y += adt * 8; P.drill.position.y = .95 + Math.sin(T * 2) * .12; } if (P.wheel) P.wheel.rotation.z += adt * 2.5; if (P.dish) P.dish.rotation.y += adt * .35; if (P.gun && !this.m.size) P.gun.rotation.set(0, P.gun.rotation.y + adt * .5, 0); if (B.type === 'factory' && Math.random() < adt * 4) this.puff(e.g.position.x - (Math.random() < .5 ? 1.05 : .5), 2.3, e.g.position.z - 1.2, 1, { c: 0xcfc6c2, s: .42, v: .3, up: 5, life: 3, o: .34 }); if (B.type === 'heater') { if (Math.random() < adt * 9) this.puff(e.g.position.x + (Math.random() < .6 ? -.78 : .86), 2.9, e.g.position.z - .6, 1, { c: 0xe9e4e0, s: .8, v: .35, up: 7, life: 4.5, o: .42 }); } if (B.type === 'nursery' && P.spin) { P.spin.position.y = 1.36 + (Math.sin(T * .6 + B.id) + 1) * .9; } if (B.type === 'melter' && Math.random() < adt * 6) this.puff(e.g.position.x + rnd(-.3, .3), .3, e.g.position.z + rnd(-.3, .3), 1, { c: 0xe6f3f8, s: .4, v: .25, up: 4, life: 1.6, o: .4 }); if (B.type === 'oxy' && Math.random() < adt * 2) this.puff(e.g.position.x + .42, 1.95, e.g.position.z - .48, 1, { c: 0xf2f4f6, s: .28, v: .2, up: 4, life: 1.5, o: .4 }); }
      if (P.parked) P.parked.visible = !(A && A.h.rover) && [...this.b.values()].filter(x => x.b.type === 'rover').indexOf(e) >= s.exps.length;
    }
    if (pk !== this.poolK && this.pools.count) { this.poolK = pk; for (const e of this.b.values()) if (e.i !== undefined) this.pools.setColorAt(e.i, c1.set(e.b.type === 'green' || e.b.type === 'dome' ? 0xffd9a0 : e.b.type === 'reactor' ? 0x58c8ff : 0xffb066).multiplyScalar(e.lit ? ni * .5 * dk : 0)); this.pools.instanceColor.needsUpdate = true; } this.pools.visible = ni > .02;
    const se = this.b.get(this.selId); this.sel.visible = !!se; if (se) { this.sel.position.x = se.g.position.x; this.sel.position.z = se.g.position.z; this.sel.scale.setScalar(se.n * 2.3 + Math.sin(T * 4) * .08); } this.holoU.t.value = T; if (this.gt) this.gpad.material.opacity = .75 + Math.sin(T * 5) * .2;
    for (const e of this.m.values()) { const k = clamp((s.t - e.m.t0) / (e.m.t1 - e.m.t0), 0, 1), y = (1 - k) * 26, o = (1 - k) * 14, p = e.g.position; p.set(w2(e.m.x, 0) + Math.cos(e.m.a) * o, y + .3, w2(e.m.z, 0) + Math.sin(e.m.a) * o); e.g.children[0].rotation.x += dt * 5; e.tg.scale.setScalar(5 - k * 3); e.tg.rotation.y = T; e.tg.material.opacity = .35 + k * .65; if (speed) { this.puff(p.x, p.y, p.z, 1, { c: 0xff7a2a, a: 1, s: .9, v: .4, life: .6 }); this.puff(p.x, p.y, p.z, 1, { c: 0x4a3834, s: .6, v: .3, life: 1.4, o: .5 }); } }
    this.people(adt, h);
    for (const t of [...this.trucks]) { const q = t.o.position, d = q.distanceTo(t.to); if (d < .4) { this.world.remove(t.o); this.trucks.splice(this.trucks.indexOf(t), 1); continue; } V.copy(t.to).sub(q).normalize(); q.addScaledVector(V, Math.min(d, adt * 6)); q.y = height(q.x, q.z); t.o.rotation.y = Math.atan2(V.x, V.z); if ((t.d += adt * 6) > .75) { t.d = 0; this.tyre(q.x, q.z, t.o.rotation.y); } if (Math.random() < adt * 12) this.puff(q.x, q.y + .2, q.z, 1, { s: .8, v: .5, life: 1.6, o: .5 }); }
    for (const e of [...this.beams]) { e.l -= dt; e.o.material.opacity = e.l / .22; if (e.l <= 0) { this.scene.remove(e.o); e.o.material.dispose(); this.beams.splice(this.beams.indexOf(e), 1); } }
    for (let i = 0; i < this.PN; i++) { const d = this.pd[i], q = i * 3; if (d.l <= 0) { this.ps[q] = 0; continue; } d.l -= dt; d.v[1] -= d.g * dt; const dr = d.a ? 1 : Math.exp(-dt * 1.6), l = clamp(d.l / d.L, 0, 1); for (let j = 0; j < 3; j++) { d.v[j] *= dr; this.pp[q + j] += d.v[j] * dt; } if (d.a) { this.ps[q] = d.s * (.35 + l * .65); this.ps[q + 2] = -Math.max(l, .001); } else { this.ps[q] = d.s * (1.9 - l * 1.2); this.ps[q + 1] += d.r * dt; this.ps[q + 2] = d.o * Math.min(1, l * 1.7) * Math.min(1, (1 - l) * 9 + .2); } }
    for (const k of ['position', 'q', 'w']) this.pts.geometry.attributes[k].needsUpdate = true;
    const dp = this.dust.geometry.attributes.position, v = dt * (1.2 + st * 26) * (speed ? 1 : .2); for (let i = 0; i < dp.count; i++) { let x = dp.getX(i) + v * (1 + (i % 5) * .15); if (x > 40) x -= 80; dp.setX(i, x); if (W === 'cold') { let y = dp.getY(i) - dt; dp.setY(i, y < 0 ? 16 : y); } } dp.needsUpdate = true; this.dust.position.copy(this.t); this.dust.material.size = .16 + st * .5; this.dust.material.opacity = .3 + st * .4 + (W === 'cold' ? .5 : 0); this.dust.material.opacity *= 1 - TR.y * .75; this.dust.material.color.set(W === 'cold' ? 0xffffff : 0xf0b98c).multiplyScalar(.3 + day * .7);
    this.av.frame(dt, per);
    if (LEVELS[this.lv].post) this.post.render(this.scene, this.cam, { ex: this.ex, t: T, bl: D ? .75 : .42 + ni * .25, vg: this.cine ? .75 : .55 }); else this.r.render(this.scene, this.cam);
  }
}
const c3 = new THREE.Vector3(), c4 = new THREE.Vector3();
