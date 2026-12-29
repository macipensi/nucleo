// Test della chiave di lezione. Uso: node test/lesson-key.test.js
'use strict';
const C = require('../v1/js/lesson-key.js');

let fails = 0, prove = 0;
function ok(cond, msg) { prove++; if (!cond) { fails++; console.log('  ✗', msg); } }

const MIN = 60 * 1000, ORA = 60 * MIN, GIORNO = 24 * ORA;
const alle = new Date(2026, 11, 28, 8, 47).getTime();
const k = C.build('2B', alle + 30 * 1000);

ok(/^2B-[2-9A-Z]{5}$/.test(k), 'forma: ' + k);
const r = C.parse(k, alle);
ok(r.ok && r.classe === '2B' && r.creata === alle && r.code === k, 'andata e ritorno');
ok(C.parse(' ' + k.toLowerCase().replace('-', ' \u2013 ') + '\n', alle).code === k && C.parse(k.replace('-', ''), alle).code === k, 'spazi, minuscole e trattini non contano');
for (let i = 0; i < 2000; i++) {
  const t = alle + i * 531 * MIN;
  ok(C.parse(C.build('1I', t), t + 40 * MIN).creata === t, 'ora riletta, anche quando il conto ricomincia: ' + i);
}

/* tempo per entrare */
ok(C.check(k, alle).ok && C.check(k, alle + ORA - 1).ok, 'si entra per un\'ora');
ok(C.check(k, alle + ORA).motivo === 'scaduta', 'poi è scaduta');
ok(C.check(k, alle - 5 * MIN).ok && C.check(k, alle - 5 * MIN - 1).motivo === 'futura', 'orologio indietro: 5 minuti di tolleranza');
ok(/fino alle 9:47\. Questo computer segna le 10:05/.test(C.check(k, alle + 78 * MIN).messaggio), C.check(k, alle + 78 * MIN).messaggio);
ok(/creata alle 8:47\. Questo computer segna le 8:20/.test(C.check(k, alle - 27 * MIN).messaggio), C.check(k, alle - 27 * MIN).messaggio);
ok(/28 dicembre 2026.*8:47 del 29 dicembre 2026/.test(C.check(k, alle + GIORNO).messaggio), C.check(k, alle + GIORNO).messaggio);

/* ogni carattere cambiato e ogni scambio di vicini viene scoperto, per ogni classe */
const segni = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
for (const anno of '123') for (const sez of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') for (let j = 0; j < 5; j++) {
  const t = alle + (j * 7919 + sez.charCodeAt(0) * 31) * MIN, x = C.build(anno + sez, t).replace('-', '');
  for (let i = 0; i < 7; i++) {
    for (const s of segni) if (s !== x[i]) ok(!C.parse(x.slice(0, i) + s + x.slice(i + 1), t).ok, 'carattere cambiato accettato: ' + x + ' ' + i + s);
    if (i < 6 && x[i] !== x[i + 1]) ok(!C.parse(x.slice(0, i) + x[i + 1] + x[i] + x.slice(i + 2), t).ok, 'scambio accettato: ' + x + ' ' + i);
  }
}

['4B', '2', '2BB', '', null].forEach(c => ok(C.build(c, alle) === null, 'classe accettata: ' + c));
['', null, 'ciao', '2B-K7M'].forEach(x => ok(C.parse(x, alle).motivo === 'forma', 'forma: ' + x));
ok(C.parse('LL1-2B-261223-60-A-PA', alle).motivo === 'vecchia', 'il codice di prima si riconosce');

console.log(fails === 0 ? 'OK: ' + prove + ' controlli sulla chiave di lezione' : fails + ' errori su ' + prove);
process.exit(fails ? 1 : 0);
