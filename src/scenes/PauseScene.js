// Pausa (P o Esc durante il gioco): ferma la scena sotto e mostra un piccolo menu.

import Phaser from 'phaser';
import { UI } from '../palette.js';
import { pixelText } from '../ui/PixelFont.js';
import { MenuList } from '../ui/MenuList.js';
import { audio } from '../systems/Audio.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  /** Mette in pausa la scena di gioco `scene` e apre la pausa sopra. */
  static open(scene) {
    audio.sfx('pause');
    audio.engine(0);
    audio.duck(true);
    scene.scene.pause();
    scene.scene.launch('PauseScene', { from: scene.scene.key });
  }

  create({ from }) {
    this.from = from;
    const { width: SW, height: SH } = this.scale;
    this.add.rectangle(0, 0, SW, SH, 0x0a0e18, 0.6).setOrigin(0);
    const W = 200, H = 120, x = (SW - W) / 2, y = (SH - H) / 2;
    const g = this.add.graphics();
    g.fillStyle(UI.panel, 0.95).fillRoundedRect(x, y, W, H, 8);
    g.lineStyle(1, UI.border, 1).strokeRoundedRect(x + 0.5, y + 0.5, W - 1, H - 1, 8);
    pixelText(this, SW / 2, y + 10, 'PAUSA', UI.accent).setOrigin(0.5, 0).setScale(2);

    this.list = new MenuList(this, SW / 2, y + 42, [
      { label: 'RIPRENDI', action: () => this.resume() },
      { label: () => `AUDIO: ${audio.muted ? 'NO' : 'SI'}`, action: () => audio.toggleMute() },
      { label: 'TORNA AL MENU', action: () => this.toMenu() },
    ], { width: 150 });
    pixelText(this, SW / 2, y + H - 16, 'P / ESC: RIPRENDI', UI.dim).setOrigin(0.5, 0);

    // P o Esc chiudono la pausa (dopo un attimo, per non riaprire/chiudere con lo stesso tasto)
    this.time.delayedCall(150, () => {
      this.input.keyboard.once('keydown-P', () => this.resume());
      this.input.keyboard.once('keydown-ESC', () => this.resume());
    });
  }

  resume() {
    if (this.done) return;
    this.done = true;
    audio.duck(false);
    const game = this.scene.get(this.from);
    game.input.keyboard.resetKeys();
    this.scene.resume(this.from);
    this.scene.stop();
  }

  toMenu() {
    if (this.done) return;
    this.done = true;
    audio.duck(false);
    this.scene.stop(this.from);
    this.scene.start('MenuScene');
  }
}
