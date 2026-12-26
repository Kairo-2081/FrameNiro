import { cleanWorld } from "./world.js";
import { lookFor } from "./describe.js";
// The built-in screen, and how a saved record becomes something the engine can draw.
export const RIDGELINE = { id: "ridgeline", kind: "ridgeline", name: "Ridgeline", base: "/assets/scenes/ridgeline", palette: ["#8f69ab", "#e79a86", "#3d3780", "#f0c9b4", "#241c40"],
  meta: { w: 2720, h: 1700, cut: true }, look: { backdrop: "photo", face: "tall", layout: "line", size: .3, x: .5, y: .285, behind: true, light: "auto", week: true, battery: true, date: true, photo: { x: .52, y: .43, zoom: 1 } } };
export const hydrate = (rec, look) => (rec === "ridgeline" || rec?.kind === "ridgeline" ? { ...RIDGELINE, look: { ...RIDGELINE.look, ...look } } : { ...rec, base: `/scenes/${rec.id}` });
export const currentScene = (st) => { const id = st.settings.current; if (!id) return null; if (id === "ridgeline") return hydrate("ridgeline", st.ridgeline); const s = st.scenes.find((x) => x.id === id); return s ? hydrate(s) : hydrate("ridgeline", st.ridgeline); };

/** A living scene that hasn't been saved yet. */
export const living = (name, world, face) => { const w = cleanWorld(world); return { id: null, kind: "world", name, meta: {}, palette: w.colours, look: lookFor(w, face) }; };
/** Ready-made wallpapers, drawn by the same engine as the ones people describe. */
export const READY = [
  ["Northern Fjord", { place: "lake", body: "moon", colours: ["#050b1f", "#12305a", "#2f6f86", "#24476a", "#050a18", "#7ff0c8"], stars: 1, aurora: 1, x: .8, y: .82, size: .045, seed: 11 }],
  ["Last Light", { place: "dunes", body: "sun", colours: ["#3a2a5e", "#c2556b", "#ffb06a", "#c9714f", "#3b1a2c", "#ffe3b0"], x: .3, y: .47, size: .075, seed: 5 }, "serif"],
  ["Orbit", { place: "space", body: "planet", colours: ["#070616", "#3a1f6a", "#c2487a", "#3a4a90", "#0a1030", "#8fd8ff"], stars: 1, x: .8, y: .78, size: .06, seed: 14 }],
  ["Rain on Glass Towers", { place: "city", body: "moon", weather: "rain", amount: .8, colours: ["#0a0628", "#3a1f86", "#d0468f", "#4a3488", "#09051a", "#ffb0d8"], stars: .3, x: .18, y: .84, size: .045, seed: 61 }],
  ["Coral Tide", { place: "waves", colours: ["#0b0a2a", "#4a2fb0", "#ff5f8f", "#26a0d8", "#0b0a2a", "#ffd0b0"], seed: 2 }, "glass"],
  ["First Snow", { place: "forest", body: "moon", weather: "snow", amount: .7, colours: ["#0a1230", "#23406b", "#7aa0b8", "#3b6a80", "#050d18", "#e8f2ff"], stars: .8, x: .2, y: .8, size: .055, seed: 4 }],
  ["Violet Summit", { place: "mountains", body: "sun", colours: ["#2b2a5c", "#a0567f", "#ffb27a", "#6b5a8e", "#17132b", "#ffe0a8"], clouds: .5, x: .72, y: .5, size: .05, seed: 3 }],
  ["Candy Drift", { place: "orbs", colours: ["#1a1440", "#6a4ad0", "#ff8f6a", "#2fb8c8", "#100c28", "#ffe6c8"], seed: 7 }],
  ["Blossom Hills", { place: "hills", body: "sun", weather: "petals", amount: .8, colours: ["#3f8fdc", "#8cc6f0", "#ffe4dc", "#8ac0a0", "#2f6a50", "#fff4d0"], clouds: .5, x: .78, y: .8, size: .045, seed: 31 }],
  ["Island Evening", { place: "ocean", body: "sun", colours: ["#1b2a5a", "#8a4d87", "#ff9d6e", "#5a4a7a", "#120f26", "#ffdca0"], clouds: .6, x: .42, y: .41, size: .07, seed: 9 }, "serif"],
  ["Night Drive", { place: "neon", colours: ["#0a0428", "#5a1aa0", "#ff3f9f", "#3a1a80", "#0c0424", "#ffd84a"], seed: 1 }],
  ["Firefly Field", { place: "hills", weather: "fireflies", amount: .9, colours: ["#101a3a", "#3b4a7a", "#c98a9a", "#4a6a6a", "#0b1a18", "#f6e27a"], stars: .9, seed: 8 }, "light"],
].map(([name, world, face]) => living(name, world, face));
