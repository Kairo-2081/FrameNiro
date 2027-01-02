import { test } from "node:test"; import assert from "node:assert/strict";
import { HELP, answer, find } from "../src/studio/help.js"; import { STEPS, place } from "../src/studio/tour.js"; import { HELP_BN } from "../src/studio/help-bn.js"; import { WORDS, pickLang } from "../src/studio/words.js"; import { cleanSettings } from "../src/main/rules.js"; import { readFileSync } from "node:fs";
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
  assert.equal(place(at("save"), { view: "home" }), at("see")); assert.equal(place(at("see"), { view: "home" }, undefined, true), at("tune")); assert.equal(place(at("tune"), { view: "home", tuned: true }), STEPS.length); assert.equal(place(at("choose"), { view: "fit" }), null);
});
const keys = (o) => Object.entries(o).map(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? [k, keys(v)] : k)), bold = (t) => [...t.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);
test("everything said in English is also said in Bangla", () => {
  assert.deepEqual(keys(WORDS.bn), keys(WORDS.en)); assert.deepEqual(HELP_BN.map(([, l]) => l.length), HELP.map(([, l]) => l.length));
  const app = ["index.html", "studio.js", "widget-tools.js", "words.js"].map((f) => readFileSync(new URL(`../src/studio/${f}`, import.meta.url), "utf8")).join(""), outside = /^(Ctrl \+ Alt \+ L|Apps|Uninstall|Settings|×|Week on watch|Tasks|সমস্যা খুঁজুন|Troubleshoot|Help)$/;
  for (const t of [...HELP_BN.flatMap(([, l]) => l.map((x) => x[1])), ...HELP.flatMap(([, l]) => l.map((x) => x[1])), ...Object.values(WORDS).flatMap((w) => Object.values(w.tour).filter(Array.isArray).map((x) => x[1]))]) for (const b of bold(t)) assert.ok(outside.test(b) || app.includes(b), `no button says "${b}"`);
});
test("Help can be searched in Bangla, and in Bangla typed with English letters", () => {
  const bn = (t) => find(t, "bn").flatMap(([, l]) => l.map(([q]) => q)); for (const [words, want] of [["ছবিটা ঝাপসা", /ঝাপসা/], ["chobi", /নিজের ছবি/], ["গান", /গানের/], ["kaj kore na", /কোথাও দেখছি না/], ["পিন", /PIN/], ["spotify", /গানের/]]) assert.ok(bn(words).some((q) => want.test(q)), words);
});
test("the language is the one chosen, or the computer's own", () => { assert.equal(pickLang("", "bn-BD"), "bn"); assert.equal(pickLang("en", "bn-BD"), "en"); assert.equal(pickLang("", "en-US"), "en"); assert.equal(cleanSettings({ lang: "bn" }).lang, "bn"); assert.equal(cleanSettings({ lang: "<b>" }).lang, ""); });
