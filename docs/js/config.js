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

// =====================================================================
//  L'IMPOSTEUR : paires de mots proches (un mot pour tout le monde,
//  l'autre pour l'imposteur — le jeu tire au hasard lequel est lequel)
// =====================================================================
export const MOTS_IMPOSTEUR = [
  ["bûche", "galette des rois"],
  ["sapin", "palmier"],
  ["Père Noël", "Saint Nicolas"],
  ["huîtres", "moules"],
  ["ski", "luge"],
  ["chocolat", "caramel"],
  ["guirlande", "collier"],
  ["cheminée", "barbecue"],
  ["renne", "cheval"],
  ["champagne", "cidre"],
  ["foie gras", "pâté"],
  ["neige", "pluie"],
  ["bonnet", "casquette"],
  ["raclette", "fondue"],
  ["papier cadeau", "journal"],
  ["chaussettes", "gants"],
  ["plage", "piscine"],
  ["chat", "lapin"],
  ["pizza", "tarte flambée"],
  ["vélo", "trottinette"],
  ["avion", "fusée"],
  ["dentiste", "coiffeur"],
  ["café", "thé"],
  ["téléphone", "talkie-walkie"],
  ["boulangerie", "pâtisserie"],
  ["marmotte", "hérisson"],
  ["football", "rugby"],
  ["mariage", "anniversaire"],
  ["cinéma", "théâtre"],
  ["château", "cathédrale"],
  ["pyjama", "peignoir"],
  ["crêpe", "gaufre"],
  ["moustache", "barbe"],
  ["hôpital", "pharmacie"],
  ["camping", "hôtel"],
  ["sorcière", "fée"],
  ["violon", "guitare"],
  ["escargot", "grenouille"],
  ["lunettes", "jumelles"],
  ["Tour Eiffel", "Arc de Triomphe"],
];

// =====================================================================
//  LA COURSE DE RENNES
// =====================================================================
export const RENNES_LONGUEUR = 80; // nombre de secousses pour finir une course

// =====================================================================
//  LE TÉLÉPHONE DESSINÉ
// =====================================================================
// Temps (en secondes) pour chaque étape
export const DESSIN_TEMPS = { phrase: 45, dessin: 80, devine: 40 };

// Idées de phrases de départ (bouton 🎲 sur le téléphone)
export const DESSIN_IDEES = [
  "Le Père Noël coincé dans la cheminée",
  "Papy fait du ski en maillot de bain",
  "Un chat qui mange toute la bûche",
  "Un renne qui fait du roller",
  "Mamie qui gagne au loto",
  "Un bonhomme de neige qui bronze à la plage",
  "Le sapin qui prend feu",
  "Un dinosaure qui ouvre ses cadeaux",
  "Tonton qui s'endort dans la purée",
  "Un pingouin qui conduit un camion",
  "La dinde qui s'échappe du four",
  "Un lutin qui fait la grève",
  "Un fantôme qui a peur du noir",
  "Une vache sur une trottinette",
  "Le chien qui a mangé les chaussettes",
  "Une sorcière qui fait ses courses",
  "Un robot qui pleure devant un film",
  "Un escargot qui gagne une course",
  "Le Père Noël en vacances à Tahiti",
  "Une pizza qui fait du parachute",
];
