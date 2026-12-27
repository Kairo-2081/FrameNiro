// Runs on its own, because it closes the main window.
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("closing the window frees its page, and opening FrameNiro again brings it back", async () => {
  const data = mkdtempSync(join(tmpdir(), "frameniro-")), env = { ...process.env, FRAMENIRO_DATA: data }; delete env.NODE_OPTIONS;
  const app = await electron.launch({ args: [...(process.platform === "win32" ? [] : ["--no-sandbox"]), join(import.meta.dirname, "..")], env }), first = await app.firstWindow(); await first.waitForSelector("body[data-ready='1']");
  await first.evaluate(() => niro.settings({ current: "ridgeline", asked: true, idle: false, seenTray: true }));
  const studio = () => app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")); return w ? (w.isVisible() ? "open" : "hidden") : "gone"; }), close = () => app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows().find((x) => x.webContents.getURL().includes("studio")).close(); });
  // something unfinished is kept
  await first.evaluate(() => { document.body.dataset.view = "editor"; }); await close(); await expect.poll(studio).toBe("hidden"); await first.waitForTimeout(1000); expect(await studio()).toBe("hidden");
  await app.evaluate(({ app }) => { app.emit("second-instance"); }); await expect.poll(studio).toBe("open"); await first.evaluate(() => { document.body.dataset.view = "home"; });
  await close(); await expect.poll(studio, { timeout: 5000 }).toBe("gone"); await app.evaluate(({ app }) => { app.emit("second-instance"); }); await expect.poll(studio, { timeout: 15000 }).toBe("open");
  const again = app.windows().find((w) => w.url().includes("studio")); await again.waitForSelector("body[data-ready='1']"); await app.close(); rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
});
