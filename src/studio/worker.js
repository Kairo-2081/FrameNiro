// Heavy photo work, off the interface thread. The photo never leaves this process except to be saved on this laptop.
import { resize, guided, tidy, certainty, skyline, fillHole, bounds } from "./mask.js";
import { palette } from "../engine/colour.js";

const MAX = 2880, SMALL = 960, NET = 1024, MAP = 240;
let S = null; // the photo being worked on
const canvas = (w, h) => new OffscreenCanvas(w, h), ctx = (c) => c.getContext("2d", { willReadFrequently: true });
const draw = (src, w, h) => { const c = canvas(w, h), g = ctx(c); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, w, h); return c; };
const pixels = (c) => ctx(c).getImageData(0, 0, c.width, c.height).data;
const blob = (c, type, quality) => c.convertToBlob({ type, quality });

const steps = {
  async open({ file }) {
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("unreadable"); }
    if (Math.min(bmp.width, bmp.height) < 400) throw new Error("small");
    const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k), photo = draw(bmp, w, h); bmp.close();
    const px = pixels(photo), grey = new Float32Array(w * h); for (let i = 0; i < grey.length; i++) grey[i] = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) / 255;
    S = { photo, px, grey, w, h, masks: {} };
    return { w, h, preview: await blob(draw(photo, ...fit(w, h, SMALL)), "image/jpeg", .88) };
  },
  async tensor() { const p = pixels(draw(S.photo, NET, NET)), t = new Float32Array(3 * NET * NET); for (let i = 0; i < NET * NET; i++) for (let c = 0; c < 3; c++) t[c * NET * NET + i] = p[i * 4 + c] / 255 - .5; return { data: t, transfer: [t.buffer] }; },
  /** Takes the model's raw answer and also looks for a skyline, then says which cutout to trust. */
  async masks({ raw }) {
    const { w, h } = S; if (raw) { let lo = Infinity, hi = -Infinity; for (const v of raw) { if (v < lo) lo = v; if (v > hi) hi = v; } const m = raw.map((v) => (v - lo) / (hi - lo || 1)); if (hi > .25) S.masks.subject = { m: tidy(m, NET, NET), w: NET, h: NET, ...certainty(m) }; }
    const [a, b] = fit(w, h, 720), sk = skyline(pixels(draw(S.photo, a, b)), a, b); if (sk) S.masks.skyline = { m: sk.mask, w: a, h: b, sky: sk.sky };
    const s = S.masks.subject, good = s && s.area > .012 && s.sure > .8; let rivals = 0;
    if (s && sk) { const q = resize(s.m, NET, NET, a, b), bb = bounds(q, a, b); // does something else reach as high into the sky as the subject does?
      if (bb) { const mid = Math.round((bb.box[1] + (bb.box[3] - bb.box[1]) * .5) * b), x0 = bb.box[0] * a - a * .02, x1 = bb.box[2] * a + a * .02; for (let x = 0; x < a; x++) if ((x < x0 || x > x1) && sk.mask[Math.min(b - 1, mid) * a + x]) rivals += 1 / a; }
      for (let i = 0; i < q.length; i++) if (q[i] > .5 && sk.mask[i] < q[i]) sk.mask[i] = q[i]; }
    return { rivals, best: good && !(rivals > .04 && s.area < .3 && sk.sky > .25) ? "subject" : sk ? "skyline" : s && s.area > .03 && s.sure > .7 ? "subject" : "none", has: { subject: !!s, skyline: !!sk }, area: s?.area, sure: s?.sure };
  },
  async cut({ kind }) { const { w, h, grey } = S, src = S.masks[kind]; S.kind = src ? kind : "none"; if (!src) { S.mask = null; return build(); }
    const r = Math.max(2, Math.round(Math.max(w, h) / (kind === "skyline" ? 380 : 300))), up = resize(src.m, src.w, src.h, w, h), g = guided(grey, up, w, h, r, kind === "skyline" ? 2e-4 : 4e-4), o = new Float32Array(w * h);
    for (let i = 0; i < o.length; i++) { const v = up[i] > .985 ? 1 : up[i] < .015 ? 0 : g[i], t = Math.min(1, Math.max(0, (v - .1) / .8)); o[i] = t * t * (3 - 2 * t); } S.mask = o; return build(); },
  /** Reopens a saved screen so its cutout can be corrected. */
  async reopen({ photo, cut, kind }) { await steps.open({ file: photo }); const c = pixels(draw(await createImageBitmap(cut), S.w, S.h)); S.mask = new Float32Array(S.w * S.h); for (let i = 0; i < S.mask.length; i++) S.mask[i] = c[i * 4 + 3] / 255; S.kind = kind; return { w: S.w, h: S.h }; },
  async maskImage() { const c = canvas(...fit(S.w, S.h, 1440)), g = ctx(c), id = g.createImageData(c.width, c.height), m = S.mask ? resize(S.mask, S.w, S.h, c.width, c.height) : new Float32Array(c.width * c.height); for (let i = 0; i < m.length; i++) id.data[i * 4 + 3] = m[i] * 255; g.putImageData(id, 0, 0); return { bitmap: c.transferToImageBitmap() }; },
  async touchUp({ bitmap }) { const was = S.mask, c = pixels(draw(bitmap, S.w, S.h)), n = S.w * S.h, o = new Float32Array(n); for (let i = 0; i < n; i++) { const v = c[i * 4 + 3] / 255; o[i] = was && Math.abs(v - was[i]) < .25 ? was[i] : v; } S.mask = o; if (S.kind === "none") S.kind = "subject"; return build(); },
};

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

onmessage = async ({ data: { id, step, args } }) => { try { const r = await steps[step](args || {}); postMessage({ id, ok: r }, r?.bitmap ? [r.bitmap] : r?.transfer || []); } catch (e) { postMessage({ id, error: e.message }); } };
