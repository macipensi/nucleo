# Registro delle modifiche del nucleo

Una riga per ogni modifica, la più recente in alto. La procedura è nel [README](README.md#procedura-per-ogni-modifica).
«Esito» è quello dei controlli prima dell'unione. Il repo è pubblico: niente dati riservati.

| Data | Che cosa cambia | File | Suite da ricontrollare | Esito | Pull request |
|---|---|---|---|---|---|
| 2026-12-28 | Circuiti non usa più copie: via l'avviso «copia da aggiornare» da `prova.js` e i riferimenti alle copie e a `sync-core.js` | `strumenti/prova.js`, `README.md`, `CLAUDE.md`, `v1/js/tiles-core.js` (solo il commento) | Logica Lab, Labirinti, Circuiti | tutto a posto | [13](https://github.com/prof-pedrelli/nucleo/pull/13) |
| 2026-12-28 | «Libro aperto»: stile dell'elenco dei passi, compatto sul telefono; note secondarie a 16 px nei dialog | `v1/css/base.css`, `README.md` | Logica Lab, Labirinti | tutto a posto | [12](https://github.com/prof-pedrelli/nucleo/pull/12) |
| 2026-12-28 | Dialog [finestra] «Libro aperto» in uso ovunque, con una misura sola; «Cancella ora» chiede conferma lì e non più con l'avviso del browser | `v1/js/ui.js`, `v1/js/session-ui.js`, `v1/js/layout.js`, `v1/js/personalizza.js`, `v1/js/settings.js`, `v1/js/certificate.js`, `README.md` | Logica Lab, Labirinti, dashboard | tutto a posto; nelle suite i dialog restano con il solo titolo a sinistra finché non si adattano | [11](https://github.com/prof-pedrelli/nucleo/pull/11) |
| 2026-12-28 | Prepara «Libro aperto»: stili, testi e `ui.libro()`, non ancora in uso | `v1/css/base.css`, `v1/js/ui.js`, `v1/js/session-text.js` | nessuna: a schermo non cambia nulla | tutto a posto | [10](https://github.com/prof-pedrelli/nucleo/pull/10) |
| 2026-12-28 | A schermo la lezione si chiama «lezione», mai «attività»: pulsante «Concludi lezione», con `id="ll-concludi-lezione"` per trovarlo | `v1/js/header.js`, `v1/js/settings.js`, `v1/js/session-text.js`, `v1/js/certificate.js` | Logica Lab, Labirinti, dashboard | tutto a posto; in Logica Lab pulsante doppio finché non lo cerca dall'`id` | [9](https://github.com/prof-pedrelli/nucleo/pull/9) |
| 2026-12-28 | Documenti: il Nucleo non scrive in `metaprogetto01`, segnala al MetaProgetto che cosa cambiare | `CLAUDE.md` | nessuna: `v1/` non cambia | tutto a posto | [8](https://github.com/prof-pedrelli/nucleo/pull/8) |
| 2026-12-27 | `prova.js`: il mini-giro di Circuiti svolge anche una prova | `strumenti/prova.js`, `README.md` | nessuna: `v1/` non cambia | tutto a posto | [7](https://github.com/prof-pedrelli/nucleo/pull/7) |
| 2026-12-27 | `prova.js`: mini-giro anche sulle app 01 e 02 di Circuiti | `strumenti/prova.js`, `README.md` | nessuna: `v1/` non cambia | tutto a posto | [6](https://github.com/prof-pedrelli/nucleo/pull/6) |
| 2026-12-27 | Sito di prova: script che prepara, controlla e svuota la copia; istruzioni nel README | `strumenti/sito-di-prova.js`, `README.md` | nessuna: `v1/` non cambia | tutto a posto | [5](https://github.com/prof-pedrelli/nucleo/pull/5) |
| 2026-12-27 | «Tutte le suite»: collegamento alla dashboard nelle home; `prova.js` controlla anche la dashboard | `v1/js/home.js`, `v1/css/home.css`, `strumenti/prova.js`, `README.md` | Logica Lab, Labirinti, Circuiti, dashboard | tutto a posto | [4](https://github.com/prof-pedrelli/nucleo/pull/4) |
| 2026-12-27 | Documenti: chi usa il nucleo e come (Circuiti, dashboard) | `README.md`, `CLAUDE.md` | nessuna: `v1/` non cambia | tutto a posto | [3](https://github.com/prof-pedrelli/nucleo/pull/3) |
| 2026-12-27 | Procedura minima, registro, script dei controlli, `CLAUDE.md` | `README.md`, `REGISTRO.md`, `CLAUDE.md`, `strumenti/prova.js` | nessuna: `v1/` non cambia | tutto a posto | [2](https://github.com/prof-pedrelli/nucleo/pull/2) |
| 2026-12-27 | Punto di partenza del registro: commit `2a30b29` | | | | |
