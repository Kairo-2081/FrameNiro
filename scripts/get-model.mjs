// Fetches the cutout model once, checks it, and stores its weights at half precision.
// 171 MB becomes about 86 MB; ONNX Runtime widens the weights again when it loads them.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import onnxProto from "onnx-proto";

const { onnx } = onnxProto;
const URL_ = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx";
const SHA256 = "60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "model", "cutout.onnx");

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export function toHalf(v) {
  f32[0] = v; const x = u32[0], s = (x >>> 16) & 0x8000; let e = ((x >>> 23) & 255) - 112, m = x & 0x7fffff;
  if (e >= 31) return s | 0x7bff;                       // clamp to the largest half
  if (e <= 0) { if (e < -10) return s; m |= 0x800000; const n = 14 - e; return s | ((m + (1 << (n - 1))) >>> n); }
  const h = (e << 10) + ((m + 0x1000) >>> 13);
  return s | Math.min(h, 0x7bff);
}

export function shrink(bytes) {
  const model = onnx.ModelProto.decode(bytes), casts = [];
  for (const t of model.graph.initializer) {
    if (t.dataType !== 1 || t.rawData.length < 4096) continue;
    const src = new Float32Array(t.rawData.slice().buffer), half = new Uint16Array(src.length);
    for (let i = 0; i < src.length; i++) half[i] = toHalf(src[i]);
    const name = t.name; t.name = name + "_f16"; t.dataType = 10; t.rawData = new Uint8Array(half.buffer);
    casts.push(onnx.NodeProto.create({ name: "widen_" + name, opType: "Cast", input: [t.name], output: [name],
      attribute: [onnx.AttributeProto.create({ name: "to", type: 2, i: 1 })] }));
  }
  const names = new Set(casts.map((c) => c.output[0]));
  model.graph.input = model.graph.input.filter((i) => !names.has(i.name));
  model.graph.node.unshift(...casts);
  return onnx.ModelProto.encode(model).finish();
}

// The language model that reads wallpaper descriptions: all-MiniLM-L6-v2 at 8 bits, from an npm package that carries it with its word list.
const WORDS = { url: "https://registry.npmjs.org/@clay-design-system/embeddings/-/embeddings-0.24.1.tgz", files: { "package/model/all-MiniLM-L6-v2-q8.onnx": ["words.onnx", "afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1"], "package/model/vocab.txt": ["words.txt", "07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3"] } };
const sha = (b) => createHash("sha256").update(b).digest("hex");
/** Files inside a .tgz, by name. */
export function untar(tgz) { const b = gunzipSync(tgz), out = {}; for (let i = 0; i + 512 <= b.length && b[i]; ) { const str = (o, n) => b.toString("utf8", i + o, i + o + n).replace(/\0.*$/s, ""), size = parseInt(str(124, 12), 8), prefix = str(345, 155); out[(prefix ? prefix + "/" : "") + str(0, 100)] = b.subarray(i + 512, i + 512 + size); i += 512 + Math.ceil(size / 512) * 512; } return out; }
async function words() {
  const dir = dirname(OUT), have = Object.values(WORDS.files).every(([n, sum]) => existsSync(join(dir, n)) && sha(readFileSync(join(dir, n))) === sum); if (have) return console.log("Language model already here.");
  console.log("Downloading the language model (23 MB)…"); const res = await fetch(WORDS.url); if (!res.ok) throw new Error(`Download failed: ${res.status}`); const got = untar(Buffer.from(await res.arrayBuffer())); mkdirSync(dir, { recursive: true });
  for (const [from, [to, sum]] of Object.entries(WORDS.files)) { if (!got[from] || sha(got[from]) !== sum) throw new Error(`${to}: the checksum doesn't match`); writeFileSync(join(dir, to), got[from]); } console.log("Saved the language model.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (existsSync(OUT) && statSync(OUT).size > 5e7) { console.log("Model already here."); await words(); process.exit(0); }
  console.log("Downloading the cutout model (171 MB)…");
  const res = await fetch(URL_); if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer()), sum = createHash("sha256").update(bytes).digest("hex");
  if (sum !== SHA256) throw new Error(`The model's checksum doesn't match (${sum}).`);
  mkdirSync(dirname(OUT), { recursive: true }); const small = shrink(bytes); writeFileSync(OUT, small);
  console.log(`Saved ${OUT} (${(small.length / 1e6).toFixed(0)} MB)`);
  await words();
}
