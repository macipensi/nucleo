/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo prof-pedrelli/nucleo. */
/* Consegna dei dati di una lezione, con le prove di tutte le suite.
   «Copia i dati» mette negli appunti un testo compatto da incollare nel modulo del docente; l'app non invia nulla.
   Il formato è descritto in docs/formato-dati.md: se cambia, cambia il numero di versione. Si scrive LLD2; si legge anche LLD1,
   di quando i dati erano solo di Logica Lab.
   testo(db) lo scrive, leggi(testo) lo rilegge (docente/dati.html).
   Va caricato dopo misure.js e suite-elenco.js. Test: node test/consegna.test.js */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.consegna = (function () {
  const VERSIONE = 'LLD2';
  const SEGNI = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const GRADI = ['Passeggiata', 'Sfida', 'Impresa', 'Leggenda'];
  const LIVELLI = ['esploratore', 'avventuriero', 'esperto', 'maestro'];
  const ESITI = { risolta: 'R', soluzione: 'S', 'non risolta': 'N', lasciata: 'L', aperta: 'A' };
  const COMANDI = { mouse: 'm', tocco: 't', tastiera: 'k' };
  const NUMERI = ['tempo', 'mosse', 'errori', 'annullamenti', 'ricominciamenti', 'aiuti', 'comeSiUsa', 'regole', 'clicSchema', 'clicSfondo'];

  const E = () => LogicaLab.elencoSuite;
  const sigle = () => E().APP;
  /* La suite di una prova, come sigla: «XX» se l'app non è nell'elenco. */
  const siglaSuite = p => ((E().perChiave(p.casa) || E().perApp(p.app) || {}).sigla) || 'XX';
  const nomeApp = s => Object.keys(sigle()).filter(k => sigle()[k] === s)[0] || s;
  const sigla = id => sigle()[id] || id;
  const chiave = (o, v) => Object.keys(o).filter(k => o[k] === v)[0];
  const pulito = s => String(s).replace(/[,;*|=\s]/g, '');

  function controllo(testo) {
    let h = 0;
    for (let i = 0; i < testo.length; i++) h = (h * 31 + testo.charCodeAt(i)) % 1048576;
    return SEGNI[(h >> 15) & 31] + SEGNI[(h >> 10) & 31] + SEGNI[(h >> 5) & 31] + SEGNI[h & 31];
  }

  /* Il codice «grado-p-seme» si riduce al seme (con «+» se lo schema era senza errori): grado e passo ci sono già. */
  function accorcia(p) {
    const m = /^([a-z]+)-p(\d+)-s(\d+)(-ok)?$/.exec(p.schema);
    const g = GRADI.indexOf(p.grado);
    return m && g >= 0 && LIVELLI[g] === m[1] && Number(m[2]) + 1 === p.passo ? m[3] + (m[4] ? '+' : '') : pulito(p.schema);
  }
  function allunga(s, g, passo) {
    const m = /^(\d+)(\+?)$/.exec(s);
    return m ? LIVELLI[g - 1] + '-p' + (passo - 1) + '-s' + m[1] + (m[2] ? '-ok' : '') : s;
  }
  const testoGuasto = g => pulito(g.tipo) + ':' + pulito(g.file) + ':' + (g.riga || 0);
  function leggiGuasto(s) {
    const m = /^([^:]*):(.*):(\d+)$/.exec(s);
    return m ? { tipo: m[1], file: m[2], riga: Number(m[3]) } : { tipo: s, file: '', riga: 0 };
  }

  const delGiorno = ts => { const d = new Date(ts), n = x => (x < 10 ? '0' : '') + x; return String(d.getFullYear()).slice(2) + n(d.getMonth() + 1) + n(d.getDate()); };
  /* Le prove della lezione: non quelle fatte dopo la sua fine. */
  const dellaLezione = db => db.prove.filter(p => !p.dopo);
  const vuoto = db => !dellaLezione(db).length && !db.guasti.length;

  function testo(db) {
    const prove = dellaLezione(db), m = db.lezione || {};
    const ultima = prove[prove.length - 1] || {};
    const comandi = Object.keys(COMANDI).filter(c => prove.some(p => (p.comandi || []).indexOf(c) >= 0)).map(c => COMANDI[c]).join('');
    const versioni = [];
    prove.forEach(p => { const v = sigla(p.app) + '=' + p.versione; if (versioni.indexOf(v) < 0) versioni.push(v); });
    const primaVersione = {};
    versioni.forEach(v => { const x = v.split('='); if (!primaVersione[x[0]]) primaVersione[x[0]] = x[1]; });
    const suite = {};                                   // la versione di ogni suite, alla sua prima prova
    prove.forEach(p => { if (!(siglaSuite(p) in suite)) suite[siglaSuite(p)] = pulito(p.suite || ''); });
    const giorno = (ultima.giorno || '').slice(2).replace(/-/g, '') || delGiorno(m.at || Date.now());
    const testa = [VERSIONE, m.codice || '-', m.num || '-', giorno, ultima.finestra || '-', comandi || '-', Object.keys(suite).map(s => s + '=' + suite[s]).join(',') || '-',
      Object.keys(primaVersione).map(a => a + '=' + primaVersione[a]).join(',')].join('*');
    const righe = prove.map(function (p) {
      const flag = (p.primoIncontro ? 1 : 0) + (p.rifacimento ? 2 : 0) + (p.ripresa ? 4 : 0);
      const campi = [sigla(p.app), GRADI.indexOf(p.grado) + 1, p.passo || '', p.dimensione || '', accorcia(p), ESITI[p.esito] || 'A']
        .concat(NUMERI.map(n => p[n] || 0))
        .concat([p.primoClic === null || p.primoClic === undefined ? '' : Math.round(p.primoClic * 10), flag]);
      if (p.finestra !== ultima.finestra) campi.push('w=' + p.finestra);
      if (p.versione !== primaVersione[sigla(p.app)]) campi.push('v=' + p.versione);
      if (pulito(p.suite || '') !== suite[siglaSuite(p)]) campi.push('s=' + pulito(p.suite || ''));
      if (siglaSuite(p) === 'XX' || !sigle()[p.app]) campi.push('c=' + siglaSuite(p));
      if (p.guasti && p.guasti.length) campi.push('g=' + p.guasti.map(testoGuasto).join('|'));
      return campi.join(',');
    }).concat(db.guasti.map(g => '!' + testoGuasto(g)));
    const corpo = testa + ';' + righe.map(r => r + ';').join('');
    return corpo + '*' + controllo(corpo);
  }

  /* Rilegge un testo: null se è incompleto o alterato. Spazi e a capo aggiunti incollando non contano. */
  function leggi(t) {
    t = String(t || '').replace(/\s+/g, '');
    const fine = t.lastIndexOf('*');
    const corpo = t.slice(0, fine);
    const vecchio = t.indexOf('LLD1*') === 0;
    if ((!vecchio && t.indexOf(VERSIONE + '*') !== 0) || controllo(corpo) !== t.slice(fine + 1)) return null;
    const pezzi = corpo.split(';');
    const h = pezzi.shift().split('*');
    pezzi.pop();
    const coppie = t => { const o = {}; (t || '').split(',').forEach(v => { const x = v.split('='); if (x[0]) o[x[0]] = x[1]; }); return o; };
    const versioni = coppie(h[7]), suite = vecchio ? { LL: h[6] === '-' ? '' : h[6] } : coppie(h[6]);
    const casaDi = sigla => (E().perSigla(sigla) || {}).chiave || '';
    const r = { codice: h[1] === '-' ? '' : h[1], numero: h[2], giorno: '20' + h[3].slice(0, 2) + '-' + h[3].slice(2, 4) + '-' + h[3].slice(4), prove: [], guasti: [] };
    const comandi = h[5] === '-' ? [] : h[5].split('').map(c => chiave(COMANDI, c));
    pezzi.forEach(function (riga) {
      if (riga.charAt(0) === '!') { r.guasti.push(Object.assign({ giorno: r.giorno }, leggiGuasto(riga.slice(1)))); return; }
      const c = riga.split(',');
      const g = Number(c[1]), passo = c[2] === '' ? '' : Number(c[2]);
      const flag = Number(c[17]);
      const p = {
        giorno: r.giorno, app: nomeApp(c[0]), versione: versioni[c[0]] || '', casa: '', suite: null, schema: allunga(c[4], g, passo),
        grado: GRADI[g - 1] || '', passo: passo, dimensione: c[3] === '' ? '' : Number(c[3]), esito: chiave(ESITI, c[5]),
        primoClic: c[16] === '' ? null : Number(c[16]) / 10,
        primoIncontro: !!(flag & 1), rifacimento: !!(flag & 2), ripresa: !!(flag & 4),
        finestra: h[4], comandi: comandi, guasti: [], id: h[2] + '-' + (r.prove.length + 1)
      };
      NUMERI.forEach((n, i) => { p[n] = Number(c[6 + i]); });
      c.slice(18).forEach(function (x) {
        if (x.indexOf('w=') === 0) p.finestra = x.slice(2);
        else if (x.indexOf('v=') === 0) p.versione = x.slice(2);
        else if (x.indexOf('s=') === 0) p.suite = x.slice(2);
        else if (x.indexOf('c=') === 0) p.casa = casaDi(x.slice(2));
        else if (x.indexOf('g=') === 0) p.guasti = x.slice(2).split('|').map(leggiGuasto);
      });
      p.casa = p.casa || (vecchio ? 'logicalab' : siglaSuite(p) === 'XX' ? '' : casaDi(siglaSuite(p)));
      if (p.suite === null) p.suite = suite[siglaSuite(p)] || '';
      r.prove.push(p);
    });
    return r;
  }

  /* Tutti i resoconti in un testo incollato (per esempio una colonna del foglio delle risposte), senza doppioni:
     dello stesso resoconto resta la copia con più prove. */
  function raccogli(incollato) {
    const trovati = String(incollato || '').match(new RegExp('LLD[12]\\*[\\s\\S]*?;\\s*\\*[' + SEGNI + ']{4}', 'g')) || [];
    const buoni = {};
    let rotti = String(incollato || '').split(/LLD[12]\*/).length - 1 - trovati.length, doppi = 0;
    trovati.forEach(function (t) {
      const r = leggi(t);
      if (!r) { rotti++; return; }
      const k = [r.codice, r.numero, r.giorno].join('|');
      if (buoni[k]) doppi++;
      if (!buoni[k] || r.prove.length >= buoni[k].prove.length) buoni[k] = r;
    });
    return { resoconti: Object.keys(buoni).map(k => buoni[k]), rotti: rotti, doppi: doppi };
  }

  /* ---------- Il pulsante ---------- */

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const attuali = () => { LogicaLab.misure.salva(); return LogicaLab.misure.leggi(); };

  const ciSonoDati = () => !vuoto(attuali());
  /* Le prove su cui si è fatto qualcosa: uno schema solo aperto non conta. */
  const lavorate = db => dellaLezione(db).filter(p => p.mosse > 0 || (p.esito !== 'aperta' && p.esito !== 'lasciata'));
  const daCopiare = () => lavorate(attuali()).length > 0;
  /* Cambia quando si comincia a lavorare a un'altra prova o se ne conclude una: serve a sapere se i dati già copiati sono ancora quelli. */
  function impronta() {
    const db = attuali(), prove = lavorate(db);
    return [(db.lezione || {}).num || '-', prove.length, prove.filter(p => p.esito !== 'aperta').length].join('/');
  }

  /* Pulsante, conferma e, se il browser non permette di copiare, il testo già selezionato.
     opzioni: { classe, coppia: true (testi al plurale), stato: testo iniziale, copiati: chiamata quando i dati sono negli appunti } */
  function riquadro(opzioni) {
    const o = opzioni || {};
    const t = (uno, molti) => (o.coppia ? molti : uno);
    const box = el('div', 'stack');
    const b = el('button', o.classe || 'btn', 'Copia i dati della lezione');
    b.type = 'button';
    const esito = el('p', 'ses-note', o.stato || '');
    esito.setAttribute('role', 'status');
    const area = el('textarea', 'text-input');
    area.readOnly = true; area.rows = 3; area.hidden = true;
    area.setAttribute('aria-label', 'Dati della lezione');
    const fatto = () => {
      area.hidden = true;
      esito.textContent = 'Dati copiati. Adesso ' + t('incollali nel modulo che trovi', 'incollateli nel modulo che trovate') + ' su Classroom.';
      if (o.copiati) o.copiati();
    };
    function aMano() {
      area.hidden = false; area.focus(); area.select();
      let riuscito = false;
      try { riuscito = document.execCommand('copy'); } catch (e) { /* ignora */ }
      if (riuscito) fatto();
      else esito.textContent = 'Il testo è selezionato: ' + t('copialo', 'copiatelo') + ' con Ctrl+C (Cmd+C sul Mac), poi ' + t('incollalo', 'incollatelo') + ' nel modulo.';
    }
    /* Copiato a mano: vale come copiato. */
    area.addEventListener('copy', () => { if (o.copiati) o.copiati(); });
    b.addEventListener('click', function () {
      const db = attuali();
      if (vuoto(db)) { esito.textContent = 'Non ci sono ancora dati da copiare.'; return; }
      area.value = testo(db);
      if (!navigator.clipboard) { aMano(); return; }
      navigator.clipboard.writeText(area.value).then(fatto, aMano);
    });
    box.append(b, esito, area);
    return box;
  }

  return { VERSIONE, testo, leggi, raccogli, riquadro, ciSonoDati, daCopiare, impronta };
})();
