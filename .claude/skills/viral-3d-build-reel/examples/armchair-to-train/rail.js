// Railway world: track that can bend, fields, woods, stations, rain, night, sunrise and a snowy Alaska. The train stays near x = 0, the world slides by "dist".
import * as THREE from 'three';
import { pbr } from './materials.js';
import { mesh, clamp } from './engine.js';
import { box, Cards, leafTex } from './set.js';
import { HASH, Puffs, puffTex, merge } from './air.js';
let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
export const RT = .42, JOINT = 4, U = { bend: { value: 0 }, snow: { value: 0 }, wet: { value: 0 }, dist: { value: 0 } };
export const curve = (x, b = U.bend.value) => { const a = Math.abs(x); return b * (a < 18 ? a * a : 36 * a - 324); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BEND = 'float bz(float x){float a=abs(x);return bend*(a<18.?a*a:36.*a-324.);}';
export function worldMat(m, key = '') {   // follows the bend, takes snow on top and darkens in the rain
  const old = m.onBeforeCompile; m.onBeforeCompile = s => { old && old(s); Object.assign(s.uniforms, U);
    s.vertexShader = `uniform float bend;varying vec3 wP,wN;${BEND}\n` + s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);vec3 wn_=objectNormal;
      #ifdef USE_INSTANCING
      mvPosition=instanceMatrix*mvPosition;wn_=mat3(instanceMatrix)*wn_;
      #endif
      vec4 wp_=modelMatrix*mvPosition;wN=mat3(modelMatrix)*wn_;wp_.z+=bz(wp_.x);wP=wp_.xyz;mvPosition=viewMatrix*wp_;gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = `uniform float snow,wet;varying vec3 wP,wN;${HASH}\n` + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      diffuseColor.rgb*=1.-wet*.25;roughnessFactor*=1.-wet*.35;float sk=snow*smoothstep(.2,.6,normalize(wN).y+vn(wP.xz*3.)*.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.98),sk);roughnessFactor=mix(roughnessFactor,.8,sk);`); };
  m.customProgramCacheKey = () => 'rail' + key; return m;
}
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { time: { value: 0 }, gloom: { value: 0 }, night: { value: 0 }, dawn: { value: 0 }, cold: { value: 0 } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform float time,gloom,night,dawn,cold;${HASH}
    void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 hz=mix(mix(vec3(.72,.86,1.02),vec3(1.5,.82,.45),dawn),vec3(.8,.88,1.),cold),mid=mix(mix(vec3(.27,.52,.98),vec3(.62,.5,.72),dawn),vec3(.4,.6,.95),cold);
      vec3 c=mix(hz,mid,smoothstep(0.,.2,y));c=mix(c,mix(vec3(.1,.27,.62),vec3(.2,.32,.62),dawn),smoothstep(.16,.8,y));
      vec2 p=d.xz/(y+.2)*1.1+time*.012;float k=fb(p),e=fb(p+vec2(.14,-.12)),cl=smoothstep(.5,.78,k);vec3 lit=mix(mix(vec3(1.25,1.2,1.12),vec3(1.4,.85,.6),dawn),vec3(.62,.68,.8),smoothstep(-.05,.12,e-k+.02));c=mix(c,lit,cl*.8*smoothstep(.03,.16,y));
      vec3 g=mix(vec3(.3,.34,.4),vec3(.15,.18,.23),smoothstep(0.,.6,y))*(.6+k*.9);c=mix(c,g,gloom);
      vec3 n=mix(vec3(.05,.075,.15),vec3(.012,.02,.055),smoothstep(0.,.5,y));vec2 q=d.xz/(y+.35)*46.;vec2 i=floor(q);float r=hh(i);vec2 f=fract(q)-.5-vec2(hh(i+7.)-.5,hh(i+19.)-.5)*.6;n+=step(.86,r)*smoothstep(.13,.02,length(f))*vec3(1.2,1.25,1.5)*(.6+.4*sin(time*3.+r*60.))*smoothstep(.03,.2,y);
      n+=vec3(1.6,1.55,1.35)*smoothstep(.9993,.9996,dot(d,normalize(vec3(-.35,.42,-.8))))+vec3(.12,.14,.2)*pow(max(dot(d,normalize(vec3(-.35,.42,-.8))),0.),60.);c=mix(c,n,night);gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; s.userData.u = m.uniforms; return s;
}
export function sign(lines, w, h, bg, fg, px = 768) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, px, c.height); g.strokeStyle = fg; g.lineWidth = px * .012; g.strokeRect(px * .02, px * .02, px * .96, c.height - px * .04); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([txt, sz], i) => { let S = c.height * sz; g.font = `800 ${S}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`; const q = g.measureText(txt).width; if (q > px * .88) { S *= px * .88 / q; g.font = `800 ${S}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`; } g.fillText(txt, px / 2, c.height * (i + .5 + .04) / lines.length); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .6 }); }
export function makeWorld(scene) {
  const col = new THREE.Color();
  // ---- ground
  const gm = new THREE.MeshStandardMaterial({ roughness: .95 }); gm.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 wP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `uniform float dist,bend,snow,wet;varying vec3 wP;${HASH}${BEND}
    vec3 land(vec2 p,float px){vec2 q=mat2(.94,.34,-.34,.94)*p+vec2(vn(p*.013)*14.,vn(p*.011+9.)*14.);vec2 c=vec2(q.x/46.,q.y/30.);c.x+=.5*mod(floor(c.y),2.);vec2 i=floor(c),f=fract(c);float h=hh(i+3.),k=hh(i+41.);
      vec3 a=h<.3?vec3(.2,.3,.075):h<.52?vec3(.3,.36,.1):h<.72?vec3(.52,.42,.17):h<.86?vec3(.3,.2,.11):vec3(.14,.24,.07);a*=.8+.4*vn(p*.35)*smoothstep(3.,.3,px)+.2*vn(p*.06);vec2 e=min(f,1.-f)*vec2(46.,30.);float hd=min(e.x,e.y)+vn(p*.8)*.9;return mix(vec3(.05,.095,.03),a,smoothstep(1.,1.8,hd));}\n` + s.fragmentShader.replace('#include <map_fragment>', `vec2 p=vec2(wP.x+dist,wP.z-bz(wP.x));float px=length(fwidth(p));vec3 g=land(p,px);float n1=vn(p*9.),n2=vn(p*2.1),n3=vn(p*31.);
      vec3 gr=mix(vec3(.17,.25,.06),vec3(.36,.36,.13),n2*.65)*(.62+.35*n1+.35*n3*smoothstep(.12,.02,px));g=mix(g,gr,1.-smoothstep(12.,17.,abs(p.y+vn(p*.1)*4.)));
      vec3 st=mix(vec3(.3,.27,.23),vec3(.2,.19,.18),n1)*(.7+.6*n3*smoothstep(.12,.02,px));g=mix(g,st,1.-smoothstep(1.9,2.5,abs(p.y)+n1*.5));g*=1.-wet*.3;g=mix(g,vec3(.84,.89,.97)*(.9+.12*n2),snow*smoothstep(.0,.35,1.-.25*n1));diffuseColor.rgb=g;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.96,.5,wet*n2);'); }; gm.customProgramCacheKey = () => 'land2';
  const gr = mesh(new THREE.PlaneGeometry(1700, 1700).rotateX(-Math.PI / 2), gm); gr.castShadow = false; gr.frustumCulled = false; scene.add(gr);
  // ---- track, one 12 m tile
  const TR = new THREE.Group(), slp = worldMat(pbr('wood', 0x6b5138, { repeat: [1, .4], relief: 6 })), rail = worldMat(new THREE.MeshStandardMaterial({ color: 0x5a4a40, roughness: .55, metalness: .6 })), top = worldMat(new THREE.MeshStandardMaterial({ color: 0xc9d0d6, roughness: .22, metalness: .9 })), bal = worldMat(pbr('ground', 0x958d82, { repeat: [6, 1], relief: 8 }));
  { const s = new THREE.PlaneGeometry(12, 4.6, 24, 8).rotateX(-Math.PI / 2), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const z = Math.abs(p.getZ(i)); p.setX(i, p.getX(i) + 6); p.setY(i, z < 1.3 ? .2 : .2 * (1 - (z - 1.3) / 1.0)); } s.computeVertexNormals(); TR.add(mesh(s, bal)); }
  for (let i = 0; i < 20; i++) TR.add(mesh(box(.24, .16, 2.1, .02), slp, i * .6 + .3, .22, 0));
  for (const z of [-.6, .6]) { for (let j = 0; j < 3; j++) { const x = j * JOINT + JOINT / 2, L = JOINT - .1; const a = (h, w, y, m) => { const g = new THREE.BoxGeometry(L, h, w, 8, 1, 1); TR.add(mesh(g, m, x, y, z)); }; a(.02, .13, .31, rail); a(.08, .03, .35, rail); a(.03, .07, .403, top); for (const s of [-1, 1]) TR.add(mesh(box(.42, .05, .02, .005), rail, j * JOINT, .35, z + s * .026)); } for (let i = 0; i < 20; i++) for (const s of [-1, 1]) TR.add(mesh(new THREE.BoxGeometry(.05, .03, .05), rail, i * .6 + .3, .312, z + s * .075)); }
  const T1 = merge(TR), tracks = Array.from({ length: 16 }, () => { const c = T1.clone(); c.traverse(m => { m.frustumCulled = false; m.castShadow = false; }); scene.add(c); return c; });
  // ---- things beside the line, one 60 m tile
  const T = new THREE.Group(), leaves = new Cards(), needles = new Cards(), bark = worldMat(pbr('bark', 0x7a5b42, { repeat: [2, 3], relief: 6 })), pal = [0x4d7a2a, 0x62882f, 0x3f6b28, 0x8a9a35, 0x577d30], sunV = V(.6, .55, .4).normalize();
  const tree = (x, z, h, n) => { T.add(mesh(new THREE.CylinderGeometry(.08, .2, h * .7, 8), bark, x, h * .35, z)); const B = Array.from({ length: 9 }, () => [V(x + rr(-.8, .8) * h * .27, h * rr(.5, 1.03), z + rr(-.7, .7) * h * .26), h * rr(.14, .23)]); for (const [c, R] of B) for (let k = 0; k < 62; k++) { const o = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(), l = Math.max(0, o.dot(sunV)); col.setHex(pal[n % 5]).offsetHSL(rr(-.02, .02), 0, rr(-.05, .05)).multiplyScalar(.45 + l * .85 + (o.y + 1) * .13); leaves.add(c.clone().addScaledVector(o, R * (.5 + rnd() * .55)), o, rr(.16, .3), col); } };
  const spruce = (x, z, H) => { T.add(mesh(new THREE.CylinderGeometry(.04, .17, H, 7), bark, x, H / 2, z)); for (let k = 0; k < 150; k++) { const f = (k / 150) ** .85, a = k * 2.4, R = (1 - f) * H * .25 + .08, o = V(Math.cos(a), -.45, Math.sin(a)).normalize(), l = Math.max(0, V(o.x, .3, o.z).normalize().dot(sunV)); col.setHex(0x33502f).multiplyScalar(.5 + l * 1.1 + rnd() * .2); needles.add(V(x + o.x * R * .55, H * (.1 + f * .9), z + o.z * R * .55), V(o.x, .5, o.z).normalize(), R * .6 + .07, col, o.negate(), .7); } };
  for (let i = 0; i < 26; i++) { const s = i % 4 ? -1 : 1, x = i * 2.3 + rr(-.6, .6), z = s * (s > 0 ? rr(19, 28) : rr(10, 24)); i % 2 ? spruce(x, z, rr(4.5, 8.5)) : tree(x, z, rr(4.6, 7), i); }
  const post = worldMat(pbr('wood', 0x9c8468, { repeat: [.4, 1], relief: 5 })), wire = worldMat(new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: .6 }));
  for (let i = 0; i < 20; i++) T.add(mesh(box(.12, 1.1, .12, .02), post, i * 3, .55, -8.2)); for (const y of [.45, .85]) for (let i = 0; i < 20; i++) T.add(mesh(new THREE.BoxGeometry(3, .1, .05), post, i * 3 + 1.5, y, -8.2));
  for (let i = 0; i < 3; i++) { T.add(mesh(new THREE.CylinderGeometry(.08, .12, 6.2, 8), post, i * 20 + 4, 3.1, -6.4), mesh(box(.1, .1, 1.5, .01), post, i * 20 + 4, 5.7, -6.4)); for (const z of [-7, -5.8]) for (let k = 0; k < 10; k++) { const sag = q => 5.8 - 1.0 * (1 - (2 * q - 1) ** 2), a = V(i * 20 + 4 + k * 2, sag(k / 10), z), b = V(i * 20 + 6 + k * 2, sag((k + 1) / 10), z), w = mesh(new THREE.CylinderGeometry(.012, .012, a.distanceTo(b), 4), wire); w.position.copy(a).lerp(b, .5); w.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); T.add(w); } }
  const TT = merge(T), lm = leaves.mesh(leafTex(false)), nm = needles.mesh(leafTex(true)); worldMat(lm.material, 'leaf'); worldMat(nm.material, 'leaf'); lm.castShadow = nm.castShadow = false; TT.add(lm, nm);
  const gb = new THREE.PlaneGeometry(.022, 1, 1, 3); gb.translate(0, .5, 0); { const p = gb.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * .9)); p.setZ(i, y * y * .3); } gb.computeVertexNormals(); }
  const o3 = new THREE.Object3D(), blades = new THREE.InstancedMesh(gb, worldMat(new THREE.MeshStandardMaterial({ side: 2, roughness: .9 }), 'blade'), 8000); for (let i = 0; i < 8000; i++) { const s = i % 2 ? -1 : 1; o3.position.set(rnd() * 60, 0, s * (2.5 + rnd() ** 1.8 * 8)); o3.rotation.set(rr(-.3, .3), rnd() * 6.3, rr(-.3, .3)); const h = rr(.12, .34); o3.scale.set(1 + h * 2, h, 1); o3.updateMatrix(); blades.setMatrixAt(i, o3.matrix); blades.setColorAt(i, col.setHex([0x6f8f35, 0x8b9440, 0x557a2b, 0xb0a24e][i % 4]).multiplyScalar(rr(.6, 1.1))); } TT.add(blades);
  const tiles = [0, 1, 2, 3, 4].map(() => { const c = TT.clone(); c.traverse(m => { m.frustumCulled = false; }); scene.add(c); return c; });
  // ---- mountains for the last scene
  const mt = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, transparent: true }); mt.userData.m = m; for (let i = 0; i < 11; i++) { const H = rr(55, 105), R = H * rr(.8, 1.05), g = new THREE.ConeGeometry(R, H, 40, 22, true), p = g.attributes.position, c = []; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(z, x), f = (y + H / 2) / H, w = 1 + (1 - f) * .0 + .2 * Math.sin(a * 5 + i) * (1 - f) + .13 * Math.sin(a * 11 + i * 2 + f * 9) + .06 * Math.sin(a * 23 + f * 21); p.setXYZ(k, x * w, y + 3 * Math.sin(a * 7 + f * 12) * (1 - f), z * w); const sn = f + .12 * Math.sin(a * 9 + i) + .06 * Math.sin(a * 21) > .32; col.set(sn ? 0xeaf1fb : 0x5b6878); c.push(col.r, col.g, col.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const q = new THREE.Mesh(g, m); q.position.set(-230 + i * 46 + rr(-12, 12), H / 2 - 4, -210 - (i % 3) * 38); mt.add(q); } scene.add(mt); }
  // ---- clouds, rain, snow
  const fair = []; for (let c = 0; c < 40; c++) { const x = rr(0, 520), z = rr(-190, -50), y = rr(30, 70), S = rr(6, 13); for (let i = 0; i < 7; i++) fair.push([x + rr(-1.3, 1.3) * S, y + rr(-.15, .3) * S, z + rr(-.8, .8) * S, S * rr(.55, 1.1), Math.floor(rnd() * 4), rr(.7, .9)]); } const F = new Puffs(fair, 520, puffTex()); scene.add(F.mesh);
  const inst = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.renderOrder = 6; q.userData.p = Array.from({ length: n }, () => [rnd() * 26, rnd() * 9, rr(-6, 11), rnd() * 6.3, rr(.6, 1.4)]); scene.add(q); return q; };
  const rain = inst(new THREE.PlaneGeometry(.011, .6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.75, .82, .95), transparent: true, opacity: .4, depthWrite: false, side: 2, fog: false }), 1100), flakes = inst(new THREE.CircleGeometry(.026, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.18, 1.25), transparent: true, opacity: .85, depthWrite: false, side: 2, fog: false }), 900);
  const inside = (x, z, boxes) => boxes.some(([a, b, y]) => x > a && x < b && Math.abs(z) < 1.5);
  return { F, update(t, { dist, vel, rain: ra, snowfall, cam, fogC, near, far, night, alaska, roofs }) {
    U.dist.value = dist; const o = dist % 12, k0 = dist % 60; tracks.forEach((c, i) => c.position.x = (i - 6) * 12 - o); tiles.forEach((c, i) => c.position.x = (i - 2) * 60 - k0);
    F.mesh.visible = ra < .95 && night < .95; if (F.mesh.visible) { F.update(dist * .5, cam); const u = F.m.uniforms; u.fogC.value.copy(fogC); u.near.value = near; u.far.value = far * 1.3; u.op.value = (1 - ra) * (1 - night); }
    mt.visible = alaska > .01; mt.userData.m.opacity = alaska; mt.position.x = 0;
    const put = (m, on, fall, sw) => { m.visible = on > .02; if (!m.visible) return; m.userData.p.forEach(([x, y, z, r, k], i) => { let X = (x - dist * 1 + sw * Math.sin(t * 1.3 + r)) % 26; if (X < 0) X += 26; let Y = (y - t * fall * k) % 9; if (Y < 0) Y += 9; X += cam.x * .6 - 13; const hid = inside(X, z, roofs) && Y < 3.95; o3.position.set(X, Y, z); o3.rotation.set(0, sw ? r : Math.atan2(cam.x - X, cam.z - z), sw ? 0 : -clamp(vel / 20, 0, .8)); o3.scale.setScalar(i / m.count < on && !hid ? k : 0); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); m.instanceMatrix.needsUpdate = true; };
    put(rain, ra, 11, 0); put(flakes, snowfall, 1.1, .4);
  } };
}
