// HUD: pannelli semitrasparenti arrotondati con pesci (barre verso il limite di legge),
// obiettivo del giorno (barra con tacche minimo / massimo consigliato) e orologio.

import { UI } from '../palette.js';
import { BALANCE } from '../config/balance.js';
import { pixelText, toFontText } from './PixelFont.js';

export const HUD_DEPTH = 10000;

function panel(scene, x, y, w, h) {
  const g = scene.add.graphics().setScrollFactor(0).setDepth(HUD_DEPTH);
  g.fillStyle(UI.panel, UI.panelAlpha).fillRoundedRect(x, y, w, h, 5);
  g.lineStyle(1, UI.border, 0.9).strokeRoundedRect(x + 0.5, y + 0.5, w - 1, h - 1, 5);
  return g;
}

export class Hud {
  constructor(scene, { day, level }) {
    this.scene = scene;
    this.level = level;
    const W = scene.scale.width;
    const fix = (o) => o.setScrollFactor(0).setDepth(HUD_DEPTH + 1);
    this.cache = {};

    // --- Pesci (in alto a sinistra)
    panel(scene, 6, 6, 128, 40);
    this.perchIcon = fix(scene.add.image(13, 11, 'atlas', 'icon_perch').setOrigin(0));
    this.troutIcon = fix(scene.add.image(13, 28, 'atlas', 'icon_trout').setOrigin(0));
    this.perchText = fix(pixelText(scene, 33, 12, ''));
    this.troutText = fix(pixelText(scene, 33, 29, ''));
    this.bars = fix(scene.add.graphics());

    // --- Obiettivo (al centro)
    const gx = Math.round(W / 2 - 75);
    panel(scene, gx, 6, 150, 30);
    fix(pixelText(scene, gx + 8, 11, 'OBIETTIVO', UI.dim));
    this.goalText = fix(pixelText(scene, gx + 64, 11, ''));
    this.goalBox = { x: gx + 8, y: 24, w: 134, h: 5 };

    // --- Orologio (in alto a destra)
    panel(scene, W - 96, 6, 90, 30);
    this.sunIcon = fix(scene.add.image(W - 87, 10, 'atlas', 'icon_sun').setOrigin(0));
    this.clockText = fix(pixelText(scene, W - 72, 12, ''));
    fix(pixelText(scene, W - 87, 24, `GIORNO ${day}`, UI.dim));
  }

  /** Piccolo "saltello" dell'icona quando prendi un pesce. */
  pulse(species) {
    const icon = species === 'trout' ? this.troutIcon : this.perchIcon;
    this.scene.tweens.add({ targets: icon, y: icon.y - 3, duration: 90, yoyo: true, repeat: 1 });
  }

  setText(obj, key, value, tint) {
    const k = `${value}|${tint}`;
    if (this.cache[key] === k) return;
    this.cache[key] = k;
    obj.setText(toFontText(value)).setTint(tint);
  }

  // Barra orizzontale arrotondata, colore che cambia vicino al limite.
  bar(g, x, y, w, h, value, max) {
    const f = Math.min(1, value / max);
    const c = value > max ? UI.bad : f >= 0.8 ? UI.warn : UI.good;
    g.fillStyle(UI.barBg, 1).fillRoundedRect(x, y, w, h, 2);
    if (f > 0) g.fillStyle(c, 1).fillRoundedRect(x, y, Math.max(h, Math.round(w * f)), h, 2);
  }

  update({ perch, trout, clock, t }) {
    const lim = BALANCE.legalLimits;
    this.setText(this.perchText, 'perch', `${perch}/${lim.perch}`, perch > lim.perch ? UI.bad : UI.text);
    this.setText(this.troutText, 'trout', `${trout}/${lim.trout}`, trout > lim.trout ? UI.bad : UI.text);
    const total = perch + trout;
    const { minFish, maxRecommended } = this.level;
    this.setText(this.goalText, 'goal', `${total} / ${minFish}`, total >= minFish ? UI.accent : UI.text);
    this.setText(this.clockText, 'clock', clock, UI.text);

    const key = `${perch}|${trout}`;
    if (this.cache.bars !== key) {
      this.cache.bars = key;
      const g = this.bars.clear();
      this.bar(g, 66, 14, 60, 4, perch, lim.perch);
      this.bar(g, 66, 31, 60, 4, trout, lim.trout);
      // obiettivo: fino al massimo consigliato, con tacche su minimo e consigliato
      const b = this.goalBox;
      const f = Math.min(1, total / maxRecommended);
      g.fillStyle(UI.barBg, 1).fillRoundedRect(b.x, b.y, b.w, b.h, 2);
      if (f > 0) g.fillStyle(total >= minFish ? UI.accent : UI.good, 1).fillRoundedRect(b.x, b.y, Math.max(b.h, Math.round(b.w * f)), b.h, 2);
      const mx = b.x + Math.round((b.w * minFish) / maxRecommended);
      g.fillStyle(UI.text, 1).fillRect(mx, b.y - 2, 1, b.h + 4);
      g.fillStyle(UI.dim, 1).fillRect(b.x + b.w - 1, b.y - 2, 1, b.h + 4);
    }

    const night = t > 0.97;
    const icon = night ? 'icon_moon' : 'icon_sun';
    if (this.sunIcon.frame.name !== icon) this.sunIcon.setFrame(icon);
  }
}
