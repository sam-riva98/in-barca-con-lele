// Vita dell'ambiente: luccichii sull'acqua, libellule vicino alle rive, stormi di uccelli,
// nebbiolina del mattino e raggi di luce. Non influisce sul gioco.

import Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';

export const AMBIENT_DEPTH = { sparkle: -462, dragonfly: 2500, birds: 3000, mist: 3500, rays: 4200 };

export class Ambient {
  constructor(scene, lake) {
    this.scene = scene;
    this.lake = lake;
    const cam = scene.cameras.main;
    const { width: SW, height: SH } = scene.scale;
    const A = BALANCE.ambient;

    // --- Luccichii: piccole stelline che compaiono a caso sull'acqua inquadrata.
    this.sparkles = scene.add.group();
    scene.time.addEvent({
      delay: 1000 / A.sparklesPerSec,
      loop: true,
      callback: () => {
        const x = cam.scrollX + Math.random() * SW, y = cam.scrollY + Math.random() * SH;
        const i = Math.floor(y) * lake.width + Math.floor(x);
        if (!lake.water[i] || lake.distIn[i] < 8) return;
        const s = this.sparkles.get(x, y, 'atlas', 'sparkle_0');
        if (!s) return;
        s.setActive(true).setVisible(true).setDepth(AMBIENT_DEPTH.sparkle).setBlendMode(Phaser.BlendModes.ADD);
        s.play('sparkle');
        s.once('animationcomplete', () => this.sparkles.killAndHide(s));
      },
    });

    // --- Libellule: ognuna gira attorno a un punto della riva.
    this.dragonflies = [];
    let tries = 0;
    while (this.dragonflies.length < A.dragonflies && tries++ < 5000) {
      const x = Math.random() * lake.width, y = Math.random() * lake.height;
      const i = Math.floor(y) * lake.width + Math.floor(x);
      if (!lake.water[i] || lake.distIn[i] > 6 || y < lake.lakeTop + 10) continue;
      const s = scene.add.sprite(x, y - 6, 'atlas', 'dfly_0').setDepth(AMBIENT_DEPTH.dragonfly).play('dfly');
      this.dragonflies.push({ s, hx: x, hy: y - 6, tx: x, ty: y - 6, wait: 0 });
    }

    // --- Stormi di uccelli che attraversano lo schermo.
    const scheduleBirds = () => {
      const [a, b] = A.birdsEverySec;
      scene.time.delayedCall(Phaser.Math.Between(a * 1000, b * 1000), () => { this.spawnFlock(); scheduleBirds(); });
    };
    scene.time.delayedCall(2500, () => this.spawnFlock());
    scheduleBirds();

    // --- Nebbiolina (due strati che scorrono a velocità diverse) e raggi di luce.
    this.mist = [0, 1].map((k) =>
      scene.add.tileSprite(0, 0, SW, SH, 'mist').setOrigin(0).setScrollFactor(0)
        .setDepth(AMBIENT_DEPTH.mist + k).setAlpha(0).setTileScale(k ? 1.6 : 1.1)
    );
    this.rays = scene.add.image(0, 0, 'rays').setOrigin(0).setScrollFactor(0)
      .setDepth(AMBIENT_DEPTH.rays).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
  }

  spawnFlock() {
    const { width: SW } = this.scene.scale;
    const fromLeft = Math.random() < 0.5;
    const n = Phaser.Math.Between(3, 6);
    const y0 = Phaser.Math.Between(18, 90);
    const dur = Phaser.Math.Between(9000, 14000);
    for (let i = 0; i < n; i++) {
      const ox = i * 9 * (fromLeft ? -1 : 1), oy = Math.abs(i - n / 2) * 4 + Math.random() * 3;
      const b = this.scene.add.sprite(fromLeft ? -20 + ox : SW + 20 + ox, y0 + oy, 'atlas', 'bird_0')
        .setScrollFactor(0).setDepth(AMBIENT_DEPTH.birds).play({ key: 'bird', startFrame: i % 2 });
      b.setFlipX(!fromLeft);
      this.scene.tweens.add({ targets: b, x: b.x + (fromLeft ? 1 : -1) * (SW + 120), duration: dur, onComplete: () => b.destroy() });
      this.scene.tweens.add({ targets: b, y: b.y - 6, duration: 1400 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  /** @param atmo valori di DayCycle.sample() */
  update(time, delta, atmo) {
    const cam = this.scene.cameras.main;
    const dt = delta / 1000;

    for (const d of this.dragonflies) {
      if (Math.abs(d.hx - cam.midPoint.x) > 400 || Math.abs(d.hy - cam.midPoint.y) > 260) continue;
      if (d.wait > 0) { d.wait -= dt; continue; }
      const dx = d.tx - d.s.x, dy = d.ty - d.s.y, dist = Math.hypot(dx, dy);
      if (dist < 1.5) {
        d.wait = Math.random() * 1.2;
        d.tx = d.hx + (Math.random() - 0.5) * 50;
        d.ty = d.hy + (Math.random() - 0.5) * 24;
        d.s.setFlipX(d.tx < d.s.x);
      } else {
        const sp = 70 * dt;
        d.s.x += (dx / dist) * Math.min(sp, dist);
        d.s.y += (dy / dist) * Math.min(sp, dist) + Math.sin(time / 90) * 0.3;
      }
    }

    // La nebbia segue il mondo (si muove con la camera) e scorre piano col vento.
    this.mist.forEach((m, k) => {
      m.setAlpha(atmo.mist * (k ? 0.7 : 1));
      m.tilePositionX = cam.scrollX / m.tileScaleX + time * (k ? 0.004 : 0.008);
      m.tilePositionY = cam.scrollY / m.tileScaleY;
    });
    // Raggi: da destra al mattino, da sinistra la sera, con un leggero tremolio.
    this.rays.setFlipX(atmo.t > 0.5);
    this.rays.setAlpha(atmo.rays * (0.85 + Math.sin(time / 900) * 0.15));
  }
}
