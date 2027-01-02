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
[Website](https://kairo-2081.github.io/FrameNiro/) ·
[Install](#install) ·
[How it works](./docs/how-it-works.md) ·
[Report a problem](https://kairo-2081.github.io/FrameNiro/report.html)

<img src="./.github/assets/widgets.jpg" alt="A FrameNiro lock screen: a mountain lake at sunset with the peaks in front of the clock, and glass widgets below for a song with its cover, contacts, the memory booster and tasks" width="900" />

</div>

Phones got beautiful lock screens. Laptops got a stock photo and a small clock.
FrameNiro cuts the person, peak or skyline out of a picture, puts the clock behind it,
and adds the widgets you'd expect on a phone. It all happens on your laptop.

| | |
| --- | --- |
| **Start from anything** | Your own photo (JPG, PNG, WebP, AVIF or iPhone HEIC), a sentence, or one of 39 ready wallpapers |
| **Six designs from one photo** | The clock's place, face and colours come from that photo's own shapes and light |
| **17 glass widgets** | Music with its cover, CTs and assignments due this week, photos, tasks, a focus timer and more, at any size |
| **A built-in stylist** | Says what's wrong with your screen, and arranges the clock and widgets around your picture |
| **Takes the lock screen's place** | Answers **Win + L** and the laptop's lock key. Your Windows PIN stays as it was. |
| **AI on your own laptop** | Cutouts, wider edges, HD and picture drawing, with no account and no subscription |
| **Private** | Your photos, tasks and songs never leave the laptop |

**Contents:** [See it run](#see-it-run) · [Install](#install) · [Make a screen](#make-a-screen) · [Make a wallpaper](#make-a-wallpaper) · [Widgets](#widgets) · [Lock screen](#lock-screen) · [Privacy](#privacy) · [Speed](#speed) · [Limits](#limits) · [For developers](#for-developers) · [License](#license)

## See it run

This is the real app, recorded again for every release by [LiveNiro](https://github.com/Kairo-2081/LiveNiro).
The recording machine has no graphics chip, so the app moves more smoothly on a laptop. The tasks are sample data.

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

## Install

1. Open the [latest release](https://github.com/Kairo-2081/FrameNiro/releases/latest) and download the file whose name starts with `FrameNiro-Setup`.
2. Double-click it. Windows shows a blue **Windows protected your PC** box, because the installer isn't code-signed.
3. Click **More info**, then **Run anyway**.
4. FrameNiro opens by itself and walks you through your first screen.

You need 64-bit Windows 10 or 11. The download is about 280 MB. Drawing pictures is optional, and needs a further 2.2 GB or 5.2 GB.

> [!TIP]
> To check that your copy is the one GitHub built, run `Get-FileHash` on it in PowerShell and compare
> the result with the one in the release notes.

To remove it, uninstall it from Windows Settings. That also brings the Windows lock screen back.

When a newer version is out, Windows shows a notification and an **Update** button appears in the app. It installs over the old one, and your screens stay. Versions before 1.15.0 can't tell you, so update those by hand once.

## New here?

<img src="./.github/assets/tutorial.jpg" alt="The tutorial: everything is dimmed except the preview, and a card beside it says to drag the clock" width="900" />

The tutorial starts by itself the first time you open FrameNiro, and runs on the real app. It points at one thing, waits until you've done it, and moves on. You choose a picture, move the clock, add a widget, and set where your screen appears. It takes about two minutes, and you can skip or stop at any point.

**Help** is at the top of the window. Search for what you're stuck on, or start the tutorial again. Many answers have a button that takes you to the right place.

### Troubleshoot

Made a screen, but it doesn't show up? Press **Help**, then **Troubleshoot**. It checks how your laptop is really set up, puts what's wrong at the top, and gives most of it a button that fixes it.

You can also type the problem in your own words, such as *the PIN comes before my screen*. A small language model on the laptop works out which problem you mean, and shows an answer written and checked beforehand. It doesn't write answers itself, so it can't invent a step. Nothing you type leaves the laptop.

### In Bangla too

The tutorial, Help and Troubleshoot are in **English and Bangla**, with a switch at the top of each. A computer set to Bangla starts in Bangla. Search understands Bangla typed in English letters too, like *chobi jhapsa*. Buttons elsewhere in the app are in English, and the Bangla names them as they appear.

## Make a screen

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
<p><b>Pick one of six.</b> Every design comes from your photo, not from a template.</p>
</td>
<td width="50%" valign="top">
<img src="./.github/assets/editor.jpg" alt="The editor, with clock faces, layout, depth, backdrop and colour controls" width="100%" />
<p><b>Make it yours.</b> Drag the clock, reframe the photo, change the face, or fix the cutout with a brush.</p>
</td>
</tr>
</table>

### Crop, widen and HD

<img src="./.github/assets/fit.jpg" alt="A square photo of a coffee cup in the laptop-shaped frame, and a before-and-after view of its sides filled in by AI" width="900" />

Zoom in to crop, or zoom out past the photo's edges and AI draws what's missing. You compare before and after, then decide whether to keep it. Filling the edges never redraws your own photo in the middle.

- **Quick fill** suits sky, walls and flat colours. For wood, water or leaves, use **Draw the gap carefully**, which needs the Quick picture model.
- **HD** checks how much detail a photo really holds, so a sharp one is left alone. It guesses fine detail, so faces can change slightly.

### The window matches your wallpaper

<img src="./.github/assets/colours.jpg" alt="The home screen three times. The window is deep blue around a snowy forest, slate and orange around a red dune, and soft grey around a magnolia" width="900" />

## Make a wallpaper

No photo needed. Describe anything, or pick a ready one: 33 real photographs, and 6 scenes that move.

<img src="./.github/assets/living.jpg" alt="The Make a wallpaper screen, with a box to describe one and a grid of ready ones" width="900" />

**Places move.** *A snowy forest at night* gives you four living scenes in a moment. Snow falls, water ripples and city lights flicker.

**People, animals, cartoons and objects are drawn as pictures.** If your description is short, FrameNiro asks up to three questions, only about what's missing. If it's complete, it asks nothing.

<img src="./.github/assets/ask.jpg" alt="Three questions about a fox: how it should look, how it should appear and where it is, with the full description below" width="900" />

<img src="./.github/assets/drawn.jpg" alt="Two designs made from the words a cricketer hitting a six, with Cartoon chosen, at Best quality. The bat stands in front of the clock" width="700" />

**Change it by typing.** Write *add a red scarf* or *make it sunset* above the designs, and **Undo** if you liked it better before. This needs Best. It works only on pictures drawn here, never on your own photos, so it can't be used to alter a photo of someone.

| | Quick | Best |
| --- | --- | --- |
| **Download, once** | 2.2 GB | 5.2 GB |
| **Free memory while drawing** | About 2 GB | About 4 GB |
| **One picture on Intel UHD graphics** | Not timed yet | About 40 seconds |
| **One picture without a graphics chip** | A few minutes | 10 minutes or more |
| **Good at** | Animals, scenery, paintings | Following your words, flat cartoons, faces |

- **Low on memory?** FrameNiro first frees what idle apps are holding. If that isn't enough, it names the app to close.
- **What it gets wrong:** hands, writing inside pictures, and exact numbers of things. Press **Draw another** for a new try.
- **What it won't make:** nude, sexual or violent pictures, and pictures of real people. Every finished picture is checked too, but no check is perfect.
- **Battery:** living scenes move only while you can see them, and settle after three minutes on battery.

## Widgets

Press **Widgets** under any screen, choose from 17, and drag them anywhere. The glass bends the picture behind it. The buttons work on the lock screen design itself.

### Your song's cover, as the widget

<img src="./.github/assets/music.jpg" alt="The music widget in three sizes over a magnolia. Small has the cover beside the song's name over a blurred copy of it. Medium and large are filled by the cover, with the name, progress and buttons on top" width="900" />

The cover fills the panel, with the name, progress and buttons on top. It works with Spotify and other players that use Windows' media controls, and needs no login. Prefer plain glass? Turn the fill off in the widget's settings.

### Any size

Pick Small, Medium or Large, or drag a corner of a widget to make it any size. Its text and pictures grow with it, it moves to a fuller layout when there's room, and its edges still line up with its neighbours. It stops before the words get too small to read.

### Week on watch, for students

<img src="./.github/assets/week.jpg" alt="Week on watch in three sizes. Small lists the next three things due, medium adds the seven days, and large gives each day a column with its CTs, lab reports and assignments" width="900" />

Add your CTs, lab reports and assignments with a date, and a time or online or offline if you like. The widget always shows the next seven days, so Saturday's CT is already there on Friday. Late work stays, marked **Late**, until you tick it, and you can tick it on the lock screen design. You type the entries yourself: it doesn't read Google Classroom or any calendar.

### Several photos at once

Add a **Photos** widget, choose a few pictures, then pick how they show. **One at a time** is a slideshow. **Separate widgets** gives each photo its own, placed side by side without covering the clock.

### A stylist

<table>
<tr>
<td width="50%" valign="top">
<img src="./.github/assets/stylist-before.jpg" alt="A messy screen: one widget covers the clock and another covers the person. The Stylist tab lists each problem with a Fix button" width="100%" />
<p><b>Before.</b> It says what's wrong, with a button to fix each thing.</p>
</td>
<td width="50%" valign="top">
<img src="./.github/assets/stylist-after.jpg" alt="The same screen after one click: the widgets sit in a neat block on the right, and the person and clock are clear" width="100%" />
<p><b>After one click.</b> The same widgets, clear of the clock and the person.</p>
</td>
</tr>
</table>

Open the **Stylist** tab in the editor. It offers up to three arrangements made for your picture, each with the reason it works. You can also type *for studying*, *fewer widgets*, *bigger clock* or *keep the left side empty*, or pick Study, Music, Memories, Calm or Everyday.

It learns which arrangements you pick. It isn't a chatbot: it measures your picture and follows design rules, so it answers at once and nothing leaves the laptop.

### All 17

<img src="./.github/assets/gallery.jpg" alt="The widget gallery, with a preview of each widget and its sizes" width="900" />

| Widget | What it does | Good to know |
| --- | --- | --- |
| **Spotify and music** | Cover, name, progress, previous, pause and next | Three sizes |
| **Claude Code** | The project, the current step, and whether it needs you | Only sessions on this laptop |
| **Photos** | One picture, several at once in widgets of their own, or a slideshow | Click a slideshow for the next one |
| **Week on watch** | CTs, lab reports and assignments due in the next seven days, online or offline | Late ones stay until you tick them |
| **Tasks** | Your list | Click a task to tick it |
| **Notifications** | Waiting notifications, grouped by app | Needs notification access in Windows Settings |
| **Contacts** | People you pin | Opens a WhatsApp chat, a call or an email |
| **Apps** | Your favourite apps | Click to open one |
| **Focus timer** | Time left | Windows notifies you when it ends |
| **Memory booster** | Free memory, and a button to free more | See below |
| **System** | Processor, memory and disk use | |
| **Countdown** | Days until an exam, trip or birthday | |
| **Clock** | Any of 14 cities, round or digital | |
| **Note, Month, Week, Battery** | A few words, the calendar, and charge left | |

**The memory booster** frees memory from apps that are open but doing nothing, at a tap or by itself past 85%. It closes nothing and leaves the app you're using alone. An idle app can take a moment to wake up afterwards. It can't make the processor faster, but the large size names the app using the most memory.

## Lock screen

<table>
<tr>
<td width="60%" valign="top">

Choose where your screen appears:

**When I sign in.** The full design, straight after the PIN.

**When idle.** The full design, after the time you choose.

**Windows lock screen.** The picture only. Windows adds its own clock.

**Desktop.** Behind your icons.

**Ctrl + Alt + L** shows it at any time.

</td>
<td width="40%" valign="top">
<img src="./.github/assets/settings.png" alt="Every setting: desktop, idle time, sign-in, replacing the Windows lock screen, matching its picture, clock, movement, battery and startup" width="100%" />
</td>
</tr>
</table>

### Replace the Windows lock screen

Turn this on in Settings and FrameNiro appears when you press **Win + L** or the laptop's lock key, or leave the laptop idle. It needs administrator permission once.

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

After starting the laptop or waking it from sleep, the PIN comes first and FrameNiro second.

> [!IMPORTANT]
> **The laptop locks when you leave FrameNiro, not when it appears.** Switching away from it locks too.
> Around other people, press the lock key twice to lock at once.

This changes a few Windows settings, and one of them lets other apps you run change similar ones. [What it changes, and the risk](./docs/lock-screen.md) explains it before you decide. Turning it off, or uninstalling FrameNiro, puts the Windows lock screen back.

## Privacy

FrameNiro goes online for three things:

- **A picture model** from Hugging Face, only after you press the button.
- **A problem report**, only after you press **Send**. You see everything in it first: what you wrote, a way to reply if you gave one, and your setup if you left that on. It goes to Niro Labs, through a service run on Netlify, and is kept privately on GitHub.
- **The latest version number** from GitHub, once a day, so it can tell you about an update. The request says nothing about you beyond what any website sees, such as your internet address. Switch it off with **Tell me about new versions** in Settings.

The app's pages can't reach the internet, and a test checks that on every change.

| Thing | What happens to it |
| --- | --- |
| **Photos, tasks, coursework and contacts** | Saved only in the app's folder on your laptop |
| **Descriptions you type** | Read on the laptop, never sent |
| **Songs and covers** | Read from Windows, never sent |
| **Notifications** | Read from Windows, never saved. Message text is hidden unless you turn it on. |
| **Running apps** | The booster reads their names and memory use. Nothing is saved. |
| **Claude Code sessions** | Only the project name, file name and current step are read. Nothing is saved. |
| **Contacts you open** | The number or address is handed to WhatsApp, your phone app or your email app |

## Speed

Measured on one laptop with an Intel Core i5-13420H, Intel UHD graphics, 16 GB of memory and Windows 11. Yours will differ.

| What | Result |
| --- | --- |
| **Finding the subject in a photo** | About 1.5 seconds |
| **Drawing a picture, Best** | About 40 seconds |
| **Changing a picture by typing, Best** | About 45 seconds |
| **Sharpening a drawn picture** | About 2 seconds |
| **Cutouts, on 20 varied photos** | 15 clean, one partly wrong, one filled by its subject, three with no usable cutout |

## Limits

FrameNiro is young. It has been tried on one real laptop and on GitHub's Windows machines.

- **The installer isn't code-signed**, so Windows warns before running it.
- **Cutouts and AI edges aren't perfect.** Fix a cutout with the brush, or put the clock in front.
- **Memory.** It's built on Electron, so it uses more than a tool like Rainmeter. The music and notification widgets add a helper of about 110 MB while a design is showing, and can take a few seconds to fill in.
- **On the desktop, keep widgets clear of your icons**, because a click reaches both.
- **Descriptions, and requests to the stylist, must be in English.**

Found something else? In the app, press **Help**, then **Report a problem**. If the app won't open or install, [report it here](https://kairo-2081.github.io/FrameNiro/report.html). You don't need a GitHub account.

## For developers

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
| `npm test` | 113 tests of the cutout maths, layout, widgets, stylist, settings and Help |
| `npm run test:app` | 60 tests that drive the real app, from a photo to the lock screen |
| `npm run build` | Makes the Windows installer in `dist` |

GitHub runs all of them on Windows for every change, then installs, opens and uninstalls the result on a clean machine. To publish a release, raise the version in `package.json` and merge it into `main`.

| Folder | Job |
| --- | --- |
| `src/engine` | Draws a design at any size. The editor, desktop and idle screen all use it. |
| `src/studio` | The app window, the photo worker, the designer that places the clock, and the stylist |
| `src/player` | The page shown on the desktop and when idle |
| `src/main` | Windows itself: desktop layer, idle timing, tray, storage and the models |

<details><summary>What it's built with</summary>

| Layer | Technology |
| --- | --- |
| App | Electron and plain JavaScript modules, with no web framework |
| Moving scenes | WebGL 2 |
| Cutout, widening, HD | IS-Net, MI-GAN and Real-ESRGAN on ONNX Runtime |
| Drawing pictures | FLUX.2 klein or DreamShaper 8 LCM, on stable-diffusion.cpp |
| Windows | Koffi for system calls, and a small PowerShell reader for music and notifications |
| Tests | Node's test runner and Playwright, on GitHub Actions |

</details>

[How a photo becomes a design](./docs/how-it-works.md) explains the cutout and layout rules.

## License

[PolyForm Noncommercial 1.0.0](./LICENSE.md). Made by **Niro Labs**. Copyright © 2026 Raian Rashid Mayel.

| You may | You may not |
| --- | --- |
| Use, study, change and share FrameNiro for personal, educational or other noncommercial purposes. Keep the licence and its `Required Notice` line with every copy. | Sell it, or build it into something commercial, without written permission. [Ask here](https://kairo-2081.github.io/FrameNiro/report.html). |

The AI models, fonts, photographs and libraries made by others keep their own licences, listed in [THIRD-PARTY.md](./THIRD-PARTY.md).
