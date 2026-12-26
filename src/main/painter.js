// Makes pictures from a sentence, on this laptop. The picture model is big, so it's fetched once, only when someone asks for it,
// and checked before use. After that nothing here goes online: descriptions and pictures stay on the laptop.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, rmSync, renameSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { statfs } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import os from "node:os";
import { FILES, LEVELS, MEMORY, commandFor, progressOf, enoughRoom } from "./recipe.js";

let root, program, files = FILES, tell = () => {}, busy = null, fetching = null, trouble = null;
/** `dir` holds the model, `bin` holds sd-cli. `onChange` hears about progress. */
export function setUp({ dir, bin, onChange, list = FILES }) { root = dir; files = list; program = bin.endsWith(".mjs") ? bin : [join(bin, "sd-cli.exe"), join(bin, "sd-cli")].find(existsSync) || null; tell = onChange; }
const at = (f) => join(root, f.name), sizeOf = (p) => { try { return statSync(p).size; } catch { return 0; } };
const gb = (n) => Math.round(n / 1e8) / 10, listed = (level) => files.filter((f) => !f.for || f.for.includes(level)), need = (level) => listed(level).filter((f) => sizeOf(at(f)) !== f.size), left = (level) => need(level).reduce((n, f) => n + f.size - Math.min(f.size, sizeOf(at(f) + ".part")), 0);
export const checker = () => join(root, "check.onnx");
/** Each quality: is it here, how big is it, how much of it is here, and how long a picture took. */
export function status() {
  const p = pace(), levels = Object.fromEntries(LEVELS.map((l) => { const all = listed(l).reduce((n, f) => n + f.size, 0), todo = left(l); return [l, { ready: !!program && !need(l).length, size: gb(all), left: gb(todo), got: 1 - todo / all, seconds: p?.[l]?.seconds || null }]; }));
  return { possible: !!program, ready: LEVELS.some((l) => levels[l].ready), levels, disk: gb(files.reduce((n, f) => n + sizeOf(at(f)), 0)), fetching: fetching?.level || null, trouble, painting: !!busy };
}
const paceFile = () => join(root, "pace.json");
/** What this laptop managed before: which chip was faster, and seconds per picture. */
function pace() { try { return JSON.parse(readFileSync(paceFile(), "utf8")); } catch { return null; } }
const setPace = (level, p) => { const all = pace() || {}; writeFileSync(paceFile(), JSON.stringify({ ...all, [level]: { ...all[level], ...p } })); };

const sum = async (file) => { const h = createHash("sha256"); await pipeline(createReadStream(file), h); return h.digest("hex"); };
/** Fetches what's missing. It carries on from where it stopped, and throws away anything that isn't exactly the file it expects. */
export async function fetchModel(level = "quick") {
  if (fetching || !LEVELS.includes(level)) return; const stop = (fetching = new AbortController()); stop.level = level; trouble = null; let last = 0; mkdirSync(root, { recursive: true }); tell();
  try {
    const list = need(level), bytes = left(level), disk = await statfs(root), free = disk.bavail * disk.bsize; if (!enoughRoom(free, bytes)) throw new Error(`room:${gb(bytes + 3e9)}`);
    for (const f of list) {
      const part = at(f) + ".part"; let have = sizeOf(part); if (have > f.size) { rmSync(part); have = 0; }
      if (have < f.size) {
        const r = await fetch(f.url, { signal: stop.signal, headers: have ? { range: `bytes=${have}-` } : {} }); if (!r.ok) throw new Error("offline"); if (have && r.status !== 206) have = 0; // this server starts again from the beginning
        await pipeline(Readable.fromWeb(r.body), async function* (src) { for await (const c of src) { have += c.length; if (have > f.size) throw new Error("wrong"); if (Date.now() - last > 500) { last = Date.now(); tell(); } yield c; } }, createWriteStream(part, { flags: r.status === 206 ? "a" : "w" }), { signal: stop.signal });
      }
      if (sizeOf(part) !== f.size || (await sum(part)) !== f.sha256) { rmSync(part, { force: true }); throw new Error("wrong"); } renameSync(part, at(f));
    }
  } catch (e) { if (!stop.signal.aborted) trouble = /^(room|wrong)/.test(e.message) ? e.message : "offline"; } finally { fetching = null; tell(); }
}
export const stopFetching = () => fetching?.abort();
export function removeModel() { stopFetching(); cancel(); rmSync(root, { recursive: true, force: true }); trouble = null; tell(); }

/** Runs the program once. Resolves when the picture is on disk. */
function run(args, { onStep, limit }) {
  return new Promise((done, fail) => {
    const own = program.endsWith(".mjs"), p = spawn(own ? process.execPath : program, own ? [program, ...args] : args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"], ...(own ? { env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" } } : {}) }); // tests stand in for the program with a script
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* it runs at normal speed then */ } if (busy) busy.child = p;
    let tail = "", timer = setTimeout(() => p.kill(), limit); const hear = (b) => { const s = b.toString(); tail = (tail + s).slice(-3000); const at = progressOf(s); if (at) onStep?.(at); }; p.stdout.on("data", hear); p.stderr.on("data", hear);
    p.on("error", (e) => { clearTimeout(timer); fail(e); }); p.on("exit", (code) => { clearTimeout(timer); busy?.stopped ? fail(new Error("stopped")) : code === 0 ? done(tail) : fail(new Error("The picture model stopped: " + tail.split("\n").filter(Boolean).slice(-3).join(" ").slice(0, 300))); });
  });
}
/** The graphics chip is faster on some laptops and slower or broken on others, so both draw one tiny picture first. */
async function choose(work, level) {
  const known = pace()?.[level]?.chip || pace()?.quick?.chip; if (known) return known; const times = {};
  for (const chip of ["cpu", "graphics"]) { const out = join(work, `try-${chip}.png`), t = Date.now(); try { await run(commandFor({ level, dir: root, out, prompt: "a tree", w: 256, h: 256, steps: level === "best" ? 1 : 2, seed: 1, chip }), { limit: level === "best" ? 600000 : 240000 }); if (existsSync(out)) times[chip] = Date.now() - t; } catch (e) { if (e.message === "stopped") throw e; } rmSync(out, { force: true }); }
  const chip = times.graphics && times.graphics < (times.cpu || Infinity) * .85 ? "graphics" : "cpu"; setPace(level, { chip, times }); return chip;
}
/** Draws one picture and returns its bytes. `init` and `mask` redraw part of a picture instead. `onStep` hears {done, of, preview}. */
export async function paint({ level = "quick", prompt, seed, init, mask, strength, w, h }, onStep = () => {}) {
  if (busy) throw new Error("busy"); if (!status().levels[level]?.ready) throw new Error("missing"); if (os.freemem() < MEMORY[level] && !process.env.FRAMENIRO_DATA) throw new Error("memory"); const job = (busy = { stopped: false }), work = join(root, "work"); rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true }); tell();
  try {
    const out = join(work, "out.png"), seen = join(work, "seen.png"), give = (n, b) => { if (!b) return; const p = join(work, n); writeFileSync(p, Buffer.from(b)); return p; }, chip = await choose(work, level); let shown = 0;
    const go = (c) => { const t = Date.now(); return run(commandFor({ level, dir: root, out, prompt, w, h, seed, chip: c, preview: seen, init: give("in.png", init), mask: give("mask.png", mask), strength }), { limit: 90 * 60000, onStep: (s) => { let preview = null; try { const m = statSync(seen).mtimeMs; if (m !== shown) { shown = m; preview = readFileSync(seen); } } catch { /* nothing to show yet */ } onStep({ ...s, preview }); } }).then(() => { if (!init) setPace(level, { seconds: Math.round((Date.now() - t) / 1000) }); }); };
    try { await go(chip); } catch (e) { if (e.message === "stopped" || chip === "cpu") throw e; setPace(level, { chip: "cpu" }); await go("cpu"); } // the graphics chip gave up, so the processor takes over from now on
    return readFileSync(out);
  } finally { if (busy === job) busy = null; rmSync(work, { recursive: true, force: true }); tell(); }
}
export function cancel() { if (!busy) return; busy.stopped = true; busy.child?.kill(); }
