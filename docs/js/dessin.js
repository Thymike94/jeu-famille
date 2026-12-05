// 🎨 Le téléphone dessiné — règles partagées
import { DESSIN_TEMPS } from "./config.js";
import { joined, shuffle } from "./commun.js";

// Étape 0 : phrase · étapes impaires : dessin · étapes paires : devine
export const typeEtape = (r) => (r === 0 ? "phrase" : r % 2 ? "dessin" : "devine");
export const duree = (r) => DESSIN_TEMPS[typeEtape(r)];
export const nbEtapes = (s) => (s.ordre || []).length;

// Le joueur i travaille, à l'étape r, sur la chaîne (i - r)
export const maChaine = (s, me) => {
  const n = nbEtapes(s), i = (s.ordre || []).indexOf(me);
  return i < 0 ? -1 : (((i - s.round) % n) + n) % n;
};
export const item = (s, c, r) => s.chaines?.["c" + c]?.["r" + r];
// Qui doit rendre quoi à l'étape en cours
export const attendus = (s) => (s.ordre || []).map((nom) => ({ nom, c: maChaine(s, nom) }));
export const aRendu = (s, nom) => !!item(s, maChaine(s, nom), s.round);

export const nouvellePartie = (db) => db.reset({ gameId: Date.now(), phase: "lobby" });

export function commencer(db, s) {
  const ps = joined(s);
  if (ps.length < 3) { alert("Il faut au moins 3 joueurs !"); return; }
  return db.update({ phase: "jeu", ordre: shuffle(ps), round: 0, chaines: null, album: null, debut: Date.now() });
}

export function rendre(db, s, me, val) {
  const c = maChaine(s, me);
  if (c < 0) return;
  return db.update({ [`chaines/c${c}/r${s.round}`]: { auteur: me, type: typeEtape(s.round), val: val || "" } });
}

// Passe à l'étape suivante (en complétant ceux qui n'ont rien rendu)
export function etapeSuivante(db, s) {
  const maj = {};
  for (const { nom, c } of attendus(s)) {
    if (!item(s, c, s.round)) maj[`chaines/c${c}/r${s.round}`] = { auteur: nom, type: typeEtape(s.round), val: "" };
  }
  if (s.round + 1 < nbEtapes(s)) Object.assign(maj, { round: s.round + 1, debut: Date.now() });
  else Object.assign(maj, { phase: "album", album: { c: 0, step: 0 } });
  return db.update(maj);
}

export function albumSuivant(db, s) {
  const n = nbEtapes(s);
  const { c, step } = s.album || { c: 0, step: 0 };
  if (step + 1 < n) return db.update({ "album/step": step + 1 });
  if (c + 1 < n) return db.update({ album: { c: c + 1, step: 0 } });
  return db.update({ phase: "fin" });
}
