// Posprocesado ligero: resplandor en cascada, tono cinematográfico, viñeta y grano.
import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const mk = (fs, u, o = {}) => { const q = {}; for (const k in u) q[k] = { value: u[k] }; return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: q, depthTest: false, depthWrite: false, toneMapped: false, ...o }); };
const LV = 5;
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    this.down = mk('uniform sampler2D t;uniform vec2 p;uniform float k;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*4.+texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v-vec2(p.x,-p.y)).rgb;c/=8.;if(k>0.){c=min(max(c,vec3(0.)),vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*2.4,l);}gl_FragColor=vec4(c,1.);}', { t: null, p: new THREE.Vector2(), k: 0 });
    this.up = mk('uniform sampler2D t;uniform vec2 p;uniform float k;varying vec2 v;void main(){vec3 c=texture2D(t,v+vec2(-p.x*2.,0.)).rgb+texture2D(t,v+vec2(p.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,p.y*2.)).rgb+texture2D(t,v-vec2(0.,p.y*2.)).rgb+(texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v-vec2(p.x,-p.y)).rgb)*2.;gl_FragColor=vec4(c/12.*k,1.);}', { t: null, p: new THREE.Vector2(), k: 1 }, { blending: THREE.AdditiveBlending, transparent: true });
    this.fin = mk(`uniform sampler2D t,b;uniform float bl,ex,tm,al,vg;varying vec2 v;
      vec3 aces(vec3 c){const mat3 I=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=I*c;vec3 a=c*(c+.0245786)-.000090537,d=c*(.983729*c+.4329510)+.238081;return clamp(O*(a/d),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec4 s=texture2D(t,v);vec3 c=max(s.rgb,vec3(0.));if(bl>0.)c+=texture2D(b,v).rgb*bl;c=aces(c*ex/.6);
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);c+=(vec3(-.008,.004,.018)*(1.-smoothstep(0.,.35,l))+vec3(.012,.004,-.012)*smoothstep(.45,1.,l));c=mix(c,c*c*(3.-2.*c),.22);
      vec2 q=v-.5;c*=1.-vg*smoothstep(.18,.85,dot(q,q)*1.9);gl_FragColor=vec4(max(c,vec3(0.)),mix(1.,s.a,al));\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(h(v*913.+tm)-.5)*.018*step(.01,vg);}`, { t: null, b: null, bl: 0, ex: 1, tm: 0, al: 0, vg: .5 });
  }
  size(w, h, ms) { this.free(); const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: ms }); this.L = []; for (let i = 0; i < LV; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.L.push(new THREE.WebGLRenderTarget(w, h, o)); } }
  free() { this.rt?.dispose(); this.L?.forEach(t => t.dispose()); this.rt = this.L = null; }
  pass(m, to, clear = true) { const r = this.r, a = r.autoClear; r.autoClear = clear; this.q.material = m; r.setRenderTarget(to); r.render(this.sc, this.cam); r.autoClear = a; }
  render(scene, cam, o) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); let src = this.rt; const D = this.down.uniforms, Y = this.up.uniforms;
    this.L.forEach((t, i) => { D.t.value = src.texture; D.p.value.set(1 / src.width, 1 / src.height); D.k.value = i ? 0 : 1.05; this.pass(this.down, t); src = t; });
    for (let i = LV - 1; i > 0; i--) { const a = this.L[i], b = this.L[i - 1]; Y.t.value = a.texture; Y.p.value.set(.5 / a.width, .5 / a.height); Y.k.value = .85; this.pass(this.up, b, false); }
    this.compose(this.rt, null, { ...o, bloom: this.L[0] });
  }
  compose(src, to, o) { const F = this.fin.uniforms; F.t.value = src.texture; F.b.value = o.bloom?.texture ?? null; F.bl.value = o.bloom ? o.bl ?? .5 : 0; F.ex.value = o.ex; F.tm.value = (o.t ?? 0) % 7; F.al.value = o.alpha ? 1 : 0; F.vg.value = o.vg ?? .5; this.pass(this.fin, to); this.r.setRenderTarget(null); }
}
