// =====================================================================
//  CONFIGURATION DU JEU — c'est le seul fichier à modifier !
// =====================================================================

// 1) Colle ici la config de ton projet Firebase
//    (Console Firebase > ⚙️ Paramètres du projet > Vos applications > Config)
//    Tant que c'est vide, le jeu tourne en "mode démo" dans un seul navigateur.
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  databaseURL: "",   // ex: https://mon-projet-default-rtdb.europe-west1.firebasedatabase.app
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

// 2) Les joueurs (nom, couleur, emoji)
export const JOUEURS = [
  { nom: "JP",     couleur: "#ff6b6b", emoji: "🦁" },
  { nom: "Patoch", couleur: "#ffa94d", emoji: "🦊" },
  { nom: "Meli",   couleur: "#ffd43b", emoji: "🐱" },
  { nom: "Titia",  couleur: "#69db7c", emoji: "🦋" },
  { nom: "Lolo",   couleur: "#4dabf7", emoji: "🐼" },
  { nom: "Dédé",   couleur: "#b197fc", emoji: "🐻" },
  { nom: "Toto",   couleur: "#f783ac", emoji: "🐸" },
];

// 3) Le joueur qui peut piloter la partie depuis son téléphone
export const ADMIN = "Toto";

// 4) Réglages
export const QUESTIONS_PAR_PARTIE = 15;
export const REVELATION_TOUTES_LES = 5; // toutes les 5 questions : on voit qui a voté pour qui

// 5) Les questions : on complète "Qui est le plus susceptible de…"
export const QUESTIONS = [
  "s'endormir avant le dessert",
  "rater son avion",
  "oublier l'anniversaire de quelqu'un",
  "pleurer devant un dessin animé",
  "se perdre même avec un GPS",
  "vider le frigo à 2h du matin",
  "parler à ses plantes",
  "acheter un truc inutile juste parce qu'il est en promo",
  "tricher au Monopoly",
  "être en retard à son propre mariage",
  "devenir célèbre sur TikTok",
  "recycler un cadeau qu'on lui a offert",
  "chanter à tue-tête sous la douche",
  "se lever en premier le lendemain du réveillon",
  "raconter la même anecdote pour la 10e fois",
  "casser quelque chose ce soir",
  "envoyer un message dans le mauvais groupe WhatsApp",
  "faire une sieste n'importe où",
  "gagner au loto et ne le dire à personne",
  "adopter 10 chats",
  "manger le dernier chocolat en douce",
  "rire à sa propre blague avant la fin",
  "partir faire le tour du monde sur un coup de tête",
  "porter un pull de Noël moche avec fierté",
  "prendre son assiette en photo avant de manger",
  "s'énerver contre la télé pendant un match",
  "oublier où sa voiture est garée",
  "faire semblant d'adorer son cadeau",
  "survivre seul sur une île déserte",
  "lancer un débat politique au repas de famille",
  "appeler quelqu'un par le mauvais prénom",
  "finir la soirée en dansant sur la table",
  "avoir 300 onglets ouverts sur son téléphone",
  "se faire avoir par une arnaque par SMS",
  "devenir président de la République",
];
