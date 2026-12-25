// Turns one analysed photo into six finished screens. Pure functions: no DOM, so tests can run them directly.
import { FACES, STACK_GAP, DATE } from "../engine/faces.js";
import { photoRect, cutRect, lifted } from "../engine/geometry.js";
import { mix, tones, hex, contrast } from "../engine/colour.js";

/** Summed tables over the small analysis maps, so any box can be averaged in one step. */
export function integral(a, w, h) {
  const s = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += a[y * w + x]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + r; } }
  return (x0, y0, x1, y1) => { // u,v in 0..1; outside the photo counts as empty
    const cl = (v, m) => Math.max(0, Math.min(m, Math.round(v * m))), full = Math.max(1, (x1 - x0) * w * (y1 - y0) * h), X0 = cl(x0, w), X1 = cl(x1, w), Y0 = cl(y0, h), Y1 = cl(y1, h);
    if (X1 <= X0 || Y1 <= Y0) return { sum: 0, mean: 0, n: 0 }; const v = s[Y1 * (w + 1) + X1] - s[Y0 * (w + 1) + X1] - s[Y1 * (w + 1) + X0] + s[Y0 * (w + 1) + X0]; return { sum: v, mean: v / full, n: (X1 - X0) * (Y1 - Y0) };
  };
}

/** Boxes of each digit (and the date line) on a W×H screen. */
export function clockCells(look, W, H, metrics) {
  const F = FACES[look.face], stack = look.layout === "stack", m = metrics?.[look.face], asp = stack ? (m?.stack ?? F.aspect * .455) : (m?.line ?? F.aspect);
  const h = Math.min(H * look.size, (W * .94) / asp), w = h * asp, tall = stack ? h * (2 + STACK_GAP) : h, x = W * look.x - w / 2, y = H * look.y - tall / 2, cells = [];
  if (stack) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) cells.push([x + (c * w) / 2, y + r * h * (1 + STACK_GAP), x + ((c + 1) * w) / 2, y + r * h * (1 + STACK_GAP) + h]);
  else { const d = w * .225; for (const c of [0, d, w - 2 * d, w - d]) cells.push([x + c, y, x + c + d, y + h]); }
  const ds = Math.min(H * DATE.size, W * .045), dw = ds * 10.5;
  return { box: [x, y, x + w, y + tall], cells, date: [W * look.x - dw / 2, y - ds * (DATE.gap + .85), W * look.x + dw / 2, y - ds * DATE.gap * .85] };
}

const W = 1600, H = 1000; // designs are judged on a 16:10 screen, then checked at 16:9
export function measure(look, an, metrics, w = W, h = H) {
  const c = clockCells(look, w, h, metrics), cut = an.cut ? cutRect(w, h, an, look) : null, bg = photoRect(w, h, an.w, an.h, look.photo);
  const on = (map, r, b) => map((b[0] - r.x) / r.w, (b[1] - r.y) / r.h, (b[2] - r.x) / r.w, (b[3] - r.y) / r.h).mean;
  const cover = c.cells.map((b) => (cut ? on(an.mask, cut, b) : 0));
  return { ...c, cover, mean: cover.reduce((a, b) => a + b, 0) / 4, max: Math.max(...cover), date: cut ? on(an.mask, cut, c.date) : 0, dateBox: c.date, light: on(an.light, bg, c.box), busy: on(an.busy, bg, c.box),
    seen: cut ? visible(an, cut, w, h) : 1, head: cut && an.kind !== "skyline" && an.touch.t < .02 ? (cut.y + an.box[1] * cut.h) / h : 1, in: c.box[0] > w * .03 && c.box[2] < w * .97 && c.date[1] > h * .035 && c.box[3] < h * .985 };
}
const two = (c) => { const [a, b] = [...c].sort((x, y) => y - x); return a + b; }; // the two most hidden digits together
function visible(an, r, w, h) { const all = an.mask(0, 0, 1, 1).sum || 1; return an.mask(-r.x / r.w, -r.y / r.h, (w - r.x) / r.w, (h - r.y) / r.h).sum / all; }

/** Finds the best clock and photo position for a look. Depth is used only when every digit stays readable. */
export function place(look, an, metrics, want = {}) {
  const free = an.w / an.h < W / H ? [0, .15, .3, .45, .6, .75, .9] : [.5], freeX = an.w / an.h > W / H * 1.08 ? [.3, .4, .5, .6, .7] : [.5];
  const sizes = (want.sizes || [1.12, 1, .86, .72]).map((k) => k * (look.size || FACES[look.face].size)), xs = want.xs || [.5, .3, .7], ys = []; for (let y = .2; y <= .72; y += .02) ys.push(y);
  let best = null, plain = null;
  const up = lifted(look) && look.lift !== false && an.cut, zooms = up ? [1, .88, .76] : [look.photo?.zoom || 1]; // a lifted subject may shrink to leave the clock room
  const pin = an.box ? (an.box[0] + an.box[2]) / 2 : .5;
  for (const py of look.backdrop === "colour" || look.backdrop === "blur" ? [.5] : free) for (const px of look.backdrop === "colour" || look.backdrop === "blur" ? [.5] : freeX) for (const zoom of zooms) for (const size of sizes) for (const x of xs) for (const y of ys) {
    const L = { ...look, size, x, y, photo: { ...look.photo, zoom, x: freeX.length > 1 ? px : .5, y: py } }, m = measure(L, an, metrics); if (!m.in) continue;
    const bottom = m.box[3] / H, common = m.seen * 1.4 + (size / FACES[look.face].size) * .5 - (1 - zoom) * (up ? .8 : 0) - Math.abs(x - .5) * (want.side ? 0 : .55) - Math.max(0, bottom - .62) * 2.2 - Math.abs(y - .3) * .35 - m.busy * .5 - Math.abs(px - pin) * .1 - (m.head < .03 ? 3 + (.03 - m.head) * 6 : 0);
    if (an.cut && m.max <= .42 && two(m.cover) <= .5 && m.mean >= .03 && m.mean <= .3 && m.date <= .04) { const s = common + 1 - Math.abs(m.mean - .12) * 2.4 - m.max * .6; if (!best || s > best.s) best = { s, L: { ...L, behind: true }, m }; }
    const s = common - m.mean * 5 - m.max * 1.5 - m.date * 2 - (size / FACES[look.face].size) * m.mean * 4; if (!plain || s > plain.s) plain = { s, L: { ...L, behind: false }, m };
  }
  if (best) return { look: best.L, m: best.m, depth: true };
  if (!plain) { const L = { ...look, size: FACES[look.face].size * .7, x: .5, y: .3, behind: false, photo: { x: .5, y: .5, ...look.photo } }; return { look: L, m: measure(L, an, metrics), depth: false }; }
  return { look: plain.L, m: plain.m, depth: false };
}

/** Picks white or a deep shade for the clock, whichever reads better on what's behind it. */
export function ink(look, m, t) {
  if (look.backdrop === "colour") return { colour: "#ffffff", colour2: t.pale, shade: 0 };
  if (look.backdrop !== "photo") return { colour: "#ffffff", colour2: mix("#ffffff", t.tint, .55), shade: 0 };
  const g = hex([m.light, m.light, m.light].map((v) => v * 255));
  if (contrast("#ffffff", g) < 1.75 && look.face !== "glass") return { colour: mix(t.deep, "#000000", .1), colour2: mix(t.deep, t.mid, .35), shade: 0 };
  return { colour: "#ffffff", colour2: mix("#ffffff", t.tint, .6), shade: m.light > .5 ? .7 : m.light > .34 ? .4 : .12 };
}

export function designs(an, pal, metrics) {
  const t = tones(pal), base = { layout: "line", week: true, battery: true, date: true, photo: { x: .5, y: .5, zoom: 1 } };
  const canLift = an.cut && an.touch.l < .05 && an.touch.r < .05 && an.touch.t < .02 && an.kind !== "skyline", depth = an.cut;
  const plan = [
    { name: "Natural", backdrop: "photo", face: "tall" },
    { name: "Editorial", backdrop: "photo", face: "serif" },
    canLift ? { name: "Studio", backdrop: "colour", face: "tall", size: .46, want: { sizes: [1.1, 1, .85, .7], xs: [.5] } } : { name: "Quiet", backdrop: "photo", face: "light", size: .15, want: { xs: [.2, .8, .5], side: true } },
    { name: "Glass", backdrop: "photo", face: "glass" },
    { name: depth ? "Spotlight" : "Monochrome", backdrop: "mono", face: "tall", layout: "stack", size: .3, want: { xs: [.24, .76, .32, .68, .5], side: true } },
    canLift ? { name: "Soft focus", backdrop: "blur", face: "serif", size: .34, want: { xs: [.5, .3, .7] } } : { name: "Soft focus", backdrop: "blur", face: "serif", lift: false },
  ];
  const quiet = { name: "Quiet", backdrop: "photo", face: "light", size: .15, want: { xs: [.2, .8, .5], side: true } };
  const solve = ({ name, want, ...p }) => ({ name, r: place({ ...base, ...p, photo: { ...base.photo } }, an, metrics, want) });
  return plan.map((p) => { let s = solve(p); if (canLift && lifted(p) && !s.r.depth && s.r.m.mean > .06) s = solve(p.name === "Studio" ? quiet : { ...p, lift: false, size: undefined, want: undefined }); return s; }).map(({ name, r }) => { return { name, depth: r.depth, look: { ...r.look, ...ink(r.look, r.m, t) } }; });
}
