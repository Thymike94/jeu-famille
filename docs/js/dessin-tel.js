// 🎨 Le téléphone dessiné — téléphone
import { connect } from "./db.js";
import { telephone, siChange, barreMoi, esc, ADMIN } from "./commun.js";
import { DESSIN_IDEES } from "./config.js";
import * as D from "./dessin.js";

const db = await connect("dessin");
let finLocale = 0;
let chronoTimer = null;
let envoiAuto = null;
let toile = null; // outil de dessin actif
telephone("dessin", db, render);

function render(c) {
  const s = c.s, me = c.me;
  const admin = me === ADMIN;
  const enJeu = s.phase === "jeu";
  const ch = enJeu ? D.maChaine(s, me) : -1;
  const rendu = enJeu && ch >= 0 && !!D.item(s, ch, s.round);
  const etapeCle = `${s.gameId}-${s.round}`;
  if (!siChange(c, me, s.gameId, s.phase, s.round, rendu, s.album?.c, s.album?.step)) return;

  clearInterval(chronoTimer);
  clearTimeout(envoiAuto);
  toile = null;
  let h = barreMoi(me);

  if (s.phase === "lobby") {
    h += `<div class="big-emoji">🎨</div><h2 class="p-title">Le téléphone dessiné</h2>
      <p class="muted center">La partie va commencer…</p>
      ${admin ? `<button class="btn full" id="go">🎨 Commencer</button>` : ""}`;
  } else if (enJeu && ch < 0) {
    h += `<div class="big-emoji">⏳</div><p class="center">La partie a déjà commencé, tu joueras la prochaine 😉</p>`;
  } else if (enJeu && rendu) {
    h += `<div class="big-emoji">✅</div><h2 class="p-title">Envoyé !</h2><p class="muted center">On attend les autres…</p>
      ${admin ? `<button class="btn ghost full" id="skip">⏭️ Étape suivante</button>` : ""}`;
  } else if (enJeu) {
    // Nouveau chrono local à chaque nouvelle étape
    if (c.etape !== etapeCle) { c.etape = etapeCle; finLocale = Date.now() + D.duree(s.round) * 1000; }
    const type = D.typeEtape(s.round);
    const prec = s.round > 0 ? D.item(s, ch, s.round - 1) : null;
    h += `<div class="etape-haut"><span class="progress">Étape ${s.round + 1}/${D.nbEtapes(s)}</span><span class="chrono-tel" id="chrono"></span></div>`;
    if (type === "phrase") {
      h += `<h2 class="p-question">Écris une phrase à faire dessiner ✍️</h2>
        <textarea id="txt" maxlength="90" rows="3" placeholder="ex : Papy fait du ski en maillot de bain"></textarea>
        <button class="btn ghost full" id="idee">🎲 Une idée au hasard</button>
        <button class="btn full" id="envoyer">Envoyer</button>`;
    } else if (type === "dessin") {
      h += `<div class="a-dessiner">Dessine : <b>${prec?.val ? esc(prec.val) : "ce que tu veux ! (la phrase s'est perdue 😅)"}</b></div>
        <canvas id="toile" width="400" height="400"></canvas>
        <div class="outils">
          ${["#1a1446", "#e03131", "#2f9e44", "#1971c2", "#f08c00", "#ffd43b", "#ae3ec9", "#8d5524"].map((col, i) =>
            `<button class="couleur ${i === 0 ? "active" : ""}" data-col="${col}" style="background:${col}"></button>`).join("")}
          <button class="couleur gomme" data-col="#ffffff" title="Gomme">🧽</button>
        </div>
        <div class="outils">
          ${[4, 10, 22].map((t, i) => `<button class="taille ${i === 1 ? "active" : ""}" data-t="${t}"><span style="width:${t}px;height:${t}px"></span></button>`).join("")}
          <button class="btn ghost small" id="annuler">↩️ Annuler</button>
          <button class="btn ghost small" id="effacer">🗑️</button>
        </div>
        <button class="btn full" id="envoyer">Envoyer mon dessin</button>`;
    } else {
      h += `<h2 class="p-question">Qu'est-ce que c'est ? 🤔</h2>
        ${prec?.val ? `<img class="a-deviner" src="${prec.val}" alt="dessin">` : `<div class="vide">(pas de dessin… invente une phrase !)</div>`}
        <input id="txt" maxlength="90" placeholder="Ta réponse…" autocomplete="off" />
        <button class="btn full" id="envoyer">Envoyer</button>`;
    }
  } else if (s.phase === "album" || s.phase === "fin") {
    h += `<div class="big-emoji">📺</div><h2 class="p-title">Regarde la télé !</h2>
      ${admin && s.phase === "album" ? `<button class="btn full" id="suite">👀 Suite</button>` : ""}
      ${admin && s.phase === "fin" ? `<button class="btn ghost full" id="rejouer">🔁 Nouvelle partie</button>` : ""}`;
  }
  c.app.innerHTML = h;

  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on("go", () => D.commencer(db, c.s));
  on("skip", () => D.etapeSuivante(db, c.s));
  on("suite", () => D.albumSuivant(db, c.s));
  on("rejouer", () => D.nouvellePartie(db));
  on("idee", () => { document.getElementById("txt").value = DESSIN_IDEES[Math.floor(Math.random() * DESSIN_IDEES.length)]; });

  if (enJeu && !rendu && ch >= 0) {
    const type = D.typeEtape(s.round);
    if (type === "dessin") toile = outilDessin(document.getElementById("toile"));
    const valeur = () => type === "dessin" ? (toile && toile.nbTraits() ? toile.image() : "")
      : (document.getElementById("txt")?.value || "").trim();
    const envoyer = () => { clearInterval(chronoTimer); clearTimeout(envoiAuto); D.rendre(db, c.s, me, valeur()); };
    on("envoyer", () => {
      if (!valeur() && !confirm(type === "dessin" ? "Ton dessin est vide, envoyer quand même ?" : "Envoyer une réponse vide ?")) return;
      envoyer();
    });
    // Chrono : envoi automatique quand le temps est écoulé
    const maj = () => {
      const reste = Math.max(0, Math.ceil((finLocale - Date.now()) / 1000));
      const el = document.getElementById("chrono");
      if (el) { el.textContent = `⏱️ ${reste}s`; el.classList.toggle("urgent", reste <= 10); }
    };
    maj();
    chronoTimer = setInterval(maj, 500);
    envoiAuto = setTimeout(envoyer, Math.max(0, finLocale - Date.now()));
  }
}

// ---------------------------- Zone de dessin ----------------------------
function outilDessin(canvas) {
  const ctx = canvas.getContext("2d");
  const traits = [];
  let couleur = "#1a1446", taille = 10, actuel = null;

  const fond = () => { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); };
  const tracer = (t) => {
    ctx.strokeStyle = t.c; ctx.fillStyle = t.c; ctx.lineWidth = t.t; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (t.p.length === 1) { ctx.beginPath(); ctx.arc(t.p[0][0], t.p[0][1], t.t / 2, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.beginPath(); ctx.moveTo(...t.p[0]);
    for (const p of t.p.slice(1)) ctx.lineTo(...p);
    ctx.stroke();
  };
  const toutRedessiner = () => { fond(); traits.forEach(tracer); };
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
  };
  fond();

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    actuel = { c: couleur, t: taille, p: [point(e)] };
    traits.push(actuel);
    tracer(actuel);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!actuel) return;
    e.preventDefault();
    actuel.p.push(point(e));
    const n = actuel.p.length;
    ctx.strokeStyle = actuel.c; ctx.lineWidth = actuel.t; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(...actuel.p[n - 2]); ctx.lineTo(...actuel.p[n - 1]); ctx.stroke();
  });
  const fin = () => (actuel = null);
  canvas.addEventListener("pointerup", fin);
  canvas.addEventListener("pointercancel", fin);

  document.querySelectorAll(".couleur").forEach((b) => (b.onclick = () => {
    couleur = b.dataset.col;
    document.querySelectorAll(".couleur").forEach((x) => x.classList.toggle("active", x === b));
  }));
  document.querySelectorAll(".taille").forEach((b) => (b.onclick = () => {
    taille = +b.dataset.t;
    document.querySelectorAll(".taille").forEach((x) => x.classList.toggle("active", x === b));
  }));
  document.getElementById("annuler").onclick = () => { traits.pop(); toutRedessiner(); };
  document.getElementById("effacer").onclick = () => { if (traits.length && confirm("Tout effacer ?")) { traits.length = 0; toutRedessiner(); } };

  return { nbTraits: () => traits.length, image: () => canvas.toDataURL("image/jpeg", 0.7) };
}
