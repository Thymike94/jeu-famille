// 🦌 Course de rennes — téléphone
import { connect } from "./db.js";
import { telephone, siChange, barreMoi, esc, joueur, ADMIN } from "./commun.js";
import { LONGUEUR, POINTS, lancer } from "./rennes.js";

const db = await connect("rennes");
let compteur = 0;
let manche = null;
let envoiPrevu = null;
let capteur = false;
const ctx = telephone("rennes", db, render);

// ---------------- Détection des secousses ----------------
let last = null, lastT = 0;
window.addEventListener("devicemotion", (e) => {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  if (!capteur) { capteur = true; }
  if (last) {
    const d = Math.abs(a.x - last.x) + Math.abs(a.y - last.y) + Math.abs(a.z - last.z);
    const now = performance.now();
    if (d > 18 && now - lastT > 90) { lastT = now; avancer(); }
  }
  last = { x: a.x, y: a.y, z: a.z };
});

const besoinPermission = () =>
  typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function"
  && sessionStorage.getItem("rennes-perm") !== "ok";

async function demanderPermission() {
  try {
    const r = await DeviceMotionEvent.requestPermission();
    if (r === "granted") sessionStorage.setItem("rennes-perm", "ok");
  } catch { /* rien */ }
  ctx.cle = null;
  ctx.refresh();
}

function avancer() {
  const s = ctx.s;
  if (!s || s.phase !== "course" || !ctx.me || compteur >= LONGUEUR) return;
  compteur++;
  if (navigator.vibrate) navigator.vibrate(15);
  majBarre();
  if (compteur >= LONGUEUR) { envoyer(); ctx.cle = null; ctx.refresh(); return; }
  if (!envoiPrevu) envoiPrevu = setTimeout(envoyer, 120);
}
function envoyer() {
  clearTimeout(envoiPrevu); envoiPrevu = null;
  db.update({ [`pos/${ctx.me}`]: compteur });
}
function majBarre() {
  const b = document.getElementById("barre");
  if (b) b.style.width = (compteur / LONGUEUR) * 100 + "%";
  const n = document.getElementById("restant");
  if (n) n.textContent = Math.max(0, LONGUEUR - compteur);
}

// ---------------- Écrans ----------------
function render(c) {
  const s = c.s, me = c.me;
  if (s.manche !== manche) { manche = s.manche; compteur = s.pos?.[me] || 0; }
  const fini = compteur >= LONGUEUR;
  if (!siChange(c, me, s.gameId, s.phase, s.manche, fini, s.rangs?.[me] || 0, besoinPermission())) return;
  const admin = me === ADMIN;
  const j = joueur(me);
  let h = barreMoi(me);
  const perm = besoinPermission()
    ? `<button class="btn full" id="perm">📳 Activer les secousses</button><p class="muted center small">(nécessaire sur iPhone)</p>` : "";

  if (s.phase === "lobby" || s.phase === "podium") {
    const rang = s.rangs?.[me];
    h += s.phase === "podium" && rang
      ? `<div class="big-emoji">${["🥇", "🥈", "🥉"][rang - 1] || "🦌"}</div>
         <h2 class="p-title">Tu es arrivé·e ${rang === 1 ? "1<sup>er</sup>" : rang + "<sup>e</sup>"} !</h2>
         <p class="center">+${POINTS[rang - 1] || 0} points · total ${s.scores?.[me] || 0} pts</p>`
      : `<div class="big-emoji">🦌</div>
         <h2 class="p-title">Prépare ton renne !</h2>
         <p class="muted center">Quand la course démarre, <b>secoue ton téléphone</b> de toutes tes forces (tiens-le bien 😅), ou tape très vite sur l'écran.</p>`;
    h += perm;
    if (admin) h += `<button class="btn full" id="go">🏁 ${s.phase === "podium" ? "Nouvelle course" : "Lancer la course"}</button>`;
  } else if (s.phase === "compte") {
    h += `<div class="big-emoji">⏱️</div><h2 class="p-title">Prêt·e ? Ça va partir !</h2>${perm}`;
  } else if (s.phase === "course") {
    if (fini) {
      h += `<div class="big-emoji">🎉</div><h2 class="p-title">Arrivé·e !</h2><p class="muted center">Regarde la télé 📺</p>`;
    } else {
      h += `
        <div class="course-tel" id="tap" style="--c:${j.couleur}">
          <div class="ct-titre">SECOUE ! 🦌</div>
          <div class="ct-sous">ou tape très vite ici</div>
          <div class="ct-jauge"><div id="barre" style="width:${(compteur / LONGUEUR) * 100}%"></div></div>
          <div class="ct-sous">encore <b id="restant">${LONGUEUR - compteur}</b></div>
        </div>`;
    }
  }
  c.app.innerHTML = h;
  const tap = document.getElementById("tap");
  if (tap) tap.addEventListener("pointerdown", (e) => { e.preventDefault(); avancer(); });
  const p = document.getElementById("perm");
  if (p) p.onclick = demanderPermission;
  const go = document.getElementById("go");
  if (go) go.onclick = () => lancer(db, c.s);
}
