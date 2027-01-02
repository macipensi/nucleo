/* Controlli sulla modalità dimostrazione: node test/demo.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { verifica } = require('./banco.js');
const t = verifica('demo');
const CODICE = fs.readFileSync(path.join(__dirname, '..', 'v1', 'js', 'settings.js'), 'utf8');

/* Un browser finto con un Storage vero e proprio: i metodi stanno sul prototipo, come nel browser. */
function browser(local, tab) {
  const dati = { local: Object.assign({}, local), tab: Object.assign({}, tab) };
  function apri(search, suite) {
    /* A ogni caricamento di pagina il prototipo è nuovo, come nel browser. */
    class Storage {
      constructor(m) { this.m = m; }
      getItem(k) { return Object.prototype.hasOwnProperty.call(this.m, k) ? this.m[k] : null; }
      setItem(k, v) { this.m[k] = String(v); }
      removeItem(k) { delete this.m[k]; }
      clear() { Object.keys(this.m).forEach(k => delete this.m[k]); }
      get length() { return Object.keys(this.m).length; }
      key(i) { return Object.keys(this.m)[i]; }
    }
    const andato = [], script = [];
    const ctx = {
      Storage, URL, Date, CustomEvent: class {}, location: { search: search, href: 'https://x/a.html' + search, replace: u => andato.push(u), reload: () => andato.push('ricarica') },
      localStorage: new Storage(dati.local), sessionStorage: new Storage(dati.tab),
      document: { currentScript: { src: 'https://x/nucleo/v1/js/settings.js' }, documentElement: { style: { setProperty() {} }, dataset: {} },
        createElement: () => ({}), head: { appendChild: s => script.push(s.src) }, addEventListener() {}, dispatchEvent() {} },
      addEventListener() {}
    };
    ctx.window = ctx;
    ctx.LogicaLab = { suite: suite || { chiave: 'logicalab', lezioneComune: true } };
    vm.createContext(ctx);
    vm.runInContext(CODICE, ctx);
    return { ctx, LL: ctx.LogicaLab, l: ctx.localStorage, s: ctx.sessionStorage, andato, script };
  }
  return { dati, apri };
}

const VERI = {
  'logicalab.sessions.v2': '{"sessions":[{"id":"vera","name":"Ada"}]}', 'logicalab.sessions.count.v1': '{}',
  'logicalab.game.v1': '{"a":1}', 'logicalab.progress.v1': '{"a":1}', 'logicalab.ladder.v1': '{}', 'logicalab.annota.v1': '{}',
  'palestra.lezione.v1': '{"v":1,"current":null,"items":[]}', 'palestra.suite.v1': '{}', 'palestra.misure.v1': '{}',
  'circuit_suite_progress_v1': '{}',
  'logicalab.settings.v1': '{"global":{"fontScale":"1.3"}}', 'logicalab.tema.v1': JSON.stringify({ id: 'scuro', at: Date.now(), activity: null }),
  'logicalab.rules.v1': '{"x":1}'
};
const TAB = { 'logicalab.session.tab': 'vera', 'palestra.lezione.tab': 'L' };

/* Senza ?demo: nessuna differenza. */
{
  const b = browser(VERI, TAB);
  const p = b.apri('?demostrazione');
  t.ok(!p.LL.demo && !p.script.length, 'senza ?demo la modalità non si accende');
  p.l.setItem('logicalab.game.v1', 'nuovo');
  t.ok(b.dati.local['logicalab.game.v1'] === 'nuovo' && p.l.getItem('logicalab.sessions.v2'), 'senza ?demo si legge e si scrive come sempre');
}

/* Con ?demo. */
{
  const b = browser(VERI, TAB);
  const prima = JSON.stringify(b.dati.local);
  let p = b.apri('?demo');
  t.ok(p.LL.demo && p.script.join() === 'https://x/nucleo/v1/js/demo.js', '?demo accende la modalità e carica l\'etichetta');
  ['logicalab.sessions.v2', 'logicalab.sessions.count.v1', 'logicalab.game.v1', 'logicalab.progress.v1', 'logicalab.ladder.v1',
    'logicalab.annota.v1', 'palestra.lezione.v1', 'palestra.suite.v1', 'palestra.misure.v1', 'circuit_suite_progress_v1']
    .forEach(k => t.ok(p.l.getItem(k) === null, 'non si vede ' + k));
  t.ok(p.s.getItem('logicalab.session.tab') === null && p.s.getItem('palestra.lezione.tab') === null, 'non si vede la sessione di questa scheda');
  t.ok(p.LL.settings.getGlobal('fontScale') === '1.3', 'le impostazioni si leggono');
  t.ok(p.LL.settings.getTema() === 'scuro', 'il tema si legge');
  t.ok(p.l.getItem('logicalab.rules.v1') === '{"x":1}', '«Come si usa» già visto resta visto');

  p.LL.settings.set('global', null, 'fontScale', '1.5');
  p.LL.settings.setTema('caldo');
  p.l.setItem('logicalab.sessions.v2', 'prova');
  p.s.setItem('logicalab.session.tab', 'prova');
  p.l.removeItem('palestra.misure.v1');
  p.l.removeItem('logicalab.settings.v1x');
  p.l.clear();
  t.ok(JSON.stringify(b.dati.local) === prima, 'nulla di salvato cambia');
  t.ok(b.dati.tab['logicalab.session.tab'] === 'vera', 'la sessione di questa scheda resta quella di prima');
  p.l.setItem('logicalab.sessions.v2', 'prova');

  /* Cambiando pagina (senza ?demo) la modalità e i dati provvisori restano. */
  p = b.apri('', { chiave: 'labirinti', lezioneComune: true });
  t.ok(p.LL.demo && p.l.getItem('logicalab.sessions.v2') === 'prova', 'resta cambiando pagina');
  p = b.apri('');
  t.ok(p.LL.settings.getGlobal('fontScale') === '1.3', 'l.clear() della dimostrazione torna alle impostazioni vere');

  /* «Esci». */
  p.l.setItem('logicalab.game.v1', 'prova');
  p.LL.demo.esci();
  p.l.setItem('logicalab.game.v1', 'dopo');                       // per esempio un salvataggio all'uscita dalla pagina
  t.ok(p.andato.join() === 'ricarica', 'dopo «Esci» la pagina si ricarica');
  t.ok(!Object.keys(b.dati.tab).some(k => k.indexOf('demo.') === 0), 'dopo «Esci» non resta nulla di provvisorio');
  t.ok(JSON.stringify(b.dati.local) === prima, 'e nulla di salvato è cambiato');
  p = b.apri('');
  t.ok(!p.LL.demo && p.l.getItem('logicalab.sessions.v2') === VERI['logicalab.sessions.v2'], 'poi si torna ai dati veri');
  p = b.apri('?demo');
  p.LL.demo.esci();
  t.ok(p.andato.join() === 'https://x/a.html', '«Esci» toglie ?demo dall\'indirizzo');
}

/* Un tema vecchio, o di un'altra lezione, non si copia. */
{
  const b = browser({ 'logicalab.tema.v1': JSON.stringify({ id: 'scuro', at: 0, activity: null }) });
  t.ok(b.apri('?demo').LL.settings.getTema() === 'chiaro', 'un tema scaduto resta scaduto');
  const c = browser({ 'logicalab.tema.v1': JSON.stringify({ id: 'caldo', at: 0, activity: 'L1' }), 'palestra.lezione.v1': '{"current":"L1"}' });
  t.ok(c.apri('?demo').LL.settings.getTema() === 'caldo', 'il tema scelto nella lezione in corso si vede');
}
t.fine();
