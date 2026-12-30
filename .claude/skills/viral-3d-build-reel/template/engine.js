// Reusable pieces of the look. Everything is a pure function of time t, so frames are deterministic.
import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const outBack = x => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const HOLO = 0x1dff6a;

export function noiseTex(base, vary = 18, size = 256, stripes = 0) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
  const d = g.getImageData(0, 0, size, size); let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.data.length; i += 4) {
    const y = Math.floor(i / 4 / size), n = (rnd() - .5) * vary + (stripes ? Math.sin(y / size * Math.PI * 2 * stripes) * vary * .6 : 0);
    for (let k = 0; k < 3; k++) d.data[i + k] = clamp(d.data[i + k] + n, 0, 255);
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .75, metalness: 0, ...o });
export function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
// Thin dark ink outline (inverted hull). Use on characters only.
export function ink(o, w = .012) {
  const targets = []; o.traverse(m => m.isMesh && !m.userData.noInk && targets.push(m));
  for (const m of targets) {
    const im = new THREE.MeshBasicMaterial({ color: 0x1b1412, side: THREE.BackSide });
    im.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); };
    im.customProgramCacheKey = () => 'ink' + w;
    const h = new THREE.Mesh(m.geometry, im); h.userData.noInk = true; m.add(h);
  }
  return o;
}
// SIGNATURE MOVE: part flies in as a green glowing hologram, lands, then turns solid.
// Returns update(t). t0 = moment the narrator says the part's name.
export function holoPart(obj, t0, { from = [0, 1.2, .6], fly = .45, hold = .35, solid = .3 } = {}) {
  const home = obj.position.clone(), parts = [];
  obj.traverse(m => m.isMesh && parts.push(m));
  for (const m of parts) {
    m.userData.real = m.material;
    m.userData.ghost = new THREE.MeshBasicMaterial({ color: HOLO, transparent: true, opacity: .3, depthWrite: false, toneMapped: false, fog: false });
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), new THREE.LineBasicMaterial({ color: HOLO, transparent: true, toneMapped: false, fog: false }));
    m.add(e); m.userData.edges = e;
  }
  return t => {
    const dt = t - t0; obj.visible = dt >= 0; if (!obj.visible) return;
    const k = outBack(dt / fly), s = clamp((dt - fly - hold) / solid);
    obj.position.set(home.x + from[0] * (1 - k), home.y + from[1] * (1 - k), home.z + from[2] * (1 - k));
    for (const m of parts) {
      m.material = dt < fly + hold ? m.userData.ghost : m.userData.real;
      m.castShadow = dt >= fly + hold;
      m.userData.ghost.opacity = .26 + .16 * Math.sin(dt * 18) ** 2;
      m.userData.edges.visible = s < 1; m.userData.edges.material.opacity = 1 - s;
    }
  };
}
// Original chibi hero: head is ~40% of height, dot eyes, thick brows. Recolour/re-hat per channel.
export function hero({ skin = 0xe9b48c, top = 0x2f8f9d, hat = 0xc8452f, pants = 0x2b3350, boots = 0xd9d3c4 } = {}) {
  const g = new THREE.Group(), M = c => mat(c, { roughness: .85 });
  const body = new THREE.Group(); g.add(body);
  body.add(mesh(new THREE.CapsuleGeometry(.2, .2, 8, 20), M(top), 0, .5, 0));
  const head = new THREE.Group(); head.position.y = .98; body.add(head);
  const skull = mesh(new THREE.SphereGeometry(.3, 32, 24), M(skin)); skull.scale.set(1, .95, .95); head.add(skull);
  const cap = mesh(new THREE.SphereGeometry(.325, 32, 16, 0, Math.PI * 2, 0, Math.PI * .46), M(hat), 0, .05, 0); head.add(cap);
  const brim = mesh(new THREE.CylinderGeometry(.24, .24, .03, 24), M(hat), 0, .08, .24); brim.scale.z = .8; head.add(brim);
  const black = new THREE.MeshBasicMaterial({ color: 0x1a1210 }), eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(.034, 12, 12), black, s * .105, -.02, .275); e.scale.set(.8, 1.35, .5); e.userData.noInk = true; head.add(e); eyes.push(e);
    const b = mesh(new THREE.BoxGeometry(.1, .024, .03), black, s * .105, .062, .285); b.userData.noInk = true; head.add(b); brows.push(b);
    head.add(mesh(new THREE.SphereGeometry(.06, 12, 12), M(skin), s * .295, -.03, 0));
  }
  const mouth = mesh(new THREE.SphereGeometry(.035, 12, 12), black, 0, -.14, .262); mouth.userData.noInk = true; head.add(mouth);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * .22, .64, 0); a.add(mesh(new THREE.CapsuleGeometry(.07, .2, 6, 12), M(top), 0, -.14, 0), mesh(new THREE.SphereGeometry(.075, 12, 12), M(skin), 0, -.32, 0)); body.add(a); arms.push(a);
    const l = new THREE.Group(); l.position.set(s * .1, .32, 0); l.add(mesh(new THREE.CapsuleGeometry(.08, .14, 6, 12), M(pants), 0, -.12, 0), mesh(new THREE.SphereGeometry(.1, 12, 10), M(boots), 0, -.27, .04)); body.add(l); legs.push(l);
  }
  ink(g);
  return { g, body, head, eyes, brows, mouth, arms, legs,
    // mood: -1 angry … 0 neutral … 1 surprised
    face(t, mood = 0, talk = 0) {
      const blink = ((t + 1.6) % 3.1) < .1 ? .1 : 1;
      eyes.forEach(e => e.scale.y = 1.35 * blink * (1 + .25 * Math.max(0, mood)));
      brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * -.35 * Math.min(0, mood) * -1; b.position.y = .062 + .04 * Math.max(0, mood); });
      mouth.scale.set(1 + .2 * Math.abs(mood), .25 + Math.max(0, mood) + talk * .8, .4);
    } };
}
// Camera keys: [t, [pos], [target], fov]. Continuous move, never a hard cut.
export function camAt(keys, t, cam) {
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]], k = smooth((t - a[0]) / (b[0] - a[0]));
  const L = (p, q) => p.map((v, j) => v + (q[j] - v) * k), sway = [Math.sin(t * .9) * .025, Math.sin(t * 1.3) * .018, 0];
  const p = L(a[1], b[1]).map((v, j) => v + sway[j]); cam.position.set(...p); cam.lookAt(...L(a[2], b[2]));
  cam.fov = a[3] + (b[3] - a[3]) * k; cam.updateProjectionMatrix();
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
