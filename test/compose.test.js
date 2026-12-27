import test from "node:test";
import assert from "node:assert/strict";
import { designs, integral, measure, place } from "../src/studio/compose.js";
import { photoRect, OVERSCAN } from "../src/engine/geometry.js";

const S = 200, V = 133, map = (f) => integral(Float32Array.from({ length: S * V }, (_, i) => f((i % S) / S, Math.floor(i / S) / V)), S, V);
const photo = (inside, box, extra = {}) => ({ w: 3000, h: 2000, cut: true, kind: "subject", box, touch: { l: 0, r: 0, t: 0, b: .3 }, mask: map((x, y) => +inside(x, y)), light: map(() => .3), busy: map(() => .05), ...extra });
const person = photo((x, y) => Math.abs(x - .5) < .09 && y > .3, [.41, .3, .59, 1]);
const wall = { ...photo(() => true, [0, 0, 1, 1]), touch: { l: 1, r: 1, t: 1, b: 1 } };
const pal = ["#304a78", "#d07848", "#e8e0d0", "#182030", "#90a0b8"];

test("a standing subject gets depth, and every digit stays readable", () => {
  const all = designs(person, pal); assert.equal(all.length, 6);
  assert.ok(all.filter((d) => d.depth).length >= 4);
  for (const d of all.filter((x) => x.depth)) { const m = measure(d.look, person); assert.ok(m.max <= .42, `${d.name} hides ${m.max} of a digit`); assert.ok(m.mean > 0, d.name); }
});
test("a subject that fills the photo puts the clock in front", () => { for (const d of designs(wall, pal)) assert.equal(d.look.behind, false, d.name); });
test("without a cutout there are still six designs, none of them needing one", () => { const all = designs({ ...person, cut: false, mask: null, box: undefined }, pal); assert.equal(all.length, 6); assert.ok(all.every((d) => !d.depth && d.look.backdrop !== "colour")); });
test("the clock stays on screen at common laptop shapes", () => { for (const d of designs(person, pal)) for (const [w, h] of [[1366, 768], [1920, 1200], [2256, 1504]]) { const { box } = measure(d.look, person, undefined, w, h); assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= w && box[3] <= h, `${d.name} at ${w}×${h}`); } });
test("heads aren't cropped out of square and portrait photos", () => { const p = { ...photo((x, y) => Math.abs(x - .5) < .3 && y > .1, [.2, .1, .8, 1]), w: 2000, h: 2600 }; const { look, m } = place({ backdrop: "photo", face: "tall", layout: "line", photo: {} }, p); assert.ok(m.head >= .0, JSON.stringify(look)); });
test("bright photos get a dark clock", () => { const d = designs({ ...person, light: map(() => .95) }, pal)[0]; assert.notEqual(d.look.colour, "#ffffff"); });
test("a photo always covers the screen with room to move", () => { for (const x of [0, .5, 1]) for (const zoom of [.5, 1, 2]) { const r = photoRect(1600, 1000, 3000, 2000, { x, y: x, zoom }); assert.ok(r.x < 0 && r.y < 0 && r.x + r.w > 1600 && r.y + r.h > 1000); assert.ok(r.w >= 1600 * OVERSCAN - 1e-6); } });

test("white text stays readable however bright the wallpaper is", async () => {
  const { dimming, solids } = await import("../src/studio/glow.js"), { contrast, mix, hex } = await import("../src/engine/colour.js"), fill = (...c) => Uint8ClampedArray.from({ length: 1600 }, (_, i) => (i % 4 === 3 ? 255 : c[i % 4]));
  for (const c of [[255, 255, 255], [240, 230, 90], [120, 190, 255], [230, 90, 40], [90, 90, 90], [10, 12, 30]]) { const k = dimming(fill(...c)), back = hex(c.map((v) => v * k)), s = solids(fill(...c)); assert.ok(contrast(mix(back, "#ffffff", .77), back) > 4.5, `${c}`); assert.ok(contrast("#ffffff", s.ink) > 10); assert.ok(contrast(mix(s.deep, "#ffffff", .77), s.deep) > 6); }
  assert.equal(dimming(fill(10, 12, 30)), .8);
});
