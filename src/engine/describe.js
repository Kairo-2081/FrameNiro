// Turns a sentence into living scenes. A small language model says how close the sentence is to each idea below;
// this file turns those answers into places, light, weather and colours. No DOM and no model here, so tests can run it.
import { cleanWorld } from "./world.js";

/** Every idea the engine can draw. "~" marks a mood, which counts for less than something you could point at. Phrases for the model to compare with, and words that settle it outright. */
export const IDEAS = {
  place: {
    mountains: [["snowy mountain peaks", "a mountain range", "hiking in the alps", "~strength and ambition, reaching the top"], /\b(mountains?|peaks?|alps|himalayas?|everest|summit|cliffs?|volcano)\b/],
    lake: [["a calm lake reflecting mountains", "a fjord with still water", "~somewhere peaceful and quiet", "antarctica and icebergs"], /\b(lakes?|fjords?|reflection)\b/],
    dunes: [["desert sand dunes", "the sahara desert", "hot dry sand", "a barren wasteland"], /\b(deserts?|dunes?|sand|sahara|arabian?)\b/],
    ocean: [["the sea at the beach", "ocean waves on the coast", "a rocky island"], /\b(oceans?|sea|seas|seaside|beach|coast|island|cox'?s bazar|bay|shore)\b/],
    forest: [["a pine forest", "tall trees in the woods", "a dark jungle", "wild animals and nature"], /\b(forests?|woods?|trees?|pines?|jungle|sundarbans?|camping)\b/],
    hills: [["green rolling hills", "a grassy meadow", "fields in the countryside", "cherry trees and flowers in spring", "~a romantic garden"], /\b(hills?|meadows?|fields?|grass|countryside|village|farm|garden|valley|sylhet|tea garden)\b/],
    city: [["a city skyline", "skyscrapers and city lights", "a cyberpunk city street"], /\b(city|cities|skyline|skyscrapers?|downtown|cyberpunk|urban|buildings?|dhaka|tokyo|new york|gotham|rooftop)\b/],
    space: [["outer space with planets", "a galaxy full of stars", "an astronaut in orbit"], /\b(space|galaxy|galaxies|planets?|cosmos|cosmic|universe|astronaut|nebula|saturn|mars|orbit|milky way|interstellar)\b/],
    waves: [["abstract flowing waves of colour", "a smooth minimal gradient", "soft layered curves"], /\b(abstract|waves?|gradient|minimal(ist)?|silk|flowing|curves?|layers|smooth|liquid|pastel)\b/],
    orbs: [["glossy floating balls", "shiny 3d spheres", "playful bubbles and candy", "~cute and funny"], /\b(balls?|orbs?|spheres?|bubbles?|marbles?|candy|3d|balloons?|glossy)\b/],
    neon: [["a retro synthwave grid", "eighties arcade neon", "vaporwave sunset", "video games and gamers"], /\b(neon|synthwave|retro|vaporwave|arcade|80s|eighties|outrun|tron)\b/],
    reef: [["underwater coral reef", "fish swimming in the deep sea", "a sunken world below the water"], /\b(underwater|reefs?|corals?|fish(es)?|aquarium|seabed|undersea|scuba|diving)\b/],
    balloons: [["hot air balloons in the sky", "~a dreamy adventure"], /\b(hot[- ]air|cappadocia|air balloons?)\b/],
    river: [["a wooden sailing boat on a river", "a fisherman's boat on calm water", "a river in Bangladesh"], /\b(rivers?|boats?|sail(s|ing|boats?)?|nou?ka|haor|padma|jamuna|fishermen|fisherman|canoe)\b/],
    lanterns: [["paper lanterns floating into the night sky", "a festival of lights", "~a wish"], /\b(lanterns?|fanush|diwali|festival)\b/],
  },
  light: {
    night: [["at night", "midnight darkness", "under the moon and stars"], /\b(nights?|midnight|dark|moon(light|lit)?|stars?|starry|aurora|northern lights|fireflies)\b/],
    dawn: [["early morning at sunrise", "soft dawn light"], /\b(dawn|sunrise|morning|early)\b/],
    day: [["a bright sunny day", "clear blue sky at noon"], /\b(day|daytime|noon|sunny|bright|blue sky|afternoon|spring|summer)\b/],
    dusk: [["sunset in the evening", "golden hour", "twilight"], /\b(sunsets?|dusk|evening|twilight|golden hour|autumn|fall)\b/],
  },
  weather: {
    rain: [["heavy rain", "a rainy stormy day", "monsoon"], /\b(rain(y|ing)?|storm(y)?|monsoon|drizzle|wet)\b/], snow: [["falling snow", "a snowy winter", "a blizzard"], /\b(snow(y|ing|fall)?|winter|blizzard|christmas|frozen|ice|icy|cold)\b/],
    fireflies: [["fireflies glowing", "magical sparks of light"], /\b(firefl(y|ies)|magic(al)?|enchanted|fairy|sparkles?|embers?|glowing)\b/], petals: [["cherry blossom petals falling", "flowers in spring"], /\b(petals?|blossoms?|sakura|flowers?|spring|cherry|romantic|autumn|leaves)\b/], mist: [["thick fog", "a misty hazy morning"], /\b(mist(y)?|fog(gy)?|haz[ey]|smoky?|mysterious|spooky)\b/],
  },
  sky: { aurora: [["northern lights in the sky", "aurora borealis"], /\b(aurora|northern lights)\b/], clouds: [["a cloudy sky", "dramatic clouds"], /\b(clouds?|cloudy|overcast|dramatic)\b/], stars: [["a sky full of stars"], /\b(stars?|starry|galaxy|milky way)\b/] },
};
/** Colour moods: top of the sky, middle, horizon, far shapes, near shapes, light. */
export const MOODS = {
  ember: ["night|dusk", ["warm orange and red embers", "fire and lava"], ["#1f1238", "#8a2f55", "#ff8a4c", "#8a4560", "#170a1c", "#ffd59a"]],
  rose: ["dusk|dawn", ["soft pink and purple", "romantic sunset"], ["#2b2a5c", "#a0567f", "#ffb27a", "#6b5a8e", "#17132b", "#ffe0a8"]],
  gold: ["dusk|day", ["golden warm sunlight", "honey and amber"], ["#3a3358", "#b8705a", "#ffc470", "#a8785a", "#2a1a1c", "#fff0c4"]],
  tide: ["dusk|night", ["calm blue and coral", "peaceful evening"], ["#14224e", "#4a5a9a", "#ff9f80", "#4a5684", "#0d1228", "#ffe2b8"]],
  arctic: ["night", ["cold blue and teal", "icy and quiet"], ["#050b1f", "#12305a", "#2f6f86", "#24476a", "#050a18", "#7ff0c8"]],
  midnight: ["night", ["deep blue midnight", "calm and dark"], ["#070d26", "#1f356b", "#6f93bd", "#335a80", "#060c1c", "#eaf2ff"]],
  violet: ["night|dusk", ["purple and magenta neon lights", "electric and futuristic"], ["#0a0628", "#3a1f86", "#d0468f", "#4a3488", "#09051a", "#ffb0d8"]],
  jade: ["night|dawn", ["emerald green", "mossy and natural"], ["#06201f", "#14514c", "#6fb58c", "#2f6b5c", "#051614", "#eaffb8"]],
  sky: ["day", ["fresh blue sky", "cheerful and bright"], ["#3f8fdc", "#8cc6f0", "#e8f4f6", "#7fb0b0", "#23594c", "#fff6d8"]],
  spring: ["day|dawn", ["soft pastel colours", "gentle and light"], ["#8fb8ea", "#c9c4ec", "#ffdcd4", "#a3b8a8", "#4a7a62", "#fff4dc"]],
  peach: ["dawn", ["peach morning light", "sweet and hopeful"], ["#6f86c4", "#d9a4b8", "#ffd9ae", "#a88a9c", "#3a3450", "#fff3d6"]],
  candy: ["day|dusk", ["playful candy colours", "fun and colourful"], ["#2a1a6a", "#7a4fe0", "#ff7a9c", "#2fc0cc", "#140c34", "#fff0c8"]],
  mono: ["night|dawn", ["black and white", "grey, serious and minimal"], ["#0e1016", "#3a3f4c", "#a9afba", "#565c6a", "#0a0b10", "#f6f7fa"]],
};
const NAMED = { red: 12, crimson: 8, orange: 45, amber: 65, yellow: 92, gold: 82, golden: 82, green: 145, lime: 125, emerald: 160, mint: 168, teal: 190, turquoise: 195, cyan: 210, blue: 255, navy: 262, indigo: 278, purple: 302, violet: 295, lavender: 300, magenta: 335, pink: 355, rose: 5, peach: 50 };

const hex = (L, C, h) => { // OKLCH to sRGB, easing colours that a screen can't show
  const a = Math.cos((h * Math.PI) / 180), b = Math.sin((h * Math.PI) / 180);
  for (let c = C; ; c -= .01) { const l = (L + .3963377774 * c * a + .2158037573 * c * b) ** 3, m = (L - .1055613458 * c * a - .0638541728 * c * b) ** 3, s = (L - .0894841775 * c * a - 1.291485548 * c * b) ** 3, v = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; if (c <= 0 || v.every((x) => x > -.002 && x < 1.002)) return "#" + v.map((x) => { const y = Math.min(1, Math.max(0, x)), g = y <= .0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - .055; return Math.round(g * 255).toString(16).padStart(2, "0"); }).join(""); } };
/** Six colours built around the hues someone asked for by name. */
export function mix6(hues, light, shift = 0) { const [a, b = a + 28] = hues, L = { night: [.15, .33, .56, .4, .12, .92], dusk: [.27, .48, .78, .47, .17, .94], dawn: [.52, .7, .88, .62, .28, .96], day: [.66, .82, .94, .7, .38, .97] }[light], h = [a, a + shift, b + shift, (a + b) / 2, a, b]; const C = [.09, .13, .13, .08, .04, .07]; return L.map((l, i) => hex(l, C[i], h[i])); }

const cos = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] * b[i]; return d; };
/** Every phrase that needs measuring, once. */
export const phrases = () => [...Object.values(IDEAS).flatMap((g) => Object.values(g).flatMap(([p]) => p)), ...Object.values(MOODS).flatMap((m) => m[1])];

const FRONTLESS = { waves: 1, orbs: 1, neon: 1, space: 1, reef: 1 };
/** `near` holds the model's numbers for each phrase. Returns four scenes and how sure the match is. */
export function imagine(text, vector, near, random = Math.random, kinds = []) {
  const t = ` ${text.toLowerCase()} `, score = (list, re) => Math.max(...list.map((p) => cos(vector, near.get(p)) * (p[0] === "~" ? .72 : 1))) + (re?.test(t) ? .5 : 0), rank = (g) => Object.entries(g).map(([k, [p, re]]) => [k, score(p, re)]).sort((a, b) => b[1] - a[1]);
  const places = rank(IDEAS.place), lights = rank(IDEAS.light), weathers = rank(IDEAS.weather), sky = Object.fromEntries(rank(IDEAS.sky)), pick = (lo, hi) => lo + (hi - lo) * random();
  const place0 = places[0][0], saidLight = lights[0][1] >= .5, saidWeather = weathers[0][1] >= .5 || weathers[0][1] > .47;
  let light = saidLight || lights[0][1] > .3 ? lights[0][0] : { space: "night", city: "night", neon: "night", lake: "night", lanterns: "night", reef: "day", hills: "day", orbs: "dusk", waves: "dusk" }[place0] || "dusk"; if (place0 === "space" || place0 === "neon" || place0 === "lanterns") light = "night"; if (weathers[0][0] === "rain" && saidWeather && light === "day") light = "dusk";
  const hues = [...t.matchAll(/[a-z]+/g)].map((m) => NAMED[m[0]]).filter((h) => h !== undefined).slice(0, 2), grey = /\b(black|white|gr[ea]y|monochrome|mono)\b/.test(t) && !hues.length && !/\bsnow/.test(t);
  const moods = Object.entries(MOODS).map(([k, [when, p, c]]) => [k, c, score(p) + (when.split("|").includes(light) ? .3 : 0) + (grey && k === "mono" ? 1 : k === "mono" ? -.12 : 0) + (k === "sky" && light === "day" ? .12 : 0)]).sort((a, b) => b[2] - a[2]);
  const clear = places[0][1] - places[1][1] > .1, unsure = places[0][1] < .4, out = [];
  for (let i = 0; i < 4; i++) {
    const place = unsure ? places[i][0] : i > 1 && !clear ? places[1][0] : place0, night = light === "night", land = !FRONTLESS[place], colours = hues.length ? mix6(hues, light, [0, 14, -14, 24][i]) : moods[grey ? 0 : i][1];
    const body = place === "space" ? (random() < .8 ? "planet" : "moon") : !land ? "none" : night ? (random() < .75 || /moon/.test(t) ? "moon" : "none") : sky.clouds > .62 && random() < .5 ? "none" : "sun", side = random() < .5 ? pick(.14, .3) : pick(.7, .86);
    out.push(cleanWorld({ place, body, colours, weather: land && saidWeather && place !== "space" ? weathers[0][0] : /\b(rain|snow|petals?|sakura|firefl)/.test(t) && saidWeather ? weathers[0][0] : land && i === 2 && !saidWeather && random() < .35 ? (night ? "fireflies" : "mist") : "none", amount: pick(.5, .85),
      stars: night ? pick(.65, 1) : light === "dusk" && sky.stars >= .5 ? .5 : 0, aurora: place !== "space" && land && (sky.aurora >= .5 || (night && place === "lake" && i % 2 === 0 && !hues.length)) ? pick(.8, 1) : 0, clouds: weathers[0][0] === "rain" && saidWeather ? .8 : sky.clouds >= .5 ? .8 : night ? 0 : pick(.2, .6),
      x: place === "ocean" ? pick(.36, .64) : side, y: night || place === "space" ? pick(.76, .86) : light === "day" ? pick(.74, .84) : place === "ocean" ? pick(.38, .44) : pick(.46, .54), size: place === "space" ? pick(.05, .075) : night ? pick(.035, .055) : light === "day" ? .045 : pick(.045, .075), speed: 1, seed: Math.floor(random() * 9000) + 1 }));
  }
  return { near: Object.fromEntries(kinds.map(([k, list]) => [k, Math.max(...list.map((p) => (near.has(p) ? cos(vector, near.get(p)) : 0)))])), worlds: out, unsure, sure: places[0][1], place: place0 };
}
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2); return .2126 * r + .7152 * g + .0722 * b; };
/** The clock's look for a scene: dark figures on a bright sky, light ones otherwise. */
export function lookFor(world, face = "tall") {
  const c = world.colours, behindClock = world.place === "waves" ? lum(c[1]) * .6 + lum(c[2]) * .4 : lum(c[0]) * .5 + lum(c[1]) * .5, dark = behindClock > .42;
  return { backdrop: "photo", face, layout: "line", size: .3, x: .5, y: .285, behind: true, date: true, week: true, battery: true, photo: { x: .5, y: .5, zoom: 1 }, colour: dark ? c[4] : "#ffffff", colour2: dark ? c[4] : c[5], shade: 0, world };
}
