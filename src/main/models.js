// Runs the image models in their own process, so their memory is handed back to Windows as soon as they're done.
import { createRequire } from "node:module";
const ort = createRequire(import.meta.url)("onnxruntime-node"), sessions = new Map();
process.parentPort.on("message", async ({ data: { id, file, tensor, dims } }) => {
  try {
    if (!sessions.has(file)) { sessions.set(file, await ort.InferenceSession.create(file, { enableCpuMemArena: false, enableMemPattern: false, graphOptimizationLevel: "all" })); }
    const s = sessions.get(file), out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", tensor, dims) }); process.parentPort.postMessage({ id, data: new Float32Array(out[s.outputNames[0]].data) });
  } catch (e) { process.parentPort.postMessage({ id, error: String(e?.message || e) }); }
});
