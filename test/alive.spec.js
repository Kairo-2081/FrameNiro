// Runs on its own, because it closes Windows Explorer.
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
const ps = (code) => execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", code], { encoding: "utf8" }).trim();
/** How many different colours a grid of points on the real screen has, and the window class at its middle. */
const look = () => ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; (New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep -Milliseconds 900; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $s=@{}; for($x=20;$x -lt $b.Width;$x+=40){for($y=20;$y -lt $b.Height-60;$y+=40){$s[$i.GetPixel($x,$y).ToArgb()]=1}}; $s.Count`);
/** How many FrameNiro windows are inside Explorer's desktop. */
const inside = () => ps(`Add-Type -Name H -Namespace U -MemberDefinition '[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr p,IntPtr a,string c,string t);'; $n=0; $tops=@([U.H]::FindWindowEx(0,0,'Progman',[NullString]::Value)); $h=[IntPtr]::Zero; while(($h=[U.H]::FindWindowEx(0,$h,'WorkerW',[NullString]::Value)) -ne 0){$tops+=$h}; foreach($t in $tops){ if($t -ne 0 -and [U.H]::FindWindowEx($t,0,'Chrome_WidgetWin_1',[NullString]::Value) -ne 0){$n++} }; $n`);
test("the desktop design survives Explorer closing, and comes back with it", async () => {
  test.skip(process.platform !== "win32", "Windows only"); const data = mkdtempSync(join(tmpdir(), "frameniro-")), env = { ...process.env, FRAMENIRO_DATA: data }; delete env.NODE_OPTIONS;
  const app = await electron.launch({ args: [join(import.meta.dirname, "..")], env }), page = await app.firstWindow(); let code; app.process().on("exit", (c) => (code = c)); await page.waitForSelector("body[data-ready='1']");
  const wall = () => app.windows().filter((w) => w.url().includes("mode=desktop")).length, state = () => page.evaluate(() => niro.state());
  await page.evaluate(() => niro.settings({ current: "ridgeline", asked: true, idle: false, desktop: true })); await expect.poll(wall, { timeout: 15000 }).toBe(1); await expect.poll(inside, { timeout: 20000 }).toBe("1"); await page.waitForTimeout(2500); const before = +look(); expect(before).toBeGreaterThan(60);
  for (let n = 1; n <= 3; n++) {
    ps("Stop-Process -Name explorer -Force"); await new Promise((r) => setTimeout(r, 6000)); expect(code, `still running after ${n}`).toBeUndefined();
    if (n === 2) await new Promise((r) => setTimeout(r, 7000)); // a slow restart
    ps("if (!(Get-Process explorer -ErrorAction SilentlyContinue)) { Start-Process explorer }"); await expect.poll(inside, { timeout: 40000 }).toBe("1"); await expect.poll(wall).toBe(1); await page.waitForTimeout(3000); expect((await state()).problem).toBe(null); const now = +look(); console.log(`WINS colours ${before} ${now}`); expect(now).toBeGreaterThan(before / 3);
  }
  await page.evaluate(() => niro.settings({ desktop: false })); await expect.poll(inside, { timeout: 10000 }).toBe("0"); expect(code).toBeUndefined(); await app.close(); rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
});
