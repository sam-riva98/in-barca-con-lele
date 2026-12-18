// Meteo opzionale: pioggia e nebbia come overlay. Si attiva dai dati del livello
// (levels.js -> weather: { rain: 0..1, fog: 0..1 }) o dall'URL: ?rain=1&fog=0.6

import Phaser from 'phaser';

export const WEATHER_DEPTH = 3600;

export function weatherFromUrl(base) {
  const q = new URLSearchParams(window.location.search);
  return {
    rain: q.has('rain') ? Number(q.get('rain')) : base?.rain ?? 0,
    fog: q.has('fog') ? Number(q.get('fog')) : base?.fog ?? 0,
  };
}

export class Weather {
  constructor(scene, lake, { rain = 0, fog = 0 } = {}) {
    this.scene = scene;
    this.lake = lake;
    this.rain = rain;
    this.fog = fog;
    const { width: SW, height: SH } = scene.scale;

    if (rain > 0) {
      this.rainFx = scene.add.particles(0, 0, 'atlas', {
        frame: 'rain',
        x: { min: -60, max: SW + 20 },
        y: -8,
        speedY: { min: 260, max: 330 },
        speedX: { min: 50, max: 70 },
        lifespan: 1100,
        frequency: 12,
        quantity: Math.max(1, Math.round(rain * 4)),
        alpha: { min: 0.5, max: 0.9 },
      }).setScrollFactor(0).setDepth(WEATHER_DEPTH);

      // Cerchi delle gocce sull'acqua inquadrata.
      scene.time.addEvent({
        delay: 70 / rain,
        loop: true,
        callback: () => {
          const cam = scene.cameras.main;
          const x = cam.scrollX + Math.random() * SW, y = cam.scrollY + Math.random() * SH;
          if (!lake.isWater(x, y)) return;
          const r = scene.add.sprite(x, y, 'atlas', 'ring_0').setDepth(-463).setScale(0.6).play('ring');
          r.once('animationcomplete', () => r.destroy());
        },
      });
      // Cielo più cupo.
      this.dim = scene.add.rectangle(0, 0, SW, SH, 0x8890a8, 1).setOrigin(0).setScrollFactor(0)
        .setDepth(WEATHER_DEPTH - 1).setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(rain * 0.6);
    }

    if (fog > 0) {
      this.fogLayers = [0, 1].map((k) =>
        scene.add.tileSprite(0, 0, SW, SH, 'mist').setOrigin(0).setScrollFactor(0)
          .setDepth(WEATHER_DEPTH + 1 + k).setTint(0xd8dce6).setAlpha(fog * (k ? 0.6 : 0.9)).setTileScale(k ? 2.2 : 1.4)
      );
    }
  }

  update(time) {
    if (!this.fogLayers) return;
    const cam = this.scene.cameras.main;
    this.fogLayers.forEach((m, k) => {
      m.tilePositionX = cam.scrollX / m.tileScaleX + time * (k ? 0.006 : 0.012);
      m.tilePositionY = cam.scrollY / m.tileScaleY;
    });
  }
}
