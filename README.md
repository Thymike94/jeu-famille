# 🎉 Qui est le plus susceptible… ? Jeu de famille

## Comment on joue
- **La télé** (ou un PC branché dessus) ouvre `https://TON-PSEUDO.github.io/jeu-famille/tv.html`.
- **Chacun scanne le QR code** avec son téléphone et touche son prénom.
- Dans la salle d'attente, chacun peut **proposer des questions secrètes**.
- À chaque question, tout le monde vote en secret. Les résultats s'affichent dès que les 7 ont voté.
- Toutes les 5 questions, c'est la **manche révélation** : on voit qui a voté pour qui 😈
- À la fin, chacun reçoit son **trophée**, puis **la roue du cadeau** tourne. Plus tu as reçu de voix, plus ta part de la roue est grande (tout le monde a au moins une part).
- **Toto** peut piloter la partie depuis son téléphone. Sur la télé, la barre Espace déclenche le bouton principal.

## 🔊 Les sons
Les sons sortent **uniquement de la télé** : roulement de tambour pendant les résultats, cymbale et fanfare au moment du résultat, « tic tic tic » de la roue, musique de victoire…
⚠️ Les navigateurs bloquent le son tant qu'on n'a pas cliqué sur la page : **clique une fois sur le bouton jaune « 🔈 Cliquer pour activer le son »** en haut à gauche de la télé au début de la partie. Un nouveau clic coupe ou remet le son.

## Mise en ligne avec GitHub Pages (sans rien installer)

GitHub Pages **héberge les pages**. Mais les téléphones et la télé doivent aussi partager les votes en direct : pour ça, on garde **juste la base de données de Firebase**, qui se configure en quelques clics dans le navigateur.

### 1. La base de données (Firebase, dans le navigateur)
👉 **Tuto détaillé pas à pas : voir [`TUTO-FIREBASE.md`](TUTO-FIREBASE.md)**

1. Va sur **console.firebase.google.com**, puis ouvre ton projet (ou crée-en un).
2. Menu **Build > Realtime Database > Créer une base de données**, choisis la région **Europe (belgium)**, puis *Démarrer en mode verrouillé*.
3. Onglet **Règles** : remplace tout par le contenu du fichier `database.rules.json`, puis clique sur **Publier**.
4. **⚙️ Paramètres du projet > Vos applications > icône `</>`** (Web) : donne un nom (pas besoin de Firebase Hosting), puis copie l'objet `firebaseConfig`.
5. Colle ces valeurs dans **`docs/js/config.js`**. Vérifie que `databaseURL` est bien rempli.

### 2. Le site (GitHub)
1. Sur github.com, crée un **nouveau dépôt public** (ex : `jeu-famille`).
2. Clique sur *uploading an existing file* et glisse **tout le contenu** du dossier `jeu-famille`, y compris le dossier `docs`. Valide avec *Commit changes*.
3. Va dans **Settings > Pages**. Dans *Source*, choisis **Deploy from a branch**, puis la branche **main** et le dossier **/docs**. Clique sur **Save**.
4. Attends 1 à 2 minutes. Le jeu est en ligne :
   - Télé : `https://TON-PSEUDO.github.io/jeu-famille/tv.html`
   - Les téléphones n'ont qu'à scanner le QR code affiché sur la télé.

Pour modifier quelque chose plus tard (une question par exemple), ouvre `docs/js/config.js` sur GitHub, clique sur le crayon ✏️, puis *Commit changes*. Le site se met à jour en environ une minute.

### (Alternative) Tout sur Firebase
Si tu as `firebase-tools` installé : `firebase login`, `firebase use --add`, puis `firebase deploy` (le fichier `firebase.json` est déjà prêt).

## Personnaliser
Tout se règle dans **`docs/js/config.js`** : les joueurs (noms, couleurs, emojis), le nombre de questions, la liste des questions et qui pilote la partie.

## Tester sans Firebase
Tant que `config.js` n'est pas rempli, le jeu tourne en **mode démo** dans un seul navigateur :
```bash
cd docs && python3 -m http.server 8000
```
Ouvre ensuite `http://localhost:8000/tv.html` dans un onglet et `http://localhost:8000/?joueur=JP` (puis `?joueur=Meli`…) dans d'autres onglets.

## Remarque sur le dépôt public
La config Firebase dans `config.js` sera visible de tous. C'est normal et prévu par Firebase : ce n'est pas un mot de passe. La base n'accepte que les données du jeu (`rooms/famille`), mais quelqu'un qui tomberait sur le dépôt pourrait en théorie perturber une partie. Pour un jeu de famille, le risque est quasi nul.
