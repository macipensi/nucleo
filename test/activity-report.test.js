// Test del percorso dell'attività («Concludi lezione»). Uso: node test/activity-report.test.js
'use strict';
const { Archivio, conLezione } = require('./banco.js');
const L = conLezione('logicalab', new Archivio(), new Archivio(), ['activity-report.js']), C = L.lessonKey, R = L.activityReport;
L.activity.onOpen();

let errori = 0, prove = 0;
function ok(cond, msg) { prove++; if (!cond) { errori++; console.log('✗ ' + msg); } }
const rec = (level, solved, helped) => L.session.record({ app: 'hashi-errori', appTitle: 'Hashi', level: level, solved: solved, helped: !!helped });

L.session.start({ name: 'Fuori' }); rec('Passeggiata', true);
const libera = L.activity.currentId();
ok(R.percorso(libera).risolte === 1 && L.activityCode.parse(R.codice(libera)).codiceLezione === '', 'senza chiave: stesso percorso, resoconto senza chiave');
const id = L.activity.start(C.build('2B'), false).activity.id;
const s1 = L.session.start({ name: 'Ada' });
rec('Sfida', true); rec('Passeggiata', true, true); rec('Sfida', false);
L.session.conclude(s1);
const s2 = L.session.start({ name: 'Ada' });

const p = R.percorso(id);
ok(p.sessioni.length === 2, 'solo le sessioni dell\'attività');
ok(p.sessioni[0].sum.id === s1 && p.sessioni[1].sum.id === s2, 'in ordine di inizio');
const c = p.sessioni[0].conti;
ok(c.provate === 3 && c.risolte === 2 && c.senzaAiuti === 1, 'provate, risolte, senza aiuti');
ok(c.gradi.join() === 'Passeggiata,Sfida', 'gradi nell\'ordine della scala');
const riga = R.celle(p.sessioni[0]);
ok(riga.length === R.CAMPI.length && riga.slice(0, 3).join() === '3,2,1', 'tabella: prove, risolte, senza aiuti');
ok(riga[4].join() === 'Trova errori, 1\u00a0ponte' && riga[5].join() === 'Hashi', 'tabella: app e serie con i nomi della Home');
ok(p.sessioni[1].conti.provate === 0 && R.celle(p.sessioni[1])[4].length === 0, 'tabella: sessione senza prove');
const prima = R.codice(id);
ok(R.statoSalvato(undefined, prima) === 'no' && R.statoSalvato(prima, R.codice(id)) === 'si', 'resoconto non salvato, poi salvato');
L.session.record({ app: 'star-battle-errori', appTitle: 'Star Battle', level: 'Sfida', solved: true, helped: false });
L.session.record({ app: 'hashi-errori', appTitle: 'Hashi', level: 'Sfida', solved: true, helped: false });
ok(R.statoSalvato(prima, R.codice(id)) === 'vecchio', 'dopo altre prove il resoconto salvato è vecchio');
const due = R.celle(R.percorso(id).sessioni[1]);
ok(due[4].length === 2 && due[5].join() === 'Star Battle,Hashi', 'tabella: una riga per app, con la sua serie');
ok(p.risolte === 2, 'totale risolte');
ok(R.righe(p.sessioni[1])[0] === 'Nessuna prova conclusa', 'sessione senza prove');

ok(/^2B-/.test(L.activityCode.parse(R.codice(id)).codiceLezione), 'nel resoconto c\'è la chiave');
L.activity.remove(id);
ok(R.percorso(id).sessioni.length === 0 && L.session.list().length === 0, 'cancellata');

console.log(errori ? errori + ' errori su ' + prove : 'OK: ' + prove + ' controlli sul percorso dell\'attività');
process.exit(errori ? 1 : 0);
