// Prima scena: genera sprite, font, mondo e sfondi (tutto da codice), poi avvia il gioco.
// Con ?gallery nell'URL apre la galleria degli sprite invece del lago.

import Phaser from 'phaser';
import { buildSpriteAtlas, drawDock } from '../sprites.js';
import { registerPixelFont, pixelText } from '../ui/PixelFont.js';
import { generateLake } from '../systems/LakeMap.js';
import { generateDriveMap } from '../systems/DriveMap.js';
import { createBackdropTextures } from '../systems/Backdrop.js';
import { WORLD, SCREEN, DRIVE } from '../config/world.js';
import { UI } from '../palette.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    registerPixelFont(this);
    pixelText(this, SCREEN.width / 2, SCREEN.height / 2, 'IN BARCA CON LELE', UI.accent).setOrigin(0.5, 1);
    pixelText(this, SCREEN.width / 2, SCREEN.height / 2 + 8, 'PREPARO IL LAGO...', UI.dim).setOrigin(0.5, 0);

    // Lascio disegnare la scritta prima del lavoro pesante.
    this.time.delayedCall(60, () => {
      const t0 = performance.now();
      buildSpriteAtlas(this);

      const lake = generateLake(WORLD);
      lake.ground.toTexture(this, 'ground');
      lake.waterBuf.toTexture(this, 'water');
      lake.foamBuf.toTexture(this, 'foam');
      lake.maskBuf.toTexture(this, 'lake_mask');
      drawDock(lake.dock.w, WORLD.dock.length).toTexture(this, 'dock');
      lake.ground = lake.waterBuf = lake.foamBuf = lake.maskBuf = null; // libera memoria
      this.registry.set('lake', lake);

      const drive = generateDriveMap(DRIVE);
      drive.ground.toTexture(this, 'drive_ground');
      drive.ground = null;
      this.registry.set('drive', drive);

      createBackdropTextures(this, SCREEN.width, WORLD.width);
      console.info(`[boot] mondo generato in ${Math.round(performance.now() - t0)} ms`);

      // ?gallery = vetrina degli sprite, ?lake = salta l'arrivo in jeep, ?day=N = salta il menu
      const q = new URLSearchParams(window.location.search);
      const next = q.has('gallery') ? 'GalleryScene' : q.has('lake') ? 'LakeScene' : q.has('day') ? 'DriveScene' : 'MenuScene';
      this.cameras.main.fadeOut(300, 14, 20, 32);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(next, { day: Number(new URLSearchParams(window.location.search).get('day')) || 1 }));
    });
  }
}
