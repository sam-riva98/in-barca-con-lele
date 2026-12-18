// Mappa dell'arrivo in jeep: una strada sterrata che sale nel bosco dal basso fino a una
// piazzola sulla riva del lago, con la rampa di cemento per il varo. Generata al pixel
// come il lago (deterministica con il seed).

import { RAMP as R } from '../palette.js';
import { PixelBuffer, makeNoise, mulberry32, bayer, mix } from '../gfx/PixelBuffer.js';

// Raggio di collisione (px) dei "tronchi" alla base delle decorazioni.
const COLLIDE = {
  pine_big: 6, pine_mid: 5, pine_small: 4, larch: 5, broadleaf: 6, bush: 5, rock_l: 7, rock_m: 4,
};

export function generateDriveMap(cfg) {
  const W = cfg.width, H = cfg.height;
  const noise = makeNoise(cfg.seed + 50);
  const noise2 = makeNoise(cfg.seed + 51);
  const rng = mulberry32(cfg.seed + 52);
  const rampX = W / 2;

  // --- riva: il lago occupa la parte alta
  const shoreY = (x) => Math.round(cfg.shoreY + Math.sin(x / 47) * 6 + (noise(x * 0.02, 3.3) - 0.5) * 14
    - Math.max(0, 1 - Math.abs(x - rampX) / 70) * 8); // piccola insenatura alla rampa
  const S0 = shoreY(rampX);

  // --- strada: serpentina dal basso fino alla piazzola
  const clearing = { x: rampX, y: S0 + 74, rx: 62, ry: 40 };
  const yTop = clearing.y + 10;
  const amp = (y) => Math.min(1, Math.max(0, (y - yTop) / 140)) * Math.min(1, Math.max(0, (H - y) / 60 + 0.4));
  const roadCx = (y) => rampX + Math.sin((y - yTop) / 115) * cfg.roadAmp * amp(y);
  const slope = (y) => (roadCx(y + 1) - roadCx(y - 1)) / 2;
  const roadW = cfg.roadWidth;
  const roadDist = (x, y) => (y < yTop - 6 ? 1e9 : Math.abs(x - roadCx(y)) / Math.sqrt(1 + slope(y) ** 2));
  const inClearing = (x, y) => ((x - clearing.x) / clearing.rx) ** 2 + ((y - clearing.y) / clearing.ry) ** 2 < 1;
  const ramp = { x: rampX - 13, y: S0 - 30, w: 26, h: 30 + (clearing.y - S0) - 20 };
  const onRamp = (x, y) => x >= ramp.x && x < ramp.x + ramp.w && y >= ramp.y && y < ramp.y + ramp.h;
  const isRoad = (x, y) => roadDist(x, y) < roadW / 2 || inClearing(x, y) || onRamp(x, y);
  const isWater = (x, y) => y < shoreY(Math.round(x));

  // --- terreno
  const ground = new PixelBuffer(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const sy = shoreY(x);
      const bay = bayer(x, y), r = rng();
      let c;
      if (y < sy) {
        // acqua: più chiara vicino alla riva, con un filo di schiuma
        const d = sy - y + (noise2(x * 0.05, y * 0.05) - 0.5) * 8;
        const k = d < 3 ? 6 : d < 10 ? 5 : d < 22 ? 4 : d < 40 ? 3 : d < 70 ? 2 : 1;
        c = R.water[k];
        if (d < 1.6 && noise2(x * 0.2, y * 0.2) > 0.35) c = R.foam[1];
        if (onRamp(x, y)) c = mix(R.concrete[0], R.water[k], 0.35 + Math.min(0.55, (sy - y) / 40));
      } else if (onRamp(x, y)) {
        c = (y - ramp.y) % 5 === 0 ? R.concrete[0] : x === ramp.x || x === ramp.x + ramp.w - 1 ? R.concrete[0] : R.concrete[r < 0.1 ? 0 : r < 0.6 ? 1 : 2];
      } else if (y < sy + 7 + noise2(x * 0.05, 1) * 4) {
        c = y < sy + 2 ? R.sand[1] : r < 0.08 ? R.sand[3] : R.sand[2];
      } else if (inClearing(x, y)) {
        c = r < 0.1 ? R.dirt[3] : r < 0.18 ? R.dirt[1] : R.dirt[2]; // ghiaia
        if (r > 0.97) c = R.rock[2];
      } else {
        const rd = roadDist(x, y);
        if (rd < roadW / 2) {
          if (rd < 2) c = bay < 0.5 ? R.grass[2] : R.dirt[2];
          else if (rd > 4 && rd < 7) c = R.dirt[0];
          else if (rd > roadW / 2 - 2) c = R.dirt[1];
          else c = r < 0.08 ? R.dirt[3] : r < 0.13 ? R.dirt[1] : R.dirt[2];
        } else {
          const g = noise.fbm(x * 0.012, y * 0.012, 2);
          const v = g * 3.4 + (r - 0.5) * 0.2;
          let k = Math.floor(v);
          if (v - k > 0.7 && (v - k - 0.7) / 0.3 > bay) k++;
          k = Math.max(0, Math.min(3, k));
          c = R.grass[k + 1];
          if (forest(x, y) > 0.55 && bay < 0.6) c = R.floor[Math.min(2, Math.max(0, k - 1))];
          if (rd < roadW / 2 + 2 && bay < 0.5) c = R.dirt[1]; // bordo della strada
          if (r < 0.025) c = mix(c, R.grass[4], 0.4);
        }
      }
      ground.set(x, y, c);
    }

  function forest(x, y) {
    const n = noise.fbm(x * 0.008 + 11, y * 0.008 + 5, 3);
    const edge = Math.max(0, 1 - Math.min(x, W - x) / 90);
    return Math.max(0, Math.min(1, (n - 0.35) * 2.2 + edge));
  }

  // --- decorazioni (alberi lontani dalla strada, cespugli, ciuffi, fiori)
  const decor = [], colliders = [];
  const blocked = (x, y, m) => roadDist(x, y) < roadW / 2 + m || inClearing(x, y) || y < shoreY(x) + 14
    || Math.abs(x - rampX) < 30 && y < clearing.y;
  const v2 = () => (rng() < 0.5 ? 0 : 1);
  const cell = 13;
  for (let gy = 0; gy < H + 20; gy += cell)
    for (let gx = -6; gx < W + 6; gx += cell) {
      const x = Math.floor(gx + rng() * cell), y = Math.floor(gy + rng() * cell);
      if (blocked(x, y, 22) || rng() > forest(x, y) * 0.95 + 0.06) continue;
      const r = rng();
      const frame = r < 0.3 ? `pine_big_${v2()}` : r < 0.6 ? `pine_mid_${v2()}` : r < 0.7 ? `pine_small_${v2()}`
        : r < 0.8 ? `larch_${v2()}` : r < 0.93 ? `broadleaf_${v2()}` : `bush_${v2()}`;
      decor.push({ frame, x, y });
    }
  for (let n = 0; n < 2600; n++) {
    const x = Math.floor(rng() * W), y = Math.floor(rng() * H);
    if (blocked(x, y, 3)) continue;
    const r = rng();
    if (r < 0.5) decor.push({ frame: `tuft${n % 2}_0`, anim: `tuft${n % 2}`, x, y });
    else if (r < 0.62) decor.push({ frame: `flowers_${n % 4}`, x, y });
    else if (r < 0.66) decor.push({ frame: rng() < 0.6 ? 'rock_s' : 'rock_m', x, y });
  }
  // canneto ai lati della rampa
  for (let n = 0; n < 160; n++) {
    const x = Math.floor(rng() * W);
    const y = shoreY(x) - 2 - Math.floor(rng() * 6);
    if (Math.abs(x - rampX) < 40 || rng() > 0.5) continue;
    decor.push({ frame: `reeds${n % 3}_0`, anim: `reeds${n % 3}`, x, y });
  }
  for (const d of decor) {
    const base = d.frame.replace(/_\d$/, '');
    if (COLLIDE[base]) colliders.push({ x: d.x, y: d.y - 2, r: COLLIDE[base] });
  }

  return {
    width: W, height: H, ground, decor, colliders,
    shoreY, S0, rampX, ramp, clearing, roadCx, yTop,
    isRoad, isWater, onRamp,
    // posizioni dell'arrivo e del varo
    start: { x: Math.round(roadCx(H - 80)), y: H - 80 },
    parked: { jeep: { x: rampX, y: clearing.y + 6 }, trailer: { x: rampX, y: S0 + 30 }, boat: { x: rampX, y: S0 - 16 } },
  };
}
