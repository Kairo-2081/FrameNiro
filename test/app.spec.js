import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtempSync, readFileSync, rmSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
const root = join(import.meta.dirname, ".."), win = process.platform === "win32", shots = join(root, "test-results", "shots");
let app, page, data; const errors = [];
const windowWith = async (part) => { await expect.poll(() => app.windows().some((w) => w.url().includes(part)), { timeout: 15000 }).toBe(true); return app.windows().find((w) => w.url().includes(part)); };
const addPhoto = async (name) => { const b = readFileSync(join(root, "test/photos", name)).toString("base64"); await page.evaluate(([b, n]) => { begin(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))]), n); }, [b, name]); await expect(page.locator("body")).toHaveAttribute("data-view", "choose", { timeout: 90000 }); await page.waitForTimeout(700); };

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => { mkdirSync(shots, { recursive: true }); data = mkdtempSync(join(tmpdir(), "frameniro-")); const env = { ...process.env, FRAMENIRO_DATA: data }; delete env.NODE_OPTIONS;
  app = await electron.launch({ args: [...(win ? [] : ["--no-sandbox"]), root], env }); page = await app.firstWindow(); page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && !m.text().includes("example.com") && errors.push(m.text())); await expect(page.locator("body")).toHaveAttribute("data-ready", "1", { timeout: 30000 });
  await page.evaluate(() => niro.settings({ idle: false })); }); // nobody touches a test machine, so the idle screen would cover the desktop being checked
test.afterAll(async () => { await app.close(); rmSync(data, { recursive: true, force: true }); });

test("opens on the built-in screen", async () => { await expect(page.locator("#name")).toHaveText("Ridgeline"); await page.waitForTimeout(900); await page.screenshot({ path: join(shots, "home.png") }); });
test("nothing in the app can reach the internet", async () => { expect(await page.evaluate(() => fetch("https://example.com").then(() => "reached", () => "blocked"))).toBe("blocked"); });
test("clock measurements match the real fonts", async () => { const m = await page.evaluate(async () => { const { faceMetrics } = await import("/src/engine/engine.js"), { FACES } = await import("/src/engine/faces.js"); return Object.entries(FACES).map(([k, f]) => [k, f.aspect, faceMetrics(k).line]); }); for (const [k, guess, real] of m) expect(Math.abs(guess - real) / real, `${k}: ${guess} vs ${real}`).toBeLessThan(.12); });
test("a photo with a subject becomes six designs with depth", async () => { await addPhoto("coffee.jpg"); await expect(page.locator("#grid button")).toHaveCount(6); await expect(page.locator("#kinds [aria-checked=true]")).toHaveText("Subject"); await page.screenshot({ path: join(shots, "choose-coffee.png") }); });
test("a landscape uses its skyline", async () => { await page.locator("#back").click(); await addPhoto("rocket.jpg"); await expect(page.locator("#kinds [aria-checked=true]")).toHaveText("Skyline"); await page.screenshot({ path: join(shots, "choose-rocket.png") }); });
test("the clock can be moved, restyled and saved", async () => {
  await page.locator("#grid button").first().click(); await expect(page.locator("#editor")).toBeVisible(); await page.waitForTimeout(700);
  const at = () => page.evaluate(() => { const r = document.querySelector("#canvas .digits").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), a = await at(); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(a[0] + 90, a[1] + 10, { steps: 6 }); await page.mouse.up(); expect((await at())[0] - a[0]).toBeGreaterThan(60);
  await page.getByRole("radio", { name: "Serif" }).click(); await page.locator("#nm").fill("Launch night"); await page.screenshot({ path: join(shots, "editor.png") }); await page.locator("#save").click(); await expect(page.locator("#home")).toBeVisible(); await expect(page.locator("#name")).toHaveText("Launch night"); await expect(page.locator("#status")).toContainText("desktop"); await page.waitForTimeout(900); await page.screenshot({ path: join(shots, "home-saved.png") });
});
test("the cutout can be corrected on a saved screen", async () => {
  await page.locator("#edit").click(); await page.locator("#fix").click(); const c = page.locator("canvas.brush"); await expect(c).toBeVisible({ timeout: 20000 }); const b = await c.boundingBox(); await page.mouse.move(b.x + b.width * .7, b.y + b.height * .3); await page.mouse.down(); await page.mouse.move(b.x + b.width * .8, b.y + b.height * .3, { steps: 5 }); await page.mouse.up(); await page.screenshot({ path: join(shots, "brush.png") });
  await page.locator("#bd").click(); await expect(page.locator("#save")).toBeVisible({ timeout: 30000 }); await page.locator("#save").click(); await expect(page.locator("#home")).toBeVisible();
  const alpha = await page.evaluate(async () => { const s = (await niro.state()).scenes[0], i = new Image(); i.src = `/scenes/${s.id}/cut-s.webp?${s.rev}`; await i.decode(); const k = document.createElement("canvas"); k.width = i.width; k.height = i.height; const g = k.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(i.width * .75, i.height * .3, 1, 1).data[3]; }); expect(alpha).toBeGreaterThan(200);
});
test("the idle screen covers the display and a swipe up closes it", async () => {
  await page.evaluate(() => niro.idleNow()); const w = await windowWith("mode=idle"); await expect(w.locator("body")).toHaveClass(/ready/, { timeout: 15000 }); await w.waitForTimeout(1500); await w.screenshot({ path: join(shots, "idle.png") });
  const { x, y } = await w.evaluate(() => ({ x: innerWidth / 2, y: innerHeight * .8 })); await w.mouse.move(x, y); await w.mouse.down(); await w.mouse.move(x, y - 60, { steps: 4 }); await w.waitForTimeout(400); await w.mouse.up(); await w.waitForTimeout(700); expect(w.isClosed()).toBe(false); // a small nudge springs back
  await w.mouse.move(x, y); await w.mouse.down(); await w.mouse.move(x, y * .3, { steps: 8 }); await w.mouse.up(); await expect.poll(() => w.isClosed(), { timeout: 5000 }).toBe(true);
});
test("Windows shows the screen behind the desktop icons", async () => {
  test.skip(!win, "Windows only"); const w = await windowWith("mode=desktop"); await expect(w.locator("body")).toHaveClass(/ready/, { timeout: 15000 }); expect((await page.evaluate(() => niro.state())).problem).toBeNull(); expect(app.windows().some((x) => x.url().includes("mode=idle"))).toBe(false);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")).minimize()); await page.waitForTimeout(3000);
  execFileSync("powershell", ["-NoProfile", "-Command", `(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 2; Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $i.Save('${join(shots, "windows-desktop.png")}')`]);
  // what a person would see on the desktop has to match what the design draws; icons and the taskbar explain small differences
  const seen = readFileSync(join(shots, "windows-desktop.png")).toString("base64"), drawn = (await w.screenshot()).toString("base64");
  const off = await page.evaluate(async (pics) => { const [a, b] = await Promise.all(pics.map(async (p) => { const i = new Image(); i.src = "data:image/png;base64," + p; await i.decode(); const c = document.createElement("canvas"); c.width = 48; c.height = 30; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, 48, 30); return g.getImageData(0, 0, 48, 27).data; })); let far = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) far++; return far / (a.length / 4); }, [seen, drawn]);
  console.log(`Desktop differs from the design in ${(off * 100).toFixed(1)}% of places`); expect(off).toBeLessThan(.2);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")).restore());
});
test("Windows accepts the matching lock picture", async () => { test.skip(!win, "Windows only"); const r = await page.evaluate(async () => { const { still } = await import("/src/studio/still.js"), { hydrate } = await import("/src/engine/scenes.js"); return niro.lockPicture(await still(hydrate("ridgeline"), 1920, 1080)); }); expect(r).toEqual({ ok: true }); });
const ps = (code) => execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", code], { encoding: "utf8" });
const addWidget = async (kind) => { const all = page.locator("#allw"); if (await all.count()) await all.click(); await page.locator(`[data-add=${kind}]`).click(); await expect(page.locator("#canvas .pick")).toHaveClass(new RegExp(`w-${kind}`)); };
test("widgets can be added, filled and moved", async () => {
  await page.locator("#edit").click(); await page.getByRole("radio", { name: "Widgets" }).click();
  await addWidget("tasks"); for (const t of ["Finish lab report", "Print question paper"]) { await page.getByLabel("Add a task", { exact: true }).fill(t); await page.keyboard.press("Enter"); await expect(page.locator("#canvas .w-tasks")).toContainText(t); }
  await addWidget("contacts"); await page.locator("input[name=name]").fill("Ayesha Khan"); await page.locator("input[name=to]").fill("01712345678"); await page.getByRole("button", { name: "Pin this person" }).click(); await expect(page.locator("#canvas .w-contacts")).toContainText("Ayesha");
  await addWidget("photos"); const photo = readFileSync(join(root, "test/photos/coffee.jpg")).toString("base64"); await app.evaluate(({ ipcMain }, b) => { ipcMain.removeHandler("photos"); ipcMain.handle("photos", () => [Buffer.from(b, "base64")]); }, photo); await page.locator("#addp").click(); await expect(page.locator("#canvas .pic img.on")).toBeVisible();
  await addWidget("music"); await addWidget("notes"); await addWidget("clock"); await page.locator("#city").selectOption("Asia/Tokyo"); await expect(page.locator("#canvas .w-clock")).toContainText("Tokyo");
  const box = () => page.locator("#canvas .w-clock").boundingBox(), a = await box(); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(a.x + a.width / 2 - 70, a.y + a.height / 2 - 70, { steps: 5 }); await page.mouse.up(); const b = await box(); expect(Math.abs(b.x - a.x) + Math.abs(b.y - a.y)).toBeGreaterThan(20);
  await page.waitForTimeout(400); await page.screenshot({ path: join(shots, "widgets-editor.png") }); await page.locator("#save").click(); await expect(page.locator("#home")).toBeVisible(); const look = (await page.evaluate(() => niro.state())).scenes[0].look; expect(look.widgets.map((w) => w.kind)).toEqual(["week", "battery", "tasks", "contacts", "photos", "music", "notes", "clock"]);
});
test("widget buttons work on the idle screen without closing it", async () => {
  await app.evaluate(({ shell }) => { shell.openExternal = async (u) => { globalThis.opened = u; }; }); await page.evaluate(() => niro.idleNow()); const w = await windowWith("mode=idle"); await expect(w.locator("body")).toHaveClass(/ready/, { timeout: 15000 }); await w.waitForTimeout(1200); await w.screenshot({ path: join(shots, "widgets-idle.png") });
  await w.locator(".ts button", { hasText: "Finish lab report" }).click(); await expect(w.locator(".ts .done")).toHaveText("Finish lab report"); expect(w.isClosed()).toBe(false); expect((await page.evaluate(() => niro.state())).board.tasks[0].done).toBe(true);
  await w.locator(".ct button").first().click(); await expect.poll(() => app.evaluate(() => globalThis.opened)).toBe("https://wa.me/8801712345678"); await expect.poll(() => w.isClosed(), { timeout: 5000 }).toBe(true);
});
test("a real Windows notification reaches the widget, without its text", async () => {
  test.skip(!win, "Windows only"); const w = await windowWith("mode=desktop");
  ps(`[void][Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime];[void][Windows.Data.Xml.Dom.XmlDocument,Windows.Data.Xml.Dom.XmlDocument,ContentType=WindowsRuntime];$x=New-Object Windows.Data.Xml.Dom.XmlDocument;$x.LoadXml('<toast><visual><binding template="ToastGeneric"><text>Secret title</text><text>Secret body</text></binding></visual></toast>');[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show([Windows.UI.Notifications.ToastNotification]::new($x))`);
  await expect(w.locator(".w-notes")).toContainText("PowerShell", { timeout: 25000 }); await expect(w.locator(".w-notes")).not.toContainText("Secret");
});
test("a click on the real desktop ticks a task", async () => {
  test.skip(!win, "Windows only"); const w = await windowWith("mode=desktop"); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")).minimize()); ps("(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 2");
  const b = await w.locator(".ts button", { hasText: "Print question paper" }).boundingBox(), k = await w.evaluate(() => devicePixelRatio), x = Math.round((b.x + 14) * k), y = Math.round((b.y + b.height / 2) * k);
  ps(`Add-Type -Name M -Namespace U -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y); [DllImport("user32.dll")] public static extern void mouse_event(int f,int x,int y,int d,int e);'; [U.M]::SetCursorPos(${x},${y}); Start-Sleep -Milliseconds 300; [U.M]::mouse_event(2,0,0,0,0); Start-Sleep -Milliseconds 90; [U.M]::mouse_event(4,0,0,0,0)`);
  await expect.poll(async () => (await page.evaluate(() => niro.state())).board.tasks[1].done, { timeout: 8000 }).toBe(true); ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $i.Save('${join(shots, "windows-widgets.png")}')`);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")).restore());
});
test("a song playing on Windows shows up, and pause really pauses it", async () => {
  test.skip(!win, "Windows only"); const w = await windowWith("mode=desktop");
  await app.evaluate(async ({ BrowserWindow }) => { const p = new BrowserWindow({ show: false, webPreferences: { partition: "player" } }); globalThis.player = p; await p.loadURL("data:text/html,<title>p</title>"); await p.webContents.executeJavaScript(`(async()=>{const r=8000,n=r*40,b=new DataView(new ArrayBuffer(44+n*2)),s=(o,t)=>[...t].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));s(0,'RIFF');b.setUint32(4,36+n*2,true);s(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,r,true);b.setUint32(28,r*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);s(36,'data');b.setUint32(40,n*2,true);for(let i=0;i<n;i++)b.setInt16(44+i*2,Math.sin(i*.2)*5000,true);window.a=new Audio(URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'})));navigator.mediaSession.metadata=new MediaMetadata({title:'Test tone',artist:'FrameNiro'});navigator.mediaSession.setActionHandler('pause',()=>a.pause());navigator.mediaSession.setActionHandler('play',()=>a.play());await a.play()})()`, true); });
  await expect(w.locator(".w-music")).toContainText("Test tone", { timeout: 20000 }); await expect(w.locator(".w-music")).toContainText("FrameNiro"); await page.evaluate(() => niro.media("toggle")); await expect.poll(() => app.evaluate(() => globalThis.player.webContents.executeJavaScript("a.paused")), { timeout: 10000 }).toBe(true); await app.evaluate(() => globalThis.player.destroy());
});
test("settings are kept, and a screen can be deleted", async () => {
  await page.locator("#openSettings").click(); await page.waitForTimeout(300); await page.screenshot({ path: join(shots, "settings.png") }); await page.locator("#s-h24").click(); await page.locator("#s-idleMinutes").selectOption("10"); await page.locator("#s-done").click(); const s = await page.evaluate(() => niro.state()); expect(s.settings.h24).toBe(true); expect(s.settings.idleMinutes).toBe(10);
  await page.locator("#remove").click(); await page.locator("#remove").click(); await expect.poll(async () => (await page.evaluate(() => niro.state())).scenes.length).toBe(0);
});
test("no errors were logged along the way", () => expect(errors).toEqual([]));
