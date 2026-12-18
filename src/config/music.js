// Musiche chiptune, scritte come "spartiti" testuali. Si possono modificare liberamente.
//
// Ogni brano: bpm, e tre voci. Ogni token è un ottavo (1/8):
//   nota (C4, F#4, Bb3...)   suona la nota
//   -                        prolunga la nota precedente
//   .                        pausa
//   |                        separatore di battuta (ignorato, solo per leggere meglio)
// Batteria: k = cassa, s = rullante, h = charleston, . = pausa
//
// lead = onda quadra stretta (25%), bass = onda triangolare, drums = rumore.

export const MUSIC = {
  // Menu: allegra, in Sol maggiore, sapore "di montagna".
  menu: {
    bpm: 104,
    lead:
      'G4 - B4 D5 E5 - D5 B4 | A4 - - B4 G4 - - . | G4 - B4 D5 E5 - G5 E5 | D5 - B4 A4 G4 - - . |' +
      'C5 - E5 - D5 - B4 - | A4 - C5 - B4 - G4 - | A4 - B4 G4 E4 - G4 A4 | G4 - - - - - . .',
    bass:
      'G2 . D3 . G2 . D3 . | D2 . A2 . D2 . A2 . | G2 . D3 . C3 . G3 . | D3 . A2 . G2 . G2 . |' +
      'C3 . G3 . G2 . D3 . | D2 . A2 . G2 . D3 . | C3 . G2 . E2 . D2 . | G2 . D3 . G2 - - .',
    drums:
      'k . h . s . h h | k . h . s . h . | k . h . s . h h | k . h . s . k . |' +
      'k . h . s . h h | k . h . s . h . | k . h . s . h h | k . s . k . s .',
  },

  // Lago: calma, sospesa, per pescare tranquilli.
  lake: {
    bpm: 80,
    lead:
      'E5 - - - D5 - B4 - | G4 - - - A4 - - - | B4 - D5 - E5 - D5 B4 | A4 - - - - - . . |' +
      'G4 - - - A4 - B4 - | D5 - - - B4 - A4 - | G4 - E4 - G4 - A4 - | G4 - - - - - . .',
    bass:
      'C3 - - - G2 - - - | E2 - - - D2 - - - | C3 - - - G2 - - - | D2 - - - D3 - - - |' +
      'C3 - - - G2 - - - | B2 - - - G2 - - - | A2 - - - E2 - - - | G2 - - - D2 - - -',
    drums:
      '. . h . . . h . | . . h . . . h . | . . h . . . h . | . . h . . . h h |' +
      '. . h . . . h . | . . h . . . h . | . . h . . . h . | . . h . . h h h',
  },

  // Inseguimento del guardiapesca: veloce e in minore.
  chase: {
    bpm: 150,
    lead:
      'A4 C5 A4 C5 B4 D5 B4 D5 | C5 E5 C5 E5 B4 D5 B4 G#4 | A4 C5 A4 C5 B4 D5 B4 D5 | E5 - D5 - C5 - B4 - |',
    bass:
      'A2 A2 A3 A2 G2 G2 G3 G2 | F2 F2 F3 F2 E2 E2 E3 E2 | A2 A2 A3 A2 G2 G2 G3 G2 | F2 F2 E2 E2 E2 E3 E2 E3 |',
    drums:
      'k h s h k k s h | k h s h k k s s | k h s h k k s h | k s k s s s s s |',
  },

  // Strada in jeep: ritmo da viaggio.
  drive: {
    bpm: 122,
    lead:
      'D5 - B4 G4 A4 B4 - . | C5 - A4 F#4 G4 A4 - . | D5 - B4 G4 A4 B4 D5 E5 | D5 - - B4 A4 - - . |' +
      'G4 - G4 A4 B4 - B4 C5 | D5 - E5 D5 B4 - - . | C5 - B4 A4 G4 - A4 B4 | G4 - - - - - . .',
    bass:
      'G2 . G3 . G2 . G3 . | D2 . D3 . D2 . D3 . | G2 . G3 . C3 . C3 . | D2 . D3 . D2 . D3 . |' +
      'G2 . G3 . G2 . G3 . | B2 . B2 . E2 . E3 . | C3 . C3 . D3 . D3 . | G2 . D3 . G2 . . .',
    drums:
      'k . h k s . h . | k . h k s . h h | k . h k s . h . | k . h k s s s . |' +
      'k . h k s . h . | k . h k s . h h | k . h k s . h . | k k s k s s s s',
  },
};

// Brevi motivi che suonano una volta sola (fine giornata, game over...).
export const JINGLES = {
  win: { bpm: 160, lead: 'G4 B4 D5 G5 - D5 G5 - - -', bass: 'G2 . . G3 - D3 G2 - - -' },
  fail: { bpm: 120, lead: 'E5 - D5 - C5 - A4 - - -', bass: 'A2 - G2 - F2 - E2 - - -' },
  gameover: { bpm: 100, lead: 'E5 D#5 D5 C#5 C5 - - B4 - - - -', bass: 'E3 - D#3 - D3 - C#3 - C3 - - -' },
  record: { bpm: 180, lead: 'C5 E5 G5 C6 . G5 C6 - - -', bass: 'C3 . G3 . C3 . C4 - - -' },
};
