export const hex = ([r, g, b]) => "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const luma = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = luma(a), y = luma(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
  if (!d) return [0, 0, l];
  const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
export function fromHsl(h, s, l) {
  const f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return hex([f(0), f(8), f(4)]);
}

// Five colours from the photo: the most common ones, with vivid small areas given a fair chance.
export function palette(px, n = 5) {
  const pts = [];
  for (let i = 0; i < px.length; i += 4) { const c = [px[i], px[i + 1], px[i + 2]]; pts.push({ c, w: 0.35 + hsl(c)[1] * (1 - Math.abs(2 * hsl(c)[2] - 1)) }); }
  let cs = [pts.reduce((a, b) => (b.w > a.w ? b : a)).c];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 * 0.6 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 * 0.5;
  while (cs.length < n) { let best = -1, pick; for (const p of pts) { const d = Math.min(...cs.map((c) => d2(c, p.c))) * p.w; if (d > best) { best = d; pick = p.c; } } cs.push([...pick]); }
  let sums;
  for (let it = 0; it < 10; it++) {
    sums = cs.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let k = 0, m = Infinity; cs.forEach((c, i) => { const d = d2(c, p.c); if (d < m) { m = d; k = i; } }); const s = sums[k]; s[0] += p.c[0] * p.w; s[1] += p.c[1] * p.w; s[2] += p.c[2] * p.w; s[3] += p.w; }
    cs = cs.map((c, i) => (sums[i][3] ? sums[i].slice(0, 3).map((v) => v / sums[i][3]) : c));
  }
  return cs.map((c, i) => ({ c, w: sums[i][3] })).sort((a, b) => b.w - a.w).map((x) => hex(x.c));
}
// The photo's signature colour, and pale and deep versions of it that text and backdrops use.
export function tones(pal) {
  const best = [...pal].sort((a, b) => vivid(b) - vivid(a))[0], [h, s] = hsl(rgb(best)), q = Math.min(s, 0.75), grey = s < 0.1 ? 0.25 : 1;
  return { accent: best, pale: fromHsl(h, Math.min(0.85, q * 1.1) * grey, 0.92), tint: fromHsl(h, q * grey, 0.8), mid: fromHsl(h, q * 0.75 * grey, 0.42), deep: fromHsl(h, q * 0.65 * grey, 0.13) };
}
function vivid(h) { const [, s, l] = hsl(rgb(h)); return s * (1 - Math.abs(2 * l - 1.05)); }
