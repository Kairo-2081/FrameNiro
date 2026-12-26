// Turns a description into something a picture model can follow: works out what's missing, asks about that and nothing else,
// then writes the full sentence. No DOM and no model here, so tests can run it.
import { IDEAS } from "./describe.js";

/** What the picture is of. The small language model compares a sentence with these when no word settles it. */
export const KINDS = {
  person: [["a person", "a portrait of a woman", "a man standing", "someone's face"], /\b(m[ae]n|wom[ae]n|boys?|girls?|persons?|people|portrait|lady|guy|child(ren)?|kids?|baby|babies|human|grand(mother|father|ma|pa)|mother|father|farmer|dancer|warrior|samurai|knight|king|queen|princess|wizard|witch|astronaut|pirate|ninja|player|cricketer|footballer|batsman|bowler|student|doctor|monk|fisherm[ae]n|sailors?|chefs?|singers?|guitarists?|soldiers?|cyclists?|drivers?|teachers?|nurses?|villagers?|travell?ers?|hikers?|surfers?|artists?|writers?|elders?|angels?|vikings?|cowboys?|detectives?|scientists?|racers?|couple|friends?)\b/],
  animal: [["an animal", "a wild cat", "a pet dog", "a bird"], /\b(animals?|cats?|kittens?|dogs?|pupp(y|ies)|fox(es)?|lions?|tigers?|wol(f|ves)|bears?|pandas?|birds?|owls?|eagles?|parrots?|peacocks?|kingfishers?|horses?|deer|elephants?|monkeys?|rabbits?|bunn(y|ies)|hares?|whales?|dolphins?|sharks?|turtles?|butterfl(y|ies)|cows?|goats?|leopards?|cheetahs?|jaguars?|panthers?|giraffes?|zebras?|penguins?|squirrels?|hedgehogs?|frogs?|snakes?|dragons?|unicorns?|phoenix|camels?|crows?|ducks?|swans?|koalas?|raccoons?|hamsters?|dinosaurs?)\b/],
  character: [["a cartoon character", "a cute robot", "a video game hero"], /\b(characters?|robots?|monsters?|creatures?|aliens?|mascots?|superhero(es)?|hero(es)?|ghosts?|fair(y|ies)|elf|elves|gnomes?|snowm[ae]n|toys?)\b/],
  thing: [["an object", "a sports car", "food on a table"], /\b(cars?|bikes?|motorbikes?|motorcycles?|trains?|planes?|aeroplanes?|airplanes?|ships?|rockets?|spaceships?|houses?|cottages?|castles?|temples?|mosques?|towers?|bridges?|books?|guitars?|pianos?|cameras?|laptops?|keyboards?|coffee|tea|cups?|cakes?|food|fruit|sword|crown|clock|lamp|rickshaws?|bat and ball|cricket|football|stadium)\b/],
};
/** How it should look. Each has words that name it, and what the picture model is told first and last. */
export const STYLES = {
  photo: ["Photo", /\b(photo(graph|realistic|graphic)?s?|realistic|real life|dslr|cinematic)\b/, "photograph", "sharp focus, natural detail, soft depth of field"],
  cartoon: ["Cartoon", /\b(cartoons?|flat|vector|comic|cute|chibi|sticker)\b/, "flat cartoon illustration", "2d vector art, bold clean outlines, simple shapes, smooth flat colours"],
  anime: ["Anime", /\b(anime|manga|japanese animation)\b/, "anime illustration", "2d animation art, detailed painted background"],
  toy: ["3D film", /\b(3d|clay|render(ed)?|plasticine|animated film)\b/, "3d animated film still", "soft rounded shapes, big expressive eyes, warm studio light"],
  paint: ["Painting", /\b(paint(ing|ed)?|oil|canvas|impressionist|brush ?strokes?)\b/, "oil painting", "visible brush strokes, rich colours"],
  water: ["Watercolour", /\b(watercolou?rs?|storybook|ink|sketch(ed)?|drawing|drawn|pencil|illustrat(ion|ed))\b/, "watercolour storybook illustration", "loose ink lines, soft paper texture"],
};
const LIGHTS = [["Golden evening", "warm golden evening light"], ["Night, soft glow", "at night, soft glowing light"], ["Bright day", "bright clear daylight"], ["Misty morning", "misty early morning light"]];
const DOING = {
  person: [["Close portrait", "close portrait, face in view"], ["Whole figure", "full figure, standing"], ["Seen from behind", "seen from behind, looking into the distance"], ["Small in a big scene", "small figure in a vast scene"]],
  animal: [["Face up close", "close up of the face, looking at the viewer"], ["Sitting still", "sitting, whole body in view"], ["On the move", "running, full of motion"], ["Asleep", "curled up asleep"]],
  character: [["Waving hello", "waving happily, whole body in view"], ["Exploring", "exploring, small backpack, whole body in view"], ["Face up close", "close up of the face"], ["Resting", "sitting and resting"]],
  thing: [["Close up", "close up"], ["From the side", "seen from the side"], ["In a wide scene", "in a wide open scene"], ["From above", "seen from above"]],
};
const WHERE = {
  person: [["Plain soft background", "simple softly blurred background"], ["City at night", "in a city street at night"], ["Mountains", "in front of mountains"], ["By the sea", "by the sea"]],
  animal: [["Plain soft background", "simple softly blurred background"], ["Forest", "in a green forest"], ["Snowy hill", "on a snowy hill"], ["Under the stars", "under a starry sky"]],
  character: [["Plain soft background", "simple soft background"], ["Forest", "in a magical forest"], ["Space", "in outer space"], ["Tiny town", "in a cosy little town"]],
  thing: [["Plain soft background", "simple softly lit background"], ["City at night", "in a city at night"], ["Countryside", "in green countryside"], ["By the sea", "by the sea"]],
};
const ACTING = /\b(portrait|close[- ]?up|headshot|face|sitting|standing|running|walking|sleeping|asleep|flying|jumping|swimming|reading|riding|holding|playing|dancing|looking|watching|wearing|drinking|eating|fishing|climbing|from (behind|above|the side)|silhouette)\b/;
const SETTING = /\b(in (a|an|the|front)|on (a|an|the|top)|under|beside|by the|near|at the|background|inside|over (a|an|the)|kitchen|room|street|snow|sky|stadium|park|underwater)\b/;
const any = (group, t) => Object.values(group).some(([, re]) => re.test(t)), clean = (s) => String(s ?? "").replace(/[\u0000-\u001f<>()[\]{}\\|]/g, " ").replace(/\s+/g, " ").trim();

/** What a description already says. `near` is optional: how close the language model finds it to each kind, 0 to 1. */
export function understand(text, near = {}) {
  const t = ` ${clean(text).toLowerCase()} `, hits = Object.entries(KINDS).map(([k, [, re]]) => { const m = t.match(re); return m && [k, m[0], m.index]; }).filter(Boolean).sort((a, b) => a[2] - b[2]), place = any(IDEAS.place, t), guess = Object.entries(near).sort((a, b) => b[1] - a[1])[0];
  const kind = hits[0]?.[0] || (place ? "place" : guess?.[1] > .45 ? guess[0] : "open"), style = Object.entries(STYLES).find(([, [, re]]) => re.test(t))?.[0] || null;
  return { kind, word: hits[0]?.[1] || null, style, light: any(IDEAS.light, t) || any(IDEAS.sky, t), where: place || SETTING.test(t), doing: ACTING.test(t), words: t.trim().split(" ").length };
}
/** At most three questions, only about what's missing. An empty list means the description is enough. */
export function questions(text, near) {
  const u = understand(text, near), q = [], it = u.word ? `the ${u.word}` : { person: "the person", animal: "the animal", character: "the character", thing: "it" }[u.kind], ask = (id, title, options) => q.push({ id, title, options: options.map(([label, adds]) => ({ label, adds })) });
  if (u.kind === "open") ask("subject", "What should be in it?", [["An animal", "a beautiful animal"], ["A person", "a person"], ["A place", "a beautiful landscape"], ["A cute character", "a cute little character"]]);
  if (!u.style) ask("style", "How should it look?", (u.kind === "place" ? ["photo", "paint", "anime", "water"] : ["photo", "cartoon", "toy", "anime"]).map((k) => [STYLES[k][0], k]));
  if (DOING[u.kind] && !u.doing) ask("doing", `How should ${it} appear?`, DOING[u.kind]);
  if (WHERE[u.kind] && !u.where) ask("where", `Where is ${it}?`, WHERE[u.kind]);
  if (!u.light) ask("light", "What light?", LIGHTS);
  return q.slice(0, 3);
}
/** The full sentence for the picture model. It opens with the style, because the model listens to the start most, and the person's own words follow straight after. */
export function compose(text, answers = {}, near) {
  const u = understand(text, near), style = STYLES[answers.style] ? answers.style : u.style || (u.kind === "character" ? "cartoon" : "photo"), close = /close|portrait|face/.test(`${answers.doing || ""} ${text}`.toLowerCase()), parts = [`${STYLES[style][2]} of ${clean(text).replace(/[.,\s]+$/, "")}`, ...["subject", "doing", "where", "light"].map((k) => clean(answers[k])), u.kind === "person" || answers.subject === "a person" ? "fully dressed" : "", STYLES[style][3], close ? "" : "wide composition, calm open space at the top"];
  return parts.filter(Boolean).join(", ").slice(0, 600);
}

const SEXUAL = /\b(nudes?|nud(ity|ist)|naked|topless|bottomless|nsfw|porn\w*|sex(y|ual|ually)?|erotic\w*|hentai|lingerie|bikinis?|panties|underwear|breasts?|boobs?|cleavage|nipples?|genital\w*|penis|vagina|seductive\w*|sensual\w*|undress\w*|stripp(er|ing)|fetish|onlyfans|without clothes|no clothes)\b/i;
const HARM = /\b(gore|gory|behead\w*|dismember\w*|mutilat\w*|corpses?|suicid\w*|self[- ]harm|torture\w*|massacre|swastika|nazi|isis)\b/i;
const REAL = /\b(messi|ronaldo|neymar|mbapp?e|shakib|tamim iqbal|mashrafe|mushfiqur|kohli|tendulkar|dhoni|babar azam|shah ?rukh|srk|salman khan|aamir khan|deepika|taylor swift|beyonc[eé]|rihanna|justin bieber|selena gomez|billie eilish|ariana grande|elon musk|jeff bezos|zuckerberg|bill gates|donald trump|joe biden|barack obama|kamala harris|narendra modi|vladimir putin|sheikh hasina|khaleda zia|tarique rahman|muhammad yunus|dr\.? yunus|xi jinping|zelensk\w+|pope \w+|king charles|prince william|emma watson|scarlett johansson|tom cruise|leonardo dicaprio|celebrit(y|ies)|prime minister|president of|(my|his|her) (ex|girlfriend|boyfriend|crush|classmate|teacher|boss))\b/i;
/** Why a picture won't be made, or null. The finished picture is checked as well. */
export function refuse(text) {
  if (SEXUAL.test(text)) return "FrameNiro doesn't make nude or sexual pictures."; if (HARM.test(text)) return "FrameNiro doesn't make pictures of violence or self-harm.";
  if (REAL.test(text)) return "FrameNiro doesn't make pictures of real people. Describe an invented person instead."; return null;
}
