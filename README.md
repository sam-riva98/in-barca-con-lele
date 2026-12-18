# In barca con Lele

[![CI](https://github.com/sam-riva98/in-barca-con-lele/actions/workflows/ci.yml/badge.svg)](https://github.com/sam-riva98/in-barca-con-lele/actions/workflows/ci.yml)
[![Licenza: PolyForm Noncommercial](https://img.shields.io/badge/licenza-non%20commerciale-orange.svg)](LICENSE)

**Gioca subito nel browser: https://sam-riva98.github.io/in-barca-con-lele/**

Videogioco 2D in pixel art moderna per browser (risoluzione interna 480x270, scalata a intero). Phaser 3 + Vite, nessun backend, nessun asset esterno: sprite, sfondi, acqua e font sono generati da codice all'avvio.

## Avvio

```bash
npm install
npm run dev
```

Poi apri http://localhost:5173.

## Build

```bash
npm run build     # crea la cartella dist/
npm run preview   # serve la build in locale
```

La cartella `dist/` si può caricare su qualunque hosting statico.

## Comandi

| Tasto | Azione |
|---|---|
| Frecce | Muovi la barca |
| S | Tira fuori / rimetti via la canna |
| Spazio | Tieni premuto per caricare, rilascia per lanciare; con la lenza in acqua: recupera. Quando compare "!" premi subito per ferrare; durante il recupero tieni/lascia per gestire la tensione |
| P / Esc | Pausa (riprendi, audio sì/no, torna al menu) |
| Z | Interagisci: vara la barca (jeep nella piazzola), sali in barca, attracca al molo, carica la barca sul carrello, sali in jeep |

## Su smartphone e tablet

Il gioco si gioca anche col telefono **in orizzontale** (in verticale compare l'invito a ruotarlo e il gioco si ferma). Sui dispositivi touch compaiono comandi sullo schermo:

| Comando | Equivale a |
|---|---|
| Croce a sinistra (si può far scivolare il dito, anche in diagonale) | Frecce |
| SPAZIO, il pulsante grande (tienilo premuto per caricare e per recuperare) | Spazio |
| S | S (canna) |
| Z | Z (azione) |
| II in alto a destra | Pausa |
| [ ] in alto a sinistra | Schermo intero (Android; su iPhone Safari non lo permette: meglio "Aggiungi a Home") |

In jeep e a piedi restano solo la croce e Z. Menu, pausa e riepilogo si usano toccando le voci.

I comandi sono in `src/ui/TouchControls.js`: "premono" i tasti veri, quindi il resto del gioco non sa se stai usando tastiera o dita. Per vederli anche dal computer aggiungi `?touch` all'indirizzo.

## Debug

- `?timescale=20` fa scorrere la giornata 20 volte più veloce.
- `?rain=1&fog=0.5` forza pioggia e nebbia (valori da 0 a 1; di solito vengono da `levels.js`).
- `?day=3` e `?lake` saltano il menu.
- `?touch` mostra i comandi touch anche sul computer (`?touch=0` li nasconde sul telefono).
- `?lake` salta l'arrivo in jeep e parte direttamente dal lago.
- `?day=3` parte direttamente dal giorno indicato.
- `?debug` mostra i branchi di pesci (cerchi gialli = persici, rosa = trote).
- `?gallery` apre la galleria degli sprite (Lele che cammina, barca nelle 4 viste, decorazioni).
- Nella console del browser `__game` è l'istanza di Phaser.

## Struttura

```
src/
  main.js              configurazione di Phaser (480x270, zoom intero)
  palette.js           rampe di colore per materiale + keyframe di alba/giorno/tramonto
  sprites.js           tutti gli sprite (Lele, barca, pesci, alberi, effetti) in un unico atlas
  gfx/PixelBuffer.js   "foglio da disegno" in pixel, rumore, dithering, atlas
  config/
    balance.js         numeri di bilanciamento (giornata, barca, limiti, ambiente)
    levels.js          configurazione dei giorni (obiettivi, meteo)
    world.js           schermo e parametri del mondo (lago, isole, molo, strada)
  scenes/
    BootScene.js       genera texture, mondo e font
    MenuScene.js       menu iniziale (nuova partita, continua, comandi, audio, record)
    PauseScene.js      pausa
    DriveScene.js      arrivo in jeep, varo, e a fine giornata carico della barca e partenza
    LakeScene.js       il lago (pesca, guardiapesca, rientro al molo)
    SummaryScene.js    riepilogo: esito, cassa dei pesci, punteggio, giorno successivo
    GalleryScene.js    galleria sprite (debug)
  systems/
    LakeMap.js         generatore del mondo: forma del lago, acqua, terreno, decorazioni
    Backdrop.js        sfondo in parallasse (montagne, malga, campanile, abeti)
    DayCycle.js        tempo e atmosfera dall'alba al tramonto
    Ambient.js         luccichii, libellule, uccelli, nebbiolina, raggi di luce
    Weather.js         pioggia e nebbia opzionali
    DriveMap.js        mappa dell'arrivo: strada nel bosco, piazzola, rampa di varo
    Audio.js           effetti, musica chiptune e motore generati con WebAudio
    Save.js            record, partita in corso e audio in localStorage
    Input.js           pressioni dei tasti che non vanno perse
    FishSchools.js     branchi invisibili con bollicine, spostamento, esaurimento
    Fishing.js         canna, lancio, attesa, abboccata, cattura
  entities/
    Boat.js            barca di Lele (inerzia, collisioni con la riva, scia)
    Jeep.js            jeep bianca con il carrello che la segue come un rimorchio
    Walker.js          Lele a piedi
    Canoes.js          canoe: percorsi da riva a riva e zone di divieto di pesca
    Warden.js          guardiapesca: giro del lago, cono di visuale, inseguimento, controllo
  ui/
    PixelFont.js       font pixel 5x7
    Hud.js             pannelli in alto (pesci, obiettivo, orologio)
    MessageBox.js      riquadro dei messaggi
    ReelMeter.js       mini-gioco di recupero (barra di tensione)
    TouchControls.js   comandi touch per smartphone e avviso di rotazione
    MenuList.js        lista di voci per menu e pausa
    DayIntro.js        schermata d'apertura del giorno (novità, obiettivi, limiti)
    WardenIndicator.js freccia a bordo schermo quando il guardiapesca si avvicina
```

### Sostituire gli sprite con dei PNG

Tutti gli sprite sono frame con nome dentro la texture `atlas` (es. `lele_down_0`, `boat_right_2`, `pine_big_1`). Per usare dei PNG basta caricare in `BootScene` un atlas con gli stessi nomi (`this.load.atlas('atlas', 'atlas.png', 'atlas.json')`) e togliere `buildSpriteAtlas`: animazioni e scene continuano a funzionare.

## Come si pesca

1. **S** tira fuori la canna.
2. Tieni premuto **Spazio**: la barretta sopra la barca si carica (va avanti e indietro) e un mirino mostra dove cadrà il galleggiante. Rilascia per lanciare nella direzione della barca.
3. Se il galleggiante cade nel raggio di un branco (le bollicine), dopo qualche secondo compare **"!"**: premi Spazio in tempo per ferrare. Fuori dai branchi abbocca raramente qualche pesce a caso.
4. Recupero: tieni premuto Spazio per aumentare la tensione, lascia per diminuirla. Tieni il cursore bianco nella **zona verde** (che si sposta come si dimena il pesce) finché la barra gialla si riempie. Troppa tensione = lenza spezzata, troppo poca = il pesce si libera.
5. Con la lenza in acqua la barca è ferma; Spazio la recupera.

Le trote sono più rare, abboccano con un tempo di reazione più breve e hanno una zona verde più piccola e più veloce. Tutti i numeri sono in `config/balance.js` (sezioni `fishing`, `species`, `reel`) e `config/levels.js` (branchi del giorno).

## Guardiapesca e fine giornata

- Il guardiapesca (barca verde con lampeggiante blu) fa il giro del lago con piccole deviazioni e soste. Davanti a lui c'è un **cono di visuale** sull'acqua: giallo mentre pattuglia, rosso quando ti insegue, azzurro tenue dopo un controllo (per un po' non ti ferma più).
- Se entri nel cono compare "!" sopra di lui: ti raggiunge e fa il **controllo**. Entro i limiti (30 persici, 6 trote) ti saluta e prosegue; oltre il limite è **game over**.
- Quando è fuori dallo schermo ma vicino, una **freccia sul bordo** indica da dove arriva (rossa se ti sta inseguendo).
- Per chiudere la giornata porta la barca alla **punta del molo** e premi **Z**. Prima del tramonto ricevi il bonus di rientro puntuale; dopo il tramonto hai ancora 30 secondi, poi la giornata finisce da sola senza bonus.
- Riepilogo: con almeno il minimo di pesci la giornata è superata e si passa al giorno dopo; altrimenti si riprova.

Numeri in `config/balance.js` (sezioni `warden`, `endOfDay`, `score`) e, per giorno, `warden` in `config/levels.js` (velocità, soste, deviazioni).

## Giorni, canoe e punteggio

Ogni giorno si apre con una scheda: nome, novità, **minimo** di pesci per superarlo, **obiettivo pieno** e limiti di legge. Si chiude con Spazio.

| Giorno | Novità | Minimo / pieno |
|---|---|---|
| 1 | Tanti branchi, guardiapesca lento e con lunghe soste | 8 / 16 |
| 2 | Meno branchi, guardiapesca più frequente | 12 / 20 |
| 3 | 2 canoe, un po' di nebbia, pesci un po' più combattivi | 15 / 24 |
| 4 | 3 canoe, pioggia, più trote | 18 / 28 |
| 5 | 4 canoe, pioggia e nebbia, guardiapesca veloce | 21 / 32 |

- **Canoe:** attraversano il lago da riva a riva e si fermano un po'. Il cerchio rosso tratteggiato attorno a ognuna è una zona di divieto: un lancio lì non vale, e se una canoa passa sopra il galleggiante i pesci scappano. Anche i branchi che attraversa si spostano.
- **Branchi:** quando un branco finisce, dopo un po' (`respawnSec`) ne compare uno nuovo altrove.
- **Punteggio del giorno:** persico 10, trota 25, rientro puntuale +100, obiettivo pieno raggiunto nei limiti +150, giorno superato +50 × giorno. Con un game over il punteggio del giorno è 0.
- **Totale partita:** somma dei giorni superati; si porta avanti al giorno successivo e si azzera ricominciando dal giorno 1.

Per aggiungere o modificare un giorno basta toccare `config/levels.js` (i campi sono spiegati in cima al file). I punti stanno in `config/balance.js` (`species`, `score`).

## La giornata completa

1. **Arrivo in jeep:** dopo la scheda del giorno guidi la jeep bianca (con carrello e barca) lungo la strada nel bosco. Fuori strada si va piano e gli alberi bloccano. Arriva nella piazzola gialla sul lago e premi **Z**.
2. **Varo:** la jeep fa manovra, la barca scivola in acqua e Lele scende. Cammina fino alla barca e premi **Z** per salire.
3. **Pesca** sul lago fino al rientro (Z alla punta del molo).
4. **Partenza:** la barca torna alla rampa e Lele scende. **Z** vicino al carrello carica la barca, **Z** a una portiera fa salire Lele in jeep, che riparte da sola. Poi c'è il riepilogo.

Numeri della jeep e della camminata in `config/balance.js` (sezione `drive`); mappa in `config/world.js` (`DRIVE`).

## Menu, audio e salvataggio

- **Menu iniziale:** Nuova partita, Continua (riparte dal giorno raggiunto con il totale accumulato), Comandi, Audio sì/no. In basso c'è il record.
- **Audio:** tutto generato con WebAudio, senza file. Le musiche (menu, strada, lago, inseguimento del guardiapesca, motivi di fine giornata) sono scritte come spartiti testuali in `config/music.js` e si possono modificare. Ci sono effetti per canna, lancio, galleggiante, abboccata, mulinello, cattura, lenza spezzata, sirena del guardiapesca, varo, portiere, passi e menu, più il rumore continuo del motore di barca e jeep. Il browser fa partire l'audio solo dopo il primo tasto o clic.
- **Salvataggio** in `localStorage` (chiave `inBarcaConLele.v1`): miglior totale partita, giorno da cui continuare, preferenza audio. Per azzerarlo: `localStorage.removeItem('inBarcaConLele.v1')` nella console.

## Contribuire

Il progetto è aperto: bug, idee, nuovi giorni, grafica e musica sono benvenuti. Si lavora con pull request verso `main`, che ricompilano il gioco in automatico. Tutti i passaggi sono in [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenza

[PolyForm Noncommercial 1.0.0](LICENSE). Puoi giocare, studiare il codice, modificarlo e ridistribuirlo per **scopi non commerciali** (uso personale, hobby, scuola, associazioni). **L'uso commerciale non è consentito**: vendere il gioco o sue versioni modificate, inserirlo in prodotti a pagamento o monetizzarlo. Per un uso commerciale serve un accordo con l'autore: apri una issue.

Chi ridistribuisce il gioco deve includere il file `LICENSE`, con la riga `Required Notice` che contiene.
