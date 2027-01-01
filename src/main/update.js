// Is there a newer FrameNiro? Asks GitHub for the latest release about once a day, and says nothing about the person or the laptop.
// It only tells. Getting the new version is the person's own click, in their browser.
const REPO = "Kairo-2081/FrameNiro", LATEST = `https://api.github.com/repos/${REPO}/releases/latest`, DAY = 86400000, VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;

/** Whether version a came after version b. */
export function newer(a, b) { if (!VERSION.test(a) || !VERSION.test(b)) return false; const [x, y] = [a, b].map((v) => v.split(".").map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
/** The version GitHub's answer offers, or null. A release counts once its installer is there to download. */
export function offered(release, have) { const v = String(release?.tag_name ?? "").replace(/^v/, ""); return !release?.draft && !release?.prerelease && newer(v, have) && Array.isArray(release.assets) && release.assets.some((a) => a?.name === setup(v)) ? v : null; }
const setup = (v) => `FrameNiro-Setup-${v}.exe`;
/** Addresses are put together here from a checked version number, never taken from the answer. */
export const downloadLink = (v) => (VERSION.test(v) ? `https://github.com/${REPO}/releases/download/v${v}/${setup(v)}` : null), newsLink = (v) => (VERSION.test(v) ? `https://github.com/${REPO}/releases/tag/v${v}` : null);

/** @param wanted whether to ask by itself; @param onFound a newer version, each time one is seen */
export function watchUpdates({ have, wanted, onFound, url = LATEST, now = Date.now }) {
  let found = null, asked = -Infinity, asking = null;
  const look = () => (asking ??= (async () => {
    try { const r = await fetch(url, { headers: { accept: "application/vnd.github+json", "user-agent": "FrameNiro" }, signal: AbortSignal.timeout(15000), credentials: "omit" }); if (!r.ok) throw new Error(`GitHub answered ${r.status}`); found = offered(await r.json(), have); asked = now(); if (found) onFound(found); return { version: found }; } catch { return { problem: "offline" }; } finally { asking = null; }
  })());
  return { look, found: () => found, /** Called often; asks only when a day has passed. A failed try doesn't count. */ tick: () => (wanted() && now() - asked >= DAY ? look() : null) };
}
