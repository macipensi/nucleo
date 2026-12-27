# Nucleo

Le parti comuni delle suite di webapp (testata, sessioni, Resoconto, «Personalizza», «Come si usa», impostazioni, temi, caratteri).
Le suite le caricano da `https://prof-pedrelli.github.io/nucleo/v1/`: non ne tengono copie.

## Regole
- Le parti comuni si cambiano **solo qui**, mai nelle suite.
- Ciò che si carica su `main` arriva **subito in tutte le suite**: prima si prova in ognuna.
- Correzioni e aggiunte compatibili vanno in `v1/`; un cambiamento che può rompere qualcosa va in `v2/`.

## Home
`js/home.js` e `css/home.css`: una fila scorrevole di tasselli per ogni gruppo, file in ordine casuale per 2 ore.
In `apps.js` il campo `breve` è il nome scritto sul tassello (se manca si usa `title`); `livello` ordina la fila.

### Nomi brevi (`breve`)
- Dicono che cosa si fa, in 2-3 parole; `title` si usa dove il nome compare senza la serie (Resoconto, sessioni).
- Stessa attività, stesse parole in tutte le suite; tra serie diverse il nome si può ripetere.
- Parole già fissate: «Trova errori» (cercare ed eventualmente correggere errori), «Completa lo schema» (esercizi di completamento), «Trova prime mosse» (aperture).
- Se nella stessa serie due app fanno la stessa cosa, si aggiunge ciò che le distingue («Trova errori, 2 ponti»), anche oltre le 3 parole.

### «Nuova»
Ogni app ha in `apps.js` la data di pubblicazione, `pubblicata: 'AAAA-MM-GG'` (il giorno in cui arriva su `main`).
L'etichetta si vede per 30 giorni e sparisce da sola.

## Colonna della sessione
`js/tiles.js` crea `.tiles-col`, un riquadro unico con due zone. Zona 1, `.tiles`: fascia `.tiles__head` nel colore della sessione
(«Sessione», nome, orario; grigia se non è in corso), corpo `.tiles__body` e «Resoconto». Zona 2, `.tiles-extra`: sotto una linea,
vuota e nascosta, ogni suite può riempirla da un proprio file. Il riempimento va fatto dopo che `tiles.js` ha creato la colonna
(per esempio con `setTimeout` dentro `DOMContentLoaded`). Sul telefono «Mostra dettagli» mette la classe `tiles--aperta` su `.tiles`.

## Identità di una suite
Ogni suite ha `shared/js/suite.js` (`LogicaLab.suite`: `nome`, `motto`, `chiave`, `chiaveFile`, `logo`, `esempio`), caricato prima di `settings.js`.
`chiave` separa i salvataggi delle suite e non va cambiata.

## Chi lo usa
Logica Lab e Labirinti. Circuiti non ancora. I test delle parti comuni stanno per ora in Logica Lab (`shared/js/*.test.js`),
che li esegue con questo repo clonato nella cartella accanto.
