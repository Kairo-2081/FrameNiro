// A lesson on the real app: it points at one thing, waits until that thing has been done, and moves on by itself.
// Steps look at what the app shows, not at clicks, so wandering off is fine: the lesson finds its place again.
import { widgetsOf } from "../engine/layout.js"; import { WORDS, langSwitch, rich } from "./words.js";

const json = JSON.stringify, $ = (id) => document.getElementById(id), q = (s) => document.querySelector(s), shown = (e) => e && e.getClientRects().length > 0;
const tab = (ed) => ed?.tab || "design", tabButton = (n) => q(`#tools [data-tab="${n}"]`), gallery = () => q("dialog.gallery[open]");
const editing = (a) => a.view === "editor" && a.ed && !a.ed.brush;

/** `when` the step makes sense, what it points `at`, what it `says` (a name in words.js), and how it knows it's `done`. `was` holds how things stood when it began.
 *  `skip` is how many steps a skip passes over; none means it can't be skipped. */
export const STEPS = [
  { id: "open", when: (a) => a.view === "home", at: () => $("openLiving"), says: () => "open", done: (a) => a.view !== "home" },
  { id: "choose", when: (a) => a.view === "living" || a.view === "choose", at: (a) => $(a.view === "choose" ? "grid" : "livingGrid"), says: (a) => (a.view === "choose" ? "chooseSix" : "choose"), done: (a) => editing(a), pick: (a) => q(a.view === "choose" ? "#grid button" : "#livingGrid button:nth-child(2)")?.click() },
  { id: "clock", when: editing, at: (a) => (tab(a.ed) === "design" ? $("canvas") : tabButton("design")), says: (a) => (tab(a.ed) === "design" ? "clock" : "clockTab"), note: (a) => json([a.ed.look.x, a.ed.look.y]), done: (a, was) => editing(a) && json([a.ed.look.x, a.ed.look.y]) !== was, skip: 1 },
  { id: "face", when: editing, at: (a) => (tab(a.ed) === "design" ? q("#tools .faces") : tabButton("design")), says: (a) => (tab(a.ed) === "design" ? "face" : "faceTab"), note: (a) => a.ed.look.face, done: (a, was) => editing(a) && a.ed.look.face !== was, skip: 1 },
  { id: "widgets", when: editing, at: () => tabButton("widgets"), says: () => "widgets", done: (a) => editing(a) && tab(a.ed) === "widgets", skip: 3 },
  { id: "add", when: (a) => editing(a) && (tab(a.ed) === "widgets" || gallery()), at: () => gallery() || [$("addw"), $("allw")].find(shown), says: () => (gallery() ? "addAny" : shown($("addw")) ? "add" : "addBack"), note: (a) => widgetsOf(a.ed.look).length, done: (a, was) => editing(a) && widgetsOf(a.ed.look).length > was && !gallery(), skip: 2 },
  { id: "fill", when: (a) => editing(a) && tab(a.ed) === "widgets" && !gallery(), at: () => $("tools"), says: () => "fill", done: (a) => editing(a) && tab(a.ed) !== "widgets", skip: 1, go: "next" },
  { id: "stylist", when: editing, at: (a) => (tab(a.ed) === "stylist" ? q("#tools .plans") : tabButton("stylist")), says: (a) => (tab(a.ed) === "stylist" ? "stylist" : "stylistTab"), done: (a) => editing(a) && !!a.ed.stylist?.picked, skip: 1 },
  { id: "save", when: editing, at: () => $("save"), says: () => "save", done: (a) => a.view === "home" },
  { id: "see", when: (a) => a.view === "home", at: () => ($("where").open ? $("where") : shown($("use")) ? $("use") : $("full")), says: () => ($("where").open ? "where" : shown($("use")) ? "use" : "see"), done: (a, was, seen) => seen },
  { id: "tune", when: (a) => a.view === "home", at: () => ($("settings").open ? $("settings") : $("openSettings")), says: () => ($("settings").open ? "tuning" : "tune"), done: (a) => a.tuned && !q("dialog[open]"), skip: 1 },
];
const ASIDE = ["fit", "result", "making"]; // waits where the lesson has a word but no step

const SEE = STEPS.findIndex((s) => s.id === "see");

/** Which step fits what's on show, given the one it was on. Null when none does, as while a photo is being prepared. */
export function place(i, app, was, seen) {
  while (i < STEPS.length && STEPS[i].done(app, was, seen)) { i++; if (i < STEPS.length && STEPS[i].when(app)) was = STEPS[i].note?.(app); }
  if (i >= STEPS.length || STEPS[i].when(app)) return i; if (ASIDE.includes(app.view)) return null;
  if (app.saved && STEPS[SEE].when(app)) return SEE; // saved before the lesson got there
  for (let k = i - 1; k >= 0; k--) if (STEPS[k].when(app) && !STEPS[k].done(app)) return k; return null;
}

let now = null; // the lesson in progress
export const touring = () => !!now;
/** @param app () => {view, ed}; @param on {end(finished), photo(), check(), lang(chosen)}; @param first whether this is someone's very first time */
export function tour(app, on, lang = "en", first = false) {
  const T = WORDS[lang].tour;
  now?.stop(null); const ring = document.createElement("i"), card = document.createElement("section"); ring.className = "coachring"; card.className = "coach"; card.lang = lang; card.setAttribute("aria-label", T.name); for (const e of [ring, card]) e.popover = "manual";
  let i = 0, was, seen = false, saved = false, tuned = false, held = false, drawn = "", timer = 0, entered = -1, home = null;
  const down = () => (held = true), up = () => (held = false), press = (e) => { if (e.target.closest?.("#save, #keep")) saved = true; if (e.target.closest?.("#full") && STEPS[i]?.id === "see") seen = true; };
  const enter = (k, a) => { i = k; entered = k; was = STEPS[k].note?.(a); STEPS[k].at(a)?.scrollIntoView?.({ block: "nearest" }); };
  /** Above everything, even an open dialog, and usable while one is open. */
  const lift = () => { const top = [...document.querySelectorAll("dialog[open]")].at(-1) || document.body; if (home === top && card.matches(":popover-open")) return; home = top; for (const e of [ring, card]) { if (e.matches(":popover-open")) e.hidePopover(); top.append(e); e.showPopover(); } };
  const draw = (key, html, wire) => { if (drawn === key) return; drawn = key; card.innerHTML = html; wire(); };
  const stop = (finished) => { clearInterval(timer); removeEventListener("pointerdown", down, true); removeEventListener("pointerup", up, true); removeEventListener("pointercancel", up, true); removeEventListener("click", press, true); ring.remove(); card.remove(); now = null; if (finished !== null) on.end?.(!!finished); /* null: another lesson takes over */ };
  const put = (r, t) => { // beside what it points at, on whichever side has room
    const W = innerWidth, H = innerHeight, w = card.offsetWidth, h = card.offsetHeight, g = 18, fit = (v, n, max) => Math.max(14, Math.min(max - n - 14, v)); let x = (W - w) / 2, y = H - h - 26;
    if (r) { const mid = r.y + r.height / 2 - h / 2, cx = r.x + r.width / 2 - w / 2; if (r.x - g - w > 14) [x, y] = [r.x - g - w, fit(mid, h, H)]; else if (r.y + r.height + g + h < H - 14) [x, y] = [fit(cx, w, W), r.y + r.height + g]; else if (r.y - g - h > 14) [x, y] = [fit(cx, w, W), r.y - g - h]; else if (r.x + r.width + g + w < W - 14) [x, y] = [r.x + r.width + g, fit(mid, h, H)]; else { // no room beside it: the corner that covers the fewest buttons, above all those that can't be scrolled clear
        const keys = [...t.querySelectorAll("button, input, select")].filter((e) => !card.contains(e)).map((e) => { const k = e.getBoundingClientRect(); return { k, weight: (e.closest(".shelf, main") ? 0.01 : 1) / (k.width * k.height || 1) }; }), over = ([a, b]) => keys.reduce((n, { k, weight }) => n + weight * Math.max(0, Math.min(a + w, k.right) - Math.max(a, k.left)) * Math.max(0, Math.min(b + h, k.bottom) - Math.max(b, k.top)), 0), L = 22, R = W - w - 22, T = 62, B = H - h - 22;
        [x, y] = [[R, B], [L, B], [R, T], [L, T]].map((c) => [over(c), c]).sort((a, b) => a[0] - b[0])[0][1]; } }
    else if (r === null) y = (H - h) / 2; card.style.left = `${Math.round(x)}px`; card.style.top = `${Math.round(y)}px`; };
  const finish = () => { clearInterval(timer); lift(); ring.hidden = true; card.classList.add("end"); draw("end", `<h3>${T.end[0]}</h3><p>${rich(T.end[1])}</p><div class="acts"><button data-h>${T.endHelp}</button><button data-p>${T.endPhoto}</button><button class="main" data-e>${T.endDone}</button></div>`, () => { card.querySelector("[data-e]").onclick = () => stop(true); card.querySelector("[data-p]").onclick = () => { stop(true); on.photo(); }; card.querySelector("[data-h]").onclick = () => { stop(true); on.check(); }; }); put(null); };
  const tick = () => {
    if (STEPS[i]?.id === "tune" && $("settings").open) tuned = true; /* seen open, since Windows can take a moment */ const a = { ...app(), saved, tuned }; if (held) return; const k = place(i, a, was, seen); if (k === STEPS.length) return finish(); if (k !== null && k !== entered) enter(k, a); lift();
    const cover = [...document.querySelectorAll("dialog[open]")].at(-1); if (cover && !(k !== null && (cover === STEPS[k].at(a) || cover.contains(STEPS[k].at(a))))) { ring.hidden = card.hidden = true; return; } // Settings or Help is open: wait
    const s = k === null ? null : STEPS[k], hi = first && k === 0, [title, text] = T[hi ? "intro" : s ? s.says(a) : ASIDE.includes(a.view) ? a.view : ""] || []; if (!title) { ring.hidden = card.hidden = true; return; } card.hidden = false;
    card.classList.toggle("hi", hi); draw(json([k, title, text]), `${hi ? langSwitch(lang) : ""}<div class="steps" role="img" aria-label="${T.step(i + 1, STEPS.length)}">${STEPS.map((_, n) => `<i class="${n < i ? "on" : n === i ? "on now" : ""}"></i>`).join("")}</div><h3>${title}</h3><p role="status">${rich(text)}</p><div class="acts"><button class="quit" data-q>${hi ? T.skipAll : T.stop}</button>${s?.pick ? `<button data-h>${T.choose4me}</button>` : ""}${s?.skip ? `<button data-s>${T[s.go || "skip"]}</button>` : ""}</div>`, () => {
      card.querySelector("[data-q]").onclick = () => stop(false); const h = card.querySelector("[data-h]"), n = card.querySelector("[data-s]"); if (h) h.onclick = () => { h.disabled = true; s.pick(app()); }; card.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => on.lang(b.dataset.lang))); if (n) n.onclick = () => { gallery()?.close(); enter(i + s.skip, app()); tick(); }; });
    const t = s?.at(a), b = shown(t) && t.getBoundingClientRect(); if (!b) { ring.hidden = true; return put(); }
    const foot = t.closest("#tools") && !t.contains($("save")) && $("save").getBoundingClientRect().top - 14, low = foot ? Math.min(b.bottom, foot) : b.bottom; // the save buttons float over the panel
    const x = Math.max(6, b.x - 6), y = Math.max(6, b.y - 6), r = { x, y, width: Math.min(innerWidth - 6, b.right + 6) - x, height: Math.min(innerHeight - 6, low + 6) - y }; ring.hidden = false; Object.assign(ring.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: `${parseFloat(getComputedStyle(t).borderRadius) + 6 || 16}px` }); put(r, t);
  };
  addEventListener("pointerdown", down, true); addEventListener("pointerup", up, true); addEventListener("pointercancel", up, true); addEventListener("click", press, true);
  now = { stop }; timer = setInterval(tick, 140); tick();
}
