// Configurazione dei giorni (livelli).
//
// PER AGGIUNGERE UN GIORNO basta aggiungere un oggetto a LEVELS: ogni campo che manca
// viene preso dai valori BASE_* qui sotto. Oltre l'ultimo giorno definito si riusa l'ultimo.
//
// Campi di un giorno:
//   name, intro        titolo e due righe mostrate nella schermata d'apertura
//   minFish            pesci (persici + trote) necessari per superare il giorno
//   maxRecommended     obiettivo pieno: raggiungerlo (restando nei limiti) dà un bonus
//   fishDifficulty     moltiplicatore della difficoltà del recupero (1 = normale)
//   schools            branchi di pesci (vedi BASE_SCHOOLS)
//   warden             guardiapesca (vedi BASE_WARDEN)
//   canoes             canoe con zona di divieto (vedi BASE_CANOES); count 0 = nessuna
//   weather            { rain: 0..1, fog: 0..1 }; si può forzare dall'URL: ?rain=1&fog=0.6
//
// Riferimento per il bilanciamento: un pesce preso bene richiede circa 8-12 secondi
// (lancio, attesa, recupero) e la giornata dura 6 minuti, quindi un giocatore bravo
// arriva a 25-30 pesci in condizioni facili.

const BASE_SCHOOLS = {
  count: 10,              // quanti branchi
  troutShare: 0.3,        // quota di branchi di trote
  perchFish: [4, 8],      // pesci in un branco di persici (min, max)
  troutFish: [2, 4],
  perchRadius: [26, 36],  // raggio del branco (px)
  troutRadius: [18, 26],
  driftSpeed: 5,          // velocità di spostamento (px/s)
  minDistance: 90,        // distanza minima tra branchi
  respawnSec: 40,         // un branco esaurito ricompare altrove dopo N secondi (0 = mai)
};

// Guardiapesca: velocità di pattuglia, sosta ai punti del giro (s), deviazione casuale (px).
const BASE_WARDEN = {
  speed: 34,
  pauseSec: [1.5, 3.5],
  detour: 50,
};

// Canoe: quante, velocità (px/s), raggio della zona di divieto (px), sosta a riva (s),
// e dopo quanti secondi entra in acqua la prima (le altre seguono a distanza di ~25 s).
const BASE_CANOES = {
  count: 0,
  speed: 22,
  zoneRadius: 46,
  restSec: [4, 9],
  firstAfterSec: 15,
};

export const LEVELS = [
  {
    day: 1, name: 'PRIMA USCITA',
    intro: ['LAGO TRANQUILLO E TANTI BRANCHI.', 'IL GUARDIAPESCA PASSA DI RADO.'],
    minFish: 8, maxRecommended: 16, fishDifficulty: 1.0,
    schools: { count: 12, troutShare: 0.25 },
    warden: { speed: 24, pauseSec: [5, 9] },
    weather: { rain: 0, fog: 0 },
  },
  {
    day: 2, name: 'IL GUARDIAPESCA',
    intro: ['MENO BRANCHI E UN GUARDIAPESCA', 'PIU\' ATTENTO. OCCHIO AL SUO CONO!'],
    minFish: 12, maxRecommended: 20, fishDifficulty: 1.0,
    schools: { count: 9 },
    warden: { speed: 34 },
    weather: { rain: 0, fog: 0 },
  },
  {
    day: 3, name: 'ARRIVANO LE CANOE',
    intro: ['ATTORNO ALLE CANOE NON SI PESCA', 'E I PESCI SCAPPANO AL LORO PASSAGGIO.'],
    minFish: 15, maxRecommended: 24, fishDifficulty: 1.1,
    schools: { count: 9 },
    warden: { speed: 36 },
    canoes: { count: 2 },
    weather: { rain: 0, fog: 0.3 },
  },
  {
    day: 4, name: 'PIOGGIA',
    intro: ['PIU\' CANOE E PESCI PIU\' COMBATTIVI.', 'LE TROTE VALGONO DI PIU\'!'],
    minFish: 18, maxRecommended: 28, fishDifficulty: 1.2,
    schools: { count: 8, troutShare: 0.35 },
    warden: { speed: 40, pauseSec: [1, 2.5] },
    canoes: { count: 3, speed: 24 },
    weather: { rain: 0.5, fog: 0 },
  },
  {
    day: 5, name: 'LA GRANDE GIORNATA',
    intro: ['LAGO AFFOLLATO, NEBBIA E PIOGGIA.', 'SERVE UNA PESCA DA ESPERTO.'],
    minFish: 21, maxRecommended: 32, fishDifficulty: 1.3,
    schools: { count: 8, troutShare: 0.4, respawnSec: 30 },
    warden: { speed: 44, pauseSec: [0.8, 2] },
    canoes: { count: 4, speed: 26, zoneRadius: 50 },
    weather: { rain: 0.8, fog: 0.4 },
  },
];

export function getLevel(day) {
  const lv = LEVELS[Math.min(day, LEVELS.length) - 1];
  return {
    intro: [],
    ...lv,
    day,
    name: day > LEVELS.length ? `GIORNO ${day}` : lv.name,
    schools: { ...BASE_SCHOOLS, ...lv.schools },
    warden: { ...BASE_WARDEN, ...lv.warden },
    canoes: { ...BASE_CANOES, ...lv.canoes },
  };
}
