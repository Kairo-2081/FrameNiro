import test from "node:test";
import assert from "node:assert/strict";
import { ahead, clock, dayKey, dayName, readDay, tidy } from "../src/engine/due.js";
import { cleanBoard } from "../src/main/rules.js";
import { preview } from "../src/engine/widgets.js";

const now = new Date(2026, 11, 29, 21, 30), id = (n) => `00000000-0000-4000-8000-00000000000${n}`, item = (n, date, more) => ({ id: id(n), type: "ct", text: `Course ${n}`, date, time: "", place: "", done: false, ...more });

test("the week ahead starts today, crosses into the new year, and keeps what's late", () => {
  const a = ahead([item(1, "2027-01-04"), item(2, "2026-12-29", { time: "14:00" }), item(3, "2026-12-29", { time: "09:00" }), item(4, "2026-12-27"), item(5, "2026-12-26", { done: true }), item(6, "2027-01-05"), item(7, "2026-12-29")], now);
  assert.deepEqual(a.days.map((d) => d.key), ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"]); assert.deepEqual(a.days[0].items.map((t) => t.id), [id(3), id(2), id(7)]); assert.deepEqual(a.late.map((t) => t.id), [id(4)]); assert.equal(a.later, 1); assert.equal(a.open, 4); assert.equal(ahead(undefined, now).open, 0);
});
test("dates and times read naturally", () => { assert.equal(readDay("2026-02-30"), null); assert.equal(readDay("x"), null); assert.equal(dayKey(readDay("2028-02-29")), "2028-02-29"); assert.deepEqual(["10:00", "14:30", "00:05", "12:00", ""].map((t) => clock(t)), ["10 AM", "2:30 PM", "12:05 AM", "12 PM", ""]); assert.equal(clock("14:30", true), "14:30"); assert.equal(dayName(new Date(2026, 11, 29), now), "Today"); assert.equal(dayName(new Date(2026, 11, 30), now), "Tomorrow"); assert.equal(dayName(new Date(2027, 0, 1), now), "Fri"); });
test("finished work leaves after a week, unfinished work never does", () => { assert.deepEqual(tidy([item(1, "2026-12-01", { done: true }), item(2, "2026-12-01"), item(3, "2026-12-25", { done: true })], now).map((t) => t.id), [id(2), id(3)]); });
test("only sensible entries are stored", () => { const b = cleanBoard({ due: [item(1, "2027-01-04", { type: "__proto__", place: "moon", time: "25:00", text: "  a   b ", extra: 1 }), item(2, "2027-13-04"), item(3, "2027-01-04", { text: "" }), { id: "bad", text: "x", date: "2027-01-04" }, item(4, "2027-01-04", { place: "online", time: "09:05", type: "lab" })] }); assert.deepEqual(b.due, [{ id: id(1), type: "other", text: "a b", date: "2027-01-04", time: "", place: "", done: false }, { id: id(4), type: "lab", text: "Course 4", date: "2027-01-04", time: "09:05", place: "online", done: false }]); assert.deepEqual(cleanBoard({}).due, []); });
test("every size says what's due, and escapes it", () => {
  const due = [item(1, "2026-12-27", { text: "<img src=x>" }), item(2, "2026-12-30", { time: "10:00", place: "online" }), item(3, "2027-01-02", { type: "lab" }), item(4, "2026-12-29", { done: true })], draw = (size, open) => preview({ id: "w", kind: "watch", size }, { now, due, open });
  for (const size of [0, 1, 2]) { const h = draw(size); assert.ok(!h.includes("<img src=x")); assert.match(h, /1 late, 2 due/); assert.match(h, /Course 2/); assert.match(h, /Late/); assert.ok(!/undefined|NaN/.test(h)); } assert.match(draw(1, { w: "2027-01-02" }), /Course 3/); assert.ok(!draw(1, { w: "2027-01-02" }).includes("Course 2")); assert.match(draw(1, { w: "2027-01-01" }), /Nothing due on Friday/); assert.match(preview({ id: "w", kind: "watch", size: 0 }, { now, due: [item(1, "2027-03-01")] }), /Nothing due this week/);
});
