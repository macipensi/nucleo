/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* Le sigle di suite e app, usate nei codici LLR1 e LLD2 (docs/formato-resoconto.md, docs/formato-dati.md).
   Ogni app nuova ha qui la sua riga, prima di essere pubblicata. Una sigla ha due caratteri (lettere maiuscole o cifre), è diversa da tutte
   le altre, anche tra suite, e non si cambia più: i codici già raccolti la contengono. Anche gli id delle app non si ripetono tra suite.
   Va caricato prima di activity-code.js. Funziona anche in Node. Test: node test/lezione-codici.test.js */
(function (root) {
  const SUITE = [
    { chiave: 'logicalab', sigla: 'LL', nome: 'Logica Lab', app: {
      'star-battle-errori': 'BE', 'star-battle-ultime-stelle': 'BU', 'hashi-errori': 'H1', 'hashi-errori-2-ponti': 'H2',
      'hashi-apertura': 'H3', 'hashi-completamento': 'H4', 'sudoku-errori': 'SE', 'sudoku-regioni': 'SR' } },
    { chiave: 'labirinti', sigla: 'LA', nome: 'Labirinti', app: {
      'trova-la-strada': 'LS', 'la-strada-piu-corta': 'LC', 'guida-il-robot': 'LR', 'trova-gli-errori': 'LE',
      'dal-labirinto-alla-mappa': 'LM', 'costruisci-il-labirinto': 'LB' } },
    { chiave: 'circuiti', sigla: 'CI', nome: 'Circuiti', app: { trainer: 'CT', connector: 'CC' } }
  ];
  const APP = Object.assign({}, ...SUITE.map(s => s.app));
  const una = prova => SUITE.filter(prova)[0] || null;
  const api = {
    SUITE, APP,
    perChiave: chiave => una(s => s.chiave === chiave),
    perSigla: sigla => una(s => s.sigla === sigla),
    /* La suite di un'app, dall'id. */
    perApp: id => una(s => !!s.app[id])
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.LogicaLab = root.LogicaLab || {}; root.LogicaLab.elencoSuite = api; }
})(typeof window !== 'undefined' ? window : globalThis);
