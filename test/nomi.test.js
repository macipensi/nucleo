/* Controlli sulla modalità «nomi»: node test/nomi.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const nomi = require('../v1/js/nomi.js');

const el = (tag, attr, testo, padre) => {
  const a = attr || {};
  return { tagName: tag.toUpperCase(), id: a.id || '', textContent: testo || '', parentElement: padre || null,
    getAttribute: n => (n in a ? a[n] : null), attributes: Object.keys(a).map(n => ({ name: n, value: a[n] })),
    matches: () => /^(button|a|label)$/.test(tag) };
};

assert.strictEqual(nomi.etichetta(el('button', { id: 'btn-check' }, '  Controlla\n lo schema ')), 'Controlla lo schema · btn-check');
const zona = el('div', { id: 'board' });
assert.strictEqual(nomi.etichetta(el('g', { 'data-key': 'b3' }, '', el('svg', null, '', zona))), 'g[data-key=b3] in board');
assert.strictEqual(nomi.etichetta(el('button', { class: 'btn  btn--primary' }, 'Avanti')), 'Avanti · .btn.btn--primary');
assert.strictEqual(nomi.nomeDi(el('input', { id: 'set-qnammg', type: 'checkbox' }, '', el('div', { class: 'field' }))), 'input[type=checkbox] in .field', 'un id creato a caso non si mostra');
assert.strictEqual(nomi.nomeDi(el('input', { id: 'set-lezione' })), 'set-lezione');
assert.strictEqual(nomi.testoDi(el('div', null, 'x'.repeat(200))), '', 'un riquadro lungo non ha testo');
assert.strictEqual(nomi.testoDi(el('button', null, 'x'.repeat(200))).length, 60);
assert.strictEqual(nomi.testoDi(el('button', { 'aria-label': 'Chiudi' }, '×')), 'Chiudi');
assert.strictEqual(nomi.paginaDi('/logica-lab/apps/hashi-errori/index.html'), 'hashi-errori');
assert.strictEqual(nomi.paginaDi('/logica-lab/apps/hashi-errori/'), 'hashi-errori');
assert.strictEqual(nomi.paginaDi('/logica-lab/'), 'logica-lab');
assert.strictEqual(nomi.paginaDi('/logica-lab/docente/dati.html'), 'docente/dati');

/* settings.js: senza ?nomi non aggiunge ascoltatori né script; con ?nomi, o a modalità già aperta, sì. */
function carica(search, salvato) {
  const ascolti = [], script = [];
  const radice = { style: { setProperty() {} }, dataset: {} };
  const ctx = {
    location: { search: search }, sessionStorage: { getItem: () => salvato },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { currentScript: { src: 'https://x/nucleo/v1/js/settings.js' }, documentElement: radice,
      createElement: () => ({}), head: { appendChild: s => script.push(s.src) }, addEventListener() {} },
    addEventListener: t => ascolti.push(t)
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'v1', 'js', 'settings.js'), 'utf8'), ctx);
  return { ascolti, script };
}
const senza = carica('?annota', null);
assert.deepStrictEqual(senza.script, []);
assert.ok(!senza.ascolti.includes('click'));
['?nomi', '?annota&nomi', '?nomi=1'].forEach(s => assert.deepStrictEqual(carica(s, null).script, ['https://x/nucleo/v1/js/nomi.js'], s));
assert.strictEqual(carica('', '0').script.length, 1);
assert.strictEqual(carica('?nominativo', null).script.length, 0);

console.log('nomi: tutto a posto');
