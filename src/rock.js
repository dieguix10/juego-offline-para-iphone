// Rocas, estalagmitas y cristales hechos por código.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise } from './terrain.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V = new THREE.Vector3();
const ICOS = {}, ico = det => ICOS[det] ??= (() => { const g = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return mergeVertices(g, 1e-4); })();
const uv0 = g => { g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
// Roca: una bola cortada por planos al azar, con las aristas gastadas, grietas y bultos
export const rockGeo = (seed, det = 6, amp = .34) => {
  let s = Math.floor(seed * 7919 + 13) % 2147483647 || 1; const R = () => (s = s * 48271 % 2147483647) / 2147483647, g = ico(det).clone(), p = g.attributes.position, P = []; for (let i = 0; i < 6; i++) R(); for (let i = 0; i < 12; i++) { const a = R() * 6.283, y = R() * 2 - 1, q = Math.sqrt(1 - y * y); P.push([q * Math.cos(a), y, q * Math.sin(a), .54 + R() * .36]); }
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); let k = 1.05; for (const [a, b, c, d] of P) { const o = V.x * a + V.y * b + V.z * c; if (o > .05) { const e = d / o, h = clamp(.5 + (k - e) / .09, 0, 1); k = lerp(k, e, h) - .045 * h * (1 - h); } } const x = V.x * 1.9 + seed * 9 + 20, y = V.y * 1.9 + 20, z = V.z * 1.9 + 40, n = noise(x + y * .8, z + y * .6) - .5, m = 1 - Math.abs(2 * noise(x * 2.3 - y, z * 2.1 + y * 2.2) - 1), f = noise(x * 5.1 + y * 2, z * 4.7 - y * 4) - .5; k *= 1 + amp * (n * .85 + (m - .6) * .26 + f * .18); V.multiplyScalar(k); if (V.y < -.45) V.y = -.45 + (V.y + .45) * .15; p.setXYZ(i, V.x, V.y, V.z); } g.computeVertexNormals(); return uv0(g);
};
export const spike = (seed, r = .3, h = 1.7) => { const g = new THREE.ConeGeometry(r, h, 11, 9, true).translate(0, h / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (noise(Math.cos(a) * 1.6 + seed * 7 + 9, y * 6 + 9 + Math.sin(a)) - .5) * .7 + Math.sin(y * 26) * .07 + (1 - y) ** 6 * .9; p.setXYZ(i, p.getX(i) * k + Math.sin(y * 3 + seed) * .06, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); return g; };
export const gemGeo = (r, h) => new THREE.LatheGeometry([[r * .72, 0], [r, h * .22], [r * .86, h * .74], [0, h]].map(p => new THREE.Vector2(...p)), 6);
