import { app, BrowserWindow, ipcMain, protocol, session, Tray, Menu, nativeImage, screen, powerMonitor, utilityProcess, dialog, Notification, shell, globalShortcut, clipboard } from "electron";
import { join, extname, normalize } from "node:path";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import * as store from "./store.js";
import * as screens from "./screens.js";
import * as feeds from "./feeds.js";
import * as local from "./local.js";
import { TAPPABLE } from "../engine/layout.js";
import * as memory from "./memory.js";
import { contactLink, fromEditor, nextFocus } from "./rules.js";
import { setLockPicture } from "./lockpicture.js";
import { replaceInfo, replaceLock } from "./replace.js";
import { openPolicy } from "./lockpolicy.js";
import * as painter from "./painter.js";
import { sidesFor, changeFor, shapeFor, SHORT, MEMORY } from "./recipe.js";
import { freemem, totalmem } from "node:os";
import { compose, refuse } from "../engine/brief.js";
import { checks } from "../engine/trouble.js";
import { asText, compose as composeReport, sendReport } from "./report.js";
import { watchUpdates, downloadLink, newsLink } from "./update.js";
import { WORDS as SAY, pickLang } from "../studio/words.js";

if (process.env.FRAMENIRO_DATA) app.setPath("userData", process.env.FRAMENIRO_DATA);
const ROOT = join(import.meta.dirname, "..", ".."), own = (n) => join(ROOT, "assets", "models", n).replace("app.asar", "app.asar.unpacked");
/** Each model's file, and the only input shapes it may be given. */
const MODELS = { cutout: { file: [join(process.resourcesPath || "", "model", "cutout.onnx"), join(ROOT, "model", "cutout.onnx")].find(existsSync), fits: (d) => d.join() === "1,3,1024,1024" }, widen: { file: own("widen.onnx"), fits: (d) => d.join() === "1,4,512,512" }, hd: { file: own("hd.onnx"), fits: (d) => d.length === 4 && d[0] === 1 && d[1] === 3 && d[2] > 0 && d[2] <= 256 && d[3] > 0 && d[3] <= 256 }, check: { get file() { return painter.checker(); }, fits: (d) => d.join() === "1,3,384,384" } };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
protocol.registerSchemesAsPrivileged([{ scheme: "frameniro", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch("disable-component-update");
app.commandLine.appendSwitch("disable-features", "CalculateNativeWinOcclusion"); // a window behind the icons is still in view
app.setAppUserModelId("com.kairo.frameniro");

let studio, tray, quitting = false, worker, workerTimer;

async function serve(req) {
  const path = normalize(decodeURIComponent(new URL(req.url).pathname)).replaceAll("\\", "/"), m = path.match(/^\/scenes\/([^/]+)\/([^/]+)$/), g = path.match(/^\/gallery\/([^/]+)\.jpg$/);
  const file = g ? store.galleryFile(g[1]) : m ? store.sceneFile(m[1], m[2]) : /^\/(src\/(studio|player|engine)|assets)\//.test(path) && !path.includes("..") ? join(ROOT, path) : null;
  if (!file) return new Response(null, { status: 404 });
  try { return new Response(await readFile(file), { headers: { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": m ? "no-cache" : "max-age=3600",
    "content-security-policy": "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; worker-src 'self'; connect-src 'self' blob:; object-src 'none'; base-uri 'none'" } }); } catch { return new Response(null, { status: 404 }); }
}

function openStudio() {
  if (studio && !studio.isDestroyed()) { studio.show(); studio.focus(); return; }
  studio = new BrowserWindow({ width: 1240, height: 800, minWidth: 980, minHeight: 660, show: false, title: "FrameNiro", backgroundColor: "#17151b", icon: join(ROOT, "assets/icon/icon.png"), titleBarStyle: "hidden", titleBarOverlay: { color: "#00000000", symbolColor: "#ffffff", height: 48 }, webPreferences: { preload: join(ROOT, "src", "preload.cjs"), spellcheck: false } });
  studio.setMenu(null); studio.loadURL("frameniro://app/src/studio/index.html"); studio.once("ready-to-show", () => studio.show());
  studio.on("close", (e) => { if (quitting || !store.settings().current) return; e.preventDefault(); tuck(); if (!store.settings().seenTray) { store.updateSettings({ seenTray: true }); if (Notification.isSupported()) new Notification({ title: "FrameNiro is still running", body: "It keeps your screen in place. Open it or quit from the icon near the clock." }).show(); } });
}

/** Closing the window leaves FrameNiro near the clock. The page goes too, which frees its memory, unless something unfinished is open in it. */
async function tuck() { const w = studio; w.hide(); let busy = true; try { busy = painter.status().painting || !["home", "living"].includes(await w.webContents.executeJavaScript("document.body.dataset.view")); } catch { /* keep it */ } if (!busy && tray && !w.isDestroyed() && !w.isVisible()) { editing = []; w.destroy(); if (studio === w) studio = null; needs(); } }

let shortcut = null;
/** The watcher for Win + L runs only while that setting is on. If it ever stops, Win + L goes back to Windows. */
let watcher, watching = false; const release = () => { try { openPolicy()?.(false); } catch { /* Windows has no such setting here */ } };
function watchKey() {
  const want = process.platform === "win32" && !quitting && store.settings().lockKey && !!store.settings().current; if (want === !!watcher) return;
  if (!want) { const w = watcher; watcher = null; watching = false; w.kill(); release(); for (const k of OWN) globalShortcut.unregister(k); return; }
  for (const k of OWN) globalShortcut.register(k, screens.lockKey);
  const w = (watcher = utilityProcess.fork(join(ROOT, "src/main/lockkey.js"), [], { serviceName: "FrameNiro lock key" })), began = Date.now();
  w.on("message", (m) => { if (watcher !== w) return; if (m === "ready") watching = true; if (m === "pressed") setTimeout(screens.lockKey, 120); if (m === "denied") { settingsChanged({ lockKey: false }); } });
  w.on("exit", () => { release(); if (watcher !== w) return; watcher = null; watching = false; setTimeout(watchKey, Date.now() - began < 5000 ? 60000 : 1000); });
}
const OWN = ["F24", "Super+F24"]; // pressed by the watcher, never by a person
let asked = 0; const waiting = new Map();
function runModel(name, tensor, dims) {
  const m = MODELS[name]; if (!m || !(tensor instanceof Float32Array) || !Array.isArray(dims) || !m.fits(dims) || dims.reduce((a, b) => a * b, 1) !== tensor.length) return Promise.reject(new Error("Unknown model or shape")); if (!m.file) return Promise.reject(new Error("The cutout model is missing. Run: npm run model"));
  clearTimeout(workerTimer);
  if (!worker) { const w = (worker = utilityProcess.fork(join(ROOT, "src/main/models.js"), [], { serviceName: "FrameNiro models" })); w.on("message", ({ id, data, error }) => { const p = waiting.get(id); if (!p) return; waiting.delete(id); if (!waiting.size) workerTimer = setTimeout(() => { if (worker === w) worker = null; w.kill(); }, 30000); error ? p[1](new Error(error)) : p[0](data); }); w.on("exit", () => { if (worker === w) worker = null; for (const [id, p] of waiting) if (p[2] === w) { waiting.delete(id); p[1](new Error("The model stopped unexpectedly.")); } }); }
  const w = worker; return new Promise((ok, no) => { const id = ++asked; waiting.set(id, [ok, no, w]); w.postMessage({ id, file: m.file, tensor, dims }); });
}

const facts = () => ({ ...feeds.latest(), ...local.latest() });
const state = () => ({ board: store.board(), feeds: facts(), settings: store.settings(), scenes: store.scenes(), ridgeline: store.ridgelineLook(), problem: screens.desktopProblem(), windows: process.platform === "win32", version: app.getVersion(), shortcut, watching, painter: painter.status(), gentle: !!again, system: system(), update: updates?.found() || null });
/** The language Windows is set to. The pages can't tell, because only English comes with the app. */
const system = () => app.getPreferredSystemLanguages()[0] || "";
/** Starts only the readers that a visible widget, or the one being edited, needs. */
let editing = [], soon = false; // `soon` is just before the design appears by itself, so its widgets are fresh
function needs() {
  const s = store.settings(), look = s.current === "ridgeline" ? store.ridgelineLook() : store.scenes().find((x) => x.id === s.current)?.look, shown = s.current && (s.desktop || screens.idleSeen() || soon) ? (look?.widgets || []).map((w) => w.kind) : [], all = [...shown, ...editing];
  const wants = s.current ? (look?.widgets || []).map((w) => w.kind) : []; feeds.keep(wants.some((k) => k === "music" || k === "notes")); local.keep(wants.some((k) => k === "claude" || k === "system" || k === "boost"));
  feeds.want({ media: all.includes("music"), notes: all.includes("notes") }); local.want({ claude: all.includes("claude"), system: all.includes("system"), boost: all.includes("boost") }); screens.setTappable(shown.some((k) => TAPPABLE.includes(k)));
}
/** Frees memory for the booster widget, or before drawing. */
const free = () => { const p = memory.relieve(app.getAppMetrics().map((m) => m.pid)); local.refresh("boost"); return p.then((r) => { local.refresh("boost"); return r; }); };
function booster() { const s = store.settings(), look = s.current === "ridgeline" ? store.ridgelineLook() : store.scenes().find((x) => x.id === s.current)?.look, w = look?.widgets?.find((x) => x.kind === "boost"); if (w && w.auto !== false && freemem() / totalmem() < .15 && Date.now() - (memory.lately()?.at || 0) > 15 * 60000) free(); }
/** Says so when the focus timer runs out, even if no widget is in view. */
let bell;
function setBell() { clearTimeout(bell); const f = store.board().focus; if (!f?.end) return; const ring = () => { store.board({ ...store.board(), focus: { minutes: f.minutes, end: null, left: null } }); if (Notification.isSupported()) new Notification({ title: "Focus time is over", body: `${f.minutes} minute${f.minutes === 1 ? "" : "s"} done. Take a break.` }).show(); tell(); }; if (f.end <= Date.now()) { store.board({ ...store.board(), focus: { minutes: f.minutes, end: null, left: null } }); return; } bell = setTimeout(ring, f.end - Date.now()); }
/** Reads a description with the language model. The process is closed a minute after the last one, to give its memory back. */
let words, wordsT, wordsN = 0; const WORDS = [join(process.resourcesPath || "", "model"), join(ROOT, "model")].find((d) => existsSync(join(d, "words.onnx")));
const imagine = (text) => read({ text });
function read({ text, extra }) {
  if (!text) return Promise.reject(new Error("Nothing to read")); if (!WORDS) return Promise.reject(new Error("The language model is missing. Run: npm run model")); clearTimeout(wordsT);
  if (!words) { const w = (words = utilityProcess.fork(join(ROOT, "src/main/words.js"), [], { serviceName: "FrameNiro words" })); w.on("exit", () => { if (words === w) words = null; }); }
  const w = words, id = ++wordsN; return new Promise((done, fail) => { const end = () => { w.off("message", hear); w.off("exit", lost); clearTimeout(wordsT); wordsT = setTimeout(() => { if (words === w) words = null; w.kill(); }, 60000); }, hear = (m) => { if (m.id !== id) return; end(); m.error ? fail(new Error(m.error)) : done(m.data); }, lost = () => { end(); fail(new Error("The language model stopped.")); }; w.on("message", hear); w.on("exit", lost); w.postMessage({ id, dir: WORDS, text, extra }); });
}
/** When Windows' graphics fail, FrameNiro starts itself again, at most once in ten minutes, with wallpapers holding still. */
const again = +(process.argv.find((a) => a.startsWith("--again="))?.slice(8) || 0), crashes = [];
function restart() { if (process.env.FRAMENIRO_DATA) { globalThis.restarts = (globalThis.restarts || 0) + 1; return; } if (Date.now() - again < 600000) return; setTimeout(() => { app.relaunch({ args: ["--hidden", `--again=${Date.now()}`] }); app.quit(); }, 4000); }
screens.onBroken(restart); app.on("child-process-gone", (_e, d) => { if (d.type !== "GPU" || d.reason === "clean-exit") return; crashes.push(Date.now()); if (crashes.filter((t) => Date.now() - t < 600000).length === 3) restart(); });
/** The picture model: where it lives, and what the window hears while it works. */
const PICTURES = process.env.FRAMENIRO_DATA ? join(process.env.FRAMENIRO_DATA, "picture-model") : join(process.env.LOCALAPPDATA || app.getPath("userData"), "FrameNiro", "picture-model"), send = (name, d) => { if (studio && !studio.isDestroyed()) studio.webContents.send(name, d); };
painter.setUp({ dir: PICTURES, bin: (!app.isPackaged && process.env.FRAMENIRO_PAINTER) || [join(process.resourcesPath || "", "model", "paint"), join(ROOT, "model", "paint")].find(existsSync) || join(ROOT, "model", "paint"), onChange: () => send("painter", painter.status()) });
/** Looks at a finished picture. When it can't look, the picture isn't shown either. */
async function decent(png) { const b = nativeImage.createFromBuffer(png).resize({ width: 384, height: 384, quality: "good" }).toBitmap(), n = 384 * 384, t = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t[c * n + i] = b[i * 4 + 2 - c] / 127.5 - 1; const [ok, bad] = await runModel("check", t, [1, 3, 384, 384]); return ok > bad; }
/** Fingerprints of the pictures drawn here, because only those can be changed by typing. Nobody's own photo ever can. */
const drawn = new Set(), mark = (b) => createHash("sha256").update(Buffer.from(b)).digest("hex"), KNOWN = /^(stopped|busy|missing|memory)$/;
async function drawing(job, body) {
  const short = () => freemem() < MEMORY[job.level] && !process.env.FRAMENIRO_DATA; if (short()) await free();
  if (short()) { const t = memory.top(); return { problem: "memory", why: `There still isn't enough free memory, even after clearing what was idle. ${t ? `${t.name} is using ${memory.gb(t.bytes)}, so closing it would help most.` : "Close a few apps or browser tabs, then try again."}` }; }
  try {
    const png = await painter.paint(job, (s) => send("painting", s)); if (!(await decent(png))) return { problem: "unsuitable" }; drawn.add(mark(png));
    if (studio && !studio.isDestroyed() && !studio.isFocused() && Notification.isSupported()) { const n = new Notification({ title: "Your wallpaper is ready", body: body.slice(0, 80) }); n.on("click", openStudio); n.show(); } return { png };
  } catch (e) { if (!KNOWN.test(e.message)) console.error(e.message); return { problem: KNOWN.test(e.message) ? e.message : "failed" }; }
}
const tidyWords = (v, n) => String(v ?? "").replace(/[<>()[\]{}\\|]/g, " ").replace(/\s+/g, " ").trim().slice(0, n), seedOf = (v) => Math.abs(Math.floor(+v || 1)) % 2 ** 31;
async function paint({ text, answers, near, seed, ratio, level } = {}) {
  level = level === "best" ? "best" : "quick"; const said = tidyWords(text, 300), extra = Object.fromEntries(Object.entries(answers || {}).filter(([k, v]) => /^[a-z]{1,10}$/.test(k) && typeof v === "string").map(([k, v]) => [k, v.slice(0, 80)])); if (!said) return { problem: "empty" };
  const no = refuse(`${said} ${Object.values(extra).join(" ")}`); if (no) return { problem: "refused", why: no };
  return drawing({ level, prompt: compose(said, extra, near && typeof near === "object" ? near : {}), seed: seedOf(seed), ...shapeFor(+ratio, SHORT[level]) }, said);
}
/** Changes one thing in a picture drawn here and keeps the rest. */
async function alter({ picture, words, seed, ratio } = {}) {
  const said = tidyWords(words, 200); if (!said) return { problem: "empty" }; const no = refuse(said); if (no) return { problem: "refused", why: no }; if (!(picture?.byteLength < 2e7) || !drawn.has(mark(picture))) return { problem: "notours" };
  const shape = shapeFor(+ratio, SHORT.best), k = 400 / Math.max(shape.w, shape.h), ref = nativeImage.createFromBuffer(Buffer.from(picture)).resize({ width: Math.round((shape.w * k) / 16) * 16, height: Math.round((shape.h * k) / 16) * 16, quality: "best" }).toPNG(); // a small copy is enough to follow, and much faster
  return drawing({ level: "best", prompt: changeFor(said), seed: seedOf(seed), ref, ...shape }, said);
}
const tell = () => { needs(); if (studio && !studio.isDestroyed()) studio.webContents.send("state"); screens.refresh(); menu(); };
function settingsChanged(patch) { const before = { ...store.settings() }, s = store.updateSettings(patch); if (before.desktop !== s.desktop || !before.current !== !s.current) screens.showDesktop(); if (before.lockKey !== s.lockKey || !before.current !== !s.current) { watchKey(); screens.prepare(); } if (before.startWithWindows !== s.startWithWindows || !before.current !== !s.current) login(); tell(); return s; }
/** Tells the person once about each new version. After that it waits quietly in the window and by the clock. */
const TEST_SLOW = !app.isPackaged && +process.env.FRAMENIRO_SLOW, TEST_FEED = !app.isPackaged && process.env.FRAMENIRO_RELEASE, updates = app.isPackaged || TEST_FEED ? watchUpdates({ have: app.getVersion(), ...(TEST_FEED ? { url: TEST_FEED } : {}), wanted: () => store.settings().updates, onFound: (v) => {
  if (store.settings().told !== v && store.settings().updates) { store.updateSettings({ told: v }); const t = SAY[pickLang(store.settings().lang, system())].update; if (Notification.isSupported()) { const n = new Notification({ title: t.note(v), body: t.noteText }); n.on("click", showUpdate); n.show(); showing = n; } } tell(); } }) : null;
let showing, wantsUpdate = false; // the notification is kept, or its click can be lost
/** How this laptop is really set up, for Troubleshoot. Asks Windows, not just the settings. */
async function checkup() {
  if (TEST_SLOW) await new Promise((r) => setTimeout(r, TEST_SLOW)); const s = store.settings(), info = await replaceInfo(), win = process.platform === "win32", name = s.current === "ridgeline" ? "Ridgeline" : store.scenes().find((x) => x.id === s.current)?.name || "";
  const start = s.startWithWindows && (!win || !app.isPackaged || !s.current || app.getLoginItemSettings({ args: ["--hidden"] }).executableWillLaunchAtLogin);
  return { windows: win, current: !!s.current, name, desktop: s.desktop, problem: !!screens.desktopProblem(), idle: s.idle, idleMinutes: s.idleMinutes, screenOff: info.screenOff, welcome: s.welcome, replaced: info.on, lockKey: s.lockKey, watching, start, gentle: !!again };
}
/** The setup as plain lines, for a report. The screen's name stays out, because a person typed it. */
async function setupLines() { const f = await checkup(), T = SAY.en.trouble; return checks({ ...f, name: "A screen" }).map((c) => { const t = T.checks[c.id][c.state]; return `${T.state[c.state]}: ${(typeof t === "function" ? t(c.n) : t)[0]}`; }); }
const reportOf = async (d) => composeReport({ text: d?.text, contact: d?.contact, setup: d?.setup === true }, { version: app.getVersion(), windows: process.getSystemVersion(), lines: d?.setup === true ? await setupLines() : [] });
function showUpdate() { wantsUpdate = true; openStudio(); send("show-update"); }

function login() { if (process.platform === "win32" && app.isPackaged) app.setLoginItemSettings({ openAtLogin: store.settings().startWithWindows && !!store.settings().current, args: ["--hidden"] }); }

function menu() {
  if (!tray) return; const s = store.settings();
  const fresh = updates?.found(); tray.setContextMenu(Menu.buildFromTemplate([...(fresh ? [{ label: `Get FrameNiro ${fresh}`, click: showUpdate }, { type: "separator" }] : []), { label: "Open FrameNiro", click: openStudio }, { label: "Show the idle screen now", enabled: !!s.current, click: () => setTimeout(() => screens.showIdle("look"), 400) }, { type: "separator" },
    { label: "On my desktop", type: "checkbox", checked: s.desktop, enabled: !!s.current, click: (i) => settingsChanged({ desktop: i.checked }) }, { label: "When the laptop is idle", type: "checkbox", checked: s.idle, click: (i) => settingsChanged({ idle: i.checked }) }, { type: "separator" }, { label: "Quit FrameNiro", click: () => { quitting = true; app.quit(); } }]));
}

app.on("second-instance", openStudio);
app.on("before-quit", () => { quitting = true; painter.stopFetching(); painter.cancel(); watchKey(); feeds.stop(); screens.hideDesktop(); });
app.on("window-all-closed", () => { if (!store.settings().current || !tray) app.quit(); });
app.on("web-contents-created", (_e, c) => { c.setWindowOpenHandler(() => ({ action: "deny" })); c.on("will-navigate", (e, url) => { if (!url.startsWith("frameniro://app/")) e.preventDefault(); }); });

app.whenReady().then(() => {
  protocol.handle("frameniro", serve);
  // The app's pages have no reason to go online, so they can't. Only painter.js can, to fetch the picture model when asked, update.js, to ask for the latest version number, and report.js, to send a report when asked.
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(frameniro|blob|data|devtools|file):/.test(d.url) }));
  session.defaultSession.setSpellCheckerEnabled(false); session.defaultSession.setSpellCheckerDictionaryDownloadURL("http://127.0.0.1:9/");
  session.defaultSession.setPermissionRequestHandler((_c, _p, cb) => cb(false));
  const fromApp = (e) => { if (!e.senderFrame?.url.startsWith("frameniro://app/")) throw new Error("Not allowed"); };
  const on = (name, f) => ipcMain.handle(name, (e, ...a) => { fromApp(e); return f(...a, e); });
  on("state", () => state());
  on("settings", (patch) => settingsChanged(patch));
  on("model", (name, tensor, dims) => runModel(name, tensor, dims));
  on("imagine", (text) => imagine(String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 200)));
  on("painter", () => painter.status());
  on("painter-fetch", (level) => { painter.fetchModel(level); }); on("painter-stop", () => painter.stopFetching()); on("painter-remove", () => painter.removeModel()); on("paint-stop", () => painter.cancel());
  on("paint", (want) => paint(want)); on("alter", (want) => alter(want)); on("felt", (level, change, seconds) => painter.felt(level, !!change, +seconds));
  on("sides", async (picture, mask, w, h, about) => { about = String(about ?? "").replace(/[<>()[\]{}\\|]/g, " ").trim().slice(0, 120); if (!about || refuse(about)) throw new Error("Not allowed"); if (![w, h].every((v) => Number.isInteger(v) && v >= 256 && v <= 1024 && v % 64 === 0) || !(picture?.byteLength < 1e7 && mask?.byteLength < 1e7)) throw new Error("Wrong shape"); if (freemem() < MEMORY.quick && !process.env.FRAMENIRO_DATA) await free(); return painter.paint({ prompt: sidesFor(about), init: picture, mask, strength: .65, w, h, seed: 7 }, (s) => send("painting", { ...s, preview: null })); });
  on("shown", (e) => !!BrowserWindow.fromWebContents(e.sender)?.isVisible());
  on("painted", (e) => screens.painted(e.sender));
  on("save", (scene, files) => { const s = store.saveScene(scene, files); tell(); return s; });
  on("look", (look) => { store.ridgelineLook(look); tell(); });
  on("remove", (id) => { store.removeScene(id); if (!store.settings().current) screens.showDesktop(); tell(); });
  on("board", (b) => { const r = store.board(fromEditor(b, store.board())); tell(); return r; });
  on("task", (id) => { const b = store.board(); store.board({ ...b, tasks: b.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }); tell(); });
  on("media", (cmd) => feeds.send(cmd));
  on("due", (id) => { const b = store.board(); store.board({ ...b, due: b.due.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }); tell(); });
  on("contact", (id) => { const url = contactLink(store.board().contacts.find((c) => c.id === id)); if (url) shell.openExternal(url); return !!url; });
  on("boost", () => free()); on("focus", (act, minutes) => { store.board({ ...store.board(), focus: nextFocus(store.board().focus, act, minutes, Date.now()) }); setBell(); tell(); });
  on("app", async (id) => { const a = store.board().apps.find((x) => x.id === id); return a ? !(await shell.openPath(a.path)) : false; });
  on("add-app", async () => {
    const menuDir = join(process.env.ProgramData || "", "Microsoft", "Windows", "Start Menu", "Programs"), r = await dialog.showOpenDialog(studio, { title: "Choose an app", ...(existsSync(menuDir) ? { defaultPath: menuDir } : {}), properties: ["openFile", "noResolveAliases", "dontAddToRecent"], filters: [{ name: "Apps", extensions: ["lnk", "exe", "url"] }] }); if (r.canceled) return store.board();
    const path = r.filePaths[0], b = store.board(); let pic = null; try { const i = await app.getFileIcon(path, { size: "large" }); if (!i.isEmpty()) pic = i.toDataURL(); } catch { /* its initials are shown instead */ }
    const saved = store.board({ ...b, apps: [...b.apps, { id: randomUUID(), name: path.split(/[\\/]/).pop().replace(/\.(lnk|exe|url)$/i, ""), path, icon: pic }] }); tell(); return saved; });
  on("photo", (bytes) => store.addPhoto(bytes));
  on("photos", async () => { const r = await dialog.showOpenDialog(studio, { title: "Choose photos", properties: ["openFile", "multiSelections"], filters: [{ name: "Photos", extensions: ["jpg", "jpeg", "png", "webp", "avif", "bmp", "heic", "heif"] }] }); return r.canceled ? [] : Promise.all(r.filePaths.slice(0, 30).map((f) => readFile(f))); });
  on("editing", (kinds) => { editing = Array.isArray(kinds) ? kinds : []; needs(); });
  on("allow-notes", () => { shell.openExternal("ms-settings:privacy-notifications"); });
  on("retry-feeds", () => feeds.again());
  on("report-setup", async () => [`FrameNiro ${app.getVersion()}, Windows ${process.getSystemVersion()}`, ...(await setupLines())]); on("report-copy", async (d) => clipboard.writeText(asText(await reportOf(d))));
  on("report-send", async (d) => { const own = !app.isPackaged && process.env.FRAMENIRO_REPORTS; if (!own && !app.isPackaged) return { problem: "service" }; return sendReport(await reportOf(d), own || undefined); });
  on("update-look", async () => (updates ? { ...(await updates.look()) } : { version: null }));
  on("update-get", (what) => { const url = (what === "news" ? newsLink : downloadLink)(updates?.found() || ""); if (url) shell.openExternal(url); return !!url; });
  on("update-wanted", () => { const w = wantsUpdate; wantsUpdate = false; return w; });
  on("checkup", () => checkup()); on("start-on", () => { const s = settingsChanged({ startWithWindows: true }); login(); return s; });
  on("hear", (text, extra) => read({ text: tidyWords(text, 200), extra: (Array.isArray(extra) ? extra : []).slice(0, 60).map((x) => ({ id: String(x?.id).slice(0, 20), say: [String(x?.say?.[0] ?? "").slice(0, 120)] })) }));
  on("again", () => { if (process.env.FRAMENIRO_DATA) { globalThis.restarts = (globalThis.restarts || 0) + 1; return; } app.relaunch({ args: [] }); quitting = true; app.quit(); });
  on("lock-settings", () => { shell.openExternal("ms-settings:lockscreen"); });
  on("replace-info", () => replaceInfo());
  on("replace", async (on, minutes, key) => {
    if (on !== true) { settingsChanged({ lockKey: false }); return !(await replaceLock({ page: false, key: false })).page; }
    const now = await replaceLock({ page: true, ...(key === true ? { key: true } : {}) }); if (now.page) settingsChanged({ idle: true, idleMinutes: minutes, lockAfter: true, welcome: true, startWithWindows: true, ...(key === true ? { lockKey: now.key } : {}) }); return now.page; });
  on("lock-key", async (on) => { if (on !== true) { settingsChanged({ lockKey: false }); await replaceLock({ key: false }); return true; } const ok = (await replaceLock({ key: true })).key; if (ok) settingsChanged({ lockKey: true }); return ok; });
  on("lock-picture", (bytes) => setLockPicture(bytes));
  on("display", () => { const d = screen.getPrimaryDisplay(); return { w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) }; });
  on("idle-now", () => screens.showIdle("look"));
  on("leaving", () => screens.leaveIdle());
  on("idle-end", () => screens.endIdle());
  on("lift", (v, e) => screens.liftIdle(v, e.sender));
  on("pick", async () => { const r = await dialog.showOpenDialog(studio, { title: "Choose a photo", properties: ["openFile"], filters: [{ name: "Photos", extensions: ["jpg", "jpeg", "png", "webp", "avif", "bmp", "heic", "heif"] }] }); if (r.canceled) return null; return { name: r.filePaths[0].split(/[\\/]/).pop(), bytes: await readFile(r.filePaths[0]) }; });

  const icon = nativeImage.createFromPath(join(ROOT, "assets/icon/tray.png")); try { tray = new Tray(icon); tray.setToolTip("FrameNiro"); tray.on("click", openStudio); menu(); } catch { tray = null; }
  for (const e of ["display-added", "display-removed", "display-metrics-changed"]) screen.on(e, () => { clearTimeout(resize); resize = setTimeout(() => { screens.showDesktop(); screens.prepare(); }, 1200); });
  powerMonitor.on("lock-screen", screens.windowsLocked); powerMonitor.on("unlock-screen", screens.windowsUnlocked);
  shortcut = ["Control+Alt+L", "Control+Alt+Shift+L"].find((k) => globalShortcut.register(k, () => screens.showIdle("lock"))) || null;
  screens.onSeen(needs); setInterval(booster, 60000); setTimeout(() => updates?.tick(), TEST_FEED ? 500 : 30000); setInterval(() => updates?.tick(), 1800000); setInterval(() => { const next = screens.idleDue(12); if (next !== soon) { soon = next; needs(); } if (screens.idleDue()) screens.showIdle("idle"); }, 5000);
  const share = () => { const d = facts(); screens.feed(d); if (studio && !studio.isDestroyed()) studio.webContents.send("feed", d); }; feeds.onFeed(share); local.onChange(share); setBell(); store.sweepGallery(); needs();
  login(); if (store.settings().lockKey) release(); watchKey(); screens.prepare(); screens.showDesktop(); if (process.argv.includes("--hidden") && !again && store.settings().welcome) screens.showIdle("welcome"); if (!process.argv.includes("--hidden") || !store.settings().current) openStudio();
});
let resize;
