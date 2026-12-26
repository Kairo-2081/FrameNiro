import { app } from "electron";
import { join } from "node:path";
import { readFileSync, writeFileSync, renameSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";

import { cleanWorld } from "../engine/world.js";
import { DEFAULTS, FILES, ID, PHOTO, cleanSettings, cleanBoard } from "./rules.js";

const root = () => app.getPath("userData"), dir = () => join(root(), "scenes");
export const sceneFile = (id, name) => (ID.test(id) && FILES.includes(name) ? join(dir(), id, name) : null);
const save = (file, data) => { writeFileSync(file + ".tmp", data); renameSync(file + ".tmp", file); };

let cache;
export function settings() { if (!cache) { try { cache = cleanSettings(JSON.parse(readFileSync(join(root(), "settings.json"), "utf8"))); } catch { cache = { ...DEFAULTS }; } } return cache; }
export function updateSettings(patch) { cache = cleanSettings(patch, settings()); mkdirSync(root(), { recursive: true }); save(join(root(), "settings.json"), JSON.stringify(cache, null, 2)); return cache; }

export function scenes() {
  if (!existsSync(dir())) return [];
  return readdirSync(dir()).filter((d) => ID.test(d)).flatMap((d) => { try { return [JSON.parse(readFileSync(join(dir(), d, "scene.json"), "utf8"))]; } catch { return []; } }).sort((a, b) => b.created - a.created);
}
export function saveScene(scene, files) {
  const id = ID.test(scene.id || "") ? scene.id : randomUUID(), to = join(dir(), id), old = scenes().find((s) => s.id === id); mkdirSync(to, { recursive: true });
  for (const [name, bytes] of Object.entries(files || {})) if (FILES.includes(name)) save(join(to, name), Buffer.from(bytes));
  const world = scene.look?.world ? cleanWorld(scene.look.world) : null; if (world) { scene = { ...scene, meta: {}, palette: world.colours, look: { ...scene.look, world } }; files = null; }
  const out = { id, kind: world ? "world" : "photo", name: String(scene.name || "Untitled").slice(0, 60), created: old?.created ?? Date.now(), rev: (old?.rev || 0) + 1, meta: scene.meta, palette: scene.palette, look: scene.look };
  save(join(to, "scene.json"), JSON.stringify(out)); return out;
}
export function removeScene(id) { if (ID.test(id)) rmSync(join(dir(), id), { recursive: true, force: true }); if (settings().current === id) updateSettings({ current: null }); }
/** The built-in mountain can be restyled too; its look lives beside the settings. */
export function ridgelineLook(patch) { const f = join(root(), "ridgeline.json"); if (patch) { mkdirSync(root(), { recursive: true }); save(f, JSON.stringify(patch)); return patch; } try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } }

let boardCache;
export function board(next) { const f = join(root(), "board.json"); if (next) { boardCache = cleanBoard(next); mkdirSync(root(), { recursive: true }); save(f, JSON.stringify(boardCache)); } if (!boardCache) { try { boardCache = cleanBoard(JSON.parse(readFileSync(f, "utf8"))); } catch { boardCache = cleanBoard({}); } } return boardCache; }

export const galleryFile = (id) => (PHOTO.test(id) ? join(root(), "gallery", id + ".jpg") : null);
export function addPhoto(bytes) { if (!(bytes?.byteLength > 0 && bytes.byteLength < 2e7)) throw new Error("Not a photo"); const id = randomUUID(); mkdirSync(join(root(), "gallery"), { recursive: true }); save(galleryFile(id), Buffer.from(bytes)); return id; }
/** Removes gallery photos that no widget or person uses any more. Runs once at start. */
export function sweepGallery() { const d = join(root(), "gallery"); if (!existsSync(d)) return; const used = JSON.stringify([scenes(), ridgelineLook(), board()]); for (const f of readdirSync(d)) if (!used.includes(f.replace(/\.jpg$/, ""))) rmSync(join(d, f), { force: true }); }
