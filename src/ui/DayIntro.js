// Schermata d'apertura del giorno: titolo, novità, obiettivi e limiti di legge.
// Si chiude con Spazio / Invio / Z o con un clic, poi parte la giornata.

import { UI } from '../palette.js';
import { BALANCE } from '../config/balance.js';
import { pixelText } from './PixelFont.js';
import { HUD_DEPTH } from './Hud.js';
import { audio } from '../systems/Audio.js';

export class DayIntro {
  constructor(scene, level, onClose) {
    this.scene = scene;
    this.onClose = onClose;
    const { width: SW, height: SH } = scene.scale;
    const W = 280, H = 150, x = (SW - W) / 2, y = (SH - H) / 2 - 6;
    const L = BALANCE.legalLimits;

    const dim = scene.add.rectangle(0, 0, SW, SH, 0x0a0e18, 0.55).setOrigin(0);
    const g = scene.add.graphics();
    g.fillStyle(UI.panel, 0.94).fillRoundedRect(x, y, W, H, 8);
    g.lineStyle(1, UI.border, 1).strokeRoundedRect(x + 0.5, y + 0.5, W - 1, H - 1, 8);
    g.fillStyle(UI.accent, 1).fillRect(x + 20, y + 46, W - 40, 1);

    const cx = SW / 2;
    const items = [
      dim, g,
      pixelText(scene, cx, y + 10, `GIORNO ${level.day}`, UI.dim).setOrigin(0.5, 0),
      pixelText(scene, cx, y + 22, level.name, UI.accent).setOrigin(0.5, 0).setScale(2),
      ...level.intro.map((t, i) => pixelText(scene, cx, y + 56 + i * 11, t, UI.text).setOrigin(0.5, 0)),
    ];

    // obiettivi
    const oy = y + 86;
    items.push(
      scene.add.image(x + 22, oy + 4, 'atlas', 'icon_perch').setOrigin(0, 0.5),
      pixelText(scene, x + 42, oy, `MINIMO ${level.minFish} PESCI`, UI.good),
      pixelText(scene, x + W - 20, oy, `PIENO ${level.maxRecommended}`, UI.accent).setOrigin(1, 0),
      scene.add.image(x + 22, oy + 17, 'atlas', 'icon_trout').setOrigin(0, 0.5),
      pixelText(scene, x + 42, oy + 13, `LIMITE: ${L.perch} PERSICI, ${L.trout} TROTE`, UI.warn),
    );
    if (level.canoes.count > 0) {
      items.push(
        scene.add.image(x + W - 24, oy + 17, 'atlas', 'canoe_right_0').setScale(0.5),
        pixelText(scene, x + W - 38, oy + 13, `${level.canoes.count}X`, UI.dim).setOrigin(1, 0),
      );
    }
    const hint = pixelText(scene, cx, y + H - 18, 'PREMI SPAZIO PER INIZIARE', UI.text).setOrigin(0.5, 0);
    items.push(hint);

    this.box = scene.add.container(0, 0, items).setScrollFactor(0).setDepth(HUD_DEPTH + 20);
    for (const it of items) it.setScrollFactor?.(0);
    this.box.setAlpha(0);
    scene.tweens.add({ targets: this.box, alpha: 1, duration: 400, delay: 300 });
    scene.tweens.add({ targets: hint, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });

    // piccola attesa prima di accettare il tasto, per non saltarla per sbaglio
    scene.time.delayedCall(600, () => {
      const kb = scene.input.keyboard;
      this.handler = () => this.close();
      for (const k of ['SPACE', 'ENTER', 'Z']) kb.once(`keydown-${k}`, this.handler);
      scene.input.once('pointerdown', this.handler);
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    audio.sfx('confirm');
    const kb = this.scene.input.keyboard;
    for (const k of ['SPACE', 'ENTER', 'Z']) kb.off(`keydown-${k}`, this.handler);
    this.scene.input.off('pointerdown', this.handler);
    this.scene.tweens.add({
      targets: this.box, alpha: 0, duration: 300,
      onComplete: () => this.box.destroy(),
    });
    this.onClose();
  }
}
