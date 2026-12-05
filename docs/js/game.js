// Règles du jeu, calculs et actions partagés entre la télé et les téléphones.
import { JOUEURS, QUESTIONS, QUESTIONS_PAR_PARTIE, REVELATION_TOUTES_LES } from "./config.js";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const joueur = (nom) => JOUEURS.find((j) => j.nom === nom) || { nom, couleur: "#ccc", emoji: "🙂" };

export const chip = (nom, extra = "") => {
  const j = joueur(nom);
  return `<span class="chip ${extra}" style="--c:${j.couleur}">${j.emoji} ${esc(j.nom)}</span>`;
};

export function phrase(fin) {
  const t = String(fin || "").trim();
  const voyelle = /^[aeiouyhéèêëàâäîïôöûüœ]/i.test(t);
  return `Qui est le plus susceptible ${voyelle ? "d'" : "de "}${t} ?`;
}

export function nettoyerSuggestion(texte) {
  return String(texte || "")
    .trim()
    .replace(/^qui est (le|la) plus susceptible (de |d')/i, "")
    .replace(/^(de |d')/i, "")
    .replace(/\s*\?+\s*$/, "")
    .slice(0, 120)
    .trim();
}

export function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export const joined = (s) => JOUEURS.map((j) => j.nom).filter((n) => s?.players?.[n]);
export const votesOf = (s, i) => s?.votes?.["q" + i] || {};
export const isRevelation = (i) => (i + 1) % REVELATION_TOUTES_LES === 0;

export function counts(s, i) {
  const c = {};
  for (const t of Object.values(votesOf(s, i))) c[t] = (c[t] || 0) + 1;
  return c;
}

export function totals(s) {
  const t = {};
  for (const votes of Object.values(s?.votes || {}))
    for (const cible of Object.values(votes || {})) t[cible] = (t[cible] || 0) + 1;
  return t;
}

// Pour chaque joueur : la question où il a reçu le plus de voix
export function trophees(s) {
  const qs = s.questions || [];
  return joined(s).map((nom) => {
    let best = -1, bestN = 0;
    qs.forEach((_, i) => {
      const n = counts(s, i)[nom] || 0;
      if (n > bestN) { bestN = n; best = i; }
    });
    const total = totals(s)[nom] || 0;
    const titre = best >= 0 ? `Spécialiste : ${qs[best]}` : "😇 L'ange de la famille : aucune voix !";
    return { nom, total, titre, voix: bestN };
  });
}

// Parts de la roue : 1 chance de base + 1 par voix reçue
export function partsRoue(s) {
  const t = totals(s);
  return joined(s).map((nom) => ({ nom, poids: (t[nom] || 0) + 1 }));
}

export function headline(s, i) {
  const c = counts(s, i);
  const max = Math.max(0, ...Object.values(c));
  if (!max) return "Personne n'a voté 🤔";
  const leaders = Object.keys(c).filter((n) => c[n] === max);
  if (leaders.length === 1) return `${max} voix pour ${esc(leaders[0])} ! ${joueur(leaders[0]).emoji}`;
  const noms = leaders.map(esc);
  return `Égalité ! ${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]} avec ${max} voix`;
}

// ------------------------------- Actions -------------------------------

export const newGameState = () => ({
  gameId: Date.now(),
  phase: "lobby",
  qIndex: 0,
  pool: shuffle(QUESTIONS),
});

export function join(db, nom) {
  return db.update({ [`players/${nom}`]: { at: Date.now() } });
}

export function suggerer(db, nom, texte) {
  const t = nettoyerSuggestion(texte);
  if (!t) return;
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return db.update({ [`suggestions/${id}`]: { texte: t, auteur: nom } });
}

export function startGame(db, s) {
  const sugg = Object.values(s.suggestions || {}).map((x) => x.texte);
  const cible = Math.max(QUESTIONS_PAR_PARTIE, sugg.length);
  const qs = [...sugg];
  for (const q of s.pool || shuffle(QUESTIONS)) {
    if (qs.length >= cible) break;
    if (!qs.includes(q)) qs.push(q);
  }
  return db.update({ questions: shuffle(qs), phase: "question", qIndex: 0, votes: null, final: null });
}

export const voter = (db, s, nom, cible) => db.update({ [`votes/q${s.qIndex}/${nom}`]: cible });

export const reveler = (db) => db.update({ phase: "reveal" });

export function suivant(db, s) {
  if (s.qIndex + 1 < (s.questions || []).length) return db.update({ phase: "question", qIndex: s.qIndex + 1 });
  return db.update({ phase: "final", final: { step: "trophees" } });
}

export const terminer = (db) => db.update({ phase: "final", final: { step: "trophees" } });

export function tournerRoue(db, s) {
  const parts = partsRoue(s);
  const somme = parts.reduce((a, p) => a + p.poids, 0);
  let r = Math.random() * somme, winner = parts[parts.length - 1]?.nom;
  for (const p of parts) { if (r < p.poids) { winner = p.nom; break; } r -= p.poids; }
  return db.update({ final: { step: "roue", winner, r: 0.15 + Math.random() * 0.7, at: Date.now() } });
}

export const nouvellePartie = (db) => db.reset(newGameState());
