// The window takes its colours from the wallpaper on show: a small, soft copy of the picture, dark enough to read white text on.
import { hsl, fromHsl, luma, hex, tones } from "../engine/colour.js";
const W = 160, H = 100, READABLE = .075; // the brightest part of the window may be this light, which keeps faded white text above 4.5 to 1
/** How much to darken a picture. Bright photos are dimmed a lot, dark ones hardly at all. */
export function dimming(px) {
  const l = []; for (let i = 0; i < px.length; i += 16) l.push(luma(hex([px[i], px[i + 1], px[i + 2]]))); l.sort((a, b) => a - b);
  return Math.min(.8, (READABLE / Math.max(.001, l[Math.floor(l.length * .98)])) ** (1 / 2.2));
}
/** Two solid colours that belong to the picture: `ink` for writing on white buttons, `deep` for dialogs. */
export function solids(px) {
  const n = px.length / 4, c = [0, 0, 0]; for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) c[k] += px[i + k] / n; const [h, s] = hsl(c), q = s < .06 ? s : Math.min(.4, Math.max(.16, s));
  return { ink: fromHsl(h, q, .12), deep: fromHsl(h, q * .8, .15) };
}
let turn = 0;
/** `draw(g, w, h)` puts the picture on a small canvas. */
function show(draw) {
  const small = new OffscreenCanvas(64, 40), g = small.getContext("2d"); draw(g, 64, 40);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const o = c.getContext("2d", { willReadFrequently: true }); o.fillStyle = "#17151b"; o.fillRect(0, 0, W, H); o.filter = "blur(13px) saturate(1.2)"; o.drawImage(small, -26, -18, W + 52, H + 36); o.filter = "none";
  const px = o.getImageData(0, 0, W, H).data; o.fillStyle = `rgba(0,0,0,${1 - dimming(px)})`; o.fillRect(0, 0, W, H); const v = o.createLinearGradient(0, H * .5, 0, H); v.addColorStop(0, "#0000"); v.addColorStop(1, "#0006"); o.fillStyle = v; o.fillRect(0, 0, W, H);
  for (const [k, colour] of Object.entries(solids(px))) document.documentElement.style.setProperty(`--${k}`, colour);
  const host = document.getElementById("glow"), old = [...host.children]; host.append(c); c.getBoundingClientRect(); c.classList.add("on"); setTimeout(() => old.forEach((x) => x.remove()), 900);
}
/** Follows a design on screen, once its picture has loaded. */
export async function glow(screen) {
  const mine = ++turn; await Promise.race([screen.ready, new Promise((r) => setTimeout(r, 4000))]); if (mine !== turn || screen.dead || !screen.W) return;
  show((g, w, h) => {
    const kx = w / screen.W, ky = h / screen.H; g.fillStyle = screen.look.backdrop === "colour" ? tones(screen.scene.palette || ["#6b5fa8"]).mid : "#17142b"; g.fillRect(0, 0, w, h);
    for (const name of [".bg", ".cut", ".front"]) { const layer = screen.el.querySelector(name), pic = [...layer.children].at(-1); if (!pic || pic.width === 0) continue; const s = layer.style, v = (k) => parseFloat(s[k]) || 0; try { g.drawImage(pic, v("left") * kx, v("top") * ky, v("width") * kx, v("height") * ky); } catch { /* that layer has no picture yet */ } }
  });
}
/** Follows a plain picture, such as a photo that has just been opened. */
export async function glowFrom(img) { const mine = ++turn; try { await img.decode(); } catch { return; } if (mine === turn) show((g, w, h) => g.drawImage(img, 0, 0, w, h)); }
