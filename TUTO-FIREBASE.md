# 🔥 Tuto : brancher le jeu sur Firebase (pas à pas)

Durée : environ 10 minutes. Tout se fait dans le navigateur, sur ordinateur de préférence.
Firebase sert uniquement de **base de données** : c'est elle qui transmet en direct les votes des téléphones à la télé. Le site, lui, est hébergé sur GitHub Pages.
Le plan gratuit de Firebase (« Spark ») suffit largement.

---

## Étape 1 : Ouvrir (ou créer) le projet Firebase

1. Va sur **https://console.firebase.google.com** et connecte-toi avec ton compte Google.
2. **Si tu as déjà un projet** que tu veux utiliser, clique dessus et passe à l'étape 2.
3. **Sinon**, clique sur **« Créer un projet »** (ou « Ajouter un projet ») :
   - Nom du projet : par exemple `jeu-famille`.
   - Google Analytics : **inutile**, tu peux le désactiver.
   - Clique sur **« Créer le projet »**, attends quelques secondes, puis sur **« Continuer »**.

---

## Étape 2 : Créer la base de données « Realtime Database »

⚠️ Il faut bien choisir **Realtime Database** et **pas** « Firestore Database » (c'est une autre base, qui ne marchera pas avec le jeu).

1. Dans le menu de gauche, ouvre **« Créer »** (ou « Build »), puis clique sur **« Realtime Database »**.
2. Clique sur **« Créer une base de données »**.
3. **Emplacement** : choisis **Belgique (europe-west1)**, le plus proche de la France. Clique sur **« Suivant »**.
4. **Règles de sécurité** : choisis **« Démarrer en mode verrouillé »**. On les modifie juste après. Clique sur **« Activer »**.
5. Tu arrives sur l'onglet **« Données »**. En haut, une adresse est affichée, du genre :
   ```
   https://jeu-famille-xxxxx-default-rtdb.europe-west1.firebasedatabase.app/
   ```
   👉 **Note-la quelque part**, c'est ton `databaseURL`.

---

## Étape 3 : Autoriser le jeu à lire et écrire

1. Toujours dans Realtime Database, clique sur l'onglet **« Règles »**.
2. **Efface tout** ce qu'il y a dans l'éditeur et colle exactement ceci :
   ```json
   {
     "rules": {
       "rooms": {
         "$salle": {
           ".read": true,
           ".write": true
         }
       }
     }
   }
   ```
3. Clique sur **« Publier »**.

Ces règles signifient que les jeux peuvent lire et écrire uniquement dans `rooms/…` (une « salle » par jeu), et nulle part ailleurs.
Firebase affichera peut-être un avertissement du type « vos règles sont publiques ». C'est normal pour ce jeu, tu peux l'ignorer.

---

## Étape 4 : Récupérer la configuration de l'app web

1. En haut à gauche, clique sur la **roue dentée ⚙️** à côté de « Vue d'ensemble du projet », puis sur **« Paramètres du projet »**.
2. Dans l'onglet **« Général »**, descends jusqu'à **« Vos applications »**.
3. Clique sur l'icône **`</>`** (Web).
4. Surnom de l'application : `jeu-famille`.
   ❌ **Ne coche pas** « Configurer aussi Firebase Hosting » (on utilise GitHub).
5. Clique sur **« Enregistrer l'application »**.
6. Firebase affiche un bout de code. Ce qui nous intéresse, c'est le bloc `firebaseConfig`, qui ressemble à ceci :
   ```js
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "jeu-famille-xxxxx.firebaseapp.com",
     databaseURL: "https://jeu-famille-xxxxx-default-rtdb.europe-west1.firebasedatabase.app",
     projectId: "jeu-famille-xxxxx",
     storageBucket: "jeu-famille-xxxxx.firebasestorage.app",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123..."
   };
   ```
   👉 Garde cette page ouverte.

💡 **Si la ligne `databaseURL` n'apparaît pas** (ça arrive si l'app a été créée avant la base), ce n'est pas grave : tu l'ajouteras toi-même avec l'adresse notée à l'étape 2.
Tu retrouves ce code à tout moment dans *Paramètres du projet > Général > Vos applications > Configuration du SDK* (option « Config »).

---

## Étape 5 : Coller la config dans le jeu (sur GitHub)

1. Sur GitHub, ouvre ton dépôt `jeu-famille`, puis le fichier **`docs/js/config.js`**.
2. Clique sur le **crayon ✏️** (« Edit this file ») en haut à droite du fichier.
3. Au début du fichier, remplace les guillemets vides par tes valeurs :
   ```js
   export const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "jeu-famille-xxxxx.firebaseapp.com",
     databaseURL: "https://jeu-famille-xxxxx-default-rtdb.europe-west1.firebasedatabase.app",
     projectId: "jeu-famille-xxxxx",
     storageBucket: "jeu-famille-xxxxx.firebasestorage.app",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123...",
   };
   ```
   ⚠️ Garde bien les **guillemets** autour de chaque valeur et la **virgule** en fin de ligne.
4. Clique sur **« Commit changes… »**, puis à nouveau sur **« Commit changes »**.
5. Attends environ **1 minute** que GitHub Pages se mette à jour.

---

## Étape 6 : Vérifier que tout marche ✅

1. Ouvre **`https://thymike94.github.io/jeu-famille/tv.html`** sur l'ordinateur.
   - Le badge **« Mode démo (sans Firebase) »** en haut à gauche doit avoir **disparu**.
   - S'il est toujours là, recharge la page en forçant : **Ctrl + F5** (ou Cmd + Maj + R sur Mac).
2. Scanne le QR code avec ton téléphone et touche ton prénom.
   - Ton prénom doit s'allumer sur l'écran de l'ordinateur 🎉
3. Bonus : dans la console Firebase, onglet **Realtime Database > Données**, tu vois apparaître `rooms` (avec `salon`, `famille`, `rennes`…) qui se met à jour en direct.

---

## 🆘 Si ça ne marche pas

| Problème | Solution |
|---|---|
| Toujours « Mode démo » | La config n'est pas enregistrée ou la page est en cache : vérifie `config.js` sur GitHub, attends 1 à 2 min, puis Ctrl + F5. |
| La télé reste bloquée sur « Connexion… » | Le `databaseURL` est faux ou manquant. Recopie l'adresse affichée en haut de l'onglet « Données » de Realtime Database. |
| Les téléphones n'apparaissent pas sur la télé | Vérifie les **Règles** (étape 3) et que tu as bien cliqué sur **Publier**. |
| Erreur « permission_denied » (F12 > Console) | Même chose : les règles ne sont pas publiées ou ont été mal copiées. |
| Page 404 sur github.io | GitHub Pages n'est pas activé : *Settings > Pages >* branche **main**, dossier **/docs**, puis **Save**. Attends 2 minutes. |
| Pas de son | Clique sur le bouton jaune **« 🔈 Cliquer pour activer le son »** sur la télé. |

---

## 🎄 Le jour J
1. Branche l'ordinateur sur la télé, ouvre `tv.html` (le **menu des jeux**) et mets en **plein écran** (touche F11).
2. Clique sur **« Activer le son »**.
3. Tout le monde scanne le QR code **une seule fois** : les téléphones suivent ensuite automatiquement le jeu affiché sur la télé.
4. Clique sur un jeu dans le menu. Toto peut lancer chaque partie depuis son téléphone (ou en appuyant sur **Espace** sur l'ordinateur). Le bouton **🏠 Menu** en haut à gauche ramène au choix des jeux.
5. Amusez-vous bien ! 🎉
