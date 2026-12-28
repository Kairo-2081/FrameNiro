// What a student has to sit or hand in, sorted into the seven days from today. No DOM here, so tests can run it.
export const TYPES = { ct: { label: "CT", tag: "CT" }, lab: { label: "Lab report", tag: "Lab" }, assignment: { label: "Assignment", tag: "Assign" }, other: { label: "Other", tag: "" } };
export const PLACES = { online: "Online", offline: "Offline" };
const two = (n) => String(n).padStart(2, "0");
export const dayKey = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** A date written as 2027-01-31, or null if there is no such day. */
export function readDay(s) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""), d = m && new Date(+m[1], m[2] - 1, +m[3]); return d && dayKey(d) === s ? d : null; }
const inOrder = (a, b) => a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99");
/** The next seven days with what's due on each, anything unfinished from before, and how many wait beyond them. */
export function ahead(due, now) {
  const all = [...(due || [])].sort(inOrder), days = Array.from({ length: 7 }, (_, i) => { const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), key = dayKey(date); return { key, date, items: all.filter((t) => t.date === key) }; }), first = days[0].key, last = days[6].key;
  return { days, late: all.filter((t) => t.date < first && !t.done), later: all.filter((t) => t.date > last && !t.done).length, open: days.reduce((n, d) => n + d.items.filter((t) => !t.done).length, 0) };
}
/** "10 AM", "2:30 PM", or 14:30 for people who read it that way. */
export function clock(time, h24) { const [h, m] = (time || "").split(":").map(Number); return !time ? "" : h24 ? time : `${h % 12 || 12}${m ? ":" + two(m) : ""} ${h < 12 ? "AM" : "PM"}`; }
/** Today, Tomorrow, or the day's short name. */
export const dayName = (d, now) => { const n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : d.toLocaleDateString("en-GB", { weekday: "short" }); };
/** Drops things that were finished more than a week ago, so the list doesn't grow for ever. */
export const tidy = (due, now) => { const cut = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7)); return due.filter((t) => !t.done || t.date >= cut); };
