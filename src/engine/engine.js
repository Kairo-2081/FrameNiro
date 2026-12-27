import { FACES, STACK_GAP, DATE } from "./faces.js";
import { photoRect, cutRect, lifted, OVERSCAN } from "./geometry.js";
import { tones } from "./colour.js";
import { Widgets } from "./widgets.js";
import { boxOf, widgetsOf } from "./layout.js";
import { World, snapshot } from "./world.js";

const NS = "http://www.w3.org/2000/svg", calm = matchMedia("(prefers-reduced-motion:reduce)");
const probe = document.createElement("canvas").getContext("2d"), capCache = {};
export const loadFonts = () => Promise.all(Object.values(FACES).map((f) => document.fonts.load(`${f.weight} 80px ${f.font}`, "0123456789:")).concat(document.fonts.load("600 20px Figtree")));
export function faceMetrics(name) {
  if (capCache[name]) return capCache[name];
  const f = FACES[name]; probe.font = `${f.weight} 200px ${f.font}`;
  const cap = probe.measureText("0").actualBoundingBoxAscent / 200, w = (t) => (probe.measureText(t).width / 200) * (1 + f.track);
  return (capCache[name] = { cap, line: w("20:08") / cap, stack: w("20") / cap });
}
let uid = 0;
const SAMPLE = { level: .82, charging: false, dischargingTime: 15600 };
const LIGHT = { dawn: ["#fffaf4", "#ffe3cf", .74], day: ["#ffffff", "#e3f1ff", .68], dusk: ["#fff4f0", "#ffc9c2", .74], night: ["#eef4ff", "#a9bfe6", 1.05] };
export const lightAt = (d) => { const h = d.getHours() + d.getMinutes() / 60; return h < 5 || h >= 18.5 ? "night" : h < 8 ? "dawn" : h < 16 ? "day" : "dusk"; };

const REST = 180000; // how long a full-screen design keeps moving with nobody there
export class Screen {
  /** @param opts {still, live, run, calm, small, grab, now, h24, movement, floor} — `still` draws once with no motion, for cards and pictures */
  constructor(host, scene, opts = {}) {
    this.o = { movement: 60, ...opts }; this.id = ++uid; this.mx = this.my = this.tx = this.ty = this.up = this.upTo = 0;
    const el = (this.el = document.createElement("div")); el.className = "rl" + (opts.still ? " still" : "");
    el.innerHTML = `<div class="fill"></div><div class="layer bg"></div><div class="layer stars"></div><div class="shade"></div>
      <svg class="clock" aria-hidden="true"><defs><linearGradient id="f${this.id}" x1="0" x2="0" gradientUnits="userSpaceOnUse"><stop offset="0"/><stop offset="1"/></linearGradient>
      <linearGradient id="e${this.id}" x1="0" x2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient></defs>
      <text class="date"></text><g class="digits"></g></svg><div class="layer cut"></div><div class="layer front"></div>
      <div class="panels"><div class="widgets"></div><div class="grab" ${opts.grab ? "" : "hidden"}></div></div>`;
    this.$ = (s) => el.querySelector(s); host.append(el); this.data = opts.data || {}; this.widgets = new Widgets(this.$(".widgets"), this); this.batt = opts.still && opts.battery !== false ? SAMPLE : null; this.setScene(scene);
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(el);
    if (!opts.still) { this.timer = setInterval(() => this.tick(), 1000); this.battery(); }
  }
  now() { return this.o.now ? new Date(this.o.now) : new Date(); }
  destroy() { clearInterval(this.timer); this.ro.disconnect(); this.world?.destroy(); clearTimeout(this.restT); cancelAnimationFrame(this.raf); this.el.remove(); this.dead = true; }

  setScene(scene) { this.scene = scene; this.meta = scene.meta; this.look = structuredClone(scene.look); this.src = this.drawn = null; this.light = null; this.ready = this.images(); this.layout(); return this.ready; }
  setLook(patch) { Object.assign(this.look, patch); this.ready = this.images(); this.layout(); }
  set(opts) { Object.assign(this.o, opts); this.pace(); this.layout(); this.paint(true); }

  images() {
    const s = this.scene, b = s.base, url = (f) => (s.urls ? s.urls[f] : `${b}/${f}`), q = this.o.small ? "-s" : "", cut = s.meta.cut;
    if (s.kind === "world") { this.$(".cut").replaceChildren(); this.$(".stars").replaceChildren(); return new Promise((done) => { this.shownOnce?.(); this.shownOnce = done; }); } // drawn in scenery(), once the size is known
    if (this.world) { this.world.destroy(); this.world = null; }
    if (s.kind === "ridgeline") {
      const l = this.look.light && this.look.light !== "auto" ? this.look.light : lightAt(this.now());
      if (l === this.light) return this.ready; this.light = l;
      return Promise.all([this.put(".bg", `${b}/${l}-sky.webp`), this.put(".cut", `${b}/${l}-hero.webp`), this.put(".front", `${b}/${l}-front.webp`)]).then(() => this.layout());
    }
    const soft = this.look.backdrop === "blur", bg = this.look.backdrop === "colour" ? null : cut && !soft ? url(`bg${q}.jpg`) : soft ? url(`${cut ? "bg" : "photo"}-s.jpg`) : url(`photo${q}.jpg`);
    const key = [bg, cut && url(`cut${q}.webp`), s.rev].join(); if (key === this.src) return this.ready; this.src = key; const v = s.rev && !s.urls ? `?${s.rev}` : "";
    return Promise.all([this.put(".bg", bg && bg + v), this.put(".front", null), this.put(".cut", cut ? url(`cut${q}.webp`) + v : null)]);
  }
  async put(sel, src) {
    const layer = this.$(sel), old = [...layer.children]; if (!src) return layer.replaceChildren();
    if (old.at(-1)?.getAttribute("src") === src) return;
    const img = new Image(); img.draggable = false; img.src = src; await img.decode().catch(() => {}); if (this.dead) return;
    layer.append(img); img.getBoundingClientRect(); img.classList.add("on");
    if (this.o.still) return old.forEach((o) => o.remove());
    // the old picture stays underneath until the new one is opaque, so nothing shows through mid-fade
    setTimeout(() => { old.forEach((o) => o.classList.remove("on")); setTimeout(() => old.forEach((o) => o.remove()), 1700); }, sel === ".bg" ? 1600 : 250);
  }

  layout() {
    const W = this.el.clientWidth, H = this.el.clientHeight; if (!W || !H) return; this.W = W; this.H = H; const L = this.look, m = this.meta;
    this.el.style.setProperty("--u", Math.min(H, W * .62) / 100 + "px"); this.el.style.setProperty("--floor", (this.o.floor || 0) + "px");
    const box = (sel, r) => { const s = this.$(sel).style; s.left = r.x + "px"; s.top = r.y + "px"; s.width = r.w + "px"; s.height = r.h + "px"; };
    const world = this.scene.kind === "world", o = OVERSCAN, p = world ? { x: (W * (1 - o)) / 2, y: (H * (1 - o)) / 2, w: W * o, h: H * o } : photoRect(W, H, m.w, m.h, L.photo); this.photo = p; box(".bg", p); box(".cut", this.cut = m.cut || this.scene.kind === "ridgeline" ? cutRect(W, H, m, L) : p); box(".front", p);
    const t = this.scene.tones || tones(this.scene.palette || ["#6b5fa8"]), bg = this.$(".bg").style;
    bg.filter = L.backdrop === "mono" ? "grayscale(1) contrast(1.05) brightness(.62)" : L.backdrop === "blur" ? `blur(${H * .035}px) brightness(.62) saturate(1.15)` : "";
    this.$(".fill").style.background = L.backdrop === "colour" ? `radial-gradient(90% 95% at 50% 62%, ${t.tint}, ${t.mid} 52%, ${t.deep} 118%)` : world ? `linear-gradient(${L.world.colours.slice(0, 3).join()})` : "#17142b";
    this.el.style.setProperty("--shade", L.backdrop === "photo" ? (L.shade ?? 0) : 0);
    this.$(".cut").hidden = this.scene.kind !== "ridgeline" && !m.cut; this.$(".cut").style.filter = lifted(L) ? `drop-shadow(0 0 ${H * .03}px rgba(8,6,24,.35))` : "";
    this.$(".clock").style.zIndex = L.behind === false ? 4 : 2; this.$(".cut").style.zIndex = 3; this.$(".front").style.zIndex = world ? 3 : 5; if (world) this.scenery();
    this.stars(); this.paint(true); this.move(); this.widgets.update();
  }
  /** A living scene: moving where it's used, one shared still picture on cards. */
  scenery() {
    const live = !this.o.still || this.o.live, k = Math.min(1, (live ? 1600 : this.o.small ? 720 : 1400) / (this.W * devicePixelRatio * OVERSCAN)) * devicePixelRatio, w = this.photo.w * k, h = this.photo.h * k, key = JSON.stringify([this.look.world, Math.round(w), Math.round(h), live]); if (key === this.drawn) return this.pace(); this.drawn = key;
    if (!live) { if (this.world) { this.world.destroy(); this.world = null; } snapshot(this.look.world, w, h, this.W / this.H, OVERSCAN).then(([a, b]) => { if (this.dead || this.drawn !== key) return; this.$(".bg").replaceChildren(a); this.$(".front").replaceChildren(b); this.shownOnce?.(); }); return; }
    if (!this.world) { const w = (this.world = new World(this.look.world)); w.ready.catch((e) => console.error(e)).then(() => { if (this.world !== w || this.dead) return; this.$(".bg").replaceChildren(w.parts[0].canvas); this.$(".front").replaceChildren(w.parts[1].canvas); this.shownOnce?.(); this.pace(); }); } else this.world.set(this.look.world).catch((e) => console.error(e)); const e = Math.min(this.world.eased || 1, this.world.soft ? 900 / w : 1); this.world.resize(w * e, h * e, this.W / this.H, OVERSCAN); this.pace();
  }
  /** Moves only while someone can see it. A full-screen one settles after three minutes without a touch, and on battery the desktop holds still if asked to. */
  pace() {
    const unplugged = this.batt && !this.batt.charging, seen = !this.asleep && this.o.run !== false, on = seen && !calm.matches && !(this.o.calm && unplugged) && !(this.rested && (unplugged || this.o.grab)); this.el.classList.toggle("rest", !this.o.still && !on); this.world?.run(on);
    if (!seen) { clearTimeout(this.restT); this.restT = 0; this.rested = false; } else if (on && (unplugged || this.o.grab) && !this.restT && !this.o.still) this.restT = setTimeout(() => { this.rested = true; this.restT = 0; this.pace(); }, REST);
  }
  /** Lets one card on show move. */
  live(on) { if (this.scene.kind !== "world" || !!this.o.live === on) return; this.o.live = on; this.layout(); }
  stars() {
    const s = this.$(".stars"); if (this.scene.kind !== "ridgeline" || this.light !== "night") return s.replaceChildren();
    const p = this.photo; Object.assign(s.style, { left: p.x + "px", top: p.y + "px", width: p.w + "px", height: p.h + "px" }); if (s.firstChild?.width === Math.round(p.w)) return;
    const c = document.createElement("canvas"); c.width = Math.round(p.w); c.height = Math.round(p.h); const g = c.getContext("2d"); let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 690; i++) { const x = r() * c.width, y = r() ** 1.25 * c.height * .66, b = r() ** (i % 10 ? 5 : 1.5); g.globalAlpha = (.25 + .75 * b) * (1 - y / (c.height * .72)); g.fillStyle = r() < .25 ? "#ffe6cc" : "#dfe9ff"; g.beginPath(); g.arc(x, y, ((i % 10 ? .35 : .6) + b * 1.1) * c.height / 1100, 0, 7); g.fill(); }
    s.replaceChildren(c);
  }

  text() { const d = this.now(); let h = d.getHours(); const two = (v) => String(v).padStart(2, "0"); if (!this.o.h24) h = h % 12 || 12;
    return this.look.layout === "stack" ? [two(h), two(d.getMinutes())] : [(this.o.h24 ? two(h) : h) + ":" + two(d.getMinutes())]; }
  /** The clock's box on screen, used for dragging. */
  clockBox() { const L = this.look, f = faceMetrics(L.face), stack = L.layout === "stack", h = this.digitHeight(); const w = h * (stack ? f.stack : f.line), H = stack ? h * (2 + STACK_GAP) : h; return { x: this.W * L.x - w / 2, y: this.H * L.y - H / 2, w, h: H }; }
  digitHeight() { const L = this.look, f = faceMetrics(L.face); return Math.min(this.H * L.size, (this.W * .94) / (L.layout === "stack" ? f.stack : f.line)); }
  paint(force) {
    if (!this.H) return; const t = this.text(), d = this.now(), key = t.join() + d.toDateString(); if (!force && key === this.shown) return; const tick = !force && this.shown && !this.o.still; this.shown = key;
    const L = this.look, F = FACES[L.face], h = this.digitHeight(), size = h / faceMetrics(L.face).cap, b = this.clockBox(), cx = this.W * L.x;
    const T = this.light && !L.ownColour ? LIGHT[this.light] : [L.colour, L.colour2 || L.colour]; if (this.light) this.el.style.setProperty("--dim", LIGHT[this.light][2]);
    const make = (s, y) => { const e = document.createElementNS(NS, "text"); e.textContent = s; e.setAttribute("x", cx); e.setAttribute("y", y); e.style.cssText = `font-family:${F.font};font-weight:${F.weight};font-size:${size}px;letter-spacing:${F.track}em;fill:url(#f${this.id});` + (F.glass ? `stroke:url(#e${this.id});stroke-width:${Math.max(.6, this.H * .0019)}px;` : ""); return e; };
    const g = document.createElementNS(NS, "g"); t.forEach((s, i) => g.append(make(s, b.y + h + i * h * (1 + STACK_GAP))));
    for (const p of ["f", "e"]) { const q = this.$(`#${p}${this.id}`); q.setAttribute("y1", b.y); q.setAttribute("y2", b.y + b.h); }
    const [a, z] = this.$(`#f${this.id}`).children; a.setAttribute("stop-color", T[0]); z.setAttribute("stop-color", T[1]); a.setAttribute("stop-opacity", F.glass ? .62 : .97); z.setAttribute("stop-opacity", F.glass ? .28 : .88);
    const D = this.$(".digits"), old = [...D.children];
    if (tick && !calm.matches) { g.style.cssText = "opacity:0;transition:opacity .9s ease"; D.append(g); g.getBoundingClientRect(); g.style.opacity = 1; old.forEach((o) => { o.style.transition = "opacity .9s ease"; o.style.opacity = 0; setTimeout(() => o.remove(), 950); }); } else D.replaceChildren(g);
    const dt = this.$(".date"), ds = Math.min(this.H * DATE.size, this.W * .045); dt.style.display = L.date === false ? "none" : ""; dt.textContent = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    dt.setAttribute("x", cx); dt.setAttribute("y", Math.max(ds * 1.3, b.y - ds * DATE.gap)); dt.style.fontSize = ds + "px"; dt.style.fill = T[0];
  }
  tick() { if (this.asleep) return; this.paint(); this.widgets.tick(); if (this.scene.kind === "ridgeline" && !(this.look.light && this.look.light !== "auto") && lightAt(this.now()) !== this.light) { this.ready = this.images(); this.paint(true); } }
  sleep(on) { this.asleep = on; this.pace(); if (!on) this.tick(); }

  async battery() { try { const b = await navigator.getBattery(); const f = () => { this.batt = { level: b.level, charging: b.charging, dischargingTime: b.dischargingTime }; this.widgets.update(); this.pace(); }; ["levelchange", "chargingchange", "dischargingtimechange"].forEach((e) => b.addEventListener(e, f)); f(); } catch { /* no battery: the panel stays hidden */ } }
  /** Fresh tasks, people, music or notifications. */
  setData(d) { Object.assign(this.data, d); this.widgets.update(); }
  widgetAt(x, y) { return [...widgetsOf(this.look)].reverse().find((w) => { const b = boxOf(w, this.W, this.H, this.o.floor || 0); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }); }

  /** Pointer position from -1 to 1 on each axis. Frames run only while something is moving. */
  point(x, y) { if (this.rested && this.o.grab) { this.rested = false; this.pace(); } this.tx = Math.max(-1, Math.min(1, x)); this.ty = Math.max(-1, Math.min(1, y)); this.wake(); }
  /** 0 is resting, 1 is swiped away. */
  lift(v, instant) { this.upTo = v; if (instant) this.up = v; this.wake(); }
  wake() { if (!this.raf && !this.dead) this.raf = requestAnimationFrame(() => this.frame()); }
  frame() { this.raf = 0; const k = calm.matches ? 1 : .075, q = calm.matches ? 1 : .14; this.mx += (this.tx - this.mx) * k; this.my += (this.ty - this.my) * k; this.up += (this.upTo - this.up) * q; this.move();
    if (Math.abs(this.tx - this.mx) + Math.abs(this.ty - this.my) > .0008 || Math.abs(this.upTo - this.up) > .0008) this.wake(); else if (this.up > .99) this.onlifted?.(); }
  move() { const p = calm.matches ? 0 : (this.o.movement / 100) * this.H * .019, l = this.up, put = (s, d, n) => { this.$(s).style.transform = `translate3d(${-this.mx * p * d}px,${-this.my * p * d * .6}px,0) scale(${1 + l * n})`; };
    put(".bg", .18, .01); put(".stars", .18, .01); put(".cut", this.scene.kind === "ridgeline" ? .5 : .62, .035); put(".front", 1, .07);
    const c = this.$(".clock").style, u = this.$(".panels").style; c.transform = `translate3d(${-this.mx * p * .3}px,${-this.my * p * .18 - l * this.H * .32}px,0)`; c.opacity = Math.max(0, 1 - l * 1.25); u.transform = `translate3d(0,${-l * this.H * .5}px,0)`; u.opacity = Math.max(0, 1 - l * 1.7); this.el.style.setProperty("--tilt", `${(this.mx * 40).toFixed(1)}deg`); }
}
