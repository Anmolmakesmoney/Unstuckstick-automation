import * as THREE from 'three';
import { camAt, captions } from './engine.js';
import { S, U, makeSky, makeSurface, wave } from './sea.js';
import { makePost } from './post.js';
import { cards } from './cards.js';
import { SHOTS, shotAt, LANDS, HUD, T, build, DURATION, CAPTIONS } from './story.js';
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9 / 2) * 2, L = THREE.MathUtils.lerp, C = (a, b, c) => new THREE.Color(a, b, c);
const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setSize(W, H); r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W / H, .12, 1600), sky = makeSky(), envS = new THREE.Scene(); envS.add(sky); const pm = new THREE.PMREMGenerator(r); { const g = new THREE.Mesh(new THREE.CircleGeometry(700, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(.2, .36, .4) })); g.position.y = -60; envS.add(g); } scene.environment = pm.fromScene(envS, 0, .1, 1000).texture; scene.add(sky);
const surf = makeSurface(Math.round(W * .6)); scene.add(surf);
const hemi = new THREE.HemisphereLight(0xbfe4f2, 0x8a7a55, .6), sun = new THREE.DirectionalLight(0xffe9c8, 4), rim = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; sun.shadow.radius = 3; scene.add(hemi, sun, sun.target, rim, rim.target);
const update = build(scene), post = makePost(r, W, H), out = document.createElement('canvas'); out.width = W; out.height = H; document.body.append(out); const g = out.getContext('2d');
window.DURATION = DURATION; window.GPU = (() => { const c = r.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })();
window.renderAt = t => {
  U.time.value = t; const i = shotAt(t), focus = camAt(SHOTS[i].keys, t, cam); cam.updateMatrixWorld(); cam.getWorldDirection(U.fwd.value); const s = update(t, cam), e = cam.position, wy = wave(e.x, e.z, t), up = e.y > wy; U.night.value = s.night; sky.position.copy(e); sky.visible = e.y > S - 2.5; scene.background = sky.visible ? null : new THREE.Color(.02, .2, .3); surf.visible = e.y > 3 && !s.kitchen; surf.position.x = Math.round(e.x / 4) * 4; surf.position.z = Math.round(e.z / 4) * 4; surf.userData.top.visible = up; surf.userData.bot.visible = !up;
  const c = s.sunAt, w = s.wide, water = !up && c[1] < S + .5; sun.target.position.set(...c); sun.position.set(c[0] + (water ? 5 : 9), c[1] + 15, c[2] + (water ? 8 : 12)); Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 1, far: 50 }); sun.shadow.camera.updateProjectionMatrix(); rim.target.position.set(...c); rim.position.set(c[0] - 6, c[1] + 4, c[2] - 7);
  sun.color.copy(water ? C(.84, 1.0, .98) : C(1, .9, .76)).lerp(C(.4, .62, 1), s.night); sun.intensity = L(water ? 3.7 : 3.9, .55, s.night) * (1 - .3 * s.murk) * (s.inside ? .35 : 1); rim.color.copy(water ? C(.35, .8, 1) : C(1, .86, .7)); rim.intensity = L(1.5, .5, s.night); hemi.color.copy(water ? C(.55, .9, 1) : C(.75, .88, 1)); hemi.intensity = L(water ? 1.25 : .7, .3, s.night) * (s.inside ? .55 : 1); scene.environmentIntensity = L(.75, .13, s.night) * (s.inside ? .55 : 1); if (s.kitchen) { sun.position.set(c[0] + 3, c[1] + 6, c[2] + 6); hemi.intensity = .55; sun.intensity = 2.1; scene.environmentIntensity = .45; }
  post(scene, cam, { t, focus, night: s.night, murk: s.murk, ball: s.ball, exposure: L(1.1, 1.3, s.night) });
  g.drawImage(r.domElement, 0, 0); cards(g, W, H, t, HUD, cam); captions(g, W, H, CAPTIONS, t); return out.toDataURL('image/jpeg', .95);
};
window.LANDS = LANDS; window.T = T; window.READY = true;
