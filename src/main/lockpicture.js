// Windows doesn't let apps draw on its lock screen, but it does let them choose its picture.
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { app } from "electron";
const SCRIPT = `
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$m=[System.WindowsRuntimeSystemExtensions].GetMethods()
$op=($m|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'})[0]
$ac=($m|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'})[0]
[void][Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
[void][Windows.System.UserProfile.LockScreen,Windows.System.UserProfile,ContentType=WindowsRuntime]
$t=$op.MakeGenericMethod([Windows.Storage.StorageFile]).Invoke($null,@([Windows.Storage.StorageFile]::GetFileFromPathAsync($env:FRAMENIRO_PICTURE)));$t.Wait()
$a=$ac.Invoke($null,@([Windows.System.UserProfile.LockScreen]::SetImageFileAsync($t.Result)));$a.Wait()
`;
export function setLockPicture(bytes) {
  if (process.platform !== "win32") return Promise.resolve({ ok: false });
  const file = join(app.getPath("userData"), `lock-${Date.now() % 2}.jpg`); writeFileSync(file, Buffer.from(bytes));
  return new Promise((done) => execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(SCRIPT, "utf16le").toString("base64")], { env: { ...process.env, FRAMENIRO_PICTURE: file }, windowsHide: true, timeout: 20000 }, (e, _o, err) => done(e ? { ok: false, why: String(err || e.message).slice(0, 400) } : { ok: true })));
}
