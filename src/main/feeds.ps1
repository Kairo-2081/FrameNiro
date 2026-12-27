# Reads what Windows already knows: the song that's playing, and waiting notifications.
# Writes one JSON object per line. Takes "toggle", "next" and "prev" on standard input, and stops when that closes.
param([switch]$Media, [switch]$Notes)
$ErrorActionPreference = 'Stop'
$out = New-Object IO.StreamWriter ([Console]::OpenStandardOutput()), (New-Object Text.UTF8Encoding $false); $out.AutoFlush = $true
$in = New-Object IO.StreamReader ([Console]::OpenStandardInput())
function Send($o) { $out.WriteLine((ConvertTo-Json $o -Compress -Depth 5)) }
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); if (-not $t.Wait(5000)) { throw 'Windows took too long' }; $t.Result }

$mgr = $null; $listener = $null; $lastSong = ''; $lastMedia = ''; $lastNotes = ''
if ($Media) {
  try {
    $M = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
    $P = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
    $S = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
    $mgr = Await ($M::RequestAsync()) $M; Send @{ feed = 'media'; ok = $true; song = $null }
  } catch { Send @{ feed = 'media'; ok = $false; why = "$_" } }
}
if ($Notes) {
  try {
    $L = [Windows.UI.Notifications.Management.UserNotificationListener, Windows.UI.Notifications.Management, ContentType = WindowsRuntime]
    $A = [Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus, Windows.UI.Notifications.Management, ContentType = WindowsRuntime]
    [void][Windows.UI.Notifications.UserNotification, Windows.UI.Notifications, ContentType = WindowsRuntime]
    $K = [Windows.UI.Notifications.NotificationKinds, Windows.UI.Notifications, ContentType = WindowsRuntime]
    $listener = $L::Current; $access = Await ($listener.RequestAccessAsync()) $A
    if ("$access" -ne 'Allowed') { Send @{ feed = 'notes'; ok = $false; why = "$access" }; $listener = $null }
  } catch { Send @{ feed = 'notes'; ok = $false; why = "$_" }; $listener = $null }
}

function Session { $all = @($mgr.GetSessions()); $s = $all | Where-Object { $_.SourceAppUserModelId -match 'spotify' } | Select-Object -First 1; if ($s) { $s } else { $mgr.GetCurrentSession() } }
function Art($p) {
  try { if (-not $p.Thumbnail) { return $null }; $r = Await ($p.Thumbnail.OpenReadAsync()) $S; $st = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($r); $m = New-Object IO.MemoryStream; $st.CopyTo($m); $st.Dispose()
    if ($m.Length -gt 0 -and $m.Length -lt 3MB) { [Convert]::ToBase64String($m.ToArray()) } } catch { $null }
}
function ReadMedia {
  $s = Session; if (-not $s) { if ($script:lastMedia -ne 'none') { $script:lastMedia = 'none'; $script:lastSong = ''; Send @{ feed = 'media'; ok = $true; song = $null } }; return }
  $p = Await ($s.TryGetMediaPropertiesAsync()) $P; $t = $s.GetTimelineProperties(); $playing = "$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing'
  $song = "$($p.Title)|$($p.Artist)"; $at = $t.LastUpdatedTime.ToUnixTimeMilliseconds(); $key = "$song|$playing|$($t.Position.TotalSeconds)|$at"
  if ($key -eq $script:lastMedia) { return }; $script:lastMedia = $key
  $o = @{ feed = 'media'; ok = $true; song = @{ title = $p.Title; artist = $p.Artist; app = $s.SourceAppUserModelId; playing = $playing; position = $t.Position.TotalSeconds; length = $t.EndTime.TotalSeconds; at = $at } }
  if ($song -ne $script:lastSong) { $script:lastSong = $song; $o.art = Art $p; $o.newArt = $true }; Send $o
}
function ReadNotes {
  $list = Await ($listener.GetNotificationsAsync($K::Toast)) ([System.Collections.Generic.IReadOnlyList[Windows.UI.Notifications.UserNotification]])
  $items = @(foreach ($n in $list) { $app = 'App'; try { $app = $n.AppInfo.DisplayInfo.DisplayName } catch {}; $text = @(); try { $text = @($n.Notification.Visual.GetBinding('ToastGeneric').GetTextElements() | ForEach-Object { $_.Text }) } catch {}
    @{ id = "$($n.Id)"; app = "$app"; title = "$($text[0])"; body = "$(($text | Select-Object -Skip 1) -join ' ')"; at = $n.CreationTime.ToUnixTimeMilliseconds() } })
  $items = @($items | Sort-Object { -$_.at } | Select-Object -First 40); $key = ($items | ForEach-Object { $_.id }) -join ','
  if ($key -ne $script:lastNotes -or -not $script:notesSent) { $script:lastNotes = $key; $script:notesSent = $true; Send @{ feed = 'notes'; ok = $true; items = $items } }
}

$line = $in.ReadLineAsync(); $tick = 0
while ($true) {
  if ($line.IsCompleted) {
    $cmd = $line.Result; if ($null -eq $cmd) { exit }
    try { if ($mgr -and ($s = Session)) { switch ($cmd) { 'toggle' { [void]$s.TryTogglePlayPauseAsync() } 'next' { [void]$s.TrySkipNextAsync() } 'prev' { [void]$s.TrySkipPreviousAsync() } } } } catch {}
    $line = $in.ReadLineAsync()
  }
  if ($mgr) { try { ReadMedia } catch { } }
  if ($listener -and $tick % 4 -eq 0) { try { ReadNotes } catch { Send @{ feed = 'notes'; ok = $false; why = "$_" }; $listener = $null } }
  $tick++; [void]$line.Wait(1000) # wakes at once when a button is pressed
}
