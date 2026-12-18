// La jeep bianca di Lele con il carrello portabarca agganciato.
// La jeep si guida come la barca (inerzia, 4 viste); fuori strada è più lenta e
// non attraversa alberi né acqua. Il carrello segue il gancio come un rimorchio vero.

import { BALANCE } from '../config/balance.js';

const ORIGIN = { right: [0.5, 34 / 36], left: [0.5, 34 / 36], up: [0.5, 41 / 44], down: [0.5, 41 / 44] };
// gancio di traino rispetto al punto della jeep a terra
const HITCH = { right: [-31, -3], left: [31, -3], up: [0, 3], down: [0, -18] };
// origine del carrello: centro del pianale
const T_ORIGIN = { right: [27 / 60, 29 / 34], left: [33 / 60, 29 / 34], up: [0.5, 34 / 60], down: [0.5, 30 / 60] };

export class Jeep {
  constructor(scene, map, x, y, facing = 'up') {
    this.scene = scene;
    this.map = map;
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.driver = true;
    this.loaded = true;
    this.facing = null;
    this.sprite = scene.add.sprite(x, y, 'atlas', 'jeep_up_0');
    this.trailer = scene.add.image(x, y, 'atlas', 'trailer_full_up');
    this.shadow = scene.add.ellipse(x, y, 52, 10, 0x000000, 0.18);
    this.setFacing(facing);
    this.placeTrailerBehind();
  }

  get speed() { return Math.hypot(this.vx, this.vy); }

  setFacing(dir) {
    if (dir === this.facing) return;
    this.facing = dir;
    this.sprite.setOrigin(...ORIGIN[dir]);
    this.refreshFrame();
  }

  refreshFrame() {
    const key = `${this.driver ? 'jeep' : 'jeepe'}_${this.facing}`;
    if (this.driver) this.sprite.play(key, true);
    else this.sprite.stop().setFrame(`${key}_0`);
  }

  setDriver(on) { this.driver = on; this.refreshFrame(); }

  setLoaded(on) { this.loaded = on; this.trailerFrame(this.tFacing ?? this.facing); }

  hitch() {
    const h = HITCH[this.facing];
    return [this.x + h[0], this.y + h[1]];
  }

  /** Mette il carrello dritto dietro la jeep (inizio scena, parcheggio). */
  placeTrailerBehind() {
    const [hx, hy] = this.hitch();
    const L = BALANCE.drive.trailerLength;
    const d = { right: [-1, 0], left: [1, 0], up: [0, 1], down: [0, -1] }[this.facing];
    this.tx = hx + d[0] * L;
    this.ty = hy + d[1] * L * 0.9;
    this.updateTrailer();
  }

  trailerFrame(dir) {
    this.tFacing = dir;
    this.trailer.setFrame(`trailer_${this.loaded ? 'full' : 'empty'}_${dir}`).setOrigin(...T_ORIGIN[dir]);
  }

  /** Il carrello viene trascinato: resta a distanza fissa dal gancio. */
  updateTrailer() {
    const [hx, hy] = this.hitch();
    const L = BALANCE.drive.trailerLength;
    let dx = hx - this.tx, dy = (hy - this.ty) / 0.9;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    this.tx = hx - dx * L;
    this.ty = hy - dy * L * 0.9;
    this.trailerFrame(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    this.trailer.setPosition(Math.round(this.tx), Math.round(this.ty)).setDepth(this.ty);
  }

  fits(x, y) {
    const { hitRx, hitRy } = BALANCE.drive;
    const m = this.map;
    if (x < 14 || x > m.width - 14 || y < 0 || y > m.height + 40) return false;
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      const px = x + Math.cos(ang) * hitRx, py = y - 4 + Math.sin(ang) * hitRy;
      if (m.isWater(px, py)) return false;
    }
    for (const c of m.colliders)
      if (((x - c.x) / (hitRx + c.r)) ** 2 + ((y - 4 - c.y) / (hitRy + c.r * 0.7)) ** 2 < 1) return false;
    return true;
  }

  /** Guida con le frecce (input = null per fermarla). */
  update(cursors, delta) {
    const b = BALANCE.drive;
    const dt = Math.min(delta, 50) / 1000;
    let ax = cursors ? (cursors.right.isDown ? 1 : 0) - (cursors.left.isDown ? 1 : 0) : 0;
    let ay = cursors ? (cursors.down.isDown ? 1 : 0) - (cursors.up.isDown ? 1 : 0) : 0;
    if (ax && ay) { ax *= Math.SQRT1_2; ay *= Math.SQRT1_2; }
    const brake = (v, a) => (a ? v + a * b.acceleration * dt : Math.sign(v) * Math.max(0, Math.abs(v) - b.drag * dt));
    this.vx = brake(this.vx, ax);
    this.vy = brake(this.vy, ay);
    const max = b.maxSpeed * (this.map.isRoad(this.x, this.y) ? 1 : b.offroadFactor);
    const sp = this.speed;
    if (sp > max) { const k = Math.max(max / sp, 1 - 3 * dt); this.vx *= k; this.vy *= k; }

    const nx = this.x + this.vx * dt;
    if (this.fits(nx, this.y)) this.x = nx; else this.vx *= -0.2;
    const ny = this.y + this.vy * dt;
    if (this.fits(this.x, ny)) this.y = ny; else this.vy *= -0.2;

    const h = ax > 0 ? 'right' : ax < 0 ? 'left' : null;
    const v = ay > 0 ? 'down' : ay < 0 ? 'up' : null;
    if (h && v) { if (this.facing !== h && this.facing !== v) this.setFacing(h); }
    else if (h || v) this.setFacing(h || v);
    this.render();
  }

  render() {
    this.sprite.anims.timeScale = Math.min(1.4, this.speed / 50);
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y)).setDepth(this.y);
    const side = this.facing === 'left' || this.facing === 'right';
    this.shadow.setPosition(Math.round(this.x), Math.round(this.y) - 1).setSize(side ? 58 : 34, side ? 8 : 12).setDepth(-5);
    this.updateTrailer();
  }
}
