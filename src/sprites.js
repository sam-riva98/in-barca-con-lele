// Tutti gli sprite del gioco, disegnati da codice in un unico atlas ('atlas').
// Ogni sprite è un frame con nome (es. 'lele_down_0', 'boat_side_2', 'pine_big_1').
//
// Per passare ai PNG: carica in BootScene un atlas (this.load.atlas('atlas', png, json))
// con gli stessi nomi dei frame e togli la chiamata a buildSpriteAtlas. Le animazioni
// definite in createAnims continuano a funzionare.
//
// Stile: ombreggiatura a rampe (palette.js), contorno interno più scuro del colore base
// (mai nero), piccoli highlight. Luce dall'alto a sinistra.

import { RAMP as R } from './palette.js';
import { PixelBuffer, Atlas, mulberry32, mix } from './gfx/PixelBuffer.js';

const EYE = R.eye[0];

// ===========================================================================
// LELE: pezzi riutilizzabili (testa, busto, braccia) in coordinate locali
// ===========================================================================

// Cappello da pescatore (bucket hat). (ox, oy) = angolo in alto a sinistra della testa (14x13).
function hat(b, ox, oy, view) {
  const cx = ox + (view === 'side' ? 7 : 6.5);
  // corona
  b.ellipse(cx, oy + 3, 4.6, 3, (x, y, nx) => (nx < -0.4 ? R.hat[2] : nx > 0.45 ? R.hat[0] : R.hat[1]));
  for (let x = ox + 2; x <= ox + 11; x++) b.set(x, oy + 4, x < cx ? R.band[1] : R.band[0]); // fascia
  // tesa (più lunga davanti nella vista laterale)
  const [l, r] = view === 'side' ? [ox + 1, ox + 13] : [ox, ox + 13];
  for (let x = l; x <= r; x++) b.set(x, oy + 5, x < cx - 2 ? R.hat[2] : R.hat[1]);
  for (let x = l + 1; x <= r - 1; x++) b.set(x, oy + 6, R.hat[0]);
}

// Riccioli: piccoli grappoli di cerchi neri con un riflesso freddo.
function curls(b, pts) {
  for (const [x, y, r] of pts) b.ellipse(x, y, r, r, R.hair[1]);
  for (const [x, y, r] of pts) {
    b.set(x - r * 0.4, y - r * 0.5, R.hair[2]);
    b.set(x + r * 0.3, y + r * 0.6, R.hair[0]);
  }
}

function headFront(b, ox, oy) {
  curls(b, [[ox + 2, oy + 7.5, 2], [ox + 11, oy + 7.5, 2], [ox + 2.5, oy + 9.8, 1.4], [ox + 10.5, oy + 9.8, 1.4], [ox + 4, oy + 6.6, 1.4], [ox + 9, oy + 6.6, 1.4]]);
  b.ellipse(ox + 6.5, oy + 9.2, 4.2, 3.9, (x, y, nx, ny) =>
    nx > 0.55 ? R.skin[0] : nx < -0.35 && ny < 0.2 ? R.skin[2] : R.skin[1]);
  for (let x = ox + 3; x <= ox + 10; x++) b.set(x, oy + 7, R.skin[0]); // ombra della tesa
  b.rect(ox + 5, oy + 9, 1, 2, EYE);
  b.rect(ox + 8, oy + 9, 1, 2, EYE);
  b.set(ox + 4, oy + 11, mix(R.skin[1], R.shirt[2], 0.4)); // guance
  b.set(ox + 9, oy + 11, mix(R.skin[1], R.shirt[2], 0.4));
  b.rect(ox + 6, oy + 12, 2, 1, R.skin[0]); // bocca
  hat(b, ox, oy, 'front');
}

function headBack(b, ox, oy) {
  b.ellipse(ox + 6.5, oy + 9, 5.6, 4.2, R.hair[1]);
  curls(b, [[ox + 2, oy + 9, 2], [ox + 5, oy + 11, 2], [ox + 8, oy + 11, 2], [ox + 11, oy + 9, 2], [ox + 4, oy + 8, 1.6], [ox + 9, oy + 8, 1.6], [ox + 6.5, oy + 9.5, 1.5]]);
  hat(b, ox, oy, 'back');
}

function headSide(b, ox, oy) {
  curls(b, [[ox + 3, oy + 8, 2.3], [ox + 3.5, oy + 10.5, 1.8], [ox + 5, oy + 6.6, 1.7], [ox + 1.6, oy + 9.5, 1.3]]);
  b.ellipse(ox + 8.3, oy + 9.3, 3.8, 3.8, (x, y, nx, ny) =>
    nx < -0.5 ? R.skin[0] : nx > 0.2 && ny < 0 ? R.skin[2] : R.skin[1]);
  b.set(ox + 12, oy + 9, R.skin[1]); // naso
  b.set(ox + 12, oy + 10, R.skin[0]);
  b.rect(ox + 10, oy + 9, 1, 2, EYE);
  b.rect(ox + 6, oy + 9, 1, 2, R.skin[0]); // orecchio
  b.set(ox + 11, oy + 12, R.skin[0]); // bocca
  for (let x = ox + 6; x <= ox + 12; x++) b.set(x, oy + 7, R.skin[0]);
  curls(b, [[ox + 5, oy + 7, 1.4]]);
  hat(b, ox, oy, 'side');
}

// Busto frontale 12x9: camicia rossa a quadri dentro il giubbotto da pesca con tasche.
function torsoFront(b, ox, oy) {
  for (let y = 0; y < 9; y++)
    for (let x = 4; x < 8; x++) b.set(ox + x, oy + y, (x === 5 || y === 4) ? R.shirt[0] : (x + y) % 2 ? R.shirt[1] : R.shirt[2]);
  b.rect(ox, oy, 4, 9, R.vest[1]);
  b.rect(ox + 8, oy, 4, 9, R.vest[1]);
  b.rect(ox, oy, 1, 9, R.vest[2]);
  b.rect(ox + 11, oy, 1, 9, R.vest[0]);
  b.rect(ox + 1, oy + 4, 2, 2, R.vest[2]); // tasche
  b.rect(ox + 9, oy + 4, 2, 2, R.vest[2]);
  b.rect(ox + 1, oy + 4, 2, 1, R.vest[0]);
  b.rect(ox + 9, oy + 4, 2, 1, R.vest[0]);
  b.rect(ox + 2, oy + 1, 1, 2, R.hat[1]); // anello portamosche
  b.rect(ox, oy + 8, 12, 1, R.band[0]); // cintura
  b.set(ox + 6, oy + 8, R.hat[2]);
}

function torsoBack(b, ox, oy) {
  b.rect(ox, oy, 12, 9, R.vest[1]);
  b.rect(ox, oy, 1, 9, R.vest[2]);
  b.rect(ox + 11, oy, 1, 9, R.vest[0]);
  for (let y = 3; y < 7; y++) for (let x = 2; x < 10; x++) b.set(ox + x, oy + y, (x + y) % 2 ? R.vest[0] : R.vest[2]); // tasca a rete
  b.rect(ox + 4, oy, 4, 1, R.shirt[1]); // colletto
  b.rect(ox, oy + 8, 12, 1, R.band[0]);
}

function torsoSide(b, ox, oy) {
  b.rect(ox, oy, 8, 9, R.vest[1]);
  b.rect(ox, oy, 1, 9, R.vest[0]);
  b.rect(ox + 6, oy, 2, 8, R.shirt[1]);
  b.set(ox + 7, oy + 2, R.shirt[2]);
  b.set(ox + 6, oy + 5, R.shirt[0]);
  b.rect(ox + 3, oy + 4, 2, 2, R.vest[2]);
  b.rect(ox + 3, oy + 4, 2, 1, R.vest[0]);
  b.rect(ox, oy + 8, 8, 1, R.band[0]);
}

function arm(b, x, y, len = 6, sleeve = R.shirt) {
  b.rect(x, y, 2, len, sleeve[1]);
  b.rect(x + 1, y, 1, len, sleeve[0]);
  b.rect(x, y + len, 2, 2, R.skin[1]);
  b.set(x + 1, y + len + 1, R.skin[0]);
}


// ===========================================================================
// GUARDIAPESCA: berretto con visiera, baffi, divisa verde con banda gialla
// ===========================================================================

function cap(b, ox, oy, view) {
  const cx = ox + (view === 'side' ? 7 : 6.5);
  for (let y = oy + 1; y <= oy + 5; y++)
    for (let x = ox; x <= ox + 13; x++) {
      const nx = (x - cx) / 4.6, ny = (y - (oy + 4)) / 3.2;
      if (nx * nx + ny * ny <= 1) b.set(x, y, nx < -0.4 ? R.uniform[2] : nx > 0.45 ? R.uniform[0] : R.uniform[1]);
    }
  if (view === 'front') { for (let x = ox + 3; x <= ox + 10; x++) b.set(x, oy + 6, R.motor[1]); b.set(Math.round(cx), oy + 3, R.hivis[1]); }
  if (view === 'side') for (let x = ox + 9; x <= ox + 14; x++) b.set(x, oy + 6, R.motor[1]);
  if (view === 'back') for (let x = ox + 5; x <= ox + 8; x++) b.set(x, oy + 5, R.motor[1]);
}

const WARDEN = {
  headFront(b, ox, oy) {
    b.rect(ox + 2, oy + 6, 2, 3, R.trunk[1]);
    b.rect(ox + 10, oy + 6, 2, 3, R.trunk[1]);
    b.ellipse(ox + 6.5, oy + 9.2, 4.2, 3.9, (x, y, nx, ny) => (nx > 0.55 ? R.skin[0] : nx < -0.35 && ny < 0.2 ? R.skin[2] : R.skin[1]));
    b.rect(ox + 5, oy + 9, 1, 1, EYE);
    b.rect(ox + 8, oy + 9, 1, 1, EYE);
    b.rect(ox + 5, oy + 11, 4, 1, R.trunk[0]); // baffi
    cap(b, ox, oy, 'front');
  },
  headBack(b, ox, oy) {
    b.ellipse(ox + 6.5, oy + 8.5, 4.8, 3.2, R.trunk[1]);
    b.rect(ox + 4, oy + 11, 6, 2, R.skin[0]);
    cap(b, ox, oy, 'back');
  },
  headSide(b, ox, oy) {
    b.ellipse(ox + 4, oy + 8.5, 2.6, 2.6, R.trunk[1]);
    b.ellipse(ox + 8.3, oy + 9.3, 3.8, 3.8, (x, y, nx, ny) => (nx < -0.5 ? R.skin[0] : nx > 0.2 && ny < 0 ? R.skin[2] : R.skin[1]));
    b.set(ox + 12, oy + 9, R.skin[1]);
    b.set(ox + 10, oy + 9, EYE);
    b.rect(ox + 10, oy + 11, 2, 1, R.trunk[0]);
    b.rect(ox + 6, oy + 9, 1, 2, R.skin[0]);
    cap(b, ox, oy, 'side');
  },
  torsoFront(b, ox, oy) {
    b.rect(ox, oy, 12, 9, R.uniform[1]);
    b.rect(ox, oy, 1, 9, R.uniform[2]);
    b.rect(ox + 11, oy, 1, 9, R.uniform[0]);
    b.rect(ox, oy + 5, 12, 1, R.hivis[1]);
    b.set(ox + 3, oy + 2, R.hivis[1]); // distintivo
    b.rect(ox + 5, oy, 2, 9, R.uniform[0]);
    b.rect(ox, oy + 8, 12, 1, R.band[0]);
  },
  torsoBack(b, ox, oy) {
    b.rect(ox, oy, 12, 9, R.uniform[1]);
    b.rect(ox, oy, 1, 9, R.uniform[2]);
    b.rect(ox + 11, oy, 1, 9, R.uniform[0]);
    b.rect(ox, oy + 3, 12, 2, R.hivis[1]);
    b.rect(ox, oy + 4, 12, 1, R.hivis[0]);
    b.rect(ox, oy + 8, 12, 1, R.band[0]);
  },
  torsoSide(b, ox, oy) {
    b.rect(ox, oy, 8, 9, R.uniform[1]);
    b.rect(ox, oy, 1, 9, R.uniform[0]);
    b.rect(ox, oy + 5, 8, 1, R.hivis[1]);
    b.set(ox + 6, oy + 2, R.hivis[1]);
    b.rect(ox, oy + 8, 8, 1, R.band[0]);
  },
  sleeve: R.uniform,
  stripe: R.wardenStripe,
  // lampeggiante blu su un'asta
  beacon(b, x, y, f) {
    b.rect(x, y + 2, 1, 6, R.motor[1]);
    b.rect(x - 1, y, 3, 2, f % 2 ? R.beacon[2] : R.beacon[1]);
    if (f % 2) { b.set(x - 2, y, R.beacon[2], 140); b.set(x + 2, y, R.beacon[2], 140); }
  },
};

// barca vuota (Lele a terra): stessi colori, nessun pilota
const EMPTY = { empty: true, stripe: R.stripe, beacon: null };

const LELE = {
  headFront, headBack, headSide, torsoFront, torsoBack, torsoSide,
  sleeve: R.shirt,
  stripe: R.stripe,
  beacon: null,
};

// ===========================================================================
// LELE a piedi: 24x32, 4 direzioni x 4 frame di camminata
// ===========================================================================

function leleWalk(dir, f) {
  const b = new PixelBuffer(24, 32);
  const bob = f % 2 === 1 ? -1 : 0;
  b.ellipse(12, 30, 7, 1.6, 0x000000, 70); // ombra

  if (dir === 'side') {
    const s = [2, 0, -2, 0][f];
    const leg = (dx, j, bt) => {
      b.rect(10, 22, 3, 3, j);
      b.rect(10 + Math.sign(dx) * 1, 25, 3, 3, j);
      b.rect(10 + dx, 27, 3, 1, j);
      b.rect(10 + dx, 28, 4, 2, bt);
    };
    leg(-s, R.jeans[0], R.boots[0]); // gamba dietro
    leg(s, R.jeans[1], R.boots[1]);  // gamba davanti
    torsoSide(b, 8, 14 + bob);
    b.rect(10, 13 + bob, 3, 1, R.skin[0]);
    headSide(b, 4, 1 + bob);
    arm(b, 11 + [-1, 0, 1, 0][f], 15 + bob, 5);
  } else {
    const liftL = f === 0 ? 1 : 0, liftR = f === 2 ? 1 : 0;
    b.rect(8, 22, 3, 6 - liftL, R.jeans[1]);
    b.rect(10, 22, 1, 6 - liftL, R.jeans[0]);
    b.rect(13, 22, 3, 6 - liftR, R.jeans[1]);
    b.rect(13, 22, 1, 6 - liftR, R.jeans[0]);
    b.rect(7, 28 - liftL, 4, 2, R.boots[1]);
    b.rect(7, 28 - liftL, 4, 1, R.boots[2]);
    b.rect(13, 28 - liftR, 4, 2, R.boots[1]);
    b.rect(13, 28 - liftR, 4, 1, R.boots[2]);
    const sw = [1, 0, -1, 0][f];
    if (dir === 'down') {
      torsoFront(b, 6, 14 + bob);
      b.rect(10, 13 + bob, 4, 1, R.skin[0]);
      arm(b, 4, 15 + bob + sw);
      arm(b, 18, 15 + bob - sw);
      headFront(b, 5, 1 + bob);
    } else {
      arm(b, 4, 15 + bob - sw);
      arm(b, 18, 15 + bob + sw);
      torsoBack(b, 6, 14 + bob);
      headBack(b, 5, 1 + bob);
    }
  }
  return b.outline(0.5);
}

// ===========================================================================
// BARCA con Lele: laterale 48x32, frontale e posteriore 32x32, 4 frame (motore + dondolio)
// ===========================================================================

function foamDots(b, f, pts) {
  pts.forEach(([x, y], i) => {
    if ((i + f) % 3 !== 0) b.set(x, y, R.foam[1], 210);
  });
}

// `crew` = chi guida la barca (LELE o WARDEN): testa, busto, colori di maniche e fascia.
function boatSide(f, crew = LELE) {
  const b = new PixelBuffer(48, 32);
  const k = [0, 1, 1, 0][f];

  // Pilota seduto a poppa, mano sulla barra del motore.
  if (!crew.empty) {
    crew.headSide(b, 8, 3 + k);
    crew.torsoSide(b, 12, 15 + k);
    b.rect(8, 18 + k, 5, 2, crew.sleeve[1]);
    b.rect(8, 19 + k, 5, 1, crew.sleeve[0]);
  }
  if (crew.beacon) crew.beacon(b, 40, 11 + k, f);
  b.rect(6, 18 + k, 2, 2, R.skin[1]);

  // Motore fuoribordo.
  b.rect(0, 16 + k, 6, 6, R.motor[1]);
  b.rect(0, 16 + k, 6, 1, R.motor[2]);
  b.rect(0, 16 + k, 1, 6, R.motor[2]);
  b.rect(5, 17 + k, 1, 5, R.motor[0]);
  b.rect(0, 19 + k, 6, 1, crew.stripe[1]);
  b.rect(2, 22 + k, 2, 7, R.motor[0]);

  // Scafo: bordo chiaro, fascia rossa, chiglia in ombra. Prua che sale verso destra.
  for (let x = 3; x <= 46; x++) {
    const top = (x <= 34 ? 21 : 21 - Math.round((x - 34) * 0.45)) + k;
    const bot = (x <= 36 ? 29 : 29 - Math.round((x - 36) * 0.9)) + k;
    for (let y = top; y <= bot; y++) {
      let c = R.hull[1];
      if (y === top) c = R.hull[2];
      else if (y === top + 2) c = crew.stripe[2];
      else if (y === top + 3) c = crew.stripe[1];
      else if (y >= bot - 1) c = R.hull[0];
      if (x === 3) c = R.hull[0];
      b.set(x, y, c);
    }
  }
  b.outline(0.5);

  // Schiuma sulla linea di galleggiamento e sbuffo dell'elica.
  const pts = [];
  for (let x = 6; x <= 40; x += 3) pts.push([x + (f % 2), 30 + k]);
  foamDots(b, f, pts);
  const churn = [[[0, 28], [1, 29], [0, 30]], [[1, 28], [0, 29], [2, 30], [0, 31]], [[0, 27], [2, 29], [1, 30]], [[1, 28], [0, 30], [2, 31]]][f];
  for (const [x, y] of churn) b.set(x, y + k, R.foam[1], 230);
  return b;
}

function boatFront(f, crew = LELE) {
  const b = new PixelBuffer(32, 32);
  const k = [0, 1, 1, 0][f];
  const cy = 21 + k;
  b.ellipse(16, cy, 13, 3.5, R.hullIn[0]);
  for (let x = 3; x <= 29; x++) b.set(x, Math.round(cy - 3.5 * Math.sqrt(Math.max(0, 1 - ((x - 16) / 13) ** 2))), R.hull[1]);

  if (!crew.empty) {
    arm(b, 8, 15 + k, 5, crew.sleeve);
    arm(b, 22, 15 + k, 5, crew.sleeve);
    crew.torsoFront(b, 10, 14 + k);
    crew.headFront(b, 9, 2 + k);
  }
  if (crew.beacon) crew.beacon(b, 26, 9 + k, f);

  for (let x = 3; x <= 29; x++) {
    const rim = Math.round(cy + 3.5 * Math.sqrt(Math.max(0, 1 - ((x - 16) / 13) ** 2)));
    const bot = Math.round(30 + k - Math.abs(x - 16) * 0.55);
    for (let y = rim; y <= Math.max(rim, bot); y++) {
      let c = x < 14 ? R.hull[1] : x <= 17 ? R.hull[2] : R.hull[0];
      if (y === rim) c = R.hull[2];
      else if (y === rim + 2) c = crew.stripe[1];
      b.set(x, y, c);
    }
  }
  b.outline(0.5);
  foamDots(b, f, [[14 - (f % 2), 31], [18 + (f % 2), 31], [12, 30], [20, 30]]);
  return b;
}

function boatBack(f, crew = LELE) {
  const b = new PixelBuffer(32, 32);
  const k = [0, 1, 1, 0][f];
  const cy = 20 + k;
  b.ellipse(16, cy, 13, 3.5, R.hullIn[0]);
  for (let x = 3; x <= 29; x++) b.set(x, Math.round(cy - 3.5 * Math.sqrt(Math.max(0, 1 - ((x - 16) / 13) ** 2))), R.hull[1]);

  if (!crew.empty) {
    arm(b, 8, 15 + k, 5, crew.sleeve);
    arm(b, 22, 15 + k, 5, crew.sleeve);
    crew.torsoBack(b, 10, 14 + k);
    crew.headBack(b, 9, 2 + k);
  }
  if (crew.beacon) crew.beacon(b, 5, 9 + k, f);

  for (let x = 3; x <= 29; x++) {
    const rim = Math.round(cy + 3.5 * Math.sqrt(Math.max(0, 1 - ((x - 16) / 13) ** 2)));
    const bot = 28 + k - (Math.abs(x - 16) > 10 ? Math.abs(x - 16) - 10 : 0);
    for (let y = rim; y <= Math.max(rim, bot); y++) {
      let c = x < 10 ? R.hull[2] : x > 24 ? R.hull[0] : R.hull[1];
      if (y === rim) c = R.hull[2];
      else if (y === rim + 2) c = crew.stripe[1];
      else if (y >= bot) c = R.hull[0];
      b.set(x, y, c);
    }
  }
  // Motore al centro della poppa.
  b.rect(13, 14 + k, 6, 7, R.motor[1]);
  b.rect(13, 14 + k, 6, 1, R.motor[2]);
  b.rect(13, 14 + k, 1, 7, R.motor[2]);
  b.rect(13, 17 + k, 6, 1, crew.stripe[1]);
  b.rect(15, 21 + k, 2, 8, R.motor[0]);
  b.outline(0.5);
  const churn = [[[14, 30], [17, 31], [15, 31]], [[13, 31], [18, 30], [16, 31]], [[14, 31], [17, 30], [12, 31]], [[15, 30], [18, 31], [13, 30]]][f];
  for (const [x, y] of churn) b.set(x, y, R.foam[1], 230);
  return b;
}

function boatShadow(w, h) {
  const b = new PixelBuffer(w, h);
  b.ellipse(w / 2 - 0.5, h / 2 - 0.5, w / 2 - 0.5, h / 2 - 0.5, 0x06202e, 90);
  return b;
}

// ===========================================================================
// PESCI (icone 16x10)
// ===========================================================================

function perchIcon() {
  const b = new PixelBuffer(16, 10);
  for (let y = 2; y <= 7; y++) for (let x = 0; x <= 3 - Math.abs(y - 4.5) * 0.7; x++) b.set(x, y, y % 2 ? R.perchFin[0] : R.perchFin[1]);
  b.ellipse(9.5, 5, 6, 3.2, (x, y, nx, ny) => (ny < -0.35 ? R.perch[1] : ny > 0.45 ? R.perch[3] : nx < -0.2 ? R.perch[2] : R.perch[2]));
  for (const bx of [6, 9, 12]) for (let y = 2; y <= 6; y++) if (b.get(bx, y) !== null) b.set(bx, y, R.perchBar[0]);
  [[7, 2], [8, 1], [9, 2], [10, 1], [11, 2]].forEach(([x, y]) => b.set(x, y, R.perchBar[0]));
  b.set(8, 2, R.perchFin[1]); b.set(10, 2, R.perchFin[1]);
  b.rect(10, 8, 2, 1, R.perchFin[1]);
  b.set(10, 9, R.perchFin[0]);
  b.outline(0.45);
  b.set(13, 4, EYE);
  b.set(12, 3, R.perch[3]);
  return b;
}

function troutIcon() {
  const b = new PixelBuffer(16, 10);
  for (let y = 2; y <= 7; y++) for (let x = 0; x <= 3 - Math.abs(y - 4.5) * 0.7; x++) b.set(x, y, R.trout[1]);
  b.ellipse(9.5, 5, 6.5, 2.9, (x, y) => (y <= 3 ? R.trout[1] : y === 4 ? R.trout[2] : y === 5 ? R.troutPink[1] : R.trout[3]));
  [[6, 3], [8, 2], [10, 3], [12, 3], [7, 4], [11, 4], [5, 4]].forEach(([x, y]) => b.set(x, y, R.troutSpot[0]));
  b.set(9, 1, R.trout[0]); b.set(10, 1, R.trout[0]);
  b.set(9, 5, R.troutPink[0]); b.set(12, 5, R.troutPink[0]);
  b.outline(0.45);
  b.set(14, 4, EYE);
  return b;
}

function sunIcon() {
  const b = new PixelBuffer(11, 11);
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    b.set(5 + Math.round(Math.cos(ang) * 5), 5 + Math.round(Math.sin(ang) * 5), R.sun[1]);
  }
  b.ellipse(5, 5, 3.2, 3.2, (x, y, nx, ny) => (nx + ny < -0.6 ? R.sun[2] : nx + ny > 0.7 ? R.sun[0] : R.sun[1]));
  return b;
}

function moonIcon() {
  const b = new PixelBuffer(11, 11);
  b.ellipse(5, 5, 4, 4, (x, y, nx) => (nx < -0.3 ? R.moon[1] : R.moon[0]));
  // falce di luna: si "scava" un secondo cerchio spostato
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if ((x - 7.2) ** 2 + (y - 3.6) ** 2 < 10) b.clear(x, y);
  return b;
}

// ===========================================================================
// VEGETAZIONE E DECORAZIONI
// ===========================================================================

// Abete a "piani" sovrapposti; lato sinistro illuminato.
function conifer(rng, w, h, ramp, tiers, slim = 1) {
  const b = new PixelBuffer(w, h);
  const cx = (w - 1) / 2;
  b.ellipse(cx, h - 1.5, w * 0.36, 1.5, 0x000000, 60);
  b.rect(Math.round(cx) - 1, h - 6, 3, 5, R.trunk[1]);
  b.set(Math.round(cx) - 1, h - 6, R.trunk[2]);
  b.rect(Math.round(cx) + 1, h - 6, 1, 5, R.trunk[0]);
  const top = 0, bottom = h - 5;
  for (let i = tiers - 1; i >= 0; i--) {
    const ty = top + ((bottom - top) * i * 0.82) / tiers;
    const tb = top + ((bottom - top) * (i + 1.45)) / (tiers + 0.45);
    const hw = (w / 2 - 1) * slim * (0.3 + (0.7 * (i + 1)) / tiers);
    for (let y = Math.floor(ty); y <= Math.min(bottom, Math.ceil(tb)); y++) {
      const p = (y - ty) / Math.max(1, tb - ty);
      const half = hw * Math.pow(Math.max(0, p), 0.85) + (rng() < 0.35 ? 1 : 0);
      for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
        const rel = (x - cx) / Math.max(1, half);
        let c = ramp[2];
        if (y >= tb - 1) c = ramp[0];
        else if (rel < -0.4) c = ramp[3];
        else if (rel > 0.55) c = ramp[0];
        else if (rel > 0.1) c = ramp[1];
        if (rel < 0 && rng() < 0.08) c = ramp[ramp.length - 1];
        b.set(x, y, c);
      }
    }
  }
  b.set(Math.round(cx), 0, ramp[3]);
  return b.outline(0.4);
}

function broadleaf(rng, w, h) {
  const b = new PixelBuffer(w, h);
  const cx = (w - 1) / 2, ccy = h * 0.42;
  b.ellipse(cx, h - 1.5, w * 0.38, 1.6, 0x000000, 60);
  b.rect(Math.round(cx) - 1, Math.round(h * 0.6), 3, Math.round(h * 0.4) - 1, R.trunk[1]);
  b.rect(Math.round(cx) + 1, Math.round(h * 0.6), 1, Math.round(h * 0.4) - 1, R.trunk[0]);
  const circles = [[cx, ccy, w * 0.33]];
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2, d = w * 0.18 * (0.5 + rng() * 0.6);
    circles.push([cx + Math.cos(a) * d, ccy + Math.sin(a) * d * 0.8, w * (0.16 + rng() * 0.08)]);
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!circles.some(([px, py, r]) => (x - px) ** 2 + (y - py) ** 2 <= r * r)) continue;
      const lx = (x - cx) / (w / 2), ly = (y - ccy) / (h * 0.4);
      const l = -0.6 * lx - 0.8 * ly + (rng() - 0.5) * 0.35;
      const c = l > 0.6 ? R.leaf[4] : l > 0.2 ? R.leaf[3] : l > -0.25 ? R.leaf[2] : l > -0.6 ? R.leaf[1] : R.leaf[0];
      b.set(x, y, c);
    }
  return b.outline(0.4);
}

function bush(rng, flowers) {
  const b = new PixelBuffer(16, 11);
  b.ellipse(7.5, 9.5, 6.5, 1.4, 0x000000, 60);
  const cs = [[5, 6, 4], [10, 6, 4], [7.5, 4, 4]];
  for (let y = 0; y < 11; y++)
    for (let x = 0; x < 16; x++) {
      if (!cs.some(([px, py, r]) => (x - px) ** 2 + (y - py) ** 2 <= r * r)) continue;
      const l = -0.5 * ((x - 7.5) / 7) - 0.85 * ((y - 5) / 5) + (rng() - 0.5) * 0.3;
      b.set(x, y, l > 0.45 ? R.leaf[4] : l > 0 ? R.leaf[3] : l > -0.45 ? R.leaf[2] : R.leaf[1]);
    }
  b.outline(0.4);
  if (flowers) for (let i = 0; i < 5; i++) b.set(3 + Math.floor(rng() * 10), 2 + Math.floor(rng() * 6), flowers);
  return b;
}

function rock(rng, w, h, mossy) {
  const b = new PixelBuffer(w, h);
  b.ellipse(w / 2, h - 1.5, w / 2, 1.5, 0x000000, 70);
  const cx = w / 2 - 0.5, cy = h * 0.55, rx = w / 2 - 0.5, ry = h * 0.5;
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      if (nx * nx + ny * ny > 1 || y > h - 2) continue;
      const l = -0.5 * nx - 0.85 * ny + (rng() - 0.5) * 0.25;
      b.set(x, y, l > 0.55 ? R.rock[3] : l > 0.1 ? R.rock[2] : l > -0.35 ? R.rock[1] : R.rock[0]);
    }
  if (mossy) for (let i = 0; i < w; i++) { const x = Math.floor(cx - rx * 0.6 + rng() * rx); const y = Math.floor(cy - ry * 0.7 + rng() * 2); if (b.get(x, y) !== null) b.set(x, y, R.grass[3]); }
  b.line(Math.floor(cx), Math.floor(cy - 1), Math.floor(cx + 2), Math.floor(cy + 2), R.rock[0]);
  return b.outline(0.35);
}

// Canneto: steli sottili e qualche tifa (pannocchia marrone). 3 frame di ondeggiamento.
function reeds(seed, frame) {
  const rng = mulberry32(seed);
  const b = new PixelBuffer(15, 22);
  const sway = [-1, 0, 1][frame];
  for (let i = 0; i < 7; i++) {
    const bx = 2 + Math.floor(rng() * 11), hgt = 10 + Math.floor(rng() * 10);
    const col = [R.reed[1], R.reed[2], R.reed[3]][Math.floor(rng() * 3)];
    const lean = sway + (rng() < 0.5 ? -1 : 0);
    let tx = bx, ty = 21 - hgt;
    for (let y = 21; y >= 21 - hgt; y--) {
      const t = (21 - y) / hgt;
      const x = bx + Math.round(lean * t * t * 1.6);
      b.set(x, y, y > 18 ? R.reed[0] : col);
      tx = x; ty = y;
    }
    if (i < 2) { b.rect(tx, ty + 1, 2, 4, R.cattail[1]); b.rect(tx + 1, ty + 1, 1, 4, R.cattail[0]); }
  }
  return b;
}

function grassTuft(seed, frame) {
  const rng = mulberry32(seed);
  const b = new PixelBuffer(9, 7);
  const sway = [-1, 0, 1][frame];
  for (let i = 0; i < 5; i++) {
    const bx = 1 + Math.floor(rng() * 7), hgt = 3 + Math.floor(rng() * 4);
    const c = rng() < 0.5 ? R.grass[3] : R.grass[4];
    for (let y = 6; y >= 6 - hgt; y--) {
      const t = (6 - y) / hgt;
      b.set(bx + Math.round(sway * t * t), y, y === 6 ? R.grass[2] : c);
    }
  }
  return b;
}

function flowerPatch(seed, color) {
  const rng = mulberry32(seed);
  const b = new PixelBuffer(9, 6);
  for (let i = 0; i < 4; i++) {
    const x = 1 + Math.floor(rng() * 7), y = 1 + Math.floor(rng() * 3);
    b.set(x, y + 1, R.grass[1]);
    b.set(x, y + 2, R.grass[1]);
    b.set(x, y, color);
    b.set(x + 1, y, mix(color, 0xffffff, 0.3));
  }
  return b;
}

// Molo in legno: assi trasversali, travi laterali, pali e ombra sull'acqua a destra.
export function drawDock(w, len) {
  const b = new PixelBuffer(w + 8, len + 8);
  const ox = 3;
  const rng = mulberry32(99);
  b.rect(ox + w, 3, 4, len, 0x06202e, 80); // ombra
  for (let y = 0; y < len; y++) {
    const row = y % 4;
    const plankShade = Math.floor(y / 4) % 3;
    for (let x = 0; x < w; x++) {
      let c = [R.trunk[2], mix(R.trunk[2], R.hat[1], 0.25), R.trunk[2]][plankShade];
      if (row === 3) c = R.trunk[0];
      else if (row === 0) c = mix(c, R.hat[2], 0.25);
      if (x === 0 || x === w - 1) c = R.trunk[0];
      if (row !== 3 && rng() < 0.04) c = R.trunk[1];
      b.set(ox + x, y, c);
    }
  }
  for (let y = 6; y < len; y += 24)
    for (const px of [ox - 3, ox + w]) {
      b.rect(px, y, 3, 5, R.trunk[1]);
      b.rect(px, y, 3, 1, R.trunk[2]);
      b.rect(px, y + 5, 3, 2, R.water[3], 200);
    }
  b.outline(0.35);
  return b;
}

// ===========================================================================
// PICCOLI EFFETTI
// ===========================================================================

function dragonfly(f) {
  const b = new PixelBuffer(9, 5);
  b.line(1, 2, 6, 2, R.dragonfly[0]);
  b.set(7, 2, R.dragonfly[1]);
  b.set(8, 2, R.dragonfly[1]);
  const wy = f ? [1, 3] : [0, 4];
  for (const y of wy) for (let x = 4; x <= 6; x++) b.set(x, y, R.dragonfly[2], 190);
  return b;
}

function bird(f) {
  const b = new PixelBuffer(9, 5);
  b.set(4, 3, R.bird[0]);
  const pts = f === 0
    ? [[0, 0], [1, 1], [2, 2], [3, 2], [5, 2], [6, 2], [7, 1], [8, 0]]
    : [[0, 3], [1, 2], [2, 2], [3, 3], [5, 3], [6, 2], [7, 2], [8, 3]];
  for (const [x, y] of pts) b.set(x, y, R.bird[1]);
  return b;
}

function sparkle(f) {
  const b = new PixelBuffer(5, 5);
  const c = R.foam[1];
  b.set(2, 2, c);
  if (f === 1 || f === 3) [[1, 2], [3, 2], [2, 1], [2, 3]].forEach(([x, y]) => b.set(x, y, c, 170));
  if (f === 2) [[1, 2], [3, 2], [2, 1], [2, 3], [0, 2], [4, 2], [2, 0], [2, 4]].forEach(([x, y], i) => b.set(x, y, c, i < 4 ? 220 : 120));
  return b;
}

function wake(f) {
  const b = new PixelBuffer(10, 5);
  const rx = [2, 3, 4][f], a = [230, 170, 100][f];
  b.ellipse(4.5, 2, rx, rx * 0.45, R.foam[1], a);
  return b;
}

function ring(f) {
  const b = new PixelBuffer(24, 12);
  const rx = 2 + f * 1.9, ry = rx * 0.5, a = Math.round(230 - f * 34);
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    b.set(11.5 + Math.cos(ang) * rx, 5.5 + Math.sin(ang) * ry, R.foam[1], a);
  }
  return b;
}

function cloud(rng, w, h) {
  const b = new PixelBuffer(w, h);
  const cs = [];
  const n = Math.round(w / 9);
  for (let i = 0; i < n; i++) {
    const x = w * 0.15 + (w * 0.7 * i) / (n - 1);
    const r = h * (0.28 + rng() * 0.3) * (1 - Math.abs(i / (n - 1) - 0.5));
    cs.push([x, h - r * 0.8 - 2, r + 3]);
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (y > h - 3) continue;
      if (!cs.some(([px, py, r]) => (x - px) ** 2 + ((y - py) * 1.3) ** 2 <= r * r)) continue;
      const c = y > h - 6 ? R.cloud[0] : y > h * 0.55 ? R.cloud[1] : R.cloud[2];
      b.set(x, y, c, 235);
    }
  return b;
}

// Motivo delle onde (piastrellabile): trattini chiari orizzontali.
function wavePattern(seed, w, h, count, alpha) {
  const rng = mulberry32(seed);
  const b = new PixelBuffer(w, h);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rng() * w), y = Math.floor(rng() * h), len = 2 + Math.floor(rng() * 5);
    const c = rng() < 0.4 ? R.foam[0] : R.water[6];
    for (let k = 0; k < len; k++) b.set((x + k) % w, y, c, k === 0 || k === len - 1 ? alpha * 0.5 : alpha);
    if (len > 4) b.set((x + 1) % w, (y + h - 1) % h, c, alpha * 0.5);
  }
  return b;
}


// ===========================================================================
// PESCA: galleggiante, bollicine dei branchi, "!" dell'abboccata
// ===========================================================================

// Galleggiante rosso e bianco. frame 0/1 = dondola, 2 = affonda (abboccata).
function bobber(f) {
  const b = new PixelBuffer(7, 9);
  const dy = [0, 1, 4][f];
  b.ellipse(3, 7.5, 3, 1.2, R.foam[1], 150); // anello sull'acqua
  b.rect(3, dy, 1, 2, R.motor[1]); // antenna
  b.ellipse(3, dy + 3, 2, 2, (x, y) => (y < dy + 3 ? R.stripe[2] : y === dy + 3 ? R.stripe[1] : R.hull[2]));
  if (f < 2) b.rect(1, 6, 5, 1, R.water[1], 170); // linea dell'acqua
  b.set(2, dy + 2, 0xffffff);
  return b;
}

// Bollicina che sale e scoppia (vista dall'alto): punto -> cerchietto -> anello -> spruzzo.
function bubble(f) {
  const b = new PixelBuffer(7, 7);
  const c = R.foam[1], l = R.water[6];
  if (f === 0) b.set(3, 3, c, 220);
  if (f === 1) { b.rect(3, 2, 1, 3, l, 220); b.rect(2, 3, 3, 1, l, 220); b.set(3, 3, c); }
  if (f === 2) { b.ellipse(3, 3, 1.6, 1.6, l, 200); b.set(2, 2, c); }
  if (f === 3) { for (let a = 0; a < 12; a++) b.set(3 + Math.round(Math.cos(a / 1.9) * 2.4), 3 + Math.round(Math.sin(a / 1.9) * 2.4), c, 170); b.set(2, 2, c); }
  if (f === 4) [[0, 3], [6, 3], [3, 0], [3, 6], [1, 1], [5, 5]].forEach(([x, y]) => b.set(x, y, c, 120));
  return b;
}

function exclaim() {
  // fumetto bianco con "!" rosso e codina verso il basso
  const b = new PixelBuffer(13, 17);
  b.rect(1, 0, 11, 13, R.cloud[2]);
  b.rect(0, 1, 13, 11, R.cloud[2]);
  b.rect(1, 11, 11, 1, R.cloud[1]);
  b.rect(5, 13, 3, 1, R.cloud[2]);
  b.rect(6, 14, 1, 2, R.cloud[2]);
  b.rect(5, 2, 3, 6, R.stripe[1]);
  b.rect(5, 2, 1, 6, R.stripe[2]);
  b.rect(5, 9, 3, 2, R.stripe[1]);
  return b.outline(0.6);
}


// Cassa di legno per i pesci (riepilogo), vista dall'alto-davanti. 64x40
export function drawCrate() {
  const b = new PixelBuffer(64, 40);
  b.ellipse(32, 37, 30, 3, 0x000000, 70);
  b.rect(2, 4, 60, 8, R.trunk[0]); // interno in ombra
  for (let y = 12; y < 36; y++)
    for (let x = 2; x < 62; x++) {
      const plank = Math.floor((y - 12) / 8);
      let c = plank === 1 ? mix(R.trunk[2], R.hat[1], 0.3) : R.trunk[2];
      if ((y - 12) % 8 === 7) c = R.trunk[0];
      if (x < 6 || x > 57) c = R.trunk[1];
      b.set(x, y, c);
    }
  b.rect(2, 2, 60, 2, mix(R.trunk[2], R.hat[2], 0.35)); // bordo
  b.rect(2, 10, 60, 2, mix(R.trunk[2], R.hat[2], 0.35));
  for (const x of [4, 59]) for (const y of [14, 22, 30]) b.set(x, y, R.rock[3]); // chiodi
  return b.outline(0.45);
}


// ===========================================================================
// CANOA: canoista con casco e giubbotto, pagaia doppia (4 fotogrammi di pagaiata)
// ===========================================================================

function canoeSide(f) {
  const b = new PixelBuffer(44, 24);
  // pagaia: ruota attorno alle mani, una pala in acqua alla volta
  const ang = [-0.55, -0.2, 0.55, 0.2][f];
  const px = 22, py = 11;
  for (let t = -13; t <= 13; t++) {
    const x = Math.round(px + Math.cos(ang) * t), y = Math.round(py + Math.sin(ang) * t * 0.9);
    b.set(x, y, Math.abs(t) > 9 ? R.paddle[2] : R.paddle[1]);
    if (Math.abs(t) > 9) b.set(x, y + 1, R.paddle[2]);
  }
  // canoista
  b.ellipse(22, 7, 3, 3, (x, y, nx) => (nx < -0.3 ? R.helmet[2] : nx > 0.4 ? R.helmet[0] : R.helmet[1]));
  b.rect(21, 8, 4, 3, R.skin[1]);
  b.set(23, 9, R.eye[0]);
  b.rect(19, 11, 7, 6, R.lifevest[1]);
  b.rect(19, 11, 1, 6, R.lifevest[2]);
  b.rect(25, 11, 1, 6, R.lifevest[0]);
  b.rect(21, 13, 3, 1, R.hivis ? R.hivis[1] : R.lifevest[2]);
  // scafo affusolato a entrambe le estremità
  for (let x = 2; x <= 41; x++) {
    const e = Math.min(x - 2, 41 - x);
    const top = 16 + (e < 6 ? Math.round((6 - e) * -0.4) : 0);
    const bot = 19 - (e < 8 ? Math.round((8 - e) * 0.38) : 0);
    for (let y = top; y <= bot; y++) {
      let c = R.canoe[1];
      if (y === top) c = R.canoe[2];
      else if (y >= bot) c = R.canoe[0];
      b.set(x, y, c);
    }
  }
  b.rect(17, 16, 10, 1, R.canoe[0]); // pozzetto
  b.outline(0.5);
  foamDots(b, f, [[6, 20], [12, 21], [30, 21], [37, 20]]);
  return b;
}

function canoeEnd(f, front) {
  const b = new PixelBuffer(30, 26);
  const k = [0, 1, 0, 1][f];
  const up = f < 2; // quale pala è alta
  // pagaia orizzontale inclinata
  for (let x = 1; x <= 28; x++) {
    const y = Math.round(12 + (x - 15) * (up ? -0.22 : 0.22));
    b.set(x, y, x < 5 || x > 25 ? R.paddle[2] : R.paddle[1]);
    if (x < 5 || x > 25) b.set(x, y + 1, R.paddle[2]);
  }
  b.ellipse(15, 6 + k, 3.2, 3, (x, y, nx) => (nx < -0.3 ? R.helmet[2] : nx > 0.4 ? R.helmet[0] : R.helmet[1]));
  if (front) { b.rect(13, 7 + k, 5, 3, R.skin[1]); b.set(14, 8 + k, R.eye[0]); b.set(16, 8 + k, R.eye[0]); }
  else b.rect(13, 8 + k, 5, 2, R.helmet[0]);
  b.rect(11, 10 + k, 9, 7, R.lifevest[1]);
  b.rect(11, 10 + k, 1, 7, R.lifevest[2]);
  b.rect(19, 10 + k, 1, 7, R.lifevest[0]);
  b.ellipse(15, 18, 4.5, 3.2, R.canoe[0]);
  b.ellipse(15, 21, 3.5, 3, (x, y, nx) => (nx < -0.3 ? R.canoe[2] : R.canoe[1]));
  b.outline(0.5);
  foamDots(b, f, [[11, 23], [19, 23], [15, 24]]);
  return b;
}


// ===========================================================================
// JEEP BIANCA (64x36 di lato, 40x44 davanti/dietro) e CARRELLO PORTABARCA
// ===========================================================================

function wheelSide(b, cx, cy, r, f) {
  b.ellipse(cx, cy, r, r, (x, y, nx, ny) => (ny < -0.5 ? R.tire[2] : ny > 0.5 ? R.tire[0] : R.tire[1]));
  b.ellipse(cx, cy, r * 0.5, r * 0.5, (x, y, nx) => (nx < 0 ? R.steel[2] : R.steel[1]));
  // bullone che gira: dà l'idea della ruota in movimento
  const a = (f / 4) * Math.PI * 2;
  b.set(Math.round(cx + Math.cos(a) * r * 0.75), Math.round(cy + Math.sin(a) * r * 0.75), R.tire[2]);
  b.set(Math.round(cx), Math.round(cy), R.steel[0]);
}

function jeepSide(f, driver) {
  const b = new PixelBuffer(64, 36);
  const k = [0, 1, 0, 0][f]; // piccolo sobbalzo
  // ruota di scorta sul retro
  b.ellipse(3, 17 + k, 3, 6, (x, y, nx) => (nx < 0 ? R.tire[2] : R.tire[1]));
  // carrozzeria bassa
  b.rect(4, 15 + k, 58, 12, R.jeep[2]);
  b.rect(4, 15 + k, 58, 1, R.jeep[3]);
  b.rect(4, 24 + k, 58, 3, R.jeep[1]);
  b.rect(4, 26 + k, 58, 1, R.jeep[0]);
  // cofano un filo più basso e muso
  b.rect(42, 13 + k, 20, 3, R.jeep[2]);
  b.rect(42, 13 + k, 20, 1, R.jeep[3]);
  b.rect(60, 14 + k, 3, 10, R.jeep[1]);
  b.rect(61, 16 + k, 2, 3, R.lamp[0]);
  b.rect(4, 17 + k, 2, 3, R.lamp[1]);
  // abitacolo con tettuccio
  b.rect(12, 3 + k, 30, 12, R.jeep[2]);
  b.rect(12, 2 + k, 31, 2, R.jeep[3]);
  b.rect(14, 5 + k, 12, 8, R.glass[1]);
  b.rect(28, 5 + k, 12, 8, R.glass[1]);
  b.rect(14, 5 + k, 12, 2, R.glass[2]);
  b.rect(28, 5 + k, 12, 2, R.glass[2]);
  b.rect(40, 4 + k, 2, 11, R.jeep[1]); // montante del parabrezza
  // Lele alla guida: si vede la testa dal finestrino
  if (driver) {
    curls(b, [[31, 9 + k, 2.2], [30, 11 + k, 1.6]]);
    b.ellipse(35, 10 + k, 3, 3, (x, y, nx) => (nx < -0.5 ? R.skin[0] : R.skin[1]));
    b.set(37, 10 + k, EYE);
    b.rect(31, 5 + k, 8, 2, R.hat[1]);
    b.rect(30, 7 + k, 10, 1, R.hat[0]);
    b.rect(14, 5 + k, 12, 8, R.glass[1]); // vetro posteriore resta vuoto
    b.rect(14, 5 + k, 12, 2, R.glass[2]);
  }
  // portiera, maniglia, parafanghi
  b.rect(27, 15 + k, 1, 10, R.jeep[1]);
  b.rect(30, 17 + k, 3, 1, R.steel[1]);
  b.rect(8, 20 + k, 14, 3, R.steel[0]);
  b.rect(44, 20 + k, 14, 3, R.steel[0]);
  b.rect(4, 21 + k, 58, 1, R.jeep[1]); // fascia
  b.outline(0.55);
  wheelSide(b, 15, 28, 6.5, f);
  wheelSide(b, 51, 28, 6.5, f);
  return b;
}

function jeepEnd(f, front, driver) {
  const b = new PixelBuffer(40, 44);
  const k = [0, 1, 0, 0][f];
  // ruote che spuntano ai lati, in basso
  for (const x of [3, 31]) { b.rect(x, 30, 6, 11, R.tire[1]); b.rect(x, 30 + (f % 2) * 4, 6, 2, R.tire[2]); }
  // corpo
  b.rect(5, 18 + k, 30, 18, R.jeep[2]);
  b.rect(5, 18 + k, 30, 1, R.jeep[3]);
  b.rect(5, 33 + k, 30, 3, R.jeep[1]);
  b.rect(7, 4 + k, 26, 15, R.jeep[2]);
  b.rect(7, 3 + k, 26, 2, R.jeep[3]);
  b.rect(9, 6 + k, 22, 10, R.glass[1]);
  b.rect(9, 6 + k, 22, 3, R.glass[2]);
  if (driver) {
    // Lele visto da davanti / da dietro
    curls(b, [[13, 12 + k, 2], [18, 12 + k, 2]]);
    b.ellipse(15.5, 13 + k, 3, 3, front ? R.skin[1] : R.hair[1]);
    b.rect(12, 9 + k, 8, 2, R.hat[1]);
    b.rect(11, 11 + k, 10, 1, R.hat[0]);
    if (front) { b.set(14, 13 + k, EYE); b.set(17, 13 + k, EYE); }
  }
  if (front) {
    // griglia, fari tondi, paraurti
    for (let x = 14; x <= 25; x += 2) b.rect(x, 22 + k, 1, 7, R.steel[0]);
    b.ellipse(9.5, 24 + k, 2.4, 2.4, R.lamp[0]);
    b.ellipse(30.5, 24 + k, 2.4, 2.4, R.lamp[0]);
    b.rect(4, 34 + k, 32, 3, R.steel[1]);
  } else {
    b.ellipse(20, 26 + k, 6, 6, (x, y, nx, ny) => (ny < -0.4 ? R.tire[2] : R.tire[1])); // ruota di scorta
    b.ellipse(20, 26 + k, 2.5, 2.5, R.steel[1]);
    b.rect(6, 21 + k, 3, 4, R.lamp[1]);
    b.rect(31, 21 + k, 3, 4, R.lamp[1]);
    b.rect(4, 34 + k, 32, 3, R.steel[1]);
    b.rect(18, 37 + k, 4, 3, R.steel[0]); // gancio di traino
  }
  b.outline(0.55);
  return b;
}

// carrello visto di lato, timone a destra (verso la jeep che va a destra)
function trailerSide(loaded) {
  const b = new PixelBuffer(60, 34);
  if (loaded) {
    const boat = boatSide(0, EMPTY);
    boat.blitTo(b, 6, -6);
  }
  b.rect(6, 25, 44, 2, R.steel[1]);
  b.rect(6, 25, 44, 1, R.steel[2]);
  b.rect(10, 22, 2, 3, R.steel[0]); // rulli
  b.rect(40, 22, 2, 3, R.steel[0]);
  b.line(50, 26, 59, 24, R.steel[1]); // timone
  b.rect(57, 23, 3, 2, R.steel[0]);
  b.rect(19, 23, 14, 3, R.steel[0]); // parafango
  b.outline(0.5);
  wheelSide(b, 26, 28, 4.5, 0);
  return b;
}

// carrello visto dall'alto-dietro, in verticale; timone in alto (drawbarTop) o in basso
function trailerEnd(loaded, drawbarTop) {
  const b = new PixelBuffer(32, 60);
  const y0 = 8, y1 = 52;
  for (const x of [8, 22]) b.rect(x, y0, 2, y1 - y0, R.steel[1]);
  for (let y = y0 + 4; y < y1; y += 9) b.rect(8, y, 16, 1, R.steel[0]);
  for (const x of [3, 25]) { b.rect(x, 26, 4, 10, R.tire[1]); b.rect(x, 26, 4, 2, R.tire[2]); }
  if (drawbarTop) { b.line(9, y0, 16, 1, R.steel[1]); b.line(23, y0, 16, 1, R.steel[1]); b.rect(15, 0, 3, 2, R.steel[0]); }
  else { b.line(9, y1, 16, 58, R.steel[1]); b.line(23, y1, 16, 58, R.steel[1]); b.rect(15, 58, 3, 2, R.steel[0]); }
  if (loaded) {
    // scafo visto dall'alto: bordo bianco, interno, fascia rossa, prua verso il timone
    const bowTop = drawbarTop;
    for (let y = 6; y <= 54; y++) {
      const t = bowTop ? (y - 6) / 48 : (54 - y) / 48;
      const half = Math.round(t < 0.3 ? 3 + t * 26 : 11);
      for (let x = 16 - half; x <= 15 + half; x++) {
        const edge = x === 16 - half || x === 15 + half;
        const inner = Math.abs(x - 15.5) < half - 2 && y > 9 && y < 51;
        b.set(x, y, edge ? R.stripe[1] : inner ? R.hullIn[0] : R.hull[2]);
      }
    }
    // panca e motore a poppa
    b.rect(8, 30, 16, 2, R.hull[1]);
    const sy = bowTop ? 52 : 3;
    b.rect(13, sy, 6, 5, R.motor[1]);
    b.rect(13, sy, 6, 1, R.motor[2]);
  }
  b.outline(0.5);
  return b;
}

// ===========================================================================
// COSTRUZIONE ATLAS E ANIMAZIONI
// ===========================================================================

export function buildSpriteAtlas(scene) {
  const atlas = new Atlas('atlas', 1024);
  const rng = mulberry32(2024);

  // Lele a piedi
  for (let f = 0; f < 4; f++) {
    atlas.add(`lele_down_${f}`, leleWalk('down', f));
    atlas.add(`lele_up_${f}`, leleWalk('up', f));
    const side = leleWalk('side', f);
    atlas.add(`lele_right_${f}`, side);
    atlas.add(`lele_left_${f}`, side.flipped());
  }
  // Barca
  for (let f = 0; f < 4; f++) {
    const s = boatSide(f);
    atlas.add(`boat_right_${f}`, s);
    atlas.add(`boat_left_${f}`, s.flipped());
    atlas.add(`boat_down_${f}`, boatFront(f));
    atlas.add(`boat_up_${f}`, boatBack(f));
    const ws = boatSide(f, WARDEN);
    atlas.add(`warden_right_${f}`, ws);
    atlas.add(`warden_left_${f}`, ws.flipped());
    atlas.add(`warden_down_${f}`, boatFront(f, WARDEN));
    atlas.add(`warden_up_${f}`, boatBack(f, WARDEN));
  }
  atlas.add('boat_shadow_h', boatShadow(46, 9));
  atlas.add('boat_shadow_v', boatShadow(28, 10));

  // Icone
  atlas.add('icon_perch', perchIcon());
  atlas.add('icon_trout', troutIcon());
  atlas.add('icon_sun', sunIcon());
  atlas.add('icon_moon', moonIcon());

  // Vegetazione (più varianti per tipo)
  for (let v = 0; v < 2; v++) {
    atlas.add(`pine_big_${v}`, conifer(rng, 26, 48, R.pine, 5));
    atlas.add(`pine_mid_${v}`, conifer(rng, 20, 36, R.pine, 4));
    atlas.add(`pine_small_${v}`, conifer(rng, 15, 26, R.pine, 3));
    atlas.add(`larch_${v}`, conifer(rng, 18, 38, R.larch, 6, 0.85));
    atlas.add(`broadleaf_${v}`, broadleaf(rng, 28, 34));
    atlas.add(`bush_${v}`, bush(rng, v ? R.flower[3] : null));
  }
  atlas.add('rock_s', rock(rng, 10, 7, false));
  atlas.add('rock_m', rock(rng, 15, 10, true));
  atlas.add('rock_l', rock(rng, 21, 13, true));
  for (let v = 0; v < 3; v++)
    for (let f = 0; f < 3; f++) atlas.add(`reeds${v}_${f}`, reeds(500 + v, f));
  for (let v = 0; v < 2; v++)
    for (let f = 0; f < 3; f++) atlas.add(`tuft${v}_${f}`, grassTuft(700 + v, f));
  R.flower.forEach((c, i) => atlas.add(`flowers_${i}`, flowerPatch(800 + i, c)));

  // Effetti
  for (let f = 0; f < 2; f++) {
    atlas.add(`dfly_${f}`, dragonfly(f));
    atlas.add(`bird_${f}`, bird(f));
  }
  for (let f = 0; f < 4; f++) atlas.add(`sparkle_${f}`, sparkle(f));
  for (let f = 0; f < 3; f++) atlas.add(`wake_${f}`, wake(f));
  for (let f = 0; f < 6; f++) atlas.add(`ring_${f}`, ring(f));
  const drop = new PixelBuffer(2, 2);
  drop.rect(0, 0, 2, 2, R.foam[1], 230);
  atlas.add('drop', drop);
  const rain = new PixelBuffer(1, 6);
  for (let y = 0; y < 6; y++) rain.set(0, y, 0xcfe4f6, 60 + y * 25);
  atlas.add('rain', rain);
  for (let f = 0; f < 3; f++) atlas.add(`bobber_${f}`, bobber(f));
  for (let f = 0; f < 5; f++) atlas.add(`bubble_${f}`, bubble(f));
  atlas.add('exclaim', exclaim());
  atlas.add('crate', drawCrate());
  for (let f = 0; f < 4; f++) {
    for (const drv of [true, false]) {
      const p = drv ? 'jeep' : 'jeepe';
      const sd = jeepSide(f, drv);
      atlas.add(`${p}_right_${f}`, sd);
      atlas.add(`${p}_left_${f}`, sd.flipped());
      atlas.add(`${p}_down_${f}`, jeepEnd(f, true, drv));
      atlas.add(`${p}_up_${f}`, jeepEnd(f, false, drv));
    }
  }
  for (const ld of [true, false]) {
    const p = ld ? 'trailer_full' : 'trailer_empty';
    const t = trailerSide(ld);
    atlas.add(`${p}_right`, t);
    atlas.add(`${p}_left`, t.flipped());
    atlas.add(`${p}_up`, trailerEnd(ld, true));
    atlas.add(`${p}_down`, trailerEnd(ld, false));
  }
  atlas.add('boat_empty_down', boatFront(0, EMPTY));
  atlas.add('boat_empty_right', boatSide(0, EMPTY));
  for (let f = 0; f < 4; f++) {
    const c = canoeSide(f);
    atlas.add(`canoe_right_${f}`, c);
    atlas.add(`canoe_left_${f}`, c.flipped());
    atlas.add(`canoe_down_${f}`, canoeEnd(f, true));
    atlas.add(`canoe_up_${f}`, canoeEnd(f, false));
  }
  atlas.add('cloud_0', cloud(rng, 72, 24));
  atlas.add('cloud_1', cloud(rng, 50, 18));
  atlas.add('cloud_2', cloud(rng, 96, 28));

  atlas.build(scene);

  // Texture piastrellabili (fuori dall'atlas perché servono a TileSprite).
  wavePattern(1, 128, 64, 70, 150).toTexture(scene, 'waves_a');
  wavePattern(2, 96, 48, 40, 110).toTexture(scene, 'waves_b');
  createSoftTextures(scene);
  createAnims(scene);
}

// Texture "morbide" (non pixel art): nebbia e raggi di luce.
function createSoftTextures(scene) {
  const mist = scene.textures.createCanvas('mist', 256, 128);
  let ctx = mist.getContext();
  const rng = mulberry32(77);
  for (let i = 0; i < 26; i++) {
    const x = rng() * 256, y = rng() * 128, r = 20 + rng() * 40;
    for (const dx of [-256, 0, 256])
      for (const dy of [-128, 0, 128]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, 'rgba(255,255,255,0.22)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
  }
  mist.refresh();

  const rays = scene.textures.createCanvas('rays', 480, 270);
  ctx = rays.getContext();
  for (let i = 0; i < 6; i++) {
    const x = 260 + i * 46 + rng() * 20, w = 10 + rng() * 22;
    const g = ctx.createLinearGradient(0, 0, 0, 270);
    g.addColorStop(0, 'rgba(255,240,200,0.55)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + w, -10);
    ctx.lineTo(x + w - 170, 280);
    ctx.lineTo(x - 170 - w * 0.5, 280);
    ctx.closePath();
    ctx.fill();
  }
  rays.refresh();
}

function createAnims(scene) {
  const A = scene.anims;
  const frames = (prefix, n) => Array.from({ length: n }, (_, i) => ({ key: 'atlas', frame: `${prefix}_${i}` }));
  for (const d of ['down', 'up', 'left', 'right']) {
    A.create({ key: `lele_walk_${d}`, frames: frames(`lele_${d}`, 4), frameRate: 8, repeat: -1 });
    A.create({ key: `boat_${d}`, frames: frames(`boat_${d}`, 4), frameRate: 7, repeat: -1 });
    A.create({ key: `warden_${d}`, frames: frames(`warden_${d}`, 4), frameRate: 7, repeat: -1 });
    A.create({ key: `canoe_${d}`, frames: frames(`canoe_${d}`, 4), frameRate: 5, repeat: -1 });
    A.create({ key: `jeep_${d}`, frames: frames(`jeep_${d}`, 4), frameRate: 10, repeat: -1 });
  }
  for (let v = 0; v < 3; v++) A.create({ key: `reeds${v}`, frames: frames(`reeds${v}`, 3), frameRate: 2, repeat: -1, yoyo: true });
  for (let v = 0; v < 2; v++) A.create({ key: `tuft${v}`, frames: frames(`tuft${v}`, 3), frameRate: 2, repeat: -1, yoyo: true });
  A.create({ key: 'dfly', frames: frames('dfly', 2), frameRate: 24, repeat: -1 });
  A.create({ key: 'bird', frames: frames('bird', 2), frameRate: 5, repeat: -1 });
  A.create({ key: 'sparkle', frames: frames('sparkle', 4), frameRate: 10 });
  A.create({ key: 'wake', frames: frames('wake', 3), frameRate: 4 });
  A.create({ key: 'ring', frames: frames('ring', 6), frameRate: 9 });
  A.create({ key: 'bubble', frames: frames('bubble', 5), frameRate: 7 });
  A.create({ key: 'bobber_idle', frames: frames('bobber', 2), frameRate: 2, repeat: -1 });
}
