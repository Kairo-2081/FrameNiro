import { Screen, loadFonts, faceMetrics } from "/src/engine/engine.js";
import { FACES } from "/src/engine/faces.js";
import { hydrate, living, READY, GROUPS } from "/src/engine/scenes.js";
import { understand, questions, compose, refuse } from "/src/engine/brief.js";
import { cover } from "./frame.js";
import { tones, mix } from "/src/engine/colour.js";
import { designs, integral } from "./compose.js";
import { fitPhoto, compare } from "./fit.js";
import { stylistTools } from "./stylist-tools.js";
import { widgetTools } from "./widget-tools.js";
import { widgetsOf, snap, boxOf, fromPx, sizeOf, resize } from "/src/engine/layout.js";
import { still } from "./still.js";
import { idleBefore } from "./idle.js";
import { glow, glowFrom } from "./glow.js";
import { tour } from "./tour.js";
import { openHelp } from "./help.js";
import { openReport } from "./report.js";
import { openTrouble } from "./trouble.js";
import { sooner } from "../engine/trouble.js";
import { WORDS, pickLang, rich } from "./words.js";

const $ = (id) => document.getElementById(id), body = document.body, make = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
const DEMO = new Date(2026, 0, 1, 10, 9); // cards all show the same time, so designs compare fairly
let st, at = 0, items = [], live = [], work = null, ed = null, ratio = 1.6;

/* ---------- photo worker ---------- */
const worker = new Worker("worker.js", { type: "module" }), waits = new Map(); let n = 0;
worker.onmessage = async ({ data: { id, ok, error, ask, model, data, dims, progress, sides } }) => {
  if (ask) { try { const r = sides ? await niro.sides(await sides[0].arrayBuffer().then((b) => new Uint8Array(b)), await sides[1].arrayBuffer().then((b) => new Uint8Array(b)), sides[2], sides[3], sides[4]) : await niro.model(model, data, dims); worker.postMessage({ answer: ask, data: r }, sides ? [] : [r.buffer]); } catch (e) { worker.postMessage({ answer: ask, error: e.message }); } return; }
  if (progress !== undefined) { $("meter").firstChild.style.transform = `scaleX(${progress})`; return; }
  const w = waits.get(id); waits.delete(id); error ? w[1](new Error(error)) : w[0](ok); };
const step = (name, args, transfer) => new Promise((a, b) => { waits.set(++n, [a, b]); worker.postMessage({ id: n, step: name, args }, transfer || []); });

const view = (v) => { if (v !== "editor") niro.editing([]); $("stop").hidden = true; body.classList.remove("drawing"); $("toast").hidden = true; body.dataset.view = v; $("back").hidden = v === "home" || v === "making"; $("brand").hidden = !$("back").hidden; if (v !== "choose" && v !== "living") clear(); for (const m of document.querySelectorAll(".view")) m.inert = m.id !== v; };
const clear = () => { live.forEach((s) => s.destroy()); live = []; };
let toastT; function toast(text, ...acts) { const t = $("toast"); t.replaceChildren(document.createTextNode(text), ...acts.map(([label, f]) => { const b = document.createElement("button"); b.textContent = label; b.onclick = () => { t.hidden = true; f(); }; return b; })); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), acts.length ? 14000 : 6000); }

/* ---------- home: one screen large, the others in a strip below ---------- */
let hero = null, peek;
async function home(focus) {
  st = await niro.state(); items = [...st.scenes.map((s) => hydrate(s)), hydrate("ridgeline", st.ridgeline)]; if (focus) at = Math.max(0, items.findIndex((i) => i.id === focus)); at = Math.min(at, items.length - 1);
  const R = $("rail"); R.querySelectorAll(".item").forEach((e) => e.screen?.destroy()); peek?.disconnect(); peek = new IntersectionObserver((seen) => seen.forEach(({ isIntersecting, target: e }) => { if (isIntersecting && !e.screen && e.isConnected) e.screen = new Screen(e.firstChild, items[e.dataset.i], { still: true, small: true, data: { ...st.board, ...st.feeds }, h24: st.settings.h24 }); }), { root: R, rootMargin: "0px 300px" });
  R.replaceChildren(...items.map((it, i) => { const b = make(`<button class="item" role="option" tabindex="-1" id="opt${i}" data-i="${i}"><div class="screen"></div></button>`); b.setAttribute("aria-label", it.name); b.onclick = () => go(i); return b; })); hero?.destroy(); hero = null; view("home"); [...R.children].forEach((e) => peek.observe(e)); go(at);
}
function go(i) {
  at = Math.max(0, Math.min(items.length - 1, i)); const R = $("rail"), it = items[at], on = st.settings.current === it.id;
  [...R.children].forEach((e, k) => e.setAttribute("aria-selected", k === at)); R.setAttribute("aria-activedescendant", `opt${at}`); R.children[at].scrollIntoView({ block: "nearest", inline: "center", behavior: hero ? "smooth" : "instant" });
  if (hero?.scene !== it) { const old = hero, now = (hero = new Screen($("hero"), it, { still: true, data: { ...st.board, ...st.feeds }, h24: st.settings.h24 })); now.live(true); glow(now); if (old) { now.el.style.opacity = 0; Promise.race([now.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { now.el.style.transition = "opacity .35s"; now.el.style.opacity = 1; setTimeout(() => old.destroy(), 380); }); } }
  $("name").textContent = it.name; $("status").textContent = on ? (st.problem ? "Windows didn't let FrameNiro onto the desktop. It still appears when you're idle." : place()) : it.id === "ridgeline" ? "Built in. The light follows the time of day." : "Not in use yet";
  $("use").hidden = on; $("full").hidden = !on; $("remove").hidden = it.id === "ridgeline"; unsure();
}
const unsure = () => { const b = $("remove"); b.dataset.sure = ""; b.lastChild.textContent = ""; b.setAttribute("aria-label", "Delete"); };
const place = () => { const s = st.settings, on = [s.desktop && "on your desktop", s.welcome && "when you sign in", s.idle && `after ${s.idleMinutes} idle minute${s.idleMinutes === 1 ? "" : "s"}`].filter(Boolean); if (!on.length) return "Chosen, but every place is switched off in Settings."; const t = on.length > 1 ? `${on.slice(0, -1).join(", ")} and ${on.at(-1)}` : on[0]; return `Appears ${t}.`; };
async function use(id) { await niro.settings({ current: id }); await home(id); if (!st.settings.asked) return where(); placed(); }
/** After a design is chosen or changed: updates the lock picture too, if that's switched on. */
async function placed(text) { const sc = items.find((i) => i.id === st.settings.current); if (!sc) return; const r = st.windows && st.settings.lockPicture ? await match(sc, true) : null; if (body.dataset.view !== "home") return; toast(text || `${sc.name} is in place.${r ? (r.ok ? " The Windows lock picture matches." : " Windows didn't take the lock picture.") : ""}`, ...(r && !r.ok ? [["Lock screen settings", () => niro.lockSettings()]] : [])); }
async function match(sc, quiet) {
  if (!quiet) toast("Setting the picture…"); const d = await niro.display(), r = await niro.lockPicture(await still(sc, d.w, d.h)); if (quiet) return r;
  toast(r.ok ? `Windows is using it${r.spotlight ? ", and Windows Spotlight is now off for the lock screen" : ""}. Press Win + L to see it.` : "Windows is still showing something else. In its settings, set the lock screen to Picture, then try again.", ...(r.ok ? [] : [["Lock screen settings", () => niro.lockSettings()]])); return r;
}
/** Asked once, because the desktop, the idle screen and Windows' own lock screen are easy to mix up. */
function where() {
  const s = st.settings, d = $("where"), row = (k, on, l, note) => `<div class="line"><label for="w-${k}">${l}<small>${note}</small></label><input class="sw" type="checkbox" role="switch" id="w-${k}" ${on ? "checked" : ""}></div>`;
  d.innerHTML = `<h2 id="wh">Where should it appear?</h2>${row("welcome", true, "When I sign in", "Your full design with widgets, straight after Windows' PIN screen. Swipe up to get to work.")}${st.windows ? row("lockPicture", true, "On the Windows lock screen, as a picture", "Windows draws its own clock there and doesn't allow widgets. This also turns off Windows Spotlight for the lock screen.") : ""}${row("idle", s.idle, "When the laptop is idle", `After ${s.idleMinutes} minute${s.idleMinutes === 1 ? "" : "s"} without use.`)}${row("desktop", s.desktop, "On my desktop", "Behind your icons, in place of the wallpaper.")}<div class="acts"><button class="main" id="w-ok">Done</button></div>`;
  d.oncancel = (e) => e.preventDefault(); $("w-ok").onclick = async () => { const p = { asked: true }; d.querySelectorAll(".sw").forEach((i) => (p[i.id.slice(2)] = i.checked)); d.close(); st.settings = await niro.settings(p); await home(st.settings.current); placed(); }; d.showModal();
}

/* ---------- a photo becomes six designs ---------- */
async function pick() { const f = await niro.pick(); if (f) begin(new Blob([f.bytes]), f.name); }
const SAY = { unreadable: ["That file couldn't be opened as a photo.", "Use a JPG, PNG, HEIC, WebP or AVIF."], small: ["That photo is too small to fill a laptop screen.", "Choose one at least 200 pixels on its short side."] };
const stage = (a, b = "") => { $("stage").textContent = a; $("stageNote").textContent = b; };
let flow; // cancels a fitting screen that is left behind
async function begin(file, name = "Photo", made = null) {
  if (body.dataset.view === "making") return; flow?.abort(); flow = new AbortController(); view("making"); $("meter").hidden = true; $("proof").parentElement.hidden = true; stage("Opening your photo");
  try { const o = await step("open", { file }), width = (await niro.display()).w; show(o.preview); work = { name: made ? name : tidyName(name), file, open: o, width, made };
    if (made) { stage("Making it sharp", "Nearly done."); $("meter").firstChild.style.transform = "scaleX(0)"; $("meter").hidden = false; const f = await step("frame", { frame: cover(o.w, o.h, ratio), hd: true, width }); $("meter").hidden = true; show(f.file); await step("open", { file: f.file }); return await finish(); }
    const off = Math.abs(o.w / o.h / ratio - 1) > .12, soft = Math.min(o.real.w, o.real.h * ratio) * o.detail < width * .6; if (off || soft) return await fitting(); await finish(); } catch (e) { trouble(e); }
}
const show = (b) => { URL.revokeObjectURL($("proof").src); $("proof").src = URL.createObjectURL(b); $("proof").parentElement.hidden = false; glowFrom($("proof")); };
function trouble(e) { const s = SAY[e.message] || ["Something went wrong with that photo.", "Try another one."]; stage(...s); if (!SAY[e.message]) console.error(e); setTimeout(() => { home(); toast(s.join(" ")); }, 50); }
/** Crop, widen or sharpen, as many times as it takes, always starting from the original photo. */
async function fitting() {
  const { signal } = flow, w = work, o = w.open, src = URL.createObjectURL(o.preview); let start = w.fit;
  try {
    for (;;) {
      view("fit"); const r = await fitPhoto({ src, w: o.w, h: o.h, real: o.real, detail: o.detail, edges: o.edges, refuse, toast, painter: (await niro.painter()).levels.quick.ready, ratio, screenWidth: w.width, start, signal }); if (r === undefined) return; w.fit = start = r; view("making"); show(o.preview); if (r) { const g = r.frame, ai = g.x < -.5 || g.y < -.5 || g.x + g.w > o.w + .5 || g.y + g.h > o.h + .5; $("meter").firstChild.style.transform = "scaleX(0)"; $("meter").hidden = !(ai || r.hd); stage(ai ? "Filling the gaps" : r.hd ? "Making it HD" : "Cropping", r.redraw ? "Drawing the gap carefully takes a minute or more. Stop keeps the quick version." : ai || r.hd ? "This can take up to a minute, all on this laptop." : ""); $("stop").hidden = !r.redraw; }
      await step("open", { file: w.file }); if (!r) break; let f; try { f = await step("frame", { frame: r.frame, hd: r.hd, width: w.width, redraw: r.redraw }); $("stop").hidden = true; if (f.quick && f.quick !== "stopped") toast(f.quick === "memory" ? "There wasn't enough free memory for the picture model, so this is the quick fill." : f.quick === "strayed" ? "The careful version didn't suit this photo, so this is the quick fill.": "The picture model didn't finish, so this is the quick fill."); } catch (e) { console.error(e); toast("That didn't work on this laptop. Try a plain crop."); continue; } $("meter").hidden = true;
      if (!$("fitgo").textContent.startsWith("Use")) { const b = URL.createObjectURL(f.before), a = URL.createObjectURL(f.file); view("result"); const keep = await compare({ before: b, after: a, signal, note: $("fitgo").textContent.startsWith("Fill") ? "Drag the line to compare. The filled edges are invented by AI, so check them for odd shapes." : "Drag the line to compare. HD guesses fine detail, so faces can change slightly." }); URL.revokeObjectURL(a); URL.revokeObjectURL(b); if (keep === undefined) return; if (!keep) continue; view("making"); }
      show(f.file); await step("open", { file: f.file }); break;
    }
    await finish();
  } catch (e) { trouble(e); } finally { URL.revokeObjectURL(src); }
}
async function finish() {
  view("making"); stage("Finding the subject", "This takes a few seconds, all on this laptop."); let raw = null; try { raw = await niro.model("cutout", (await step("tensor")).data, [1, 3, 1024, 1024]); } catch (e) { console.error(e); }
  const m = await step("masks", { raw }); stage("Designing six screens"); work.has = m.has; work.failed = !raw; await choose(m.best);
}
const tidyName = (s) => { const t = s.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim(); return !t || /^(img|dsc|pxl|screenshot|photo)?[\s\d()]*$/i.test(t) || /^(whatsapp|messenger|signal|received|fb img|screenshot) ?/i.test(t) || /\d{6}/.test(t) ? "My photo" : t[0].toUpperCase() + t.slice(1, 40); };
const metrics = () => Object.fromEntries(Object.keys(FACES).map((k) => [k, faceMetrics(k)]));
function plan(r) { const { maps: m, meta } = r, map = (a) => integral(a, m.w, m.h); return designs({ ...meta, cut: meta.cut, light: map(m.light), busy: map(m.busy), mask: m.mask ? map(m.mask) : null }, r.palette, metrics()); }
function urls(files, old) { Object.values(old || {}).forEach(URL.revokeObjectURL); return Object.fromEntries(Object.entries(files).map(([k, v]) => [k, URL.createObjectURL(v)])); }
async function choose(kind) {
  const r = await step("cut", { kind }); work.r = r; work.kind = r.meta.kind; work.urls = urls(r.files, work.urls); work.designs = plan(r); showChoices();
}
function showChoices() {
  view("choose"); clear(); const deep = work.designs.filter((d) => d.depth).length;
  $("chooseTitle").textContent = work.made ? "Six screens from your picture" : "Six screens from your photo"; $("refit").hidden = !!work.made; $("redraw").hidden = !work.made; $("alter").hidden = !work.made; if (work.made) { $("alterBack").hidden = !work.made.past?.length; $("alterIdeas").replaceChildren(...["Make it sunset", "Add falling snow", "Make it night", "Make it autumn"].map((t) => { const b = make(`<button type="button"></button>`); b.textContent = t; b.onclick = () => { $("alterText").value = t; $("alterText").focus(); }; return b; })); } $("chooseNote").textContent = work.failed ? "The cutout didn't run, so these use the whole photo." : work.kind === "none" ? "No clear subject here, so the clock sits in front." : deep ? "Pick one. You can change it afterwards." : "The subject fills this photo, so the clock stays in front where you can read it.";
  $("kinds").replaceChildren(...[["subject", "Subject"], ["skyline", "Skyline"], ["none", "No cutout"]].filter(([k]) => k === "none" || work.has[k]).map(([k, l]) => { const b = make(`<button role="radio" aria-checked="${k === work.kind}">${l}</button>`); b.onclick = async () => { if (k === work.kind) return; $("kinds").inert = true; await choose(k); $("kinds").inert = false; }; return b; }));
  $("grid").replaceChildren(...work.designs.map((d) => { const b = make(`<button><div class="screen"></div><span>${d.name}</span></button>`); b.onclick = () => openEditor({ scene: draft(d.look), design: d.name }); live.push(new Screen(b.firstChild, draft(d.look), { still: true, small: true, now: DEMO, h24: st.settings.h24})); return b; })); glow(live[0]);
}
/* ---------- make a wallpaper: ready ones, moving scenes from a sentence, and pictures of anything ---------- */
const IDEAS = ["A cartoon fox in a red scarf", "Close-up of a lion, golden light", "Northern lights over a quiet lake", "An astronaut fishing among the stars", "A nouka on the Padma at sunset", "Green and gold abstract"];
let made = null, idea = null, group = GROUPS[0], painter = null, level = "quick"; // `made` and `idea` keep the last description, so Back from the editor returns to it
async function openLiving() { painter = await niro.painter(); if (!painter.levels[level].ready && painter.ready) level = level === "best" ? "quick" : "best"; view("living"); $("ideas").replaceChildren("Try", ...IDEAS.map((t) => { const b = make(`<button type="button"></button>`); b.textContent = t; b.onclick = () => { $("sayText").value = t; say(); }; return b; })); showLiving(); showAsk(); }
function showLiving() {
  clear(); const list = made ? made.scenes : READY.filter((s) => s.group === group); $("livingTitle").textContent = made ? "Four from your words" : ""; $("livingTitle").hidden = !made; $("livingNote").textContent = made ? made.note : ""; $("livingBack").hidden = !made; $("ideas").hidden = !!made || !!idea; $("livingGrid").classList.toggle("four", !!made); $("groups").hidden = !!made;
  $("groups").replaceChildren(...GROUPS.map((g) => { const b = make(`<button role="radio" aria-checked="${g === group}">${g}</button>`); b.onclick = () => { group = g; showLiving(); }; return b; }));
  $("livingGrid").replaceChildren(...list.map((s) => { const b = make(`<button><div class="screen"></div><span></span></button>`), v = new Screen(b.firstChild, s, { still: true, small: true, now: DEMO, h24: st.settings.h24 }); b.lastChild.textContent = made ? s.look.world.place[0].toUpperCase() + s.look.world.place.slice(1) : s.name; live.push(v); let t; b.onpointerenter = () => { t = setTimeout(() => v.dead || v.live(true), 120); }; b.onpointerleave = () => { clearTimeout(t); v.live(false); }; b.onclick = () => (s.ready ? openPhoto(s) : openEditor({ scene: structuredClone(s) })); return b; }));
}
/** Opens a ready photograph like one of your own, so the crop, cutout and design can all be changed. */
async function openPhoto(s) {
  if ($("livingGrid").classList.contains("busy")) return; $("livingGrid").classList.add("busy"); toast("Opening it…");
  try { const get = async (f) => (await fetch(`${s.base}/${f}`)).blob(), file = await get("photo.jpg"), r = s.meta.cut ? await step("rebuild", { photo: file, cut: await get("mask.webp"), kind: s.meta.kind }) : (await step("open", { file }), await step("cut", { kind: "none" })); work = { name: s.name, ready: true, file, r, kind: r.meta.kind, has: {}, urls: urls(r.files, work?.urls) }; if (body.dataset.view === "living") openEditor({ scene: draft(structuredClone(s.look)) }); }
  catch (e) { console.error(e); toast("That one couldn't be opened. Try another."); } finally { $("livingGrid").classList.remove("busy"); }
}
/** A short name, cut between words. */
const title = (t) => { const s = t.length <= 26 ? t : t.slice(0, 27).replace(/\s+\S*$/, "") || t.slice(0, 26); return s[0].toUpperCase() + s.slice(1).replace(/\s+(the|a|an|of|in|on|at|over|and|under|with|to)$/i, ""); };
const moving = (note) => { made = { scenes: idea.worlds.map((w) => living(title(idea.text), w)), note: note || "Point at one to see it move. Press Make it for four more." }; showLiving(); };
async function say(e) {
  e?.preventDefault(); const text = $("sayText").value.trim() || $("sayText").placeholder; $("sayText").value = text; const no = refuse(text); if (no) return toast(no); $("sayGo").disabled = true; $("livingGrid").classList.add("busy");
  try {
    const r = await niro.imagine(text), kind = understand(text, r.near).kind; if (body.dataset.view !== "living") return; idea = { text, near: r.near, worlds: r.worlds, answers: idea?.text === text ? idea.answers : {}, place: kind === "place" }; made = null;
    if (idea.place || !painter?.possible) moving(r.unsure && !idea.place ? "These are four guesses, because this laptop can only draw places, skies and shapes." : ""); else showLiving(); showAsk();
  } catch (x) { console.error(x); toast("The AI couldn't start. The ready ones still work."); } finally { $("sayGo").disabled = false; $("livingGrid").classList.remove("busy"); }
}
const roughly = (s) => (s < 50 ? "under a minute" : s < 100 ? "about a minute" : `about ${Math.round(s / 60)} minutes`), problems = (t) => (t?.startsWith("room:") ? `There isn't enough free space. It needs ${t.slice(5)} GB free on your main drive.` : t === "wrong" ? "The download was damaged, so it was thrown away. Try again." : "The download stopped. Check your internet, then carry on from where it was.");
/** What's still missing from the description, and the button that draws it. */
function showAsk() {
  const box = $("ask"); box.hidden = !idea || !painter?.possible; if (box.hidden) return; const p = painter;
  if (idea.place && !idea.paint) { box.innerHTML = `<div class="askfoot"><p>Rather have a still picture with more detail?</p><button id="askPaint">Draw it as a picture</button></div>`; $("askPaint").onclick = () => { idea.paint = true; made = null; showLiving(); showAsk(); }; return; }
  const qs = questions(idea.text, idea.near), row = (q) => { const f = make(`<fieldset><legend></legend><div class="chips"></div></fieldset>`); f.firstChild.textContent = q.title; f.lastChild.append(...[...q.options, { label: "You choose", adds: "" }].map((o) => { const b = make(`<button type="button" aria-pressed="${(idea.answers[q.id] || "") === o.adds}"></button>`); b.textContent = o.label; b.onclick = () => { o.adds ? (idea.answers[q.id] = o.adds) : delete idea.answers[q.id]; f.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); tellPlan(); }; return b; })); return f; };
  box.innerHTML = `<h3></h3><div id="askList"></div><p class="plan" id="plan"></p><div class="askfoot" id="askFoot"></div>`; box.firstChild.textContent = qs.length ? "Help me get it right" : "That's clear enough to draw"; $("askList").append(...qs.map(row)); tellPlan(); askFoot(p);
}
const tellPlan = () => { $("plan").textContent = `I'll draw: ${compose(idea.text, idea.answers, idea.near)}.`; };
function askFoot(p) {
  const f = $("askFoot"); if (!f) return; const say = (t) => { const e = document.createElement("p"); e.textContent = t; return e; }, btn = (t, go, main) => { const b = document.createElement("button"); b.textContent = t; b.className = main ? "main" : ""; b.onclick = go; return b; }, instead = btn("Make a moving scene instead", () => moving("These move, but they can only show places, skies and shapes."));
  const it = p.levels[level], pick = make(`<div class="seg" role="radiogroup" aria-label="Quality"></div>`); pick.append(...[["quick", "Quick"], ["best", "Best"]].map(([k, l]) => { const b = btn(l, () => { level = k; askFoot(painter); }); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", k === level); return b; }));
  const about = level === "best" ? "Follows your words closely, with much better cartoons and faces. Needs about 4 GB of free memory." : "Good for animals, scenery and paintings. It can miss details you asked for.";
  if (it.ready) f.replaceChildren(pick, say(`${about} ${it.seconds ? `Takes ${roughly(it.seconds)} on your laptop.` : "Usually under a minute with a graphics chip, and several minutes without."}`), instead, btn("Draw it", draw, true));
  else if (p.fetching) { const g = p.levels[p.fetching], m = make(`<div class="meter"><i></i></div>`); m.firstChild.style.transform = `scaleX(${g.got})`; f.replaceChildren(pick, say(`Downloading ${p.fetching === "best" ? "Best" : "Quick"}, ${(g.size * g.got).toFixed(1)} of ${g.size} GB. You can keep using the app.`), m, btn("Pause", () => niro.painterStop())); }
  else f.replaceChildren(pick, say(p.trouble ? problems(p.trouble) : `${about} One download, then everything happens on this laptop.`), instead, btn(it.left < it.size && it.got > .05 ? `Download the last ${it.left} GB` : `Download ${it.size} GB`, () => niro.painterFetch(level), true));
}
niro.onPainter((p) => { const was = painter; painter = p; if (body.dataset.view !== "living") return; if (!$("askFoot")) showAsk(); else askFoot(p); });
const WHY = { unsuitable: "That one wasn't suitable to show. Try again, or describe it differently.", missing: "The picture model isn't on this laptop yet.", memory: "There isn't enough free memory right now. Close a few apps or browser tabs, then try again.", busy: "It's already drawing something. Wait for that one to finish.", failed: "The picture model couldn't finish that one. Try again.", empty: "Describe what you'd like first.", notours: "Only pictures drawn here can be changed this way." };
let looked, creeping, reached = 0;
/** Moves the bar smoothly between steps, from how long the last picture took, so it never looks stuck. */
function creep(seconds) { clearInterval(creeping); const began = Date.now(), all = seconds || 45; reached = 0; creeping = setInterval(() => { const t = (Date.now() - began) / 1000, left = Math.ceil((all - t) / 5) * 5; $("meter").firstChild.style.transform = `scaleX(${Math.max(reached, Math.min(.95, (t / all) * .9))})`; if (seconds && !$("stop").hidden) $("stageNote").textContent = left > 0 ? `About ${left} seconds left. You can use other apps meanwhile.` : "Nearly there."; }, 250); }
/** Shows the drawing screen while `job` runs, then turns the picture into six designs. `back` runs if there's no picture. */
async function produce({ job, seconds, name, made, back, how, change }) {
  const began = Date.now(); view("making"); body.classList.add("drawing"); $("proof").parentElement.hidden = true; $("meter").firstChild.style.transform = "scaleX(0)"; $("meter").hidden = false; $("stop").hidden = false; stage("Reading your words", "You can use other apps meanwhile."); creep(seconds);
  const r = await job().catch((e) => (console.error(e), { problem: "failed" })); clearInterval(creeping); $("meter").hidden = true;
  if (!r.png) { await back(); if (r.problem !== "stopped") toast(r.why || WHY[r.problem] || WHY.failed); return false; }
  view("home"); await begin(new Blob([r.png], { type: "image/png" }), name, { ...made, png: r.png }); if (body.dataset.view === "choose") niro.felt(how, change, (Date.now() - began) / 1000); return true;
}
async function draw() {
  if (!idea || body.dataset.view === "making") return; const { text, answers, near } = idea, seed = 1 + Math.floor(Math.random() * 2e9), how = level; painter = await niro.painter();
  await produce({ job: () => niro.paint({ text, answers, near, ratio, level: how, seed }), seconds: painter.levels[how].seconds, name: title(text), made: { text, seed, past: [] }, back: openLiving, how });
}
/** Changes one thing in the picture on screen. The one before it is kept, so a change can be undone. */
async function alter(e) {
  e?.preventDefault(); const words = $("alterText").value.trim(), m = work?.made; if (!m || body.dataset.view !== "choose") return; if (!words) return $("alterText").focus(); const no = refuse(words); if (no) return toast(no); painter = await niro.painter();
  if (!painter.levels.best.ready) return toast("Changing a picture needs the Best model. Press Make a wallpaper, describe something, then choose Best to download it.");
  const name = work.name; if (await produce({ job: () => niro.alter({ picture: m.png, words, seed: m.seed, ratio }), seconds: painter.levels.best.change || 55, name, made: { ...m, past: [...m.past, m.png].slice(-8) }, back: showChoices, how: "best", change: true })) $("alterText").value = "";
}
$("alter").onsubmit = alter; $("alterBack").onclick = async () => { const m = work.made, png = m.past.at(-1); if (png && body.dataset.view === "choose") await begin(new Blob([png], { type: "image/png" }), work.name, { ...m, png, past: m.past.slice(0, -1) }); };
niro.onPainting((s) => { if (body.dataset.view !== "making" || $("stop").hidden) return; if (body.classList.contains("drawing")) { reached = (s.done / s.of) * .9; stage(s.done >= s.of ? "Finishing the picture" : `Drawing, step ${Math.min(s.of, s.done + 1)} of ${s.of}`, $("stageNote").textContent); if (s.preview) { URL.revokeObjectURL(looked); looked = URL.createObjectURL(new Blob([s.preview], { type: "image/png" })); $("proof").src = looked; $("proof").parentElement.hidden = false; } } else if (s.of > 2) stage(`Drawing the gap, step ${Math.min(s.of, s.done + 1)} of ${s.of}`, $("stageNote").textContent); });
$("stop").onclick = () => { $("stop").hidden = true; stage("Stopping"); niro.paintStop(); }; $("redraw").onclick = draw;
$("say").onsubmit = say; $("sayText").oninput = () => { if (idea && !$("sayText").value.trim()) { idea = made = null; showLiving(); showAsk(); } }; $("livingBack").onclick = () => { made = null; idea = null; showLiving(); showAsk(); }; $("openLiving").onclick = () => { if (ed) return; openLiving(); };

const draft = (look) => ({ id: null, kind: "photo", name: work.name, base: "", urls: work.urls, meta: work.r.meta, palette: work.r.palette, look });

/* ---------- editor: drag the clock, drag the photo, pick a face ---------- */
async function openEditor({ scene, saved }) {
  ed?.screen.destroy(); ed = { scene, saved, look: structuredClone(scene.look), name: scene.name }; ed.was = JSON.stringify([ed.look, ed.name]); view("editor"); $("canvas").replaceChildren(make(`<i class="guide"></i>`)); ed.screen = new Screen($("canvas"), scene, { still: true, live: true, edit: true, data: { ...st.board, ...st.feeds }, h24: st.settings.h24 }); niro.editing(widgetsOf(ed.look).map((w) => w.kind)); glow(ed.screen); tools(); tip();
}
const tip = () => ($("tip").textContent = ed.tab === "stylist" ? "You can still drag anything afterwards." : ed.tab === "widgets" ? "Drag a widget to move it, or a corner or edge of the chosen one to resize it." : "Drag the clock to move it. " + (ed.scene.kind !== "photo" ? "" : ed.look.backdrop === "photo" || ed.look.backdrop === "mono" ? "Drag the photo to reframe it, and scroll to zoom." : "Drag beside it to move the subject, and scroll to resize."));
const saveBoard = async (b) => { st.board = await niro.board(b); ed?.screen.setData(st.board); };
const change = (p) => { Object.assign(ed.look, p); ed.screen.setLook(p); if ("light" in p || "backdrop" in p) glow(ed.screen); };
function tools() {
  ed.thumbs?.forEach((s) => s.destroy?.()); ed.thumbs = null; ed.styling = null;
  const L = ed.look, S = ed.scene, own = S.kind !== "ridgeline", photo = S.kind === "photo", W = L.world, t = tones(S.palette), T = $("tools"), seg = (label, key, opts, extra) => `<div role="radiogroup" aria-label="${label}" class="${opts.length === 2 ? "inline" : ""}"><span class="lab">${label}</span><div class="opts n${opts.length}">${opts.map(([v, l]) => `<button role="radio" data-k="${key}" data-v="${v}" aria-checked="${String(L[key]) === String(v)}">${l}</button>`).join("")}</div></div>`;
  const cols = own ? [["#ffffff", mix("#ffffff", t.tint, .6)], [t.pale, t.tint], [t.tint, mix(t.tint, t.mid, .4)], [mix(t.deep, "#000000", .1), mix(t.deep, t.mid, .35)]] : null;
  const head = `${own ? `<input type="text" id="nm" maxlength="40" aria-label="Name" spellcheck="false">` : `<h2>Ridgeline</h2>`}<div class="seg" role="radiogroup" aria-label="What to change"><button role="radio" data-tab="design" aria-checked="${!ed.tab || ed.tab === "design"}">Design</button><button role="radio" data-tab="widgets" aria-checked="${ed.tab === "widgets"}">Widgets</button><button role="radio" data-tab="stylist" aria-checked="${ed.tab === "stylist"}">Stylist</button></div>`, foot = `<div class="foot">${ed.saved || !own ? "" : `<button id="keep">Save for later</button>`}<button class="main" id="save">${ed.saved && st.settings.current === S.id ? "Save changes" : "Use this one"}</button></div>`;
  const wire = () => { if (own) { $("nm").value = ed.name; $("nm").oninput = (e) => (ed.name = e.target.value); } T.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { ed.tab = b.dataset.tab; ed.stylist = ed.undo = null; ed.pick = null; ed.screen.set({ pick: null }); tools(); tip(); })); $("save").onclick = () => save(true); if ($("keep")) $("keep").onclick = () => save(false); };
  if (ed.tab === "stylist") { T.innerHTML = `${head}<div class="wt"></div>${foot}`; wire(); return void stylistTools(T.querySelector(".wt"), { ed, change, redraw: tools, data: () => ({ ...st.board, ...st.feeds }), h24: st.settings.h24, fill: (id) => { ed.tab = "widgets"; ed.pick = id; ed.screen.set({ pick: id }); tools(); tip(); } }); }
  if (ed.tab === "widgets") { T.innerHTML = `${head}<div class="wt"></div>${foot}`; wire(); return widgetTools(T.querySelector(".wt"), { ed, change, toast, redraw: tools, board: () => st.board, h24: () => st.settings.h24, feeds: () => st.feeds, saveBoard, boardIs: (b) => { st.board = b; ed.screen.setData(b); }, backdrop: () => ({ backdrop: (W ? [(ed.shot ??= (() => { const c = make(`<canvas width="640" height="400">`), g = c.getContext("2d"); for (const l of ed.screen.el.querySelectorAll(".bg canvas,.front canvas")) g.drawImage(l, 0, 0, 640, 400); return c.toDataURL("image/jpeg", .8); })())] : S.kind === "ridgeline" ? ["front", "hero", "sky"].map((l) => `${S.base}/${ed.screen.light}-${l}.webp`) : [S.urls ? S.urls["photo-s.jpg"] : `${S.base}/photo-s.jpg`]).map((u) => `url("${u}") center/cover`).join(), tint: t.mid, h24: st.settings.h24 }) }); }
  T.innerHTML = `${head}
    <div role="radiogroup" aria-label="Clock"><span class="lab">Clock</span><div class="faces">${Object.entries(FACES).map(([k, f]) => `<button role="radio" data-k="face" data-v="${k}" aria-checked="${L.face === k}"><b style="font-family:${f.font};font-weight:${f.weight}">10</b>${f.label}</button>`).join("")}</div></div>
    <div><label for="size">Size</label><input type="range" id="size" min="0.08" max="0.6" step="0.005" value="${L.size}"></div>
    ${seg("Layout", "layout", [["line", "One line"], ["stack", "Stacked"]])}
    ${S.meta.cut || (W && !["neon"].includes(W.place)) ? seg("Depth", "behind", [["true", "Behind"], ["false", "In front"]]) : ""}
    ${W ? `<div><label for="wx">Weather</label><select id="wx">${[["none", "Clear"], ["rain", "Rain"], ["snow", "Snow"], ["petals", "Petals"], ["fireflies", "Fireflies"], ["mist", "Mist"]].map(([v, l]) => `<option value="${v}" ${v === W.weather ? "selected" : ""}>${l}</option>`).join("")}</select></div><div><label for="pace">Speed</label><input type="range" id="pace" min="0.2" max="2" step="0.1" value="${W.speed}"></div><button id="again">Rearrange the scene</button>` : ""}
    ${own ? `${photo ? seg("Backdrop", "backdrop", [["photo", "Photo"], ["blur", "Soft focus"], ["mono", "Mono"], ...(S.meta.cut && S.meta.kind !== "skyline" ? [["colour", "Colour"]] : [])]) : ""}
    <div role="radiogroup" aria-label="Clock colour"><span class="lab">Clock colour</span><div class="dots">${cols.map(([a, b], i) => `<button role="radio" data-c="${i}" aria-label="${["White", "Pale", "Tinted", "Dark"][i]}" aria-checked="${L.colour === a}" style="background:linear-gradient(${a},${b})"></button>`).join("")}</div></div>` : seg("Light", "light", [["auto", "Auto"], ["dawn", "Dawn"], ["day", "Day"], ["dusk", "Dusk"], ["night", "Night"]])}
    <div class="inline"><span class="lab">Date</span><button class="sw" role="switch" data-t="date" aria-label="Show the date" aria-checked="${L.date !== false}"></button></div>
    ${photo ? `<button id="fix">Fix the cutout</button>` : ""}${foot}`;
  wire(); if (photo) $("fix").onclick = fix; if (W) { const w = (p) => { ed.shot = null; change({ world: { ...ed.look.world, ...p } }); }; $("wx").onchange = (e) => w({ weather: e.target.value, amount: Math.max(.6, ed.look.world.amount) }); $("pace").oninput = (e) => w({ speed: +e.target.value }); $("again").onclick = () => w({ seed: Math.floor(Math.random() * 9000) + 1 }); }
  $("size").oninput = (e) => change({ size: +e.target.value });
  T.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { let v = b.dataset.v; const k = b.dataset.k; if (k === "behind") v = v === "true"; const p = { [k]: v }; if (k === "face") p.size = L.size * FACES[v].size / FACES[L.face].size; if (k === "backdrop") p.lift = v === "colour" || v === "blur" ? canLift(S.meta) : undefined; if (k === "backdrop" && v !== "photo" && L.colour !== "#ffffff") Object.assign(p, { colour: cols[0][0], colour2: cols[0][1] }); change(p); tools(); tip(); T.querySelector(`[data-k="${k}"][data-v="${b.dataset.v}"]`).focus(); }));
  T.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { const [a, z] = cols[b.dataset.c]; change({ colour: a, colour2: z }); tools(); }));
  T.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { change({ [b.dataset.t]: L[b.dataset.t] === false }); b.setAttribute("aria-checked", L[b.dataset.t] !== false); }));
}
const canLift = (m) => m.cut && m.touch.l < .05 && m.touch.r < .05 && m.touch.t < .02 && m.kind !== "skyline";
async function save(apply) {
  document.querySelectorAll("#save,#keep").forEach((b) => (b.disabled = true)); const { scene: S, look, saved } = ed; let id = S.id;
  if (S.kind === "ridgeline") await niro.look(look); else { const files = S.kind === "photo" && (!saved || ed.recut) ? Object.fromEntries(await Promise.all(Object.entries(work.r.files).map(async ([k, b]) => [k, new Uint8Array(await b.arrayBuffer())]))) : null; id = (await niro.save({ id: saved ? S.id : null, name: ed.name.trim() || (S.kind === "world" ? "Living wallpaper" : "My photo"), meta: S.meta, palette: S.palette, look }, files)).id; }
  const old = ed.screen; ed = null; setTimeout(() => old.destroy(), 1200); /* stays until home has faded in */ if (apply && st.settings.current !== id) return use(id); await home(id); if (st.settings.current === id) return placed("Your changes are live."); toast("Saved.");
}

const C = $("canvas"); let drag = null;
/** Which edge or corner of the chosen widget is at a point: [1, 1] is the bottom right, null is none. */
function pullAt(x, y) { const w = ed?.pick && widgetsOf(ed.look).find((q) => q.id === ed.pick); if (!w) return null; const b = boxOf(w, C.clientWidth, C.clientHeight), out = 13, near = Math.min(9, b.w / 5, b.h / 5); if (x < b.x - out || x > b.x + b.w + out || y < b.y - out || y > b.y + b.h + out) return null;
  const side = (v, a, n, g) => (v < a + g ? -1 : v > a + n - g ? 1 : 0), on = side(x, b.x, b.w, near) || side(y, b.y, b.h, near); return on ? [side(x, b.x, b.w, near * 2), side(y, b.y, b.h, near * 2)] : null; }
const CURSOR = { "1,1": "nwse-resize", "-1,-1": "nwse-resize", "1,-1": "nesw-resize", "-1,1": "nesw-resize", "1,0": "ew-resize", "-1,0": "ew-resize", "0,1": "ns-resize", "0,-1": "ns-resize" };
C.addEventListener("pointerdown", (e) => { if (!ed || ed.brush) return; const r = C.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, hitW = ed.screen.widgetAt(x, y), pull = pullAt(x, y);
  if (pull) { drag = { pull, was: widgetsOf(ed.look).find((q) => q.id === ed.pick), x: e.clientX, y: e.clientY, r }; C.setPointerCapture(e.pointerId); return; }
  if (hitW) { const b = boxOf(hitW, r.width, r.height); drag = { w: hitW.id, x: e.clientX, y: e.clientY, r, cx: b.x + b.w / 2, cy: b.y + b.h / 2 }; C.setPointerCapture(e.pointerId); if (ed.pick !== hitW.id || ed.tab !== "widgets") { ed.tab = "widgets"; ed.pick = hitW.id; ed.screen.set({ pick: hitW.id }); tools(); tip(); } return; }
  if (ed.pick) { ed.pick = null; ed.screen.set({ pick: null }); tools(); }
  const b = ed.screen.clockBox(), pad = 10, on = x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad;
  if (!on && ed.scene.kind !== "photo") return; drag = { on, x: e.clientX, y: e.clientY, L: structuredClone(ed.look), r, p: { ...ed.screen.photo }, moved: false }; C.setPointerCapture(e.pointerId); C.classList.add("drag"); });
C.addEventListener("pointermove", (e) => { if (!drag) { const r = C.getBoundingClientRect(); C.style.cursor = (ed && !ed.brush && CURSOR[pullAt(e.clientX - r.left, e.clientY - r.top)]) || ""; return; }
  if (drag.pull) { const { r, was } = drag, to = resize(was, drag.pull, e.clientX - drag.x, e.clientY - drag.y, r.width, r.height), key = String(to?.span); if (to && key !== (drag.key ?? String(sizeOf(was)))) { drag.key = key; if (ed.screen.o.sizing !== was.id) ed.screen.set({ sizing: was.id }); change({ widgets: widgetsOf(ed.look).map((q) => (q.id === was.id ? { ...q, ...to } : q)) }); } return; }
  if (drag.w) { const { r } = drag, at = snap(drag.cx + e.clientX - drag.x, drag.cy + e.clientY - drag.y, r.width, r.height, sizeOf(widgetsOf(ed.look).find((q) => q.id === drag.w))); if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4 || drag.moved) { drag.moved = true; const list = widgetsOf(ed.look), w = { ...list.find((q) => q.id === drag.w), ...at }, b = boxOf(w, r.width, r.height); change({ widgets: list.map((q) => (q.id === drag.w ? { ...w, ...fromPx(b.x + b.w / 2, b.y + b.h / 2, r.width, r.height) } : q)) }); } return; }
  const { L, r, p } = drag, dx = e.clientX - drag.x, dy = e.clientY - drag.y, G = C.querySelector(".guide"), cl = (v) => Math.max(0, Math.min(1, v));
  if (drag.on) { const b = ed.screen.clockBox(), hw = b.w / r.width / 2, hh = b.h / r.height / 2, lim = (v, h) => (h >= .5 ? .5 : Math.max(h * .8, Math.min(1 - h * .8, v))); let x = lim(L.x + dx / r.width, hw); const snap = Math.abs(x - .5) < .012; if (snap) x = .5; G.classList.toggle("on", snap); change({ x, y: lim(L.y + dy / r.height, hh) }); }
  else if (ed.look.backdrop === "photo" || ed.look.backdrop === "mono" || ed.look.lift === false) change({ photo: { ...L.photo, x: cl((L.photo.x ?? .5) - dx / p.w), y: cl((L.photo.y ?? .5) - dy / p.h) } }); else change({ photo: { ...L.photo, sx: cl((L.photo.sx ?? .5) + dx / r.width) } }); });
for (const t of ["pointerup", "pointercancel"]) C.addEventListener(t, () => { if (drag?.key) { ed.screen.set({ sizing: null }); tools(); } drag = null; C.classList.remove("drag"); C.querySelector(".guide")?.classList.remove("on"); });
C.addEventListener("wheel", (e) => { if (!ed || ed.brush || ed.scene.kind !== "photo") return; e.preventDefault(); const free = ed.look.backdrop === "colour" || ed.look.backdrop === "blur", z = Math.max(free ? .5 : 1, Math.min(3, (ed.look.photo.zoom || 1) * Math.exp(-e.deltaY * .0012))); change({ photo: { ...ed.look.photo, zoom: z } }); }, { passive: false });

/* ---------- cutout brush ---------- */
async function fix() {
  const b = $("fix"); b.disabled = true; b.textContent = "Opening the cutout"; const S = ed.scene;
  if (ed.saved && !ed.recut) { const get = async (f) => (await fetch(`${S.base}/${f}`)).blob(); if (S.meta.cut) await step("reopen", { photo: await get("photo.jpg"), cut: await get("cut.webp"), kind: S.meta.kind }); else { await step("open", { file: await get("photo.jpg") }); await step("cut", { kind: "none" }); } }
  const { bitmap } = await step("maskImage"), mask = make("<canvas>"), over = make(`<canvas class="brush"></canvas>`), ring = make(`<i class="tipring"></i>`); mask.width = over.width = bitmap.width; mask.height = over.height = bitmap.height; const g = mask.getContext("2d"), o = over.getContext("2d"); g.drawImage(bitmap, 0, 0);
  const keep = ed.screen; keep.el.style.visibility = "hidden"; const W = C.clientWidth, H = C.clientHeight, m = S.meta, k = Math.min(W / m.w, H / m.h), w = m.w * k, h = m.h * k; over.style.cssText = `left:${(W - w) / 2}px;top:${(H - h) / 2}px;width:${w}px;height:${h}px`;
  const photo = new Image(); photo.src = S.urls ? S.urls["photo.jpg"] : `${S.base}/photo.jpg`; await photo.decode(); C.append(over, ring); ed.brush = { size: 34, add: true }; const undo = [];
  const paint = () => { const { width: a, height: c } = over; o.globalCompositeOperation = "source-over"; o.clearRect(0, 0, a, c); o.drawImage(mask, 0, 0); o.globalCompositeOperation = "source-out"; o.fillStyle = "rgba(12,11,16,.8)"; o.fillRect(0, 0, a, c); o.globalCompositeOperation = "destination-over"; o.drawImage(photo, 0, 0, a, c); };
  paint(); let last = null; const pt = (e) => { const r = over.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * over.width, ((e.clientY - r.top) / r.height) * over.height]; };
  const stroke = (a, z) => { g.globalCompositeOperation = ed.brush.add ? "source-over" : "destination-out"; g.strokeStyle = "#000"; g.lineCap = "round"; g.lineWidth = ed.brush.size / k * (over.width / m.w); g.filter = `blur(${over.width / 900}px)`; g.beginPath(); g.moveTo(...a); g.lineTo(z[0] + .01, z[1]); g.stroke(); g.filter = "none"; paint(); };
  over.onpointerdown = (e) => { undo.push(g.getImageData(0, 0, mask.width, mask.height)); if (undo.length > 12) undo.shift(); over.setPointerCapture(e.pointerId); last = pt(e); stroke(last, last); }; over.onpointerup = over.onpointercancel = () => (last = null);
  const follow = (e) => { const r = C.getBoundingClientRect(); ring.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${ed.brush.size}px;height:${ed.brush.size}px`; }; over.onpointermove = (e) => { follow(e); if (last) { const p = pt(e); stroke(last, p); last = p; } };
  $("tip").textContent = "Dark areas stay behind the clock. Bright areas stand in front of it."; const T = $("tools"); T.innerHTML = `<h2>Fix the cutout</h2><div role="radiogroup" aria-label="Brush"><div class="opts"><button role="radio" id="ba" aria-checked="true">Add</button><button role="radio" id="be" aria-checked="false">Erase</button></div></div><div><label for="bs">Brush size</label><input type="range" id="bs" min="6" max="140" value="34"></div><button id="un">Undo</button><div class="foot"><button id="bc">Cancel</button><button class="main" id="bd">Done</button></div>`;
  const mode = (a) => { ed.brush.add = a; $("ba").setAttribute("aria-checked", a); $("be").setAttribute("aria-checked", !a); }; $("ba").onclick = () => mode(true); $("be").onclick = () => mode(false); $("bs").oninput = (e) => (ed.brush.size = +e.target.value); $("un").onclick = () => { const u = undo.pop(); if (u) { g.putImageData(u, 0, 0); paint(); } };
  const close = () => { over.remove(); ring.remove(); ed.brush = null; keep.el.style.visibility = ""; tools(); tip(); }; $("bc").onclick = close;
  $("bd").onclick = async () => { $("bd").disabled = true; $("bd").textContent = "Cutting"; const bmp = await createImageBitmap(mask), r = await step("touchUp", { bitmap: bmp }, [bmp]); work = { ...(work || {}), r, kind: r.meta.kind, name: ed.name, has: work?.has || {}, urls: urls(r.files, ed.recut || !ed.saved ? work?.urls : null) }; ed.recut = true; const L = ed.look; if (r.meta.cut) L.behind = true; close(); ed.scene = { ...S, meta: r.meta, palette: r.palette, urls: work.urls, look: L }; ed.screen.setScene(ed.scene); tools(); };
}

/* ---------- settings ---------- */
const MINUTES = [1, 2, 3, 5, 10, 15, 30], minutes = (n) => `${n} minute${n === 1 ? "" : "s"}`, keys = () => st.shortcut?.replace("Control", "Ctrl").replaceAll("+", " + ");
/** Explains what replacing the lock screen changes before Windows asks for permission. */
function swap(info) {
  const d = $("swap"), first = idleBefore(st.settings.idleMinutes, info.screenOff, MINUTES);
  d.innerHTML = `<h2 id="sh">Replace the Windows lock screen</h2><p>FrameNiro comes first, and any key, click or swipe takes you to your PIN. Windows' own lock screen goes away.</p>
    <div class="line"><label for="sw-min">Show it after<small id="sw-note"></small></label><select id="sw-min">${MINUTES.map((m) => `<option value="${m}" ${m === first ? "selected" : ""}>${minutes(m)}</option>`).join("")}</select></div>
    <div class="line"><label for="sw-key">Also for Win + L and the lock key<small>FrameNiro answers instead of Windows. If FrameNiro isn't running, they lock as usual.</small></label><input class="sw" type="checkbox" role="switch" id="sw-key" checked></div>
    <div class="line"><label>The laptop locks when you leave FrameNiro, not before<small>Any key, click or swipe leads to your PIN. Around other people, press the lock key twice to lock at once.</small></label></div>
    <div class="acts"><button id="sw-no">Cancel</button><button class="main" id="sw-yes">Turn on</button></div>`;
  const note = () => { const off = info.screenOff; $("sw-note").textContent = off && +$("sw-min").value >= off ? `Your screen turns off after ${minutes(Math.round(off * 10) / 10)}, so you wouldn't see it.` : "When nobody is using the laptop."; }; $("sw-min").onchange = note; note();
  $("sw-no").onclick = () => d.close(); $("sw-yes").onclick = async () => { const m = +$("sw-min").value; $("sw-yes").disabled = $("sw-no").disabled = true; $("sw-yes").textContent = "Waiting for Windows"; const ok = await niro.replace(true, m, $("sw-key").checked); st = await niro.state(); d.close(); await home(st.settings.current); toast(ok ? `FrameNiro is your lock screen now.${st.shortcut ? ` ${st.settings.lockKey ? "Press Win + L" : `Press ${keys()}`} to try it.` : ""} If Windows still shows its own, restart once.` : "Nothing was changed, because Windows didn't get permission."); }; d.showModal();
}
async function settings() {
  const info = st.windows ? await niro.replaceInfo() : null, s = st.settings, d = $("settings"), sw = (k, l, note = "") => `<div class="line"><label for="s-${k}">${l}${note && `<small>${note}</small>`}</label><input class="sw" type="checkbox" role="switch" id="s-${k}" ${s[k] ? "checked" : ""}></div>`;
  d.innerHTML = `<h2>Settings</h2>${sw("desktop", "On my desktop", "Behind your icons, in place of the wallpaper.")}${sw("idle", "When the laptop is idle", "Fills the screen until you swipe up. It waits while a video, call or game is open.")}
    <div class="line"><label for="s-idleMinutes">Idle for</label><select id="s-idleMinutes">${MINUTES.map((m) => `<option value="${m}" ${m === s.idleMinutes ? "selected" : ""}>${m} minute${m > 1 ? "s" : ""}</option>`).join("")}</select></div>
    ${sw("welcome", "When I sign in", "Your full design, straight after Windows' PIN screen.")}${info ? `<div class="line"><label for="s-replace">Replace the Windows lock screen<small>FrameNiro first, then your PIN. Needs administrator permission.</small></label><input class="sw" type="checkbox" role="switch" id="s-replace" ${info.on ? "checked" : ""} ${s.current ? "" : "disabled"}></div>${info.on ? `<div class="line"><label for="s-lockKey">Also for Win + L and the lock key<small>FrameNiro at once, then your PIN. The laptop locks when you leave FrameNiro. Press twice to lock straight away.</small></label><input class="sw" type="checkbox" role="switch" id="s-lockKey" ${s.lockKey ? "checked" : ""}></div>` : ""}` : ""}${st.windows ? sw("lockPicture", "Match the Windows lock picture", "Updates it whenever you change your screen. Windows draws its own clock there.") : ""}
    ${sw("lockAfter", "Ask for my Windows PIN after the swipe", `When it appears because the laptop is idle${st.shortcut ? ` or you press ${st.shortcut.replace("Control", "Ctrl").replaceAll("+", " + ")}` : ""}. Windows locks as it closes.`)}${st.shortcut ? `<div class="line"><label>Show it now<small>Works anywhere in Windows.</small></label><b>${st.shortcut.replace("Control", "Ctrl").replaceAll("+", " + ")}</b></div>` : ""}${sw("h24", "24-hour clock")}
    <div class="line"><label for="s-movement">Depth movement</label><input type="range" id="s-movement" min="0" max="100" value="${s.movement}"></div>${sw("calmOnBattery", "Hold still on battery", "Stops desktop movement when unplugged.")}${sw("startWithWindows", "Start with Windows")}
    ${st.windows ? `<div class="line"><label>Set the lock picture now<small>Checks that Windows is really using it.</small></label><button id="s-match" ${s.current ? "" : "disabled"}>Match</button></div>` : ""}${st.painter?.disk > 0 ? `<div class="line"><label>Picture models<small>${st.painter.disk} GB on this laptop. You can download it again later.</small></label><button id="s-model">Delete</button></div>` : ""}${sw("updates", "Tell me about new versions", "Asks GitHub once a day for the latest version number. Nothing about you is sent.")}<div class="line"><label>FrameNiro ${st.version} by Niro Labs<small id="s-fresh" role="status">${st.update ? `Version ${st.update} is out.` : ""}</small></label><button id="s-look">${st.update ? "Get it" : "Check now"}</button></div><div class="line"><label>Not showing up as you expected?<small>Checks this laptop's setup and finds what's missing.</small></label><button id="s-trouble">Troubleshoot</button></div><div class="acts"><button class="main" id="s-done">Done</button></div>`;
  if (info) $("s-replace").onchange = async (e) => { d.close(); if (e.target.checked) return swap(info); const ok = await niro.replace(false); toast(ok ? "Windows' own lock screen is back. If it doesn't appear, restart once." : "Nothing was changed, because Windows didn't get permission."); };
  if ($("s-lockKey")) $("s-lockKey").onchange = async (e) => { const on = e.target.checked; d.close(); toast("Waiting for Windows…"); const ok = await niro.lockKey(on); st = await niro.state(); toast(!on ? "Windows answers Win + L again." : ok ? "Done. Press your lock key or Win + L to try it." : "Nothing was changed, because Windows didn't get permission."); };
  d.querySelectorAll(".sw:not(#s-replace):not(#s-lockKey)").forEach((i) => (i.onchange = async () => { st.settings = await niro.settings({ [i.id.slice(2)]: i.checked }); if (i.id === "s-lockPicture" && i.checked) { d.close(); match(items.find((x) => x.id === st.settings.current)); } })); $("s-idleMinutes").onchange = async (e) => { st.settings = await niro.settings({ idleMinutes: +e.target.value }); }; $("s-movement").onchange = async (e) => { st.settings = await niro.settings({ movement: +e.target.value }); };
  if ($("s-model")) $("s-model").onclick = async () => { await niro.painterRemove(); d.close(); toast("The picture models are gone from this laptop. Wallpapers you made with it stay."); };
  $("s-trouble").onclick = () => { d.close(); diagnose(); }; $("s-look").onclick = async () => { if (st.update) return update(); const say = $("s-fresh"), b = $("s-look"); b.disabled = true; say.textContent = "Checking…"; const r = await niro.updateLook(); st = await niro.state(); fresh(); b.disabled = false; say.textContent = r.problem ? "Couldn't reach GitHub. Check your internet, then try again." : r.version ? `Version ${r.version} is out.` : "You have the latest version."; if (r.version) b.textContent = "Get it"; };
  if ($("s-match")) $("s-match").onclick = () => { d.close(); match(items.find((i) => i.id === st.settings.current)); }; $("s-done").onclick = () => d.close(); d.onclose = () => body.dataset.view === "home" && home(); d.showModal();
}

/* ---------- learning the app ---------- */
const lang = () => pickLang(st.settings.lang, st.system), setLang = (l) => { st.settings.lang = l; niro.settings({ lang: l }); };
const teach = (first) => tour(() => ({ view: body.dataset.view, ed }), { photo: pick, check: () => diagnose(), lang: (l) => { setLang(l); teach(first); }, end: (finished) => { if (!st.settings.taught) { st.settings.taught = true; niro.settings({ taught: true }); } if (!finished) toast(WORDS[lang()].tour[first ? "later" : "stopped"]); } }, lang(), first === true);
/** A newer version waits behind a button at the top. */
const fresh = () => { const b = $("openUpdate"); b.hidden = !st.update; if (st.update) b.textContent = WORDS[lang()].update.button; };
function update() {
  if (!st.update) return; const d = $("update"), T = WORDS[lang()].update; d.lang = lang(); document.querySelectorAll("dialog[open]").forEach((x) => x !== d && x.id !== "keepit" && x.close());
  d.innerHTML = `<h2 id="uh">${T.note(st.update)}</h2><p>${T.have(st.version)}</p><ol>${T.steps.map((s) => `<li>${rich(s)}</li>`).join("")}</ol><div class="acts"><button id="u-news">${T.news}</button><button id="u-later">${T.later}</button><button class="main" id="u-get">${T.get}</button></div>`;
  $("u-news").onclick = () => niro.updateGet("news"); $("u-later").onclick = () => d.close(); $("u-get").onclick = async () => { if (await niro.updateGet("file")) { d.close(); toast(T.gone); } }; if (!d.open) d.showModal(); $("u-get").focus();
}
/** From inside the editor, Help only offers what can't lose unsaved work. */
function help() {
  const tab = (name) => async () => { if (!ed) await reopen(); ed.tab = name; ed.stylist = ed.undo = ed.pick = null; ed.screen.set({ pick: null }); tools(); tip(); }, free = ["home", "living"].includes(body.dataset.view);
  openHelp({ lang: lang(), setLang, report: (text) => report(text), go: { tour: teach, settings, trouble: diagnose, ...(free ? { photo: pick, living: openLiving } : {}), ...(ed ? (ed.brush ? {} : { edit: tab("design"), widgets: tab("widgets"), stylist: tab("stylist") }) : body.dataset.view === "home" ? { edit: reopen, widgets: () => $("widgets").click(), stylist: tab("stylist") } : {}) } });
}
const report = (text) => openReport({ niro, lang: lang(), setLang, text });
/** The live setup check, and answers to problems. */
function diagnose(asked = "") {
  const on = (patch) => async () => { st.settings = await niro.settings(patch); return "stay"; }, free = ["home", "living"].includes(body.dataset.view);
  openTrouble({ niro, report, lang: lang(), setLang, asked, go: {
    settings, idle: on({ idle: true }), welcome: on({ welcome: true }), desktop: on({ desktop: true }), start: async () => { st.settings = await niro.startOn(); return "stay"; },
    sooner: async () => { const f = await niro.checkup(); return on({ idleMinutes: sooner(f.screenOff, MINUTES) })(); },
    lockKey: async () => { const info = await niro.replaceInfo(); if (!info.on) return replaceNow(info); await niro.lockKey(true); st = await niro.state(); return "stay"; }, replace: async () => replaceNow(await niro.replaceInfo()),
    ...(free ? { use: () => home(st.settings.current), photo: pick, living: openLiving, again: () => niro.again() } : {}), ...(body.dataset.view === "home" ? { edit: reopen, widgets: () => $("widgets").click() } : {}) } });
}
/** Shows what replacing the lock screen means, and waits for the answer. */
const replaceNow = (info) => (info.on ? "stay" : new Promise((done) => { $("swap").addEventListener("close", () => done("stay"), { once: true }); swap(info); }));

/* ---------- wiring ---------- */
$("use").onclick = () => use(items[at].id); $("add").onclick = pick; $("full").onclick = () => niro.idleNow(); $("openSettings").onclick = settings; $("openHelp").onclick = help; $("openUpdate").onclick = update; niro.onShowUpdate(async () => { if (body.dataset.ready && (await niro.updateWanted())) { st = await niro.state(); fresh(); update(); } });
const reopen = () => openEditor({ scene: items[at], saved: items[at].kind !== "ridgeline" });
$("edit").onclick = reopen; $("widgets").onclick = async () => { await reopen(); ed.tab = "widgets"; tools(); tip(); await Promise.race([ed.screen.ready, new Promise((r) => setTimeout(r, 2500))]); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); /* the previews sit on this picture */ if (ed?.tab === "widgets" && !widgetsOf(ed.look).some((w) => !["week", "battery"].includes(w.kind))) $("addw").click(); };
$("remove").onclick = async () => { const it = items[at], b = $("remove"); if (b.dataset.sure !== it.id) { b.dataset.sure = it.id; b.lastChild.textContent = "Delete for good?"; b.setAttribute("aria-label", `Delete ${it.name} for good`); setTimeout(() => b.dataset.sure === it.id && unsure(), 4000); return; } unsure(); await niro.remove(it.id); home(); };
$("refit").onclick = fitting;
$("back").onclick = () => { if (["fit", "result"].includes(body.dataset.view)) { flow?.abort(); return home(); } if (body.dataset.view === "editor" && ed && !ed.saved && ed.scene.kind === "world") { ed.screen.destroy(); ed = null; return openLiving(); } if (body.dataset.view === "editor" && ed && !ed.saved && ed.scene.kind === "photo") { ed.screen.destroy(); const L = ed.recut; ed = null; if (work.ready) return openLiving(); if (L) { work.designs = plan(work.r); } return showChoices(); } if (body.dataset.view === "editor" && ed && (ed.recut || JSON.stringify([ed.look, ed.name]) !== ed.was)) { const d = $("keepit"); $("kno").onclick = () => { d.close(); drop(); }; $("kyes").onclick = () => { d.close(); save(false); }; return d.showModal(); } drop(); };
const drop = () => { ed?.screen.destroy(); ed = null; home(); };
$("rail").addEventListener("keydown", (e) => { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); }); let wheelT = 0; for (const id of ["rail", "hero"]) $(id).addEventListener("wheel", (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) < 12 || Date.now() - wheelT < 320) return; wheelT = Date.now(); go(at + Math.sign(d)); });
let depth = 0; const files = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
addEventListener("dragenter", (e) => { if (files(e)) { depth++; body.classList.add("dragover"); } }); addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; body.classList.remove("dragover"); } }); addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => { e.preventDefault(); depth = 0; body.classList.remove("dragover"); const f = e.dataTransfer.files[0]; if (f && !ed?.brush) { ed?.screen.destroy(); ed = null; begin(f, f.name); } });
niro.onFeed((d) => { if (!st) return; const was = st.feeds?.notes?.ok; st.feeds = d; ed?.screen.setData(d); hero?.setData(d); if (ed?.pick && was !== d.notes?.ok) tools(); }); niro.onState(async () => { st = await niro.state(); fresh(); ed?.screen.setData(st.board); hero?.setData(st.board); if (body.dataset.view === "home" && !$("settings").open) go(at); });

(async () => { await Promise.all([loadFonts(), document.fonts.load("500 40px Instrument")]); const d = await niro.display(); ratio = Math.max(1.3, Math.min(2.4, d.w / d.h)); document.documentElement.style.setProperty("--ratio", ratio); st = await niro.state(); await home(st.settings.current || "ridgeline"); body.dataset.ready = "1"; if (st.settings.current && !st.settings.asked) where(); else if (!st.settings.taught && !st.settings.current && !st.scenes.length) teach(true); fresh(); if (await niro.updateWanted()) update(); window.begin = begin; })();
