// The laptop-shaped frame over a photo, and the maths of filling what lies outside it. No DOM, so tests can run it.
// A frame is {x, y, w, h} in the photo's own pixels. It may reach past the photo; those parts are filled in.
export const MOST = .9;     // widest total fill, as a share of the photo's visible part
const NET = 512, STEP = 64, SEAM = 14;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function gaps(f, w, h) { return { l: Math.max(0, -f.x), t: Math.max(0, -f.y), r: Math.max(0, f.x + f.w - w), b: Math.max(0, f.y + f.h - h) }; }
/** How much of the frame has to be made up, 0 to 1. */
export function madeUp(f, w, h) { const g = gaps(f, w, h), iw = f.w - g.l - g.r, ih = f.h - g.t - g.b; return 1 - (iw * ih) / (f.w * f.h); }
/** The frame that fills the screen with photo and nothing else. */
export function cover(w, h, ratio) { const fw = Math.min(w, h * ratio); return { x: (w - fw) / 2, y: (h - fw / ratio) / 2, w: fw, h: fw / ratio }; }
/** The largest frame allowed: the whole photo, unless that would need more fill than looks believable. */
export function widest(w, h, ratio) { const fw = Math.max(w, h * ratio), c = cover(w, h, ratio).w; return Math.min(fw, w / h < ratio ? w * (1 + MOST) : h * (1 + MOST) * ratio, Math.max(fw, c)); }
export function whole(w, h, ratio) { const fw = widest(w, h, ratio); return settle({ x: (w - fw) / 2, y: (h - fw / ratio) / 2, w: fw }, w, h, ratio); }
/** Keeps a frame useful: never smaller than a quarter of the photo, never adrift from it. */
export function settle(f, w, h, ratio) {
  const fw = clamp(f.w, cover(w, h, ratio).w / 4, widest(w, h, ratio)), fh = fw / ratio, cx = f.x + f.w / 2, cy = f.y + (f.h ?? f.w / ratio) / 2;
  const axis = (c, size, all) => (size <= all ? clamp(c - size / 2, 0, all - size) : clamp(c - size / 2, all - size, 0)); return { x: axis(cx, fw, w), y: axis(cy, fh, h), w: fw, h: fh };
}

/** Adds `left` and `right` pixels to a 512-high picture, a little at a time, so each step has plenty of real photo to follow.
 *  `px` is RGB floats 0–255. `run(input)` calls the model and returns 3×512×512 floats from -1 to 1. */
export async function widen(px, w, left, right, run, progress = () => {}) {
  for (const [side, need] of [["left", left], ["right", right]]) {
    if (side === "left") px = mirror(px, w); let todo = need;
    while (todo > 0) {
      const add = Math.min(todo, STEP), known = Math.min(w, NET - add), span = known + add, x = new Float32Array(4 * NET * NET), at = (X) => { const u = Math.max(0, ((X + .5) * span) / NET - .5), i = Math.min(span - 1, u | 0); return i; };
      for (let y = 0; y < NET; y++) for (let X = 0; X < NET; X++) { const i = at(X), k = y * NET + X, real = i < known - 6; x[k] = real ? .5 : -.5; if (real) for (let c = 0; c < 3; c++) x[(c + 1) * NET * NET + k] = px[(y * w + (w - known + i)) * 3 + c] / 127.5 - 1; }
      const made = await run(x), W = w + add, o = new Float32Array(W * NET * 3);
      for (let y = 0; y < NET; y++) { o.set(px.subarray(y * w * 3, (y + 1) * w * 3), y * W * 3); for (let i = known - SEAM; i < span; i++) { if (i < 0) continue; const X = clamp(Math.round(((i + .5) * NET) / span - .5), 0, NET - 1), t = clamp((i - (known - SEAM)) / SEAM, 0, 1), d = (y * W + (w - known) + i) * 3; for (let c = 0; c < 3; c++) { const v = clamp(made[c * NET * NET + y * NET + X] * 127.5 + 127.5, 0, 255); o[d + c] = i < known ? o[d + c] * (1 - t) + v * t : v; } } }
      px = o; w = W; todo -= add; progress();
    }
    if (side === "left") px = mirror(px, w);
  }
  return { px, w };
}
export const stepsFor = (...need) => need.reduce((n, v) => n + Math.ceil(v / STEP), 0);
export function mirror(px, w) { const o = new Float32Array(px.length), h = px.length / 3 / w; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) o[(y * w + x) * 3 + c] = px[(y * w + (w - 1 - x)) * 3 + c]; return o; }
/** Turns a picture on its side, so the same code can add to the top and bottom. */
export function turn(px, w, h) { const o = new Float32Array(px.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) o[(x * h + y) * 3 + c] = px[(y * w + x) * 3 + c]; return o; }

/** Makes a picture four times larger in tiles that overlap, so no joins show. `run(input, h, w)` returns 3×4h×4w floats, 0 to 1. */
export async function enlarge(px, w, h, run, progress = () => {}, tile = 192, pad = 12) {
  const o = new Uint8ClampedArray(w * h * 16 * 4);
  for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) {
    const x0 = Math.max(0, x - pad), y0 = Math.max(0, y - pad), x1 = Math.min(w, x + tile + pad), y1 = Math.min(h, y + tile + pad), tw = x1 - x0, th = y1 - y0, t = new Float32Array(3 * tw * th);
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) for (let c = 0; c < 3; c++) t[c * tw * th + j * tw + i] = px[((y0 + j) * w + x0 + i) * 4 + c] / 255;
    const r = await run(t, th, tw), W = tw * 4, N = W * th * 4, xe = Math.min(w, x + tile) * 4, ye = Math.min(h, y + tile) * 4;
    for (let Y = y * 4; Y < ye; Y++) for (let X = x * 4; X < xe; X++) { const s = (Y - y0 * 4) * W + X - x0 * 4, d = (Y * w * 4 + X) * 4; o[d] = r[s] * 255; o[d + 1] = r[N + s] * 255; o[d + 2] = r[2 * N + s] * 255; o[d + 3] = 255; }
    progress();
  }
  return o;
}
export const tilesFor = (w, h, tile = 192) => Math.ceil(w / tile) * Math.ceil(h / tile);

/** How much real detail a photo holds, as a share of its width: 1 is sharp, .25 means a quarter of the pixels would show the same thing.
 *  Big photos are often small ones made larger, or out of focus, so counting pixels isn't enough. `grey` is 0 to 1. */
export function detail(grey, w, h) {
  const S = 64, spots = []; for (let y = 0; y + S <= h; y += S) for (let x = 0; x + S <= w; x += S) { let d = 0; for (let j = 1; j < S; j += 2) for (let i = 1; i < S; i += 2) { const k = (y + j) * w + x + i; d += Math.abs(grey[k] - grey[k - 1]) + Math.abs(grey[k] - grey[k - w]); } spots.push([d, x, y]); }
  if (!spots.length) return 1; const busy = spots.sort((a, b) => b[0] - a[0]).slice(0, Math.max(4, Math.min(48, Math.round(spots.length * .12)))); // edges tell; empty sky doesn't
  for (const [n, k] of [[8, .125], [6, .17], [4, .25], [3, .33], [2, .5]]) { // shrink each spot n times, stretch it back, and see what was lost
    let lost = 0, all = 0; const m = Math.floor(S / n); for (const [, x, y] of busy) {
      const small = new Float32Array(m * m); let mean = 0; for (let j = 0; j < m * n; j++) for (let i = 0; i < m * n; i++) { const v = grey[(y + j) * w + x + i]; small[((j / n) | 0) * m + ((i / n) | 0)] += v / n / n; mean += v; } mean /= m * n * m * n;
      const at = (i, j) => small[clamp(j, 0, m - 1) * m + clamp(i, 0, m - 1)]; for (let j = n; j < (m - 1) * n; j++) for (let i = n; i < (m - 1) * n; i++) { const u = (i + .5) / n - .5, v = (j + .5) / n - .5, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, o = (at(a, b) * (1 - f) + at(a + 1, b) * f) * (1 - g) + (at(a, b + 1) * (1 - f) + at(a + 1, b + 1) * f) * g, r = grey[(y + j) * w + x + i]; lost += (r - o) ** 2; all += (r - mean) ** 2; } }
    if (lost < all * .012) return k;
  }
  return 1;
}
/** How much is going on along each edge of a photo. Plain sky and flat colour are near 0; wood, leaves and water are above .01. Measure it on a copy 600 pixels long. */
export function edges(grey, w, h) {
  const over = (x0, y0, x1, y1) => { let s = 0, n = 0; for (let y = Math.max(1, y0 | 0); y < y1; y += 2) for (let x = Math.max(1, x0 | 0); x < x1; x += 2) { const k = y * w + x; s += Math.min(.1, Math.abs(grey[k] - grey[k - 1]) + Math.abs(grey[k] - grey[k - w])); n++; } return n ? s / n : 0; };
  return { l: over(0, 0, w * .1, h), r: over(w * .9, 0, w, h), t: over(0, 0, w, h * .1), b: over(0, h * .9, w, h) };
}
/** Shifts the colours of a redrawn edge so they meet the real photo's, most at the join and less further out. RGB floats; `side` pixels on the left were redrawn. */
export function meet(made, real, w, h, side, strip = 16) {
  if (side < 1) return made; const o = made.slice(), n = Math.min(strip, w - side), R = Math.max(2, Math.round(h * .05)), rows = new Float32Array(h * 3); for (let y = 0; y < h; y++) for (let x = side; x < side + n; x++) for (let c = 0; c < 3; c++) rows[y * 3 + c] += (real[(y * w + x) * 3 + c] - made[(y * w + x) * 3 + c]) / n;
  for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) { let v = 0, k = 0; for (let d = -R; d <= R; d++) { const Y = y + d; if (Y < 0 || Y >= h) continue; const q = 1 - Math.abs(d) / (R + 1); v += rows[Y * 3 + c] * q; k += q; } v /= k; for (let x = 0; x < side + n; x++) { const i = (y * w + x) * 3 + c; o[i] = clamp(made[i] + v * (x < side ? 1 - .6 * ((side - x) / side) : 1), 0, 255); } }
  return o;
}
/** Whether a redrawn part still belongs to the photo: in broad strokes it must match the quick fill, which never strays far. Both are RGB floats; `inside(x, y)` says which pixels were redrawn. */
export function belongs(made, quick, w, h, inside, cell = 32) {
  let off = 0, cells = 0; for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) { const a = [0, 0, 0]; let n = 0; for (let j = y; j < Math.min(h, y + cell); j++) for (let i = x; i < Math.min(w, x + cell); i++) if (inside(i, j)) { for (let c = 0; c < 3; c++) a[c] += made[(j * w + i) * 3 + c] - quick[(j * w + i) * 3 + c]; n++; } if (n > cell * 4) { off += Math.abs(a[0] + a[1] + a[2]) / 3 / n; cells++; } }
  return !cells || off / cells < 36; // good results measured up to 24 against a poor quick fill
}
const by64 = (v) => clamp(Math.round(v / 64) * 64, 256, 1024);
/** The size the picture model draws for a screen of this shape, in steps of 64. Larger ones take far longer and start to repeat things, so the HD model does the enlarging. */
export const shapeFor = (ratio, short = 448) => { const r = ratio > 0 && Number.isFinite(ratio) ? clamp(ratio, .5, 2) : 1.6; return r >= 1 ? { w: by64(short * r), h: short } : { w: short, h: by64(short / r) }; };
