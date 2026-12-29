/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo prof-pedrelli/nucleo. */
/* Logica Lab – comportamenti del layout di gioco, uguali per tutte le app.
   1. «Come si usa» (le istruzioni in <details id="rules-details">): diventa un pulsante accanto al nome dell'app, che apre
      il dialog [finestra] comune (ui.js, da caricare prima): la frase introduttiva a sinistra, le istruzioni a destra; alla prima visita di ogni app si apre da sola, solo su schermi larghi.
   2. «Cambia schema»: quando uno schema è concluso (il riquadro #feedback ha la classe feedback--ok
      oppure feedback--fine, quest'ultima per «Mostra la soluzione») il pulsante #btn-new diventa quello principale
      (btn--primary), così si capisce qual è il passo successivo. Decide sempre l'utente: nessun passaggio automatico.
   3. Sugli schermi stretti, quando compare un messaggio nel riquadro #feedback (dopo «N errori»,
      un aiuto, ecc.) la pagina scorre quanto basta per mostrarlo, così non va cercato in fondo.
      Parte solo dopo la prima azione dell'utente, per non scorrere quando si riapre una partita salvata.
   4. LogicaLab.pausa(mostra): 1 secondo di spazio vuoto tra uno schema e il successivo. */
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
   Test: node test/pausa.test.js */
LogicaLab.pausa = (function () {
  const DURATA_MS = 1000;
  const FERMI = '.game-col, .side-panel > :not(.ses-details)';
  let inCorso = false;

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
        /* Il pulsante premuto ha perso il focus con `inert`: lo riprende, se nel frattempo non è passato altrove. */
        const ora = document.activeElement;
        if (premuto && premuto !== document.body && (!ora || ora === document.body) && !document.querySelector('dialog[open]')) {
          premuto.focus({ preventScroll: true });
        }
      }
    }, DURATA_MS);
  }
  pausa.inCorso = function () { return inCorso; };

  window.addEventListener('keydown', function (e) {
    if (inCorso && !(e.target && e.target.closest && e.target.closest('dialog'))) e.stopImmediatePropagation();
  }, true);

  return pausa;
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
    apri.addEventListener('click', function () { dlg.showModal(); });
    const nome = document.querySelector('.ll-header__app');
    if (nome) nome.after(apri);
    const KEY = (((globalThis.LogicaLab || {}).suite || {}).chiave || 'logicalab') + '.rules.v1';
    let visti = {};
    try { visti = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* ignora */ }
    if (!visti[appId] && !window.matchMedia(STRETTO).matches) dlg.showModal();
    visti[appId] = 1;
    try { localStorage.setItem(KEY, JSON.stringify(visti)); } catch (e) { /* modalità privata */ }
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
