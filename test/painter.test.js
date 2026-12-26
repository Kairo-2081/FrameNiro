import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { mkdtempSync, existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import * as painter from "../src/main/painter.js";
import { FILES, commandFor, progressOf, shapeFor, enoughRoom } from "../src/main/recipe.js";
import { detail, edges, meet, belongs } from "../src/studio/frame.js";
import { unzip } from "../scripts/get-model.mjs";
process.env.FRAMENIRO_DATA ??= "test";
const body = Buffer.from(Array.from({ length: 200000 }, (_, i) => (i * 31) % 251)), sha256 = createHash("sha256").update(body).digest("hex"), bin = join(import.meta.dirname, "helpers", "fake-painter.mjs");

test("the command keeps what a person typed away from the options", () => { const c = commandFor({ dir: "/m", out: "o.png", prompt: "--backend evil; rm -rf /", w: 832, h: 512, seed: 9 }); assert.equal(c[c.indexOf("-p") + 1], "--backend evil; rm -rf /"); assert.equal(c.filter((x) => x === "--backend").length, 1); assert.ok(!c.includes("--mask")); const b = commandFor({ level: "best", dir: "/m", out: "o", prompt: "x", w: 640, h: 384 }); assert.ok(b.includes("--llm") && !b.includes("-m") && b[b.indexOf("--steps") + 1] === "4"); assert.ok(commandFor({ dir: "/m", out: "o", prompt: "x", w: 512, h: 512, init: "a", mask: "b", chip: "graphics" }).join(" ").includes("--backend vulkan0 -i a --strength 0.75 --mask b")); });
test("progress is read from the program's own bar", () => { assert.deepEqual(progressOf("\r  |====>    | 2/5 -  18.15s/it - ETA 00:56"), { done: 2, of: 5 }); assert.deepEqual(progressOf("| 4/5 - 1.2it/s\r| 5/5 - 1.2it/s"), { done: 5, of: 5 }); assert.equal(progressOf("loading 3/4 files"), null); assert.equal(progressOf("| 600/686 - 0.01s/it"), null); });
test("pictures are drawn in a shape the model can manage", () => { assert.deepEqual(shapeFor(16 / 9), { w: 768, h: 448 }); assert.deepEqual(shapeFor(1.6), { w: 704, h: 448 }); assert.deepEqual(shapeFor(NaN), { w: 704, h: 448 }); for (const r of [.3, .6, 1, 1.5, 2.4, 9]) { const { w, h } = shapeFor(r); assert.ok(w % 64 === 0 && h % 64 === 0 && w <= 1024 && h <= 1024); } });
test("every model file is pinned by size and fingerprint", () => { assert.deepEqual(["quick", "best"].map((l) => FILES.filter((f) => f.for.includes(l)).length), [3, 4]); for (const f of FILES) { assert.match(f.sha256, /^[0-9a-f]{64}$/); assert.match(f.url, /^https:\/\/huggingface\.co\//); } assert.ok(!enoughRoom(5e9, 2.2e9) && enoughRoom(6e9, 2.2e9)); });
test("the download carries on where it stopped, and refuses a damaged file", async () => {
  const asked = [], server = createServer((q, r) => { asked.push(q.headers.range); const from = +(q.headers.range?.match(/\d+/)?.[0] || 0), out = q.url === "/bad" ? Buffer.alloc(body.length) : body; r.writeHead(from ? 206 : 200); r.end(out.subarray(from)); }); await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const dir = mkdtempSync(join(tmpdir(), "painter-")), at = `http://127.0.0.1:${server.address().port}`, list = (u) => [{ name: "a.bin", url: at + u, size: body.length, sha256 }];
  painter.setUp({ dir, bin, onChange: () => {}, list: list("/good") }); writeFileSync(join(dir, "a.bin.part"), body.subarray(0, 70000)); assert.ok(Math.abs(painter.status().levels.quick.got - .35) < .001); await painter.fetchModel(); assert.deepEqual(asked, ["bytes=70000-"]); assert.ok(readFileSync(join(dir, "a.bin")).equals(body)); assert.equal(painter.status().ready, true);
  rmSync(join(dir, "a.bin")); painter.setUp({ dir, bin, onChange: () => {}, list: list("/bad") }); await painter.fetchModel(); assert.equal(painter.status().trouble, "wrong"); assert.ok(!existsSync(join(dir, "a.bin")) && !existsSync(join(dir, "a.bin.part")) && !painter.status().ready);
  server.close(); server.closeAllConnections(); await painter.fetchModel(); assert.equal(painter.status().trouble, "offline"); rmSync(dir, { recursive: true, force: true });
});
test("a picture is drawn, can be stopped, and only one is drawn at a time", async () => {
  const dir = mkdtempSync(join(tmpdir(), "painter-")); mkdirSync(dir, { recursive: true }); painter.setUp({ dir, bin, onChange: () => {}, list: [{ name: "m", size: 1 }] }); await assert.rejects(painter.paint({ prompt: "a", w: 256, h: 256 }), /missing/); writeFileSync(join(dir, "m"), "x");
  painter.setUp({ dir, bin, onChange: () => {}, list: [{ name: "m", size: 1 }, { name: "m", size: 1 }] }); const seen = [], png = await painter.paint({ prompt: "a fox", w: 256, h: 256, seed: 2 }, (s) => seen.push(s)); assert.equal(png.toString("latin1", 1, 4), "PNG"); assert.ok(seen.some((s) => s.done === 5 && s.preview)); assert.equal(JSON.parse(readFileSync(join(dir, "pace.json"), "utf8")).quick.chip, "cpu"); assert.ok(!existsSync(join(dir, "work")));
  const slow = painter.paint({ prompt: "slow", w: 256, h: 256 }); await assert.rejects(painter.paint({ prompt: "b", w: 256, h: 256 }), /busy/); setTimeout(painter.cancel, 600); await assert.rejects(slow, /stopped/); assert.equal(painter.status().painting, false); rmSync(dir, { recursive: true, force: true });
});
test("a photo made larger is recognised as holding less detail", () => {
  const w = 512, h = 384, sharp = Float32Array.from({ length: w * h }, (_, i) => { const x = i % w, y = (i / w) | 0; return Math.hypot((x % 40) - 20, (y % 40) - 20) < 13 ? .9 : .15; }), small = sharp.filter((_, i) => i % w < 128 && i / w < 96), at = (x, y) => small[Math.min(95, y) * 128 + Math.min(127, x)];
  const soft = Float32Array.from(sharp, (_, i) => { const x = (i % w) / 4, y = ((i / w) | 0) / 4, a = x | 0, b = y | 0, f = x - a, g = y - b; return (at(a, b) * (1 - f) + at(a + 1, b) * f) * (1 - g) + (at(a, b + 1) * (1 - f) + at(a + 1, b + 1) * f) * g; }); assert.equal(detail(sharp, w, h), 1); assert.ok(detail(soft, w, h) <= .5); assert.equal(detail(new Float32Array(100), 10, 10), 1);
});
test("a redrawn edge takes on the photo's colour at the join", () => { const w = 100, h = 60, real = new Float32Array(w * h * 3).fill(120), made = new Float32Array(w * h * 3).fill(90), o = meet(made, real, w, h, 40); assert.ok(Math.abs(o[(30 * w + 39) * 3] - 120) < 1.5); assert.ok(o[(30 * w) * 3] > 100 && o[(30 * w) * 3] < 110); assert.equal(o[(30 * w + 90) * 3], 90); });
test("a zip file can be opened without extra tools", () => { const z = Buffer.from("UEsDBBQAAAAAAAAAIQCGphA2BQAAAAUAAAAFAAAAYS50eHRoZWxsb1BLAQIUABQAAAAAAAAAIQCGphA2BQAAAAUAAAAFAAAAAAAAAAAAAAAAAAAAAABhLnR4dFBLBQYAAAAAAQABADMAAAAoAAAAAAA=", "base64"); assert.equal(unzip(z)["a.txt"].toString(), "hello"); });
test("sides that turn out dark or odd are turned down", () => { const w = 128, h = 96, quick = new Float32Array(w * h * 3).fill(90), left = (x) => x < 40, dark = quick.map((v, i) => (((i / 3) | 0) % w < 40 ? 12 : v)), grain = quick.map((v, i) => v + ((i * 37) % 41) - 20); assert.equal(belongs(dark, quick, w, h, left), false); assert.equal(belongs(grain, quick, w, h, left), true); assert.equal(belongs(quick, quick, w, h, () => false), true); });
test("busy edges are told apart from plain ones", () => { const w = 200, h = 100, g = Float32Array.from({ length: w * h }, (_, i) => (i % w < 100 ? .5 : ((i * 29) % 17) / 17)), e = edges(g, w, h); assert.equal(e.l, 0); assert.ok(e.r > .02); });
