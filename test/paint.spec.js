// The whole way from a few words to a saved wallpaper, with a stand-in for the picture program so it takes seconds.
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, truncateSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import onnxProto from "onnx-proto";
import { FILES } from "../src/main/recipe.js";
const root = join(import.meta.dirname, ".."), win = process.platform === "win32", shots = join(root, "test-results", "shots"), { onnx } = onnxProto; let app, page, data; const errors = [];
/** A stand-in for the check on finished pictures: it calls a picture unsuitable when it's more green than red. Padded to the real file's size. */
function check(size) {
  const dim = (...d) => ({ tensorType: { elemType: 1, shape: { dim: d.map((v) => ({ dimValue: v })) } } }), ints = (name, ...v) => onnx.AttributeProto.create({ name, type: 7, ints: v });
  const make = (pad) => Buffer.from(onnx.ModelProto.encode(onnx.ModelProto.create({ irVersion: 8, opsetImport: [{ domain: "", version: 13 }], docString: " ".repeat(pad), graph: { name: "g", input: [{ name: "pixel_values", type: dim(1, 3, 384, 384) }], output: [{ name: "logits", type: dim(1, 2) }], initializer: [{ name: "i", dataType: 7, dims: [2], int64Data: [0, 1] }], node: [{ opType: "ReduceMean", input: ["pixel_values"], output: ["m"], attribute: [ints("axes", 2, 3), onnx.AttributeProto.create({ name: "keepdims", type: 2, i: 0 })] }, { opType: "Gather", input: ["m", "i"], output: ["logits"], attribute: [onnx.AttributeProto.create({ name: "axis", type: 2, i: 1 })] }] } })).finish());
  const rough = make(size - 1000); return make(size - 1000 + size - rough.length);
}
test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  mkdirSync(shots, { recursive: true }); data = mkdtempSync(join(tmpdir(), "frameniro-paint-")); const env = { ...process.env, FRAMENIRO_DATA: data, FRAMENIRO_PAINTER: join(root, "test", "helpers", "fake-painter.mjs"), FAKE_LOG: join(data, "asked.log") }; delete env.NODE_OPTIONS;
  app = await electron.launch({ args: [...(win ? [] : ["--no-sandbox"]), root], env }); page = await app.firstWindow(); page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text())); await expect(page.locator("body")).toHaveAttribute("data-ready", "1", { timeout: 30000 }); await page.evaluate(() => niro.settings({ idle: false, asked: true }));
});
test.afterAll(async () => { await app.close(); rmSync(data, { recursive: true, force: true }); });
const install = () => { const dir = join(data, "picture-model"); mkdirSync(dir, { recursive: true }); for (const f of FILES.slice(0, 2)) { writeFileSync(join(dir, f.name), ""); truncateSync(join(dir, f.name), f.size); } writeFileSync(join(dir, FILES[2].name), check(FILES[2].size)); };
const describe = async (t) => { await page.locator("#sayText").fill(t); await page.locator("#sayGo").click(); };

test("a short description is met with questions, and an offer to download the model", async () => {
  await page.locator("#openLiving").click(); await describe("a fox"); await expect(page.locator("#ask h3")).toHaveText("Help me get it right", { timeout: 60000 }); await expect(page.locator("#ask fieldset")).toHaveCount(3); await expect(page.locator("#ask legend").nth(1)).toHaveText("How should the fox appear?");
  await page.locator(".chips button", { hasText: "Cartoon" }).click(); await page.locator(".chips button", { hasText: "Snowy hill" }).click(); await expect(page.locator("#plan")).toContainText("a fox, on a snowy hill, cartoon illustration"); await expect(page.locator("#askFoot .main")).toHaveText("Download 2.2 GB"); await page.waitForTimeout(400); await page.screenshot({ path: join(shots, "ask-download.png") });
});
test("with the model in place it draws, checks the picture and offers six designs", async () => {
  test.setTimeout(240000); install(); await page.locator("#back").click(); await page.locator("#openLiving").click(); await expect(page.locator("#askFoot .main")).toHaveText("Draw it"); await expect(page.locator(".chips [aria-pressed=true]")).toHaveText(["Cartoon", "You choose", "Snowy hill"]); await page.locator("#askFoot .main").click(); await expect(page.locator("body")).toHaveAttribute("data-view", "making"); await expect(page.locator("#stop")).toBeVisible();
  await expect(page.locator("#chooseTitle")).toHaveText("Six screens from your picture", { timeout: 200000 }); await expect(page.locator("#grid button")).toHaveCount(6); await expect(page.locator("#redraw")).toBeVisible(); await page.screenshot({ path: join(shots, "drawn.png") });
  const asked = readFileSync(join(data, "asked.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l)), last = asked.at(-1); expect(last[last.indexOf("-p") + 1]).toContain("a fox, on a snowy hill, cartoon"); expect(last[last.indexOf("--backend") + 1]).toBe("cpu"); expect(+last[last.indexOf("-W") + 1] % 64).toBe(0);
  await page.locator("#grid button").first().click(); await page.locator("#save").click(); await expect(page.locator("#name")).toHaveText("A fox"); const size = await page.evaluate(async () => { const s = (await niro.state()).scenes[0], i = new Image(); i.src = `/scenes/${s.id}/photo.jpg`; await i.decode(); return i.naturalWidth; }); expect(size).toBeGreaterThanOrEqual(1920);
});
test("an unsuitable picture is never shown, and drawing can be stopped", async () => {
  await page.locator("#openLiving").click(); await describe("a green cartoon frog sitting in a forest at night"); await expect(page.locator("#ask h3")).toHaveText("That's clear enough to draw", { timeout: 60000 }); await page.locator("#askFoot .main").click(); await expect(page.locator("#toast")).toContainText("wasn't suitable", { timeout: 60000 }); await expect(page.locator("body")).toHaveAttribute("data-view", "living");
  await describe("a slow cartoon turtle walking in a forest at night"); await expect(page.locator("#plan")).toContainText("turtle"); await page.locator("#askFoot .main").click(); await expect(page.locator("#stage")).toContainText("step", { timeout: 20000 }); await page.screenshot({ path: join(shots, "drawing.png") }); await page.locator("#stop").click(); await expect(page.locator("body")).toHaveAttribute("data-view", "living", { timeout: 15000 }); await expect(page.locator("#plan")).toContainText("turtle");
  await describe("Messi with the world cup"); await expect(page.locator("#toast")).toContainText("real people"); const r = await page.evaluate(() => niro.paint({ text: "a naked man" })); expect(r.problem).toBe("refused");
});
test("a place still moves straight away, and can be drawn as a picture instead", async () => { await describe("snowy mountains at night"); await expect(page.locator("#livingTitle")).toHaveText("Four from your words", { timeout: 60000 }); await page.locator("#askPaint").click(); await expect(page.locator("#plan")).toContainText("snowy mountains at night"); await page.locator("#livingBack, #back").first().click(); });
test("the picture model goes over the sides of a photo", async () => {
  test.setTimeout(300000); if (await page.locator("#back").isVisible()) await page.locator("#back").click(); const b = readFileSync(join(root, "test/photos/coffee.jpg")).toString("base64");
  await page.evaluate(async (b) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))])), c = new OffscreenCanvas(420, 420); c.getContext("2d").drawImage(i, 300, 0, 1200, 1200, 0, 0, 420, 420); begin(await c.convertToBlob({ type: "image/jpeg", quality: .9 }), "cup.jpg"); }, b); await expect(page.locator("body")).toHaveAttribute("data-view", "fit", { timeout: 20000 });
  await expect(page.locator("#againrow")).toBeHidden(); await page.locator("#fitwhole").click(); await expect(page.locator("#fitagain")).toBeChecked(); await page.waitForTimeout(300); await page.screenshot({ path: join(shots, "fit-careful.png") }); await page.locator("#fitgo").click(); await expect(page.locator("body")).toHaveAttribute("data-view", "result", { timeout: 250000 }); await expect(page.locator("#toast")).toBeHidden(); await page.screenshot({ path: join(shots, "fit-careful-result.png") });
  const last = JSON.parse(readFileSync(join(data, "asked.log"), "utf8").trim().split("\n").at(-1)); expect(last).toContain("--mask"); expect(last[last.indexOf("-p") + 1]).toContain("no people"); await page.locator("#back").click();
});
test("the model can be deleted, and nothing went wrong on the way", async () => { await page.evaluate(() => niro.painterRemove()); expect(existsSync(join(data, "picture-model"))).toBe(false); expect((await page.evaluate(() => niro.painter())).ready).toBe(false); expect(errors).toEqual([]); });
