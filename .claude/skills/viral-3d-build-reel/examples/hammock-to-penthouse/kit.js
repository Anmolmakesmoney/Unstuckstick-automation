// Small building helpers and shared materials.
import * as THREE from 'three';
import { pbr } from './materials.js';
import { mesh } from './engine.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge } from './air.js';
export { merge };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HP = Math.PI / 2, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), C3 = (r, g, b) => new THREE.Color(r, g, b);
export const hsh = i => { const x = Math.sin(i * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); };
export const box = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (r, h, m, x = 0, y = 0, z = 0, ax = 'y', n = 24, r2 = r) => { const g = new THREE.CylinderGeometry(r, r2, h, n); if (ax === 'x') g.rotateZ(HP); if (ax === 'z') g.rotateX(HP); return mesh(g, m, x, y, z); };
export const bx = (w, h, d, m, x = 0, y = 0, z = 0, r = .02) => mesh(box(w, h, d, r), m, x, y, z), sq = (w, h, d, m, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const ball = (r, m, x = 0, y = 0, z = 0, n = 20) => mesh(new THREE.SphereGeometry(r, n, n * .7 | 0), m, x, y, z), tor = (r, q, m, x = 0, y = 0, z = 0, ax = 'z', n = 32) => { const g = new THREE.TorusGeometry(r, q, 10, n); if (ax === 'x') g.rotateY(HP); if (ax === 'y') g.rotateX(HP); return mesh(g, m, x, y, z); };
export const grp = (...o) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g; }, one = (...o) => merge(grp(...o)), at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; }, rot = (o, x, y, z) => { o.rotation.set(x, y, z); return o; };
export const tube = (pts, r, m, n = 40, k = 10) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), n, r, k), m), lathe = (p, m, n = 40) => mesh(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), n), m);
export const tex = (w, h, draw, px = 512) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), px, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const text = (g, s, x, y, size, col, font = '800 SZpx "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif') => { g.font = font.replace('SZ', size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
export const pic = (w, h, draw, o = {}, px) => { const t = tex(w, h, draw, px), m = mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, { map: t, roughness: .6, side: 2, ...(o.glow ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow } : {}), ...(o.alpha ? { transparent: true, alphaTest: .4 } : {}), polygonOffset: true, polygonOffsetFactor: -2 })); m.castShadow = false; return m; };
const phys = (c, o) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: .7, ...o });
export const M = {
  bridge: pbr('panel', 0xc9472f, { relief: 1 }), bridgeD: pbr('panel', 0x9a3526, { relief: 1 }), iron: std(0x3d444b, { roughness: .5, metalness: .6 }), dark: std(0x1c2025, { roughness: .6, metalness: .2 }), steel: pbr('steel', 0xaab4bb), chrome: std(0xdfe6ea, { roughness: .14, metalness: 1 }), brass: std(0xe0a23a, { roughness: .28, metalness: .75 }),
  red: phys(0xd8321f), orange: phys(0xff7a1f), yellow: std(0xf2b71e, { roughness: .4 }), white: pbr('panel', 0xf2eee2, { relief: 1 }), cream: pbr('panel', 0xf3e8cf, { relief: 1 }), rubber: std(0x17181a, { roughness: .9 }), wood: pbr('wood', 0xc08a52, { relief: 3 }), woodD: pbr('wood', 0x7d4f2c, { relief: 4 }), oak: pbr('wood', 0xd9a468, { relief: 2 }), stone: pbr('concrete', 0xcdbb9a, { relief: 5 }), conc: pbr('concrete', 0xb9b7ae, { relief: 4 }), asphalt: pbr('asphalt', 0x55575c, { repeat: [8, 2] }),
  glass: phys(0xd5f1f5, { transparent: true, opacity: .035, roughness: .03, clearcoat: .5, envMapIntensity: .3, depthWrite: false, side: 2 }), china: std(0xf8f6f0, { roughness: .15 }), leaf: std(0x3f9a4c, { side: 2 }), green: pbr('canvas', 0x2f8f5b, { relief: 3, repeat: [1.5, 1] }), sheet: pbr('canvas', 0xf7f2e6, { relief: 2 }), quilt: pbr('knit', 0xe8b23a, { repeat: [2, 2], relief: 4 }), rope: pbr('bark', 0xd6b27a, { repeat: [1, 6], relief: 4 }), blue: phys(0x2f7fc2), teal: std(0x1f8a8a, { roughness: .45 }), black: phys(0x22262c), tile: std(0xffffff, { roughness: .25 }),
};
