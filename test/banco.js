/* Un browser finto per i test: schede con lo stesso localStorage, un orologio che si sposta a mano. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS = path.join(__dirname, '..', 'v1', 'js');
const MIN = 60 * 1000, ORA = 60 * MIN;
const orologio = { ora: new Date(2026, 11, 23, 9, 0).getTime() };
class Data extends Date {
  constructor(...a) { if (a.length) super(...a); else super(orologio.ora); }
  static now() { return orologio.ora; }
}
class Archivio {
  constructor(m) { this.m = Object.assign({}, m); }
  getItem(k) { return Object.prototype.hasOwnProperty.call(this.m, k) ? this.m[k] : null; }
  setItem(k, v) { this.m[k] = String(v); }
  removeItem(k) { delete this.m[k]; }
  get length() { return Object.keys(this.m).length; }
  key(i) { return Object.keys(this.m)[i]; }
  json(k) { return JSON.parse(this.getItem(k)); }
}
const SUITE = {
  logicalab: { nome: 'Logica Lab', chiave: 'logicalab', chiaveFile: 'logica-lab' },
  labirinti: { nome: 'Labirinti', chiave: 'labirinti', chiaveFile: 'labirinti' },
  circuiti: { nome: 'Circuiti', chiave: 'circuiti', chiaveFile: 'circuiti' }
};
/* Una pagina: { suite (id), comune, file: [...], local, tab, prima(LL) } → il contesto, con LogicaLab. */
function pagina(o) {
  const ctx = {
    document: Object.assign({ addEventListener() {}, dispatchEvent() {}, hidden: false,
      documentElement: { style: { setProperty() {} }, dataset: {}, setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, add() {}, remove() {} } } }, o.documento),
    CustomEvent: class { constructor(n) { this.type = n; } },
    localStorage: o.local, sessionStorage: o.tab || new Archivio(),
    setInterval() {}, setTimeout, URL, addEventListener() {}, Date: Data, console
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  ctx.LogicaLab = { suite: Object.assign({}, SUITE[o.suite], o.comune ? { lezioneComune: true } : {}), apps: o.apps || [], gruppi: o.gruppi || [] };
  if (o.prima) o.prima(ctx.LogicaLab);
  o.file.forEach(f => vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), ctx, { filename: f }));
  return ctx;
}
/* App finte, con id veri: le suite vere hanno il loro apps.js. */
const APPS = {
  logicalab: { gruppi: [{ id: 'sb', titolo: 'Star Battle' }, { id: 'h', titolo: 'Hashi' }],
    apps: [{ id: 'hashi-errori', gruppo: 'h', breve: 'Trova errori, 1\u00a0ponte', title: 'Hashi: trova gli errori' }, { id: 'star-battle-errori', gruppo: 'sb', breve: 'Trova errori', title: 'Star Battle: trova gli errori' }] },
  labirinti: { gruppi: [{ id: 'p', titolo: 'Percorrere' }],
    apps: [{ id: 'trova-la-strada', gruppo: 'p', breve: 'Trova la strada', title: 'Trova la strada' }] }
};
/* La pagina di una suite con tutta la lezione. `piu` = altri file. */
const LEZIONE = ['suite-elenco.js', 'levels.js', 'lesson-key.js', 'activity.js', 'progress.js', 'session.js', 'default-lesson.js', 'activity-code.js'];
function conLezione(suite, local, tab, piu) {
  return pagina(Object.assign({ suite, comune: true, local, tab, file: LEZIONE.concat(piu || []) }, APPS[suite])).LogicaLab;
}
/* Raccoglie i controlli e, alla fine, dice com'è andata. */
function verifica(nome) {
  let n = 0, errori = 0;
  return {
    ok(cond, msg) { n++; if (!cond) { errori++; console.log('✗ ' + msg); } },
    fine() { console.log(nome + ': ' + (errori ? errori + ' errori su ' + n : n + ' controlli, tutto a posto')); process.exitCode = errori ? 1 : 0; }
  };
}
module.exports = { MIN, ORA, orologio, Archivio, SUITE, pagina, conLezione, verifica };
