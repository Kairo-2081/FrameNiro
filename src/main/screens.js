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
  watch = setInterval(() => { nap(win32.fullscreenApp()); if ((problem || wall.some((i) => i.layer && (i.w.isDestroyed() || !win32.layerAlive(i.layer)))) && win32.desktopReady()) showDesktop(); }, 3000); // Explorer restarted, or had no desktop yet
}
export function hideDesktop(repaint = true) { clearInterval(cursor); clearInterval(watch); const had = wall.length; for (const { w } of wall) if (!w.isDestroyed()) w.destroy(); wall = []; if (had && repaint) win32.repaintDesktop(); }
export function nap(on) { if (on === asleep) return; asleep = on; for (const { w } of wall) if (!w.isDestroyed()) w.webContents.send("sleep", on); }

let idle = [], leaving = false, why = "", ownLock = 0, closing;
export const idleShowing = () => idle.length > 0;
/** One full-screen window. Made hidden, so it can be ready before it's needed. */
function cover(display) {
  const w = make(display, "idle", { alwaysOnTop: true, fullscreen: true, enableLargerThanScreen: true }), item = { w, display, ready: false }; w.setAlwaysOnTop(true, "screen-saver");
  w.once("ready-to-show", () => { item.ready = true; if (idle.includes(w)) reveal(item); }); w.on("closed", () => { if (idle.includes(w) && !leaving) endIdle(); });
  // if the page doesn't answer a key itself, the key still leads out
  w.webContents.on("before-input-event", (_e, k) => { if (k.type === "keyDown" && !["Shift", "Control", "Alt", "Meta"].includes(k.key)) setTimeout(() => { if (idle.includes(w) && !leaving) endIdle(); }, 1500); });
  w.webContents.on("render-process-gone", () => { if (idle.includes(w)) blank(); });
  // with the PIN on, switching away counts as leaving, so Alt+Tab or the Start menu can't get past it
  w.on("blur", () => setTimeout(() => { if (idle.includes(w) && !leaving && locks() && !focused()) endIdle(); }, 60)); return item;
}
const focused = () => idle.some((x) => !x.isDestroyed() && x.isFocused());
function reveal(item) { const { w, display } = item; if (w.isDestroyed()) return; w.show(); if (away) w.webContents.send("sleep", true); check(item); if (display.id === screen.getPrimaryDisplay().id) w.focus(); }
/** Asks the page to prove it's drawing. Not while Windows is locked, because nothing is drawn then. */
let away = false; function check(item) { const { w } = item; if (w.isDestroyed()) return; item.painted = false; w.webContents.send("run", true); setTimeout(() => { if (!item.painted && !away && idle.includes(w) && !leaving) blank(); }, 3500); }
/** The page says it is really drawing. */
export function painted(contents) { for (const i of items) if (!i.w.isDestroyed() && i.w.webContents === contents) i.painted = true; }
/** Nothing is being drawn, for example because the graphics driver failed. Never leave someone in front of a black screen: lock if this was a lock, close if not, and start afresh. */
let items = [], broken = () => {}; export const onBroken = (f) => (broken = f);
function blank() { console.error("The design isn't being drawn."); if (locks()) endIdle(); else { leaving = true; closeIdle(); } broken(); }
/** Keeps a hidden copy ready while the lock key is on, so the design appears at once. */
let spare = [], preparing;
export function prepare() { clearTimeout(preparing); for (const { w } of spare) if (!w.isDestroyed()) w.destroy(); spare = []; if (settings().lockKey && settings().current) preparing = setTimeout(() => { if (!idle.length) spare = screen.getAllDisplays().map(cover); }, 1500); }
/** `reason` is "key" (Win + L), "idle", "lock" (the shortcut), "welcome" (after Windows' own lock) or "look" (just to see it). Only the first three may lock Windows, and "key" always does. */
export function showIdle(reason = "look") {
  if (!settings().current) return; if (idle.length) { if (reason === "welcome") why = reason; return; } leaving = false; why = reason; clearTimeout(preparing);
  const all = screen.getAllDisplays(), fits = spare.length === all.length && spare.every((s, i) => !s.w.isDestroyed() && s.display.id === all[i].id), next = fits ? spare : all.map(cover); if (!fits) for (const { w } of spare) if (!w.isDestroyed()) w.destroy(); spare = [];
  items = next; idle = items.map((i) => i.w); seen(); for (const i of items) if (i.ready) reveal(i);
}
const locks = () => why === "key" || (settings().lockAfter && (why === "idle" || why === "lock"));
/** Win + L, or the laptop's lock key. A second press locks straight away, and so does anything that keeps the design from taking over the keyboard. */
let pressed = 0;
export function lockKey() {
  if (Date.now() - pressed < 400) return; pressed = Date.now(); if (!settings().current) return win32.lockWindows(); if (idle.length) { why = "key"; return endIdle(); }
  showIdle("key"); const mine = idle[0]; setTimeout(() => { if (idle.includes(mine) && !leaving && !focused()) for (const w of idle) { w.show(); w.focus(); } }, 400); setTimeout(() => { if (idle.includes(mine) && !leaving && !focused()) endIdle(); }, 2500);
}
/** Windows has locked. The design is put up now, so it is already there when the person signs back in. */
export function windowsLocked() { away = true; nap(true); seen(); if (idle.length && (leaving || (locks() && !settings().welcome))) { leaving = true; return closeIdle(); } if (settings().welcome && Date.now() - ownLock > 5000) showIdle("welcome"); for (const w of idle) if (!w.isDestroyed()) w.webContents.send("sleep", true); }
export function windowsUnlocked() { away = false; nap(false); seen(); for (const i of items) if (idle.includes(i.w) && !i.w.isDestroyed()) { i.w.webContents.send("sleep", false); check(i); } const w = idle.find((x) => !x.isDestroyed()); if (w) { w.show(); w.focus(); } }
/** Swiping on one display lifts them all. */
export function liftIdle(v, from) { for (const w of idle) if (!w.isDestroyed() && w.webContents !== from) w.webContents.send("lift", v); }
/** The swipe has begun. Locking starts now, behind the animation, so the PIN comes sooner. */
export function leaveIdle() { if (locks()) endIdle(); }
export function endIdle() { if (leaving) return; leaving = true; if (!idle.length || !locks()) return closeIdle(); ownLock = Date.now(); lock(3); }
/** The design stays up until Windows has locked, so the desktop never shows in between. */
function lock(tries) { win32.lockWindows(); closing = setTimeout(() => (tries > 1 ? lock(tries - 1) : closeIdle()), 1000); }
function closeIdle() { clearTimeout(closing); for (const w of idle) if (!w.isDestroyed()) w.destroy(); idle = []; seen(); prepare(); }
/** Whether the person can see the full-screen design. Behind Windows' own lock they can't. */
export const idleSeen = () => idle.length > 0 && !away; let seen = () => {}; export const onSeen = (f) => (seen = f);
export function idleDue(early = 0) { const s = settings(); return s.idle && s.current && !idle.length && !asleep && powerMonitor.getSystemIdleTime() >= s.idleMinutes * 60 - early && !win32.fullscreenApp() && !win32.displayWanted(); }
export function refresh() { for (const w of [...wall.map((i) => i.w), ...idle, ...spare.map((i) => i.w)]) if (!w.isDestroyed()) w.webContents.send("state"); }
export function feed(d) { for (const w of [...wall.map((i) => i.w), ...idle, ...spare.map((i) => i.w)]) if (!w.isDestroyed()) w.webContents.send("feed", d); }
