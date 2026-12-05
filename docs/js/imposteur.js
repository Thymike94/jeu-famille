// 🕵️ L'imposteur — règles partagées
import { MOTS_IMPOSTEUR } from "./config.js";
import { joined, shuffle } from "./commun.js";

export const nouvellePartie = (db) => db.reset({ gameId: Date.now(), phase: "lobby", manche: 0 });

// Distribue les mots d'une nouvelle manche (et enregistre les points de la précédente)
export function distribuer(db, s) {
  const ps = joined(s);
  if (ps.length < 3) { alert("Il faut au moins 3 joueurs pour l'imposteur !"); return; }
  const deja = s.utilises || [];
  let libres = MOTS_IMPOSTEUR.map((_, i) => i).filter((i) => !deja.includes(i));
  const toutUtilise = !libres.length;
  if (toutUtilise) libres = MOTS_IMPOSTEUR.map((_, i) => i);
  const idx = libres[Math.floor(Math.random() * libres.length)];
  const [a, b] = shuffle(MOTS_IMPOSTEUR[idx]);
  return db.update({
    ...enregistrerPoints(s),
    phase: "mots",
    manche: (s.manche || 0) + 1,
    imposteur: ps[Math.floor(Math.random() * ps.length)],
    motCivil: a,
    motImposteur: b,
    ordre: shuffle(ps),
    votes: null,
    devine: null,
    utilises: toutUtilise ? [idx] : [...deja, idx],
  });
}

export const passerAuVote = (db) => db.update({ phase: "vote" });
export const reveler = (db) => db.update({ phase: "resultat" });
export const aDevine = (db, oui) => db.update({ devine: oui });
export const voter = (db, me, cible) => db.update({ [`votes/${me}`]: cible });

export function compte(s) {
  const c = {};
  for (const t of Object.values(s.votes || {})) c[t] = (c[t] || 0) + 1;
  return c;
}

// L'imposteur est démasqué s'il a reçu strictement le plus de voix (seul en tête)
export function demasque(s) {
  const c = compte(s);
  const max = Math.max(0, ...Object.values(c));
  const tete = Object.keys(c).filter((n) => c[n] === max);
  return max > 0 && tete.length === 1 && tete[0] === s.imposteur;
}

// Points gagnés pendant la manche
export function gains(s) {
  const g = {};
  if (s.phase !== "resultat") return g;
  if (demasque(s)) {
    for (const [v, t] of Object.entries(s.votes || {})) if (t === s.imposteur && v !== s.imposteur) g[v] = 1;
    if (s.devine === true) g[s.imposteur] = 2;
  } else {
    g[s.imposteur] = 3;
  }
  return g;
}

function enregistrerPoints(s) {
  if (s.phase !== "resultat" || s.pointsManche === s.manche) return {};
  const maj = { pointsManche: s.manche };
  for (const [n, p] of Object.entries(gains(s))) maj[`scores/${n}`] = (s.scores?.[n] || 0) + p;
  return maj;
}

// Pour l'écran des scores : scores enregistrés + ceux de la manche en cours
export function scoresAvecManche(s) {
  const sc = { ...(s.scores || {}) };
  if (s.phase === "resultat" && s.pointsManche !== s.manche)
    for (const [n, p] of Object.entries(gains(s))) sc[n] = (sc[n] || 0) + p;
  return sc;
}
