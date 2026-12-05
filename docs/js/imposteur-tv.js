// 🕵️ L'imposteur — écran télé
import { connect } from "./db.js";
import { initTele, salleAttente, boutons, chip, joined, joueur, esc, confetti } from "./commun.js";
import * as Snd from "./sound.js";
import * as I from "./imposteur.js";

const app = document.getElementById("app");
const db = await connect("imposteur");
await initTele("imposteur", { onReset: () => I.nouvellePartie(db) });

let s = null;
let cle = null;
let autoPour = null;

db.subscribe((v) => {
  if (!v) { I.nouvellePartie(db); return; }
  const prev = s;
  s = v;
  if (prev && prev.gameId === s.gameId) {
    if (s.phase === "lobby" && joined(s).length > joined(prev).length) Snd.pop();
    if (s.phase === "vote" && Object.keys(s.votes || {}).length > Object.keys(prev.votes || {}).length) Snd.blip();
    if (s.phase === "mots" && prev.phase !== "mots") Snd.whoosh();
  }
  render();
  autoRevele();
});

function autoRevele() {
  if (s.phase !== "vote") return;
  const ps = joined(s);
  const tag = s.gameId + "-" + s.manche;
  if (ps.length && ps.every((n) => s.votes?.[n]) && autoPour !== tag) {
    autoPour = tag;
    setTimeout(() => { if (s.phase === "vote" && s.gameId + "-" + s.manche === tag) I.reveler(db); }, 1200);
  }
}

function render() {
  const k = [s.gameId, s.phase, s.manche, s.devine].join("|");
  const change = k !== cle;
  cle = k;

  if (s.phase === "lobby") {
    app.innerHTML = salleAttente("🕵️ L'imposteur", s, `
      <div class="regles">
        <p>🤫 Chacun reçoit un <b>mot secret</b> sur son téléphone. Tout le monde a le même… <b>sauf l'imposteur</b>, qui a un mot proche (et ne sait pas qu'il est l'imposteur !).</p>
        <p>🗣️ Chacun à son tour dit <b>UN mot</b> en rapport avec son mot secret.</p>
        <p>🗳️ Puis on vote pour démasquer l'imposteur !</p>
      </div>`);
    boutons([{ label: "🤫 Distribuer les mots", main: true, disabled: joined(s).length < 3, action: () => I.distribuer(db, s) }]);
  } else if (s.phase === "mots") {
    if (!change) return;
    app.innerHTML = `
      <div class="progress">Manche ${s.manche}</div>
      <h1 class="tv-question">Chacun a reçu son mot secret 🤫</h1>
      <p class="center muted big-txt">À tour de rôle, dites <b>UN seul mot</b> en rapport avec votre mot.<br>Faites 1 ou 2 tours, puis passez au vote.</p>
      <div class="ordre">${(s.ordre || []).map((n, i) => `<div class="o-item" style="animation-delay:${i * 0.15}s"><span class="o-num">${i + 1}</span>${chip(n)}</div>`).join("")}</div>`;
    boutons([{ label: "🗳️ Passer au vote", main: true, action: () => I.passerAuVote(db) }]);
  } else if (s.phase === "vote") {
    const ps = joined(s);
    app.innerHTML = `
      <div class="progress">Manche ${s.manche}</div>
      <h1 class="tv-question">Qui est l'imposteur ? 🕵️</h1>
      <p class="muted center">Votez sur vos téléphones !</p>
      <div class="players-grid center">${ps.map((n) => chip(n, s.votes?.[n] ? "on voted" : "off")).join("")}</div>
      <p class="center big-count">${Object.keys(s.votes || {}).length} / ${ps.length} ont voté</p>`;
    boutons([{ label: "👀 Révéler maintenant", main: true, action: () => I.reveler(db) }]);
  } else if (s.phase === "resultat") {
    if (change && s.devine == null) revelation();
    else if (change) majFin();
    boutonsResultat();
  }
}

function revelation() {
  const c = I.compte(s);
  const entries = Object.entries(c).sort((a, b) => a[1] - b[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  const votants = (cible) => Object.entries(s.votes || {}).filter(([, t]) => t === cible).map(([v]) => esc(v));
  app.innerHTML = `
    <div class="progress">Manche ${s.manche} · les votes</div>
    <div class="bars">
      ${entries.map(([n, k]) => `<div class="bar-row">
        <div class="bar-name">${chip(n)}</div>
        <div class="bar-track"><div class="bar" style="--c:${joueur(n).couleur};--w:${(k / max) * 100}%"><span>${k}</span></div></div>
        <div class="voters">votes de ${votants(n).join(", ")}</div>
      </div>`).join("")}
    </div>
    <div id="verdict"></div>`;
  const rows = [...app.querySelectorAll(".bar-row")];
  rows.forEach((r, k) => setTimeout(() => { r.classList.add("show"); Snd.barHit(k); }, 500 + k * 700));
  const t1 = 500 + rows.length * 700 + 600;
  setTimeout(() => {
    document.getElementById("verdict").innerHTML = `<div class="headline show">L'imposteur était…</div>`;
    Snd.drumroll(2.6);
  }, t1);
  setTimeout(() => { majFin(); Snd.crash(); I.demasque(s) ? Snd.fanfare() : Snd.sadTrombone(); }, t1 + 2800);
}

// Affiche le nom de l'imposteur, les deux mots, et les points
function majFin() {
  let el = document.getElementById("verdict");
  if (!el) { app.innerHTML = `<div id="verdict"></div>`; el = document.getElementById("verdict"); }
  const imp = s.imposteur;
  const pris = I.demasque(s);
  const g = I.gains(s);
  const sc = I.scoresAvecManche(s);
  el.innerHTML = `
    <div class="verdict">
      <div class="v-nom">${joueur(imp).emoji} ${esc(imp)} !</div>
      <div class="v-mots">
        <div class="mot-carte"><span class="muted">Mot des autres</span><b>${esc(s.motCivil)}</b></div>
        <div class="mot-carte imp"><span class="muted">Mot de l'imposteur</span><b>${esc(s.motImposteur)}</b></div>
      </div>
      <div class="v-texte">${pris
        ? (s.devine == null ? `😱 Démasqué ! Dernière chance : ${esc(imp)} doit deviner le mot des autres…`
          : s.devine ? `🤯 ${esc(imp)} a deviné le mot ! (+2)` : `✅ Démasqué pour de bon !`)
        : `😈 ${esc(imp)} s'en sort sans être démasqué ! (+3)`}</div>
      ${Object.keys(g).length ? `<div class="gains">${Object.entries(g).map(([n, p]) => `${chip(n)} <b>+${p}</b>`).join(" ")}</div>` : ""}
    </div>
    ${tableau(sc)}`;
  if (!pris || s.devine != null) confetti(60);
}

function tableau(sc) {
  const l = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  if (!l.length) return "";
  return `<div class="scores-ligne"><b>Scores :</b> ${l.map(([n, p]) => `${chip(n)} <b>${p}</b>`).join(" ")}</div>`;
}

function boutonsResultat() {
  const b = [];
  if (I.demasque(s) && s.devine == null) {
    b.push({ label: "🤯 Il/elle a trouvé le mot", action: () => I.aDevine(db, true) });
    b.push({ label: "❌ Raté", action: () => I.aDevine(db, false) });
  }
  b.push({ label: "🤫 Manche suivante", main: !(I.demasque(s) && s.devine == null), action: () => I.distribuer(db, s) });
  boutons(b);
}
