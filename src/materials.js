// Texturas y materiales. Todo se genera por código al arrancar: no hay imágenes que descargar.
import * as THREE from 'three';
import { initBake, tex } from './bake.js';
export { tex };
const RT = new Float32Array(65536); { let a = 1234567; for (let i = 0; i < 65536; i++) { a = a * 16807 % 2147483647; RT[i] = a / 2147483647; } }
const L = (x, y, p, s) => RT[(((x % p) + p) % p + (((y % p) + p) % p) * 157 + s * 1013) & 65535];
const made = {};
const canvas = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const radial = stops => canvas(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, false);
export const SPR = {
  get glow() { return made.glow ??= radial([[0, 1], [.25, .45], [.6, .1], [1, 0]]); },
  get pool() { return made.pool ??= canvas(128, 128, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 64, 0, 64, 64, 63); for (let i = 0; i <= 10; i++) { const k = i / 10, l = Math.round(255 * (1 - k * k) ** 2.4); g.addColorStop(k, `rgb(${l},${l},${l})`); } x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, false); }, // luz sobre el suelo
  get ao() { return made.ao ??= canvas(128, 128, x => { x.shadowColor = '#fff'; x.shadowBlur = 26; x.shadowOffsetX = 300; x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) x.fillRect(-300 + 27, 27, 74, 74); }, false); },
  get step() { return made.step ??= canvas(64, 128, x => { x.fillStyle = '#fff'; for (const [a, b] of [[20, 34], [44, 92]]) { x.beginPath(); x.ellipse(a, b, 9, 17, 0, 0, 7); x.fill(); x.clearRect(a - 12, b + 2, 24, 3); x.clearRect(a - 12, b - 6, 24, 2); } }, false); },
  get tyre() { return made.tyre ??= canvas(128, 64, x => { x.fillStyle = '#fff'; for (const a of [12, 88]) for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(a, i * 13); x.lineTo(a + 14, i * 13 + 6); x.lineTo(a + 28, i * 13); x.lineTo(a + 28, i * 13 + 5); x.lineTo(a + 14, i * 13 + 11); x.lineTo(a, i * 13 + 5); x.fill(); } }, false); },
  get edge() { return made.edge ??= canvas(4, 64, x => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.4, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); }, false); },
  get aim() { return made.aim ??= canvas(256, 256, x => { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.lineWidth = 11; x.beginPath(); x.arc(128, 128, 106, a + .3, a + 1.27); x.stroke(); x.lineWidth = 7; x.beginPath(); x.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); x.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.stroke(); } }, false); },
  get mark() { return made.mark ??= canvas(256, 256, x => { x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.roundRect(14, 14, 228, 228, 22); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.save(); x.translate(128, 128); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(-114, -62); x.lineTo(-114, -92); x.arcTo(-114, -114, -92, -114, 22); x.lineTo(-62, -114); x.stroke(); x.restore(); } }, false); },
  get burn() { return made.burn ??= canvas(256, 256, x => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 122); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.45, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { const a = L(i, 1, 256, 3) * 6.283, r = 50 + L(i, 2, 256, 3) * 80; x.fillStyle = `rgba(0,0,0,${.15 + L(i, 3, 256, 3) * .5})`; x.beginPath(); x.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4 + L(i, 4, 256, 3) * 16, 3 + L(i, 5, 256, 3) * 5, a, 0, 7); x.fill(); } }, false); },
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
export const G = { em: { value: [0, .2, 1.2, 2.2, 1.8] }, dustC: { value: new THREE.Color(0xc06a42) }, dustA: { value: 1 }, terra: { value: new THREE.Vector4() }, time: { value: 0 }, hq: { value: 1 }, rim: { value: new THREE.Color() }, hole: { value: new THREE.Vector4(0, 0, -9, 0) } }; // em: ventanas, luces de servicio, ojos, energía. hq: detalle fino de cerca. rim: luz de contorno
// La niebla se tiñe hacia el sol, como el cielo, y nunca borra del todo lo lejano
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);vec3 fogC=fogColor;
#if defined( STANDARD ) && ( NUM_DIR_LIGHTS > 0 )
{vec3 dc=directionalLights[0].color;float dm=max(dc.r,max(dc.g,dc.b));if(dm>1.){float dk=max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.);fogC+=dc/dm*smoothstep(1.,1.8,dm)*(pow(dk,5.)*.22+pow(dk,40.)*.4);}}
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogC,fogFactor*.96);
#endif`;
// Una luz apagada o demasiado lejos no se calcula: con cuatro luces de punto, es casi la mitad del trabajo de cada píxel
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/(getPointLightInfo\([^;]*;[\s\S]*?)(RE_Direct\( directLight[^;]*;)/, '$1if ( directLight.visible ) { $2 }');
const DET = `vec4 detS(sampler2D t,vec3 p,vec3 n,out vec3 dn){vec3 w=pow(abs(n),vec3(7.));w/=w.x+w.y+w.z;vec4 a=texture2D(t,p.zy),b=texture2D(t,p.xz),c=texture2D(t,p.xy);a.xy=a.xy*2.-1.;b.xy=b.xy*2.-1.;c.xy=c.xy*2.-1.;dn=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;return a*w.x+b*w.y+c*w.z;}\n`;
export function patch(m, o) { // añade detalle, relieve, desgaste y polvo a un material estándar
  const key = JSON.stringify([o.tex, o.uber, o.world, o.glow, o.scale, o.bump, o.lo, o.hi, o.dust, o.micro, o.strata, o.wet, o.rim, o.gem]), f = v => v.toFixed(3);
  m.onBeforeCompile = s => {
    s.uniforms.uDet = { value: tex(o.tex) }; if (o.uber) s.uniforms.uCl = { value: tex('cloth') }; s.uniforms.uEm = G.em; s.uniforms.uDC = G.dustC; s.uniforms.uDA = G.dustA; s.uniforms.uHQ = G.hq; s.uniforms.uRim = G.rim; s.uniforms.uGl = { value: new THREE.Color(o.glow ?? 0) };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp,vOn;varying float vWy;${o.uber ? 'attribute vec4 fx;varying vec4 vFx;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 wn=normal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;\n#endif\nwq=modelMatrix*wq;vWy=wq.y;${o.world ? 'vOp=wq.xyz;vOn=normalize(mat3(modelMatrix)*wn);' : 'vOp=position;vOn=normal;'}${o.uber ? 'vFx=fx;' : ''}`);
    const amt = o.uber ? 'za' : '1.', bump = f(o.bump ?? 1);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp,vOn;varying float vWy;uniform sampler2D uDet${o.uber ? ',uCl' : ''};uniform vec3 uDC,uGl,uRim;uniform float uDA,uHQ;uniform float uEm[5];${o.world ? '' : 'uniform mat3 normalMatrix;'}${o.uber ? 'varying vec4 vFx;' : ''}\n${DET}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 dn,on=normalize(vOn);float chip=0.,pud=0.;` + (o.uber
        ? `float za=abs(vFx.z),cv=smoothstep(9.,30.,length(fwidth(vOn))/(length(fwidth(vOp))+1e-5));vec4 det;if(vFx.z<0.)det=detS(uCl,vOp*2.3,on,dn);else{det=detS(uDet,vOp*${f(o.scale)},on,dn);if(vFx.w<.5)chip=smoothstep(.6,.78,det.w*.8+cv*.3*(.4+det.z))*za;}
        diffuseColor.rgb*=mix(1.,mix(${f(o.lo ?? .5)},${f(o.hi ?? 1.12)},det.z),za);diffuseColor.rgb*=1.-smoothstep(.25,.6,det.w)*za*(1.-chip)*.3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.285,.28)*(.5+det.z*.7),chip*.8);if(vFx.w>.5)diffuseColor.rgb*=.12;`
        : `vec4 det=detS(uDet,vOp*${f(o.scale)},on,dn);diffuseColor.rgb*=mix(${f(o.lo ?? .6)},${f(o.hi ?? 1.1)},det.z);` + (o.strata ? `{float sb=sin(vWy*3.1+dn.x*.6+sin(vOp.x*.21)*1.7)*.5+.5;diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.8,.72,.7),vec3(1.16,1.04,.92),sb),${f(o.strata)});}` : '') + (o.micro ? `{float nr=uHQ*(1.-smoothstep(9.,30.,length(vViewPosition)));if(nr>.01){vec3 d2;vec4 m2=detS(uDet,vOp*${f(o.micro)}+.37,on,d2);diffuseColor.rgb*=mix(1.,mix(.66,1.3,m2.z),nr);dn+=d2*.6*nr;}}` : '') + (o.wet ? `pud=smoothstep(.35,.75,det.w)*${f(o.wet)}*uHQ;diffuseColor.rgb*=1.-pud*.6;dn*=1.-pud*.93;` : '')))
      .replace('#include <roughnessmap_fragment>', o.uber ? 'float roughnessFactor=clamp(mix(vFx.x+(det.w-.35)*.3*za,.36,chip),.05,1.);' : `float roughnessFactor=clamp(mix(roughness+(det.w-.5)*.22,.04,pud),.04,1.);`)
      .replace('#include <metalnessmap_fragment>', o.uber ? 'float metalnessFactor=mix(vFx.y,.85,chip);' : 'float metalnessFactor=metalness;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+${o.world ? '(viewMatrix*vec4(dn,0.)).xyz' : 'normalMatrix*dn'}*${bump}*${amt});float up=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);float du=uDA*${f(o.dust ?? 1)}*clamp(smoothstep(.45,1.,up)*(.1+smoothstep(.2,.8,1.05-det.z)*.5)+smoothstep(.95,0.,vWy)*step(-.5,vWy)*.62*(.25+det.z),0.,.82);${o.uber ? 'if(vFx.w>.5)du*=.25;' : ''}diffuseColor.rgb=mix(diffuseColor.rgb,uDC,du);roughnessFactor=mix(roughnessFactor,.95,du);metalnessFactor*=1.-du;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.uber ? 'if(vFx.w>.5)totalEmissiveRadiance+=vColor.rgb*uEm[int(vFx.w+.5)];' : ''}${o.gem ? 'float gv=1.-saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=uGl*(.12+det.w*1.1+gv*gv*1.3+smoothstep(.1,1.2,vOp.y)*.45);' : o.glow ? 'totalEmissiveRadiance+=uGl*det.w*2.4;' : ''}${o.wet ? 'totalEmissiveRadiance+=uRim*pud*(.12+pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.)*.6);' : ''}${o.uber || o.rim ? 'totalEmissiveRadiance+=uRim*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*(.45+.55*up)*(.35+diffuseColor.rgb);' : ''}`);
  };
  m.customProgramCacheKey = () => key; return m;
}
// Paleta del material único de edificios y personajes: color, rugosidad, metal, detalle de chapa (negativo: tela) y clase de luz
export const U = {
  hull: [0xe6dfd5, .5, .05, 1], grey: [0x86828a, .5, .4, 1], dark: [0x2a272c, .55, .45, .8], red: [0xc9411f, .45, .1, .9], blue: [0x2b6cab, .4, .2, .9], metal: [0xb4b3b8, .3, .92, .5], copper: [0xc4743c, .36, .85, .5], gold: [0xd6a243, .3, .9, .4], lime: [0xa9c94a, .5, .1, .8],
  foe: [0x3a3843, .38, .75, 1], foe2: [0x862a1a, .42, .35, .9], wood: [0x6d8290, .5, .4, 1], leaf: [0x4a8f3a, .8, 0, 0], leaf2: [0x86b843, .8, 0, 0], leaf3: [0x2f6a35, .85, 0, 0], fruit: [0xd8402a, .4, 0, 0], soil: [0x3d2419, 1, 0, .2], ore: [0x37303a, .4, .55, .9], rust: [0x8a4a2c, .8, .3, 1],
  suit: [0xefe9e0, .78, 0, -1], suit2: [0x4a464d, .8, .05, -.9], visor: [0xe2a040, .07, 1, 0], teal: [0x3fa7a0, .5, .1, .8], tyre: [0x1d1b1e, .95, 0, .5], pad: [0x8b7468, .9, 0, .9], basalt: [0x25222b, .35, .5, 1],
  skin1: [0xd9a07a, .7, 0, 0], skin2: [0x8a5a3c, .7, 0, 0], skin3: [0xf0c4a2, .7, 0, 0], hair1: [0x2a1a14, .8, 0, 0], hair2: [0x6b3d1e, .8, 0, 0], hair3: [0x17151a, .8, 0, 0], hair4: [0xb8742f, .8, 0, 0],
  win: [0xffbf80, .1, .1, 0, 1], cyan: [0x59d2ff, .3, 0, 0, 2], eye: [0xff3517, .3, 0, 0, 3], glow: [0x4fdcff, .25, 0, 0, 4], violet: [0xb98aff, .25, 0, 0, 4], lamp: [0xfff0d2, .3, 0, 0, 1], amber: [0xffa23a, .3, 0, 0, 2], heal: [0x6dffa8, .3, 0, 0, 4],
};
export const M = {}; // materiales aparte del único
export function initMaterials(r, size) {
  initBake(r, size);
  M.uber = patch(new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1 }), { tex: 'panel', uber: true, scale: .3, bump: .9 });
  M.dish = M.uber.clone(); M.dish.side = THREE.DoubleSide; M.dish.onBeforeCompile = M.uber.onBeforeCompile; M.dish.customProgramCacheKey = () => 'dish'; M.skin = M.uber.clone(); M.skin.onBeforeCompile = M.uber.onBeforeCompile; M.skin.customProgramCacheKey = () => 'skin'; // el mismo material, para lo que lleva huesos
  M.panel = new THREE.MeshStandardMaterial({ map: cells(), roughness: .13, metalness: .55, envMapIntensity: 1.9 });
  M.decal = new THREE.MeshStandardMaterial({ map: decals(), transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.ice = patch(new THREE.MeshStandardMaterial({ color: 0xa8def2, roughness: .06, metalness: .1, emissive: 0x1b5a78, emissiveIntensity: .4, flatShading: true, envMapIntensity: 1.8 }), { tex: 'ice', scale: .62, bump: .5, lo: .5, hi: 1.5, dust: .25, glow: 0x0c2a38, rim: 1 });
  const gem = (color, g) => patch(new THREE.MeshStandardMaterial({ color, roughness: .1, metalness: .1, flatShading: true, envMapIntensity: 1.6 }), { tex: 'ice', scale: 1.1, bump: .3, lo: .5, hi: 1.5, dust: 0, glow: g, gem: 1 }); M.gemA = gem(0x3aa8d8, 0x2fb4ff); M.gemR = gem(0xd8502a, 0xff5a1c); M.gemV = gem(0x8a5ad8, 0xa070ff);
  M.glass = new THREE.MeshStandardMaterial({ color: 0xbfe6ee, roughness: .04, metalness: .2, transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 1.9 });
  M.glass.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),2.5);diffuseColor.a=mix(.07,.55,fr);').replace('#include <opaque_fragment>', 'diffuseColor.a=min(1.,diffuseColor.a+max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.b)*.6);\n#include <opaque_fragment>'); };
  const std = (color, roughness, metalness, o, x) => patch(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...x }), { world: true, ...o }), R = { tex: 'rock', scale: .16, micro: .74, bump: 1.05, lo: .3, hi: 1.42, dust: 1.05, strata: .8 };
  M.rock = std(0xffffff, .9, 0, R, { envMapIntensity: .55 }); M.crag = std(0xa8664a, .9, 0, R, { envMapIntensity: .55 });
  M.oreA = std(0x5d525a, .5, .5, { ...R, scale: .5, micro: 0, strata: 0, dust: .5 }, { envMapIntensity: .9 }); M.oreB = std(0xb86c3a, .55, .4, { ...R, scale: .5, micro: 0, strata: 0, dust: .4 }, { envMapIntensity: .9 });
  M.slab = std(0xa79a92, .75, 0, { tex: 'concrete', scale: .19, micro: .6, bump: .7, lo: .35, hi: 1.25, dust: .55 }, { envMapIntensity: .6 });
  M.cave = std(0x8a5a48, .72, 0, { tex: 'rock', scale: .23, micro: .8, bump: 1.7, lo: .08, hi: 1.75, dust: .05, strata: .6, rim: 1 });
  M.caveF = std(0x6b4a42, .82, 0, { tex: 'cavef', scale: .105, micro: .5, bump: 1.25, lo: .12, hi: 1.75, dust: .1, wet: .8, rim: 1 });
  M.baseW = std(0x8c979e, .42, .45, { tex: 'panel', scale: .2, micro: .9, bump: .85, lo: .3, dust: .4, rim: 1 });
  M.baseF = std(0x747a80, .42, .5, { tex: 'tile', scale: .1667, micro: .5, bump: .9, lo: .22, hi: 1.25, dust: .35 });
  M.roof = std(0x23262c, .6, .4, { tex: 'panel', scale: .13, bump: .8, lo: .3, dust: 0 });
  M.bunkW = std(0x9c917a, .8, .05, { tex: 'concrete', scale: .17, micro: .8, bump: 1, lo: .22, hi: 1.35, dust: .5, rim: 1 });
  M.hexW = std(0x5a566c, .26, .6, { tex: 'hex', scale: .19, bump: .9, lo: .3, hi: 1.35, glow: 0x15607c, dust: 0, rim: 1 });
  M.hexF = std(0x56536a, .2, .55, { tex: 'hex', scale: .13, bump: .6, lo: .3, hi: 1.35, glow: 0x0d4a68, dust: 0 });
  for (const k in M) M[k].userData.ei = M[k].envMapIntensity ?? 0; return M;
}
export function groundMat() { // arena con ondas, gravilla de cerca, manchas de basalto y roca en las pendientes. La arena rellena los huecos de la roca
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .45 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTe: G.terra, uHQ: G.hq, uS: { value: tex('sand') }, uR: { value: tex('rock') }, uG: { value: tex('grit') }, uT: { value: tex('turf') } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN2;uniform sampler2D uS,uR,uG,uT;uniform vec4 uTe;uniform float uHQ;float gn,peb;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=vW.xz;vec3 vn=normalize(vN2);float sl=1.-vn.y,dist=length(vViewPosition),near=1.-smoothstep(14.,52.,dist),mid=1.-smoothstep(40.,170.,dist);
        vec4 a=texture2D(uS,p*.079),c=texture2D(uS,p.yx*.0127+.1),b=vec4(.5,.5,.5,0.),d=b;if(uHQ>.5){b=texture2D(uG,p*.29);d=texture2D(uG,p.yx*.083+.2);}
        vec4 r=texture2D(uR,p*.062);if(sl>.02){vec3 w=abs(vn);w.y*=.6;w=pow(w,vec3(4.));w/=w.x+w.y+w.z;r=r*w.y+texture2D(uR,vec2(p.y,vW.y)*.075)*w.x+texture2D(uR,vec2(p.x,vW.y)*.075)*w.z;}
        float gv=smoothstep(.5,.72,c.z+(d.z-.5)*.2),rk=smoothstep(-.09,.13,(sl-.125)*2.+(r.w-.52)*.75-(a.w-.4)*.18+(c.w-.5)*.16);
        vec3 bs=diffuseColor.rgb,sand=bs*mix(.72,1.26,a.z)*mix(.8,1.2,c.z);sand=mix(sand,sand*vec3(.55,.46,.47),smoothstep(.62,.84,c.z*.55+a.w*.45)*.6);
        sand*=mix(1.,mix(.62,1.38,b.z),near*(.6+.4*gv));peb=b.w*near*(.42+.58*gv);sand=mix(sand,bs*vec3(.66,.54,.52)*mix(.45,1.7,b.z),peb*.8);
        float big=d.w*mid*gv*(1.-rk);sand=mix(sand,bs*vec3(.6,.5,.49)*mix(.4,1.8,d.z),big*.75);
        vec3 rock=bs*vec3(.74,.6,.56)*mix(.24,1.62,r.z)*mix(vec3(1.),mix(vec3(.8,.72,.72),vec3(1.2,1.05,.92),sin(vW.y*2.3+a.z*2.)*.5+.5),.7);
        if(uHQ>.5&&near>.01){vec4 r3=texture2D(uR,(p+vW.y*.7)*.33);rock*=mix(1.,mix(.6,1.4,r3.z),near);r.xy=mix(r.xy,r.xy+(r3.xy-.5)*.7,near);}
        diffuseColor.rgb=mix(sand,rock,rk);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.84);
        gn=0.;vec2 tn=vec2(0.);if(uTe.w+uTe.z>.004){float ds=max(abs(p.x),abs(p.y)),pt=c.z*.55+a.z*.3+b.z*.15,far=smoothstep(34.,150.,ds);diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.68,.64),uTe.z*.8);
        gn=smoothstep(0.,.16,uTe.w*1.5-(1.-pt)*.75-far*.42*(1.-uTe.w)-sl*1.1+.12)*smoothstep(0.,.05,uTe.w)*(1.-smoothstep(.3,.5,sl)*.8);vec4 t=texture2D(uT,p*.42),t2=texture2D(uT,p.yx*.11+.3);tn=(t.xy-.5)*near+(t2.xy-.5)*.5*mid;
        vec3 gr=mix(mix(vec3(.10,.115,.026),vec3(.055,.125,.02),uTe.w),mix(vec3(.30,.27,.07),vec3(.21,.31,.055),uTe.w),clamp(c.z*.9+a.z*.35-.25,0.,1.))*mix(1.,mix(.35,1.6,t.z),near*.85)*mix(.72,1.28,t2.z);diffuseColor.rgb=mix(diffuseColor.rgb,gr,gn*.96);
        float sn=smoothstep(30.,44.,vW.y+(a.z-.5)*16.)*smoothstep(.2,.8,uTe.z)*(1.-smoothstep(.3,.6,sl));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),sn);}
        vec2 nn=mix((a.xy-.5)*1.7*(1.-peb*.6)+(b.xy-.5)*(1.5+gv*.8)*near+(d.xy-.5)*1.3*gv*mid,(r.xy-.5)*3.1,rk)*(1.-gn*.6)+tn*2.2*gn;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.72,max(peb,rk*.6)*(1.-gn));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(nn.x,0.,nn.y,0.)).xyz*mix(.45,.95,1.-smoothstep(40.,190.,dist)));');
  };
  m.customProgramCacheKey = () => 'ground2'; return m;
}
// ---------- Reflejos del cielo para cada momento del día: con montañas, nubes y, bajo tierra, focos en el techo
export function makeEnvs(r) {
  const pm = new THREE.PMREMGenerator(r), u = { t: { value: new THREE.Color() }, h: { value: new THREE.Color() }, g: { value: new THREE.Color() }, s: { value: new THREE.Color() }, d: { value: new THREE.Vector3() }, k: { value: 0 } }, sc = new THREE.Scene();
  const m = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 t,h,g,s,d;uniform float k;varying vec3 p;
    float q(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5);}float n2(vec2 c){vec2 i=floor(c),f=fract(c);f=f*f*(3.-2.*f);return mix(mix(q(i),q(i+vec2(1.,0.)),f.x),mix(q(i+vec2(0.,1.)),q(i+1.),f.x),f.y);}
    void main(){vec3 n=normalize(p);float a=atan(n.z,n.x),rd=.05+.13*n2(vec2(a*2.6+9.,3.))+.05*n2(vec2(a*9.+9.,7.));vec3 c=n.y>0.?mix(h,t,pow(n.y,.5)):mix(h*.6,g,pow(-n.y,.3))*(.7+.6*n2(n.xz/(abs(n.y)+.1)*3.));
    if(k<.5){if(n.y>0.)c=mix(c,h*1.35,smoothstep(.5,.75,n2(n.xz/(n.y+.15)*1.4+4.))*.4*smoothstep(.05,.3,n.y));c=mix(c,mix(g,h,.35),smoothstep(rd+.012,rd-.012,n.y)*step(0.,n.y)*.85);float z=max(dot(n,normalize(d)),0.);c+=s*(pow(z,220.)*9.+pow(z,8.)*.4);}
    else if(n.y>.05){vec2 w=n.xz/n.y;vec2 f=abs(fract(w*.42)-.5);c+=s*smoothstep(.17,.11,f.x)*smoothstep(.34,.28,f.y)*5.*smoothstep(4.5,1.,length(w));}gl_FragColor=vec4(c,1.);}` })); sc.add(m);
  const mk = (t, h, g, s, d, k = 0) => { u.t.value.set(t); u.h.value.set(h); u.g.value.set(g); u.s.value.set(s); u.d.value.set(...d); u.k.value = k; return pm.fromScene(sc, .008).texture; };
  const e = { dayb: mk(0x3f78bc, 0xcbe0ee, 0x55663a, 0xfff6e6, [.4, .8, .45]), day: mk(0x9a6a56, 0xf2c8a2, 0x9c4f30, 0xfff0d8, [.4, .8, .45]), dusk: mk(0x3b3658, 0xb98a88, 0x5a2c24, 0xa8d4ff, [-.8, .25, .45]), night: mk(0x0b1026, 0x27243c, 0x140c12, 0x6f86c8, [-.4, .8, -.45]), cave: mk(0x232a35, 0x59626e, 0x1a1618, 0xffe6c4, [.2, .9, .3], 1) }; pm.dispose(); return e;
}
// Copia de un material que se abre alrededor del personaje cuando lo tapa. Solo se pone en lo que estorba: descartar píxeles en todo saldría caro en el móvil
const HOLED = new Map();
export const holed = m => {
  if (HOLED.has(m)) return HOLED.get(m); let h = null; if (m.isMeshStandardMaterial) {
    h = m.clone(); const f = m.onBeforeCompile, k = m.customProgramCacheKey(); h.customProgramCacheKey = () => k + 'H'; h.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.uHole = G.hole; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uHole;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{float hd=length(uHole.xyz),hr=length(normalize(-vViewPosition)-uHole.xyz/hd)*hd;if(vViewPosition.z<-uHole.z-.3&&smoothstep(1.35,2.7,hr)+1.-uHole.w<fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*.98+.01)discard;}'); };
  } HOLED.set(m, h); return h;
};
