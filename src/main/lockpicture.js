// Windows doesn't let apps draw on its lock screen, but it does let them choose its picture.
import { execFile } from "node:child_process";
import { writeFileSync, readdirSync, rmSync } from "node:fs";
import { readAnswer } from "./rules.js";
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
$k='HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
$spot=[bool](Get-ItemProperty $k -ErrorAction SilentlyContinue).RotatingLockScreenEnabled
if($spot){Set-ItemProperty $k RotatingLockScreenEnabled 0;Set-ItemProperty $k RotatingLockScreenOverlayEnabled 0}
$a=$ac.Invoke($null,@([Windows.System.UserProfile.LockScreen]::SetImageFileAsync($t.Result)));$a.Wait()
$now=[Windows.System.UserProfile.LockScreen]::OriginalImageFile
[Console]::Out.Write((ConvertTo-Json @{spotlight=$spot;now="$now"} -Compress))
`;
/** Sets the picture, then asks Windows which one it's using. Spotlight would replace it within a day, so it is switched off for the lock screen. */
export function setLockPicture(bytes) {
  if (process.platform !== "win32") return Promise.resolve({ ok: false });
  const dir = app.getPath("userData"), name = `lock-${Date.now()}.jpg`, file = join(dir, name); writeFileSync(file, Buffer.from(bytes));
  return new Promise((done) => execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(SCRIPT, "utf16le").toString("base64")], { env: { ...process.env, FRAMENIRO_PICTURE: file }, windowsHide: true, timeout: 20000 }, (e, out, err) => {
    if (e) return done({ ok: false, why: String(err || e.message).slice(0, 400) });
    for (const f of readdirSync(dir)) if (/^lock-\d+\.jpg$/.test(f) && f !== name) rmSync(join(dir, f), { force: true }); // Windows keeps its own copy
    done(readAnswer(out, name)); }));
}
