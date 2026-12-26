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
  ["Northern Fjord", "Nature", { place: "lake", body: "moon", colours: ["#050b1f", "#12305a", "#2f6f86", "#24476a", "#050a18", "#7ff0c8"], stars: 1, aurora: 1, x: .8, y: .82, size: .045, seed: 11 }],
  ["Violet Summit", "Nature", { place: "mountains", body: "sun", colours: ["#2b2a5c", "#a0567f", "#ffb27a", "#6b5a8e", "#17132b", "#ffe0a8"], clouds: .5, x: .72, y: .5, size: .05, seed: 3 }],
  ["First Snow", "Nature", { place: "forest", body: "moon", weather: "snow", amount: .7, colours: ["#0a1230", "#23406b", "#7aa0b8", "#3b6a80", "#050d18", "#e8f2ff"], stars: .8, x: .2, y: .8, size: .055, seed: 4 }],
  ["Blossom Hills", "Nature", { place: "hills", body: "sun", weather: "petals", amount: .8, colours: ["#3f8fdc", "#8cc6f0", "#ffe4dc", "#8ac0a0", "#2f6a50", "#fff4d0"], clouds: .5, x: .78, y: .8, size: .045, seed: 31 }],
  ["Last Light", "Nature", { place: "dunes", body: "sun", colours: ["#3a2a5e", "#c2556b", "#ffb06a", "#c9714f", "#3b1a2c", "#ffe3b0"], x: .3, y: .47, size: .075, seed: 5 }, "serif"],
  ["Firefly Field", "Nature", { place: "hills", weather: "fireflies", amount: .9, colours: ["#101a3a", "#3b4a7a", "#c98a9a", "#4a6a6a", "#0b1a18", "#f6e27a"], stars: .9, seed: 8 }, "light"],
  ["Misty Pines", "Nature", { place: "forest", weather: "mist", amount: .8, colours: ["#2c4a52", "#6f979a", "#dfe6d6", "#6d8f8a", "#10231f", "#fff3d6"], seed: 23 }],
  ["Autumn Wood", "Nature", { place: "forest", body: "sun", weather: "petals", amount: .7, colours: ["#5a3550", "#c4693f", "#ffc56a", "#b5623a", "#2a1216", "#ffe6a8"], clouds: .3, x: .72, y: .5, size: .055, seed: 16 }, "serif"],
  ["Desert Stars", "Nature", { place: "dunes", body: "moon", colours: ["#070d26", "#22366b", "#7f86b8", "#4a5688", "#0b1026", "#eaf0ff"], stars: 1, x: .76, y: .8, size: .045, seed: 27 }],
  ["Nouka at Dusk", "Water", { place: "river", body: "sun", colours: ["#2d2a5e", "#c05a6c", "#ffb26a", "#6a4660", "#1c1228", "#ffe3b0"], clouds: .4, x: .66, y: .42, size: .07, seed: 2 }, "serif"],
  ["Monsoon River", "Water", { place: "river", weather: "rain", amount: .8, colours: ["#1c2f3c", "#4a6a74", "#a9bdb8", "#4f7068", "#0c1a1c", "#f2dcae"], clouds: .9, seed: 9 }],
  ["Coral Garden", "Water", { place: "reef", colours: ["#5fd6e4", "#1f86b0", "#0a3566", "#ff7f73", "#052038", "#f0fff2"], x: .38, seed: 3 }, "glass"],
  ["Deep Blue", "Water", { place: "reef", colours: ["#2f7fd0", "#143f8c", "#070f38", "#b26ae8", "#040820", "#c4f4ff"], x: .66, seed: 12 }, "light"],
  ["Island Evening", "Water", { place: "ocean", body: "sun", colours: ["#1b2a5a", "#8a4d87", "#ff9d6e", "#5a4a7a", "#120f26", "#ffdca0"], clouds: .6, x: .42, y: .41, size: .07, seed: 9 }, "serif"],
  ["Glacier Morning", "Water", { place: "lake", body: "sun", colours: ["#4a86c4", "#a3c9e4", "#f4ece4", "#8aa9c0", "#1f3f54", "#fff6e2"], clouds: .5, x: .26, y: .74, size: .04, seed: 19 }],
  ["Rain on Glass Towers", "City", { place: "city", body: "moon", weather: "rain", amount: .8, colours: ["#0a0628", "#3a1f86", "#d0468f", "#4a3488", "#09051a", "#ffb0d8"], stars: .3, x: .18, y: .84, size: .045, seed: 61 }],
  ["Night Drive", "City", { place: "neon", colours: ["#0a0428", "#5a1aa0", "#ff3f9f", "#3a1a80", "#0c0424", "#ffd84a"], seed: 1 }],
  ["Golden Skyline", "City", { place: "city", body: "sun", colours: ["#3b3566", "#c46a62", "#ffc27a", "#8d5a6c", "#1d1428", "#ffe9b4"], clouds: .4, x: .7, y: .5, size: .06, seed: 34 }, "serif"],
  ["City in Snow", "City", { place: "city", weather: "snow", amount: .8, colours: ["#0f1a38", "#33507c", "#93abc2", "#4a668a", "#0a1122", "#ffd99a"], seed: 44 }],
  ["Acid Grid", "City", { place: "neon", colours: ["#021a24", "#067a78", "#7dff9a", "#0a5a5c", "#02141a", "#f4ff7a"], seed: 6 }, "light"],
  ["Metro Fog", "City", { place: "city", weather: "mist", amount: .8, colours: ["#5b7fa8", "#b9a8bc", "#ffdcc0", "#93879c", "#3a3650", "#fff2d8"], seed: 71 }],
  ["Orbit", "Space", { place: "space", body: "planet", colours: ["#070616", "#3a1f6a", "#c2487a", "#3a4a90", "#0a1030", "#8fd8ff"], stars: 1, x: .8, y: .78, size: .06, seed: 14 }],
  ["Red World", "Space", { place: "space", body: "moon", colours: ["#0c0508", "#4a1a22", "#c8563a", "#a8482e", "#2a0d0c", "#ffc9a0"], stars: 1, x: .2, y: .8, size: .05, seed: 38 }],
  ["Emerald Nebula", "Space", { place: "space", body: "planet", colours: ["#03100f", "#0f4a44", "#4fd08e", "#1f6a70", "#04191c", "#eaffb8"], stars: 1, x: .22, y: .8, size: .055, seed: 52 }],
  ["Quiet Moon", "Space", { place: "space", body: "moon", colours: ["#05070f", "#1c2640", "#5a6c90", "#7c8498", "#14171f", "#eef4ff"], stars: 1, x: .78, y: .8, size: .06, seed: 21 }, "light"],
  ["Coral Tide", "Abstract", { place: "waves", colours: ["#0b0a2a", "#4a2fb0", "#ff5f8f", "#26a0d8", "#0b0a2a", "#ffd0b0"], seed: 2 }, "glass"],
  ["Candy Drift", "Abstract", { place: "orbs", colours: ["#1a1440", "#6a4ad0", "#ff8f6a", "#2fb8c8", "#100c28", "#ffe6c8"], seed: 7 }],
  ["Mint Silk", "Abstract", { place: "waves", colours: ["#06201f", "#0f6a60", "#8ff0c0", "#1f8a9a", "#041413", "#f4ffd8"], seed: 13 }],
  ["Peach Folds", "Abstract", { place: "waves", colours: ["#ffe9d8", "#ffc4a8", "#ff9a8a", "#c878a8", "#5a3a68", "#fffaf0"], seed: 25 }, "serif"],
  ["Graphite", "Abstract", { place: "orbs", colours: ["#0c0e13", "#3b414e", "#9aa3b2", "#5a6272", "#08090d", "#f4f7fb"], seed: 17 }, "light"],
  ["Lantern Night", "Storybook", { place: "lanterns", colours: ["#0a0d2c", "#2a2560", "#a04a5c", "#2c2550", "#070818", "#ffc774"], stars: .8, seed: 4 }],
  ["Jade Lanterns", "Storybook", { place: "lanterns", body: "moon", colours: ["#04161c", "#0e4148", "#4c8a7c", "#15484a", "#030e12", "#ffd58a"], stars: .7, x: .22, y: .82, size: .04, seed: 15 }, "light"],
  ["Balloon Morning", "Storybook", { place: "balloons", body: "sun", colours: ["#3f86d4", "#e8788a", "#ff9a5c", "#3f9a92", "#2c4a4a", "#fff0c8"], clouds: .5, x: .78, y: .5, size: .05, seed: 5 }],
  ["Balloons at Dusk", "Storybook", { place: "balloons", body: "sun", colours: ["#2a2a66", "#a8508a", "#ffa468", "#4a5aa8", "#1a1534", "#ffe2a4"], clouds: .5, x: .24, y: .47, size: .06, seed: 28 }, "serif"],
  ["Moonlit Sail", "Storybook", { place: "river", body: "moon", colours: ["#060b24", "#1e3468", "#6a86b4", "#2c456e", "#050a18", "#f0f4ff"], stars: 1, x: .3, y: .8, size: .05, seed: 40 }],
  ["Magic Wood", "Storybook", { place: "forest", body: "moon", weather: "fireflies", amount: .9, colours: ["#0a0f33", "#3a2a78", "#8a6ac0", "#3c4a90", "#060a1e", "#ffe08a"], stars: .8, x: .76, y: .82, size: .05, seed: 33 }],
].map(([name, group, world, face]) => ({ ...living(name, world, face), group }));
export const GROUPS = [...new Set(READY.map((s) => s.group))];
