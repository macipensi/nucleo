/* Controlli sulla pausa tra due schemi: node test/pausa.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

/* Una pagina finta, con timer mossi a mano. */
function pagina(senzaSchema) {
  const timer = [], tasti = [];
  let ora = 0;
  const el = nome => ({
    nome, inert: false, children: [], style: {}, attr: {},
    setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; },
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 300, height: 200 }),
    appendChild(f) { this.children.push(f); f.remove = () => { this.children = this.children.filter(x => x !== f); }; },
    focus() { if (!this.inert) doc.activeElement = this; }
  });
  const wrap = el('schema'), col = el('colonna'), zona = el('zona'), radice = el('html'), body = el('body');
  wrap.children.push(el('disegno'));
  body.dataset = {};
  const doc = {
    body, documentElement: radice, activeElement: body, dialog: null,
    getElementById: id => (id === 'board-wrap' && !senzaSchema ? wrap : null),
    querySelector: s => (s === 'dialog[open]' ? doc.dialog : null),
    querySelectorAll: () => [col, zona],
    createElement: el
  };
  const ctx = {
    document: doc, matchMedia: () => ({ matches: true }),       // anche con «Meno movimento» nel sistema operativo
    addEventListener: (t, f, cattura) => { if (t === 'keydown' && cattura) tasti.push(f); },
    setTimeout: (f, ms) => { timer.push({ f, quando: ora + ms }); }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'v1', 'js', 'layout.js'), 'utf8'), ctx, { filename: 'layout.js' });
  return {
    pausa: ctx.LogicaLab.pausa, wrap, col, zona, radice, doc, body, el,
    avanti(ms) { ora += ms; timer.splice(0).forEach(t => { if (t.quando <= ora) t.f(); else timer.push(t); }); },
    tasto(inDialog) {
      let fermato = false;
      tasti.forEach(f => f({ target: { closest: () => (inDialog ? {} : null) }, stopImmediatePropagation() { fermato = true; } }));
      return fermato;
    }
  };
}

/* Durata, riquadro della stessa misura, elementi fermi, doppia chiamata */
let p = pagina(), n = 0, altra = 0;
p.pausa(() => { n++; assert.ok(!p.col.inert && !p.pausa.inCorso(), 'mostra() parte a pagina libera'); });
assert.ok(p.pausa.inCorso() && p.col.inert && p.zona.inert && 'data-pausa' in p.radice.attr);
const vuoto = p.wrap.children[1];
assert.deepStrictEqual([vuoto.className, vuoto.style.width, vuoto.style.height, vuoto.style.left], ['pausa-vuoto', '300px', '200px', '0px']);
p.avanti(500);
p.pausa(() => { altra++; });
p.avanti(499);
assert.strictEqual(n, 0);
assert.ok(p.tasto(false), 'i tasti della pagina sono fermi');
assert.ok(!p.tasto(true), 'nei dialog i tasti funzionano');
p.avanti(1);
assert.deepStrictEqual([n, altra], [1, 0]);
assert.ok(!p.pausa.inCorso() && !p.col.inert && !p.zona.inert && !('data-pausa' in p.radice.attr));
assert.strictEqual(p.wrap.children.length, 1);
assert.ok(!p.tasto(false));
p.avanti(5000);
assert.deepStrictEqual([n, altra], [1, 0]);
p.pausa(() => { altra++; }); p.avanti(1000);
assert.strictEqual(altra, 1, 'dopo la prima si può fare un\'altra pausa');

/* mostra() dà errore: la pagina torna libera e l'errore si vede */
p = pagina();
p.pausa(() => { throw new Error('prova'); });
assert.throws(() => p.avanti(1000), /prova/);
assert.ok(!p.pausa.inCorso() && !p.col.inert && !p.zona.inert && !('data-pausa' in p.radice.attr) && p.wrap.children.length === 1);

/* L'inert dell'app resta: quello che c'era già e quello messo da mostra() */
p = pagina();
p.zona.inert = true;
p.pausa(() => { p.wrap.inert = true; });
p.avanti(1000);
assert.ok(p.zona.inert && p.wrap.inert && !p.col.inert);

/* Focus: torna al pulsante premuto, ma non se è passato altrove o se c'è un dialog */
function fuoco(durante) {
  const q = pagina(), b = q.el('pulsante');
  q.doc.activeElement = b;
  q.pausa(() => {});
  q.doc.activeElement = q.body;
  if (durante) durante(q);
  q.avanti(1000);
  return q.doc.activeElement.nome;
}
assert.strictEqual(fuoco(), 'pulsante');
assert.strictEqual(fuoco(q => { q.doc.activeElement = q.el('altro'); }), 'altro');
assert.strictEqual(fuoco(q => { q.doc.dialog = {}; }), 'body');

/* Senza #board-wrap: subito */
p = pagina(true); n = 0;
p.pausa(() => { n++; });
assert.strictEqual(n, 1);
assert.ok(!p.pausa.inCorso());

console.log('Pausa tra due schemi: tutto a posto');
