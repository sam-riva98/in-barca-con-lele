// Riquadro messaggi in basso: pannello arrotondato che entra con una dissolvenza.

import { UI } from '../palette.js';
import { pixelText, toFontText } from './PixelFont.js';
import { HUD_DEPTH } from './Hud.js';

export class MessageBox {
  constructor(scene) {
    this.scene = scene;
    const W = scene.scale.width, H = scene.scale.height;
    const w = 300, h = 34;
    this.x = Math.round((W - w) / 2);
    this.y = H - h - 10;

    const g = scene.add.graphics();
    g.fillStyle(UI.panel, 0.86).fillRoundedRect(0, 0, w, h, 6);
    g.lineStyle(1, UI.border, 1).strokeRoundedRect(0.5, 0.5, w - 1, h - 1, 6);
    g.fillStyle(UI.accent, 1).fillRoundedRect(6, 6, 3, h - 12, 1);
    this.text = pixelText(scene, 16, 7, '');
    this.box = scene.add.container(this.x, this.y, [g, this.text])
      .setScrollFactor(0).setDepth(HUD_DEPTH + 5).setAlpha(0);
    this.timer = null;
  }

  /** Mostra 1-2 righe; si nasconde da sola dopo durationMs (0 = resta). */
  show(lines, durationMs = 3500) {
    this.text.setText(toFontText([].concat(lines).join('\n')));
    this.scene.tweens.killTweensOf(this.box);
    this.box.setY(this.y + 6);
    this.scene.tweens.add({ targets: this.box, alpha: 1, y: this.y, duration: 260, ease: 'Quad.out' });
    if (this.timer) this.timer.remove();
    this.timer = durationMs > 0 ? this.scene.time.delayedCall(durationMs, () => this.hide()) : null;
  }

  hide() {
    this.scene.tweens.add({ targets: this.box, alpha: 0, y: this.y + 6, duration: 260, ease: 'Quad.in' });
  }
}
