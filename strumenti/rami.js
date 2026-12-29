/* I rami delle suite scelti sulla riga di comando, per prova.js e sito-di-prova.js:

     logica-lab=nome-del-ramo labirinti=altro-ramo

   Le suite non nominate restano al loro main. Test: node strumenti/rami.test.js */
'use strict';
const SUITE = ['logica-lab', 'labirinti', 'circuiti', 'suite-dashboard'];

/* Restituisce { rami: { suite: ramo } } oppure { errore }. */
function leggiRami(argomenti) {
  const rami = Object.fromEntries(SUITE.map(s => [s, 'main']));
  const visti = [];
  for (const a of argomenti) {
    const [, suite, ramo] = /^([^=]+)=(.*)$/.exec(a) || [];
    if (!suite) return { errore: '«' + a + '» non è nella forma suite=ramo.' };
    if (!SUITE.includes(suite)) return { errore: 'la suite «' + suite + '» non esiste: ' + SUITE.join(', ') + '.' };
    if (visti.includes(suite)) return { errore: suite + ' è indicata due volte.' };
    if (!/^[\w][\w./-]*$/.test(ramo)) return { errore: 'il nome del ramo di ' + suite + ' manca o non è valido.' };
    visti.push(suite);
    rami[suite] = ramo;
  }
  return { rami };
}
/* Le suite che non sono al main, per i messaggi: «logica-lab: ramo». */
const diversi = rami => SUITE.filter(s => rami[s] !== 'main').map(s => s + ': ' + rami[s]);

module.exports = { SUITE, leggiRami, diversi };
