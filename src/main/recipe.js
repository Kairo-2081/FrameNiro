// What the picture model needs and how to ask it for a picture. No Electron here, so tests can run it.
import { join } from "node:path";
export { shapeFor } from "../studio/frame.js";

const HF = "https://huggingface.co";
/** Every file, with its exact size and fingerprint, and which quality needs it. check.onnx looks at finished pictures and spots nudity. */
export const FILES = [
  { name: "picture.safetensors", url: `${HF}/Lykon/dreamshaper-8-lcm/resolve/main/DreamShaper8_LCM.safetensors`, for: ["quick"], size: 2133804992, sha256: "a4f3e1526c5dc4fcbe342f5c410d83ae202c7a415fcefcbb92e0f93fcd0a87c3" },
  { name: "decoder.safetensors", url: `${HF}/madebyollin/taesd/resolve/main/diffusion_pytorch_model.safetensors`, for: ["quick"], size: 9793292, sha256: "db169d69145ec4ff064e49d99c95fa05d3eb04ee453de35824a6d0f325513549" },
  { name: "check.onnx", url: `${HF}/AdamCodd/vit-base-nsfw-detector/resolve/main/onnx/model_quantized.onnx`, for: ["quick", "best"], size: 88500985, sha256: "432763a6899ebc418c55f784b98f90565e5fc694c778d2ffcb0294b12f6a7404" },
  { name: "best.gguf", url: `${HF}/leejet/FLUX.2-klein-4B-GGUF/resolve/main/flux-2-klein-4b-Q4_0.gguf`, for: ["best"], size: 2460378560, sha256: "d1023499ef3f2f82ff7c50e6778495195c1b6cc34835741778868428111f9ff4" },
  { name: "best-reader.gguf", url: `${HF}/unsloth/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_S.gguf`, for: ["best"], size: 2383310112, sha256: "78cea0ccfd5fd7af5761f7dfdeebd2ec8f04328be0f1e6f70e2213a6f1309bc9" },
  { name: "best-decoder.safetensors", url: `${HF}/black-forest-labs/FLUX.2-small-decoder/resolve/main/full_encoder_small_decoder.safetensors`, for: ["best"], size: 249519092, sha256: "ea4273f02d1fafbf8e1d1c2cf6018ed8748652eb0bf34f2dd91171f16f15ab62" },
];
export const LEVELS = ["quick", "best"];
/** Free memory each one needs before it starts, in bytes. */
export const MEMORY = { quick: 1.6e9, best: 3.2e9 };
/** What fills the sides of a photo. The words only reach the empty sides: the photo itself is covered by the mask, and put back on top afterwards. */
export const sidesFor = (about) => `${about}${/\b(cartoon|drawing|illustration|painting|anime|art)\b/i.test(about) ? "" : ", photograph"}`;
/** Asks for one change to a picture the app drew. */
export const changeFor = (words) => `${words.replace(/[.!\s]+$/, "")}. Keep everything else the same.`;
export const enoughRoom = (free, bytes) => free > bytes + 3e9; // Windows itself needs room to breathe
/** The short side of a drawing, in pixels. Small pictures draw much faster, and the HD model enlarges them. */
export const SHORT = { quick: 384, best: 320 };
/** The command for one picture. What a person typed is always the value that follows -p, so it can never become an option. */
export function commandFor({ level = "quick", dir, out, prompt, w, h, seed = 1, steps, chip = "cpu", preview, init, mask, ref, strength = .75 }) {
  const f = (n) => join(dir, n), model = level === "best" ? ["--diffusion-model", f("best.gguf"), "--llm", f("best-reader.gguf"), "--vae", f("best-decoder.safetensors")] : ["-m", f("picture.safetensors"), "--taesd", f("decoder.safetensors"), "--sampling-method", "lcm"];
  const a = [...model, "-p", prompt, "--cfg-scale", "1", "--steps", String(steps ?? (init ? 5 : ref ? 2 : level === "best" ? 3 : 4)), "-W", String(w), "-H", String(h), "--seed", String(seed), "--disable-image-metadata", "-o", out, "--backend", chip === "cpu" ? "cpu" : "vulkan0"];
  if (preview) a.push("--preview", "proj", "--preview-path", preview); if (ref) a.push("-r", ref); if (level === "best" && chip !== "cpu") a.push("--max-vram", "3.2"); /* it reads the words, lets go of that part, then draws: same speed, 1.4 GB less memory */ if (init) a.push("-i", init, "--strength", String(strength)); if (mask) a.push("--mask", mask); return a;
}
/** Reads the program's progress bar: "| 2/6 - 8.31s/it". */
export function progressOf(text) { const m = [...text.matchAll(/\|\s*(\d+)\/(\d+)\s*-\s*[\d.]+\s*(?:s\/it|it\/s)/g)].at(-1); return m && +m[2] < 200 ? { done: +m[1], of: +m[2] } : null; }
