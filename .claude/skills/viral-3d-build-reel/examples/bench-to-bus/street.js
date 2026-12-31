// Endless autumn suburb: one 48 m tile (road, sidewalks, houses, trees) merged per material and repeated.
// Shared uniforms: bend curves the road ahead, snow whitens upward faces, wet darkens and polishes the asphalt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pbr, noise } from './materials.js';
import { mesh } from './engine.js';
import { box, Cards, leafTex } from './set.js';
let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
export const P = 48, KERB = 1.95, FAR = -5.2;
export const U = { bend: { value: 0 }, snow: { value: 0 }, wet: { value: 0 } };
export function worldMat(m, road = false) {
  const sway = road ? 'sN(wP.xz*3.)*.35-.15-.45*(1.-smoothstep(.12,.34,abs(abs(wP.z)-.95)))' : 'sN(wP.xz*2.)*.2';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform float bend;varying vec3 wP,wN;\n' + s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);vec3 wn_=objectNormal;
      #ifdef USE_INSTANCING
      mvPosition=instanceMatrix*mvPosition;wn_=mat3(instanceMatrix)*wn_;
      #endif
      vec4 wp_=modelMatrix*mvPosition;wP=wp_.xyz;wN=mat3(modelMatrix)*wn_;float bx_=max(wp_.x-2.,0.);wp_.z+=bend*bx_*bx_;mvPosition=viewMatrix*wp_;gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = 'uniform float snow,wet;varying vec3 wP,wN;float sH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (road ? 'float pud=smoothstep(.45,.62,sN(wP.xz*.55)*.6+sN(wP.xz*1.7)*.4);diffuseColor.rgb*=1.-wet*(.38+.25*pud);roughnessFactor=mix(roughnessFactor,mix(.34,.05,pud),wet);' : 'diffuseColor.rgb*=1.-wet*.22;')
        + `float sk=snow*clamp(smoothstep(.25,.7,normalize(wN).y)+${sway}*step(.25,normalize(wN).y),0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.89,.97),sk);roughnessFactor=mix(roughnessFactor,.75,sk);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor*=1.-sk;');
  }; m.customProgramCacheKey = () => 'world' + road; return m;
}
const W = (kind, c, o, road) => worldMat(pbr(kind, c, o), road), plain = (o, road) => worldMat(new THREE.MeshStandardMaterial(o), road);
export function sprite(w, h, draw, px = 512) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// bake every mesh of a group into one mesh per material
function merge(g) {
  g.updateMatrixWorld(true); const by = new Map(); g.traverse(m => { if (!m.isMesh) return; let q = m.geometry.clone(); if (q.index) q = q.toNonIndexed(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); q.clearGroups(); q.applyMatrix4(m.matrixWorld); by.has(m.material) ? by.get(m.material).push(q) : by.set(m.material, [q]); });
  const out = new THREE.Group(); for (const [mat, list] of by) out.add(mesh(mergeGeometries(list), mat)); return out;
}
export function makeStreet(scene) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), g = new THREE.Group(), col = new THREE.Color(), leaves = new Cards(), needles = new Cards(), pal = [0xc8641f, 0xdb9226, 0xa8401d, 0xe0a83a, 0xb5532a], sunV = V(.6, .5, .55).normalize();
  const slab = (z0, z1, y, mat, rx, rz, segZ = 1) => { const q = new THREE.PlaneGeometry(P, z1 - z0, 64, segZ); q.rotateX(-Math.PI / 2); q.translate(P / 2, y, (z0 + z1) / 2); const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * rx, u.getY(i) * rz); const m = mesh(q, mat); g.add(m); return m; };
  const asphalt = W('asphalt', 0x8c8a88, { relief: 4 }, true), conc = W('concrete', 0xc4bdb0, { relief: 3 }), lawn = W('grass', 0x718446, { relief: 5 }), kerbM = W('concrete', 0xb3aca0, { relief: 3 });
  slab(FAR, KERB, 0, asphalt, 12, 2); slab(KERB + .15, KERB + 1.75, .1, conc, 30, 1); slab(FAR - 1.75, FAR - .15, .1, conc, 30, 1); slab(KERB + 1.75, 34, .09, lawn, 14, 9, 6); slab(-46, FAR - 1.75, .09, lawn, 14, 11, 6);
  for (const z of [KERB + .07, FAR - .07]) for (let i = 0; i < 24; i++) g.add(mesh(box(1.98, .2, .16, .03), kerbM, i * 2 + 1, .01, z));
  const yel = plain({ color: 0xd9a21c, roughness: .8 }, true), wht = plain({ color: 0xd6d2c4, roughness: .8 }, true); for (const dz of [-.09, .09]) { const l = mesh(new THREE.PlaneGeometry(P, .09, 64, 1).rotateX(-Math.PI / 2), yel, P / 2, .012, -1.75 + dz); l.castShadow = false; g.add(l); } for (const z of [KERB - .28, FAR + .28]) { const l = mesh(new THREE.PlaneGeometry(P, .09, 64, 1).rotateX(-Math.PI / 2), wht, P / 2, .012, z); l.castShadow = false; g.add(l); }
  // houses
  const trim = W('wood', 0xeee6d6, { repeat: [.3, 1] }), glassLit = plain({ color: 0x2a1a0c, emissive: 0xffa94d, emissiveIntensity: 1.5, roughness: .15 }), glassDay = plain({ color: 0x31465a, roughness: .08, metalness: .3 }), stone = W('rock', 0xa39484, { repeat: [1, 2] }), roofs = [0x5a4238, 0x474b54, 0x6b3b30].map(c => W('shingle', c, { repeat: [2.4, 1.6], relief: 5 })), walls = [0xd9d2bd, 0x7f9aa6, 0xa9563f, 0xc9ab6a, 0x8ba07c].map(c => W('siding', c, { repeat: [1.6, 1.3], relief: 5 })), garage = W('siding', 0xe6dfd0, { repeat: [.8, .8], relief: 4 }), doorM = [0x7a2f24, 0x2f5566, 0x5b3a26].map(c => W('paint', c));
  const gable = (w, h, d, m) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); const q = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); q.translate(0, 0, -d / 2); const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .3, u.getY(i) * .3); return mesh(q, m); };
  const house = (x, z, side, n) => {
    const h = new THREE.Group(), wall = walls[n % 5], roof = roofs[n % 3], w = 5.6, H = n % 2 ? 4.6 : 3.1, d = 4.4; h.add(mesh(box(w, H, d), wall, 0, H / 2, 0), mesh(box(w + .15, .3, d + .15), stone, 0, .1, 0)); const gb = gable(w, 2, d, wall); gb.position.y = H; h.add(gb);
    const L = Math.hypot(w / 2 + .35, 2.25), a = Math.atan2(2, w / 2); for (const s of [-1, 1]) { const r = mesh(box(L, .14, d + .7, .03), roof, s * (w / 4 + .08), H + .98, 0); r.rotation.z = -s * a; h.add(r); }
    h.add(mesh(box(2.8, 2.3, 3), wall, w / 2 + 1.2, 1.15, .4), mesh(box(2.1, 1.75, .08), garage, w / 2 + 1.25, .9, 1.93)); const g2 = gable(2.8, 1, 3, wall); g2.position.set(w / 2 + 1.2, 2.3, .4); h.add(g2); for (const s of [-1, 1]) { const r = mesh(box(1.85, .12, 3.5, .03), roof, w / 2 + 1.2 + s * .77, 2.82, .4); r.rotation.z = -s * .62; h.add(r); }
    h.add(mesh(box(.7, 1.5, .5), stone, -1.7, H + 1.9, -.6)); const win = (wx, wy, lit, W = .95, HH = 1.1) => { h.add(mesh(new THREE.PlaneGeometry(W, HH), lit ? glassLit : glassDay, wx, wy, d / 2 + .02)); for (const [q, r, dx, dy] of [[W + .22, .11, 0, HH / 2 + .03], [W + .28, .13, 0, -HH / 2 - .03], [.11, HH, -W / 2 - .03, 0], [.11, HH, W / 2 + .03, 0], [.04, HH, 0, 0], [W, .04, 0, 0]]) h.add(mesh(box(q, r, .1, .015), trim, wx + dx, wy + dy, d / 2 + .05)); };
    win(-1.75, 1.6, n % 2 === 0); win(1.75, 1.6, n % 3 === 0); if (H > 4) { win(-1.75, 3.6, true); win(0, 3.6, false); win(1.75, 3.6, n % 3 === 1); } else win(0, H + .75, true, .7, .7);
    h.add(mesh(box(.95, 1.95, .1), doorM[n % 3], 0, 1.15, d / 2 + .04), mesh(box(1.2, .1, .14), trim, 0, 2.2, d / 2 + .06), mesh(box(2.4, .12, 1.4), roof, 0, 2.55, d / 2 + .7), mesh(box(2.2, .22, 1.3), kerbM, 0, .12, d / 2 + .65)); for (const s of [-1, 1]) h.add(mesh(box(.12, 2.4, .12), trim, s * 1.02, 1.3, d / 2 + 1.22));
    h.add(mesh(box(2.3, .03, 6), conc, w / 2 + 1.25, .1, d / 2 + 2.6), mesh(box(1, .03, 6), conc, 0, .1, d / 2 + 3.4)); h.position.set(x, .05, z); if (side > 0) h.rotation.y = Math.PI; g.add(h);
  };
  for (let i = 0; i < 4; i++) { house(5 + i * 12, -15.2, -1, i); house(7 + i * 12, 17, 1, i + 2); }
  // trees, hedges, lamps
  const bark = W('bark', 0x7a5b42, { repeat: [2, 3], relief: 6 }), pole = plain({ color: 0x2e3a3a, roughness: .5, metalness: .6 }), lampG = plain({ color: 0xfff0c8, emissive: 0xffc070, emissiveIntensity: 1.6 });
  const tree = (x, z, h, n) => { const T = mesh(new THREE.CylinderGeometry(.08, .2, h * .7, 9), bark, x, h * .35, z); g.add(T); const base = pal[n % 5], blobs = Array.from({ length: 11 }, () => [V(x + rr(-.8, .8) * h * .27, h * rr(.55, 1.05), z + rr(-.7, .7) * h * .26), h * rr(.13, .22)]);
    for (const b of blobs.slice(0, 5)) { const s = V(x, h * .5, z), l = s.distanceTo(b[0]), br = mesh(new THREE.CylinderGeometry(.025, .06, l, 5), bark); br.position.copy(s).lerp(b[0], .5); br.quaternion.setFromUnitVectors(V(0, 1, 0), b[0].clone().sub(s).normalize()); g.add(br); }
    for (const [c, R] of blobs) for (let k = 0; k < 75; k++) { const o = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(), l = Math.max(0, o.dot(sunV)); col.setHex(base).offsetHSL(rr(-.02, .02), 0, rr(-.05, .05)).multiplyScalar(.5 + l * .85 + (o.y + 1) * .12); leaves.add(c.clone().addScaledVector(o, R * (.5 + rnd() * .55)), o, rr(.13, .23), col); } };
  const spruce = (x, z, H) => { g.add(mesh(new THREE.CylinderGeometry(.04, .17, H, 8), bark, x, H / 2, z)); for (let k = 0; k < 170; k++) { const f = (k / 170) ** .85, a = k * 2.4, R = (1 - f) * H * .25 + .08, o = V(Math.cos(a), -.45, Math.sin(a)).normalize(), l = Math.max(0, V(o.x, .3, o.z).normalize().dot(sunV)); col.setHex(0x33502f).multiplyScalar(.5 + l * 1.1 + rnd() * .2); needles.add(V(x + o.x * R * .55, H * (.1 + f * .9), z + o.z * R * .55), V(o.x, .5, o.z).normalize(), R * .6 + .07, col, o.negate(), .7); } };
  [[1, -11.6], [12, -11.4], [24.5, -11.5], [37, -11.7], [3, 9.4], [15, 9], [27, 9.6], [39.5, 9.2], [18, -21], [30, -22], [42, -21], [6, -22], [20, 24], [44, 24]].forEach(([x, z], i) => tree(x, z, rr(4.8, 6.6), i)); [[10.4, -12], [22.6, -19], [34.5, -12.5], [46, -13], [0, 14], [25, 14.5], [13, 25], [36, 24]].forEach(([x, z]) => spruce(x, z, rr(5, 7.5)));
  const lampL = []; for (const [x, z, s] of [[8, FAR - .5, 1], [32, FAR - .5, 1], [20, KERB + 1.95, -1], [44, KERB + 1.95, -1]]) { const L = new THREE.Group(); lampL.push([x, z, L]); L.add(mesh(new THREE.CylinderGeometry(.05, .08, 5, 10), pole, x, 2.5, z), mesh(new THREE.CylinderGeometry(.03, .03, 1.1, 8).rotateX(Math.PI / 2), pole, x, 4.95, z + s * .5), mesh(box(.24, .1, .5, .03), pole, x, 4.93, z + s * 1.1), mesh(box(.18, .04, .4, .01), lampG, x, 4.87, z + s * 1.1)); }
  for (let i = 0; i < 900; i++) { const x = rnd() * P, far = i % 2, z = far ? rr(-12, FAR + .5) : rr(KERB - .4, 11); col.setHex(pal[i % 5]).multiplyScalar(rr(.5, 1)); leaves.add(V(x, (z > KERB || z < FAR ? .13 : .02), z), V(0, 1, 0), rr(.05, .1), col); }
  const tile = merge(g), lm = leaves.mesh(leafTex(false)), nm = needles.mesh(leafTex(true)); for (const m of [lm, nm]) { const old = m.material.onBeforeCompile; worldMat(m.material); const add = m.material.onBeforeCompile; m.material.onBeforeCompile = s => { old(s); add(s); }; m.material.customProgramCacheKey = () => 'leaf'; m.castShadow = false; tile.add(m); }
  for (const e of lampL) e[2] = merge(e[2]);
  const tiles = [-2, -1, 0, 1, 2].map(k => { const c = tile.clone(); c.userData.k = k; c.userData.lamps = lampL.map(([x, z, L]) => { const l = L.clone(); c.add(l); return [x, z, l]; }); scene.add(c); c.traverse(m => { m.frustumCulled = false; if (m.isMesh && !m.castShadow) m.receiveShadow = true; }); return c; });
  return { update(dist, z, cam) { const o = ((dist % P) + P) % P; tiles.forEach(c => { const x = c.userData.k * P - o; c.position.set(x, 0, z); c.visible = x < 68 && x + P > -62; if (cam) for (const [lx, lz, l] of c.userData.lamps) { const X = x + lx, Z = z + lz; l.visible = !((lz > 0 ? cam.z > Z - .6 : cam.z < Z + .6) && Math.abs(X - cam.x * .5) < 8); } }); } };
}
