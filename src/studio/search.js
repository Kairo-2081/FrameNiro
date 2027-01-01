// Matching typed words in English, Bangla, and Bangla typed in English letters.
export const split = (t) => t.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
export const SMALL = new Set(split("a i t s how do to the my is can what it in of an and for কি কী কীভাবে কিভাবে আমার না এটা করব করবো চাই ki kivabe kibhabe kemne amar na korbo ta te er chai"));
/** Whether a word typed is this word: short ones in full, longer ones by how they begin, and Bangla ones with any ending (ছবিটা finds ছবি). */
export const same = (typed, w) => (typed.length < 4 && !/\p{M}|[\u0980-\u09ff]/u.test(typed) ? w === typed || w === `${typed}s` : w.startsWith(typed.length > 4 ? typed.replace(/(ing|s)$/, "") : typed) || (/[\u0980-\u09ff]/.test(w) && w.length > 2 && typed.startsWith(w)));
/** The share of the words that matter in `typed` that appear in `text`. */
export function share(typed, text, noise = new Set()) { const w = split(typed).filter((x) => !SMALL.has(x) && !noise.has(x) && x.length > 1), all = split(text); return w.length ? w.filter((x) => all.some((y) => same(x, y))).length / w.length : 0; }
const NOISE = new Set(split("not working work does doesn don dont did didn on when after with at app frameniro hoy hoe kore"));
/** How well typed words fit an answer: what it's called counts more than what it mentions. */
export const fit = (typed, head, body) => Math.max(share(typed, head, NOISE), share(typed, `${head} ${body}`, NOISE) * 0.6);
