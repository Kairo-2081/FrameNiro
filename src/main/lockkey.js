// Watches for Win + L in its own process, because Windows waits for this code on every key press.
// It compares each key with the Windows key and L, and keeps nothing.
import { createRequire } from "node:module";
import { openPolicy } from "./lockpolicy.js";
const say = (type) => process.parentPort.postMessage(type), koffi = createRequire(import.meta.url)("koffi"), u = koffi.load("user32.dll");
const LWIN = 0x5b, RWIN = 0x5c, L = 0x4c, F24 = 0x87, UP = 2, HOLD = 700, LONGEST = 4000, REHOOK = 30000;
koffi.proto("intptr __stdcall KeyProc(int code, uintptr message, void* key)");
koffi.struct("MSG", { hwnd: "intptr", message: "uint", wParam: "uintptr", lParam: "intptr", time: "uint", x: "long", y: "long", extra: "uint" });
const hook = u.func("intptr __stdcall SetWindowsHookExW(int, KeyProc*, intptr, uint)"), unhook = u.func("bool __stdcall UnhookWindowsHookEx(intptr)"), next = u.func("intptr __stdcall CallNextHookEx(intptr, int, uintptr, void*)");
const wait = u.func("uint __stdcall MsgWaitForMultipleObjects(uint, void*, bool, uint, uint)"), peek = u.func("bool __stdcall PeekMessageW(_Out_ MSG*, intptr, uint, uint, uint)"), press = u.func("void __stdcall keybd_event(uint8, uint8, uint, uintptr)"), state = u.func("short __stdcall GetAsyncKeyState(int)");
const policy = openPolicy();
let win = false, l = false, since = 0, caught = 0, held = false, tell = false;
const hold = (on) => { if (held !== on && policy(on)) held = on; };
function key(code, message, p) {
  if (code === 0) { const vk = koffi.decode(p, "uint32"), m = Number(message), down = m === 0x100 || m === 0x104;
    if (vk === LWIN || vk === RWIN) { if (down && !win) { win = true; since = Date.now(); hold(true); } else if (!down) { win = false; if (Date.now() - caught > HOLD) hold(false); } }
    // F24 is FrameNiro's own shortcut. Pressing it from here lets Windows hand FrameNiro the keyboard, and keeps the Start menu shut.
    else if (vk === L && held && (win || l)) { if (down && !l) { l = true; caught = Date.now(); tell = true; press(F24, 0, 0, 0); press(F24, 0, UP, 0); } else if (!down) l = false; return 1; } else if (vk === L && !down) l = false; }
  return next(0, code, message, p);
}
if (!policy) say("denied");
else {
  policy(false); const proc = koffi.register(key, "KeyProc*"); let h = hook(13, proc, 0, 0), hooked = Date.now(); say(h ? "ready" : "failed");
  const loop = () => {
    wait(0, null, false, held ? 100 : 2000, 0x4ff); const m = {}; while (peek(m, 0, 0, 0, 1)); const now = Date.now();
    if (tell) { tell = false; say("pressed"); }
    // the key-up can be missed, for example when Windows locks, so the real key is checked too, once Windows has had time to notice it
    if (held && now - caught > HOLD && (!win || now - since > LONGEST || (now - since > 300 && !((state(LWIN) | state(RWIN)) & 0x8000)))) { win = false; hold(false); }
    if (now - hooked > REHOOK && !win) { unhook(h); h = hook(13, proc, 0, 0); hooked = now; } // Windows drops a watcher silently if the laptop was too busy to answer
    setImmediate(loop);
  }; loop();
}
