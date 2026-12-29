// Test dei rami scelti sulla riga di comando. Uso: node strumenti/rami.test.js
'use strict';
const assert = require('assert');
const { leggiRami, diversi } = require('./rami.js');

const { rami } = leggiRami([]);
assert.deepStrictEqual(Object.values(rami), ['main', 'main', 'main', 'main'], 'senza indicazioni tutto è al main');
assert.deepStrictEqual(diversi(rami), []);
const due = leggiRami(['labirinti=lezione', 'logica-lab=claude/prova-1']).rami;
assert.strictEqual(due['logica-lab'], 'claude/prova-1');
assert.strictEqual(due.circuiti, 'main');
assert.deepStrictEqual(diversi(due), ['logica-lab: claude/prova-1', 'labirinti: lezione']);
['lezione', 'nucleo=x', 'labirinti=', 'labirinti=--force', 'labirinti=a b'].forEach(a => assert.ok(leggiRami([a]).errore, a + ' va rifiutato'));
assert.ok(leggiRami(['labirinti=a', 'labirinti=b']).errore, 'due volte la stessa suite va rifiutato');
console.log('rami: tutto a posto');
