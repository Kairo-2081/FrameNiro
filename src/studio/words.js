// What the welcome, the tutorial and Help say, in English and Bangla.
// The rest of the app is in English, so the Bangla names each button exactly as it's written on screen, in bold.
export const LANGS = { en: "English", bn: "বাংলা" };
/** The language to use: the one chosen, or the computer's own. */
export const pickLang = (chosen, system = "") => (chosen in LANGS ? chosen : /^bn\b/i.test(system) ? "bn" : "en");

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
/** A switch between the languages. */
export const langSwitch = (lang) => `<div class="seg langs" role="radiogroup" aria-label="Language">${Object.entries(LANGS).map(([k, l]) => `<button role="radio" data-lang="${k}" lang="${k}" aria-checked="${k === lang}">${l}</button>`).join("")}</div>`;

export const WORDS = {
  en: {
    trouble: { title: "Troubleshoot", close: "Close", ask: "What's going wrong? Say it in your own words", go: "Find a fix", often: ["Windows' own lock screen still appears", "The PIN comes first", "Nothing shows up", "The screen goes black"], reading: "Reading your question…", seen: "Checked on this laptop:", none: "I don't have an answer for that. Try saying what you see on the screen, or look through **Help**.",
      setup: "Your setup", bad: (n) => (n === 1 ? "One thing needs fixing." : `${n} things need fixing.`), fine: "Nothing is broken. These are switched off, in case you want them.", all: "Everything is set up.", state: { ok: "Fine", fix: "Needs fixing", choice: "Off" }, stuck: "Still stuck? Copy your setup and paste it into a report. It holds only the lines above.", copy: "Copy my setup", copied: "Copied",
      act: { use: "Choose a screen", settings: "Open Settings", replace: "Turn on", lockKey: "Turn on", idle: "Turn on", sooner: "Fix it", welcome: "Turn on", desktop: "Turn on", start: "Turn on", again: "Start FrameNiro again" },
      checks: {
        screen: { ok: (n) => [`${n} is your screen`], fix: ["No screen is in use yet", "Choose one, then press **Use this one**."] }, places: { fix: ["It isn't switched on anywhere", "Choose at least one place in Settings."] },
        lock: { ok: ["FrameNiro replaces the Windows lock screen"], choice: ["Win + L shows Windows' own lock screen", "Turn this on to see FrameNiro there. Windows asks for permission once."] }, key: { ok: ["Win + L and the lock key open FrameNiro"], choice: ["Win + L and the lock key go straight to the PIN", "Turn this on to see FrameNiro first."], fix: ["Win + L isn't being answered", "Windows took back the permission. Turn it on again."] },
        idle: { ok: (n) => [`Appears after ${n} minute${n === 1 ? "" : "s"} without use`], choice: ["Doesn't appear when the laptop is idle"] }, dark: { fix: ([off, m]) => [`The screen turns off after ${off} minute${off === 1 ? "" : "s"}, before FrameNiro can appear`, `FrameNiro is set to ${m} minute${m === 1 ? "" : "s"}. This makes it come sooner.`] },
        welcome: { ok: ["Appears after you sign in"], choice: ["Doesn't appear after you sign in"] }, desktop: { ok: ["Shows on your desktop"], choice: ["Doesn't show on your desktop"], fix: ["Windows didn't let FrameNiro onto the desktop", "Close other wallpaper apps, then start FrameNiro again."] },
        start: { ok: ["Starts with Windows"], fix: ["Doesn't start with Windows", "After a restart, nothing would show until you open FrameNiro."] }, gentle: { choice: ["Wallpapers are holding still", "The laptop's graphics failed earlier, so FrameNiro is going easy. Starting again brings the movement back."] },
      } },
    update: { button: "Update", note: (v) => `FrameNiro ${v} is out`, noteText: "Click to get it. Your screens and photos stay as they are.", have: (v) => `You have ${v}. The new version installs over it, and your screens, photos and settings stay.`, steps: ["Press **Download** below. Your browser saves the file.", "When it's finished, open the file.", "If Windows shows a blue page, press **More info**, then **Run anyway**."], news: "What's new", later: "Later", get: "Download", gone: "Your browser is downloading it. Open the file when it's done." },
    tour: {
      name: "Tutorial", step: (n, of) => `Step ${n} of ${of}`, stop: "Stop", skip: "Skip", next: "Next", choose4me: "Choose for me", stopped: "You can start the tutorial again from Help.",
      intro: ["Let's make your first screen", "It takes about two minutes, and I'll show you each button. Press **Make a wallpaper** to begin."], skipAll: "Skip tutorial", later: "Help is at the top whenever you want it.",
      open: ["Start with a picture", "Press **Make a wallpaper**. Ready pictures are inside."],
      choose: ["Choose one you like", "Press any picture. You can use a photo of your own later."], chooseSix: ["Choose one you like", "These are six designs from your photo. Press any of them."],
      clock: ["Move the clock", "Hold the mouse on the time and drag it. On many pictures it slides behind the mountain or the person."], clockTab: ["Move the clock", "Press **Design** to come back to the clock."],
      face: ["Change how it looks", "Press another clock style. Size and colour are just below."], faceTab: ["Change how it looks", "Press **Design** to come back to the clock."],
      widgets: ["Now the widgets", "Press **Widgets**. They're the small glass panels on top, like on a phone."],
      add: ["Add one", "Press **Add a widget**."], addAny: ["Add one", "Press any widget to put it on your screen. Tasks is a good first one."], addBack: ["Add one", "Press this to go back to the list."],
      fill: ["Make it yours", "This side now belongs to your new widget. If it asks for something, like a task or a date, type it here. You can also drag the widget around."],
      stylistTab: ["Let it tidy up", "Press **Stylist**. It arranges the clock and widgets for you."], stylist: ["Let it tidy up", "Press the layout you like best. **Undo** takes it back."],
      save: ["Keep it", "Happy with it? Press this button to make it your screen."],
      where: ["Where it appears", "Your screen shows in each place that's on. These suit most people, so you can just press **Done**."], use: ["See it for real", "Press this to make it your screen."], see: ["See it for real", "Press **See it full screen**. To come back, press any key."],
      tune: ["Now the setup", "A screen only shows where you've switched it on. Press **Settings**."], tuning: ["Choose when it shows", "**When I sign in**, **When the laptop is idle** and **On my desktop** are the places. To see it with Win + L too, switch on **Replace the Windows lock screen**. Then press **Done**."],
      fit: ["Fit your photo", "Drag it to move it and scroll to zoom. Then press the white button."], result: ["Before and after", "Drag the line to compare. Then press **Keep it**."], making: ["One moment", "FrameNiro is working on your picture."],
      end: ["Your first screen is ready", "Change it whenever you like with **Edit** or **Widgets**. If it ever doesn't show up, press **Help**, then **Troubleshoot**."], endHelp: "Check my setup", endPhoto: "Use my photo", endDone: "Done",
    },
    help: { title: "Help", close: "Close", learn: "Learn by doing", learnText: "Make a screen step by step, in about two minutes. It points at each button and waits for you.", start: "Start the tutorial", wrong: "Something isn't working?", wrongText: "It checks how this laptop is set up and finds what's missing.", trouble: "Troubleshoot", ask: "What are you stuck on?", search: "Search Help", none: "Nothing matches that. Try one word, like *clock* or *photo*, or report a problem below.", stuck: "Still stuck? Tell us what happened. It opens GitHub in your browser.", report: "Report a problem",
      go: { tour: "Start the tutorial", settings: "Open Settings", photo: "Choose a photo", living: "Make a wallpaper", edit: "Open the editor", widgets: "Open Widgets", stylist: "Open the Stylist" } },
  },
  bn: {
    trouble: { title: "সমস্যা খুঁজুন", close: "বন্ধ করুন", ask: "কী সমস্যা হচ্ছে? নিজের মতো করে লিখুন", go: "সমাধান খুঁজুন", often: ["আগের লক স্ক্রিনই আসছে", "আগে PIN চলে আসে", "কিছুই দেখা যায় না", "স্ক্রিন কালো হয়ে যায়"], reading: "আপনার কথা বুঝে নিচ্ছি…", seen: "এই ল্যাপটপে দেখা গেল:", none: "এটার উত্তর আমার কাছে নেই। স্ক্রিনে কী দেখছেন সেটা লিখে দেখুন, অথবা **Help** দেখুন।",
      setup: "আপনার সেটআপ", bad: (n) => `${n.toLocaleString("bn-BD")}টা জিনিস ঠিক করতে হবে।`, fine: "কোনো সমস্যা নেই। এগুলো বন্ধ আছে, চাইলে চালু করতে পারেন।", all: "সব ঠিকঠাক আছে।", state: { ok: "ঠিক আছে", fix: "ঠিক করতে হবে", choice: "বন্ধ" }, stuck: "এখনো আটকে আছেন? সেটআপ কপি করে রিপোর্টে পেস্ট করুন। ওপরের লাইনগুলো ছাড়া আর কিছু থাকে না।", copy: "সেটআপ কপি করুন", copied: "কপি হয়েছে",
      act: { use: "স্ক্রিন বেছে নিন", settings: "Settings খুলুন", replace: "চালু করুন", lockKey: "চালু করুন", idle: "চালু করুন", sooner: "ঠিক করুন", welcome: "চালু করুন", desktop: "চালু করুন", start: "চালু করুন", again: "FrameNiro আবার চালু করুন" },
      checks: {
        screen: { ok: (n) => [`আপনার স্ক্রিন এখন ${n}`], fix: ["কোনো স্ক্রিন ব্যবহারে নেই", "একটা বেছে নিয়ে **Use this one** চাপুন।"] }, places: { fix: ["কোথাও চালু করা নেই", "Settings থেকে অন্তত একটা জায়গা চালু করুন।"] },
        lock: { ok: ["Windows-এর লক স্ক্রিনের জায়গায় FrameNiro আসে"], choice: ["Win + L চাপলে Windows-এর নিজের লক স্ক্রিন আসে", "সেখানে FrameNiro দেখতে চাইলে চালু করুন। Windows একবার অনুমতি চাইবে।"] }, key: { ok: ["Win + L বা লক কী চাপলে FrameNiro আসে"], choice: ["Win + L বা লক কী চাপলে সোজা PIN আসে", "আগে FrameNiro দেখতে চাইলে চালু করুন।"], fix: ["Win + L চাপলে FrameNiro সাড়া দিচ্ছে না", "Windows অনুমতিটা ফিরিয়ে নিয়েছে। আবার চালু করুন।"] },
        idle: { ok: (n) => [`${n.toLocaleString("bn-BD")} মিনিট পড়ে থাকলে আসে`], choice: ["ল্যাপটপ পড়ে থাকলে আসে না"] }, dark: { fix: ([off, m]) => [`${off.toLocaleString("bn-BD")} মিনিটেই স্ক্রিন বন্ধ হয়ে যায়, FrameNiro আসার আগেই`, `FrameNiro-র সময় দেওয়া আছে ${m.toLocaleString("bn-BD")} মিনিট। ঠিক করলে আরও আগে আসবে।`] },
        welcome: { ok: ["সাইন ইন করার পর আসে"], choice: ["সাইন ইন করার পর আসে না"] }, desktop: { ok: ["ডেস্কটপে দেখা যায়"], choice: ["ডেস্কটপে দেখা যায় না"], fix: ["Windows ডেস্কটপে FrameNiro-কে জায়গা দেয়নি", "অন্য ওয়ালপেপার অ্যাপ বন্ধ করে FrameNiro আবার চালু করুন।"] },
        start: { ok: ["Windows-এর সঙ্গে চালু হয়"], fix: ["Windows-এর সঙ্গে চালু হয় না", "রিস্টার্টের পর FrameNiro নিজে না খোলা পর্যন্ত কিছু আসবে না।"] }, gentle: { choice: ["ওয়ালপেপার এখন স্থির আছে", "ল্যাপটপের গ্রাফিক্সে আগে সমস্যা হয়েছিল, তাই FrameNiro সাবধানে চলছে। আবার চালু করলে নড়বে।"] },
      } },
    update: { button: "নতুন ভার্সন", note: (v) => `FrameNiro ${v} এসে গেছে`, noteText: "নামাতে এখানে চাপুন। আপনার স্ক্রিন আর ছবি যেমন আছে তেমনই থাকবে।", have: (v) => `আপনার আছে ${v}। নতুনটা পুরোনোটার ওপরেই বসবে, আপনার স্ক্রিন, ছবি আর সেটিংস একই থাকবে।`, steps: ["নিচের **নামান** বোতামটা চাপুন। ব্রাউজারে ফাইলটা নামবে।", "নামা শেষ হলে ফাইলটা খুলুন।", "Windows নীল একটা পাতা দেখালে **More info**, তারপর **Run anyway** চাপুন।"], news: "কী কী নতুন", later: "পরে", get: "নামান", gone: "ব্রাউজারে ফাইলটা নামছে। শেষ হলে খুলুন।" },
    tour: {
      name: "টিউটোরিয়াল", step: (n, of) => `${of.toLocaleString("bn-BD")} ধাপের ${n.toLocaleString("bn-BD")} নম্বর`, stop: "বন্ধ করুন", skip: "বাদ দিন", next: "পরের ধাপ", choose4me: "আপনিই বেছে দিন", stopped: "Help থেকে টিউটোরিয়ালটা আবার শুরু করা যাবে।",
      intro: ["চলুন, প্রথম স্ক্রিনটা বানাই", "মিনিট দুয়েক লাগবে, প্রতিটা বোতাম দেখিয়ে দেব। শুরু করতে **Make a wallpaper** চাপুন।"], skipAll: "টিউটোরিয়াল বাদ দিন", later: "দরকার হলে ওপরের Help চাপুন।",
      open: ["ছবি দিয়ে শুরু", "**Make a wallpaper** চাপুন। ভেতরে তৈরি ছবি আছে।"],
      choose: ["পছন্দের একটা বেছে নিন", "যেকোনো ছবিতে চাপুন। পরে নিজের ছবিও দিতে পারবেন।"], chooseSix: ["পছন্দের একটা বেছে নিন", "আপনার ছবি থেকে ছয়টা ডিজাইন তৈরি হয়েছে। যেকোনো একটায় চাপুন।"],
      clock: ["ঘড়িটা সরান", "সময়ের ওপর মাউস চেপে ধরে টানুন। অনেক ছবিতে ঘড়িটা পাহাড় বা মানুষের পেছনে চলে যায়।"], clockTab: ["ঘড়িটা সরান", "ঘড়িতে ফিরতে **Design** চাপুন।"],
      face: ["ঘড়ির চেহারা বদলান", "অন্য একটা ঘড়িতে চাপুন। সাইজ আর রং ঠিক নিচেই আছে।"], faceTab: ["ঘড়ির চেহারা বদলান", "ঘড়িতে ফিরতে **Design** চাপুন।"],
      widgets: ["এবার উইজেট", "**Widgets** চাপুন। ছবির ওপরের ছোট কাচের ঘরগুলোই উইজেট, ফোনে যেমন থাকে।"],
      add: ["একটা যোগ করুন", "**Add a widget** চাপুন।"], addAny: ["একটা যোগ করুন", "যেকোনো উইজেটে চাপলেই সেটা আপনার স্ক্রিনে বসে যাবে। শুরুর জন্য **Tasks** ভালো।"], addBack: ["একটা যোগ করুন", "তালিকায় ফিরতে এটা চাপুন।"],
      fill: ["নিজের মতো সাজান", "এই পাশটা এখন নতুন উইজেটের জন্য। কাজ বা তারিখের মতো কিছু চাইলে এখানে লিখুন। উইজেটটা টেনে সরানোও যায়।"],
      stylistTab: ["গুছিয়ে নিন", "**Stylist** চাপুন। ঘড়ি আর উইজেট সে নিজেই সাজিয়ে দেয়।"], stylist: ["গুছিয়ে নিন", "যে সাজটা সবচেয়ে ভালো লাগে, সেটায় চাপুন। আগের মতো করতে চাইলে **Undo** চাপুন।"],
      save: ["রেখে দিন", "পছন্দ হয়েছে? এই বোতামটা চাপলেই এটা আপনার স্ক্রিন হয়ে যাবে।"],
      where: ["কোথায় দেখা যাবে", "যেখানে যেখানে চালু থাকবে, স্ক্রিনটা সেখানে আসবে। বেশির ভাগ মানুষের জন্য এগুলোই ঠিক, তাই এভাবেই রেখে **Done** চাপতে পারেন।"], use: ["আসলটা দেখুন", "এটাকে আপনার স্ক্রিন বানাতে এখানে চাপুন।"], see: ["আসলটা দেখুন", "**See it full screen** চাপুন। ফিরে আসতে যেকোনো কী চাপুন।"],
      tune: ["এবার সেটআপ", "যেখানে চালু করবেন, স্ক্রিনটা শুধু সেখানেই আসবে। **Settings** চাপুন।"], tuning: ["কখন আসবে ঠিক করুন", "**When I sign in**, **When the laptop is idle** আর **On my desktop** হলো দেখানোর জায়গা। Win + L চাপলেও দেখতে চাইলে **Replace the Windows lock screen** চালু করুন। শেষে **Done** চাপুন।"],
      fit: ["ছবিটা মাপমতো বসান", "টেনে সরান, স্ক্রল করে ছোট-বড় করুন। তারপর সাদা বোতামটা চাপুন।"], result: ["আগে আর পরে", "মাঝের দাগটা টেনে মিলিয়ে দেখুন। তারপর **Keep it** চাপুন।"], making: ["একটু অপেক্ষা করুন", "FrameNiro আপনার ছবি নিয়ে কাজ করছে।"],
      end: ["আপনার প্রথম স্ক্রিন তৈরি", "**Edit** বা **Widgets** চেপে যখন খুশি বদলাতে পারেন। কখনো না এলে **Help** চেপে **সমস্যা খুঁজুন** চাপুন।"], endHelp: "সেটআপ দেখে নিন", endPhoto: "আমার ছবি দিই", endDone: "ঠিক আছে",
    },
    help: { title: "সাহায্য", close: "বন্ধ করুন", learn: "করতে করতে শিখুন", learnText: "ধাপে ধাপে একটা স্ক্রিন বানান, মিনিট দুয়েক লাগবে। কোন বোতাম চাপতে হবে দেখিয়ে দেবে, আর আপনার জন্য অপেক্ষা করবে।", start: "টিউটোরিয়াল শুরু করুন", wrong: "কিছু কাজ করছে না?", wrongText: "ল্যাপটপের সেটআপ দেখে কোথায় কী বাকি আছে বলে দেবে।", trouble: "সমস্যা খুঁজুন", ask: "কোথায় আটকে গেছেন?", search: "সাহায্য খুঁজুন", none: "এমন কিছু পাওয়া গেল না। *ঘড়ি* বা *ছবি*-র মতো একটা শব্দ লিখে দেখুন, অথবা নিচে সমস্যাটা জানান।", stuck: "এখনো আটকে আছেন? কী হয়েছে আমাদের জানান। ব্রাউজারে GitHub খুলবে।", report: "সমস্যা জানান",
      go: { tour: "টিউটোরিয়াল শুরু করুন", settings: "Settings খুলুন", photo: "ছবি বেছে নিন", living: "Make a wallpaper খুলুন", edit: "এডিটর খুলুন", widgets: "Widgets খুলুন", stylist: "Stylist খুলুন" } },
  },
};
