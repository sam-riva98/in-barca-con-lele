// Scena del lago: sfondo in parallasse, acqua animata, terreno e decorazioni, barca,
// ciclo alba-tramonto con luce e nebbia, effetti ambientali, meteo, pesca,
// guardiapesca, canoe, rientro al molo, HUD.

import Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { WORLD } from '../config/world.js';
import { getLevel } from '../config/levels.js';
import { DayCycle } from '../systems/DayCycle.js';
import { PARALLAX } from '../systems/Backdrop.js';
import { Ambient } from '../systems/Ambient.js';
import { Weather, weatherFromUrl } from '../systems/Weather.js';
import { Boat } from '../entities/Boat.js';
import { FishSchools } from '../systems/FishSchools.js';
import { Fishing } from '../systems/Fishing.js';
import { Warden } from '../entities/Warden.js';
import { Canoes } from '../entities/Canoes.js';
import { DayIntro } from '../ui/DayIntro.js';
import { WardenIndicator } from '../ui/WardenIndicator.js';
import { pixelText } from '../ui/PixelFont.js';
import { pressed } from '../systems/Input.js';
import { audio } from '../systems/Audio.js';
import { PauseScene } from './PauseScene.js';
import { UI } from '../palette.js';
import { Hud } from '../ui/Hud.js';
import { MessageBox } from '../ui/MessageBox.js';

// Ordine di disegno (le decorazioni e la barca usano la loro coordinata y).
const DEPTH = {
  sky: -1000, clouds: -950, far: -900, mid: -850, near: -800,
  water: -500, waves: -490, foam: -480, ground: -400, dock: -390,
  light: 4000, glow: 4100,
};

export class LakeScene extends Phaser.Scene {
  constructor() {
    super('LakeScene');
  }

  create(data) {
    this.day = data?.day ?? 1;
    this.campaign = data?.campaign ?? 0; // punteggio accumulato nei giorni precedenti
    this.level = getLevel(this.day);
    this.fish = { perch: 0, trout: 0 };
    const lake = (this.lake = this.registry.get('lake'));
    const { width: SW, height: SH } = this.scale;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, lake.width, lake.height);
    cam.setRoundPixels(true);

    // --- Cielo e sfondo in parallasse ----------------------------------------
    this.sky = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.sky);
    // Scroll verticale minimo della camera (barca contro la riva nord): gli strati
    // sono posizionati per combaciare con l'orizzonte in quel punto.
    const sRef = Math.max(0, lake.lakeTop + 12 - WORLD.cameraOffsetY - SH / 2);
    const layer = (key, f, overlap, depth) =>
      this.add.image(0, lake.horizonBase + overlap - sRef * (1 - f), key)
        .setOrigin(0, 1).setScrollFactor(f).setDepth(depth);
    layer('bg_far', PARALLAX.far, -14, DEPTH.far);
    layer('bg_mid', PARALLAX.mid, 4, DEPTH.mid);
    layer('bg_near', PARALLAX.near, 58, DEPTH.near);

    this.clouds = Array.from({ length: 7 }, (_, i) => {
      const span = SW + (lake.width - SW) * PARALLAX.clouds;
      return this.add.image(Math.random() * span, 14 + Math.random() * 40 + sRef * PARALLAX.clouds, 'atlas', `cloud_${i % 3}`)
        .setScrollFactor(PARALLAX.clouds).setDepth(DEPTH.clouds).setData('speed', 2 + Math.random() * 4).setData('span', span);
    });

    // --- Acqua -----------------------------------------------------------------
    const bb = lake.bbox;
    this.waterImg = this.add.image(bb.x, bb.y, 'water').setOrigin(0).setDepth(DEPTH.water);
    const mask = this.make.image({ x: bb.x, y: bb.y, key: 'lake_mask', add: false }).setOrigin(0).createBitmapMask();
    this.wavesA = this.add.tileSprite(bb.x, bb.y, bb.w, bb.h, 'waves_a').setOrigin(0).setDepth(DEPTH.waves).setAlpha(0.6).setMask(mask);
    this.wavesB = this.add.tileSprite(bb.x, bb.y, bb.w, bb.h, 'waves_b').setOrigin(0).setDepth(DEPTH.waves + 1).setAlpha(0.45).setMask(mask);
    const foam = this.add.image(bb.x, bb.y, 'foam').setOrigin(0).setDepth(DEPTH.foam);
    this.tweens.add({ targets: foam, alpha: 0.45, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // --- Terra, molo, decorazioni ------------------------------------------------
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(DEPTH.ground);
    this.add.image(lake.dock.x - 3, lake.dock.y, 'dock').setOrigin(0).setDepth(DEPTH.dock);
    for (const d of lake.decor) {
      const o = d.anim
        ? this.add.sprite(d.x, d.y, 'atlas', d.frame).play({ key: d.anim, startFrame: Phaser.Math.Between(0, 2), delay: Math.random() * 800 })
        : this.add.image(d.x, d.y, 'atlas', d.frame);
      o.setOrigin(0.5, 1).setDepth(d.y);
    }

    // --- Barca -----------------------------------------------------------------
    this.boat = new Boat(this, lake.spawn.x, lake.spawn.y, lake);
    cam.startFollow(this.boat.sprite, true, 0.1, 0.1);
    cam.setFollowOffset(0, WORLD.cameraOffsetY);

    // --- Luce del giorno ------------------------------------------------------------
    this.light = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.light).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.glow = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD);

    // Debug: ?timescale=20 nell'URL fa scorrere la giornata 20 volte più veloce.
    const timeScale = Number(new URLSearchParams(window.location.search).get('timescale')) || 1;
    this.dayCycle = new DayCycle(BALANCE.day, timeScale);
    this.sunsetShown = false;

    this.ambient = new Ambient(this, lake);

    // --- Pesca -----------------------------------------------------------------
    this.schools = new FishSchools(this, lake, this.level.schools);
    if (new URLSearchParams(window.location.search).has('debug'))
      this.debugG = this.add.graphics().setDepth(3900);
    this.canoes = new Canoes(this, lake, this.schools, this.level.canoes);
    this.weather = new Weather(this, lake, weatherFromUrl(this.level.weather));

    // --- Interfaccia ---------------------------------------------------------------
    this.hud = new Hud(this, { day: this.day, level: this.level });
    this.msg = new MessageBox(this);
    this.fishing = new Fishing(this, this.boat, this.schools, this.level);

    // --- Guardiapesca e fine giornata ---------------------------------------------
    this.warden = new Warden(this, lake, this.level.warden);
    this.wardenIndicator = new WardenIndicator(this);
    this.inspecting = false;
    this.ending = false;
    this.lateTimer = 0;
    this.zPressed = pressed(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z));
    const d = lake.dock;
    this.dockTip = { x: d.x + d.w / 2, y: d.y };
    this.dockPrompt = pixelText(this, 0, 0, 'Z: ATTRACCA E TORNA A CASA', UI.accent).setOrigin(0.5, 1).setDepth(3300).setVisible(false);
    this.limitWarned = { perch: false, trout: false };
    // Schermata d'apertura: la giornata parte quando si chiude.
    // (se si arriva dalla jeep la scheda è già stata mostrata nella DriveScene)
    const startHint = () => {
      this.intro = null;
      if (this.day === 1) this.msg.show(['FRECCE: GUIDA.  S: TIRA FUORI LA CANNA.', 'CERCA LE BOLLICINE SULL\'ACQUA!'], 6000);
    };
    if (data?.fromDrive) startHint();
    else this.intro = new DayIntro(this, this.level, startHint);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.pPressed = pressed(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P));
    this.escPressed = pressed(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC));
    audio.music('lake');
    this.events.once('shutdown', () => audio.engine(0));

    // Transizione d'ingresso: dissolvenza + leggero zoom.
    cam.fadeIn(900, 14, 20, 32);
    cam.setZoom(1.08);
    this.tweens.add({ targets: cam, zoom: 1, duration: 1200, ease: 'Sine.out' });

    this.applyAtmosphere(0);
  }

  update(time, delta) {
    this.boat.locked = this.fishing.lineOut || this.inspecting || this.ending || !!this.intro;
    this.fishing.frozen = this.inspecting || this.ending || !!this.intro;
    this.boat.update(this.cursors, time, delta);
    audio.engine(this.ending ? 0 : 0.12 + Math.min(1, this.boat.speed / BALANCE.boat.maxSpeed) * 0.88, 'boat');
    if ((this.pPressed() || this.escPressed()) && !this.ending) PauseScene.open(this);
    this.schools.update(time, delta);
    this.fishing.update(time, delta);
    this.canoes.update(time, delta);
    if (this.debugG) this.schools.drawDebug(this.debugG);
    this.updateWarden(time, delta);
    this.updateDock(delta);

    this.wavesA.tilePositionX = time * 0.006;
    this.wavesA.tilePositionY = Math.sin(time / 2200) * 3;
    this.wavesB.tilePositionX = -time * 0.004;
    this.wavesB.tilePositionY = Math.cos(time / 2600) * 2;

    for (const c of this.clouds) {
      c.x += (c.getData('speed') * delta) / 1000;
      if (c.x > c.getData('span') + 60) c.x = -60;
    }

    if (!this.intro) this.dayCycle.update(delta);
    const atmo = this.applyAtmosphere(time);
    this.ambient.update(time, delta, atmo);
    this.weather.update(time);

    if (this.dayCycle.ended && !this.sunsetShown) {
      this.sunsetShown = true;
      this.msg.show(["IL SOLE E' TRAMONTATO: SEI IN RITARDO!", `TORNA AL MOLO, HAI ${BALANCE.endOfDay.lateGraceSec} SECONDI.`], 0);
    }
    if (this.dayCycle.ended && !this.ending) {
      this.lateTimer += delta / 1000;
      if (this.lateTimer > BALANCE.endOfDay.lateGraceSec) this.endDay('dark');
    }
    this.hud.update({ ...this.fish, clock: this.dayCycle.clockText, t: atmo.t });
  }

  // --- Guardiapesca --------------------------------------------------------------

  updateWarden(time, delta) {
    const ev = this.warden.update(time, this.ending || this.intro ? 0 : delta, this.boat);
    this.wardenIndicator.update(time, this.warden, this.boat);
    if (this.ending) return;
    if (ev === 'spotted') {
      audio.sfx('siren');
      audio.music('chase');
      this.msg.show(['IL GUARDIAPESCA TI HA VISTO!', 'STA ARRIVANDO PER UN CONTROLLO...'], 3500);
    } else if (ev === 'lost') {
      audio.music('lake');
      this.msg.show(['IL GUARDIAPESCA HA PERSO LE TUE TRACCE.'], 2600);
    } else if (ev === 'inspect') {
      this.startInspection();
    }
  }

  /** Il guardiapesca è arrivato: si ferma tutto e conta i pesci. */
  startInspection() {
    this.inspecting = true;
    this.fishing.cancel();
    this.fishing.frozen = true;
    this.boat.vx = this.boat.vy = 0;
    this.msg.show(['CONTROLLO DEL GUARDIAPESCA!', `CONTA I PESCI: ${this.fish.perch} PERSICI, ${this.fish.trout} TROTE...`], 0);

    this.time.delayedCall(BALANCE.warden.inspectSec * 1000, () => {
      const L = BALANCE.legalLimits;
      const over = this.fish.perch > L.perch || this.fish.trout > L.trout;
      if (over) {
        audio.jingle('gameover');
        this.msg.show(['SEI OLTRE IL LIMITE DI LEGGE!', 'PESCATO SEQUESTRATO E MULTA. GAME OVER.'], 0);
        this.cameras.main.shake(300, 0.006);
        this.time.delayedCall(2600, () => this.endDay('gameover'));
      } else {
        this.msg.show(['TUTTO IN REGOLA.', 'BUONA PESCA, LELE!'], 2600);
        audio.sfx('ok');
        audio.music('lake');
        this.warden.release();
        this.inspecting = false;
        this.fishing.frozen = false;
      }
    });
  }

  // --- Rientro al molo e fine giornata ----------------------------------------------

  updateDock() {
    const near = Math.hypot(this.boat.x - this.dockTip.x, this.boat.y - this.dockTip.y) < BALANCE.endOfDay.dockRange;
    const canDock = near && !this.inspecting && !this.ending && !this.fishing.lineOut;
    this.dockPrompt.setVisible(canDock).setPosition(Math.round(this.boat.x), Math.round(this.boat.y - 34));
    const z = this.zPressed();
    if (canDock && z) { audio.sfx('confirm'); this.endDay('dock'); }
  }

  /** reason: 'dock' (rientro), 'dark' (giornata finita fuori tempo), 'gameover'. */
  endDay(reason) {
    if (this.ending) return;
    this.ending = true;
    this.fishing.cancel();
    this.fishing.frozen = true;
    this.dockPrompt.setVisible(false);
    const onTime = reason === 'dock' && !this.dayCycle.ended;
    if (reason === 'dark') this.msg.show(["E' BUIO: LA GIORNATA E' FINITA.", 'LELE TORNA A CASA SENZA BONUS.'], 0);
    if (reason === 'dock') this.msg.show(['LELE TORNA ALLA RAMPA.', onTime ? 'RIENTRO PUNTUALE: BONUS!' : 'RIENTRO IN RITARDO.'], 0);
    const cam = this.cameras.main;
    this.time.delayedCall(reason === 'gameover' ? 200 : 1600, () => {
      cam.fadeOut(900, 14, 20, 32);
      const info = { day: this.day, campaign: this.campaign, fish: { ...this.fish }, reason, onTime };
      // rientro al molo: si carica la barca e si riparte in jeep; altrimenti dritti al riepilogo
      cam.once('camerafadeoutcomplete', () => reason === 'dock'
        ? this.scene.start('DriveScene', { ...info, mode: 'depart', t: this.dayCycle.t })
        : this.scene.start('SummaryScene', info));
    });
  }

  /** Usata da Fishing: il punto è nella zona di divieto di una canoa? */
  isNoFishZone(x, y) {
    return this.canoes.isNoFishZone(x, y);
  }

  /** Chiamata da Fishing quando un pesce finisce in barca. */
  onFishCaught(species) {
    this.fish[species]++;
    this.hud.pulse(species);
    const lim = BALANCE.legalLimits[species];
    if (this.fish[species] > lim && !this.limitWarned[species]) {
      this.limitWarned[species] = true;
      this.time.delayedCall(1200, () => audio.sfx('warn'));
      this.time.delayedCall(1200, () =>
        this.msg.show([`ATTENZIONE: OLTRE IL LIMITE DI ${lim} ${species === 'trout' ? 'TROTE' : 'PERSICI'}!`, 'SE TI CONTROLLA IL GUARDIAPESCA...'], 4500));
    }
  }

  applyAtmosphere() {
    const a = this.dayCycle.sample();
    const { width: SW, height: SH } = this.scale;

    this.sky.clear().fillGradientStyle(a.skyTop, a.skyTop, a.skyBottom, a.skyBottom, 1).fillRect(0, 0, SW, SH);
    this.light.clear().fillGradientStyle(a.lightTop, a.lightTop, a.lightBottom, a.lightBottom, 1).fillRect(0, 0, SW, SH);

    // Bagliore caldo: a destra al mattino (est), a sinistra la sera (ovest).
    const morning = a.t < 0.5;
    const aL = morning ? 0 : a.glowAlpha, aR = morning ? a.glowAlpha : 0;
    this.glow.clear().fillGradientStyle(a.glow, a.glow, a.glow, a.glow, aL, aR, aL * 0.3, aR * 0.3).fillRect(0, 0, SW, SH);

    this.waterImg.setTint(a.water);
    for (const c of this.clouds) c.setTint(a.cloud);
    return a;
  }
}
