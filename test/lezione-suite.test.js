// Una sola lezione per due suite. Uso: node test/lezione-suite.test.js
'use strict';
const { MIN, ORA, orologio, Archivio, conLezione, verifica } = require('./banco.js');
const { ok, fine } = verifica('lezione-suite');
const K = require('../v1/js/lesson-key.js');
const chiave = () => K.build('2B', orologio.ora);
/* Una pagina appena aperta, con la lezione come la trova il browser. */
const apri = (suite, local, tab, piu) => { const L = conLezione(suite, local, tab, piu); L.esito = L.activity.onOpen(); return L; };
const LL = 'logicalab', LA = 'labirinti';
const APP = { logicalab: 'hashi-errori', labirinti: 'trova-la-strada' };
const prova = (L, s) => L.session.record({ app: APP[s], appTitle: s, level: 'Sfida', solved: true });
const sessioni = (local, s) => (JSON.parse(local.getItem(s + '.sessions.v2')) || { sessions: [] }).sessions;
const partite = local => Object.keys(local.m).filter(k => /\.(game|progress)\.v1/.test(k));

/* con la chiave: si cambia suite, si conclude dall'altra */
{
  const local = new Archivio(), tab = new Archivio();
  apri(LA, local, tab).progress.saveGame(APP.labirinti, { prima: 1 });             // cominciata prima della chiave, senza sessione
  const A = apri(LL, local, tab);
  A.progress.saveGame(APP.logicalab, { prima: 1 });
  const id = A.activity.start(chiave()).activity.id;
  ok(A.progress.loadGame(APP.logicalab) === null, 'la partita di prima non si vede nella lezione');
  A.session.start({ who: { pair: false, names: ['Giulia', ''] } });
  prova(A, LL); A.progress.saveGame(APP.logicalab, { n: 1 }); A.lesson.setAvatar([{ n: 3, pose: 'base' }, null]);

  orologio.ora += MIN;
  const B = apri(LA, local, tab, ['activity-report.js']);
  ok(B.esito === 'continua' && B.activity.currentId() === id, 'nella stessa scheda la lezione continua, senza chiave');
  ok(B.lesson.avatar()[0].n === 3 && B.lesson.type() === 'ufficiale', 'con lo stesso avatar');
  ok(B.session.getWho().name === 'Giulia', 'e il nome già proposto');
  prova(B, LA); B.progress.saveGame(APP.labirinti, { n: 2 });
  ok(sessioni(local, LA)[0].activity === id && B.lesson.info().sessions.map(s => s.title.slice(0, 13)).join() === 'Allenamento 1,Allenamento 2', 'le sessioni si elencano insieme');

  const p = B.activityReport.percorso(id);
  ok(p.piuSuite && B.activityReport.campi(p).slice(-1)[0] === 'Suite', 'con due suite c\'è la colonna «Suite»');
  const righe = p.sessioni.map(x => B.activityReport.celle(x, true));
  ok(righe[0][4][0] === 'Trova errori, 1\u00a0ponte' && righe[0][5][0] === 'Hashi' && righe[0][6][0] === 'Logica Lab' && righe[1][6][0] === 'Labirinti', 'con i nomi delle app dell\'altra suite');
  ok(B.activityCode.parse(B.activityReport.codice(id)).sessioni.length === 2, 'il resoconto le contiene tutte');

  local.setItem('circuiti.game.v1', '{}');
  B.activity.remove(id, true);
  ok(!sessioni(local, LL).length && !sessioni(local, LA).length && partite(local).join() === 'circuiti.game.v1', 'si cancella tutto, anche le partite di prima; non si tocca una suite che non usa la lezione: ' + partite(local));
  ok(B.activity.list().length === 0 && tab.getItem('palestra.lezione.tab') === null, 'e la lezione');
}

/* il nome delle app: una sola suite, niente colonna */
{
  const local = new Archivio(), A = apri(LL, local, new Archivio(), ['activity-report.js']);
  prova(A, LL);
  const p = A.activityReport.percorso(A.activity.currentId());
  ok(!p.piuSuite && !A.activityReport.campi(p).includes('Suite') && A.activityReport.celle(p.sessioni[0]).length === 6, 'con una suite sola la colonna non c\'è');
}

/* senza chiave, poi la chiave: «È tuo questo allenamento?» vale per tutte le suite */
[true, false].forEach(function (mio) {
  const local = new Archivio(), tab = new Archivio();
  const A = apri(LL, local, tab);
  prova(A, LL);
  const B = apri(LA, local, tab);
  B.session.setName('Ada'); prova(B, LA);
  const c = chiave(), q = apri(LL, local, tab).activity.start(c);
  ok(q.chiedi && q.chiedi.name === 'Ada', 'si chiede, con il nome scritto nell\'altra suite');
  const C = apri(LL, local, tab), id = C.activity.start(c, mio).activity.id;
  const tutte = [...sessioni(local, LL), ...sessioni(local, LA)];
  ok(mio ? tutte.length === 2 && tutte.every(s => s.activity === id) : tutte.length === 0, mio ? 'unite tutte e due' : 'cancellate tutte e due');
});

/* unendo due allenamenti i numeri non si ripetono; i titoli scritti a mano restano */
{
  const local = new Archivio(), c = chiave();
  let L = apri(LL, local); L.activity.start(c); prova(L, LL); L.session.start({ title: 'Il mio' });
  L = apri(LA, local); L.activity.resolve(false); L.activity.leave();
  orologio.ora += MIN; prova(L, LA); orologio.ora += MIN; L.session.start({});
  L.activity.start(c, true);
  const titoli = [...sessioni(local, LL), ...sessioni(local, LA)].map(s => s.title.slice(0, 13));
  ok(titoli.join() === 'Allenamento 1,Il mio,Allenamento 3,Allenamento 4', 'numeri in ordine di inizio: ' + titoli);
  ok(/^Allenamento 5 /.test(L.session.peekTitle()), 'e poi si continua da lì');
}

/* una lezione lasciata da parte che scade non tocca la partita di chi si sta allenando */
{
  const local = new Archivio();
  let L = apri(LL, local); L.activity.start(chiave()); prova(L, LL);
  L = apri(LA, local); L.activity.resolve(false); L.activity.leave();
  L.progress.saveGame(APP.labirinti, { mia: 1 });
  orologio.ora += ORA + MIN;
  L = apri(LA, local);
  ok(L.activity.list().length === 0 && L.progress.loadGame(APP.labirinti).mia === 1, 'la lezione da parte sparisce, la partita di adesso resta');
}

/* scaduta e abbandonata: si cancella ovunque, dal primo gesto in qualunque suite */
{
  const local = new Archivio(), tab = new Archivio();
  prova(apri(LL, local, tab), LL);
  const B = apri(LA, local, tab); prova(B, LA);
  for (let i = 0; i < 14; i++) { orologio.ora += 5 * MIN; B.activity.seen(); }
  const A = apri(LL, local, tab);
  ok(A.esito === 'continua' && !A.lesson.touch(), 'chi lavora in una suite tiene viva la lezione anche nell\'altra');
  orologio.ora += 11 * MIN;
  ok(A.lesson.touch() && !sessioni(local, LL).length && !sessioni(local, LA).length, 'ferma da più di 10 minuti: si cancella in tutte e due');
}

/* il tema scelto prima passa nella lezione in ogni suite */
{
  const local = new Archivio(), tab = new Archivio();
  apri(LA, local, tab);
  local.setItem('labirinti.tema.v1', JSON.stringify({ id: 'scuro', at: orologio.ora, activity: null }));
  const A = apri(LL, local, tab); prova(A, LL);
  ok(local.json('labirinti.tema.v1').activity === A.activity.currentId(), 'il tema di Labirinti è della lezione cominciata in Logica Lab');
}
fine();
