import { HELP_BN } from "./help-bn.js"; import { WORDS, langSwitch, rich } from "./words.js";

// Help: short answers to what people get stuck on. `go` names a place in the app that a button can open.
export const HELP = [
  ["Start here", [
    ["How do I make my first screen?", "Take the tutorial above. It shows each button and waits for you, and you finish with a screen of your own.|Or do it yourself:|1. Press **Make a wallpaper** and choose a picture.|2. Move the clock, and add widgets if you like.|3. Press **Use this one**.", "tour", "begin start create demo"],
    ["Where will I see it?", "Wherever you choose: after you sign in, when the laptop is idle, and on your desktop.|To see it right now, press **See it full screen**, or **Ctrl + Alt + L** anywhere in Windows. Any key brings you back.", "settings", "show appear location"],
    ["I chose a screen, but I can't see it anywhere", "1. Look under its name. If it says **Not in use yet**, press **Use this one**.|2. Open **Settings** and check that at least one place is switched on.|3. Press **See it full screen** to be sure it works.|When the laptop is idle, it waits while a video, call or game is open.", "settings", "nothing happens not working missing invisible"],
    ["I closed the window. Is it still running?", "Yes, if a screen is in use. Look for the FrameNiro icon near the Windows clock, sometimes behind the small arrow. Click it to open the app, or right-click it to quit.", null, "tray icon quit exit background"],
  ]],
  ["Pictures", [
    ["Use my own photo", "1. On the first page, press **Add a photo**, or drop a photo on the window.|2. If asked, drag and zoom it until it fits.|3. Choose one of the six designs.|JPG, PNG, WebP, AVIF and iPhone HEIC photos all work.", "photo", "upload gallery import picture"],
    ["Make a picture from words", "Press **Make a wallpaper** and describe it in English. Places, like *a snowy forest at night*, move and are ready at once.|People, animals and objects are drawn on your laptop. That needs a download the first time, and drawing one can take from a minute to several.", "living", "ai generate describe draw"],
    ["My photo is blurry, or doesn't fill the screen", "On the page with the six designs, press **Crop, widen or make it HD**. Zoom out past the edges and the gap is filled for you.", null, "quality stretch resize edges"],
    ["Delete a screen", "Choose it in the strip at the bottom, press the bin, then press **Delete for good?**", null, "remove trash bin"],
  ]],
  ["Clock", [
    ["Move or resize the clock", "Press **Edit**, then drag the clock. Size, style and colour are on the right.", "edit", "time font bigger smaller position"],
    ["The picture covers part of the time", "Press **Edit**. Next to **Depth**, choose **In front**. Or drag the clock higher.", "edit", "hidden behind cut"],
    ["The cut-out around my subject is wrong", "Press **Edit**, then **Fix the cutout**. Paint over what should stand in front of the clock, or erase what shouldn't.", "edit", "mask brush person"],
    ["Use a 24-hour clock", "Open **Settings** and switch on **24-hour clock**.", "settings", "am pm format"],
  ]],
  ["Widgets", [
    ["Add a widget", "1. Press **Widgets** under your screen.|2. Press **Add a widget** and choose one.|3. Press **Save changes**.", "widgets", "tasks music photos panel"],
    ["Move, resize or remove a widget", "Drag it to move it. Press it once and white dots appear: pull one to resize it. To remove it, press the **×** beside its name in the list.", "widgets", "size delete bigger"],
    ["My screen looks messy", "Open the **Stylist** tab and press a layout you like. It can also tell you what's wrong, with a button to fix it.", "stylist", "arrange design tidy overlap"],
    ["The music widget is empty", "Start a song first. It works with Spotify and other players that show up in Windows' own media controls. It can take a few seconds to appear.", null, "spotify song youtube playing"],
    ["The notifications widget is empty", "Windows has to allow it. Press the widget in the editor and follow the button to Windows Settings.", "widgets", "messages permission access"],
    ["Keep track of CTs and assignments", "Add the **Week on watch** widget. Press it, type each one with its date, and it shows the next seven days.", "widgets", "student exam lab report due"],
  ]],
  ["Lock screen", [
    ["Show it when I press Win + L", "Open **Settings** and switch on **Replace the Windows lock screen**. Windows asks for permission once. After that, any key takes you from FrameNiro to your PIN.", "settings", "lock key replace windows"],
    ["Why does the PIN come first after starting up?", "Windows always asks for the PIN first after the laptop starts or wakes from sleep. FrameNiro appears right after it.", null, "boot sleep wake login"],
    ["Is my laptop locked while FrameNiro is showing?", "Not yet. It locks the moment you leave FrameNiro. Around other people, press the lock key twice to lock at once.", null, "security safe password"],
    ["Get the normal Windows lock screen back", "Open **Settings** and switch off **Replace the Windows lock screen**. Uninstalling FrameNiro does the same. If the old one doesn't appear, restart once.", "settings", "undo restore original"],
  ]],
  ["Good to know", [
    ["Do my photos go online?", "No. Photos, tasks and everything you type stay on this laptop. The app goes online for two things: to download a picture model after you press that button, and to ask GitHub once a day whether there's a new version. Nothing about you is sent, and **Settings** can switch the daily check off.", null, "privacy safe internet data account"],
    ["Does it use a lot of battery?", "Moving pictures stop when you can't see them, and settle after three minutes on battery. **Hold still on battery** in Settings stops the desktop from moving too.", "settings", "power slow memory"],
    ["Get the newest version", "When there's a new version, Windows shows a notification and **Update** appears at the top of the app. To look yourself, open **Settings** and press **Check now**.|The new version installs over the old one, and your screens stay.", "settings", "update upgrade latest release"],
    ["Uninstall FrameNiro", "Open Windows Settings, then **Apps**, find FrameNiro and press **Uninstall**. Your normal lock screen comes back by itself.", null, "remove delete app"],
  ]],
];
/** Turns an answer into paragraphs and numbered steps. */
export function answer(text) { let out = "", list = false; for (const line of text.split("|")) { const step = line.match(/^\d\. (.*)/); if (!!step !== list) { out += step ? "<ol>" : "</ol>"; list = !!step; } out += step ? `<li>${rich(step[1])}</li>` : `<p>${rich(line)}</p>`; } return out + (list ? "</ol>" : ""); }

const split = (t) => t.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const SMALL = new Set(split("a i t s how do to the my is can what it in of an and for কি কী কীভাবে কিভাবে আমার না এটা করব করবো চাই ki kivabe kibhabe kemne amar na korbo ta te er chai"));
/** Whether a word typed is this word: short ones in full, longer ones by how they begin, and Bangla ones with any ending (ছবিটা finds ছবি). */
const same = (typed, w) => (typed.length < 4 && !/\p{M}|[\u0980-\u09ff]/u.test(typed) ? w === typed || w === `${typed}s` : w.startsWith(typed.length > 4 ? typed.replace(/(ing|s)$/, "") : typed) || (/[\u0980-\u09ff]/.test(w) && w.length > 2 && typed.startsWith(w)));
/** The questions that match every word typed, as [group, [[ask, say, go]]]. Both languages are searched, whichever is on show. */
export function find(text, lang = "en") {
  const typed = split(text), words = typed.some((w) => !SMALL.has(w)) ? typed.filter((w) => !SMALL.has(w)) : typed;
  return HELP.map(([group, list], g) => { const [bnGroup, bn] = HELP_BN[g]; return [lang === "bn" ? bnGroup : group, list.map(([ask, say, go, also], n) => ({ show: lang === "bn" ? [bn[n][0], bn[n][1], go] : [ask, say, go], all: split([group, ask, say, also, bnGroup, ...bn[n]].join(" ")) })).filter(({ all }) => words.every((w) => all.some((x) => same(w, x)))).map((x) => x.show)]; }).filter(([, l]) => l.length);
}

/** @param go {name: () => void} the places that can be opened from here; any left out get no button. */
export function openHelp({ go, report, lang, setLang, asked = "" }) {
  const d = document.getElementById("help"), T = WORDS[lang].help, draw = (text) => { const found = find(text, lang), few = text && found.reduce((n, [, l]) => n + l.length, 0) < 3; d.querySelector(".answers").innerHTML = found.map(([g, l]) => `<section><h3>${g}</h3>${l.map(([ask, say, to]) => `<details ${few ? "open" : ""}><summary>${rich(ask)}</summary><div>${answer(say)}${to && go[to] ? `<button data-go="${to}">${T.go[to]}</button>` : ""}</div></details>`).join("")}</section>`).join("") || `<p class="nothing">${rich(T.none)}</p>`; d.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { d.close(); go[b.dataset.go](); })); };
  d.lang = lang; d.innerHTML = `<header><h2 id="hh">${T.title}</h2>${langSwitch(lang)}<button id="hx">${T.close}</button></header><div class="inner"><div class="teach"><div><b>${T.learn}</b><span>${T.learnText}</span></div><button class="main" id="hteach">${T.start}</button></div>
    <input type="text" class="in1" id="hq" placeholder="${T.ask}" aria-label="${T.search}" autocomplete="off"><div class="answers"></div><div class="stuck"><span>${T.stuck}</span><button id="hr">${T.report}</button></div></div>`;
  const box = d.querySelector("#hq"); box.value = asked; d.querySelector("#hx").onclick = () => d.close(); d.onclick = (e) => e.target === d && d.close(); d.querySelector("#hteach").onclick = () => { d.close(); go.tour(); }; d.querySelector("#hr").onclick = report; box.oninput = () => draw(box.value.trim()); draw(asked.trim());
  d.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => { setLang(b.dataset.lang); openHelp({ go, report, lang: b.dataset.lang, setLang, asked: box.value }); d.querySelector(`[data-lang="${b.dataset.lang}"]`).focus(); })); if (!d.open) { d.showModal(); d.querySelector("#hteach").focus(); }
}
