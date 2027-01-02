// Fast-cut camera. Shots are written in STORY time (the original voice timing); WARP maps playback time to it, so voice, action and cuts speed up together.
import { clamp, smooth } from './engine.js';
export const WARP = [[0, 22.85, 1.22], [22.85, 23.8, 2.7], [23.8, 24.95, 1.22], [24.95, 26.3, 1.4], [26.3, 36.95, 1.22]]; // [from, to, speed]
export const LENGTH = WARP.reduce((s, [a, b, r]) => s + (b - a) / r, 0);
export function story(t) { for (const [a, b, r] of WARP) { const d = (b - a) / r; if (t < d) return a + t * r; t -= d; } return WARP.at(-1)[1]; }
const mix = (a, b, k) => a + (b - a) * k, L3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), out = k => 1 - (1 - k) ** 2.2;
// orbit: angle 0 = in front, + = to the right; angles, radius, height each run from -> to
const orb = (c, a, r, h, k) => { const A = mix(...a, k), R = mix(...r, k); return [c[0] + Math.sin(A) * R, c[1] + mix(...h, k), c[2] + Math.cos(A) * R]; };
const up = (p, y, x = 0, z = 0) => [p[0] + x, p[1] + y, p[2] + z];
// [start, whip-in?, (k, c) => [pos, target, fov, roll]]   c = live points { boy, grip, dad } in world space
export const SHOTS = [
  [0, 0, (k, c) => [orb(up(c.boy, .1), [.35, 1.35], [3.7, 3.0], [2.5, .7], k), up(c.boy, .25, -.25), 48, mix(-.1, .05, k)]],
  [1.55, 1, (k, c) => [L3([2.3, 4.25, 2.3], [1.75, 4.6, 1.7], out(k)), up(c.dad, -.25, .12), mix(56, 46, out(k)), .1]],
  [3.08, 1, (k, c) => [orb(up(c.boy, 0), [-.7, 3.5], [3.3, 3.3], [-.2, 1.0], k), up(c.boy, .25, -.2), 52, .06]],
  [5.33, 1, (k, c) => [orb(up(c.boy, -1.5), [.9, .2], [1.5, 1.8], [0, -.1], k), up(c.boy, .1, -.1), 58, mix(-.14, .1, k)]],
  [6.14, 1, (k, c) => [orb(c.grip, [-.5, .45], [1.7, 1.25], [.1, .25], out(k)), c.grip, 44, mix(.12, -.04, k)]],
  [7.24, 1, (k, c) => [L3([4.6, 5.2, 4.2], [3.4, .55, 5.2], smooth(k)), L3([1.4, 4.4, 0], [1.5, 2.35, 0], smooth(k)), mix(50, 62, k), mix(.08, -.05, k)]],
  [8.9, 1, (k, c) => [orb(c.dad, [.75, .1], [2.9, 2.2], [-.35, -.1], out(k)), up(c.dad, -.3, .2), 46, -.09]],
  [10.36, 1, (k, c) => [L3([.75, 6.75, 1.5], [.95, 6.35, 1.35], k), up(c.boy, .1, 0), mix(50, 60, k), mix(-.05, .16, k)]],
  [11.05, 0, (k, c) => [orb(c.grip, [.6, .15], [1.45, 1.05], [.3, .05], k), c.grip, 42, mix(-.1, .06, k)]],
  [11.98, 1, (k, c) => [orb([-1.25, .95, .1], [1.1, .25], [3.6, 2.7], [.1, .2], out(k)), [-1.22, .98, .1], 46, .04]],
  [13.56, 1, (k, c) => [L3([-1.0, 1.35, 4.2], [-2.0, 1.05, 3.0], out(k)), L3([-1.7, .8, .2], [-2.35, .72, .2], out(k)), mix(52, 46, k), -.05]],
  [15.14, 1, (k, c) => [L3([-.6, .5, 4.4], [2.6, .8, 4.6], k), L3([-.7, .8, -.2], [1.2, .75, -.2], k), 58, mix(.08, -.05, k)]],
  [16.5, 1, (k, c) => [orb([1.42, 0, .1], [.9, .1], [1.9, 2.3], [6.6, 6.2], k), [1.42, 1.6, .1], 62, mix(-.2, .12, k)]],
  [17.66, 1, (k, c) => [orb([1.42, .8, .1], [-.95, .65], [4.9, 4.2], [1.5, .8], k), [1.42, .85, 0], 52, .04]],
  [19.22, 1, (k, c) => [L3([.4, 1.25, 1.9], [1.9, 1.2, 1.8], k), L3([.95, 1.1, -1.2], [1.75, 1.1, -1.2], k), 56, 0]],
  [20.1, 1, (k, c) => [L3([3.4, .5, 5.0], [2.2, .45, 4.2], k), [1.3, 2.75, 0], 64, mix(-.1, .05, k)]],
  [20.86, 0, (k, c) => [L3([.55, 7.0, 1.3], [1.0, 6.3, 1.05], k), [1.5, 2.4, .1], mix(48, 74, k), mix(.12, -.06, k)]],
  [21.74, 1, (k, c) => [orb(c.dad, [.6, .25], [3.0, 2.0], [-1.25, -.95], out(k)), up(c.dad, .02, .05), 44, mix(.08, 0, k)]],
  [23.84, 0, (k, c) => [orb(c.grip, [.3, .55], [1.45, 1.7], [.1, 0], k), c.grip, 46, .05]],
  [24.44, 0, (k, c) => [orb(up(c.boy, .1), [.9, -.35], [2.7, 3.6], [1.3, .9], k), up(c.boy, mix(.15, -.25, k)), 54, mix(.14, -.03, k)]],
  [26.08, 0, (k, c) => [orb([1.42, .8, .1], [-.3, .35], [3.5, 4.4], [.35, .9], out(k)), [1.42, .95, 0], 54, mix(-.07, .03, k)]],
  [27.24, 1, (k, c) => [orb(up(c.boy, .1), [-.6, .35], [2.7, 2.2], [.3, .15], k), up(c.boy, .1), 48, .04]],
  [28.84, 1, (k, c) => [orb([1.42, .8, -.2], [.95, .1], [5.6, 6.6], [.5, 1.0], k), L3([1.42, .9, -.3], [1.42, 1.5, -.5], k), 52, 0]],
  [30.72, 1, (k, c) => [L3([1.42, 1.5, 7.6], [1.42, 1.6, 6.4], k), [1.42, 1.65, -1], 50, 0]],
  [31.98, 1, (k, c) => [L3([-.2, 1.2, 3.1], [3.1, 1.2, 3.1], k), L3([.0, 1.05, 0], [2.8, 1.05, 0], k), 50, .03]],
  [33.42, 1, (k, c) => [orb([1.42, 1, 0], [.4, -.05], [7.9, 7.1], [.4, .7], out(k)), [1.42, 1.4, -.4], 50, 0]],
  [35.04, 1, (k, c) => [orb(c.dad, [.95, .2], [4.2, 2.5], [-.8, -.1], out(k)), up(c.dad, -.35, .05), 46, mix(.1, 0, k)]],
];
const HITS = [[0, .4], [10.35, .5], [11.15, 1], [11.6, 1.2], [24.4, .6], [26.1, 2.2]];
export function shoot(s, t, c, cam) {
  const i = SHOTS.findLastIndex(x => x[0] <= s), [a, , f] = SHOTS[i], b = SHOTS[i + 1]?.[0] ?? 36.95, u = (s - a) / 1.22, k = clamp((s - a) / (b - a)), [p, q, fov, roll] = f(k, c);
  const sh = .012 + HITS.reduce((m, [h, w]) => m + (s > h ? .05 * w * Math.exp(-(s - h) * 4.5) : 0), 0), n = (x, y) => Math.sin(t * x + y) * .6 + Math.sin(t * x * 1.73 + y * 2) * .4;
  const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), e = sh * Math.min(1, d / 3);
  cam.position.set(p[0] + n(27, 0) * e, Math.max(.3, p[1] + n(31, 2) * e), p[2] + n(23, 4) * e); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(q[0] + n(29, 1) * e, q[1] + n(25, 3) * e, q[2]);
  cam.fov = fov * (1 + .13 * Math.exp(-u * 11)); cam.updateProjectionMatrix(); // every cut lands with a small punch-in
  // whip pan: strength of the sideways smear just before and after a cut
  const near = (at, on) => on ? Math.max(0, 1 - Math.abs(s - at) / .13) : 0; return { focus: d, whip: Math.max(near(a, SHOTS[i][1]), SHOTS[i + 1] ? near(b, SHOTS[i + 1][1]) : 0) };
}
