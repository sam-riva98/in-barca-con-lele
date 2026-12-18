// Dimensioni dello schermo e parametri della mappa del lago (tutto in pixel).

export const SCREEN = { width: 480, height: 270 };

export const WORLD = {
  width: 1600,
  height: 1040,
  seed: 11,          // cambia il seed per un lago diverso (stessa forma ad ogni avvio)

  lake: {
    cx: 800, cy: 560, // centro dell'ellisse
    rx: 690, ry: 340, // raggi
    wobble: 0.16,     // irregolarità della riva
    islands: [
      { x: 1180, y: 470, r: 46 },
      { x: 400, y: 640, r: 30 },
    ],
  },

  // Sopra questa riga (circa) c'è lo sfondo con montagne e cielo in parallasse.
  horizonGap: 26,     // px di terra tra l'orizzonte e la riva nord del lago

  dock: {
    x: 770,           // bordo sinistro del molo
    width: 30,
    length: 96,       // quanto entra nel lago
  },

  road: { width: 26 },

  // La camera tiene la barca un po' più in basso del centro (più cielo e montagne visibili).
  cameraOffsetY: 26,
};

// Mappa dell'arrivo in jeep (DriveScene): strada nel bosco fino alla rampa di varo.
export const DRIVE = {
  width: 480,
  height: 980,
  seed: 11,
  shoreY: 190,    // dove finisce l'acqua (in alto) e inizia la riva
  roadAmp: 130,   // ampiezza delle curve della strada
  roadWidth: 30,
};
