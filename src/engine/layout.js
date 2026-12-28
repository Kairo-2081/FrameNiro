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
};
/** Kinds with something to press. */
export const TAPPABLE = ["photos", "music", "tasks", "contacts", "apps", "focus", "boost"];
export const sizeOf = (w) => KINDS[w.kind].sizes[Math.min(w.size || 0, KINDS[w.kind].sizes.length - 1)];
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
/** Snaps a centre, in pixels, to half-cells measured from the middle of the screen, so neighbours line up with even gaps. */
export function snap(px, py, W, H) { const p = (PITCH / 2) * unit(W, H), [cx, cy] = toPx(.5, .828, W, H); return fromPx(cx + Math.round((px - cx) / p) * p, cy + Math.round((py - cy) / p) * p, W, H); }
const hit = (a, b, g) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
/** The free spot nearest the bottom centre, or nearest `near`, that touches neither the clock nor another widget, with room left for a taskbar. */
export function freeSpot(kind, size, list, clock, W, H, near) {
  const p = (PITCH / 2) * unit(W, H), g = unit(W, H) * 1.2, bar = unit(W, H) * 7.5, low = toPx(.5, .828, W, H)[1], from = near && toPx(near.x, near.y, W, H), taken = [...list.map((w) => boxOf(w, W, H, bar)), ...(clock ? [clock] : [])]; let best = null;
  for (let j = -16; j <= 0; j++) for (let i = -14; i <= 14; i++) { const cx = W / 2 + i * p, cy = low + j * p, w = { kind, size, ...fromPx(cx, cy, W, H) }, b = boxOf(w, W, H, bar); if (Math.abs(b.x + b.w / 2 - cx) > 1 || Math.abs(b.y + b.h / 2 - cy) > 1 || taken.some((t) => hit(b, t, g))) continue; const d = from ? Math.hypot(cx - from[0], cy - from[1]) : Math.abs(j) * 1.25 + Math.abs(i); if (!best || d < best.d) best = { d, x: w.x, y: w.y }; }
  return best && { x: best.x, y: best.y };
}
/** Spots for `n` more widgets like `w`, close around it and all one size. They get smaller together if that makes room for more.
 *  With `together`, `w` changes size along with them. */
export function spread(w, n, list, clock, W, H, together) {
  const others = list.filter((x) => x.id !== w.id); let best = null;
  for (let size = w.size || 0; size >= 0; size--) {
    const placed = [...others, together ? { ...w, size } : w], spots = [];
    while (spots.length < n) { const at = freeSpot(w.kind, size, placed, clock, W, H, w); if (!at) break; spots.push(at); placed.push({ kind: w.kind, size, ...at }); }
    if (!best || spots.length > best.spots.length) best = { size, spots }; if (spots.length === n) break;
  }
  return best;
}
