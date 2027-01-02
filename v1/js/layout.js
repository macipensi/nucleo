/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* Logica Lab – comportamenti del layout di gioco, uguali per tutte le app.
   1. «Come si usa» (le istruzioni in <details id="rules-details">): diventa un pulsante accanto al nome dell'app, che apre
      il dialog [finestra] comune (ui.js, da caricare prima): la frase introduttiva a sinistra, le istruzioni a destra; alla prima visita di ogni app si apre da sola, solo su schermi larghi.
   2. «Cambia schema»: quando uno schema è concluso (il riquadro #feedback ha la classe feedback--ok
      oppure feedback--fine, quest'ultima per «Mostra la soluzione») il pulsante #btn-new diventa quello principale
      (btn--primary), così si capisce qual è il passo successivo. Decide sempre l'utente: nessun passaggio automatico.
   3. Sugli schermi stretti, quando compare un messaggio nel riquadro #feedback (dopo «N errori»,
      un aiuto, ecc.) la pagina scorre quanto basta per mostrarlo, così non va cercato in fondo.
      Parte solo dopo la prima azione dell'utente, per non scorrere quando si riapre una partita salvata.
   4. LogicaLab.pausa(mostra): 1 secondo di spazio vuoto tra uno schema e il successivo.
   5. LogicaLab.comparsa({…}): lo schema nuovo appare in due passaggi, prima neutro e poi con i suoi elementi. */
window.LogicaLab = window.LogicaLab || {};

/* La pausa tra due schemi, uguale in tutte le suite. L'app la chiama quando si passa a uno schema nuovo («Cambia schema», grado,
   numero dello schema), non con «Ricomincia», all'apertura della pagina o quando riprende una partita:
       LogicaLab.pausa(function () { nuovoSchema(); });
   Al posto dello schema (#board-wrap) resta un riquadro vuoto della stessa misura; poi parte mostra(), che disegna lo schema nuovo.
   - Codice, stato e messaggio di prima non si vedono (base.css, html[data-pausa]); il loro posto resta. Un'app può nascondere altro
     che riguarda lo schema di prima con l'attributo data-pausa="nascondi".
   - Schema, comandi e grado sono fermi. `inert` va sui riquadri che li contengono, perché le app tolgono da sole il proprio `inert`
     da #board-wrap e .btn-row (effetto di apertura). Si fermano anche i tasti ascoltati da tutta la pagina, non nei dialog.
   - Una seconda chiamata durante la pausa non fa nulla. Senza #board-wrap mostra() parte subito.
   - Vale anche con «Meno movimento»: non è un'animazione.
   LogicaLab.pausa.inCorso() dice se c'è una pausa (lo usa misure.js: la pausa non si conta).
   Test: node test/pausa.test.js

   La comparsa dello schema nuovo, uguale in tutte le suite. L'app la chiama subito dopo aver disegnato uno schema nuovo (dentro mostra(),
   dopo misure.prova(), o all'apertura della pagina), non con «Ricomincia» né quando riprende una partita:
       LogicaLab.comparsa({ elementi: '.star, .tag-letter', celle: '.cell', suono: true, dopo: function () { … } });
   Primo passaggio: appare #board-wrap, neutro. Secondo: appaiono insieme gli elementi caratterizzanti. Solo dissolvenze.
   - elementi: selettore di ciò che nel primo passaggio non si vede (numeri, stelle, isole…), anche fuori da #board-wrap.
   - celle: selettore delle celle di cui, nel primo passaggio, non si vedono colori e bordi propri: sono tutte uguali, con il bordo sottile.
   - suono: true = una nota all'arrivo degli elementi. Al clic, prima della pausa, l'app chiama comparsa.svegliaSuono(), se no Safari lo blocca.
   - effetti: false = l'utente li ha spenti nell'app. Allora, o con «Meno movimento», appare tutto subito, senza suono.
   - dopo: parte alla fine; subito, se non c'è la comparsa. Non parte se la comparsa viene interrotta.
   - Sono fermi gli stessi comandi e tasti della pausa. `inert` va anche su #board-wrap: è ciò che guarda misure.js per non contare la comparsa.
   LogicaLab.comparsa.ferma() la interrompe e mostra tutto; .inCorso() dice se è in corso.
   Durate, colori neutri e suono sono scritti solo qui. Test: node test/comparsa.test.js */
(function () {
  const DURATA_MS = 1000;
  const PASSAGGIO_MS = 500;                       // ognuno dei due passaggi della comparsa
  const NOTA_HZ = 659.25, NOTA_VOLUME = 0.05, NOTA_S = 0.7;
  const FERMI = '.game-col, .side-panel > :not(.ses-details)';
  let inCorso = false;
  let comparsaOra = null;                         // { fermi, animazioni, timer, nota, premuto }
  let audio = null;

  /* Il pulsante premuto ha perso il focus con `inert`: lo riprende, se nel frattempo non è passato altrove. */
  function ridaiFocus(premuto) {
    const ora = document.activeElement;
    if (premuto && premuto !== document.body && (!ora || ora === document.body) && !document.querySelector('dialog[open]')) {
      premuto.focus({ preventScroll: true });
    }
  }

  /* Grande quanto lo schema: il più grande tra gli elementi di #board-wrap. */
  function riquadro(wrap) {
    const a = wrap.getBoundingClientRect();
    let b = null;
    Array.from(wrap.children).forEach(function (el) {
      const r = el.getBoundingClientRect();
      if (!b || r.width * r.height > b.width * b.height) b = r;
    });
    const v = document.createElement('div');
    v.className = 'pausa-vuoto';
    v.setAttribute('aria-hidden', 'true');
    if (b) {
      v.style.left = (b.left - a.left) + 'px';
      v.style.top = (b.top - a.top) + 'px';
      v.style.width = b.width + 'px';
      v.style.height = b.height + 'px';
    }
    return v;
  }

  function pausa(mostra) {
    if (inCorso) return;
    ferma();
    const wrap = document.getElementById('board-wrap');
    if (!wrap) { mostra(); return; }
    const premuto = document.activeElement;
    const vuoto = riquadro(wrap);
    const fermi = Array.from(document.querySelectorAll(FERMI)).filter(function (el) { return !el.inert; });
    inCorso = true;
    wrap.appendChild(vuoto);
    document.documentElement.setAttribute('data-pausa', '');
    fermi.forEach(function (el) { el.inert = true; });

    setTimeout(function () {
      /* Prima si libera tutto, poi si disegna: così un errore di mostra() non lascia la pagina ferma
         e l'`inert` che l'app mette per il suo effetto di apertura resta. */
      inCorso = false;
      fermi.forEach(function (el) { el.inert = false; });
      document.documentElement.removeAttribute('data-pausa');
      vuoto.remove();
      try { mostra(); } finally {
        if (comparsaOra) comparsaOra.premuto = comparsaOra.premuto || premuto;    // il focus torna alla fine della comparsa
        else ridaiFocus(premuto);
      }
    }, DURATA_MS);
  }
  pausa.inCorso = function () { return inCorso; };

  /* ---------- Comparsa ---------- */

  function effettiAccesi(o) {
    return o.effetti !== false
      && !(LogicaLab.settings && LogicaLab.settings.getGlobal('reduceMotion'))
      && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function svegliaSuono() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
    } catch (e) { /* senza audio si va avanti lo stesso */ }
  }

  function suona(traMs) {
    svegliaSuono();
    try {
      const t = audio.currentTime + traMs / 1000;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine';
      o.frequency.value = NOTA_HZ;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(NOTA_VOLUME, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + NOTA_S);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + NOTA_S + 0.05);
      return o;
    } catch (e) { return null; }
  }

  /* Le animazioni partono dal valore scritto qui e arrivano a quello che l'elemento ha già nei fogli di stile dell'app. */
  function anima(c, wrap, o) {
    const secondo = { duration: PASSAGGIO_MS, delay: PASSAGGIO_MS, easing: 'ease-out', fill: 'backwards' };
    const via = [{ opacity: 0, offset: 0 }];
    const neutra = [{ backgroundColor: 'transparent', borderColor: 'var(--cell-line)', borderWidth: '1px', offset: 0 }];
    const tutti = function (sel, f) { if (sel) Array.from(document.querySelectorAll(sel)).forEach(f); };
    c.animazioni.push(wrap.animate(via, { duration: PASSAGGIO_MS, easing: 'ease-out' }));
    tutti(o.elementi, function (el) { c.animazioni.push(el.animate(via, secondo)); });
    tutti(o.celle, function (el) {
      c.animazioni.push(el.animate(neutra, secondo));
      ['::before', '::after'].forEach(function (p) {      // segni disegnati dai fogli di stile, come i puntini degli indizi
        c.animazioni.push(el.animate(via, Object.assign({ pseudoElement: p }, secondo)));
      });
    });
  }

  function ferma() {
    const c = comparsaOra;
    if (!c) return;
    comparsaOra = null;
    clearTimeout(c.timer);
    c.animazioni.forEach(function (a) { a.cancel(); });
    if (c.nota) try { c.nota.stop(); } catch (e) { /* già finita */ }
    c.fermi.forEach(function (el) { el.inert = false; });
    ridaiFocus(c.premuto);
  }

  function comparsa(opzioni) {
    const o = opzioni || {};
    const dopo = o.dopo || function () {};
    const wrap = document.getElementById('board-wrap');
    ferma();
    if (!wrap || !wrap.animate || !effettiAccesi(o)) { dopo(); return; }
    const attivo = document.activeElement;
    const c = {
      animazioni: [], nota: null, timer: 0,
      premuto: attivo && attivo !== document.body ? attivo : null,
      fermi: [wrap].concat(Array.from(document.querySelectorAll(FERMI))).filter(function (el) { return !el.inert; })
    };
    comparsaOra = c;
    c.fermi.forEach(function (el) { el.inert = true; });
    try { anima(c, wrap, o); } catch (e) { ferma(); dopo(); return; }      // browser vecchi: tutto subito
    if (o.suono) c.nota = suona(PASSAGGIO_MS);
    c.timer = setTimeout(function () { c.nota = null; ferma(); dopo(); }, 2 * PASSAGGIO_MS);
  }
  comparsa.ferma = ferma;
  comparsa.inCorso = function () { return !!comparsaOra; };
  comparsa.svegliaSuono = svegliaSuono;

  window.addEventListener('keydown', function (e) {
    if ((inCorso || comparsaOra) && !(e.target && e.target.closest && e.target.closest('dialog'))) e.stopImmediatePropagation();
  }, true);

  LogicaLab.pausa = pausa;
  LogicaLab.comparsa = comparsa;
})();

(function () {
  const STRETTO = '(max-width: 860px)';
  const appId = document.body.dataset.app || 'app';

  const det = document.getElementById('rules-details');
  if (det) {
    /* Le istruzioni scritte nella pagina passano nel dialog, che resta nella pagina anche da chiuso. Si spostano (non si copiano),
       così gli script delle app continuano a trovarle per id. */
    const pezzi = Array.from(det.children).filter(function (el) { return el.tagName !== 'SUMMARY'; });
    const intro = [];
    while (pezzi.length > 1 && pezzi[0].tagName === 'P') intro.push(pezzi.shift());
    const pulsanti = pezzi.filter(function (el) { return el.tagName === 'BUTTON'; });      // «Regole del…»
    const corpo = document.createElement('div');
    corpo.className = 'rules-panel';
    pezzi.forEach(function (el) { if (pulsanti.indexOf(el) < 0) corpo.appendChild(el); });
    const dlg = LogicaLab.ui.libro('Come si usa', corpo, { spiega: intro, pulsanti: pulsanti, resta: true });
    dlg.id = 'rules-dialog';
    det.remove();

    const apri = document.createElement('button');
    apri.type = 'button';
    apri.className = 'btn ll-settings-btn ll-rules-btn';
    apri.innerHTML = '<span aria-hidden="true">ⓘ</span> <span class="ll-btn-testo">Come si usa</span>';
    apri.setAttribute('aria-label', 'Come si usa');
    apri.setAttribute('aria-haspopup', 'dialog');
    /* guida.js, se la pagina lo carica, sostituisce `apri` (e `primaVolta`) con la sua guida a tab [schede]. */
    const come = LogicaLab.comeSiUsa = { dialogo: dlg, pulsanti: pulsanti, apri: function () { dlg.showModal(); } };
    apri.addEventListener('click', function () { come.apri(); });
    const nome = document.querySelector('.ll-header__app');
    if (nome) nome.after(apri);
    const KEY = (((globalThis.LogicaLab || {}).suite || {}).chiave || 'logicalab') + '.rules.v1';
    const primaVolta = function () {
      if (come.primaVolta) { come.primaVolta(); return; }
      let visti = {};
      try { visti = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* ignora */ }
      if (!visti[appId] && !window.matchMedia(STRETTO).matches) dlg.showModal();
      visti[appId] = 1;
      try { localStorage.setItem(KEY, JSON.stringify(visti)); } catch (e) { /* modalità privata */ }
    };
    /* Con la guida si aspetta che l'app abbia dato i contenuti. */
    if (LogicaLab.guida && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', primaVolta);
    else primaVolta();
  }

  const fb = document.getElementById('feedback');
  const nuovo = document.getElementById('btn-new');

  /* Schema concluso: «Cambia schema» diventa il pulsante principale; quando il messaggio sparisce o cambia, torna normale.
     Lo stesso segnale è detto anche al resto della pagina: <html data-schema-concluso="true|false"> e l'evento «logicalab:schema»
     (lo usa tiles.js: finché lo schema concluso è sulla scacchiera, la tessera successiva non è ancora «in corso»). */
  let ultimo = null;
  function evidenziaNuovo() {
    if (!nuovo) return;
    const concluso = !!fb && !fb.hidden && (fb.classList.contains('feedback--ok') || fb.classList.contains('feedback--fine'));
    nuovo.classList.toggle('btn--primary', concluso);
    if (concluso !== ultimo) {
      ultimo = concluso;
      document.documentElement.dataset.schemaConcluso = concluso ? 'true' : 'false';
      document.dispatchEvent(new CustomEvent('logicalab:schema', { detail: { concluso: concluso } }));
    }
  }
  if (fb && nuovo && 'MutationObserver' in window) {
    new MutationObserver(evidenziaNuovo)
      .observe(fb, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true });
    evidenziaNuovo();
  }

  if (fb && 'MutationObserver' in window) {
    let attivo = false;
    ['pointerdown', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () { attivo = true; }, { once: true, capture: true });
    });
    new MutationObserver(function () {
      if (!attivo || fb.hidden || !window.matchMedia(STRETTO).matches) return;
      const ridotto = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
                      document.documentElement.dataset.reduceMotion === 'true';
      fb.scrollIntoView({ block: 'nearest', behavior: ridotto ? 'auto' : 'smooth' });
    }).observe(fb, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true, characterData: true });
  }
})();
