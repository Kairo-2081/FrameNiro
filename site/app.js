// FrameNiro site: the live clock in the hero, the tour chapters, the before/after slider,
// the ready wallpapers, release details and contributors (saved as JSON by the Website workflow).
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

// Ready wallpapers
(async function walls() {
  const box = document.getElementById("walls");
  if (!box) return;
  try {
    const list = await getJSON("data/walls.json");
    for (const w of list)
      box.append(el("figure", {}, el("img", { src: `walls/${w.id}.jpg`, alt: "", width: "300", height: "169", loading: "lazy" }),
        el("figcaption", {}, w.name, el("span", { text: w.group }))));
  } catch { box.remove(); }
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

// Contributors and good first issues (Contribute page)
(async function people() {
  const box = document.getElementById("people");
  if (!box) return;
  try {
    const list = await getJSON("data/contributors.json");
    for (const p of list) {
      const lead = p.login === "Kairo-2081";
      const name = el("div", {}, el("a", { href: p.html_url, text: lead ? "Raian Rashid Mayel" : p.login }));
      if (lead) name.append(el("span", { class: "role", text: "Lead developer" }));
      box.append(el("div", { class: "person" }, el("img", { src: p.avatar_url + "&s=104", alt: "", width: "52", height: "52", loading: "lazy" }),
        el("div", {}, name, el("p", { text: `${p.contributions} ${p.contributions === 1 ? "commit" : "commits"}` }))));
    }
  } catch {
    box.append(el("p", { class: "muted" }, "See everyone who has helped on ", el("a", { href: `https://github.com/${REPO}/graphs/contributors`, text: "GitHub" }), "."));
  }
})();
(async function issues() {
  const box = document.getElementById("issues");
  if (!box) return;
  try {
    const list = await getJSON("data/issues.json");
    if (!list.length) throw 0;
    for (const i of list) box.append(el("li", {}, el("a", { href: i.html_url }, el("span", { class: "num", text: "#" + i.number }), el("span", { text: i.title }))));
  } catch {
    box.append(el("li", {}, el("a", { href: `https://github.com/${REPO}/issues` }, el("span", { text: "No open good first issues right now. Browse all issues, or open one with what you'd like to work on." }))));
  }
})();
