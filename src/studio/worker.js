// Heavy photo work, off the interface thread. The photo never leaves this process except to be saved on this laptop.
import { resize, guided, tidy, certainty, skyline, fillHole, bounds, doubt } from "./mask.js";
import { palette } from "../engine/colour.js";
import { gaps, widen, turn, mirror, enlarge, stepsFor, tilesFor, detail, edges, meet, belongs, shapeFor } from "./frame.js";

const MAX = 2880, SMALL = 960, NET = 1024, MAP = 240;
let S = null; // the photo being worked on
const canvas = (w, h) => new OffscreenCanvas(w, h), ctx = (c) => c.getContext("2d", { willReadFrequently: true });
const draw = (src, w, h) => { const c = canvas(w, h), g = ctx(c); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, w, h); return c; };
const pixels = (c) => ctx(c).getImageData(0, 0, c.width, c.height).data;
const blob = (c, type, quality) => c.convertToBlob({ type, quality });

const steps = {
  async open({ file }) {
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("unreadable"); }
    if (Math.min(bmp.width, bmp.height) < 200) throw new Error("small");
    const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k), photo = draw(bmp, w, h), bmp0 = { w: bmp.width, h: bmp.height }; bmp.close();
    const px = pixels(photo), grey = new Float32Array(w * h); for (let i = 0; i < grey.length; i++) grey[i] = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) / 255;
    S = { photo, px, grey, w, h, masks: {} };
    S.full = { w: bmp0.w, h: bmp0.h }; S.detail = detail(grey, w, h); return { w, h, real: S.full, detail: S.detail, edges: edgesOf(photo), preview: await blob(draw(photo, ...fit(w, h, SMALL)), "image/jpeg", .88) };
  },
  /** Cuts the photo to a frame. Fills any part of it outside the photo, and can redraw everything in HD. `redraw` says what the photo shows, and lets the picture model go over the filled part. */
  async frame({ frame: f, hd, width, redraw }) {
    const { photo } = S, g = gaps(f, S.w, S.h), ix = f.x + g.l, iy = f.y + g.t, iw = f.w - g.l - g.r, ih = f.h - g.t - g.b, fills = g.l + g.r + g.t + g.b > .5, W = Math.round(Math.min(MAX, hd ? Math.max(width, 1920) : Math.max(f.w, fills ? 1600 : 0))), k = W / f.w, H = Math.round(f.h * k), out = canvas(W, H), o = ctx(out); o.imageSmoothingQuality = "high";
    const e = 512 / ih, L = Math.round(g.l * e), Rr = Math.round(g.r * e), mid = Math.max(16, Math.round(iw * e)), row = mid + L + Rr, v = 512 / row, T = Math.round(g.t * e * v), B = Math.round(g.b * e * v), rich = iw * S.detail >= W * .9, sk = hd ? Math.max(Math.min(1, 160 / Math.min(iw, ih)), Math.min(rich ? 1 : S.detail, Math.sqrt(1.3e6 / (iw * ih)))) : 0, sw = Math.round(iw * sk), sh = Math.round(ih * sk);
    const inPart = (n, m) => (n ? tilesFor(n, m) : 0); let done = 0; const total = stepsFor(L, Rr, T, B) + inPart(L, 512) + inPart(Rr, 512) + inPart(T, 512) + inPart(B, 512) + (hd && !rich ? tilesFor(sw, sh) : 0), tick = () => postMessage({ progress: ++done / Math.max(1, total) });
    const gen = (x) => ask("widen", x, [1, 4, 512, 512]), big = async (c) => { const r = await enlarge(pixels(c), c.width, c.height, (t, a, b) => ask("hd", t, [1, 3, a, b]), tick), z = canvas(c.width * 4, c.height * 4); ctx(z).putImageData(new ImageData(r, z.width, z.height), 0, 0); return z; };
    const rgb = (c) => { const p = pixels(c), r = new Float32Array(c.width * c.height * 3); for (let i = 0; i < c.width * c.height; i++) for (let q = 0; q < 3; q++) r[i * 3 + q] = p[i * 4 + q]; return r; }, back = (p, w) => { const h = p.length / 3 / w, c = canvas(w, h), a = ctx(c), d = a.createImageData(w, h); for (let i = 0; i < w * h; i++) { for (let q = 0; q < 3; q++) d.data[i * 4 + q] = p[i * 3 + q]; d.data[i * 4 + 3] = 255; } a.putImageData(d, 0, 0); return c; };
    const part = (c, x, y, w, h) => { const z = canvas(w, h); ctx(z).drawImage(c, x, y, w, h, 0, 0, w, h); return z; }, crop = (w, h) => { const c = canvas(w, h), a = ctx(c); a.imageSmoothingQuality = "high"; a.drawImage(photo, ix, iy, iw, ih, 0, 0, w, h); return c; };
    if (fills) {
      const a = await widen(rgb(crop(mid, 512)), mid, L, Rr, gen, tick), wide = back(a.px, a.w), top = g.t * k, tall = ih * k, seam = 1.02; o.drawImage(wide, 0, top, W, tall);
      if (L) o.drawImage(await big(part(wide, 0, 0, L, 512)), 0, top, g.l * k * seam, tall); if (Rr) o.drawImage(await big(part(wide, a.w - Rr, 0, Rr, 512)), W - g.r * k, top, g.r * k, tall);
      if (T || B) { const flat = canvas(512, Math.max(16, Math.round(512 * v))); { const q = ctx(flat); q.imageSmoothingQuality = "high"; q.drawImage(wide, 0, 0, 512, flat.height); } const n = flat.height, b = await widen(turn(rgb(flat), 512, n), n, T, B, gen, tick), up = back(turn(b.px, b.w, 512), 512); if (T) o.drawImage(await big(part(up, 0, 0, 512, T)), 0, 0, W, top + 1); if (B) o.drawImage(await big(part(up, 0, b.w - B, 512, B)), 0, top + tall - 1, W, g.b * k + 1); }
    }
    /** Goes over the filled part with the picture model, which follows the photo far better than the quick fill it starts from. */
    const again = async () => {
      const z = shapeFor(f.w / f.h), c = canvas(z.w, z.h), a = ctx(c), q = z.w / f.w, qy = z.h / f.h, X = g.l * q, Y = g.t * qy, IW = iw * q, IH = ih * qy, lap = 10; a.imageSmoothingQuality = "high"; a.drawImage(out, 0, 0, z.w, z.h); a.drawImage(photo, ix, iy, iw, ih, X, Y, IW, IH);
      const m = canvas(z.w, z.h), b = ctx(m); b.fillStyle = "#fff"; b.fillRect(0, 0, z.w, z.h); b.filter = "blur(4px)"; b.fillStyle = "#000"; const x0 = g.l > .5 ? X + lap : -20, y0 = g.t > .5 ? Y + lap : -20, x1 = g.r > .5 ? X + IW - lap : z.w + 20, y1 = g.b > .5 ? Y + IH - lap : z.h + 20; b.fillRect(x0, y0, x1 - x0, y1 - y0);
      const bytes = await sides(await blob(c, "image/png"), await blob(m, "image/png"), z.w, z.h, redraw), done = await createImageBitmap(new Blob([bytes])), was = rgb(c); let px = rgb(draw(done, z.w, z.h));
      const L2 = Math.round(X), R2 = Math.round(z.w - X - IW), T2 = Math.round(Y), B2 = Math.round(z.h - Y - IH), flip = (p) => mirror(p, z.w); px = meet(px, was, z.w, z.h, L2); if (R2) px = flip(meet(flip(px), flip(was), z.w, z.h, R2));
      if (T2 || B2) { const tw = turn(was, z.w, z.h); let t = meet(turn(px, z.w, z.h), tw, z.h, z.w, T2); if (B2) t = mirror(meet(mirror(t, z.h), mirror(tw, z.h), z.h, z.w, B2), z.h); px = turn(t, z.h, z.w); }
      if (!belongs(px, was, z.w, z.h, (x, y) => x < L2 || x >= z.w - R2 || y < T2 || y >= z.h - B2)) throw new Error("strayed"); const fresh = back(px, z.w); for (const [x, y, w, h] of [[0, 0, L2 && L2 + lap, z.h], [R2 ? z.w - R2 - lap : 0, 0, R2 && R2 + lap, z.h], [0, 0, z.w, T2 && T2 + lap], [0, B2 ? z.h - B2 - lap : 0, z.w, B2 && B2 + lap]]) if (w && h) o.drawImage(await big(part(fresh, x, y, w, h)), (x * W) / z.w, (y * H) / z.h, (w * W) / z.w, (h * H) / z.h);
    };
    // the real photo goes on top, fading in over a narrow band where it meets a filled part
    let quick = false; if (fills && redraw) try { await again(); } catch (e) { quick = e.message || true; } // the quick fill is already there
    const real = hd && !rich ? await big(crop(sw, sh)) : crop(Math.round(iw * k), Math.round(ih * k)), c = canvas(Math.round(iw * k), Math.round(ih * k)), q = ctx(c), band = Math.min(c.width, c.height) * (redraw ? .035 : .02); q.imageSmoothingQuality = "high"; q.drawImage(real, 0, 0, c.width, c.height); q.globalCompositeOperation = "destination-out";
    for (const [on, x0, y0, x1, y1] of [[g.l, 0, 0, band, 0], [g.r, c.width, 0, c.width - band, 0], [g.t, 0, 0, 0, band], [g.b, 0, c.height, 0, c.height - band]]) if (on > .5) { const n = q.createLinearGradient(x0, y0, x1, y1); n.addColorStop(0, "#000"); n.addColorStop(1, "#0000"); q.fillStyle = n; q.fillRect(0, 0, c.width, c.height); }
    o.drawImage(c, g.l * k, g.t * k); const file = await blob(out, "image/jpeg", .94), plain = canvas(...fit(W, H, 1400)), z = ctx(plain); z.fillStyle = "#17142b"; z.fillRect(0, 0, plain.width, plain.height); z.drawImage(photo, ix, iy, iw, ih, (g.l * k * plain.width) / W, (g.t * k * plain.height) / H, (iw * k * plain.width) / W, (ih * k * plain.height) / H);
    return { file, before: await blob(plain, "image/jpeg", .9), w: W, h: H, quick };
  },
  async tensor() { const p = pixels(draw(S.photo, NET, NET)), t = new Float32Array(3 * NET * NET); for (let i = 0; i < NET * NET; i++) for (let c = 0; c < 3; c++) t[c * NET * NET + i] = p[i * 4 + c] / 255 - .5; return { data: t, transfer: [t.buffer] }; },
  /** Takes the model's raw answer and also looks for a skyline, then says which cutout to trust. */
  async masks({ raw }) {
    const { w, h } = S; if (raw) { let lo = Infinity, hi = -Infinity; for (const v of raw) { if (v < lo) lo = v; if (v > hi) hi = v; } const m = raw.map((v) => (v - lo) / (hi - lo || 1)); if (hi > .25) S.masks.subject = { m: tidy(m, NET, NET), w: NET, h: NET, ...certainty(m) }; }
    const [a, b] = fit(w, h, 720), view = pixels(draw(S.photo, a, b)), sk = skyline(view, a, b), unsure = sk ? doubt(view, sk.mask, a, b) : 0; if (sk) S.masks.skyline = { m: sk.mask, w: a, h: b, sky: sk.sky };
    const s = S.masks.subject, good = s && s.area > .012 && s.sure > .8; let rivals = 0;
    if (s && sk) { const q = resize(s.m, NET, NET, a, b), bb = bounds(q, a, b); // does something else reach as high into the sky as the subject does?
      if (bb) { const mid = Math.round((bb.box[1] + (bb.box[3] - bb.box[1]) * .5) * b), x0 = bb.box[0] * a - a * .02, x1 = bb.box[2] * a + a * .02; for (let x = 0; x < a; x++) if ((x < x0 || x > x1) && sk.mask[Math.min(b - 1, mid) * a + x]) rivals += 1 / a; }
      for (let i = 0; i < q.length; i++) if (q[i] > .5 && sk.mask[i] < q[i]) sk.mask[i] = q[i]; }
    return { rivals, best: good && (unsure > .25 || !(rivals > .04 && s.area < .3 && sk.sky > .25)) ? "subject" : sk ? "skyline" : s && s.area > .03 && s.sure > .7 ? "subject" : "none", has: { subject: !!s, skyline: !!sk }, area: s?.area, sure: s?.sure };
  },
  async cut({ kind }) { const { w, h, grey } = S, src = S.masks[kind]; S.kind = src ? kind : "none"; if (!src) { S.mask = null; return build(); }
    const r = Math.max(2, Math.round(Math.max(w, h) / (kind === "skyline" ? 380 : 300))), up = resize(src.m, src.w, src.h, w, h), g = guided(grey, up, w, h, r, kind === "skyline" ? 2e-4 : 4e-4), o = new Float32Array(w * h);
    for (let i = 0; i < o.length; i++) { const v = up[i] > .985 ? 1 : up[i] < .015 ? 0 : g[i], t = Math.min(1, Math.max(0, (v - .1) / .8)); o[i] = t * t * (3 - 2 * t); } S.mask = o; return build(); },
  /** Reopens a saved screen so its cutout can be corrected. */
  async reopen({ photo, cut, kind }) { await steps.open({ file: photo }); const c = pixels(draw(await createImageBitmap(cut), S.w, S.h)); S.mask = new Float32Array(S.w * S.h); for (let i = 0; i < S.mask.length; i++) S.mask[i] = c[i * 4 + 3] / 255; S.kind = kind; return { w: S.w, h: S.h }; },
  /** Builds everything a screen needs from a photo and a cutout that are already right. */
  async rebuild(args) { await steps.reopen(args); return build(); },
  async maskImage() { const c = canvas(...fit(S.w, S.h, 1440)), g = ctx(c), id = g.createImageData(c.width, c.height), m = S.mask ? resize(S.mask, S.w, S.h, c.width, c.height) : new Float32Array(c.width * c.height); for (let i = 0; i < m.length; i++) id.data[i * 4 + 3] = m[i] * 255; g.putImageData(id, 0, 0); return { bitmap: c.transferToImageBitmap() }; },
  async touchUp({ bitmap }) { const was = S.mask, c = pixels(draw(bitmap, S.w, S.h)), n = S.w * S.h, o = new Float32Array(n); for (let i = 0; i < n; i++) { const v = c[i * 4 + 3] / 255; o[i] = was && Math.abs(v - was[i]) < .25 ? was[i] : v; } S.mask = o; if (S.kind === "none") S.kind = "subject"; return build(); },
};

const edgesOf = (photo) => { const [a, b] = fit(photo.width, photo.height, 600), p = pixels(draw(photo, a, b)), g = new Float32Array(a * b); for (let i = 0; i < g.length; i++) g[i] = (p[i * 4] * .299 + p[i * 4 + 1] * .587 + p[i * 4 + 2] * .114) / 255; return edges(g, a, b); };
function fit(w, h, m) { const k = Math.min(1, m / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; }

async function build() {
  const { photo, px, grey, w, h } = S, small = fit(w, h, SMALL); let mask = S.mask, meta = { w, h, cut: false, kind: S.kind }; const files = {};
  files["photo.jpg"] = await blob(photo, "image/jpeg", .92); files["photo-s.jpg"] = await blob(draw(photo, ...small), "image/jpeg", .86);
  const b = mask && bounds(mask, w, h); if (!b) { mask = null; meta.kind = "none"; }
  if (mask) {
    Object.assign(meta, b, { cut: true }); const [a, c] = fit(w, h, 1200), sm = resize(mask, w, h, a, c), wide = new Float32Array(a * c), R = Math.max(2, Math.round(Math.max(a, c) / 170));
    { let t = sm; for (let p = 0; p < 2; p++) { const q = new Float32Array(a * c); for (let y = 0; y < c; y++) for (let x = 0; x < a; x++) { let v = 0; for (let d = -R; d <= R; d++) { const X = p ? x : Math.min(a - 1, Math.max(0, x + d)), Y = p ? Math.min(c - 1, Math.max(0, y + d)) : y; if (t[Y * a + X] > v) v = t[Y * a + X]; } q[y * a + x] = v; } t = q; } wide.set(t); }
    const fill = fillHole(pixels(draw(photo, a, c)), wide, a, c), fc = canvas(a, c), fg = ctx(fc), fi = fg.createImageData(a, c), hi = fg.createImageData(a, c); for (let i = 0; i < a * c; i++) { for (let q = 0; q < 3; q++) fi.data[i * 4 + q] = fill[i * 3 + q]; fi.data[i * 4 + 3] = 255; hi.data[i * 4 + 3] = wide[i] > .02 ? 255 : 0; }
    fg.putImageData(fi, 0, 0); const full = draw(fc, w, h), fp = pixels(full);
    // background: the photo with the subject's place filled in
    const hole = canvas(a, c); ctx(hole).putImageData(hi, 0, 0); const patch = canvas(w, h), pg = ctx(patch); pg.filter = `blur(${Math.max(1, w / 900)}px)`; pg.drawImage(hole, 0, 0, w, h); pg.filter = "none"; pg.globalCompositeOperation = "source-in"; pg.drawImage(full, 0, 0); const bg = draw(photo, w, h); ctx(bg).drawImage(patch, 0, 0);
    // subject: remove the old background's colour from soft edges such as hair
    const cc = canvas(w, h), cg = ctx(cc), ci = cg.createImageData(w, h), d = ci.data; for (let i = 0; i < w * h; i++) { const m = mask[i]; if (m <= 0) continue; const k = Math.max(m, .25); for (let q = 0; q < 3; q++) { const I = px[i * 4 + q]; d[i * 4 + q] = m > .97 ? I : Math.min(255, Math.max(0, (I - (1 - m) * fp[i * 4 + q]) / k * (k / Math.max(m, k)))); } d[i * 4 + 3] = m * 255; } cg.putImageData(ci, 0, 0);
    files["bg.jpg"] = await blob(bg, "image/jpeg", .92); files["bg-s.jpg"] = await blob(draw(bg, ...small), "image/jpeg", .86); files["cut.webp"] = await blob(cc, "image/webp", .92); files["cut-s.webp"] = await blob(draw(cc, ...small), "image/webp", .9);
  }
  const [mw, mh] = fit(w, h, MAP), light = resize(box2(grey, w, h, mw, mh), mw, mh, mw, mh), busy = new Float32Array(mw * mh); for (let y = 1; y < mh; y++) for (let x = 1; x < mw; x++) busy[y * mw + x] = Math.min(1, (Math.abs(light[y * mw + x] - light[y * mw + x - 1]) + Math.abs(light[y * mw + x] - light[(y - 1) * mw + x])) * 6);
  return { meta, files, palette: palette(pixels(draw(photo, 48, 48))), maps: { w: mw, h: mh, light, busy, mask: mask ? box2(mask, w, h, mw, mh) : null } };
}
function box2(a, w, h, W, H) { const o = new Float32Array(W * H), n = new Uint32Array(W * H); for (let y = 0; y < h; y++) { const Y = Math.min(H - 1, ((y * H) / h) | 0); for (let x = 0; x < w; x++) { const k = Y * W + Math.min(W - 1, ((x * W) / w) | 0); o[k] += a[y * w + x]; n[k]++; } } for (let k = 0; k < o.length; k++) o[k] /= n[k] || 1; return o; }

/** Models live in another process, so the page passes each question on and returns the answer. */
const asks = new Map(); let asking = 0;
const ask = (model, data, dims) => new Promise((a, b) => { asks.set(++asking, [a, b]); postMessage({ ask: asking, model, data, dims }, [data.buffer]); });
const sides = (picture, mask, w, h, about) => new Promise((a, b) => { asks.set(++asking, [a, b]); postMessage({ ask: asking, sides: [picture, mask, w, h, about] }); });
onmessage = async ({ data: { id, step, args, answer, data, error } }) => { if (answer) { const p = asks.get(answer); asks.delete(answer); return error ? p[1](new Error(error)) : p[0](data); } try { const r = await steps[step](args || {}); postMessage({ id, ok: r }, r?.bitmap ? [r.bitmap] : r?.transfer || []); } catch (e) { postMessage({ id, error: e.message }); } };
