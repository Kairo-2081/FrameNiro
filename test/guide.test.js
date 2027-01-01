import { test } from "node:test"; import assert from "node:assert/strict";
import { HELP, answer, find } from "../src/studio/help.js"; import { STEPS, place } from "../src/studio/tour.js";
const asked = (t) => find(t).flatMap(([, l]) => l.map(([q]) => q));
test("Help finds answers in the words people use", () => {
  for (const [words, want] of [["win + l", /Win \+ L/], ["blurry", /blurry/], ["nothing happens", /can't see it/], ["spotify", /music/], ["How do I delete a screen?", /Delete a screen/], ["CTs", /CTs/], ["24 hour", /24-hour/], ["quit", /still running/]]) assert.ok(asked(words).some((q) => want.test(q)), words);
  assert.deepEqual(asked("zebra"), []); assert.equal(asked("").length, HELP.flatMap(([, l]) => l).length); assert.doesNotThrow(() => asked("+ ( [ \\ *"));
});
test("numbered answers become a list", () => assert.equal(answer("1. Press **Edit**.|2. Drag <it>.|Done."), "<ol><li>Press <b>Edit</b>.</li><li>Drag &lt;it&gt;.</li></ol><p>Done.</p>"));
test("the lesson follows the person, even when they wander", () => {
  const at = (id) => STEPS.findIndex((s) => s.id === id), look = { x: 50, y: 20, face: "tall", widgets: [] }, editor = (more = {}) => ({ view: "editor", ed: { tab: "design", look, ...more } }); globalThis.document = { querySelector: () => null, getElementById: () => null };
  assert.equal(place(0, { view: "home" }), at("open")); assert.equal(place(0, { view: "living" }), at("choose")); assert.equal(place(at("choose"), editor()), at("clock"));
  assert.equal(place(at("clock"), editor(), "[50,20]"), at("clock")); assert.equal(place(at("clock"), editor(), "[10,20]"), at("face"));
  assert.equal(place(at("face"), { view: "home" }), at("open"), "going back starts over"); assert.equal(place(at("face"), { view: "home", saved: true }), at("see"), "saving early skips ahead");
  assert.equal(place(at("save"), { view: "home" }), at("see")); assert.equal(place(at("see"), { view: "home" }, undefined, true), STEPS.length); assert.equal(place(at("choose"), { view: "fit" }), null);
});
