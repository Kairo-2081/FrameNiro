// Mask maths on plain typed arrays. Masks are Float32Array, 0 (background) to 1 (subject).

export function resize(a, w, h, W, H) {
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) { const v = Math.max(0, ((y + .5) * h) / H - .5), j = Math.min(h - 1, v | 0), g = v - j, j1 = Math.min(h - 1, j + 1);
    for (let x = 0; x < W; x++) { const u = Math.max(0, ((x + .5) * w) / W - .5), i = Math.min(w - 1, u | 0), f = u - i, i1 = Math.min(w - 1, i + 1);
      out[y * W + x] = (a[j * w + i] * (1 - f) + a[j * w + i1] * f) * (1 - g) + (a[j1 * w + i] * (1 - f) + a[j1 * w + i1] * f) * g; } }
  return out;
}
export function box(a, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0, n = 0; const q = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += a[q + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += a[q + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[q + x - r - 1]; n--; } t[q + x] = s / n; } }
  const s = new Float64Array(w); let n = 0; for (let y = 0; y < Math.min(r, h); y++) { n++; for (let x = 0; x < w; x++) s[x] += t[y * w + x]; }
  for (let y = 0; y < h; y++) { if (y + r < h) { n++; for (let x = 0; x < w; x++) s[x] += t[(y + r) * w + x]; } if (y - r - 1 >= 0) { n--; for (let x = 0; x < w; x++) s[x] -= t[(y - r - 1) * w + x]; } for (let x = 0; x < w; x++) o[y * w + x] = s[x] / n; }
  return o;
}
/** Guided filter: snaps a soft mask to the edges of the photo's brightness. */
export function guided(I, p, w, h, r, eps) {
  const n = w * h, mul = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o; };
  const mI = box(I, w, h, r), mp = box(p, w, h, r), II = box(mul(I, I), w, h, r), Ip = box(mul(I, p), w, h, r), A = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i++) { A[i] = (Ip[i] - mI[i] * mp[i]) / (II[i] - mI[i] * mI[i] + eps); B[i] = mp[i] - A[i] * mI[i]; }
  const a = box(A, w, h, r), b = box(B, w, h, r), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = Math.min(1, Math.max(0, a[i] * I[i] + b[i])); return o;
}

/** Connected regions of `test`, as {id map, sizes}. */
export function regions(test, w, h) {
  const id = new Int32Array(w * h), size = [0], st = new Int32Array(w * h);
  for (let k = 0; k < w * h; k++) { if (id[k] || !test(k)) continue; const c = size.length; let n = 0, top = 0; st[top++] = k; id[k] = c;
    while (top) { const q = st[--top], x = q % w; n++; for (const m of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (m >= 0 && m < w * h && !id[m] && test(m)) { id[m] = c; st[top++] = m; } } size.push(n); }
  return { id, size };
}
/** Drops specks: anything far smaller than the largest piece. */
export function tidy(m, w, h, share = .02) {
  const { id, size } = regions((k) => m[k] > .35, w, h), big = Math.max(...size); if (!big) return m; const o = m.slice();
  for (let k = 0; k < o.length; k++) if (id[k] && size[id[k]] < big * share) o[k] = 0; return o;
}
/** How sure the subject model was, and how much it found. */
export function certainty(m) { let on = 0, sure = 0, area = 0; for (const v of m) { area += v; if (v > .08) { on++; sure += Math.abs(2 * v - 1); } } return { area: area / m.length, sure: on ? sure / on : 0 }; }

/** Everything that isn't sky, grown from the top edge. Returns null when the photo has no clear sky. */
export function skyline(px, w, h, opts = {}) {
  const n = w * h, sky = new Uint8Array(n), q = new Int32Array(n); let a = 0, b = 0; const at = (k) => [px[k * 4], px[k * 4 + 1], px[k * 4 + 2]];
  const rows = Array.from({ length: h }, () => [0, 0, 0, 0]), add = (k) => { sky[k] = 1; q[b++] = k; const r = rows[(k / w) | 0], c = at(k); r[0] += c[0]; r[1] += c[1]; r[2] += c[2]; r[3]++; };
  const d = (c, e) => Math.abs(c[0] - e[0]) * .8 + Math.abs(c[1] - e[1]) + Math.abs(c[2] - e[2]) * .7;
  // start from the most common colour along the top edge
  const top = Array.from({ length: w }, (_, x) => at(x + w)), votes = top.map((c) => top.filter((e) => d(c, e) < 40).length), seed = top[votes.indexOf(Math.max(...votes))];
  for (let x = 0; x < w; x++) if (d(top[x], seed) < 60) add(x);
  const started = b / w; if (started < .35) return null;
  while (a < b) { const k = q[a++], x = k % w, y = (k / w) | 0, c = at(k), r = rows[y][3] > 4 ? rows[y] : rows[Math.max(0, y - 1)], mean = r[3] ? [r[0] / r[3], r[1] / r[3], r[2] / r[3]] : c;
    for (const m of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (m >= 0 && m < n && !sky[m]) { const e = at(m); if (d(c, e) < 17 && d(mean, e) < 95) add(m); } }
  let m = new Float32Array(n); for (let k = 0; k < n; k++) m[k] = sky[k] ? 0 : 1;
  const land = regions((k) => m[k] > .5, w, h), base = new Set(); for (let x = 0; x < w; x++) base.add(land.id[n - w + x]);
  for (let k = 0; k < n; k++) if (m[k] && !base.has(land.id[k])) m[k] = 0;           // birds, clouds and dust go back to the sky
  const holes = regions((k) => m[k] < .5, w, h); for (let k = 0; k < n; k++) if (m[k] < .5 && holes.size[holes.id[k]] < n * .002) m[k] = 1;
  const mean = [0, 0, 0]; let z = 0; for (let k = 0; k < n; k++) if (m[k] < .5) { const c = at(k); z++; for (let i = 0; i < 3; i++) mean[i] += c[i]; } for (let i = 0; i < 3; i++) mean[i] /= z || 1;
  const bright = (mean[0] * .299 + mean[1] * .587 + mean[2] * .114) / 255, sky_ = bright > .6 || (mean[2] > mean[0] + 10 && mean[2] >= mean[1] - 2); // walls and forests can be smooth too; skies are pale or blue
  const share = 1 - m.reduce((s, v) => s + v, 0) / n; let floor = 0; for (let x = 0; x < w; x++) floor += m[n - w + x];
  if (opts.debug) opts.debug({ share, floor: floor / w, started, mean, bright });
  return sky_ && share > .1 && share < .88 && floor > w * .55 ? { mask: m, sky: share } : null;
}

/** How much of a skyline's edge has nothing to show for it: 0 when land and sky always differ there, 1 when they look the same on both sides. A sky cut in half by mistake scores high. */
export function doubt(px, m, w, h, reach = 4) {
  const at = (x, y) => { const c = [0, 0, 0]; let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = (Y * w + X) * 4; for (let q = 0; q < 3; q++) c[q] += px[k + q]; n++; } return c.map((v) => v / n); }; let all = 0, weak = 0;
  const look = (x, y, dx, dy) => { const a = [x - dx * reach, y - dy * reach], b = [x + dx * reach, y + dy * reach]; if ([a[0], b[0]].some((v) => v < 1 || v >= w - 1) || [a[1], b[1]].some((v) => v < 1 || v >= h - 1)) return; const p = at(...a), q = at(...b); all++; if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 30) weak++; };
  for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const v = m[y * w + x] > .5; if (v !== m[(y - 1) * w + x] > .5) look(x, y, 0, 1); if (v !== m[y * w + x - 1] > .5) look(x, y, 1, 0); }
  return all ? weak / all : 0;
}
/** Fills the hole behind the subject from its surroundings, so depth movement never shows a double edge. */
export function fillHole(px, m, w, h) {
  const levels = [{ w, h, c: new Float32Array(w * h * 3), a: new Float32Array(w * h) }], L = levels[0];
  for (let k = 0; k < w * h; k++) { const a = m[k] > .02 ? 0 : 1; L.a[k] = a; for (let c = 0; c < 3; c++) L.c[k * 3 + c] = px[k * 4 + c] * a; }
  while (levels.at(-1).w > 2 && levels.at(-1).h > 2) { const p = levels.at(-1), W = (p.w + 1) >> 1, H = (p.h + 1) >> 1, o = { w: W, h: H, c: new Float32Array(W * H * 3), a: new Float32Array(W * H) };
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const s = y * p.w + x, d = (y >> 1) * W + (x >> 1); o.a[d] += p.a[s]; for (let c = 0; c < 3; c++) o.c[d * 3 + c] += p.c[s * 3 + c]; }
    for (let k = 0; k < W * H; k++) if (o.a[k] > 1) { for (let c = 0; c < 3; c++) o.c[k * 3 + c] /= o.a[k]; o.a[k] = 1; } levels.push(o); }
  for (let i = levels.length - 2; i >= 0; i--) { const p = levels[i], q = levels[i + 1];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const s = y * p.w + x; if (p.a[s] >= 1) continue; const u = Math.max(0, x / 2 - .25), v = Math.max(0, y / 2 - .25), a = Math.min(q.w - 1, u | 0), b = Math.min(q.h - 1, v | 0), f = u - a, g = v - b, a1 = Math.min(q.w - 1, a + 1), b1 = Math.min(q.h - 1, b + 1);
      for (let c = 0; c < 3; c++) { const t = (q.c[(b * q.w + a) * 3 + c] * (1 - f) + q.c[(b * q.w + a1) * 3 + c] * f) * (1 - g) + (q.c[(b1 * q.w + a) * 3 + c] * (1 - f) + q.c[(b1 * q.w + a1) * 3 + c] * f) * g; p.c[s * 3 + c] = p.c[s * 3 + c] + t * (1 - p.a[s]); } p.a[s] = 1; } }
  return L.c;
}
export function bounds(m, w, h) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0; const t = { l: 0, r: 0, t: 0, b: 0 };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] > .4) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < 2) t.l += 1 / h; if (x > w - 3) t.r += 1 / h; if (y < 2) t.t += 1 / w; if (y > h - 3) t.b += 1 / w; }
  for (const k in t) t[k] = +(t[k] / 2).toFixed(3); return x1 <= x0 ? null : { box: [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h].map((v) => +v.toFixed(4)), touch: t };
}
