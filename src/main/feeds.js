// Runs the Windows reader (feeds.ps1) only while a widget needs it, and remembers the latest answer.
import { spawn } from "node:child_process";
import { join } from "node:path";
const SCRIPT = join(import.meta.dirname, "feeds.ps1").replace("app.asar", "app.asar.unpacked");
const EMPTY = { media: null, notes: null };
let child, running = "", listener = () => {}, now = { ...EMPTY }, retry, tries = 0, wanted = { media: false, notes: false };
export const latest = () => now;
export const onFeed = (f) => (listener = f);
export const send = (cmd) => { if (["toggle", "next", "prev"].includes(cmd)) child?.stdin.write(cmd + "\n"); };

/** Folds one line from the reader into the current state. */
export function fold(state, line) {
  let m; try { m = JSON.parse(line); } catch { return state; }
  if (m.feed === "media") { const art = m.newArt ? (m.art ? `data:image/${m.art.startsWith("iVBOR") ? "png" : "jpeg"};base64,${m.art}` : null) : m.song ? state.media?.art : null; return { ...state, media: { ok: m.ok, song: m.song || null, art: art || null } }; }
  if (m.feed === "notes") return { ...state, notes: { ok: m.ok, items: Array.isArray(m.items) ? m.items : m.items ? [m.items] : [] } };
  return state;
}
export function want(next) {
  wanted = next; const key = `${next.media}${next.notes}`; if (key === running) return; const stale = !child && Date.now() - readAt > 120000; stop(); if (stale && now.media) now = { ...now, media: { ...now.media, song: null, art: null } }; running = key; // a song from hours ago isn't playing
  if (process.platform !== "win32" || (!next.media && !next.notes)) return;
  const args = ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", SCRIPT]; if (next.media) args.push("-Media"); if (next.notes) args.push("-Notes");
  const c = (child = spawn("powershell.exe", args, { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] })); let rest = "";
  c.stdout.setEncoding("utf8"); c.stdout.on("data", (d) => { const lines = (rest + d).split("\n"); rest = lines.pop(); for (const l of lines) if (l.trim()) now = fold(now, l); tries = 0; readAt = Date.now(); listener(now); }); c.stdin.on("error", () => {});
  const ended = () => { if (child !== c) return; child = null; running = ""; now = { media: next.media ? { ok: false, song: null } : null, notes: next.notes ? { ok: false, items: [] } : null }; listener(now); if (tries++ < 4) retry = setTimeout(() => want(wanted), 5000 * tries); }; c.on("exit", ended); c.on("error", ended);
}
/** Starts the reader again, for example after the person has allowed notifications. */
export function again() { const w = wanted; tries = 0; running = ""; const c = child; child = null; c?.kill(); want(w); }
/** Whether to remember the last answer while nobody is looking, so the next look isn't empty. */
let keeping = false, readAt = 0; export const keep = (on) => { keeping = on; if (!on && !running) now = { ...EMPTY }; };
export function stop() { clearTimeout(retry); running = ""; const c = child; if (c) readAt = Date.now(); child = null; c?.stdin.end(); c?.kill(); if (!keeping) now = { ...EMPTY }; }
