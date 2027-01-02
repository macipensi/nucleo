/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* Logica Lab – resoconto di sessione (nel codice «certificate») e Traguardi, visualizzabile ed esportabile in PNG o PDF.
   Uso:  LogicaLab.certificate.open();                // resoconto della sessione in corso
         LogicaLab.certificate.open({ id });           // ... di una sessione qualsiasi (anche conclusa)
   Legge i dati da LogicaLab.session (shared/js/session.js).
   Il resoconto premia l'impegno (sfide esaminate), non la perfezione.
   Nessuna libreria esterna: il disegno è su <canvas>, il PDF è scritto a mano. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.certificate = (function () {
  const W = 1754, H = 1240;          // A4 orizzontale a ~150 dpi

  function dateText(ts) {
    return new Date(ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* La suite di una sessione: { nome, chiaveFile }. Con la lezione comune può essere un'altra (session.js, altreSuite). */
  function suiteDi(sum) {
    const qui = (globalThis.LogicaLab || {}).suite || {}, a = LogicaLab.activity;
    if (!sum || !sum.suite || sum.suite === qui.chiave || !a || !a.altre) return qui;
    return a.altre().filter(x => x.chiave === sum.suite)[0] || qui;
  }

  /* Come si chiama l'allenamento nelle suite che non sono «di logica», per `chiave`. Conta la suite della sessione, non quella della pagina. */
  const DI_CHE_COSA = { circuiti: 'sui circuiti' };
  const allenamento = sum => 'allenamento ' + (DI_CHE_COSA[suiteDi(sum).chiave] || 'di logica');

  /* Singolare o plurale: per una coppia («Giulia e Marco») i verbi vanno al plurale. */
  const verbo = (pair, uno, molti) => (pair ? molti : uno);

  /* Le righe centrali: più specifiche se la sessione ha riguardato una sola app. */
  function bodyLines(sum, pair) {
    if (!sum || sum.total === 0) return [verbo(pair, 'ha iniziato il suo', 'hanno iniziato il loro') + ' ' + allenamento(sum)];
    const n = sum.total;
    const sfide = n === 1 ? '1 prova esaminata' : n + ' prove esaminate';
    const out = [];
    if (sum.single) {
      const levels = Object.keys(sum.single.levels);
      out.push(verbo(pair, 'ha lavorato', 'hanno lavorato') + ' su «' + sum.single.title + '»');
      out.push('con ' + sfide + (levels.length === 1 ? ', grado di difficoltà ' + levels[0]
        : ' (' + levels.map(k => k + ' ' + sum.single.levels[k]).join(', ') + ')'));
    } else {
      out.push(verbo(pair, 'ha svolto', 'hanno svolto') + ' un ' + allenamento(sum) + ' con ' + sum.apps.length + ' app diverse');
      sum.apps.slice(0, 3).forEach((a, i) => {
        if (i === 2 && sum.apps.length > 3) out.push('e altre ' + (sum.apps.length - 2) + ' app');
        else out.push('«' + a.title + '»: ' + a.tried + (a.tried === 1 ? ' prova' : ' prove'));
      });
    }
    if (sum.activeMs >= 5 * 60000) {
      out.push('per ' + LogicaLab.session.approxText(sum.activeMs));   // tempo approssimato, in parole
    }
    return out;
  }

  /* Disegna una riga centrata, riducendo il corpo del testo se è troppo larga. */
  function centered(ctx, text, y, size, weight, color, maxWidth) {
    let s = size;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    do {
      ctx.font = weight + ' ' + s + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
      s -= 2;
    } while (ctx.measureText(text).width > maxWidth && s > 16);
    ctx.fillText(text, W / 2, y);
  }

  function draw(canvas, data) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // cornice e simbolo nel colore del resoconto di sessione (ui.js)
    const C = '#0b7285';
    ctx.strokeStyle = C; ctx.lineWidth = 14;
    ctx.strokeRect(50, 50, W - 100, H - 100);
    ctx.strokeStyle = '#a9dbe3'; ctx.lineWidth = 4;
    ctx.strokeRect(80, 80, W - 160, H - 160);
    const ui = LogicaLab.ui || {};
    if (ui.disegnaSimbolo) ui.disegnaSimbolo(ctx, 'sessione', W / 2 - 75, 120, 150);

    centered(ctx, '◆  ' + suiteDi(data.summary).nome.toUpperCase() + '  ◆', 335, 42, '700', '#3b5bdb', 1200);
    centered(ctx, 'Resoconto di sessione', 440, 96, '700', C, 1400);
    centered(ctx, 'con questo resoconto si ricorda che', 525, 42, '400', '#5a6275', 1200);

    const name = (data.name || '').trim() || '………………………………';
    centered(ctx, name, 660, 104, '700', '#1f2430', 1300);
    ctx.strokeStyle = '#d9dde8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(400, 700); ctx.lineTo(W - 400, 700); ctx.stroke();

    const sum = data.summary;
    const title = sum && sum.title ? sum.title.trim() : '';
    if (title) centered(ctx, '«' + title + '»', 760, 38, '400', '#5a6275', 1200);
    bodyLines(sum, data.pair !== undefined ? data.pair : !!(sum && sum.pair)).forEach((line, i) => centered(ctx, line, 835 + i * 60, 44, '400', '#1f2430', 1350));

    centered(ctx, (sum ? 'Sessione del ' + dateText(sum.startedAt) : dateText(Date.now())), 1130, 36, '400', '#5a6275', 900);
  }

  /* Il foglio del Traguardo: stessa misura del resoconto, ma dorato. data = { name, pair, traguardo }. */
  function drawTraguardo(canvas, data) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const t = data.traguardo || {};
    const maestro = t.fascia === 'maestro';
    const C = maestro
      ? { sfondo: '#faf7ff', cornice: '#5b2fa0', filetto: '#d9c3ff', marchio: '#5b2fa0', stelle: '#b26a00', nome: '#5b2fa0', riga: '#d9c3ff' }
      : { sfondo: '#fffdf5', cornice: '#b26a00', filetto: '#f2d27a', marchio: '#8a5200', stelle: '#b26a00', nome: '#8a5200', riga: '#ead9a8' };
    ctx.fillStyle = C.sfondo;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C.cornice; ctx.lineWidth = maestro ? 22 : 14;
    ctx.strokeRect(50, 50, W - 100, H - 100);
    ctx.strokeStyle = C.filetto; ctx.lineWidth = 4;
    ctx.strokeRect(80, 80, W - 160, H - 160);
    if (maestro) { ctx.strokeStyle = C.stelle; ctx.lineWidth = 3; ctx.strokeRect(104, 104, W - 208, H - 208); }

    centered(ctx, '◆  ' + suiteDi(data.summary).nome.toUpperCase() + '  ◆', 250, 46, '700', C.marchio, 1200);
    centered(ctx, 'Traguardo ' + (t.fasciaNome || ''), 390, 120, '700', '#1f2430', 1400);
    centered(ctx, maestro ? '★  ★  ★  ★  ★' : '★  ★  ★', 490, 56, '400', C.stelle, 800);

    const name = (data.name || '').trim() || '………………………………';
    centered(ctx, name, 640, 110, '700', C.nome, 1300);
    ctx.strokeStyle = C.riga; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(400, 680); ctx.lineTo(W - 400, 680); ctx.stroke();

    centered(ctx, verbo(data.pair, 'ha raggiunto', 'hanno raggiunto') + ' il Traguardo ' + (t.fasciaNome || ''), 780, 50, '400', '#1f2430', 1350);
    centered(ctx, 'in «' + (t.appTitle || '') + '»', 850, 50, '400', '#1f2430', 1350);
    centered(ctx, 'risolvendo con sicurezza e senza aiuti la maggior parte delle ultime prove', 940, 38, '400', '#5a6275', 1350);
    centered(ctx, dateText(t.at || Date.now()), 1140, 36, '400', '#5a6275', 900);
  }

  /* ---------- PDF minimale: una pagina A4 orizzontale con l'immagine JPEG ---------- */
  function canvasToPdfBlob(canvas) {
    const b64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
    const bin = atob(b64);
    const jpeg = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) jpeg[i] = bin.charCodeAt(i);

    const pw = 841.89, ph = 595.28;          // punti PDF (A4 orizzontale)
    const enc = new TextEncoder();
    const parts = [];
    const offsets = [];
    let len = 0;
    function push(x) {
      const u = typeof x === 'string' ? enc.encode(x) : x;
      parts.push(u); len += u.length;
    }

    push('%PDF-1.4\n');
    offsets[1] = len; push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offsets[2] = len; push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    offsets[3] = len; push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] ' +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
    offsets[4] = len;
    push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
    push(jpeg);
    push('\nendstream\nendobj\n');
    const content = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
    offsets[5] = len;
    push('5 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');

    const xref = len;
    let table = 'xref\n0 6\n0000000000 65535 f \n';
    for (let i = 1; i <= 5; i++) table += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    push(table);
    push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');

    return new Blob(parts, { type: 'application/pdf' });
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- La striscia: il «biglietto di uscita» ----------
     Accesa solo nelle suite con `concludiSchede: true` in suite.js: prende il posto del resoconto di sessione qui sotto e dell'immagine
     del resoconto di lezione (activity-report.js). Stessa struttura per i due, larga 1200 px (600 al doppio), da incollare in una slide.
     dati = { tipo: 'sessione' | 'lezione', inizio, sessioni, nome, classe, righe (righeDi), frase: { tipo: 'capito' | 'dubbio', testo }, pair } */
  const FRASI_KEY = 'palestra.lezione.frasi';      // sessionStorage: le frasi scritte, solo per le immagini; si cancellano con la lezione
  const FRASI = { capito: ['Una cosa che ho capito', 'Una cosa che abbiamo capito'], dubbio: ['Un dubbio che mi resta', 'Un dubbio che ci resta'] };
  const nuove = () => !!((globalThis.LogicaLab || {}).suite || {}).concludiSchede;

  /* L'esito di una prova, per il suo quadretto. Dove l'app non conta gli errori valgono solo gli aiuti. */
  const esito = p => (!p.solved ? 'no' : p.helped || p.errors > 0 ? 'dopo' : 'primo');

  /* Una riga per app e grado, nell'ordine in cui si sono incontrate. `sommari` = session.summary() delle sessioni. */
  function righeDi(sommari) {
    const out = [], viste = {};
    sommari.forEach(function (sum) {
      const a = LogicaLab.activity, app = (a && sum.suite ? a.suite(sum.suite).app : {}) || {};
      sum.path.forEach(function (p) {
        const k = sum.suite + '|' + p.app + '|' + p.level;
        if (!viste[k]) {
          const x = app[p.app] || {};
          out.push(viste[k] = { nome: p.appTitle || x.nome || p.app, grado: p.level || '', icon: x.icon || '', logo: x.logo || '', prove: [] });
        }
        viste[k].prove.push(esito(p));
      });
    });
    return out;
  }
  function totali(righe) {
    const tutte = [].concat(...righe.map(r => r.prove));
    return { provate: tutte.length, risolte: tutte.filter(x => x !== 'no').length, primo: tutte.filter(x => x === 'primo').length };
  }

  function frasi() { try { return JSON.parse(sessionStorage.getItem(FRASI_KEY)) || {}; } catch (e) { return {}; } }
  function frase(chiave, nuova) {
    const tutte = frasi();
    if (!nuova) return tutte[chiave] || { tipo: 'capito', testo: '' };
    tutte[chiave] = nuova;
    try { sessionStorage.setItem(FRASI_KEY, JSON.stringify(tutte)); } catch (e) { /* ignora */ }
    return nuova;
  }

  /* I loghi si caricano una volta; chi disegna prima ridisegna quando arrivano. Se uno non si carica, resta il carattere `icon`. */
  const immagini = {};
  function caricaLoghi(righe, poi) {
    righe.forEach(function (r) {
      if (!r.logo || typeof Image === 'undefined') return;
      let x = immagini[r.logo];
      if (!x) {
        x = immagini[r.logo] = { img: new Image(), attesa: [] };
        const fine = () => { const a = x.attesa; x.attesa = null; if (a) a.forEach(f => f()); };
        x.img.crossOrigin = 'anonymous';       // senza, un logo letto da un file impedirebbe di copiare l'immagine
        x.img.onload = () => { x.pronta = true; fine(); };
        x.img.onerror = fine;
        x.img.src = r.logo;
      }
      if (x.attesa && x.attesa.indexOf(poi) < 0) x.attesa.push(poi);
    });
  }

  function drawStriscia(canvas, dati) {
    const W = 1200, X = 40, FINE = W - 40, PER_RIGA = 13, Q = 34, QX = 584;
    const tipo = dati.tipo, C = LogicaLab.ui.RESOCONTI[tipo].colore;
    const CHIARO = tipo === 'lezione' ? '#f3eefa' : '#e8f6f8', FILETTO = LogicaLab.ui.RESOCONTI[tipo].filetto;
    const GRIGIO = '#5a6275', NERO = '#1f2430';
    const ctx = canvas.getContext('2d');
    const font = (size, weight) => { ctx.font = weight + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; };
    /* Riduce il corpo finché il testo sta in `max`; restituisce la larghezza. */
    function scrivi(testo, x, y, size, weight, color, max) {
      let s = size;
      do { font(s, weight); s -= 2; } while (max && ctx.measureText(testo).width > max && s > 16);
      ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(testo, x, y, max || undefined);
      return max ? Math.min(max, ctx.measureText(testo).width) : ctx.measureText(testo).width;
    }
    function aCapo(testo, max) {
      const righe = [''];
      testo.split(/\s+/).forEach(function (p) {
        const prova = (righe[righe.length - 1] + ' ' + p).trim();
        if (ctx.measureText(prova).width <= max || !righe[righe.length - 1]) righe[righe.length - 1] = prova;
        else righe.push(p);
      });
      return righe;
    }

    const etichetta = dati.frase && FRASI[dati.frase.tipo] ? FRASI[dati.frase.tipo][dati.pair ? 1 : 0] : '';
    const testoFrase = etichetta && (dati.frase.testo || '').trim();
    let righeFrase = [], xFrase = 0;
    if (testoFrase) {
      font(24, '400'); xFrase = X + 20 + ctx.measureText(etichetta).width + 18;
      font(30, '400'); righeFrase = aCapo(testoFrase, FINE - xFrase - 20);
    }
    const alte = dati.righe.map(r => Math.max(1, Math.ceil(r.prove.length / PER_RIGA)));
    const posti = Math.max(3, alte.reduce((a, b) => a + b, 0));       // la stessa altezza fino a tre righe
    const altoFrase = testoFrase ? 62 + (righeFrase.length - 1) * 36 + 14 : 0;
    const H = 137 + posti * 52 + 14 + altoFrase + 46;
    canvas.width = W; canvas.height = H;

    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C; ctx.lineWidth = 8; ctx.strokeRect(4, 4, W - 8, H - 8);
    LogicaLab.ui.disegnaSimbolo(ctx, tipo, X, 22, 34);
    const testata = tipo === 'lezione'
      ? 'PALESTRA DI LOGICA · RESOCONTO DI LEZIONE · ' + dati.sessioni + (dati.sessioni === 1 ? ' SESSIONE' : ' SESSIONI')
      : 'RESOCONTO DI SESSIONE · ORE ' + LogicaLab.session.clockText(dati.inizio);
    scrivi(testata, X + 48, 48, 26, '700', C, FINE - X - 48);

    /* data, nome e totali */
    const t = totali(dati.righe);
    const pezzi = [[String(t.risolte), 44, '700', C], [' su ' + t.provate + ' risolte · ', 30, '400', NERO], [String(t.primo), 44, '700', C], [' al primo colpo', 30, '400', NERO]];
    const largo = pezzi.reduce((n, p) => { font(p[1], p[2]); return n + ctx.measureText(p[0]).width; }, 0);
    let x = FINE - largo;
    pezzi.forEach(p => { x += scrivi(p[0], x, 104, p[1], p[2], p[3]); });
    const xNome = X + scrivi(dateText(dati.inizio), X, 104, 44, '700', C) + 24;
    const chi = [(dati.nome || '').trim(), dati.classe || ''].filter(Boolean).join(' · ');
    if (chi) scrivi(chi, xNome, 104, 30, '400', GRIGIO, FINE - largo - 24 - xNome);
    ctx.fillStyle = FILETTO; ctx.fillRect(X, 128, FINE - X, 2);

    function quadretto(come, qx, qy, lato) {
      ctx.fillStyle = C; ctx.strokeStyle = C; ctx.lineWidth = lato / 10;
      if (come === 'primo') { ctx.fillRect(qx, qy, lato, lato); return; }
      if (come === 'dopo') { ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx + lato, qy); ctx.lineTo(qx, qy + lato); ctx.closePath(); ctx.fill(); }
      ctx.strokeRect(qx + lato / 20, qy + lato / 20, lato - lato / 10, lato - lato / 10);
    }

    let y = 137;
    dati.righe.forEach(function (r, i) {
      const logo = r.logo && immagini[r.logo];
      if (logo && logo.pronta) ctx.drawImage(logo.img, X, y + 4, 46, 46);
      else if (r.icon) scrivi(r.icon, X + 2, y + 40, 38, '400', NERO, 46);
      scrivi(r.nome, 112, y + 38, 30, '700', NERO, 310);
      scrivi(r.grado, 434, y + 38, 26, '400', GRIGIO, 140);
      r.prove.forEach((p, n) => quadretto(p, QX + (n % PER_RIGA) * (Q + 8), y + 10 + Math.floor(n / PER_RIGA) * 52, Q));
      y += alte[i] * 52;
    });
    if (!dati.righe.length) scrivi('Nessuna prova conclusa', X, y + 38, 28, '400', GRIGIO);

    y = 137 + posti * 52 + 14;
    if (testoFrase) {
      ctx.fillStyle = CHIARO; ctx.fillRect(X, y, FINE - X, altoFrase - 14);
      scrivi(etichetta, X + 20, y + 40, 24, '400', GRIGIO);
      righeFrase.forEach((riga, i) => scrivi(riga, xFrase, y + 40 + i * 36, 30, '400', NERO, FINE - xFrase - 20));
      y += altoFrase;
    }
    let lx = X;
    [['primo', 'al primo colpo'], ['dopo', 'dopo errori o aiuti'], ['no', 'non risolta']].forEach(function (v) {
      quadretto(v[0], lx, y + 6, 20);
      lx += 30 + scrivi(v[1], lx + 30, y + 24, 22, '400', GRIGIO) + 30;
    });
  }

  /* La frase facoltativa: quale delle due, poi il testo. cambia() si chiama a ogni modifica. */
  function campoFrase(chiave, pair, cambia) {
    const box = document.createElement('fieldset');
    box.className = 'conc-frase';
    const legend = document.createElement('legend');
    legend.textContent = 'Una frase sul resoconto (facoltativa)';
    box.appendChild(legend);
    const ora = frase(chiave);
    const input = document.createElement('input');
    input.type = 'text'; input.className = 'text-input'; input.maxLength = 110; input.autocomplete = 'off'; input.value = ora.testo;
    let tipo = ora.tipo;
    const salva = () => { frase(chiave, { tipo: tipo, testo: input.value }); input.setAttribute('aria-label', FRASI[tipo][pair ? 1 : 0]); cambia(); };
    Object.keys(FRASI).forEach(function (k) {
      const lab = document.createElement('label'), r = document.createElement('input');
      r.type = 'radio'; r.name = 'conc-frase-' + chiave; r.value = k; r.checked = k === tipo;
      r.addEventListener('change', () => { tipo = k; salva(); });
      lab.append(r, ' ' + FRASI[k][pair ? 1 : 0]);
      box.appendChild(lab);
    });
    input.setAttribute('aria-label', FRASI[tipo][pair ? 1 : 0]);
    input.addEventListener('input', salva);
    box.appendChild(input);
    return box;
  }

  function anteprima(etichetta) {
    const canvas = document.createElement('canvas');
    canvas.className = 'cert-preview conc-striscia';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', etichetta);
    return canvas;
  }
  function scaricaImmagine(canvas, file) { canvas.toBlob(b => download(b, file), 'image/png'); }

  /* «Copia immagine». La promessa passata a ClipboardItem serve a Safari. fatto(true | false). */
  function copiaImmagine(canvas, fatto) {
    try {
      const blob = new Promise((si, no) => canvas.toBlob(b => (b ? si(b) : no(new Error('immagine'))), 'image/png'));
      navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(() => fatto(true), () => fatto(false));
    } catch (e) { fatto(false); }
  }
  const NON_COPIATA = 'Questo browser non permette di copiare l\u2019immagine: usa «Scarica PNG».';

  /* Il resoconto di sessione come striscia, nel suo dialog [finestra]. */
  function openStriscia(id) {
    const S = LogicaLab.session;
    const s0 = S.summary(id);
    if (!s0) return;
    const a = LogicaLab.activity && s0.activity ? LogicaLab.activity.list().filter(x => x.id === s0.activity)[0] : null;
    const canvas = anteprima('Anteprima del resoconto di sessione');
    const nota = document.createElement('p');
    nota.className = 'ses-note';
    nota.setAttribute('role', 'status');
    function redraw() {
      const s = S.summary(id);
      const dati = { tipo: 'sessione', inizio: s.startedAt, nome: s.name, classe: a && a.classe, righe: righeDi([s]), frase: frase(id), pair: !!(s.pair || s.plural) };
      caricaLoghi(dati.righe, redraw);
      drawStriscia(canvas, dati);
    }
    const who = nomiBlocco('cert', 'Nome da scrivere sul resoconto', s0.who, w => { S.setWho(w, id); redraw(); });
    const wrap = document.createElement('div');
    wrap.className = 'conc-pannello';
    wrap.append(canvas, campoFrase(id, !!(s0.pair || s0.plural), redraw), who.el, nota);
    const bottone = (cls, testo, fai) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = cls; b.textContent = testo;
      b.addEventListener('click', fai);
      return b;
    };
    const scarica = bottone('btn', 'Scarica PNG', () => { scaricaImmagine(canvas, 'resoconto-sessione-' + suiteDi(s0).chiaveFile + '.png'); S.markCertDownloaded(id); });
    const copia = bottone('btn btn--primary', 'Copia immagine', () => copiaImmagine(canvas, ok => {
      nota.textContent = ok ? 'Immagine copiata: incollala nella tua presentazione.' : NON_COPIATA;
      if (ok) S.markCertDownloaded(id);
    }));
    LogicaLab.ui.libro('Resoconto di sessione', wrap, {
      spiega: [LogicaLab.ui.simbolo('sessione', true), 'Riassume solo questa sessione.', 'Copialo e incollalo nella tua presentazione.'],
      pulsanti: [scarica, copia], noBackdropClose: true
    });
    redraw();
  }

  /* ---------- Finestra con anteprima ed esportazione ----------
     data = { id? }: id = la sessione (default: quella di questa scheda).
     Il resoconto è staccato dalla conclusione: si apre e si scarica quando si vuole; per concludere c'è sessionUI.concludeDialog().
     Concludere non cancella: la sessione resta 4 ore. */
  /* Nome o nomi da scrivere: il blocco «Chi si allena» della suite (uno studente o una coppia);
     se la suite non lo ha, un solo campo. onChange(w) con w = { pair, names: [primo, secondo] }. */
  function nomiBlocco(idp, legend, value, onChange) {
    const ui = LogicaLab.sessionUI;
    if (ui && ui.whoBlock) return ui.whoBlock({ idp: idp, legend: legend, value: value, onChange: onChange });
    const field = document.createElement('div');
    field.className = 'field';
    const label = document.createElement('label');
    label.htmlFor = idp + '-name';
    label.textContent = legend;
    const input = document.createElement('input');
    input.type = 'text'; input.id = idp + '-name'; input.className = 'text-input';
    input.maxLength = 40; input.value = (value && value.names && value.names[0]) || '';
    input.addEventListener('input', () => onChange({ pair: false, names: [input.value, ''] }));
    field.append(label, input);
    return { el: field };
  }

  function open(data) {
    const opts = data || {};
    const S = LogicaLab.session;
    const cur = S.summary();
    const id = opts.id || (cur ? cur.id : null);
    if (nuove() && id) { openStriscia(id); return; }
    const sum = () => (id ? S.summary(id) : S.summary());
    const quem = () => (id ? S.summary(id) : S.getWho()) || {};
    const info = { name: quem().name || '', pair: !!(quem().pair || quem().plural), summary: sum() };

    const wrap = document.createElement('div');
    wrap.className = 'cert-pagina';

    const who = nomiBlocco('cert', 'Nome da scrivere sul resoconto', id ? S.summary(id).who : S.getWho(), w => {
      S.setWho(w, id || undefined);
      const q = quem(); info.name = q.name || ''; info.pair = !!(q.pair || q.plural); info.summary = sum();
      redraw();
    });

    const canvas = document.createElement('canvas');
    canvas.className = 'cert-preview';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Anteprima del resoconto di sessione');

    const bPng = document.createElement('button');
    bPng.type = 'button'; bPng.className = 'btn btn--primary'; bPng.textContent = 'Scarica PNG';
    const bPdf = document.createElement('button');
    bPdf.type = 'button'; bPdf.className = 'btn btn--primary'; bPdf.textContent = 'Scarica PDF';

    wrap.append(canvas, who.el);

    const s0 = sum();
    const nota = s0 && s0.status === 'conclusa'
      ? 'Sessione conclusa: il resoconto resta disponibile ' + (s0.activity ? 'finché la lezione non è conclusa.' : 'fino alle ' + S.clockText(s0.expiresAt) + '.')
      : null;

    function redraw() { info.summary = sum(); draw(canvas, info); }
    function scaricato() { if (id) S.markCertDownloaded(id); }
    bPng.addEventListener('click', () => { canvas.toBlob(b => download(b, 'resoconto-sessione-' + suiteDi(s0).chiaveFile + '.png'), 'image/png'); scaricato(); });
    bPdf.addEventListener('click', () => { download(canvasToPdfBlob(canvas), 'resoconto-sessione-' + suiteDi(s0).chiaveFile + '.pdf'); scaricato(); });

    const quale = s0 ? [LogicaLab.sessionText.titleLabel(s0), 'ore ' + S.clockText(s0.startedAt)].filter(Boolean).join(', ') + '.' : null;
    LogicaLab.ui.libro('Resoconto di sessione', wrap, {
      spiega: [LogicaLab.ui.simbolo ? LogicaLab.ui.simbolo('sessione', true) : null, quale ? quale.charAt(0).toUpperCase() + quale.slice(1) : null, 'Riassume solo questa sessione.', nota],
      pulsanti: [bPng, bPdf], noBackdropClose: true
    });
    redraw();
  }

  /* Finestra con anteprima ed esportazione del Traguardo. opts = { id?, app, fascia } */
  function openTraguardo(opts) {
    const S = LogicaLab.session;
    const sid = opts.id || ((S.summary() || {}).id);
    const t = S.traguardi(sid).filter(x => x.app === opts.app && x.fascia === opts.fascia)[0];
    if (!t) return;
    const sum = sid ? S.summary(sid) : null;
    const quem = () => (sid ? S.summary(sid) : S.getWho()) || {};
    const info = { name: quem().name || '', pair: !!(quem().pair || quem().plural), traguardo: t, summary: sum };

    const wrap = document.createElement('div');
    wrap.className = 'cert-pagina';
    const who = nomiBlocco('trag', 'Nome da scrivere sul Traguardo', sum ? sum.who : S.getWho(), w => {
      S.setWho(w, sid || undefined);
      const q = quem(); info.name = q.name || ''; info.pair = !!(q.pair || q.plural);
      dlg.imposta({ spiega: spiega() });
      redraw();
    });
    const canvas = document.createElement('canvas');
    canvas.className = 'cert-preview';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Anteprima del Traguardo');
    const bPng = document.createElement('button');
    bPng.type = 'button'; bPng.className = 'btn btn--primary'; bPng.textContent = 'Scarica PNG';
    const bPdf = document.createElement('button');
    bPdf.type = 'button'; bPdf.className = 'btn btn--primary'; bPdf.textContent = 'Scarica PDF';
    wrap.append(canvas, who.el);

    function redraw() { drawTraguardo(canvas, info); }
    const so = LogicaLab.levels.SOGLIE;
    const spiega = () => { const tx = LogicaLab.sessionText.t(info.pair); return [tx.traguardo(so.perSalire, so.finestra), tx.traguardoNome]; };
    const base = 'traguardo-' + t.fascia + '-' + t.app;
    bPng.addEventListener('click', () => canvas.toBlob(b => download(b, base + '.png'), 'image/png'));
    bPdf.addEventListener('click', () => download(canvasToPdfBlob(canvas), base + '.pdf'));
    const dlg = LogicaLab.ui.libro('Il tuo Traguardo', wrap, { spiega: spiega(), pulsanti: [bPng, bPdf] });
    redraw();
  }

  return { open, openTraguardo, draw, drawTraguardo, canvasToPdfBlob, download,
    nuove, esito, righeDi, totali, frase, campoFrase, caricaLoghi, drawStriscia, anteprima, scaricaImmagine, copiaImmagine, NON_COPIATA };
})();
