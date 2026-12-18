// TUTTI i numeri di bilanciamento del gioco stanno qui.

export const BALANCE = {
  day: {
    durationSec: 360, // durata reale di una giornata (alba -> tramonto), default 6 minuti
    startHour: 6,     // orologio di gioco all'alba
    endHour: 20,      // orologio di gioco al tramonto
    clockStepMin: 10, // l'orologio dell'HUD scatta ogni N minuti di gioco
  },

  boat: {
    acceleration: 170, // px/s^2 quando premi una freccia
    maxSpeed: 78,      // px/s
    drag: 95,          // px/s^2 di frenata quando lasci i tasti
    hitRx: 16,         // semiasse orizzontale della collisione (px)
    hitRy: 6,          // semiasse verticale
    bounce: 0.25,      // rimbalzo contro la riva (0 = si ferma)
    wakeEveryMs: 70,   // ogni quanto lascia una scia
    wakeMinSpeed: 14,  // sotto questa velocità niente scia
    splashSpeed: 60,   // sopra questa velocità schizzi a prua
  },

  // Limiti di legge (guardiapesca).
  legalLimits: { perch: 30, trout: 6 },

  // --- Pesca ---------------------------------------------------------------
  fishing: {
    castMin: 28,            // distanza minima del lancio (px)
    castMax: 120,           // distanza massima (carica piena)
    chargePerSec: 1.1,      // velocità di carica tenendo premuto Spazio (va avanti e indietro)
    castFlightMs: 520,      // durata del volo del galleggiante
    waitInSchool: [1.4, 4.2], // secondi di attesa prima dell'abboccata dentro un branco
    randomBitePerSec: 0.025,  // probabilità al secondo di un pesce "a caso" fuori dai branchi
    randomTroutShare: 0.2,    // quota di trote tra i pesci a caso
    escapeSpookPx: 70,        // quanto si sposta un branco quando un pesce scappa
  },

  // Specie: abboccata, mini-gioco di recupero e punteggio (punti usati dalla Fase 4).
  species: {
    perch: {
      name: 'PERSICO',
      biteWindowMs: 950,  // tempo per premere Spazio dopo il "!"
      zone: 0.30,         // larghezza della zona verde (0..1 della barra)
      zoneSpeed: 0.35,    // velocità con cui si sposta la zona verde
      zoneJumpEvery: [0.6, 1.4], // ogni quanto il pesce cambia direzione (s)
      gain: 0.32,         // progresso al secondo se sei nella zona verde
      loss: 0.22,         // progresso perso al secondo se sei fuori
      points: 10,          // punti per pesce
    },
    trout: {
      name: 'TROTA',
      biteWindowMs: 650,
      zone: 0.20,
      zoneSpeed: 0.6,
      zoneJumpEvery: [0.35, 0.9],
      gain: 0.24,
      loss: 0.3,
      points: 25,
    },
  },

  reel: {
    tensionUp: 1.25,       // tenendo Spazio la tensione sale (per secondo)
    tensionDown: 0.95,     // lasciando Spazio scende
    startProgress: 0.3,    // progresso iniziale della cattura
    snapAfterSec: 0.45,    // tensione al massimo per più di così -> la lenza si spezza
  },

  // --- Jeep e Lele a piedi (DriveScene) ----------------------------------
  drive: {
    acceleration: 150,  // px/s^2
    maxSpeed: 92,       // px/s sulla strada
    offroadFactor: 0.4, // fuori strada (erba) la velocità massima si riduce così
    drag: 150,          // frenata quando lasci i tasti
    hitRx: 13,          // collisione della jeep con alberi e acqua
    hitRy: 6,
    trailerLength: 31,  // distanza gancio-carrello (px)
    walkSpeed: 52,      // Lele a piedi
    reach: 24,          // distanza per interagire con Z (barca, carrello, jeep)
  },

  // --- Guardiapesca (i valori che cambiano col giorno stanno in levels.js) ---
  warden: {
    chaseSpeed: 66,       // px/s quando ti ha visto e viene a controllarti
    viewRange: 96,        // lunghezza del cono di visuale (px)
    viewHalfAngle: 30,    // semi-apertura del cono (gradi)
    turnRate: 2.4,        // rad/s: quanto in fretta gira la prua (e il cono)
    inspectDist: 40,      // a questa distanza si ferma e fa il controllo
    inspectSec: 2.4,      // durata del controllo
    cooldownSec: 50,      // dopo un controllo in regola ti lascia in pace per un po'
    giveUpSec: 12,        // se non ti raggiunge entro questo tempo torna a pattugliare
    indicatorRange: 420,  // l'indicatore a bordo schermo compare sotto questa distanza
  },

  // --- Fine giornata e punteggio -------------------------------------------
  endOfDay: {
    dockRange: 44,        // distanza dalla punta del molo per poter attraccare (Z)
    lateGraceSec: 30,     // secondi reali dopo il tramonto prima che la giornata finisca da sola
  },
  // Punti dei pesci: vedi species.*.points (persico 10, trota 25).
  // I pesci oltre il limite di legge valgono come gli altri: il rischio è il guardiapesca.
  score: {
    onTimeBonus: 100,     // rientro al molo prima del tramonto
    fullTargetBonus: 150, // raggiunto il massimo consigliato del giorno restando nei limiti
    dayClearBonus: 50,    // giorno superato: 50 x numero del giorno
  },

  ambient: {
    birdsEverySec: [8, 18],  // intervallo casuale tra uno stormo e l'altro
    dragonflies: 14,
    sparklesPerSec: 9,
  },
};
