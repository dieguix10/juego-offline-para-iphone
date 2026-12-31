// Texturas hechas con fotos (src/tex, preparadas con tools/texturas.py). Aquí se cargan y la tarjeta gráfica las coloca:
// relieve en rojo y verde, tono en azul y un dato más (huecos, desgaste, humedad...) en la transparencia. Las de color van aparte.
import * as THREE from 'three';
const N = { panel: 1, tile: 1, hex: 1, concrete: 1, dune: 1, sand: 1, rock: 1, turf: 1, cloth: .5, ice: .5, water: .5, puff: .5 }, C = ['rock', 'turf'];
const pic = {}, made = new Map(), cols = new Map(); let R, S = 1024, SC, QD, CAM, MT;
export async function loadTex(on) { // descarga y descodifica todo antes de empezar
  const L = [...Object.keys(N).map(k => k + '_n'), ...C.map(k => k + '_c')]; let n = 0;
  await Promise.all(L.map(async k => { for (let i = 0; ; i++) try { const im = new Image(); im.decoding = 'async'; im.src = (window.TEX?.[k] ?? `tex/${k}.jpg`) + (i && !window.TEX ? '?' + i : ''); await im.decode(); pic[k] = im; break; } catch (e) { if (i > 2) throw e; await new Promise(r => setTimeout(r, 400 * (i + 1))); } on?.(++n / L.length); }));
}
export function initBake(r, size) { R = r; S = size; for (const k in N) tex(k); for (const k of C) col(k); }
const src = k => { const t = new THREE.Texture(pic[k]); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
const opt = { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping };
function draw(k, rt, full) { // full: la imagen entera es color. Si no, el dato extra está debajo, a media altura
  if (!SC) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); SC = new THREE.Scene(); CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    MT = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, q: { value: 1 }, n: { value: 1 }, full: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D t;uniform int q,n,full;
      void main(){ivec2 p=ivec2(gl_FragCoord.xy)*q;int e=full>0?0:n/2;vec4 s=vec4(0.);for(int j=0;j<q;j++)for(int i=0;i<q;i++){ivec2 o=p+ivec2(i,j);s.rgb+=texelFetch(t,ivec2(o.x,o.y+e),0).rgb;if(full<1)s.a+=texelFetch(t,ivec2(o.x,o.y/2),0).g;}gl_FragColor=s/float(q*q);if(full>0)gl_FragColor.a=1.;}` });
    QD = new THREE.Mesh(g, MT); QD.frustumCulled = false; SC.add(QD);
  }
  const t = src(k), u = MT.uniforms, w = pic[k].naturalWidth, old = R.getRenderTarget(); u.t.value = t; u.n.value = w; u.q.value = Math.max(1, Math.round(w / rt.width)); u.full.value = full ? 1 : 0; R.setRenderTarget(rt); R.render(SC, CAM); R.setRenderTarget(old); t.dispose();
}
const get = (m, k, n, full) => { if (!m.has(k)) { const rt = new THREE.WebGLRenderTarget(n, n, { ...opt, anisotropy: S > 512 ? 4 : 2 }); m.set(k, rt); draw(k + (full ? '_c' : '_n'), rt, full); } return m.get(k).texture; };
export const tex = k => get(made, k, S * N[k], false), col = k => get(cols, k, S, true);
export const rebake = () => { for (const [k, rt] of made) draw(k + '_n', rt, false); for (const [k, rt] of cols) draw(k + '_c', rt, true); }; // si el móvil suelta la memoria gráfica, se vuelven a colocar
