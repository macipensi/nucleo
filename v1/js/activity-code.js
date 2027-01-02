/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* Il codice del resoconto di lezione (quello nel QR e in «Copia codice»).
   Formato documentato in docs/formato-resoconto.md: se cambia, cambia il numero di versione (LLR1 → LLR2).
   Contiene solo dati della lezione: mai nomi, titoli o testo scritto dagli studenti.
   Va caricato dopo suite-elenco.js, che contiene le sigle delle app.
   Usa solo i caratteri della modalità «alfanumerica» dei QR, che ne fa stare di più. */
(function (root) {
  const VERSIONE = 'LLR1';
  const NODE = typeof module !== 'undefined' && module.exports;
  const APP = (NODE ? require('./suite-elenco.js') : root.LogicaLab.elencoSuite).APP;      // le sigle di tutte le suite
  const GRADO = { base: '1', intermedio: '2', avanzato: '3', maestro: '4' };
  const SEGNI = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  function controllo(testo) {
    let h = 0;
    for (let i = 0; i < testo.length; i++) h = (h * 31 + testo.charCodeAt(i)) % 1048576;
    return SEGNI[(h >> 15) & 31] + SEGNI[(h >> 10) & 31] + SEGNI[(h >> 5) & 31] + SEGNI[h & 31];
  }
  const numero = n => (n === undefined || n === null ? '-' : String(n));

  function prova(e, lasciata) {
    return (APP[e.app] || 'XX') + (GRADO[e.fascia] || '0') + (lasciata ? 'L' : e.solved ? 'R' : 'N') +
      numero(e.errors) + '.' + numero(e.hints) + (e.solution ? 'S' : '');
  }

  /* activity = { id, code } (code è null senza chiave di lezione), sessions = le sessioni come sono salvate (entries e left). */
  function build(activity, sessions) {
    const blocchi = sessions.slice().sort((a, b) => a.startedAt - b.startedAt).map(function (s) {
      const tutte = (s.entries || []).map(e => [e.at || 0, prova(e, false)])
        .concat((s.left || []).map(e => [e.at || 0, prova(e, true)]))
        .sort((a, b) => a[0] - b[0]);
      return String(s.id).toUpperCase() + ':' + tutte.map(x => x[1]).join('+');
    });
    const corpo = [VERSIONE, activity.id, activity.code || '-'].concat(blocchi).join('*');
    return corpo + '*' + controllo(corpo);
  }

  /* La lettura di riferimento, per i test e per l'app che riceve i dati: null se il codice non è integro. */
  function parse(testo) {
    const pezzi = String(testo || '').trim().split('*');
    if (pezzi.length < 4 || pezzi[0] !== VERSIONE) return null;
    const chiave = pezzi.pop();
    if (controllo(pezzi.join('*')) !== chiave) return null;
    const app = Object.keys(APP);
    const sessioni = [];
    for (const blocco of pezzi.slice(3)) {
      const due = blocco.split(':');
      if (due.length !== 2) return null;
      const prove = [];
      for (const p of due[1] ? due[1].split('+') : []) {
        const m = /^([A-Z0-9]{2})([0-4])([RNL])(-|\d+)\.(-|\d+)(S?)$/.exec(p);
        if (!m) return null;
        prove.push({
          app: app.filter(k => APP[k] === m[1])[0] || null, grado: Number(m[2]),
          esito: { R: 'risolta', N: 'non risolta', L: 'lasciata' }[m[3]],
          errori: m[4] === '-' ? null : Number(m[4]), aiuti: m[5] === '-' ? null : Number(m[5]), soluzione: m[6] === 'S'
        });
      }
      sessioni.push({ id: due[0].toLowerCase(), prove: prove });
    }
    return { versione: 1, attivita: pezzi[1], codiceLezione: pezzi[2] === '-' ? '' : pezzi[2], sessioni: sessioni };
  }

  /* ---------- Il codice del sondaggio «Come ho lavorato» («Il mio codice») ----------
     Formato documentato in docs/formato-sondaggio.md. Contiene solo le risposte, le voci del docente e «Ne abbiamo parlato»:
     niente nome, data, lezione o altro. Per questo le stesse risposte danno sempre lo stesso codice.
     risposte = { r: [4 valori: null (saltata) o il numero della risposta], d: [4 voci del docente: 0 uguale, 1 più avanti, 2 più indietro],
     parlato: true|false }. */
  const sondaggio = (function () {
    const DOMANDE = [
      { testo: 'Come hai scelto da dove cominciare?', risposte: ['A caso', 'Dal punto che sembrava facile', 'Da un punto in cui ero sicuro'] },
      { testo: 'Mentre giocavi, a quante regole pensavi?', risposte: ['A una per volta', 'A tutte, ma qualcuna mi è sfuggita', 'A tutte insieme'] },
      { testo: 'Prima di una mossa, pensavi alle successive?', risposte: ['No', 'Qualche volta', 'Quasi sempre'] },
      { testo: 'Quando ti sei bloccato, che cosa hai fatto?', risposte: ['Ho cambiato schema', 'Ho riprovato allo stesso modo', 'Ho cercato un\u2019altra strada', 'Non mi sono bloccato'] }
    ];
    const SENZA_VOCE = [[], [], [], [3]];                  // «Non mi sono bloccato»: il docente non ha niente da dire
    const VOCI = 3;
    const vuote = () => ({ r: [null, null, null, null], d: [0, 0, 0, 0], parlato: false });
    const haVoce = (i, r) => r !== null && r !== undefined && SENZA_VOCE[i].indexOf(r) < 0;

    /* Quanti stati ha una domanda: saltata, ogni risposta con le tre voci del docente, o senza voce. */
    const stati = i => 1 + DOMANDE[i].risposte.reduce((n, x, r) => n + (haVoce(i, r) ? VOCI : 1), 0);
    const TOTALE = DOMANDE.reduce((n, x, i) => n * stati(i), 2);   // 22 000
    /* 5 bit di formato e 15 di risposte, rimescolati perché risposte vicine non diano codici quasi uguali, più 2 caratteri di controllo. */
    const FORMATO = 'S', SPAZIO = 32768, MESCOLA = 12345, SPOSTA = 6789;
    let INVERSO = 1;
    while ((INVERSO * MESCOLA) % SPAZIO !== 1) INVERSO += 2;

    function per(a, b) {                                    // prodotto nel campo a 32 elementi, come nella chiave di lezione
      let r = 0;
      for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 32) a ^= 37; }
      return r;
    }
    function controllo(quattro) {                           // due somme con pesi diversi: scoprono uno o due caratteri sbagliati
      return [[2, 3, 4, 5], [6, 7, 8, 9]].map(pesi => SEGNI[pesi.reduce((s, p, i) => s ^ per(SEGNI.indexOf(quattro[i]), p), 0)]).join('');
    }

    /* Ciò che conta: senza «Ne abbiamo parlato», o senza voce possibile, il docente è «uguale». */
    function valide(x) {
      const r = DOMANDE.map((q, i) => (q.risposte[x.r[i]] === undefined ? null : x.r[i]));
      return { r: r, d: r.map((v, i) => (x.parlato && haVoce(i, v) ? x.d[i] || 0 : 0)), parlato: !!x.parlato };
    }
    const vuoto = x => x.r.every(v => v === null || v === undefined);

    /* Il codice, o '' se non c'è nemmeno una risposta. */
    function build(risposte) {
      const x = valide(risposte);
      if (vuoto(x)) return '';
      let n = x.parlato ? 1 : 0;
      x.r.forEach(function (r, i) {
        let s = 0;
        if (r !== null) {
          s = 1 + x.d[i];
          for (let k = 0; k < r; k++) s += haVoce(i, k) ? VOCI : 1;
        }
        n = n * stati(i) + s;
      });
      n = (n * MESCOLA + SPOSTA) % SPAZIO;
      const quattro = FORMATO + SEGNI[(n >> 10) & 31] + SEGNI[(n >> 5) & 31] + SEGNI[n & 31];
      const c = quattro + controllo(quattro);
      return c.slice(0, 3) + '-' + c.slice(3);
    }

    /* Le risposte di un codice, o null se non è un codice integro. Spazi, trattini e maiuscole non contano. */
    function parse(testo) {
      const s = String(testo || '').replace(/[\s\-\u2010-\u2015\u2212]/g, '').toUpperCase();
      if (s.length !== 6 || s[0] !== FORMATO || [...s].some(c => SEGNI.indexOf(c) < 0) || controllo(s) !== s.slice(4)) return null;
      let n = SEGNI.indexOf(s[1]) * 1024 + SEGNI.indexOf(s[2]) * 32 + SEGNI.indexOf(s[3]);
      n = (((n - SPOSTA + SPAZIO) % SPAZIO) * INVERSO) % SPAZIO;
      if (n >= TOTALE) return null;
      const x = vuote();
      for (let i = DOMANDE.length - 1; i >= 0; i--) {
        let s2 = n % stati(i);
        n = Math.floor(n / stati(i));
        if (!s2) continue;
        s2--;
        let r = 0;
        for (let k = haVoce(i, r) ? VOCI : 1; s2 >= k; k = haVoce(i, r) ? VOCI : 1) { s2 -= k; r++; }
        x.r[i] = r;
        x.d[i] = s2;
      }
      x.parlato = n === 1;
      return !vuoto(x) && (x.parlato || x.d.every(v => !v)) ? x : null;
    }

    return { DOMANDE, vuote, vuoto, valide, haVoce, build, parse };
  })();

  const api = { VERSIONE, APP, build, parse, sondaggio };
  if (NODE) module.exports = api;
  else { root.LogicaLab = root.LogicaLab || {}; root.LogicaLab.activityCode = api; }
})(typeof window !== 'undefined' ? window : this);
