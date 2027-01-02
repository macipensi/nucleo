// Test del sondaggio «Come ho lavorato» e di «Il mio codice». Uso: node test/sondaggio.test.js
'use strict';
const { Archivio, conLezione, verifica } = require('./banco.js');
const local = new Archivio(), L = conLezione('logicalab', local, new Archivio(), ['activity-report.js']);
const Q = L.activityCode.sondaggio, t = verifica('Sondaggio e «Il mio codice»');
L.activity.onOpen();

/* Tutte le combinazioni: ogni domanda saltata, o una risposta con una delle tre voci; con e senza «Ne abbiamo parlato». */
const scelte = Q.DOMANDE.map((q, i) => [[null, 0]].concat(...q.risposte.map((x, r) => (Q.haVoce(i, r) ? [0, 1, 2].map(d => [r, d]) : [[r, 0]]))));
const codici = new Map();
let uguali = true;
for (const parlato of [false, true]) {
  for (const a of scelte[0]) for (const b of scelte[1]) for (const c of scelte[2]) for (const e of scelte[3]) {
    const x = { r: [a[0], b[0], c[0], e[0]], d: [a[1], b[1], c[1], e[1]], parlato: parlato };
    if (Q.vuoto(x) || (!parlato && x.d.some(Boolean))) continue;
    const cod = Q.build(x);
    if (JSON.stringify(Q.parse(cod)) !== JSON.stringify(x)) uguali = false;
    codici.set(cod, x);
  }
}
t.ok(uguali, 'ogni codice ridà le stesse risposte');
const conDocente = scelte.reduce((p, s) => p * s.length, 1) - 1;
t.ok(codici.size === conDocente + Q.DOMANDE.reduce((p, q) => p * (q.risposte.length + 1), 1) - 1, 'un codice diverso per ogni insieme di risposte (' + codici.size + ')');
t.ok([...codici.keys()].every(c => /^S[2-9A-HJ-NP-Z]{2}-[2-9A-HJ-NP-Z]{3}$/.test(c)), '6 caratteri, comincia con S');

const uno = { r: [1, 2, 0, 3], d: [1, 0, 2, 2], parlato: false };
t.ok(Q.build(uno) === Q.build(Object.assign({}, uno, { d: [0, 0, 0, 0] })), 'senza «Ne abbiamo parlato» le voci del docente non contano');
t.ok(Q.parse(Q.build(Object.assign({}, uno, { parlato: true }))).d.join() === '1,0,2,0', '«Non mi sono bloccato» non ha voce del docente');
t.ok(Q.build(Q.vuote()) === '' && Q.build({ r: [null, null, null, null], d: [0, 0, 0, 0], parlato: true }) === '', 'senza risposte non c\'è codice');

const buono = Q.build(uno), s = buono.replace('-', ''), SEGNI = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
t.ok(JSON.stringify(Q.parse(' ' + s.toLowerCase() + ' ')) === JSON.stringify(Q.parse(buono)), 'maiuscole, spazi e trattino non contano');
let passati = 0;
for (let i = 0; i < 6; i++) for (const c of SEGNI) if (c !== s[i] && Q.parse(s.slice(0, i) + c + s.slice(i + 1))) passati++;
for (let i = 0; i < 5; i++) if (s[i] !== s[i + 1] && Q.parse(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2))) passati++;
t.ok(passati === 0, 'un carattere sbagliato o due vicini scambiati si scoprono');
t.ok(['', 'ciao', s.slice(0, 5), s + '2', L.lessonKey.build('2B')].every(x => Q.parse(x) === null), 'altri testi non sono codici');

/* Nella lezione: le risposte si cancellano con lei, restano fuori da resoconto e dati, passano alla lezione con la chiave. */
L.session.start({ name: 'Ada' });
const libera = L.activity.currentId(), prima = L.activityReport.codice(libera);
L.activity.update(l => { l.sondaggio = [uno, null]; });
t.ok(L.activityReport.codice(libera) === prima, 'non entrano nel resoconto');
const id = L.activity.start(L.lessonKey.build('2B'), true).activity.id;
t.ok(JSON.stringify(L.activity.current().sondaggio) === JSON.stringify([uno, null]), 'unendo l\'allenamento alla lezione con la chiave restano');
L.activity.remove(id, true);
t.ok(!JSON.stringify(local.m).includes('sondaggio'), '«Concludi e cancella» le toglie');

L.session.start({ who: { pair: true, names: ['Ada', 'Bo'] } });
t.ok(L.activityReport.chi(L.activity.currentId()).join() === 'Ada,Bo', 'in coppia rispondono in due');
L.session.setWho({ pair: true, names: ['', ''] });
t.ok(L.activityReport.chi(L.activity.currentId()).join() === 'Studente 1,Studente 2', 'senza nomi: Studente 1 e 2');
t.fine();
