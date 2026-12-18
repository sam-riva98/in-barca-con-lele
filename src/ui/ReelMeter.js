// Mini-gioco di recupero: tieni la tensione della lenza (tenendo/lasciando Spazio) dentro
// la zona verde, che si sposta come si dimena il pesce. Restando nella zona la cattura
// avanza; fuori indietreggia. Tensione al massimo troppo a lungo = lenza spezzata.

import { UI, RAMP } from '../palette.js';
import { BALANCE } from '../config/balance.js';
import { pixelText, toFontText } from './PixelFont.js';
import { HUD_DEPTH } from './Hud.js';

const W = 290, H = 50;

export class ReelMeter {
  constructor(scene) {
    this.scene = scene;
    const SW = scene.scale.width, SH = scene.scale.height;
    this.x = Math.round((SW - W) / 2);
    this.y = SH - H - 10;
    const bg = scene.add.graphics();
    bg.fillStyle(UI.panel, 0.88).fillRoundedRect(0, 0, W, H, 6);
    bg.lineStyle(1, UI.border, 1).strokeRoundedRect(0.5, 0.5, W - 1, H - 1, 6);
    this.icon = scene.add.image(10, 7, 'atlas', 'icon_perch').setOrigin(0);
    this.title = pixelText(scene, 32, 8, '');
    this.hint = pixelText(scene, W - 8, 8, 'TIENI PREMUTO SPAZIO', UI.dim).setOrigin(1, 0);
    this.g = scene.add.graphics();
    this.box = scene.add.container(this.x, this.y, [bg, this.icon, this.title, this.hint, this.g])
      .setScrollFactor(0).setDepth(HUD_DEPTH + 4).setVisible(false);
    this.bar = { x: 10, y: 22, w: W - 20, h: 10 };
    this.prog = { x: 10, y: 38, w: W - 20, h: 4 };
  }

  start(species, difficulty = 1) {
    const sp = BALANCE.species[species];
    this.sp = sp;
    this.diff = difficulty;
    this.zoneW = sp.zone / Math.sqrt(difficulty);
    this.zone = 0.5;
    this.zoneV = 0;
    this.nextJump = 0;
    this.tension = 0.3;
    this.progress = BALANCE.reel.startProgress;
    this.snap = 0;
    this.icon.setFrame(species === 'trout' ? 'icon_trout' : 'icon_perch');
    this.title.setText(toFontText(`${sp.name} ALLAMATO!`)).setTint(UI.accent);
    this.box.setVisible(true).setAlpha(0);
    this.scene.tweens.add({ targets: this.box, alpha: 1, duration: 180 });
  }

  stop() {
    this.scene.tweens.add({ targets: this.box, alpha: 0, duration: 220, onComplete: () => this.box.setVisible(false) });
  }

  /** @returns null mentre si combatte, oppure 'caught' | 'snap' | 'escape' */
  update(dt, holding) {
    const R = BALANCE.reel, sp = this.sp;

    // Il pesce si dimena: la zona verde cambia direzione ogni tanto.
    this.nextJump -= dt;
    if (this.nextJump <= 0) {
      const [a, b] = sp.zoneJumpEvery;
      this.nextJump = a + Math.random() * (b - a);
      this.zoneV = (Math.random() < 0.5 ? -1 : 1) * sp.zoneSpeed * this.diff * (0.4 + Math.random() * 0.6);
    }
    const half = this.zoneW / 2;
    this.zone += this.zoneV * dt;
    if (this.zone < half) { this.zone = half; this.zoneV = Math.abs(this.zoneV); }
    if (this.zone > 1 - half) { this.zone = 1 - half; this.zoneV = -Math.abs(this.zoneV); }

    this.tension = Math.min(1, Math.max(0, this.tension + (holding ? R.tensionUp : -R.tensionDown) * dt));
    const inZone = Math.abs(this.tension - this.zone) <= half;
    this.progress += (inZone ? sp.gain / Math.sqrt(this.diff) : -sp.loss * Math.pow(this.diff, 0.3)) * dt;
    this.snap = this.tension >= 0.99 ? this.snap + dt : 0;

    this.draw(inZone);
    if (this.snap > R.snapAfterSec) return 'snap';
    if (this.progress >= 1) return 'caught';
    if (this.progress <= 0) return 'escape';
    return null;
  }

  draw(inZone) {
    const g = this.g.clear();
    const b = this.bar, p = this.prog;
    // barra della tensione con zona rossa in fondo (pericolo)
    g.fillStyle(UI.barBg, 1).fillRoundedRect(b.x, b.y, b.w, b.h, 3);
    g.fillStyle(UI.bad, 0.55).fillRect(b.x + b.w * 0.92, b.y + 1, b.w * 0.08 - 2, b.h - 2);
    const zx = b.x + (this.zone - this.zoneW / 2) * b.w;
    g.fillStyle(inZone ? UI.good : RAMP.grass[2], 1).fillRoundedRect(zx, b.y + 1, this.zoneW * b.w, b.h - 2, 2);
    // cursore della tensione
    const tx = Math.round(b.x + this.tension * (b.w - 2));
    const danger = this.snap > 0;
    g.fillStyle(danger ? UI.bad : UI.text, 1).fillRect(tx, b.y - 2, 2, b.h + 4);
    g.fillTriangle(tx - 2, b.y - 4, tx + 3, b.y - 4, tx + 0.5, b.y - 1);
    // avanzamento della cattura
    g.fillStyle(UI.barBg, 1).fillRoundedRect(p.x, p.y, p.w, p.h, 2);
    g.fillStyle(UI.accent, 1).fillRoundedRect(p.x, p.y, Math.max(p.h, p.w * Math.min(1, this.progress)), p.h, 2);
  }
}
