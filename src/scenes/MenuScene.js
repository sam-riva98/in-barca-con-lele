// Menu iniziale: il lago al mattino in parallasse, la barca di Lele che dondola con la
// lenza in acqua, il titolo e le voci (nuova partita, continua, comandi, audio). In basso
// il record salvato.

import Phaser from 'phaser';
import { UI, RAMP } from '../palette.js';
import { DayCycle } from '../systems/DayCycle.js';
import { BALANCE } from '../config/balance.js';
import { pixelText } from '../ui/PixelFont.js';
import { MenuList } from '../ui/MenuList.js';
import { audio } from '../systems/Audio.js';
import { load, clearProgress } from '../systems/Save.js';

const CONTROLS = [
  ['FRECCE', 'GUIDA LA BARCA, LA JEEP, CAMMINA'],
  ['S', 'TIRA FUORI / RIMETTI VIA LA CANNA'],
  ['SPAZIO', 'TIENI PER CARICARE, RILASCIA PER LANCIARE'],
  ['!', 'PREMI SUBITO PER FERRARE'],
  ['', 'RECUPERO: TIENI/LASCIA, RESTA NEL VERDE'],
  ['Z', 'VARA, SALI, ATTRACCA, CARICA'],
  ['P / ESC', 'PAUSA'],
];

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    const { width: SW, height: SH } = this.scale;
    const save = load();

    // --- paesaggio: luce di metà mattina --------------------------------------------
    const dc = new DayCycle(BALANCE.day);
    dc.elapsed = 0.22 * BALANCE.day.durationSec;
    const a = dc.sample();
    this.add.graphics().fillGradientStyle(a.skyTop, a.skyTop, a.skyBottom, a.skyBottom, 1).fillRect(0, 0, SW, SH);
    this.clouds = [0, 1, 2, 3, 4].map((i) =>
      this.add.image(Math.random() * SW, 12 + Math.random() * 50, 'atlas', `cloud_${i % 3}`).setTint(a.cloud).setData('v', 3 + Math.random() * 5));
    const horizon = 176;
    this.far = this.add.tileSprite(0, horizon + 6, SW, this.textures.get('bg_far').getSourceImage().height, 'bg_far').setOrigin(0, 1);
    this.mid = this.add.tileSprite(0, horizon + 12, SW, this.textures.get('bg_mid').getSourceImage().height, 'bg_mid').setOrigin(0, 1);
    this.near = this.add.tileSprite(0, horizon + 34, SW, this.textures.get('bg_near').getSourceImage().height, 'bg_near').setOrigin(0, 1);
    // acqua: più chiara all'orizzonte, più profonda in primo piano
    this.add.graphics().fillGradientStyle(RAMP.water[5], RAMP.water[5], RAMP.water[1], RAMP.water[1], 1)
      .fillRect(0, horizon, SW, SH - horizon);
    this.waves = this.add.tileSprite(0, horizon, SW, SH - horizon, 'waves_a').setOrigin(0).setAlpha(0.5);
    this.add.rectangle(0, horizon, SW, 1, 0xe8f4ff, 0.25).setOrigin(0);

    // barca di Lele con la lenza in acqua
    this.boat = this.add.sprite(130, 232, 'atlas', 'boat_right_0').setOrigin(0.5, 26 / 32).play('boat_right');
    this.boat.anims.timeScale = 0.4;
    this.bobber = this.add.sprite(196, 238, 'atlas', 'bobber_0').play('bobber_idle');
    this.line = this.add.graphics();
    this.time.addEvent({ delay: 1400, loop: true, callback: () => {
      const r = this.add.sprite(this.bobber.x, this.bobber.y + 2, 'atlas', 'ring_0').setAlpha(0.6).play('ring');
      r.once('animationcomplete', () => r.destroy());
    } });

    // --- titolo ----------------------------------------------------------------------
    this.title = [
      pixelText(this, SW / 2, 22, 'IN BARCA', UI.text).setOrigin(0.5, 0).setScale(3),
      pixelText(this, SW / 2, 50, 'CON LELE', UI.accent).setOrigin(0.5, 0).setScale(3),
    ];
    this.tweens.add({ targets: this.title, y: '+=3', duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // --- voci del menu ---------------------------------------------------------------
    const panel = this.add.graphics();
    panel.fillStyle(UI.panel, 0.82).fillRoundedRect(SW / 2 - 100, 86, 200, 92, 8);
    panel.lineStyle(1, UI.border, 1).strokeRoundedRect(SW / 2 - 99.5, 86.5, 199, 91, 8);
    const prog = save.progress;
    this.list = new MenuList(this, SW / 2, 96, [
      { label: 'NUOVA PARTITA', action: () => { clearProgress(); this.start(1, 0); } },
      {
        label: prog ? `CONTINUA: GIORNO ${prog.day}` : 'CONTINUA',
        disabled: () => !prog,
        action: () => this.start(prog.day, prog.campaign),
      },
      { label: 'COMANDI', action: () => this.showControls(true) },
      { label: () => `AUDIO: ${audio.muted ? 'NO' : 'SI'}`, action: () => audio.toggleMute() },
    ], { width: 180 });
    if (prog) this.list.select(1);

    // --- record ------------------------------------------------------------------------
    const best = save.best;
    const rec = best.score > 0 ? `RECORD: ${best.score} PUNTI (GIORNO ${best.day})` : 'NESSUN RECORD: TOCCA A TE!';
    const rp = this.add.graphics();
    rp.fillStyle(UI.panel, 0.7).fillRoundedRect(SW / 2 - 110, SH - 22, 220, 16, 5);
    pixelText(this, SW / 2, SH - 18, rec, best.score ? UI.accent : UI.dim).setOrigin(0.5, 0);

    this.controls = this.buildControls();
    this.input.keyboard.on('keydown-ESC', () => this.showControls(false));

    audio.music('menu');
    this.cameras.main.fadeIn(600, 14, 20, 32);
    this.leaving = false;
  }

  buildControls() {
    const { width: SW, height: SH } = this.scale;
    const W = 330, H = 150, x = (SW - W) / 2, y = (SH - H) / 2 + 6;
    const items = [this.add.rectangle(0, 0, SW, SH, 0x0a0e18, 0.55).setOrigin(0)];
    const g = this.add.graphics();
    g.fillStyle(UI.panel, 0.96).fillRoundedRect(x, y, W, H, 8);
    g.lineStyle(1, UI.border, 1).strokeRoundedRect(x + 0.5, y + 0.5, W - 1, H - 1, 8);
    items.push(g, pixelText(this, SW / 2, y + 8, 'COMANDI', UI.accent).setOrigin(0.5, 0));
    CONTROLS.forEach(([k, d], i) => {
      items.push(pixelText(this, x + 70, y + 26 + i * 14, k, UI.accent).setOrigin(1, 0));
      items.push(pixelText(this, x + 80, y + 26 + i * 14, d, UI.text));
    });
    items.push(pixelText(this, SW / 2, y + H - 15, 'SPAZIO / ESC: INDIETRO', UI.dim).setOrigin(0.5, 0));
    const c = this.add.container(0, 0, items).setDepth(100).setVisible(false);
    return c;
  }

  showControls(on) {
    if (on === this.controls.visible) return;
    this.controls.setVisible(on);
    this.list.setHidden(on);
    if (!on) { audio.sfx('back'); return; }
    // si chiude con il prossimo Spazio / Invio / Z / clic
    this.time.delayedCall(100, () => {
      const close = () => {
        for (const k of ['SPACE', 'ENTER', 'Z']) this.input.keyboard.off(`keydown-${k}`, close);
        this.input.off('pointerdown', close);
        this.showControls(false);
      };
      for (const k of ['SPACE', 'ENTER', 'Z']) this.input.keyboard.on(`keydown-${k}`, close);
      this.input.on('pointerdown', close);
    });
  }

  start(day, campaign) {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(600, 14, 20, 32);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('DriveScene', { day, campaign }));
  }

  update(time, delta) {
    const dt = delta / 1000;
    this.far.tilePositionX += dt * 1.5;
    this.mid.tilePositionX += dt * 3.5;
    this.near.tilePositionX += dt * 7;
    this.waves.tilePositionX = time * 0.01;
    this.waves.tilePositionY = Math.sin(time / 2000) * 2;
    for (const c of this.clouds) { c.x += c.getData('v') * dt; if (c.x > this.scale.width + 50) c.x = -50; }
    // dondolio della barca e lenza
    this.boat.y = 232 + Math.round(Math.sin(time / 700) * 1.2);
    this.line.clear().lineStyle(1, 0xe8f0f8, 0.7);
    const tx = this.boat.x + 17, ty = this.boat.y - 13;
    const c = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(tx, ty), new Phaser.Math.Vector2((tx + this.bobber.x) / 2, this.bobber.y - 2), new Phaser.Math.Vector2(this.bobber.x, this.bobber.y - 4));
    this.line.strokePoints(c.getPoints(12));
    this.line.lineStyle(1, 0x6a4a2a, 1).lineBetween(this.boat.x - 4, this.boat.y - 9, tx, ty);
  }
}
