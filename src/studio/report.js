// Report a problem: the person writes, sees exactly what goes along, and presses Send.
import { WORDS, langSwitch } from "./words.js";
let draft = { text: "", contact: "", setup: true }; // kept if the window is closed before sending
export async function openReport({ niro, lang, setLang, text = "" }) {
  const d = document.getElementById("report"), T = WORDS[lang].report, $ = (s) => d.querySelector(s); if (text && !draft.text) draft.text = text;
  d.lang = lang; d.innerHTML = `<header><h2 id="rh">${T.title}</h2>${langSwitch(lang)}<button id="rx" type="button">${T.close}</button></header><form class="inner" novalidate>
    <label for="rt">${T.what}</label><textarea id="rt" class="in1" rows="5" maxlength="3000" placeholder="${T.hint}"></textarea><label for="rc">${T.contact}</label><input id="rc" class="in1" type="text" maxlength="120" placeholder="${T.contactHint}" autocomplete="off">
    <div class="line"><label for="rs">${T.setup}<small>${T.setupText}</small></label><input type="checkbox" role="switch" class="sw" id="rs"></div><details class="goes"><summary>${T.goes}</summary><ul></ul></details>
    <p class="said" role="status"></p><div class="acts"><button type="button" id="rcopy" hidden>${T.copy}</button><button class="main" id="rsend">${T.send}</button></div></form>`;
  const box = $("#rt"), who = $("#rc"), sw = $("#rs"), said = $(".said"); box.value = draft.text; who.value = draft.contact; sw.checked = draft.setup; const keep = () => (draft = { text: box.value, contact: who.value, setup: sw.checked });
  const show = () => { $(".goes").hidden = !sw.checked; }; box.oninput = who.oninput = () => { keep(); said.textContent = ""; }; sw.onchange = () => { keep(); show(); }; show();
  $("#rx").onclick = () => d.close(); d.onclick = (e) => { if (e.target === d) d.close(); }; $("#rcopy").onclick = async () => { await niro.reportCopy(draft); said.textContent = T.copied; };
  d.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => { setLang(b.dataset.lang); openReport({ niro, lang: b.dataset.lang, setLang }); }));
  $("form").onsubmit = async (e) => {
    e.preventDefault(); keep(); if (!draft.text.trim()) { said.textContent = T.empty; box.focus(); return; } const b = $("#rsend"); b.disabled = true; said.textContent = T.sending; const r = await niro.reportSend(draft);
    if (!r.sent) { b.disabled = false; said.textContent = T[r.problem] || T.service; $("#rcopy").hidden = false; return; }
    draft = { text: "", contact: "", setup: true }; if (d.open && b.isConnected) { $("form").innerHTML = `<div class="thanks"><b>${T.thanks}</b><p>${r.number ? T.number(r.number) : T.read}</p></div>`; $("#rx").focus(); }
  };
  if (!d.open) d.showModal(); box.focus(); const lines = await niro.reportSetup(); if (d.lang === lang && $(".goes ul")) for (const l of lines) $(".goes ul").append(Object.assign(document.createElement("li"), { textContent: l }));
}
