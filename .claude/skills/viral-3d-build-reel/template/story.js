// EDIT THIS FILE PER VIDEO. Demo: bathtub -> boat. Word times come from the voiceover timestamps.
import * as THREE from 'three';
import { mesh, holoPart, hero, ramp, clamp } from './engine.js';
import { pbr } from './materials.js';
import { box } from './set.js';
export const DURATION = 14.2;
const say = (end, ...words) => ({ end, words });
export const CAPTIONS = [
  say(.70, [0, 'PUT A'], [.21, 'BATHTUB', 1]), say(1.46, [.70, 'ON'], [.86, 'A LAKE']),
  say(2.05, [1.46, 'AND YOU'], [1.91, 'GET']), say(2.95, [2.05, 'A FREE'], [2.29, 'BOAT', 1]),
  say(4.15, [3.05, 'BUT IT'], [3.37, 'DRIFTS']), say(5.33, [4.27, 'SO MAX'], [5.04, 'ADDS']), say(6.45, [5.33, 'AN OUTBOARD'], [5.83, 'MOTOR', 1]),
  say(7.95, [6.62, 'NOW IT'], [7.12, 'TIPS OVER']), say(9.06, [8.07, 'SO HE'], [8.57, 'BOLTS ON']), say(10.2, [9.06, 'FOUR'], [9.40, 'FLOATS', 1]),
  say(11.28, [10.33, 'THEN IT'], [10.61, 'RAINS']), say(12.19, [11.31, 'SO UP'], [11.95, 'GOES']), say(13.3, [12.19, 'A'], [12.23, 'ROOF', 1]),
];
export const CAMERA = [
  [0, [1.7, 1.9, 4.1], [0, 1.05, 0], 42], [2.3, [2.6, 1.7, 4.6], [0, .6, 0], 42], [4.6, [-1.6, 1.5, 4.2], [-.2, .6, 0], 40],
  [5.9, [-2.9, 1.6, 3.5], [-.55, .6, 0], 40], [7.7, [-1.2, 1.9, 4.4], [0, .5, 0], 42], [9.7, [1.4, 1.3, 4.7], [0, .35, 0], 42],
  [12.3, [2.6, 2.1, 5.1], [0, .9, 0], 42], [14.2, [3.5, 2.0, 6.4], [0, .9, 0], 42],
];
export function build(scene) {
  const boat = new THREE.Group(); scene.add(boat); const V = (x, y) => new THREE.Vector2(x, y), HP = Math.PI / 2;
  const brass = pbr('steel', 0xd2a350, { relief: 1 }), steel = pbr('steel', 0xb9bcc0, { relief: 1 }), dark = pbr('plastic', 0x24272b), wood = pbr('wood', 0xb07a45, { repeat: [.5, 1], relief: 5 }), rope = pbr('knit', 0xc9ae7c, { repeat: [2, .3], relief: 6 });
  // tub: smooth lathe profile stretched into an oval, rolled rim
  const curve = new THREE.CatmullRomCurve3([[0, 0], [.3, .005], [.47, .05], [.56, .17], [.61, .42], [.635, .53], [.69, .555], [.705, .59], [.68, .622], [.63, .615], [.59, .56], [.55, .4], [.49, .2], [.36, .125], [0, .115]].map(p => new THREE.Vector3(p[0], p[1], 0)));
  const tub = mesh(new THREE.LatheGeometry(curve.getPoints(90).map(p => V(Math.max(0, p.x), p.y)), 96), pbr('enamel', 0xf2ede2, { repeat: [3, 1.5], relief: 1.5, side: THREE.DoubleSide })); tub.scale.x = 1.65; boat.add(tub);
  const spout = new THREE.CatmullRomCurve3([[1.02, .6, 0], [1.02, .82, 0], [.94, .9, 0], [.82, .87, 0], [.8, .79, 0]].map(p => new THREE.Vector3(...p))); boat.add(mesh(new THREE.TubeGeometry(spout, 32, .028, 14), brass), mesh(new THREE.CylinderGeometry(.05, .06, .05, 20), brass, 1.02, .635, 0));
  for (const s of [-1, 1]) { const st = mesh(new THREE.CylinderGeometry(.02, .02, .1, 12), brass, 1.0, .66, s * .15), hd = mesh(new THREE.TorusGeometry(.038, .013, 8, 20), brass, 1.0, .72, s * .15); hd.rotation.x = HP; boat.add(st, hd); }
  const max = hero(); max.g.position.set(.1, .12, 0); max.g.rotation.y = .35; boat.add(max.g);
  // rubber duck on the rim
  const duck = new THREE.Group(), yel = new THREE.MeshPhysicalMaterial({ color: 0xffb70f, roughness: .3, clearcoat: .7 }), org = new THREE.MeshPhysicalMaterial({ color: 0xf0561a, roughness: .35 }), db = mesh(new THREE.SphereGeometry(.075, 24, 18), yel, 0, .055, 0); db.scale.set(1.25, .85, 1); const bk = mesh(new THREE.SphereGeometry(.024, 14, 10), org, .1, .145, 0); bk.scale.set(1.2, .45, 1);
  duck.add(db, mesh(new THREE.SphereGeometry(.053, 24, 18), yel, .05, .155, 0), bk, ...[-1, 1].map(s => mesh(new THREE.SphereGeometry(.008, 8, 8), new THREE.MeshBasicMaterial({ color: 0x080504 }), .088, .17, s * .028))); duck.position.set(.62, .615, .53); duck.rotation.y = -.5; boat.add(duck);
  // PART 1: outboard motor
  const motor = new THREE.Group(); motor.position.set(-1.2, .55, 0); const red = pbr('paint', 0xb92f1c, { relief: 2 }), white = pbr('paint', 0xe8e2d4, { relief: 2 });
  motor.add(mesh(box(.36, .3, .28, .07), red, -.08, .26, 0), mesh(box(.33, .11, .26, .05), dark, -.08, .43, 0), mesh(box(.365, .045, .286, .02), white, -.08, .25, 0), mesh(box(.28, .1, .24, .03), dark, -.08, .08, 0), mesh(new THREE.CylinderGeometry(.045, .055, .62, 20), steel, -.08, -.24, 0), mesh(box(.2, .03, .16, .01), steel, -.12, -.5, 0), mesh(box(.12, .26, .2, .02), steel, .06, .0, 0));
  for (let i = 0; i < 5; i++) motor.add(mesh(box(.012, .07, .012, .004), dark, -.2 + i * .035, .335, .142));
  const til = mesh(new THREE.CylinderGeometry(.018, .018, .34, 14), steel, .22, .16, 0), grip = mesh(new THREE.CylinderGeometry(.03, .027, .17, 16), dark, .44, .16, 0); til.rotation.z = grip.rotation.z = HP; motor.add(til, grip);
  const prop = new THREE.Group(); prop.position.set(-.2, -.62, 0); const hub = mesh(new THREE.CapsuleGeometry(.045, .14, 8, 16), steel); hub.rotation.z = HP; prop.add(hub); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.SphereGeometry(.09, 16, 10), brass, -.06, 0, 0); b.scale.set(.12, 1, .5); b.geometry.translate(0, .08, 0); b.rotation.set(i * 2.094, .5, 0); prop.add(b); } motor.add(prop); boat.add(motor);
  // PART 2: ribbed drums lashed under timber beams
  const floats = new THREE.Group(), blue = pbr('plastic', 0x1f5fa8, { repeat: [2, 1], relief: 3 }), pr = [[0, -.48], [.15, -.48], [.18, -.465], [.19, -.44], [.185, -.4], [.2, -.37]]; for (const c of [-.17, .17]) pr.push([.2, c - .05], [.216, c - .025], [.216, c + .025], [.2, c + .05]); pr.push([.2, .37], [.185, .4], [.19, .44], [.18, .465], [.15, .48], [0, .48]);
  const dg = new THREE.LatheGeometry(pr.map(p => V(...p)), 48);
  for (const s of [-1, 1]) for (const x of [-.6, .6]) { const b = mesh(dg, blue, x, .12, s * 1.0); b.rotation.z = HP; floats.add(b); const cp = mesh(new THREE.CylinderGeometry(.035, .035, .03, 16), dark, x + .49, .2, s); cp.rotation.z = HP; floats.add(cp); }
  for (const x of [-.72, .72]) { floats.add(mesh(box(.15, .08, 2.45, .015), wood, x, .37, 0)); for (const s of [-1, 1]) for (const d of [-.03, .03]) { const r = mesh(new THREE.TorusGeometry(.225, .014, 8, 36), rope, x + d, .16, s); r.rotation.y = HP; r.scale.y = 1.17; floats.add(r); } }
  boat.add(floats);
  // PART 3: timber frame + sagging tarp + lantern
  const roof = new THREE.Group(), tarp = new THREE.PlaneGeometry(2.3, 2.5, 60, 60), tp = tarp.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), edge = Math.max(0, Math.abs(y) - 1.0); tp.setZ(i, .32 * Math.cos(y * 1.35) - .055 * Math.cos(x * 3.93) * (.4 + .6 * Math.cos(y)) + .012 * Math.sin(x * 11 + y * 7) - edge * (.5 + .22 * Math.sin(x * 8.2))); } tarp.computeVertexNormals(); tarp.rotateX(-HP);
  for (const x of [-.8, .8]) { for (const z of [-.98, .98]) { roof.add(mesh(new THREE.CylinderGeometry(.034, .04, 1.5, 14), wood, x, 1.11, z)); const r = mesh(new THREE.TorusGeometry(.042, .015, 8, 20), rope, x, .46, z); r.rotation.x = HP; roof.add(r, r.clone().translateZ(-.026)); } roof.add(mesh(box(.06, .06, 2.0, .012), wood, x, 1.83, 0)); }
  roof.add(mesh(tarp, pbr('canvas', 0xd9a02c, { repeat: [2, 2], relief: 1.6, side: THREE.DoubleSide }), 0, 1.86, 0));
  const lamp = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .55, .2) }); lamp.add(mesh(new THREE.CylinderGeometry(.05, .06, .025, 18), dark, 0, 0, 0), mesh(new THREE.CapsuleGeometry(.032, .05, 8, 16), glow, 0, .06, 0), mesh(new THREE.ConeGeometry(.065, .05, 18), dark, 0, .145, 0), mesh(new THREE.TorusGeometry(.035, .006, 6, 20), steel, 0, .19, 0)); lamp.children[1].castShadow = false; lamp.position.set(-.42, 1.3, .42); lamp.scale.setScalar(1.5); { const s = mesh(new THREE.CylinderGeometry(.005, .005, .3, 6), dark, 0, .35, 0); lamp.add(s); } roof.add(lamp);
  boat.add(roof); const light = new THREE.PointLight(0xffa04d, 0, 5, 1.8); light.position.set(-.42, 1.4, .6); boat.add(light);
  const parts = [holoPart(motor, 5.4, { from: [-1.3, .7, .5] }), holoPart(floats, 8.6, { from: [0, -.1, 1.8] }), holoPart(roof, 11.75, { from: [0, 1.8, 0] })];
  // drifting leaves on the lake
  const lg = new THREE.CircleGeometry(.05, 6); lg.scale(1, .55, 1); lg.rotateX(-HP); const lv = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6 }), 70), o = new THREE.Object3D(), C = new THREE.Color(); for (let i = 0; i < 70; i++) lv.setColorAt(i, C.setHex([0xd07a20, 0xb8481c, 0xe0a62f][i % 3])); lv.frustumCulled = false; scene.add(lv);
  // rain streaks
  const N = 700, rp = new Float32Array(N * 6), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xcfe0ee, transparent: true, opacity: .3, fog: false })); rain.frustumCulled = false; scene.add(rain);
  return t => {
    parts.forEach(p => p(t)); prop.rotation.x = t * 30;
    const land = clamp(t / .5), wob = t > .45 ? Math.exp(-(t - .45) * 2) * Math.sin((t - .45) * 9) : 0, tip = ramp(t, 7.0, 7.5) * (1 - ramp(t, 9.25, 9.65)), wet = ramp(t, 10.35, 10.85);
    max.g.position.y = .12 + (1 - land * land) * .9; max.g.rotation.z = (1 - land) * .4;
    boat.position.y = -.13 + Math.sin(t * 1.7) * .025 - .07 * wob; boat.rotation.x = Math.sin(t * 1.3) * .03 + .13 * wob + tip * (.26 + Math.sin(t * 7) * .05); boat.rotation.z = Math.sin(t * 1.1) * .025; boat.rotation.y = ramp(t, 3.2, 4.5) * .5 * (1 - ramp(t, 6.3, 7));
    const scared = Math.max(1 - ramp(t, .6, 1), tip, ramp(t, 10.5, 10.8) * (1 - ramp(t, 12.3, 12.7))), wave = ramp(t, 12.9, 13.2);
    max.face(t, scared > .3 ? scared : (t > 3.4 && t < 5.4 ? -1 : 0), 0, Math.max(wave, ramp(t, 2.4, 2.8) * (1 - ramp(t, 3.1, 3.4))));
    max.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * (.25 + 1.9 * scared + Math.sin(t * 20) * .12 * scared + (i ? wave * (2.3 + .3 * Math.sin(t * 9)) : 0)); });
    max.head.rotation.set(0, Math.sin(t * .8) * .2 - ramp(t, 5.2, 5.6) * (1 - ramp(t, 6.6, 7)) * .9, Math.sin(t * 1.4) * .04);
    lamp.rotation.z = Math.sin(t * 2.3) * .14; const on = t > 12.95; light.intensity = on ? 1.9 * wet * (1 + .06 * Math.sin(t * 17)) : 0; glow.color.setRGB(1, .55, .2).multiplyScalar(on ? 3.2 : .3);
    for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 1.7 + (i * .137 % 1) * 7; o.position.set(Math.cos(a) * r + t * .05, .012 + .02 * Math.sin(t + i), Math.sin(a) * r * .9 - .8); o.rotation.y = i + t * .1; o.updateMatrix(); lv.setMatrixAt(i, o.matrix); } lv.instanceMatrix.needsUpdate = true;
    rain.visible = t > 10.35; for (let i = 0; i < N; i++) { const x = ((i * 7.31) % 12) - 6, z = ((i * 3.77) % 11) - 7, y = 6 - ((t * 9 + i * 1.37) % 6); rp.set([x, y, z, x + .03, y + .26 * wet, z], i * 6); } rg.attributes.position.needsUpdate = true;
    // hull: outrigger drums widen the ripples once they are on
    return { gloom: wet, boat: [boat.position.x, boat.position.z, boat.rotation.y, .5 * Math.abs(wob) + tip * .5 + ramp(t, 6, 6.4) * .25] };
  };
}
