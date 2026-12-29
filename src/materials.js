// Texturas y materiales. Todo se genera por código al arrancar: no hay imágenes que descargar.
import * as THREE from 'three';
const S = 512, RT = new Float32Array(65536); { let a = 1234567; for (let i = 0; i < 65536; i++) { a = a * 16807 % 2147483647; RT[i] = a / 2147483647; } }
const L = (x, y, p, s) => RT[(((x % p) + p) % p + (((y % p) + p) % p) * 157 + s * 1013) & 65535];
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(L(i, j, p, s), L(i + 1, j, p, s), u), mix(L(i, j + 1, p, s), L(i + 1, j + 1, p, s), u), v); };
const fbm = (u, v, p, o, s = 0) => { let a = .5, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * vn(u * p, v * p, p, s + i); n += a; a *= .5; p *= 2; } return t / n; };
const ridge = (u, v, p, o, s = 0) => { let a = .5, t = 0, n = 0; for (let i = 0; i < o; i++) { const q = 1 - Math.abs(2 * vn(u * p, v * p, p, s + i) - 1); t += a * q * q; n += a; a *= .5; p *= 2; } return t / n; };

// Cada textura guarda en RG la normal, en B el tono y en A el desgaste (o el brillo)
function bake(f, k) {
  const h = new Float32Array(S * S), d = new Uint8Array(S * S * 4), o = [0, 0, 0];
  for (let j = 0, q = 0; j < S; j++) for (let i = 0; i < S; i++, q++) { f(i / S, j / S, o); h[q] = o[0]; d[q * 4 + 2] = sat(o[1]) * 255; d[q * 4 + 3] = sat(o[2]) * 255; }
  for (let j = 0, q = 0; j < S; j++) for (let i = 0; i < S; i++, q++) { const x = h[j * S + (i + 1) % S] - h[j * S + (i + S - 1) % S], y = h[((j + 1) % S) * S + i] - h[((j + S - 1) % S) * S + i]; d[q * 4] = (sat(.5 - x * k * .5)) * 255; d[q * 4 + 1] = (sat(.5 - y * k * .5)) * 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const TX = {
  sand: () => bake((u, v, o) => { const w = fbm(u, v, 3, 4, 3), m = step(.35, .62, fbm(u, v, 4, 3, 20)), ph = v * 15 + (w - .5) * 5, r = 1 - Math.abs((ph - Math.floor(ph)) * 2 - 1), g = fbm(u, v, 64, 2, 40), pb = step(.8, .9, vn(u * 48, v * 48, 48, 9)); o[0] = r * r * (3 - 2 * r) * .42 * (.25 + m) + g * .2 + pb * .3 + fbm(u, v, 6, 4, 60) * .9; o[1] = fbm(u, v, 5, 5, 70) * .8 + r * .14 * m + (g - .5) * .3; o[2] = pb; }, 5),
  rock: () => bake((u, v, o) => { const a = ridge(u, v, 4, 6, 5), b = fbm(u, v, 5, 6, 80), st = fbm(u * 1, v, 3, 3, 90), s = Math.sin((v * 9 + st * 2.5) * 6.283) * .5 + .5; o[0] = a * 1.1 + b * 1.1 + s * .22; o[1] = .2 + b * .55 + s * .16 + a * .2; o[2] = step(.55, .15, a); }, 4.5),
  panel: () => { // chapa: rectángulos de distintos tamaños con juntas, remaches y arañazos
    const G = 8, id = new Int16Array(G * G), rs = []; let sd = 17; const rn = () => RT[sd++ * 37 & 65535]; const cut = (x, y, w, h) => { const big = Math.max(w, h); if (big > 4 || (big > 1 && w * h > 2 && rn() < .72)) { if (w > h || (w === h && rn() < .5)) { const k = 1 + Math.floor(rn() * (w - 1)); cut(x, y, k, h); cut(x + k, y, w - k, h); } else { const k = 1 + Math.floor(rn() * (h - 1)); cut(x, y, w, k); cut(x, y + k, w, h - k); } return; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) id[(y + j) * G + x + i] = rs.length; rs.push([x, y, w, h, rn(), rn()]); }; cut(0, 0, G, G);
    return bake((u, v, o) => { const x = u * G, y = v * G, r = rs[id[Math.min(7, y | 0) * G + Math.min(7, x | 0)]], a = Math.min(x - r[0], r[0] + r[2] - x), b = Math.min(y - r[1], r[1] + r[3] - y), e = Math.min(a, b), g = step(.012, .05, e), fx = Math.abs(((x * 4) % 1) - .5), fy = Math.abs(((y * 4) % 1) - .5), rv = e > .09 && e < .17 && r[5] > .45 ? step(.2, .1, Math.hypot(fx, fy)) : 0, sc = ridge(u, v * 1, 9, 4, 120), dirt = fbm(u, v, 6, 5, 130); o[0] = g * .5 + rv * .28 + r[4] * .1; o[1] = (.72 + r[4] * .28) * (.45 + .55 * g) - (1 - step(.05, .3, e)) * .08 - rv * .1; o[2] = dirt * .75 + step(.86, .97, sc) * .5 + (1 - step(.02, .16, e)) * .16; }, 3); },
  tile: () => bake((u, v, o) => { const x = u * 4, y = v * 4, i = x | 0, j = y | 0, fx = x - i, fy = y - j, e = Math.min(fx, 1 - fx, fy, 1 - fy), g = step(.012, .04, e), a = fx * 6, b = fy * 6, ai = a | 0, bi = b | 0, p = (ai + bi) & 1, dx = a - ai - .5, dy = b - bi - .5, q = (p ? dx + dy : dx - dy) * .707, w = (p ? dx - dy : dx + dy) * .707, dm = e > .07 && L(i, j, 4, 9) > .4 ? step(1, .55, (q / .4) ** 2 + (w / .12) ** 2) : 0; o[0] = g * .5 + dm * .34 + L(i, j, 4, 3) * .06; o[1] = (.62 + L(i, j, 4, 5) * .25) * (.4 + .6 * g) + dm * .13 - fbm(u, v, 8, 4, 140) * .12; o[2] = fbm(u, v, 5, 5, 150); }, 3),
  hex: () => bake((u, v, o) => { const x = u * 7, y = v * 8; let a = 9, b = 9, ia = 0, ib = 0; const j0 = Math.floor(y); for (let j = j0 - 1; j < j0 + 3; j++) { const of = (j & 1) * .5, i0 = Math.floor(x - of); for (let i = i0 - 1; i < i0 + 3; i++) { const d = Math.hypot(x - i - of, (y - j) * .875), k = L(i, j, 56, 7) * 0 + RT[(((i % 7) + 7) % 7 + (((j % 8) + 8) % 8) * 7 + 500)]; if (d < a) { b = a; ib = ia; a = d; ia = k; } else if (d < b) { b = d; ib = k; } } } const e = (b - a) * .5, g = step(.015, .07, e), ln = step(.05, .02, e) * ((ia * 7 + ib * 7) % 1 > .72 ? 1 : 0); o[0] = g * .5 + ia * .25; o[1] = (.45 + ia * .5) * (.4 + .6 * g); o[2] = ln; }, 3),
};
const made = {}; export const tex = k => made[k] ??= TX[k]();
const canvas = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const radial = stops => canvas(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, false);
export const SPR = {
  get glow() { return made.glow ??= radial([[0, 1], [.25, .45], [.6, .1], [1, 0]]); },
  get ao() { return made.ao ??= canvas(128, 128, x => { x.shadowColor = '#fff'; x.shadowBlur = 26; x.shadowOffsetX = 300; x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) x.fillRect(-300 + 27, 27, 74, 74); }, false); },
  get step() { return made.step ??= canvas(64, 128, x => { x.fillStyle = '#fff'; for (const [a, b] of [[20, 34], [44, 92]]) { x.beginPath(); x.ellipse(a, b, 9, 17, 0, 0, 7); x.fill(); x.clearRect(a - 12, b + 2, 24, 3); x.clearRect(a - 12, b - 6, 24, 2); } }, false); },
  get tyre() { return made.tyre ??= canvas(128, 64, x => { x.fillStyle = '#fff'; for (const a of [12, 88]) for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(a, i * 13); x.lineTo(a + 14, i * 13 + 6); x.lineTo(a + 28, i * 13); x.lineTo(a + 28, i * 13 + 5); x.lineTo(a + 14, i * 13 + 11); x.lineTo(a, i * 13 + 5); x.fill(); } }, false); },
  get edge() { return made.edge ??= canvas(4, 64, x => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.4, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); }, false); },
  get aim() { return made.aim ??= canvas(256, 256, x => { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.lineWidth = 11; x.beginPath(); x.arc(128, 128, 106, a + .3, a + 1.27); x.stroke(); x.lineWidth = 7; x.beginPath(); x.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); x.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.stroke(); } }, false); },
  get mark() { return made.mark ??= canvas(256, 256, x => { x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.roundRect(14, 14, 228, 228, 22); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.save(); x.translate(128, 128); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(-114, -62); x.lineTo(-114, -92); x.arcTo(-114, -114, -92, -114, 22); x.lineTo(-62, -114); x.stroke(); x.restore(); } }, false); },
  get smoke() { return made.smoke ??= canvas(128, 128, x => { const d = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const r = Math.hypot(i - 63.5, j - 63.5) / 64, n = fbm(i / 128, j / 128, 4, 4, 33), q = (j * 128 + i) * 4; d.data[q] = d.data[q + 1] = d.data[q + 2] = 170 + n * 85; d.data[q + 3] = 255 * step(1, .15, r + (n - .5) * .9) * (.55 + n * .45); } x.putImageData(d, 0, 0); }, false); },
};
// Rótulos pintados sobre los edificios: [x, y, ancho, alto] dentro de un lienzo de 1024 x 512
export const DEC = { ares: [0, 0, 512, 128], haz: [512, 0, 512, 64], line: [512, 64, 512, 24], hab: [0, 128, 256, 128], o2: [256, 128, 256, 128], logo: [512, 128, 128, 128], warn: [640, 128, 128, 128], arrow: [768, 128, 256, 128], n7: [0, 256, 256, 128], hermes: [256, 256, 512, 128], n04: [768, 256, 256, 128], lab: [0, 384, 256, 128], med: [256, 384, 128, 128], h2o: [384, 384, 256, 128] };
const decals = () => canvas(1024, 512, x => {
  const T = (s, k, px, c = '#2b2326') => { const [a, b, w, h] = DEC[k]; x.fillStyle = c; x.font = `${px}px Michroma, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, a + w / 2, b + h / 2 + 4, w - 12); };
  T('ARES', 'ares', 104); T('HAB', 'hab', 78); T('O2', 'o2', 84); T('07', 'n7', 92, '#d9482a'); T('HERMES', 'hermes', 88, '#efe6dc'); T('04', 'n04', 92); T('LAB', 'lab', 78); T('H2O', 'h2o', 72);
  x.save(); x.beginPath(); x.rect(512, 0, 512, 64); x.clip(); x.fillStyle = '#e9a23a'; x.fillRect(512, 0, 512, 64); x.fillStyle = '#231c1e'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(512 + i * 64, 64); x.lineTo(544 + i * 64, 64); x.lineTo(608 + i * 64, 0); x.lineTo(576 + i * 64, 0); x.fill(); } x.restore(); x.fillStyle = '#d9482a'; x.fillRect(512, 66, 512, 20);
  x.strokeStyle = '#d9482a'; x.lineWidth = 9; x.beginPath(); x.arc(576, 192, 48, 0, 7); x.stroke(); x.fillStyle = '#2b2326'; x.beginPath(); x.moveTo(576, 152); x.lineTo(606, 226); x.lineTo(576, 210); x.lineTo(546, 226); x.fill();
  x.fillStyle = '#e9a23a'; x.beginPath(); x.moveTo(704, 138); x.lineTo(760, 244); x.lineTo(648, 244); x.fill(); x.fillStyle = '#231c1e'; x.fillRect(698, 176, 12, 36); x.fillRect(698, 220, 12, 12); x.fillStyle = '#2b2326'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(790 + i * 70, 150); x.lineTo(820 + i * 70, 150); x.lineTo(850 + i * 70, 192); x.lineTo(820 + i * 70, 234); x.lineTo(790 + i * 70, 234); x.lineTo(820 + i * 70, 192); x.fill(); }
  x.fillStyle = '#d9482a'; x.fillRect(300, 400, 40, 96); x.fillRect(272, 428, 96, 40);
});
const cells = () => canvas(256, 384, x => { x.fillStyle = '#c9d2dc'; x.fillRect(0, 0, 256, 384); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const a = i * 64 + 2, b = j * 64 + 2, g = x.createLinearGradient(a, b, a + 60, b + 60), n = L(i, j, 8, 4) * 12; g.addColorStop(0, `hsl(${216 + n},70%,${19 + n * .5}%)`); g.addColorStop(1, `hsl(${222 + n},72%,11%)`); x.fillStyle = g; x.beginPath(); x.roundRect(a, b, 60, 60, 9); x.fill(); x.fillStyle = '#8fa6c455'; for (let q = 1; q < 3; q++) x.fillRect(a, b + q * 20, 60, 1.5); for (let q = 1; q < 10; q++) { x.fillStyle = '#8fa6c422'; x.fillRect(a + q * 6, b, 1, 60); } } });

// ---------- Materiales
export const G = { em: { value: [0, .2, 1.2, 2.2, 1.8] }, dustC: { value: new THREE.Color(0xc06a42) }, dustA: { value: 1 }, terra: { value: new THREE.Vector4() }, time: { value: 0 } }; // em: ventanas, luces de servicio, ojos, energía
const DET = `vec4 detS(sampler2D t,vec3 p,vec3 n,out vec3 dn){vec3 w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;vec4 a=texture2D(t,p.zy),b=texture2D(t,p.xz),c=texture2D(t,p.xy);a.xy=a.xy*2.-1.;b.xy=b.xy*2.-1.;c.xy=c.xy*2.-1.;dn=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;return a*w.x+b*w.y+c*w.z;}\n`;
export function patch(m, o) { // añade detalle, relieve, suciedad y polvo a un material estándar
  const key = JSON.stringify([o.tex, o.uber, o.world, o.glow, o.scale, o.bump, o.lo, o.hi, o.dust]);
  m.onBeforeCompile = s => {
    s.uniforms.uDet = { value: tex(o.tex) }; s.uniforms.uEm = G.em; s.uniforms.uDC = G.dustC; s.uniforms.uDA = G.dustA; s.uniforms.uGl = { value: new THREE.Color(o.glow ?? 0) };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp,vOn;varying float vWy;${o.uber ? 'attribute vec4 fx;varying vec4 vFx;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 wn=normal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;\n#endif\nwq=modelMatrix*wq;vWy=wq.y;${o.world ? 'vOp=wq.xyz;vOn=normalize(mat3(modelMatrix)*wn);' : 'vOp=position;vOn=normal;'}${o.uber ? 'vFx=fx;' : ''}`);
    const amt = o.uber ? 'vFx.z' : '1.', bump = (o.bump ?? 1).toFixed(3), f = v => v.toFixed(3);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp,vOn;varying float vWy;uniform sampler2D uDet;uniform vec3 uDC,uGl;uniform float uDA;uniform float uEm[5];${o.world ? '' : 'uniform mat3 normalMatrix;'}${o.uber ? 'varying vec4 vFx;' : ''}\n${DET}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 dn;vec4 det=detS(uDet,vOp*${f(o.scale)},normalize(vOn),dn);diffuseColor.rgb*=mix(1.,mix(${f(o.lo ?? .6)},${f(o.hi ?? 1.1)},det.z),${amt});${o.uber ? 'float wear=smoothstep(.5,.85,det.w)*vFx.z;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55+vec3(.02,.012,.008),wear*.55);if(vFx.w>.5)diffuseColor.rgb*=.12;' : ''}`)
      .replace('#include <roughnessmap_fragment>', o.uber ? 'float roughnessFactor=clamp(vFx.x+wear*.25,.05,1.);' : `float roughnessFactor=clamp(roughness+(det.w-.5)*.2,.05,1.);`)
      .replace('#include <metalnessmap_fragment>', o.uber ? 'float metalnessFactor=vFx.y;' : 'float metalnessFactor=metalness;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+${o.world ? '(viewMatrix*vec4(dn,0.)).xyz' : 'normalMatrix*dn'}*${bump}*${amt});float up=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);float du=uDA*${f(o.dust ?? 1)}*clamp(smoothstep(.5,1.,up)*(.12+det.w*.55)+smoothstep(.95,0.,vWy)*step(-.5,vWy)*.6*(.35+det.z),0.,.8);${o.uber ? 'if(vFx.w>.5)du*=.25;' : ''}diffuseColor.rgb=mix(diffuseColor.rgb,uDC,du);roughnessFactor=mix(roughnessFactor,.95,du);metalnessFactor*=1.-du;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.uber ? 'if(vFx.w>.5)totalEmissiveRadiance+=vColor.rgb*uEm[int(vFx.w+.5)];' : ''}${o.glow ? 'totalEmissiveRadiance+=uGl*det.w*2.2;' : ''}`);
  };
  m.customProgramCacheKey = () => key; return m;
}
// Paleta del material único de edificios y personajes: color, rugosidad, metal, detalle de chapa y clase de luz
export const U = {
  hull: [0xe6dfd5, .5, .05, 1], grey: [0x86828a, .5, .4, 1], dark: [0x2a272c, .55, .45, .8], red: [0xc9411f, .45, .1, .9], blue: [0x2b6cab, .4, .2, .9], metal: [0xb4b3b8, .3, .92, .5], copper: [0xc4743c, .36, .85, .5], gold: [0xd6a243, .3, .9, .4], lime: [0xa9c94a, .5, .1, .8],
  foe: [0x3a3843, .38, .75, 1], foe2: [0x862a1a, .42, .35, .9], wood: [0x6d8290, .5, .4, 1], leaf: [0x4a8f3a, .8, 0, 0], leaf2: [0x86b843, .8, 0, 0], leaf3: [0x2f6a35, .85, 0, 0], fruit: [0xd8402a, .4, 0, 0], soil: [0x3d2419, 1, 0, .2], ore: [0x37303a, .4, .55, .9], rust: [0x8a4a2c, .8, .3, 1],
  suit: [0xeae4db, .75, 0, .12], suit2: [0x4a464d, .8, .05, .1], visor: [0xe2a040, .07, 1, 0], teal: [0x3fa7a0, .5, .1, .8], tyre: [0x1d1b1e, .95, 0, .5], pad: [0x8b7468, .9, 0, .9], basalt: [0x25222b, .35, .5, 1],
  skin1: [0xd9a07a, .7, 0, 0], skin2: [0x8a5a3c, .7, 0, 0], skin3: [0xf0c4a2, .7, 0, 0], hair1: [0x2a1a14, .8, 0, 0], hair2: [0x6b3d1e, .8, 0, 0], hair3: [0x17151a, .8, 0, 0], hair4: [0xb8742f, .8, 0, 0],
  win: [0xffbf80, .1, .1, 0, 1], cyan: [0x59d2ff, .3, 0, 0, 2], eye: [0xff3517, .3, 0, 0, 3], glow: [0x4fdcff, .25, 0, 0, 4], violet: [0xb98aff, .25, 0, 0, 4], lamp: [0xfff0d2, .3, 0, 0, 1], amber: [0xffa23a, .3, 0, 0, 2], heal: [0x6dffa8, .3, 0, 0, 4],
};
export const M = {}; // materiales aparte del único
export function initMaterials() {
  M.uber = patch(new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1 }), { tex: 'panel', uber: true, scale: .26, bump: .75 });
  M.dish = M.uber.clone(); M.dish.side = THREE.DoubleSide; M.dish.onBeforeCompile = M.uber.onBeforeCompile; M.dish.customProgramCacheKey = () => 'dish';
  M.panel = new THREE.MeshStandardMaterial({ map: cells(), roughness: .16, metalness: .55, envMapIntensity: 1.7 });
  M.decal = new THREE.MeshStandardMaterial({ map: decals(), transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.ice = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, roughness: .08, metalness: .1, emissive: 0x1b5a78, emissiveIntensity: .35, flatShading: true, envMapIntensity: 1.6 });
  M.glass = new THREE.MeshStandardMaterial({ color: 0xbfe6ee, roughness: .04, metalness: .2, transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 1.8 });
  M.glass.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),2.5);diffuseColor.a=mix(.07,.55,fr);').replace('#include <opaque_fragment>', 'diffuseColor.a=min(1.,diffuseColor.a+max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.b)*.6);\n#include <opaque_fragment>'); };
  M.rock = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, flatShading: true, envMapIntensity: .5 }), { tex: 'rock', world: true, scale: .2, bump: .9, lo: .45, hi: 1.25, dust: 1.1 });
  M.crag = patch(new THREE.MeshStandardMaterial({ color: 0xa8664a, roughness: .92, flatShading: true, envMapIntensity: .5 }), { tex: 'rock', world: true, scale: .2, bump: .9, lo: .45, hi: 1.25, dust: 1.1 });
  M.slab = patch(new THREE.MeshStandardMaterial({ color: 0xa79a92, roughness: .75, envMapIntensity: .6 }), { tex: 'tile', world: true, scale: .25, bump: .7, lo: .4, hi: 1.05, dust: .5 });
  M.cave = patch(new THREE.MeshStandardMaterial({ color: 0x8a5a48, roughness: .8, flatShading: true }), { tex: 'rock', world: true, scale: .2, bump: 1.4, lo: .28, hi: 1.35, dust: .2 });
  M.caveF = patch(new THREE.MeshStandardMaterial({ color: 0x6b4a42, roughness: .85 }), { tex: 'rock', world: true, scale: .17, bump: 1.5, lo: .28, hi: 1.25, dust: .25 });
  M.baseW = patch(new THREE.MeshStandardMaterial({ color: 0x8c979e, roughness: .45, metalness: .4 }), { tex: 'panel', world: true, scale: .2, bump: .8, dust: .5 });
  M.baseF = patch(new THREE.MeshStandardMaterial({ color: 0x6a7076, roughness: .5, metalness: .45 }), { tex: 'tile', world: true, scale: .1667, bump: .9, lo: .4, hi: 1.1, dust: .5 });
  M.bunkW = patch(new THREE.MeshStandardMaterial({ color: 0x8b8169, roughness: .8, metalness: .1 }), { tex: 'panel', world: true, scale: .125, bump: .9, lo: .4, dust: .8 });
  M.hexW = patch(new THREE.MeshStandardMaterial({ color: 0x3a3646, roughness: .28, metalness: .65 }), { tex: 'hex', world: true, scale: .19, bump: .9, lo: .4, hi: 1.2, glow: 0x2fc8ff, dust: 0 });
  M.hexF = patch(new THREE.MeshStandardMaterial({ color: 0x2c2a36, roughness: .22, metalness: .6 }), { tex: 'hex', world: true, scale: .13, bump: .6, lo: .4, hi: 1.2, glow: 0x1c8fc8, dust: 0 });
  for (const k in M) M[k].userData.ei = M[k].envMapIntensity ?? 0; return M;
}
export function groundMat() { // arena con ondas, manchas de basalto y roca en las pendientes
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, envMapIntensity: .45 });
  m.onBeforeCompile = s => {
    s.uniforms.uTe = G.terra; s.uniforms.uS = { value: tex('sand') }; s.uniforms.uR = { value: tex('rock') };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;uniform sampler2D uS,uR;uniform vec4 uTe;float gn;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=vW.xz;float sl=1.-normalize(vN2).y,dist=length(vViewPosition),near=1.-smoothstep(18.,85.,dist);
        vec4 a=texture2D(uS,p*.075),b=texture2D(uS,p.yx*.27+.37),c=texture2D(uS,p*.0131+.1),r=texture2D(uR,p*.07),r2=texture2D(uR,vec2(p.x+p.y,vW.y*1.6)*.09);r=mix(r,r2,smoothstep(.1,.35,sl));
        float rk=smoothstep(.07,.24,sl+(r.z-.5)*.12);
        vec3 sand=diffuseColor.rgb*mix(.74,1.2,a.z)*mix(1.,mix(.82,1.16,b.z),near)*mix(.72,1.26,c.z);sand=mix(sand,sand*vec3(.62,.5,.5),smoothstep(.62,.78,c.z*.6+a.z*.4)*.55);sand*=1.-b.w*near*.28;
        vec3 rock=diffuseColor.rgb*vec3(.74,.6,.56)*mix(.42,1.35,r.z);diffuseColor.rgb=mix(sand,rock,rk);
        gn=0.;if(uTe.w+uTe.z>.004){float ds=max(abs(p.x),abs(p.y)),pt=c.z*.55+a.z*.3+b.z*.15,far=smoothstep(34.,150.,ds);diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.68,.64),uTe.z*.8);
        gn=smoothstep(0.,.16,uTe.w*1.5-(1.-pt)*.75-far*.42*(1.-uTe.w)-sl*1.1+.12)*smoothstep(0.,.05,uTe.w)*(1.-smoothstep(.3,.5,sl)*.8);
        vec3 gr=mix(mix(vec3(.13,.15,.035),vec3(.085,.17,.03),uTe.w),mix(vec3(.30,.27,.07),vec3(.23,.33,.065),uTe.w),clamp(b.z*.6+c.z*.6-.15,0.,1.))*mix(.8,1.15,a.z);diffuseColor.rgb=mix(diffuseColor.rgb,gr,gn*.94);
        float sn=smoothstep(30.,44.,vW.y+(a.z-.5)*16.)*smoothstep(.2,.8,uTe.z)*(1.-smoothstep(.3,.6,sl));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),sn);}
        vec2 nn=mix(((a.xy-.5)*1.5+(b.xy-.5)*1.1*near)*(1.-rk*.6),(r.xy-.5)*2.6,rk)*(1.-gn*.45);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(nn.x,0.,nn.y,0.)).xyz*mix(.35,.85,1.-smoothstep(30.,150.,dist)));');
  };
  m.customProgramCacheKey = () => 'ground'; return m;
}
// ---------- Reflejos del cielo para cada momento del día
export function makeEnvs(r) {
  const pm = new THREE.PMREMGenerator(r), u = { t: { value: new THREE.Color() }, h: { value: new THREE.Color() }, g: { value: new THREE.Color() }, s: { value: new THREE.Color() }, d: { value: new THREE.Vector3() } }, sc = new THREE.Scene();
  const m = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 t,h,g,s,d;varying vec3 p;void main(){vec3 n=normalize(p);vec3 c=n.y>0.?mix(h,t,pow(n.y,.5)):mix(h*.7,g,pow(-n.y,.35));float k=max(dot(n,normalize(d)),0.);c+=s*(pow(k,200.)*8.+pow(k,8.)*.4);gl_FragColor=vec4(c,1.);}' })); sc.add(m);
  const mk = (t, h, g, s, d) => { u.t.value.set(t); u.h.value.set(h); u.g.value.set(g); u.s.value.set(s); u.d.value.set(...d); return pm.fromScene(sc, .015).texture; };
  const e = { dayb: mk(0x3f78bc, 0xcbe0ee, 0x55663a, 0xfff6e6, [.4, .8, .45]), day: mk(0x9a6a56, 0xf2c8a2, 0x9c4f30, 0xfff0d8, [.4, .8, .45]), dusk: mk(0x3b3658, 0xb98a88, 0x5a2c24, 0xa8d4ff, [-.8, .25, .45]), night: mk(0x0b1026, 0x27243c, 0x140c12, 0x6f86c8, [-.4, .8, -.45]), cave: mk(0x3a4250, 0x59626e, 0x1a1618, 0xffe6c4, [.2, .9, .3]) }; pm.dispose(); return e;
}
