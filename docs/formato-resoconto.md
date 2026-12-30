# Formato del resoconto di lezione – versione 1 (`LLR1`)

È il testo contenuto nel QR del resoconto e copiato da «Copia codice» («Concludi lezione»). Vale per tutte le suite che usano la lezione comune. Lo produce `v1/js/activity-code.js`, che contiene anche la lettura di riferimento `parse()`.

Contiene solo dati della lezione: **nessun nome, titolo o testo scritto dagli studenti**, nessun punteggio.

## Struttura

Blocchi separati da `*`:

```
LLR1*LEZIONE*CHIAVE*SESSIONE*SESSIONE*…*CONTROLLO
```

| Blocco | Contenuto |
|---|---|
| `LLR1` | versione del formato |
| lezione | 8 caratteri, diversi per ogni lezione |
| chiave di lezione | `2B-K7M4P` (vedi sotto), o `-` se la lezione è senza chiave. Nei resoconti fatti prima della suite 1.62.0 c'è il codice lezione `LL1-2B-261223-60-A-PA` |
| sessione | `ID:prova+prova+…`, in ordine di inizio. Senza prove: `ID:` |
| controllo | 4 caratteri, per scoprire un codice tagliato o copiato male |

L'ID della sessione è scritto in maiuscolo; l'originale è tutto minuscolo (`millisecondi-xxxx`).

## Una prova

`APP` `GRADO` `ESITO` `ERRORI` `.` `AIUTI` `[S]`, per esempio `SR3N2.3S`. Le prove sono in ordine di tempo.

| Parte | Valori |
|---|---|
| APP | Logica Lab: `BE` star-battle-errori · `BU` star-battle-ultime-stelle · `H1` hashi-errori · `H2` hashi-errori-2-ponti · `H3` hashi-apertura · `H4` hashi-completamento · `SE` sudoku-errori · `SR` sudoku-regioni. Labirinti: `LS` trova-la-strada · `LC` la-strada-piu-corta · `LR` guida-il-robot · `LE` trova-gli-errori · `LM` dal-labirinto-alla-mappa · `LB` costruisci-il-labirinto. Circuiti: `CT` trainer · `CC` connector. `XX` sconosciuta. L'elenco che fa fede è `v1/js/suite-elenco.js` |
| GRADO | `1` Passeggiata · `2` Sfida · `3` Impresa · `4` Leggenda · `0` sconosciuto |
| ESITO | `R` risolta · `N` conclusa e non risolta · `L` lasciata a metà (cambiata dopo almeno una mossa) |
| ERRORI | risposte sbagliate («Zero errori», «N errori», «Controlla lo schema»); `-` se non registrate |
| AIUTI | aiuti chiesti; `-` se non registrati |
| `S` | presente se è stato usato «Mostra la soluzione» (l'esito è allora `N`) |

Le prove non ancora concluse né lasciate (la partita a metà sullo schermo) non ci sono.

## Controllo

Sul testo che precede l'ultimo `*`: `h = 0`, poi per ogni carattere `h = (h * 31 + codice ASCII) mod 1048576`. I 20 bit di `h` si scrivono in 4 gruppi da 5 (dal più alto) con l'alfabeto `23456789ABCDEFGHJKLMNPQRSTUVWXYZ`.

Scopre gli errori di copia; **non è una firma**: chi conosce il formato può preparare un codice falso.

## Chiave di lezione

`CLASSE-TTTTX` (`v1/js/lesson-key.js`): classe (1–3 e una lettera), minuto di creazione in 4 caratteri, un carattere di controllo. Il minuto è contato dal 1970, modulo 2^20: si ripete ogni 728 giorni, quindi per avere la data si prende il valore più vicino all'inizio della prima sessione (il suo ID comincia con i millisecondi).

Prima della suite 1.62.0: `LL1-CLASSE-AAMMGG-MINUTI-LEZIONE-XX`, cioè versione, classe, giorno, durata in minuti, lettera della lezione del giorno, due caratteri di controllo.

## QR

Modalità alfanumerica, correzione d'errore M (L se il testo non ci sta).

## Cambiare il formato

Ogni cambiamento va descritto qui. Se un lettore della versione 1 non lo capirebbe (un campo in più, una struttura diversa), la versione diventa `LLR2`. Una nuova sigla di app non cambia la versione: il lettore deve accettare sigle che non conosce.
