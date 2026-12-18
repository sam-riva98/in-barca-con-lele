// Genera il mondo del lago al pixel (deterministico, dato il seed in config/world.js):
//  - maschera dell'acqua e distanze dalla riva
//  - immagini di terreno, acqua (fasce di profondità + riflessi), schiuma
//  - posizione di alberi, canneti, rocce, ciuffi d'erba
//  - molo, strada, punto di partenza della barca

import { RAMP as R } from '../palette.js';
import { PixelBuffer, makeNoise, mulberry32, bayer, mix, rgb } from '../gfx/PixelBuffer.js';

// Distanza approssimata (chamfer 3-4) da tutti i pixel "sorgente". Veloce: due passate.
function chamfer(W, H, src) {
  const d = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) d[i] = src[i] ? 0 : 1e9;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let v = d[i];
      if (v === 0) continue;
      if (x > 0) v = Math.min(v, d[i - 1] + 3);
      if (y > 0) {
        v = Math.min(v, d[i - W] + 3);
        if (x > 0) v = Math.min(v, d[i - W - 1] + 4);
        if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4);
      }
      d[i] = v;
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      let v = d[i];
      if (v === 0) continue;
      if (x < W - 1) v = Math.min(v, d[i + 1] + 3);
      if (y < H - 1) {
        v = Math.min(v, d[i + W] + 3);
        if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4);
        if (x > 0) v = Math.min(v, d[i + W - 1] + 4);
      }
      d[i] = v;
    }
  for (let i = 0; i < W * H; i++) d[i] /= 3;
  return d;
}

export function generateLake(cfg) {
  const W = cfg.width, H = cfg.height, L = cfg.lake;
  const noise = makeNoise(cfg.seed);
  const noise2 = makeNoise(cfg.seed + 1);
  const rng = mulberry32(cfg.seed);

  // --- 1. Forma del lago: ellisse deformata dal rumore.
  let water = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x - L.cx) / L.rx, dy = (y - L.cy) / L.ry;
      const f = dx * dx + dy * dy
        + (noise.fbm(x * 0.0035, y * 0.0035, 3) - 0.5) * L.wobble * 4
        + (noise2(x * 0.03, y * 0.03) - 0.5) * 0.035;
      if (f < 1) water[y * W + x] = 1;
    }
  for (const isl of L.islands)
    for (let y = Math.floor(isl.y - isl.r - 10); y <= isl.y + isl.r + 10; y++)
      for (let x = Math.floor(isl.x - isl.r - 10); x <= isl.x + isl.r + 10; x++)
        if (Math.hypot(x - isl.x, (y - isl.y) * 1.3) < isl.r + (noise2(x * 0.08, y * 0.08) - 0.5) * 14)
          water[y * W + x] = 0;

  // Solo l'acqua collegata al centro (niente pozzanghere isolate).
  {
    const keep = new Uint8Array(W * H);
    const stack = new Int32Array(W * H);
    let sp = 0;
    stack[sp++] = Math.floor(L.cy) * W + Math.floor(L.cx);
    while (sp) {
      const i = stack[--sp];
      if (keep[i] || !water[i]) continue;
      keep[i] = 1;
      const x = i % W;
      if (x > 0) stack[sp++] = i - 1;
      if (x < W - 1) stack[sp++] = i + 1;
      if (i >= W) stack[sp++] = i - W;
      if (i < W * (H - 1)) stack[sp++] = i + W;
    }
    water = keep;
  }

  // --- 2. Molo: riva dritta sotto il molo.
  const D = cfg.dock;
  let shoreY = H;
  for (let x = D.x; x < D.x + D.width; x++) {
    let yb = 0;
    for (let y = H - 1; y >= 0; y--) if (water[y * W + x]) { yb = y; break; }
    shoreY = Math.min(shoreY, yb);
  }
  for (let x = D.x; x < D.x + D.width; x++)
    for (let y = shoreY + 1; y < H; y++) water[y * W + x] = 0;
  const dock = { x: D.x, y: shoreY - D.length, w: D.width, h: D.length + 10, shoreY };
  const inDock = (x, y) => x >= dock.x - 2 && x < dock.x + dock.w + 2 && y >= dock.y - 2 && y < dock.y + dock.h;

  // --- 3. Distanze dalla riva.
  const notWater = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) notWater[i] = water[i] ? 0 : 1;
  const distIn = chamfer(W, H, notWater); // dentro l'acqua: distanza dalla terra
  const distOut = chamfer(W, H, water);   // sulla terra: distanza dall'acqua

  // --- 4. Orizzonte (sopra c'è lo sfondo in parallasse) e strada.
  let lakeTop = H;
  for (let i = 0; i < W * H; i++) if (water[i]) { lakeTop = Math.floor(i / W); break; }
  const horizonBase = lakeTop - cfg.horizonGap;
  // L'orizzonte segue (smussata) la riva nord: così le montagne si vedono da tutto il lago.
  // Non scende più di 50 px sotto horizonBase (lo sfondo copre fin lì).
  const raw = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    let ny = H;
    for (let y = 0; y < H; y++) if (water[y * W + x]) { ny = y; break; }
    raw[x] = Math.min(ny - cfg.horizonGap, horizonBase + 50);
  }
  const horizon = new Int32Array(W);
  for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let k = -30; k <= 30; k++) { const xx = x + k; if (xx >= 0 && xx < W) { s += raw[xx]; n++; } }
    horizon[x] = Math.round(Math.max(horizonBase, Math.min(s / n, raw[x])) + (noise(x * 0.015, 7.7) - 0.5) * 12);
  }

  const roadW = cfg.road.width;
  const roadCx = (y) => dock.x + dock.w / 2 + Math.sin((y - shoreY) / 70) * 16 * Math.min(1, Math.max(0, (y - shoreY) / 60));
  const roadDist = (x, y) => (y < shoreY - 2 ? 1e9 : Math.abs(x - roadCx(y)));

  const forestDensity = (x, y, dO) => {
    if (dO < 20 || roadDist(x, y) < roadW / 2 + 18 || inDock(x, y - 20)) return 0;
    const n = noise.fbm(x * 0.006 + 31, y * 0.006 + 17, 3);
    const edge = Math.max(0, 1 - Math.min(x, W - x, H - y) / 150);
    const d = (n - 0.42) * 2.2 + edge * 1.1 + Math.min(0.3, (dO - 20) / 200);
    // vicino all'orizzonte alberi radi, per non coprire le montagne
    const nearHorizon = Math.min(1, Math.max(0.15, (y - horizon[x] - 10) / 50));
    return Math.max(0, Math.min(1, d)) * nearHorizon;
  };

  // --- 5. Terreno.
  const ground = new PixelBuffer(W, H);
  const gd = ground.data;
  const put = (data, i, c, a = 255) => {
    const [r, g, b] = rgb(c);
    data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = a;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (water[i] || y < horizon[x]) continue;
      const dO = distOut[i];
      const bay = bayer(x, y);
      const r = rng();
      let c;
      const rd = roadDist(x, y);
      const sw = 4 + noise2(x * 0.03, y * 0.03) * 6;
      if (rd < roadW / 2 && y > shoreY + 1) {
        // strada sterrata con due solchi e l'erba in mezzo
        if (rd < 2) c = bay < 0.5 ? R.grass[2] : R.dirt[2];
        else if (rd > 4 && rd < 7) c = R.dirt[0];
        else if (rd > roadW / 2 - 2) c = R.dirt[1];
        else c = r < 0.08 ? R.dirt[3] : r < 0.13 ? R.dirt[1] : R.dirt[2];
      } else if (dO < sw || (dO < sw + 3 && bay > (dO - sw) / 3)) {
        c = dO < 1.6 ? R.sand[1] : R.sand[2];
        if (r < 0.07) c = R.sand[3];
        else if (r < 0.1) c = R.sand[0];
      } else {
        const g = noise.fbm(x * 0.01, y * 0.01, 2);
        const v = g * 3.4 + (r - 0.5) * 0.2;
        let k = Math.floor(v);
        if (v - k > 0.7 && (v - k - 0.7) / 0.3 > bay) k++;
        k = Math.max(0, Math.min(3, k));
        c = R.grass[k + 1];
        const fd = forestDensity(x, y, dO);
        if (bay < (fd - 0.4) / 0.25) c = R.floor[Math.min(2, Math.max(0, k - 1))];
        if (r < 0.025) c = mix(c, R.grass[4], 0.4);
        else if (r < 0.045) c = mix(c, R.grass[0], 0.4);
        if (y - horizon[x] < 3) c = R.mtnNear[1];
      }
      put(gd, i, c);
    }

  // --- 6. Acqua (ritagliata sul rettangolo del lago).
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (water[y * W + x]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const bbox = { x: minX - 2, y: minY - 2, w: maxX - minX + 5, h: maxY - minY + 5 };
  const waterBuf = new PixelBuffer(bbox.w, bbox.h);
  const foamBuf = new PixelBuffer(bbox.w, bbox.h);
  const maskBuf = new PixelBuffer(bbox.w, bbox.h);
  const T = [0, 2.5, 6, 12, 22, 38, 62];
  const lastLand = new Int32Array(W).fill(-1000);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!water[i]) { lastLand[x] = y; continue; }
      const lx = x - bbox.x, ly = y - bbox.y;
      if (lx < 0 || ly < 0 || lx >= bbox.w || ly >= bbox.h) continue;
      const li = ly * bbox.w + lx;
      const bay = bayer(x, y);
      // fasce di profondità con dithering solo sul bordo delle fasce
      const d = distIn[i] * (0.8 + 0.45 * noise2(x * 0.01, y * 0.01));
      let k = 6;
      for (let j = 0; j < 6; j++) if (d < T[j + 1]) { k = j; break; }
      if (k < 6) {
        const frac = (d - T[k]) / (T[k + 1] - T[k]);
        if (frac > 0.6 && (frac - 0.6) / 0.4 > bay) k++;
      }
      let c = R.water[6 - k];
      if (distIn[i] < 1.5) c = mix(R.water[6], R.sand[2], 0.3);
      // riflessi: alberi scuri vicino alla riva a nord, cielo chiaro più in là
      const nd = y - lastLand[x];
      if (nd < 16) { if (bay < 0.55 * (1 - nd / 16)) c = mix(c, R.pine[1], 0.5); }
      else if (nd < 70) { if (bay < 0.3 * (1 - (nd - 16) / 54)) c = mix(c, 0xd8f0f4, 0.28); }
      put(waterBuf.data, li, c);
      put(maskBuf.data, li, 0xffffff);
      // schiuma lungo la riva
      if (distIn[i] <= 2.2 && noise2(x * 0.12, y * 0.12) > 0.32) put(foamBuf.data, li, R.foam[1], 210);
      else if (distIn[i] > 3 && distIn[i] < 4.6 && noise2(x * 0.09 + 40, y * 0.09) > 0.55) put(foamBuf.data, li, R.foam[0], 120);
    }

  // --- 7. Decorazioni.
  const decor = [];
  const occupied = new Map();
  const free = (x, y, cell) => {
    const k = `${cell}:${Math.floor(x / cell)},${Math.floor(y / cell)}`;
    if (occupied.has(k)) return false;
    occupied.set(k, true);
    return true;
  };
  const blocked = (x, y) => roadDist(x, y) < roadW / 2 + 5 || inDock(x, y - 10) || inDock(x, y + 10);
  const v2 = () => (rng() < 0.5 ? 0 : 1);

  // alberi su una griglia "mossa"
  const cell = 12;
  for (let gy = 0; gy < H; gy += cell)
    for (let gx = 0; gx < W; gx += cell) {
      const x = Math.floor(gx + rng() * cell), y = Math.floor(gy + rng() * cell);
      if (x >= W || y >= H) continue;
      const i = y * W + x;
      if (water[i] || y < horizon[x] + 6 || blocked(x, y)) continue;
      if (rng() > forestDensity(x, y, distOut[i]) * 0.9) continue;
      const r = rng();
      const frame = r < 0.28 ? `pine_big_${v2()}` : r < 0.58 ? `pine_mid_${v2()}` : r < 0.68 ? `pine_small_${v2()}`
        : r < 0.8 ? `larch_${v2()}` : r < 0.94 ? `broadleaf_${v2()}` : `bush_${v2()}`;
      decor.push({ frame, x, y });
    }
  // fila di abeti lungo l'orizzonte (nasconde il bordo con lo sfondo)
  for (let x = -4; x < W + 10; x += 7 + Math.floor(rng() * 9)) {
    const xx = Math.max(0, Math.min(W - 1, x));
    decor.push({ frame: rng() < 0.7 ? `pine_small_${v2()}` : `bush_${v2()}`, x, y: horizon[xx] + 3 + Math.floor(rng() * 5) });
  }
  // dettagli lungo le rive e sui prati
  for (let n = 0; n < 9000; n++) {
    const x = Math.floor(rng() * W), y = Math.floor(rng() * H);
    const i = y * W + x;
    if (y < horizon[x] + 4 || blocked(x, y)) continue;
    if (water[i]) {
      if (distIn[i] > 1.5 && distIn[i] < 7 && noise2(x * 0.012 + 80, y * 0.012) > 0.6 && free(x, y, 9))
        decor.push({ frame: `reeds${n % 3}_0`, anim: `reeds${n % 3}`, x, y: y + 3 });
      continue;
    }
    const dO = distOut[i];
    const fd = forestDensity(x, y, dO);
    if (dO > 2 && dO < 9 && rng() < 0.05 && free(x, y, 16)) decor.push({ frame: rng() < 0.6 ? 'rock_s' : 'rock_m', x, y });
    else if (dO > 10 && dO < 60 && fd < 0.4 && rng() < 0.22 && free(x, y, 10)) decor.push({ frame: `tuft${n % 2}_0`, anim: `tuft${n % 2}`, x, y });
    else if (dO > 10 && dO < 70 && fd < 0.4 && rng() < 0.08 && free(x, y, 10)) decor.push({ frame: `flowers_${n % 4}`, x, y });
    else if (dO > 12 && dO < 26 && rng() < 0.03 && free(x, y, 14)) decor.push({ frame: `bush_${v2()}`, x, y });
    else if (fd > 0.5 && rng() < 0.006 && free(x, y, 24)) decor.push({ frame: 'rock_l', x, y });
  }

  // --- 8. Partenza della barca: acqua libera a sinistra del molo.
  const isWater = (x, y) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    return water[y * W + x] === 1 && !inDock(x, y);
  };
  let spawn = { x: dock.x - 30, y: shoreY - 24 };
  for (let r = 0; r < 200; r += 4) {
    const x = dock.x - 30 - r, y = shoreY - 24;
    if (distIn[y * W + x] > 14 && !inDock(x - 20, y) && !inDock(x + 20, y)) { spawn = { x, y }; break; }
  }

  return {
    width: W,
    height: H,
    water,
    distIn,
    distOut,
    horizon,
    horizonBase,
    lakeTop,
    bbox,
    ground,
    waterBuf,
    foamBuf,
    maskBuf,
    decor,
    dock,
    spawn,
    isWater,
  };
}
