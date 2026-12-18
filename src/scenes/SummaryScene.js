// Riepilogo della giornata: esito, cassa con i pesci, punteggio e scelta del prossimo passo.
//
// Esiti:  gameover (guardiapesca sopra il limite) | failed (meno del minimo) | passed

import Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { getLevel } from '../config/levels.js';
import { UI } from '../palette.js';
import { pixelText } from '../ui/PixelFont.js';
import { audio } from '../systems/Audio.js';
import { recordScore, setProgress, load } from '../systems/Save.js';

function panel(scene, x, y, w, h, alpha = UI.panelAlpha) {
  const g = scene.add.graphics();
  g.fillStyle(UI.panel, alpha).fillRoundedRect(x, y, w, h, 6);
  g.lineStyle(1, UI.border, 1).strokeRoundedRect(x + 0.5, y + 0.5, w - 1, h - 1, 6);
  return g;
}

/** Calcola esito e punteggio (usato anche dai test dalla console). */
export function scoreDay({ day, fish, reason, onTime }) {
  const level = getLevel(day);
  const total = fish.perch + fish.trout;
  const P = BALANCE.species;
  const perchPts = fish.perch * P.perch.points;
  const troutPts = fish.trout * P.trout.points;
  const S = BALANCE.score, L = BALANCE.legalLimits;
  const outcome = reason === 'gameover' ? 'gameover' : total < level.minFish ? 'failed' : 'passed';
  const legal = fish.perch <= L.perch && fish.trout <= L.trout;
  const bonus = onTime && outcome !== 'gameover' ? S.onTimeBonus : 0;
  const fullBonus = outcome === 'passed' && legal && total >= level.maxRecommended ? S.fullTargetBonus : 0;
  const clearBonus = outcome === 'passed' ? S.dayClearBonus * day : 0;
  const score = outcome === 'gameover' ? 0 : perchPts + troutPts + bonus + fullBonus + clearBonus;
  return { level, total, perchPts, troutPts, bonus, fullBonus, clearBonus, outcome, score, legal };
}

export class SummaryScene extends Phaser.Scene {
  constructor() {
    super('SummaryScene');
  }

  create(data) {
    const { width: SW, height: SH } = this.scale;
    const r = scoreDay(data);
    this.data_ = data;
    const { fish } = data;

    // --- Sfondo: cielo del crepuscolo con le montagne ---------------------------
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x1b2348, 0x1b2348, 0xd9825b, 0xd9825b, 1).fillRect(0, 0, SW, SH);
    this.add.image(-40, SH + 10, 'bg_far').setOrigin(0, 1).setTint(0x9a7f9a);
    this.add.image(-120, SH + 30, 'bg_mid').setOrigin(0, 1).setTint(0x5a5a78);
    this.add.rectangle(0, 0, SW, SH, 0x0e1420, 0.45).setOrigin(0);

    // --- Titolo -------------------------------------------------------------------------
    const T = {
      passed: ['GIORNATA SUPERATA!', UI.good],
      failed: ['OBIETTIVO MANCATO', UI.warn],
      gameover: ['GAME OVER', UI.bad],
    }[r.outcome];
    pixelText(this, SW / 2, 14, `GIORNO ${data.day}`, UI.dim).setOrigin(0.5, 0);
    const title = pixelText(this, SW / 2, 26, T[0], T[1]).setOrigin(0.5, 0).setScale(2);
    title.setAlpha(0).y -= 6;
    this.tweens.add({ targets: title, alpha: 1, y: title.y + 6, duration: 500, ease: 'Back.out' });
    const sub = {
      passed: `HAI PESCATO ${r.total} PESCI (MINIMO ${r.level.minFish}).`,
      failed: `SOLO ${r.total} PESCI: NE SERVIVANO ALMENO ${r.level.minFish}.`,
      gameover: 'IL GUARDIAPESCA TI HA BECCATO OLTRE IL LIMITE.',
    }[r.outcome];
    pixelText(this, SW / 2, 48, sub, UI.text).setOrigin(0.5, 0);

    // --- Cassa con i pesci (a sinistra) ---------------------------------------------
    panel(this, 16, 66, 196, 150);
    const crateX = 114, crateY = 192;
    this.add.image(crateX, crateY, 'atlas', 'crate').setOrigin(0.5, 1);
    const icons = [
      ...Array(Math.min(fish.perch, 40)).fill('icon_perch'),
      ...Array(Math.min(fish.trout, 12)).fill('icon_trout'),
    ];
    Phaser.Utils.Array.Shuffle(icons);
    // mucchio di pesci che cadono nella cassa uno dopo l'altro
    icons.forEach((frame, i) => {
      const row = Math.floor(i / 8), col = i % 8;
      const tx = crateX - 26 + col * 7 + (row % 2) * 3 + Phaser.Math.Between(-1, 1);
      const ty = crateY - 34 - row * 4 + Phaser.Math.Between(-1, 1);
      const fsh = this.add.image(tx, ty - 60, 'atlas', frame).setAngle(Phaser.Math.Between(-30, 30)).setAlpha(0)
        .setFlipX(Math.random() < 0.5).setDepth(10 + i);
      this.tweens.add({ targets: fsh, y: ty, alpha: 1, delay: 300 + i * 45, duration: 320, ease: 'Bounce.out' });
    });
    if (r.outcome === 'gameover') {
      const stamp = pixelText(this, crateX, 120, 'SEQUESTRATO', UI.bad).setOrigin(0.5).setScale(2).setAngle(-12)
        .setDepth(200).setAlpha(0);
      this.tweens.add({ targets: stamp, alpha: 1, scale: { from: 3.5, to: 2 }, delay: 300 + icons.length * 45, duration: 260, ease: 'Quad.in',
        onComplete: () => this.cameras.main.shake(150, 0.004) });
    }
    if (icons.length === 0) pixelText(this, crateX, 110, 'CASSA VUOTA...', UI.dim).setOrigin(0.5);

    // --- Punteggio (a destra) ---------------------------------------------------------
    panel(this, 224, 66, 240, 150);
    const L = BALANCE.legalLimits;
    const go = r.outcome === 'gameover';
    const rows = [
      ['icon_perch', `PERSICI  ${fish.perch} X ${BALANCE.species.perch.points}`, r.perchPts, fish.perch > L.perch],
      ['icon_trout', `TROTE  ${fish.trout} X ${BALANCE.species.trout.points}`, r.troutPts, fish.trout > L.trout],
      [null, data.onTime ? 'RIENTRO PUNTUALE' : go ? 'RIENTRO' : 'RIENTRO IN RITARDO', r.bonus, false],
      [null, `OBIETTIVO PIENO (${r.level.maxRecommended})`, r.fullBonus, false],
      [null, `GIORNO SUPERATO`, r.clearBonus, false],
    ];
    rows.forEach(([icon, label, pts, over], i) => {
      const y = 74 + i * 13;
      if (icon) this.add.image(236, y + 3, 'atlas', icon).setOrigin(0, 0.5);
      pixelText(this, icon ? 256 : 236, y, label, over ? UI.bad : pts || icon ? UI.text : UI.dim);
      pixelText(this, 452, y, go ? '-' : `+${pts}`, go || !pts ? UI.dim : UI.accent).setOrigin(1, 0);
    });
    if (!r.legal)
      pixelText(this, 236, 140, `OLTRE IL LIMITE (${L.perch} PERSICI, ${L.trout} TROTE)`, UI.bad);

    // barra obiettivo (tacca = minimo, fine barra = obiettivo pieno)
    const by = 152, bw = 216;
    pixelText(this, 236, by, `PESCI  ${r.total}   MINIMO ${r.level.minFish}`, UI.dim);
    const g = this.add.graphics();
    const fill = Math.min(1, r.total / r.level.maxRecommended);
    const target = { w: 0 };
    this.tweens.add({ targets: target, w: fill * bw, duration: 900, delay: 300, ease: 'Quad.out',
      onUpdate: () => {
        g.clear().fillStyle(UI.barBg, 1).fillRoundedRect(236, by + 11, bw, 4, 2);
        g.fillStyle(r.total >= r.level.minFish ? UI.good : UI.warn, 1).fillRoundedRect(236, by + 11, Math.max(2, target.w), 4, 2);
        const mx = 236 + (r.level.minFish / r.level.maxRecommended) * bw;
        g.fillStyle(UI.text, 1).fillRect(Math.round(mx), by + 9, 1, 8);
        g.lineStyle(1, UI.border, 1).lineBetween(236, 178, 452, 178);
      } });

    // totale del giorno che conta fino al punteggio
    pixelText(this, 236, 190, 'PUNTEGGIO', UI.text);
    const scoreTxt = pixelText(this, 452, 186, '0', UI.accent).setOrigin(1, 0).setScale(2);
    const counter = { v: 0 };
    this.tweens.add({ targets: counter, v: r.score, duration: 1200, delay: 500, ease: 'Quad.out',
      onUpdate: () => {
        const v = String(Math.round(counter.v));
        if (v !== scoreTxt.text && Math.round(counter.v) % 5 === 0) audio.sfx('tick');
        scoreTxt.setText(v);
      } });

    // totale della partita: si somma solo se il giorno è superato
    const campaign = data.campaign ?? 0;
    const newTotal = campaign + (r.outcome === 'passed' ? r.score : 0);
    pixelText(this, crateX, 203, `TOTALE PARTITA  ${newTotal}`, r.outcome === 'passed' ? UI.accent : UI.dim).setOrigin(0.5, 0);

    // --- salvataggio: da dove riprendere e record ----------------------------------------
    const prevBest = load().best.score;
    if (r.outcome === 'passed') setProgress(data.day + 1, newTotal);
    else setProgress(data.day, campaign);
    const isRecord = r.outcome === 'passed' && recordScore(newTotal, data.day);
    audio.jingle(r.outcome === 'passed' ? 'win' : r.outcome === 'gameover' ? 'gameover' : 'fail');
    if (isRecord) {
      const badge = pixelText(this, crateX, 74, prevBest > 0 ? 'NUOVO RECORD!' : 'PRIMO RECORD!', UI.accent)
        .setOrigin(0.5, 0).setScale(2).setDepth(300).setAlpha(0);
      this.tweens.add({ targets: badge, alpha: 1, duration: 300, delay: 1700, onStart: () => audio.jingle('record') });
      this.tweens.add({ targets: badge, y: 70, duration: 500, delay: 2000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    pixelText(this, SW - 8, SH - 10, 'ESC: MENU', UI.dim).setOrigin(1, 0)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.goMenu()); // tocco su telefono
    this.input.keyboard.on('keydown-ESC', () => this.goMenu());

    // --- Pulsanti ---------------------------------------------------------------------
    const next = data.day + 1;
    const choices = r.outcome === 'passed'
      ? [[`GIORNO ${next}`, next, newTotal], [`RIGIOCA GIORNO ${data.day}`, data.day, campaign]]
      : [[`RIPROVA GIORNO ${data.day}`, data.day, campaign], ['RICOMINCIA DAL GIORNO 1', 1, 0]];
    this.buttons = choices.map(([label, day, tot], i) => this.makeButton(SW / 2 + (i ? 82 : -82), 240, label, () => this.go(day, tot)));
    this.select(0);

    const kb = this.input.keyboard;
    kb.on('keydown-LEFT', () => { if (this.sel !== 0) audio.sfx('select'); this.select(0); });
    kb.on('keydown-RIGHT', () => { if (this.sel !== 1) audio.sfx('select'); this.select(1); });
    for (const k of ['SPACE', 'ENTER', 'Z']) kb.on(`keydown-${k}`, () => this.buttons[this.sel].action());

    this.cameras.main.fadeIn(700, 14, 20, 32);
    this.leaving = false;
  }

  makeButton(x, y, label, action) {
    const w = 152, h = 20;
    const g = this.add.graphics();
    const t = pixelText(this, x, y, label).setOrigin(0.5);
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    const b = { g, t, x, y, w, h, action };
    zone.on('pointerover', () => this.select(this.buttons.indexOf(b)));
    zone.on('pointerdown', action);
    return b;
  }

  select(i) {
    this.sel = i;
    this.buttons.forEach((b, j) => {
      const on = i === j;
      b.g.clear().fillStyle(on ? UI.accent : UI.panel, on ? 1 : 0.85).fillRoundedRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 5);
      b.g.lineStyle(1, on ? 0xffffff : UI.border, 1).strokeRoundedRect(b.x - b.w / 2 + 0.5, b.y - b.h / 2 + 0.5, b.w - 1, b.h - 1, 5);
      b.t.setTint(on ? UI.panel : UI.text).setDropShadow(1, 1, 0x0a0e18, on ? 0 : 0.75);
    });
  }

  goMenu() {
    if (this.leaving) return;
    this.leaving = true;
    audio.sfx('back');
    this.cameras.main.fadeOut(500, 14, 20, 32);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('MenuScene'));
  }

  go(day, campaign) {
    if (this.leaving) return;
    audio.sfx('confirm');
    this.leaving = true;
    this.cameras.main.fadeOut(600, 14, 20, 32);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('DriveScene', { day, campaign }));
  }
}
