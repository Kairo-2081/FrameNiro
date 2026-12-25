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
