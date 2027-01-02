/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* LogicaLab – impostazioni.
   - Pannello GLOBALE: vale per tutte le app (colori, carattere, testo, animazioni, tempo).
   - Questo file va caricato nel <head> (prima del disegno della pagina): così il tema scelto
     è già applicato al primo disegno e non c'è il lampo bianco.
   - Pannello LOCALE: ogni app registra le proprie impostazioni con registerLocal().
   Tutto è salvato in localStorage, solo su questo dispositivo. */
window.LogicaLab = window.LogicaLab || {};

/* Modalità dimostrazione (per la LIM): solo con ?demo nell'indirizzo, e poi per quella scheda del browser fino a «Esci»
   o alla chiusura. Non scrive e non cancella nulla di salvato: dal primo istante ogni scrittura, di qualsiasi file di
   qualsiasi suite, va in una copia provvisoria (sessionStorage, chiavi «demo.l.» e «demo.s.»). Si leggono dal vero solo
   impostazioni, tema e scelte di visualizzazione; sessioni, lezione, nomi, dati delle prove, partite e progressi no.
   Sta qui, nel <head>, perché deve arrivare prima di chi salva. Senza ?demo non cambia niente. */
(function () {
  const ACCESA = 'demo.modo';
  let vera, chiesta, accesa, src = '';
  try {
    vera = window.sessionStorage;
    chiesta = /[?&]demo(=|&|$)/.test(window.location.search);
    accesa = vera.getItem(ACCESA) === '1';
    src = document.currentScript.src;
  } catch (e) { return; }
  /* Una pagina rimasta in memoria (tasto «Indietro») non deve restare in una modalità diversa da quella della scheda. */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && (vera.getItem(ACCESA) === '1') !== !!LogicaLab.demo) window.location.reload();
  });
  if (!chiesta && !accesa) return;

  const proto = window.Storage.prototype;
  const leggi = proto.getItem, scrivi = proto.setItem, togli = proto.removeItem;
  const LEGGIBILI = /\.(settings|rules|gradeinfo|home\.ordine)\.v1$|\.ui\.senso$/;
  const TEMA = /\.tema\.v1$/;
  const TEMA_MS = 4 * 60 * 60 * 1000;
  let chiusa = false;                                 // dopo «Esci» non si scrive più nulla

  function provvisorie() {
    const tutte = [];
    for (let i = 0; i < vera.length; i++) { const k = vera.key(i); if (/^demo\.[ls]\./.test(k)) tutte.push(k); }
    return tutte;
  }
  function svuota(prefisso) { provvisorie().filter(k => k.indexOf(prefisso) === 0).forEach(k => togli.call(vera, k)); }
  const prefisso = archivio => (archivio === vera ? 'demo.s.' : 'demo.l.');
  const mia = k => k === ACCESA || k === 'nomi.modo';   // queste restano al loro posto
  const json = t => { try { return JSON.parse(t); } catch (e) { return null; } };

  /* Il tema che si vede fuori dalla dimostrazione, copiato la prima volta che serve: poi vale come uno scelto lì. */
  function temaVero(archivio, k) {
    const suite = (globalThis.LogicaLab || {}).suite || {};
    const lezione = suite.lezioneComune ? 'palestra.lezione.v1' : k.replace(TEMA, '.activity.v1');
    const t = json(leggi.call(archivio, k));
    const a = (json(leggi.call(archivio, lezione)) || {}).current || null;
    if (!t || (t.activity || null) !== a || !(a || Date.now() - t.at <= TEMA_MS)) return null;
    const qui = json((leggi.call(vera, 'demo.l.' + lezione) || '').slice(1));      // la lezione della dimostrazione, se c'è
    return JSON.stringify({ id: t.id, at: Date.now(), activity: (qui && qui.current) || null });
  }

  /* Nella copia provvisoria «=valore» è un valore scritto, «-» un valore tolto. */
  proto.getItem = function (k) {
    k = String(k);
    if (this === vera && mia(k)) return leggi.call(this, k);
    const v = leggi.call(vera, prefisso(this) + k);
    if (v !== null) return v === '-' ? null : v.slice(1);
    if (this === vera) return null;
    if (TEMA.test(k)) {
      const t = temaVero(this, k);
      if (!chiusa) scrivi.call(vera, 'demo.l.' + k, t === null ? '-' : '=' + t);
      return t;
    }
    return LEGGIBILI.test(k) ? leggi.call(this, k) : null;
  };
  proto.setItem = function (k, v) {
    k = String(k);
    if (this === vera && mia(k)) scrivi.call(this, k, v);
    else if (!chiusa) scrivi.call(vera, prefisso(this) + k, '=' + v);
  };
  proto.removeItem = function (k) {
    k = String(k);
    if (this === vera && mia(k)) togli.call(this, k);
    else if (!chiusa) scrivi.call(vera, prefisso(this) + k, '-');
  };
  proto.clear = function () { if (!chiusa) svuota(prefisso(this)); };

  if (!accesa) { svuota('demo.'); scrivi.call(vera, ACCESA, '1'); }
  LogicaLab.demo = {
    esci: function () {
      chiusa = true;
      svuota('demo.');
      togli.call(vera, ACCESA);
      const url = new window.URL(window.location.href);
      if (url.searchParams.has('demo')) { url.searchParams.delete('demo'); window.location.replace(url.href); }
      else window.location.reload();
    }
  };
  document.documentElement.dataset.demo = 'true';
  const s = document.createElement('script');
  s.src = src.replace(/settings\.js/, 'demo.js');
  document.head.appendChild(s);
})();

/* Modalità «nomi» (nomi.js): solo con ?nomi nell'indirizzo, e poi per quella scheda del browser fino a «Esci».
   Senza, qui non succede nulla. Gli ascoltatori stanno qui, nel <head>, per arrivare prima di quelli della pagina. */
(function () {
  let attiva = false, src = '';
  try {
    attiva = /[?&]nomi(=|&|$)/.test(window.location.search) || window.sessionStorage.getItem('nomi.modo') !== null;
    src = document.currentScript.src;
  } catch (e) { /* niente */ }
  if (!attiva || !src) return;
  const passa = function (e) { if (LogicaLab.nomi) LogicaLab.nomi.evento(e); };
  ['pointerdown', 'pointerup', 'pointercancel', 'pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'dblclick',
    'auxclick', 'contextmenu', 'dragstart', 'keydown', 'keyup', 'focusin'].forEach(function (t) {
    window.addEventListener(t, passa, { capture: true, passive: false });
  });
  const s = document.createElement('script');
  s.src = src.replace(/settings\.js/, 'nomi.js');
  document.head.appendChild(s);
})();

LogicaLab.settings = (function () {
  const KEY = (((globalThis.LogicaLab || {}).suite || {}).chiave || 'logicalab') + '.settings.v1';

  /* Impostazioni globali: id, etichetta, tipo e valore iniziale.
     section = titoletto sopra il gruppo di campi;  when() = il campo compare solo se serve.
     I temi, le tavolozze e i caratteri veri sono in shared/css/themes.css. */
  const supportaColorMix = function () {
    return !!(window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in srgb, red 50%, blue)'));
  };
  const GLOBAL_FIELDS = [
    { id: 'contrasto', section: 'Aspetto', label: 'Alto contrasto (nero e giallo)', type: 'checkbox', default: false,
      help: 'Aiuta chi vede poco. Finché è acceso prevale sul tema scelto in «Personalizza».' },
    { id: 'stati', label: 'Colori di «giusto» e «da controllare»', type: 'select', default: 'standard', when: supportaColorMix,
      options: [['standard', 'Standard (verde e rosa)'], ['daltonici', 'Per il daltonismo (blu e viola)']],
      help: 'Accanto al colore c\u2019è sempre anche un segno (✓, 🚩) o una parola: il colore da solo non basta mai.' },
    { id: 'cornice', label: 'Cornice colorata durante la sessione', type: 'checkbox', default: true,
      help: 'Una sottile cornice attorno alla pagina ricorda che sei dentro una sessione. Il colore si sceglie nella sessione.' },
    { id: 'font', section: 'Lettura', label: 'Carattere', type: 'select', default: 'sistema',
      options: [['sistema', 'Standard'], ['atkinson', 'Molto leggibile (Atkinson Hyperlegible)'], ['dislessia', 'Per la dislessia (OpenDyslexic)']],
      help: 'Prova quello che ti fa leggere meglio: non c\u2019è una scelta giusta per tutti.' },
    { id: 'fontScale', label: 'Dimensione del testo', type: 'select', default: '1',
      options: [['1', 'Normale'], ['1.15', 'Grande'], ['1.3', 'Molto grande'], ['1.5', 'Enorme']] },
    { id: 'spazi', label: 'Spazio tra righe e lettere', type: 'select', default: 'normale',
      options: [['normale', 'Normale'], ['ampia', 'Più ampio']] },
    { id: 'reduceMotion', section: 'Movimento e tempo', label: 'Riduci le animazioni', type: 'checkbox', default: false,
      help: 'Ferma i movimenti e i lampeggi. Si attiva da solo se il dispositivo lo chiede.' },
    { id: 'showTimer', label: 'Mostra il tempo', type: 'checkbox', default: false,
      help: 'Il tempo è solo per te: si confronta con il tuo record, mai con quello degli altri.' },
    { id: 'suoniSessione', section: 'Suoni', label: 'Suoni leggeri della sessione', type: 'checkbox', default: false,
      help: 'Un breve suono dolce quando inizi, metti in pausa, riprendi o concludi una sessione. Mai per gli errori. Quando lo accendi ne senti uno.' }
    // Il nome non è più qui: appartiene alla sessione (vedi session.js).
  ];

  const localDefs = {};   // appId -> elenco dei campi locali

  function readAll() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function writeAll(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignora */ }
  }

  function defaultOf(fields, id) {
    const f = fields.find(x => x.id === id);
    return f ? f.default : undefined;
  }

  function getGlobal(id) {
    const v = (readAll().global || {})[id];
    // finché non si sceglie, l'alto contrasto segue la vecchia scelta «colori della pagina» o la richiesta del dispositivo
    if (id === 'contrasto' && v === undefined) return (readAll().global || {}).tema === 'contrasto' || mq('(prefers-contrast: more)');
    const f = GLOBAL_FIELDS.find(x => x.id === id);
    // un valore salvato che non esiste più tra le opzioni (vecchia versione) torna al predefinito
    if (v === undefined || (f && f.type === 'select' && !f.options.some(o => o[0] === String(v)))) return defaultOf(GLOBAL_FIELDS, id);
    return v;
  }
  function getLocal(appId, id) {
    const v = ((readAll().local || {})[appId] || {})[id];
    return v === undefined ? defaultOf(localDefs[appId] || [], id) : v;
  }

  function set(scope, appId, id, value) {
    const all = readAll();
    if (scope === 'global') {
      all.global = all.global || {};
      all.global[id] = value;
    } else {
      all.local = all.local || {};
      all.local[appId] = all.local[appId] || {};
      all.local[appId][id] = value;
    }
    writeAll(all);
    applyGlobal();
    document.dispatchEvent(new CustomEvent('logicalab:settings', { detail: { scope, appId, id, value } }));
  }

  function mq(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }

  /* ---------- Il tema di «Personalizza» ----------
     Sta in una chiave a parte, { id, at, activity }. I computer sono condivisi: fuori dalla lezione torna Chiaro
     dopo 4 ore senza usare le app; durante una lezione appartiene all'attività (un'altra attività parte da Chiaro). */
  const TEMA_KEY = (((globalThis.LogicaLab || {}).suite || {}).chiave || 'logicalab') + '.tema.v1';
  /* La lezione in corso la scrive activity.js, che qui nel <head> non c'è ancora. Le suite che lo dichiarano in suite.js
     (lezioneComune: true) hanno la stessa lezione, in un archivio comune; le altre ognuna la sua. */
  const ATTIVITA_KEY = ((globalThis.LogicaLab || {}).suite || {}).lezioneComune ? 'palestra.lezione.v1'
    : (((globalThis.LogicaLab || {}).suite || {}).chiave || 'logicalab') + '.activity.v1';
  const TEMI = [['chiaro', 'Chiaro'], ['scuro', 'Scuro'], ['caldo', 'Caldo']];
  const TEMA_MS = 4 * 60 * 60 * 1000;

  function attivita() {
    try { return (JSON.parse(localStorage.getItem(ATTIVITA_KEY)) || {}).current || null; } catch (e) { return null; }
  }
  function temaSalvato() {
    let t = null;
    try { t = JSON.parse(localStorage.getItem(TEMA_KEY)); } catch (e) { /* ignora */ }
    if (!t || !TEMI.some(x => x[0] === t.id)) return null;
    const a = attivita();
    return (t.activity || null) === a && (a || Date.now() - t.at <= TEMA_MS) ? t : null;
  }
  function getTema() { const t = temaSalvato(); return t ? t.id : 'chiaro'; }
  function scriviTema(id) {
    try { localStorage.setItem(TEMA_KEY, JSON.stringify({ id: id, at: Date.now(), activity: attivita() })); } catch (e) { /* ignora */ }
  }
  function setTema(id) {
    if (!TEMI.some(x => x[0] === id)) return;
    scriviTema(id);
    applyGlobal();
  }
  /* Finché si usa l'app il tema resta; se è scaduto si toglie e la pagina torna Chiaro. */
  let ultimoUso = 0;
  function uso() {
    if (Date.now() - ultimoUso < 60000) return;
    ultimoUso = Date.now();
    const t = temaSalvato();
    if (t) scriviTema(t.id);
    else {
      try { localStorage.removeItem(TEMA_KEY); } catch (e) { /* ignora */ }
      applyGlobal();
    }
  }

  /* Applica le impostazioni globali alla pagina: variabili e attributi su <html>
     (themes.css fa il resto). Viene chiamata subito, prima che la pagina sia disegnata. */
  function applyGlobal() {
    const root = document.documentElement;
    root.style.setProperty('--font-scale', getGlobal('fontScale'));
    root.dataset.testo = getGlobal('fontScale') === '1.5' ? 'enorme' : 'normale';      // lo usa il dialog con i passi (base.css), per fare posto
    root.dataset.reduceMotion = getGlobal('reduceMotion') ? 'true' : 'false';
    root.dataset.tema = getGlobal('contrasto') ? 'contrasto' : getTema();
    root.dataset.cornice = getGlobal('cornice') ? 'on' : 'off';
    root.dataset.stati = supportaColorMix() ? getGlobal('stati') : 'standard';
    root.dataset.font = getGlobal('font');
    root.dataset.spazi = getGlobal('spazi');
  }

  // se il dispositivo chiede più contrasto, o un'altra scheda cambia tema, la pagina si aggiorna
  const contrastoMq = window.matchMedia && window.matchMedia('(prefers-contrast: more)');
  if (contrastoMq && contrastoMq.addEventListener) contrastoMq.addEventListener('change', applyGlobal);
  if (window.addEventListener) window.addEventListener('storage', e => { if (e.key === TEMA_KEY || e.key === ATTIVITA_KEY) applyGlobal(); });
  if (document.addEventListener) ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, uso, { passive: true }));

  /* Ripristina solo le impostazioni globali (non tocca nome, progressi, impostazioni delle app). */
  function resetGlobal() {
    const all = readAll();
    delete all.global;
    writeAll(all);
    applyGlobal();
    document.dispatchEvent(new CustomEvent('logicalab:settings', { detail: { scope: 'global', reset: true } }));
  }

  function registerLocal(appId, fields) { localDefs[appId] = fields; }

  /* ---------- Pannello ---------- */

  function buildField(f, current, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    const id = 'set-' + Math.random().toString(36).slice(2, 8);
    let input;

    if (f.type === 'select') {
      input = document.createElement('select');
      input.className = 'btn';
      f.options.forEach(([value, text]) => {
        const o = document.createElement('option');
        o.value = value; o.textContent = text;
        input.appendChild(o);
      });
      input.value = String(current);
      input.addEventListener('change', () => onChange(input.value));
    } else if (f.type === 'checkbox') {
      input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!current;
      input.addEventListener('change', () => onChange(input.checked));
    } else {
      input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.maxLength = 40;
      input.value = current || '';
      input.addEventListener('input', () => onChange(input.value));
    }
    input.id = id;

    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = f.label;

    if (f.type === 'checkbox') { wrap.classList.add('field--check'); wrap.append(input, label); }
    else { wrap.append(label, input); }

    if (f.help) {
      const p = document.createElement('p');
      p.className = 'field__help';
      p.textContent = f.help;
      wrap.appendChild(p);
    }
    return wrap;
  }

  function buildPane(fields, scope, appId) {
    const pane = document.createElement('div');
    pane.className = 'settings-pane stack';
    fields.forEach(f => {
      if (f.when && !f.when()) return;
      if (f.section) {
        const h = document.createElement('h3');
        h.className = 'settings-section';
        h.textContent = f.section;
        pane.appendChild(h);
      }
      const current = scope === 'global' ? getGlobal(f.id) : getLocal(appId, f.id);
      pane.appendChild(buildField(f, current, value => set(scope, appId, f.id, value)));
    });
    return pane;
  }

  /* «Codice lezione»: apre l'attività (activity.js) e ricarica la pagina, che riparte con i dati della lezione. */
  function buildLezione() {
    const box = document.createElement('form');
    box.className = 'stack';
    box.noValidate = true;
    const h = document.createElement('h3');
    h.className = 'settings-section';
    h.textContent = 'Modalità lezione';
    const field = document.createElement('div');
    field.className = 'field';
    const label = document.createElement('label');
    label.htmlFor = 'set-lezione';
    label.textContent = 'Codice lezione';
    const input = document.createElement('input');
    input.id = 'set-lezione'; input.type = 'text'; input.className = 'text-input'; input.maxLength = 60; input.autocomplete = 'off'; input.spellcheck = false;
    const help = document.createElement('p');
    help.className = 'field__help';
    const att = LogicaLab.activity.current();
    help.textContent = att
      ? 'È attiva la lezione della classe ' + att.classe + '. Per finirla usa «Concludi lezione». Un codice diverso ne inizia un\u2019altra.'
      : 'Incolla il codice che trovi su Classroom. Senza codice non cambia nulla.';
    field.append(label, input, help);
    const esito = document.createElement('p');
    esito.className = 'field__help';
    esito.setAttribute('role', 'status');
    const ok = document.createElement('button');
    ok.type = 'submit';
    ok.className = 'btn';
    ok.textContent = 'Attiva la modalità lezione';
    box.append(h, field, ok, esito);
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      const r = LogicaLab.activity.start(input.value);
      if (!r.ok) { esito.textContent = r.messaggio; return; }
      if (att && r.activity.id === att.id) { esito.textContent = 'Questo codice è già attivo.'; return; }
      try { sessionStorage.setItem((((globalThis.LogicaLab || {}).suite || {}).chiave || 'logicalab') + '.activity.started', '1'); } catch (err) { /* ignora */ }
      location.reload();
    });
    return box;
  }

  /* Apre il pannello. appId è l'app corrente (assente nella home). */
  function open(appId) {
    let dlg;
    const wrap = document.createElement('div');
    const panes = [];
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.setAttribute('role', 'tablist');

    function addTab(label, pane) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab';
      b.setAttribute('role', 'tab');
      b.textContent = label;
      b.addEventListener('click', () => select(b, pane));
      tabs.appendChild(b);
      panes.push({ b, pane });
      return b;
    }
    function select(btn, pane) {
      panes.forEach(p => {
        const on = p.b === btn;
        p.b.setAttribute('aria-selected', on ? 'true' : 'false');
        p.pane.hidden = !on;
      });
    }

    const globalPane = buildPane(GLOBAL_FIELDS, 'global');
    /* «Chi si allena»: uno studente o una coppia. I nomi stanno nella sessione (session.js), qui si modificano soltanto;
       il blocco è della suite (session-ui.js): se la pagina non lo ha, la scheda non compare. */
    const ui = window.LogicaLab && LogicaLab.sessionUI;
    if (ui && ui.whoBlock && LogicaLab.session && LogicaLab.session.getWho) {
      const quem = ui.whoBlock({
        idp: 'set', legend: 'Chi si allena', section: true, value: LogicaLab.session.getWho(),
        help: 'Serve solo per scrivere il nome sul resoconto e sui Traguardi. Vale per la sessione in corso (scrivere un nome ne inizia una) e resta su questo dispositivo.',
        onChange: w => LogicaLab.session.setWho(w)
      });
      globalPane.insertBefore(quem.el, globalPane.firstChild);
    }
    if (window.LogicaLab && LogicaLab.activity && LogicaLab.lessonCode) globalPane.insertBefore(buildLezione(), globalPane.firstChild);     // in cima: si usa a inizio lezione
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'btn btn--link';
    reset.textContent = 'Ripristina le impostazioni di base';
    reset.addEventListener('click', function () {
      resetGlobal();
      dlg.close();
      open(appId);          // riapre il pannello con i valori di base
    });
    globalPane.appendChild(reset);
    const firstTab = addTab('Per tutte le app', globalPane);
    wrap.appendChild(tabs);
    wrap.appendChild(globalPane);

    const localFields = appId && localDefs[appId];
    if (localFields && localFields.length) {
      const localPane = buildPane(localFields, 'local', appId);
      addTab('Solo per questa app', localPane);
      wrap.appendChild(localPane);
    } else {
      tabs.hidden = true;     // un solo pannello: niente schede
    }
    select(firstTab, globalPane);

    dlg = LogicaLab.ui.dialog('Impostazioni', wrap, { spiega: ['Ogni scelta vale subito.', 'Se cambi idea, in fondo trovi «Ripristina le impostazioni di base».'] });      // `dialog`, non `libro`: Logica Lab lo avvolge per aggiungere la sua lezione
  }

  uso();
  applyGlobal();

  return { TEMI, getTema, setTema, applyGlobal, getGlobal, getLocal, set, registerLocal, open, resetGlobal, GLOBAL_FIELDS };
})();
