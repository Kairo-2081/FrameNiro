// What may be stored, kept apart from Electron so tests can run it directly.
import { PLACES, readDay, TYPES } from "../engine/due.js";
export const DEFAULTS = { current: null, desktop: true, idle: true, idleMinutes: 5, lockAfter: false, welcome: false, lockPicture: false, lockKey: false, asked: false, h24: false, movement: 60, calmOnBattery: true, startWithWindows: true, seenTray: false, taught: false, lang: "", updates: true, told: "" };
const LIMITS = { idleMinutes: [1, 60], movement: [0, 100] };
export const FILES = ["photo.jpg", "photo-s.jpg", "bg.jpg", "bg-s.jpg", "cut.webp", "cut-s.webp"];
export const ID = /^[a-f0-9-]{36}$/;

/** Keeps known settings of the right type and range; everything else is ignored. */
export function cleanSettings(patch, base = DEFAULTS) {
  const out = { ...base }; for (const [k, v] of Object.entries(patch || {})) { if (!(k in DEFAULTS)) continue;
    if (k === "current") { if (v === null || v === "ridgeline" || ID.test(v)) out[k] = v; } else if (k === "lang") { if (["", "en", "bn"].includes(v)) out[k] = v; } else if (k === "told") { if (/^(\d{1,4}\.\d{1,4}\.\d{1,4})?$/.test(v)) out[k] = v; } else if (typeof v === typeof DEFAULTS[k] && v === v) out[k] = LIMITS[k] ? Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], Math.round(v))) : v; } return out;
}

const text = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const PHOTO = /^[a-f0-9-]{36}$/;
/** Tasks and pinned people, trimmed to what the widgets can show. */
export function cleanBoard(b) {
  const list = (v) => (Array.isArray(v) ? v : []), id = (v) => (ID.test(v) ? v : null);
  return { tasks: list(b?.tasks).filter((t) => id(t?.id) && text(t.text, 1)).slice(0, 100).map((t) => ({ id: t.id, text: text(t.text, 120), done: t.done === true })),
    contacts: list(b?.contacts).filter((c) => id(c?.id) && text(c.name, 1)).slice(0, 20).map((c) => ({ id: c.id, name: text(c.name, 40), via: ["whatsapp", "phone", "email"].includes(c.via) ? c.via : "whatsapp", to: text(c.to, 120), photo: PHOTO.test(c.photo || "") ? c.photo : null })),
    apps: list(b?.apps).filter((a) => id(a?.id) && typeof a.path === "string" && a.path).slice(0, 20).map((a) => ({ id: a.id, name: text(a.name, 30), path: a.path.slice(0, 1000), icon: /^data:image\/png;base64,[\w+/=]+$/.test(a.icon || "") && a.icon.length < 2e5 ? a.icon : null })), focus: cleanFocus(b?.focus),
    due: list(b?.due).filter((t) => id(t?.id) && text(t.text, 1) && readDay(t.date)).slice(0, 200).map((t) => ({ id: t.id, type: Object.hasOwn(TYPES, t.type) ? t.type : "other", text: text(t.text, 80), date: t.date, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time || "") ? t.time : "", place: Object.hasOwn(PLACES, t.place) ? t.place : "", done: t.done === true })) };
}
const cleanFocus = (f) => { const n = (v, m) => (Number.isFinite(v) && v >= 0 && v <= m ? Math.round(v) : null), minutes = n(f?.minutes, 180); return minutes ? { minutes, end: n(f.end, 1e14), left: n(f.left, 10800) } : null; };
/** What an editor window may change. It can reorder or remove apps but never point one at another file, and the timer isn't its business. */
export const fromEditor = (b, now) => ({ ...b, focus: now.focus, apps: (Array.isArray(b?.apps) ? b.apps : now.apps).flatMap((a) => now.apps.find((x) => x.id === a?.id) || []) });
/** Starts, pauses or resets the focus timer. */
export function nextFocus(f, act, minutes, now) {
  const m = Math.min(180, Math.max(1, Math.round(+minutes) || 25)); if (act === "refocus") return { minutes: m, end: null, left: null };
  if (f?.end && f.end > now) return { ...f, end: null, left: Math.max(1, Math.round((f.end - now) / 1000)) }; const left = f?.left && !f.end ? f.left : m * 60; return { minutes: f?.left && !f.end ? f.minutes : m, end: now + left * 1000, left: null };
}
/** The one address a pinned person may open, or null if what was typed can't be one. */
export function contactLink(c) {
  const digits = (c?.to || "").replace(/[^\d+]/g, ""), number = digits.replace(/\D/g, "");
  if (c?.via === "email") return /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(c.to) ? `mailto:${encodeURIComponent(c.to).replace("%40", "@")}` : null;
  if (number.length < 6 || number.length > 15) return null; if (c.via === "phone") return `tel:${digits.startsWith("+") ? "+" : ""}${number}`;
  return `https://wa.me/${number.replace(/^00/, "").replace(/^0(?=1\d{9}$)/, "880")}`; // a local Bangladeshi number needs its country code
}
/** What Windows said after the lock picture was set. `ok` only if it names our file or won't say. */
export function readAnswer(out, name) { let a; try { a = JSON.parse(out); } catch { a = {}; } const now = String(a.now || ""); return { ok: !now || decodeURIComponent(now).endsWith(name), sure: !!now && decodeURIComponent(now).endsWith(name), spotlight: a.spotlight === true }; }

/** Reads one number from `reg query`. Windows translates everything except the name, type and value. */
export const readFlag = (out, name) => new RegExp(`^\\s*${name}\\s+REG_DWORD\\s+0x0*1\\s*$`, "im").test(String(out));
/** Minutes until Windows turns the screen off, on battery or plugged in, whichever is sooner. The last two numbers `powercfg` prints are those, in seconds; 0 is never. */
export function readScreenOff(out) { const n = [...String(out).matchAll(/0x([0-9a-f]{8})\s*$/gim)].map((m) => parseInt(m[1], 16)).slice(-2).filter((v) => v > 0); return n.length ? Math.min(...n) / 60 : null; }
