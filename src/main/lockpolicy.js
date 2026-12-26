// One Windows setting decides whether Win + L locks the laptop. FrameNiro only ever holds it for a moment, while the
// Windows key is down, so Win + L keeps working normally whenever FrameNiro isn't there to answer it.
import { createRequire } from "node:module";
const HKCU = -2147483647, SET_VALUE = 0x0002, WOW64_64 = 0x0100, PATH = "Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System", NAME = "DisableLockWorkstation";
/** Returns a function that holds or releases Win + L, or null if this person's account may not. */
export function openPolicy() {
  if (process.platform !== "win32") return null;
  const a = createRequire(import.meta.url)("koffi").load("advapi32.dll"), open = a.func("long __stdcall RegOpenKeyExW(intptr, str16, uint, uint, _Out_ intptr*)"), set = a.func("long __stdcall RegSetValueExW(intptr, str16, uint, uint, _In_ uint32*, uint)"), key = [0];
  if (open(HKCU, PATH, 0, SET_VALUE | WOW64_64, key) !== 0) return null;
  return (hold) => set(key[0], NAME, 0, 4, [hold ? 1 : 0], 4) === 0;
}
