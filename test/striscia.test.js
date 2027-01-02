// Test della striscia del resoconto (certificate.js). Uso: node test/striscia.test.js
'use strict';
const { Archivio, conLezione, verifica } = require('./banco.js');
const L = conLezione('logicalab', new Archivio(), new Archivio(), ['certificate.js']), C = L.certificate;
const t = verifica('Striscia del resoconto');
L.activity.onOpen();

t.ok(!C.nuove(), 'spenta se la suite non lo dichiara');
L.suite.concludiSchede = true;
t.ok(C.nuove(), 'accesa con concludiSchede');

const sid = L.session.start({ name: 'Ada' });
const rec = (level, solved, helped, errors) => L.session.record({ app: 'hashi-errori', appTitle: 'Hashi', level: level, solved: solved, helped: helped, errors: errors });
rec('Sfida', true, false, 0); rec('Sfida', true, false, 2); rec('Sfida', true, true); rec('Sfida', false, false); rec('Passeggiata', true, false);
const righe = C.righeDi([L.session.summary(sid)]);
t.ok(righe.length === 2 && righe[0].grado === 'Sfida' && righe[1].grado === 'Passeggiata', 'una riga per app e grado, in ordine');
t.ok(righe[0].prove.join() === 'primo,dopo,dopo,no', 'al primo colpo solo senza errori né aiuti');
const tot = C.totali(righe);
t.ok(tot.provate === 5 && tot.risolte === 4 && tot.primo === 2, 'totali');

t.ok(C.frase('x').testo === '' && C.frase('x').tipo === 'capito', 'frase vuota all\'inizio');
C.frase('x', { tipo: 'dubbio', testo: 'Da dove parto?' });
t.ok(C.frase('x').testo === 'Da dove parto?', 'frase ricordata nella scheda');

const scritti = [];
const ctx = new Proxy({ measureText: s => ({ width: s.length * 12 }), fillText: s => scritti.push(s) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
L.ui = { RESOCONTI: { sessione: { colore: '#000', filetto: '#000' }, lezione: { colore: '#000', filetto: '#000' } }, disegnaSimbolo() {} };
const disegna = d => { const c = { getContext: () => ctx }; scritti.length = 0; C.drawStriscia(c, d); return c; };
const base = { tipo: 'lezione', inizio: Date.now(), sessioni: 1, nome: 'Ada', classe: '2B', righe: righe, frase: { tipo: 'capito', testo: '' }, pair: false };
const a = disegna(base);
t.ok(a.width === 1200 && scritti.includes('PALESTRA DI LOGICA · RESOCONTO DI LEZIONE · 1 SESSIONE'), 'larga 1200, con «Palestra di logica»');
t.ok(!scritti.includes('Una cosa che ho capito'), 'senza testo la frase non compare');
const b = disegna(Object.assign({}, base, { frase: C.frase('x'), pair: true }));
t.ok(b.height > a.height && scritti.includes('Un dubbio che ci resta'), 'con la frase si allunga; per una coppia al plurale');
const molte = disegna(Object.assign({}, base, { righe: [{ nome: 'T', grado: 'Sfida', icon: '', logo: '', prove: Array(60).fill('primo') }] }));
t.ok(molte.height > a.height, 'molte prove vanno a capo');
disegna(Object.assign({}, base, { tipo: 'sessione', righe: [] }));
t.ok(scritti.includes('Nessuna prova conclusa'), 'sessione senza prove');
t.fine();
