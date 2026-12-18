// La barca di Lele: inerzia, collisione con le rive (maschera dell'acqua al pixel),
// animazione del motore, scia e schizzi.

import Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';

// Origine dello sprite = punto della barca sulla linea di galleggiamento.
const VIEW = {
  right: { origin: [0.5, 26 / 32], shadow: 'boat_shadow_h', stern: [-22, 2] },
  left:  { origin: [0.5, 26 / 32], shadow: 'boat_shadow_h', stern: [22, 2] },
  down:  { origin: [0.5, 26 / 32], shadow: 'boat_shadow_v', stern: [0, -8] },
  up:    { origin: [0.5, 26 / 32], shadow: 'boat_shadow_v', stern: [0, 7] },
};

export class Boat {
  constructor(scene, x, y, lake) {
    this.scene = scene;
    this.lake = lake;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = null;
    this.lastWake = 0;
    this.locked = false;
    this.hopT = 0; // piccolo saltello di gioia quando Lele prende un pesce

    this.shadow = scene.add.image(x, y, 'atlas', 'boat_shadow_h').setDepth(-470);
    this.sprite = scene.add.sprite(x, y, 'atlas', 'boat_right_0');
    this.splash = scene.add.particles(0, 0, 'atlas', {
      frame: 'drop',
      lifespan: 450,
      speed: { min: 25, max: 55 },
      angle: { min: 200, max: 340 },
      gravityY: 220,
      alpha: { start: 1, end: 0 },
      emitting: false,
    });
    this.setFacing('right');
  }

  hop() {
    this.hopT = 0.35;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  setFacing(dir) {
    if (dir === this.facing) return;
    this.facing = dir;
    const v = VIEW[dir];
    this.sprite.setOrigin(v.origin[0], v.origin[1]);
    this.shadow.setFrame(v.shadow);
    this.sprite.play(`boat_${dir}`);
  }

  // Controlla i punti di un'ellisse attorno alla barca: tutti devono essere in acqua.
  fits(x, y) {
    const { hitRx, hitRy } = BALANCE.boat;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      if (!this.lake.isWater(x + Math.cos(ang) * hitRx, y + Math.sin(ang) * hitRy)) return false;
    }
    return this.lake.isWater(x, y);
  }

  update(cursors, time, delta) {
    const b = BALANCE.boat;
    const dt = Math.min(delta, 50) / 1000;

    // Con la lenza in acqua (locked) la barca non risponde ai comandi e si ferma.
    let ax = this.locked ? 0 : (cursors.right.isDown ? 1 : 0) - (cursors.left.isDown ? 1 : 0);
    let ay = this.locked ? 0 : (cursors.down.isDown ? 1 : 0) - (cursors.up.isDown ? 1 : 0);
    if (ax && ay) { ax *= Math.SQRT1_2; ay *= Math.SQRT1_2; }

    // Accelerazione / frenata (la frenata agisce sull'asse senza input).
    const brake = (v, a) => {
      if (a) return v + a * b.acceleration * dt;
      const s = Math.max(0, Math.abs(v) - b.drag * dt);
      return Math.sign(v) * s;
    };
    this.vx = brake(this.vx, ax);
    this.vy = brake(this.vy, ay);
    const sp = this.speed;
    if (sp > b.maxSpeed) { this.vx *= b.maxSpeed / sp; this.vy *= b.maxSpeed / sp; }

    // Movimento separato sui due assi: si scivola lungo la riva invece di incastrarsi.
    const nx = this.x + this.vx * dt;
    if (this.fits(nx, this.y)) this.x = nx;
    else this.vx *= -b.bounce;
    const ny = this.y + this.vy * dt;
    if (this.fits(this.x, ny)) this.y = ny;
    else this.vy *= -b.bounce;

    // Orientamento: in diagonale mantiene quello attuale se compatibile.
    const h = ax > 0 ? 'right' : ax < 0 ? 'left' : null;
    const v = ay > 0 ? 'down' : ay < 0 ? 'up' : null;
    if (h && v) { if (this.facing !== h && this.facing !== v) this.setFacing(h); }
    else if (h || v) this.setFacing(h || v);

    // Il motore gira più veloce quando la barca si muove.
    this.sprite.anims.timeScale = 0.45 + Math.min(1, this.speed / b.maxSpeed) * 1.2;

    this.hopT = Math.max(0, this.hopT - dt);
    const hopY = this.hopT > 0 ? Math.round(Math.sin((1 - this.hopT / 0.35) * Math.PI * 2) * 2.5) : 0;
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y) - Math.abs(hopY)).setDepth(this.y + 4);
    this.shadow.setPosition(Math.round(this.x), Math.round(this.y) + 1);

    if (this.speed > b.wakeMinSpeed && time - this.lastWake > b.wakeEveryMs) {
      this.lastWake = time;
      this.spawnWake();
    }
    if (this.speed > b.splashSpeed && Math.random() < 0.15) {
      const bow = { right: [20, -2], left: [-20, -2], up: [0, -4], down: [0, 4] }[this.facing];
      this.splash.setDepth(this.y + 5);
      this.splash.emitParticleAt(this.x + bow[0], this.y + bow[1], 2);
    }
  }

  // Sbuffi di schiuma a poppa che si allargano a V e svaniscono.
  spawnWake() {
    const st = VIEW[this.facing].stern;
    const horizontal = this.facing === 'left' || this.facing === 'right';
    for (const side of [-1, 1]) {
      const w = this.scene.add
        .sprite(this.x + st[0] + Phaser.Math.Between(-1, 1), this.y + st[1] + (horizontal ? side * 2 : 0), 'atlas', 'wake_0')
        .setDepth(-465)
        .play('wake');
      this.scene.tweens.add({
        targets: w,
        x: w.x + (horizontal ? 0 : side * 8),
        y: w.y + (horizontal ? side * 5 : 0),
        alpha: 0,
        duration: 900,
        onComplete: () => w.destroy(),
      });
    }
  }
}
