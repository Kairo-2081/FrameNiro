// The stylist: looks at a screen, says what's wrong with it, and arranges the clock and widgets better.
// It measures the real picture and follows design rules, so it's instant and nothing leaves the laptop. No DOM here, so tests can run it.
import { KINDS, PITCH, GAP, boxOf, fromPx, readable, sizeOf, span, toPx, unit, widgetsOf } from "../engine/layout.js";
import { clockCells, ink, integral } from "./compose.js";
import { contrast, hex, tones } from "../engine/colour.js";
import { FACES } from "../engine/faces.js";

/** What the picture looks like where it sits on the screen. The maps are w × h, 0 to 1. `precious` is false when the front layer is only land or buildings. */
export function eyes({ w, h, light, busy, mask, precious }) {
  let top = h, low = 0; for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) n += mask[y * w + x] > .5; if (n > w * .02) { top = Math.min(top, y); low = y; } }
  let wide = 0; for (let x = 0; x < w; x++) { let n = 0; for (let y = 0; y < h; y++) n += mask[y * w + x] > .5; wide += n > h * .06; } precious &&= wide > 0 && wide < w * .8; // something as wide as the screen is land, not a subject
  const head = precious ? mask.map((v, i) => (Math.floor(i / w) < top + (low - top) * .42 ? v : 0)) : new Float32Array(w * h), f = (a) => integral(a, w, h);
  return { light: f(light), busy: f(busy), mask: f(mask), head: f(head), precious };
}
const on = (map, b, W, H) => map(b.x / W, b.y / H, (b.x + b.w) / W, (b.y + b.h) / H).mean;
/** How much of the subject a set of boxes hides, 0 to 1. A small figure counts as much as a large one. */
const hides = (map, boxes, W, H) => boxes.reduce((a, b) => a + map(b.x / W, b.y / H, (b.x + b.w) / W, (b.y + b.h) / H).sum, 0) / (map(0, 0, 1, 1).sum || 1);
const cross = (a, b, g = 0) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
const over = (a, b) => (Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))) / Math.min(a.w * a.h, b.w * b.h);

/** The clock with its date, and how well both can be read. */
export function clockAt(look, eye, W, H, metrics) {
  const c = clockCells(look, W, H, metrics), [x0, y0, x1, y1] = c.box, date = look.date !== false, d = c.date, box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  const all = date ? { x: Math.min(x0, d[0]), y: d[1], w: Math.max(x1, d[2]) - Math.min(x0, d[0]), h: y1 - d[1] } : box, cover = c.cells.map(([a, b, e, f]) => on(eye.mask, { x: a, y: b, w: e - a, h: f - b }, W, H));
  return { box, all, cover, most: Math.max(...cover), mean: cover.reduce((a, b) => a + b, 0) / 4, date: date ? on(eye.mask, { x: d[0], y: d[1], w: d[2] - d[0], h: d[3] - d[1] }, W, H) : 0, head: on(eye.head, box, W, H), light: on(eye.light, box, W, H), busy: on(eye.busy, box, W, H) };
}
const grey = (v) => hex([v, v, v].map((x) => x * 255)), faint = (look, k) => look.backdrop === "photo" && look.colour && look.face !== "glass" && contrast(look.colour, grey(k.light * (1 - (look.shade || 0) * .35))) < 1.6;

/* ---------- what each widget is worth ---------- */
const NEEDS = { watch: (w, d) => d.due?.length, tasks: (w, d) => d.tasks?.length, contacts: (w, d) => d.contacts?.length, apps: (w, d) => d.apps?.length, photos: (w) => w.photos?.length, note: (w) => w.text?.trim(), countdown: (w) => w.date };
/** A widget that has nothing to show until someone fills it in. */
export const empty = (w, d = {}) => !!NEEDS[w.kind] && !NEEDS[w.kind](w, d);
const WORTH = ["photos", "countdown", "note", "watch", "tasks", "music", "focus", "contacts", "notes", "claude", "apps", "month", "clock", "week", "battery", "boost", "system"];
export const FOCUS = {
  everyday: { label: "Everyday", kinds: ["week", "battery", "music"] },
  study: { label: "Study", kinds: ["watch", "focus", "tasks"] },
  music: { label: "Music", kinds: ["music"] },
  memories: { label: "Memories", kinds: ["photos"] },
  calm: { label: "Calm", kinds: [], most: 2 },
};
export const MOST = 6; // more than this and nothing stands out

/* ---------- what was typed ---------- */
const NAMES = { photos: /\b(photos?|pictures?|memor(y|ies) wall)\b/, music: /\b(music|songs?|spotify)\b/, tasks: /\b(tasks?|to-?dos?|to do list)\b/, contacts: /\b(contacts?|people)\b/, notes: /\b(notifications?|messages?)\b/, week: /\bweek\b(?! on watch)/, watch: /\b(week on watch|deadlines?|assignments?|lab reports?|class tests?|cts?|due list)\b/, battery: /\bbattery\b/, claude: /\bclaude\b/, apps: /\bapps?\b/, focus: /\b(focus timer|timer|pomodoro)\b/, note: /\bnote\b/, countdown: /\b(countdown|exam date)\b/, month: /\b(month|calendar)\b/, system: /\b(system|cpu)\b/, boost: /\b(booster|memory booster|ram)\b/, clock: /\bworld clock\b/ };
const WANTS = { study: /\b(study(ing)?|exams?|class(es)?|homework|focus(ed)?|work(ing)?|productiv\w*)\b/, music: /\b(music|songs?|listen\w*)\b/, memories: /\b(memor(y|ies)|famil(y|ies)|friends?|love)\b/, calm: /\b(calm\w*|minimal\w*|simple|clean(er)?|peaceful|quiet|relax\w*)\b/, everyday: /\b(every ?day|daily|normal|balanced)\b/ };
/** Turns a sentence into wishes the arranger can follow. Null when nothing in it was understood. */
export function hear(text) {
  const t = ` ${String(text ?? "").toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ")} `, w = {}, grab = (re) => { const m = t.match(re); return m && m[0]; };
  const cut = [], add = [], take = /\b(remove|without|delete|hide|lose|drop|no|take (away|off|out))\s+((?:the|my|any|all)\s+)?([\p{L}\s-]+?)(?=\b(?:and (?:add|show|put|keep|make|move)|but|add|show|put|keep)\b|\s*$)/gu, give = /\b(add|show|include|want|need|with)\s+((?:the|my|a|an|some)\s+)?([\p{L}\s-]+?)(?=\b(?:and (?:remove|hide|keep|make|move)|but|remove|without|hide|keep)\b|\s*$)/gu;
  const kinds = (s) => Object.keys(NAMES).filter((k) => NAMES[k].test(s)); for (const m of t.matchAll(take)) cut.push(...kinds(m[0])); for (const m of t.matchAll(give)) add.push(...kinds(m[0]).filter((k) => !cut.includes(k)));
  if (cut.length) w.remove = [...new Set(cut)]; if (add.length) w.add = [...new Set(add)];
  const clear = grab(/\b(keep|leave)\b[^.]*\b(left|right|top|bottom|cent(re|er)|middle)\b[^.]*\b(empty|clear|free|open)\b/) || grab(/\b(empty|clear|free|nothing)\b( \w+){0,3} (left|right)\b/); const way = (s) => s && (/\bleft\b/.test(s) ? "left" : /\bright\b/.test(s) ? "right" : null);
  if (way(clear)) w.side = way(clear) === "left" ? "right" : "left"; else { const s = grab(/\b(on|to|at|in) (the |my )?(left|right)\b/) || grab(/\b(left|right) side\b/); if (s) w.side = way(s); else if (/\b(cent(re|er)(ed)?|middle|bottom)\b/.test(t)) w.side = "middle"; }
  if (/\b(fewer|less|too (many|much|busy|crowded)|declutter|crowded|messy|busy)\b/.test(t)) w.most = 3;
  if (/\b(big(ger)?|larger?|huge)\b[^.]*\b(clock|time)\b|\b(clock|time)\b[^.]*\b(big(ger)?|larger?|huge)\b/.test(t)) w.clock = 1.18; else if (/\b(small(er)?|tiny|little)\b[^.]*\b(clock|time)\b|\b(clock|time)\b[^.]*\b(small(er)?|tiny)\b/.test(t)) w.clock = .74;
  const face = grab(/\b(serif|elegant|classy|glass|bold|tall|thin|light) ?(clock|numbers|font|time)?\b/); if (face && /clock|numbers|font|time|serif|elegant|classy/.test(face)) w.face = /serif|elegant|classy/.test(face) ? "serif" : /glass/.test(face) ? "glass" : /thin|light/.test(face) ? "light" : "tall";
  const said = w.remove || w.add ? t.replace(/\b(remove|without|delete|hide|no|add|show|with|want|need)\b.*$/, "") : t; for (const [k, re] of Object.entries(WANTS)) if (re.test(said)) { w.focus = k; break; }
  return Object.keys(w).length ? w : null;
}

/* ---------- arranging ---------- */
/** Which widgets to show, and what was added or left out. Anything holding the person's own words or pictures is the last to go. */
export function choose(list, want, data, id) {
  let out = [...list], added = [], gone = []; const F = FOCUS[want.focus], drop = (w) => { out = out.filter((x) => x !== w); gone.push(w); };
  if (want.remove) for (const w of list) if (want.remove.includes(w.kind)) drop(w);
  for (const kind of [...(want.add || []), ...(F?.kinds || [])]) if (!out.some((w) => w.kind === kind) && !want.remove?.includes(kind)) { const w = { id: id(), kind, size: 0, x: .5, y: .5, ...(kind === "focus" ? { minutes: 25 } : {}) }; out.push(w); added.push(w); }
  const most = Math.min(want.most || 99, F ? F.most || MOST : 99), keep = (w) => (want.add?.includes(w.kind) ? 9 : 0) + (F?.kinds.includes(w.kind) ? 5 : 0) - (empty(w, data) ? 4 : 0) - WORTH.indexOf(w.kind) / 20;
  while (out.length > most) { const w = [...out].sort((a, b) => keep(a) - keep(b))[0]; if (added.includes(w)) added = added.filter((x) => x !== w), (out = out.filter((x) => x !== w)); else drop(w); }
  return { list: out, added, gone };
}
const cellsFor = (w, want, pics) => { const S = KINDS[w.kind].sizes; if (w.kind === "music" && want.focus === "music") return S[2]; if (w.kind === "photos") return want.focus === "memories" && pics < 3 ? S[2] : S[0]; if (w.kind === "clock") return S[1]; if (w.kind === "watch") return want.focus === "study" ? S[1] : S[0]; return S[0]; };
/** Packs widgets into a block at most `wide` cells across, the way a neat shelf is packed: tall ones side by side, short ones stacked beside or under them. */
export function pack(items, wide) {
  const tall = items.filter((i) => i.r > 1).sort((a, b) => b.r - a.r || b.c - a.c), low = items.filter((i) => i.r <= 1).sort((a, b) => b.c - a.c), rows = [];
  for (const t of tall) { const row = rows.find((r) => r.c + t.c <= wide); if (row) { row.cols.push({ c: t.c, items: [t] }); row.c += t.c; } else rows.push({ r: t.r, c: t.c, cols: [{ c: t.c, items: [t] }] }); }
  for (const row of rows) while (low.length >= Math.round(row.r) && row.c + low[0].c <= wide) { const stack = low.splice(0, Math.round(row.r)); row.cols.push({ c: stack[0].c, items: stack }); row.c += stack[0].c; }
  const thin = []; for (const l of low) { const row = thin.find((r) => r.c + l.c <= wide); if (row) { row.cols.push({ c: l.c, items: [l] }); row.c += l.c; } else thin.push({ r: 1, c: l.c, cols: [{ c: l.c, items: [l] }] }); }
  rows.push(...thin); const C = Math.max(0, ...rows.map((r) => r.c)), out = []; let y = 0;
  for (const row of rows) { // rows that nearly fill the block are widened to end flush with it
    const extra = C - row.c, flush = extra / row.c <= 1, n = row.cols.length; let x = flush ? 0 : extra / 2, spare = flush ? extra : 0;
    row.cols.forEach((col, i) => { const more = i === n - 1 ? spare : Math.round((spare / (n - i)) * 4) / 4, c = col.c + more, r = row.r / col.items.length; spare -= more; col.items.forEach((it, k) => out.push({ w: it.w, x, y: y + k * r, c, r, loose: !flush })); x += c; }); y += row.r;
  }
  return { items: out, c: C, r: y };
}
const sized = (w, c, r) => { const i = KINDS[w.kind].sizes.findIndex((s) => s[0] === c && s[1] === r), { span: _, ...rest } = w; return i >= 0 ? { ...rest, size: i } : { ...rest, size: w.size || 0, span: [c, r] }; };

const STYLES = [
  { name: "Centred", wide: [12, 9, 7, 6], at: [[.5, 1]], clock: [.5] },
  { name: "To one side", wide: [4, 3, 5], at: [[0, .5], [1, .5], [0, 1], [1, 1]], clock: [.5, .62, .38, .68, .32] },
  { name: "In a corner", wide: [7, 6, 5], at: [[0, 1], [1, 1]], clock: [.5, .3, .7] },
];
/** Up to three arrangements, best first. Each has a `patch` for the look, a name, and why it works.
 *  @param o {look, eye, W, H, metrics, palette, own, data, want, id, liked} */
export function arrange(o) {
  const { look, eye, W, H, metrics, want = {}, data = {}, liked = {} } = o, u = unit(W, H), step = PITCH * u, picked = choose(widgetsOf(look), want, data, o.id || (() => crypto.randomUUID())), pics = picked.list.filter((w) => w.kind === "photos").length;
  const items = picked.list.map((w) => { const [c, r] = cellsFor(w, want, pics); return { w, c, r }; }), face = want.face || look.face, base = { ...look, face, size: look.size * (FACES[face].size / FACES[look.face].size) * (want.clock || 1) }, side = 3.6 * u, floor = 9.4 * u, out = [], [gx, gy] = toPx(.5, .828, W, H);
  const clocks = new Map(), clockFor = (x, y, k) => { const key = [x, y, k].join(); if (!clocks.has(key)) clocks.set(key, judge(x, y, k)); return clocks.get(key); };
  const judge = (x, y, k) => { let best = null; for (const behind of look.behind === false ? [false] : [true, false]) {
    const L = { ...base, x, y, size: base.size * k, behind }, c = clockAt(L, eye, W, H, metrics), a = c.all; if (a.x < W * .03 || a.x + a.w > W * .97 || a.y < H * .035 || a.y + a.h > H * .9) continue; const deep = behind && c.mean > .02; if (deep && (c.most > .42 || c.mean > .3 || c.date > .04)) continue;
    const s = (deep ? 1 - Math.abs(c.mean - .12) * 2 : 0) - (deep ? 0 : c.mean * (eye.precious ? 5 : 1.6) + c.head * 8) - c.busy * .9 - Math.abs(y - .3) * .8 - Math.max(0, y - .5) * 2 - (1 - k) * 1.4 - Math.hypot(x - look.x, y - look.y) * .5; if (!best || s > best.s) best = { s, L, c, deep }; } return best; };
  const free = STYLES.filter((s) => !want.side || (want.side === "middle") === (s.name === "Centred"));
  for (const S of items.length ? free : [STYLES[0]]) { let best = null; const seen = new Set();
    for (const wide of items.length ? S.wide : [1]) { const b = pack(items, wide), key = b.items.map((i) => [i.x, i.y]).join(); if (seen.has(key)) continue; seen.add(key); if (S.name === "To one side" && b.c > 5) continue; if (b.items.some((i) => !readable(i.w.kind, [i.c, i.r]))) continue; const bw = b.c * step - GAP * u, bh = b.r * step - GAP * u; if (bh > H - floor - side || bw > W - side * 2) continue;
      for (const [ax, ay] of S.at) { if (want.side === "left" && ax !== 0) continue; if (want.side === "right" && ax !== 1) continue;
        const grid = (v, c, n) => { const p = step / 2, off = (n % 1) * p; return c + off + Math.round((v - c - off) / p) * p; }; let X = grid(ax === .5 ? W / 2 : ax ? W - side - bw / 2 : side + bw / 2, gx, b.c), Y = grid(ay === 1 ? H - floor - bh / 2 : H / 2, gy, b.r); // the same half-cells that dragging snaps to
        while (X - bw / 2 < side * .6) X += step / 2; while (X + bw / 2 > W - side * .6) X -= step / 2; while (Y + bh / 2 > H - floor + u) Y -= step / 2; const x0 = X - bw / 2, y0 = Y - bh / 2; if (y0 < 0) continue;
        const boxes = b.items.map((i) => ({ x: x0 + i.x * step, y: y0 + i.y * step, w: span(i.c) * u, h: span(i.r) * u })), area = boxes.reduce((a, q) => a + q.w * q.h, 0) || 1, share = (m) => boxes.reduce((a, q) => a + on(m, q, W, H) * q.w * q.h, 0) / area, hidden = share(eye.mask), head = eye.precious ? hides(eye.head, boxes, W, H) : 0, lost = eye.precious ? hides(eye.mask, boxes, W, H) : 0, noise = share(eye.busy);
        for (const x of S.clock) for (const k of [1, .88, .76, .64]) for (let y = .18; y <= .6; y += .03) { const c = clockFor(x, y, k); if (!c || boxes.some((q) => cross(q, c.c.all, 2.4 * u))) continue;
          const ca = c.c.all, cw = ca.w * ca.h * 1.3, mid = (cw * (ca.x + ca.w / 2) + area * X) / (cw + area) / W; const s = c.s - (items.length ? hidden * (eye.precious ? 3 : .5) + lost * 4 + head * 6 + noise * .5 : 0) - Math.abs(mid - .5) * 1.8 - Math.max(0, (area / (W * H)) - .3) * 3 - b.items.filter((i) => i.loose).length * .35 + (liked[S.name] || 0) * .12;
          if (!best || s > best.s) best = { s, c, b, boxes, lost, head, ax, L: c.L }; } } }
    if (best) out.push({ name: S.name, ...best }); if (!items.length) break; }
  return out.sort((a, b) => b.s - a.s).filter((p, i) => !i || (p.s > out[0].s - 2.5 && p.head < .3)).map((p) => { const { L, c } = p.c, patch = { x: L.x, y: L.y, size: L.size, face: L.face, behind: L.behind, widgets: p.b.items.map((i, n) => { const q = p.boxes[n]; return { ...sized(i.w, i.c, i.r), ...fromPx(q.x + q.w / 2, q.y + q.h / 2, W, H) }; }) }; if (o.own && faint(L, c)) Object.assign(patch, ink(L, { light: c.light }, tones(o.palette)));
    return { name: p.name, score: p.s, patch, added: picked.added, gone: picked.gone, why: why(p, eye, look) }; });
}
function why(p, eye, was) {
  const say = [], n = p.b.items.length, where = p.ax === 0 ? "left" : p.ax === 1 ? "right" : "bottom";
  if (n) say.push(n === 1 ? `One widget, on the ${where}` : p.name === "To one side" ? `Everything lines up on the ${where}` : p.name === "Centred" ? "Widgets sit in one block under the clock" : `Widgets share the ${where} corner`);
  if (n && eye.precious && p.lost < .04 && p.head < .02) say.push("nothing covers your subject"); if (p.c.deep) say.push("the clock tucks behind the picture"); else if (p.c.c.busy < .12) say.push("the clock has a calm background");
  if (p.L.size < was.size * .8 && p.L.face === was.face) say.push("the clock is smaller to make room"); return say.length ? `${say.slice(0, 3).join(", ").replace(/, ([^,]*)$/, say.length > 1 ? " and $1" : ", $1")}.` : "The clock sits where it reads best.";
}

/* ---------- what's wrong now ---------- */
/** Problems on the screen as it is, worst first. Each has words, and `fix`: arrange, move, remove, fill, colour or front. */
export function critique({ look, eye, W, H, metrics, data = {}, own }) {
  const list = widgetsOf(look), c = clockAt(look, eye, W, H, metrics), B = list.map((w) => boxOf(w, W, H)), out = [], name = (w) => KINDS[w.kind].label, hit = new Set();
  list.forEach((w, i) => { const o = over(B[i], c.all); if (o > .02) { hit.add(w.id); out.push({ s: 9 + o, id: w.id, fix: "move", text: `${name(w)} is on top of the clock.` }); } });
  list.forEach((w, i) => list.slice(i + 1).forEach((v, k) => { if (over(B[i], B[i + 1 + k]) > .02 && !hit.has(v.id)) { hit.add(v.id); out.push({ s: 8, id: v.id, fix: "move", text: `${name(v)} overlaps ${name(w)}.` }); } }));
  if (eye.precious) list.forEach((w, i) => { if (hit.has(w.id)) return; const h = hides(eye.head, [B[i]], W, H), m = hides(eye.mask, [B[i]], W, H); if (h > .3 || m > .3) { hit.add(w.id); out.push({ s: 7 + h, id: w.id, fix: "move", text: h > .3 ? `${name(w)} covers the most important part of your picture.` : `${name(w)} covers your subject.` }); } });
  if (look.behind !== false && c.most > .55) out.push({ s: 8.5, fix: "front", text: "The picture hides part of the time." });
  if (own && faint(look, c)) out.push({ s: 7.5, fix: "colour", text: "The clock is hard to read on this background." });
  for (const w of list) if (empty(w, data)) out.push({ s: 3, id: w.id, fix: "fill", text: `${name(w)} is empty.` });
  const full = B.reduce((a, b) => a + b.w * b.h, 0) / (W * H); if (list.length > MOST || full > .4) out.push({ s: 6, fix: "fewer", text: list.length > MOST ? `${list.length} widgets are competing with the clock.` : "The widgets fill so much that the picture gets lost." });
  return out.sort((a, b) => b.s - a.s);
}
/** A better place for one widget, leaving everything else where it is. Null if there's no room. */
export function rehome(w, { look, eye, W, H, metrics }) {
  const p = (PITCH / 2) * unit(W, H), u = unit(W, H), clock = clockAt(look, eye, W, H, metrics).all, rest = widgetsOf(look).filter((x) => x.id !== w.id).map((x) => boxOf(x, W, H)), cells = sizeOf(w), [gx, gy] = toPx(.5, .828, W, H), was = boxOf(w, W, H); let best = null;
  for (let j = -16; j <= 1; j++) for (let i = -14; i <= 14; i++) { const cx = gx + (i + (cells[0] % 1)) * p, cy = gy + (j + (cells[1] % 1)) * p, b = { x: cx - was.w / 2, y: cy - was.h / 2, w: was.w, h: was.h }; if (b.x < 2 * u || b.x + b.w > W - 2 * u || b.y < 2 * u || b.y + b.h > H - 9 * u || cross(b, clock, 1.2 * u) || rest.some((r) => cross(b, r, 1.2 * u))) continue;
    const near = rest.some((r) => cross(b, r, 2 * u)), s = -on(eye.mask, b, W, H) * (eye.precious ? 3 : .4) - (eye.precious ? hides(eye.mask, [b], W, H) * 4 + hides(eye.head, [b], W, H) * 6 : 0) - on(eye.busy, b, W, H) * .4 - Math.hypot(b.x - was.x, b.y - was.y) / W + (near ? .25 : 0); if (!best || s > best.s) best = { s, ...fromPx(cx, cy, W, H) }; }
  return best && { x: best.x, y: best.y };
}
