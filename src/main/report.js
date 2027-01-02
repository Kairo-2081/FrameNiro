// Sends a problem the person wrote, when they press Send and not before. Nothing else about them goes along.
const ADDRESS = "https://niro-reports.netlify.app/report";
/** What would be sent, exactly. */
export const compose = ({ text, contact, setup }, { version, windows, lines }) => ({ product: "frameniro", text: String(text ?? "").trim().slice(0, 3000), contact: String(contact ?? "").trim().slice(0, 120), version, windows: setup ? windows : "", setup: setup ? lines : [], from: "app" });
export async function sendReport(report, url = ADDRESS) {
  if (!report.text) return { problem: "empty" };
  try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "user-agent": "FrameNiro" }, body: JSON.stringify(report), signal: AbortSignal.timeout(20000) }); if (r.status === 429) return { problem: "many" }; if (!r.ok) return { problem: "service" }; const n = (await r.json()).number; return { sent: true, number: Number.isInteger(n) ? n : null }; } catch { return { problem: "offline" }; }
}
/** The same report as text, to send some other way. */
export const asText = (r) => [r.text, r.contact && `Reply to: ${r.contact}`, `FrameNiro ${r.version}${r.windows ? `, Windows ${r.windows}` : ""}`, ...r.setup.map((l) => `- ${l}`)].filter(Boolean).join("\n");
