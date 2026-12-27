// What this laptop can tell us without any help: Claude Code's progress, and processor, memory and disk use.
// Both are read-only and run only while a widget shows them.
import { open, readdir, stat, statfs } from "node:fs/promises";
import { homedir, cpus, totalmem, freemem } from "node:os";
import { basename, join, win32 } from "node:path";

const TAIL = 128 * 1024, RECENT = 12 * 3600e3, QUIET = 10 * 60e3;
const name = (p) => win32.basename(basename(String(p || "")));
const STEPS = { Bash: "Running a command", PowerShell: "Running a command", Grep: "Searching the code", Glob: "Searching the code", WebSearch: "Searching the web", WebFetch: "Reading a web page", Task: "Working with a helper", Agent: "Working with a helper", TodoWrite: "Planning the steps", TaskCreate: "Planning the steps", TaskUpdate: "Planning the steps" };
function step(tool) {
  const file = name(tool.input?.file_path || tool.input?.notebook_path);
  if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(tool.name)) return file ? `Editing ${file}` : "Editing a file"; if (tool.name === "Read") return file ? `Reading ${file}` : "Reading a file";
  return STEPS[tool.name] || (String(tool.name).startsWith("mcp__") ? "Using a connected app" : "Using a tool");
}
/** Works out a session's state from the end of its record. Returns only the project, the step and times, never what was said. */
export function readSession(tail, changed, now = Date.now()) {
  const lines = tail.split("\n"); let cwd = "", found = null;
  for (let i = lines.length - 1; i >= 0 && !(found && cwd); i--) {
    let r; try { r = JSON.parse(lines[i]); } catch { continue; } if (!r || r.isSidechain) continue; cwd ||= r.cwd || ""; if (found || r.isMeta || !["user", "assistant"].includes(r.type)) continue;
    const c = r.message?.content, blocks = Array.isArray(c) ? c : [], at = Date.parse(r.timestamp) || changed;
    if (r.type === "user") { const said = typeof c === "string" ? c : blocks.map((b) => (b.type === "text" ? b.text : "")).join(""); found = said.startsWith("[Request interrupted") ? { state: "done", step: "Stopped", at } : { state: "working", step: "Thinking", at }; continue; }
    const tool = blocks.findLast((b) => b.type === "tool_use");
    if (tool) found = ["AskUserQuestion", "ExitPlanMode"].includes(tool.name) ? { state: "asking", step: "Waiting for your answer", at } : { state: "working", step: step(tool), at };
    else found = r.message?.stop_reason && r.message.stop_reason !== "tool_use" ? { state: "done", step: "Finished", at } : { state: "working", step: blocks.some((b) => b.type === "text") ? "Writing a reply" : "Thinking", at };
  }
  if (!found) return null; if (found.state === "working" && now - changed > QUIET) found = { ...found, state: "quiet", step: "No activity lately" }; return { project: name(cwd) || "Claude Code", ...found };
}
async function claude() {
  const root = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects"), now = Date.now(), files = []; let dirs; try { dirs = await readdir(root, { withFileTypes: true }); } catch { return { ok: false, sessions: [] }; }
  for (const d of dirs) if (d.isDirectory()) for (const f of await readdir(join(root, d.name)).catch(() => [])) if (f.endsWith(".jsonl") && !f.startsWith("agent-")) { const p = join(root, d.name, f), s = await stat(p).catch(() => null); if (s && now - s.mtimeMs < RECENT) files.push({ p, size: s.size, at: s.mtimeMs }); }
  const sessions = []; for (const f of files.sort((a, b) => b.at - a.at).slice(0, 6)) { let h; try { h = await open(f.p); const n = Math.min(TAIL, f.size), b = Buffer.alloc(n); await h.read(b, 0, n, f.size - n); const s = readSession(b.toString("utf8"), f.at, now); if (s) sessions.push(s); } catch { /* being written: try again next time */ } finally { await h?.close(); } }
  const rank = { asking: 0, working: 1, done: 2, quiet: 3 }; return { ok: true, sessions: sessions.sort((a, b) => rank[a.state] - rank[b.state] || b.at - a.at).slice(0, 3) };
}
let last;
export function cpuUse(before, after) { const sum = (l) => l.reduce((t, c) => { const v = Object.values(c.times).reduce((a, b) => a + b, 0); return [t[0] + v, t[1] + c.times.idle]; }, [0, 0]), [a, ai] = sum(before), [b, bi] = sum(after); return b > a ? Math.round(100 * (1 - (bi - ai) / (b - a))) : 0; }
async function system() { const c = cpus(), cpu = last ? cpuUse(last, c) : 0; last = c; const d = await statfs(homedir()).catch(() => null); return { cpu, memory: Math.round(100 * (1 - freemem() / totalmem())), disk: d ? Math.round(100 * (1 - d.bavail / d.blocks)) : null }; }

const READ = { claude: [claude, 2000], system: [system, 3000] }, now = {}, timers = {}; let listener = () => {};
export const latest = () => ({ claude: now.claude || null, system: now.system || null });
export const onChange = (f) => (listener = f);
let keeping = false; export const keep = (on) => (keeping = on);
export function want(next) {
  for (const [k, [read, every]] of Object.entries(READ)) {
    if (!next[k]) { clearInterval(timers[k]); delete timers[k]; if (!keeping) delete now[k]; if (k === "system") last = null; continue; } if (timers[k]) continue; let busy = false, was = "";
    const go = async () => { if (busy) return; busy = true; try { const v = await read(), s = JSON.stringify(v); if (timers[k] && s !== was) { was = s; now[k] = v; listener(); } } finally { busy = false; } }; timers[k] = setInterval(go, every); go();
  }
}
