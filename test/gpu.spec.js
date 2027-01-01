// Runs the app the way it runs on a real Windows graphics chip. The usual test route skips Windows' own shader compiler,
// which once took half a minute per scene on a real laptop while every other test passed.
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("wallpapers are ready quickly on Windows' own graphics route", async () => {
  test.skip(process.platform !== "win32", "Windows only"); test.setTimeout(300000); const data = mkdtempSync(join(tmpdir(), "frameniro-")), env = { ...process.env, FRAMENIRO_DATA: data }; delete env.NODE_OPTIONS;
  const app = await electron.launch({ args: ["--use-angle=d3d11-warp", "--ignore-gpu-blocklist", join(import.meta.dirname, "..")], env }), page = await app.firstWindow(); await page.waitForSelector("body[data-ready='1']"); await page.evaluate(() => niro.settings({ asked: true, idle: false, desktop: false })); await page.locator(".coach [data-q]").click();
  expect(await page.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"); return g.getParameter(g.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL); })).toContain("Direct3D11");
  const t = Date.now(); await page.locator("#openLiving").click(); await page.locator("#groups button", { hasText: "Moving" }).click(); await expect(page.locator("#livingGrid .bg canvas").first()).toBeVisible({ timeout: 20000 }); const first = Date.now() - t; await expect(page.locator("#livingGrid .bg canvas")).toHaveCount(6, { timeout: 90000 }); const all = Date.now() - t;
  await page.locator("#ideas button", { hasText: "Northern lights" }).click(); await expect(page.locator("#livingTitle")).toHaveText("Four from your words", { timeout: 15000 }); await expect(page.locator("#livingGrid .bg canvas")).toHaveCount(4, { timeout: 30000 });
  const each = await page.evaluate(async () => { const { World, PLACES } = await import("/src/engine/world.js"), out = {}; for (const place of PLACES) { const t = performance.now(), w = new World({ place, body: "moon", stars: .9, clouds: .5, aurora: .9, weather: "snow" }, { still: true }); await w.ready; out[place] = Math.round(performance.now() - t); w.destroy(); } return out; });
  console.log("PREPARED", JSON.stringify({ first, all, each })); expect(first).toBeLessThan(8000); expect(all).toBeLessThan(45000); for (const [k, ms] of Object.entries(each)) expect(ms, k).toBeLessThan(8000);
  await app.close(); rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
});
