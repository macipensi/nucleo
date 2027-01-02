/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* «Concludi lezione», con o senza chiave di lezione: vale per tutte le suite che usano la stessa lezione.
   L'attività è tutta la lezione; concludere una sessione (session-ui.js) è un'altra cosa.
   - open(id): dialog [finestra] in quattro passi: 1. il percorso, sessione per sessione in ordine di tempo (niente punti né
     posizioni), con il «Resoconto di sessione»; 2. i dati per migliorare le app (consegna.js); 3. il «Resoconto di
     lezione»: immagine PNG con il QR, oppure «Copia codice» (activity-code.js); 4. conferma e cancellazione. Stili: concludi.css.
   - Il pulsante «Concludi lezione» lo mette header.js, quando un'attività è aperta (o default-lesson-ui.js, se comincia dopo).
   Va caricato dopo misure.js, session-ui.js, certificate.js, vendor/qrcode.js e activity-code.js, prima di header.js. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.activityReport = (function () {
  const FATTO_KEY = 'palestra.lezione.conclusa';      // sessionStorage: dopo il ricaricamento si conferma la cancellazione
  const SALVATI_KEY = 'palestra.lezione.salvati';   // sessionStorage: { id, resoconto, dati }, che cosa si è già salvato in questa scheda
  const GRADI = ['Passeggiata', 'Sfida', 'Impresa', 'Leggenda'];
  const A = () => LogicaLab.activity;
  const S = () => LogicaLab.session;
  const plural = (n, uno, molti) => n + ' ' + (n === 1 ? uno : molti);

  /* ---------- I dati (senza interfaccia) ---------- */
  function ordineGradi(a, b) {
    const i = GRADI.indexOf(a), j = GRADI.indexOf(b);
    return (i < 0 ? GRADI.length : i) - (j < 0 ? GRADI.length : j);
  }
  function conti(sum) {
    const gradi = [];
    sum.path.forEach(p => { if (p.level && gradi.indexOf(p.level) < 0) gradi.push(p.level); });
    return {
      provate: sum.path.length,
      risolte: sum.path.filter(p => p.solved).length,
      senzaAiuti: sum.path.filter(p => p.solved && !p.helped).length,
      gradi: gradi.sort(ordineGradi)
    };
  }
  /* Le app di una sessione come nei tasselli della Home della loro suite: { nome, serie }. */
  function appSerie(sum) {
    const nomi = A().suite(sum.suite).app;
    return sum.apps.map(x => ({ nome: (nomi[x.app] || {}).nome || x.title, serie: (nomi[x.app] || {}).serie || '' }));
  }
  /* Le celle di una sessione nella tabella del percorso: numeri o elenchi. Con più app, una riga per app anche nella serie. */
  const CAMPI = ['Prove', 'Risolte', 'Senza aiuti', 'Gradi', 'App', 'Serie'];
  /* La colonna «Suite» c'è solo se le sessioni della lezione sono di più suite. */
  const campi = p => (p.piuSuite ? CAMPI.concat('Suite') : CAMPI);
  function celle(x, piuSuite) {
    const c = x.conti, app = appSerie(x.sum);
    return [c.provate, c.risolte, c.senzaAiuti, c.gradi, app.map(a => a.nome), app.map(a => a.serie)].concat(piuSuite ? [[x.suite]] : []);
  }
  /* Ciò che si è salvato vale finché non cambia: 'si', 'vecchio' (dopo si è lavorato ancora) o 'no'. */
  function statoSalvato(prima, adesso) { return !prima ? 'no' : prima === adesso ? 'si' : 'vecchio'; }
  /* Il percorso dell'attività: le sessioni dalla prima all'ultima, con i loro Traguardi. */
  function percorso(id) {
    const sessioni = A().sessionIds(id).map(sid => S().summary(sid)).filter(Boolean)
      .sort((a, b) => a.startedAt - b.startedAt)
      .map(sum => ({
        sum: sum, conti: conti(sum), suite: A().suite(sum.suite).nome,
        traguardi: S().traguardi(sum.id).map(t => 'Traguardo ' + t.fasciaNome + ': ' + t.appTitle.replace(/:.*$/, ''))
      }));
    return {
      sessioni: sessioni,
      piuSuite: new Set(sessioni.map(x => x.sum.suite)).size > 1,
      risolte: sessioni.reduce((n, x) => n + x.conti.risolte, 0)
    };
  }
  function titolo(sum) { return (LogicaLab.sessionText && LogicaLab.sessionText.titleLabel(sum)) || 'Sessione'; }
  function righe(x) {
    const c = x.conti;
    const app = x.sum.apps.map(a => a.title).join(' · ');
    const out = [c.provate
      ? plural(c.risolte, 'prova risolta', 'prove risolte') + ' su ' + c.provate + ' · ' + plural(c.senzaAiuti, 'senza aiuti', 'senza aiuti')
      : 'Nessuna prova conclusa'];
    if (app) out.push(app + (c.gradi.length ? ' · ' + c.gradi.join(', ') : ''));
    return out;
  }

  /* ---------- Il codice e il QR ---------- */
  function codice(id) {
    const a = A().list().filter(x => x.id === id)[0];
    return a ? LogicaLab.activityCode.build(a, A().sessionData(id)) : '';
  }
  /* Il QR del testo, o null se è troppo lungo perfino con la correzione più leggera. */
  function qr(testo) {
    for (const livello of ['M', 'L']) {
      try {
        const q = window.qrcode(0, livello);
        q.addData(testo, 'Alphanumeric');
        q.make();
        return q;
      } catch (e) { /* troppo lungo: si prova il livello successivo */ }
    }
    return null;
  }

  /* ---------- L'immagine del resoconto ---------- */
  function draw(canvas, dati) {
    const W = 1240, PASSO = 40, VIOLA = LogicaLab.ui.RESOCONTI.lezione.colore;
    const blocchi = dati.percorso.sessioni.map((x, i) => ({
      testa: (i + 1) + '. ' + titolo(x.sum) + ' – ' + S().clockText(x.sum.startedAt) + (dati.percorso.piuSuite ? ' · ' + x.suite : ''),
      righe: righe(x).concat(x.traguardi.map(t => '★ ' + t))
    }));
    const q = dati.codice ? qr(dati.codice) : null;
    const n = q ? q.getModuleCount() : 0;
    const punto = q ? Math.max(4, Math.floor(640 / n)) : 0;       // pixel interi: il QR resta nitido
    const lato = n * punto;
    const elenco = 420 + blocchi.reduce((h, b) => h + 70 + b.righe.length * PASSO, 0);
    canvas.width = W;
    canvas.height = elenco + (q ? lato + 8 * punto + 110 : 90);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, canvas.height);
    ctx.strokeStyle = VIOLA; ctx.lineWidth = 16; ctx.strokeRect(30, 30, W - 60, canvas.height - 60);
    LogicaLab.ui.disegnaSimbolo(ctx, 'lezione', W - 210, 75, 130);
    function scrivi(testo, x, y, size, weight, color) {
      let s = size;
      do { ctx.font = weight + ' ' + s + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; s -= 2; }
      while (ctx.measureText(testo).width > W - x - 70 && s > 14);
      ctx.fillStyle = color; ctx.fillText(testo, x, y);
    }
    scrivi('◆  PALESTRA DI LOGICA', 80, 110, 34, '700', '#3b5bdb');
    scrivi('Resoconto di lezione', 80, 180, 56, '700', VIOLA);
    scrivi(dati.nome || '………………………………', 80, 260, 44, '700', '#1f2430');
    scrivi((dati.classe ? 'Classe ' + dati.classe + ' · ' : '') + new Date(dati.inizio).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) +
      ' · ' + plural(blocchi.length, 'sessione', 'sessioni') + ' · ' + plural(dati.percorso.risolte, 'prova risolta', 'prove risolte'), 80, 310, 30, '400', '#5a6275');
    let y = 390;
    blocchi.forEach(function (b) {
      scrivi(b.testa, 80, y, 32, '700', '#1f2430');
      b.righe.forEach(r => { y += PASSO; scrivi(r, 120, y, 28, '400', '#1f2430'); });
      y += 70;
    });
    if (q) {
      const x0 = Math.floor((W - lato) / 2), y0 = elenco + 4 * punto;      // 4 punti di margine bianco attorno
      ctx.fillStyle = '#000000';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x0 + c * punto, y0 + r * punto, punto, punto);
      scrivi('QR per l\u2019insegnante: contiene solo i dati delle prove, senza nomi.', 80, y0 + lato + 4 * punto + 30, 26, '400', '#5a6275');
    } else {
      scrivi('Il codice è troppo lungo per un QR: usa «Copia codice».', 80, elenco, 26, '400', '#5a6275');
    }
  }

  /* ---------- Il dialog [finestra] in quattro passi ---------- */
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function btn(text, cls, fai) {
    const b = el('button', cls || 'btn', text);
    b.type = 'button';
    b.addEventListener('click', fai);
    return b;
  }

  /* Che cosa si è già salvato in questa scheda: si ricorda anche chiudendo il dialog o cambiando app. */
  function leggiSalvati(id) {
    try { const x = JSON.parse(sessionStorage.getItem(SALVATI_KEY)); if (x && x.id === id) return x; } catch (e) { /* ignora */ }
    return { id: id };
  }
  function segnaSalvato(id, che, impronta) {
    const x = leggiSalvati(id);
    x[che] = impronta;
    try { sessionStorage.setItem(SALVATI_KEY, JSON.stringify(x)); } catch (e) { /* ignora */ }
  }

  function concludiECancella(id) {
    try { sessionStorage.setItem(FATTO_KEY, '1'); sessionStorage.removeItem(SALVATI_KEY); } catch (e) { /* ignora */ }
    LogicaLab.misure.cancella();     // prima di remove(): le altre schede si ricaricano quando cambia la lezione
    A().remove(id, true);
    location.reload();               // subito: la pagina ha ancora in memoria la partita dell'attività
  }

  /* Che cosa contengono i dati (consegna.js). */
  function elencoDati(t) {
    const ul = el('ul', 'conc-elenco');
    ['per ogni prova: app, grado, schema, esito e tempo, anche quello prima del primo clic',
      'mosse, errori, annullamenti, ricominciamenti e aiuti chiesti',
      'quante volte ' + t('hai', 'avete') + ' aperto «Come si usa» e le regole, e i clic a vuoto',
      'se la prova è la prima in quell\u2019app, rifatta o ripresa',
      'misura della finestra e uso di mouse, tocco o tastiera',
      'giorno, versioni della suite e delle app, eventuali errori tecnici',
      'la chiave di lezione, se c\u2019è, e un numero casuale che serve a riconoscere le copie'
    ].forEach(v => ul.appendChild(el('li', '', v)));
    return ul;
  }

  function open(id) {
    if (LogicaLab.certificate && LogicaLab.certificate.nuove && LogicaLab.certificate.nuove()) { apriSchede(id); return; }
    const a = A().list().filter(x => x.id === id)[0];
    if (!a) return;
    const coppia = () => A().who(id).pair;          // può cambiare da un «Resoconto di sessione» aperto al passo 1
    const t = (uno, molti) => (coppia() ? molti : uno);
    const stato = { passo: 1, nome: A().who(id).name, scritto: false, salvati: leggiSalvati(id) };
    const dati = () => ({ nome: stato.nome.trim(), classe: a.classe, inizio: a.startedAt, percorso: percorso(id), codice: codice(id) });
    const TITOLI = ['Il percorso della lezione', 'Informazioni su come funzionano le app', 'Resoconto di lezione', 'Conferma'];
    const pila = (...pezzi) => { const n = el('div', 'stack'); n.append(...pezzi.filter(Boolean)); return n; };
    const salva = (che, impronta) => { stato.salvati[che] = impronta; segnaSalvato(id, che, impronta); };
    let dlg;

    /* I passi, sempre in vista in fondo a sinistra: si leggono, non si premono. */
    function elencoPassi() {
      const ol = el('ol');
      TITOLI.forEach(function (titolo, i) {
        const li = el('li');
        const qui = i + 1 === stato.passo;
        if (qui) li.setAttribute('aria-current', 'step');
        li.appendChild(el(qui ? 'strong' : 'span', '', titolo));
        ol.appendChild(li);
      });
      return ol;
    }

    /* Ogni passo restituisce { spiega: a sinistra, corpo: a destra, pulsanti: il principale per ultimo }. */
    function vai(n) {
      riprendiNome();
      stato.passo = n;
      const h = el('h3', '', 'Passo ' + n + ' di\u00a0' + TITOLI.length + '\u00a0· ' + TITOLI[n - 1]);
      h.tabIndex = -1;
      const p = [passo1, passo2, passo3, passo4][n - 1](dati());
      let testa = h;
      if (n === 3) { testa = el('div', 'conc-testata'); testa.append(LogicaLab.ui.simbolo('lezione', true), h); }
      dlg.imposta({ spiega: [testa].concat(p.spiega), passi: elencoPassi(), corpo: p.corpo, pulsanti: p.pulsanti });
      h.focus();
    }

    /* Il nome cambiato in un «Resoconto di sessione» passa al resoconto di lezione, se lì non se n'è scritto uno a mano. */
    let visto = null;
    function riprendiNome() {
      if (!visto) return;
      const s = S().summary(visto.id);
      if (s && s.name !== visto.nome && !stato.scritto) stato.nome = s.name;
      visto = null;
    }
    function resocontoSessione(sid) {
      riprendiNome();
      visto = { id: sid, nome: S().summary(sid).name };
      LogicaLab.certificate.open({ id: sid });
    }

    /* Una riga con la sua intestazione. I role servono perché sul telefono concludi.css la ridispone in blocchi. */
    function tabella(x, idTitolo, p) {
      const CAPI = campi(p);
      const cella = (tag, role, testo) => { const n = el(tag, '', testo); n.setAttribute('role', role); return n; };
      const riga = pezzi => { const tr = cella('tr', 'row'); tr.append(...pezzi); return tr; };
      const t0 = cella('table', 'table');
      t0.className = 'conc-tabella' + (p.piuSuite ? ' conc-tabella--suite' : '');
      t0.setAttribute('aria-labelledby', idTitolo);
      const thead = cella('thead', 'rowgroup'), tbody = cella('tbody', 'rowgroup');
      thead.append(riga(CAPI.map(c => { const th = cella('th', 'columnheader', c); th.scope = 'col'; return th; })));
      tbody.append(riga(celle(x, p.piuSuite).map(function (v, i) {
        const td = cella('td', 'cell');
        td.dataset.campo = CAPI[i];
        if (Array.isArray(v)) v.forEach(r => td.appendChild(el('div', '', r)));
        else { td.className = 'conc-num'; td.textContent = v; }
        return td;
      })));
      t0.append(thead, tbody);
      return t0;
    }

    function passo1(d) {
      const ol = el('ol', 'conc-percorso');
      d.percorso.sessioni.forEach(function (x, i) {
        const li = el('li'), testa = el('div', 'conc-testa');
        const h = el('h4', '', titolo(x.sum) + ' ');
        h.id = 'conc-ses-' + i;
        h.appendChild(el('span', '', '· ' + S().clockText(x.sum.startedAt)));
        const b = btn('', 'btn btn--res', () => resocontoSessione(x.sum.id));
        b.append(LogicaLab.ui.simbolo('sessione'), 'Resoconto di sessione');
        b.dataset.ritorno = 'conc-resoconto-' + x.sum.id;
        b.setAttribute('aria-describedby', h.id);
        b.setAttribute('aria-haspopup', 'dialog');
        testa.append(h, b);
        li.append(testa, x.conti.provate ? tabella(x, h.id, d.percorso) : el('p', 'conc-vuota', 'Nessuna prova conclusa'));
        x.traguardi.forEach(r => li.appendChild(el('p', 'conc-traguardo', '★ ' + r)));
        ol.appendChild(li);
      });
      return {
        spiega: ['Qui ' + t('rivedi', 'rivedete') + ' le sessioni di questa lezione, dalla prima all\u2019ultima. Poi ' + t('puoi', 'potete') +
          ' copiare le informazioni per migliorare le app e salvare il resoconto di lezione.',
        'Fino all\u2019ultima conferma non si cancella nulla.'],
        corpo: d.percorso.sessioni.length ? ol : el('p', 'ses-note', 'In questa lezione non ci sono ancora sessioni.'),
        pulsanti: [btn(t('Torno ad allenarmi', 'Torniamo ad allenarci'), 'btn', () => dlg.close()), btn('Avanti', 'btn btn--primary', () => vai(2))]
      };
    }

    function passo2() {
      const C = LogicaLab.consegna, ci = C.ciSonoDati();
      const come = statoSalvato(stato.salvati.dati, C.impronta());
      const senzaNomi = el('p');
      senzaNomi.appendChild(el('strong', '', 'Non contengono nomi.'));
      return {
        spiega: ['Servono a chi prepara le app, per capire che cosa migliorare. Non sono un voto e non sono il resoconto.',
          'Facoltativo: ' + t('copia i dati e incollali', 'copiate i dati e incollateli') + ' nel modulo su Classroom.'],
        corpo: [el('h4', 'conc-titolo', 'Che cosa contengono i dati'), elencoDati(t), senzaNomi,
          ci ? C.riquadro({
            classe: 'btn btn--primary btn--big', coppia: coppia(),
            stato: { si: 'Dati già copiati.', vecchio: 'Dopo la copia ci sono state altre prove: per averle tutte, ' + t('copia', 'copiate') + ' di nuovo i dati.', no: '' }[come],
            copiati: () => salva('dati', C.impronta())
          }) : el('p', 'ses-note', 'Non ci sono ancora dati da copiare.')],
        pulsanti: [btn('Indietro', 'btn', () => vai(1)), btn('Avanti', ci ? 'btn btn--outline' : 'btn btn--primary', () => vai(3))]
      };
    }

    function passo3(d) {
      const f = el('div', 'field');
      const lab = el('label', '', t('Il tuo nome sul resoconto', 'I vostri nomi sul resoconto'));
      lab.htmlFor = 'att-nome';
      const inp = el('input', 'text-input');
      inp.id = 'att-nome'; inp.type = 'text'; inp.maxLength = 70; inp.autocomplete = 'off'; inp.value = stato.nome;
      f.append(lab, inp);
      const canvas = el('canvas', 'cert-preview conc-anteprima');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Anteprima del resoconto di lezione');
      inp.addEventListener('input', () => { stato.nome = inp.value; stato.scritto = true; draw(canvas, dati()); });
      const salvato = () => salva('resoconto', d.codice);
      const scarica = btn('Scarica PNG', 'btn btn--primary', () => {
        canvas.toBlob(b => LogicaLab.certificate.download(b, 'resoconto-lezione-palestra-di-logica.png'), 'image/png');
        salvato();
      });
      const lc = el('label', '', 'Codice (stesso contenuto del QR, senza nomi)');
      lc.htmlFor = 'att-codice';
      const area = el('textarea', 'text-input att-codice');
      area.id = 'att-codice'; area.readOnly = true; area.rows = 3; area.value = d.codice;
      area.addEventListener('copy', salvato);          // anche copiato a mano
      const campoCodice = el('div', 'field');
      campoCodice.append(lc, area);
      const esito = el('p', 'ses-note');
      esito.setAttribute('role', 'status');
      /* Se il browser non permette di copiare, il codice resta selezionato: basta Ctrl+C. */
      function copia() {
        const aMano = () => { area.focus(); area.select(); esito.textContent = 'Il codice è selezionato: ' + t('copialo', 'copiatelo') + ' con Ctrl+C (Cmd+C sul Mac).'; };
        if (!navigator.clipboard) { aMano(); return; }
        navigator.clipboard.writeText(area.value).then(() => { salvato(); esito.textContent = 'Codice copiato.'; }, aMano);
      }
      const pagina = el('div', 'cert-pagina');
      pagina.append(canvas, pila(f, scarica, campoCodice, btn('Copia codice', 'btn', copia), esito));
      draw(canvas, d);
      const rimando = el('div', 'conc-rimando'), testo = el('p', '', 'Se ' + t('vuoi', 'volete') + ' il resoconto di una sessione, ');
      testo.append(btn(t('torna', 'tornate') + ' al passo 1', 'conc-link', () => vai(1)), '.');
      rimando.append(LogicaLab.ui.simbolo('sessione'), testo);
      return {
        spiega: ['Riassume tutte le sessioni della lezione. Facoltativo: se ' + t('vuoi', 'volete') + ', ' + t('invia', 'inviate') + ' l\u2019immagine all\u2019insegnante su Classroom.',
          rimando,
          'Il file scaricato resta su questo computer, di solito nella cartella Download, anche a lezione conclusa.'],
        corpo: pagina,
        pulsanti: [btn('Indietro', 'btn', () => vai(2)), btn('Avanti', 'btn btn--outline', () => vai(4))]
      };
    }

    /* Un avviso per ciò che si può ancora salvare; niente avvisi su ciò che non c'è. */
    function voce(come, testi, passo) {
      const li = el('li', come === 'si' ? 'conc-ok' : ''), centro = el('div');
      const segno = el('span', 'conc-segno', come === 'si' ? '✓' : '!');
      segno.setAttribute('aria-hidden', 'true');
      centro.appendChild(el('strong', '', testi[come]));
      if (come !== 'si') centro.append(testi.poi);
      li.append(segno, centro);
      if (come !== 'si') li.appendChild(btn('Torna al passo ' + passo, 'btn', () => vai(passo)));
      return li;
    }

    function passo4(d) {
      const C = LogicaLab.consegna, ul = el('ul', 'conc-esiti'), ho = t('Hai', 'Avete'), non = t('Non hai', 'Non avete');
      if (C.daCopiare()) ul.appendChild(voce(statoSalvato(stato.salvati.dati, C.impronta()), {
        si: ho + ' copiato i dati della lezione.', no: non + ' copiato i dati della lezione.',
        vecchio: 'Dopo aver copiato i dati ' + t('hai', 'avete') + ' fatto altre prove.', poi: 'Dopo la cancellazione non si potranno più copiare.'
      }, 2));
      if (d.percorso.sessioni.some(x => x.conti.provate)) ul.appendChild(voce(statoSalvato(stato.salvati.resoconto, d.codice), {
        si: ho + ' salvato il resoconto di lezione.', no: non + ' salvato il resoconto di lezione.',
        vecchio: 'Dopo aver salvato il resoconto di lezione ' + t('hai', 'avete') + ' lavorato ancora.',
        poi: 'Dopo la cancellazione non si potrà più avere.'
      }, 3));
      return {
        spiega: 'Concludendo la lezione si cancellano da questo computer le sue sessioni, le partite a metà, i progressi e i dati delle prove' + (A().altre().length ? ', in tutte le suite' : '') + '. Non si può tornare indietro.',
        corpo: [ul.children.length ? ul : null, el('p', 'ses-note', (ul.children.length ? 'Sono facoltativi: ' + t('puoi', 'potete') + ' concludere anche senza. ' : '') +
          'I file già scaricati non si cancellano: restano sul computer.')],
        pulsanti: [btn('Indietro', 'btn', () => vai(3)), btn('Concludi e cancella', 'btn btn--primary', () => concludiECancella(id))]
      };
    }

    dlg = LogicaLab.ui.dialog('Concludi la lezione', null, { spiega: null, noBackdropClose: true });
    vai(1);
  }

  /* ---------- Il dialog [finestra] a schede ----------
     Acceso solo nelle suite con `concludiSchede: true` in suite.js: prende il posto dei quattro passi qui sopra.
     Schede come in «Come si usa», in qualsiasi ordine; il resoconto è la striscia di certificate.js. Si cancella solo da «Conferma». */
  function apriSchede(id) {
    const a = A().list().filter(x => x.id === id)[0];
    if (!a) return;
    const Ce = LogicaLab.certificate;
    const coppia = () => A().who(id).pair;
    const t = (uno, molti) => (coppia() ? molti : uno);
    const stato = { scheda: 'sessioni', sessione: 0, nome: A().who(id).name, salvati: leggiSalvati(id) };
    const salva = (che, impronta) => { stato.salvati[che] = impronta; segnaSalvato(id, che, impronta); };
    const sessioni = () => percorso(id).sessioni;
    const impronta = sum => JSON.stringify(Ce.righeDi([sum]));
    const copiate = () => sessioni().filter(x => stato.salvati['s:' + x.sum.id] === impronta(x.sum));
    const SCHEDE = [
      { id: 'sessioni', nome: 'Sessioni', segno: () => LogicaLab.ui.simbolo('sessione'), fatta: () => copiate().length > 0 },
      { id: 'lezione', nome: 'Lezione', segno: () => LogicaLab.ui.simbolo('lezione'), fatta: () => statoSalvato(stato.salvati.resoconto, codice(id)) === 'si' },
      { id: 'dati', nome: 'Dati per le app', segno: () => el('span', 'conc-tondo', '≡'), fatta: () => statoSalvato(stato.salvati.dati, LogicaLab.consegna.impronta()) === 'si' },
      { id: 'conferma', nome: 'Conferma', segno: () => el('span', 'conc-tondo', '✓'), fatta: () => false }
    ];
    let dlg;

    const lista = el('div', 'conc-schede');
    lista.setAttribute('role', 'tablist');
    lista.setAttribute('aria-orientation', 'vertical');
    lista.setAttribute('aria-label', 'Parti della chiusura');
    const pannello = el('div', 'conc-pannello');
    pannello.id = 'conc-pannello';
    pannello.setAttribute('role', 'tabpanel');

    /* Frecce, Inizio e Fine dentro un elenco di tab. */
    function frecce(elenco, scegli) {
      elenco.addEventListener('keydown', e => {
        const tab = Array.from(elenco.querySelectorAll('[role="tab"]'));
        const ora = tab.indexOf(document.activeElement);
        const passi = { ArrowDown: ora + 1, ArrowRight: ora + 1, ArrowUp: ora - 1, ArrowLeft: ora - 1, Home: 0, End: tab.length - 1 };
        if (ora < 0 || !(e.key in passi)) return;
        e.preventDefault();
        scegli((passi[e.key] + tab.length) % tab.length);
      });
    }

    SCHEDE.forEach((s, n) => {
      const b = btn('', 'conc-scheda', () => vai(s.id));
      b.id = 'conc-scheda-' + s.id;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'conc-pannello');
      const segno = s.segno();
      segno.setAttribute('aria-hidden', 'true');
      const fatta = el('span', 'conc-fatta', ' ✓');
      fatta.setAttribute('aria-hidden', 'true');
      b.append(segno, el('span', 'conc-nome', s.nome), fatta, el('span', 'conc-solo-voce'));
      lista.appendChild(b);
    });
    frecce(lista, n => { vai(SCHEDE[n].id); lista.children[n].focus(); });

    function spunte() {
      SCHEDE.forEach((s, n) => {
        const b = lista.children[n], si = s.fatta();
        b.querySelector('.conc-fatta').hidden = !si;
        b.querySelector('.conc-solo-voce').textContent = si ? ', già copiato' : '';
        b.setAttribute('aria-selected', String(s.id === stato.scheda));
        b.tabIndex = s.id === stato.scheda ? 0 : -1;
      });
    }

    function testaSinistra(etichetta, testi) {
      const quando = new Date(a.startedAt).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) + (a.classe ? ' · classe ' + a.classe : '');
      return [el('p', 'conc-quando', quando), el('h3', 'conc-etichetta', etichetta)].concat(testi.map(x => el('p', '', x)));
    }

    /* Ogni scheda restituisce { etichetta, testi, corpo, pulsanti }. */
    function vai(quale, dalPiede) {
      stato.scheda = quale;
      const p = { sessioni: schedaSessioni, lezione: schedaLezione, dati: schedaDati, conferma: schedaConferma }[quale]();
      pannello.replaceChildren(...p.corpo.filter(Boolean));
      pannello.setAttribute('aria-labelledby', 'conc-scheda-' + quale);
      dlg.imposta({ spiega: testaSinistra(p.etichetta, p.testi), pulsanti: p.pulsanti });
      dlg.querySelector('.ll-libro__corpo').scrollTop = 0;
      spunte();
      if (dalPiede) dlg.querySelector('#conc-scheda-' + quale).focus();
    }
    const avanti = (a2, nome) => btn('Avanti: ' + nome, 'btn btn--primary', () => vai(a2, true));
    const indietro = a2 => btn('Indietro', 'btn', () => vai(a2, true));
    function nota() { const n = el('p', 'ses-note'); n.setAttribute('role', 'status'); return n; }
    function copia(canvas, n, fatta) {
      Ce.copiaImmagine(canvas, ok => {
        n.textContent = ok ? 'Immagine copiata: ' + t('incollala nella tua', 'incollatela nella vostra') + ' presentazione.' : Ce.NON_COPIATA;
        if (ok) fatta();
      });
    }

    function schedaSessioni() {
      const tutte = sessioni();
      const testi = [t('Rivedi', 'Rivedete') + ' le sessioni di questa lezione, una alla volta. Se ' + t('vuoi, copia', 'volete, copiate') +
        ' il resoconto di una sessione nella ' + t('tua', 'vostra') + ' presentazione.'];
      const poi = avanti('lezione', 'Lezione');
      if (!tutte.length) return { etichetta: 'Le sessioni', testi: testi, corpo: [el('p', 'ses-note', 'In questa lezione non ci sono ancora sessioni.')], pulsanti: [poi] };
      const i = Math.min(stato.sessione, tutte.length - 1), x = tutte[i], sum = x.sum;
      const tabs = el('div', 'conc-sessioni');
      tabs.setAttribute('role', 'tablist');
      tabs.setAttribute('aria-label', 'Sessioni della lezione');
      const scegli = n => { stato.sessione = n; vai('sessioni'); dlg.querySelector('#conc-ses-tab-' + n).focus(); };
      tutte.forEach((y, n) => {
        const b = btn((y.sum.apps.length === 1 ? y.sum.apps[0].title : titolo(y.sum)) + ' · ' + S().clockText(y.sum.startedAt), 'tab', () => scegli(n));
        b.id = 'conc-ses-tab-' + n;
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(n === i));
        b.tabIndex = n === i ? 0 : -1;
        tabs.appendChild(b);
      });
      frecce(tabs, scegli);
      const canvas = Ce.anteprima('Anteprima del resoconto di sessione');
      const disegna = () => {
        const dati = { tipo: 'sessione', inizio: sum.startedAt, nome: sum.name || stato.nome, classe: a.classe, righe: Ce.righeDi([sum]), frase: Ce.frase(sum.id), pair: coppia() };
        Ce.caricaLoghi(dati.righe, disegna);
        Ce.drawStriscia(canvas, dati);
      };
      disegna();
      const n = nota();
      const salvata = () => { salva('s:' + sum.id, impronta(sum)); S().markCertDownloaded(sum.id); spunte(); };
      const premi = S().traguardi(sum.id).map(tr => btn('★ Traguardo ' + tr.fasciaNome, 'btn', () => Ce.openTraguardo({ id: sum.id, app: tr.app, fascia: tr.fascia })));
      const riga = el('div', 'conc-riga');
      riga.append(...premi);
      return {
        etichetta: 'Le ' + t('tue', 'vostre') + ' sessioni', testi: testi,
        corpo: [tabs, canvas, Ce.campoFrase(sum.id, coppia(), disegna), premi.length ? riga : null, n],
        pulsanti: [btn('Scarica PNG', 'btn', () => { Ce.scaricaImmagine(canvas, 'resoconto-sessione-' + A().suite(sum.suite).chiaveFile + '.png'); salvata(); }),
          btn('Copia immagine', 'btn', () => copia(canvas, n, salvata)), poi]
      };
    }

    function schedaLezione() {
      const p = percorso(id), cod = codice(id);
      const f = el('div', 'field');
      const lab = el('label', '', t('Il tuo nome sul resoconto', 'I vostri nomi sul resoconto'));
      lab.htmlFor = 'conc-nome';
      const inp = el('input', 'text-input');
      inp.id = 'conc-nome'; inp.type = 'text'; inp.maxLength = 70; inp.autocomplete = 'off'; inp.value = stato.nome;
      f.append(lab, inp);
      const canvas = Ce.anteprima('Anteprima del resoconto di lezione');
      const disegna = () => {
        const dati = { tipo: 'lezione', inizio: a.startedAt, sessioni: p.sessioni.length, nome: stato.nome, classe: a.classe,
          righe: Ce.righeDi(p.sessioni.map(x => x.sum)), frase: Ce.frase('L:' + id), pair: coppia() };
        Ce.caricaLoghi(dati.righe, disegna);
        Ce.drawStriscia(canvas, dati);
      };
      inp.addEventListener('input', () => { stato.nome = inp.value; disegna(); });
      disegna();
      const n = nota();
      const salvato = () => { salva('resoconto', cod); spunte(); };
      const area = el('textarea', 'text-input att-codice');
      area.setAttribute('aria-label', 'Codice del resoconto, senza nomi');
      area.readOnly = true; area.rows = 3; area.value = cod; area.hidden = true;
      area.addEventListener('copy', salvato);
      const riga = el('div', 'conc-riga');
      riga.append(btn('Scarica PNG', 'btn', () => { Ce.scaricaImmagine(canvas, 'resoconto-lezione-palestra-di-logica.png'); salvato(); }),
        btn('Copia il codice del resoconto', 'btn', () => {
          /* Se il browser non permette di copiare, il codice compare selezionato: basta Ctrl+C. */
          const aMano = () => { area.hidden = false; area.focus(); area.select(); n.textContent = 'Il codice è selezionato: ' + t('copialo', 'copiatelo') + ' con Ctrl+C (Cmd+C sul Mac).'; };
          if (!navigator.clipboard) { aMano(); return; }
          navigator.clipboard.writeText(cod).then(() => { salvato(); n.textContent = 'Codice copiato.'; }, aMano);
        }));
      return {
        etichetta: 'Il biglietto di uscita',
        testi: ['Riassume tutte le sessioni di oggi. ' + t('Copialo e incollalo nella tua', 'Copiatelo e incollatelo nella vostra') + ' presentazione.',
          'Il file scaricato resta su questo computer, di solito nella cartella Download, anche a lezione conclusa.'],
        corpo: [f, canvas, Ce.campoFrase('L:' + id, coppia(), disegna), riga, area, n],
        pulsanti: [indietro('sessioni'), btn('Copia immagine', 'btn', () => copia(canvas, n, salvato)), avanti('dati', 'Dati per le app')]
      };
    }

    function schedaDati() {
      const C = LogicaLab.consegna, ci = C.ciSonoDati();
      const come = statoSalvato(stato.salvati.dati, C.impronta());
      const senzaNomi = el('p');
      senzaNomi.appendChild(el('strong', '', 'Non contengono nomi.'));
      return {
        etichetta: 'Aiuta a migliorare le app',
        testi: ['Servono a chi prepara le app, per capire che cosa migliorare. Non sono un voto e non sono il resoconto.',
          'Facoltativo: ' + t('copia i dati e incollali', 'copiate i dati e incollateli') + ' nel modulo su Classroom.'],
        corpo: [el('h4', 'conc-titolo', 'Che cosa contengono i dati'), elencoDati(t), senzaNomi,
          ci ? C.riquadro({
            classe: 'btn btn--outline btn--big', coppia: coppia(),
            stato: { si: 'Dati già copiati.', vecchio: 'Dopo la copia ci sono state altre prove: per averle tutte, ' + t('copia', 'copiate') + ' di nuovo i dati.', no: '' }[come],
            copiati: () => { salva('dati', C.impronta()); spunte(); }
          }) : el('p', 'ses-note', 'Non ci sono ancora dati da copiare.')],
        pulsanti: [indietro('lezione'), avanti('conferma', 'Conferma')]
      };
    }

    function voce(come, testi, scheda) {
      const li = el('li', come === 'si' ? 'conc-ok' : ''), centro = el('div');
      const segno = el('span', 'conc-segno', come === 'si' ? '✓' : '!');
      segno.setAttribute('aria-hidden', 'true');
      centro.appendChild(el('strong', '', testi[come]));
      if (come !== 'si') centro.append(testi.poi);
      li.append(segno, centro);
      if (come !== 'si') li.appendChild(btn('Vai a «' + SCHEDE.filter(s => s.id === scheda)[0].nome + '»', 'btn', () => vai(scheda, true)));
      return li;
    }

    function schedaConferma() {
      const C = LogicaLab.consegna, ul = el('ul', 'conc-esiti'), ho = t('Hai', 'Avete'), non = t('Non hai', 'Non avete');
      if (sessioni().some(x => x.conti.provate)) ul.appendChild(voce(statoSalvato(stato.salvati.resoconto, codice(id)), {
        si: ho + ' copiato il resoconto di lezione.', no: non + ' copiato il resoconto di lezione.',
        vecchio: 'Dopo aver copiato il resoconto di lezione ' + t('hai', 'avete') + ' lavorato ancora.',
        poi: 'Dopo la cancellazione non si potrà più avere.'
      }, 'lezione'));
      if (C.daCopiare()) ul.appendChild(voce(statoSalvato(stato.salvati.dati, C.impronta()), {
        si: ho + ' copiato i dati della lezione.', no: non + ' copiato i dati della lezione.',
        vecchio: 'Dopo aver copiato i dati ' + t('hai', 'avete') + ' fatto altre prove.', poi: 'Dopo la cancellazione non si potranno più copiare.'
      }, 'dati'));
      return {
        etichetta: 'Prima di cancellare',
        testi: ['Si cancellano da questo computer le sessioni della lezione, le partite a metà, i progressi e i dati delle prove' +
          (A().altre().length ? ', in tutte le suite' : '') + '. Non si può tornare indietro.'],
        corpo: [ul.children.length ? ul : null, el('p', 'ses-note', (ul.children.length ? 'Sono facoltativi: ' + t('puoi', 'potete') + ' concludere anche senza. ' : '') +
          'I file già scaricati non si cancellano: restano sul computer.')],
        pulsanti: [indietro('dati'), btn('Concludi e cancella', 'btn btn--primary', () => concludiECancella(id))]
      };
    }

    dlg = LogicaLab.ui.dialog('Concludi la lezione', pannello, { spiega: [], passi: lista, noBackdropClose: true, classe: 'conc-libro' });
    dlg.querySelector('.ll-libro__titolo').before(el('p', 'conc-sopra', 'Palestra di logica'));
    vai('sessioni');
    lista.children[0].focus();
  }

  /* ---------- Conferme dopo il ricaricamento ---------- */
  function avviso(titolo, spiega, testo, chiudi) {
    const ok = btn(chiudi, 'btn btn--primary', () => d.close());
    const d = LogicaLab.ui.dialog(titolo, testo, { spiega: spiega, pulsanti: [ok], primo: ok, conferma: true });
  }

  function confermaAttivazione() {
    let attivata = false;
    try { attivata = sessionStorage.getItem('palestra.lezione.iniziata') === '1'; sessionStorage.removeItem('palestra.lezione.iniziata'); } catch (e) { /* ignora */ }
    if (!attivata || !A().current()) return;
    avviso('Sei nella lezione', 'Da adesso le sessioni su questo computer fanno parte della lezione.',
      'Tieni la chiave: serve per rientrare se il computer o il browser si chiude. Alla fine della lezione usa «Concludi lezione».', 'Ho capito');
  }

  function confermaCancellazione() {
    let fatto = false;
    try { fatto = sessionStorage.getItem(FATTO_KEY) === '1'; sessionStorage.removeItem(FATTO_KEY); } catch (e) { /* ignora */ }
    if (!fatto) return;
    avviso('Lezione conclusa', 'I dati della lezione sono stati cancellati da questo computer.',
      'I file scaricati restano: di solito sono nella cartella Download.', 'Chiudi');
  }

  if (typeof document !== 'undefined' && LogicaLab.ui) {
    confermaCancellazione();
    confermaAttivazione();
  }

  return { open, percorso, conti, righe, celle, campi, CAMPI, statoSalvato, codice, draw };
})();
