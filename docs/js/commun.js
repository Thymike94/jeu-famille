// Outils partagés par tous les jeux : affichage des joueurs, identité du
// téléphone, "salon" (quel jeu est affiché sur la télé), barre du haut de la télé.
import { JOUEURS, ADMIN } from "./config.js";
import { connect, MODE } from "./db.js";
import * as Snd from "./sound.js";

export { MODE, ADMIN, JOUEURS };

// Dossier racine du site (docs/)
export const RACINE = new URL("../", import.meta.url).href;

export const JEUX = {
  susceptible: { titre: "Qui est le plus susceptible… ?", emoji: "🗳️", desc: "On vote pour celui ou celle qui ferait ça… et on rit des résultats." },
  rennes:      { titre: "La course de rennes", emoji: "🦌", desc: "Secoue ton téléphone comme un fou pour faire gagner ton renne !" },
  imposteur:   { titre: "L'imposteur", emoji: "🕵️", desc: "Tout le monde a le même mot… sauf un. Démasquez-le !" },
  dessin:      { titre: "Le téléphone dessiné", emoji: "🎨", desc: "Écris, dessine, devine… et regardez l'histoire déraper." },
};

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const joueur = (nom) => JOUEURS.find((j) => j.nom === nom) || { nom, couleur: "#ccc", emoji: "🙂" };

export const chip = (nom, extra = "") => {
  const j = joueur(nom);
  return `<span class="chip ${extra}" style="--c:${j.couleur}">${j.emoji} ${esc(j.nom)}</span>`;
};

export function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export const joined = (s) => JOUEURS.map((j) => j.nom).filter((n) => s?.players?.[n]);

export function confetti(n) {
  const colors = JOUEURS.map((j) => j.couleur);
  for (let k = 0; k < n; k++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[k % colors.length];
    c.style.animationDuration = 2.5 + Math.random() * 2.5 + "s";
    c.style.animationDelay = Math.random() * 0.8 + "s";
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 6000);
  }
}

export function qrSvg(url) {
  if (!window.qrcode) return "";
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

// ------------------------------ Téléphone ------------------------------
const STORE = "jeu-famille-moi";
const store = () => (MODE === "firebase" ? localStorage : sessionStorage);
const forced = new URLSearchParams(location.search).get("joueur");

export const getMe = () => forced || store().getItem(STORE);
export const setMe = (nom) => (nom ? store().setItem(STORE, nom) : store().removeItem(STORE));

// Garde le paramètre ?joueur=… (mode démo) lors des changements de page
function lien(chemin) {
  const u = new URL(chemin, RACINE);
  if (forced) u.searchParams.set("joueur", forced);
  return u.href;
}
export const lienJeu = (jeu) => lien(jeu + "/");
export const lienAccueil = () => lien("./");

// Sur un téléphone : si la télé change de jeu, on suit automatiquement.
export async function suivreSalon(jeuActuel) {
  const salon = await connect("salon");
  salon.subscribe((s) => {
    const jeu = s?.jeu;
    if (!jeu || jeu === jeuActuel) return;
    location.href = jeu === "menu" ? lienAccueil() : lienJeu(jeu);
  });
  return salon;
}

// En-tête commun des pages téléphone : nom + bouton "changer"
export function barreMoi(me) {
  return `<div class="me-bar">${chip(me)} <button class="link" id="change">changer</button></div>`;
}

export function ecranChoix(app, onChoix) {
  app.innerHTML = `
    <h1 class="p-title">Qui es-tu ? 🤔</h1>
    <div class="vote-grid">
      ${JOUEURS.map((j) => `<button class="vote" data-me="${esc(j.nom)}" style="--c:${j.couleur}">
        <span class="v-emoji">${j.emoji}</span>${esc(j.nom)}</button>`).join("")}
    </div>`;
  app.querySelectorAll("[data-me]").forEach((b) => (b.onclick = () => { setMe(b.dataset.me); onChoix(b.dataset.me); }));
}

// ------------------------------ Télé ------------------------------
// Barre du haut : badge démo, bouton son, menu, nouvelle partie.
// Indique aussi au salon quel jeu est affiché.
export async function initTele(jeu, { onReset } = {}) {
  const salon = await connect("salon");
  salon.update({ jeu, at: Date.now() });

  let bar = document.getElementById("topbar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "topbar";
    document.body.prepend(bar);
  }
  bar.innerHTML = `
    <span id="mode">
      ${jeu !== "menu" ? `<button id="menu" class="btn ghost small">🏠 Menu</button>` : ""}
      <button id="son" class="btn ghost small"></button>
      ${MODE === "local" ? `<span class="badge">Mode démo (sans Firebase)</span>` : ""}
    </span>
    ${onReset ? `<button id="reset" class="btn ghost small">🔁 Nouvelle partie</button>` : ""}`;

  const sonBtn = document.getElementById("son");
  const maj = () => {
    sonBtn.textContent = !Snd.isReady() ? "🔈 Cliquer pour activer le son" : Snd.isMuted() ? "🔇 Son coupé" : "🔊 Son activé";
    sonBtn.classList.toggle("attention", !Snd.isReady());
  };
  let pret = false;
  sonBtn.addEventListener("pointerdown", () => (pret = Snd.isReady()));
  sonBtn.onclick = () => { if (pret) Snd.toggleMute(); else Snd.unlock(); };
  Snd.onChange(maj);
  maj();

  const menu = document.getElementById("menu");
  if (menu) menu.onclick = async () => { await salon.update({ jeu: "menu", at: Date.now() }); location.href = RACINE + "tv.html"; };
  const reset = document.getElementById("reset");
  if (reset) reset.onclick = () => confirm("Recommencer une nouvelle partie ?") && onReset();
  return salon;
}

// Bloc QR code pour les salles d'attente
export function blocQR() {
  const url = RACINE;
  return `<div class="qr-box">
      <div class="qr">${qrSvg(url)}</div>
      <p class="url">${esc(url)}</p>
      <p class="muted">Scanne avec ton téléphone pour jouer</p>
    </div>`;
}

// Boutons du bas de la télé. Le bouton "main" se déclenche aussi avec Espace.
let actionPrincipale = null;
document.addEventListener("keydown", (e) => {
  if (document.body.classList.contains("tv") && (e.code === "Space" || e.key === "Enter") && actionPrincipale
      && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
    e.preventDefault();
    actionPrincipale();
  }
});
export function boutons(liste, aide = true) {
  const el = document.getElementById("controls");
  actionPrincipale = liste.find((b) => b.main && !b.disabled)?.action || null;
  el.innerHTML = liste.map((b, i) =>
    `<button class="btn ${b.main ? "" : "ghost"}" data-i="${i}" ${b.disabled ? "disabled" : ""}>${b.label}</button>`).join("") +
    (liste.length && aide ? `<span class="muted small-hint">(Espace = bouton principal · ${esc(ADMIN)} peut aussi piloter depuis son téléphone)</span>` : "");
  el.querySelectorAll("[data-i]").forEach((btn) => (btn.onclick = () => liste[btn.dataset.i].action()));
}

// Écran "joueurs connectés" + QR pour les salles d'attente des jeux
export function salleAttente(titre, s, extra = "") {
  return `
    <h1 class="title">${titre}</h1>
    <div class="lobby">
      ${blocQR()}
      <div class="lobby-right">
        <h2>Joueurs</h2>
        <div class="players-grid">${JOUEURS.map((j) => chip(j.nom, s?.players?.[j.nom] ? "on" : "off")).join("")}</div>
        ${extra}
      </div>
    </div>`;
}

// Démarre une page téléphone : choix du prénom, inscription dans la salle,
// suivi du salon. `render(ctx)` est appelé à chaque changement.
export function telephone(jeu, db, render) {
  const app = document.getElementById("app");
  suivreSalon(jeu);
  let me = getMe();
  let etat = null;
  const ctx = { app, db, get me() { return me; }, get s() { return etat; }, refresh, cle: null };
  app.addEventListener("click", (e) => {
    if (e.target.id === "change") { me = null; setMe(null); ctx.cle = null; refresh(); }
  });
  function refresh() {
    if (!me) {
      return ecranChoix(app, (n) => { me = n; db.update({ [`players/${n}`]: { at: Date.now() } }); ctx.cle = null; refresh(); });
    }
    if (!etat) { app.innerHTML = `<p class="muted center">En attente de l'écran télé… 📺</p>`; return; }
    render(ctx);
  }
  db.subscribe((v) => {
    etat = v;
    if (v && me && !v.players?.[me]) db.update({ [`players/${me}`]: { at: Date.now() } });
    refresh();
  });
  return ctx;
}

// Ne redessine que si la "clé" a changé (évite d'effacer ce qu'on tape)
export function siChange(ctx, ...parts) {
  const k = parts.join("|");
  if (k === ctx.cle) return false;
  ctx.cle = k;
  return true;
}
