// The built-in screen, and how a saved record becomes something the engine can draw.
export const RIDGELINE = { id: "ridgeline", kind: "ridgeline", name: "Ridgeline", base: "/assets/scenes/ridgeline", palette: ["#8f69ab", "#e79a86", "#3d3780", "#f0c9b4", "#241c40"],
  meta: { w: 2720, h: 1700, cut: true }, look: { backdrop: "photo", face: "tall", layout: "line", size: .3, x: .5, y: .285, behind: true, light: "auto", week: true, battery: true, date: true, photo: { x: .52, y: .43, zoom: 1 } } };
export const hydrate = (rec, look) => (rec === "ridgeline" || rec?.kind === "ridgeline" ? { ...RIDGELINE, look: { ...RIDGELINE.look, ...look } } : { ...rec, base: `/scenes/${rec.id}` });
export const currentScene = (st) => { const id = st.settings.current; if (!id) return null; if (id === "ridgeline") return hydrate("ridgeline", st.ridgeline); const s = st.scenes.find((x) => x.id === id); return s ? hydrate(s) : hydrate("ridgeline", st.ridgeline); };
