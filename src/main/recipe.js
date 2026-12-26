// What the picture model needs and how to ask it for a picture. No Electron here, so tests can run it.
import { join } from "node:path";
export { shapeFor } from "../studio/frame.js";

const HF = "https://huggingface.co";
/** Every file, with its exact size and fingerprint. The last one looks at finished pictures and spots nudity. */
export const FILES = [
  { name: "picture.safetensors", url: `${HF}/Lykon/dreamshaper-8-lcm/resolve/main/DreamShaper8_LCM.safetensors`, size: 2133804992, sha256: "a4f3e1526c5dc4fcbe342f5c410d83ae202c7a415fcefcbb92e0f93fcd0a87c3" },
  { name: "decoder.safetensors", url: `${HF}/madebyollin/taesd/resolve/main/diffusion_pytorch_model.safetensors`, size: 9793292, sha256: "db169d69145ec4ff064e49d99c95fa05d3eb04ee453de35824a6d0f325513549" },
  { name: "check.onnx", url: `${HF}/AdamCodd/vit-base-nsfw-detector/resolve/main/onnx/model_quantized.onnx`, size: 88500985, sha256: "432763a6899ebc418c55f784b98f90565e5fc694c778d2ffcb0294b12f6a7404" },
];
/** What fills the sides of a photo. Fixed, so nobody's photo can be changed by typing. */
export const SIDES = "empty natural continuation of the background, seamless, same place, same light, photograph, no people";
export const enoughRoom = (free, bytes) => free > bytes + 3e9; // Windows itself needs room to breathe
/** The command for one picture. What a person typed is always the value that follows -p, so it can never become an option. */
export function commandFor({ dir, out, prompt, w, h, seed = 1, steps = 5, chip = "cpu", preview, init, mask, strength = .75 }) {
  const a = ["-m", join(dir, FILES[0].name), "--taesd", join(dir, FILES[1].name), "-p", prompt, "--cfg-scale", "1", "--sampling-method", "lcm", "--steps", String(steps), "-W", String(w), "-H", String(h), "--seed", String(seed), "--disable-image-metadata", "-o", out, "--backend", chip === "cpu" ? "cpu" : "vulkan0"];
  if (preview) a.push("--preview", "proj", "--preview-path", preview); if (init) a.push("-i", init, "--strength", String(strength)); if (mask) a.push("--mask", mask); return a;
}
/** Reads the program's progress bar: "| 2/6 - 8.31s/it". */
export function progressOf(text) { const m = [...text.matchAll(/\|\s*(\d+)\/(\d+)\s*-\s*[\d.]+\s*(?:s\/it|it\/s)/g)].at(-1); return m && +m[2] < 200 ? { done: +m[1], of: +m[2] } : null; }
