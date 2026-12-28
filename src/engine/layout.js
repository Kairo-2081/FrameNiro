// Widget kinds, their sizes, and where they sit. Sizes are cells of a grid that scales with the screen.
// `x` and `y` are the widget's centre on a nominal 160 × 100 unit screen, measured from the middle,
// so gaps between neighbours stay the same on every screen shape.
export const CELL = 11.4, GAP = 1.5, PITCH = CELL + GAP;
export const span = (n) => n * CELL + (n - 1) * GAP;
export const KINDS = {
  photos:   { label: "Photos",        sizes: [[2, 2], [3, 2], [4, 3]] },
  clock:    { label: "Clock",         sizes: [[2, 2], [2, 1]] },
  music:    { label: "Spotify and music",         sizes: [[4, 1], [3, 2], [3, 3]] },
  tasks:    { label: "Tasks",         sizes: [[3, 2], [3, 3]] },
  contacts: { label: "Contacts",      sizes: [[3, 1], [4, 1]] },
  notes:    { label: "Notifications", sizes: [[3, 2], [3, 3]] },
  week:     { label: "Week",          sizes: [[3, 1]] },
  battery:  { label: "Battery",       sizes: [[2, 1]] },
  claude:   { label: "Claude Code",   sizes: [[3, 1], [3, 2]] },
  apps:     { label: "Apps",          sizes: [[3, 1], [4, 1]] },
  focus:    { label: "Focus timer",   sizes: [[2, 2], [3, 1]] },
  note:     { label: "Note",          sizes: [[2, 2], [3, 2]] },
  countdown:{ label: "Countdown",     sizes: [[2, 1], [2, 2]] },
  month:    { label: "Month",         sizes: [[3, 3]] },
  system:   { label: "System",        sizes: [[3, 1]] },
  boost:    { label: "Memory booster", sizes: [[3, 1], [3, 2]] },
  watch:    { label: "Week on watch", sizes: [[3, 2], [4, 3], [7, 3]] },
};
/** Kinds with something to press. */
export const TAPPABLE = ["photos", "music", "tasks", "contacts", "apps", "focus", "boost", "watch"];
/** Cells a widget covers: one of its kind's sizes, or a `span` it was dragged to. */
export const sizeOf = (w) => w.span || KINDS[w.kind].sizes[Math.min(w.size || 0, KINDS[w.kind].sizes.length - 1)];
/** The arrangement that suits a widget's size, and how much larger or smaller its contents are drawn to fill it. */
export function shapeOf(w) {
  const [c, r] = sizeOf(w), of = KINDS[w.kind].sizes; if (!w.span) return { cells: [c, r], scale: 1 };
  const all = of.map((s) => ({ cells: s, scale: Math.min(span(c) / span(s[0]), span(r) / span(s[1])) })), fits = all.filter((s) => s.scale >= 1);
  const best = fits.length ? fits.reduce((a, b) => (b.cells[0] * b.cells[1] > a.cells[0] * a.cells[1] ? b : a)) : all.reduce((a, b) => (b.scale > a.scale ? b : a));
  if (w.kind === "note") return { ...best, scale: Math.max(best.scale, Math.min(best.scale * 1.6, Math.sqrt((c * r) / (best.cells[0] * best.cells[1])))) }; // words wrap, so the whole area counts
  return w.kind === "photos" ? { ...best, scale: 1 } : best; // a photo fills any shape, and keeps its thin rim
}
/** Whether a widget can still be read at this size. */
export const readable = (kind, [c, r]) => (kind === "photos" ? c >= 1 && r >= 1 : shapeOf({ kind, span: [c, r] }).scale >= .74);
/** The size and place of a widget after pulling an edge or corner by (dx, dy). `pull` is which way: [1, 1] is the bottom right corner.
 *  The other side stays where it is, sizes move in quarter cells, and null means it can't be that size. */
export function resize(w, pull, dx, dy, W, H) {
  const u = unit(W, H), b = boxOf(w, W, H), m = 1.6 * u, was = sizeOf(w), cells = [0, 1].map((i) => {
    if (!pull[i]) return was[i]; const at = i ? b.y : b.x, len = i ? b.h : b.w, room = Math.min(pull[i] > 0 ? (i ? H : W) - m - at : at + len - m, (i ? H - 9.1 * u : W) - m); // 9.1: a taskbar and its margin
    return Math.min(Math.round((was[i] + (pull[i] * (i ? dy : dx)) / (PITCH * u)) * 4) / 4, Math.floor(((room / u + GAP) / PITCH) * 4 + .001) / 4);
  });
  if (!readable(w.kind, cells)) return null; const bw = span(cells[0]) * u, bh = span(cells[1]) * u, x = pull[0] < 0 ? b.x + b.w - bw : b.x, y = pull[1] < 0 ? b.y + b.h - bh : b.y;
  return { span: cells, ...fromPx(x + bw / 2, y + bh / 2, W, H) };
}
export const unit = (W, H) => Math.min(H, W * .62) / 100;
export const toPx = (x, y, W, H) => { const u = unit(W, H); return [W / 2 + (x - .5) * 160 * u, H / 2 + (y - .5) * 100 * u]; };
export const fromPx = (px, py, W, H) => { const u = unit(W, H); return { x: .5 + (px - W / 2) / (160 * u), y: .5 + (py - H / 2) / (100 * u) }; };
export function boxOf(w, W, H, floor = 0) {
  const u = unit(W, H), [px, py] = toPx(w.x, w.y, W, H), [c, r] = sizeOf(w), bw = span(c) * u, bh = span(r) * u, m = 1.6 * u, cl = (v, a, b) => (b < a ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  return { x: cl(px - bw / 2, m, W - bw - m), y: cl(py - bh / 2, m, H - bh - m - floor), w: bw, h: bh };
}
/** Designs made before widgets existed had only a week and a battery panel, on or off. */
export function widgetsOf(look) {
  if (look.widgets) return look.widgets; const week = look.week !== false, batt = look.battery !== false, list = [];
  if (week) list.push({ id: "week", kind: "week", size: 0, x: batt ? .5 - PITCH / 160 : .5, y: .828 }); if (batt) list.push({ id: "battery", kind: "battery", size: 0, x: week ? .5 + (PITCH * 1.5) / 160 : .5, y: .828 }); return list;
}
/** Snaps a centre, in pixels, so the widget's edges sit on half-cells measured from the middle of the screen and neighbours line up with even gaps. */
export function snap(px, py, W, H, cells = [2, 2]) { const p = (PITCH / 2) * unit(W, H), [cx, cy] = toPx(.5, .828, W, H), to = (v, c, n) => { const off = (n % 1) * p; return c + off + Math.round((v - c - off) / p) * p; }; return fromPx(to(px, cx, cells[0]), to(py, cy, cells[1]), W, H); }
const hit = (a, b, g) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
/** The free spot nearest the bottom centre, or nearest `near`, that touches neither the clock nor another widget, with room left for a taskbar. */
export function freeSpot(kind, size, list, clock, W, H, near) {
  const p = (PITCH / 2) * unit(W, H), g = unit(W, H) * 1.2, bar = unit(W, H) * 7.5, low = toPx(.5, .828, W, H)[1], from = near && toPx(near.x, near.y, W, H), taken = [...list.map((w) => boxOf(w, W, H, bar)), ...(clock ? [clock] : [])]; let best = null;
  for (let j = -16; j <= 0; j++) for (let i = -14; i <= 14; i++) { const cx = W / 2 + i * p, cy = low + j * p, w = { kind, ...(typeof size === "object" ? size : { size }), ...fromPx(cx, cy, W, H) }, b = boxOf(w, W, H, bar); if (Math.abs(b.x + b.w / 2 - cx) > 1 || Math.abs(b.y + b.h / 2 - cy) > 1 || taken.some((t) => hit(b, t, g))) continue; const d = from ? Math.hypot(cx - from[0], cy - from[1]) : Math.abs(j) * 1.25 + Math.abs(i); if (!best || d < best.d) best = { d, x: w.x, y: w.y }; }
  return best && { x: best.x, y: best.y };
}
/** Spots for `n` more widgets like `w`, close around it and all one size. They get smaller together if that makes room for more.
 *  With `together`, `w` changes size along with them. */
export function spread(w, n, list, clock, W, H, together) {
  const others = list.filter((x) => x.id !== w.id); let best = null;
  const area = ([c, r]) => c * r, tries = KINDS[w.kind].sizes.map((_, size) => ({ size, span: undefined })).filter((t) => area(sizeOf({ kind: w.kind, ...t })) <= area(sizeOf(w))).reverse(); if (w.span || !tries.length) tries.unshift({ size: w.size || 0, span: w.span });
  for (const t of tries) {
    const placed = [...others, together ? { ...w, ...t } : w], spots = [];
    while (spots.length < n) { const at = freeSpot(w.kind, t, placed, clock, W, H, w); if (!at) break; spots.push(at); placed.push({ kind: w.kind, ...t, ...at }); }
    if (!best || spots.length > best.spots.length) best = { ...t, spots }; if (spots.length === n) break;
  }
  return best;
}
