# Il codice di «Come ho lavorato» («Il mio codice»)

Codice breve, per esempio `SAJ-7QV`, che lo studente conserva e reinserisce in «Impostazioni». Lo produce e lo legge `v1/js/activity-code.js` (`LogicaLab.activityCode.sondaggio`).

## Che cosa contiene
Le risposte alle quattro domande, le voci del docente e la casella «Ne abbiamo parlato». Nient'altro: niente nome, data, lezione, chiave o indizi.
Le stesse risposte danno quindi sempre lo stesso codice. Senza nemmeno una risposta non c'è codice. Senza «Ne abbiamo parlato» le voci del docente non si scrivono.

## Forma
6 caratteri dall'alfabeto della chiave di lezione (senza `0 O 1 I`), con un trattino al centro. Spazi, trattini e maiuscole non contano.

| Posizione | Contenuto |
|---|---|
| 1 | `S`, la versione del formato |
| 2–4 | le risposte: un numero `n` di 15 bit, rimescolato come `(n × 12345 + 6789) mod 32768` |
| 5–6 | controllo: due somme nel campo a 32 elementi (`x^5 + x^2 + 1`) sui caratteri 1–4, con pesi 2, 3, 4, 5 e 6, 7, 8, 9 |

`n` si legge in base mista: la casella (0 o 1), poi una cifra per domanda, nell'ordine delle domande. Per ogni cifra: 0 = saltata; poi, per ogni risposta nell'ordine,
tre valori (docente uguale, più avanti, più indietro). «Non mi sono bloccato» ha un valore solo. Le cifre hanno quindi 10, 10, 10 e 11 valori.

## Regole per cambiarlo
Domande, risposte e loro ordine fanno parte del formato: se cambiano, cambia la lettera di versione e i codici `S` si continuano a leggere.
