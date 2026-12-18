// Sfondo in parallasse dietro la riva nord: montagne lontane innevate, colline con
// malga e campanile, fila di abeti scuri. Ogni strato è una texture larga quanto serve
// per il suo fattore di parallasse.

import { RAMP as R } from '../palette.js';
import { PixelBuffer, makeNoise, mulberry32, bayer, mix } from '../gfx/PixelBuffer.js';

// Fattori di parallasse (0 = fermo come il cielo, 1 = si muove col mondo).
export const PARALLAX = { clouds: 0.06, far: 0.15, mid: 0.35, near: 0.6 };

const HAZE = 0xb4c6e2; // foschia azzurrina delle montagne lontane

function layerWidth(screenW, worldW, f) {
  return Math.ceil(screenW + (worldW - screenW) * f) + 16;
}

// Catena di picchi triangolari: versante sinistro in luce, destro in ombra, divisi da una
// cresta irregolare; neve sulle cime; foschia verso il basso. `veil` schiarisce (catene lontane).
function peakRange(b, n, rng, { minH, maxH, gapMin, gapMax, veil, seedX }) {
  const H = b.h, w = b.w;
  const peaks = [];
  for (let x = -30 + rng() * 20; x < w + 40; x += gapMin + rng() * (gapMax - gapMin))
    peaks.push({ x, h: minH + rng() * (maxH - minH), s: 0.75 + rng() * 0.55, snow: 12 + rng() * 16 });
  for (let x = 0; x < w; x++) {
    // il picco "davanti" in questa colonna è quello con la superficie più alta
    let best = null, bestTop = H;
    for (const p of peaks) {
      const t = H - (p.h - Math.abs(x - p.x) * p.s);
      if (t < bestTop) { bestTop = t; best = p; }
    }
    if (!best) continue;
    const apexY = H - best.h;
    const top = Math.round(bestTop + (n(x * 0.25, seedX) - 0.5) * 3);
    for (let y = Math.max(0, top); y < H; y++) {
      const depth = y - apexY;
      const wiggle = (n(y * 0.12, best.x * 0.1 + seedX) - 0.5) * 8 * Math.min(1, depth / 30);
      const lit = x < best.x + wiggle;
      const snowy = depth < best.snow + (n(x * 0.15, y * 0.1 + seedX) - 0.5) * 12;
      let c;
      if (snowy) c = lit ? R.snow[2] : R.snow[0];
      else {
        c = lit ? R.mtnFar[2] : R.mtnFar[0];
        if (n(x * 0.35 + y * 0.18, y * 0.05 + seedX) > 0.7) c = lit ? R.mtnFar[1] : mix(R.mtnFar[0], 0x1a1030, 0.2); // canaloni
      }
      const haze = Math.max(0, (y - H * 0.45) / (H * 0.55));
      if (bayer(x, y) < haze * 0.85) c = mix(c, HAZE, 0.45);
      if (veil) c = mix(c, HAZE, veil);
      b.set(x, y, c);
    }
  }
}

function farMountains(w) {
  const b = new PixelBuffer(w, 130);
  const n = makeNoise(301);
  const rng = mulberry32(302);
  peakRange(b, n, rng, { minH: 70, maxH: 104, gapMin: 40, gapMax: 70, veil: 0.45, seedX: 3 });   // catena lontana
  peakRange(b, n, rng, { minH: 34, maxH: 82, gapMin: 34, gapMax: 64, veil: 0, seedX: 9 });       // catena davanti
  return b;
}

function house(b, x, y, wallRamp, roofRamp, w = 9, h = 6) {
  b.rect(x, y, w, h, wallRamp[1]);
  b.rect(x, y, 1, h, wallRamp[2]);
  b.rect(x + w - 1, y, 1, h, wallRamp[0]);
  for (let i = 0; i < 4; i++) b.rect(x - 1 + i, y - 1 - i, w + 2 - i * 2, 1, i % 2 ? roofRamp[1] : roofRamp[2]);
  b.rect(x + 2, y + 2, 2, 2, R.trunk[0]);
}

function midHills(w) {
  const H = 110;
  const b = new PixelBuffer(w, H);
  const n = makeNoise(411);
  const rng = mulberry32(412);
  const top = new Float32Array(w);
  for (let x = 0; x < w; x++) top[x] = H - (14 + n.fbm(x * 0.006, 2.5, 3) * 52);
  for (let x = 0; x < w; x++) {
    const slope = (top[Math.min(w - 1, x + 3)] - top[Math.max(0, x - 3)]) / 6;
    for (let y = Math.floor(top[x]); y < H; y++) {
      const bay = bayer(x, y);
      const meadow = n(x * 0.02 + 10, y * 0.03) > 0.62 && y - top[x] < 30;
      const lit = -slope * 1.5 + (n(x * 0.15, y * 0.15) - 0.5) * 0.8;
      let c = meadow ? R.mtnMid[3] : lit > 0.3 ? R.mtnMid[2] : lit < -0.3 ? R.mtnMid[0] : R.mtnMid[1];
      if (!meadow && bay < 0.18 && rng() < 0.5) c = R.mtnMid[0]; // bosco "a puntini"
      if (bay < Math.max(0, (y - 70) / 40) * 0.6) c = mix(c, HAZE, 0.25);
      b.set(x, y, c);
    }
  }
  // Malga (casetta di legno su un prato) e paesino con campanile.
  const malgaX = Math.floor(w * 0.28), mY = Math.floor(top[malgaX]) + 7;
  house(b, malgaX, mY, [R.trunk[0], R.trunk[1], R.trunk[2]], [R.rock[0], R.rock[1], R.rock[2]], 10, 6);
  b.rect(malgaX + 6, mY - 5, 1, 2, R.rock[0]);
  for (let i = 0; i < 14; i++) b.set(malgaX - 8 + i * 2, mY + 7, R.trunk[1]); // staccionata

  const cx = Math.floor(w * 0.66), cY = Math.floor(top[cx]) + 12;
  house(b, cx - 14, cY + 3, R.wall, R.roof);
  house(b, cx + 9, cY + 4, R.wall, R.roof, 8, 5);
  // chiesa + campanile
  b.rect(cx - 2, cY + 1, 10, 7, R.wall[1]);
  b.rect(cx - 2, cY + 1, 1, 7, R.wall[2]);
  for (let i = 0; i < 4; i++) b.rect(cx - 3 + i, cY - i, 12 - i * 2, 1, R.roof[1 + (i % 2)]);
  b.rect(cx + 7, cY - 12, 4, 20, R.wall[1]);
  b.rect(cx + 7, cY - 12, 1, 20, R.wall[2]);
  b.rect(cx + 10, cY - 12, 1, 20, R.wall[0]);
  b.rect(cx + 8, cY - 9, 2, 3, R.trunk[0]); // cella campanaria
  for (let i = 0; i < 6; i++) b.rect(cx + 9 - Math.floor(i / 2.5), cY - 18 + i, 1 + Math.floor(i / 1.25), 1, i < 2 ? R.roof[2] : R.roof[0]);
  b.set(cx + 9, cY - 19, R.sun[1]); // croce dorata
  return b;
}

function nearTrees(w) {
  const H = 90;
  const b = new PixelBuffer(w, H);
  const rng = mulberry32(509);
  const base = 34;
  b.rect(0, base, w, H - base, R.mtnNear[0]);
  for (let x = -6; x < w + 6; x += 3 + Math.floor(rng() * 5)) {
    const h = 14 + Math.floor(rng() * 22), hw = 3 + rng() * 3;
    const ty = base - h + Math.floor(rng() * 6);
    for (let y = ty; y < base + 4; y++) {
      const half = Math.min(hw, ((y - ty) / h) * hw * 1.3);
      for (let xx = Math.round(x - half); xx <= Math.round(x + half); xx++) {
        const rel = (xx - x) / Math.max(1, half);
        b.set(xx, y, rel < -0.3 ? R.mtnNear[2] : rel > 0.4 ? R.mtnNear[0] : R.mtnNear[1]);
      }
    }
    b.set(x, ty, R.mtnNear[3]);
  }
  for (let y = base; y < H; y++)
    for (let x = 0; x < w; x++) if (bayer(x, y) < 0.12 && rng() < 0.5) b.set(x, y, R.mtnNear[1]);
  return b;
}

/** Crea le texture 'bg_far', 'bg_mid', 'bg_near' e ne restituisce le misure. */
export function createBackdropTextures(scene, screenW, worldW) {
  const far = farMountains(layerWidth(screenW, worldW, PARALLAX.far));
  const mid = midHills(layerWidth(screenW, worldW, PARALLAX.mid));
  const near = nearTrees(layerWidth(screenW, worldW, PARALLAX.near));
  far.toTexture(scene, 'bg_far');
  mid.toTexture(scene, 'bg_mid');
  near.toTexture(scene, 'bg_near');
  return { far: far.h, mid: mid.h, near: near.h };
}
