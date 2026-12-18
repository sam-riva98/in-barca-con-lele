// Galleria degli sprite (debug): apri il gioco con ?gallery nell'URL.
// Mostra Lele che cammina nelle 4 direzioni, la barca nelle 4 viste, icone e decorazioni.

import Phaser from 'phaser';
import { RAMP, UI } from '../palette.js';
import { pixelText } from '../ui/PixelFont.js';

export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('GalleryScene');
  }

  create() {
    const { width: W, height: H } = this.scale;
    this.add.rectangle(0, 0, W, H / 2, RAMP.grass[2]).setOrigin(0);
    this.add.rectangle(0, H / 2, W, H / 2, RAMP.water[3]).setOrigin(0);
    pixelText(this, 8, 6, 'GALLERIA SPRITE', UI.accent);

    const label = (x, y, s) => pixelText(this, x, y, s, UI.text).setOrigin(0.5, 0);
    ['down', 'up', 'left', 'right'].forEach((d, i) => {
      const x = 30 + i * 34;
      this.add.sprite(x, 52, 'atlas', `lele_${d}_0`).setScale(2).play(`lele_walk_${d}`);
      label(x, 90, d === 'down' ? 'GIU' : d === 'up' ? 'SU' : d === 'left' ? 'SX' : 'DX');
    });
    ['left', 'right', 'down', 'up'].forEach((d, i) => {
      const x = 60 + i * 100;
      this.add.image(x, 206, 'atlas', d === 'left' || d === 'right' ? 'boat_shadow_h' : 'boat_shadow_v').setScale(2);
      this.add.sprite(x, 206, 'atlas', `boat_${d}_0`).setOrigin(0.5, 26 / 32).setScale(2).play(`boat_${d}`);
    });

    const decor = ['pine_big_0', 'pine_mid_1', 'pine_small_0', 'larch_0', 'broadleaf_0', 'broadleaf_1', 'bush_1', 'rock_l', 'rock_m'];
    decor.forEach((f, i) => this.add.image(180 + i * 30, 100, 'atlas', f).setOrigin(0.5, 1));
    for (let i = 0; i < 3; i++) this.add.sprite(190 + i * 20, 128, 'atlas', `reeds${i}_0`).setOrigin(0.5, 1).play(`reeds${i}`);
    for (let i = 0; i < 2; i++) this.add.sprite(260 + i * 14, 124, 'atlas', `tuft${i}_0`).setOrigin(0.5, 1).play(`tuft${i}`);
    this.add.image(320, 118, 'atlas', 'icon_perch').setScale(2);
    this.add.image(360, 118, 'atlas', 'icon_trout').setScale(2);
    this.add.image(392, 118, 'atlas', 'icon_sun').setScale(2);
    this.add.image(420, 118, 'atlas', 'icon_moon').setScale(2);
    this.add.sprite(450, 118, 'atlas', 'dfly_0').setScale(2).play('dfly');
    this.add.sprite(450, 30, 'atlas', 'bird_0').setScale(2).play('bird');
  }
}
