# Nucleo

Le parti comuni delle suite di webapp (testata, sessioni, resoconto di sessione, «Personalizza», «Come si usa», impostazioni, temi, caratteri).
Si caricano da `https://macipensi.github.io/nucleo/v1/` e non si copiano (vedi [Chi lo usa](#chi-lo-usa)).

## Regole
- Le parti comuni si cambiano **solo qui**, mai nelle suite.
- Ciò che si carica su `main` arriva **subito in tutte le suite**: prima si prova in ognuna.
- Correzioni e aggiunte compatibili vanno in `v1/`; un cambiamento che può rompere qualcosa va in `v2/`.

## Procedura per ogni modifica
1. Un ramo nuovo, che contiene l'ultimo `main`.
2. Con `logica-lab`, `labirinti`, `circuiti` e `suite-dashboard` nella cartella accanto, aggiornati al loro `main`:

       node strumenti/prova.js

   Lancia i test del nucleo, delle tre suite e della dashboard, apre tutte le loro pagine con il nucleo del ramo, controlla che «Tutte le suite» ci sia solo
   nelle tre home, fa un mini-giro in un'app di Logica Lab, in una di Labirinti e nelle app 01 e 02 di Circuiti (inizia una sessione, in Circuiti svolge una prova, ricarica, controlla che
   ci sia ancora e sotto la chiave giusta, anche passando da `main` al ramo e viceversa), un giro che attraversa Logica Lab e Labirinti dall'ingresso con la chiave a «Concludi e cancella», controlla che in ogni suite «Concludi lezione» mostri il dialog [finestra] voluto da `concludiSchede` in `suite.js`, a passi o a schede, e che si concluda (dove le schede sono spente le prova anche accendendole), ed elenca le suite che usano i file cambiati.
   Serve Playwright. Dura circa due minuti. **Se l'esito non è «tutto a posto», o lo script non parte, non si unisce.**
   Se nucleo e suite cambiano insieme, si può provare il ramo di una o più suite, già su GitHub e con il loro ultimo `main`; le altre restano al `main`:

       node strumenti/prova.js logica-lab=nome-del-ramo labirinti=nome-del-ramo

   Per unire una modifica del nucleo serve sempre anche l'esito senza rami: è quello che vale per le suite online.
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

### Tornare alla versione precedente
1. Su GitHub si apre la pull request unita e si preme **Revert**: GitHub ne prepara una nuova che annulla la modifica.
2. Su quel ramo si fanno i controlli e si aggiunge una riga al registro; poi si unisce, con l'ok di prof. Online arriva dopo circa 10 minuti.

Se «Revert» segnala un conflitto con modifiche successive, si rimettono a mano i file di prima in una pull request normale.
Si torna indietro con il codice, non con i dati già salvati nei browser.

### Che cosa i controlli non vedono
Difetti grafici, comportamenti sbagliati dentro le singole app, PC di scuola, touchpad e tocco.

## Sito di prova
https://profped.github.io/ mostra una copia delle tre suite e della dashboard con il ramo del nucleo da provare. Serve a guardarlo e usarlo a mano,
anche su PC di scuola, tablet e telefono, **prima** di unire. Non sostituisce `prova.js`, che resta obbligatorio.

- Sta nel repo `profped/profped.github.io`, separato dalle suite vere: l'indirizzo è diverso, quindi le prove non toccano i dati salvati nelle suite vere.
- Ogni pagina ha l'etichetta «PROVA» con ramo, data e ora, ed è esclusa dai motori di ricerca. Resta visibile a chi ha il link.
- C'è una sola prova alla volta: la nuova sostituisce la precedente. Ogni pubblicazione aspetta l'ok di prof.
- La copia è ferma al momento in cui è stata fatta.
- I file del repo di prova non si modificano a mano: li scrive `strumenti/sito-di-prova.js`.

### Preparare o aggiornare
Servono, nella cartella accanto, le suite, `suite-dashboard` e un clone di `profped.github.io`. Il ramo del nucleo deve essere già su GitHub.
Dalla cartella `nucleo`, un comando alla volta (al posto di `nome-del-ramo` il ramo da provare; per il nucleo pubblicato, `main`):

    git -C ../profped.github.io pull
    node strumenti/sito-di-prova.js prepara ../profped.github.io nome-del-ramo
    node strumenti/sito-di-prova.js controlla ../profped.github.io

Per mostrare anche il ramo di una suite si aggiunge in fondo a «prepara», per esempio `logica-lab=nome-del-ramo`; l'etichetta «PROVA» lo riporta.

Se l'esito è «Tutto a posto», e con l'ok di prof, si pubblica:

    git -C ../profped.github.io add -A
    git -C ../profped.github.io commit -m "Prova: nome-del-ramo"
    git -C ../profped.github.io push origin main

Dopo qualche minuto si aprono tutte le pagine pubblicate:

    node strumenti/sito-di-prova.js controlla ../profped.github.io online

«È una versione diversa» vuol dire che la pubblicazione non è ancora arrivata: si aspetta e si riprova. I browser tengono i file per circa 10 minuti:
prima di guardare a mano si controllano data e ora sull'etichetta e, se sono vecchie, si ricarica.

### Svuotare
A prova finita. Resta una sola pagina, «Nessuna prova in corso»; poi si pubblica con gli stessi tre comandi `add`, `commit` e `push`.

    node strumenti/sito-di-prova.js svuota ../profped.github.io

## Home
`js/home.js` e `css/home.css`: una fila scorrevole di tasselli per ogni gruppo, file in ordine casuale per 2 ore.
In `apps.js` il campo `breve` è il nome scritto sul tassello (se manca si usa `title`); `livello` ordina la fila.

### «Tutte le suite»
`home.js` aggiunge da solo il collegamento alla dashboard nella testata, prima del primo pulsante. Vale anche per le suite nuove, se la loro home
ha un `<header>` con almeno un pulsante, caricato prima di `home.js`; altrimenti la home funziona, senza collegamento.
Non compare nella dashboard (chiave `dashboard`) né nelle app, che non caricano `home.js`. L'indirizzo è scritto solo in `home.js`
(e in `strumenti/prova.js`, che lo controlla). Una suite nuova va aggiunta a `SUITE`, `HOME` e `GIRI` in `prova.js`.

### Nomi brevi (`breve`)
- Dicono che cosa si fa, in 2-3 parole; `title` si usa dove il nome compare senza la serie (resoconto di sessione, sessioni).
- Stessa attività, stesse parole in tutte le suite; tra serie diverse il nome si può ripetere.
- Parole già fissate: «Trova errori» (cercare ed eventualmente correggere errori), «Completa lo schema» (esercizi di completamento), «Trova prime mosse» (aperture).
- Se nella stessa serie due app fanno la stessa cosa, si aggiunge ciò che le distingue («Trova errori, 2 ponti»), anche oltre le 3 parole.

### «Nuova»
Ogni app ha in `apps.js` la data di pubblicazione, `pubblicata: 'AAAA-MM-GG'` (il giorno in cui arriva su `main`).
L'etichetta si vede per 30 giorni e sparisce da sola.

## Dialog [finestra] «Libro aperto»
Unico per tutte le suite: `LogicaLab.ui.dialog(titolo, contenuto, opzioni)`, in `js/ui.js`. A sinistra la spiegazione, a destra il lavoro.
La misura non dipende dal contenuto, che se è lungo scorre dentro: 1220 × 760 px, meno sugli schermi piccoli, tutto schermo fino a 860 px di larghezza.
- **`spiega`**: i testi a sinistra. Senza, a sinistra c'è solo il titolo.
- **`pulsanti`**: in basso a destra, il principale per ultimo.
- **`conferma: true` con `primo`**: domande brevi; il focus parte da `primo`, cioè «Annulla».
- **`passi`** e **`imposta({…})`**: lavori in più passi, cambiando le parti senza riaprire il dialog. Per un elenco da leggere `passi` è un `<ol>`:
  il passo attuale ha `aria-current="step"` e il nome sta in un elemento dentro `<li>`, perché sul telefono si vedono solo i numeri.

Un dialog si può aprire sopra un altro: alla chiusura si torna a quello sotto, nello stesso punto. Se quello sotto può ridisegnarsi nel frattempo,
il pulsante di partenza deve avere un `id` o un `data-ritorno` che non cambia: così il focus ritrova il pulsante nuovo.

Tutte le opzioni sono descritte in `ui.js`. `wide` e `full` sono accettate, ma non cambiano più la misura.

## I due resoconti
- **Resoconto di sessione:** riassume una sola sessione. Sta qui, in `js/certificate.js`: `LogicaLab.certificate.open({ id })`, anche sopra un altro dialog.
  Simbolo: un foglio, fondo vuoto, bordo verde acqua.
- **Resoconto di lezione:** riassume tutte le sessioni di una lezione, di tutte le suite (`js/activity-report.js`). Simbolo: una cartella con i fogli, fondo viola pieno.

I simboli sono in `js/ui.js`: `LogicaLab.ui.simbolo('sessione')` o `simbolo('lezione')` nelle pagine, con `true` come secondo valore per averlo grande;
`LogicaLab.ui.disegnaSimbolo(ctx, 'lezione', x, y, lato)` nelle immagini, con i colori in `LogicaLab.ui.RESOCONTI`. Un pulsante con il simbolo ha le classi
`btn btn--res`. Accanto al simbolo si scrive sempre il nome. I colori dei quattro temi sono in `css/themes.css` (`--res-sessione`, `--res-lezione`).

## Lezione comune
Una sola lezione per tutte le suite che la usano: una chiave, un avatar, una chiusura, un resoconto.
La usano Logica Lab (dalla suite 1.64.0) e Labirinti, dal 29 dicembre 2026, e Circuiti (home e app 01 e 02), dal 30.

- **File**, in `v1/js/`: `suite-elenco.js` (sigle), `lesson-key.js` (chiave), `activity.js` (apertura, rientro, scadenza, cancellazione), `lesson-key-ui.js`,
  `default-lesson.js` e `default-lesson-ui.js` (durata e zona «Lezione»), `avatar.js`, `activity-code.js` (`LLR1`), `activity-report.js` («Concludi la lezione»),
  `misure.js` e `consegna.js` (dati delle prove, `LLD2`). In più `v1/css/avatar.css` e `concludi.css`, `v1/avatar/` e `v1/vendor/qrcode.js`. Formati: `docs/`.
- **Archivio comune:** `palestra.lezione.v1` (chiave, orari, avatar), `palestra.suite.v1` (le suite che usano la lezione, con i nomi delle loro app),
  `palestra.misure.v1` e `palestra.misure.viste.v1` (dati delle prove). Sessioni, partite, progressi, tema e impostazioni restano sotto la `chiave` di ogni suite.
- **«Concludi e cancella»** vale per tutte le suite dell'elenco e toglie anche le partite iniziate prima della chiave. Le suite che non sono nell'elenco non si toccano.
- **Un'app nuova** ha una riga in `suite-elenco.js` prima di essere pubblicata.

### Come la usa una suite
1. In `shared/js/suite.js`: `lezioneComune: true`.
2. Nelle pagine delle app e nella home, in quest'ordine (tra parentesi ciò che c'è già):
   - in `<head>`: (`suite.js`), `misure.js`, (`settings.js`), `avatar.css`, `concludi.css`;
   - in fondo: (`apps.js`, `ui.js`, `personalizza.js`), `suite-elenco.js`, `lesson-key.js`, `activity.js`, `lesson-key-ui.js`, (`progress.js`, …, `session-ui.js`),
     `vendor/qrcode.js`, `activity-code.js`, `consegna.js`, `activity-report.js`, (`header.js`), `default-lesson.js`, `default-lesson-ui.js`, `avatar.js`, (il resto).
3. Per i dati delle prove le app chiamano `LogicaLab.misure` (l'elenco è in testa a `misure.js`). Se gli schemi hanno un codice proprio, lo si passa in `puzzle.codice`.
4. Per il led del docente, a destra di «Concludi lezione», l'app chiama `LogicaLab.lesson.registrazione(stato)`: `'nessuna'` (nessuna prova: anello grigio),
   `'attiva'` (sta registrando: punto verde), `'guasta'` (non riesce a salvare: quadratino rosso), `null` per toglierlo. Lo stato non si salva e non lo aggiorna il nucleo:
   lo tiene aggiornato l'app, anche quando una prova si conclude o si lascia. Il led si vede solo nelle lezioni con la chiave; un'app che non chiama il comando non lo mostra.
   Il comando esiste solo nelle pagine che caricano `default-lesson-ui.js`.

La prima volta che si apre in un browser dopo il passaggio, una suite cancella le proprie sessioni, partite e lezioni di prima; le impostazioni restano.

## «Concludi lezione» a schede e resoconto a striscia
Spento finché una suite non scrive `concludiSchede: true` in `shared/js/suite.js`: nessun altro file da aggiungere. Poiché la lezione è comune, il dialog
che si vede è quello della suite della pagina aperta.

- **Dialog [finestra]** (`activity-report.js`): tab [schede] «Sessioni», «Lezione», «Dati per le app», «Conferma», in qualsiasi ordine; la spunta segna ciò
  che si è già copiato e sparisce se dopo si lavora ancora. Si cancella solo da «Conferma».
- **Resoconto** (`certificate.js`): una striscia PNG larga 1200 px, uguale per sessione e lezione, con il simbolo di ogni app, un quadretto per prova
  (al primo colpo = senza errori né aiuti), una frase facoltativa e «Copia immagine» / «Scarica PNG». Niente PDF né QR; il codice `LLR1` si copia ancora.
  Anche il «Resoconto di sessione» aperto dalla colonna diventa la striscia.
- **Simboli:** `logo` (in `shared/loghi/`, serve `data-root` nella pagina) o, se manca, `icon` di `apps.js`.
- La frase sta solo nell'immagine: resta nella scheda del browser (`palestra.lezione.frasi`) e si cancella con la lezione.
- Da provare: incollare in Google Slides sui PC di scuola, Safari, LIM, tocco.

## «Come ho lavorato» e «Il mio codice»
Spento finché una suite non scrive `sondaggio: true` in `shared/js/suite.js`: nessun altro file da aggiungere.

- **In «Concludi lezione»** compare la scheda facoltativa «Come ho lavorato», prima di «Conferma». Serve anche `concludiSchede: true`.
- **In «Impostazioni»**, sotto la chiave di lezione, «Il mio codice» riapre le risposte di un codice già avuto.
- Quattro domande, ognuna si può saltare; le voci del docente valgono solo con «Ne abbiamo parlato». In coppia si risponde uno alla volta, un codice a testa.
- Le risposte stanno nella lezione (`palestra.lezione.v1`) e si cancellano con lei. Non entrano nel resoconto né nei dati delle prove.
  Senza una lezione in corso, quelle riaperte da un codice non si salvano.
- Domande e codice sono in `js/activity-code.js`, lo schermo in `js/activity-report.js`. Formato: `docs/formato-sondaggio.md`.

## Colonna della sessione
`js/tiles.js` crea `.tiles-col`, una colonna con due zone, ognuna con la propria cornice. Zona 1, `.tiles`: fascia `.tiles__head` nel colore della sessione
(«Sessione», nome, orario; grigia se non è in corso), corpo `.tiles__body` e «Resoconto di sessione». Zona 2, `.tiles-extra`:
vuota e nascosta, ogni suite può riempirla da un proprio file. Il riempimento va fatto dopo che `tiles.js` ha creato la colonna
(per esempio con `setTimeout` dentro `DOMContentLoaded`). Sul telefono «Mostra dettagli» mette la classe `tiles--aperta` su `.tiles`.

## Viti dei gradi
`js/gradi-vite.js` e `css/gradi-vite.css`: al posto del selettore `#level`, un menu con una testa di vite davanti a ogni grado, e la stessa vite
nella scheda del grado. Passeggiata: piatta; Sfida: Phillips; Impresa: Allen; Leggenda: Torx. Aspetto e colori sono provvisori.
Li carica solo la pagina che li include; le altre non cambiano.

    <link rel="stylesheet" href="https://macipensi.github.io/nucleo/v1/css/gradi-vite.css">   <!-- dopo i fogli del nucleo -->
    …
    <script src="https://macipensi.github.io/nucleo/v1/js/level-hints.js"></script>
    <script src="https://macipensi.github.io/nucleo/v1/js/grade-info.js"></script>
    <script src="https://macipensi.github.io/nucleo/v1/js/gradi-vite.js"></script>           <!-- dopo questi due -->

- Il disegno si sceglie dal **testo della voce** di `#level`, che deve essere il solo nome del grado.
- `#level` resta nella pagina, nascosto: l'app continua a leggere e scrivere il suo `value` e ad ascoltare `change`.
- I tasti premuti sul menu non arrivano al resto della pagina (frecce, Invio, lettere), come con il selettore del browser.
- `LogicaLab.vite.disegno('Sfida')` dà il solo disegno di una vite, anche senza `#level`; serve comunque il foglio di stile.
- Una suite che ha una sua copia la **sostituisce**: caricarle entrambe dà due menu.

## Guida «Come si usa»
`js/guida.js` e `css/guida.css`: «Come si usa» diventa un dialog [finestra] a tab [schede]: «A che cosa serve», «I comandi», una per grado.
La Leggenda si vede e non si apre. Li carica solo la pagina che li include; senza la chiamata `LogicaLab.guida({…})` resta il «Come si usa» di sempre.

    <link rel="stylesheet" href="https://macipensi.github.io/nucleo/v1/css/guida.css">       <!-- dopo base.css e gradi-vite.css -->
    …
    <script src="https://macipensi.github.io/nucleo/v1/js/guida.js"></script>                <!-- dopo ui.js, PRIMA di layout.js -->
    <script src="https://macipensi.github.io/nucleo/v1/js/layout.js"></script>
    …                                                                                       <!-- poi l'app chiama LogicaLab.guida({…}) -->

- La forma dei contenuti è scritta in testa a `guida.js`. La chiamata va fatta in uno script della pagina, prima che finisca di caricarsi.
- La pagina tiene `#rules-details`: il pulsante ⓘ e il conteggio delle aperture restano; i suoi pulsanti («Regole del…») passano in «I comandi».
- La prima volta si apre da sola (sugli schermi larghi) su «A che cosa serve», anche per chi aveva già visto il «Come si usa» di prima;
  poi sul grado scelto (con Leggenda: «Impresa»).
- «Prova tu» la disegna e la controlla l'app, e non deve salvare nulla. Tasti e tocchi nella guida non arrivano alle misure; i tasti non arrivano al gioco.
- Le viti nelle schede vengono da `gradi-vite.js`: senza, la scheda ha l'iniziale del grado. Caricandolo, la pagina ha anche il menu del grado con le viti.
- Controlli: `node test/guida.test.js`. Non provati: LIM, PC di scuola, tocco.

## Pausa tra due schemi
`LogicaLab.pausa(mostra)`, in `js/layout.js`: lo spazio dello schema resta vuoto per 1 secondo, poi parte `mostra()`, che disegna lo schema nuovo.
La durata è scritta solo lì. Serve `#board-wrap`: senza, `mostra()` parte subito.

- **Si chiama** quando si passa a uno schema nuovo: «Cambia schema», cambio di grado, numero dello schema. **Non** con «Ricomincia», all'apertura della pagina
  o quando si riprende una partita.
- **Dentro `mostra()`** va tutto ciò che riguarda lo schema nuovo, compresi `misure.lascia()` e `misure.prova()` e l'eventuale effetto di apertura.
- **Prima di chiamarla** si ferma ciò che è in corso sullo schema di prima (un'esecuzione, un'animazione), che altrimenti continua durante la pausa.
- Sono fermi `.game-col` e `.side-panel`, tranne `.ses-details`, e i tasti ascoltati da tutta la pagina. Una seconda chiamata non fa nulla.
- Codice, stato (`#status`) e messaggi non si vedono. Altri elementi che riguardano lo schema di prima si nascondono con `data-pausa="nascondi"`.

## Comparsa dello schema nuovo
`LogicaLab.comparsa({…})`, in `js/layout.js`: finita la pausa, lo schema appare in due passaggi, in dissolvenza e senza rotazione. Prima è neutro
(la griglia o il riquadro vuoto), poi appaiono insieme gli elementi caratterizzanti. Durate (0,5 s + 0,5 s), colori neutri e suono sono scritti solo lì.
Nessuna suite cambia finché non la chiama.

    LogicaLab.comparsa({ elementi: '#board .star, #board .tag-letter', celle: '#board .cell', suono: true, dopo: () => { … } });

- **Si chiama** subito dopo aver disegnato uno schema nuovo: dentro `mostra()` della pausa, dopo `misure.prova()`, o all'apertura della pagina, senza suono.
  **Non** con «Ricomincia» né quando si riprende una partita.
- **`elementi`**: selettore di ciò che appare nel secondo passaggio, anche fuori dallo schema (per esempio i pezzi da sistemare).
- **`celle`**: selettore delle celle con colori o bordi propri, come le regioni: nel primo passaggio sono tutte uguali.
- **`suono`**: una nota sola, all'arrivo degli elementi. Al clic, prima della pausa, serve `comparsa.svegliaSuono()`, altrimenti Safari la blocca.
- **`effetti: false`** se l'utente li ha spenti nell'app. In quel caso, o con «Meno movimento», appare tutto subito e senza suono.
- **`dopo`**: parte alla fine. Se la comparsa non c'è parte subito; se viene interrotta con `comparsa.ferma()` non parte.
- Sono fermi gli stessi comandi della pausa. Alla fine il pulsante premuto riprende il focus. `misure.js` non conta la comparsa.

## Colonna di destra: nuovo ordine
In `js/actions-zone.js`, spento finché una suite non scrive `colonna: true` in `suite.js`. Vale sopra gli 860 px: sul telefono non cambia nulla.
Dall'alto, con una righina tra un gruppo e l'altro:
1. le risposte dello studente (e il tastierino `#fix-pane`);
2. lo stato e il lavoro (`#status`, programma, strade, pezzi);
3. Annulla, Ricomincia, Fornisci aiuto in una riga, con aiuti, messaggi ed esiti subito sotto;
4. Mostra la soluzione e Cambia schema, affiancati.

Se la colonna non sta nella finestra scorre, e i tre pulsanti restano in vista in basso. La frase `#side-empty` non si vede.

**Come la adotta una suite**, nel suo progetto:
- `colonna: true` in `shared/js/suite.js`;
- `data-colonna="decisione"` sui pulsanti che decidono e stanno fuori dalla colonna (per esempio «Avvia», «Isole non collegate»);
  `#btn-none` e `#btn-check` salgono da soli;
- `data-colonna="stato"` su ciò che va nel secondo gruppo (per esempio il programma, «★ Stella», i pezzi). `#status`, `#fix-pane`,
  Annulla, Ricomincia, Fornisci aiuto, `#pane-msg`, Mostra la soluzione e Cambia schema salgono da soli.

Il nucleo sposta gli elementi veri (id e ascoltatori restano) e sul telefono li rimette dov'erano. Attenzione:
- si segna l'elemento che l'app nasconde o svuota, non un suo pezzo: fuori dal suo contenitore non lo nasconde più nessuno;
- fuori da `.game-col` non valgono più gli stili né i tasti ascoltati lì (in Labirinti, la tastiera di «Guida il robot»).

## Modalità «nomi»
Per leggere il nome tecnico di un elemento e proporre migliorie: si aggiunge `?nomi` all'indirizzo di una pagina qualsiasi delle suite o della dashboard.
Passando sopra un elemento, o toccandolo, compare «testo visibile · nome tecnico» (`btn-check`; senza id, la classe e il contenitore).
Un clic, Invio o Spazio copiano «pagina · testo · nome» e non azionano il comando; Tab ed Esc funzionano come sempre.

- La modalità resta nella scheda del browser anche cambiando pagina, fino a «Esci». «Nomi: accesi / spenti» permette di usare l'app senza ricaricare.
- Non si possono nominare gli elementi nascosti, le voci di un menu a tendina di sistema e gli avvisi del browser.
- Le suite non devono aggiungere nulla: `js/settings.js` carica `js/nomi.js` solo quando serve. Senza `?nomi` non cambia niente.

## Modalità dimostrazione
Per mostrare un'app alla LIM senza salvare sessioni né dati: si aggiunge `?demo` all'indirizzo di una pagina qualsiasi delle suite o della dashboard.
Dalle app non c'è nessun collegamento, e le suite non devono aggiungere nulla.

- Resta nella scheda del browser anche cambiando app o suite, fino a «Esci» o alla chiusura. Un'etichetta «Dimostrazione» è sempre visibile.
  Una scheda nuova aperta da un collegamento della dimostrazione resta in dimostrazione; una aperta a mano no.
- Nulla di salvato viene scritto o cancellato. Si leggono solo impostazioni, tema e scelte di visualizzazione («Come si usa» già visto, scheda del grado,
  ordine della home). Sessioni, lezione, nomi, dati delle prove, partite e progressi salvati non si vedono.
- Si parte da zero e tutto funziona: sessioni, lezione, resoconti e impostazioni sono provvisori e spariscono uscendo. «Copia i dati» copia solo
  quelli della dimostrazione.
- La Leggenda è aperta senza patto; la scheda del grado spiega che di solito c'è.

**Come funziona.** `js/settings.js`, nel `<head>`, sostituisce i metodi di `Storage`: ogni `getItem`, `setItem` e `removeItem`, di qualunque file, lavora
su una copia provvisoria in `sessionStorage` (chiavi `demo.`). `js/demo.js` mostra l'etichetta. Chi salva qualcosa deve quindi:
- usare quei tre metodi, non le proprietà (`localStorage.nome = …`), e non farlo in uno script caricato prima di `settings.js`;
- per una scelta di visualizzazione da leggere anche in dimostrazione, aggiungere la chiave a `LEGGIBILI` in `settings.js`.

## Identità di una suite
Ogni suite ha `shared/js/suite.js` (`LogicaLab.suite`: `nome`, `motto`, `chiave`, `chiaveFile`, `logo`, `esempio`), caricato prima di `settings.js`.
`chiave` separa i salvataggi delle suite e non va cambiata.

## Chi lo usa
- **Logica Lab e Labirinti:** caricano da qui tutte le parti comuni.
- **Lezione comune:** Logica Lab, Labirinti e Circuiti (home e app 01 e 02).
- **Circuiti:** carica da qui la home, `ui.js`, `settings.js`, «Personalizza» e i fogli di stile `base.css`, `temi-suite.css` e `themes.css` in tutte le pagine;
  nelle app 01 e 02 anche testata, «Come si usa», gradi, messaggi, sessione (colonna, dialog [finestre], suoni) e resoconto di sessione; nella home e nelle app 01 e 02 anche la lezione comune. Restano suoi, tra l'altro,
  il guscio delle app (`suite-shell.js`) e la breadboard.
- **Dashboard** (`suite-dashboard`, la pagina per scegliere tra le suite, a cui porta «Tutte le suite»; non è una suite): carica da qui la home, `settings.js` e i fogli di stile
  `base.css`, `temi-suite.css` e `themes.css`.

I test degli strumenti stanno in `strumenti/`, quelli della lezione comune in `test/`; gli altri test delle parti comuni stanno per ora in Logica Lab (`shared/js/*.test.js`),
che li esegue con questo repo clonato nella cartella accanto.
