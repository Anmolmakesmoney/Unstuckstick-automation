// EDIT THIS FILE PER VIDEO. Demo: bathtub -> boat. Word times come from the voiceover timestamps.
import * as THREE from 'three';
import { mat, mesh, holoPart, hero, noiseTex, ramp, clamp, outBack } from './engine.js';
export const DURATION = 13;
const say = (end, ...words) => ({ end, words });
export const CAPTIONS = [
  say(.75, [0.05, 'PUT'], [.3, 'A']), say(1.35, [.75, 'BATHTUB', 1]), say(2.2, [1.35, 'ON'], [1.55, 'A LAKE']),
  say(3.1, [2.2, 'AND YOU'], [2.6, 'GET']), say(3.9, [3.1, 'A FREE'], [3.4, 'BOAT', 1]),
  say(4.7, [4.0, 'BUT IT'], [4.3, 'DRIFTS']), say(5.5, [4.8, 'SO MAX'], [5.1, 'ADDS']), say(6.5, [5.5, 'AN OUTBOARD'], [6.0, 'MOTOR', 1]),
  say(7.6, [6.8, 'NOW IT'], [7.1, 'TIPS OVER']), say(8.6, [7.7, 'SO HE'], [7.95, 'BOLTS ON']), say(9.5, [8.6, 'TWO'], [8.8, 'FLOATS', 1]),
  say(10.4, [9.6, 'THEN'], [9.9, 'IT RAINS']), say(11.4, [10.4, 'SO UP'], [10.7, 'GOES']), say(12.8, [11.3, 'A ROOF', 1]),
];
export const CAMERA = [
  [0, [1.7, 1.9, 4.1], [0, 1.05, 0], 42], [2.2, [2.6, 1.7, 4.6], [0, .6, 0], 42], [4.6, [-1.6, 1.5, 4.2], [-.2, .6, 0], 40],
  [5.8, [-2.9, 1.6, 3.5], [-.55, .6, 0], 40], [7.6, [-1.2, 1.9, 4.4], [0, .5, 0], 42], [9.2, [1.4, 1.1, 4.4], [0, .3, 0], 42],
  [11, [2.6, 2.3, 4.9], [0, .9, 0], 42], [13, [3.6, 2.2, 6.6], [0, .9, 0], 42],
];
export function build(scene) {
  const boat = new THREE.Group(); scene.add(boat);
  // tub: lathe profile stretched into an oval
  const prof = [[0, 0], [.42, .02], [.56, .16], [.62, .5], [.68, .55], [.68, .6], [.6, .6], [.54, .5], [.48, .2], [0, .12]].map(p => new THREE.Vector2(...p));
  const tub = mesh(new THREE.LatheGeometry(prof, 48), mat(0xf3efe6, { roughness: .25, side: THREE.DoubleSide })); tub.scale.x = 1.65; boat.add(tub);
  const tap = mesh(new THREE.TorusGeometry(.12, .03, 10, 20, Math.PI), mat(0xc9a14a, { metalness: .8, roughness: .3 }), 1.02, .62, 0); boat.add(tap);
  const max = hero(); max.g.position.set(.1, .12, 0); max.g.rotation.y = .35; boat.add(max.g);
  // PART 1: motor
  const motor = new THREE.Group(); motor.position.set(-1.12, .55, 0);
  motor.add(mesh(new THREE.BoxGeometry(.34, .36, .3), mat(0xc8452f, { roughness: .4 }), -.08, .22, 0), mesh(new THREE.BoxGeometry(.24, .08, .32), mat(0x23262b), -.08, .44, 0),
    mesh(new THREE.CylinderGeometry(.05, .05, .7, 14), mat(0x2b2f36, { metalness: .5 }), -.08, -.25, 0), mesh(new THREE.CylinderGeometry(.025, .025, .55, 10), mat(0x23262b), .32, .3, 0));
  motor.children[3].rotation.z = Math.PI / 2; boat.add(motor);
  // PART 2: floats
  const floats = new THREE.Group(), blue = mat(0x2c6fb5, { roughness: .45 }), wood = mat(0xffffff, { map: noiseTex('#a9743f', 30, 128, 6) });
  for (const s of [-1, 1]) for (const x of [-.6, .6]) { const b = mesh(new THREE.CylinderGeometry(.2, .2, .95, 24), blue, x, .12, s * 1.0); b.rotation.z = Math.PI / 2; floats.add(b); }
  for (const x of [-.7, .7]) floats.add(mesh(new THREE.BoxGeometry(.14, .07, 2.3), wood, x, .36, 0));
  boat.add(floats);
  // PART 3: roof
  const roof = new THREE.Group();
  for (const x of [-.8, .8]) for (const z of [-.95, .95]) roof.add(mesh(new THREE.CylinderGeometry(.035, .035, 1.6, 10), wood, x, 1.15, z));
  const top = mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.1, 24, 1, true, -.72, 1.44), mat(0xe9b83a, { side: THREE.DoubleSide, roughness: .8 }), 0, .72, 0); top.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); roof.add(top);
  boat.add(roof);
  const parts = [holoPart(motor, 5.35, { from: [-1.3, .7, .5] }), holoPart(floats, 8.0, { from: [0, -.1, 1.8] }), holoPart(roof, 10.6, { from: [0, 1.8, 0] })];
  // rain
  const N = 500, rp = new Float32Array(N * 6), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xcfe3f2, transparent: true, opacity: .5 })); rain.frustumCulled = false; scene.add(rain);
  return t => {
    parts.forEach(p => p(t));
    // hook: already falling into the tub on frame 0
    const land = clamp(t / .5), wob = Math.exp(-Math.max(0, t - .45) * 2) * Math.sin((t - .45) * 9) * (t > .45 ? 1 : 0);
    const tip = ramp(t, 6.7, 7.3) * (1 - ramp(t, 8.35, 8.7));
    max.g.position.y = .12 + (1 - land * land) * .9; max.g.rotation.z = (1 - land) * .4;
    boat.position.y = .02 + Math.sin(t * 1.7) * .03 - .08 * wob; boat.rotation.x = Math.sin(t * 1.3) * .03 + .16 * wob + tip * (.3 + Math.sin(t * 7) * .06); boat.rotation.z = Math.sin(t * 1.1) * .025;
    boat.rotation.y = ramp(t, 3.9, 5) * .5 * (1 - ramp(t, 6.3, 7));
    const scared = Math.max(1 - ramp(t, .6, 1), tip, ramp(t, 9.6, 9.9) * (1 - ramp(t, 11, 11.4)));
    const wave = ramp(t, 11.6, 11.9);
    max.face(t, scared > .3 ? scared : (t > 4 && t < 5.4 ? -1 : 0));
    max.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * (.25 + 1.9 * scared + Math.sin(t * 20) * .12 * scared + (i ? wave * (2.3 + .3 * Math.sin(t * 9)) : 0)); });
    max.head.rotation.set(0, Math.sin(t * .8) * .2 - ramp(t, 5.2, 5.6) * (1 - ramp(t, 6.6, 7)) * .9, Math.sin(t * 1.4) * .04);
    rain.visible = t > 9.5; const wet = ramp(t, 9.5, 10);
    for (let i = 0; i < N; i++) { const x = ((i * 7.31) % 12) - 6, z = ((i * 3.77) % 9) - 5, y = 6 - ((t * 9 + i * 1.37) % 6); rp.set([x, y, z, x + .02, y + .22 * wet, z], i * 6); } rg.attributes.position.needsUpdate = true;
    return { gloom: wet };
  };
}
