// Menu de la télé : choix du jeu. Les téléphones suivent automatiquement.
import { JOUEURS } from "./config.js";
import { initTele, blocQR, chip, JEUX, esc, RACINE } from "./commun.js";
import * as Snd from "./sound.js";

const app = document.getElementById("app");
const salon = await initTele("menu");
let connus = 0;

salon.subscribe((s) => {
  const players = s?.players || {};
  const n = Object.keys(players).length;
  if (n > connus && connus) Snd.pop();
  connus = n;
  app.innerHTML = `
    <h1 class="title">🎄 Soirée jeux en famille 🎄</h1>
    <div class="lobby">
      ${blocQR()}
      <div class="lobby-right">
        <div class="players-grid">${JOUEURS.map((j) => chip(j.nom, players[j.nom] ? "on" : "off")).join("")}</div>
        <div class="jeux">
          ${Object.entries(JEUX).map(([id, j]) => `
            <a class="jeu" href="${RACINE}${id}/tv.html">
              <span class="j-emoji">${j.emoji}</span>
              <span><b>${esc(j.titre)}</b><br><span class="muted">${esc(j.desc)}</span></span>
            </a>`).join("")}
        </div>
      </div>
    </div>`;
});
