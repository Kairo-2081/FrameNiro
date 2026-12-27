// The few Windows calls Electron doesn't offer. On other systems every function quietly does nothing.
import { createRequire } from "node:module";
import { screen } from "electron";
const onWindows = process.platform === "win32";
let api;
function win() {
  if (!onWindows) return null; if (api) return api;
  const koffi = createRequire(import.meta.url)("koffi"), u = koffi.load("user32.dll"), sh = koffi.load("shell32.dll"), po = koffi.load("powrprof.dll");
  const POINT = koffi.struct("POINT", { x: "long", y: "long" }); void POINT;
  return (api = {
    find: u.func("intptr __stdcall FindWindowW(str16, str16)"), child: u.func("intptr __stdcall FindWindowExW(intptr, intptr, str16, str16)"),
    send: u.func("intptr __stdcall SendMessageTimeoutW(intptr, uint, uintptr, intptr, uint, uint, _Out_ uintptr*)"), parent: u.func("intptr __stdcall SetParent(intptr, intptr)"),
    tell: u.func("intptr __stdcall SendMessageW(intptr, uint, uintptr, intptr)"), getLong: u.func("intptr __stdcall GetWindowLongPtrW(intptr, int)"), setLong: u.func("intptr __stdcall SetWindowLongPtrW(intptr, int, intptr)"),
    pos: u.func("bool __stdcall SetWindowPos(intptr, intptr, int, int, int, int, uint)"), map: u.func("int __stdcall MapWindowPoints(intptr, intptr, _Inout_ POINT*, uint)"),
    alive: u.func("bool __stdcall IsWindow(intptr)"), layered: u.func("bool __stdcall SetLayeredWindowAttributes(intptr, uint, uint8, uint)"),
    key: u.func("short __stdcall GetAsyncKeyState(int)"), at: u.func("intptr __stdcall WindowFromPoint(POINT)"), cls: u.func("int __stdcall GetClassNameW(intptr, _Out_ uint16*, int)"),
    lock: u.func("bool __stdcall LockWorkStation()"), spi: u.func("bool __stdcall SystemParametersInfoW(uint, uint, str16, uint)"),
    state: sh.func("long __stdcall SHQueryUserNotificationState(_Out_ int*)"), power: po.func("long __stdcall CallNtPowerInformation(int, void*, ulong, _Out_ uint32*, ulong)"),
  });
}
const GWL_STYLE = -16, GWL_EXSTYLE = -20, WS_CHILD = 0x40000000, WS_POPUP = 0x80000000, WS_EX_LAYERED = 0x80000, WS_EX_NOREDIRECTIONBITMAP = 0x200000, NOACTIVATE = 0x10, SHOW = 0x40, NOMOVESIZE = 0x3, WM_DESTROY = 0x2, WM_NCDESTROY = 0x82;

/** Asks Explorer for the layer between the wallpaper and the desktop icons. */
function desktopLayer(w) {
  const progman = w.find("Progman", null); if (!progman) return null;
  w.send(progman, 0x052c, 0xd, 1, 0, 1000, [0]);
  const icons = w.child(progman, 0, "SHELLDLL_DefView", null);
  // Since Windows 11 24H2 the icons and wallpaper are both children of Progman, which draws without its own surface.
  if (icons && Number(w.getLong(progman, GWL_EXSTYLE)) & WS_EX_NOREDIRECTIONBITMAP) return { parent: progman, icons, wallpaper: w.child(progman, 0, "WorkerW", null) };
  for (let h = 0; (h = w.child(0, h, "WorkerW", null)); ) if (w.child(h, 0, "SHELLDLL_DefView", null)) { const next = w.child(0, h, "WorkerW", null); if (next) return { parent: next }; }
  return null;
}
/** When Explorer closes, Windows removes every window inside the desktop. It skips WM_DESTROY and sends only the final
 *  WM_NCDESTROY, which crashes Electron. This sends the missing message first, so the window closes in the usual order. */
function closeInOrder(w, browserWindow, h) {
  let told = false; browserWindow.hookWindowMessage(WM_DESTROY, () => { told = true; });
  browserWindow.hookWindowMessage(WM_NCDESTROY, () => { if (told) return; told = true; w.tell(h, WM_DESTROY, 0, 0); });
}
/** True once Explorer has a desktop to join. */
export const desktopReady = () => { const w = win(); return !!w && !!desktopLayer(w); };
/** Puts a window behind the desktop icons, covering one display. Returns the layer it joined, or null. */
export function placeBehindIcons(browserWindow, display) {
  const w = win(); if (!w) return null; const layer = desktopLayer(w); if (!layer) return null;
  const h = Number(browserWindow.getNativeWindowHandle().readBigInt64LE()), b = screen.dipToScreenRect(null, display.bounds), pt = { x: b.x, y: b.y };
  closeInOrder(w, browserWindow, h); w.setLong(h, GWL_STYLE, (Number(w.getLong(h, GWL_STYLE)) & ~WS_POPUP) | WS_CHILD);
  if (layer.icons) { w.setLong(h, GWL_EXSTYLE, Number(w.getLong(h, GWL_EXSTYLE)) | WS_EX_LAYERED); w.layered(h, 0, 255, 2); }
  w.parent(h, layer.parent); w.map(0, layer.parent, pt, 1);
  w.pos(h, layer.icons || 0, pt.x, pt.y, b.width, b.height, NOACTIVATE | SHOW);
  if (layer.icons && layer.wallpaper) w.pos(layer.wallpaper, h, 0, 0, 0, 0, NOACTIVATE | NOMOVESIZE);
  return layer;
}
export const layerAlive = (layer) => !onWindows || (!!layer && win().alive(layer.parent) && (!layer.icons || win().alive(layer.icons)));
/** Redraws the person's own wallpaper after our windows have gone. */
export const repaintDesktop = () => win()?.spi(0x14, 0, null, 0);
/** True once for each left click that lands on the desktop itself, not on a window over it. */
let held = false;
export function desktopClick() { const w = win(); if (!w) return false; const s = w.key(1), down = (s & 0x8000) !== 0, fresh = (down || (s & 1) !== 0) && !held; held = down; if (!fresh) return false; const p = screen.dipToScreenPoint(screen.getCursorScreenPoint()), h = w.at(p), b = new Uint16Array(64), n = w.cls(h, b, 64); const on = String.fromCharCode(...b.slice(0, n)); if (process.env.FRAMENIRO_DATA) (globalThis.clicks ??= []).push([on, p.x, p.y]); /* for the tests */ return ["SysListView32", "SHELLDLL_DefView", "WorkerW", "Progman"].includes(on); }
export const lockWindows = () => win()?.lock();
/** True while a game, video or presentation fills the screen. */
export function fullscreenApp() { const w = win(); if (!w) return false; const out = [0]; return w.state(out) === 0 && [2, 3, 4].includes(out[0]); }
/** True while some app, such as a video player or a call, has asked Windows to keep the display on. */
export function displayWanted() { const w = win(); if (!w) return false; const out = [0]; return w.power(16, null, 0, out, 4) === 0 && !!(out[0] & 2); }
