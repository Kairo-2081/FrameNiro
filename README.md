<div align="center">

<img src="./assets/icon/icon.svg" alt="FrameNiro" width="96" />

# FrameNiro

**Any photo or idea, made into a screen worth waking up to.**

A Windows app that turns a photo, or a sentence, into a phone-style lock screen,
with the clock standing behind the subject and widgets made of glass.

[![CI](https://github.com/Kairo-2081/FrameNiro/actions/workflows/ci.yml/badge.svg)](https://github.com/Kairo-2081/FrameNiro/actions/workflows/ci.yml)
[![Demo](https://github.com/Kairo-2081/FrameNiro/actions/workflows/demo.yml/badge.svg)](https://github.com/Kairo-2081/FrameNiro/actions/workflows/demo.yml)
[![License: PolyForm Noncommercial](https://img.shields.io/badge/license-PolyForm%20Noncommercial-9a68ac)](./LICENSE.md)
![Windows 10 and 11](https://img.shields.io/badge/Windows-10%20%7C%2011-3a3480)
![Electron](https://img.shields.io/badge/Electron-45-47848f?logo=electron&logoColor=white)
![Tests](https://img.shields.io/badge/tests-Node%20%7C%20Playwright-brightgreen)
![Photos](https://img.shields.io/badge/photos-never%20leave%20the%20laptop-e08a5b)

[**Download for Windows**](https://github.com/Kairo-2081/FrameNiro/releases/latest) ·
[Install in four steps](#install) ·
[How it works](./docs/how-it-works.md) ·
[Report a problem](https://github.com/Kairo-2081/FrameNiro/issues/new)

<img src="./.github/assets/home.jpg" alt="FrameNiro's home screen showing Golden Mirror, a mountain lake at sunset with the peaks in front of the clock. The window around it takes the same gold and blue, and other screens wait in a strip below" width="900" />

</div>

<div align="center">

[At a glance](#at-a-glance) · [See it run](#see-it-run) · [Install](#install) ·
[From photo to screen](#from-photo-to-screen) · [Make a wallpaper](#make-a-wallpaper) ·
[Crop and HD](#crop-widen-and-hd) · [Widgets](#widgets) · [Lock screen](#where-it-appears) ·
[Privacy](#privacy) · [Benchmarks](#benchmarks) · [Quality](#quality-and-safety) ·
[Engineering](#engineering) · [Status](#project-status-and-limits) · [License](#license)

</div>

Phones got beautiful lock screens. Laptops got a stock photo and a small clock.
FrameNiro cuts the person, peak or skyline out of a picture, puts the clock behind
it, and adds the widgets you'd expect on a phone. It all happens on the laptop.

## At a glance

| | |
| --- | --- |
| **Start from anything** | Your own photo (JPG, PNG, WebP, AVIF or iPhone HEIC), a sentence, or one of 39 ready wallpapers. |
| **Six designs from one photo** | Clock position, face and colours are worked out from that photo's own shapes and light. |
| **An app that matches** | The window takes its colours from the wallpaper you're looking at, and a test checks that its text stays readable over every ready one. |
| **16 glass widgets** | Music, tasks, notifications, contacts, calendar, a focus timer, a memory booster and more. The buttons work on the lock screen design itself. |
| **Takes the lock screen's place** | Answers **Win + L** and the laptop's lock key. Your Windows PIN stays exactly as it was. |
| **AI on your own machine** | Cutouts, wider edges, HD and picture drawing run on the laptop. No account, no subscription. |
| **Private** | The app's pages can't reach the internet, and a test checks that on every change. |
| **Verified** | 74 unit tests and 46 app tests, run on real Windows for every change. |

## See it run

The real app, built and played by [LiveNiro](https://github.com/Kairo-2081/LiveNiro), not a mock-up, and recorded again for every release.
It is recorded on a Linux machine without a graphics chip, so it moves more smoothly on a laptop.
The tasks are sample data.

<!-- liveniro:start -->
<table>
<tr>
<td width="50%" valign="top" align="center">
<img src=".liveniro/demo-01-the-clock-stands-behind-the-mountain.gif" alt="1. The clock stands behind the mountain, recorded by LiveNiro" width="100%"><br>
<b>1 · The clock stands behind the mountain</b>
</td>
<td width="50%" valign="top" align="center">
<img src=".liveniro/demo-02-describe-a-place-and-it-moves.gif" alt="2. Describe a place, and it moves, recorded by LiveNiro" width="100%"><br>
<b>2 · Describe a place, and it moves</b>
</td>
</tr>
<tr>
<td width="50%" valign="top" align="center">
<img src=".liveniro/demo-03-change-the-clock-to-suit.gif" alt="3. Change the clock to suit, recorded by LiveNiro" width="100%"><br>
<b>3 · Change the clock to suit</b>
</td>
<td width="50%" valign="top" align="center">
<img src=".liveniro/demo-04-or-start-from-a-real-photograph.gif" alt="4. Or start from a real photograph, recorded by LiveNiro" width="100%"><br>
<b>4 · Or start from a real photograph</b>
</td>
</tr>
<tr>
<td width="50%" valign="top" align="center">
<img src=".liveniro/demo-05-add-widgets-made-of-glass.gif" alt="5. Add widgets made of glass, recorded by LiveNiro" width="100%"><br>
<b>5 · Add widgets made of glass</b>
</td>
<td width="50%" valign="top" align="center">
<img src=".liveniro/demo-06-see-it-on-the-full-screen.gif" alt="6. See it on the full screen, recorded by LiveNiro" width="100%"><br>
<b>6 · See it on the full screen</b>
</td>
</tr>
</table>
<p align="center">
  <a href=".liveniro/demo-tour.mp4"><b>▶ Watch the full walkthrough</b></a> (MP4 · 0:55 · chapters)
  <br><sub>Recorded automatically by <a href="https://github.com/Kairo-2081/LiveNiro">LiveNiro</a> on every push</sub>
</p>
<!-- liveniro:end -->

### The window matches the wallpaper

<img src="./.github/assets/colours.jpg" alt="The home screen three times. The window is deep blue around a snowy forest, slate and orange around a red dune, and soft grey around a magnolia" width="900" />

## Install

1. Open the [latest release](https://github.com/Kairo-2081/FrameNiro/releases/latest) and download the file named `FrameNiro-Setup`.
2. Double-click it. Windows shows a blue **Windows protected your PC** box, because the installer isn't code-signed.
3. Click **More info**, then **Run anyway**.
4. FrameNiro opens by itself. Choose a photo, or press **Make a wallpaper**.

> [!TIP]
> To check that your copy is the one GitHub built, run `Get-FileHash` on it in PowerShell and compare
> the result with the one in the release notes.

| You need | |
| --- | --- |
| **Windows** | 10 or 11, 64-bit |
| **Download** | About 280 MB |
| **For drawing pictures** | Optional: 2.2 GB or 5.2 GB more, downloaded only when you ask |

To remove it, uninstall it from Windows Settings. That also brings the Windows lock screen back.

## From photo to screen

```mermaid
flowchart LR
    A([A photo]) --> C[Fit it to the screen<br/>crop, widen, HD]
    B([A sentence]) --> D{What is it?}
    D -->|A place| E[A moving scene]
    D -->|Anything else| F[A picture, drawn<br/>on the laptop]
    F --> G
    C --> G[Find the subject<br/>and cut it out]
    G --> H[Six designs from its<br/>shape, light and colours]
    E --> I
    H --> I[Adjust the clock<br/>and add widgets]
    I --> J([Your lock screen])
```

<table>
<tr>
<td width="50%" valign="top">
<img src="./.github/assets/designs.jpg" alt="Six designs made from one photo of a rocket at night" width="100%" />
<p><b>Pick one of six.</b> Every design comes from that photo, not from a template.</p>
</td>
<td width="50%" valign="top">
<img src="./.github/assets/editor.jpg" alt="The editor, with clock faces, layout, depth, backdrop and colour controls" width="100%" />
<p><b>Make it yours.</b> Drag the clock, reframe the photo, change the face, or fix the cutout with a brush.</p>
</td>
</tr>
</table>

## Make a wallpaper

No photo needed. Press **Make a wallpaper** and describe anything, or pick one of 39 ready ones: 33 real photographs with the clock behind the peaks, towers and petals, and 6 scenes that move.

<img src="./.github/assets/living.jpg" alt="The Make a wallpaper screen, with a box to describe one and a grid of ready ones" width="900" />

**Places you describe move.** *A snowy forest at night* gives you four living scenes in a moment: snow falls, water ripples, city lights flicker. Point at one to see it move.

**People, animals, cartoons and objects are drawn as pictures.** Short descriptions are met with up to three questions, only about what's missing. Type *a fox* and it asks how it should look, what it's doing and where it is. Write it all yourself and it asks nothing.

<img src="./.github/assets/ask.jpg" alt="Three questions about a fox: how it should look, how it should appear and where it is, with the full description below" width="900" />

<img src="./.github/assets/drawn.jpg" alt="Two designs made from the words a cricketer hitting a six, with Cartoon chosen, at Best quality. The bat stands in front of the clock" width="700" />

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
- **Low on memory?** The app first frees what idle apps are holding. If that isn't enough, it names the app to close.
- **What it gets wrong.** Hands, writing inside pictures and exact numbers of things. Quick also misses details: asked for a cricketer in a stadium, it drew a baseball field. Press **Draw another** for a new try.
- **What it won't make.** Nude, sexual or violent pictures, and pictures of real people. Every finished picture is also checked before you see it. No check is perfect.
- **Battery.** Living scenes move only while you can see them. Unplugged, a full-screen one settles after three minutes, and the desktop holds still if **Hold still on battery** is on. Without a working graphics chip they hold still, so the laptop stays quick.

## Crop, widen and HD

<img src="./.github/assets/fit.jpg" alt="A square photo of a coffee cup in the laptop-shaped frame, and a before-and-after view of its sides filled in by AI" width="900" />

The frame has the shape of your screen. Zoom in to crop, or zoom out past the photo's edges and AI draws what's missing. A before-and-after view lets you check the result before you keep it.

- **Widening** makes a quick fill, which suits plain sky, walls and flat colours. For detailed edges such as wood, water or leaves, the app suggests **Draw the gap carefully**: say what the photo shows and the Quick picture model draws the sides. Your own photo in the middle is never redrawn. If the result strays from the photo's colours, the app keeps the quick fill.
- **HD** looks at how much detail a photo really holds, not just how many pixels it has. A blurry 4000-pixel photo gets help and a sharp one is left alone. It guesses fine detail, so faces can change slightly.
- Both run on the laptop. The quick versions usually take under a minute.

## Widgets

<img src="./.github/assets/widgets.jpg" alt="The idle screen with music, contacts, Claude Code, a countdown and tasks as liquid glass widgets" width="900" />

<img src="./.github/assets/gallery.jpg" alt="The widget gallery, with a preview of each widget and its sizes" width="900" />

**The memory booster** frees memory from apps that are open but doing nothing, at a tap or by itself when memory passes 85%. It closes nothing and leaves the app you're using alone. An idle app can take a moment to wake up afterwards. It can't make the processor faster; the large size names the app using the most memory, so you know what to close.

Press **Widgets** under any screen. Choose from 16 in the gallery, each previewed on your own photo, then drag them anywhere. The panels bend the picture behind them at their edges, like thick glass.

| Widget | What it shows | Good to know |
| --- | --- | --- |
| **Photos** | Pictures you choose, taking turns | Click for the next one |
| **Clock** | Any of 14 cities, round or digital | |
| **Spotify and music** | The song's cover filling the panel, with its name, progress, previous, pause and next | Uses Windows' own media controls, so Spotify needs no login. Other players work too. |
| **Tasks** | Your list | Click a task to tick it |
| **Contacts** | People you pin | Opens a WhatsApp chat, a call or an email |
| **Notifications** | Waiting notifications, grouped by app | Needs notification access in Windows Settings. Message text is hidden unless you turn it on. |
| **Claude Code** | The project, the current step, and whether it needs you | Only sessions on this laptop, not claude.ai chats or cloud sessions |
| **Apps** | Your favourite apps | Click to open one |
| **Focus timer** | Time left | Windows notifies you when it ends |
| **Countdown** | Days until an exam, trip or birthday | |
| **Note** | A few words of your own | |
| **System** | Processor, memory and disk use | |
| **Memory booster** | Free memory, and the app using the most | Frees memory at a tap, or by itself past 85% |
| **Month** | This month | |
| **Week, Battery** | This week, and charge left | |

The buttons work on the idle screen and on the desktop itself. On the desktop, keep widgets clear of your icons, because a click reaches both.

## Where it appears

<img src="./.github/assets/settings.png" alt="Every setting: desktop, idle time, sign-in, replacing the Windows lock screen, matching its picture, clock, movement, battery and startup" width="420" align="right" />

The app asks once, and Settings can change it later. To remove Windows' own lock screen, see [below](#replace-the-windows-lock-screen).

| Place | What you see |
| --- | --- |
| **When I sign in** | The full design with widgets, straight after Windows' PIN screen. Swipe up to get to work. |
| **Windows lock screen** | Your design as the picture only. Windows adds its own clock and allows no widgets there. |
| **When idle** | The full design, after the time you choose |
| **Desktop** | Behind your icons |

Press **Ctrl + Alt + L** anywhere to show the full design at once.

<br clear="right" />

### Replace the Windows lock screen

Turn this on in Settings and FrameNiro takes the place of Windows' lock screen. It needs administrator permission once.

```mermaid
sequenceDiagram
    actor You
    participant F as FrameNiro
    participant W as Windows
    You->>F: Win + L, the lock key, or idle
    F-->>You: Your design, with the clock and widgets
    You->>F: Any key, click or swipe
    F->>W: Lock
    W-->>You: The usual PIN screen
```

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

Turning the switch off, or uninstalling FrameNiro, brings the Windows lock screen back. Both ask for permission.

Matching the lock picture also switches off Windows Spotlight for the lock screen, since Spotlight would replace the picture.

## Privacy

| Thing | Where it goes |
| --- | --- |
| **Photos, tasks and contacts** | Saved only in the app's folder on your laptop |
| **Descriptions you type** | Read on the laptop. Never sent anywhere. |
| **Notifications** | Read from Windows, never saved. Message text is hidden unless you turn it on. |
| **Running apps** | The booster reads their names and memory use. Nothing is saved. |
| **Claude Code sessions** | Only the project name, file name and current step are read. Nothing is saved. |
| **Contacts you open** | The number or address is handed to WhatsApp, your phone app or your email app |
| **The internet** | One download: the picture model, from Hugging Face, and only after you press the button |

## Benchmarks

Measured on one laptop: Intel Core i5-13420H, Intel UHD graphics, 16 GB of memory, Windows 11.
Yours will differ.

| What | Result |
| --- | --- |
| **Finding the subject in a photo** | About 1.5 seconds |
| **Sharpening a drawn picture** | About 2 seconds |
| **Drawing a picture, Best quality** | About 40 seconds |
| **Changing a picture by typing** | About 45 seconds |
| **Cutouts, on 20 varied photos** | 15 clean, one partly wrong, one filled by its subject, three with no usable cutout |
| **AI-widened edges, on 8 photos** | 5 looked natural, in early tests with the quick fill |

## Quality and safety

| Area | What is in place |
| --- | --- |
| **Tests** | 74 unit tests, and 46 app tests that drive the real app on Windows, from a photo to the lock screen |
| **Never stuck** | If the design can't be drawn, FrameNiro locks Windows instead of leaving a black screen, then restarts itself |
| **Reversible** | Tests check that turning it off, and uninstalling it, put the Windows lock screen back |
| **Offline pages** | Every request from the app's pages to the internet is blocked |
| **Light when unseen** | Drawing, and the music and notification reader, stop while nobody can see the design |
| **Picture safety** | Requests for nude, sexual or violent pictures and real people are refused, and each finished picture is checked. No check is perfect. |
| **Installer** | Built by GitHub, installed, opened and uninstalled on a clean Windows machine for every change |

## Engineering

| Layer | Technology |
| --- | --- |
| App | Electron, plain JavaScript modules, no web framework |
| Moving scenes | WebGL 2 |
| Cutout, widening, HD | IS-Net, MI-GAN and Real-ESRGAN on ONNX Runtime |
| Drawing pictures | FLUX.2 klein or DreamShaper 8 LCM, on stable-diffusion.cpp |
| Windows | Koffi for system calls, and a small PowerShell reader for music and notifications |
| Tests | Node's test runner and Playwright, on GitHub Actions |

| Folder | Job |
| --- | --- |
| `src/engine` | Draws a design at any size. The editor, desktop and idle screen all use it. |
| `src/studio` | The app window, the photo worker and the designer that places the clock |
| `src/player` | The page shown on the desktop and when idle |
| `src/main` | Windows itself: desktop layer, idle timing, tray, storage and the models |

[How a photo becomes a design](./docs/how-it-works.md) explains the cutout and layout rules.

### Run it from the code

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

## Project status and limits

FrameNiro is young. It has been tried on one real laptop and on GitHub's Windows machines. Known limits:

- **The installer isn't code-signed**, so Windows warns before running it.
- **Cutouts and AI edges aren't perfect.** Fix a cutout with the brush, or put the clock in front.
- **Memory.** It's built on Electron, so it uses more than a tool like Rainmeter. The music and notification widgets add a helper of about 110 MB while a design is showing, and can take a few seconds to fill in.
- **Descriptions must be in English.**

Found something else? [Open an issue](https://github.com/Kairo-2081/FrameNiro/issues/new) with your Windows version and what you saw.

## License

[PolyForm Noncommercial 1.0.0](./LICENSE.md). Copyright © 2026 Raian Rashid Mayel.

| You may | You may not |
| --- | --- |
| Use, study, change and share FrameNiro for personal, educational or other noncommercial purposes. Keep the licence and its `Required Notice` line with every copy. | Sell it, or build it into something commercial, without written permission. [Ask here](https://github.com/Kairo-2081/FrameNiro/issues/new). |

The AI models, fonts, photographs and libraries made by others keep their own licences, listed in [THIRD-PARTY.md](./THIRD-PARTY.md).
