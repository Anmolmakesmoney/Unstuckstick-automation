// Airfield, countryside seen from the air, cloud layers, storm and sky. The jet stays near x = 0; the world slides past by "dist".
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pbr } from './materials.js';
import { mesh } from './engine.js';
import { box, Cards, leafTex } from './set.js';
let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
// exact hash: same picture on every graphics card
export const HASH = 'float pm(float x){return mod((34.*x+1.)*x,289.);}float hh(vec2 p){p=mod(floor(p+.5),289.);return pm(mod(pm(p.x)+p.y,289.))/289.;}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn(p);p=p*2.03+7.;a*=.5;}return r;}';
export const SEA = 90;
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { time: { value: 0 }, gloom: { value: 0 }, high: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform float time,gloom,high,flash;${HASH}
    void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 hz=mix(vec3(.62,.8,1.04),vec3(.5,.7,1.02),high),mid=mix(vec3(.27,.52,.98),vec3(.2,.44,.9),high),top=mix(vec3(.1,.27,.62),vec3(.045,.15,.44),high);
      vec3 c=mix(hz,mid,smoothstep(0.,mix(.17,.13,high),y));c=mix(c,top,smoothstep(.14,.8,y));
      vec2 p=d.xz/(y+.2)*1.1+time*.01;float k=fb(p),e=fb(p+vec2(.14,-.12)),cl=smoothstep(.5,.78,k)*(1.-high*.75);vec3 lit=mix(vec3(1.25,1.2,1.12),vec3(.62,.68,.8),smoothstep(-.05,.12,e-k+.02));c=mix(c,lit,cl*.8*smoothstep(.03,.16,y));
      vec3 sd=normalize(vec3(.62,.52,.41));float s=max(dot(d,sd),0.);c+=vec3(1.3,1.1,.8)*(pow(s,600.)*3.+pow(s,24.)*.18)*(1.-gloom);
      vec3 g=mix(vec3(.13,.15,.19),vec3(.055,.065,.09),smoothstep(0.,.6,y))*(.6+k*.9)*(1.+flash*5.);c=mix(c,g,gloom);gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; s.userData.u = m.uniforms; return s;
}
export function puffTex() {   // 2 x 2 puffs: r = how much light, a = density
  const N = 256, S = N * 2, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S);
  for (let q = 0; q < 4; q++) {
    const B = []; for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .56; B.push([Math.cos(a) * r, Math.sin(a) * r * .62 - .08 + rnd() * .1, rr(.1, .33) * (1 - r * .55)]); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x / N * 2 - 1, Y = 1 - y / N * 2; let z = -1, L = 0, d = 0;
      for (const [bx, by, r] of B) { const dx = X - bx, dy = Y - by, R = r * 1.12, k = 1 - (dx * dx + dy * dy) / (R * R); if (k <= 0) continue; d = 1 - (1 - d) * (1 - Math.min(1, k * 1.15) * .72); const h = Math.sqrt(k) * r + (r * .25), w = 1; if (h > z) { z = h; } const nl = (dx * .45 + dy * .8) / R + Math.sqrt(k) * .35; L += (nl * .5 + .5) * k * w * h * h * 40; }
      let W = 0; for (const [bx, by, r] of B) { const dx = X - bx, dy = Y - by, R = r * 1.12, k = 1 - (dx * dx + dy * dy) / (R * R); if (k > 0) W += k * (Math.sqrt(k) * r + r * .25) ** 2 * 40; }
      const e = Math.max(0, 1 - Math.hypot(X, Y) ** 4), i = ((Math.floor(q / 2) * N + y) * S + (q % 2) * N + x) * 4, sh = W ? L / W : .5; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * Math.min(1, Math.max(0, sh * .85 + Y * .28 + .1)); im.data[i + 3] = 255 * Math.min(1, d * d * (3 - 2 * d)) * e;
    }
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; return t;
}
// one instanced, depth-sorted cloud field; list = [x, y, z, size, variant, squash], wraps every P metres in x
export class Puffs {
  constructor(list, P, tex) {
    this.L = list; this.P = P; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; g.instanceCount = list.length;
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2); g.setAttribute('ofs', this.a); g.setAttribute('va', this.b);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, lit: { value: new THREE.Color(1.5, 1.42, 1.3) }, sh: { value: new THREE.Color(.5, .6, .78) }, fogC: { value: new THREE.Color() }, near: { value: 40 }, far: { value: 400 }, op: { value: 1 } },
      vertexShader: 'attribute vec4 ofs;attribute vec2 va;varying vec2 u;varying float d;varying float nf;void main(){vec4 p=viewMatrix*vec4(ofs.xyz,1.);d=length(p.xyz);nf=smoothstep(ofs.w*.35,ofs.w*1.1,-p.z);p.xy+=position.xy*ofs.w*vec2(1.,va.y);float k=va.x;u=(uv+vec2(mod(k,2.),floor(k/2.)))*.5;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform sampler2D t;uniform vec3 lit,sh,fogC;uniform float near,far,op;varying vec2 u;varying float d,nf;void main(){vec4 c=texture2D(t,u);if(c.a<.01)discard;vec3 k=mix(sh,lit,smoothstep(.2,.85,c.r));k=mix(k,fogC,smoothstep(near,far,d)*.9);gl_FragColor=vec4(k,c.a*nf*op);}' });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5; this.idx = list.map((_, i) => i); this.D = new Float32Array(list.length); this.X = new Float32Array(list.length);
  }
  update(dist, cam) {
    const { L, P } = this; for (let i = 0; i < L.length; i++) { let x = (L[i][0] - dist) % P; if (x < 0) x += P; x -= P / 2; this.X[i] = x; const dx = x - cam.x, dy = L[i][1] - cam.y, dz = L[i][2] - cam.z; this.D[i] = dx * dx + dy * dy + dz * dz; }
    this.idx.sort((a, b) => this.D[b] - this.D[a] || a - b); this.idx.forEach((i, k) => { this.a.setXYZW(k, this.X[i], L[i][1], L[i][2], L[i][3]); this.b.setXY(k, L[i][4], L[i][5]); }); this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
export const merge = g => { g.updateMatrixWorld(true); const by = new Map(); g.traverse(m => { if (!m.isMesh) return; let q = m.geometry.clone(); if (q.index) q = q.toNonIndexed(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); q.clearGroups(); q.applyMatrix4(m.matrixWorld); by.has(m.material) ? by.get(m.material).push(q) : by.set(m.material, [q]); }); const o = new THREE.Group(); for (const [mat, l] of by) o.add(mesh(mergeGeometries(l), mat)); return o; };
export function makeWorld(scene) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), U = { dist: { value: 0 } }, col = new THREE.Color();
  // ---- the ground: runway up close, fields, woods and roads from above
  const gm = new THREE.MeshStandardMaterial({ roughness: .95 });
  gm.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 wP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `uniform float dist;varying vec3 wP;${HASH}
    vec3 land(vec2 p,float px){vec2 q=mat2(.94,.34,-.34,.94)*p+vec2(vn(p*.013)*14.,vn(p*.011+9.)*14.);vec2 c=vec2(q.x/46.,q.y/30.);c.x+=.5*mod(floor(c.y),2.);vec2 i=floor(c),f=fract(c);float h=hh(i+3.),k=hh(i+41.);
      vec3 a=h<.3?vec3(.2,.3,.075):h<.52?vec3(.3,.36,.1):h<.72?vec3(.52,.42,.17):h<.86?vec3(.3,.2,.11):vec3(.14,.24,.07);
      float st=sin((k>.5?q.x:q.y)*3.4)*.5+.5;a*=1.-.16*st*smoothstep(1.2,.2,px*2.);a*=.8+.4*vn(p*.35)*smoothstep(3.,.3,px)+.2*vn(p*.06);
      vec2 e=min(f,1.-f)*vec2(46.,30.);float hd=min(e.x,e.y)+vn(p*.8)*.9;a=mix(vec3(.05,.095,.03),a,smoothstep(1.,1.8,hd));
      float w=smoothstep(.56,.6,fb(p*.012+20.));vec3 wd=mix(vec3(.035,.075,.022),vec3(.13,.19,.055),vn(p*.55)*vn(p*.21+4.)*1.6);a=mix(a,wd,w);
      float rd=abs(p.y+38.+sin(p.x*.012)*22.);a=mix(a,vec3(.33,.31,.28),1.-smoothstep(1.4,1.8+px,rd));return a;}\n` + s.fragmentShader.replace('#include <map_fragment>', `vec2 p=vec2(wP.x+dist,wP.z);float px=length(fwidth(p));vec3 g=land(p,px);
      float air=(1.-smoothstep(16.,22.,abs(p.y+vn(p*.1)*4.)))*(1.-smoothstep(300.,330.,p.x));float n1=vn(p*9.),n2=vn(p*2.1),n3=vn(p*31.);vec3 gr=mix(vec3(.17,.25,.06),vec3(.36,.36,.13),n2*.65)*(.62+.35*n1+.35*n3*smoothstep(.12,.02,px));g=mix(g,gr,air);
      float on=1.-smoothstep(300.,300.5,p.x);float as=(1.-smoothstep(3.5,3.5+.12*n1+px,abs(p.y)))*on;vec3 ac=vec3(.17,.17,.175)*(.72+.35*n3*smoothstep(.1,.02,px)+.2*n1+.25*vn(p*.35));float slab=min(abs(fract(p.x/5.)-.5)*5.,abs(abs(p.y)-1.75));ac*=.62+.38*smoothstep(.01,.03+px,slab);ac*=1.-.3*smoothstep(1.,.0,abs(abs(p.y)-.75)/.6)*vn(vec2(p.x*.08,p.y*2.));
      float dash=(1.-smoothstep(.11,.13+px,abs(p.y)))*(1.-smoothstep(1.4,1.42+px,abs(fract(p.x/6.)*6.-3.))),edge=1.-smoothstep(.06,.08+px,abs(abs(p.y)-3.15));ac=mix(ac,vec3(.75,.74,.7)*(.7+.3*n1),max(dash,edge)*(.55+.45*smoothstep(.2,.5,n2)));g=mix(g,ac,as);diffuseColor.rgb=g;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.96,.72+.2*n1,as);'); }; gm.customProgramCacheKey = () => 'land';
  const gr = mesh(new THREE.PlaneGeometry(1700, 1700).rotateX(-Math.PI / 2), gm); gr.castShadow = false; gr.frustumCulled = false; scene.add(gr);
  // ---- things beside the runway, one 60 m tile
  const tile = new THREE.Group(), leaves = new Cards(), needles = new Cards(), T = new THREE.Group(), bark = pbr('bark', 0x7a5b42, { repeat: [2, 3], relief: 6 }), pal = [0x4d7a2a, 0x62882f, 0x3f6b28, 0x8a9a35, 0x577d30], sunV = V(.6, .55, .4).normalize();
  const tree = (x, z, h, n) => { T.add(mesh(new THREE.CylinderGeometry(.08, .2, h * .7, 8), bark, x, h * .35, z)); const B = Array.from({ length: 9 }, () => [V(x + rr(-.8, .8) * h * .27, h * rr(.5, 1.03), z + rr(-.7, .7) * h * .26), h * rr(.14, .23)]); for (const [c, R] of B) for (let k = 0; k < 62; k++) { const o = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(), l = Math.max(0, o.dot(sunV)); col.setHex(pal[n % 5]).offsetHSL(rr(-.02, .02), 0, rr(-.05, .05)).multiplyScalar(.45 + l * .85 + (o.y + 1) * .13); leaves.add(c.clone().addScaledVector(o, R * (.5 + rnd() * .55)), o, rr(.16, .3), col); } };
  const spruce = (x, z, H) => { T.add(mesh(new THREE.CylinderGeometry(.04, .17, H, 7), bark, x, H / 2, z)); for (let k = 0; k < 150; k++) { const f = (k / 150) ** .85, a = k * 2.4, R = (1 - f) * H * .25 + .08, o = V(Math.cos(a), -.45, Math.sin(a)).normalize(), l = Math.max(0, V(o.x, .3, o.z).normalize().dot(sunV)); col.setHex(0x33502f).multiplyScalar(.5 + l * 1.1 + rnd() * .2); needles.add(V(x + o.x * R * .55, H * (.1 + f * .9), z + o.z * R * .55), V(o.x, .5, o.z).normalize(), R * .6 + .07, col, o.negate(), .7); } };
  for (let i = 0; i < 30; i++) { const s = i % 3 ? -1 : 1, x = i * 2 + rr(-.6, .6), z = s * rr(23, 33); i % 4 === 1 ? spruce(x, z, rr(5, 8.5)) : tree(x, z, rr(4.8, 7.4), i); }
  const cone = new THREE.MeshStandardMaterial({ color: 0xe2571a, roughness: .5 }), wht = new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: .6 }), lampG = new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffc860, emissiveIntensity: 1.4 }), dk = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .6 }), post = pbr('wood', 0x9c8468, { repeat: [.4, 1], relief: 5 });
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) T.add(mesh(new THREE.CylinderGeometry(.06, .08, .16, 10), dk, i * 6 + 3, .08, s * 3.75), mesh(new THREE.SphereGeometry(.065, 10, 8), lampG, i * 6 + 3, .18, s * 3.75));
  for (let i = 0; i < 20; i++) T.add(mesh(box(.12, 1.1, .12, .02), post, i * 3, .55, -15)); for (const y of [.45, .85]) T.add(mesh(box(60, .1, .05, .01), post, 30, y, -15));
  const T1 = merge(T), lm = leaves.mesh(leafTex(false)), nm = needles.mesh(leafTex(true)); lm.castShadow = nm.castShadow = false; T1.add(lm, nm);
  const gb = new THREE.PlaneGeometry(.022, 1, 1, 3); gb.translate(0, .5, 0); { const p = gb.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * .9)); p.setZ(i, y * y * .3); } gb.computeVertexNormals(); }
  const blades = new THREE.InstancedMesh(gb, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), 9000), o3 = new THREE.Object3D(); for (let i = 0; i < 9000; i++) { const s = i % 3 ? -1 : 1, z = s * (3.62 + rnd() ** 2.2 * 9); o3.position.set(rnd() * 60, 0, z); o3.rotation.set(rr(-.3, .3), rnd() * 6.3, rr(-.3, .3)); const h = rr(.1, .3) * (.8 + Math.min(1, (Math.abs(z) - 3.6) * .3)); o3.scale.set(1 + h * 2, h, 1); o3.updateMatrix(); blades.setMatrixAt(i, o3.matrix); blades.setColorAt(i, col.setHex([0x6f8f35, 0x8b9440, 0x557a2b, 0xb0a24e][i % 4]).multiplyScalar(rr(.6, 1.1))); } blades.frustumCulled = false; T1.add(blades);
  const tiles = [-1, 0, 1, 2, 3, 4].map(k => { const c = T1.clone(); c.userData.k = k; c.traverse(m => { m.frustumCulled = false; }); scene.add(c); return c; });
  // ---- hangars, tower, windsock: once, near the start
  const H = new THREE.Group(), tin = pbr('siding', 0xb9c0c2, { repeat: [2, 1.4], relief: 5 }), tinR = pbr('siding', 0x9a4433, { repeat: [2, 1.4], relief: 5 }), glass = new THREE.MeshStandardMaterial({ color: 0x2a4658, roughness: .08, metalness: .4 }), slab = pbr('concrete', 0xb9b4a8, { repeat: [3, 3] });
  const hangar = (x, z, m, w = 9, d = 8) => { const g = new THREE.Group(), r = new THREE.CylinderGeometry(w / 2, w / 2, d, 40, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2); r.scale(1, .72, 1); const u = r.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 1.5, u.getX(i) * 2.2); g.add(mesh(r, m, 0, 0, 0), mesh(box(w * .62, w * .27, .12, .02), dk, 0, w * .135, d / 2 + .03)); for (let i = 0; i < 5; i++) g.add(mesh(box(w * .115, w * .25, .1, .01), m, (i - 2) * w * .122, w * .125, d / 2 + .1)); g.add(mesh(box(w * 1.1, .08, 5, .02), slab, 0, .03, d / 2 + 2.2)); g.position.set(x, 0, z); H.add(g); };
  hangar(-4, -13.5, tin); hangar(7, -14, tinR); hangar(27, -13.8, tin, 8); hangar(45, -14, tinR, 9); const tw = new THREE.Group(); tw.add(mesh(new THREE.CylinderGeometry(1.1, 1.4, 6.5, 20), slab, 0, 3.25, 0), mesh(new THREE.CylinderGeometry(1.9, 1.4, 1.4, 8), glass, 0, 7.1, 0), mesh(new THREE.CylinderGeometry(2.05, 2.05, .2, 8), wht, 0, 7.9, 0), mesh(new THREE.CylinderGeometry(.03, .03, 1.6, 6), dk, 0, 8.7, 0)); tw.position.set(17, 0, -14.5); H.add(tw);
  const sock = new THREE.Group(); for (let i = 0; i < 5; i++) { const r = mesh(new THREE.CylinderGeometry(.23 - i * .025, .25 - i * .025, .34, 16, 1, true).rotateZ(Math.PI / 2), i % 2 ? wht : cone, -.17 - i * .33, 0, 0); r.material = r.material.clone(); r.material.side = 2; sock.add(r); } sock.position.y = 3.3; const pole = mesh(new THREE.CylinderGeometry(.035, .05, 3.5, 8), wht, 0, 1.75, 0), sk = new THREE.Group(); sk.add(pole, sock); sk.position.set(11.5, 0, -6.2); H.add(sk); const sk2 = sk.clone(); sk2.position.set(52, 0, -6); H.add(sk2);
  const cg = () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(.02, .13, .42, 16), cone, 0, .23, 0), mesh(new THREE.CylinderGeometry(.075, .1, .09, 16), wht, 0, .25, 0), mesh(box(.32, .04, .32, .01), cone, 0, .02, 0)); return g; }; for (const [x, z] of [[-3, -3.9], [2, -4], [7, -3.9], [21, -4], [34, -3.9], [47, -4]]) { const c = cg(); c.position.set(x, 0, z); H.add(c); } scene.add(H);
  // ---- clouds
  const tex = puffTex(), fair = [], sea = [], storm = [];
  for (let c = 0; c < 46; c++) { const x = rr(0, 520), z = rr(-170, 60) + (c % 3 ? 0 : -60), y = rr(34, 78), S = rr(5, 13); if (Math.abs(z) < 24) continue; for (let i = 0; i < 7; i++) fair.push([x + rr(-1.3, 1.3) * S, y + rr(-.15, .3) * S, z + rr(-.8, .8) * S, S * rr(.55, 1.1), Math.floor(rnd() * 4), rr(.7, .9)]); }
  for (let i = 0; i < 1500; i++) { const r = rnd(), z = -190 + r * 330, S = rr(7, 15); sea.push([rr(0, 420), SEA - 3.5 + (rnd() ** 2.5) * 9 * (Math.abs(z) < 16 ? .25 : 1) - S * .25, z, S, Math.floor(rnd() * 4), rr(.55, .8)]); }
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = rr(9, 46), S = rr(6, 15); storm.push([rr(0, 150), Math.sin(a) * r * .8, Math.cos(a) * r - 6, S, Math.floor(rnd() * 4), .85]); }
  const F = new Puffs(fair, 520, tex), S = new Puffs(sea, 420, tex), W = new Puffs(storm, 150, tex); W.m.uniforms.lit.value.set(.34, .37, .43); W.m.uniforms.sh.value.set(.07, .08, .11); S.m.uniforms.lit.value.set(1.6, 1.42, 1.22); S.m.uniforms.sh.value.set(.4, .5, .74); const stG = new THREE.Group(); stG.add(W.mesh); scene.add(F.mesh, S.mesh, stG);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.62, .7, .86) })); floor.position.y = SEA - 19; scene.add(floor);
  // rain and speed streaks
  const streak = (n, w, l, c, op) => { const g = new THREE.PlaneGeometry(l, w), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: 2, fog: false }), n); m.frustumCulled = false; m.renderOrder = 6; m.userData.p = Array.from({ length: n }, () => [rnd() * 30, rr(-6, 7), rr(-8, 8), rnd() * 3.14, rr(.6, 1.4)]); scene.add(m); return m; };
  const rain = streak(900, .012, .75, new THREE.Color(.75, .82, .95), .33), lines = streak(70, .014, 3.2, new THREE.Color(1.5, 1.5, 1.5), .22);
  const bolt = new THREE.Group(); { let p = V(0, 24, 0); const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 8, 11), fog: false }); for (let i = 0; i < 13; i++) { const q = V(p.x + rr(-2.2, 2.2), p.y - rr(2.2, 4), p.z + rr(-1, 1)), l = p.distanceTo(q), s = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, l, 5), bm); s.position.copy(p).lerp(q, .5); s.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); bolt.add(s); p = q; } } scene.add(bolt);
  return { F, S, W, update(t, { dist, alt, cam, storm: st, rain: ra, speed, flash, boltAt, fogC, near, far, above }) {
    U.dist.value = dist; gr.visible = !above; floor.visible = above; S.mesh.visible = alt > SEA - 9; F.mesh.visible = !above && st < .98; stG.visible = st > .02; H.position.x = -dist; H.visible = dist < 160;
    const o = ((dist % 60) + 60) % 60; tiles.forEach(c => { const x = c.userData.k * 60 - 60 - o; c.position.x = x; c.visible = !above && dist + x < 320 && dist < 420; });
    if (F.mesh.visible) F.update(dist, cam); if (S.mesh.visible) S.update(dist, cam); if (stG.visible) { stG.position.y = alt; for (let i = 0; i < W.L.length; i++) W.L[i][6] ??= W.L[i][1]; for (const l of W.L) l[1] = l[6] + alt; W.update(dist * 1.6, cam); stG.position.y = 0; for (const l of W.L) l[1] = l[6]; W.m.uniforms.op.value = st; }
    for (const p of [F, S, W]) { p.m.uniforms.fogC.value.copy(fogC); p.m.uniforms.near.value = p === W ? 6 : near; p.m.uniforms.far.value = p === W ? 60 : far; } W.m.uniforms.lit.value.set(.34, .37, .43).multiplyScalar(1 + flash * 4);
    const put = (m, on, sp, dy) => { m.visible = on > .02; if (!m.visible) return; m.userData.p.forEach(([x, y, z, r, k], i) => { let X = (x - t * sp * k) % 30; if (X < 0) X += 30; o3.position.set(X - 15, alt + y - (dy ? (15 - X) * -dy * .0 : 0), z); o3.rotation.set(r, 0, dy); o3.scale.set(k * (i / m.count < on ? 1 : 0), 1, 1); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); m.instanceMatrix.needsUpdate = true; };
    put(rain, ra, 34, .16); put(lines, speed, 60, 0); bolt.visible = flash > .25; bolt.position.set(boltAt[0], alt + boltAt[1], boltAt[2]);
  } };
}
