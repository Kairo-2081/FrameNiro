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
    update: { button: "Update", note: (v) => `FrameNiro ${v} is out`, noteText: "Click to get it. Your screens and photos stay as they are.", have: (v) => `You have ${v}. The new version installs over it, and your screens, photos and settings stay.`, steps: ["Press **Download** below. Your browser saves the file.", "When it's finished, open the file.", "If Windows shows a blue page, press **More info**, then **Run anyway**."], news: "What's new", later: "Later", get: "Download", gone: "Your browser is downloading it. Open the file when it's done." },
    hello: { title: "A lock screen worth looking at", text: "Choose a picture, and FrameNiro puts a clock into it and widgets on top, like on a phone. Making your first one takes about two minutes.", look: "I'll look around", photo: "Use my photo", show: "Show me how", later: "Help is at the top whenever you want it." },
    tour: {
      name: "Tutorial", step: (n, of) => `Step ${n} of ${of}`, stop: "Stop", skip: "Skip", next: "Next", choose4me: "Choose for me", stopped: "You can start the tutorial again from Help.",
      open: ["Start with a picture", "Press **Make a wallpaper**. Ready pictures are inside."],
      choose: ["Choose one you like", "Press any picture. You can use a photo of your own later."], chooseSix: ["Choose one you like", "These are six designs from your photo. Press any of them."],
      clock: ["Move the clock", "Hold the mouse on the time and drag it. On many pictures it slides behind the mountain or the person."], clockTab: ["Move the clock", "Press **Design** to come back to the clock."],
      face: ["Change how it looks", "Press another clock style. Size and colour are just below."], faceTab: ["Change how it looks", "Press **Design** to come back to the clock."],
      widgets: ["Now the widgets", "Press **Widgets**. They're the small glass panels on top, like on a phone."],
      add: ["Add one", "Press **Add a widget**."], addAny: ["Add one", "Press any widget to put it on your screen. Tasks is a good first one."], addBack: ["Add one", "Press this to go back to the list."],
      fill: ["Make it yours", "This side now belongs to your new widget. If it asks for something, like a task or a date, type it here. You can also drag the widget around."],
      stylistTab: ["Let it tidy up", "Press **Stylist**. It arranges the clock and widgets for you."], stylist: ["Let it tidy up", "Press the layout you like best. **Undo** takes it back."],
      save: ["Keep it", "Happy with it? Press this button to make it your screen."],
      where: ["Where it appears", "These choices suit most people, so you can just press **Done**. Settings can change them later."], use: ["See it for real", "Press this to make it your screen."], see: ["See it for real", "Press **See it full screen**. To come back, press any key."],
      fit: ["Fit your photo", "Drag it to move it and scroll to zoom. Then press the white button."], result: ["Before and after", "Drag the line to compare. Then press **Keep it**."], making: ["One moment", "FrameNiro is working on your picture."],
      end: ["You made your first screen", "Change it whenever you like with **Edit** or **Widgets**. Next, try it with a photo of your own."], endHelp: "Open Help", endPhoto: "Use my photo", endDone: "Done",
    },
    help: { title: "Help", close: "Close", learn: "Learn by doing", learnText: "Make a screen step by step, in about two minutes. It points at each button and waits for you.", start: "Start the tutorial", ask: "What are you stuck on?", search: "Search Help", none: "Nothing matches that. Try one word, like *clock* or *photo*, or report a problem below.", stuck: "Still stuck? Tell us what happened. It opens GitHub in your browser.", report: "Report a problem",
      go: { tour: "Start the tutorial", settings: "Open Settings", photo: "Choose a photo", living: "Make a wallpaper", edit: "Open the editor", widgets: "Open Widgets", stylist: "Open the Stylist" } },
  },
  bn: {
    update: { button: "নতুন ভার্সন", note: (v) => `FrameNiro ${v} এসে গেছে`, noteText: "নামাতে এখানে চাপুন। আপনার স্ক্রিন আর ছবি যেমন আছে তেমনই থাকবে।", have: (v) => `আপনার আছে ${v}। নতুনটা পুরোনোটার ওপরেই বসবে, আপনার স্ক্রিন, ছবি আর সেটিংস একই থাকবে।`, steps: ["নিচের **নামান** বোতামটা চাপুন। ব্রাউজারে ফাইলটা নামবে।", "নামা শেষ হলে ফাইলটা খুলুন।", "Windows নীল একটা পাতা দেখালে **More info**, তারপর **Run anyway** চাপুন।"], news: "কী কী নতুন", later: "পরে", get: "নামান", gone: "ব্রাউজারে ফাইলটা নামছে। শেষ হলে খুলুন।" },
    hello: { title: "দেখার মতো একটা লক স্ক্রিন", text: "একটা ছবি বেছে নিন। FrameNiro সেই ছবির ভেতরে ঘড়ি বসাবে, আর ওপরে দেবে ফোনের মতো উইজেট। প্রথমটা বানাতে মিনিট দুয়েক লাগে।", look: "নিজে ঘুরে দেখি", photo: "আমার ছবি দিই", show: "দেখিয়ে দিন", later: "দরকার হলে ওপরের Help চাপুন।" },
    tour: {
      name: "টিউটোরিয়াল", step: (n, of) => `${of.toLocaleString("bn-BD")} ধাপের ${n.toLocaleString("bn-BD")} নম্বর`, stop: "বন্ধ করুন", skip: "বাদ দিন", next: "পরের ধাপ", choose4me: "আপনিই বেছে দিন", stopped: "Help থেকে টিউটোরিয়ালটা আবার শুরু করা যাবে।",
      open: ["ছবি দিয়ে শুরু", "**Make a wallpaper** চাপুন। ভেতরে তৈরি ছবি আছে।"],
      choose: ["পছন্দের একটা বেছে নিন", "যেকোনো ছবিতে চাপুন। পরে নিজের ছবিও দিতে পারবেন।"], chooseSix: ["পছন্দের একটা বেছে নিন", "আপনার ছবি থেকে ছয়টা ডিজাইন তৈরি হয়েছে। যেকোনো একটায় চাপুন।"],
      clock: ["ঘড়িটা সরান", "সময়ের ওপর মাউস চেপে ধরে টানুন। অনেক ছবিতে ঘড়িটা পাহাড় বা মানুষের পেছনে চলে যায়।"], clockTab: ["ঘড়িটা সরান", "ঘড়িতে ফিরতে **Design** চাপুন।"],
      face: ["ঘড়ির চেহারা বদলান", "অন্য একটা ঘড়িতে চাপুন। সাইজ আর রং ঠিক নিচেই আছে।"], faceTab: ["ঘড়ির চেহারা বদলান", "ঘড়িতে ফিরতে **Design** চাপুন।"],
      widgets: ["এবার উইজেট", "**Widgets** চাপুন। ছবির ওপরের ছোট কাচের ঘরগুলোই উইজেট, ফোনে যেমন থাকে।"],
      add: ["একটা যোগ করুন", "**Add a widget** চাপুন।"], addAny: ["একটা যোগ করুন", "যেকোনো উইজেটে চাপলেই সেটা আপনার স্ক্রিনে বসে যাবে। শুরুর জন্য **Tasks** ভালো।"], addBack: ["একটা যোগ করুন", "তালিকায় ফিরতে এটা চাপুন।"],
      fill: ["নিজের মতো সাজান", "এই পাশটা এখন নতুন উইজেটের জন্য। কাজ বা তারিখের মতো কিছু চাইলে এখানে লিখুন। উইজেটটা টেনে সরানোও যায়।"],
      stylistTab: ["গুছিয়ে নিন", "**Stylist** চাপুন। ঘড়ি আর উইজেট সে নিজেই সাজিয়ে দেয়।"], stylist: ["গুছিয়ে নিন", "যে সাজটা সবচেয়ে ভালো লাগে, সেটায় চাপুন। আগের মতো করতে চাইলে **Undo** চাপুন।"],
      save: ["রেখে দিন", "পছন্দ হয়েছে? এই বোতামটা চাপলেই এটা আপনার স্ক্রিন হয়ে যাবে।"],
      where: ["কোথায় দেখা যাবে", "প্রথমটা সাইন ইন করার পর, দ্বিতীয়টা ল্যাপটপ পড়ে থাকলে, তৃতীয়টা ডেস্কটপে। এভাবেই রেখে **Done** চাপতে পারেন। পরে Settings থেকে বদলানো যায়।"], use: ["আসলটা দেখুন", "এটাকে আপনার স্ক্রিন বানাতে এখানে চাপুন।"], see: ["আসলটা দেখুন", "**See it full screen** চাপুন। ফিরে আসতে যেকোনো কী চাপুন।"],
      fit: ["ছবিটা মাপমতো বসান", "টেনে সরান, স্ক্রল করে ছোট-বড় করুন। তারপর সাদা বোতামটা চাপুন।"], result: ["আগে আর পরে", "মাঝের দাগটা টেনে মিলিয়ে দেখুন। তারপর **Keep it** চাপুন।"], making: ["একটু অপেক্ষা করুন", "FrameNiro আপনার ছবি নিয়ে কাজ করছে।"],
      end: ["আপনার প্রথম স্ক্রিন তৈরি", "**Edit** বা **Widgets** চেপে যখন খুশি বদলাতে পারেন। এবার নিজের একটা ছবি দিয়ে বানিয়ে দেখুন।"], endHelp: "Help খুলুন", endPhoto: "আমার ছবি দিই", endDone: "ঠিক আছে",
    },
    help: { title: "সাহায্য", close: "বন্ধ করুন", learn: "করতে করতে শিখুন", learnText: "ধাপে ধাপে একটা স্ক্রিন বানান, মিনিট দুয়েক লাগবে। কোন বোতাম চাপতে হবে দেখিয়ে দেবে, আর আপনার জন্য অপেক্ষা করবে।", start: "টিউটোরিয়াল শুরু করুন", ask: "কোথায় আটকে গেছেন?", search: "সাহায্য খুঁজুন", none: "এমন কিছু পাওয়া গেল না। *ঘড়ি* বা *ছবি*-র মতো একটা শব্দ লিখে দেখুন, অথবা নিচে সমস্যাটা জানান।", stuck: "এখনো আটকে আছেন? কী হয়েছে আমাদের জানান। ব্রাউজারে GitHub খুলবে।", report: "সমস্যা জানান",
      go: { tour: "টিউটোরিয়াল শুরু করুন", settings: "Settings খুলুন", photo: "ছবি বেছে নিন", living: "Make a wallpaper খুলুন", edit: "এডিটর খুলুন", widgets: "Widgets খুলুন", stylist: "Stylist খুলুন" } },
  },
};
