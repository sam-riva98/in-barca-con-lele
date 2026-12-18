// Branchi di pesci invisibili. Si vedono solo dalle bollicine (e da qualche anellino) in
// superficie. Ogni branco ha posizione, raggio, specie e numero di pesci; si sposta piano
// e sparisce quando è esaurito. Dopo un po' (respawnSec) un nuovo branco della stessa
// specie compare altrove.

import Phaser from 'phaser';

const BUBBLE_DEPTH = -461;

export class FishSchools {
  /**
   * @param scene  LakeScene
   * @param lake   mondo generato (LakeMap)
   * @param cfg    level.schools (vedi config/levels.js)
   */
  constructor(scene, lake, cfg) {
    this.scene = scene;
    this.lake = lake;
    this.cfg = cfg;
    this.list = [];
    this.bubbles = scene.add.group();
    this.spawnAll();
  }

  // Un punto è buono per un branco se è acqua abbastanza lontana dalla riva.
  goodSpot(x, y, r) {
    const { lake } = this;
    const i = Math.floor(y) * lake.width + Math.floor(x);
    return lake.isWater(x, y) && lake.distIn[i] > Math.max(24, r * 0.9);
  }

  spawnAll() {
    const troutCount = Math.round(this.cfg.count * this.cfg.troutShare);
    for (let i = 0; i < this.cfg.count; i++) this.spawnOne(i < troutCount);
  }

  /** Aggiunge un branco in un punto libero (lontano dal molo e dagli altri branchi). */
  spawnOne(trout, avoid = null) {
    const { cfg, lake } = this;
    const dock = lake.dock;
    for (let tries = 0; tries < 600; tries++) {
      const [rMin, rMax] = trout ? cfg.troutRadius : cfg.perchRadius;
      const r = Phaser.Math.Between(rMin, rMax);
      const x = Math.random() * lake.width, y = Math.random() * lake.height;
      if (!this.goodSpot(x, y, r)) continue;
      if (Math.hypot(x - (dock.x + dock.w / 2), y - dock.y) < 110) continue; // non subito al molo
      if (avoid && Math.hypot(x - avoid.x, y - avoid.y) < 200) continue;     // non dove c'era prima
      if (this.list.some((s) => s.count > 0 && Math.hypot(s.x - x, s.y - y) < cfg.minDistance)) continue;
      const [nMin, nMax] = trout ? cfg.troutFish : cfg.perchFish;
      const school = {
        species: trout ? 'trout' : 'perch',
        x, y, r,
        count: Phaser.Math.Between(nMin, nMax),
        tx: x, ty: y,
        nextBubble: Math.random() * 600,
        nextRing: 1000 + Math.random() * 3000,
        nextWander: 0,
        speed: cfg.driftSpeed,
      };
      this.list.push(school);
      return school;
    }
    return null;
  }

  /** Il branco (con pesci) che contiene il punto, o null. */
  at(x, y) {
    let best = null, bestD = Infinity;
    for (const s of this.list) {
      if (s.count <= 0) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d <= s.r && d < bestD) { best = s; bestD = d; }
    }
    return best;
  }

  /** Un pesce è stato preso: il branco perde un pesce. */
  take(school) {
    school.count--;
  }

  /** Il pesce è scappato: il branco si allontana spaventato. */
  spook(school, fromX, fromY, dist) {
    const ang = Math.atan2(school.y - fromY, school.x - fromX) + (Math.random() - 0.5);
    for (let k = 0; k < 8; k++) {
      const tx = school.x + Math.cos(ang) * dist, ty = school.y + Math.sin(ang) * dist;
      if (this.goodSpot(tx, ty, school.r)) { school.tx = tx; school.ty = ty; school.speed = this.cfg.driftSpeed * 6; return; }
      dist *= 0.7;
    }
  }

  update(time, delta) {
    const dt = delta / 1000;
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    for (const s of [...this.list]) {
      if (s.count <= 0) {
        // branco esaurito: dopo respawnSec ne compare uno nuovo da un'altra parte
        if (!this.cfg.respawnSec) continue;
        s.respawnAt ??= time + this.cfg.respawnSec * 1000;
        if (time >= s.respawnAt) {
          this.list.splice(this.list.indexOf(s), 1);
          this.spawnOne(s.species === 'trout', s);
        }
        continue;
      }

      // Movimento lento verso un punto vicino, scelto ogni tanto.
      s.nextWander -= delta;
      const dx = s.tx - s.x, dy = s.ty - s.y, dist = Math.hypot(dx, dy);
      if (dist < 2 && s.nextWander <= 0) {
        s.speed = this.cfg.driftSpeed;
        s.nextWander = 3000 + Math.random() * 5000;
        const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
        const tx = s.x + Math.cos(a) * d, ty = s.y + Math.sin(a) * d;
        if (this.goodSpot(tx, ty, s.r)) { s.tx = tx; s.ty = ty; }
      } else if (dist >= 2) {
        const step = Math.min(dist, s.speed * dt);
        s.x += (dx / dist) * step;
        s.y += (dy / dist) * step;
      }

      // Bollicine solo se il branco è vicino all'inquadratura.
      if (s.x < view.x - 60 || s.x > view.right + 60 || s.y < view.y - 60 || s.y > view.bottom + 60) continue;
      s.nextBubble -= delta;
      if (s.nextBubble <= 0) {
        // i branchi più numerosi fanno più bollicine; le trote un po' meno
        const base = s.species === 'trout' ? 620 : 420;
        s.nextBubble = base * (0.6 + Math.random() * 0.8) / Math.min(1.6, 0.6 + s.count * 0.12);
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * s.r * 0.75;
        this.bubble(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.7);
      }
      s.nextRing -= delta;
      if (s.nextRing <= 0) {
        s.nextRing = 2200 + Math.random() * 3000;
        const r = this.scene.add.sprite(s.x + (Math.random() - 0.5) * s.r, s.y + (Math.random() - 0.5) * s.r * 0.6, 'atlas', 'ring_0')
          .setDepth(BUBBLE_DEPTH).setAlpha(0.55).setScale(0.7).play('ring');
        r.once('animationcomplete', () => r.destroy());
      }
    }
  }

  bubble(x, y) {
    const b = this.bubbles.get(Math.round(x), Math.round(y), 'atlas', 'bubble_0');
    if (!b) return;
    b.setActive(true).setVisible(true).setDepth(BUBBLE_DEPTH).setAlpha(0.9);
    b.play('bubble');
    b.once('animationcomplete', () => this.bubbles.killAndHide(b));
  }

  /** Disegna i branchi (debug: ?debug nell'URL). */
  drawDebug(g) {
    g.clear();
    for (const s of this.list) {
      if (s.count <= 0) continue;
      g.lineStyle(1, s.species === 'trout' ? 0xff7090 : 0xffe060, 0.8).strokeCircle(s.x, s.y, s.r);
    }
  }
}
