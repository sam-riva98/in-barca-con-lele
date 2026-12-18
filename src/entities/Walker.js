// Lele a piedi: cammina con le frecce sulla riva e sulla rampa (non in acqua,
// non attraverso alberi), con l'animazione a 4 direzioni.

import { BALANCE } from '../config/balance.js';

export class Walker {
  constructor(scene, map, x, y, facing = 'down') {
    this.scene = scene;
    this.map = map;
    this.x = x; this.y = y;
    this.facing = facing;
    this.blockers = []; // ellissi { x, y, rx, ry } da aggirare (jeep e carrello parcheggiati)
    this.sprite = scene.add.sprite(x, y, 'atlas', `lele_${facing}_0`).setOrigin(0.5, 1);
    this.shadow = scene.add.ellipse(x, y, 14, 4, 0x000000, 0.2).setDepth(-5);
    this.render(false);
  }

  fits(x, y) {
    const m = this.map;
    if (x < 6 || x > m.width - 6 || y < 4 || y > m.height - 4) return false;
    // sulla rampa si può scendere fin quasi all'acqua; altrove solo sulla terra
    if (m.isWater(x, y - 1) && !(m.onRamp(x, y) && y > m.ramp.y + 14)) return false;
    if (this.blockers.some((b) => ((x - b.x) / b.rx) ** 2 + ((y - b.y) / b.ry) ** 2 < 1)) return false;
    return !m.colliders.some((c) => ((x - c.x) / (c.r + 3)) ** 2 + ((y - c.y) / (c.r * 0.7 + 2)) ** 2 < 1);
  }

  update(cursors, delta) {
    const dt = Math.min(delta, 50) / 1000;
    let ax = (cursors.right.isDown ? 1 : 0) - (cursors.left.isDown ? 1 : 0);
    let ay = (cursors.down.isDown ? 1 : 0) - (cursors.up.isDown ? 1 : 0);
    if (ax && ay) { ax *= Math.SQRT1_2; ay *= Math.SQRT1_2; }
    const sp = BALANCE.drive.walkSpeed * dt;
    if (this.fits(this.x + ax * sp, this.y)) this.x += ax * sp;
    if (this.fits(this.x, this.y + ay * sp)) this.y += ay * sp;
    if (ax || ay) this.facing = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : ay > 0 ? 'down' : 'up';
    this.render(!!(ax || ay));
  }

  render(moving) {
    if (moving) this.sprite.play(`lele_walk_${this.facing}`, true);
    else this.sprite.stop().setFrame(`lele_${this.facing}_0`);
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y)).setDepth(this.y);
    this.shadow.setPosition(Math.round(this.x), Math.round(this.y));
  }

  dist(x, y) { return Math.hypot(this.x - x, this.y - y); }

  setVisible(v) { this.sprite.setVisible(v); this.shadow.setVisible(v); }
}
