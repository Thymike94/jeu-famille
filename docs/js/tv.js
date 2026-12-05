import { connect, MODE } from "./db.js";
import { JOUEURS, ADMIN } from "./config.js";
import * as G from "./game.js";
import * as Snd from "./sound.js";

const app = document.getElementById("app");
const controls = document.getElementById("controls");
const { esc, chip } = G;

document.getElementById("mode").innerHTML =
  (MODE === "local" ? `<span class="badge">Mode démo (sans Firebase)</span> ` : "") +
  `<button id="son" class="btn ghost small"></button>`;
const sonBtn = document.getElementById("son");
const majSon = () => {
  sonBtn.textContent = !Snd.isReady() ? "🔈 Cliquer pour activer le son"
    : Snd.isMuted() ? "🔇 Son coupé" : "🔊 Son activé";
  sonBtn.classList.toggle("attention", !Snd.isReady());
};
let sonPretAuClic = false;
sonBtn.addEventListener("pointerdown", () => (sonPretAuClic = Snd.isReady()));
sonBtn.onclick = () => { if (sonPretAuClic) Snd.toggleMute(); else Snd.unlock(); };
Snd.onChange(majSon);
majSon();

const db = await connect();
let state = null;
let lastKey = null;
let mainAction = null;
let autoRevealFor = null;

document.getElementById("reset").onclick = () => {
  if (confirm("Recommencer une nouvelle partie ?")) G.nouvellePartie(db);
};
document.addEventListener("keydown", (e) => {
  if ((e.code === "Space" || e.key === "Enter") && mainAction) { e.preventDefault(); mainAction(); }
});

db.subscribe((s) => {
  if (!s) { G.nouvellePartie(db); return; }
  sonsDeTransition(state, s);
  state = s;
  render();
  autoReveal();
});

// Petits sons quand quelqu'un rejoint, vote, ou quand une question arrive
function sonsDeTransition(prev, s) {
  if (!prev || prev.gameId !== s.gameId) return;
  if (s.phase === "lobby" && G.joined(s).length > G.joined(prev).length) Snd.pop();
  if (s.phase === "question") {
    if (prev.phase !== "question" || prev.qIndex !== s.qIndex) Snd.whoosh();
    else if (Object.keys(G.votesOf(s, s.qIndex)).length > Object.keys(G.votesOf(prev, s.qIndex)).length) Snd.blip();
  }
}

function render() {
  const s = state;
  const key = [s.gameId, s.phase, s.qIndex, s.final?.step].join("|");
  const changed = key !== lastKey;
  lastKey = key;

  if (s.phase === "lobby") renderLobby(s);
  else if (s.phase === "question") renderQuestion(s);
  else if (s.phase === "reveal" && changed) renderReveal(s);
  else if (s.phase === "final" && changed) renderFinal(s);
  renderControls(s);
}

// ------------------------------- Salle d'attente -------------------------------
function renderLobby(s) {
  const url = new URL(".", location.href).href;
  let qr = "";
  if (window.qrcode) {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    qr = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  }
  const nbSugg = Object.keys(s.suggestions || {}).length;
  app.innerHTML = `
    <h1 class="title">Qui est le plus susceptible… ?</h1>
    <div class="lobby">
      <div class="qr-box">
        <div class="qr">${qr}</div>
        <p class="url">${esc(url)}</p>
        <p class="muted">Scanne avec ton téléphone pour jouer</p>
      </div>
      <div class="lobby-right">
        <h2>Joueurs</h2>
        <div class="players-grid">
          ${JOUEURS.map((j) => chip(j.nom, s.players?.[j.nom] ? "on" : "off")).join("")}
        </div>
        <p class="hint">${nbSugg ? `💡 ${nbSugg} question${nbSugg > 1 ? "s" : ""} secrète${nbSugg > 1 ? "s" : ""} proposée${nbSugg > 1 ? "s" : ""} par la famille !` : "💡 Proposez vos propres questions depuis vos téléphones !"}</p>
      </div>
    </div>`;
}

// ------------------------------- Question -------------------------------
function renderQuestion(s) {
  const i = s.qIndex, total = s.questions.length;
  const votes = G.votesOf(s, i);
  const ps = G.joined(s);
  app.innerHTML = `
    <div class="progress">Question ${i + 1} / ${total} ${G.isRevelation(i) ? `<span class="badge rev">🔓 Manche révélation</span>` : ""}</div>
    <h1 class="tv-question">${esc(G.phrase(s.questions[i]))}</h1>
    <p class="muted center">Votez sur vos téléphones !</p>
    <div class="players-grid center">
      ${ps.map((n) => chip(n, votes[n] ? "on voted" : "off")).join("")}
    </div>
    <p class="center big-count">${Object.keys(votes).length} / ${ps.length} ont voté</p>`;
}

function autoReveal() {
  const s = state;
  if (s.phase !== "question") return;
  const ps = G.joined(s);
  const votes = G.votesOf(s, s.qIndex);
  const tag = `${s.gameId}-${s.qIndex}`;
  if (ps.length && ps.every((n) => votes[n]) && autoRevealFor !== tag) {
    autoRevealFor = tag;
    setTimeout(() => {
      if (state.phase === "question" && `${state.gameId}-${state.qIndex}` === tag) G.reveler(db);
    }, 1200);
  }
}

// ------------------------------- Résultats -------------------------------
function renderReveal(s) {
  const i = s.qIndex;
  const c = G.counts(s, i);
  const rev = G.isRevelation(i);
  const entries = Object.entries(c).sort((a, b) => a[1] - b[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  const votants = (cible) => Object.entries(G.votesOf(s, i)).filter(([, t]) => t === cible).map(([v]) => esc(v));

  app.innerHTML = `
    <div class="progress">Question ${i + 1} / ${s.questions.length}</div>
    <h2 class="tv-question small">${esc(G.phrase(s.questions[i]))}</h2>
    ${rev ? `<div class="center"><span class="badge rev">🔓 Manche révélation : on voit qui a voté pour qui !</span></div>` : ""}
    <div class="bars">
      ${entries.map(([n, k]) => {
        const j = G.joueur(n);
        return `<div class="bar-row">
          <div class="bar-name">${chip(n)}</div>
          <div class="bar-track"><div class="bar" style="--c:${j.couleur};--w:${(k / max) * 100}%"><span>${k}</span></div></div>
          ${rev ? `<div class="voters">votes de ${votants(n).join(", ")}</div>` : ""}
        </div>`;
      }).join("")}
    </div>
    <div class="headline" id="headline">${G.headline(s, i)}</div>`;

  const rows = [...app.querySelectorAll(".bar-row")];
  const fin = 700 + rows.length * 900 + 400;
  Snd.drumroll(fin / 1000);
  rows.forEach((r, k) => setTimeout(() => { r.classList.add("show"); Snd.barHit(k); }, 700 + k * 900));
  setTimeout(() => {
    document.getElementById("headline")?.classList.add("show");
    if (entries.length) { confetti(40); Snd.crash(); Snd.fanfare(); }
    else Snd.sadTrombone();
  }, fin);
}

// ------------------------------- Fin de partie -------------------------------
function renderFinal(s) {
  const step = s.final?.step;
  if (step === "trophees") {
    const t = G.trophees(s).sort((a, b) => b.total - a.total);
    app.innerHTML = `
      <h1 class="title">🏆 Les trophées de la soirée</h1>
      <div class="trophies">
        ${t.map((x, k) => `
          <div class="trophy" style="--c:${G.joueur(x.nom).couleur};animation-delay:${k * 0.25}s">
            <div class="t-head">${chip(x.nom)} <span class="t-total">${x.total} voix</span></div>
            <div class="t-title">${esc(x.titre)}</div>
          </div>`).join("")}
      </div>
      <p class="center muted">🎁 Le cadeau se joue à la roue : plus tu as reçu de voix, plus ta part est grande (tout le monde a au moins une chance !)</p>`;
    Snd.fanfare();
  } else if (step === "roue") {
    app.innerHTML = `
      <h1 class="title">🎡 La roue du cadeau</h1>
      <div class="wheel-wrap"><div class="pointer">▼</div><canvas id="wheel" width="1000" height="1000"></canvas></div>`;
    spinWheel(s);
  } else if (step === "gagnant") {
    const w = s.final.winner;
    app.innerHTML = `
      <div class="winner">
        <div class="w-emoji">${G.joueur(w).emoji}</div>
        <h1>${esc(w)}</h1>
        <p>remporte le cadeau ! 🎁</p>
      </div>`;
    confetti(200);
    Snd.victoire();
  }
}

function spinWheel(s) {
  const canvas = document.getElementById("wheel");
  const parts = G.partsRoue(s);
  const somme = parts.reduce((a, p) => a + p.poids, 0);
  let a = 0;
  const slices = parts.map((p) => {
    const sl = { ...p, start: a, end: a + (p.poids / somme) * Math.PI * 2 };
    a = sl.end;
    return sl;
  });
  const win = slices.find((x) => x.nom === s.final.winner) || slices[0];
  const target = win.start + (win.end - win.start) * (s.final.r ?? 0.5);
  const TAU = Math.PI * 2;
  const finalRot = TAU * 7 + ((((-Math.PI / 2 - target) % TAU) + TAU) % TAU);
  const duration = 7000;
  const t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 4);

  // Quelle part est sous la flèche ? On fait "tic" à chaque changement.
  const sousFleche = (rot) => {
    const a = ((((-Math.PI / 2 - rot) % TAU) + TAU) % TAU);
    return slices.findIndex((x) => a >= x.start && a < x.end);
  };
  let derniere = -1;
  Snd.drumroll(duration / 1000 - 0.5);

  const frame = (now) => {
    const t = Math.min(1, (now - t0) / duration);
    const rot = finalRot * ease(t);
    drawWheel(canvas, slices, rot);
    const k = sousFleche(rot);
    if (k !== derniere) { if (derniere !== -1) Snd.tick(); derniere = k; }
    if (t < 1) requestAnimationFrame(frame);
    else setTimeout(() => db.update({ "final/step": "gagnant" }), 1500);
  };
  requestAnimationFrame(frame);
}

function drawWheel(canvas, slices, rot) {
  const ctx = canvas.getContext("2d");
  const R = canvas.width / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const sl of slices) {
    const j = G.joueur(sl.nom);
    ctx.beginPath();
    ctx.moveTo(R, R);
    ctx.arc(R, R, R - 10, sl.start + rot, sl.end + rot);
    ctx.closePath();
    ctx.fillStyle = j.couleur;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#1a1446";
    ctx.stroke();
    ctx.save();
    ctx.translate(R, R);
    ctx.rotate((sl.start + sl.end) / 2 + rot);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#1a1446";
    ctx.font = "bold 46px system-ui, sans-serif";
    ctx.fillText(`${sl.nom} ${j.emoji}`, R - 40, 0);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(R, R, 60, 0, Math.PI * 2);
  ctx.fillStyle = "#1a1446";
  ctx.fill();
  ctx.font = "60px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🎁", R, R + 4);
}

// ------------------------------- Boutons -------------------------------
function renderControls(s) {
  const btns = [];
  mainAction = null;
  if (s.phase === "lobby") {
    const n = G.joined(s).length;
    mainAction = n ? () => G.startGame(db, state) : null;
    btns.push(`<button class="btn" id="main" ${n ? "" : "disabled"}>▶️ Lancer la partie (${n} joueur${n > 1 ? "s" : ""})</button>`);
  } else if (s.phase === "question") {
    mainAction = () => G.reveler(db);
    btns.push(`<button class="btn" id="main">👀 Révéler maintenant</button>`);
  } else if (s.phase === "reveal") {
    const last = s.qIndex + 1 >= s.questions.length;
    mainAction = () => G.suivant(db, state);
    btns.push(`<button class="btn" id="main">${last ? "🏆 Résultats finaux" : "➡️ Question suivante"}</button>`);
    if (!last) btns.push(`<button class="btn ghost" id="end">🏁 Terminer maintenant</button>`);
  } else if (s.phase === "final" && s.final?.step === "trophees") {
    mainAction = () => G.tournerRoue(db, state);
    btns.push(`<button class="btn" id="main">🎡 Tourner la roue du cadeau</button>`);
  } else if (s.phase === "final" && s.final?.step === "gagnant") {
    btns.push(`<button class="btn ghost" id="again">🔁 Rejouer</button>`);
  }
  controls.innerHTML = btns.join("") +
    (btns.length ? `<span class="muted small-hint">(Espace = bouton principal · ${esc(ADMIN)} peut aussi piloter depuis son téléphone)</span>` : "");
  const main = document.getElementById("main");
  if (main && mainAction) main.onclick = mainAction;
  const end = document.getElementById("end");
  if (end) end.onclick = () => G.terminer(db);
  const again = document.getElementById("again");
  if (again) again.onclick = () => G.nouvellePartie(db);
}

// ------------------------------- Confettis -------------------------------
function confetti(n) {
  const colors = JOUEURS.map((j) => j.couleur);
  for (let k = 0; k < n; k++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[k % colors.length];
    c.style.animationDuration = 2.5 + Math.random() * 2.5 + "s";
    c.style.animationDelay = Math.random() * 0.8 + "s";
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 6000);
  }
}
