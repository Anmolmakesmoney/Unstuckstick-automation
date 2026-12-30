import * as THREE from 'three';
import { mat, mesh, camAt, captions, noiseTex, ramp } from './engine.js';
import { DURATION, CAPTIONS, CAMERA, build } from './story.js';
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W / H, .1, 200);
const warm = new THREE.Color(0xf3c9a0), grey = new THREE.Color(0x7f8fa3); scene.background = warm.clone(); scene.fog = new THREE.Fog(warm.clone(), 9, 42);
const hemi = new THREE.HemisphereLight(0xffe9cf, 0x35506a, 1.3), sun = new THREE.DirectionalLight(0xffc98a, 3.4); sun.position.set(5, 6, 4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.bias = -.0005; scene.add(hemi, sun);
// sky reflection so water and enamel pick up warm highlights
const sky = new THREE.Scene(); sky.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 v;void main(){vec3 c=mix(vec3(1.,.62,.36),vec3(.42,.5,.72),smoothstep(0.,.7,v.y));c+=vec3(2.2,1.2,.6)*smoothstep(.93,.99,dot(v,normalize(vec3(.3,.22,-1.))));gl_FragColor=vec4(c,1.);}' })));
scene.environment = new THREE.PMREMGenerator(r).fromScene(sky, .01).texture; scene.environmentIntensity = .55;
// setting: lake, far shore, trees, cabins
const wg = new THREE.PlaneGeometry(60, 60, 220, 220); wg.rotateX(-Math.PI / 2);
const water = mesh(wg, mat(0x2d6f86, { roughness: .16, metalness: .35, flatShading: true })); scene.add(water); const base = wg.attributes.position.array.slice();
const shore = mesh(new THREE.CylinderGeometry(40, 40, .5, 64, 1, false), mat(0xffffff, { map: noiseTex('#9a8f55', 30) }), 0, .05, -52); scene.add(shore);
let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 80; i++) {
  const x = (rnd() - .5) * 46, z = -14 - rnd() * 12, h = 1.6 + rnd() * 2.2, tree = new THREE.Group(), leaf = mat([0xc7742e, 0xd99a35, 0x4e6b3c, 0xa8502a][i % 4], { flatShading: true });
  tree.add(mesh(new THREE.CylinderGeometry(.09, .13, h * .5, 7), mat(0x5b4030), 0, h * .25, 0));
  if (i % 4 === 2) for (let k = 0; k < 3; k++) tree.add(mesh(new THREE.ConeGeometry(.8 - k * .2, h * .45, 8), leaf, 0, h * (.45 + k * .24), 0));
  else for (let k = 0; k < 3; k++) tree.add(mesh(new THREE.IcosahedronGeometry(.55 + rnd() * .35, 1), leaf, (rnd() - .5) * .8, h * .65 + rnd() * .7, (rnd() - .5) * .6));
  tree.position.set(x, .2, z); scene.add(tree);
}
for (const [x, c] of [[-6, 0x9c4a34], [4.5, 0xd8c9a4], [10, 0x5d7a86]]) {
  const h = new THREE.Group(); h.add(mesh(new THREE.BoxGeometry(2.4, 1.5, 1.8), mat(c), 0, .75, 0)); const rf = mesh(new THREE.ConeGeometry(1.95, 1.1, 4), mat(0x4a332a), 0, 2.05, 0); rf.rotation.y = Math.PI / 4; h.add(rf);
  for (const wx of [-.6, .6]) h.add(mesh(new THREE.PlaneGeometry(.45, .55), new THREE.MeshBasicMaterial({ color: 0xffd98a }), wx, .8, .91)); h.position.set(x, .25, -13.2); scene.add(h);
}
const update = build(scene), out = document.createElement('canvas'); out.width = W; out.height = H; document.body.append(out); const g = out.getContext('2d');
window.DURATION = DURATION;
window.renderAt = t => {
  const { gloom = 0 } = update(t) || {}, p = wg.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) p[i + 1] = -.02 + .05 * Math.sin(base[i] * 1.7 + t * 1.6) * Math.cos(base[i + 2] * 1.3 + t * 1.1) + .028 * Math.sin(base[i] * 5 - t * 2.5 + base[i + 2] * 3);
  wg.attributes.position.needsUpdate = true; wg.computeVertexNormals();
  scene.background.lerpColors(warm, grey, gloom); scene.fog.color.copy(scene.background); sun.intensity = 3.4 - 2.4 * gloom; scene.environmentIntensity = .55 - .3 * gloom; hemi.intensity = 1.3 + .3 * gloom;
  camAt(CAMERA, t, cam); r.render(scene, cam); g.drawImage(r.domElement, 0, 0);
  const v = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,8,0,.42)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(g, W, H, CAPTIONS, t); return out.toDataURL('image/jpeg', .93);
};
window.READY = true;
