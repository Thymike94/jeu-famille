// 🕵️ L'imposteur — téléphone
import { connect } from "./db.js";
import { telephone, siChange, barreMoi, joined, joueur, esc, ADMIN } from "./commun.js";
import * as I from "./imposteur.js";

const db = await connect("imposteur");
telephone("imposteur", db, render);

function render(c) {
  const s = c.s, me = c.me;
  const admin = me === ADMIN;
  const monVote = s.votes?.[me] || "";
  if (!siChange(c, me, s.gameId, s.phase, s.manche, monVote, s.devine,
    s.phase === "vote" ? joined(s).join(",") : "")) return;

  let h = barreMoi(me);
  if (s.phase === "lobby") {
    h += `<div class="big-emoji">🕵️</div><h2 class="p-title">L'imposteur</h2>
      <p class="muted center">Attends que les mots soient distribués…</p>
      ${admin ? `<button class="btn full" id="go">🤫 Distribuer les mots</button>` : ""}`;
  } else if (s.phase === "mots" || s.phase === "vote") {
    const dansLaManche = (s.ordre || []).includes(me);
    const mot = me === s.imposteur ? s.motImposteur : s.motCivil;
    h += `<div class="progress">Manche ${s.manche}</div>`;
    h += dansLaManche
      ? `<div class="mot-secret" id="mot">
          <div class="ms-cache">👆 Maintiens appuyé pour voir ton mot secret</div>
          <div class="ms-mot">${esc(mot)}</div>
        </div>
        <p class="muted center small">Cache bien ton écran 🤫</p>`
      : `<p class="center">Tu rejoindras la prochaine manche 😉</p>`;
    if (s.phase === "mots") {
      const rang = (s.ordre || []).indexOf(me);
      if (rang >= 0) h += `<p class="center">Tu parles en <b>${rang + 1}${rang === 0 ? "<sup>er</sup>" : "<sup>e</sup>"}</b>. Dis UN mot en rapport avec ton mot secret.</p>`;
      if (admin) h += `<button class="btn full" id="vote">🗳️ Passer au vote</button>`;
    } else {
      h += `<h2 class="p-question">Qui est l'imposteur ?</h2>
        <div class="vote-grid">${joined(s).filter((n) => n !== me).map((n) => {
          const j = joueur(n);
          return `<button class="vote ${monVote === n ? "picked" : ""}" data-n="${esc(n)}" style="--c:${j.couleur}">
            <span class="v-emoji">${j.emoji}</span>${esc(n)}</button>`;
        }).join("")}</div>
        <p class="muted center small">${monVote ? `✅ Vote enregistré pour <b>${esc(monVote)}</b>` : "Touche un prénom pour voter"}</p>
        ${admin ? `<button class="btn ghost full" id="reveal">👀 Révéler maintenant</button>` : ""}`;
    }
  } else if (s.phase === "resultat") {
    const moiImp = me === s.imposteur;
    h += `<div class="big-emoji">${moiImp ? "😈" : "📺"}</div>
      <h2 class="p-title">${moiImp ? "C'était toi l'imposteur !" : "Regarde la télé !"}</h2>`;
    if (admin) {
      if (I.demasque(s) && s.devine == null) h += `
        <p class="center">${esc(s.imposteur)} a-t-il/elle deviné le mot des autres ?</p>
        <button class="btn full" id="oui">🤯 Oui, trouvé !</button>
        <button class="btn ghost full" id="non">❌ Raté</button>`;
      h += `<button class="btn ${I.demasque(s) && s.devine == null ? "ghost" : ""} full" id="go">🤫 Manche suivante</button>`;
    }
  }
  c.app.innerHTML = h;

  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on("go", () => I.distribuer(db, c.s));
  on("vote", () => I.passerAuVote(db));
  on("reveal", () => I.reveler(db));
  on("oui", () => I.aDevine(db, true));
  on("non", () => I.aDevine(db, false));
  c.app.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => {
    if (navigator.vibrate) navigator.vibrate(30);
    I.voter(db, me, b.dataset.n);
  }));
  const mot = document.getElementById("mot");
  if (mot) {
    const montrer = (v) => (e) => { e.preventDefault(); mot.classList.toggle("visible", v); };
    mot.addEventListener("pointerdown", montrer(true));
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => mot.addEventListener(ev, montrer(false)));
    mot.addEventListener("contextmenu", (e) => e.preventDefault());
  }
}
