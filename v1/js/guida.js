/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* «Come si usa» come guida a tab [schede]: «A che cosa serve», «I comandi» e una per grado. La parte comune è qui, i testi e i disegni
   li dà l'app. La carica solo la pagina che la include, dopo ui.js e PRIMA di layout.js, con css/guida.css. Se l'app non chiama
   LogicaLab.guida(…), «Come si usa» resta com'è.

     LogicaLab.guida({
       nome:  'Hashi (2 ponti): l\'apertura',      // se manca: il nome dell'app nella testata
       frase: 'Trova da dove partire',
       serve:   { testo, disegno, didascalia },
       comandi: { testo, disegno, didascalia },
       gradi: {
         Passeggiata: { titolo: 'L\'isola piena', testo, guarda, didascalia, prova, invito },
         Sfida: { … }, Impresa: { … }
       }
     });

   testo: un testo, un nodo o un elenco. disegno e guarda: un nodo, oppure function (zona, { fermo }) che disegna nella zona e può
   restituire una funzione per fermarsi (`fermo`: «Meno movimento», si mostra subito il disegno finale).
   prova: function (zona) che disegna una prova da zero e restituisce { controlla: function () → messaggio, ferma: function () }.
   La prova non deve salvare nulla: non conta in sessione, dati e misure.
   La scheda Leggenda si vede e non si apre (`leggenda: false` la toglie). I pulsanti di #rules-details («Regole del…») vanno in
   «I comandi». Le viti vengono da gradi-vite.js, se la pagina lo carica.
   La prima volta si apre su «A che cosa serve», poi sul grado scelto (Leggenda: Impresa). Test: node test/guida.test.js */
window.LogicaLab = window.LogicaLab || {};

(function () {
  'use strict';
  const LL = window.LogicaLab;
  const GRADI = ['Passeggiata', 'Sfida', 'Impresa'];
  const STRETTO = '(max-width: 860px)';
  let contenuti = null, montata = false, pronta = document.readyState !== 'loading';

  /* La scheda su cui si apre: `visto` = già aperta almeno una volta, `grado` = quello scelto nella pagina. */
  function iniziale(visto, grado, schede) {
    if (visto) {
      const g = grado === 'Leggenda' ? 'Impresa' : grado;
      if (schede.indexOf(g) >= 0) return g;
    }
    return schede[0];
  }

  function el(tag, cls, testo) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (testo !== undefined) n.textContent = testo;
    return n;
  }
  function nodi(x) {
    return [].concat(x).filter(v => v != null && v !== '').map(v => (v.nodeType ? v : el('p', '', v)));
  }
  function fermo() {
    return !!(LL.settings && LL.settings.getGlobal('reduceMotion'))
      || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function monta() {
    const come = LL.comeSiUsa;
    const c = contenuti;
    if (montata || !come || !c || !LL.ui) return;
    const gradi = GRADI.filter(g => c.gradi && c.gradi[g]);
    const schede = [];
    if (c.serve) schede.push({ id: 'serve', nome: 'A che cosa serve', segno: '?', dati: c.serve });
    if (c.comandi) schede.push({ id: 'comandi', nome: 'I comandi', segno: '☝', dati: c.comandi });
    gradi.forEach(g => schede.push({ id: g, nome: g, grado: g, dati: c.gradi[g] }));
    if (!schede.length) return;
    if (gradi.length && c.leggenda !== false) schede.push({ id: 'Leggenda', nome: 'Leggenda', grado: 'Leggenda', chiusa: true });
    montata = true;

    const apribili = schede.filter(s => !s.chiusa);
    const chiave = ((LL.suite || {}).chiave || 'logicalab') + '.guida.v1';
    const appId = document.body.dataset.app || 'app';
    const leggi = () => { try { return JSON.parse(localStorage.getItem(chiave)) || {}; } catch (e) { return {}; } };

    const vecchio = come.dialogo;
    const testata = document.querySelector('.ll-header__app');
    const riposti = el('div', 'll-guida__riposti');      // i pulsanti dell'app restano nella pagina anche quando non si vedono
    riposti.hidden = true;
    come.pulsanti.forEach(b => riposti.appendChild(b));
    vecchio.remove();

    const lista = el('div', 'll-guida__lista');
    lista.setAttribute('role', 'tablist');
    lista.setAttribute('aria-orientation', 'vertical');
    lista.setAttribute('aria-label', 'Parti della guida');
    const pannello = el('div', 'll-guida__pannello');
    pannello.id = 'guida-pannello';
    pannello.setAttribute('role', 'tabpanel');
    const dlg = LL.ui.libro(c.nome || (testata && testata.textContent.trim()) || 'Come si usa', pannello,
      { classe: 'll-guida', spiega: [], passi: lista, resta: true });
    dlg.id = 'rules-dialog';
    const sopra = el('p', 'll-guida__sopra', 'Come si usa');
    dlg.querySelector('.ll-libro__titolo').before(sopra);
    dlg.appendChild(riposti);
    const spiega = dlg.querySelector('.ll-libro__spiega');
    const piede = dlg.querySelector('.ll-libro__piede');

    let scheda = null, prova = false, fine = null;

    function ferma() {
      if (typeof fine === 'function') try { fine(); } catch (e) { /* il disegno dell'app non blocca la guida */ }
      fine = null;
      come.pulsanti.forEach(b => riposti.appendChild(b));
    }

    function bottone(cls, testo, azione) {
      const b = el('button', cls, testo);
      b.type = 'button';
      b.addEventListener('click', azione);
      return b;
    }

    /* La pagina destra: Guarda / Prova tu, il disegno, la didascalia, l'esito. */
    function lavoro() {
      const d = scheda.dati;
      const pezzi = [];
      if (d.prova) {
        const scelta = el('div', 'll-guida__modo');
        scelta.setAttribute('role', 'group');
        scelta.setAttribute('aria-label', 'Esempio o prova');
        [['Guarda', false], ['Prova tu', true]].forEach(([nome, quale]) => {
          const b = bottone('', nome, () => { if (prova !== quale) { prova = quale; disegna(); dlg.querySelector('.ll-guida__modo [aria-pressed="true"]').focus(); } });
          b.setAttribute('aria-pressed', String(prova === quale));
          scelta.appendChild(b);
        });
        pezzi.push(scelta);
      }
      const zona = el('div', 'll-guida__zona');
      pezzi.push(zona);
      const sotto = prova ? [d.invito, 'Questa prova non conta nella sessione e puoi saltarla.'].filter(Boolean).join(' ') : d.didascalia;
      if (sotto) pezzi.push(el('p', 'll-guida__didascalia', sotto));
      const esito = el('div', 'll-guida__esito');
      esito.setAttribute('role', 'status');
      pezzi.push(esito);
      pannello.replaceChildren(...pezzi);

      const disegno = prova ? d.prova : (d.guarda || d.disegno);
      let controlla = null;
      if (typeof disegno === 'function') {
        const r = disegno(zona, { fermo: fermo() });
        if (prova && r) { controlla = r.controlla && (() => { esito.replaceChildren(...nodi(r.controlla())); }); fine = r.ferma; }
        else fine = r;
      } else if (disegno) zona.appendChild(disegno);
      return controlla;
    }

    function disegna() {
      ferma();
      const d = scheda.dati;
      const i = apribili.indexOf(scheda), prima = apribili[i - 1], dopo = apribili[i + 1];
      const pezzi = [];
      if (c.frase) pezzi.push(el('p', 'll-guida__frase', c.frase));
      if (scheda.grado) {
        const g = el('p', 'll-guida__grado');
        const vite = LL.vite && LL.vite.disegno(scheda.grado);
        if (vite) g.appendChild(vite);
        g.appendChild(el('span', '', scheda.nome));
        pezzi.push(g);
      }
      pezzi.push(el('h3', 'll-guida__titolo', d.titolo || scheda.nome), ...nodi(d.testo || []));
      dlg.imposta({ spiega: pezzi });

      const controlla = lavoro();
      const pulsanti = [];
      if (prima) pulsanti.push(bottone('btn ll-guida__indietro', 'Indietro', () => vai(prima, true)));
      if (scheda.id === 'comandi') pulsanti.push(...come.pulsanti);
      if (controlla) pulsanti.push(bottone('btn', 'Controlla', controlla));
      pulsanti.push(bottone('btn btn--primary ll-guida__avanti', dopo ? 'Avanti: ' + dopo.nome : 'Inizia a giocare',
        () => (dopo ? vai(dopo, true) : dlg.close())));
      dlg.imposta({ pulsanti: pulsanti });
      dlg.querySelector('.ll-libro__corpo').scrollTop = 0;
    }

    /* `dalPiede`: si è premuto Avanti o Indietro, e il focus resta sui pulsanti. */
    function vai(s, dalPiede) {
      if (s.chiusa) return;
      scheda = s;
      prova = false;
      schede.forEach(x => {
        x.tasto.setAttribute('aria-selected', String(x === s));
        x.tasto.tabIndex = x === s ? 0 : -1;
      });
      pannello.setAttribute('aria-labelledby', s.tasto.id);
      disegna();
      if (dalPiede) piede.querySelector('.ll-guida__avanti').focus();
    }

    schede.forEach((s, n) => {
      const t = bottone('ll-guida__scheda', undefined, () => vai(s));
      t.id = 'guida-scheda-' + n;
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', pannello.id);
      t.setAttribute('aria-selected', 'false');
      if (s.chiusa) t.setAttribute('aria-disabled', 'true');
      t.tabIndex = -1;
      const vite = s.grado && LL.vite && LL.vite.disegno(s.grado);
      const segno = vite || el('span', 'll-guida__segno', s.segno || s.nome.charAt(0));
      segno.setAttribute('aria-hidden', 'true');
      t.append(segno, el('span', 'll-guida__nome', s.nome));
      s.tasto = t;
      lista.appendChild(t);
    });
    /* Frecce, Inizio e Fine spostano e aprono; sulla Leggenda il focus arriva ma la scheda non cambia. */
    lista.addEventListener('keydown', e => {
      const ora = schede.findIndex(s => s.tasto === document.activeElement);
      const passi = { ArrowDown: ora + 1, ArrowRight: ora + 1, ArrowUp: ora - 1, ArrowLeft: ora - 1, Home: 0, End: schede.length - 1 };
      if (ora < 0 || !(e.key in passi)) return;
      e.preventDefault();
      const s = schede[(passi[e.key] + schede.length) % schede.length];
      s.tasto.focus();
      vai(s);
    });
    /* I tasti premuti nella guida non arrivano al gioco (Esc chiude comunque). */
    dlg.addEventListener('keydown', e => e.stopPropagation());
    dlg.addEventListener('close', ferma);

    come.apri = function () {
      if (dlg.open) return;
      const visti = leggi();
      const sel = document.getElementById('level');
      const o = sel && sel.options[sel.selectedIndex];
      const id = iniziale(!!visti[appId], o ? o.textContent : '', apribili.map(s => s.id));
      visti[appId] = 1;
      try { localStorage.setItem(chiave, JSON.stringify(visti)); } catch (e) { /* modalità privata */ }
      dlg.showModal();
      vai(apribili.filter(s => s.id === id)[0]);
      scheda.tasto.focus();
    };
    /* La prima volta si apre da sola, sugli schermi larghi: anche a chi aveva già visto il «Come si usa» di prima. */
    come.primaVolta = function () {
      if (!leggi()[appId] && !window.matchMedia(STRETTO).matches) come.apri();
    };
  }

  LL.guida = function (c) { contenuti = c; if (pronta) monta(); };
  LL.guida.iniziale = iniziale;
  /* Registrato prima di quello di layout.js, che si carica dopo: la guida è montata quando layout.js decide se aprirla. */
  document.addEventListener('DOMContentLoaded', () => { pronta = true; monta(); });
})();
