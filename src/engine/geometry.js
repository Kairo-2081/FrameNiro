// Where the photo and the cut-out subject sit on a screen. Shared by the renderer and the designer,
// so what the designer measures is exactly what gets drawn. All units are pixels of the given screen.
export const OVERSCAN = 1.045;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function photoRect(W, H, pw, ph, photo = {}) {
  const r = pw / ph, z = OVERSCAN * Math.max(1, photo.zoom || 1), w = Math.max(W, H * r) * z, h = w / r;
  const slack = (OVERSCAN - 1) / 2;
  const at = (S, s, f) => { const edge = S * slack * 0.8; return clamp(S / 2 - f * s, S - s + edge, -edge); };
  return { x: at(W, w, photo.x ?? 0.5), y: at(H, h, photo.y ?? 0.5), w, h };
}

// On a plain backdrop the subject is lifted off its photo and stood on the bottom edge of the screen.
export function subjectRect(W, H, meta, photo = {}) {
  const [x0, y0, x1, y1] = meta.box, bw = (x1 - x0) * meta.w, bh = (y1 - y0) * meta.h;
  const k = Math.min((H * 0.76) / bh, (W * 0.62) / bw) * (photo.zoom || 1), w = meta.w * k, h = meta.h * k;
  const grounded = meta.touch.b > 0.08, foot = grounded ? H * 1.03 : H * 0.5 + (bh * k) / 2 + H * 0.06;
  const cx = W * (photo.sx ?? 0.5);
  return { x: cx - ((x0 + x1) / 2) * w, y: foot - y1 * h, w, h };
}

export const lifted = (look) => look.backdrop === "colour" || look.backdrop === "blur";
export function cutRect(W, H, meta, look) {
  return lifted(look) && look.lift !== false ? subjectRect(W, H, meta, look.photo) : photoRect(W, H, meta.w, meta.h, look.photo);
}
