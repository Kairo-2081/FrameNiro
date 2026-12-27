<div align="center">

<img src="./assets/icon/icon.svg" alt="FrameNiro" width="88" />

# FrameNiro

**Any photo or idea, made into a screen worth waking up to.**

A Windows app that turns a photo, or a sentence, into a phone-style lock screen design,
with the clock standing behind the subject.

[![CI](https://github.com/Kairo-2081/FrameNiro/actions/workflows/ci.yml/badge.svg)](https://github.com/Kairo-2081/FrameNiro/actions/workflows/ci.yml)
![Windows 10 and 11](https://img.shields.io/badge/Windows-10%20%7C%2011-3a3480)
![Electron](https://img.shields.io/badge/Electron-45-47848f?logo=electron&logoColor=white)
![Runs offline](https://img.shields.io/badge/photos-never%20leave%20the%20laptop-9a68ac)

<img src="./.github/assets/home.jpg" alt="FrameNiro's home screen showing Ridgeline, the built-in mountain, at dusk, with the summit in front of the clock" width="900" />

</div>

## What it does

1. **Drop in a photo.** The app finds the person, pet, object or skyline and cuts it out.
2. **Fit it to your screen.** Crop it, or keep the whole photo and let AI fill the sides. Small or blurry photos can be made HD.
3. **Pick one of six designs** made from that photo's shape and colours.
4. **Adjust it.** Drag the clock, reframe the photo, change the face or fix the cutout with a brush.
5. **Use it.** It sits behind your desktop icons, and fills the screen when the laptop is idle until you swipe up.

<img src="./.github/assets/designs.jpg" alt="Six designs made from one photo of a rocket at night" width="900" />

<img src="./.github/assets/editor.jpg" alt="The editor, with clock faces, layout, depth, backdrop and colour controls" width="900" />

## Make a wallpaper

No photo needed. Press **Make a wallpaper** and describe anything, or pick one of 39 ready ones: 33 real photographs with the clock behind the peaks, towers and petals, and 6 scenes that move.

<img src="./.github/assets/living.jpg" alt="The Make a wallpaper screen, with a box to describe one and a grid of ready ones" width="900" />

**Places you describe move.** *A snowy forest at night* gives you four living scenes in a moment: snow falls, water ripples, city lights flicker. Point at one to see it move.

**People, animals, cartoons and objects are drawn as pictures.** Short descriptions are met with up to three questions, only about what's missing. Type *a fox* and it asks how it should look, what it's doing and where it is. Write it all yourself and it asks nothing.

<img src="./.github/assets/ask.jpg" alt="Three questions about a fox: how it should look, how it should appear and where it is, with the full description below" width="900" />

<img src="./.github/assets/drawn.jpg" alt="Designs made from the words a cricketer hitting a six, with Cartoon chosen, at Best quality. The bat stands in front of the clock" width="700" />

The finished picture is made sharp for your screen, cut out, and turned into six designs with the clock behind the subject, like any photo.

- **Two qualities.** You choose which to download, and only if you want pictures.

  | | Quick | Best |
  | --- | --- | --- |
  | Download, once | 2.2 GB | 5.2 GB |
  | Free memory while drawing | about 2 GB | about 4 GB |
  | One picture on a laptop with Intel UHD graphics | not timed yet | about 40 seconds |
  | One picture without a graphics chip | a few minutes | 10 minutes or more |
  | Good at | Animals, scenery, paintings | Following your words, flat cartoons, faces |

  The app draws on your graphics chip, and uses the processor if that doesn't work. A download carries on where it stopped if your internet drops, and Settings can delete the models.
- **Changing a picture.** Above the six designs, type what should change, such as *add a red scarf* or *make it sunset*. The rest of the picture stays the same, and **Undo** brings the last one back. It needs Best, and takes about 45 seconds on Intel UHD graphics. It works on pictures drawn here, never on your own photos, so it can't be used to alter a photo of someone.
- **What it gets wrong.** Hands, writing inside pictures and exact numbers of things. Quick also misses details: asked for a cricketer in a stadium, it drew a baseball field. Press **Draw another** for a new try.
- **What it won't make.** Nude, sexual or violent pictures, and pictures of real people. Every finished picture is also checked before you see it. No check is perfect.
- **Descriptions need to be in English.**
- **Battery.** Living scenes move only while you can see them. Unplugged, a full-screen one settles after three minutes, and the desktop holds still if **Hold still on battery** is on. Without a working graphics chip they hold still, so the laptop stays quick.

## Crop, widen and HD

<img src="./.github/assets/fit.jpg" alt="A square photo of a dog in the laptop-shaped frame, and the same photo widened to fill the screen" width="900" />

The frame has the shape of your screen. Zoom in to crop, or zoom out past the photo's edges and AI draws what's missing. A before-and-after view lets you check the result before you keep it.

- **Widening** makes a quick fill, which suits plain sky, walls and flat colours. For detailed edges such as wood, water or leaves, the app suggests **Draw the gap carefully**: say what the photo shows and the Quick picture model draws the sides. Your own photo in the middle is never redrawn. If the result strays from the photo's colours, the app keeps the quick fill.
- **HD** looks at how much detail a photo really holds, not just how many pixels it has. A blurry 4000-pixel photo gets help and a sharp one is left alone. It guesses fine detail, so faces can change slightly.
- Both run on the laptop. The quick versions usually take under a minute.

## Widgets

<img src="./.github/assets/widgets.jpg" alt="The idle screen with music, contacts, Claude Code, a countdown and tasks as liquid glass widgets" width="900" />

<img src="./.github/assets/gallery.jpg" alt="The widget gallery, with a preview of each widget and its sizes" width="900" />

Press **Widgets** under any screen. Choose from 15 in the gallery, each previewed on your own photo, then drag them anywhere. The panels bend the picture behind them at their edges, like thick glass.

| Widget | What it shows | Good to know |
| --- | --- | --- |
| **Photos** | Pictures you choose, taking turns | Click for the next one |
| **Clock** | Any of 14 cities, round or digital | |
| **Spotify and music** | What's playing, with previous, pause and next | Uses Windows' own media controls, so Spotify needs no login. Other players work too. |
| **Tasks** | Your list | Click a task to tick it |
| **Contacts** | People you pin | Opens a WhatsApp chat, a call or an email |
| **Notifications** | Waiting notifications, grouped by app | Needs notification access in Windows Settings. Message text is hidden unless you turn it on. |
| **Claude Code** | The project, the current step, and whether it needs you | Only sessions on this laptop, not claude.ai chats or cloud sessions |
| **Apps** | Your favourite apps | Click to open one |
| **Focus timer** | Time left | Windows notifies you when it ends |
| **Countdown** | Days until an exam, trip or birthday | |
| **Note** | A few words of your own | |
| **System** | Processor, memory and disk use | |
| **Month** | This month | |
| **Week, Battery** | This week, and charge left | |

The buttons work on the idle screen and on the desktop itself. On the desktop, keep widgets clear of your icons, because a click reaches both.

## Where it appears

The app asks once, and Settings can change it later. To remove Windows' own lock screen, see [below](#replace-the-windows-lock-screen).

| Place | What you see |
| --- | --- |
| **When I sign in** | The full design with widgets, straight after Windows' PIN screen. Swipe up to get to work. |
| **Windows lock screen** | Your design as the picture only. Windows adds its own clock and allows no widgets there. |
| **When idle** | The full design, after the time you choose |
| **Desktop** | Behind your icons |

Press **Ctrl + Alt + L** anywhere to show the full design at once.

### Replace the Windows lock screen

Turn this on in Settings and FrameNiro takes the place of Windows' lock screen. It needs administrator permission once.

| When | What happens |
| --- | --- |
| Idle, **Win + L**, the laptop's lock key, or **Ctrl + Alt + L** | FrameNiro, then any key, click or swipe, then PIN |
| Starting the laptop, or waking it from sleep | PIN, then FrameNiro |

Windows doesn't let apps draw on its lock screen, so FrameNiro sets Windows' own `NoLockScreen` policy to skip that page. Your PIN stays exactly as it was. Some Windows builds may ignore the policy.

**The laptop locks when you leave FrameNiro, not when it appears.** Switching away from it locks too. Around other people, press the lock key twice to lock at once.

<details><summary>How Win + L works</summary>

Windows answers Win + L before any app can. FrameNiro watches for the Windows key, and holds Windows' `DisableLockWorkstation` setting only while that key is down. If FrameNiro isn't running, or an administrator window is in front, Win + L locks as usual. Changing that setting normally needs an administrator, so turning this on gives your account permission to change values under your own `Policies\System` settings. Other apps you run could then change those too: one could block Task Manager or locking for your account, for example. It wouldn't give them administrator rights. Turning it off removes the permission.

The watcher runs in its own process, compares each key with the Windows key and L, and keeps nothing.

</details>

If Windows' graphics fail and the design can't be drawn, FrameNiro locks Windows instead of leaving a black screen, then starts itself again.

Turning the switch off, or uninstalling FrameNiro, brings the Windows lock screen back. Both ask for permission.

Matching the lock picture also switches off Windows Spotlight for the lock screen, since Spotlight would replace the picture.

## Privacy

Everything runs on the laptop. The app blocks its own pages from making any internet request, and a test checks that on every change. The one download is the picture model, from Hugging Face, and only after you press the button. Photos, tasks and contacts are saved only in the app's data folder. Notifications are read from Windows and never saved. The Claude Code widget reads the session files Claude Code keeps on the laptop, takes only the project name, file name and step, and saves nothing. Opening a contact hands the number or address to WhatsApp, your phone app or your email app.

## Limits

- **Cutouts aren't perfect.** On 20 varied test photos, 15 gave a clean cutout, one was partly wrong, one was filled by its subject, and three had no usable cutout. Those last three still get six designs, with the clock in front.
- The music and notification widgets need a Windows helper, which used about 110 MB of memory in testing. It runs only while a design is on screen, or while you edit one with those widgets, so they can take a few seconds to fill in.
- FrameNiro is built on Electron, so it uses more memory than a tool like Rainmeter.
- AI-filled edges are invented. In early tests on eight square or tall photos, five looked natural.
- The installer isn't code-signed yet, so Windows SmartScreen warns on first run.

## Run it from the code

You need [Node.js 22](https://nodejs.org) or later. In PowerShell:

```powershell
git clone https://github.com/Kairo-2081/FrameNiro.git
cd FrameNiro
npm install
npm run model
npm start
```

`npm run model` downloads the cutout model once (171 MB), checks it and halves its size.

| Command | What it does |
| --- | --- |
| `npm test` | Tests the cutout maths, layout, widgets and settings |
| `npm run test:app` | Drives the real app from photo to idle screen |
| `npm run build` | Makes the Windows installer in `dist` |

To publish a release, raise the version in `package.json` and merge it into `main`. GitHub builds the installer and attaches it.

## How it's built

| Folder | Job |
| --- | --- |
| `src/engine` | Draws a design at any size. The editor, desktop and idle screen all use it. |
| `src/studio` | The app window, the photo worker and the designer that places the clock |
| `src/player` | The page shown on the desktop and when idle |
| `src/main` | Windows itself: desktop layer, idle timing, tray, storage and the cutout process |

[How a photo becomes a design](./docs/how-it-works.md) explains the cutout and layout rules.

## Rights

Copyright © 2026 Raian Rashid Mayel. All rights reserved. Parts made by others keep their own licences, listed in [THIRD-PARTY.md](./THIRD-PARTY.md).
