// Piccolo "foglio da disegno" in pixel, usato per generare sprite e sfondi da codice.
// Lavora su un array RGBA e alla fine viene copiato in una texture di Phaser.

export function rgb(c) {
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
}
export function toHex(r, g, b) {
  return ((r & 255) << 16) | ((g & 255) << 8) | (b & 255);
}
/** Mescola due colori: t=0 -> a, t=1 -> b. */
export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
/** Scurisce spostando leggermente verso il viola (contorni "colorati", non neri). */
export function shade(c, amount = 0.45) {
  return mix(c, 0x1a1030, amount);
}

// Matrice di Bayer 4x4 per il dithering ordinato.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function bayer(x, y) {
  return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

// Generatore casuale con seed.
export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rumore "value noise" 2D liscio con seed, valori in [0,1].
export function makeNoise(seed) {
  const rnd = mulberry32(seed);
  const SIZE = 256;
  const perm = new Uint8Array(SIZE * 2);
  const vals = new Float32Array(SIZE);
  for (let i = 0; i < SIZE; i++) { perm[i] = i; vals[i] = rnd(); }
  for (let i = SIZE - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < SIZE; i++) perm[i + SIZE] = perm[i];
  const v = (x, y) => vals[perm[(perm[x & 255] + y) & 511]];
  const sm = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = sm(x - xi), fy = sm(y - yi);
    const a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  // Somma di più ottave ("fbm").
  noise.fbm = (x, y, oct = 3) => {
    let sum = 0, amp = 1, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { sum += noise(x * f, y * f) * amp; norm += amp; amp *= 0.5; f *= 2; }
    return sum / norm;
  };
  return noise;
}

export class PixelBuffer {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  /** Disegna un pixel. Con alpha < 255 fa una fusione "sopra" il pixel esistente. */
  set(x, y, c, a = 255) {
    x = Math.round(x); y = Math.round(y);
    if (!this.inside(x, y)) return;
    const i = (y * this.w + x) * 4;
    const [r, g, b] = rgb(c);
    const d = this.data;
    if (a >= 255 || d[i + 3] === 0) {
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
      return;
    }
    const sa = a / 255, da = d[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    d[i] = (r * sa + d[i] * da * (1 - sa)) / oa;
    d[i + 1] = (g * sa + d[i + 1] * da * (1 - sa)) / oa;
    d[i + 2] = (b * sa + d[i + 2] * da * (1 - sa)) / oa;
    d[i + 3] = oa * 255;
  }

  /** Colore del pixel (o null se trasparente). */
  get(x, y) {
    if (!this.inside(x, y)) return null;
    const i = (y * this.w + x) * 4;
    if (this.data[i + 3] === 0) return null;
    return toHex(this.data[i], this.data[i + 1], this.data[i + 2]);
  }
  alpha(x, y) {
    return this.inside(x, y) ? this.data[(y * this.w + x) * 4 + 3] : 0;
  }
  clear(x, y) {
    if (this.inside(x, y)) this.data[(y * this.w + x) * 4 + 3] = 0;
  }

  rect(x, y, w, h, c, a = 255) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a);
  }

  /** Ellisse piena. `fn(x,y,nx,ny)` opzionale restituisce il colore per pixel (nx,ny normalizzati). */
  ellipse(cx, cy, rx, ry, c, a = 255) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, typeof c === 'function' ? c(x, y, nx, ny) : c, a);
      }
  }

  line(x0, y0, x1, y1, c, a = 255) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c, a);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /**
   * Contorno interno: i pixel opachi sul bordo vengono scuriti (verso il viola, non nero).
   * I pixel semitrasparenti (ombre) vengono ignorati.
   */
  outline(amount = 0.5) {
    const edge = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.alpha(x, y) < 255) continue;
        if (this.alpha(x - 1, y) < 255 || this.alpha(x + 1, y) < 255 || this.alpha(x, y - 1) < 255 || this.alpha(x, y + 1) < 255)
          edge.push([x, y]);
      }
    for (const [x, y] of edge) this.set(x, y, shade(this.get(x, y), amount));
    return this;
  }

  /** Copia specchiata orizzontalmente. */
  flipped() {
    const b = new PixelBuffer(this.w, this.h);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const s = (y * this.w + x) * 4, d = (y * this.w + (this.w - 1 - x)) * 4;
        for (let k = 0; k < 4; k++) b.data[d + k] = this.data[s + k];
      }
    return b;
  }

  /** Copia questo buffer dentro un altro in (ox, oy), rispettando la trasparenza. */
  blitTo(dst, ox, oy) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4, a = this.data[i + 3];
        if (a) dst.set(ox + x, oy + y, toHex(this.data[i], this.data[i + 1], this.data[i + 2]), a);
      }
  }

  toImageData() {
    return new ImageData(this.data, this.w, this.h);
  }

  /** Crea (o sostituisce) una texture canvas di Phaser con il contenuto. */
  toTexture(scene, key) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.createCanvas(key, this.w, this.h);
    tex.getContext().putImageData(this.toImageData(), 0, 0);
    tex.refresh();
    return tex;
  }
}

/**
 * Atlas: raccoglie tanti piccoli PixelBuffer in un'unica texture (così Phaser li disegna
 * tutti insieme in un solo "batch") e crea un frame con nome per ciascuno.
 */
export class Atlas {
  constructor(key, maxWidth = 1024) {
    this.key = key;
    this.maxWidth = maxWidth;
    this.items = [];
  }
  add(name, buf) {
    this.items.push({ name, buf });
  }
  build(scene) {
    // Impacchettamento a "scaffali": ordina per altezza e riempi le righe.
    const items = [...this.items].sort((a, b) => b.buf.h - a.buf.h);
    let x = 0, y = 0, rowH = 0;
    for (const it of items) {
      if (x + it.buf.w > this.maxWidth) { x = 0; y += rowH + 1; rowH = 0; }
      it.x = x; it.y = y;
      x += it.buf.w + 1;
      rowH = Math.max(rowH, it.buf.h);
    }
    const height = y + rowH;
    if (scene.textures.exists(this.key)) scene.textures.remove(this.key);
    const tex = scene.textures.createCanvas(this.key, this.maxWidth, height);
    const ctx = tex.getContext();
    for (const it of items) {
      ctx.putImageData(it.buf.toImageData(), it.x, it.y);
      tex.add(it.name, 0, it.x, it.y, it.buf.w, it.buf.h);
    }
    tex.refresh();
    return tex;
  }
}
