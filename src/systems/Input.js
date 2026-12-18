// Pressioni dei tasti che non vanno mai perse.
//
// Phaser.Input.Keyboard.JustDown perde un tocco molto rapido (pressione e rilascio
// nello stesso fotogramma: il rilascio cancella il "just down"). Qui si registra la
// pressione sull'evento stesso e la si consuma alla prima lettura.

/** @returns una funzione che dice (una sola volta) se il tasto è stato premuto. */
export function pressed(key) {
  let flag = false;
  key.on('down', () => { flag = true; });
  return () => {
    const v = flag;
    flag = false;
    return v;
  };
}
