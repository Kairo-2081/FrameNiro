// Windows won't let an app draw its lock screen, but it can skip that page and go straight to the PIN.
// With the page gone, FrameNiro is what people see first. The PIN itself is never touched.
import { execFile } from "node:child_process";
import { join } from "node:path";
import { openPolicy } from "./lockpolicy.js";
import { readFlag, readScreenOff } from "./rules.js";
const POLICY = "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\Personalization", VALUE = "NoLockScreen";
const OURS = "HKCU\\Software\\FrameNiro", MARK = "RemovedLockScreen", KEYMARK = "AnswersLockKey"; // tells the uninstaller to put the page back
const sys = (n) => join(process.env.SystemRoot || "C:\\Windows", "System32", n);
const run = (file, args, timeout = 10000) => new Promise((done) => execFile(file, args, { windowsHide: true, timeout }, (e, out) => done({ ok: !e, out: String(out || "") })));
const flag = async (key, name) => { const r = await run(sys("reg.exe"), ["query", key, "/v", name, "/reg:64"]); return r.ok && readFlag(r.out, name); };

const KEYS = "Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System", PS = "WindowsPowerShell\\v1.0\\powershell.exe", pack = (code) => Buffer.from(code, "utf16le").toString("base64");
const shell = (code, timeout) => run(sys(PS), ["-NoProfile", "-NonInteractive", "-EncodedCommand", pack(code)], timeout);
/** The only commands ever run as administrator. Nothing from outside this file goes into them except the account's own ID. */
const PAGE = (gone) => `$p='HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Personalization';${gone ? `if(!(Test-Path $p)){New-Item $p -Force|Out-Null};Set-ItemProperty $p ${VALUE} 1 -Type DWord` : `Remove-ItemProperty $p ${VALUE} -ErrorAction SilentlyContinue`};`;
/** Lets this account hold Win + L for a moment. Normally only an administrator may change these settings, even for their own account. */
const KEY = (sid, on) => `$n='${sid}\\${KEYS}';$u=[Microsoft.Win32.Registry]::Users;$u.CreateSubKey($n).Close();$k=$u.OpenSubKey($n,'ReadWriteSubTree','FullControl');$a=$k.GetAccessControl('Access');$r=New-Object Security.AccessControl.RegistryAccessRule((New-Object Security.Principal.SecurityIdentifier '${sid}'),'SetValue','Allow');${on ? "$a.AddAccessRule($r)" : "[void]$a.RemoveAccessRuleSpecific($r)"};$k.SetAccessControl($a);$k.DeleteValue('DisableLockWorkstation',$false);`;
async function asAdmin(code) { await shell(`try{$p=Start-Process -FilePath '${sys(PS)}' -ArgumentList '-NoProfile -NonInteractive -EncodedCommand ${pack(code)}' -Verb RunAs -WindowStyle Hidden -Wait -PassThru;exit $p.ExitCode}catch{exit 5}`, 180000); }
async function account() { const r = await shell("[Security.Principal.WindowsIdentity]::GetCurrent().User.Value", 20000), sid = r.out.trim(); return /^S-1-[\d-]+$/.test(sid) ? sid : null; }
const mark = (name, on) => run(sys("reg.exe"), on ? ["add", OURS, "/v", name, "/t", "REG_DWORD", "/d", "1", "/f", "/reg:64"] : ["delete", OURS, "/v", name, "/f", "/reg:64"]);

export async function replaceInfo() {
  if (process.platform !== "win32") return { on: false, screenOff: null };
  const [gone, ours, power] = await Promise.all([flag(POLICY, VALUE), flag(OURS, MARK), run(sys("powercfg.exe"), ["/query", "SCHEME_CURRENT", "SUB_VIDEO", "VIDEOIDLE"])]);
  return { on: gone && ours, screenOff: power.ok ? readScreenOff(power.out) : null };
}
/** `page` removes the Windows lock screen and `key` lets FrameNiro answer Win + L. Either can be left out. Windows asks once for both. Resolves to what Windows really has now. */
export async function replaceLock({ page, key }) {
  if (process.platform !== "win32") return { page: false, key: false };
  let code = ""; if (page !== undefined && (await flag(POLICY, VALUE)) !== page) code += PAGE(page);
  if (key !== undefined && ((await flag(OURS, KEYMARK)) !== key || (key && !openPolicy()))) { const sid = await account(); if (sid) code += KEY(sid, key); }
  if (code) await asAdmin(code);
  const now = { page: await flag(POLICY, VALUE), key: !!openPolicy() };
  if (page !== undefined && now.page === page) await mark(MARK, page); if (key && now.key) await mark(KEYMARK, true); if (key === false) await mark(KEYMARK, false);
  return now;
}
