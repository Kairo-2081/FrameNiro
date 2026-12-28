import { Screen, loadFonts } from "/src/engine/engine.js";
import { currentScene } from "/src/engine/scenes.js";

const idle = new URLSearchParams(location.search).get("mode") === "idle", host = document.getElementById("host"), hint = document.getElementById("hint");
let screen, gentle = false, floor = 0, gone = false, shown = false;
niro.onRun((on) => { shown = on; screen?.set({ run: on && !gentle }); if (on) requestAnimationFrame(() => requestAnimationFrame(() => niro.painted())); }); // a hidden copy waits without moving
async function load() {
  shown ||= !idle || (await niro.shown());
  const st = await niro.state(), scene = currentScene(st); gentle = st.gentle; if (!scene) return; const data = { ...st.board, ...st.feeds }, act = async (k, id) => { if (k === "task") niro.task(id); if (k === "due") niro.due(id); if (k === "media") niro.media(id); if (k === "boost") niro.boost(); if (k === "focus" || k === "refocus") niro.focus(k, id); if (k === "app" && (await niro.app(id)) && idle) leave(); if (k === "contact" && (await niro.contact(id)) && idle) leave(); };
  const o = { act, data, h24: st.settings.h24, movement: st.settings.movement, grab: idle, floor: idle ? 0 : floor + 24, run: shown && !st.gentle, calm: !idle && st.settings.calmOnBattery };
  if (screen) { screen.set(o); screen.setData(data); if (JSON.stringify([scene.id, scene.rev, scene.look]) !== screen.sign) await screen.setScene(scene); } else { screen = new Screen(host, scene, o); await Promise.race([screen.ready, new Promise((r) => setTimeout(r, 4000))]); document.body.classList.add("ready"); }
  screen.sign = JSON.stringify([scene.id, scene.rev, scene.look]);
}
niro.onState(load); niro.onFeed((d) => screen?.setData(d)); niro.onTap((x, y) => document.elementFromPoint(x * innerWidth, y * innerHeight)?.closest("[data-act]")?.click()); niro.onSleep((on) => screen?.sleep(on)); niro.onFloor((px) => { floor = px; screen?.set({ floor: px + 24 }); });
niro.onPoint((x, y) => screen?.point(x, y)); niro.onLift((v) => { if (v >= 1) leave(false); else screen?.lift(v); });

function leave(tell = true) { if (gone) return; gone = true; if (tell) niro.lift(1); niro.leaving(); if (screen) { screen.onlifted = () => niro.idleEnd(); screen.lift(1); } setTimeout(() => niro.idleEnd(), 1200); }
function start() {
  let drag = null, quiet, first = null; const show = () => { document.body.classList.remove("quiet"); hint.classList.add("on"); clearTimeout(quiet); quiet = setTimeout(() => { document.body.classList.add("quiet"); hint.classList.remove("on"); }, 2600); };
  document.body.classList.add("quiet");
  addEventListener("pointermove", (e) => { if (gone) return; first ??= [e.clientX, e.clientY]; if (Math.hypot(e.clientX - first[0], e.clientY - first[1]) > 6) show(); screen?.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (drag) { const v = Math.max(0, Math.min(.98, ((drag.y - e.clientY) / innerHeight) * 1.9)); screen?.lift(v); niro.lift(v); } });
  addEventListener("pointerdown", (e) => { drag = { button: !!e.target.closest?.("[data-act]"), y: e.clientY, t: performance.now() }; });
  addEventListener("pointerup", (e) => { if (!drag || gone) return; const d = (drag.y - e.clientY) / innerHeight, onButton = drag.button, v = d / Math.max(.03, (performance.now() - drag.t) / 1000); drag = null; if (d > .2 || (d > .05 && v > .7)) return leave(); if (onButton && Math.abs(d) < .02) return; if (Math.abs(d) < .02) leave(); else { screen?.lift(0); niro.lift(0); } });
  addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > 20) leave(); }); addEventListener("keydown", (e) => { if (!["Shift", "Control", "Alt", "Meta"].includes(e.key)) { e.preventDefault(); leave(); } });
}
if (idle) start(); // before anything is drawn, so a key or click always leads out
loadFonts().finally(load);
