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
