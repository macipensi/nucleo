/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* LogicaLab – modalità «nomi»: per leggere il nome tecnico di un elemento e proporre migliorie.
   La carica settings.js solo se l'indirizzo contiene ?nomi; da lì vale per la scheda del browser, fino a «Esci».
   Passando sopra un elemento, o toccandolo, compare «testo visibile · nome tecnico»; un clic copia «pagina · testo · nome»
   e non aziona il comando. Il pulsante «Nomi: accesi» li spegne e li riaccende senza ricaricare.
   Gli ascoltatori li mette settings.js, nel <head>, prima di tutti gli altri; qui arrivano a evento(e).
   Funziona anche in Node (per i test):  node test/nomi.test.js */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else { root.LogicaLab = root.LogicaLab || {}; root.LogicaLab.nomi = factory(root); }
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  const CHIAVE = 'nomi.modo';      // in sessionStorage: '1' accesi, '0' spenti, assente = modalità chiusa
  const doc = root.document;
  /* Ciò che si nomina per intero: un clic sul disegno dentro un pulsante nomina il pulsante. */
  const COMANDI = 'button, a, input, select, textarea, label, summary, [role="button"], [role="tab"], [role="gridcell"], [role="option"], [data-key], [data-answer]';

  /* ---------- I nomi (senza pagina: si provano in Node) ---------- */

  const pulito = s => String(s || '').replace(/\s+/g, ' ').trim();
  const corto = s => (s.length > 60 ? s.slice(0, 59) + '…' : s);
  /* Gli id che settings.js crea a caso non servono a nessuno: cambiano a ogni apertura. */
  const idUtile = el => (el.id && !/^set-(?=[a-z0-9]*\d)[a-z0-9]{6}$/.test(el.id) ? el.id : '');

  function nomeDi(el) {
    const id = idUtile(el);
    if (id) return id;
    const classi = pulito(el.getAttribute('class')).split(' ').filter(Boolean).slice(0, 3);
    let nome = classi.length ? '.' + classi.join('.') : el.tagName.toLowerCase();
    Array.from(el.attributes || []).filter(a => a.name.startsWith('data-')).slice(0, 3)
      .forEach(a => { nome += '[' + a.name + (a.value ? '=' + corto(a.value) : '') + ']'; });
    if (!classi.length && el.getAttribute('type')) nome += '[type=' + el.getAttribute('type') + ']';
    // il contenitore: il più vicino con un id; se non c'è, con una classe
    let conClasse = '';
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (idUtile(p)) return nome + ' in ' + idUtile(p);
      const c = pulito(p.getAttribute('class')).split(' ')[0];
      if (c && !conClasse) conClasse = '.' + c;
    }
    return conClasse ? nome + ' in ' + conClasse : nome;
  }

  /* Il segno davanti a una scritta («↶ Annulla») non si ripete. */
  const senzaSegno = s => s.replace(/^[^\p{L}\d?«(]+/u, '') || s;

  function testoDi(el) {
    const aria = pulito(el.getAttribute('aria-label'));
    if (aria) return corto(aria);
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      return corto(pulito(el.labels && el.labels[0] && el.labels[0].textContent));
    }
    const testo = pulito(el.innerText !== undefined ? el.innerText : el.textContent);
    // un riquadro intero non ha un «testo suo»: si scrive solo se è breve
    if (testo.length > 60 && !(el.matches && el.matches(COMANDI))) return '';
    return corto(senzaSegno(testo));
  }

  /* «hashi-errori», «logica-lab», «docente/dati» */
  function paginaDi(percorso) {
    const parti = String(percorso || '').split('/').filter(Boolean);
    const file = parti.length && /\.html$/.test(parti[parti.length - 1]) ? parti.pop().replace(/\.html$/, '') : 'index';
    const cartella = parti.pop() || '';
    return file === 'index' ? cartella : (cartella ? cartella + '/' : '') + file;
  }

  const etichetta = el => [testoDi(el), nomeDi(el)].filter(Boolean).join(' · ');

  /* ---------- La pagina ---------- */

  let box, cartello, interruttore, presa = null, ultimo = null, attesa = null;

  function leggi() { try { return root.sessionStorage.getItem(CHIAVE); } catch (e) { return '1'; } }
  function scrivi(v) {
    try { if (v === null) root.sessionStorage.removeItem(CHIAVE); else root.sessionStorage.setItem(CHIAVE, v); } catch (e) { /* ignora */ }
  }
  let stato = null;       // '1', '0' o null (chiusa)

  const elemento = t => (t && t.closest ? t.closest(COMANDI) || t : null);
  const nostro = t => !!(box && t && box.contains(t));
  /* In certi disegni (le isole degli Hashi) i pezzi non ricevono il puntatore, che va al disegno intero:
     il pezzo si cerca allora per posizione, il più piccolo tra quelli che contengono il punto. */
  function pezzo(el, x, y) {
    if (!el.closest || !el.closest('svg') || el.closest(COMANDI)) return el;
    let meglio = el, area = Infinity;
    el.querySelectorAll('[data-key]').forEach(p => {
      const r = p.getBoundingClientRect(), a = r.width * r.height;
      if (a && a < area && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { meglio = p; area = a; }
    });
    return meglio;
  }
  const sotto = e => {
    const t = doc.elementFromPoint(e.clientX, e.clientY);
    return t && !nostro(t) ? pezzo(elemento(t), e.clientX, e.clientY) : null;
  };

  function mostra(el, x, y, prima) {
    if (!el || el === doc.body || el === doc.documentElement) { nascondi(); return; }
    cartello.textContent = (prima || '') + etichetta(el);
    cartello.hidden = false;
    const r = cartello.getBoundingClientRect(), w = doc.documentElement.clientWidth, h = root.innerHeight;
    const sopra = y + 18 + r.height > h;
    cartello.style.left = Math.max(4, Math.min(x + 12, w - r.width - 4)) + 'px';
    cartello.style.top = Math.max(4, sopra ? y - r.height - 12 : y + 18) + 'px';
  }
  function nascondi() { if (cartello) cartello.hidden = true; }

  function copia(testo) {
    const aMano = () => {
      const t = doc.createElement('textarea');
      t.value = testo;
      t.style.cssText = 'position:fixed;opacity:0';
      const prima = doc.activeElement;
      box.appendChild(t);
      t.select();
      try { doc.execCommand('copy'); } catch (e) { /* resta il cartello da leggere */ }
      t.remove();
      if (prima && prima.focus) prima.focus();
    };
    const appunti = root.navigator && root.navigator.clipboard;
    if (appunti && appunti.writeText) appunti.writeText(testo).catch(aMano);
    else aMano();
  }

  function scegli(el, x, y) {
    if (!el || el === doc.body || el === doc.documentElement) return;
    copia([paginaDi(root.location.pathname), etichetta(el)].filter(Boolean).join(' · '));
    mostra(el, x, y, 'Copiato: ');
    clearTimeout(attesa);
    attesa = setTimeout(() => { attesa = null; }, 1500);
  }

  function esci() {
    stato = null;
    scrivi(null);
    const url = new root.URL(root.location.href);
    url.searchParams.delete('nomi');
    root.history.replaceState(root.history.state, '', url);     // altrimenti ricaricando si riaprirebbe
    box.remove();
  }
  function disegnaInterruttore() {
    interruttore.textContent = stato === '1' ? 'Nomi: accesi' : 'Nomi: spenti';
    interruttore.setAttribute('aria-pressed', stato === '1' ? 'true' : 'false');
  }
  function commuta() {
    stato = stato === '1' ? '0' : '1';
    scrivi(stato);
    disegnaInterruttore();
    nascondi();
  }

  /* Ogni evento passa di qui prima che lo veda la pagina. */
  function evento(e) {
    if (!stato || !box) return;
    const t = e.target, tipo = e.type;
    const ferma = () => e.stopImmediatePropagation();
    if (nostro(t)) {                              // i nostri due pulsanti: la pagina non deve accorgersene
      ferma();
      if (tipo === 'click') { const b = t.closest('button'); if (b) (b === interruttore ? commuta : esci)(); }
      return;
    }
    if (stato !== '1') return;
    if (tipo === 'pointermove') {
      if (!attesa) mostra(sotto(e), e.clientX, e.clientY);
      return;
    }
    if (tipo === 'focusin') {
      if (t.matches && t.matches(':focus-visible')) {
        const r = t.getBoundingClientRect();
        ultimo = t;
        mostra(elemento(t), r.left, r.bottom - 12);
      }
      return;
    }
    if (tipo === 'keydown' || tipo === 'keyup') {
      // Tab sposta il fuoco, Esc chiude i dialog, le scorciatoie restano del browser
      if (e.key === 'Tab' || e.key === 'Escape' || e.key === 'Shift' || e.ctrlKey || e.metaKey) return;
      ferma();
      const scelta = e.key === 'Enter' || e.key === ' ';
      if (scelta || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) e.preventDefault();
      if (scelta && tipo === 'keydown' && !e.repeat && doc.activeElement) {
        const el = elemento(doc.activeElement), r = el.getBoundingClientRect();
        scegli(el, r.left, r.bottom - 12);
      }
      return;
    }
    ferma();
    // touchstart e touchend restano liberi, così la pagina si scorre con il dito
    if (tipo !== 'touchstart' && tipo !== 'touchend' && e.cancelable) e.preventDefault();
    if (tipo === 'pointerdown') { presa = { x: e.clientX, y: e.clientY }; attesa = null; mostra(sotto(e), e.clientX, e.clientY); }
    if (tipo === 'pointerup' && presa) {
      // si copia qui e non al clic, che i pulsanti spenti non ricevono
      if (e.button === 0 && Math.abs(e.clientX - presa.x) + Math.abs(e.clientY - presa.y) < 12) scegli(sotto(e), e.clientX, e.clientY);
      presa = null;
    }
    if (tipo === 'pointercancel') { presa = null; }
  }

  /* Il riquadro sta nel dialog [finestra] in primo piano, se c'è: fuori non si potrebbe cliccare. */
  const aperti = [];
  function colloca() {
    if (!stato) return;
    doc.querySelectorAll('dialog[open]').forEach(d => { if (!aperti.includes(d)) aperti.push(d); });
    for (let i = aperti.length - 1; i >= 0; i--) if (!aperti[i].open || !aperti[i].isConnected) aperti.splice(i, 1);
    const casa = aperti[aperti.length - 1] || doc.body;
    if (box.parentNode === casa) return;
    casa.appendChild(box);
    if (box.showPopover) { try { box.showPopover(); } catch (e) { /* resta un riquadro fisso */ } }
  }

  function costruisci() {
    const stile = doc.createElement('style');
    stile.textContent =
      '#ll-nomi{position:fixed;inset:0;width:auto;height:auto;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;z-index:2147483647}' +
      '#ll-nomi *{box-sizing:border-box;font:14px/1.35 system-ui,sans-serif;letter-spacing:normal;text-transform:none}' +
      '#ll-nomi .ll-nomi__barra{position:absolute;left:8px;bottom:8px;display:flex;gap:6px}' +
      '#ll-nomi button{pointer-events:auto;min-height:36px;padding:6px 12px;border:2px solid #ffd600;border-radius:8px;background:#000;color:#fff;cursor:pointer}' +
      '#ll-nomi output{position:fixed;display:block;max-width:min(90vw,34rem);padding:5px 9px;border:2px solid #ffd600;border-radius:6px;background:#000;color:#fff;overflow-wrap:anywhere}' +
      '#ll-nomi output[hidden]{display:none}';
    doc.head.appendChild(stile);
    box = doc.createElement('div');
    box.id = 'll-nomi';
    box.setAttribute('popover', 'manual');
    const barra = doc.createElement('div');
    barra.className = 'll-nomi__barra';
    interruttore = doc.createElement('button');
    interruttore.type = 'button';
    const chiudi = doc.createElement('button');
    chiudi.type = 'button';
    chiudi.textContent = 'Esci';
    barra.append(interruttore, chiudi);
    cartello = doc.createElement('output');
    cartello.hidden = true;
    box.append(barra, cartello);
    disegnaInterruttore();
  }

  function avvia() {
    stato = leggi() === '0' ? '0' : '1';
    scrivi(stato);
    costruisci();
    colloca();
    new root.MutationObserver(colloca).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  }

  if (doc && doc.documentElement && root.location) {
    if (doc.body && doc.readyState !== 'loading') avvia();
    else doc.addEventListener('DOMContentLoaded', avvia);
  }

  return { evento: evento, etichetta: etichetta, nomeDi: nomeDi, testoDi: testoDi, paginaDi: paginaDi };
});
