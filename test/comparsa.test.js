/* Controlli sulla comparsa dello schema nuovo: node test/comparsa.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

/* Una pagina finta, con timer mossi a mano e animazioni annotate. */
function pagina(come) {
  const c = come || {}, timer = [], tasti = [], note = [];
  let ora = 0, n = 0;
  const el = nome => ({
    nome, inert: false, children: [], style: {}, animazioni: [],
    setAttribute() {}, removeAttribute() {}, remove() {}, appendChild() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 300 }),
    focus() { if (!this.inert) doc.activeElement = this; },
    animate(fotogrammi, tempi) {
      if (c.animazioniRotte) throw new Error('non supportate');
      const a = { fotogrammi, tempi, cancel() { this.finita = true; } };
      this.animazioni.push(a);
      return a;
    }
  });
  const wrap = el('schema'), col = el('colonna'), body = el('body'), stelle = [el('stella'), el('stella')], celle = [el('cella')];
  body.dataset = {};
  const doc = {
    body, documentElement: el('html'), activeElement: body, dialog: null,
    getElementById: id => (id === 'board-wrap' && !c.senzaSchema ? wrap : null),
    querySelector: s => (s === 'dialog[open]' ? doc.dialog : null),
    querySelectorAll: s => (s === '.star' ? stelle : s === '.cell' ? celle : /game-col/.test(s) ? [col] : []),
    createElement: el
  };
  const parametro = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const ctx = {
    document: doc, matchMedia: q => ({ matches: !!c.menoMovimentoSistema && /reduced-motion/.test(q) }),
    addEventListener: (t, f, cattura) => { if (t === 'keydown' && cattura) tasti.push(f); },
    setTimeout: (f, ms) => { timer.push({ id: ++n, f, quando: ora + ms }); return n; },
    clearTimeout: id => { const i = timer.findIndex(t => t.id === id); if (i >= 0) timer.splice(i, 1); },
    AudioContext: function () {
      return { state: 'running', currentTime: 0, destination: {},
        createGain: () => ({ gain: parametro, connect() {} }),
        createOscillator: () => { const o = { frequency: {}, connect() {}, start(t) { o.da = t; }, stop(t) { if (t === undefined) o.zitta = true; } }; note.push(o); return o; } };
    }
  };
  ctx.window = ctx;
  ctx.LogicaLab = { settings: { getGlobal: id => id === 'reduceMotion' && !!c.menoMovimento } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'v1', 'js', 'layout.js'), 'utf8'), ctx, { filename: 'layout.js' });
  return {
    comparsa: ctx.LogicaLab.comparsa, pausa: ctx.LogicaLab.pausa, wrap, col, stelle, celle, doc, body, el, note,
    avanti(ms) { ora += ms; timer.splice(0).forEach(t => { if (t.quando <= ora) t.f(); else timer.push(t); }); },
    tasto() { let fermato = false; tasti.forEach(f => f({ target: { closest: () => null }, stopImmediatePropagation() { fermato = true; } })); return fermato; }
  };
}
const TUTTO = { elementi: '.star', celle: '.cell', suono: true };
const con = (p, altro) => p.comparsa(Object.assign({}, TUTTO, altro));

/* I due passaggi: prima lo schema, poi insieme elementi e celle; solo dissolvenze; tutto fermo fino alla fine */
let p = pagina(), n = 0;
con(p, { dopo: () => { n++; assert.ok(!p.comparsa.inCorso() && !p.wrap.inert, 'dopo() parte a pagina libera'); } });
assert.ok(p.comparsa.inCorso() && p.wrap.inert && p.col.inert && p.tasto());
const a0 = p.wrap.animazioni[0];
assert.deepStrictEqual([a0.fotogrammi[0].opacity, a0.tempi.duration, a0.tempi.delay || 0], [0, 500, 0]);
const poi = p.stelle.concat(p.celle).flatMap(e => e.animazioni);
assert.strictEqual(poi.length, 2 + 3, 'una per stella; per la cella anche i segni prima e dopo');
poi.forEach(a => assert.deepStrictEqual([a.tempi.delay, a.tempi.duration, a.tempi.fill], [500, 500, 'backwards'], 'tutti insieme'));
assert.ok(!/transform|rotate|filter/.test(JSON.stringify([a0].concat(poi).map(a => a.fotogrammi))), 'niente rotazione');
assert.strictEqual(p.celle[0].animazioni[0].fotogrammi[0].borderWidth, '1px');
assert.deepStrictEqual([p.note.length, p.note[0].da], [1, 0.5], 'una nota sola, all\'arrivo degli elementi');
p.avanti(999); assert.strictEqual(n, 0);
p.avanti(1);
assert.ok(n === 1 && !p.comparsa.inCorso() && !p.col.inert && !p.tasto() && poi.every(a => a.finita));
assert.ok(!p.note[0].zitta, 'alla fine la nota si spegne da sola');

/* Effetti spenti, «Meno movimento», senza schema o con un browser vecchio: tutto subito, senza suono */
[[{}, { effetti: false }], [{ menoMovimento: true }], [{ menoMovimentoSistema: true }], [{ senzaSchema: true }], [{ animazioniRotte: true }]].forEach(([come, altro]) => {
  const q = pagina(come); let fatto = 0;
  con(q, Object.assign({ dopo: () => { fatto++; } }, altro));
  assert.ok(fatto === 1 && !q.comparsa.inCorso() && !q.wrap.inert && !q.col.inert && !q.note.length, JSON.stringify([come, altro]));
  q.avanti(5000);
  assert.strictEqual(fatto, 1);
});

/* Senza `suono` non si sente nulla; senza opzioni non dà errore */
p = pagina(); con(p, { suono: false }); assert.strictEqual(p.note.length, 0);
p = pagina(); p.comparsa(); p.avanti(1000); assert.ok(!p.comparsa.inCorso());

/* Interrotta: tutto visibile, libero e zitto, senza dopo() */
p = pagina(); n = 0;
con(p, { dopo: () => { n++; } });
p.avanti(300); p.comparsa.ferma();
assert.ok(!p.comparsa.inCorso() && !p.wrap.inert && !p.col.inert && p.wrap.animazioni[0].finita && p.note[0].zitta);
p.avanti(5000); assert.strictEqual(n, 0);
p.comparsa.ferma();                                         // a vuoto non fa nulla

/* Una nuova comparsa, o una pausa, prende il posto di quella in corso */
p = pagina(); n = 0; let m = 0;
con(p, { dopo: () => { n++; } }); p.avanti(300); con(p, { dopo: () => { m++; } });
p.avanti(999); assert.deepStrictEqual([n, m, p.wrap.inert], [0, 0, true]);
p.avanti(1); assert.deepStrictEqual([n, m, p.wrap.inert], [0, 1, false]);
con(p); p.pausa(() => {});
assert.ok(!p.comparsa.inCorso() && p.pausa.inCorso() && p.col.inert);
p.avanti(1000); assert.ok(!p.col.inert);

/* Dopo la pausa: il focus torna al pulsante premuto solo alla fine della comparsa; non se c'è un dialog */
function fuoco(dialog) {
  const q = pagina(), b = q.el('pulsante');
  q.doc.activeElement = b;
  q.pausa(() => con(q));
  q.doc.activeElement = q.body;                             // `inert` toglie il focus
  q.avanti(1000);
  assert.ok(q.comparsa.inCorso() && q.doc.activeElement === q.body, 'non durante la comparsa');
  if (dialog) q.doc.dialog = {};
  q.avanti(1000);
  return q.doc.activeElement.nome;
}
assert.strictEqual(fuoco(), 'pulsante');
assert.strictEqual(fuoco(true), 'body');

/* Un elemento già fermo per conto suo resta fermo */
p = pagina(); p.col.inert = true; con(p); p.avanti(1000); assert.ok(p.col.inert && !p.wrap.inert);

console.log('Comparsa dello schema nuovo: tutto a posto');
