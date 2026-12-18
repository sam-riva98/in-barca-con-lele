// Pesca: canna (S), lancio caricato (tieni Spazio, rilascia), attesa, "!" e abboccata
// (Spazio in tempo), mini-gioco di recupero, cattura.
//
// Stati: stowed -> ready -> charging -> casting -> flying -> waiting -> bite -> reeling
//        e retrieving (il galleggiante torna alla canna) -> ready

import Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { RAMP, UI } from '../palette.js';
import { ReelMeter } from '../ui/ReelMeter.js';
import { pixelText } from '../ui/PixelFont.js';
import { pressed } from './Input.js';
import { audio } from './Audio.js';

const DIR = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };

// Posizione della mano (base) e della punta della canna per ogni vista della barca,
// in 4 pose del lancio. Coordinate relative al punto della barca sulla linea d'acqua.
const ROD = {
  right: { base: [-4, -9], rest: [10, -20], back: [-12, -16], up: [2, -24], forward: [16, -10], fishing: [17, -13] },
  down:  { base: [8, -8],  rest: [13, -24], back: [6, -26],   up: [12, -18], forward: [13, 2],   fishing: [13, -1] },
  up:    { base: [8, -8],  rest: [13, -24], back: [11, -2],   up: [12, -28], forward: [13, -30], fishing: [13, -28] },
};
const CAST_POSES = ['back', 'back', 'up', 'forward'];

export class Fishing {
  constructor(scene, boat, schools, level) {
    this.scene = scene;
    this.boat = boat;
    this.schools = schools;
    this.level = level;
    this.state = 'stowed';
    this.pose = 'rest';
    this.power = 0;
    this.powerDir = 1;
    this.school = null;
    this.species = null;
    this.hintShown = false;

    this.g = scene.add.graphics();       // canna e lenza
    this.ui = scene.add.graphics();      // barra di carica e mirino
    this.bobber = scene.add.sprite(0, 0, 'atlas', 'bobber_0').setOrigin(0.5, 0.8).setVisible(false);
    this.exclaim = scene.add.image(0, 0, 'atlas', 'exclaim').setVisible(false).setDepth(3200);
    this.meter = new ReelMeter(scene);

    const kb = scene.input.keyboard;
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.sPressed = pressed(this.keyS);
    this.spacePressed = pressed(this.keySpace);
  }

  /** La barca non si può muovere con la lenza in acqua. */
  get lineOut() {
    return ['casting', 'flying', 'waiting', 'bite', 'reeling', 'retrieving'].includes(this.state);
  }

  rodGeom() {
    const f = this.boat.facing;
    const flip = f === 'left' ? -1 : 1;
    const r = ROD[f === 'left' ? 'right' : f];
    const p = (o) => [this.boat.x + o[0] * flip, this.boat.y + o[1]];
    return { base: p(r.base), tip: p(r[this.pose]) };
  }

  landingPoint() {
    const d = DIR[this.boat.facing];
    const F = BALANCE.fishing;
    const dist = F.castMin + (F.castMax - F.castMin) * this.power;
    return [this.boat.x + d[0] * (dist + 14), this.boat.y + d[1] * dist];
  }

  msg(lines, ms = 2600) {
    this.scene.msg.show(lines, ms);
  }

  update(time, delta) {
    const dt = delta / 1000;
    const S = this.sPressed();
    const spaceDown = this.spacePressed();
    const spaceUp = Phaser.Input.Keyboard.JustUp(this.keySpace);
    const holding = this.keySpace.isDown;
    const F = BALANCE.fishing;
    // Durante il controllo del guardiapesca (o a fine giornata) i comandi sono bloccati.
    if (this.frozen) { this.draw(time); return; }

    switch (this.state) {
      case 'stowed':
        if (S) {
          this.state = 'ready';
          audio.sfx('rod');
          this.pose = 'rest';
          if (!this.hintShown) {
            this.hintShown = true;
            this.msg(['TIENI SPAZIO PER CARICARE, RILASCIA PER', 'LANCIARE. CERCA LE BOLLICINE!'], 5000);
          }
        }
        break;

      case 'ready':
        if (S) { this.state = 'stowed'; audio.sfx('rod'); }
        else if (spaceDown) { this.state = 'charging'; this.power = 0; this.powerDir = 1; }
        break;

      case 'charging':
        this.power += this.powerDir * F.chargePerSec * dt;
        this.chargeTick = (this.chargeTick ?? 0) + dt;
        if (this.chargeTick > 0.07) { this.chargeTick = 0; audio.sfx('charge', this.power); }
        if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        if (S) this.state = 'stowed';
        else if (spaceUp || !holding) this.startCast();
        break;

      case 'waiting':
        this.updateWaiting(time, dt);
        if (spaceDown || S) this.retrieve(S);
        break;

      case 'bite':
        if (this.canoeScare()) break;
        if (spaceDown) this.hook();
        else if (time > this.biteUntil) {
          audio.sfx('escape');
          this.msg(["TROPPO TARDI! IL PESCE HA MANGIATO", "L'ESCA ED E' SCAPPATO."]);
          this.fishEscaped();
        }
        break;

      case 'reeling': {
        const res = this.meter.update(dt, holding);
        // suono del mulinello: scatti più acuti con più tensione, "sforzo" vicino al limite
        this.reelTick = (this.reelTick ?? 0) + dt;
        if (holding && this.reelTick > 0.07) { this.reelTick = 0; audio.sfx('reel', this.meter.tension); }
        if (this.meter.tension > 0.9 && Math.random() < dt * 8) audio.sfx('strain', this.meter.tension);
        // il galleggiante si agita sott'acqua mentre il pesce tira
        this.bobber.x = this.bx + Math.sin(time / 60) * 1.5 + this.meter.zoneV * 4;
        if (res === 'caught') this.caught();
        else if (res) {
          this.meter.stop();
          audio.sfx(res === 'snap' ? 'snap' : 'escape');
          this.msg(res === 'snap' ? ['TROPPA TENSIONE: LA LENZA SI E\' SPEZZATA!'] : ['LA LENZA ERA TROPPO MOLLE:', 'IL PESCE SI E\' LIBERATO.']);
          this.fishEscaped();
        }
        break;
      }
      default:
        break;
    }
    this.draw(time);
  }

  /** Interrompe tutto (controllo del guardiapesca): niente pesce, la lenza torna su. */
  cancel() {
    if (this.state === 'reeling') this.meter.stop();
    this.hideExclaim();
    this.scene.tweens.killTweensOf(this.bobber);
    this.castEvent?.remove();
    this.flyTween?.stop();
    if (this.state !== 'stowed') { this.bobber.stop().setVisible(false); this.state = 'ready'; this.pose = 'rest'; }
    this.school = null;
  }

  // --- Lancio -----------------------------------------------------------------

  startCast() {
    audio.sfx('cast');
    this.state = 'casting';
    const [lx, ly] = this.landingPoint();
    this.target = { x: lx, y: ly };
    let i = 0;
    this.castEvent = this.scene.time.addEvent({
      delay: 70,
      repeat: CAST_POSES.length - 1,
      callback: () => {
        this.pose = CAST_POSES[i++];
        if (i === CAST_POSES.length) this.fly();
      },
    });
  }

  fly() {
    this.state = 'flying';
    const { tip } = this.rodGeom();
    const { x: tx, y: ty } = this.target;
    const h = 12 + Math.hypot(tx - tip[0], ty - tip[1]) * 0.25;
    this.bobber.setVisible(true).setFrame('bobber_0').setPosition(tip[0], tip[1]).setDepth(3000);
    const o = { p: 0 };
    this.flyTween = this.scene.tweens.add({
      targets: o,
      p: 1,
      duration: BALANCE.fishing.castFlightMs,
      ease: 'Sine.out',
      onUpdate: () => {
        this.bobber.setPosition(tip[0] + (tx - tip[0]) * o.p, tip[1] + (ty - tip[1]) * o.p - Math.sin(Math.PI * o.p) * h);
      },
      onComplete: () => this.land(),
    });
    this.pose = 'fishing';
  }

  land() {
    const { x, y } = this.target;
    this.bx = x; this.by = y;
    this.bobber.setPosition(x, y).setDepth(y);
    const lake = this.scene.lake;
    if (!lake.isWater(x, y)) {
      audio.sfx('clunk');
      this.msg(["LA LENZA E' FINITA A RIVA!", 'LANCIA IN ACQUA.']);
      this.retrieve();
      return;
    }
    this.ring(x, y);
    audio.sfx('plop');
    this.bobber.play('bobber_idle');

    // Zone dove non si può pescare (canoe, Fase 4): il lancio non vale e i pesci scappano.
    if (this.scene.isNoFishZone?.(x, y)) {
      this.msg(['QUI NON SI PUO\' PESCARE!', 'I PESCI SONO SCAPPATI.']);
      const s = this.schools.at(x, y);
      if (s) this.schools.spook(s, x, y, BALANCE.fishing.escapeSpookPx * 1.5);
      this.retrieve();
      return;
    }

    this.state = 'waiting';
    this.school = this.schools.at(x, y);
    const [a, b] = BALANCE.fishing.waitInSchool;
    this.biteAt = this.scene.time.now + (a + Math.random() * (b - a)) * 1000;
  }

  updateWaiting(time, dt) {
    if (this.canoeScare()) return;
    const s = this.school;
    if (s && (s.count <= 0 || Math.hypot(s.x - this.bx, s.y - this.by) > s.r * 1.3)) this.school = null;
    if (this.school) {
      if (time >= this.biteAt) this.bite(this.school.species);
    } else if (Math.random() < BALANCE.fishing.randomBitePerSec * dt) {
      this.bite(Math.random() < BALANCE.fishing.randomTroutShare ? 'trout' : 'perch');
    }
  }

  /** Una canoa è passata sopra il galleggiante: i pesci scappano e si ritira la lenza. */
  canoeScare() {
    if (!this.scene.isNoFishZone?.(this.bx, this.by)) return false;
    audio.sfx('escape');
    this.msg(['UNA CANOA HA SPAVENTATO I PESCI!', 'QUI NON SI PUO\' PESCARE.']);
    const s = this.school ?? this.schools.at(this.bx, this.by);
    if (s) this.schools.spook(s, this.bx, this.by, BALANCE.fishing.escapeSpookPx * 1.5);
    this.school = null;
    this.hideExclaim();
    this.retrieve();
    return true;
  }

  // --- Abboccata e recupero --------------------------------------------------

  bite(species) {
    audio.sfx('bite');
    this.state = 'bite';
    this.species = species;
    this.biteUntil = this.scene.time.now + BALANCE.species[species].biteWindowMs;
    this.bobber.stop().setFrame('bobber_2');
    this.ring(this.bx, this.by);
    this.exclaim.setVisible(true).setPosition(this.boat.x, this.boat.y - 40).setScale(0.2);
    this.scene.tweens.add({ targets: this.exclaim, scale: 1, duration: 220, ease: 'Back.out' });
    this.scene.tweens.add({ targets: this.exclaim, y: this.boat.y - 44, duration: 160, yoyo: true, repeat: -1 });
    this.scene.cameras.main.shake(120, 0.003);
  }

  hook() {
    audio.sfx('hook');
    this.state = 'reeling';
    this.hideExclaim();
    this.meter.start(this.species, this.level.fishDifficulty ?? 1);
    this.scene.msg.hide();
  }

  hideExclaim() {
    this.scene.tweens.killTweensOf(this.exclaim);
    this.exclaim.setVisible(false);
  }

  fishEscaped() {
    this.hideExclaim();
    if (this.school) this.schools.spook(this.school, this.bx, this.by, BALANCE.fishing.escapeSpookPx);
    this.retrieve();
  }

  caught() {
    audio.sfx('catch');
    this.boat.hop();
    this.meter.stop();
    const sp = this.species;
    if (this.school) this.schools.take(this.school);
    this.scene.onFishCaught(sp);

    // Il pesce salta dall'acqua alla barca.
    const fish = this.scene.add.image(this.bx, this.by, 'atlas', sp === 'trout' ? 'icon_trout' : 'icon_perch').setDepth(3100);
    if (this.boat.x < this.bx) fish.setFlipX(true);
    const o = { p: 0 }, sx = this.bx, sy = this.by;
    this.scene.tweens.add({
      targets: o, p: 1, duration: 650, ease: 'Sine.inOut',
      onUpdate: () => {
        fish.setPosition(sx + (this.boat.x - sx) * o.p, sy + (this.boat.y - 10 - sy) * o.p - Math.sin(Math.PI * o.p) * 26);
        fish.setAngle(Math.sin(o.p * 20) * 15);
      },
      onComplete: () => fish.destroy(),
    });
    this.boat.splash.emitParticleAt(this.bx, this.by, 6);
    this.ring(this.bx, this.by);

    const t = pixelText(this.scene, this.boat.x, this.boat.y - 36, `+1 ${BALANCE.species[sp].name}`, UI.accent)
      .setOrigin(0.5).setDepth(3300);
    this.scene.tweens.add({ targets: t, y: t.y - 16, alpha: 0, delay: 500, duration: 900, onComplete: () => t.destroy() });

    this.bobber.setVisible(false);
    this.retrieve(false, true);
  }

  /** Riporta il galleggiante alla canna. `stow` = rimetti via la canna alla fine. */
  retrieve(stow = false, instant = false) {
    this.state = 'retrieving';
    this.school = null;
    this.bobber.stop();
    const done = () => {
      this.bobber.setVisible(false);
      this.pose = 'rest';
      this.state = stow ? 'stowed' : 'ready';
    };
    if (instant || !this.bobber.visible) { this.scene.time.delayedCall(250, done); return; }
    const { tip } = this.rodGeom();
    this.scene.tweens.add({ targets: this.bobber, x: tip[0], y: tip[1], duration: 280, ease: 'Quad.in', onComplete: done });
  }

  ring(x, y) {
    const r = this.scene.add.sprite(x, y, 'atlas', 'ring_0').setDepth(-462).play('ring');
    r.once('animationcomplete', () => r.destroy());
  }

  // --- Disegno della canna, della lenza, della carica ------------------------

  draw(time) {
    const g = this.g.clear();
    const ui = this.ui.clear();
    if (this.state === 'stowed') return;

    const { base, tip } = this.rodGeom();
    const depth = this.boat.y + (this.boat.facing === 'up' ? 3 : 6);
    g.setDepth(depth);
    // canna: impugnatura scura, fusto, cimino chiaro
    g.lineStyle(1, RAMP.trunk[1], 1).lineBetween(base[0], base[1], tip[0], tip[1]);
    g.lineStyle(2, RAMP.motor[0], 1).lineBetween(base[0], base[1], base[0] + (tip[0] - base[0]) * 0.18, base[1] + (tip[1] - base[1]) * 0.18);
    g.fillStyle(RAMP.stripe[2], 1).fillRect(Math.round(tip[0]), Math.round(tip[1]), 1, 1);

    // lenza dalla punta al galleggiante (più tesa durante il recupero)
    if (this.bobber.visible) {
      const bx = this.bobber.x, by = this.bobber.y - 4;
      const sag = this.state === 'reeling' || this.state === 'bite' ? 0 : this.state === 'flying' ? 2 : 7;
      const c = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(tip[0], tip[1]),
        new Phaser.Math.Vector2((tip[0] + bx) / 2, Math.max(tip[1], by) + sag),
        new Phaser.Math.Vector2(bx, by)
      );
      g.lineStyle(1, 0xe8f0f8, 0.75).strokePoints(c.getPoints(14));
    }

    // carica: barretta sopra la barca e mirino dove cadrà il galleggiante
    if (this.state === 'charging') {
      const x = Math.round(this.boat.x - 14), y = Math.round(this.boat.y - 44);
      ui.setDepth(3300);
      ui.fillStyle(UI.panel, 0.85).fillRoundedRect(x - 1, y - 1, 30, 5, 2);
      ui.fillStyle(this.power > 0.85 ? UI.accent : UI.good, 1).fillRect(x, y, Math.max(1, Math.round(28 * this.power)), 3);
      const [lx, ly] = this.landingPoint();
      // mirino rosso se cade a riva o nella zona di una canoa
      const ok = this.scene.lake.isWater(lx, ly) && !this.scene.isNoFishZone?.(lx, ly);
      const c = ok ? 0xffffff : UI.bad;
      const blink = Math.floor(time / 200) % 2 ? 1 : 0.6;
      ui.fillStyle(c, blink);
      ui.fillRect(lx - 4, ly, 3, 1).fillRect(lx + 2, ly, 3, 1).fillRect(lx, ly - 3, 1, 2).fillRect(lx, ly + 2, 1, 2);
    }
  }
}
