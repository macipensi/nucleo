// lesson-key-ui.js avvolge UI.dialog per aggiungere la lezione a «Impostazioni»: opzioni e valore restituito devono passare intatti.
// Uso: node test/lesson-key-ui.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const nodo = () => ({ children: [], setAttribute() {}, append() {}, appendChild() {}, addEventListener() {}, insertBefore(n) { this.children.unshift(n); }, querySelector: () => null });
const chiamate = [], finestra = { imposta() {} };
const ui = { dialog(...a) { chiamate.push({ io: this, a }); return finestra; } };
const memoria = { getItem: () => null, setItem() {}, removeItem() {} };
const ctx = {
  document: { createElement: nodo }, sessionStorage: memoria,
  LogicaLab: { ui, lessonKey: {}, activity: { current: () => null, esito: () => 'nessuna' } }
};
ctx.window = ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'v1', 'js', 'lesson-key-ui.js'), 'utf8'), vm.createContext(ctx), { filename: 'lesson-key-ui.js' });

let errori = 0, prove = 0;
function ok(cond, msg) { prove++; if (!cond) { errori++; console.log('✗ ' + msg); } }
['Mostra la soluzione', 'Impostazioni'].forEach(function (titolo) {
  const corpo = nodo(), opzioni = { spiega: 'a', pulsanti: [nodo()], primo: nodo(), conferma: true };
  const copia = Object.assign({}, opzioni);
  const d = ui.dialog(titolo, corpo, opzioni);
  const c = chiamate.pop();
  ok(d === finestra, titolo + ': restituisce il dialog');
  ok(c.io === ui && c.a[0] === titolo && c.a[1] === corpo && c.a[2] === opzioni, titolo + ': stessi argomenti');
  ok(Object.keys(copia).every(k => opzioni[k] === copia[k]), titolo + ': opzioni non modificate');
  ok(corpo.children.length === (titolo === 'Impostazioni' ? 1 : 0), titolo + ': il riquadro «Lezione» c\'è solo in «Impostazioni»');
});

console.log(errori ? errori + ' errori su ' + prove : 'OK: ' + prove + ' controlli sul dialog di «Impostazioni»');
process.exit(errori ? 1 : 0);
