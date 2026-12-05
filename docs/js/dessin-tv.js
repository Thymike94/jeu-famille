// 🎨 Le téléphone dessiné — écran télé
import { connect } from "./db.js";
import { initTele, salleAttente, boutons, chip, joined, esc, confetti } from "./commun.js";
import * as Snd from "./sound.js";
import * as D from "./dessin.js";

const app = document.getElementById("app");
const db = await connect("dessin");
await initTele("dessin", { onReset: () => D.nouvellePartie(db) });

let s = null;
let cle = null;
let minuteur = null;
let finEtape = 0;
let avancePour = null;

const TITRES = {
  phrase: ["✍️ Écrivez une phrase !", "Une idée drôle ou bizarre, que le suivant devra dessiner."],
  dessin: ["🎨 Dessinez !", "Dessinez la phrase que vous avez reçue. Pas besoin d'être doué 😄"],
  devine: ["🤔 Devinez !", "Écrivez ce que représente le dessin reçu."],
};

db.subscribe((v) => {
  if (!v) { D.nouvellePartie(db); return; }
  const prev = s;
  s = v;
  if (prev && prev.gameId === s.gameId) {
    if (s.phase === "lobby" && joined(s).length > joined(prev).length) Snd.pop();
    if (s.phase === "jeu" && prev.phase === "jeu" && prev.round === s.round && nbRendus(s) > nbRendus(prev)) Snd.blip();
  }
  render();
  arbitre();
});

const nbRendus = (x) => D.attendus(x).filter((a) => D.aRendu(x, a.nom)).length;

// Avance quand tout le monde a rendu, ou quand le temps est écoulé (+ 4 s de marge)
function arbitre() {
  if (s.phase !== "jeu") return;
  const tag = `${s.gameId}-${s.round}`;
  if (avancePour === tag) return;
  const tous = D.attendus(s).every((a) => D.aRendu(s, a.nom));
  if (tous) {
    avancePour = tag;
    setTimeout(() => { if (s.phase === "jeu" && `${s.gameId}-${s.round}` === tag) D.etapeSuivante(db, s); }, 900);
  }
}

function demarrerMinuteur() {
  clearInterval(minuteur);
  const tag = `${s.gameId}-${s.round}`;
  finEtape = Date.now() + D.duree(s.round) * 1000;
  minuteur = setInterval(() => {
    const reste = Math.ceil((finEtape - Date.now()) / 1000);
    const el = document.getElementById("chrono");
    if (el) { el.textContent = Math.max(0, reste); el.classList.toggle("urgent", reste <= 10); }
    if (reste <= 5 && reste > 0) Snd.tick();
    if (reste <= -4) {
      clearInterval(minuteur);
      if (s.phase === "jeu" && `${s.gameId}-${s.round}` === tag && avancePour !== tag) { avancePour = tag; D.etapeSuivante(db, s); }
    }
  }, 1000);
}

function render() {
  const k = [s.gameId, s.phase, s.round, s.album?.c, s.album?.step].join("|");
  const change = k !== cle;
  cle = k;

  if (s.phase === "lobby") {
    clearInterval(minuteur);
    app.innerHTML = salleAttente("🎨 Le téléphone dessiné", s, `
      <div class="regles">
        <p>✍️ Chacun écrit une <b>phrase</b>.</p>
        <p>🎨 Le voisin la reçoit et doit la <b>dessiner</b>.</p>
        <p>🤔 Le suivant ne voit que le dessin et doit <b>deviner</b> la phrase… et ainsi de suite !</p>
        <p>📺 À la fin, on regarde comment chaque histoire a déraillé 😂</p>
      </div>`);
    boutons([{ label: "🎨 Commencer", main: true, disabled: joined(s).length < 3, action: () => D.commencer(db, s) }]);
  } else if (s.phase === "jeu") {
    if (change) { demarrerMinuteur(); Snd.whoosh(); }
    const [titre, sous] = TITRES[D.typeEtape(s.round)];
    app.innerHTML = `
      <div class="progress">Étape ${s.round + 1} / ${D.nbEtapes(s)}</div>
      <h1 class="tv-question">${titre}</h1>
      <p class="center muted big-txt">${sous}</p>
      <div class="chrono" id="chrono">${Math.max(0, Math.ceil((finEtape - Date.now()) / 1000))}</div>
      <div class="players-grid center">${(s.ordre || []).map((n) => chip(n, D.aRendu(s, n) ? "on voted" : "off")).join("")}</div>`;
    boutons([{ label: "⏭️ Étape suivante", action: () => { avancePour = `${s.gameId}-${s.round}`; D.etapeSuivante(db, s); } }]);
  } else if (s.phase === "album") {
    clearInterval(minuteur);
    if (!change) return;
    const { c, step } = s.album;
    const n = D.nbEtapes(s);
    const cartes = [];
    for (let r = 0; r <= step; r++) {
      const it = D.item(s, c, r) || {};
      const nouveau = r === step ? "nouveau" : "";
      if (it.type === "dessin") {
        cartes.push(`<div class="carte ${nouveau}"><div class="c-qui">🎨 ${chip(it.auteur)}</div>
          ${it.val ? `<img src="${it.val}" alt="dessin">` : `<div class="vide">(pas de dessin 😅)</div>`}</div>`);
      } else {
        cartes.push(`<div class="carte texte ${nouveau}"><div class="c-qui">${r === 0 ? "✍️" : "🤔"} ${chip(it.auteur)}</div>
          <div class="bulle">${it.val ? esc(it.val) : "<i>(rien écrit 😅)</i>"}</div></div>`);
      }
    }
    const debut = D.item(s, c, 0);
    app.innerHTML = `
      <div class="progress">Histoire ${c + 1} / ${n}</div>
      <h2 class="tv-question small">L'histoire de ${debut ? chip(debut.auteur) : ""}</h2>
      <div class="album">${cartes.join("")}</div>`;
    if (step === 0) Snd.whoosh(); else Snd.pop();
    if (step === n - 1) setTimeout(() => { Snd.fanfare(); confetti(40); }, 300);
    const dernier = c === n - 1 && step === n - 1;
    boutons([{ label: dernier ? "🏁 Terminer" : step === n - 1 ? "➡️ Histoire suivante" : "👀 Suite", main: true, action: () => D.albumSuivant(db, s) }]);
  } else if (s.phase === "fin") {
    if (!change) return;
    app.innerHTML = `<div class="winner"><div class="w-emoji">🎨</div><h1>Bravo les artistes !</h1><p>On en refait une ?</p></div>`;
    Snd.victoire();
    confetti(150);
    boutons([{ label: "🔁 Nouvelle partie", main: true, action: () => D.nouvellePartie(db) }]);
  }
}
