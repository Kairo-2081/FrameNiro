import test from "node:test";
import assert from "node:assert/strict";
import { resize, box, guided, tidy, skyline, fillHole, bounds } from "../src/studio/mask.js";
import { palette, tones, contrast, rgb } from "../src/engine/colour.js";
import { cleanSettings, DEFAULTS } from "../src/main/rules.js";
import { toHalf } from "../scripts/get-model.mjs";

const W = 120, H = 80, px = (f) => { const p = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { const c = f(i % W, Math.floor(i / W)); p.set([...c, 255], i * 4); } return p; };
const hill = (x) => 45 + 12 * Math.sin(x / 15);

test("skyline finds the land under a blue sky and ignores a bird", () => {
  const r = skyline(px((x, y) => (Math.hypot(x - 30, y - 12) < 1.5 ? [20, 20, 20] : y < hill(x) ? [90 + y / 2, 140 + y / 2, 210] : [50, 70, 40])), W, H);
  assert.ok(r); assert.equal(r.mask[12 * W + 30], 0); assert.equal(r.mask[5 * W + 60], 0); assert.equal(r.mask[75 * W + 60], 1); assert.ok(Math.abs(r.sky - .56) < .06);
});
test("a plain dark wall is not taken for sky", () => assert.equal(skyline(px((x, y) => (y < hill(x) ? [100, 85, 70] : [30, 30, 30])), W, H), null));
test("guided filter snaps a soft mask to a hard edge", () => { const n = W * H, I = new Float32Array(n), p = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i % W; I[i] = x < 60 ? .2 : .8; p[i] = Math.min(1, Math.max(0, (x - 52) / 16)); } const g = guided(I, p, W, H, 8, 1e-4), y = 40 * W; assert.ok(g[y + 57] < .3 && g[y + 62] > .7); });
test("specks go, the subject stays", () => { const m = new Float32Array(W * H); for (let y = 20; y < 60; y++) for (let x = 40; x < 80; x++) m[y * W + x] = 1; m[5 * W + 5] = 1; const t = tidy(m, W, H); assert.equal(t[5 * W + 5], 0); assert.equal(t[40 * W + 60], 1); assert.deepEqual(bounds(t, W, H).box, [.3333, .25, .6667, .75]); });
test("the hole behind a subject is filled from around it", () => { const m = new Float32Array(W * H); for (let y = 20; y < 60; y++) for (let x = 40; x < 80; x++) m[y * W + x] = 1; const f = fillHole(px((x, y) => (m[y * W + x] ? [255, 0, 0] : [10, 100, 200])), m, W, H), k = (40 * W + 60) * 3; assert.ok(Math.abs(f[k] - 10) < 2 && Math.abs(f[k + 2] - 200) < 2); });
test("resize and blur keep a flat mask flat", () => { assert.ok(resize(new Float32Array(100).fill(.5), 10, 10, 37, 23).every((v) => Math.abs(v - .5) < 1e-6)); assert.ok(box(new Float32Array(W * H).fill(1), W, H, 9).every((v) => Math.abs(v - 1) < 1e-5)); });
test("palette finds a small vivid area, and its tones stay readable", () => { const p = palette(px((x, y) => (x < 14 && y < 20 ? [230, 80, 30] : [120, 122, 125]))); assert.ok(p.some((h) => { const [r, , b] = rgb(h); return r > 190 && b < 80; })); const t = tones(p); assert.ok(contrast(t.pale, t.deep) > 7); });
test("settings keep only known keys, types and ranges", () => { const s = cleanSettings({ idleMinutes: 900, movement: -4, h24: "yes", current: "../../etc", evil: 1, lockAfter: true }); assert.deepEqual(s, { ...DEFAULTS, idleMinutes: 60, movement: 0, lockAfter: true }); });
test("half-precision numbers are encoded correctly", () => { for (const [v, h] of [[0, 0], [1, 0x3c00], [-2, 0xc000], [.5, 0x3800], [65504, 0x7bff], [1e9, 0x7bff], [5.9604645e-8, 1], [.333251953125, 0x3555]]) assert.equal(toHalf(v), h, String(v)); });
