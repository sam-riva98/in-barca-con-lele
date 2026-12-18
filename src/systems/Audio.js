// Audio chiptune generato con WebAudio, senza file: effetti sonori, musica a 3 voci
// (onda quadra, triangolare, rumore) e il motore della barca / della jeep.
//
// Uso:  audio.sfx('catch');  audio.music('lake');  audio.engine(speed01, 'boat');
// Il browser fa partire l'audio solo dopo un tasto o un clic: unlock() viene chiamato
// automaticamente al primo input.

import { MUSIC, JINGLES } from '../config/music.js';
import { load, setMuted } from './Save.js';

const VOL = { master: 0.55, music: 0.32, sfx: 0.7, engine: 0.12 };

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const freq = (name) => {
  const m = /^([A-G][#b]?)(\d)$/.exec(name);
  if (!m) return 0;
  return 440 * 2 ** ((NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12);
};

/** Spartito testuale -> eventi { step, len, f } (vedi config/music.js). */
function parse(str) {
  const toks = str.split(/\s+/).filter((t) => t && t !== '|');
  const out = [];
  toks.forEach((t, i) => {
    if (t === '-' || t === '.') { if (t === '-' && out.length && out[out.length - 1].end === i) { out[out.length - 1].len++; out[out.length - 1].end++; } return; }
    out.push({ step: i, len: 1, end: i + 1, v: t });
  });
  return { events: out, steps: toks.length };
}

class Audio {
  constructor() {
    this.ctx = null;
    this.muted = load().settings.muted;
    this.track = null;
    this.timer = null;
  }

  /** Crea il contesto audio al primo input dell'utente. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : VOL.master;
    this.master.connect(c.destination);
    this.musicBus = c.createGain();
    this.musicBus.gain.value = VOL.music;
    this.musicBus.connect(this.master);
    this.sfxBus = c.createGain();
    this.sfxBus.gain.value = VOL.sfx;
    this.sfxBus.connect(this.master);

    // onda quadra al 25% (il suono "Game Boy")
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (4 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
    this.pulse = c.createPeriodicWave(re, im);

    // rumore bianco riutilizzabile
    this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    if (this.pending) { const p = this.pending; this.pending = null; this.music(p); }
  }

  setMuted(m) {
    this.muted = m;
    setMuted(m);
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : VOL.master, this.ctx.currentTime, 0.05);
  }

  toggleMute() { this.setMuted(!this.muted); return this.muted; }

  // --- mattoncini --------------------------------------------------------------------

  tone(f, dur, { type = 'square', vol = 0.3, slide = 0, delay = 0, attack = 0.005, bus = this.sfxBus } = {}) {
    if (!this.ctx || !f) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    if (type === 'pulse') o.setPeriodicWave(this.pulse); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, { vol = 0.3, filter = 'lowpass', f = 1200, fEnd = 0, delay = 0, bus = this.sfxBus } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    fl.type = filter;
    fl.frequency.setValueAtTime(f, t);
    if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl).connect(g).connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  // --- effetti sonori ----------------------------------------------------------------

  sfx(name, p = 0) {
    if (!this.ctx) return;
    const T = (f, d, o) => this.tone(f, d, o);
    switch (name) {
      case 'select': T(660, 0.05, { type: 'pulse', vol: 0.2 }); break;
      case 'confirm': T(660, 0.06, { type: 'pulse', vol: 0.22 }); T(990, 0.1, { type: 'pulse', vol: 0.22, delay: 0.06 }); break;
      case 'back': T(440, 0.08, { type: 'pulse', vol: 0.2, slide: 0.7 }); break;
      case 'pause': T(880, 0.07, { type: 'pulse', vol: 0.2 }); T(660, 0.07, { type: 'pulse', vol: 0.2, delay: 0.08 }); T(440, 0.12, { type: 'pulse', vol: 0.2, delay: 0.16 }); break;
      case 'rod': T(300, 0.06, { type: 'triangle', vol: 0.3, slide: 1.6 }); this.noise(0.04, { vol: 0.08, filter: 'highpass', f: 3000 }); break;
      case 'charge': T(200 + p * 500, 0.03, { type: 'pulse', vol: 0.06 }); break;
      case 'cast': this.noise(0.35, { vol: 0.25, filter: 'bandpass', f: 600, fEnd: 3500 }); T(500, 0.3, { type: 'triangle', vol: 0.12, slide: 2 }); break;
      case 'plop': T(500, 0.12, { type: 'sine', vol: 0.4, slide: 0.35 }); this.noise(0.15, { vol: 0.15, f: 900 }); break;
      case 'splash': this.noise(0.45, { vol: 0.35, f: 2200, fEnd: 400 }); T(300, 0.15, { type: 'sine', vol: 0.25, slide: 0.4 }); break;
      case 'bite': T(1320, 0.06, { type: 'pulse', vol: 0.3 }); T(1320, 0.08, { type: 'pulse', vol: 0.3, delay: 0.1 }); break;
      case 'hook': T(220, 0.12, { type: 'square', vol: 0.22, slide: 2.5 }); this.noise(0.1, { vol: 0.2, filter: 'highpass', f: 2000 }); break;
      case 'reel': T(1400 + p * 900, 0.018, { type: 'pulse', vol: 0.07 }); break;
      case 'strain': T(110 + p * 60, 0.09, { type: 'sawtooth', vol: 0.06 }); break;
      case 'catch': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.12, { type: 'pulse', vol: 0.25, delay: i * 0.07 })); this.sfx('splash'); break;
      case 'snap': T(1800, 0.05, { type: 'square', vol: 0.25 }); this.noise(0.2, { vol: 0.25, filter: 'highpass', f: 4000 }); T(600, 0.3, { type: 'pulse', vol: 0.15, slide: 0.3, delay: 0.05 }); break;
      case 'escape': T(600, 0.35, { type: 'pulse', vol: 0.2, slide: 0.4 }); this.noise(0.2, { vol: 0.12, f: 1500 }); break;
      case 'warn': T(880, 0.1, { type: 'pulse', vol: 0.22 }); T(660, 0.14, { type: 'pulse', vol: 0.22, delay: 0.12 }); break;
      case 'siren': for (let i = 0; i < 4; i++) T(i % 2 ? 700 : 950, 0.16, { type: 'pulse', vol: 0.2, delay: i * 0.17 }); break;
      case 'ok': [784, 988, 1175].forEach((f, i) => T(f, 0.1, { type: 'pulse', vol: 0.2, delay: i * 0.08 })); break;
      case 'clunk': T(120, 0.12, { type: 'square', vol: 0.3, slide: 0.6 }); this.noise(0.08, { vol: 0.25, f: 800 }); break;
      case 'door': T(180, 0.06, { type: 'square', vol: 0.25 }); T(140, 0.08, { type: 'square', vol: 0.25, delay: 0.09 }); break;
      case 'step': this.noise(0.04, { vol: 0.08, f: 700 }); break;
      case 'tick': T(1200, 0.02, { type: 'pulse', vol: 0.08 }); break;
      default: break;
    }
  }

  // --- motore (barca o jeep): un'unica voce continua -----------------------------------

  /** @param level 0..1 (velocità), kind 'boat' | 'jeep'. level 0 = spento. */
  engine(level, kind = 'boat') {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.eng) {
      const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o2.type = 'square';
      f.type = 'lowpass'; f.frequency.value = 500;
      g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(this.master);
      o.start(); o2.start();
      this.eng = { o, o2, f, g };
    }
    const base = kind === 'jeep' ? 48 : 70;
    const e = this.eng;
    e.o.frequency.setTargetAtTime(base + level * base * 1.4, t, 0.08);
    e.o2.frequency.setTargetAtTime((base + level * base * 1.4) * 0.5, t, 0.08);
    e.f.frequency.setTargetAtTime(300 + level * 700, t, 0.1);
    e.g.gain.setTargetAtTime(level > 0.01 ? VOL.engine * (0.35 + level * 0.65) : 0, t, 0.1);
  }

  // --- musica ------------------------------------------------------------------------

  /** Avvia un brano in loop (o null per il silenzio). Se è già quello in corso non fa nulla. */
  music(name) {
    if (!this.ctx) { this.pending = name; return; }
    if (this.track?.name === name) return;
    this.stopMusic();
    if (!name) return;
    this.track = this.prepare(name, MUSIC[name], true);
  }

  /** Motivo breve suonato una volta (poi silenzio). */
  jingle(name) {
    if (!this.ctx) return;
    this.stopMusic();
    this.track = this.prepare(name, JINGLES[name], false);
  }

  prepare(name, song, loop) {
    const voices = ['lead', 'bass', 'drums'].filter((v) => song[v]).map((v) => ({ v, ...parse(song[v]) }));
    const steps = Math.max(...voices.map((x) => x.steps));
    const stepDur = 60 / song.bpm / 2;
    const bus = this.ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.musicBus);
    const tr = { name, voices, steps, stepDur, loop, bus, next: this.ctx.currentTime + 0.05, step: 0 };
    this.timer = setInterval(() => this.schedule(tr), 25);
    return tr;
  }

  schedule(tr) {
    const c = this.ctx;
    while (tr.next < c.currentTime + 0.12) {
      if (tr.step >= tr.steps) {
        if (!tr.loop) { clearInterval(this.timer); this.timer = null; return; }
        tr.step = 0;
      }
      for (const voice of tr.voices)
        for (const ev of voice.events) {
          if (ev.step !== tr.step) continue;
          const dur = ev.len * tr.stepDur;
          const delay = tr.next - c.currentTime;
          if (voice.v === 'drums') this.drum(ev.v, delay, tr.bus);
          else if (voice.v === 'lead') this.tone(freq(ev.v), dur * 0.95, { type: 'pulse', vol: 0.22, delay, bus: tr.bus, attack: 0.01 });
          else this.tone(freq(ev.v), dur * 0.95, { type: 'triangle', vol: 0.42, delay, bus: tr.bus, attack: 0.01 });
        }
      tr.next += tr.stepDur;
      tr.step++;
    }
  }

  drum(k, delay, bus) {
    if (k === 'k') this.tone(150, 0.14, { type: 'sine', vol: 0.6, slide: 0.3, delay, bus });
    else if (k === 's') this.noise(0.12, { vol: 0.25, filter: 'bandpass', f: 1800, delay, bus });
    else if (k === 'h') this.noise(0.035, { vol: 0.12, filter: 'highpass', f: 7000, delay, bus });
  }

  stopMusic() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.track) {
      const b = this.track.bus;
      b.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      setTimeout(() => b.disconnect(), 600);
      this.track = null;
    }
  }

  /** Abbassa la musica (pausa) o la riporta al volume normale. */
  duck(on) {
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(on ? VOL.music * 0.3 : VOL.music, this.ctx.currentTime, 0.1);
  }
}

export const audio = new Audio();

// Sblocca l'audio al primo input (richiesto dai browser).
for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, () => audio.unlock(), { capture: true });
