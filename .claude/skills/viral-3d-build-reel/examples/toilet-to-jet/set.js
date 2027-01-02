// Lakeside set: sky, hills, leafy trees, cabins, shoreline, pier. Swap this file for a new location.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbr, noise } from './materials.js';
import { mesh } from './engine.js';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
export const box = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { time: { value: 0 }, gloom: { value: 0 } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform float time,gloom;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+7.;a*=.5;}return r;}
    void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(vec3(1.25,.72,.42),vec3(.62,.5,.55),smoothstep(0.,.22,y));c=mix(c,vec3(.2,.33,.55),smoothstep(.12,.75,y));
      vec2 p=d.xz/(y+.16)*1.25+time*.012;float k=fb(p),e=fb(p+vec2(.12,-.18)),cl=smoothstep(.45,.75,k);vec3 lit=mix(vec3(1.5,.86,.55),vec3(.5,.36,.42),smoothstep(-.06,.12,e-k+.02));c=mix(c,lit,cl*.85*smoothstep(.02,.14,y));
      vec3 g=mix(vec3(.4,.46,.52),vec3(.2,.25,.32),smoothstep(0.,.5,y))*(.75+k*.5);c=mix(c,g,gloom);gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32), m); s.userData.u = m.uniforms; return s;
}
export function leafTex(needle) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < (needle ? 46 : 11); i++) {
    g.save(); const k = .62 + .38 * rnd();
    if (needle) { const x = i / 46; g.translate(64, 8 + x * 112); g.rotate((i % 2 ? 1 : -1) * (.75 + rnd() * .3)); g.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${255 * k | 0})`; g.fillRect(-1.6, 0, 3.4, 52 * (.35 + x * .65)); }
    else { g.translate(rr(28, 100), rr(28, 100)); g.rotate(rnd() * 6.3); g.fillStyle = `rgb(${255 * k | 0},${250 * k | 0},${240 * k | 0})`; g.beginPath(); g.moveTo(0, -25); g.quadraticCurveTo(19, -4, 0, 25); g.quadraticCurveTo(-19, -4, 0, -25); g.fill(); g.strokeStyle = 'rgba(70,45,20,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 24); g.stroke(); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Merges thousands of leaf cards into one draw call; normals point out from the clump for soft volume shading.
export class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(pos, nor, size, col, up, wide = 1) {
    const f = new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).addScaledVector(nor, .9).normalize(), a = up ? up.clone() : new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)); const x = new THREE.Vector3().crossVectors(a, f).normalize(), y = up ? a.normalize() : new THREE.Vector3().crossVectors(f, x), b = this.p.length / 3;
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(pos.x + (x.x * s * wide + y.x * t) * size, pos.y + (x.y * s * wide + y.y * t) * size, pos.z + (x.z * s * wide + y.z * t) * size); this.n.push(nor.x, nor.y, nor.z); this.u.push(s * .5 + .5, t * .5 + .5); this.c.push(col.r, col.g, col.b); }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  mesh(map) {
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i);
    const m = new THREE.MeshStandardMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, vertexColors: true, roughness: .8 });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
    return new THREE.Mesh(g, m);
  }
}
export function makeSet(scene) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), col = new THREE.Color();
  // ground with a soft irregular beach
  const gg = new THREE.PlaneGeometry(90, 34, 180, 68); gg.rotateX(-Math.PI / 2); const gp = gg.attributes.position;
  const height = (x, z) => { const s = -11.4 - z + Math.sin(x * .5) * .5 + Math.sin(x * 1.3) * .2; return Math.max(-1, s * .13) + (s > 3 ? (s - 3) * .1 : 0) + (noise(x * .03 + 5, z * .03 + 5, 64, 64, 3) - .5) * .5 * Math.min(1, Math.max(0, s)); };
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i) - 26; gp.setXYZ(i, x, height(x, z), z); } gg.computeVertexNormals();
  scene.add(mesh(gg, pbr('ground', 0x9b8452, { repeat: [22, 8], relief: 5 })));
  // layered hills
  [[-46, 7, 0x6d6a5c], [-60, 12, 0x7f8390]].forEach(([z, h, c], k) => { const s = new THREE.Shape(); s.moveTo(-80, -1); for (let x = -80; x <= 80; x += 1) s.lineTo(x, h * (.35 + .65 * noise(x / 160 + .5, .3 + k * .4, 12, 4, 7)) + noise(x / 160 + .5, .6, 160, 4, 2) * .9); s.lineTo(80, -1); scene.add(new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }))).children.at(-1).position.z = z; });
  // trees
  const leaves = new Cards(), needles = new Cards(), bark = pbr('bark', 0x7a5b42, { repeat: [2, 3], relief: 6 }), birch = pbr('bark', 0xcfc6b4, { repeat: [1, 3] });
  const cabins = [[-6.2, 0x9c4632], [4.4, 0xcdb98c], [10.6, 0x55717c]], pal = [0xc8641f, 0xdb9226, 0xa8401d, 0xe0a83a, 0x8f8a35];
  for (let i = 0; i < 62; i++) {
    const z = -14.2 - (i % 4) * 3.1 - rnd() * 2, x = rr(-25, 25); if (z > -18 && cabins.some(c => Math.abs(c[0] - x) < 2.4)) continue;
    const y = height(x, z), h = rr(2.6, 4.6), sun = V(.75, .45, .35).normalize();
    if (i % 3 === 0) { // spruce: drooping needle fans in tiers
      const H = h * 1.35, T = mesh(new THREE.CylinderGeometry(.03, .13, H, 8), bark, x, y + H / 2, z); scene.add(T);
      for (let k = 0; k < 150; k++) { const f = (k / 150) ** .85, a = k * 2.4, R = (1 - f) * H * .25 + .08, o = V(Math.cos(a), -.45, Math.sin(a)).normalize(), p = V(x + o.x * R * .55, y + H * (.14 + f * .86), z + o.z * R * .55), l = Math.max(0, V(o.x, .3, o.z).normalize().dot(sun)); col.setHex(0x33502f).multiplyScalar(.5 + l * 1.1 + rnd() * .2); needles.add(p, V(o.x, .5, o.z).normalize(), R * .6 + .07, col, o.negate(), .7); }
    } else {
      const T = mesh(new THREE.CylinderGeometry(.05, .13, h * .75, 9), i % 5 === 1 ? birch : bark, x, y + h * .37, z); T.rotation.z = rr(-.05, .05); scene.add(T);
      const base = pal[i % 5], blobs = Array.from({ length: 8 }, (_, k) => [V(x + rr(-.75, .75) * h * .26, y + h * rr(.55, 1.02), z + rr(-.6, .6) * h * .24), h * rr(.13, .22)]);
      for (const b of blobs.slice(0, 4)) { const s = V(x, y + h * .45, z), l = s.distanceTo(b[0]), br = mesh(new THREE.CylinderGeometry(.015, .035, l, 5), bark); br.position.copy(s).lerp(b[0], .5); br.quaternion.setFromUnitVectors(V(0, 1, 0), b[0].clone().sub(s).normalize()); scene.add(br); }
      for (const [c, R] of blobs) for (let k = 0; k < 60; k++) { const o = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(), l = Math.max(0, o.dot(sun)); col.setHex(base).offsetHSL(rr(-.02, .02), 0, rr(-.05, .05)).multiplyScalar(.5 + l * .85 + (o.y + 1) * .12); leaves.add(c.clone().addScaledVector(o, R * (.55 + rnd() * .5)), o, rr(.09, .16), col); }
    }
  }
  // fallen leaves on the bank and reeds at the waterline
  for (let i = 0; i < 700; i++) { const x = rr(-22, 22), z = rr(-20, -12.4); col.setHex(pal[i % 4]).multiplyScalar(rr(.5, 1)); leaves.add(V(x, height(x, z) + .03, z), V(0, 1, 0), rr(.05, .1), col); }
  const lm = leaves.mesh(leafTex(false)), nm = needles.mesh(leafTex(true)); lm.castShadow = nm.castShadow = false; scene.add(lm, nm);
  const rg = new THREE.PlaneGeometry(.035, 1, 1, 4); rg.translate(0, .5, 0); const rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const y = rp.getY(i); rp.setX(i, rp.getX(i) * (1 - y * .85)); rp.setZ(i, y * y * .22); } rg.computeVertexNormals();
  const reeds = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), 1500), o3 = new THREE.Object3D();
  for (let i = 0; i < 1500; i++) { const c = Math.floor(rnd() * 26), cx = -23 + c * 1.8 + Math.sin(c * 9) * .7, x = cx + rr(-.6, .6) * rnd() * 1.6, z = -11.5 + rr(-.45, .55); o3.position.set(x, -.12, z); o3.rotation.set(rr(-.15, .15), rnd() * 6.3, rr(-.15, .15)); o3.scale.set(1, rr(.35, 1.05), 1); o3.updateMatrix(); reeds.setMatrixAt(i, o3.matrix); reeds.setColorAt(i, col.setHex(i % 3 ? 0x9d8a45 : 0x6b7a38).multiplyScalar(rr(.6, 1.1))); } scene.add(reeds);
  const rock = pbr('rock', 0x8d8a84, { relief: 6 });
  for (let i = 0; i < 34; i++) { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = V(p.getX(k), p.getY(k), p.getZ(k)), n = 1 + (noise(v.x * .2 + .5, v.y * .2 + v.z * .13 + .5, 12, 12, i) - .5) * .7; p.setXYZ(k, v.x * n, v.y * n * .62, v.z * n); } g.computeVertexNormals(); const m = mesh(g, rock, rr(-20, 20), -.02, rr(-12.2, -11.3)); m.scale.setScalar(rr(.12, .42)); m.rotation.y = rnd() * 6; scene.add(m); }
  // cabins
  const roofM = pbr('shingle', 0x5a4238, { repeat: [1.6, 1.2], relief: 5 }), trim = pbr('wood', 0xe9e0cc, { repeat: [.3, 1] }), glass = new THREE.MeshStandardMaterial({ color: 0x2a1a0c, emissive: 0xffa94d, emissiveIntensity: 1.7, roughness: .15 }), stone = pbr('rock', 0x9a8d80, { repeat: [1, 2] });
  for (const [x, c] of cabins) {
    const h = new THREE.Group(), wall = pbr('siding', c, { repeat: [1, 1], relief: 5 }); h.add(mesh(box(2.6, 1.6, 2), wall, 0, .8, 0), mesh(box(2.8, .22, 2.2), stone, 0, .02, 0));
    const tri = new THREE.Shape(); tri.moveTo(-1.3, 0); tri.lineTo(1.3, 0); tri.lineTo(0, 1.05); const gb = new THREE.ExtrudeGeometry(tri, { depth: 1.98, bevelEnabled: false }); gb.translate(0, 1.58, -.99); const ga = gb.attributes.uv; for (let i = 0; i < ga.count; i++) ga.setXY(i, ga.getX(i) * .38 + .5, ga.getY(i) * .62); h.add(mesh(gb, wall));
    for (const s of [-1, 1]) { const r = mesh(box(1.98, .09, 2.5, .03), roofM, s * .74, 2.12, 0); r.rotation.z = -s * .68; h.add(r); }
    h.add(mesh(box(.34, 1, .34), stone, .7, 2.6, -.4), mesh(box(.44, .1, .44), stone, .7, 3.1, -.4), mesh(box(.5, 1.05, .06), pbr('wood', 0x6a4028, { repeat: [1, 1] }), 0, .66, 1.01));
    for (const s of [-1, 1]) { const wx = s * .78; h.add(mesh(new THREE.PlaneGeometry(.46, .56), glass, wx, .92, 1.012)); for (const [w, q, dx, dy] of [[.6, .07, 0, .31], [.62, .08, 0, -.31], [.07, .6, -.26, 0], [.07, .6, .26, 0], [.03, .56, 0, 0], [.46, .03, 0, 0]]) h.add(mesh(box(w, q, .07, .01), trim, wx + dx, .92 + dy, 1.03)); }
    h.position.set(x, height(x, -14.4) + .12, -14.6); h.rotation.y = x * -.02; scene.add(h);
  }
  // little pier
  const pw = pbr('wood', 0x9c8468, { repeat: [.4, 1], relief: 5 }), pier = new THREE.Group();
  for (let i = 0; i < 17; i++) { const b = mesh(box(1.15, .06, .2, .015), pw, rr(-.02, .02), .34, -11.6 + i * .225); b.rotation.y = rr(-.015, .015); pier.add(b); } for (const z of [-11.2, -9.7, -8.2]) for (const s of [-1, 1]) pier.add(mesh(new THREE.CylinderGeometry(.06, .07, 1.3, 10), pw, s * .52, .15, z));
  pier.position.x = 4.4; scene.add(pier);
}
