// Test di durata, proroga e avatar della lezione. Uso: node test/default-lesson.test.js
'use strict';
const { MIN, ORA, orologio: clock, Archivio: Store, conLezione } = require('./banco.js');
function pagina(store) { const L = conLezione('logicalab', store); L.activity.onOpen(); return L; }
const K = require('../v1/js/lesson-key.js');
let errori = 0;
function ok(cond, msg) { if (!cond) { errori++; console.log('✗ ' + msg); } }
const A = [{ n: 3, pose: 'testa' }, null], COPPIA = [{ n: 5, pose: 'base' }, { n: 5, pose: 'busto' }];
const nuovo = () => pagina(new Store());
const sessione = L => L.session.start({});
const chiave = () => K.build('2B', clock.ora);

/* la stessa storia, senza e con la chiave */
[false, true].forEach(function (conChiave) {
  const come = conChiave ? ' (con la chiave)' : ' (senza chiave)';
  const L = nuovo();
  ok(L.lesson.type() === null, 'senza sessioni non c’è lezione');
  if (conChiave) L.activity.start(chiave());
  const id = sessione(L);
  ok(L.lesson.type() === (conChiave ? 'ufficiale' : 'default') && L.lesson.contains(id), 'la sessione è nella lezione' + come);
  L.lesson.setAvatar(COPPIA);
  clock.ora += 20 * MIN;
  const id2 = sessione(L);
  ok(L.lesson.contains(id2) && JSON.stringify(L.lesson.avatar()) === JSON.stringify(COPPIA), 'l’avatar di coppia vale per le sessioni successive' + come);
  ok(!L.lesson.takeOffer(), 'niente proroga lontano dalla scadenza' + come);
  clock.ora += 32 * MIN;
  ok(L.lesson.takeOffer() && !L.lesson.takeOffer(), 'la proroga si propone una sola volta' + come);
  L.lesson.extend(); L.lesson.extend();
  const a = L.activity.current();
  ok(a.endsAt === a.startedAt + 2 * ORA, 'al massimo 2 ore' + come);
  L.activity.remove(a.id);
  ok(L.lesson.type() === null && L.lesson.avatar() === null && L.session.list().length === 0, 'conclusa: niente avatar né sessioni' + come);
  sessione(L);
  ok(L.lesson.type() === 'default' && L.lesson.avatar() === null && L.lesson.size() === 'normale', 'la lezione dopo riparte senza avatar' + come);
});

let L = nuovo();                                         // fermi a lungo
sessione(L); L.lesson.setAvatar(A);
clock.ora += 5 * MIN; L.lesson.touch(); ok(!L.lesson.needsCheck(), 'dopo 5 minuti non si chiede');
clock.ora += 11 * MIN; L.lesson.touch(); clock.ora += MIN; L.lesson.touch();
ok(L.lesson.needsCheck(), 'dopo 10 minuti fermi si chiede, finché non si risponde');
L.lesson.setAvatar(A); ok(!L.lesson.needsCheck(), 'scegliendo la domanda sparisce');

L = nuovo();                                             // la chiave a lezione cominciata
sessione(L); L.lesson.setAvatar(A); L.lesson.setSize('piccolo');
L.activity.start(chiave(), true);
ok(L.lesson.type() === 'ufficiale' && JSON.stringify(L.lesson.avatar()) === JSON.stringify(A) && L.lesson.size() === 'piccolo', 'l’avatar resta');
ok(L.lesson.info().sessions.length === 1 && L.lesson.info().classe === '2B', 'e anche le sessioni');

L = nuovo();
L.session.setWho({ pair: false, names: ['', ''] }); ok(L.lesson.type() === null, 'senza un nome non comincia nulla');
L.session.setWho({ pair: false, names: ['Ada', ''] }); ok(L.lesson.type() === 'default', 'scrivere il nome inizia sessione e lezione');

const giorno = (m, g, h = 12) => new Date(2026, m, g, h).getTime();   // il nome della lezione senza codice
ok(L.lesson.dayText(giorno(11, 27)) === 'domenica 27 dicembre' && L.lesson.dayText(giorno(11, 27), true) === 'dom 27 dic', 'giorno intero e breve');
ok(L.lesson.dayText(giorno(8, 2)) === 'mercoledì 2 settembre' && L.lesson.dayText(giorno(8, 2), true) === 'mer 2 set', 'niente zero davanti al giorno');
ok(L.lesson.dayText(giorno(4, 1, 0)) === 'venerdì 1 maggio' && L.lesson.dayText(giorno(4, 1, 0) - 1) === 'giovedì 30 aprile', 'il giorno cambia a mezzanotte, ora del computer');

console.log(errori ? errori + ' da correggere' : 'OK: lezione e avatar');
process.exit(errori ? 1 : 0);
