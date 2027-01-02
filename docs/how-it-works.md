# How a photo becomes a design

## Before that: fitting the screen

The frame may reach past the photo. Whatever lies outside is filled 64 pixels at a time on a 512-pixel-high copy, so the model always has mostly real photo to follow. Bigger steps invented objects in testing. The filled strips are then enlarged, and the real photo is laid back on top with a soft seam, so the model never changes it.

HD enlarges the photo four times in overlapping tiles, then sizes it to the screen.

Widening stops at 90% of the photo's own width. A very tall photo is cropped a little as well.

## 1. Cutting out

Two methods run on every photo, and the app picks one. The person can switch between them.

| Method | Good at | How it works |
| --- | --- | --- |
| **Subject** | People, pets, objects | The IS-Net model marks the subject at 1024 × 1024. It runs in its own process, which closes after 30 seconds without work and frees its memory. |
| **Skyline** | Buildings, mountains | The sky is grown from the top edge by colour. It must be pale or blue, so walls and forests aren't mistaken for it. |

Subject wins when the model is sure of itself. Skyline wins when the model is unsure, or when something beside the subject reaches just as high into the sky.

The rough mask is then snapped to the photo's edges, the old background's colour is removed from soft edges such as hair, and the hole behind the subject is filled. Without that filling, depth movement would show a double edge.

## 2. Placing the clock

For each design the app tries thousands of clock positions, sizes and crops, and scores them. Depth is used only if:

- no digit is more than 42% hidden
- the two most hidden digits add up to 50% or less
- the date line stays clear

If nothing passes, the clock goes in front, where it covers the least of the subject.

## 3. Colour

Five colours come from the photo, with small vivid areas given extra weight. White is the default for the clock. On very bright photos it switches to a deep shade of the photo's own colour.

## 4. Widgets and glass

Widgets sit on a grid measured from the middle of the screen, so gaps stay the same on every screen shape. A new one takes the nearest free space that touches neither the clock nor another widget.

Each glass panel has a lens map: a small picture that says how far to bend the photo at every point. The bend is steep at the rim and fades to nothing in the middle, where the text is.

`feeds.ps1` asks Windows for the current song and waiting notifications. It runs only while a widget needs it.

The Claude Code widget reads the end of each recent session file every two seconds. The last entry says whether Claude is working, waiting for an answer or finished. A long command and a permission prompt look the same in that file, so after ten quiet minutes the widget says "No activity lately" instead of guessing.

## 5. Living wallpapers

A living wallpaper is a short description, not a picture: a place, a light, weather, six colours and a seed. `engine/world.js` draws it on the graphics chip about 30 times a second, at the size of the screen. It draws two pictures, one behind the clock and one in front, so a mountain can cover part of the time.

Turning a sentence into that description takes two steps:

1. `main/words.js` runs [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), which turns a sentence into 384 numbers. Sentences that mean similar things get similar numbers.
2. `engine/describe.js` compares yours with about 100 phrases, such as "desert sand dunes" or "cold blue and teal", and picks the closest place, light, weather and colours. A word like *rain* or *green* settles its part outright.

If nothing is close, the app says it isn't sure and offers four different places.

Windows has to translate each scene's drawing code before its first use. Keeping that code short matters more than anything else here: random numbers come from a small prepared picture, and each point of the scene is worked out once. `test/gpu.spec.js` times it on Windows' own graphics route.

To save power, scenes stop while hidden, locked or covered by a full-screen app. A laptop that can't keep up gets fewer pixels instead of a stutter.

## 6. Pictures of anything

Scenes in section 5 are drawn by code, so they can only show what someone wrote code for. Everything else goes to a picture model.

1. **Understanding.** `engine/brief.js` looks for the subject, style, pose, place and light in the description. The language model from section 5 settles the subject when no word does. What's missing becomes a question, at most three. The answers and the person's own words are joined into one sentence, which the app shows before drawing.
2. **Drawing.** `main/painter.js` starts [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp) with one of two models. **Quick** is DreamShaper 8 LCM, a Stable Diffusion 1.5 model that needs five steps instead of the usual 20 or more. **Best** is FLUX.2 klein 4B, which reads the description with a full language model (Qwen3 4B), so it follows it far more closely. Pictures are drawn 384 or 320 pixels tall and the HD model enlarges them, because drawing them larger takes far longer. Best uses three steps: on an Intel UHD laptop that takes 38 seconds against 58 for four steps at the earlier, larger size, with no visible loss. Two steps took 27 seconds but gave a fox two tails.
3. **Changing.** The picture goes back to Best as a small reference copy, 400 pixels wide, with the words and "Keep everything else the same". Two steps are enough, because the reference holds the picture together. `main.js` remembers a fingerprint of every picture drawn since the app started and refuses any other, so a real photo can't be changed this way.
4. **Checking.** The description is checked before drawing and the picture after. If the picture check can't run, the picture isn't shown.

**Sides of a photo** use the Quick model. It needs to be told what the photo shows: without that, it filled a rocket's evening sky with leaves. The words only reach the empty sides, because a mask covers the photo and the original is put back on top. It starts from the quick fill, and `meet()` shifts the new part's colours until they match the photo at the join. `edges()` measures how busy the photo's edges are, since the quick fill looks better next to plain ones, and `belongs()` turns down a result that strays too far.

**The download** only starts after a click. Two other things go online: `main/update.js` asks GitHub once a day for the latest version number, and `main/report.js` sends a problem report when the person presses Send. The [service that takes reports](../server/README.md) holds the GitHub key, so the app never does. Each file's size and SHA-256 fingerprint are in `main/recipe.js`, and a file that doesn't match is thrown away.

## 7. On Windows

The desktop version is a window placed between the wallpaper and the icons. Windows 11 24H2 changed how those layers are arranged, so both arrangements are handled. If Explorer restarts, the window is placed again.

The idle version waits while a full-screen app, video or call is keeping the display on.
