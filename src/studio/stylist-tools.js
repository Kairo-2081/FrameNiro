// The Stylist side of the editor: what's wrong with this screen, three better arrangements, and a box to ask for something else.
import { Screen, faceMetrics } from "/src/engine/engine.js";
import { FACES } from "/src/engine/faces.js";
import { KINDS, widgetsOf } from "/src/engine/layout.js";
import { ink } from "./compose.js";
import { tones } from "/src/engine/colour.js";
import { arrange, clockAt, critique, eyes, FOCUS, hear, rehome } from "./stylist.js";

const make = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
const metrics = () => Object.fromEntries(Object.keys(FACES).map((k) => [k, faceMetrics(k)]));
const liked = () => { try { return JSON.parse(localStorage.taste || "{}"); } catch { return {}; } }, like = (name) => { try { const t = liked(); for (const k in t) t[k] *= .8; t[name] = Math.min(4, (t[name] || 0) + 1); localStorage.taste = JSON.stringify(t); } catch { /* it just won't remember */ } };
const labels = (list) => { const n = [...new Set(list.map((w) => KINDS[w.kind].label))]; return n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n.at(-1)}` : n[0]; };

/** Measures the picture exactly as it sits on this screen, without the clock or widgets. */
export function look(screen, scene) {
  const { W, H } = screen, w = 160, h = Math.round((w * H) / W), at = (r) => [(r.x / W) * w, (r.y / H) * h, (r.w / W) * w, (r.h / H) * h], pics = (s) => { const l = screen.$(s); return l.hidden ? [] : [...l.querySelectorAll("img,canvas")].filter((i) => i.naturalWidth || i.width && i.tagName === "CANVAS"); }, sheet = () => new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  const g = sheet(), m = sheet(), L = screen.look; g.fillStyle = tones(scene.palette || ["#6b5fa8"]).mid; g.fillRect(0, 0, w, h); if (L.backdrop === "mono" || L.backdrop === "blur") g.filter = L.backdrop === "mono" ? "grayscale(1) brightness(.62)" : "blur(4px) brightness(.62)";
  for (const i of pics(".bg")) g.drawImage(i, ...at(screen.photo)); g.filter = "none"; for (const c of [g, m]) { for (const i of pics(".cut")) c.drawImage(i, ...at(screen.cut)); for (const i of pics(".front")) c.drawImage(i, ...at(screen.photo)); }
  const p = g.getImageData(0, 0, w, h).data, q = m.getImageData(0, 0, w, h).data, n = w * h, light = new Float32Array(n), busy = new Float32Array(n), mask = new Float32Array(n); for (let i = 0; i < n; i++) { light[i] = (p[i * 4] * .2126 + p[i * 4 + 1] * .7152 + p[i * 4 + 2] * .0722) / 255; mask[i] = q[i * 4 + 3] / 255; }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; busy[i] = Math.min(1, Math.hypot(light[i + 1] - light[i - 1], light[i + w] - light[i - w]) * 3); }
  return eyes({ w, h, light, busy, mask, precious: scene.kind === "photo" && !!scene.meta.cut && scene.meta.kind !== "skyline" });
}

/** @param c {ed, change(patch), redraw(), data(), h24, fill(id)} */
export async function stylistTools(host, c) {
  const { ed } = c, S = ed.screen, mine = (ed.styling = {}), state = (ed.stylist ||= { want: {}, say: "" }); await S.ready; if (ed.styling !== mine || !host.isConnected) return;
  const T = host.closest("#tools"), redraw = () => { state.top = T?.scrollTop; c.redraw(); }, own = ed.scene.kind === "photo", ask = () => ({ look: ed.look, eye: look(S, ed.scene), W: S.W, H: S.H, metrics: metrics(), palette: ed.scene.palette, own, data: c.data() }), now = ask();
  const apply = (patch, say) => { (ed.undo ||= []).push(Object.fromEntries(Object.keys(patch).map((k) => [k, structuredClone(ed.look[k])]))); c.change(structuredClone(patch)); niro.editing(widgetsOf(ed.look).map((w) => w.kind)); state.say = say; redraw(); };
  const wish = (want, say) => { state.want = want; state.plans = null; state.picked = null; state.say = say; redraw(); };
  if (!state.plans) { state.plans = arrange({ ...now, want: state.want, liked: liked() }); const p = state.plans[0], more = p && [p.added.length ? `I added ${labels(p.added)}.` : "", p.gone.length ? `I left out ${labels(p.gone)}.` : ""].filter(Boolean).join(" "); state.note = more || ""; }
  const wrong = critique(now), box = make(`<div class="stylist">
    <form class="row"><input type="text" class="in1" maxlength="160" placeholder="For studying, left side empty" aria-label="Tell the stylist what you want"><button>Ask</button></form>
    <div role="radiogroup" aria-label="What this screen is for" class="chips">${Object.entries(FOCUS).map(([k, f]) => `<button role="radio" data-f="${k}" aria-checked="${state.want.focus === k}">${f.label}</button>`).join("")}</div>
    <p class="small" role="status"></p>
    ${ed.undo?.length ? `<button id="unstyle">Undo</button>` : ""}
    <div><span class="lab">What I'd fix now</span>${wrong.length ? `<ul class="edit wrong">${wrong.slice(0, 4).map((x, i) => `<li><span>${x.text}</span><button data-w="${i}">${x.fix === "fill" ? "Fill it" : "Fix"}</button></li>`).join("")}</ul>` : `<p class="small">Nothing. This screen already works.</p>`}</div>
    <div class="plans"></div>
    </div>`);
  const status = [state.say, state.note, state.plans.length ? "" : "There's no tidy way to fit all this. Ask for fewer widgets."].filter(Boolean).join(" ") || "Pick an arrangement. Nothing is saved until you press the button below."; box.querySelector("[role=status]").textContent = status;
  box.querySelector("form").onsubmit = (e) => { e.preventDefault(); const text = box.querySelector("input").value.trim(); if (!text) return; const want = hear(text); if (!want) { state.say = ""; box.querySelector("[role=status]").textContent = "I didn't understand that. Try “for studying”, “fewer widgets”, “bigger clock” or “everything on the right”."; return; } wish(want, `For “${text}”.`); };
  box.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => wish(state.want.focus === b.dataset.f ? {} : { focus: b.dataset.f }, "")));
  const plans = box.querySelector(".plans"); ed.thumbs = state.plans.map((p) => { const b = make(`<button aria-pressed="${state.picked === p.name}"><div class="screen" inert></div><b>${p.name}</b><span>${p.why}</span></button>`); plans.append(b);
    b.onclick = () => { if (state.picked === p.name) return; if (state.picked) { const back = ed.undo.pop(); if (back) c.change(back); } state.picked = p.name; like(p.name); apply(p.patch, `This is “${p.name}”. Undo puts it back.`); }; return [b.firstChild, { ...ed.scene, look: { ...ed.look, ...structuredClone(p.patch) } }]; });
  box.querySelectorAll("[data-w]").forEach((b) => (b.onclick = () => { const x = wrong[b.dataset.w], L = ed.look; if (x.fix === "fill") return c.fill(x.id); state.plans = null; state.picked = null;
    if (x.fix === "fewer") return wish({ ...state.want, most: 4 }, "Here it is with fewer widgets."); if (x.fix === "front") return apply({ behind: false }, "The clock is in front now.");
    if (x.fix === "colour") return apply(ink(L, { light: clockAt(L, now.eye, now.W, now.H, now.metrics).light }, tones(ed.scene.palette)), "The clock has a colour you can read now.");
    const w = widgetsOf(L).find((q) => q.id === x.id), to = rehome(w, now); if (!to) return wish(state.want, "There's no free spot for it as things are. One of these makes room."); apply({ widgets: widgetsOf(L).map((q) => (q.id === w.id ? { ...q, ...to } : q)) }, `I moved ${KINDS[w.kind].label}.`); }));
  if (ed.undo?.length) box.querySelector("#unstyle").onclick = () => { c.change(ed.undo.pop()); state.plans = null; state.picked = null; state.say = "Undone."; redraw(); };
  host.replaceChildren(box); if (T && state.top) T.scrollTop = state.top; ed.thumbs = ed.thumbs.map(([el, scene]) => new Screen(el, scene, { still: true, small: true, h24: c.h24, data: c.data() }));
}
