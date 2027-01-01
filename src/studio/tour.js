// A lesson on the real app: it points at one thing, waits until that thing has been done, and moves on by itself.
// Steps look at what the app shows, not at clicks, so wandering off is fine: the lesson finds its place again.
import { widgetsOf } from "../engine/layout.js";

const json = JSON.stringify, $ = (id) => document.getElementById(id), q = (s) => document.querySelector(s), shown = (e) => e && e.getClientRects().length > 0;
const tab = (ed) => ed?.tab || "design", tabButton = (n) => q(`#tools [data-tab="${n}"]`), gallery = () => q("dialog.gallery[open]");
const editing = (a) => a.view === "editor" && a.ed && !a.ed.brush;

/** `when` the step makes sense, what it points `at`, what it says, and how it knows it's `done`. `was` holds how things stood when it began.
 *  `skip` is how many steps a skip passes over; none means it can't be skipped. */
export const STEPS = [
  { id: "open", when: (a) => a.view === "home", at: () => $("openLiving"), title: "Start with a picture", text: () => "Press Make a wallpaper. Ready pictures are inside.", done: (a) => a.view !== "home" },
  { id: "choose", when: (a) => a.view === "living" || a.view === "choose", at: (a) => $(a.view === "choose" ? "grid" : "livingGrid"), title: "Choose one you like", text: (a) => (a.view === "choose" ? "These are six designs from your photo. Press any of them." : "Press any picture. You can use a photo of your own later."), done: (a) => editing(a), help: ["Choose for me", (a) => q(a.view === "choose" ? "#grid button" : "#livingGrid button:nth-child(2)")?.click()] },
  { id: "clock", when: editing, at: (a) => (tab(a.ed) === "design" ? $("canvas") : tabButton("design")), title: "Move the clock", text: (a) => (tab(a.ed) === "design" ? "Hold the mouse on the time and drag it. On many pictures it slides behind the mountain or the person." : "Press Design to come back to the clock."), note: (a) => json([a.ed.look.x, a.ed.look.y]), done: (a, was) => editing(a) && json([a.ed.look.x, a.ed.look.y]) !== was, skip: 1 },
  { id: "face", when: editing, at: (a) => (tab(a.ed) === "design" ? q("#tools .faces") : tabButton("design")), title: "Change how it looks", text: (a) => (tab(a.ed) === "design" ? "Press another clock style. Size and colour are just below." : "Press Design to come back to the clock."), note: (a) => a.ed.look.face, done: (a, was) => editing(a) && a.ed.look.face !== was, skip: 1 },
  { id: "widgets", when: editing, at: () => tabButton("widgets"), title: "Now the widgets", text: () => "Press Widgets. They're the small glass panels on top, like on a phone.", done: (a) => editing(a) && tab(a.ed) === "widgets", skip: 3 },
  { id: "add", when: (a) => editing(a) && (tab(a.ed) === "widgets" || gallery()), at: () => gallery() || [$("addw"), $("allw")].find(shown), title: "Add one", text: () => (gallery() ? "Press any widget to put it on your screen. Tasks is a good first one." : shown($("addw")) ? "Press Add a widget." : "Press this to go back to the list."), note: (a) => widgetsOf(a.ed.look).length, done: (a, was) => editing(a) && widgetsOf(a.ed.look).length > was && !gallery(), skip: 2 },
  { id: "fill", when: (a) => editing(a) && tab(a.ed) === "widgets" && !gallery(), at: () => $("tools"), title: "Make it yours", text: () => "This side now belongs to your new widget. If it asks for something, like a task or a date, type it here. You can also drag the widget around.", done: (a) => editing(a) && tab(a.ed) !== "widgets", skip: 1, go: "Next" },
  { id: "stylist", when: editing, at: (a) => (tab(a.ed) === "stylist" ? q("#tools .plans") : tabButton("stylist")), title: "Let it tidy up", text: (a) => (tab(a.ed) === "stylist" ? "Press the layout you like best. Undo takes it back." : "Press Stylist. It arranges the clock and widgets for you."), done: (a) => editing(a) && !!a.ed.stylist?.picked, skip: 1 },
  { id: "save", when: editing, at: () => $("save"), title: "Keep it", text: () => "Happy with it? Press this button to make it your screen.", done: (a) => a.view === "home" },
  { id: "see", when: (a) => a.view === "home", at: () => ($("where").open ? $("where") : shown($("use")) ? $("use") : $("full")), title: (a) => ($("where").open ? "Where it appears" : "See it for real"), text: () => ($("where").open ? "These choices suit most people, so you can just press Done. Settings can change them later." : shown($("use")) ? "Press this to make it your screen." : "Press See it full screen. To come back, press any key."), done: (a, was, seen) => seen },
];
const ASIDE = { fit: ["Fit your photo", "Drag it to move it and scroll to zoom. Then press the white button."], result: ["Before and after", "Drag the line to compare. Then press Keep it."], making: ["One moment", "FrameNiro is working on your picture."] };

const SEE = STEPS.length - 1;

/** Which step fits what's on show, given the one it was on. Null when none does, as while a photo is being prepared. */
export function place(i, app, was, seen) {
  while (i < STEPS.length && STEPS[i].done(app, was, seen)) { i++; if (i < STEPS.length && STEPS[i].when(app)) was = STEPS[i].note?.(app); }
  if (i >= STEPS.length || STEPS[i].when(app)) return i; if (ASIDE[app.view]) return null;
  if (app.saved && STEPS[SEE].when(app)) return SEE; // saved before the lesson got there
  for (let k = i - 1; k >= 0; k--) if (STEPS[k].when(app) && !STEPS[k].done(app)) return k; return null;
}

let now = null; // the lesson in progress
export const touring = () => !!now;
/** @param app () => {view, ed}; @param on {end(finished), photo(), help()} */
export function tour(app, on) {
  now?.stop(true); const ring = document.createElement("i"), card = document.createElement("section"); ring.className = "coachring"; card.className = "coach"; card.setAttribute("aria-label", "Tutorial"); for (const e of [ring, card]) e.popover = "manual";
  let i = 0, was, seen = false, saved = false, held = false, drawn = "", timer = 0, entered = -1, home = null;
  const down = () => (held = true), up = () => (held = false), press = (e) => { if (e.target.closest?.("#save, #keep")) saved = true; if (e.target.closest?.("#full") && STEPS[i]?.id === "see") seen = true; };
  const enter = (k, a) => { i = k; entered = k; was = STEPS[k].note?.(a); STEPS[k].at(a)?.scrollIntoView?.({ block: "nearest" }); };
  /** Above everything, even an open dialog, and usable while one is open. */
  const lift = () => { const top = [...document.querySelectorAll("dialog[open]")].at(-1) || document.body; if (home === top && card.matches(":popover-open")) return; home = top; for (const e of [ring, card]) { if (e.matches(":popover-open")) e.hidePopover(); top.append(e); e.showPopover(); } };
  const draw = (key, html, wire) => { if (drawn === key) return; drawn = key; card.innerHTML = html; wire(); };
  const stop = (finished) => { clearInterval(timer); removeEventListener("pointerdown", down, true); removeEventListener("pointerup", up, true); removeEventListener("pointercancel", up, true); removeEventListener("click", press, true); ring.remove(); card.remove(); now = null; on.end?.(!!finished); };
  const put = (r, t) => { // beside what it points at, on whichever side has room
    const W = innerWidth, H = innerHeight, w = card.offsetWidth, h = card.offsetHeight, g = 18, fit = (v, n, max) => Math.max(14, Math.min(max - n - 14, v)); let x = (W - w) / 2, y = H - h - 26;
    if (r) { const mid = r.y + r.height / 2 - h / 2, cx = r.x + r.width / 2 - w / 2; if (r.x - g - w > 14) [x, y] = [r.x - g - w, fit(mid, h, H)]; else if (r.y + r.height + g + h < H - 14) [x, y] = [fit(cx, w, W), r.y + r.height + g]; else if (r.y - g - h > 14) [x, y] = [fit(cx, w, W), r.y - g - h]; else if (r.x + r.width + g + w < W - 14) [x, y] = [r.x + r.width + g, fit(mid, h, H)]; else { // no room beside it: the corner that covers the fewest buttons, above all those that can't be scrolled clear
        const keys = [...t.querySelectorAll("button, input, select")].filter((e) => !card.contains(e)).map((e) => { const k = e.getBoundingClientRect(); return { k, weight: (e.closest(".shelf, main") ? 0.01 : 1) / (k.width * k.height || 1) }; }), over = ([a, b]) => keys.reduce((n, { k, weight }) => n + weight * Math.max(0, Math.min(a + w, k.right) - Math.max(a, k.left)) * Math.max(0, Math.min(b + h, k.bottom) - Math.max(b, k.top)), 0), L = 22, R = W - w - 22, T = 62, B = H - h - 22;
        [x, y] = [[R, B], [L, B], [R, T], [L, T]].map((c) => [over(c), c]).sort((a, b) => a[0] - b[0])[0][1]; } }
    else if (r === null) y = (H - h) / 2; card.style.left = `${Math.round(x)}px`; card.style.top = `${Math.round(y)}px`; };
  const finish = () => { clearInterval(timer); lift(); ring.hidden = true; card.classList.add("end"); draw("end", `<h3>You made your first screen</h3><p>Change it whenever you like with Edit or Widgets. Next, try it with a photo of your own.</p><div class="acts"><button data-h>Open Help</button><button data-p>Use my photo</button><button class="main" data-e>Done</button></div>`, () => { card.querySelector("[data-e]").onclick = () => stop(true); card.querySelector("[data-p]").onclick = () => { stop(true); on.photo(); }; card.querySelector("[data-h]").onclick = () => { stop(true); on.help(); }; }); put(null); };
  const tick = () => {
    const a = { ...app(), saved }; if (held) return; const k = place(i, a, was, seen); if (k === STEPS.length) return finish(); if (k !== null && k !== entered) enter(k, a); lift();
    const cover = [...document.querySelectorAll("dialog[open]")].at(-1); if (cover && !(k !== null && (cover === STEPS[k].at(a) || cover.contains(STEPS[k].at(a))))) { ring.hidden = card.hidden = true; return; } // Settings or Help is open: wait
    const s = k === null ? null : STEPS[k], aside = ASIDE[a.view], title = s ? (typeof s.title === "function" ? s.title(a) : s.title) : aside?.[0], text = s ? s.text(a) : aside?.[1]; if (!title) { ring.hidden = card.hidden = true; return; } card.hidden = false;
    draw(json([k, title, text]), `<div class="steps" role="img" aria-label="Step ${i + 1} of ${STEPS.length}">${STEPS.map((_, n) => `<i class="${n < i ? "on" : n === i ? "on now" : ""}"></i>`).join("")}</div><h3>${title}</h3><p role="status">${text}</p><div class="acts"><button class="quit" data-q>Stop</button>${s?.help ? `<button data-h>${s.help[0]}</button>` : ""}${s?.skip ? `<button data-s>${s.go || "Skip"}</button>` : ""}</div>`, () => {
      card.querySelector("[data-q]").onclick = () => stop(false); const h = card.querySelector("[data-h]"), n = card.querySelector("[data-s]"); if (h) h.onclick = () => { h.disabled = true; s.help[1](app()); }; if (n) n.onclick = () => { gallery()?.close(); enter(i + s.skip, app()); tick(); }; });
    const t = s?.at(a), b = shown(t) && t.getBoundingClientRect(); if (!b) { ring.hidden = true; return put(); }
    const foot = t.closest("#tools") && !t.contains($("save")) && $("save").getBoundingClientRect().top - 14, low = foot ? Math.min(b.bottom, foot) : b.bottom; // the save buttons float over the panel
    const x = Math.max(6, b.x - 6), y = Math.max(6, b.y - 6), r = { x, y, width: Math.min(innerWidth - 6, b.right + 6) - x, height: Math.min(innerHeight - 6, low + 6) - y }; ring.hidden = false; Object.assign(ring.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: `${parseFloat(getComputedStyle(t).borderRadius) + 6 || 16}px` }); put(r, t);
  };
  addEventListener("pointerdown", down, true); addEventListener("pointerup", up, true); addEventListener("pointercancel", up, true); addEventListener("click", press, true);
  now = { stop }; timer = setInterval(tick, 140); tick();
}
