// The widget gallery: every kind drawn as it will look, on the photo it will sit on, in each size.
import { KINDS, sizeOf, span } from "/src/engine/layout.js";
import { preview, live } from "/src/engine/widgets.js";

const make = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
const ABOUT = { music: "What Spotify or any player is playing, with controls", claude: "What Claude Code is doing on this laptop right now", photos: "Your chosen photos, taking turns", tasks: "Your list, ticked with a click", notes: "Waiting notifications, grouped by app", contacts: "One click to WhatsApp, a call or an email", apps: "Open your favourite apps", focus: "A timer that tells you when to stop", countdown: "Days left until an exam, trip or birthday", note: "A few words to keep in sight", clock: "Another city, round or digital", month: "This month at a glance", week: "This week, with today marked", battery: "Charge left", system: "Processor, memory and disk", boost: "Frees memory from idle apps, by itself or at a tap" };
const WORDS = { music: "spotify song youtube audio", claude: "ai code agent", photos: "gallery pictures", tasks: "todo reminders", notes: "messages alerts", contacts: "people whatsapp phone", apps: "shortcuts launcher", focus: "pomodoro study timer", countdown: "exam event date", note: "sticky memo", clock: "time world city", month: "calendar", week: "calendar date", battery: "power charge", system: "cpu ram storage", boost: "ram cpu speed clean faster performance" };
const ORDER = Object.keys(ABOUT);

/** Example content, so a preview is never empty. It is replaced by the person's own as soon as a widget is added. */
function example(real, now) {
  const icon = (c) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" rx="2.6" fill="${c}"/></svg>`), id = (n) => `x${n}`;
  return { now, h24: real.h24, battery: { level: .82, charging: false, dischargingTime: 15600 },
    media: { ok: true, song: { title: "Evening on the river", artist: "The Paper Boats", playing: true, position: 71, length: 214, at: +now } }, notes: { ok: true, items: [{ app: "Messages", at: now - 3e5 }, { app: "Messages", at: now - 4e5 }, { app: "Calendar", at: now - 5e6 }, { app: "Mail", at: now - 6e6 }, { app: "Classroom", at: now - 9e6 }] },
    tasks: ["Finish the lab report", "Print question papers", "Call home"].map((text, i) => ({ id: id(i), text, done: i === 2 })), contacts: ["Ayesha", "Nabil", "Ma", "Farhan"].map((name, i) => ({ id: id(i), name })), apps: [["Browser", "#5b8def"], ["Editor", "#7c5bd6"], ["Music", "#3fae7a"], ["Files", "#e8a33d"]].map(([name, c], i) => ({ id: id(i), name, icon: icon(c) })),
    claude: { ok: true, sessions: [{ project: "my-website", state: "working", step: "Editing index.html", at: +now }, { project: "lab-report", state: "done", step: "Finished", at: now - 6e5 }] }, system: { cpu: 23, memory: 61, disk: 48 }, boost: { cpu: 23, memory: 61, free: 6.6e9, top: { name: "Chrome", bytes: 3.4e9 }, busy: false, freed: null }, focus: null };
}
const SAMPLE = (now) => ({ countdown: { title: "Term final", date: new Date(+now + 24 * 864e5).toLocaleDateString("en-CA") }, note: { text: "Small steps still get you there." }, clock: { zone: "Asia/Tokyo" }, photos: { photos: ["x"] } });

/** Opens the gallery. Calls onAdd(kind, size) when one is chosen. */
export function openGallery({ backdrop, tint, h24, onAdd }) {
  const now = new Date(), data = example({ h24 }, now), own = SAMPLE(now), d = make(`<dialog class="gallery" aria-labelledby="gt"><header><h2 id="gt">Add a widget</h2><input type="text" class="in1" placeholder="Search widgets" aria-label="Search widgets"><button id="gx" aria-label="Close">Close</button></header><div class="shelf"></div><p class="nothing" hidden>No widget matches that.</p></dialog>`), shelf = d.querySelector(".shelf");
  for (const kind of ORDER) {
    const K = KINDS[kind], names = K.sizes.length === 3 ? ["S", "M", "L"] : ["S", "L"], card = make(`<article data-kind="${kind}"><button class="show rl" data-add="${kind}" aria-label="Add ${K.label}"><span class="back"></span><section class="glass w-${kind}"><div class="in"></div></section></button><div class="about"><div><b>${K.label}</b><span>${ABOUT[kind]}</span></div>${K.sizes.length > 1 ? `<div class="sizes" role="radiogroup" aria-label="Size">${names.map((n, i) => `<button role="radio" aria-checked="${!i}" aria-label="${{ S: "Small", M: "Medium", L: "Large" }[n]}">${n}</button>`).join("")}</div>` : ""}</div></article>`);
    let size = 0; const glass = card.querySelector(".glass"), draw = () => { const w = { id: kind, kind, size, ...own[kind] }, [c, r] = sizeOf(w), u = Math.min(290 / span(c), 168 / span(r), 6.4); card.style.setProperty("--u", u + "px"); glass.style.cssText = `width:${span(c) * u}px;height:${span(r) * u}px;backdrop-filter:blur(${u * .9}px) saturate(1.45) brightness(.76)`; glass.firstChild.innerHTML = preview(w, data); live(glass, data, +now); glass.querySelectorAll(".prog>i").forEach((i) => (i.style.transform = "scaleX(.33)")); if (kind === "photos") glass.querySelector(".pic").style.background = `${tint} url(/assets/ready/balloon0/photo.jpg) center/cover`; /* a photo unlike the wallpaper, so the preview shows what the widget does */ };
    card.querySelector(".back").style.background = backdrop || tint; card.querySelectorAll(".sizes button").forEach((b, i) => (b.onclick = () => { size = i; card.querySelectorAll(".sizes button").forEach((x, k) => x.setAttribute("aria-checked", k === i)); draw(); }));
    // the preview holds buttons of its own; only the whole card adds
    glass.inert = true; card.querySelector(".show").onclick = () => { d.close(); onAdd(kind, size); }; draw(); shelf.append(card);
  }
  d.querySelector("input").oninput = (e) => { const q = e.target.value.trim().toLowerCase(); let any = false; for (const a of shelf.children) { const k = a.dataset.kind; a.hidden = !!q && !`${KINDS[k].label} ${ABOUT[k]} ${WORDS[k]}`.toLowerCase().includes(q); any ||= !a.hidden; } d.querySelector(".nothing").hidden = any; };
  d.querySelector("#gx").onclick = () => d.close(); d.onclick = (e) => { if (e.target === d) d.close(); }; d.onclose = () => d.remove(); document.body.append(d); d.showModal(); d.querySelector("input").focus();
}
