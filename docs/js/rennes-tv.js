// 🦌 Course de rennes — écran télé
import { connect } from "./db.js";
import { initTele, salleAttente, boutons, chip, joined, joueur, esc, confetti } from "./commun.js";
import * as Snd from "./sound.js";
import { LONGUEUR, POINTS, nouvelleCourse, lancer, classement } from "./rennes.js";

const app = document.getElementById("app");
const db = await connect("rennes");
await initTele("rennes", { onReset: () => db.reset({ gameId: Date.now(), phase: "lobby", manche: 0 }) });

let s = null;
let cle = null;
let finTimer = null;
let musique = null;

db.subscribe((v) => {
  if (!v) { db.reset({ gameId: Date.now(), phase: "lobby", manche: 0 }); return; }
  const prev = s;
  s = v;
  if (prev && s.phase === "lobby" && joined(s).length > joined(prev).length) Snd.pop();
  arbitre(prev);
  render();
});

// La télé est l'arbitre : elle lance le départ, note les arrivées et termine la course.
function arbitre(prev) {
  if (s.phase === "compte" && prev?.phase !== "compte") compteARebours();
  if (s.phase !== "course") return;
  const rangs = s.rangs || {};
  const pos = s.pos || {};
  const nouveaux = joined(s).filter((n) => (pos[n] || 0) >= LONGUEUR && !rangs[n]);
  if (nouveaux.length) {
    let r = Object.keys(rangs).length;
    const maj = {};
    for (const n of nouveaux) { r++; maj[`rangs/${n}`] = r; Snd.ding(r); }
    db.update(maj);
    if (!finTimer) finTimer = setTimeout(terminer, 12000); // 12 s après le premier arrivé
  }
  const total = Object.keys(rangs).length + nouveaux.length;
  if (total >= joined(s).length && joined(s).length) setTimeout(terminer, 1200);
  // grelots quand ça avance
  if (prev?.phase === "course") {
    const avant = Object.values(prev.pos || {}).reduce((a, b) => a + b, 0);
    const apres = Object.values(pos).reduce((a, b) => a + b, 0);
    if (apres > avant && Math.random() < 0.5) Snd.grelots();
  }
}

function compteARebours() {
  const id = s.manche;
  [3, 2, 1].forEach((n, k) => setTimeout(() => { Snd.bip(); afficherCompte(n); }, k * 1000));
  setTimeout(() => {
    if (s.phase === "compte" && s.manche === id) {
      Snd.bip(true);
      db.update({ phase: "course" });
      clearTimeout(musique);
      const boucle = () => { if (s.phase === "course") { const d = Snd.viveLeVent(); musique = setTimeout(boucle, d * 1000 + 200); } };
      boucle();
    }
  }, 3000);
}

function afficherCompte(n) {
  const el = document.getElementById("compte");
  if (el) { el.textContent = n; el.classList.remove("pulse-num"); void el.offsetWidth; el.classList.add("pulse-num"); }
}

let enCoursDeFin = false;
function terminer() {
  if (s.phase !== "course" || enCoursDeFin) return;
  enCoursDeFin = true;
  clearTimeout(finTimer); finTimer = null;
  clearTimeout(musique);
  const rangs = s.rangs || {};
  const maj = { phase: "podium" };
  for (const [n, r] of Object.entries(rangs)) maj[`scores/${n}`] = (s.scores?.[n] || 0) + (POINTS[r - 1] || 0);
  db.update(maj).then(() => (enCoursDeFin = false));
}

function render() {
  const k = [s.gameId, s.phase, s.manche].join("|");
  const change = k !== cle;
  cle = k;

  if (s.phase === "lobby") {
    app.innerHTML = salleAttente("🦌 La course de rennes", s, `
      <p class="hint">📱 Secoue ton téléphone le plus vite possible pour faire avancer ton renne !<br>
      <span class="muted">(Pas de capteur ? On peut aussi taper très vite sur l'écran.)</span></p>
      ${tableauScores()}`);
    boutons([{ label: `🏁 Lancer la course (${joined(s).length} rennes)`, main: true, disabled: !joined(s).length, action: () => lancer(db, s) }]);
  } else if (s.phase === "compte") {
    if (change) {
      app.innerHTML = `${piste()}<div class="compte-overlay"><div id="compte" class="compte-num">3</div></div>`;
    }
    boutons([]);
  } else if (s.phase === "course") {
    if (change || !document.querySelector(".piste")) app.innerHTML = piste();
    majPiste();
    boutons([{ label: "⏹️ Arrêter la course", action: terminer }]);
  } else if (s.phase === "podium" && change) {
    const c = classement(s);
    const top = c.slice(0, 3);
    const marches = [top[1], top[0], top[2]];
    app.innerHTML = `
      <h1 class="title">🏆 Manche ${s.manche}</h1>
      <div class="podium">
        ${marches.map((x, i) => x ? `
          <div class="marche m${[2, 1, 3][i]}">
            <div class="m-emoji">🦌</div>${chip(x.nom)}
            <div class="m-bloc" style="--c:${joueur(x.nom).couleur}">${[2, 1, 3][i]}</div>
          </div>` : `<div></div>`).join("")}
      </div>
      ${tableauScores()}`;
    Snd.victoire();
    confetti(150);
    boutons([
      { label: "🏁 Nouvelle course", main: true, action: () => lancer(db, s) },
      { label: "🔁 Remettre les scores à zéro", action: () => confirm("Remettre tous les scores à zéro ?") && nouvelleCourse(db) },
    ]);
  }
}

function piste() {
  return `
    <div class="piste">
      ${joined(s).map((n) => {
        const j = joueur(n);
        return `<div class="couloir" style="--c:${j.couleur}">
          <div class="c-nom">${chip(n)}</div>
          <div class="c-track"><div class="renne" data-n="${esc(n)}"><span class="r-emoji">🦌</span><span class="r-rang"></span></div></div>
          <div class="arrivee">🏁</div>
        </div>`;
      }).join("")}
    </div>`;
}

function majPiste() {
  const pos = s.pos || {};
  const rangs = s.rangs || {};
  document.querySelectorAll(".renne").forEach((el) => {
    const n = el.dataset.n;
    const p = Math.min(1, (pos[n] || 0) / LONGUEUR);
    el.style.left = `calc(${p * 100}% - ${p * 70}px)`;
    el.querySelector(".r-rang").textContent = rangs[n] ? ["🥇", "🥈", "🥉"][rangs[n] - 1] || `${rangs[n]}e` : "";
  });
}

function tableauScores() {
  const sc = s.scores || {};
  if (!Object.keys(sc).length) return "";
  const liste = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  return `<div class="scores"><h3>Classement général</h3>
    ${liste.map(([n, p], i) => `<div class="score-ligne"><span>${i + 1}.</span>${chip(n)}<b>${p} pt${p > 1 ? "s" : ""}</b></div>`).join("")}
    <p class="muted small">Points par course : 1<sup>er</sup> ${POINTS[0]} · 2<sup>e</sup> ${POINTS[1]} · 3<sup>e</sup> ${POINTS[2]} · 4<sup>e</sup> ${POINTS[3]}</p></div>`;
}
