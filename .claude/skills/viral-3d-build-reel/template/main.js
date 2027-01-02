import * as THREE from 'three';
import { camAt, captions } from './engine.js';
import { makeSky, makeSet } from './set.js';
import { makeWater } from './water.js';
import { makePost } from './post.js';
import { DURATION, CAPTIONS, CAMERA, build } from './story.js';
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9 / 2) * 2;
const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); r.setSize(W, H); r.info.autoReset = false;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W / H, .15, 200);
const warm = new THREE.Color(1.05, .68, .45), grey = new THREE.Color(.36, .42, .48); scene.fog = new THREE.Fog(warm.clone(), 13, 85);
const sky = makeSky(), envScene = new THREE.Scene(); envScene.add(sky); scene.environment = new THREE.PMREMGenerator(r).fromScene(envScene, 0, .1, 200).texture; scene.add(sky);
// golden-hour key from the front right, cool sky fill, warm rim from behind
const hemi = new THREE.HemisphereLight(0xa9c1e0, 0x3a4a44, .5), sun = new THREE.DirectionalLight(0xffbe82, 4.2), rim = new THREE.DirectionalLight(0xffa565, 1.8); sun.position.set(6, 5, 4); rim.position.set(-4, 2.6, -7);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: 1, far: 16 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 3; scene.add(hemi, sun, rim);
makeSet(scene); const lake = makeWater(Math.round(W * .75), rim.position); scene.add(lake);
const update = build(scene), post = makePost(r, W, H), out = document.createElement('canvas'), mist = new THREE.Color(); out.width = W; out.height = H; document.body.append(out); const g = out.getContext('2d');
window.DURATION = DURATION;
window.renderAt = t => {
  const { gloom = 0, boat = [0, 0, 0, 0] } = update(t) || {}, u = lake.userData.u, s = sky.userData.u;
  camAt(CAMERA, t, cam); cam.updateMatrixWorld(); const key = CAMERA.findLast(k => k[0] <= t);
  scene.fog.color.lerpColors(warm, grey, gloom); u.time.value = s.time.value = t; u.gloom.value = s.gloom.value = gloom; u.boat.value.set(...boat); u.fogC.value.copy(scene.fog.color);
  sun.intensity = 4.2 - 3.4 * gloom; rim.intensity = 1.8 - 1.2 * gloom; hemi.intensity = .5 + .5 * gloom; scene.environmentIntensity = .75 - .25 * gloom;
  mist.copy(scene.fog.color).multiplyScalar(.95).lerp(new THREE.Color(.8, .8, .8), .25);
  post(scene, cam, { t, gloom, focus: cam.position.length(), mistColor: mist, mist: .42 + .2 * gloom, exposure: 1.05 });
  g.drawImage(r.domElement, 0, 0); captions(g, W, H, CAPTIONS, t); return out.toDataURL('image/jpeg', .95);
};
window.READY = true;
