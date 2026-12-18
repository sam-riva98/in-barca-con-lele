// Il guardiapesca: barca verde con lampeggiante che fa il giro del lago passando per
// una serie di punti (con piccole deviazioni casuali e soste). Ha un cono di visuale
// visibile sull'acqua: se Lele ci entra, il guardiapesca lo raggiunge e fa il controllo.
//
// Stati: patrol -> pause -> patrol ...;  chase (ti ha visto) -> inspect (controllo)
// -> patrol (con un periodo di "tregua" in cui non ti ferma di nuovo).

import Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';

const ORIGIN = [0.5, 26 / 32];
const SHADOW = { right: 'boat_shadow_h', left: 'boat_shadow_h', up: 'boat_shadow_v', down: 'boat_shadow_v' };
const CONE_DEPTH = -458;

export class Warden {
  constructor(scene, lake, cfg) {
    this.scene = scene;
    this.lake = lake;
    this.cfg = cfg; // dal livello: speed, pauseSec, detour
    this.route = this.buildRoute();
    this.wp = Phaser.Math.Between(0, this.route.length - 1);
    const start = this.route[this.wp];
    this.x = start.x;
    this.y = start.y;
    this.heading = 0;
    this.speed = 0;
    this.state = 'patrol';
    this.cooldown = 0;
    this.stuck = 0;
    this.chaseTime = 0;
    this.facing = null;
    this.lastWake = 0;
    this.nextTarget();

    this.cone = scene.add.graphics().setDepth(CONE_DEPTH);
    this.shadow = scene.add.image(this.x, this.y, 'atlas', 'boat_shadow_h').setDepth(-470);
    this.sprite = scene.add.sprite(this.x, this.y, 'atlas', 'warden_right_0').setOrigin(...ORIGIN);
    this.alert = scene.add.image(0, 0, 'atlas', 'exclaim').setVisible(false).setDepth(3200);
    this.setFacing('right');
  }

  // --- Percorso -----------------------------------------------------------------

  /** Punti del giro: un anello attorno al centro del lago, ben lontano dalle rive. */
  buildRoute() {
    const L = this.lake, W = L.width;
    const cx = L.bbox.x + L.bbox.w / 2, cy = L.bbox.y + L.bbox.h / 2;
    const pts = [];
    const N = 10;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      // dal largo verso il centro: il primo punto con abbastanza acqua attorno
      for (let f = 0.78; f > 0.2; f -= 0.04) {
        const x = Math.round(cx + Math.cos(a) * L.bbox.w * 0.5 * f);
        const y = Math.round(cy + Math.sin(a) * L.bbox.h * 0.5 * f);
        if (L.isWater(x, y) && L.distIn[y * W + x] > 34) { pts.push({ x, y }); break; }
      }
    }
    return pts;
  }

  nextTarget() {
    this.wp = (this.wp + 1) % this.route.length;
    const p = this.route[this.wp];
    const d = this.cfg.detour;
    // piccola deviazione casuale, solo se resta in acqua aperta
    for (let i = 0; i < 6; i++) {
      const x = Math.round(p.x + Phaser.Math.Between(-d, d)), y = Math.round(p.y + Phaser.Math.Between(-d, d) * 0.6);
      if (this.lake.isWater(x, y) && this.lake.distIn[y * this.lake.width + x] > 24) { this.target = { x, y }; return; }
    }
    this.target = { x: p.x, y: p.y };
  }

  // --- Movimento -------------------------------------------------------------------

  fits(x, y) {
    const { hitRx, hitRy } = BALANCE.boat;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      if (!this.lake.isWater(x + Math.cos(ang) * hitRx, y + Math.sin(ang) * hitRy)) return false;
    }
    return true;
  }

  /** Gira verso il bersaglio e avanza; se davanti c'è terra prova a scartare di lato. */
  steer(tx, ty, speed, dt) {
    const W = BALANCE.warden;
    const want = Math.atan2(ty - this.y, tx - this.x);
    const diff = Phaser.Math.Angle.Wrap(want - this.heading);
    this.heading += Phaser.Math.Clamp(diff, -W.turnRate * dt, W.turnRate * dt);
    this.speed += Phaser.Math.Clamp(speed - this.speed, -60 * dt, 40 * dt);

    const step = this.speed * dt;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const h = this.heading + off;
      const nx = this.x + Math.cos(h) * step, ny = this.y + Math.sin(h) * step;
      if (this.fits(nx, ny)) {
        this.x = nx; this.y = ny;
        if (off) this.heading += off * 0.2;
        this.stuck = 0;
        return;
      }
    }
    this.stuck += dt;
    this.speed *= 0.5;
  }

  setFacing(dir) {
    if (dir === this.facing) return;
    this.facing = dir;
    this.shadow.setFrame(SHADOW[dir]);
    this.sprite.play(`warden_${dir}`);
  }

  // --- Logica ------------------------------------------------------------------------

  /** Lele è dentro il cono di visuale? */
  sees(px, py) {
    const W = BALANCE.warden;
    // stessa prospettiva del disegno: il cono è "schiacciato" in verticale
    const dx = px - this.x, dy = (py - this.y) / 0.62;
    const d = Math.hypot(dx, dy);
    if (d > W.viewRange) return false;
    if (d < W.inspectDist) return true;
    return Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.heading)) <= Phaser.Math.DegToRad(W.viewHalfAngle);
  }

  /**
   * @param boat la barca di Lele
   * @returns 'spotted' quando ti vede, 'inspect' quando ti raggiunge, 'lost' se ti perde, altrimenti null
   */
  update(time, delta, boat) {
    const dt = Math.min(delta, 50) / 1000;
    const W = BALANCE.warden;
    let event = null;
    this.cooldown = Math.max(0, this.cooldown - dt);

    switch (this.state) {
      case 'patrol': {
        this.steer(this.target.x, this.target.y, this.cfg.speed, dt);
        if (Math.hypot(this.target.x - this.x, this.target.y - this.y) < 14) {
          this.state = 'pause';
          const [a, b] = this.cfg.pauseSec;
          this.pauseLeft = a + Math.random() * (b - a);
          this.lookAround = (Math.random() < 0.5 ? -1 : 1) * 0.5;
        } else if (this.stuck > 1.5) { this.stuck = 0; this.nextTarget(); }
        break;
      }
      case 'pause':
        // fermo, ma si guarda attorno ruotando lentamente
        this.speed = Math.max(0, this.speed - 50 * dt);
        this.heading += this.lookAround * dt;
        this.pauseLeft -= dt;
        if (this.pauseLeft <= 0) { this.state = 'patrol'; this.nextTarget(); }
        break;
      case 'chase': {
        this.chaseTime += dt;
        this.steer(boat.x, boat.y, W.chaseSpeed, dt);
        if (Math.hypot(boat.x - this.x, boat.y - this.y) < W.inspectDist) {
          this.state = 'inspect';
          this.speed = 0;
          event = 'inspect';
        } else if (this.chaseTime > W.giveUpSec) {
          event = 'lost';
          this.state = 'patrol';
          this.hideAlert();
          this.nextTarget();
        }
        break;
      }
      case 'inspect':
        // fermo accanto alla barca, rivolto verso Lele
        this.speed = 0;
        this.heading = Math.atan2(boat.y - this.y, boat.x - this.x);
        break;
      default:
        break;
    }

    if ((this.state === 'patrol' || this.state === 'pause') && this.cooldown <= 0 && this.sees(boat.x, boat.y)) {
      this.state = 'chase';
      this.chaseTime = 0;
      this.showAlert();
      event = 'spotted';
    }

    this.render(time);
    return event;
  }

  /** Controllo finito e in regola: riparte e per un po' non ti ferma più. */
  release() {
    this.state = 'patrol';
    this.cooldown = BALANCE.warden.cooldownSec;
    this.hideAlert();
    this.nextTarget();
  }

  showAlert() {
    this.alert.setVisible(true).setScale(0.2);
    this.scene.tweens.add({ targets: this.alert, scale: 1, duration: 220, ease: 'Back.out' });
  }

  hideAlert() {
    this.scene.tweens.killTweensOf(this.alert);
    this.alert.setVisible(false);
  }

  // --- Disegno -------------------------------------------------------------------------

  render(time) {
    // vista a 4 direzioni dalla prua
    const c = Math.cos(this.heading), s = Math.sin(this.heading);
    this.setFacing(Math.abs(c) >= Math.abs(s) * 0.9 ? (c > 0 ? 'right' : 'left') : s > 0 ? 'down' : 'up');
    this.sprite.anims.timeScale = 0.45 + Math.min(1, this.speed / 60) * 1.2;
    const rx = Math.round(this.x), ry = Math.round(this.y);
    this.sprite.setPosition(rx, ry).setDepth(this.y + 4);
    this.shadow.setPosition(rx, ry + 1);
    this.alert.setPosition(rx, ry - 40 + Math.round(Math.sin(time / 120) * 1.5));

    if (this.speed > 16 && time - this.lastWake > 90) {
      this.lastWake = time;
      const w = this.scene.add.sprite(this.x - c * 18, this.y - s * 6 + 2, 'atlas', 'wake_0').setDepth(-465).play('wake');
      this.scene.tweens.add({ targets: w, alpha: 0, duration: 900, onComplete: () => w.destroy() });
    }

    this.drawCone(time);
  }

  drawCone(time) {
    const W = BALANCE.warden;
    const g = this.cone.clear();
    if (this.state === 'inspect') return;
    const half = Phaser.Math.DegToRad(W.viewHalfAngle);
    const calm = this.cooldown > 0;
    const color = this.state === 'chase' ? 0xff6a5a : calm ? 0x9ad0ff : 0xfff1a8;
    const pulse = 0.16 + Math.sin(time / 260) * 0.04;
    // il cono parte dalla prua; tre "fasce" più chiare verso l'esterno per un look pixel
    const ox = this.x + Math.cos(this.heading) * 6, oy = this.y - 4 + Math.sin(this.heading) * 3;
    for (let band = 0; band < 3; band++) {
      const r = W.viewRange * (1 - band * 0.28);
      const pts = [new Phaser.Math.Vector2(ox, oy)];
      for (let i = 0; i <= 12; i++) {
        const a = this.heading - half + (i / 12) * half * 2;
        pts.push(new Phaser.Math.Vector2(ox + Math.cos(a) * r, oy + Math.sin(a) * r * 0.62));
      }
      g.fillStyle(color, (calm ? 0.05 : pulse * 0.55)).fillPoints(pts, true);
    }
    // bordo tratteggiato
    g.fillStyle(color, calm ? 0.25 : 0.6);
    for (const side of [-1, 1]) {
      const a = this.heading + side * half;
      for (let d = 10; d < W.viewRange; d += 6)
        g.fillRect(Math.round(ox + Math.cos(a) * d), Math.round(oy + Math.sin(a) * d * 0.62), 2, 1);
    }
  }
}
