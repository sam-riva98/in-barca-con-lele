// Canoe: attraversano il lago da un punto A vicino alla riva a un punto B dall'altra parte,
// si fermano un po' e ripartono. Attorno a ognuna c'è una zona in cui non si può pescare
// (cerchio tratteggiato rosso sull'acqua): un lancio lì non vale e i pesci scappano.
// Anche i branchi che la canoa attraversa si spostano spaventati.

import Phaser from 'phaser';

const VIEW = {
  right: { origin: [0.5, 19 / 24] },
  left: { origin: [0.5, 19 / 24] },
  down: { origin: [0.5, 21 / 26] },
  up: { origin: [0.5, 21 / 26] },
};
const ZONE_DEPTH = -459;
const SQUASH = 0.62; // la zona è disegnata in prospettiva, come il cono del guardiapesca

export class Canoes {
  /**
   * @param cfg level.canoes: { count, speed, zoneRadius, restSec, firstAfterSec }
   */
  constructor(scene, lake, schools, cfg) {
    this.scene = scene;
    this.lake = lake;
    this.schools = schools;
    this.cfg = cfg;
    this.list = [];
    this.g = scene.add.graphics().setDepth(ZONE_DEPTH);
    this.spots = this.findShoreSpots();
    for (let i = 0; i < cfg.count; i++) this.add(i);
  }

  /** Punti in acqua vicino alla riva (da dove partono e dove arrivano le canoe). */
  findShoreSpots() {
    const L = this.lake, pts = [];
    const dock = L.dock;
    for (let k = 0; k < 3000 && pts.length < 40; k++) {
      const x = Math.floor(Math.random() * L.width), y = Math.floor(Math.random() * L.height);
      if (!L.isWater(x, y)) continue;
      const d = L.distIn[y * L.width + x];
      if (d < 16 || d > 30) continue;
      if (Math.hypot(x - dock.x, y - dock.y) < 90) continue;
      if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < 60)) continue;
      pts.push({ x, y });
    }
    return pts;
  }

  /** Un punto lontano da (x, y), così la canoa attraversa il lago. */
  farSpot(x, y) {
    const far = this.spots.filter((p) => Math.hypot(p.x - x, p.y - y) > 380);
    return Phaser.Utils.Array.GetRandom(far.length ? far : this.spots);
  }

  add(i) {
    const a = Phaser.Utils.Array.GetRandom(this.spots);
    const c = {
      x: a.x, y: a.y,
      heading: 0, speed: 0, stuck: 0,
      target: this.farSpot(a.x, a.y),
      // le canoe entrano in scena una alla volta, non tutte all'alba
      state: 'rest',
      rest: this.cfg.firstAfterSec + i * 25 + Math.random() * 10,
      facing: null,
      lastWake: 0,
    };
    c.heading = Math.atan2(c.target.y - c.y, c.target.x - c.x);
    c.sprite = this.scene.add.sprite(c.x, c.y, 'atlas', 'canoe_right_0').setVisible(false);
    c.shadow = this.scene.add.image(c.x, c.y, 'atlas', 'boat_shadow_h').setScale(0.8, 0.7).setDepth(-470).setVisible(false);
    c.active = false;
    this.list.push(c);
  }

  fits(x, y) {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      if (!this.lake.isWater(x + Math.cos(ang) * 12, y + Math.sin(ang) * 4)) return false;
    }
    return true;
  }

  /** Il punto (x, y) è dentro la zona di divieto di una canoa? */
  isNoFishZone(x, y) {
    const R = this.cfg.zoneRadius;
    return this.list.some((c) => c.active && Math.hypot(x - c.x, (y - c.y) / SQUASH) < R);
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    for (const c of this.list) {
      if (c.state === 'rest') {
        c.speed = Math.max(0, c.speed - 30 * dt);
        c.rest -= dt;
        if (c.rest <= 0) {
          c.state = 'go';
          if (!c.active) { c.active = true; c.sprite.setVisible(true).setAlpha(0); c.shadow.setVisible(true); this.scene.tweens.add({ targets: c.sprite, alpha: 1, duration: 800 }); }
        }
      } else {
        this.steer(c, dt);
        if (Math.hypot(c.target.x - c.x, c.target.y - c.y) < 12 || c.stuck > 2) {
          c.state = 'rest';
          c.stuck = 0;
          const [a, b] = this.cfg.restSec;
          c.rest = a + Math.random() * (b - a);
          c.target = this.farSpot(c.x, c.y);
        }
      }
      if (c.active) {
        this.spookSchools(c, time);
        this.render(c, time);
      }
    }
    this.drawZones(time);
  }

  steer(c, dt) {
    const want = Math.atan2(c.target.y - c.y, c.target.x - c.x);
    c.heading += Phaser.Math.Clamp(Phaser.Math.Angle.Wrap(want - c.heading), -1.6 * dt, 1.6 * dt);
    c.speed += Phaser.Math.Clamp(this.cfg.speed - c.speed, -40 * dt, 20 * dt);
    const step = c.speed * dt;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const h = c.heading + off;
      const nx = c.x + Math.cos(h) * step, ny = c.y + Math.sin(h) * step;
      if (this.fits(nx, ny)) { c.x = nx; c.y = ny; if (off) c.heading += off * 0.2; c.stuck = 0; return; }
    }
    c.stuck += dt;
  }

  spookSchools(c, time) {
    const R = this.cfg.zoneRadius;
    for (const s of this.schools.list) {
      if (s.count <= 0 || (s.spookedUntil ?? 0) > time) continue;
      if (Math.hypot(s.x - c.x, (s.y - c.y) / SQUASH) < R + s.r * 0.5) {
        this.schools.spook(s, c.x, c.y, 90);
        s.spookedUntil = time + 3000;
      }
    }
  }

  render(c, time) {
    const cs = Math.cos(c.heading), sn = Math.sin(c.heading);
    const dir = Math.abs(cs) >= Math.abs(sn) * 0.9 ? (cs > 0 ? 'right' : 'left') : sn > 0 ? 'down' : 'up';
    if (dir !== c.facing) {
      c.facing = dir;
      c.sprite.setOrigin(...VIEW[dir].origin).play(`canoe_${dir}`);
      c.shadow.setFrame(dir === 'right' || dir === 'left' ? 'boat_shadow_h' : 'boat_shadow_v');
    }
    // ferma sulla riva: pagaia immobile
    c.sprite.anims.timeScale = c.state === 'go' ? 1 : 0.15;
    const rx = Math.round(c.x), ry = Math.round(c.y);
    c.sprite.setPosition(rx, ry).setDepth(c.y + 3);
    c.shadow.setPosition(rx, ry + 1);
    if (c.speed > 10 && time - c.lastWake > 160) {
      c.lastWake = time;
      const w = this.scene.add.sprite(c.x - cs * 16, c.y - sn * 5 + 1, 'atlas', 'wake_0').setDepth(-465).setScale(0.8).play('wake');
      this.scene.tweens.add({ targets: w, alpha: 0, duration: 800, onComplete: () => w.destroy() });
    }
  }

  /** Cerchi tratteggiati (in rotazione lenta) attorno alle canoe. */
  drawZones(time) {
    const g = this.g.clear();
    const R = this.cfg.zoneRadius;
    const pulse = 0.45 + Math.sin(time / 400) * 0.12;
    for (const c of this.list) {
      if (!c.active) continue;
      const a = c.sprite.alpha;
      g.fillStyle(0xff5a4a, 0.07 * a).fillEllipse(c.x, c.y, R * 2, R * 2 * SQUASH);
      const n = 28, rot = time / 3000;
      g.fillStyle(0xff7a6a, pulse * a);
      for (let i = 0; i < n; i += 1) {
        if (i % 2) continue;
        const t = rot + (i / n) * Math.PI * 2;
        g.fillRect(Math.round(c.x + Math.cos(t) * R), Math.round(c.y + Math.sin(t) * R * SQUASH), 2, 1);
        const t2 = t + 0.06;
        g.fillRect(Math.round(c.x + Math.cos(t2) * R), Math.round(c.y + Math.sin(t2) * R * SQUASH), 2, 1);
      }
    }
  }
}
