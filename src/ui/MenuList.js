// Lista di voci verticale (menu iniziale, pausa): frecce su/giù per scegliere,
// Spazio / Invio / Z per confermare, oppure mouse.

import { UI } from '../palette.js';
import { pixelText } from './PixelFont.js';
import { audio } from '../systems/Audio.js';

export class MenuList {
  /**
   * @param items [{ label: string | () => string, action: () => void, disabled?: () => boolean }]
   */
  constructor(scene, x, y, items, { width = 170, gap = 18, depth = 0 } = {}) {
    this.scene = scene;
    this.items = items;
    this.sel = 0;
    this.width = width;
    this.g = scene.add.graphics().setDepth(depth).setScrollFactor(0);
    this.rows = items.map((it, i) => {
      const t = pixelText(scene, x, y + i * gap, '').setOrigin(0.5, 0).setDepth(depth + 1).setScrollFactor(0);
      const zone = scene.add.zone(x, y + i * gap + 4, width, gap - 2).setInteractive({ useHandCursor: true }).setScrollFactor(0);
      zone.on('pointerover', () => this.select(i));
      zone.on('pointerdown', () => { this.select(i); this.confirm(); });
      return { t, x, y: y + i * gap };
    });
    const kb = scene.input.keyboard;
    this.handlers = {
      'keydown-UP': () => this.move(-1),
      'keydown-DOWN': () => this.move(1),
      'keydown-SPACE': () => this.confirm(),
      'keydown-ENTER': () => this.confirm(),
      'keydown-Z': () => this.confirm(),
    };
    for (const [ev, fn] of Object.entries(this.handlers)) kb.on(ev, fn);
    scene.events.once('shutdown', () => this.destroy());
    this.refresh();
  }

  enabled(i) { return !this.items[i].disabled?.(); }

  move(d) {
    if (!this.active()) return;
    let i = this.sel;
    for (let n = 0; n < this.items.length; n++) {
      i = (i + d + this.items.length) % this.items.length;
      if (this.enabled(i)) break;
    }
    if (i !== this.sel) { this.sel = i; audio.sfx('select'); this.refresh(); }
  }

  select(i) {
    if (!this.active() || !this.enabled(i) || i === this.sel) return;
    this.sel = i;
    audio.sfx('select');
    this.refresh();
  }

  confirm() {
    if (!this.active() || !this.enabled(this.sel)) return;
    audio.sfx('confirm');
    this.items[this.sel].action();
    this.refresh();
  }

  /** La lista risponde solo se visibile (le schermate sopra la possono "spegnere"). */
  active() { return !this.hidden; }

  setHidden(h) {
    this.hidden = h;
    this.g.setVisible(!h);
    for (const r of this.rows) r.t.setVisible(!h);
  }

  refresh() {
    const g = this.g.clear();
    this.items.forEach((it, i) => {
      const r = this.rows[i];
      const label = typeof it.label === 'function' ? it.label() : it.label;
      const on = i === this.sel;
      r.t.setText(label).setTint(!this.enabled(i) ? UI.dim : on ? UI.panel : UI.text).setDropShadow(1, 1, 0x0a0e18, on ? 0 : 0.75);
      if (on) {
        g.fillStyle(UI.accent, 1).fillRoundedRect(r.x - this.width / 2, r.y - 4, this.width, 15, 4);
        g.fillStyle(UI.panel, 1).fillTriangle(r.x - this.width / 2 + 6, r.y, r.x - this.width / 2 + 6, r.y + 6, r.x - this.width / 2 + 10, r.y + 3);
      }
    });
  }

  destroy() {
    const kb = this.scene.input.keyboard;
    if (kb) for (const [ev, fn] of Object.entries(this.handlers)) kb.off(ev, fn);
  }
}
