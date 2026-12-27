// Gives memory back from apps that are doing nothing. Windows moves their pages out, compressed or to disk, and brings them back when they're used.
// Nothing is closed, and only this person's own apps can be touched: Windows refuses the rest.
import { createRequire } from "node:module";
import { cpus, freemem, totalmem } from "node:os";
import { cpuUse } from "./cpu.js";
const MB = 2 ** 20, wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Parts of Windows a person would notice, and FrameNiro itself. */
const LEAVE = new Set(["explorer", "dwm", "csrss", "winlogon", "sihost", "ctfmon", "audiodg", "textinputhost", "startmenuexperiencehost", "shellexperiencehost", "searchhost", "lockapp", "frameniro", "electron", "sd-cli", "vmmem", "vmmemwsl", "svchost", "services", "lsass", "smss", "wininit", "msmpeng", "nissrv", "runtimebroker", "wmiprvse", "taskhostw", "searchindexer", "fontdrvhost", "conhost", "registry", "memory compression", "spoolsv", "trustedinstaller", "tiworker"]);
const NAMES = { chrome: "Chrome", msedge: "Edge", msedgewebview2: "Edge parts", code: "VS Code", firefox: "Firefox", brave: "Brave", claude: "Claude", spotify: "Spotify", discord: "Discord", whatsapp: "WhatsApp", teams: "Teams", "ms-teams": "Teams", winword: "Word", excel: "Excel", powerpnt: "PowerPoint", idea64: "IntelliJ IDEA", pycharm64: "PyCharm", node: "Node.js", java: "Java", python: "Python" };
export const nameOf = (exe) => NAMES[exe] || exe.charAt(0).toUpperCase() + exe.slice(1);
/** The processes worth asking: big, idle between two looks, and not part of the app in use. `list` holds {pid, exe, used, bytes}. */
export function idleOnes(before, after, front, own = []) {
  const was = new Map(before.map((p) => [p.pid, p.used])); return after.filter((p) => p.bytes >= 40 * MB && p.exe !== front && !LEAVE.has(p.exe) && !own.includes(p.pid) && was.has(p.pid) && p.used - was.get(p.pid) < 20 && !(p.exe === "")).sort((a, b) => b.bytes - a.bytes);
}
/** The app holding the most, with all its processes counted together. */
export function biggest(list) { const by = {}; for (const p of list) if (p.exe && !LEAVE.has(p.exe)) by[p.exe] = (by[p.exe] || 0) + p.bytes; const [exe, bytes] = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || []; return exe && bytes > 200 * MB ? { name: nameOf(exe), bytes } : null; }
export const gb = (b) => (b >= 2 ** 30 * .95 ? `${(b / 2 ** 30).toFixed(1)} GB` : `${Math.round(b / MB / 10) * 10} MB`);

let api;
function win() {
  if (process.platform !== "win32") return null; if (api) return api; const koffi = createRequire(import.meta.url)("koffi"), k = koffi.load("kernel32.dll"), u = koffi.load("user32.dll");
  return (api = { all: k.func("bool __stdcall K32EnumProcesses(void*, uint32, _Out_ uint32*)"), open: k.func("intptr __stdcall OpenProcess(uint32, bool, uint32)"), close: k.func("bool __stdcall CloseHandle(intptr)"), times: k.func("bool __stdcall GetProcessTimes(intptr, _Out_ uint64*, _Out_ uint64*, _Out_ uint64*, _Out_ uint64*)"), size: k.func("bool __stdcall K32GetProcessMemoryInfo(intptr, void*, uint32)"),
    path: k.func("bool __stdcall QueryFullProcessImageNameW(intptr, uint32, void*, _Inout_ uint32*)"), trim: k.func("bool __stdcall K32EmptyWorkingSet(intptr)"), front: u.func("intptr __stdcall GetForegroundWindow()"), owner: u.func("uint32 __stdcall GetWindowThreadProcessId(intptr, _Out_ uint32*)") });
}
const LOOK = 0x1000, TRIM = 0x0100;
function list(w) {
  const ids = Buffer.alloc(4 * 4096), n = [0], out = [], size = Buffer.alloc(72), text = Buffer.alloc(1040); if (!w.all(ids, ids.length, n)) return out;
  for (let i = 0; i < n[0]; i += 4) {
    const pid = ids.readUInt32LE(i), h = pid && w.open(LOOK | TRIM, false, pid); if (!h) continue; // another account's, or Windows' own
    try { const a = [0], b = [0], s = [0], u = [0], len = [520]; size.writeUInt32LE(72, 0); if (w.times(h, a, b, s, u) && w.size(h, size, 72)) { const exe = w.path(h, 0, text, len) ? text.toString("utf16le", 0, len[0] * 2).split("\\").pop().replace(/\.exe$/i, "").toLowerCase() : ""; out.push({ pid, exe, used: (Number(s[0]) + Number(u[0])) / 1e4, bytes: Number(size.readBigUInt64LE(16)) }); } } finally { w.close(h); }
  }
  return out;
}
function inFront(w, all) { const h = w.front(), pid = [0]; if (!h) return ""; w.owner(h, pid); return all.find((p) => p.pid === pid[0])?.exe || ""; }

let working = null, told = null; export const lately = () => told;
/** Frees what it can and says how much more memory is free afterwards. `own` lists FrameNiro's processes. */
export function relieve(own = []) {
  return (working ||= (async () => {
    const w = win(), start = freemem(); let apps = 0; if (w) { const before = list(w); await wait(1200); const after = list(w); for (const p of idleOnes(before, after, inFront(w, after), own)) { const h = w.open(LOOK | TRIM, false, p.pid); if (!h) continue; try { if (w.trim(h)) apps++; } finally { w.close(h); } await wait(4); } await wait(900); } // the pause lets Windows finish and keeps this app's own windows smooth
    return (told = { freed: Math.max(0, freemem() - start), apps, at: Date.now() });
  })().finally(() => (working = null)));
}
let last, use = null, at = 0;
/** What the widget shows. */
export function reading() { if (Date.now() - at > 2500) { const c = cpus(); if (last) use = cpuUse(last, c); last = c; at = Date.now(); } const w = win(); return { cpu: use, memory: Math.round(100 * (1 - freemem() / totalmem())), free: freemem(), top: w ? biggest(list(w)) : null, busy: !!working, freed: told && Date.now() - told.at < 60000 ? told.freed : null }; }
export const top = () => { const w = win(); return w ? biggest(list(w)) : null; };
