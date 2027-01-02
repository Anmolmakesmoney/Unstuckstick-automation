// Snowy ski-hill set: winter sky, mountains, snow-loaded spruces, piste, lift towers and cable.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbr, noise, fbm } from './materials.js';
import { mesh } from './engine.js';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
export const box = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { time: { value: 0 }, gloom: { value: 0 } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform float time,gloom;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+7.;a*=.5;}return r;}
    void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(vec3(1.12,.9,.76),vec3(.5,.68,.95),smoothstep(0.,.26,y));c=mix(c,vec3(.1,.27,.62),smoothstep(.14,.8,y));
      vec2 p=d.xz/(y+.16)*1.25+time*.012;float k=fb(p),e=fb(p+vec2(.12,-.18)),cl=smoothstep(.45,.75,k);vec3 lit=mix(vec3(1.35,1.12,.98),vec3(.55,.62,.76),smoothstep(-.06,.12,e-k+.02));c=mix(c,lit,cl*.85*smoothstep(.02,.14,y));
      vec3 g=mix(vec3(.4,.46,.52),vec3(.2,.25,.32),smoothstep(0.,.5,y))*(.75+k*.5);c=mix(c,g,gloom);gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32), m); s.userData.u = m.uniforms; return s;
}
function leafTex(needle) {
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
class Cards {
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

export const height = (x, z) => { const s = Math.max(0, -5 - z), b = Math.min(1, Math.hypot((x - 1.2) / 4, z / 3.4) ** 2); return s * .12 - Math.max(0, z - 7) * .16 + (noise(x * .05 + 5, z * .05 + 5, 11, 11, 3) - .5) * (z > 0 ? .35 : Math.min(1, .35 - z * .12)) * b + (noise(x * .22 + 5, z * .3 + 5, 7, 7, 6) - .5) * .06 * b; };
export const LIFT = { x: 0, z: 0, top: 7.9, dx: -.42, dz: -1 }; // cable passes over the hero chair and climbs away
export const cableY = d => LIFT.top + d * .13;
export function towerAt(d, scene) {
  const g = new THREE.Group(), st = pbr('steel', 0xc4c9cf, { repeat: [1, 3], relief: 1 }), dk = pbr('paint', 0x2f5f4c, { relief: 2 }), rub = pbr('plastic', 0x20242a), x = LIFT.dx * d + .9, z = LIFT.dz * d, y0 = height(x, z), H = cableY(d) - y0;
  g.add(mesh(new THREE.CylinderGeometry(.17, .27, H - .1, 28), st, 0, H / 2, 0), mesh(box(3.0, .2, .24, .04), dk, 0, H - .32, 0));
  for (const s of [-1, 1]) { g.add(mesh(box(.12, .3, 1.5, .03), dk, s * 1.3, H - .16, 0)); for (let i = 0; i < 5; i++) { const w = mesh(new THREE.TorusGeometry(.1, .045, 10, 24), rub, s * 1.3 - .1, H - .1, -.6 + i * .3); w.rotation.y = Math.PI / 2; g.add(w); } }
  for (let i = 0; i < H * 2.6; i++) g.add(mesh(box(.3, .025, .025, .008), st, 0, .5 + i * .36, .27 - i * .003));
  g.position.set(x, y0, z); g.rotation.y = Math.atan2(-LIFT.dx, -LIFT.dz); scene.add(g); return g;
}
export function netTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 15; g.beginPath(); for (const k of [-128, 0, 128]) { g.moveTo(k, 0); g.lineTo(k + 128, 128); g.moveTo(k + 128, 0); g.lineTo(k, 128); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t;
}
export const netMat = (rx, ry) => { const m = new THREE.MeshStandardMaterial({ color: 0xff5a12, emissive: 0x7a1c00, emissiveIntensity: .35, roughness: .6, side: THREE.DoubleSide, alphaMap: netTex(), alphaTest: .32 }); m.alphaMap.repeat.set(rx, ry); return m; };
export function makeSet(scene) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), col = new THREE.Color();
  const gg = new THREE.PlaneGeometry(110, 110, 300, 300); gg.rotateX(-Math.PI / 2); const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i) + 7; gp.setXYZ(i, x, height(x, z), z); } gg.computeVertexNormals();
  scene.add(mesh(gg, pbr('snow', 0xf3f6fb, { repeat: [20, 20], relief: 2.6 })));
  // mountains: ridged displaced sheets, rock on steep faces
  [[62, 24, 5, 0x8ba0bd, .5], [-46, 17, 3, 0x8ba0bd, .5], [-68, 30, 8, 0x9db4d2, .7]].forEach(([z0, h, seedK, rock, far]) => {
    const g = new THREE.PlaneGeometry(190, 34, 240, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = 1 - Math.abs(fbm(x / 190 + .5, z / 190 + .5, 7, 7, 6, seedK) - .5) * 2.6, e = Math.max(0, 1 - Math.abs(z) / 17); p.setY(i, h * e * (.25 + .75 * Math.max(0, n) * (.6 + .6 * noise(x / 190 + .5, .5, 5, 3, seedK + 2)))); }
    g.computeVertexNormals(); const n = g.attributes.normal, cs = new Float32Array(p.count * 3), a = new THREE.Color(rock).multiplyScalar(.62), b = new THREE.Color(0xeaf1fb);
    for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (n.getY(i) - .42 + (noise(p.getX(i) / 190 + .5, p.getZ(i) / 190 + .5, 90, 90, 3) - .5) * .5) * 4)); col.copy(a).lerp(b, k); cs.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); m.position.set(0, z0 > 0 ? -8 : 1, z0); scene.add(m);
  });
  // spruces carrying snow
  const needles = new Cards(), bark = pbr('bark', 0x6b4f3c, { repeat: [2, 3], relief: 6 }), sun = V(.75, .5, .4).normalize();
  for (let i = 0; i < 140; i++) {
    const side = i % 2 ? 1 : -1, front = i > 95, far = i > 52, z = front ? rr(11, 40) : far ? rr(-34, -19) : rr(-17, 1), x = far ? rr(-26, 26) : 1 + side * rr(5.2 - z * .06, 15), y = height(x, z), H = rr(3.6, 7.2) * (far ? .9 : 1); if (Math.abs(x - LIFT.dx * -z) < 3.6 && far && !front) continue;
    scene.add(mesh(new THREE.CylinderGeometry(.03, .15, H, 8), bark, x, y + H / 2, z));
    const N = far ? 130 : 260; for (let k = 0; k < N; k++) { const f = (k / N) ** .85, a = k * 2.4, tier = .8 + .2 * Math.sin(f * 40), R = (1 - f) * H * .25 * tier + .08, o = V(Math.cos(a), -.45, Math.sin(a)).normalize(), p = V(x + o.x * R * .55, y + H * (.1 + f * .9), z + o.z * R * .55), l = Math.max(0, V(o.x, .4, o.z).normalize().dot(sun)), snow = rnd() < .5; col.setHex(snow ? 0xe9f1fc : 0x2f5140).multiplyScalar(snow ? .62 + l * .4 : .5 + l * 1.0 + rnd() * .2); if (snow) p.y += .05; needles.add(p, V(o.x, .7, o.z).normalize(), R * .6 + .08, col, o.negate(), .7); }
  }
  const nm = needles.mesh(leafTex(true)); nm.castShadow = false; scene.add(nm);
  // cables + towers
  const cab = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: .5, metalness: .6 }), L = 46, dir = V(LIFT.dx, .13, LIFT.dz);
  for (const off of [0, 2.6]) { const a = V(off, LIFT.top, 0).addScaledVector(dir, -12), b = V(off, LIFT.top, 0).addScaledVector(dir, L), m = mesh(new THREE.CylinderGeometry(.028, .028, a.distanceTo(b), 8), cab); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); scene.add(m); }
  for (const d of [10, 24, 38]) towerAt(d, scene);
  // slope-edge safety fences (the orange net in the story comes from one of these)
  const pole = pbr('plastic', 0xe9b51a), F = (x, z, w, ry) => { const g = new THREE.Group(); const n = mesh(new THREE.PlaneGeometry(w, .95, 24, 6), netMat(w * 6, 5.7), 0, .62, 0), p = n.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .05 * Math.sin(p.getX(i) * 3) * Math.cos(p.getY(i) * 2)); g.add(n); for (const s of [-.5, 0, .5]) g.add(mesh(new THREE.CylinderGeometry(.028, .028, 1.35, 12), pole, s * w, .62, 0)); g.position.set(x, height(x, z), z); g.rotation.y = ry; scene.add(g); return g; };
  F(-5.6, -2.4, 2.8, .5); F(5.4, -3.0, 3, -.5); F(5.9, -6, 3, -1.1); F(-5.2, -6, 3, 1); return { fence: F(-3.1, .1, 2.5, .5) };
}
