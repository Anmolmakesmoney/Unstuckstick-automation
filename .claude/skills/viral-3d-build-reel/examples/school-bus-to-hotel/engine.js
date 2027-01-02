// Reusable pieces of the look. Everything is a pure function of time t, so frames are deterministic.
import * as THREE from 'three';
import { pbr } from './materials.js';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const outBack = x => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const HOLO = 0x1dff6a;

export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .75, metalness: 0, ...o });
export function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
// Thin dark ink outline (inverted hull). Use on characters only.
export function ink(o, w = .0065) {
  const targets = []; o.traverse(m => m.isMesh && !m.userData.noInk && targets.push(m));
  for (const m of targets) {
    const im = new THREE.MeshBasicMaterial({ color: 0x140c09, side: THREE.BackSide });
    im.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); };
    im.customProgramCacheKey = () => 'ink' + w;
    const h = new THREE.Mesh(m.geometry, im); h.userData.noInk = true; m.add(h);
  }
  return o;
}
// SIGNATURE MOVE: part flies in as a glowing hologram (Fresnel rim + scan lines), lands, then a light sweep turns it solid.
// Returns update(t). t0 = moment the narrator says the part's name.
export const landAt = (t0, { fly = .45, hold = .35 } = {}) => t0 + hold * .5 + fly * .65;   // moment of contact: put the thud here
export function holoPart(obj, t0, { from = [0, 1.2, .6], fly = .45, hold = .35, solid = .18 } = {}) {
  const home = obj.position.clone(), parts = []; obj.traverse(m => m.isMesh && parts.push(m));
  const u = { t: { value: 0 }, fade: { value: 1 }, col: { value: new THREE.Color(HOLO) } };
  const ghost = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 n,v,w;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;gl_Position.z-=.0006*gl_Position.w;}',
    fragmentShader: 'uniform float t,fade;uniform vec3 col;varying vec3 n,v,w;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.);float s=.5+.5*sin(w.y*90.-t*14.);gl_FragColor=vec4(col*(.7+f*1.1+s*.1),clamp((.15+f*.8+s*.06)*fade,0.,1.));}' });
  for (const m of parts) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 32), new THREE.LineBasicMaterial({ color: new THREE.Color(HOLO).multiplyScalar(1.1), transparent: true, fog: false }));
    const g = new THREE.Mesh(m.geometry, ghost); g.renderOrder = 3; m.add(e, g); Object.assign(m.userData, { real: m.material, cast: m.castShadow, e, g });
  }
  const none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  return t => {
    const dt = t - t0; obj.visible = dt >= 0; if (!obj.visible) return;
    const land = hold * .5 + fly * .65, k = Math.pow(clamp((dt - hold * .5) / (fly * .65)), 2.2), s = clamp((dt - land) / solid), on = dt >= land;
    obj.position.set(home.x + from[0] * (1 - k), home.y + from[1] * (1 - k), home.z + from[2] * (1 - k));
    u.t.value = t; u.fade.value = (1 - s) * (on ? 1.5 : .85 + .15 * Math.sin(dt * 26));
    for (const m of parts) { const d = m.userData; m.material = on ? d.real : none; m.castShadow = on && d.cast; d.e.visible = d.g.visible = s < 1; d.e.material.opacity = 1 - s; }
  };
}
// Original chibi hero: head ~40% of height, glossy dot eyes, thick brows, knit sweater, canvas cap. Recolour/re-hat per channel.
export function hero({ skin = 0xe6b492, top = 0x2f8f9d, hat = 0xb5402c, pants = 0x35435f, boots = 0x7a4a2c, hair = 0x4a2a1a, beanie = false, goggles = 0, beard = false, pom: hasPom = true, bare = false } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const S = pbr('skin', skin, { relief: 1, repeat: [2, 1] }), K = bare ? S : pbr('knit', top, { repeat: [1.7, 1], relief: 5 }), KA = bare ? S : pbr('knit', top, { repeat: [.75, .8], relief: 5 }), RB = bare ? S : pbr('knit', new THREE.Color(top).multiplyScalar(.75).getHex(), { repeat: [2.2, .25], relief: 5 }), C = beanie ? pbr('knit', hat, { repeat: [2.4, .8], relief: 5 }) : pbr('canvas', hat, { repeat: [1.6, 1], relief: 1.4 }), P = bare ? S : pbr('canvas', pants, { relief: 2 }), L = pbr('leather', boots, { relief: 3 }), Hr = pbr('bark', hair, { repeat: [5, 1], relief: 6 });
  body.add(mesh(new THREE.CapsuleGeometry(.2, .2, 14, 36), K, 0, .5, 0));
  const hem = mesh(new THREE.TorusGeometry(.188, .032, 12, 36), RB, 0, .37, 0); hem.rotation.x = Math.PI / 2; const col = mesh(new THREE.TorusGeometry(.115, .042, 12, 32), RB, 0, .705, .01); col.rotation.x = Math.PI / 2; body.add(hem, col); if (bare) { hem.visible = false; col.scale.setScalar(.8); }
  const head = new THREE.Group(); head.position.y = .98; body.add(head);
  const skull = mesh(new THREE.SphereGeometry(.3, 48, 36), S); skull.scale.set(1, .95, .95); head.add(skull);
  const hairM = mesh(new THREE.SphereGeometry(.312, 40, 24, Math.PI * .98, Math.PI * 1.04, 0, Math.PI * .66), Hr); hairM.scale.set(1, .97, .97); head.add(hairM);
  const cap = mesh(new THREE.SphereGeometry(.33, 48, 24, 0, Math.PI * 2, 0, Math.PI * .4), C, 0, .045, -.005); head.add(cap);
  const band = mesh(new THREE.TorusGeometry(.313, .017, 10, 48), C, 0, .148, -.005); band.rotation.x = Math.PI / 2; head.add(band, mesh(new THREE.SphereGeometry(.026, 14, 10), C, 0, .377, 0));
  const bs = new THREE.Shape(); bs.absellipse(0, 0, .235, .21, 0, Math.PI); const bg = new THREE.ExtrudeGeometry(bs, { depth: .014, bevelSize: .008, bevelThickness: .008, bevelSegments: 3, curveSegments: 28 }); bg.rotateX(Math.PI / 2); const brim = mesh(bg, C, 0, .155, .225); brim.rotation.x = .14; if (!beanie) head.add(brim);
  if (beanie) { band.geometry = new THREE.TorusGeometry(.312, .038, 12, 48); band.position.y = .165; cap.position.y = .075; const pom = mesh(new THREE.IcosahedronGeometry(.085, 3), C, 0, .44, 0); if (hasPom) head.add(pom); }
  if (goggles) { const lens = mesh(new THREE.SphereGeometry(.345, 32, 12, Math.PI * .22, Math.PI * .56, Math.PI * .36, Math.PI * .14), new THREE.MeshPhysicalMaterial({ color: goggles, roughness: .08, metalness: .5, clearcoat: 1, side: THREE.DoubleSide }), 0, .085, .012), strap = mesh(new THREE.TorusGeometry(.345, .02, 8, 40), new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: .8 }), 0, .15, 0); strap.rotation.x = Math.PI / 2; strap.scale.z = 1.6; lens.userData.noInk = true; head.add(lens, strap); }
  if (beard) { const b = mesh(new THREE.SphereGeometry(.314, 36, 12, 0, Math.PI, Math.PI * .69, Math.PI * .31), Hr); b.scale.set(1, .97, .97); head.add(b); }
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0d0807, roughness: .12, clearcoat: 1 }), dark = new THREE.MeshStandardMaterial({ color: 0x35160f, roughness: .7 }), eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(.036, 20, 16), black, s * .108, -.012, .268); e.scale.set(.85, 1.35, .5); e.userData.noInk = true; const glint = mesh(new THREE.SphereGeometry(.009, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), .01, .013, .034); glint.userData.noInk = true; e.add(glint); head.add(e); eyes.push(e);
    const b = mesh(new THREE.CapsuleGeometry(.013, .07, 6, 10), Hr, s * .108, .072, .274); b.userData.noInk = true; b.rotation.z = Math.PI / 2; head.add(b); brows.push(b);
    const ear = mesh(new THREE.SphereGeometry(.062, 20, 16), S, s * .298, -.03, 0); ear.scale.set(.6, 1, .8); head.add(ear);
    const blush = mesh(new THREE.CircleGeometry(.045, 20), new THREE.MeshBasicMaterial({ color: 0xe0623f, transparent: true, opacity: .16, depthWrite: false }), s * .172, -.088, .238); blush.rotation.y = s * .62; blush.userData.noInk = true; blush.castShadow = false; head.add(blush);
  }
  const nose = mesh(new THREE.SphereGeometry(.03, 18, 14), S, 0, -.062, .29); nose.userData.noInk = true; head.add(nose);
  const mouth = mesh(new THREE.SphereGeometry(.036, 20, 14), dark, 0, -.145, .252); mouth.userData.noInk = true; head.add(mouth);
  const grin = mesh(new THREE.TorusGeometry(.062, .0125, 8, 24, Math.PI * .8), dark, 0, -.1, .262); grin.rotation.set(.35, 0, Math.PI * 1.1); grin.userData.noInk = true; grin.visible = false; head.add(grin);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * .21, .64, 0); const cuff = mesh(new THREE.TorusGeometry(.057, .024, 10, 24), RB, 0, -.265, 0); cuff.rotation.x = Math.PI / 2; cuff.visible = !bare;
    const th = mesh(new THREE.CapsuleGeometry(.022, .03, 6, 10), S, -s * .05, -.32, .035); th.rotation.z = -s * .6; a.add(mesh(new THREE.CapsuleGeometry(.07, .2, 10, 24), KA, 0, -.14, 0), cuff, mesh(new THREE.SphereGeometry(.068, 22, 18), S, 0, -.335, 0), th); body.add(a); arms.push(a);
    const l = new THREE.Group(); l.position.set(s * .1, .32, 0); const boot = mesh(new THREE.SphereGeometry(.1, 22, 16), bare ? S : L, 0, -.25, .035); boot.scale.set(.9, .8, 1.25); const sole = mesh(new THREE.CylinderGeometry(.092, .098, .03, 24), bare ? L : pbr('leather', 0x2a211c), 0, -.32, .035); sole.scale.z = 1.3; l.add(mesh(new THREE.CapsuleGeometry(.08, .14, 10, 20), P, 0, -.12, 0), boot, sole); body.add(l); legs.push(l);
  }
  ink(g, .0065);
  return { g, body, head, eyes, brows, mouth, grin, arms, legs,
    // mood: -1 determined ... 0 neutral ... 1 surprised; smile 0..1
    face(t, mood = 0, talk = 0, smile = 0) {
      const blink = ((t + 1.6) % 3.1) < .1 ? .1 : 1, up = Math.max(0, mood), dn = Math.max(0, -mood);
      eyes.forEach(e => e.scale.y = 1.35 * blink * (1 + .25 * up - .2 * dn));
      brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (.3 * dn - .22 * up); b.position.y = .072 + .022 * up - .014 * dn; });
      grin.visible = smile > .35 && talk < .2; mouth.visible = !grin.visible; grin.scale.setScalar(.6 + .4 * smile);
      mouth.scale.set(1 - .1 * up + smile * .7, .22 + up * .95 + talk * .8 + smile * .25, .42);
    } };
}
// Point hero arm i (0 = viewer's left) at a world position; the arm stretches a little, like rubber-hose animation.
export function reach(h, i, target, max = 1.7) {
  const a = h.arms[i]; h.body.updateWorldMatrix(true, false); const d = h.body.worldToLocal(target.clone()).sub(a.position), l = d.length();
  a.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); a.scale.y = clamp(l / .335, .75, max);
}
// Camera keys: [t, [pos], [target], fov]. Continuous move, never a hard cut.
export function camAt(keys, t, cam) {
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]], k = smooth((t - a[0]) / (b[0] - a[0]));
  const L = (p, q) => p.map((v, j) => v + (q[j] - v) * k), sway = [Math.sin(t * .9) * .025, Math.sin(t * 1.3) * .018, 0];
  const p = L(a[1], b[1]).map((v, j) => v + sway[j]), q = L(a[2], b[2]); cam.position.set(...p); cam.lookAt(...q);
  cam.fov = a[3] + (b[3] - a[3]) * k; cam.updateProjectionMatrix(); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); // focus distance
}
// Captions: 1-3 words at a time. Current word fades grey->white; key words yellow. Baseline ~72% down.
export function captions(g, W, H, groups, t) {
  const c = groups.findLast(c => t >= c.words[0][0]); if (!c || t > c.end) return;
  const size = W * .062, gap = size * .28; g.font = `800 ${size}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`;
  g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const w = c.words.map(x => g.measureText(x[1]).width), total = w.reduce((a, b) => a + b, 0) + gap * (w.length - 1);
  let x = (W - total) / 2; const y = H * .72;
  c.words.forEach(([ws, txt, key], i) => {
    const k = clamp((t - ws) / .12); if (k > 0) {
      g.globalAlpha = .35 + .65 * k; g.lineWidth = size * .16; g.strokeStyle = 'rgba(20,14,10,.9)'; g.strokeText(txt, x, y);
      g.fillStyle = key ? '#ffd84a' : '#fff'; g.fillText(txt, x, y);
    } x += w[i] + gap;
  }); g.globalAlpha = 1;
}
