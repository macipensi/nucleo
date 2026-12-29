# Formato dei dati della lezione – versione 2 (`LLD2`)

È il testo di «Copia i dati della lezione», che si incolla nel modulo del docente. Contiene le prove di tutte le suite che usano la lezione comune. Lo scrive e lo rilegge `v1/js/consegna.js` (`testo()`, `leggi()`, `raccogli()`), che legge anche `LLD1`. Non contiene nomi né testi scritti dagli studenti.

```
LLD2*CODICE*NUMERO*AAMMGG*FINESTRA*COMANDI*SUITE=VERSIONE,…*APP=VERSIONE,…;TENTATIVO;TENTATIVO;…;*CONTROLLO
```

Spazi e a capo aggiunti incollando vanno ignorati.

## Intestazione

| Campo | Contenuto |
|---|---|
| codice | chiave di lezione (`2B-K7M4P`), o `-` se manca. Nei testi fatti prima della suite 1.62.0 c'è il codice lezione (`LL1-…`): si leggono entrambi |
| numero | casuale, uguale per tutte le copie della stessa lezione su quel computer: tra due testi con lo stesso numero si tiene quello con più tentativi |
| AAMMGG | giorno dell'ultimo tentativo |
| finestra | larghezza × altezza |
| comandi | `m` mouse, `t` tocco, `k` tastiera (quelli usati nella lezione) |
| suite | versione di ogni suite: `LL` Logica Lab, `LA` Labirinti, `CI` Circuiti, `XX` sconosciuta. Vuota se la suite non ha un numero di versione |
| app | versione di ogni app; le sigle sono quelle di `formato-resoconto.md` |

## Un tentativo (campi separati da `,`)

1. app
2. grado: 1 Passeggiata, 2 Sfida, 3 Impresa, 4 Leggenda (0 sconosciuto)
3. passo
4. dimensione dello schema
5. codice dello schema. Se è solo un numero (seme) sta per `livello-p(passo-1)-s(seme)`, con livello `esploratore`, `avventuriero`, `esperto`, `maestro`; `+` finale = `-ok`
6. esito: `R` risolta, `S` soluzione mostrata, `N` non risolta, `L` lasciata, `A` non conclusa
7. tempo (s)
8. mosse
9. errori
10. annullamenti
11. ricominciamenti
12. aiuti
13. aperture di «Come si usa»
14. aperture delle regole
15. clic a vuoto sullo schema
16. clic sullo sfondo
17. primo clic, in decimi di secondo (vuoto se non c'è stato)
18. segni, sommati: 1 primo incontro, 2 rifacimento, 4 ripresa

La suite di un tentativo si ricava dalla sigla dell'app.

Solo quando servono: `w=LxA` (finestra diversa dall'intestazione), `v=…` (versione dell'app diversa), `s=…` (versione della suite diversa), `c=…` (sigla della suite, per un'app che non è nell'elenco: al posto della sigla dell'app c'è il suo id), `g=tipo:file:riga|…` (errori tecnici).

Un blocco che comincia con `!` è un errore tecnico avvenuto fuori da un tentativo: `!tipo:file:riga`.

## Controllo

Sul testo che precede l'ultimo `*`, come in `formato-resoconto.md`. Scopre un testo tagliato o alterato; non è una firma.

## Cambiare il formato

Ogni cambiamento va descritto qui. Se un lettore della versione 2 non lo capirebbe, la versione diventa `LLD3`.

### Versione 1 (`LLD1`)
Fino al passaggio alla lezione comune i dati erano solo di Logica Lab: il settimo campo dell'intestazione era la sola versione della suite (`1.63.0`), senza sigla, e non c'erano `s=` e `c=`. Il resto è uguale.
