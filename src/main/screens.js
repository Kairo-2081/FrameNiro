// The two places a design appears: behind the desktop icons, and full screen when the laptop is idle.
import { BrowserWindow, screen, powerMonitor } from "electron";
import { join } from "node:path";
import { settings } from "./store.js";
import * as win32 from "./win32.js";

const preload = join(import.meta.dirname, "..", "preload.cjs"), URL_ = "frameniro://app/src/player/index.html";
const make = (display, mode, extra) => { const w = new BrowserWindow({ ...display.bounds, frame: false, show: false, skipTaskbar: true, resizable: false, movable: false, minimizable: false, maximizable: false, hasShadow: false, thickFrame: false, roundedCorners: false, backgroundColor: "#17142b", title: "FrameNiro", ...extra, webPreferences: { preload, backgroundThrottling: false, spellcheck: false } }); w.setMenu(null); w.loadURL(`${URL_}?mode=${mode}`); return w; };

let tappable = false; // whether any widget on the desktop has buttons
export const setTappable = (v) => (tappable = v);
let wall = [], cursor, watch, last = {}, asleep = false, problem = null;
export const desktopProblem = () => problem;
export function showDesktop() {
  hideDesktop(false); problem = null; if (!settings().desktop || !settings().current) return;
  for (const display of screen.getAllDisplays()) {
    const w = make(display, "desktop", { focusable: false }), item = { w, display, layer: null }; wall.push(item);
    w.once("ready-to-show", () => { if (w.isDestroyed()) return; w.showInactive(); /* Windows paints nothing in a window that was never shown */ try { item.layer = win32.placeBehindIcons(w, display); if (process.platform === "win32" && !item.layer) throw new Error("Explorer gave no desktop layer"); } catch (e) { problem = e.message; w.destroy(); return; } if (process.platform !== "win32") { w.hide(); return; } w.webContents.send("floor", Math.max(0, display.bounds.y + display.bounds.height - display.workArea.y - display.workArea.height)); });
  }
  cursor = setInterval(() => { const click = tappable && win32.desktopClick(); if (click) nap(false); /* a click on the desktop means it is in view, whatever Windows says about full-screen apps */ if (asleep) return; const p = screen.getCursorScreenPoint(); if (click) for (const { w, display: { bounds: b } } of wall) if (!w.isDestroyed() && p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height) w.webContents.send("tap", (p.x - b.x) / b.width, (p.y - b.y) / b.height); if (p.x === last.x && p.y === last.y) return; last = p; if (settings().calmOnBattery && powerMonitor.isOnBatteryPower()) return; for (const { w, display: { bounds: b } } of wall) if (!w.isDestroyed()) w.webContents.send("point", ((p.x - b.x) / b.width) * 2 - 1, ((p.y - b.y) / b.height) * 2 - 1); }, 33);
  watch = setInterval(() => { nap(win32.fullscreenApp()); if (wall.some((i) => i.layer && !win32.layerAlive(i.layer))) showDesktop(); }, 3000); // Explorer restarted
}
export function hideDesktop(repaint = true) { clearInterval(cursor); clearInterval(watch); const had = wall.length; for (const { w } of wall) if (!w.isDestroyed()) w.destroy(); wall = []; if (had && repaint) win32.repaintDesktop(); }
export function nap(on) { if (on === asleep) return; asleep = on; for (const { w } of wall) if (!w.isDestroyed()) w.webContents.send("sleep", on); }

let idle = [], leaving = false, why = "", ownLock = 0, closing;
export const idleShowing = () => idle.length > 0;
/** `reason` is "idle", "lock" (the shortcut), "welcome" (after Windows' own lock) or "look" (just to see it). Only the first two may lock Windows. */
export function showIdle(reason = "look") {
  if (!settings().current) return; if (idle.length) { if (reason === "welcome") why = reason; return; } leaving = false; why = reason;
  for (const display of screen.getAllDisplays()) { const w = make(display, "idle", { alwaysOnTop: true, fullscreen: true, enableLargerThanScreen: true }); idle.push(w); w.setAlwaysOnTop(true, "screen-saver");
    w.once("ready-to-show", () => { if (w.isDestroyed()) return; w.show(); if (display.id === screen.getPrimaryDisplay().id) w.focus(); }); w.on("closed", () => { if (!leaving) endIdle(); });
    // with the PIN on, switching away counts as leaving, so Alt+Tab or the Start menu can't get past it
    w.on("blur", () => setTimeout(() => { if (idle.length && !leaving && locks() && !idle.some((x) => !x.isDestroyed() && x.isFocused())) endIdle(); }, 60)); }
}
const locks = () => settings().lockAfter && (why === "idle" || why === "lock");
/** Windows has locked. The design is put up now, so it is already there when the person signs back in. */
export function windowsLocked() { nap(true); if (leaving && idle.length) return closeIdle(); if (settings().welcome && Date.now() - ownLock > 5000) showIdle("welcome"); }
export function windowsUnlocked() { nap(false); const w = idle.find((x) => !x.isDestroyed()); if (w) { w.show(); w.focus(); } }
/** Swiping on one display lifts them all. */
export function liftIdle(v, from) { for (const w of idle) if (!w.isDestroyed() && w.webContents !== from) w.webContents.send("lift", v); }
export function endIdle() { if (leaving) return; leaving = true; if (!idle.length || !locks()) return closeIdle(); ownLock = Date.now(); win32.lockWindows(); closing = setTimeout(closeIdle, 2000); /* stays up until Windows has locked, so the desktop never shows in between */ }
function closeIdle() { clearTimeout(closing); for (const w of idle) if (!w.isDestroyed()) w.destroy(); idle = []; }
export function idleDue() { const s = settings(); return s.idle && s.current && !idle.length && !asleep && powerMonitor.getSystemIdleTime() >= s.idleMinutes * 60 && !win32.fullscreenApp() && !win32.displayWanted(); }
export function refresh() { for (const w of [...wall.map((i) => i.w), ...idle]) if (!w.isDestroyed()) w.webContents.send("state"); }
export function feed(d) { for (const w of [...wall.map((i) => i.w), ...idle]) if (!w.isDestroyed()) w.webContents.send("feed", d); }
