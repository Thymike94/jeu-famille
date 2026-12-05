// Accès aux données : Firebase Realtime Database, ou mode démo local
// (localStorage, plusieurs onglets du même navigateur) si config vide.
import { firebaseConfig } from "./config.js";

const ROOM = "rooms/famille";
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";

export const MODE =
  firebaseConfig && firebaseConfig.apiKey && firebaseConfig.databaseURL ? "firebase" : "local";

export async function connect() {
  return MODE === "firebase" ? connectFirebase() : connectLocal();
}

async function connectFirebase() {
  const { initializeApp } = await import(FB + "firebase-app.js");
  const { getDatabase, ref, onValue, update, set } = await import(FB + "firebase-database.js");
  const db = getDatabase(initializeApp(firebaseConfig));
  const room = ref(db, ROOM);
  return {
    subscribe: (cb) => onValue(room, (snap) => cb(snap.val())),
    update: (changes) => update(room, changes),
    reset: (value) => set(room, value),
  };
}

function connectLocal() {
  const KEY = "jeu-famille-demo";
  const listeners = new Set();
  const read = () => JSON.parse(localStorage.getItem(KEY) || "null");
  const write = (v) => localStorage.setItem(KEY, JSON.stringify(v));
  const emit = () => queueMicrotask(() => { const v = read(); listeners.forEach((cb) => cb(v)); });
  window.addEventListener("storage", (e) => { if (e.key === KEY) emit(); });

  const setPath = (obj, path, value) => {
    const parts = path.split("/");
    let o = obj;
    for (const p of parts.slice(0, -1)) {
      if (typeof o[p] !== "object" || o[p] === null) o[p] = {};
      o = o[p];
    }
    const last = parts[parts.length - 1];
    if (value === null) delete o[last]; else o[last] = value;
  };

  return {
    subscribe(cb) { listeners.add(cb); emit(); return () => listeners.delete(cb); },
    async update(changes) {
      const s = read() || {};
      for (const [p, v] of Object.entries(changes)) setPath(s, p, v);
      write(s); emit();
    },
    async reset(value) { write(value); emit(); },
  };
}
