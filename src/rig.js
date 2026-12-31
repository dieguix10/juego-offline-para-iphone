// Esqueletos: cada personaje o robot se dibuja como una sola malla con huesos, y aquí se decide cómo se mueve la gente.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from './materials.js';
const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = new THREE.Vector3(0, 1, 0), I4 = new THREE.Matrix4();
export function skin(g) { // junta las piezas con nombre (y las que cuelgan de ellas) en una malla: una llamada de dibujo en vez de diez
  g.updateMatrixWorld(true); const root = new THREE.Object3D(), bones = [root], geos = [], gone = [];
  const walk = (o, b) => { for (const c of o.children) if (c.isMesh) { if (c.material !== M.uber) continue; const q = c.geometry.clone().applyMatrix4(c.matrixWorld), n = q.attributes.position.count, i = new Uint8Array(n * 4), w = new Uint8Array(n * 4); for (let k = 0; k < n; k++) { i[k * 4] = b; w[k * 4] = 255; } q.setAttribute('skinIndex', new THREE.BufferAttribute(i, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); geos.push(q); gone.push(c); } else if (c.name) { bones.push(c); walk(c, bones.length - 1); } else walk(c, b); };
  walk(g, 0); gone.forEach(c => c.parent.remove(c)); if (!geos.length) return g; const inv = bones.map(b => b === root ? I4.clone() : b.matrixWorld.clone().invert());
  const m = new THREE.SkinnedMesh(mergeGeometries(geos), M.skin); geos.forEach(q => q.dispose()); m.castShadow = m.receiveShadow = true; g.add(root, m); m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere.clone(); m.boundingSphere.radius *= 1.5;
  const L = []; g.traverse(o => L.push(o)); g.sk = { m: L.indexOf(m), b: bones.map(b => L.indexOf(b)), inv }; return rebone(g, g);
}
export function rebone(copy, tpl) { // cada copia necesita sus propios huesos
  const S = tpl.sk; if (!S) return copy; const L = []; copy.traverse(o => L.push(o)); L[S.m].bind(new THREE.Skeleton(S.b.map(i => L[i]), S.inv), I4); return copy;
}
export const unbone = o => o.traverse(m => m.skeleton?.dispose());

// ---------- Personas
const L1 = .165, L2 = .18, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), GRIP = [new THREE.Vector3(0, -.08, -.07), new THREE.Vector3(0, -.005, .08)];
function reach(arm, el, p, s) { // hombro y codo para que la mano llegue a un punto (en el espacio del tronco)
  A.copy(p).sub(arm.position); const d = clamp(A.length(), .06, L1 + L2 - .004); A.normalize(); const t = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)); el.rotation.set(-t, 0, 0);
  B.set(s * .75, -.8, -.35); B.addScaledVector(A, -B.dot(A)).normalize(); C.crossVectors(A, B); m1.makeBasis(A, B, C); const hy = -(L1 + L2 * Math.cos(t)), hz = L2 * Math.sin(t), l = Math.hypot(hy, hz); A.set(0, hy / l, hz / l); B.set(0, -hz / l, hy / l); if (B.z > 0) B.negate(); C.crossVectors(A, B); m2.makeBasis(A, B, C).transpose(); arm.quaternion.setFromRotationMatrix(m1.multiply(m2));
}
const joints = o => { const q = n => o.getObjectByName(n), J = { hips: q('hips'), body: q('body'), head: q('head'), leg: [q('leg-1'), q('leg1')], kn: [q('kn-1'), q('kn1')], arm: [q('arm-1'), q('arm1')], el: [q('el-1'), q('el1')], gun: null, box: null }; J.hy = J.hips.position.y; J.by = J.body.position.y; return J; };
export function hold(o, k, g) { const J = o.J ??= joints(o); if (J[k]) J.body.remove(J[k]); J[k] = g; if (g) J.body.add(g); return g; } // k: gun, box o tool
const q4 = new THREE.Quaternion(), arms = [new THREE.Quaternion(), new THREE.Quaternion()];
/* q: T tiempo, sp velocidad, dir hacia dónde anda respecto a donde mira, aim apunta, gun lleva arma, act (weld, mine, carry, talk, wave, sit, sleep), kick retroceso, hurt golpe, dash impulso, turn giro, swim en el agua */
export function pose(o, q, dt) {
  const J = o.J ??= joints(o), S = o.S ??= { ph: Math.random() * 6, seed: Math.random() * 9, run: 0, fast: 0, hy: 0, tw: 0, aim: 0, act: 0, lean: 0, roll: 0, dash: 0, low: 0, sit: 0 }, e = k => 1 - Math.exp(-dt * k), T = q.T + S.seed, sp = q.sp || 0, act = q.act;
  let dir = Math.atan2(Math.sin(q.dir || 0), Math.cos(q.dir || 0)), fw = 1; if (Math.abs(dir) > 1.85) { dir -= Math.sign(dir) * PI; fw = -1; }
  S.run = lerp(S.run, Math.min(1, sp / 1.4), e(12)); S.fast = lerp(S.fast, clamp((sp - 2) / 3.6, 0, 1), e(8)); S.hy = lerp(S.hy, sp > .5 ? clamp(dir, -1.25, 1.25) : 0, e(11)); S.aim = lerp(S.aim, q.aim ? 1 : 0, e(q.aim ? 22 : 7)); S.act = lerp(S.act, act ? 1 : 0, e(9)); S.dash = lerp(S.dash, q.dash ? 1 : 0, e(q.dash ? 26 : 10)); S.roll = lerp(S.roll, clamp(q.turn || 0, -1, 1), e(7)); S.sit = lerp(S.sit, act === 'sit' ? 1 : 0, e(7)); if (act) S.k = act;
  const run = S.run * (1 - S.dash * .7), fast = S.fast, idle = 1 - run; S.ph += dt * fw * Math.min(sp, 8) * lerp(4.4, 2.15, fast); const s1 = Math.sin(S.ph), c1 = Math.cos(S.ph), amp = run * lerp(.5, .92, fast), br = Math.sin(T * 1.7);
  // piernas: la rodilla se dobla cuando la pierna viene hacia delante y se estira al pisar
  for (const i of [0, 1]) { const sn = i ? -s1 : s1, cs = (i ? -c1 : c1) * fw, side = i ? 1 : -1; let th = -sn * amp - run * .14 * fw - S.act * (S.k === 'mine' ? .22 : 0), kn = run * (.2 + Math.max(0, cs) * lerp(.75, 1.5, fast)) + idle * .05 + S.act * (S.k === 'mine' ? .5 : 0), sz = side * (.035 + S.aim * idle * .09); if (S.aim > .01) th += idle * S.aim * side * .22; th = lerp(th, i ? .75 : .35, S.dash); kn = lerp(kn, i ? .7 : 1.05, S.dash); th = lerp(th, -1.5, S.sit); kn = lerp(kn, 1.45, S.sit); if (q.swim) { th = Math.sin(T * 4 + i * PI) * .4; kn = .35; } J.leg[i].rotation.set(th, 0, sz); J.kn[i].rotation.x = kn; }
  const bob = run * Math.abs(c1) * lerp(.025, .07, fast) - S.aim * idle * .012 - S.act * (S.k === 'mine' ? .05 : 0) - S.sit * .2; J.hips.position.y = J.hy + bob; J.hips.rotation.set(run * .06, S.hy - s1 * .16 * run * fw, s1 * .05 * run);
  // tronco: se inclina al correr y al girar, respira al parar y lleva el hombro al frente cuando apunta
  const work = S.k === 'mine' ? .42 : S.k === 'weld' ? .2 : S.k === 'carry' ? -.06 : S.k === 'talk' ? .02 : 0; S.lean = lerp(S.lean, fw * run * lerp(.05, .2, fast) * (1 - S.aim * .4) + S.act * work + S.dash * .62 + S.sit * .12, e(10)); S.tw = lerp(S.tw, q.gun && !act ? (q.aim ? -.42 : -.12) : 0, e(12)); const kick = q.kick || 0, hurt = q.hurt || 0;
  J.body.position.y = J.by + bob * .9 + br * .005 * idle; J.body.rotation.set(S.lean - kick * .07 - hurt * .3, S.tw + s1 * .12 * run * (1 - S.aim * .7) + S.hy * .18 * (1 - S.aim), S.roll * -.16 * run - s1 * .03 * run + hurt * .12 + Math.sin(T * .6) * .012 * idle);
  J.head.rotation.set(-S.lean * .75 + (S.act && work > .1 ? .25 * S.act : 0) + Math.sin(T * .37) * .05 * idle, -S.tw * .85 + (Math.sin(T * .43) * .32 + Math.sin(T * .91) * .14) * idle * (1 - S.aim) * (q.look === undefined ? 1 : 0) + clamp(q.look || 0, -1, 1), 0);
  // brazos: columpio al andar, dos manos en el arma o en la caja, y gestos
  const sw = (i, k = .75) => (i ? s1 : -s1) * fw * run * k; for (const i of [0, 1]) { const side = i ? 1 : -1; J.arm[i].rotation.set(sw(i) * lerp(.6, 1.05, fast) + .04 - run * .1, 0, side * (.13 + br * .015 + run * .05)); J.el[i].rotation.set(-(.22 + run * lerp(.4, 1.2, fast) + br * .03), 0, 0); }
  const G = J.gun, gv = G && q.gun && !(act && S.act > .4); if (G) G.visible = !!gv;
  if (gv) { const a = S.aim, y = -J.body.rotation.y; P.set(lerp(-.035, -.05, a), lerp(.05, .2, a) + kick * .012 + br * .004, lerp(.17, .2, a) - kick * .05).applyAxisAngle(UP, y * a); G.position.copy(P); G.rotation.set(lerp(.5, -S.lean * .9, a) - kick * .16, lerp(.85, y, a), lerp(-.25, 0, a), 'YXZ'); q4.setFromEuler(G.rotation); for (const i of [0, 1]) reach(J.arm[i], J.el[i], P.copy(GRIP[i]).applyQuaternion(q4).add(G.position), i ? 1 : -1); }
  if (S.act > .02) {
    for (const i of [0, 1]) arms[i].copy(J.arm[i].quaternion); const E = [J.el[0].rotation.x, J.el[1].rotation.x], k = S.k, U = J.tool; if (U) U.visible = (k === 'mine' || k === 'weld') && S.act > .4;
    if (k === 'carry') { for (const i of [0, 1]) reach(J.arm[i], J.el[i], P.set(i ? .15 : -.15, .03 + bob * .5, .2), i ? 1 : -1); }
    else if (k === 'mine' || k === 'weld') { const v = Math.sin(T * 46) * .006 + Math.sin(T * 3.1) * .012, w = k === 'weld'; P.set(-.05 + Math.sin(T * 1.3) * (w ? .05 : .02), (w ? .14 : .02) + v, .25); if (U) { U.position.copy(P); U.rotation.set(w ? .25 : .75, .1, 0); } reach(J.arm[0], J.el[0], P, -1); reach(J.arm[1], J.el[1], P.set(.01, P.y + .03, .2), 1); }
    else if (k === 'talk') { const a = Math.sin(T * 2.3), b = Math.sin(T * 1.7 + 1); J.arm[0].rotation.set(-.5 - a * .28, 0, -.2 - Math.max(0, b) * .25); J.el[0].rotation.x = -1.15 - a * .35; J.arm[1].rotation.set(-.3 - b * .3, 0, .22); J.el[1].rotation.x = -.95 - b * .4; }
    else if (k === 'wave') { J.arm[0].rotation.set(-.25, 0, -2.5 + Math.sin(T * 9) * .22); J.el[0].rotation.x = -.35; }
    else if (k === 'sit') { for (const i of [0, 1]) reach(J.arm[i], J.el[i], P.set(i ? .13 : -.13, -.1, .19), i ? 1 : -1); }
    if (S.act < .98) for (const i of [0, 1]) { J.arm[i].quaternion.slerpQuaternions(arms[i], C2.copy(J.arm[i].quaternion), S.act); J.el[i].rotation.x = lerp(E[i], J.el[i].rotation.x, S.act); }
  } else if (J.tool) J.tool.visible = false;
  if (J.box) J.box.visible = act === 'carry'; return S;
}
const C2 = new THREE.Quaternion();
