// Sons de suspense générés avec Web Audio (aucun fichier à télécharger).
// Les navigateurs bloquent le son tant qu'on n'a pas cliqué sur la page :
// le premier clic ou appui sur une touche l'active.

let ctx = null;
let master = null;
let muted = localStorage.getItem("jeu-famille-muet") === "1";
const listeners = new Set();

function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
    ctx.onstatechange = notify;
  }
  return ctx;
}
const notify = () => listeners.forEach((cb) => cb());

export function unlock() {
  const c = ac();
  if (c.state !== "running") c.resume().then(notify);
}
["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

export const isReady = () => ctx?.state === "running";
export const isMuted = () => muted;
export const onChange = (cb) => listeners.add(cb);
export function toggleMute() {
  muted = !muted;
  localStorage.setItem("jeu-famille-muet", muted ? "1" : "0");
  if (master) master.gain.value = muted ? 0 : 0.8;
  notify();
}

const live = () => ctx && ctx.state === "running" && !muted;

// ------------------------------- Briques -------------------------------
function tone(freq, dur, { type = "sine", vol = 0.3, when = 0, slideTo = null, attack = 0.01 } = {}) {
  if (!live()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

let noiseBuf = null;
function noise(dur, { vol = 0.3, when = 0, filter = "bandpass", freq = 1800, q = 0.8, decay = true } = {}) {
  if (!live()) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

// ------------------------------- Effets -------------------------------

// Petit "pop" quand un joueur rejoint
export function pop() {
  tone(500, 0.12, { type: "triangle", vol: 0.25, slideTo: 1100 });
}

// "Blip" quand quelqu'un vote
export function blip() {
  tone(880, 0.08, { type: "square", vol: 0.08 });
  tone(1320, 0.1, { type: "square", vol: 0.06, when: 0.06 });
}

// Woosh pour une nouvelle question
export function whoosh() {
  noise(0.6, { vol: 0.25, filter: "bandpass", freq: 600, q: 0.6 });
  tone(220, 0.5, { type: "sawtooth", vol: 0.06, slideTo: 880 });
}

// Roulement de tambour qui monte en intensité pendant `duree` secondes
export function drumroll(duree) {
  if (!live()) return;
  const step = 0.055;
  const n = Math.floor(duree / step);
  for (let i = 0; i < n; i++) {
    const p = i / n;
    noise(0.07, { vol: 0.05 + p * 0.3, when: i * step + (i % 2) * 0.008, freq: 1500 + p * 1500, q: 1.2 });
  }
}

// "Tom" à chaque barre qui apparaît, de plus en plus aigu
export function barHit(k) {
  const f = 140 + k * 35;
  tone(f, 0.35, { type: "sine", vol: 0.45, slideTo: f * 0.6 });
  noise(0.08, { vol: 0.15, freq: 3000 });
}

// Cymbale
export function crash() {
  noise(1.8, { vol: 0.35, filter: "highpass", freq: 5000, q: 0.3 });
  noise(0.4, { vol: 0.25, filter: "bandpass", freq: 8000, q: 0.5 });
}

// Petite fanfare "ta-da-da-DAAA"
export function fanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const last = i === notes.length - 1;
    tone(f, last ? 0.9 : 0.16, { type: "triangle", vol: 0.25, when: i * 0.13 });
    tone(f / 2, last ? 0.9 : 0.16, { type: "square", vol: 0.05, when: i * 0.13 });
  });
}

// Trombone triste "wah wah wah waaah"
export function sadTrombone() {
  [392, 370, 349, 330].forEach((f, i) => {
    const last = i === 3;
    tone(f, last ? 1.1 : 0.4, { type: "sawtooth", vol: 0.12, when: i * 0.45, slideTo: last ? f * 0.92 : null });
  });
}

// Clic de la roue
export function tick() {
  tone(1800, 0.03, { type: "square", vol: 0.12 });
}

// Grande fanfare du gagnant
export function victoire() {
  crash();
  const mel = [
    [523.25, 0], [523.25, 0.15], [523.25, 0.3], [659.25, 0.45],
    [783.99, 0.75], [659.25, 1.0], [783.99, 1.15], [1046.5, 1.4],
  ];
  mel.forEach(([f, w], i) => {
    const last = i === mel.length - 1;
    tone(f, last ? 1.6 : 0.2, { type: "triangle", vol: 0.28, when: w });
    tone(f * 1.5, last ? 1.6 : 0.2, { type: "sine", vol: 0.08, when: w });
  });
  [261.63, 329.63, 392].forEach((f) => tone(f, 1.8, { type: "sawtooth", vol: 0.05, when: 1.4, attack: 0.05 }));
  setTimeout(crash, 1400);
}

// ------------------------- Sons supplémentaires -------------------------

// Bip du compte à rebours (aigu = départ)
export function bip(aigu = false) {
  tone(aigu ? 1046.5 : 523.25, aigu ? 0.6 : 0.25, { type: "square", vol: 0.15 });
}

// Grelots de traîneau (un "secouement")
export function grelots() {
  for (let i = 0; i < 3; i++) {
    tone(2600 + Math.random() * 900, 0.12, { type: "triangle", vol: 0.05, when: i * 0.03 });
  }
  noise(0.08, { vol: 0.06, filter: "highpass", freq: 6000 });
}

// "Ding" quand quelqu'un passe la ligne d'arrivée
export function ding(rang = 1) {
  const f = [1318.5, 1174.7, 1046.5, 987.8][Math.min(rang - 1, 3)];
  tone(f, 0.5, { type: "sine", vol: 0.3 });
  tone(f * 2, 0.4, { type: "sine", vol: 0.08 });
}

// Petite mélodie "Vive le vent" (domaine public) pour accompagner la course
export function viveLeVent() {
  const E = 659.25, G = 783.99, C = 523.25, D = 587.33, F = 698.46;
  const notes = [
    [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
    [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
  ];
  const beat = 0.16;
  let t = 0;
  for (const [f, d] of notes) {
    tone(f, d * beat * 0.9, { type: "square", vol: 0.06, when: t });
    tone(f / 2, d * beat * 0.9, { type: "triangle", vol: 0.08, when: t });
    t += d * beat;
  }
  return t; // durée en secondes
}

// Son de "révélation" (montée)
export function montee() {
  tone(200, 1.2, { type: "sawtooth", vol: 0.08, slideTo: 1200 });
  noise(1.2, { vol: 0.12, filter: "bandpass", freq: 1200, q: 0.5 });
}
