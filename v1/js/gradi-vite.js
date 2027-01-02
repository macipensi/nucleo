/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* Il menu del grado di difficoltà, con la testa di vite di ogni grado (soluzione provvisoria). Nasce in Logica Lab (Hashi).
   Lo carica solo la pagina che lo include, dopo level-hints.js e grade-info.js, insieme a css/gradi-vite.css.

   Il selettore #level resta nella pagina, nascosto (quello del browser non mostra bene i disegni): lo leggono l'app e il
   nucleo (level-hints.js, grade-info.js). Il menu ne cambia il valore e lancia «change», quindi il patto della Leggenda
   resta quello di prima. La stessa vite sta anche nella scheda del grado. Il menu segue il modello WAI-ARIA del
   «combobox» con sola scelta; i tasti premuti sul menu non arrivano al resto della pagina.

   LogicaLab.vite.disegno('Sfida') dà il solo disegno di una vite (un elemento nuovo, o null se il nome non è un grado),
   anche in una pagina senza #level. */
(function () {
  'use strict';
  /* L'impronta, nel quadrato 120 × 120 (disco scuro di raggio 46 al centro). */
  const VITI = {
    'Passeggiata': ['verde', '<rect x="14" y="53" width="92" height="14"/>'],                                                  // piatta
    'Sfida':       ['blu',   '<path d="M54,25h12v29h29v12h-29v29h-12v-29h-29v-12h29z"/>'],                                     // Phillips
    'Impresa':     ['ambra', '<polygon points="60,30 86,45 86,75 60,90 34,75 34,45"/>'],                                       // Allen
    'Leggenda':    ['grigio','<polygon points="60,28 71,41 88,44 82,60 88,76 71,79 60,92 49,79 32,76 38,60 32,44 49,41"/>']    // Torx
  };
  const testa = v => '<svg class="vite__testa vite__testa--' + v[0] + '" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
    '<rect class="vite__fondo" width="120" height="120" rx="14"/><circle class="vite__disco" cx="60" cy="60" r="46"/>' +
    '<g class="vite__impronta">' + v[1] + '</g></svg>';

  const nodo = (tag, classe, testo) => {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (testo !== undefined) n.textContent = testo;
    return n;
  };
  const figura = (n, nome) => { const v = VITI[nome]; n.innerHTML = v ? testa(v) : ''; return n; };
  const LL = window.LogicaLab = window.LogicaLab || {};
  LL.vite = { disegno: nome => VITI[nome] ? figura(nodo('span', 'vite__posto'), nome) : null };
  const sel = document.getElementById('level');
  if (!sel) return;
  const voce = (n, nome) => {                       // vite + nome
    n.textContent = '';
    n.append(figura(nodo('span', 'vite__posto'), nome), nodo('span', 'vite__nome', nome));
  };

  const menu = nodo('div', 'vite');
  const tasto = nodo('button', 'vite__tasto');
  tasto.type = 'button';
  tasto.id = 'vite-tasto';
  tasto.setAttribute('role', 'combobox');
  tasto.setAttribute('aria-haspopup', 'listbox');
  tasto.setAttribute('aria-expanded', 'false');
  tasto.setAttribute('aria-controls', 'vite-lista');
  const scelto = nodo('span', 'vite__voce');
  tasto.append(scelto, nodo('span', 'vite__freccia'));
  const lista = nodo('ul', 'vite__lista');
  lista.id = 'vite-lista';
  lista.setAttribute('role', 'listbox');
  lista.setAttribute('aria-label', 'Grado di difficoltà');
  lista.hidden = true;
  menu.append(tasto, lista);

  let attiva = 0;                                   // la voce su cui si è, a menu aperto
  const voci = () => [...lista.children];
  const aperto = () => !lista.hidden;

  function segna() {
    const o = sel.options[sel.selectedIndex];
    voce(scelto, o ? o.textContent : '');
    voci().forEach(li => li.setAttribute('aria-selected', String(li.dataset.valore === sel.value)));
  }
  function punta(i) {
    const v = voci();
    if (!v.length) return;
    attiva = Math.max(0, Math.min(v.length - 1, i));
    v.forEach((li, n) => li.classList.toggle('is-attiva', n === attiva));
    tasto.setAttribute('aria-activedescendant', v[attiva].id);
  }
  function apri() {
    lista.hidden = false;
    tasto.setAttribute('aria-expanded', 'true');
    punta(sel.selectedIndex);
    /* Se sotto non ci sta e sopra sì, si apre verso l'alto. */
    lista.classList.remove('vite__lista--su');
    const t = tasto.getBoundingClientRect(), alta = lista.offsetHeight + 4;
    if (t.bottom + alta > window.innerHeight && t.top >= alta) lista.classList.add('vite__lista--su');
  }
  function chiudi() {
    lista.hidden = true;
    tasto.setAttribute('aria-expanded', 'false');
    tasto.removeAttribute('aria-activedescendant');
  }
  function scegli(valore) {
    chiudi();
    if (valore === sel.value) return;
    sel.dispatchEvent(new Event('mousedown'));      // level-hints ricorda il grado di prima (serve se la Leggenda è chiusa)
    sel.value = valore;
    sel.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { daUtente: true } }));
    segna();
  }
  function disegna() {
    lista.textContent = '';
    [...sel.options].forEach((o, n) => {
      const li = nodo('li', 'vite__voce');
      li.id = 'vite-voce-' + n;
      li.dataset.valore = o.value;
      li.setAttribute('role', 'option');
      voce(li, o.textContent);
      li.addEventListener('click', () => { scegli(o.value); tasto.focus(); });
      li.addEventListener('pointermove', () => punta(n));
      lista.appendChild(li);
    });
    segna();
  }

  tasto.addEventListener('click', () => { if (aperto()) chiudi(); else { tasto.focus(); apri(); } });
  /* Frecce, Inizio e Fine spostano soltanto: il grado (e lo schema) cambia con Invio o Spazio. */
  tasto.addEventListener('keydown', e => {
    /* Come sul selettore del browser: le app che ascoltano frecce, Invio o lettere non devono reagire. Tab, le scorciatoie
       e Esc a menu chiuso passano. */
    const scorciatoia = e.ctrlKey || e.metaKey || e.altKey;
    if (!scorciatoia && e.key !== 'Tab' && (e.key !== 'Escape' || aperto())) e.stopPropagation();
    const passi = { ArrowDown: attiva + 1, ArrowUp: attiva - 1, Home: 0, End: voci().length - 1 };
    if (e.key in passi) {
      e.preventDefault();
      if (!aperto()) { apri(); if (e.key === 'Home' || e.key === 'End') punta(passi[e.key]); }
      else punta(passi[e.key]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (aperto()) scegli(voci()[attiva].dataset.valore); else apri();
    } else if (e.key === 'Escape' && aperto()) {
      e.preventDefault(); chiudi();
    } else if (e.key === 'Tab') chiudi();
  });
  lista.addEventListener('mousedown', e => e.preventDefault());        // il fuoco resta sul tasto
  document.addEventListener('pointerdown', e => { if (aperto() && !menu.contains(e.target)) chiudi(); });
  tasto.addEventListener('blur', chiudi);

  /* Il valore cambia anche da codice (partita ripresa, Leggenda rifiutata, «Provalo»): il menu lo segue. */
  const proprieta = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(sel, 'value', {
    configurable: true,
    get() { return proprieta.get.call(sel); },
    set(v) { proprieta.set.call(sel, v); segna(); }
  });
  new MutationObserver(disegna).observe(sel, { childList: true });     // le voci le aggiunge l'app, dopo

  const etichetta = sel.parentNode.querySelector('label[for="level"]');
  if (etichetta) {
    etichetta.id = 'vite-etichetta';
    etichetta.htmlFor = tasto.id;
    tasto.setAttribute('aria-labelledby', etichetta.id + ' ' + tasto.id);
  }
  sel.classList.add('vite-origine');
  sel.parentNode.insertBefore(menu, sel);
  disegna();

  /* La scheda del grado (grade-info.js, nel nucleo): la vite segue il nome che la scheda mostra, che per la Leggenda
     ancora chiusa è diverso dal grado scelto. */
  const nome = document.querySelector('#grade-info .grade-info__nome');
  if (nome) {
    const posto = nodo('span', 'vite__posto');
    nome.closest('summary').prepend(posto);
    const aggiorna = () => figura(posto, nome.textContent);
    new MutationObserver(aggiorna).observe(nome, { childList: true });
    aggiorna();
  }
})();
