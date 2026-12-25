// Runs the cutout model in its own process, so its memory is handed back to Windows as soon as it's done.
import { createRequire } from "node:module";
const ort = createRequire(import.meta.url)("onnxruntime-node");
let session;
process.parentPort.on("message", async ({ data }) => {
  try {
    session ??= await ort.InferenceSession.create(data.model, { enableCpuMemArena: false, enableMemPattern: false, graphOptimizationLevel: "all" });
    const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", data.tensor, [1, 3, 1024, 1024]) });
    process.parentPort.postMessage({ mask: new Float32Array(out[session.outputNames[0]].data) });
  } catch (e) { process.parentPort.postMessage({ error: String(e?.message || e) }); }
});
