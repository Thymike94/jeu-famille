// Page d'accueil des téléphones : on choisit son prénom, puis on suit la télé.
import { connect } from "./db.js";
import { getMe, setMe, ecranChoix, barreMoi, lienJeu, esc, JEUX } from "./commun.js";

const app = document.getElementById("app");
const salon = await connect("salon");
let me = getMe();
let etat = null;
let annonce = null;

salon.subscribe((s) => { etat = s; render(); });

function render() {
  if (!me) return ecranChoix(app, (nom) => { me = nom; render(); });
  if (annonce !== me) { annonce = me; salon.update({ [`players/${me}`]: Date.now() }); }
  const jeu = etat?.jeu;
  if (jeu && jeu !== "menu" && JEUX[jeu]) { location.href = lienJeu(jeu); return; }
  app.innerHTML = `${barreMoi(me)}
    <div class="big-emoji">🎄</div>
    <h1 class="p-title">Salut ${esc(me)} !</h1>
    <p class="muted center">Tu es connecté·e. Ton téléphone passera automatiquement au jeu choisi sur la télé.</p>`;
  document.getElementById("change").onclick = () => { me = null; setMe(null); render(); };
}
