# Nucleo

Le parti comuni delle suite di webapp (testata, sessioni, Resoconto, «Personalizza», «Come si usa», impostazioni, temi, caratteri).
Si caricano da `https://prof-pedrelli.github.io/nucleo/v1/` e non si copiano. Fa eccezione Circuiti, che per ora tiene copie di alcuni file
(vedi [Chi lo usa](#chi-lo-usa)).

## Regole
- Le parti comuni si cambiano **solo qui**, mai nelle suite.
- Ciò che si carica su `main` arriva **subito in tutte le suite**: prima si prova in ognuna.
- Correzioni e aggiunte compatibili vanno in `v1/`; un cambiamento che può rompere qualcosa va in `v2/`.

## Procedura per ogni modifica
1. Un ramo nuovo, che contiene l'ultimo `main`.
2. Con `logica-lab`, `labirinti`, `circuiti` e `suite-dashboard` nella cartella accanto, aggiornati al loro `main`:

       node strumenti/prova.js

   Lancia i test delle tre suite e della dashboard, apre tutte le loro pagine con il nucleo del ramo, controlla che «Tutte le suite» ci sia solo
   nelle tre home, fa un mini-giro (inizia una sessione, ricarica, controlla che
   ci sia ancora e sotto la chiave giusta, anche passando da `main` al ramo e viceversa) ed elenca le suite che usano i file cambiati.
   Serve Playwright. Dura circa due minuti. **Se l'esito non è «tutto a posto», o lo script non parte, non si unisce.**
3. Una riga in [`REGISTRO.md`](REGISTRO.md). Dopo i controlli può cambiare solo quel file; se cambia altro, o se `main` va avanti, si rifanno.
4. Unione con una pull request, solo con l'ok di prof, meglio fuori dall'orario di lezione.
5. Dopo circa 10 minuti (i browser tengono i file per quel tempo) si apre online un'app per ogni suite segnata. Nel registro va solo se qualcosa non va.

### Casi particolari
- **Un test fallisce già su `main`:** ci si ferma e lo si dice a prof; le suite non si correggono da qui.
- **File che dipendono l'uno dall'altro:** per circa 10 minuti un browser può mescolare file vecchi e nuovi. Se la mescolanza romperebbe la pagina,
  la modifica si divide in due unioni, ognuna compatibile con quella prima.
- **Formato dei salvataggi:** aggiungere campi va bene se il codice vecchio continua a leggere i dati. Un formato incompatibile va in `v2/` **e** con un nome
  nuovo dopo la `chiave` della suite (che resta uguale): altrimenti `v1/` e `v2/` leggerebbero gli stessi dati.
- **Serve un adattamento in una suite:** prima si unisce qui una versione compatibile, poi la suite si adatta nel suo progetto.
- **File che Circuiti tiene in copia** (`levels`, `messages`, `tiles-core`, `session`, `temi-suite.css`): nel registro si scrive «copia da aggiornare».

### Tornare alla versione precedente
1. Su GitHub si apre la pull request unita e si preme **Revert**: GitHub ne prepara una nuova che annulla la modifica.
2. Su quel ramo si fanno i controlli e si aggiunge una riga al registro; poi si unisce, con l'ok di prof. Online arriva dopo circa 10 minuti.

Se «Revert» segnala un conflitto con modifiche successive, si rimettono a mano i file di prima in una pull request normale.
Si torna indietro con il codice, non con i dati già salvati nei browser.

### Che cosa i controlli non vedono
Difetti grafici, comportamenti sbagliati dentro le singole app, le app 01 e 02 di Circuiti (usano copie), PC di scuola, touchpad e tocco.

## Home
`js/home.js` e `css/home.css`: una fila scorrevole di tasselli per ogni gruppo, file in ordine casuale per 2 ore.
In `apps.js` il campo `breve` è il nome scritto sul tassello (se manca si usa `title`); `livello` ordina la fila.

### «Tutte le suite»
`home.js` aggiunge da solo il collegamento alla dashboard nella testata, prima del primo pulsante. Vale anche per le suite nuove, se la loro home
ha un `<header>` con almeno un pulsante, caricato prima di `home.js`; altrimenti la home funziona, senza collegamento.
Non compare nella dashboard (chiave `dashboard`) né nelle app, che non caricano `home.js`. L'indirizzo è scritto solo in `home.js`
(e in `strumenti/prova.js`, che lo controlla). Una suite nuova va aggiunta a `SUITE` e `HOME` in `prova.js`.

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
- **Logica Lab e Labirinti:** caricano da qui tutte le parti comuni.
- **Circuiti:** carica da qui solo la home (`home.js`, `home.css`), compreso «Tutte le suite». Le app 01 e 02 usano copie di `levels`, `messages`, `tiles-core` e `session`,
  in `circuiti/shared/core/`; tutte le app usano una copia di `temi-suite.css`. L'originale è sempre qui.
- **Dashboard** (`suite-dashboard`, la pagina per scegliere tra le suite, a cui porta «Tutte le suite»; non è una suite): carica da qui la home, `settings.js` e i fogli di stile
  `base.css`, `temi-suite.css` e `themes.css`.

I test delle parti comuni stanno per ora in Logica Lab (`shared/js/*.test.js`),
che li esegue con questo repo clonato nella cartella accanto.
