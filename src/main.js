import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { LakeScene } from './scenes/LakeScene.js';
import { GalleryScene } from './scenes/GalleryScene.js';
import { SummaryScene } from './scenes/SummaryScene.js';
import { DriveScene } from './scenes/DriveScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { SCREEN } from './config/world.js';
import { TouchControls, isTouchDevice, rotateHint } from './ui/TouchControls.js';

const TOUCH = isTouchDevice();

// Zoom intero (pixel sempre quadrati). Se la finestra è più piccola della
// risoluzione interna si scende sotto 1 per non tagliare il gioco.
// Sui telefoni lo schermo è piccolo: lì il gioco riempie tutta l'altezza anche con
// zoom non intero (i pixel diventano appena irregolari, ma si vede molto più grande).
function bestZoom() {
  const z = Math.min(window.innerWidth / SCREEN.width, window.innerHeight / SCREEN.height);
  return z >= 1 && !TOUCH ? Math.floor(z) : z;
}

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: SCREEN.width,
  height: SCREEN.height,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#0e1420',
  scale: { mode: Phaser.Scale.NONE, zoom: bestZoom() },
  scene: [BootScene, MenuScene, DriveScene, LakeScene, SummaryScene, PauseScene, GalleryScene],
});

window.addEventListener('resize', () => game.scale.setZoom(bestZoom()));

if (TOUCH) {
  document.body.classList.add('touch');
  new TouchControls(game);
  rotateHint(game);
}

// Comodo per il debug dalla console del browser.
window.__game = game;
