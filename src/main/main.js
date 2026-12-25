import { app, BrowserWindow, ipcMain, protocol, session, Tray, Menu, nativeImage, screen, powerMonitor, utilityProcess, dialog, Notification } from "electron";
import { join, extname, normalize } from "node:path";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import * as store from "./store.js";
import * as screens from "./screens.js";
import { setLockPicture } from "./lockpicture.js";

if (process.env.FRAMENIRO_DATA) app.setPath("userData", process.env.FRAMENIRO_DATA);
const ROOT = join(import.meta.dirname, "..", ".."), MODEL = [join(process.resourcesPath || "", "model", "cutout.onnx"), join(ROOT, "model", "cutout.onnx")].find(existsSync);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
protocol.registerSchemesAsPrivileged([{ scheme: "frameniro", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch("disable-component-update");
app.setAppUserModelId("com.kairo.frameniro");

let studio, tray, quitting = false, worker, workerTimer;

async function serve(req) {
  const path = normalize(decodeURIComponent(new URL(req.url).pathname)).replaceAll("\\", "/"), m = path.match(/^\/scenes\/([^/]+)\/([^/]+)$/);
  const file = m ? store.sceneFile(m[1], m[2]) : /^\/(src\/(studio|player|engine)|assets)\//.test(path) && !path.includes("..") ? join(ROOT, path) : null;
  if (!file) return new Response(null, { status: 404 });
  try { return new Response(await readFile(file), { headers: { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": m ? "no-cache" : "max-age=3600",
    "content-security-policy": "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; worker-src 'self'; connect-src 'self' blob:; object-src 'none'; base-uri 'none'" } }); } catch { return new Response(null, { status: 404 }); }
}

function openStudio() {
  if (studio && !studio.isDestroyed()) { studio.show(); studio.focus(); return; }
  studio = new BrowserWindow({ width: 1240, height: 800, minWidth: 980, minHeight: 660, show: false, title: "FrameNiro", backgroundColor: "#e9e7f0", icon: join(ROOT, "assets/icon/icon.png"), titleBarStyle: "hidden", titleBarOverlay: { color: "#00000000", symbolColor: "#211d3b", height: 48 }, webPreferences: { preload: join(ROOT, "src", "preload.cjs"), spellcheck: false } });
  studio.setMenu(null); studio.loadURL("frameniro://app/src/studio/index.html"); studio.once("ready-to-show", () => studio.show());
  studio.on("close", (e) => { if (quitting || !store.settings().current) return; e.preventDefault(); studio.hide(); if (!store.settings().seenTray) { store.updateSettings({ seenTray: true }); if (Notification.isSupported()) new Notification({ title: "FrameNiro is still running", body: "It keeps your screen in place. Open it or quit from the icon near the clock." }).show(); } });
}

function cutout(tensor) {
  if (!MODEL) return Promise.reject(new Error("The cutout model is missing. Run: npm run model"));
  clearTimeout(workerTimer); worker ??= utilityProcess.fork(join(ROOT, "src/main/cutout.js"), [], { serviceName: "FrameNiro cutout" }); const w = worker;
  return new Promise((ok, no) => { const end = (f, v) => { w.off("message", got); w.off("exit", gone); clearTimeout(workerTimer); workerTimer = setTimeout(() => { w.kill(); if (worker === w) worker = null; }, 30000); f(v); };
    const got = (m) => (m.error ? end(no, new Error(m.error)) : end(ok, m.mask)), gone = () => { worker = null; end(no, new Error("The cutout stopped unexpectedly.")); }; w.on("message", got); w.on("exit", gone); w.postMessage({ model: MODEL, tensor }); });
}

const state = () => ({ settings: store.settings(), scenes: store.scenes(), ridgeline: store.ridgelineLook(), problem: screens.desktopProblem(), windows: process.platform === "win32", version: app.getVersion() });
const tell = () => { if (studio && !studio.isDestroyed()) studio.webContents.send("state"); screens.refresh(); menu(); };
function settingsChanged(patch) { const before = { ...store.settings() }, s = store.updateSettings(patch); if (before.desktop !== s.desktop || !before.current !== !s.current) screens.showDesktop(); if (before.startWithWindows !== s.startWithWindows || !before.current !== !s.current) login(); tell(); return s; }
function login() { if (process.platform === "win32" && app.isPackaged) app.setLoginItemSettings({ openAtLogin: store.settings().startWithWindows && !!store.settings().current, args: ["--hidden"] }); }

function menu() {
  if (!tray) return; const s = store.settings();
  tray.setContextMenu(Menu.buildFromTemplate([{ label: "Open FrameNiro", click: openStudio }, { label: "Show the idle screen now", enabled: !!s.current, click: () => setTimeout(screens.showIdle, 400) }, { type: "separator" },
    { label: "On my desktop", type: "checkbox", checked: s.desktop, enabled: !!s.current, click: (i) => settingsChanged({ desktop: i.checked }) }, { label: "When the laptop is idle", type: "checkbox", checked: s.idle, click: (i) => settingsChanged({ idle: i.checked }) }, { type: "separator" }, { label: "Quit FrameNiro", click: () => { quitting = true; app.quit(); } }]));
}

app.on("second-instance", openStudio);
app.on("before-quit", () => { quitting = true; screens.hideDesktop(); });
app.on("window-all-closed", () => { if (!store.settings().current || !tray) app.quit(); });
app.on("web-contents-created", (_e, c) => { c.setWindowOpenHandler(() => ({ action: "deny" })); c.on("will-navigate", (e, url) => { if (!url.startsWith("frameniro://app/")) e.preventDefault(); }); });

app.whenReady().then(() => {
  protocol.handle("frameniro", serve);
  // FrameNiro has no reason to go online, so nothing in it can.
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(frameniro|blob|data|devtools|file):/.test(d.url) }));
  session.defaultSession.setSpellCheckerEnabled(false); session.defaultSession.setSpellCheckerDictionaryDownloadURL("http://127.0.0.1:9/");
  session.defaultSession.setPermissionRequestHandler((_c, _p, cb) => cb(false));
  const fromApp = (e) => { if (!e.senderFrame?.url.startsWith("frameniro://app/")) throw new Error("Not allowed"); };
  const on = (name, f) => ipcMain.handle(name, (e, ...a) => { fromApp(e); return f(...a, e); });
  on("state", () => state());
  on("settings", (patch) => settingsChanged(patch));
  on("cutout", (tensor) => cutout(tensor));
  on("save", (scene, files) => { const s = store.saveScene(scene, files); tell(); return s; });
  on("look", (look) => { store.ridgelineLook(look); tell(); });
  on("remove", (id) => { store.removeScene(id); if (!store.settings().current) screens.showDesktop(); tell(); });
  on("lock-picture", (bytes) => setLockPicture(bytes));
  on("display", () => { const d = screen.getPrimaryDisplay(); return { w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) }; });
  on("idle-now", () => screens.showIdle());
  on("idle-end", () => screens.endIdle());
  on("lift", (v, e) => screens.liftIdle(v, e.sender));
  on("pick", async () => { const r = await dialog.showOpenDialog(studio, { title: "Choose a photo", properties: ["openFile"], filters: [{ name: "Photos", extensions: ["jpg", "jpeg", "png", "webp", "avif", "bmp"] }] }); if (r.canceled) return null; return { name: r.filePaths[0].split(/[\\/]/).pop(), bytes: await readFile(r.filePaths[0]) }; });

  const icon = nativeImage.createFromPath(join(ROOT, "assets/icon/tray.png")); try { tray = new Tray(icon); tray.setToolTip("FrameNiro"); tray.on("click", openStudio); menu(); } catch { tray = null; }
  for (const e of ["display-added", "display-removed", "display-metrics-changed"]) screen.on(e, () => { clearTimeout(resize); resize = setTimeout(screens.showDesktop, 1200); });
  powerMonitor.on("lock-screen", () => screens.nap(true)); powerMonitor.on("unlock-screen", () => screens.nap(false));
  setInterval(() => { if (screens.idleDue()) screens.showIdle(); }, 5000);
  login(); screens.showDesktop(); if (!process.argv.includes("--hidden") || !store.settings().current) openStudio();
});
let resize;
