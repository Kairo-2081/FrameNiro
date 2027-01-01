// Troubleshoot: how this laptop is set up, line by line, and an answer to a problem in the person's own words.
import { checks, PROBLEMS, rank } from "../engine/trouble.js"; import { answer, HELP } from "./help.js"; import { HELP_BN } from "./help-bn.js"; import { fit } from "./search.js"; import { WORDS, langSwitch, rich } from "./words.js";

/** Everything that can be answered: the known problems, then Help's own questions. */
export const ANSWERS = [...PROBLEMS, ...HELP.flatMap(([, l], g) => l.map(([ask, say, go, also], n) => ({ id: `help${g}-${n}`, look: [], go: go === "tour" ? null : go, say: [ask], en: [ask, say], bn: HELP_BN[g][1][n].slice(0, 2), also: `${also || ""} ${HELP_BN[g][1][n][2]}` })))];
const ASKABLE = ANSWERS.slice(PROBLEMS.length).map(({ id, say }) => ({ id, say }));
/** @param hear (text, extra) => the model's closeness for each answer, or null */
export async function solve(text, hear) { const bangla = /[\u0980-\u09ff]/.test(text), heard = bangla ? null : await hear(text, ASKABLE).catch(() => null); return rank(ANSWERS, heard, ANSWERS.map((p) => fit(text, [...p.say, p.en[0], p.bn[0], p.also || ""].join(" "), `${p.en[1]} ${p.bn[1]}`))); }

const MARK = { ok: '<path d="m5.5 10.4 3 3 6-6.6"/>', fix: '<path d="M10 5.6v5.2M10 14v.1"/>', choice: '<path d="M6.5 10h7"/>' };
/** @param go places and repairs by name; any left out get no button. A repair that returns "stay" keeps this open and looks again. */
export async function openTrouble({ niro, go, lang, setLang, asked = "" }) {
  const d = document.getElementById("trouble"), T = WORDS[lang].trouble, $ = (s) => d.querySelector(s); let found = [], asking = 0, looking;
  const act = async (name) => { const r = await go[name](); if (r !== "stay") d.close(); else if (d.open) await look(); };
  const look = async () => {
    found = checks(await niro.checkup()); const bad = found.filter((c) => c.state === "fix").length, off = found.filter((c) => c.state === "choice").length;
    $(".verdict").textContent = bad ? T.bad(bad) : off ? T.fine : T.all; const order = { fix: 0, choice: 1, ok: 2 };
    $(".checks").innerHTML = [...found].sort((a, b) => order[a.state] - order[b.state]).map((c) => { const say = T.checks[c.id][c.state], [title, text] = typeof say === "function" ? say(c.n) : say; return `<li class="${c.state}"><svg class="i" viewBox="0 0 20 20" role="img" aria-label="${T.state[c.state]}">${MARK[c.state]}</svg><div><b></b>${text ? `<span>${rich(text)}</span>` : ""}</div>${c.go && go[c.go] ? `<button data-do="${c.go}">${T.act[c.go]}</button>` : ""}</li>`.replace("<b></b>", `<b>${rich(title)}</b>`); }).join(""); wire();
  };
  const wire = () => d.querySelectorAll("[data-do]").forEach((b) => (b.onclick = async () => { b.disabled = true; await act(b.dataset.do); b.disabled = false; }));
  const ask = async (text) => {
    text = text.trim(); const box = $(".replies"); if (!text) { box.innerHTML = ""; return; } const mine = ++asking; box.innerHTML = `<p class="wait">${T.reading}</p>`; const [list] = await Promise.all([solve(text, niro.hear), looking]); if (mine !== asking || !d.open) return;
    const why = (p) => found.filter((c) => p.look?.includes(c.id) && c.state !== "ok" && (c.state === "fix" || p.go === c.go)); // what was just seen on this laptop
    const first = [...list].sort((a, b) => why(b).some((c) => c.state === "fix") - why(a).some((c) => c.state === "fix"));
    box.innerHTML = first.length ? first.map((p, i) => { const [title, text] = p[lang], w = why(p)[0], say = w && T.checks[w.id][w.state], to = w?.go || p.go; return `<details ${i ? "" : "open"}><summary>${rich(title)}</summary><div>${w ? `<p class="seen">${T.seen} ${rich((typeof say === "function" ? say(w.n) : say)[0])}.</p>` : ""}${answer(text)}${to && go[to] ? `<button data-do="${to}">${T.act[to] || WORDS[lang].help.go[to]}</button>` : ""}</div></details>`; }).join("") : `<p class="none">${rich(T.none)}</p>`; wire();
  };
  d.lang = lang; d.innerHTML = `<header><h2 id="th">${T.title}</h2>${langSwitch(lang)}<button id="tx">${T.close}</button></header><div class="inner">
    <form class="asking"><input type="text" class="in1" id="tq" maxlength="200" placeholder="${T.ask}" aria-label="${T.ask}" autocomplete="off"><button class="main">${T.go}</button></form><div class="often">${T.often.map((o) => `<button>${o}</button>`).join("")}</div><div class="replies answers" aria-live="polite"></div>
    <h3>${T.setup}</h3><p class="verdict" role="status"></p><ul class="checks"></ul><div class="stuck"><span>${T.stuck}</span>${go.again ? `<button data-do="again">${T.act.again}</button>` : ""}<button id="tcopy">${T.copy}</button><button id="tr">${WORDS[lang].help.report}</button></div></div>`;
  const q = $("#tq"); q.value = asked; $("form").onsubmit = (e) => { e.preventDefault(); ask(q.value); }; d.querySelectorAll(".often button").forEach((b) => (b.onclick = () => { q.value = b.textContent; ask(q.value); })); $("#tx").onclick = () => d.close(); d.onclick = (e) => { if (e.target === d) d.close(); };
  $("#tcopy").onclick = async (e) => { await niro.copySetup(); e.target.textContent = T.copied; }; $("#tr").onclick = () => niro.report();
  d.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => { setLang(b.dataset.lang); openTrouble({ niro, go, lang: b.dataset.lang, setLang, asked: q.value }); })); if (!d.open) d.showModal(); q.focus(); looking = look(); if (asked) ask(asked); await looking;
}
