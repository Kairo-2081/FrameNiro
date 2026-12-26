// Draws a design without its clock, as one picture, for the Windows lock screen (Windows adds its own clock there).
import { photoRect, cutRect, lifted } from "/src/engine/geometry.js";
import { tones } from "/src/engine/colour.js";
import { lightAt } from "/src/engine/engine.js";
import { snapshot } from "/src/engine/world.js";
const get = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
export async function still(scene, W, H) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), m = scene.meta, L = scene.look, b = scene.base, p = scene.kind === "world" ? null : photoRect(W, H, m.w, m.h, L.photo), put = (i, r) => g.drawImage(i, r.x, r.y, r.w, r.h);
  if (scene.kind === "world") for (const layer of await snapshot(L.world, W, H, W / H)) g.drawImage(layer, 0, 0);
  else if (scene.kind === "ridgeline") { const l = L.light && L.light !== "auto" ? L.light : lightAt(new Date()); for (const n of ["sky", "hero", "front"]) put(await get(`${b}/${l}-${n}.webp`), p); }
  else {
    if (L.backdrop === "colour") { const t = tones(scene.palette), q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, t.tint); q.addColorStop(.5, t.mid); q.addColorStop(1, t.deep); g.save(); g.fillStyle = t.deep; g.fillRect(0, 0, W, H); g.translate(W / 2, H * .62); g.scale(W, H * 1.06); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
    else { g.filter = L.backdrop === "mono" ? "grayscale(1) contrast(1.05) brightness(.62)" : L.backdrop === "blur" ? `blur(${H * .035}px) brightness(.62) saturate(1.15)` : "none"; put(await get(`${b}/${m.cut ? "bg" : "photo"}.jpg`), L.backdrop === "blur" ? { x: p.x - W * .06, y: p.y - H * .06, w: p.w + W * .12, h: p.h + H * .12 } : p); g.filter = "none"; }
    if (m.cut) { if (lifted(L)) { g.shadowColor = "rgba(8,6,24,.35)"; g.shadowBlur = H * .06; } put(await get(`${b}/cut.webp`), cutRect(W, H, m, L)); }
  }
  return new Uint8Array(await (await new Promise((r) => c.toBlob(r, "image/jpeg", .93))).arrayBuffer());
}
