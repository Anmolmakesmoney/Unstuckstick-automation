// Procedural PBR materials: colour + normal + roughness maps synthesised in code (no image files, no licences).
import * as THREE from 'three';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647 & 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// tileable value noise; px,py = integer periods
export function noise(u, v, px, py, s = 1) {
  const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, fx = a * a * (3 - 2 * a), fy = b * b * (3 - 2 * b);
  const m = (i, n) => ((i % n) + n) % n, x0 = m(xi, px), x1 = m(xi + 1, px), y0 = m(yi, py), y1 = m(yi + 1, py);
  return mix(mix(hash(x0, y0, s), hash(x1, y0, s), fx), mix(hash(x0, y1, s), hash(x1, y1, s), fx), fy);
}
export function fbm(u, v, px, py, oct = 4, s = 1) { let r = 0, a = .5, t = 0; for (let i = 0; i < oct; i++) { r += a * noise(u, v, px << i, py << i, s + i * 17); t += a; a *= .5; } return r / t; }
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255], mixc = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

// recipe(u,v) -> { h: height 0..1, c: [r,g,b] 0..255, r: roughness 0..1, m?: metalness 0..1 }
function bake(recipe, size, relief) {
  const n = size * size, H = new Float32Array(n), mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); return [c, g, g.createImageData(size, size)]; };
  const C = mk(), N = mk(), R = mk();
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const p = recipe(x / size, 1 - y / size); H[i] = p.h;
    for (let k = 0; k < 3; k++) C[2].data[i * 4 + k] = p.c[k];
    R[2].data[i * 4 + 1] = p.r * 255; R[2].data[i * 4 + 2] = (p.m || 0) * 255; C[2].data[i * 4 + 3] = R[2].data[i * 4 + 3] = N[2].data[i * 4 + 3] = 255;
  }
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const at = (a, b) => H[((b + size) % size) * size + (a + size) % size], dx = (at(x - 1, y) - at(x + 1, y)) * relief, dy = (at(x, y + 1) - at(x, y - 1)) * relief, l = 1 / Math.hypot(dx, dy, 1);
    N[2].data[i * 4] = (dx * l * .5 + .5) * 255; N[2].data[i * 4 + 1] = (dy * l * .5 + .5) * 255; N[2].data[i * 4 + 2] = (l * .5 + .5) * 255;
  }
  return [C, N, R].map(([c, g, d], k) => { g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!k) t.colorSpace = THREE.SRGBColorSpace; return t; });
}
const RECIPES = {
  asphalt: c => (u, v) => { const g = noise(u, v, 210, 210, 2), n = fbm(u, v, 5, 5, 5, 6), w = fbm(u, v, 6, 6, 4, 9), k = 1 - ss(.0, .016, Math.abs(fbm(u + w * .06, v + n * .05, 7, 7, 2, 33) - .5)), patch = ss(.6, .62, fbm(u, v, 3, 3, 2, 51));
    return { h: .4 + g * .25 - k * .35, c: hex(c).map(x => x * (.62 + g * .32 + n * .35) * (1 - k * .38) * (1 - patch * .16)), r: .82 + g * .15 }; },
  concrete: c => (u, v) => { const n = fbm(u, v, 6, 6, 5, 4), g = noise(u, v, 160, 160, 3), j = Math.max(ss(.985, .995, u), 1 - ss(.005, .015, u)), st = ss(.55, .8, fbm(u, v, 4, 4, 4, 12));
    return { h: .5 + g * .12 + n * .1 - j * .4, c: hex(c).map(x => x * (.72 + n * .3 + g * .1 - st * .15) * (1 - j * .45)), r: .9 }; },
  grass: c => (u, v) => { const b = noise(u, v, 190, 90, 2), n = fbm(u, v, 6, 6, 5, 4), y = ss(.45, .7, fbm(u, v, 4, 4, 4, 17)); return { h: b * .7 + n * .4, c: mixc(hex(c), [168, 142, 70], y * .6).map(x => x * (.5 + n * .45 + b * .35)), r: .96 }; },
  snow: c => (u, v) => { const n = fbm(u, v, 5, 5, 6, 8), g = noise(u, v, 170, 170, 4), w = fbm(u + n * .1, v, 3, 14, 4, 12); return { h: n * .7 + w * .25 + g * .1, c: mixc(hex(c), [176, 196, 226], (1 - n) * .55).map(x => x * (.86 + n * .14 + g * .05)), r: .62 + n * .25 }; },
  // glossy bath enamel: hairline grime, a few rust-edged chips, drip stains
  enamel: c => (u, v) => { const n = fbm(u, v, 4, 4, 5, 3), chip = ss(.82, .84, fbm(u, v, 30, 22, 3, 9)), halo = ss(.76, .83, fbm(u, v, 30, 22, 3, 9)), drip = ss(.6, .85, fbm(u, v, 34, 2, 3, 21)) * .35;
    return { h: .5 + n * .12 - chip * .3, c: mixc(mixc(mixc(hex(c), [196, 176, 142], drip * (.4 + n * .7)), [168, 104, 58], halo * .4), [62, 46, 40], chip), r: mix(.13 + n * .16 + drip * .3, .85, chip) }; },
  // planed timber: grain runs along V
  wood: c => (u, v) => { const w = fbm(u, v, 3, 1, 3, 5), g = fbm(u + w * .07, v, 42, 2, 4, 6), ring = .5 + .5 * Math.sin((u * 7 + w * 5) * 6.283), crack = ss(.74, .82, fbm(u + w * .03, v, 60, 3, 3, 8));
    return { h: .6 + g * .3 - crack * .6, c: mixc(mixc(hex(c), hex(c).map(x => x * .5), g * .75 + ring * .16), [38, 24, 16], crack * .8), r: .62 + g * .25 }; },
  // spray paint with scratches down to steel
  paint: c => (u, v) => { const n = fbm(u, v, 5, 5, 5, 2), peel = noise(u, v, 90, 90, 4), sc = ss(.8, .84, fbm(u + v * .3, v, 6, 70, 2, 12)) * ss(.45, .6, n), dust = ss(.5, .8, fbm(u, v, 6, 6, 4, 31));
    return { h: .5 + peel * .05 - sc * .25, c: mixc(mixc(hex(c).map(x => x * (.9 + n * .2)), [150, 138, 120], dust * .16), [150, 152, 155], sc), r: mix(.3 + dust * .3, .38, sc), m: sc * .9 }; },
  panel: c => (u, v) => { const n = fbm(u, v, 5, 5, 5, 2), peel = noise(u, v, 90, 90, 4), sc = 0, dust = ss(.5, .8, fbm(u, v, 6, 6, 4, 31));
    return { h: .5 + peel * .05 - sc * .25, c: mixc(mixc(hex(c).map(x => x * (.9 + n * .2)), [150, 138, 120], dust * .16), [150, 152, 155], sc), r: mix(.3 + dust * .3, .38, sc), m: sc * .9 }; },
  steel: c => (u, v) => { const b = fbm(u, v, 3, 90, 3, 2), rust = ss(.6, .75, fbm(u, v, 7, 7, 4, 14));
    return { h: .5 + b * .08 + rust * .15, c: mixc(hex(c).map(x => x * (.8 + b * .35)), [120, 62, 32], rust * .7), r: mix(.28 + b * .25, .9, rust), m: 1 - rust }; },
  // moulded plastic drum: scuffs and dirt
  plastic: c => (u, v) => { const n = fbm(u, v, 6, 6, 5, 7), sc = ss(.73, .8, fbm(u, v, 80, 5, 2, 3)), d = ss(.52, .8, fbm(u, v, 4, 3, 4, 8));
    return { h: .5 + n * .1 - sc * .12, c: mixc(mixc(hex(c).map(x => x * (.88 + n * .24)), [190, 205, 215], sc * .3), [92, 88, 72], d * .3), r: .36 + n * .2 + d * .25 }; },
  // knit wool: columns of V stitches
  knit: c => (u, v) => { const X = u * 26, Y = v * 34, a = X % 1 - .5, st = (Y + Math.abs(a) * 1.3) % 1, col = 1 - Math.abs(Math.abs(a) - .25) * 4, yarn = Math.sqrt(cl(col)) * Math.sqrt(cl(1 - Math.abs(st - .5) * 1.7)), f = noise(u, v, 200, 200, 6), n = fbm(u, v, 5, 5, 3, 3);
    return { h: yarn * .9 + f * .12, c: hex(c).map(x => x * (.48 + yarn * .5 + f * .12 + (n - .5) * .16)), r: .95 }; },
  // woven cotton / tarp
  canvas: c => (u, v) => { const wv = .5 + .25 * (Math.sin(u * 6.283 * 80) * (Math.floor(v * 160) % 2 ? 1 : -1) + Math.sin(v * 6.283 * 80)), fold = fbm(u, v, 3, 5, 3, 4), stain = ss(.5, .8, fbm(u, v, 4, 4, 5, 19));
    return { h: wv * .3 + fold * 1.6, c: mixc(hex(c).map(x => x * (.6 + wv * .24 + fold * .34)), [110, 88, 56], stain * .28), r: .88 }; },
  skin: c => (u, v) => { const n = fbm(u, v, 7, 7, 4, 2), p = noise(u, v, 150, 150, 3), fr = ss(.8, .86, noise(u, v, 60, 40, 9)) * .22;
    return { h: .5 + p * .06, c: mixc(mixc(hex(c), [214, 118, 92], (n - .35) * .35), [150, 88, 60], fr), r: .5 + n * .16 }; },
  leather: c => (u, v) => { const k = Math.abs(fbm(u, v, 14, 14, 3, 5) - .5) * 2, n = fbm(u, v, 4, 4, 3, 1); return { h: k, c: hex(c).map(x => x * (.62 + k * .3 + n * .25)), r: .5 + n * .25 }; },
  // horizontal cabin boards
  siding: c => (u, v) => { const row = Math.floor(v * 9), y = v * 9 % 1, g = fbm(u + hash(row, 1, 2), v, 5, 60, 4, 6), wear = ss(.52, .74, fbm(u, v, 8, 9, 4, 13)), gap = ss(.0, .1, y);
    return { h: gap * (.4 + y * .5) + g * .1, c: mixc(hex(c).map(x => x * (.72 + hash(row, 5, 1) * .18 + g * .22)), [132, 116, 98], wear * .55).map(x => x * mix(.3, 1, gap)), r: .85 }; },
  shingle: c => (u, v) => { const row = Math.floor(v * 10), y = v * 10 % 1, X = u * 14 + (row % 2) * .5, col = Math.floor(X) % 14, x = X % 1, e = ss(0, .08, x) * ss(0, .14, y), t = hash(col, row, 3), moss = ss(.55, .75, fbm(u, v, 5, 5, 4, 23));
    return { h: e * (.4 + (1 - y) * .5) + t * .15, c: mixc(hex(c).map(q => q * (.6 + t * .6)), [82, 92, 48], moss * .6).map(q => q * mix(.3, 1, e)), r: .92 }; },
  bark: c => (u, v) => { const g = fbm(u, v, 16, 3, 5, 4), k = ss(.35, .6, g); return { h: k, c: hex(c).map(x => x * (.4 + k * .75)), r: .95 }; },
  ground: c => (u, v) => { const n = fbm(u, v, 6, 6, 6, 4), b = noise(u, v, 128, 128, 2), g = ss(.42, .62, fbm(u, v, 4, 4, 4, 41)); return { h: n * .6 + b * .3, c: mixc(hex(c), [96, 104, 52], g * .75).map(x => x * (.6 + n * .5 + b * .22)), r: .97 }; },
  rock: c => (u, v) => { const n = fbm(u, v, 5, 5, 6, 8), k = Math.abs(n - .5) * 3, moss = ss(.55, .72, fbm(u, v, 4, 4, 4, 3)); return { h: n, c: mixc(hex(c).map(x => x * (.55 + n * .8 - k * .1)), [92, 102, 52], moss * .6), r: .9 }; },
};
const cache = {};
// pbr('wood', 0xa9743f, { repeat:[1,2], relief:4, ...MeshPhysicalMaterial params })
export function pbr(kind, color = 0xffffff, { repeat = [1, 1], relief = 3, size = 512, ...o } = {}) {
  const maps = cache[kind + color + relief + size] ||= bake(RECIPES[kind](color), size, relief * size / 256);
  const [map, normalMap, rm] = maps.map(t => { const c = t.clone(); c.repeat.set(...repeat); return c; });
  const fabric = kind === 'knit' || kind === 'canvas', extra = kind === 'enamel' ? { clearcoat: 1, clearcoatRoughness: .08 } : kind === 'paint' || kind === 'panel' ? { clearcoat: .6, clearcoatRoughness: .2 } : fabric ? { sheen: .55, sheenRoughness: .6, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), .35) } : {};
  const needsPhysical = Object.keys(extra).length;
  return new (needsPhysical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ map, normalMap, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, ...extra, ...o });
}
// tileable normal map for water
export function waterNormals(size = 512) { return bake((u, v) => ({ h: 1 - Math.abs(fbm(u, v, 5, 5, 5, 3) - .5) * 2 + fbm(u, v, 9, 9, 4, 8) * .6, c: [0, 0, 0], r: 0 }), size, 9)[1]; }
export function cloudTex(size = 256) { return bake((u, v) => { const n = fbm(u, v, 4, 4, 6, 5) * 255; return { h: 0, c: [n, n, n], r: 0 }; }, size, 0).map((t, i) => { if (!i) t.colorSpace = THREE.NoColorSpace; return t; })[0]; }
