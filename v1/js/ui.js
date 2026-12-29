/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo prof-pedrelli/nucleo. */
/* Logica Lab – piccoli componenti di interfaccia condivisi.
   I simboli dei due resoconti e il dialog [finestra] «Libro aperto», unico per tutte le suite. A sinistra la spiegazione, a destra il lavoro,
   in basso a destra i pulsanti. La misura è sempre la stessa (base.css, .ll-libro): se il contenuto è lungo, scorre dentro. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.ui = (function () {
  let conto = 0;

  /* ---------- I simboli dei due resoconti ----------
     'sessione': un foglio, fondo vuoto e bordo verde acqua. 'lezione': una cartella con i fogli, fondo viola pieno.
     Si distinguono anche senza colore, dalla forma e dal fondo. Accanto ci va sempre il nome: il simbolo da solo non lo dice.
     I colori delle pagine sono in themes.css (--res-*); quelli delle immagini sono fissi, perché il fondo è sempre bianco. */
  const RESOCONTI = {
    sessione: { colore: '#0b7285', filetto: '#a9dbe3', pieno: false, tratti: ['M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M9 12h6', 'M9 16h6'] },
    lezione: { colore: '#6b3fa0', filetto: '#d3c1ea', pieno: true, tratti: ['M3 10h18v11H3z', 'M5 10V6.5h11V10', 'M8 6.5V3h11v7', 'M8 15.5h8'] }
  };

  /* Nella pagina: simbolo('sessione') per un pulsante o una riga, simbolo('sessione', true) grande. Restituisce uno <span>. */
  function simbolo(tipo, grande) {
    const NS = 'http://www.w3.org/2000/svg';
    const n = pezzo('span', 'll-res ll-res--' + tipo + (grande ? ' ll-res--grande' : ''));
    n.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    RESOCONTI[tipo].tratti.forEach(function (d) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    n.appendChild(svg);
    return n;
  }

  /* In un'immagine: lo disegna sul <canvas>, con l'angolo in alto a sinistra in x, y. */
  function disegnaSimbolo(ctx, tipo, x, y, lato) {
    const r = RESOCONTI[tipo];
    ctx.save();
    ctx.fillStyle = r.pieno ? r.colore : '#ffffff';
    ctx.strokeStyle = r.colore;
    ctx.lineWidth = lato / 14;
    ctx.lineJoin = 'round';
    const a = lato * .2;                                   // angoli arrotondati (arcTo: anche sui browser senza roundRect)
    ctx.beginPath();
    ctx.moveTo(x + a, y);
    ctx.arcTo(x + lato, y, x + lato, y + lato, a);
    ctx.arcTo(x + lato, y + lato, x, y + lato, a);
    ctx.arcTo(x, y + lato, x, y, a);
    ctx.arcTo(x, y, x + lato, y, a);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.translate(x + lato * .12, y + lato * .12);
    ctx.scale(lato * .76 / 24, lato * .76 / 24);
    ctx.strokeStyle = r.pieno ? '#ffffff' : r.colore;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    r.tratti.forEach(d => ctx.stroke(new Path2D(d)));
    ctx.restore();
  }

  /* Una spiegazione può essere un testo (diventa un paragrafo), un nodo DOM o un elenco di testi e nodi. */
  function nodi(x) {
    return [].concat(x).filter(v => v != null && v !== '').map(function (v) {
      if (v.nodeType) return v;
      const p = document.createElement('p');
      p.textContent = v;
      return p;
    });
  }

  function pezzo(tag, cls) {
    const n = document.createElement(tag);
    n.className = cls;
    return n;
  }

  /* Se il contenuto non ci sta, la zona si può raggiungere con Tab e scorrere con le frecce. */
  function scorrevole(zona, nome) {
    function guarda() {
      const serve = zona.scrollHeight > zona.clientHeight + 1;
      if (serve === zona.hasAttribute('tabindex')) return;
      if (serve) { zona.tabIndex = 0; zona.setAttribute('role', 'region'); zona.setAttribute('aria-label', nome); }
      else if (zona !== document.activeElement) ['tabindex', 'role', 'aria-label'].forEach(a => zona.removeAttribute(a));
    }
    if (!window.ResizeObserver) return;
    const ro = new ResizeObserver(guarda);
    const segui = () => { ro.disconnect(); ro.observe(zona); Array.from(zona.children).forEach(c => ro.observe(c)); };
    new MutationObserver(segui).observe(zona, { childList: true });
    segui();
  }

  /* Il browser riporta da solo il focus sul pulsante di partenza, ma non se è stato ridisegnato: qui si cerca quello nuovo. */
  function ritorna(partenza) {
    if (!partenza || partenza.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    const chiave = partenza.dataset.ritorno;
    const nuovo = chiave ? Array.from(document.querySelectorAll('[data-ritorno]')).filter(n => n.dataset.ritorno === chiave)[0]
      : (partenza.id ? document.getElementById(partenza.id) : null);
    if (nuovo) nuovo.focus({ preventScroll: true });
  }

  /* Apre il dialog con un titolo e un contenuto (un nodo DOM). Si chiude con ✕, con Esc o cliccando fuori. Restituisce l'elemento <dialog>.
     options:
       spiega           la spiegazione, a sinistra sotto il titolo (testo, nodo o elenco); senza, a sinistra c'è solo il titolo
       passi            un nodo fisso in fondo a sinistra, per i lavori in più passi: il titolo diventa piccolo, quello del passo è un <h3> in `spiega`
       pulsanti         elenco di pulsanti per la zona in basso a destra: il principale per ultimo
       primo            l'elemento che riceve il focus all'apertura (nelle conferme: «Annulla»)
       conferma         true: una domanda breve (role="alertdialog"), con il contenuto al centro
       classe           una classe in più sull'elemento <dialog>
       resta            true: si crea chiuso e resta nella pagina; lo apre chi lo ha creato, con showModal()
       noBackdropClose  true: il clic fuori non chiude (per i dialog in cui si scrive)
       onClose          funzione chiamata alla chiusura
     Si può aprire sopra un altro dialog: alla chiusura si torna a quello sotto, sul pulsante da cui si era partiti. Se nel frattempo
     quello sotto può essere ridisegnato, il pulsante deve avere un `id` o un `data-ritorno` che resta uguale: così si ritrova il nuovo.
     Il dialog restituito ha imposta({ titolo, spiega, passi, corpo, pulsanti }): cambia solo le parti indicate, senza riaprirlo.
     `wide` e `full`, di prima, non cambiano più la misura: sono accettati per le chiamate già scritte nelle suite. */
  function libro(title, bodyNode, options) {
    const opts = options || {};
    const id = 'll-libro-' + (++conto);
    const semplice = !('spiega' in opts) && !opts.wide && !opts.full;      // le chiamate brevi delle suite: poche righe, al centro
    const d = pezzo('dialog', 'll-dialog ll-libro' + (opts.conferma || semplice ? ' ll-libro--breve' : '') + (opts.classe ? ' ' + opts.classe : ''));
    d.setAttribute('aria-labelledby', id);

    const sx = pezzo('div', 'll-libro__sx');
    const h = pezzo('h2', 'll-libro__titolo');
    h.id = id;
    const spiega = pezzo('div', 'll-libro__spiega');
    spiega.id = id + '-spiega';
    const testo = pezzo('div', 'll-libro__testo');
    testo.append(h, spiega);
    const passi = pezzo('div', 'll-libro__passi');
    sx.append(testo, passi);

    const dx = pezzo('div', 'll-libro__dx');
    const close = pezzo('button', 'll-libro__chiudi');
    close.type = 'button';
    close.textContent = '✕';
    close.setAttribute('aria-label', 'Chiudi');
    close.addEventListener('click', () => d.close());
    const corpo = pezzo('div', 'll-libro__corpo');
    const piede = pezzo('div', 'll-libro__piede');
    dx.append(close, corpo, piede);
    d.append(sx, dx);

    d.imposta = function (p) {
      if ('titolo' in p) h.textContent = p.titolo;
      if ('spiega' in p) { spiega.replaceChildren(...nodi(p.spiega)); testo.scrollTop = 0; }
      if ('passi' in p) { passi.replaceChildren(...nodi(p.passi)); d.classList.toggle('ll-libro--passi', !!passi.firstChild); }
      if ('corpo' in p) { corpo.replaceChildren(...nodi(p.corpo)); corpo.scrollTop = 0; }
      if ('pulsanti' in p) piede.replaceChildren(...nodi(p.pulsanti));
    };
    d.imposta({ titolo: title, spiega: opts.spiega, passi: opts.passi, corpo: bodyNode, pulsanti: opts.pulsanti });
    if (opts.conferma) {
      d.setAttribute('role', 'alertdialog');
      if (spiega.firstChild) d.setAttribute('aria-describedby', spiega.id);
    }
    scorrevole(testo, 'Spiegazione');
    scorrevole(corpo, 'Contenuto');

    d.addEventListener('click', e => { if (e.target === d && !opts.noBackdropClose) d.close(); });   // clic sullo sfondo
    const partenza = document.activeElement;
    d.addEventListener('close', () => { if (!opts.resta) d.remove(); ritorna(partenza); if (opts.onClose) opts.onClose(); });

    document.body.appendChild(d);
    if (!opts.resta) d.showModal();
    if (opts.primo && d.open) opts.primo.focus();
    return d;
  }

  /* `dialog` è il nome che usano le suite; `libro` è lo stesso. */
  return { dialog: libro, libro, simbolo, disegnaSimbolo, RESOCONTI };
})();
