import { PRODUCTS } from "./products.mjs";
// Turns what arrives into an issue. Everything in it was typed by a stranger, so it's trimmed and shown as plain text.
const line = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : ""), block = (v, max) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim().slice(0, max) : "");
export const read = (d) => ({ product: typeof d?.product === "string" && Object.hasOwn(PRODUCTS, d.product) ? d.product : "", text: block(d?.text, 3000), contact: line(d?.contact, 120), version: /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(d?.version) ? d.version : "", windows: line(d?.windows, 60), setup: (Array.isArray(d?.setup) ? d.setup : []).slice(0, 20).map((x) => line(x, 160)).filter(Boolean), from: d?.from === "website" ? "website" : "app", bot: !!line(d?.company, 10) });
/** A fence longer than any run of backticks inside, so text can't break out, link, or mention anyone. */
const plain = (t) => { const f = "`".repeat(Math.max(3, ...[...t.matchAll(/`+/g)].map((m) => m[0].length + 1))); return `${f}text\n${t}\n${f}`; };
export function issue(r) {
  const first = line(r.text.split("\n")[0], 200), title = first.length > 70 ? `${first.slice(0, 69).trimEnd()}…` : first;
  return { title: `${PRODUCTS[r.product]?.name || "Unknown"}: ${title}`.replace(/[@#]/g, (c) => `${c}\u200b`), labels: [PRODUCTS[r.product]?.name, r.from].filter(Boolean), body: [plain(r.text), `**Version:** ${r.version || "not given"}`, r.windows && `**Windows:**\n${plain(r.windows)}`, r.contact && `**Reply to:**\n${plain(r.contact)}`, r.setup.length && `**Setup:**\n${plain(r.setup.join("\n"))}`].filter(Boolean).join("\n\n") };
}
