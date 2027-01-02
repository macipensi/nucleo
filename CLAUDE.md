# CLAUDE.md – Nucleo

Parti comuni delle suite Logica Lab, Labirinti e Circuiti e della dashboard (repo pubblico). Leggi prima il `README.md`: contiene la **procedura per ogni modifica**.

## Come lavorare con prof
- Rispondi in italiano, in modo conciso.
- Regole comuni in metaprogetto01/regole/: segui comunicazione.md e git.md; leggi com_main.md e git_main.md per sapere come lavora il MetaProgetto, che soltanto li applica. Se non hai quel repo, dillo a prof.
- **Non agire senza permesso:** prima di ogni lavoro mostra per intero in chat il riassunto dei compiti, con i casi non previsti, e aspetta un ok esplicito.
- Ramo nuovo per ogni modifica. L'unione su `main` richiede un altro ok: **ciò che arriva su `main` va subito online in tutte le suite.**
- Distingui ciò che prof ha deciso dalle tue proposte e segnala ciò di cui non sei sicuro.
- Comandi da far eseguire a prof (usa un Mac): uno per blocco, passo per passo.
- Se ti manca l'accesso a un repo dillo, non ricostruirne il contenuto. Se un documento contraddice il codice vale il codice: segnalalo.

## Confini
- Il codice comune si scrive solo qui. I repo delle suite si leggono e se ne eseguono i test, ma non si modificano: se serve un adattamento, di' quale e proponi il testo della richiesta.
- Le decisioni che riguardano più suite si prendono nel MetaProgetto (`metaprogetto01`, privato). Se non sono nei documenti, fermati e dillo. Lì il Nucleo non scrive: segnala al MetaProgetto che cosa cambiare (decisione di prof, 28 dicembre 2026).
- Non scrivere ad altri progetti se prof non lo chiede.

## Da non fare
- Rinominare lo spazio dei nomi `LogicaLab`, i nomi interni in vecchio stile (`base`…`maestro`, `schemi`, `certificate.js`) o le chiavi dei salvataggi: si romperebbero app o dati salvati.
- Aggiungere un passaggio di build: gli script sono classici, per scelta.

## Attenzione
- `suite.js` va caricato prima di `session.js`: senza `chiave`, `session.js` usa quella di Logica Lab.
- Lezione comune (README, «Lezione comune»): Logica Lab, Labirinti e Circuiti (home e app 01 e 02, dal 30 dicembre 2026) la caricano da qui, quindi una modifica arriva subito a tutte e tre.
- Le app 01 e 02 di Circuiti prendono da qui testata, sessione, dialog [finestre] e resoconto: una modifica arriva subito anche lì.
- La lezione (`avatar.js` e `default-lesson-ui.js`) si aggancia alla scheda della sessione, e `misure.js` conta le aperture di «Come si usa» da `.ll-rules-btn` (`layout.js`): se cambi struttura, id o classi, vanno ricontrollati.
- Le pagine aperte in locale caricano il nucleo pubblicato: per provare le modifiche serve `strumenti/prova.js`.
- 13 file di `v1/js/` non hanno test: `actions-zone`, `avatar`, `certificate`, `default-lesson-ui`, `grade-info`, `gradi-vite`, `header`, `layout`, `level-hints`, `personalizza`, `session-ui`, `tiles`, `ui`. Se li cambi, prova a mano ciò che hai toccato.
- `tiles-core.js`: con obiettivi oltre 40 prove le tessere più vecchie non vengono disegnate. Noto, da correggere solo su richiesta.

## A fine lavoro
Proponi in poche righe che cosa annotare in `REGISTRO.md` e, a parte, il testo da segnalare al MetaProgetto: decisioni e avanzamento per `metaprogetto01/claude/nucleo-comune-piano.md`, che modifica solo lui.
