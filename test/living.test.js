import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PHOTOS } from "../src/engine/photos.js";
import { cleanWorld, PLACES } from "../src/engine/world.js";
import { imagine, lookFor, mix6, IDEAS, MOODS } from "../src/engine/describe.js";
import { READY, GROUPS } from "../src/engine/scenes.js";
import { learn, pieces } from "../src/main/words.js";
const here = existsSync("model/words.onnx"), ask = async (t) => { const { read, near } = await learn("model"); return imagine(t, await read(t), near); };

test("a scene is kept within what can be drawn, whoever wrote it", () => {
  const w = cleanWorld({ place: "<script>", body: 4, colours: ["#fff", "red", "#112233"], stars: 9, size: NaN, seed: "x", extra: 1 }); assert.equal(w.place, PLACES[0]); assert.equal(w.body, "none"); assert.equal(w.colours.length, 6); assert.equal(w.colours[0], "#112233"); assert.equal(w.stars, 1); assert.ok(!("extra" in w)); assert.deepEqual(cleanWorld(w), w); assert.doesNotThrow(() => cleanWorld(null));
});
const MOVING = READY.filter((s) => s.kind === "world");
test("every ready wallpaper is valid and has its own name", () => { assert.equal(READY.length, 39); assert.equal(new Set(READY.map((s) => s.name)).size, 39); for (const g of GROUPS) assert.ok(READY.filter((s) => s.group === g).length >= 3, g); assert.equal(MOVING.length, 6); for (const s of MOVING) { assert.deepEqual(cleanWorld(s.look.world), s.look.world); assert.equal(s.palette.length, 6); } });
test("every ready photograph has its files and names its photographer", () => { assert.equal(PHOTOS.length, 33); for (const p of PHOTOS) { for (const f of p.meta.cut ? ["photo.jpg", "bg-s.jpg", "cut-s.webp", "mask.webp"] : ["photo.jpg", "photo-s.jpg"]) assert.ok(existsSync(`assets/ready/${p.id}/${f}`), `${p.id}/${f}`); assert.ok(p.by && p.page.startsWith("https://commons.wikimedia.org/wiki/File:"), p.id); assert.ok(readFileSync("assets/ready/CREDITS.md", "utf8").includes(p.name), p.name); } });
test("every idea and colour mood can be drawn", () => { for (const p of Object.keys(IDEAS.place)) assert.ok(PLACES.includes(p), p); for (const [k, m] of Object.entries(MOODS)) { assert.equal(m[2].length, 6, k); assert.ok(m[2].every((c) => /^#[0-9a-f]{6}$/.test(c)), k); } for (const l of ["night", "dawn", "day", "dusk"]) for (const h of [0, 60, 120, 200, 280, 340]) assert.ok(mix6([h], l).every((c) => /^#[0-9a-f]{6}$/.test(c))); });
test("the clock turns dark on a bright sky", () => { assert.equal(lookFor(cleanWorld({ place: "hills", colours: ["#cfe6f8", "#e6f0f6", "#ffffff", "#aabbcc", "#224433", "#ffffff"] })).colour, "#224433"); assert.equal(lookFor(MOVING[0].look.world).colour, "#ffffff"); });
test("words are split into the pieces the model knows", () => { const v = new Map(["[CLS]", "[SEP]", "[UNK]", "snow", "##y", "cafe", "!"].map((w, i) => [w, i])); assert.deepEqual(pieces("Snowy café! zzz", v), [0, 3, 4, 5, 6, 2, 1]); });
test("plain descriptions reach the right place", { skip: !here }, async () => {
  for (const [t, place, weather] of [["a snowy pine forest at night", "forest", "snow"], ["cyberpunk city in the rain", "city", "rain"], ["where camels walk", "dunes"], ["a quiet place where camels walk under the stars", "dunes"], ["I feel like I'm floating between the planets", "space"], ["Cox's Bazar at sunset", "ocean"], ["northern lights above a fjord", "lake"], ["cherry blossoms in spring", "hills", "petals"], ["something for a gamer", "neon"], ["soft green gradient", "waves"], ["shiny bubbles", "orbs"], ["climbing Everest", "mountains"], ["fish around a coral reef", "reef"], ["hot air balloons over Cappadocia", "balloons"], ["a nouka on the Padma at sunset", "river"], ["paper lanterns in the night sky", "lanterns"], ["an old fishing boat drifting home", "river"]]) { const r = await ask(t); assert.equal(r.worlds.length, 4); assert.ok(r.worlds.some((w) => w.place === place), `${t}: ${r.worlds.map((w) => w.place)}`); if (weather) assert.equal(r.worlds[0].weather, weather, t); for (const w of r.worlds) assert.deepEqual(cleanWorld(w), w); }
});
test("it says so when it isn't sure, and offers four different places", { skip: !here }, async () => { for (const t of ["my cat", "asdf qwer", "?!"]) { const r = await ask(t); assert.equal(r.unsure, true, t); assert.equal(new Set(r.worlds.map((w) => w.place)).size, 4, t); } });
test("a named colour is really used", { skip: !here }, async () => { const c = (await ask("green abstract waves")).worlds[0].colours[2], [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); assert.ok(g > b, c); const p = (await ask("purple mountains at night")).worlds[0].colours[1], q = [1, 3, 5].map((i) => parseInt(p.slice(i, i + 2), 16)); assert.ok(q[2] > q[1] && q[0] > q[1], p); });
