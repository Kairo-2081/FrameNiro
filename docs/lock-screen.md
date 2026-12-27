# Replacing the Windows lock screen

The **Replace the Windows lock screen** switch in Settings is off until you turn it on. This page says what it changes.

## What Windows is told

Windows doesn't let apps draw on its lock screen, so FrameNiro sets Windows' own `NoLockScreen` policy to skip that page. That needs administrator permission once. Your PIN stays exactly as it was. Some Windows builds may ignore the policy.

## How Win + L works

Windows answers Win + L before any app can. FrameNiro watches for the Windows key, and holds Windows' `DisableLockWorkstation` setting only while that key is down. If FrameNiro isn't running, or an administrator window is in front, Win + L locks as usual. Changing that setting normally needs an administrator, so turning this on gives your account permission to change values under your own `Policies\System` settings. Other apps you run could then change those too: one could block Task Manager or locking for your account, for example. It wouldn't give them administrator rights. Turning it off removes the permission.

The watcher runs in its own process, compares each key with the Windows key and L, and keeps nothing.

## When the laptop is locked

It locks when you leave FrameNiro, not when FrameNiro appears. Any key, click, swipe or switch to another window locks it and brings up the PIN. Press the lock key twice to lock at once.

If a design can't be drawn, FrameNiro locks Windows instead of leaving a black screen, then restarts itself.

## The picture on Windows' own lock screen

**Matching the lock picture** is a separate switch. It also switches off Windows Spotlight for the lock screen, since Spotlight would replace the picture.

## Putting it back

Turn the switch off, or uninstall FrameNiro. Both ask for permission, and both bring the Windows lock screen back. Tests check this on Windows for every change.
