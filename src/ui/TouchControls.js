// Comandi touch per smartphone e tablet: croce direzionale a sinistra, pulsanti a destra,
// pausa in alto. Sono elementi HTML sopra il canvas e "premono" i tasti veri: inviano
// eventi finti al gestore tastiera di Phaser, quindi barca, jeep e pesca funzionano
// senza sapere se il giocatore usa tastiera o dita.
// Si vedono solo sui dispositivi touch (o con ?touch nell'indirizzo) e solo durante il
// gioco: menu, pausa e riepilogo si usano già toccando lo schermo.

const KEY = {
  LEFT: [37, 'ArrowLeft'], UP: [38, 'ArrowUp'], RIGHT: [39, 'ArrowRight'], DOWN: [40, 'ArrowDown'],
  SPACE: [32, ' '], S: [83, 's'], Z: [90, 'z'], P: [80, 'p'],
};

export function isTouchDevice() {
  const q = new URLSearchParams(location.search);
  if (q.has('touch')) return q.get('touch') !== '0';
  return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !window.matchMedia('(hover: hover)').matches;
}

export class TouchControls {
  constructor(game) {
    this.game = game;
    this.down = new Set(); // tasti virtuali premuti
    this.stamp = 0;
    this.build();
    this.game.events.on('poststep', () => this.sync());
    // se l'app va in background, rilascia tutto (niente barca che va da sola al ritorno)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
  }

  // --- tasti finti ---------------------------------------------------------------------
  send(name, isDown) {
    if (isDown === this.down.has(name)) return;
    if (isDown) this.down.add(name); else this.down.delete(name);
    const [keyCode, key] = KEY[name];
    const kb = this.game.input.keyboard;
    if (!kb) return;
    const ev = {
      type: isDown ? 'keydown' : 'keyup', keyCode, key, code: key,
      timeStamp: performance.now() + (++this.stamp) * 1e-3, // mai due eventi "identici"
      altKey: false, ctrlKey: false, shiftKey: false, metaKey: false, location: 0, repeat: false,
      defaultPrevented: false, preventDefault() {},
    };
    (isDown ? kb.onKeyDown : kb.onKeyUp)(ev);
  }

  tap(name) {
    this.send(name, true);
    setTimeout(() => this.send(name, false), 60);
  }

  releaseAll() {
    for (const n of [...this.down]) this.send(n, false);
    this.root.querySelectorAll('.pressed').forEach((e) => e.classList.remove('pressed'));
    this.dpadKnob('', 0, 0);
  }

  // --- interfaccia -----------------------------------------------------------------------
  build() {
    const root = this.root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `
      <div class="t-dpad"><i class="t-ar t-u"></i><i class="t-ar t-d"></i><i class="t-ar t-l"></i><i class="t-ar t-r"></i><div class="t-knob"></div></div>
      <div class="t-buttons">
        <button class="t-btn t-z" data-key="Z"><b>Z</b><span>AZIONE</span></button>
        <button class="t-btn t-s" data-key="S" data-only="fish"><b>S</b><span>CANNA</span></button>
        <button class="t-btn t-space" data-key="SPACE" data-hold data-only="fish"><b>SPAZIO</b><span>LANCIA / RECUPERA</span></button>
      </div>
      <button class="t-btn t-pause" data-key="P" aria-label="Pausa"><b>II</b></button>
      <button class="t-btn t-full" aria-label="Schermo intero"><b>[ ]</b></button>`;
    document.body.appendChild(root);
    root.addEventListener('contextmenu', (e) => e.preventDefault());

    // pulsanti: quelli "hold" restano premuti finché c'è il dito, gli altri sono un tocco
    root.querySelectorAll('[data-key]').forEach((btn) => {
      const name = btn.dataset.key, hold = 'hold' in btn.dataset;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch { /* puntatore già sparito */ }
        btn.classList.add('pressed');
        if (hold) this.send(name, true); else this.tap(name);
        navigator.vibrate?.(8);
      });
      const up = () => { btn.classList.remove('pressed'); if (hold) this.send(name, false); };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
    });

    // schermo intero (Android e tablet; su iPhone Safari non lo permette)
    const full = root.querySelector('.t-full');
    if (!document.fullscreenEnabled) full.remove();
    else full.addEventListener('pointerdown', async (e) => {
      e.preventDefault();
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else {
          await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
          await screen.orientation?.lock?.('landscape').catch(() => {});
        }
      } catch { /* il browser ha rifiutato: pazienza */ }
    });

    // croce direzionale: il dito può scivolare, 8 direzioni
    const pad = this.pad = root.querySelector('.t-dpad');
    this.knob = root.querySelector('.t-knob');
    let pid = null;
    const move = (e) => {
      const r = pad.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy), max = r.width / 2;
      const dead = max * 0.22;
      let dirs = '';
      if (dist > dead) {
        // settori da 45°: ogni direzione copre ±67.5° dal proprio asse
        const c = Math.cos(Math.PI / 8 * 3), ux = dx / dist, uy = dy / dist;
        if (ux > c) dirs += 'R';
        if (ux < -c) dirs += 'L';
        if (uy > c) dirs += 'D';
        if (uy < -c) dirs += 'U';
      }
      this.send('RIGHT', dirs.includes('R'));
      this.send('LEFT', dirs.includes('L'));
      this.send('DOWN', dirs.includes('D'));
      this.send('UP', dirs.includes('U'));
      const k = Math.min(1, dist / max) * max * 0.45;
      this.dpadKnob(dirs, dist ? dx / dist * k : 0, dist ? dy / dist * k : 0);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (pid !== null) return;
      pid = e.pointerId;
      try { pad.setPointerCapture(pid); } catch { /* puntatore già sparito */ }
      move(e);
    });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); });
    const end = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      for (const n of ['UP', 'DOWN', 'LEFT', 'RIGHT']) this.send(n, false);
      this.dpadKnob('', 0, 0);
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('lostpointercapture', end);
  }

  dpadKnob(dirs, x, y) {
    this.knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    this.pad.classList.toggle('active', !!dirs);
  }

  /** Ogni frame: mostra i comandi giusti per la scena attiva. */
  sync() {
    const sm = this.game.scene;
    const paused = sm.isActive('PauseScene');
    const lake = sm.isActive('LakeScene') && !paused;
    const drive = sm.isActive('DriveScene') && !paused;
    const mode = lake ? 'fish' : drive ? 'drive' : '';
    if (mode === this.mode) return;
    this.mode = mode;
    if (!mode) this.releaseAll();
    this.root.className = mode ? `on mode-${mode}` : '';
  }
}

/** Avviso "ruota il telefono" in verticale: il gioco si ferma finché non lo giri. */
export function rotateHint(game) {
  const el = document.createElement('div');
  el.id = 'rotate';
  el.innerHTML = '<div class="r-phone"></div><p>RUOTA IL TELEFONO<br>IN ORIZZONTALE</p>';
  document.body.appendChild(el);
  const mq = window.matchMedia('(orientation: portrait)');
  const apply = () => {
    el.classList.toggle('on', mq.matches);
    if (mq.matches) game.loop.sleep(); else game.loop.wake();
  };
  mq.addEventListener('change', apply);
  if (game.isBooted) apply(); else game.events.once('ready', apply);
}
