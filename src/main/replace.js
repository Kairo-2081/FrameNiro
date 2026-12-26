// Windows won't let an app draw its lock screen, but it can skip that page and go straight to the PIN.
// With the page gone, FrameNiro is what people see first. The PIN itself is never touched.
import { execFile } from "node:child_process";
import { join } from "node:path";
import { readFlag, readScreenOff } from "./rules.js";
const POLICY = "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\Personalization", VALUE = "NoLockScreen";
const OURS = "HKCU\\Software\\FrameNiro", MARK = "RemovedLockScreen"; // tells the uninstaller to put the page back
const sys = (n) => join(process.env.SystemRoot || "C:\\Windows", "System32", n);
const run = (file, args, timeout = 10000) => new Promise((done) => execFile(file, args, { windowsHide: true, timeout }, (e, out) => done({ ok: !e, out: String(out || "") })));
const flag = async (key, name) => { const r = await run(sys("reg.exe"), ["query", key, "/v", name, "/reg:64"]); return r.ok && readFlag(r.out, name); };

/** Runs one fixed registry command as administrator. Windows asks the person first. */
function asAdmin(args) {
  const code = `try{$p=Start-Process -FilePath '${sys("reg.exe")}' -ArgumentList '${args}' -Verb RunAs -WindowStyle Hidden -Wait -PassThru;exit $p.ExitCode}catch{exit 5}`;
  return run(sys("WindowsPowerShell\\v1.0\\powershell.exe"), ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(code, "utf16le").toString("base64")], 180000);
}
export async function replaceInfo() {
  if (process.platform !== "win32") return { on: false, screenOff: null };
  const [gone, ours, power] = await Promise.all([flag(POLICY, VALUE), flag(OURS, MARK), run(sys("powercfg.exe"), ["/query", "SCHEME_CURRENT", "SUB_VIDEO", "VIDEOIDLE"])]);
  return { on: gone && ours, screenOff: power.ok ? readScreenOff(power.out) : null };
}
/** Resolves to whether Windows really has the setting now, not whether the command ran. */
export async function replaceLock(on) {
  if (process.platform !== "win32") return false;
  if ((await flag(POLICY, VALUE)) !== on) await asAdmin(on ? `add "${POLICY}" /v ${VALUE} /t REG_DWORD /d 1 /f /reg:64` : `delete "${POLICY}" /v ${VALUE} /f /reg:64`);
  if ((await flag(POLICY, VALUE)) !== on) return false;
  await run(sys("reg.exe"), on ? ["add", OURS, "/v", MARK, "/t", "REG_DWORD", "/d", "1", "/f", "/reg:64"] : ["delete", OURS, "/v", MARK, "/f", "/reg:64"]);
  return true;
}
