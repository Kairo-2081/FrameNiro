// What may be stored, kept apart from Electron so tests can run it directly.
export const DEFAULTS = { current: null, desktop: true, idle: true, idleMinutes: 5, lockAfter: false, h24: false, movement: 60, calmOnBattery: true, startWithWindows: true, seenTray: false };
const LIMITS = { idleMinutes: [1, 60], movement: [0, 100] };
export const FILES = ["photo.jpg", "photo-s.jpg", "bg.jpg", "bg-s.jpg", "cut.webp", "cut-s.webp"];
export const ID = /^[a-f0-9-]{36}$/;

/** Keeps known settings of the right type and range; everything else is ignored. */
export function cleanSettings(patch, base = DEFAULTS) {
  const out = { ...base }; for (const [k, v] of Object.entries(patch || {})) { if (!(k in DEFAULTS)) continue;
    if (k === "current") { if (v === null || v === "ridgeline" || ID.test(v)) out[k] = v; } else if (typeof v === typeof DEFAULTS[k] && v === v) out[k] = LIMITS[k] ? Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], Math.round(v))) : v; } return out;
}

const text = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const PHOTO = /^[a-f0-9-]{36}$/;
/** Tasks and pinned people, trimmed to what the widgets can show. */
export function cleanBoard(b) {
  const list = (v) => (Array.isArray(v) ? v : []), id = (v) => (ID.test(v) ? v : null);
  return { tasks: list(b?.tasks).filter((t) => id(t?.id) && text(t.text, 1)).slice(0, 100).map((t) => ({ id: t.id, text: text(t.text, 120), done: t.done === true })),
    contacts: list(b?.contacts).filter((c) => id(c?.id) && text(c.name, 1)).slice(0, 20).map((c) => ({ id: c.id, name: text(c.name, 40), via: ["whatsapp", "phone", "email"].includes(c.via) ? c.via : "whatsapp", to: text(c.to, 120), photo: PHOTO.test(c.photo || "") ? c.photo : null })) };
}
/** The one address a pinned person may open, or null if what was typed can't be one. */
export function contactLink(c) {
  const digits = (c?.to || "").replace(/[^\d+]/g, ""), number = digits.replace(/\D/g, "");
  if (c?.via === "email") return /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(c.to) ? `mailto:${encodeURIComponent(c.to).replace("%40", "@")}` : null;
  if (number.length < 6 || number.length > 15) return null; if (c.via === "phone") return `tel:${digits.startsWith("+") ? "+" : ""}${number}`;
  return `https://wa.me/${number.replace(/^00/, "").replace(/^0(?=1\d{9}$)/, "880")}`; // a local Bangladeshi number needs its country code
}
