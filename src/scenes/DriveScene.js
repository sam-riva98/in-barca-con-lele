// Arrivo e partenza in jeep.
//
// mode 'arrive' (inizio giornata):
//   intro -> drive (guida fino alla piazzola) -> Z: varo (scena automatica: la jeep fa
//   manovra, la barca scivola in acqua, Lele scende) -> walk (Z vicino alla barca) -> LakeScene
//
// mode 'depart' (dopo l'attracco al molo):
//   la barca arriva alla rampa, Lele scende -> walk: Z al carrello (carica la barca),
//   Z alla portiera (sale in jeep) -> la jeep riparte da sola lungo la strada -> SummaryScene

import Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { getLevel } from '../config/levels.js';
import { UI } from '../palette.js';
import { DayCycle } from '../systems/DayCycle.js';
import { Jeep } from '../entities/Jeep.js';
import { Walker } from '../entities/Walker.js';
import { MessageBox } from '../ui/MessageBox.js';
import { DayIntro } from '../ui/DayIntro.js';
import { HUD_DEPTH } from '../ui/Hud.js';
import { pixelText } from '../ui/PixelFont.js';
import { pressed } from '../systems/Input.js';
import { audio } from '../systems/Audio.js';
import { PauseScene } from './PauseScene.js';

export class DriveScene extends Phaser.Scene {
  constructor() {
    super('DriveScene');
  }

  create(data) {
    this.info = { day: 1, campaign: 0, mode: 'arrive', ...data };
    this.level = getLevel(this.info.day);
    const map = (this.map = this.registry.get('drive'));
    const { width: SW, height: SH } = this.scale;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.width, map.height).setRoundPixels(true);

    // --- mondo ------------------------------------------------------------------------
    this.add.image(0, 0, 'drive_ground').setOrigin(0).setDepth(-1000);
    this.waves = this.add.tileSprite(0, 0, map.width, map.S0 - 10, 'waves_a').setOrigin(0).setDepth(-990).setAlpha(0.45);
    for (const d of map.decor) {
      const o = d.anim
        ? this.add.sprite(d.x, d.y, 'atlas', d.frame).play({ key: d.anim, startFrame: Phaser.Math.Between(0, 2), delay: Math.random() * 800 })
        : this.add.image(d.x, d.y, 'atlas', d.frame);
      o.setOrigin(0.5, 1).setDepth(d.y);
    }
    this.zoneG = this.add.graphics().setDepth(-4);

    // --- luce del momento della giornata (alba all'arrivo, l'ora del rientro alla partenza)
    this.dayCycle = new DayCycle(BALANCE.day);
    this.dayCycle.elapsed = (this.info.mode === 'depart' ? this.info.t ?? 1 : 0.03) * BALANCE.day.durationSec;
    const atmo = this.dayCycle.sample();
    this.add.graphics().setScrollFactor(0).setDepth(4000).setBlendMode(Phaser.BlendModes.MULTIPLY)
      .fillGradientStyle(atmo.lightTop, atmo.lightTop, atmo.lightBottom, atmo.lightBottom, 1).fillRect(0, 0, SW, SH);
    const morning = atmo.t < 0.5;
    this.add.graphics().setScrollFactor(0).setDepth(4100).setBlendMode(Phaser.BlendModes.ADD)
      .fillGradientStyle(atmo.glow, atmo.glow, atmo.glow, atmo.glow, morning ? 0 : atmo.glowAlpha, morning ? atmo.glowAlpha : 0, 0, 0)
      .fillRect(0, 0, SW, SH);
    this.waves.setTint(atmo.water);

    // --- interfaccia ------------------------------------------------------------------
    this.msg = new MessageBox(this);
    const g = this.add.graphics().setScrollFactor(0).setDepth(HUD_DEPTH);
    g.fillStyle(UI.panel, UI.panelAlpha).fillRoundedRect(SW / 2 - 110, 6, 220, 20, 6);
    g.lineStyle(1, UI.border, 1).strokeRoundedRect(SW / 2 - 109.5, 6.5, 219, 19, 6);
    this.goal = pixelText(this, SW / 2, 12, '').setOrigin(0.5, 0).setScrollFactor(0).setDepth(HUD_DEPTH + 1);
    this.prompt = pixelText(this, 0, 0, '', UI.accent).setOrigin(0.5, 1).setDepth(3300).setVisible(false);
    this.splash = this.add.particles(0, 0, 'atlas', {
      frame: 'drop', lifespan: 500, speed: { min: 25, max: 60 }, angle: { min: 200, max: 340 },
      gravityY: 220, alpha: { start: 1, end: 0 }, emitting: false,
    }).setDepth(3000);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.zPressed = pressed(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z));
    this.walker = null;
    this.boat = null;
    this.pPressed = pressed(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P));
    this.escPressed = pressed(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC));
    this.stepT = 0;
    audio.music('drive');
    this.events.once('shutdown', () => audio.engine(0));

    if (this.info.mode === 'depart') this.setupDepart();
    else this.setupArrive();
    cam.fadeIn(700, 14, 20, 32);
  }

  // ===================================================================================
  // ARRIVO
  // ===================================================================================

  setupArrive() {
    const m = this.map;
    this.jeep = new Jeep(this, m, m.start.x, m.start.y, 'up');
    this.cameras.main.startFollow(this.jeep.sprite, true, 0.12, 0.12);
    this.setGoal(`GIORNO ${this.info.day}: VAI ALLA RAMPA DI VARO`);
    this.state = 'intro';
    new DayIntro(this, this.level, () => {
      this.state = 'drive';
      this.msg.show(['GUIDA LA JEEP CON LE FRECCE FINO ALLA', 'PIAZZOLA SUL LAGO, POI PREMI Z.'], 5000);
    });
  }

  /** Jeep e carrello parcheggiati non si attraversano a piedi. */
  blockParked(w) {
    const j = this.jeep;
    w.blockers = [{ x: j.x, y: j.y - 8, rx: 18, ry: 12 }, { x: j.tx, y: j.ty - 4, rx: 13, ry: 24 }];
  }

  inLaunchZone() {
    const c = this.map.clearing;
    return ((this.jeep.x - c.x) / 52) ** 2 + ((this.jeep.y - c.y) / 34) ** 2 < 1;
  }

  /** Scena automatica: la jeep fa manovra in retro, la barca scivola in acqua, Lele scende. */
  launch() {
    audio.sfx('confirm');
    this.state = 'busy';
    this.prompt.setVisible(false);
    const cam = this.cameras.main, P = this.map.parked;
    cam.fadeOut(250, 14, 20, 32);
    cam.once('camerafadeoutcomplete', () => {
      const j = this.jeep;
      j.vx = j.vy = 0;
      j.x = P.jeep.x; j.y = P.jeep.y;
      j.setFacing('down');
      j.placeTrailerBehind();
      j.render();
      cam.fadeIn(250, 14, 20, 32);
      this.msg.show(['VARO DELLA BARCA...'], 1800);
      audio.sfx('clunk');
      this.time.delayedCall(500, () => {
        j.setLoaded(false);
        this.boat = this.add.sprite(j.tx, j.ty - 6, 'atlas', 'boat_empty_down').setOrigin(0.5, 26 / 32).setDepth(j.ty + 1);
        this.tweens.add({
          targets: this.boat, x: P.boat.x, y: P.boat.y, duration: 900, ease: 'Quad.in',
          onUpdate: () => this.boat.setDepth(this.boat.y),
          onComplete: () => { audio.sfx('splash'); this.ring(P.boat.x, P.boat.y + 2); this.splash.emitParticleAt(P.boat.x, P.boat.y, 8); this.leaveJeep(); },
        });
      });
    });
  }

  leaveJeep() {
    const j = this.jeep;
    audio.sfx('door');
    j.setDriver(false);
    this.walker = new Walker(this, this.map, j.x + 24, j.y + 2, 'up');
    this.blockParked(this.walker);
    this.cameras.main.startFollow(this.walker.sprite, true, 0.12, 0.12).setFollowOffset(0, 50); // inquadra anche la barca in acqua
    this.state = 'walk';
    this.setGoal('SALI IN BARCA');
    this.msg.show(['LELE SCENDE DALLA JEEP.', 'VAI ALLA BARCA E PREMI Z PER SALIRE.'], 4500);
  }

  board() {
    audio.sfx('confirm');
    this.state = 'busy';
    this.prompt.setVisible(false);
    this.walker.setVisible(false);
    const b = this.boat;
    b.play('boat_down');
    this.time.delayedCall(500, () => {
      b.play('boat_up');
      this.tweens.add({ targets: b, y: b.y - 70, duration: 1600, ease: 'Sine.in' });
      this.time.delayedCall(700, () => this.leave('LakeScene', { day: this.info.day, campaign: this.info.campaign, fromDrive: true }));
    });
  }

  // ===================================================================================
  // PARTENZA
  // ===================================================================================

  setupDepart() {
    const P = this.map.parked;
    this.jeep = new Jeep(this, this.map, P.jeep.x, P.jeep.y, 'down');
    this.jeep.setDriver(false);
    this.jeep.setLoaded(false);
    this.jeep.render();
    this.boat = this.add.sprite(P.boat.x, P.boat.y - 90, 'atlas', 'boat_down_0').setOrigin(0.5, 26 / 32).play('boat_down');
    this.cameras.main.startFollow(this.boat, true, 0.12, 0.12).setFollowOffset(0, -20);
    this.setGoal('CARICA LA BARCA E RIPARTI');
    this.state = 'busy';
    this.tweens.add({
      targets: this.boat, y: P.boat.y, duration: 1600, ease: 'Sine.out',
      onUpdate: () => this.boat.setDepth(this.boat.y),
      onComplete: () => {
        this.boat.stop().setFrame('boat_empty_down');
        // Lele scende sulla riva accanto alla rampa
        this.walker = new Walker(this, this.map, P.boat.x - 24, this.map.S0 + 6, 'down');
        this.blockParked(this.walker);
        this.cameras.main.startFollow(this.walker.sprite, true, 0.12, 0.12).setFollowOffset(0, 50); // inquadra anche la barca in acqua
        this.state = 'walk';
        this.msg.show(['Z VICINO AL CARRELLO: CARICA LA BARCA.', 'POI Z ALLA PORTIERA PER SALIRE IN JEEP.'], 5000);
      },
    });
  }

  loadBoat() {
    audio.sfx('clunk');
    this.state = 'busy';
    this.prompt.setVisible(false);
    const j = this.jeep;
    this.tweens.add({
      targets: this.boat, x: j.tx, y: j.ty - 6, duration: 1000, ease: 'Quad.out',
      onUpdate: () => this.boat.setDepth(this.boat.y),
      onComplete: () => {
        this.boat.setVisible(false);
        audio.sfx('clunk');
        j.setLoaded(true);
        this.splash.emitParticleAt(j.tx, j.ty - 10, 5);
        this.state = 'walk';
        this.setGoal('SALI IN JEEP');
      },
    });
  }

  /** Lele sale in jeep, che riparte da sola giù per la strada. */
  driveAway() {
    audio.sfx('door');
    this.state = 'busy';
    this.prompt.setVisible(false);
    this.walker.setVisible(false);
    const j = this.jeep;
    j.setDriver(true);
    this.cameras.main.startFollow(j.sprite, true, 0.1, 0.1).setFollowOffset(0, 0);
    this.msg.show(['SI TORNA A CASA!'], 2500);
    const o = { y: j.y };
    this.tweens.add({
      targets: o, y: j.y + 300, duration: 4200, ease: 'Sine.in',
      onUpdate: () => {
        // segue il centro della strada; nella piazzola va dritta in giù
        const tx = o.y > this.map.yTop ? this.map.roadCx(o.y) : this.map.parked.jeep.x;
        const px = j.x, py = j.y;
        j.x += (tx - j.x) * 0.2;
        j.y = o.y;
        const dx = j.x - px, dy = j.y - py;
        if (dx * dx + dy * dy > 0.01) j.setFacing(Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : 'down');
        j.vx = dx * 60; j.vy = dy * 60;
        j.render();
      },
    });
    this.time.delayedCall(2600, () => {
      const { day, campaign, fish, reason, onTime } = this.info;
      this.leave('SummaryScene', { day, campaign, fish, reason, onTime });
    });
  }

  // ===================================================================================

  update(time, delta) {
    this.waves.tilePositionX = time * 0.006;
    this.waves.tilePositionY = Math.sin(time / 2200) * 3;
    const z = this.zPressed();
    const reach = BALANCE.drive.reach;
    let prompt = null;

    if ((this.pPressed() || this.escPressed()) && this.state !== 'busy') PauseScene.open(this);

    // motore: acceso quando Lele è in jeep
    audio.engine(this.jeep.driver ? 0.1 + Math.min(1, this.jeep.speed / BALANCE.drive.maxSpeed) * 0.9 : 0, 'jeep');

    if (this.state === 'drive') {
      this.jeep.update(this.cursors, delta);
      if (this.inLaunchZone()) {
        prompt = 'Z: VARA LA BARCA';
        if (z) this.launch();
      }
    } else if (this.state === 'walk') {
      this.walker.update(this.cursors, delta);
      this.stepT += delta;
      if (this.walker.sprite.anims.isPlaying && this.stepT > 280) { this.stepT = 0; audio.sfx('step'); }
      const w = this.walker, j = this.jeep;
      if (this.info.mode === 'arrive') {
        if (w.dist(this.boat.x, this.boat.y + 8) < reach + 14) { prompt = 'Z: SALI IN BARCA'; if (z) this.board(); }
      } else {
        const nearTrailer = !j.loaded && w.dist(j.tx, j.ty) < reach + 6;
        // si sale da una delle due portiere
        const nearDoor = Math.min(w.dist(j.x + 22, j.y - 4), w.dist(j.x - 22, j.y - 4)) < reach + 4;
        if (nearTrailer) { prompt = 'Z: CARICA LA BARCA'; if (z) this.loadBoat(); }
        else if (nearDoor) {
          prompt = j.loaded ? 'Z: SALI IN JEEP' : 'PRIMA CARICA LA BARCA!';
          if (z && j.loaded) this.driveAway();
        }
      }
    }

    // indicatore della zona di varo (solo all'arrivo, mentre si guida)
    this.zoneG.clear();
    if (this.state === 'drive') this.drawZone(time);

    const who = this.walker?.sprite.visible ? this.walker : this.jeep;
    this.prompt.setVisible(!!prompt);
    if (prompt) this.prompt.setText(prompt).setPosition(Math.round(who.x), Math.round(who.y - (who === this.jeep ? 48 : 36)));
  }

  drawZone(time) {
    const c = this.map.clearing, g = this.zoneG;
    const w = 92, h = 56, x = c.x - w / 2, y = c.y - h / 2 + 4;
    const on = this.inLaunchZone();
    const col = on ? UI.good : UI.accent;
    g.fillStyle(col, on ? 0.22 : 0.1).fillRect(x, y, w, h);
    g.fillStyle(col, 0.85);
    const off = Math.floor(time / 120) % 6;
    for (let i = off; i < w; i += 6) { g.fillRect(x + i, y, 3, 1); g.fillRect(x + w - i - 3, y + h - 1, 3, 1); }
    for (let i = off; i < h; i += 6) { g.fillRect(x, y + h - i - 3, 1, 3); g.fillRect(x + w - 1, y + i, 1, 3); }
    // freccia che rimbalza
    const ay = y - 12 + Math.round(Math.sin(time / 180) * 3);
    g.fillTriangle(c.x - 6, ay, c.x + 6, ay, c.x, ay + 7);
  }

  setGoal(text) { this.goal.setText(text.toUpperCase()); }

  ring(x, y) {
    const r = this.add.sprite(x, y, 'atlas', 'ring_0').setDepth(y - 1).play('ring');
    r.once('animationcomplete', () => r.destroy());
  }

  leave(scene, data) {
    const cam = this.cameras.main;
    cam.fadeOut(700, 14, 20, 32);
    cam.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }
}
