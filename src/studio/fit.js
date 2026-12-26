// The fitting screen: a laptop-shaped frame that stays still while the photo moves under it.
import { cover, whole, settle, gaps, madeUp, widest } from "./frame.js";
const $ = (id) => document.getElementById(id), pct = (v) => Math.round(v * 100);

/** Shows the frame over a photo. Resolves to {frame, hd}, or null to let FrameNiro choose the crop. */
export function fitPhoto({ src, w, h, real, detail = 1, edges = {}, painter = false, refuse = () => null, toast = () => {}, ratio, screenWidth, start, signal }) {
  const box = $("fitbox"), img = $("fitimg"), k = (real.w / w) * detail; let f = start?.frame || cover(w, h, ratio); img.src = src; let again = start?.again ?? null; $("fitabout").value = start?.about || ""; let hd = start ? start.hd : cover(w, h, ratio).w * k < screenWidth * .75;
  return new Promise((done) => {
    const off = new AbortController(), on = (el, ev, fn, o = {}) => el.addEventListener(ev, fn, { ...o, signal: off.signal }), end = (v) => { off.abort(); done(v); }; signal?.addEventListener("abort", () => end(undefined), { once: true });
    const draw = () => {
      f = settle(f, w, h, ratio); const W = box.clientWidth, s = W / f.w; img.style.cssText = `width:${w * s}px;height:${h * s}px;transform:translate(${-f.x * s}px,${-f.y * s}px)`; const g = gaps(f, w, h), a = madeUp(f, w, h), wide = widest(w, h, ratio), least = cover(w, h, ratio).w / 4;
      for (const [id, v] of [["gl", [0, 0, g.l, f.h]], ["gr", [f.w - g.r, 0, g.r, f.h]], ["gt", [g.l, 0, f.w - g.l - g.r, g.t]], ["gb", [g.l, f.h - g.b, f.w - g.l - g.r, g.b]]]) $(id).style.cssText = `left:${v[0] * s}px;top:${v[1] * s}px;width:${v[2] * s}px;height:${v[3] * s}px`;
      $("fitzoom").value = 100 * (Math.log(wide / f.w) / Math.log(wide / least)); const px = Math.round((f.w - g.l - g.r) * k), lost = 1 - ((f.w - g.l - g.r) * (f.h - g.t - g.b)) / (w * h);
      $("fitnote").textContent = a > .005 ? `AI will draw ${pct(a)}% of the picture, in the striped area.${a > .4 ? " Wide gaps look less real, so zoom in a little for a better result." : ""}` : lost > .02 ? `${pct(lost)}% of the photo is cropped away. Zoom out to keep more, and AI fills the gap.` : "The photo fits your screen.";
      $("fithd").checked = hd; $("hdnote").textContent = detail < 1 ? `It has more pixels than detail. This part is only as sharp as ${px} pixels, and your screen is ${screenWidth} wide.` : px < screenWidth * .75 ? `This part is only ${px} pixels wide and your screen is ${screenWidth}, so it would look soft.` : "This photo is already sharp enough. Turn it on for blurry or heavily compressed photos.";
      const filled = Object.entries(gaps(f, w, h)).filter(([, v]) => v > .5).map(([k]) => edges[k] || 0), busy = filled.reduce((n, v) => n + v, 0) / (filled.length || 1) > .007, on = again ?? busy; // plain sky and flat colour look better with the quick fill
      $("againrow").hidden = !(painter && a > .005); $("fitagain").checked = on; $("aboutrow").hidden = $("againrow").hidden || !on; $("againnote").textContent = busy ? "The edges here are detailed, so this is worth it. Takes a minute or more." : "The edges here are plain, so the quick fill should look better."; $("fitgo").textContent = a > .005 ? "Fill with AI" : hd ? "Make it HD" : "Use this crop"; $("fitcover").setAttribute("aria-pressed", Math.abs(f.w - cover(w, h, ratio).w) < 1); $("fitwhole").setAttribute("aria-pressed", Math.abs(f.w - whole(w, h, ratio).w) < 1 && a > .005); $("fitwhole").hidden = Math.abs(w / h / ratio - 1) < .03;
    };
    const zoom = (nw, px = .5, py = .5) => { nw = Math.max(cover(w, h, ratio).w / 4, Math.min(widest(w, h, ratio), nw)); const nh = nw / ratio; f = { x: f.x + (f.w - nw) * px, y: f.y + (f.h - nh) * py, w: nw, h: nh }; draw(); };
    let drag; on(box, "pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, f: { ...f } }; box.setPointerCapture(e.pointerId); box.classList.add("drag"); }); on(box, "pointermove", (e) => { if (!drag) return; const s = f.w / box.clientWidth; f = { ...f, x: drag.f.x - (e.clientX - drag.x) * s, y: drag.f.y - (e.clientY - drag.y) * s }; draw(); }); for (const e of ["pointerup", "pointercancel"]) on(box, e, () => { drag = null; box.classList.remove("drag"); });
    on(box, "wheel", (e) => { e.preventDefault(); const r = box.getBoundingClientRect(); zoom(f.w * Math.exp(e.deltaY * .0012), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, { passive: false });
    on(box, "keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); f = { ...f, x: f.x + d[0] * f.w * .02, y: f.y + d[1] * f.h * .02 }; draw(); } if (e.key === "+" || e.key === "=") zoom(f.w * .94); if (e.key === "-") zoom(f.w / .94); });
    on($("fitzoom"), "input", (e) => { const wide = widest(w, h, ratio), least = cover(w, h, ratio).w / 4; zoom(wide * Math.exp((-e.target.value / 100) * Math.log(wide / least))); });
    on($("fitcover"), "click", () => { f = cover(w, h, ratio); draw(); }); on($("fitwhole"), "click", () => { f = whole(w, h, ratio); draw(); }); on($("fithd"), "change", (e) => { hd = e.target.checked; draw(); });
    on($("fitagain"), "change", (e) => { again = e.target.checked; draw(); }); on($("fitgo"), "click", () => { const about = $("fitabout").value.replace(/\s+/g, " ").trim(), careful = !$("aboutrow").hidden, no = careful && refuse(about); if (no) return toast(no); if (careful && !about) { $("fitabout").focus(); return toast("Say what the photo shows first, or switch off the careful version."); } end({ frame: f, hd, again, about, redraw: careful ? about : "" }); }); on($("fitskip"), "click", () => end(null)); on(window, "resize", draw); requestAnimationFrame(draw);
  });
}

/** Before and after, with a line to drag between them. Resolves to true to keep the result. */
export function compare({ before, after, note, signal }) {
  $("cmpa").src = after; $("cmpb").src = before; $("cmpnote").textContent = note; const box = $("cmpbox"), set = (v) => { box.style.setProperty("--at", Math.max(0, Math.min(100, v)) + "%"); $("cmpline").setAttribute("aria-valuenow", Math.round(v)); }; set(50);
  return new Promise((done) => { const off = new AbortController(), on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: off.signal }), end = (v) => { off.abort(); done(v); }; signal?.addEventListener("abort", () => end(undefined), { once: true }); const at = (e) => { const r = box.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); }; let down = false;
    on(box, "pointerdown", (e) => { down = true; box.setPointerCapture(e.pointerId); at(e); }); on(box, "pointermove", (e) => down && at(e)); on(box, "pointerup", () => (down = false)); on($("cmpline"), "keydown", (e) => { const v = +$("cmpline").getAttribute("aria-valuenow"); if (e.key === "ArrowLeft") set(v - 5); if (e.key === "ArrowRight") set(v + 5); });
    on($("cmpok"), "click", () => end(true)); on($("cmpno"), "click", () => end(false)); });
}
