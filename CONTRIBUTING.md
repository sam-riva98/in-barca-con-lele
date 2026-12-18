# Contribuire a "In barca con Lele"

Grazie per voler dare una mano! Ogni contributo è benvenuto: bug, idee, nuovi livelli, ritocchi alla grafica o alla musica, bilanciamento, documentazione.

## Come funziona

Il branch `main` è protetto: **nessuno ci scrive direttamente**, tutto passa da una pull request (PR).

1. **Apri una issue** per bug o idee non banali, così ne parliamo prima di scrivere codice. Per correzioni piccole (refusi, un numero di bilanciamento) puoi andare dritto alla PR.
2. **Fai un fork** del repository (o, se hai accesso in scrittura, crea un branch).
3. **Crea un branch** con un nome parlante: `fix/lenza-non-si-spezza`, `feat/giorno-6`, `art/canoa-gialla`.
4. **Avvia il gioco in locale** e prova la tua modifica:
   ```bash
   npm install
   npm run dev
   ```
5. **Controlla che la build passi**: `npm run build`.
6. **Apri la PR** verso `main` compilando il modello (cosa cambia, come provarlo, screenshot o GIF se tocca la grafica).
7. La **CI** ricompila il gioco su ogni PR: deve essere verde prima del merge. Un maintainer la rivede e la unisce con *squash merge*.

Quando la PR entra in `main`, il gioco su GitHub Pages si aggiorna da solo.

## Regole del progetto

- **Nessun asset esterno.** Sprite, sfondi, font, musica ed effetti sono generati da codice (`src/sprites.js`, `src/palette.js`, `src/systems/Audio.js`, `src/config/music.js`). Non aggiungere immagini o file audio.
- **I numeri del gioco stanno in `src/config/`**: bilanciamento in `balance.js`, giorni in `levels.js`, mondo in `world.js`, musica in `music.js`. Niente numeri magici sparsi nelle scene.
- **Colori solo dalla palette** (`src/palette.js`).
- **Testi a schermo in maiuscolo**: il font pixel ha solo lettere maiuscole, cifre e un po' di punteggiatura.
- **Codice e commenti in italiano**, come il resto del progetto.
- **JavaScript ES modules**, nessuna dipendenza nuova senza discuterne in una issue.
- Una PR = una cosa sola. Meglio tre PR piccole che una enorme.

## Scorciatoie utili per provare

Vedi la sezione *Debug* del [README](README.md): `?day=3`, `?lake`, `?timescale=20`, `?debug`, `?gallery` (vetrina di tutti gli sprite).

## Licenza dei contributi

Il progetto è distribuito con la licenza [PolyForm Noncommercial 1.0.0](LICENSE), che non consente l'uso commerciale. Aprendo una pull request accetti che il tuo contributo sia distribuito con la stessa licenza.

## Comportamento

Partecipando accetti il [Codice di condotta](CODE_OF_CONDUCT.md). In breve: gentilezza, rispetto, critiche al codice e mai alle persone.
