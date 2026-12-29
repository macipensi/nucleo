// Sigle delle suite, codice del resoconto e dati delle prove con più suite. Uso: node test/lezione-codici.test.js
'use strict';
const { Archivio, pagina, verifica } = require('./banco.js');
const { ok, fine } = verifica('lezione-codici');
const E = require('../v1/js/suite-elenco.js'), C = require('../v1/js/activity-code.js');

const sigle = E.SUITE.flatMap(s => [s.sigla, ...Object.values(s.app)]), id = E.SUITE.flatMap(s => Object.keys(s.app));
ok(new Set(sigle).size === sigle.length, 'le sigle sono tutte diverse, anche tra suite');
ok(sigle.every(s => /^[A-Z0-9]{2}$/.test(s)) && !sigle.includes('XX'), 'due lettere maiuscole o cifre; XX vuol dire sconosciuta');
ok(new Set(id).size === id.length, 'gli id delle app non si ripetono');

/* resoconto */
const e = (app, at) => ({ app, fascia: 'base', solved: true, errors: 0, hints: 0, at });
const t = C.build({ id: 'ABCD2345', code: '2B-K7M4P' }, [{ id: '200-b', startedAt: 200, entries: [e('trainer', 1)] }, { id: '100-a', startedAt: 100, entries: [e('hashi-errori', 1), e('sconosciuta', 2)] }, { id: '150-c', startedAt: 150, entries: [e('guida-il-robot', 1)] }]);
ok(t.startsWith('LLR1*ABCD2345*2B-K7M4P*100-A:H11R0.0+XX1R0.0*150-C:LR1R0.0*200-B:CT1R0.0*'), 'le sessioni di tutte le suite, in ordine di tempo: ' + t);
ok(C.parse(t).sessioni[1].prove[0].app === 'guida-il-robot', 'si rileggono');

/* dati delle prove */
const { LogicaLab: L } = pagina({ suite: 'logicalab', comune: true, local: new Archivio(), file: ['suite-elenco.js', 'misure.js', 'consegna.js'] });
const riga = o => Object.assign({
  giorno: '2026-12-28', app: 'sudoku-errori', casa: 'logicalab', versione: '1.4.0', suite: '1.64.0', schema: 'esploratore-p0-s77-ok', grado: 'Passeggiata', passo: 1, dimensione: 6,
  esito: 'risolta', tempo: 80, mosse: 5, errori: 1, annullamenti: 0, ricominciamenti: 0, aiuti: 0, comeSiUsa: 0, regole: 0, clicSchema: 0, clicSfondo: 0, primoClic: 2.5,
  primoIncontro: true, rifacimento: false, ripresa: false, finestra: '1366x657', comandi: ['mouse'], guasti: []
}, o);
const prove = [riga(), riga({ app: 'trova-la-strada', casa: 'labirinti', versione: '', suite: '2.0.0', schema: 'sfida 12;a', grado: 'Sfida' }),
  riga({ suite: '1.64.1' }), riga({ app: 'nuova-app', casa: 'circuiti', versione: '0.1', suite: '3.0' }), riga({ app: 'boh', casa: '', versione: '', suite: '' })];
const testo = L.consegna.testo({ prove, guasti: [], lezione: { codice: '2B-K7M4P', num: 'abc' } });
ok(testo.startsWith('LLD2*2B-K7M4P*abc*261228*1366x657*m*LL=1.64.0,LA=2.0.0,CI=3.0,XX=*'), 'la versione di ogni suite: ' + testo);
const r = L.consegna.leggi(testo);
ok(r && r.prove.map(p => p.casa).join() === 'logicalab,labirinti,logicalab,circuiti,', 'ogni prova ritrova la sua suite');
ok(r.prove.map(p => p.suite).join() === '1.64.0,2.0.0,1.64.1,3.0,', 'e la versione giusta, anche se cambia durante la lezione');
ok(r.prove[1].schema === 'sfida12a' && r.prove[0].schema === 'esploratore-p0-s77-ok', 'il codice dello schema non rompe il formato');
ok(r.prove[3].app === 'nuova-app', 'un\'app senza sigla si legge lo stesso');

const vecchio = 'LLD1*2B-K7M4P*abc12345*261228*1366x657*m*1.62.4*SE=1.4.0,H1=2.0.0;SE,1,1,6,77+,R,80,5,1,0,0,0,0,0,0,0,25,1;H1,1,1,6,77+,L,80,5,1,0,0,0,0,0,0,0,25,1;*YHV5';
const v = L.consegna.leggi(vecchio);
ok(v && v.prove.length === 2 && v.prove.every(p => p.casa === 'logicalab' && p.suite === '1.62.4') && v.prove[1].versione === '2.0.0', 'LLD1 si legge ancora');
const due = L.consegna.raccogli(vecchio + '\n' + testo + '\n' + vecchio + '\n' + testo.slice(0, 60));
ok(due.resoconti.length === 2 && due.doppi === 1 && due.rotti === 1, 'i due formati nello stesso foglio');
const csv = L.misure.tabella(due.resoconti.flatMap(x => x.prove), []).trim().split('\r\n');
ok(csv[0].startsWith('giorno;suite;app;') && csv.some(x => x.includes(';Labirinti;trova-la-strada;')), 'nella tabella c\'è la suite');
fine();
