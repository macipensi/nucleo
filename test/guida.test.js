/* Controlli sulla guida «Come si usa»: su quale scheda si apre, e senza contenuti nulla cambia. node test/guida.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

let pronto = null, toccato = false;
const ctx = {
  document: {
    readyState: 'loading', addEventListener: (t, f) => { if (t === 'DOMContentLoaded') pronto = f; },
    createElement: () => { toccato = true; return {}; }
  }
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'v1', 'js', 'guida.js'), 'utf8'), ctx, { filename: 'guida.js' });
const { iniziale } = ctx.LogicaLab.guida;
const schede = ['serve', 'comandi', 'Passeggiata', 'Sfida', 'Impresa'];

assert.strictEqual(iniziale(false, 'Sfida', schede), 'serve', 'la prima volta: «A che cosa serve»');
assert.strictEqual(iniziale(true, 'Sfida', schede), 'Sfida', 'poi: il grado scelto');
assert.strictEqual(iniziale(true, 'Leggenda', schede), 'Impresa', 'Leggenda non si apre');
assert.strictEqual(iniziale(true, '', schede), 'serve', 'pagina senza grado');

ctx.LogicaLab.comeSiUsa = {};
pronto();
assert.ok(!toccato && !ctx.LogicaLab.comeSiUsa.apri, 'senza contenuti «Come si usa» resta com\'è');

console.log('guida.test.js: tutto bene');
