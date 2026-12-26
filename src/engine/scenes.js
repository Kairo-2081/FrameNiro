import { cleanWorld } from "./world.js";
import { lookFor } from "./describe.js";
import { PHOTOS } from "./photos.js";
// The built-in screen, and how a saved record becomes something the engine can draw.
export const RIDGELINE = { id: "ridgeline", kind: "ridgeline", name: "Ridgeline", base: "/assets/scenes/ridgeline", palette: ["#8f69ab", "#e79a86", "#3d3780", "#f0c9b4", "#241c40"],
  meta: { w: 2720, h: 1700, cut: true }, look: { backdrop: "photo", face: "tall", layout: "line", size: .3, x: .5, y: .285, behind: true, light: "auto", week: true, battery: true, date: true, photo: { x: .52, y: .43, zoom: 1 } } };
export const hydrate = (rec, look) => (rec === "ridgeline" || rec?.kind === "ridgeline" ? { ...RIDGELINE, look: { ...RIDGELINE.look, ...look } } : { ...rec, base: `/scenes/${rec.id}` });
export const currentScene = (st) => { const id = st.settings.current; if (!id) return null; if (id === "ridgeline") return hydrate("ridgeline", st.ridgeline); const s = st.scenes.find((x) => x.id === id); return s ? hydrate(s) : hydrate("ridgeline", st.ridgeline); };

/** A living scene that hasn't been saved yet. */
export const living = (name, world, face) => { const w = cleanWorld(world); return { id: null, kind: "world", name, meta: {}, palette: w.colours, look: lookFor(w, face) }; };
/** A ready wallpaper made from a photograph. */
const photo = ({ id, name, group, meta, palette, look }) => ({ id: null, ready: id, kind: "photo", name, group, base: `/assets/ready/${id}`, meta, palette, look });
/** Ready-made wallpapers: photographs first, then scenes the engine draws, which move. */
export const READY = [...PHOTOS.map(photo), ...[
  ["Northern Fjord", "Moving", { place: "lake", body: "moon", colours: ["#050b1f", "#12305a", "#2f6f86", "#24476a", "#050a18", "#7ff0c8"], stars: 1, aurora: 1, x: .8, y: .82, size: .045, seed: 11 }],
  ["Orbit", "Moving", { place: "space", body: "planet", colours: ["#070616", "#3a1f6a", "#c2487a", "#3a4a90", "#0a1030", "#8fd8ff"], stars: 1, x: .8, y: .78, size: .06, seed: 14 }],
  ["Emerald Nebula", "Moving", { place: "space", body: "planet", colours: ["#03100f", "#0f4a44", "#4fd08e", "#1f6a70", "#04191c", "#eaffb8"], stars: 1, x: .22, y: .8, size: .055, seed: 52 }],
  ["Quiet Moon", "Moving", { place: "space", body: "moon", colours: ["#05070f", "#1c2640", "#5a6c90", "#7c8498", "#14171f", "#eef4ff"], stars: 1, x: .78, y: .8, size: .06, seed: 21 }, "light"],
  ["Coral Tide", "Moving", { place: "waves", colours: ["#0b0a2a", "#4a2fb0", "#ff5f8f", "#26a0d8", "#0b0a2a", "#ffd0b0"], seed: 2 }, "glass"],
  ["Graphite", "Moving", { place: "orbs", colours: ["#0c0e13", "#3b414e", "#9aa3b2", "#5a6272", "#08090d", "#f4f7fb"], seed: 17 }, "light"],
].map(([name, group, world, face]) => ({ ...living(name, world, face), group }))];
export const GROUPS = [...new Set(READY.map((s) => s.group))];
