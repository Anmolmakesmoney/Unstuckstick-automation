import * as THREE from 'three';
import { captions } from './engine.js';
import { makeSky, makeSet } from './set.js';
import { makePost } from './post.js';
import { story, shoot } from './camera.js';
import { DURATION, CAPTIONS, build } from './story.js';
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9 / 2) * 2;
const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); r.setSize(W, H); r.info.autoReset = false;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W / H, .15, 200);
const clear = new THREE.Color(.78, .84, .95), grey = new THREE.Color(.5, .57, .68); scene.fog = new THREE.Fog(clear.clone(), 18, 170);
const sky = makeSky(), envScene = new THREE.Scene(); envScene.add(sky); scene.environment = new THREE.PMREMGenerator(r).fromScene(envScene, 0, .1, 200).texture; scene.add(sky);
// low winter sun from the front right, blue sky fill, warm rim from behind. The shadow box is fixed so shadows never crawl.
const hemi = new THREE.HemisphereLight(0xbcd3f5, 0xc3d0e6, .55), sun = new THREE.DirectionalLight(0xffd9ac, 3.9), rim = new THREE.DirectionalLight(0xffc08a, 1.5);
sun.position.set(10, 11, 8.5); sun.target.position.set(.6, 3, -.4); rim.position.set(-5, 4, -7); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6.5, bottom: -6.5, near: 1, far: 32 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .018; sun.shadow.radius = 3; scene.add(hemi, sun, rim);
const set = makeSet(scene), update = build(scene, set), post = makePost(r, W, H), out = document.createElement('canvas'), mist = new THREE.Color(); out.width = W; out.height = H; document.body.append(out); const g = out.getContext('2d');
window.DURATION = DURATION;
window.renderAt = now => {
  const t = story(now), live = update(t), { gloom } = live, s = sky.userData.u, { focus, whip } = shoot(t, now, live, cam); cam.updateMatrixWorld();
  scene.fog.color.lerpColors(clear, grey, gloom); s.time.value = t; s.gloom.value = gloom;
  sun.intensity = 3.9 - 2.5 * gloom; rim.intensity = 1.5 - .8 * gloom; hemi.intensity = .55 + .2 * gloom; scene.environmentIntensity = .6;
  mist.copy(scene.fog.color).multiplyScalar(1.02);
  post(scene, cam, { t, gloom, focus, mistColor: mist, mist: .3 + .2 * gloom, exposure: 1.12 });
  g.drawImage(r.domElement, 0, 0); if (whip > .02) { const n = 14, d = W * .22 * whip; for (let i = 0; i < n; i++) { g.globalAlpha = 1 / (i + 1); g.drawImage(r.domElement, -d + (i / (n - 1) - .5) * 2 * d, 0, W + 2 * d, H); } g.globalAlpha = 1; } captions(g, W, H, CAPTIONS, t); return out.toDataURL('image/jpeg', .95);
};
window.READY = true;
