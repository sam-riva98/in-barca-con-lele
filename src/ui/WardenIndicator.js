// Freccia sul bordo dello schermo che indica il guardiapesca quando è fuori campo
// ma si sta avvicinando. Gialla di norma, rossa (e più veloce) quando ti insegue.

import { UI } from '../palette.js';
import { BALANCE } from '../config/balance.js';
import { HUD_DEPTH } from './Hud.js';

const M = 14; // margine dal bordo

export class WardenIndicator {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setScrollFactor(0).setDepth(HUD_DEPTH + 1);
    this.icon = scene.add.image(0, 0, 'atlas', 'warden_down_0').setScrollFactor(0).setDepth(HUD_DEPTH + 2)
      .setScale(0.5).setVisible(false);
  }

  update(time, warden, boat) {
    const g = this.g.clear();
    const cam = this.scene.cameras.main;
    const { width: SW, height: SH } = this.scene.scale;
    const view = cam.worldView;
    const onScreen = view.contains(warden.x, warden.y - 10);
    const dist = Math.hypot(warden.x - boat.x, warden.y - boat.y);
    const chasing = warden.state === 'chase';
    if (onScreen || (dist > BALANCE.warden.indicatorRange && !chasing)) { this.icon.setVisible(false); return; }

    // direzione dal centro dello schermo verso il guardiapesca, bloccata sul bordo
    const cx = SW / 2, cy = SH / 2;
    const dx = warden.x - (view.x + view.width / 2), dy = warden.y - (view.y + view.height / 2);
    const k = Math.min((cx - M) / Math.abs(dx || 1e-6), (cy - M) / Math.abs(dy || 1e-6));
    const x = cx + dx * k, y = cy + dy * k;
    const a = Math.atan2(dy, dx);

    const blink = 0.55 + 0.45 * Math.abs(Math.sin(time / (chasing ? 110 : 280)));
    const col = chasing ? UI.bad : UI.accent;
    g.fillStyle(UI.panel, 0.8).fillCircle(x, y, 9);
    g.lineStyle(1, col, blink).strokeCircle(x, y, 9);
    // punta della freccia verso l'esterno
    const tip = (r, da) => [x + Math.cos(a + da) * r, y + Math.sin(a + da) * r];
    const [ax, ay] = tip(15, 0), [bx, by] = tip(10, 0.5), [ex, ey] = tip(10, -0.5);
    g.fillStyle(col, blink).fillTriangle(ax, ay, bx, by, ex, ey);
    this.icon.setVisible(true).setPosition(Math.round(x), Math.round(y + 3));
  }
}
