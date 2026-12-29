// Sessioni, tema e resoconto di sessione con una lezione comune a più suite. Uso: node test/session-suite.test.js
'use strict';
const { MIN, ORA, orologio, Archivio, SUITE, pagina, verifica } = require('./banco.js');
const { ok, fine } = verifica('session-suite');

/* Una lezione finta, con ciò che session.js si aspetta da activity.js. */
const lezione = { id: 'LEZ', n: 0 };
const conLezione = id => LL => {
  LL.activity = {
    currentId: () => lezione.id, altre: () => Object.values(SUITE).filter(s => s.chiave !== id),
    numero: prendi => (prendi ? ++lezione.n : lezione.n + 1)
  };
};
const apri = (suite, local, senza) => pagina({ suite, local, comune: !senza, file: ['levels.js', 'session.js', 'settings.js', 'certificate.js'], prima: senza ? null : conLezione(suite) }).LogicaLab;
const prova = L => L.session.record({ app: 'x', appTitle: 'X', level: 'Sfida', solved: true });

/* nome proposto, numerazione, riepilogo di una sessione di un'altra suite */
{
  const local = new Archivio();
  const A = apri('logicalab', local);
  ok(A.session.getWho().name === '', 'nessun nome, all\'inizio');
  A.session.start({ who: { pair: true, names: ['Giulia', 'Marco'] } });
  prova(A);
  const ida = A.session.summary().id;
  ok(/^Allenamento 1 /.test(A.session.summary().title), 'il primo allenamento della lezione');

  const B = apri('labirinti', local);
  ok(B.session.getWho().name === 'Giulia e Marco' && B.session.getWho().pair, 'in un\'altra suite il nome è già proposto, anche per una coppia');
  ok(/^Allenamento 2 /.test(B.session.peekTitle()), 'il titolo proposto continua la numerazione');
  ok(/^Allenamento 2 /.test(B.session.peekTitle()), 'guardarlo non consuma il numero');
  prova(B);
  ok(B.session.summary().name === 'Giulia e Marco' && /^Allenamento 2 /.test(B.session.summary().title), 'vale anche se la sessione parte da sola');
  ok(B.session.summary().suite === 'labirinti' && B.session.list().length === 1, 'ognuna elenca solo le sue');
  const altra = B.session.summary(ida);
  ok(altra && altra.suite === 'logicalab' && altra.total === 1, 'il riepilogo si legge anche per una sessione di un\'altra suite');
  ok(B.session.setDetails(ida, { name: 'Giulia' }) && local.json('logicalab.sessions.v2').sessions[0].names[0] === 'Giulia', 'il nome si cambia nell\'archivio della sua suite');
  B.session.markCertDownloaded(ida);
  ok(local.json('logicalab.sessions.v2').sessions[0].certDownloaded && local.json('labirinti.sessions.v2').sessions.length === 1, 'anche «resoconto scaricato»');
  ok(B.session.switchTo(ida) === false && !B.session.pause(ida) && !B.session.conclude(ida), 'ma non si riprende né si conclude da qui');

  const testi = [], ctx = new Proxy({ measureText: () => ({ width: 10 }), fillText: t => testi.push(t) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
  B.certificate.draw({ getContext: () => ctx }, { name: 'Giulia', summary: altra });
  ok(testi.includes('◆  LOGICA LAB  ◆'), 'il resoconto di sessione porta il nome della sua suite');
}

/* il resoconto dice di che allenamento si tratta: conta la suite della sessione, non quella della pagina */
{
  const local = new Archivio(), righe = {};
  const scrivi = (L, summary) => {
    const testi = [], ctx = new Proxy({ measureText: () => ({ width: 10 }), fillText: t => testi.push(t) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
    L.certificate.draw({ getContext: () => ctx }, { name: 'Giulia', summary });
    return testi.join(' | ');
  };
  Object.keys(SUITE).forEach(id => {
    const L = apri(id, local);
    L.session.start({ who: { pair: false, names: ['Giulia', ''] } });
    righe[id] = [scrivi(L, L.session.summary())];
    prova(L);
    L.session.record({ app: 'y', appTitle: 'Y', level: 'Sfida', solved: true });
    righe[id].push(scrivi(L, L.session.summary()), L.session.summary().id);
  });
  Object.keys(SUITE).forEach(id => {
    const come = id === 'circuiti' ? 'sui circuiti' : 'di logica';
    ok(righe[id][0].includes('ha iniziato il suo allenamento ' + come + ' |'), id + ': senza prove, «allenamento ' + come + '»');
    ok(righe[id][1].includes('ha svolto un allenamento ' + come + ' con 2 app diverse'), id + ': con due app, «allenamento ' + come + '»');
  });
  const L = apri('logicalab', local), C = apri('circuiti', local);
  ok(scrivi(L, L.session.summary(righe.circuiti[2])).includes('sui circuiti'), 'una sessione di Circuiti aperta da Logica Lab dice «sui circuiti»');
  ok(scrivi(C, C.session.summary(righe.logicalab[2])).includes('di logica'), 'e una di Logica Lab aperta da Circuiti dice «di logica»');
}

/* se si è scritto (o tolto) il nome, non si ripropone */
{
  const local = new Archivio();
  apri('logicalab', local).session.setName('Anna');
  const B = apri('labirinti', local);
  B.session.setWho({ pair: false, names: ['', ''] });
  ok(B.session.getWho().name === '', 'chi cancella il nome non se lo ritrova');
  const C = apri('labirinti', local);
  C.session.start({ who: { pair: false, names: ['Luca', ''] } });
  C.session.conclude();
  ok(C.session.getWho().name === '', 'nella stessa suite, per la sessione dopo, non cambia nulla');
}

/* una lezione che continua altrove tiene le sessioni ferme */
{
  const local = new Archivio();
  prova(apri('logicalab', local));
  orologio.ora += 3 * ORA;
  prova(apri('labirinti', local));
  orologio.ora += 90 * MIN;
  ok(apri('logicalab', local).session.list().length === 1, 'dopo 4 ore e mezza la sessione c\'è ancora: la lezione continua altrove');
  orologio.ora += 3 * ORA;
  ok(apri('logicalab', local).session.list().length === 0, 'quando è ferma tutta la lezione si cancella');
}

/* senza lezione comune tutto resta com'era */
{
  const local = new Archivio();
  prova(apri('logicalab', local, true));
  const id = local.json('logicalab.sessions.v2').sessions[0].id;
  const B = apri('labirinti', local, true);
  B.session.setName('Anna');
  ok(B.session.summary(id) === null && !B.session.setDetails(id, { name: 'X' }), 'le altre suite non si vedono');
  ok(/^Allenamento 1 /.test(B.session.summary().title), 'ogni suite conta le sue');
}

/* il tema segue la lezione giusta */
{
  const local = new Archivio({ 'palestra.lezione.v1': JSON.stringify({ v: 1, current: 'LEZ', items: [] }), 'labirinti.activity.v1': JSON.stringify({ current: 'SUA' }) });
  const segnato = senza => { local.removeItem('labirinti.tema.v1'); const L = apri('labirinti', local, senza); L.settings.setTema('scuro'); return local.json('labirinti.tema.v1').activity; };
  ok(segnato() === 'LEZ', 'con la lezione comune il tema è della lezione comune');
  ok(segnato(true) === 'SUA', 'senza, è della lezione della suite');
}
fine();
