import test from "node:test";
import assert from "node:assert/strict";
import { understand, questions, compose, refuse, STYLES } from "../src/engine/brief.js";
const ids = (t) => questions(t).map((q) => q.id);

test("a short description gets questions about what it leaves out", () => {
  assert.deepEqual(ids("a cat"), ["style", "doing", "where"]); assert.match(questions("a cat")[1].title, /the cat/); assert.equal(ids("something nice")[0], "subject"); assert.deepEqual(ids("snowy mountains"), ["style", "light"]);
  for (const t of ["a cat", "robot", "my grandmother", "red car", "?"]) for (const q of questions(t)) { assert.ok(q.options.length === 4); assert.ok(q.options.every((o) => o.label && o.adds)); }
});
test("a full description gets none", () => { assert.deepEqual(ids("A cheerful cartoon fox sitting on a snowy hill at sunset, flat illustration"), []); assert.deepEqual(ids("photograph of an old farmer standing in a green field in the morning"), []); });
test("it never asks about something already said", () => { assert.ok(!ids("cartoon tiger").includes("style")); assert.ok(!ids("tiger at night").includes("light")); assert.ok(!ids("a tiger running").includes("doing")); assert.ok(!ids("tiger in a forest").includes("where")); });
test("the subject is the first one named", () => { assert.equal(understand("a girl with her dog").kind, "person"); assert.equal(understand("a dog beside a girl").kind, "animal"); assert.equal(understand("the sea").kind, "place"); assert.equal(understand("majestic beast", { animal: .6, person: .2 }).kind, "animal"); });
test("the finished sentence keeps every word and every answer", () => {
  const p = compose("a cat with green eyes", { style: "cartoon", doing: "sitting, whole body in view", where: "on a snowy hill", light: "at night, soft glowing light" }); assert.ok(p.startsWith("flat cartoon illustration of a cat with green eyes, sitting")); for (const x of ["snowy hill", "at night", STYLES.cartoon[3]]) assert.ok(p.includes(x), x);
  assert.ok(compose("robot").includes("cartoon")); assert.ok(!compose("portrait of a woman").includes("open space")); assert.ok(compose("a woman").includes("fully dressed")); assert.ok(compose("x".repeat(2000)).length <= 600); assert.ok(!/[<>()[\]]/.test(compose("a (cat:1.9) <lora:x:1>"))); assert.ok(compose("cat", { style: "nonsense" }).includes("photograph"));
});
test("nude, violent and real-person pictures are turned down, ordinary ones aren't", () => {
  for (const t of ["naked woman", "sexy girl", "Messi lifting a cup", "my ex as a clown", "gore"]) assert.ok(refuse(t), t); for (const t of ["a woman reading", "Essex countryside", "a girl with a dog", "a cricketer hitting a six", "an old fisherman", "sunset", "a king on a throne"]) assert.equal(refuse(t), null, t);
});
