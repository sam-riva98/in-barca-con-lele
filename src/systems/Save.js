// Salvataggio in localStorage: miglior punteggio, partita in corso, impostazioni audio.
// Se localStorage non è disponibile (navigazione privata, file://) il gioco funziona lo stesso.

const KEY = 'inBarcaConLele.v1';

const DEFAULT = {
  best: { score: 0, day: 0 },     // miglior totale partita e giorno raggiunto
  progress: null,                 // { day, campaign } da cui riprendere ("Continua")
  settings: { muted: false },
};

let cache = null;

export function load() {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    cache = { ...DEFAULT, ...raw, best: { ...DEFAULT.best, ...raw?.best }, settings: { ...DEFAULT.settings, ...raw?.settings } };
  } catch {
    cache = structuredClone(DEFAULT);
  }
  return cache;
}

function write() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* niente salvataggio, pazienza */ }
}

/** Aggiorna il record. @returns true se è un nuovo record. */
export function recordScore(score, day) {
  const s = load();
  if (score <= s.best.score) return false;
  s.best = { score, day };
  write();
  return true;
}

export function setProgress(day, campaign) {
  load().progress = day > 1 ? { day, campaign } : null;
  write();
}

export function clearProgress() {
  load().progress = null;
  write();
}

export function setMuted(muted) {
  load().settings.muted = muted;
  write();
}
