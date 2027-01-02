// The GitHub key lives only in this service's settings (GITHUB_TOKEN). It should be able to do one thing: write issues in REPORTS_REPO.
import { issue, read } from "../../report.mjs"; import { PRODUCTS } from "../../products.mjs";
const SITES = new Set(Object.values(PRODUCTS).flatMap((p) => p.sites || [])), env = (k) => globalThis.Netlify?.env.get(k) ?? process.env[k];
export default async (req) => {
  const from = req.headers.get("origin"), cors = SITES.has(from) ? { "access-control-allow-origin": from, "access-control-allow-headers": "content-type", vary: "origin" } : {}, say = (status, data) => Response.json(data, { status, headers: cors });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return say(405, { error: "post" });
  if (from && !SITES.has(from)) return say(403, { error: "origin" }); // the app sends none
  const body = await req.text(); if (body.length > 12000) return say(413, { error: "long" });
  let report; try { report = read(JSON.parse(body)); } catch { return say(400, { error: "unreadable" }); }
  if (!report.product) return say(400, { error: "product" }); if (from && !PRODUCTS[report.product].sites?.includes(from)) return say(403, { error: "origin" }); // a site reports only on its own product
  if (report.bot) return say(200, { ok: true }); if (!report.text) return say(400, { error: "empty" });
  const repo = env("REPORTS_REPO"), key = env("GITHUB_TOKEN"); if (!repo || !key) { console.error("REPORTS_REPO or GITHUB_TOKEN is missing"); return say(503, { error: "setup" }); }
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/issues`, { method: "POST", headers: { authorization: `Bearer ${key}`, accept: "application/vnd.github+json", "user-agent": "Niro-reports", "content-type": "application/json" }, body: JSON.stringify(issue(report)), signal: AbortSignal.timeout(15000) });
    if (!r.ok) { console.error(`GitHub answered ${r.status}`); return say(502, { error: "github" }); } return say(201, { ok: true, number: (await r.json()).number });
  } catch (e) { console.error(e.name); return say(502, { error: "github" }); }
};
export const config = { path: "/report", rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 180, windowLimit: 5 } };
