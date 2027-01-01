// Reads a description with a small language model, in its own process, on this laptop only.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { imagine, phrases } from "../engine/describe.js";
import { KINDS } from "../engine/brief.js";
import { PROBLEMS } from "../engine/trouble.js";
const kinds = Object.entries(KINDS).map(([k, [list]]) => [k, list]);

/** Splits text the way the model was taught to: whole words where it knows them, pieces where it doesn't. */
export function pieces(text, vocab, limit = 62) {
  const out = [], words = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || [];
  for (const w of words) { const got = []; let i = 0; while (i < w.length) { let j = w.length, id; for (; j > i; j--) if ((id = vocab.get((i ? "##" : "") + w.slice(i, j))) !== undefined) break; if (j === i) { got.length = 0; got.push(vocab.get("[UNK]")); break; } got.push(id); i = j; } out.push(...got); }
  return [vocab.get("[CLS]"), ...out.slice(0, limit), vocab.get("[SEP]")];
}
export async function reader(dir) {
  const ort = createRequire(import.meta.url)("onnxruntime-node"), vocab = new Map(readFileSync(`${dir}/words.txt`, "utf8").split("\n").map((w, i) => [w.trimEnd(), i])), s = await ort.InferenceSession.create(`${dir}/words.onnx`, { graphOptimizationLevel: "all" });
  return async (text) => { const ids = pieces(text, vocab), n = ids.length, big = (f) => new ort.Tensor("int64", BigInt64Array.from(ids, f), [1, n]), r = await s.run({ input_ids: big((v) => BigInt(v)), attention_mask: big(() => 1n), token_type_ids: big(() => 0n) }), d = r.last_hidden_state.data, w = d.length / n, v = new Float32Array(w); for (let i = 0; i < d.length; i++) v[i % w] += d[i]; const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
}
let ready;
export const learn = (dir) => (ready ??= (async () => { const read = await reader(dir), near = new Map(); for (const p of [...phrases(), ...kinds.flatMap(([, list]) => list)]) near.set(p, await read(p.replace("~", ""))); return { read, near }; })());
let known;
/** How close a typed problem is to each known one, from 0 to 1, by the nearest way of saying it. `extra` holds Help's own questions. */
export async function hear(dir, text, extra = []) {
  const { read } = await learn(dir); known ??= (async () => { const out = []; for (const p of [...PROBLEMS, ...extra]) { const vs = []; for (const s of p.say) vs.push(await read(s)); out.push([p.id, vs]); } return out; })();
  const v = await read(text); return Object.fromEntries((await known).map(([id, vs]) => [id, Math.max(...vs.map((w) => w.reduce((n, x, i) => n + x * v[i], 0)))]));
}
process.parentPort?.on("message", async ({ data: { id, dir, text, extra } }) => { try { if (extra) return process.parentPort.postMessage({ id, data: await hear(dir, text, extra) }); const { read, near } = await learn(dir); process.parentPort.postMessage({ id, data: imagine(text, await read(text), near, Math.random, kinds) }); } catch (e) { process.parentPort.postMessage({ id, error: String(e?.message || e) }); } });
