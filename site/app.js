// FrameNiro site: the live clock in the hero, the tour chapters, the before/after slider,
// the ready wallpapers, and release details (saved as JSON by the Website workflow).
const REPO = "Kairo-2081/FrameNiro";

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") n.textContent = v;
    else n.setAttribute(k, v);
  }
  for (const k of kids) if (k) n.append(k);
  return n;
}
async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " " + r.status);
  return r.json();
}

// The hero clock shows the visitor's own time, the way FrameNiro does
(function clock() {
  const t = document.getElementById("time"), d = document.getElementById("date");
  if (!t) return;
  const tick = () => {
    const now = new Date();
    let h = now.getHours() % 12 || 12;
    t.textContent = `${h}:${String(now.getMinutes()).padStart(2, "0")}`;
    d.textContent = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  };
  tick();
  setTimeout(() => { tick(); setInterval(tick, 60000); }, (60 - new Date().getSeconds()) * 1000);
})();

// The header turns solid once the hero is behind it
(function header() {
  const head = document.querySelector(".site-head.over"), hero = document.querySelector(".hero");
  if (!head || !hero) return;
  new IntersectionObserver(([e]) => head.classList.toggle("solid", !e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" }).observe(hero);
})();

// Tour: chapter buttons seek, the current one fills as it plays, and it plays only while on screen
(function tour() {
  const v = document.getElementById("tour"), box = document.getElementById("chapters");
  if (!v || !box) return;
  const btns = [...box.querySelectorAll("button")], starts = btns.map((b) => +b.dataset.t);
  btns.forEach((b, i) => b.addEventListener("click", () => { v.currentTime = starts[i] + 0.01; v.play().catch(() => {}); }));
  v.addEventListener("timeupdate", () => {
    const t = v.currentTime, dur = v.duration || 55;
    btns.forEach((b, i) => {
      const a = starts[i], z = starts[i + 1] ?? dur, on = t >= a && t < z;
      b.classList.toggle("on", on);
      b.querySelector("i").style.width = on ? `${((t - a) / (z - a)) * 100}%` : t >= z ? "100%" : "0";
    });
  });
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) { v.controls = true; return; }
  new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.4 }).observe(v);
})();

// Stylist before/after
(function compare() {
  const c = document.getElementById("compare");
  if (!c) return;
  const r = c.querySelector("input");
  r.addEventListener("input", () => c.style.setProperty("--pos", r.value + "%"));
})();

// Ready wallpapers: click one to see it as a FrameNiro screen, with the clock where the app puts it
const FACES = {
  tall: { font: "Sofia", weight: 760, track: -0.012, aspect: 2.62 },
  serif: { font: "Bodoni Moda", weight: 440, track: -0.02, aspect: 3.35 },
  glass: { font: "Outfit", weight: 560, track: -0.01, aspect: 3.45 },
  light: { font: "Figtree", weight: 300, track: -0.03, aspect: 3.45 },
};
(async function walls() {
  const box = document.getElementById("walls"), dlg = document.getElementById("wall-view");
  if (!box) return;
  let list;
  try { list = await getJSON("data/walls.json"); } catch { box.closest("section")?.remove(); return; }
  list.forEach((w, i) => {
    const b = el("button", { type: "button", class: "wall", "aria-label": `Preview ${w.name}` },
      el("img", { src: `walls/${w.id}.jpg`, alt: "", width: "300", height: "169", loading: "lazy" }),
      el("span", { class: "cap" }, w.name, el("span", { text: w.group })));
    b.addEventListener("click", () => open(i));
    box.append(b);
  });
  if (!dlg) return;
  const screen = dlg.querySelector(".screen"), bg = dlg.querySelector(".v-bg"), cut = dlg.querySelector(".v-cut");
  const clock = dlg.querySelector(".v-clock"), time = dlg.querySelector(".v-time"), date = dlg.querySelector(".v-date");
  const name = dlg.querySelector(".v-name"), credit = dlg.querySelector(".v-credit");
  let at = 0;

  function place() {
    const w = list[at], L = w.look, W = screen.clientWidth, H = screen.clientHeight, F = FACES[L.face] || FACES.tall;
    // the photo covers the screen, centred on the look's focus point, as in the app
    const s = Math.max(W / w.w, H / w.h), pw = w.w * s, ph = w.h * s;
    const fx = L.photo?.x ?? 0.5, fy = L.photo?.y ?? 0.5, x = (W - pw) * fx, y = (H - ph) * fy;
    for (const im of [bg, cut]) Object.assign(im.style, { width: pw + "px", height: ph + "px", left: x + "px", top: y + "px" });
    // digit height as a share of the screen, capped to fit its width
    const h = Math.min(H * L.size, (W * 0.94) / F.aspect);
    Object.assign(time.style, { fontFamily: `"${F.font}", serif`, fontWeight: F.weight, letterSpacing: F.track + "em", fontSize: h / 0.72 + "px",
      backgroundImage: `linear-gradient(180deg, ${L.colour}, ${L.colour2 || L.colour})` });
    Object.assign(date.style, { fontSize: Math.min(H * 0.031, W * 0.045) + "px", color: L.colour, display: L.date === false ? "none" : "" });
    Object.assign(clock.style, { left: W * L.x + "px", top: H * L.y + "px" });
    clock.style.zIndex = L.behind && w.cut ? 1 : 3;
  }
  function tick() {
    const d = new Date();
    time.textContent = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
    date.textContent = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  }
  function show(i) {
    at = (i + list.length) % list.length;
    const w = list[at];
    screen.classList.add("loading");
    bg.onload = () => { screen.classList.remove("loading"); place(); };
    bg.src = `walls/view/${w.id}.jpg`;
    cut.hidden = !w.cut;
    if (w.cut) cut.src = `walls/view/${w.id}-cut.webp`;
    name.textContent = w.name;
    credit.replaceChildren(`${w.group} · photo by ${w.by}, `, el("a", { href: w.page, text: "CC0" }));
    tick(); place();
  }
  function open(i) { show(i); dlg.showModal(); place(); }
  dlg.querySelector(".v-prev").addEventListener("click", () => show(at - 1));
  dlg.querySelector(".v-next").addEventListener("click", () => show(at + 1));
  dlg.querySelector(".v-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(at - 1); if (e.key === "ArrowRight") show(at + 1); });
  addEventListener("resize", () => dlg.open && place());
  document.fonts?.ready.then(() => dlg.open && place());
})();

// Release details: version, size and the installer's SHA-256 from data/release.json
(async function release() {
  let r;
  try { r = await getJSON("data/release.json"); } catch { return; }
  const mb = Math.round(r.size / 1048576);
  const meta = document.getElementById("release-meta");
  if (meta) meta.textContent = `Free for personal use · Windows 10 and 11 · version ${r.version} · ${mb} MB`;
  document.querySelectorAll("[data-release]").forEach((n) => {
    const k = n.dataset.release;
    if (k === "link") n.href = r.url;
    else if (k === "version") n.textContent = r.version;
    else if (k === "size") n.textContent = `${mb} MB`;
    else if (k === "file") n.textContent = r.file;
    else if (k === "sha") n.textContent = r.sha256 || "See the release notes";
    else if (k === "date") n.textContent = new Date(r.published).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  });
})();

// Copy buttons
document.querySelectorAll(".code").forEach((box) => {
  const btn = box.querySelector(".copy"), pre = box.querySelector("pre");
  if (!btn || !pre) return;
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(pre.innerText); btn.textContent = "Copied"; }
    catch { btn.textContent = "Select and copy"; }
    setTimeout(() => (btn.textContent = "Copy"), 1800);
  });
});

// Report a problem: sent to the reports service, which files it privately
document.getElementById("report-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, said = f.querySelector(".r-said"), btn = f.querySelector("button"), d = Object.fromEntries(new FormData(f));
  if (!d.text.trim()) { said.textContent = "Write a few words about the problem first."; f.text.focus(); return; }
  btn.disabled = true; said.textContent = "Sending…";
  try {
    const r = await fetch("https://niro-reports.netlify.app/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...d, product: "frameniro", from: "website" }) });
    if (!r.ok) throw r.status;
    const n = (await r.json()).number;
    f.reset(); said.textContent = n ? `Sent. Thank you. It's report number ${n}.` : "Sent. Thank you.";
  } catch (status) {
    said.textContent = status === 429 ? "That's a lot of reports in a row. Wait three minutes, then try again." : "Couldn't send it. Check your internet and try again in a while. What you wrote is still here.";
  }
  btn.disabled = false;
});
