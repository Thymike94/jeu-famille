// 🦌 Course de rennes — règles partagées
import { RENNES_LONGUEUR } from "./config.js";
export const LONGUEUR = RENNES_LONGUEUR; // réglable dans config.js
export const POINTS = [5, 3, 2, 1];  // points pour le 1er, 2e, 3e, 4e

export const lancer = (db, s) =>
  db.update({ phase: "compte", manche: (s.manche || 0) + 1, pos: null, rangs: null });

export const nouvelleCourse = (db) => db.reset({ gameId: Date.now(), phase: "lobby", manche: 0 });

export const classement = (s) =>
  Object.entries(s.rangs || {}).map(([nom, rang]) => ({ nom, rang })).sort((a, b) => a.rang - b.rang);
