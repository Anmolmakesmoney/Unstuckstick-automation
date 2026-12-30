// Ski-lift rescue: a drama story (not a build). Word times come from the ElevenLabs result (+.9 s silence inserted at 25.0).
import * as THREE from 'three';
import { mesh, holoPart, hero, reach, ramp, clamp, HOLO } from './engine.js';
import { pbr } from './materials.js';
import { box, height, LIFT, cableY, netMat } from './set.js';
export const DURATION = 37.2;
const say = (end, ...words) => ({ end, words });
export const CAPTIONS = [
  say(.92, [0, "THEY'RE"], [.28, 'SHOUTING']), say(1.55, [.64, 'AT'], [.8, 'THIS'], [.96, 'DAD', 1]), say(3.05, [1.6, 'TO DROP'], [1.84, 'HIS'], [2.08, 'OWN SON', 1]),
  say(3.88, [3.12, 'HIS'], [3.36, '8-YEAR-OLD', 1]), say(5.3, [3.92, 'SLIPPED'], [4.24, 'OFF A'], [4.48, 'SKI LIFT']), say(6.12, [5.36, "NOW HE'S"], [5.8, 'HANGING']), say(7.2, [6.16, 'BY'], [6.48, 'ONE ARM', 1]),
  say(7.82, [7.28, '20'], [7.6, 'FEET', 1]), say(8.85, [7.84, 'ABOVE'], [8.08, 'THE SNOW']), say(9.48, [8.96, 'DAD'], [9.28, "CAN'T"]), say(10.33, [9.52, 'PULL HIM'], [9.84, 'UP']), say(10.94, [10.36, 'AND HIS'], [10.64, 'GRIP']), say(11.95, [10.96, 'IS'], [11.12, 'SLIPPING', 1]),
  say(12.6, [12.0, 'DOWN'], [12.16, 'BELOW']), say(13.52, [12.64, 'A'], [12.84, '14-YEAR-OLD', 1]), say(13.96, [13.6, 'SPOTS'], [13.84, 'AN']), say(15.12, [14.0, 'ORANGE', 1], [14.32, 'SAFETY'], [14.76, 'NET']),
  say(15.8, [15.16, 'HE AND'], [15.36, 'HIS'], [15.52, 'FRIENDS']), say(16.45, [15.84, 'GRAB'], [16.16, 'IT']), say(17.0, [16.52, 'STRETCH'], [16.72, 'IT'], [16.88, 'OUT']), say(17.65, [17.04, 'UNDER'], [17.2, 'THE'], [17.4, 'BOY']), say(18.36, [17.68, 'AND'], [17.88, 'THROW'], [18.16, 'PADDING', 1]), say(19.2, [18.4, 'ON'], [18.56, 'TOP']),
  say(19.98, [19.24, 'THEN'], [19.36, 'THEY'], [19.52, 'YELL']), say(20.82, [20.12, 'TRUST'], [20.4, 'US', 1]), say(21.7, [20.88, 'LET'], [21.04, 'GO!', 1]), say(23.0, [21.92, 'DAD'], [22.16, 'LOOKS'], [22.56, 'DOWN']), say(24.03, [23.88, 'AND'], [23.96, 'HE']), say(25.1, [24.08, 'LETS'], [24.4, 'GO', 1]),
  say(27.16, [26.39, 'THEY'], [26.54, 'CATCH'], [26.74, 'HIM', 1]), say(27.9, [27.22, 'NOT'], [27.62, 'ONE']), say(28.8, [27.94, 'INJURY', 1]), say(29.98, [28.86, 'THIS'], [29.06, 'REALLY'], [29.46, 'HAPPENED']), say(30.7, [30.02, 'IN'], [30.34, 'CANADA', 1]), say(31.95, [30.74, 'IN'], [30.94, '2019', 1]),
  say(32.76, [31.98, 'AND THE'], [32.22, 'SKI'], [32.42, 'RESORT']), say(33.42, [32.79, 'GAVE'], [32.98, 'THOSE'], [33.14, 'KIDS']), say(35.0, [33.46, 'FREE', 1], [33.78, 'SEASON'], [34.38, 'PASSES']), say(35.98, [35.1, 'SO'], [35.54, 'WOULD'], [35.74, 'YOU']), say(37.1, [35.86, 'HAVE'], [36.02, 'LET'], [36.22, 'GO?', 1]),
];
CAPTIONS.forEach((c, i) => { const n = CAPTIONS[i + 1]; if (n && c.end > n.words[0][0]) c.end = n.words[0][0]; });
export const CAMERA = [
  [0, [2.7, 6.9, 3.7], [1.0, 4.5, 0], 44], [2.9, [3.0, 5.5, 4.3], [.95, 4.85, 0], 42], [5.4, [2.3, 5.0, 3.3], [1.1, 4.85, 0], 40], [7.6, [4.0, 3.3, 9.6], [1.15, 2.95, 0], 44], [8.7, [3.6, 3.7, 8.6], [1.1, 3.4, 0], 44],
  [10.0, [1.6, 5.4, 4.0], [.95, 5.0, 0], 42], [11.7, [2.0, 5.1, 3.7], [1.2, 4.88, .1], 42], [13.0, [-1.0, 1.3, 4.6], [-1.1, .95, 0], 42], [14.7, [-1.7, 1.5, 5.8], [-2.0, .75, 0], 42], [16.7, [2.3, 2.9, 7.4], [1.35, .75, 0], 46],
  [19.1, [2.7, 3.2, 6.9], [1.4, .7, 0], 46], [20.2, [2.7, .8, 6.6], [1.35, 2.5, 0], 50], [21.6, [2.5, .75, 6.2], [1.3, 2.7, 0], 50], [22.8, [2.0, 4.9, 4.0], [1.1, 4.95, 0], 42], [24.3, [2.2, 5.5, 3.9], [1.2, 4.6, 0], 42],
  [26.1, [2.3, 2.3, 6.9], [1.4, 1.0, 0], 46], [28.2, [1.9, 1.9, 6.5], [1.4, .8, 0], 46], [30.3, [1.6, 1.8, 7.8], [1.4, 1.4, -.6], 46], [32.6, [1.3, 1.7, 7.7], [1.4, 1.3, -.4], 46], [34.7, [1.2, 1.8, 7.8], [1.4, 1.35, -.2], 46], [36.1, [2.3, 6.0, 4.0], [.75, 5.1, 0], 42], [37.2, [1.8, 5.7, 3.4], [.7, 5.15, 0], 42],
];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function chair() {
  const g = new THREE.Group(), st = pbr('steel', 0xc9ced4, { relief: 1 }), pad = pbr('leather', 0x23344d, { repeat: [3, 1], relief: 3 }), dk = pbr('plastic', 0x23272d);
  const tube = (pts, r = .035) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .2), 60, r, 12), st);
  g.add(mesh(box(.16, .22, .42, .04), dk, 0, 0, 0), tube([[0, -.05, 0], [0, -.5, -.02], [0, -1.0, -.3], [0, -1.7, -.42], [0, -2.25, -.4]], .045));
  g.add(tube([[-.98, -2.2, -.38], [-.4, -2.16, -.4], [.4, -2.16, -.4], [.98, -2.2, -.38]]));
  for (const s of [-1, 1]) g.add(tube([[s * .98, -2.2, -.38], [s * .98, -2.55, -.36], [s * .98, -2.86, -.28], [s * .98, -2.88, .26]]));
  for (let i = 0; i < 3; i++) { const x = (i - 1) * .63; g.add(mesh(box(.6, .1, .56, .045), pad, x, -2.76, 0), mesh(box(.6, .46, .09, .04), pad, x, -2.44, -.32)); }
  g.add(mesh(box(1.9, .04, .5, .01), st, 0, -2.84, 0)); return g;
}
function label(w, h, draw, px = 512) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const LEAF = [[0, -100], [18, -66], [38, -76], [30, -30], [52, -52], [58, -38], [84, -42], [74, -14], [90, -6], [48, 28], [54, 44], [6, 38], [8, 84], [-8, 84], [-6, 38], [-54, 44], [-48, 28], [-90, -6], [-74, -14], [-84, -42], [-58, -38], [-52, -52], [-30, -30], [-38, -76], [-18, -66]];
export function build(scene, { fence }) {
  const HP = Math.PI / 2, BX = 1.42, BZ = .15;
  const lift = chair(); lift.position.set(LIFT.x, LIFT.top - .02, LIFT.z); scene.add(lift);
  for (const [d, off] of [[7.5, 0], [15, 0], [22.5, 0], [4.5, 2.6], [12, 2.6], [19.5, 2.6]]) { const c = chair(); c.position.set(LIFT.dx * d + off, cableY(d) - .02, LIFT.dz * d); c.rotation.y = off ? Math.PI : 0; scene.add(c); }
  // cast
  const dad = hero({ top: 0x24508f, hat: 0xb5402c, pants: 0x2a2f3a, boots: 0x2c2f36, beanie: true, beard: true }); dad.g.position.set(.44, -2.92, .06); lift.add(dad.g);
  const ski = c => { const g = new THREE.Group(), m = pbr('paint', c, { relief: 1, repeat: [1, 3] }), tip = mesh(box(.11, .022, .26, .01), m, 0, .045, .82); tip.rotation.x = -.38; g.add(mesh(box(.11, .022, 1.4, .01), m, 0, 0, .05), tip, mesh(box(.09, .05, .24, .015), pbr('plastic', 0x202226), 0, .03, 0)); return g; };
  dad.legs.forEach((l, i) => { l.rotation.x = -1.0; const s = ski(0xd7352b); s.position.set(0, -.36, .05); s.rotation.x = .75; s.rotation.y = i ? .06 : -.06; l.add(s); });
  const boy = hero({ top: 0xd8301f, hat: 0xf0b323, pants: 0x27406b, boots: 0x3a3f4a, hair: 0x6b3d1e, beanie: true }), S = .8; boy.g.scale.setScalar(S); scene.add(boy.g);
  const net0 = [BX, 0, BZ], W = 2.0, D = 1.9;
  const crew = [ // [look, start x z, hold x z, scale]
    [{ top: 0x2f8d55, hat: 0x1c6f88, pants: 0x3b3f4c, beanie: true, goggles: 0xff8a1f }, [-1.25, .1], [-1.4, .1], 1],
    [{ top: 0x7a4fb0, hat: 0xe8e2d2, pants: 0x24344f, beanie: true, skin: 0xc98d66, hair: 0x24150e }, [-.6, -1.9], [-.78, -1.36], .97],
    [{ top: 0x18a0a6, hat: 0xd9512c, pants: 0x4a3a34, beanie: true, goggles: 0x3aa0ff, skin: 0xf0c3a2, hair: 0xb06a2c }, [3.1, -1.5], [.78, -1.36], .97],
    [{ top: 0xf0a020, hat: 0x2d3e6b, pants: 0x2d3038, beanie: true, skin: 0x9c6544, hair: 0x1a100b }, [3.3, .5], [1.4, .1], 1],
    [{ top: 0x3c4657, hat: 0x7d1f2c, pants: 0x20242c, beanie: true, beard: true, hair: 0x8a8078 }, [1.1, -2.7], [0, -1.42], 1.16],
  ].map(([look, a, b, s], i) => { const h = hero(look); h.g.scale.setScalar(s); scene.add(h.g); return { h, i, s, a: V(a[0], 0, a[1]), b: V(BX + b[0], 0, BZ + b[1]), rim: V(clamp(b[0], -W / 2, W / 2), 0, clamp(b[1], -D / 2, D / 2)) }; });
  // held net: sags, takes the hit and bounces; rope rim stays in the hands
  const held = new THREE.Group(); scene.add(held); const ng = new THREE.PlaneGeometry(W, D, 40, 36); ng.rotateX(-HP); const np = ng.attributes.position, nx = np.array.slice(), rope = pbr('knit', 0xff7a22, { repeat: [6, .3], relief: 6 });
  const cloth = mesh(ng, netMat(W * 6, D * 6)); held.add(cloth); for (const s of [-1, 1]) { const a = mesh(new THREE.CylinderGeometry(.022, .022, W, 10), rope, 0, 0, s * D / 2), b = mesh(new THREE.CylinderGeometry(.022, .022, D, 10), rope, s * W / 2, 0, 0); a.rotation.z = HP; b.rotation.x = HP; held.add(a, b); }
  const sagAt = (x, z) => (1 - (2 * x / W) ** 2) * (1 - (2 * z / D) ** 2);
  const pads = new THREE.Group(), pm = [pbr('canvas', 0x1f63b8, { relief: 3 }), pbr('canvas', 0xf1c21b, { relief: 3 })]; for (let i = 0; i < 2; i++) { const p = mesh(box(.56, .14, .95, .065), pm[i], (i - .5) * .58, 0, 0); pads.add(p); for (const z of [-.26, .26]) { const s = mesh(box(.575, .148, .06, .02), pbr('leather', 0x24272d), (i - .5) * .58, .004, z); pads.add(s); } } const padHome = new THREE.Group(); padHome.add(pads); scene.add(padHome); padHome.position.set(BX, 0, BZ);
  const hNet = holoPart(held, 16.0, { from: [-3.6, .5, -.9], fly: .6, hold: .3 }), hPad = holoPart(pads, 17.8, { from: [1.6, 2.0, -1.2], fly: .5, hold: .25 });
  // 20 ft measuring line
  const green = new THREE.MeshBasicMaterial({ color: new THREE.Color(HOLO).multiplyScalar(1.2), transparent: true, fog: false }), ruler = new THREE.Group(), rl = new THREE.Mesh(new THREE.BoxGeometry(.045, 1, .045), green); ruler.add(rl); const ticks = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(new THREE.BoxGeometry(i % 4 ? .18 : .5, .04, .04), green); ruler.add(m); return m; });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .55), new THREE.MeshBasicMaterial({ transparent: true, fog: false, map: label(1.15, .55, (g, w, h) => { g.fillStyle = 'rgba(6,30,14,.82)'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 40); g.fill(); g.lineWidth = 9; g.strokeStyle = '#1dff6a'; g.stroke(); g.fillStyle = '#eafff0'; g.font = `800 ${h * .62}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('20 FT', w / 2, h * .54); }) })); ruler.add(tag); scene.add(ruler);
  // sign + passes
  const wood = pbr('wood', 0x9a6a3e, { repeat: [.5, 1], relief: 5 }), sign = new THREE.Group();
  const face = label(2.3, 1.05, (g, w, h) => { g.fillStyle = '#f3efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8202c'; g.fillRect(0, 0, w * .3, h); g.save(); g.translate(w * .15, h * .52); g.scale(h * .0036, h * .0036); g.fillStyle = '#fff'; g.beginPath(); LEAF.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); g.restore(); g.fillStyle = '#20304a'; g.textAlign = 'center'; g.font = `800 ${h * .31}px Arial`; g.fillText('CANADA', w * .65, h * .47); g.fillStyle = '#c8202c'; g.font = `800 ${h * .36}px Arial`; g.fillText('2019', w * .65, h * .86); }, 1024);
  sign.add(mesh(box(2.5, 1.22, .1, .04), wood, 0, 2.55, 0), mesh(new THREE.PlaneGeometry(2.3, 1.05), new THREE.MeshStandardMaterial({ map: face, roughness: .7 }), 0, 2.55, .056)); for (const s of [-1, 1]) sign.add(mesh(new THREE.CylinderGeometry(.06, .07, 2.9, 12), wood, s * .95, 1.4, -.08)); sign.position.set(BX, 0, -2.9); sign.scale.setScalar(1.17); scene.add(sign); const hSign = holoPart(sign, 30.1, { from: [0, 2.2, 0] });
  const cardTex = label(.5, .66, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#2a86d8'); k.addColorStop(1, '#bfe4ff'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, h * .72); g.lineTo(w * .32, h * .38); g.lineTo(w * .5, h * .56); g.lineTo(w * .7, h * .32); g.lineTo(w, h * .7); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#ff5a12'; g.fillRect(0, h * .74, w, h * .26); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${h * .15}px Arial`; g.fillText('SEASON', w / 2, h * .17); g.fillText('PASS', w / 2, h * .31); g.font = `800 ${h * .2}px Arial`; g.fillText('FREE', w / 2, h * .94); });
  const cards = crew.slice(0, 4).map(c => { const o = new THREE.Group(), g = new THREE.Group(); g.add(mesh(box(.46, .62, .03, .015), pbr('plastic', 0xf4f4f4)), mesh(new THREE.PlaneGeometry(.42, .57), new THREE.MeshStandardMaterial({ map: cardTex, roughness: .4 }), 0, 0, .017)); const hole = mesh(new THREE.TorusGeometry(.035, .01, 8, 18), pbr('steel', 0xc0c4c8), 0, .33, 0); g.add(hole); o.add(g); scene.add(o); return { o, u: holoPart(g, 33.3 + c.i * .14, { from: [0, 1.3, 0], fly: .4, hold: .2, solid: .3 }) }; });
  // snowfall + landing puff
  const N = 900, sp = new Float32Array(N * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const dot = label(1, 1, (g, w) => { const k = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); k.addColorStop(0, '#fff'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, w, w); }, 64);
  const flakes = new THREE.Points(sg, new THREE.PointsMaterial({ map: dot, size: .06, transparent: true, opacity: .8, depthWrite: false })); flakes.frustumCulled = false; scene.add(flakes);
  const P = 90, pp = new Float32Array(P * 3), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const puffM = new THREE.PointsMaterial({ map: dot, size: .2, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff }), puff = new THREE.Points(pg, puffM); puff.frustumCulled = false; scene.add(puff);
  const GO = 24.38, HIT = 26.1, tmp = V(), grip = V(), hand = V();
  const local = V(-.46, 1.03, .05); // where the boy's held hand sits in his own space
  return t => {
    // chair sways; Dad's pull and every slip shake it
    const pull = ramp(t, 9.2, 9.7) * (1 - ramp(t, 10.1, 10.35)), slip = ramp(t, 11.1, 11.25) * .5 + ramp(t, 11.55, 11.7) * .5, jolt = [[.05, .5], [10.35, .6], [11.2, .7], [11.65, .7], [GO + .05, 1]].reduce((s, [a, k]) => s + (t > a ? k * Math.exp(-(t - a) * 2.2) * Math.sin((t - a) * 9) : 0), 0);
    lift.rotation.z = Math.sin(t * 1.15) * .022 + jolt * .02; lift.rotation.x = Math.sin(t * .9 + 1) * .03; lift.updateMatrixWorld(true);
    const free = t >= GO, k = clamp((t - GO) / (HIT - GO)), hit = t >= HIT, tau = Math.max(0, t - HIT), down = ramp(t, 28.3, 29.1), rimY = .8 - .68 * down;
    const wave = hit ? .62 * Math.exp(-tau * 2.1) * Math.sin(tau * 6.5) : 0, sag = (.1 + .1 * ramp(t, 18.1, 18.5) + (hit ? .13 * clamp(tau * 5) : 0) + wave) * (1 - down * .85);
    const padY = rimY - sag * .84 + .12;
    // grip point: just past the right end of the seat
    lift.localToWorld(grip.set(1.14, -2.84 + pull * .13 - slip * .03, .2)); const swing = Math.sin(t * 2.1) * .1 + jolt * .09;
    const hang = V(grip.x, grip.y - slip * .1, grip.z);
    boy.g.rotation.set(0, .1, .06 + swing); const off = local.clone().multiplyScalar(S).applyEuler(boy.g.rotation); const hp = hang.clone().sub(off); hp.y += pull * .05;
    if (!free) boy.g.position.copy(hp);
    else { // slow-motion fall, then riding the net
      const e = k ** 1.75, end = V(BX, padY - .06, BZ + .05); boy.g.position.set(hp.x + (end.x - hp.x) * e, hit ? end.y : hp.y + (end.y - hp.y) * e, hp.z + (end.z - hp.z) * e);
      const sit = clamp(k * 1.3 - .3); boy.g.rotation.set(-.42 * sit * (1 - .75 * ramp(t, 27.2, 27.7)), .1, (.06 + swing) * (1 - k) - .1 * Math.sin(k * 3.1)); boy.g.position.y -= .0 * sit;
    }
    const seat = free ? clamp(k * 1.3 - .3) : 0, joy = ramp(t, 27.2, 27.6);
    boy.legs.forEach((l, i) => { l.rotation.x = -1.35 * seat + (free ? 0 : Math.sin(t * 6.5 + i * 3) * .45); l.rotation.z = (i ? 1 : -1) * .16 * seat; });
    boy.g.updateMatrixWorld(true);
    const flail = free ? 1 - joy : 1; boy.arms.forEach((a, i) => { a.scale.y = 1; a.rotation.set(0, 0, (i ? 1 : -1) * (i || free ? 1.7 * flail + Math.sin(t * 9 + i * 2) * .3 * flail + joy * (2.55 + Math.sin(t * 10 + i) * .22 * (1 - ramp(t, 34.5, 35))) : 0)); });
    if (!free) reach(boy, 0, hang, 1.9);
    boy.face(t, 1 - joy, 0, joy); boy.head.rotation.set(free ? -.1 : -.12 + .1 * Math.sin(t), free ? 0 : -.28 + .1 * Math.sin(t * 1.4), free ? 0 : -.1);
    // Dad: leans over the edge, strains, slips, looks down, lets go; at the end he stares at his empty hand, then at us
    const after = ramp(t, GO + .1, GO + .6), calm = ramp(t, 26.7, 27.3), look = ramp(t, 21.95, 22.4), ask = ramp(t, 35.0, 35.7);
    dad.body.rotation.set(.1 + .12 * look - .1 * pull, 0, -.46 - .05 * look + .1 * pull + .34 * calm); dad.g.updateMatrixWorld(true);
    if (!free) reach(dad, 1, hang, 1.75); else { const h2 = grip.clone().add(V(.02, -.12 * Math.sin(after * 3.14), .05)); if (calm < 1) reach(dad, 1, h2, 1.75); if (calm > 0) { dad.arms[1].scale.y = 1; dad.arms[1].rotation.set(-1.25 * ask, 0, 2.3 * calm * (1 - ask) + .35 * ask + Math.sin(t * 8) * .15 * calm * (1 - ask)); } }
    lift.localToWorld(tmp.set(-.12, -2.2, -.3)); reach(dad, 0, tmp, 1.6);
    const strain = Math.sin(t * 24) * .012 * (1 - after);
    dad.head.rotation.set(.22 + .2 * look * (1 - calm) - .22 * calm + strain, .45 * (1 - calm) + .22 * ask, .3 * (1 - calm) + .05 * calm + strain);
    dad.face(t, (t > 9 && t < 10.3) ? -1 : 1 - calm * (1 - .35 * ask), 0, calm * (1 - .6 * ask)); dad.legs.forEach((l, i) => l.rotation.x = -1.0 + Math.sin(t * 2.2 + i * 2) * .1);
    // crew: shout from the ground, run to the net, hold, brace, cheer
    crew.forEach(({ h, i, s, a, b, rim }) => {
      const spot = i === 0 ? ramp(t, 13.2, 13.6) * (1 - ramp(t, 15.1, 15.5)) : 0, run = ramp(t, 15.15 + i * .08, 16.35 + i * .08), go = run > 0 && run < 1, hold = ramp(t, 16.3, 16.6) * (1 - ramp(t, 28.5, 29)), cheer = ramp(t, 28.6 + i * .06, 29.1 + i * .06), brace = hit ? Math.exp(-tau * 3) * Math.sin(Math.min(1, tau * 5) * 1.57) : 0;
      const x = a.x + (b.x - a.x) * run, z = a.z + (b.z - a.z) * run, hop = go ? Math.abs(Math.sin(t * 11 + i)) * .07 : cheer * Math.max(0, Math.sin(t * 8 + i * 1.3)) * .1 * (1 - ramp(t, 33, 33.4)); h.g.position.set(x, height(x, z) + hop, z);
      const f0 = Math.atan2(BX - x, BZ - z), fence1 = Math.atan2(-3.1 - x, .6 - z), cam = Math.atan2(1.4 - x, 7.5 - z); let f = f0 + (i === 0 ? 0 : 0); if (spot) f = f0 + (fence1 + .45 - f0) * spot; f += (((cam - f + 9.4248) % 6.2832) - 3.1416) * cheer * .85; h.g.rotation.y = f;
      h.body.rotation.x = (go ? .22 : 0) + .1 * hold + .28 * brace; h.legs.forEach((l, j) => l.rotation.x = go ? Math.sin(t * 22 + j * 3.14 + i) * .75 : -.1 * hold - .28 * brace);
      const up = -.42 * (1 - spot) * (1 - run) - .5 * hold * (1 - ramp(t, 25.4, 26.1)) * ramp(t, 19, 19.4) + .28 * hold * ramp(t, 26, 26.3); h.head.rotation.set(up, spot * .1 + (i === 0 && t < 13.4 ? -.45 * (1 - spot) : 0), Math.sin(t * 1.7 + i) * .05);
      const yell = (t < 3 || (t > 19.5 && t < 21.5)) ? .5 + .5 * Math.sin(t * 17 + i * 2) : 0; h.face(t, cheer + ramp(t, 26.8, 27.1) > .5 ? 0 : (hold > .5 && t < 26 ? .35 : .7), yell, Math.max(cheer, ramp(t, 26.8, 27.2)) * .95);
      h.arms.forEach((m, j) => { const q = j ? 1 : -1; m.scale.y = 1; m.rotation.set(-.2, 0, q * (.35 + (1 - run) * (1 - spot) * (2.0 + Math.sin(t * 8 + i * 1.7 + j) * .35) + cheer * (2.35 + Math.sin(t * 9 + i + j) * .25))); });
      if (i === 0 && spot > .02) { h.arms[0].rotation.set(-1.45 * spot, 0, -.5 * spot); h.g.updateMatrixWorld(true); reach(h, 0, tmp.set(-3, .75, .5), 1.25); h.arms[0].scale.y = 1 + .15 * spot; }
      if (hold > .02 && cheer < .02) { h.g.updateMatrixWorld(true); for (const j of [0, 1]) { hand.set(j ? .2 : -.2, 0, 0).applyAxisAngle(V(0, 1, 0), f); reach(h, j, tmp.set(BX + rim.x + hand.x, rimY, BZ + rim.z + hand.z), 1.6); } }
    });
    fence.children[0].visible = t < 16.0; fence.children[0].material.emissiveIntensity = .35 + 1.6 * ramp(t, 13.7, 14.1) * (1 - ramp(t, 15.4, 16)) * (.6 + .4 * Math.sin(t * 9));
    for (let i = 0; i < np.count; i++) { const x = nx[i * 3], z = nx[i * 3 + 2], q = Math.max(0, sagAt(x, z)); np.setY(i, -sag * q ** .8 + .008 * Math.sin(x * 9 + t * 5) * Math.cos(z * 8) * q); } np.needsUpdate = true; ng.computeVertexNormals();
    hNet(t); if (t > 17) held.position.set(BX, rimY, BZ); else if (held.visible) { held.position.x += BX; held.position.y += rimY; held.position.z += BZ; }
    hPad(t); padHome.position.y = padY; pads.rotation.z = hit ? Math.sin(tau * 6) * .04 * Math.exp(-tau * 2) : 0;
    // ruler from the boy's boots to the snow
    const rv = ramp(t, 7.2, 7.6) * (1 - ramp(t, 8.8, 9.1)), top = boy.g.position.y, len = Math.max(.01, top * rv); ruler.visible = rv > .01; ruler.position.set(boy.g.position.x + .62, 0, BZ); rl.scale.y = len; rl.position.y = top - len / 2; ticks.forEach((m, i) => { m.position.y = top - len * i / 4; }); green.opacity = rv; tag.material.opacity = rv; tag.position.set(.0, top * .52, .06); tag.rotation.y = .3;
    hSign(t); if (t > 34.9) sign.position.y = -4.5 * ramp(t, 34.9, 35.4); cards.forEach(({ o, u }, i) => { const c = crew[i]; o.position.set(c.b.x, 1.36 * c.s + .5 + Math.sin(t * 2 + i) * .03, c.b.z); o.rotation.y = Math.sin(t * 2.2 + i) * .35; u(t); });
    for (let i = 0; i < N; i++) { const x = ((i * 7.31 + t * .5) % 13) - 5.5, z = ((i * 3.77) % 12) - 5.5, y = 9 - ((t * (.55 + (i % 7) * .06) + i * 1.37) % 9.2); sp.set([x + Math.sin(t * .9 + i) * .2, y, z], i * 3); } sg.attributes.position.needsUpdate = true;
    const pt = t > HIT ? tau : -1; puffM.opacity = pt >= 0 ? .55 * Math.max(0, 1 - pt / 1.1) : 0; puff.visible = puffM.opacity > .01; for (let i = 0; i < P; i++) { const a = i * 2.4, r = .5 + Math.max(0, pt) * (1 + (i % 5) * .25); pp.set([BX + Math.cos(a) * r, .15 + (i % 7) * .07 + Math.max(0, pt) * .4, BZ + Math.sin(a) * r], i * 3); } pg.attributes.position.needsUpdate = true;
    return { gloom: .45 * ramp(t, 8.6, 10.5) * (1 - ramp(t, 26.3, 27.6)) };
  };
}
