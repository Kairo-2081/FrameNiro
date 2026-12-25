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
  app = await electron.launch({ args: [...(win ? [] : ["--no-sandbox"]), root], env }); page = await app.firstWindow(); page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && !m.text().includes("example.com") && errors.push(m.text())); await expect(page.locator("body")).toHaveAttribute("data-ready", "1", { timeout: 30000 }); });
test.afterAll(async () => { await app.close(); rmSync(data, { recursive: true, force: true }); });

test("opens on the built-in screen", async () => { await expect(page.locator("#name")).toHaveText("Ridgeline"); await page.waitForTimeout(900); await page.screenshot({ path: join(shots, "home.png") }); });
test("nothing in the app can reach the internet", async () => { expect(await page.evaluate(() => fetch("https://example.com").then(() => "reached", () => "blocked"))).toBe("blocked"); });
test("clock measurements match the real fonts", async () => { const m = await page.evaluate(async () => { const { faceMetrics } = await import("/src/engine/engine.js"), { FACES } = await import("/src/engine/faces.js"); return Object.entries(FACES).map(([k, f]) => [k, f.aspect, faceMetrics(k).line]); }); for (const [k, guess, real] of m) expect(Math.abs(guess - real) / real, `${k}: ${guess} vs ${real}`).toBeLessThan(.12); });
test("a photo with a subject becomes six designs with depth", async () => { await addPhoto("coffee.jpg"); await expect(page.locator("#grid button")).toHaveCount(6); await expect(page.locator("#kinds [aria-checked=true]")).toHaveText("Subject"); await page.screenshot({ path: join(shots, "choose-coffee.png") }); });
test("a landscape uses its skyline", async () => { await page.locator("#back").click(); await addPhoto("rocket.jpg"); await expect(page.locator("#kinds [aria-checked=true]")).toHaveText("Skyline"); await page.screenshot({ path: join(shots, "choose-rocket.png") }); });
test("the clock can be moved, restyled and saved", async () => {
  await page.locator("#grid button").first().click(); await expect(page.locator("#editor")).toBeVisible(); await page.waitForTimeout(700);
  const at = () => page.evaluate(() => { const r = document.querySelector("#canvas .digits").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), a = await at(); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(a[0] + 90, a[1] + 10, { steps: 6 }); await page.mouse.up(); expect((await at())[0] - a[0]).toBeGreaterThan(60);
  await page.getByRole("radio", { name: "Serif" }).click(); await page.locator("#nm").fill("Launch night"); await page.screenshot({ path: join(shots, "editor.png") }); await page.locator("#save").click(); await expect(page.locator("#home")).toBeVisible(); await expect(page.locator("#name")).toHaveText("Launch night"); await expect(page.locator("#status")).toContainText(win ? "desktop" : "On your desktop"); await page.waitForTimeout(900); await page.screenshot({ path: join(shots, "home-saved.png") });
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
  test.skip(!win, "Windows only"); const w = await windowWith("mode=desktop"); await expect(w.locator("body")).toHaveClass(/ready/, { timeout: 15000 }); expect((await page.evaluate(() => niro.state())).problem).toBeNull();
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")).minimize()); await page.waitForTimeout(3000);
  execFileSync("powershell", ["-NoProfile", "-Command", `(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 2; Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $i.Save('${join(shots, "windows-desktop.png")}')`]);
  // what a person would see on the desktop has to match what the design draws; icons and the taskbar explain small differences
  const seen = readFileSync(join(shots, "windows-desktop.png")).toString("base64"), drawn = (await w.screenshot()).toString("base64");
  const off = await page.evaluate(async (pics) => { const [a, b] = await Promise.all(pics.map(async (p) => { const i = new Image(); i.src = "data:image/png;base64," + p; await i.decode(); const c = document.createElement("canvas"); c.width = 48; c.height = 30; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, 48, 30); return g.getImageData(0, 0, 48, 27).data; })); let far = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) far++; return far / (a.length / 4); }, [seen, drawn]);
  console.log(`Desktop differs from the design in ${(off * 100).toFixed(1)}% of places`); expect(off).toBeLessThan(.2);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")).restore());
});
test("Windows accepts the matching lock picture", async () => { test.skip(!win, "Windows only"); const r = await page.evaluate(async () => { const { still } = await import("/src/studio/still.js"), { hydrate } = await import("/src/engine/scenes.js"); return niro.lockPicture(await still(hydrate("ridgeline"), 1920, 1080)); }); expect(r).toEqual({ ok: true }); });
test("settings are kept, and a screen can be deleted", async () => {
  await page.locator("#openSettings").click(); await page.waitForTimeout(300); await page.screenshot({ path: join(shots, "settings.png") }); await page.locator("#s-h24").click(); await page.locator("#s-idleMinutes").selectOption("10"); await page.locator("#s-done").click(); const s = await page.evaluate(() => niro.state()); expect(s.settings.h24).toBe(true); expect(s.settings.idleMinutes).toBe(10);
  await page.locator("#remove").click(); await page.locator("#remove").click(); await expect.poll(async () => (await page.evaluate(() => niro.state())).scenes.length).toBe(0);
});
test("no errors were logged along the way", () => expect(errors).toEqual([]));
