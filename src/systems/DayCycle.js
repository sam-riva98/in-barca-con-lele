// Scorrere del tempo dall'alba al tramonto + valori interpolati dai keyframe di palette.js.

import { DAY_KEYS } from '../palette.js';
import { mix } from '../gfx/PixelBuffer.js';

// Campi dei keyframe che sono colori (gli altri sono numeri).
const COLOR_FIELDS = ['skyTop', 'skyBottom', 'lightTop', 'lightBottom', 'glow', 'water', 'cloud'];

export class DayCycle {
  /**
   * @param {object} cfg       BALANCE.day
   * @param {number} timeScale moltiplicatore della velocità (debug: ?timescale=20 nell'URL)
   */
  constructor(cfg, timeScale = 1) {
    this.cfg = cfg;
    this.timeScale = timeScale;
    this.elapsed = 0; // secondi reali trascorsi
    this.ended = false;
  }

  update(deltaMs) {
    if (this.ended) return;
    this.elapsed += (deltaMs / 1000) * this.timeScale;
    if (this.elapsed >= this.cfg.durationSec) {
      this.elapsed = this.cfg.durationSec;
      this.ended = true;
    }
  }

  /** Progresso della giornata, 0 = alba, 1 = tramonto. */
  get t() {
    return this.elapsed / this.cfg.durationSec;
  }

  /** Orologio di gioco "HH:MM", a scatti di clockStepMin minuti. */
  get clockText() {
    const { startHour, endHour, clockStepMin } = this.cfg;
    const totalMin = (startHour + this.t * (endHour - startHour)) * 60;
    const m = Math.floor(totalMin / clockStepMin) * clockStepMin;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  }

  /** Tutti i valori dell'atmosfera al momento attuale. */
  sample() {
    const t = this.t;
    let a = DAY_KEYS[0], b = DAY_KEYS[DAY_KEYS.length - 1];
    for (let i = 1; i < DAY_KEYS.length; i++)
      if (t <= DAY_KEYS[i].t) { a = DAY_KEYS[i - 1]; b = DAY_KEYS[i]; break; }
    const f = b.t === a.t ? 0 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
    const out = { t };
    for (const k of Object.keys(a)) {
      if (k === 't') continue;
      out[k] = COLOR_FIELDS.includes(k) ? mix(a[k], b[k], f) : a[k] + (b[k] - a[k]) * f;
    }
    return out;
  }
}
