import * as THREE from 'three';
import { camAt, captions } from './engine.js';
import { makeSky, makeSet, SNOW } from './set.js';
import { makeWater } from './water.js';
import { makeDeep, FOG } from './deep.js';
import { makePost } from './post.js';
import { CAMERA, LANDS, X, build } from './story.js';
import { DURATION, CAPTIONS, toStory, toVideo } from './warp.js';
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9 / 2) * 2;
const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setSize(W, H); r.info.autoReset = false;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W / H, .15, 200);
const warm = new THREE.Color(1.05, .68, .45), grey = new THREE.Color(.36, .42, .48); scene.fog = new THREE.Fog(warm.clone(), 13, 85);
const sky = makeSky(), envScene = new THREE.Scene(); envScene.add(sky); scene.environment = new THREE.PMREMGenerator(r).fromScene(envScene, 0, .1, 200).texture; scene.add(sky);
// golden-hour key from the front right, cool sky fill, warm rim from behind
const hemi = new THREE.HemisphereLight(0xa9c1e0, 0x3a4a44, .5), sun = new THREE.DirectionalLight(0xffbe82, 4.2), rim = new THREE.DirectionalLight(0xffa565, 1.8); sun.position.set(6, 5, 4); rim.position.set(-4, 2.6, -7);
sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 5.5, bottom: -5.5, near: 1, far: 30 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 3; scene.add(hemi, sun, sun.target, rim); const sunBase = sun.position.clone().multiplyScalar(1.7), dayC = sun.color.clone(), moonC = new THREE.Color(0x9db4e6), hemiD = hemi.color.clone(), hemiN = new THREE.Color(0x44598c), nightF = new THREE.Color(.03, .042, .08), rimC = rim.color.clone();
makeSet(scene); const lake = makeWater(Math.round(W * .75), rim.position); scene.add(lake);
const deep = makeDeep(X(81)); scene.add(deep); const seaC = new THREE.Color(.55, .95, .95);
const update = build(scene), post = makePost(r, W, H), out = document.createElement('canvas'), mist = new THREE.Color(); out.width = W; out.height = H; document.body.append(out); const g = out.getContext('2d');
window.DURATION = DURATION; window.GPU = (() => { const c = r.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })();
window.renderAt = sec => {
  const t = toStory(sec);
  const q = update(t), { gloom, night, snow, rain, boat, big, wake, swell, inside = 0 } = q, u = lake.userData.u, s = sky.userData.u, L = THREE.MathUtils.lerp;
  const focus = camAt(CAMERA, t, cam); cam.position.x += q.follow[0]; cam.position.z += q.follow[1]; cam.updateMatrixWorld(); sky.position.x = cam.position.x;
  scene.fog.color.lerpColors(warm, grey, gloom).lerp(nightF, night); SNOW.value = snow; u.time.value = s.time.value = t; u.gloom.value = s.gloom.value = gloom; s.night.value = u.night.value = night; u.rainK.value = rain; u.big.value = big; u.wake.value = wake; u.swell.value.set(...swell); u.boat.value.set(...boat); u.fogC.value.copy(scene.fog.color);
  sun.position.copy(sunBase); sun.position.x += q.follow[0]; sun.target.position.set(q.follow[0] - 1.2, 0, 0); sun.position.x -= 1.2; rim.position.set(q.follow[0] - 4, 2.6, -7); rim.target.position.set(q.follow[0], 0, 0); rim.target.updateMatrixWorld();
  sun.color.copy(dayC).lerp(moonC, night); hemi.color.copy(hemiD).lerp(hemiN, night); rim.color.copy(rimC).lerp(moonC, night);
  sun.intensity = L(4.2 - 3.4 * gloom, .95, night); rim.intensity = L(1.8 - 1.2 * gloom, .7, night); hemi.intensity = L(.5 + .5 * gloom, .8, night); scene.environmentIntensity = L(.75 - .25 * gloom, .1, night);
  mist.copy(scene.fog.color).multiplyScalar(.95).lerp(new THREE.Color(.8, .8, .8), .25 * (1 - night));
  const under = cam.position.y < 0; lake.visible = sky.visible = !under; deep.visible = under; scene.background = under ? FOG : null; scene.fog.near = under ? 1.5 : 13; scene.fog.far = under ? 11 : 85;
  if (under) { deep.userData.tick(t); scene.fog.color.copy(FOG); sun.color.copy(seaC); hemi.color.copy(seaC); sun.intensity = 2.6; hemi.intensity = 1.1; rim.intensity = .5; scene.environmentIntensity = .3; }
  post(scene, cam, { t, gloom: under ? 0 : gloom * .8, focus, mistColor: mist, mist: under ? 0 : (.36 + .2 * gloom) * (1 - .5 * night), exposure: under ? 1.15 : L(1.05, 1.3, night) });
  g.drawImage(r.domElement, 0, 0); captions(g, W, H, CAPTIONS, sec); return out.toDataURL('image/jpeg', .95);
};
window.LANDS = LANDS.map(([q, k]) => [+toVideo(q).toFixed(3), k]); window.READY = true;
