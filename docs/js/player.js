import { connect, MODE } from "./db.js";
import { JOUEURS, ADMIN } from "./config.js";
import * as G from "./game.js";

const app = document.getElementById("app");
const { esc, chip } = G;
const STORE = "jeu-famille-moi";
// En mode démo, ?joueur=Toto permet d'ouvrir plusieurs joueurs dans le même navigateur
const forced = new URLSearchParams(location.search).get("joueur");
let me = forced || (MODE === "firebase" ? localStorage.getItem(STORE) : sessionStorage.getItem(STORE));

const db = await connect();
let state = null;
let lastKey = null;

function choisir(nom) {
  me = nom;
  (MODE === "firebase" ? localStorage : sessionStorage).setItem(STORE, nom);
  G.join(db, nom);
  lastKey = null;
  render();
}

db.subscribe((s) => {
  state = s;
  if (s && me && !s.players?.[me]) G.join(db, me);
  render();
});

function render() {
  const s = state;
  if (!s) { app.innerHTML = `<p class="muted center">En attente de l'écran télé… 📺</p>`; return; }
  const myVote = G.votesOf(s, s.qIndex)[me] || "";
  const mySugg = Object.values(s.suggestions || {}).filter((x) => x.auteur === me).length;
  const key = [me, s.gameId, s.phase, s.qIndex, s.final?.step, myVote, mySugg,
    s.phase === "question" ? G.joined(s).join(",") : ""].join("|");
  if (key === lastKey) return;
  lastKey = key;

  if (!me) return renderChoix();
  const isAdmin = me === ADMIN;
  let html = `<div class="me-bar">${chip(me)} <button class="link" id="change">changer</button></div>`;

  if (s.phase === "lobby") {
    html += `
      <h1 class="p-title">Salut ${esc(me)} ! 👋</h1>
      <p class="muted center">La partie va bientôt commencer…</p>
      <div class="card">
        <h3>💡 Propose une question secrète</h3>
        <p class="muted small">Elle sera mélangée aux autres, personne ne saura que c'est toi 🤫</p>
        <form id="sugg">
          <label class="prefix">Qui est le plus susceptible de…</label>
          <input id="sugg-txt" maxlength="120" placeholder="ex : finir la bûche tout seul" autocomplete="off" />
          <button class="btn full">Envoyer</button>
        </form>
        ${mySugg ? `<p class="ok">✅ ${mySugg} question${mySugg > 1 ? "s" : ""} envoyée${mySugg > 1 ? "s" : ""}</p>` : ""}
      </div>
      ${isAdmin ? `<button class="btn full" id="admin-start">▶️ Lancer la partie</button>` : ""}`;
  } else if (s.phase === "question") {
    const ps = G.joined(s);
    html += `
      <div class="progress">Question ${s.qIndex + 1} / ${s.questions.length}</div>
      <h2 class="p-question">${esc(G.phrase(s.questions[s.qIndex]))}</h2>
      <div class="vote-grid">
        ${ps.map((n) => {
          const j = G.joueur(n);
          return `<button class="vote ${myVote === n ? "picked" : ""}" data-n="${esc(n)}" style="--c:${j.couleur}">
            <span class="v-emoji">${j.emoji}</span>${esc(n)}</button>`;
        }).join("")}
      </div>
      <p class="muted center small">${myVote ? `✅ Vote enregistré pour <b>${esc(myVote)}</b> — tu peux changer d'avis` : "Touche un prénom pour voter"}</p>
      ${isAdmin ? `<button class="btn ghost full" id="admin-reveal">👀 Révéler maintenant</button>` : ""}`;
  } else if (s.phase === "reveal") {
    const last = s.qIndex + 1 >= s.questions.length;
    html += `
      <div class="big-emoji">📺</div>
      <h2 class="p-title">Regarde la télé !</h2>
      ${isAdmin ? `<button class="btn full" id="admin-next">${last ? "🏆 Résultats finaux" : "➡️ Question suivante"}</button>` : ""}`;
  } else if (s.phase === "final") {
    const t = G.trophees(s).find((x) => x.nom === me);
    const step = s.final?.step;
    html += `
      ${step === "gagnant"
        ? `<div class="big-emoji">${s.final.winner === me ? "🎉" : "🎁"}</div>
           <h2 class="p-title">${s.final.winner === me ? "C'est toi qui gagnes le cadeau !!" : `${esc(s.final.winner)} gagne le cadeau !`}</h2>`
        : step === "roue"
          ? `<div class="big-emoji spin">🎡</div><h2 class="p-title">La roue tourne…</h2>`
          : `<div class="big-emoji">🏆</div><h2 class="p-title">Fin de la partie !</h2>`}
      ${t ? `<div class="card trophy" style="--c:${G.joueur(me).couleur}">
        <div class="t-head">Ton trophée <span class="t-total">${t.total} voix</span></div>
        <div class="t-title">${esc(t.titre)}</div></div>` : ""}
      ${isAdmin && step === "trophees" ? `<button class="btn full" id="admin-spin">🎡 Tourner la roue</button>` : ""}
      ${isAdmin && step === "gagnant" ? `<button class="btn ghost full" id="admin-again">🔁 Rejouer</button>` : ""}`;
  }
  app.innerHTML = html;
  bind();
}

function renderChoix() {
  app.innerHTML = `
    <h1 class="p-title">Qui es-tu ? 🤔</h1>
    <div class="vote-grid">
      ${JOUEURS.map((j) => `<button class="vote" data-me="${esc(j.nom)}" style="--c:${j.couleur}">
        <span class="v-emoji">${j.emoji}</span>${esc(j.nom)}</button>`).join("")}
    </div>`;
  app.querySelectorAll("[data-me]").forEach((b) => (b.onclick = () => choisir(b.dataset.me)));
}

function bind() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on("change", () => { me = null; lastKey = null; render(); });
  on("admin-start", () => G.startGame(db, state));
  on("admin-reveal", () => G.reveler(db));
  on("admin-next", () => G.suivant(db, state));
  on("admin-spin", () => G.tournerRoue(db, state));
  on("admin-again", () => confirm("Nouvelle partie ?") && G.nouvellePartie(db));
  app.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => {
    if (navigator.vibrate) navigator.vibrate(30);
    G.voter(db, state, me, b.dataset.n);
  }));
  const form = document.getElementById("sugg");
  if (form) form.onsubmit = (e) => {
    e.preventDefault();
    const input = document.getElementById("sugg-txt");
    G.suggerer(db, me, input.value);
    input.value = "";
  };
}
