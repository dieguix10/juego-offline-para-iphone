// Fotos de estudio de los edificios (para las tarjetas) y retratos de la gente. Lo usa tools/retratos.mjs
import * as THREE from 'three';
import { TYPES, JOBS } from '../src/data.js';
import { G } from '../src/materials.js';
import { BUILD, cached, personModel } from '../src/models.js';
export function portraits(view, S = 208, only) {
  const r = view.r, post = view.post, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 60), hdr = view.hdr, mk = o => new THREE.WebGLRenderTarget(S, S, o);
  const a = hdr && mk({ type: THREE.HalfFloatType, samples: 4 }), b = mk({ colorSpace: THREE.SRGBColorSpace, samples: hdr ? 0 : 4 }), buf = new Uint8Array(S * S * 4), cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = S;
  // mismas luces que el mundo, para no compilar los materiales dos veces
  const sun = new THREE.DirectionalLight(0xfff0dc, 3), hemi = new THREE.HemisphereLight(0xcfe4f4, 0xa0583c, .45), rim = new THREE.SpotLight(0x8fd0ff, 90, 0, .9, 1, 1.2), fill = new THREE.PointLight(0xffb080, 14, 0, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 40 }); sc.add(sun, sun.target, hemi, rim, rim.target, fill); let np = 0; view.scene.traverse(o => { np += o.isPointLight && o.visible ? 1 : 0; }); for (let i = 1; i < np; i++) sc.add(new THREE.PointLight(0, 0)); sc.fog = new THREE.Fog(0, 900, 1000);
  view.envK = null; view.env(0, 'day', .6); const em = G.em.value.slice(), da = G.dustA.value; G.dustA.value = 0; G.em.value = [0, 1.1, 1.6, 2.4, 2]; r.setClearColor(0, 0);
  const shoot = o => { sc.add(o); r.setRenderTarget(hdr ? a : b); r.clear(); r.shadowMap.needsUpdate = true; r.render(sc, cam); if (hdr) post.compose(a, b, { ex: .98, alpha: 1, vg: 0 }); r.readRenderTargetPixels(b, 0, 0, S, S, buf); const d = x.createImageData(S, S); for (let j = 0; j < S; j++) d.data.set(buf.subarray((S - 1 - j) * S * 4, (S - j) * S * 4), j * S * 4); for (let i = 0; i < d.data.length; i += 4) { const q = d.data[i + 3]; if (q && q < 255) for (let k = 0; k < 3; k++) d.data[i + k] = Math.min(255, d.data[i + k] * 255 / q); } x.putImageData(d, 0, 0); sc.remove(o); return cv.toDataURL('image/webp', .86); };
  const lit = (m, z) => { sun.position.set(m.x + 4, m.y + 7, m.z + 6); sun.target.position.copy(m); rim.position.set(m.x - z, m.y + z * .7, m.z - z); rim.target.position.copy(m); fill.position.set(m.x - z * .7, m.y, m.z + z); };
  const thumbs = {}, faces = {}, V = () => new THREE.Vector3();
  for (const k in TYPES) { if (only) break; const o = cached('b' + k, BUILD[k]), q = new THREE.Box3().setFromObject(o), z = q.getSize(V()).length(), m = q.getCenter(V()); lit(m, z); cam.fov = 26; cam.updateProjectionMatrix(); cam.position.set(m.x + z * 1.05, m.y + z * .8, m.z + z * 1.6); cam.lookAt(m); thumbs[k] = shoot(o); }
  for (const k of only ?? ['hero', ...Object.keys(JOBS)]) { const o = personModel(k), m = new THREE.Vector3(0, .95, 0); lit(m, 1.6); cam.position.set(.42, 1.12, 1.12); cam.lookAt(0, 1, 0); o.rotation.y = .12; o.getObjectByName('arm-1').rotation.set(0, 0, -.12); o.getObjectByName('arm1').rotation.set(0, 0, .12); faces[k] = shoot(o); o.rotation.y = 0; }
  r.setRenderTarget(null); if (hdr) a.dispose(); b.dispose(); sun.shadow.map?.dispose(); G.em.value = em; G.dustA.value = da; view.envK = null; return { thumbs, faces };
}
