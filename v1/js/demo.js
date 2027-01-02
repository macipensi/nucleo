/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* LogicaLab – modalità dimostrazione: l'etichetta «Dimostrazione», sempre visibile, con «Esci».
   La carica settings.js, che è anche il punto in cui si decide che cosa non viene salvato. Nessuna suite deve aggiungere nulla. */
(function () {
  const LL = window.LogicaLab || {};
  if (!LL.demo) return;

  function avvia() {
    const stile = document.createElement('style');
    stile.textContent =
      '#ll-demo{position:fixed;inset:0;width:auto;height:auto;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;z-index:2147483646}' +
      '#ll-demo .ll-demo__barra{position:absolute;left:8px;bottom:8px;display:flex;align-items:center;gap:10px;padding:4px 4px 4px 12px;' +
      'border:2px solid #ffd600;border-radius:8px;background:#000;color:#fff;font:700 16px/1.35 system-ui,sans-serif;letter-spacing:normal;text-transform:none}' +
      '#ll-demo button{pointer-events:auto;min-height:36px;padding:4px 12px;border:1px solid #fff;border-radius:6px;background:#000;color:#fff;font:14px/1.35 system-ui,sans-serif;cursor:pointer}' +
      'html:has(#ll-nomi) #ll-demo .ll-demo__barra{bottom:56px}' +
      '@media print{#ll-demo{display:none}}';
    document.head.appendChild(stile);
    const box = document.createElement('div');
    box.id = 'll-demo';
    box.setAttribute('popover', 'manual');
    const barra = document.createElement('div');
    barra.className = 'll-demo__barra';
    const nome = document.createElement('span');
    nome.textContent = 'Dimostrazione';
    const esci = document.createElement('button');
    esci.type = 'button';
    esci.textContent = 'Esci';
    esci.addEventListener('click', LL.demo.esci);
    barra.append(nome, esci);
    box.append(barra);

    /* Il riquadro sta nel dialog [finestra] in primo piano, se c'è: fuori non si vedrebbe e non si potrebbe cliccare. */
    const aperti = [];
    function colloca() {
      document.querySelectorAll('dialog[open]').forEach(d => { if (!aperti.includes(d)) aperti.push(d); });
      for (let i = aperti.length - 1; i >= 0; i--) if (!aperti[i].open || !aperti[i].isConnected) aperti.splice(i, 1);
      const casa = aperti[aperti.length - 1] || document.body;
      if (box.parentNode === casa) return;
      casa.appendChild(box);
      if (box.showPopover) { try { box.showPopover(); } catch (e) { /* resta un riquadro fisso */ } }
    }
    colloca();
    new window.MutationObserver(colloca).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  }

  if (document.body && document.readyState !== 'loading') avvia();
  else document.addEventListener('DOMContentLoaded', avvia);
})();
