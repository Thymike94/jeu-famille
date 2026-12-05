# 🎄 Soirée jeux en famille

4 jeux à jouer sur **la télé + les téléphones** :

| Jeu | Principe |
|---|---|
| 🗳️ **Qui est le plus susceptible… ?** | On vote pour celui ou celle qui ferait ça. Trophées et roue du cadeau à la fin. |
| 🦌 **La course de rennes** | Secoue ton téléphone (ou tape très vite) pour faire gagner ton renne. Points sur plusieurs courses. |
| 🕵️ **L'imposteur** | Tout le monde a le même mot secret… sauf un. Chacun donne un indice, puis on vote. |
| 🎨 **Le téléphone dessiné** | Écris une phrase, le suivant la dessine, le suivant devine le dessin… puis l'album défile sur la télé. |

## Comment on joue
- **La télé** (ou un PC branché dessus) ouvre `https://thymike94.github.io/jeu-famille/tv.html` : c'est le **menu des jeux**.
- **Chacun scanne le QR code** avec son téléphone et touche son prénom. Une seule fois pour toute la soirée : les téléphones **suivent automatiquement** le jeu affiché sur la télé.
- On choisit un jeu dans le menu. Le bouton **🏠 Menu** en haut à gauche de la télé ramène au choix des jeux.
- **Toto** peut piloter chaque partie depuis son téléphone. Sur la télé, la barre **Espace** déclenche le bouton principal.

### 🗳️ Qui est le plus susceptible… ?
- Dans la salle d'attente, chacun peut **proposer des questions secrètes**.
- À chaque question, tout le monde vote en secret. Les résultats s'affichent dès que tout le monde a voté.
- Toutes les 5 questions, c'est la **manche révélation** : on voit qui a voté pour qui 😈
- À la fin, chacun reçoit son **trophée**, puis **la roue du cadeau** tourne : plus tu as reçu de voix, plus ta part est grande (tout le monde a au moins une part).

### 🦌 La course de rennes
- 3, 2, 1… partez ! Chacun **secoue son téléphone** (bien tenu 😅) pour faire avancer son renne. Ça marche aussi en **tapant très vite** sur l'écran.
- Sur iPhone, il faut toucher **« Activer les secousses »** une fois avant la course.
- Points : 1er 5 pts, 2e 3 pts, 3e 2 pts, 4e 1 pt. On enchaîne les courses, le classement général s'affiche à chaque fois.

### 🕵️ L'imposteur (3 joueurs minimum)
- Chacun **maintient le doigt** sur son téléphone pour voir son mot secret. L'imposteur a un mot proche, et ne sait pas qu'il est l'imposteur !
- Dans l'ordre affiché sur la télé, chacun dit **UN mot** en rapport avec son mot (1 ou 2 tours).
- On vote. Si l'imposteur est démasqué, il a une dernière chance : deviner le mot des autres.
- Points : +1 pour ceux qui ont voté contre l'imposteur s'il est démasqué, +2 pour l'imposteur s'il devine le mot, +3 pour l'imposteur s'il n'est pas démasqué.

### 🎨 Le téléphone dessiné (3 joueurs minimum)
- Étape 1 : chacun écrit une phrase (bouton 🎲 pour une idée au hasard).
- Ensuite on alterne : **dessiner** la phrase reçue, puis **deviner** le dessin reçu… Chaque étape a un chrono.
- À la fin, la télé déroule chaque histoire carte par carte 😂

## 🔊 Les sons
Les sons sortent **uniquement de la télé** : roulement de tambour et fanfare pour les résultats, compte à rebours, grelots et « Vive le vent » pendant la course de rennes, tic-tac du chrono, musique de victoire…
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
   - Télé : `https://thymike94.github.io/jeu-famille/tv.html`
   - Les téléphones n'ont qu'à scanner le QR code affiché sur la télé.

Pour modifier quelque chose plus tard (une question par exemple), ouvre `docs/js/config.js` sur GitHub, clique sur le crayon ✏️, puis *Commit changes*. Le site se met à jour en environ une minute.

### (Alternative) Tout sur Firebase
Si tu as `firebase-tools` installé : `firebase login`, `firebase use --add`, puis `firebase deploy` (le fichier `firebase.json` est déjà prêt).

## Personnaliser
Tout se règle dans **`docs/js/config.js`** : les joueurs (noms, couleurs, emojis), qui pilote les parties, les questions de « Qui est le plus susceptible », les paires de mots de l'imposteur, la longueur de la course de rennes, les chronos et les idées du téléphone dessiné.

## Tester sans Firebase
Tant que `config.js` n'est pas rempli, le jeu tourne en **mode démo** dans un seul navigateur :
```bash
cd docs && python3 -m http.server 8000
```
Ouvre ensuite `http://localhost:8000/tv.html` dans un onglet et `http://localhost:8000/?joueur=JP` (puis `?joueur=Meli`…) dans d'autres onglets du même navigateur.

## Remarque sur le dépôt public
La config Firebase dans `config.js` sera visible de tous. C'est normal et prévu par Firebase : ce n'est pas un mot de passe. La base n'accepte que les données des jeux (`rooms/…`), mais quelqu'un qui tomberait sur le dépôt pourrait en théorie perturber une partie. Pour un jeu de famille, le risque est quasi nul.
