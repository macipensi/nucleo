/* Controlli da fare prima di unire una modifica del nucleo (procedura nel README):

     node strumenti/prova.js [suite=ramo …]

   Con «logica-lab=nome-del-ramo» quella suite si prova con un suo ramo, già su GitHub, invece che con il main: serve quando nucleo e suite
   cambiano insieme. I file del ramo si leggono da una copia temporanea: le cartelle delle suite non si toccano.
   Servono i repo logica-lab, labirinti, circuiti e suite-dashboard nella cartella accanto, aggiornati al loro main, e Playwright.
   La dashboard non è una suite, ma carica il nucleo: qui si controlla insieme a loro.
   1. test del nucleo e di tutte le suite;
   2. ogni pagina delle suite si apre con il nucleo di questa cartella, senza errori, e «Tutte le suite» c'è solo nelle loro home;
   3. mini-giro: una sessione iniziata (in Circuiti anche con una prova svolta) si ritrova dopo aver ricaricato, anche passando da main al ramo e viceversa;
   4. giro tra due suite: ingresso con la chiave, una sessione in Logica Lab e una in Labirinti, «Concludi e cancella»;
      e con ?demo nell'indirizzo i dati salvati non cambiano; in ogni suite «Concludi lezione» mostra il dialog voluto da suite.js, a passi o a schede,
      si apre e cancella (dove le schede sono spente si prova anche accendendole);
   5. elenco delle suite che usano i file cambiati, per REGISTRO.md.
   Le pagine si aprono al loro indirizzo vero, ma ogni file viene letto dal disco: i siti pubblicati non sono toccati.
   Esce con 0 se si può unire, 1 se qualcosa non va, 2 se i controlli non possono partire. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, execFileSync } = require('child_process');

const { SUITE, leggiRami, diversi } = require('./rami.js');

const NUCLEO = path.resolve(__dirname, '..');
const ACCANTO = path.dirname(NUCLEO);
const SITO = 'https://macipensi.github.io';
/* Le pagine con il collegamento «Tutte le suite»: in tutte le altre non deve esserci. */
const HOME = ['logica-lab/index.html', 'labirinti/index.html', 'circuiti/index.html'];
const TUTTE_LE_SUITE = SITO + '/suite-dashboard/';
/* I gesti per iniziare una sessione, passo per passo. */
const CON_IL_NUCLEO = [
  ['chiudere «Come si usa»', async p => { await p.locator('.ll-dialog').waitFor(); await p.keyboard.press('Escape'); }],   // si apre da sola la prima volta
  ['premere «Inizia una sessione»', p => p.click('.tiles__start')],
  ['scegliere l\'allenamento libero', async p => { await p.click('#sc-tab-3'); await p.locator('input[name="sc-goal"][value="libera"]').check({ force: true }); }],
  ['premere «Comincio»', p => p.click('#sc-ok')]
];
/* I gesti per svolgere una prova. Gli esercizi sono casuali: conta che la prova sia registrata, non che sia giusta. */
const PROVA_TRAINER = [['scegliere una risposta', p => p.click('[data-answer] >> nth=0')]];
const PROVA_CONNECTOR = [
  ['mettere un filo', async p => { await p.click('.bb-hole-group >> nth=0'); await p.click('.bb-hole-group >> nth=12'); }],
  ['premere «Verifica»', p => p.click('#btn-verify')]
];
/* `prefissi`: come cominciano le chiavi di ciò che la suite salva. Sono scritti qui apposta: non devono cambiare.
   `prova`: facoltativa; se c'è, dopo l'inizio della sessione si svolge una prova e si controlla che sia contata. */
const GIRI = [
  { pagina: 'logica-lab/apps/star-battle-errori/index.html', prefissi: ['logicalab.'], inizia: CON_IL_NUCLEO },
  { pagina: 'labirinti/apps/trova-la-strada/index.html', prefissi: ['labirinti.'], inizia: CON_IL_NUCLEO },
  { pagina: 'circuiti/apps/01-breadboard-trainer/index.html', prefissi: ['circuiti.', 'circuit_suite_'], inizia: CON_IL_NUCLEO, prova: PROVA_TRAINER },
  { pagina: 'circuiti/apps/02-breadboard-connector/index.html', prefissi: ['circuiti.', 'circuit_suite_'], inizia: CON_IL_NUCLEO, prova: PROVA_CONNECTOR }
];
/* I gesti di una lezione con la chiave, in Logica Lab e in ogni suite che usa la lezione comune. */
const ENTRA = [
  ['aprire «Impostazioni»', p => p.click('#ll-open-settings')],
  ['scrivere la chiave di lezione', async p => { await p.fill('#set-lezione', await p.evaluate(() => LogicaLab.lessonKey.build('2B'))); }],
  ['premere «Entra nella lezione»', async p => {
    await p.click('button:has-text("Entra nella lezione")');
    await p.click('.ll-dialog button:has-text("Ho capito")');                     // dopo che la pagina si è ricaricata
  }]
];
/* Concludere la lezione. Il dialog è a quattro passi oppure a schede: quale dei due deve comparire lo dice `concludiSchede` in suite.js
   della suite della pagina aperta, e qui si controlla che compaia proprio quello. */
const SCHEDA_CONFERMA = '#conc-scheda-conferma';
const CONCLUDI = [
  ['premere «Concludi lezione»', p => p.click('button:has-text("Concludi lezione")')],
  ['riconoscere il dialog di «Concludi lezione»', async p => {
    await p.locator(SCHEDA_CONFERMA + ', .ll-dialog h3:has-text("Passo 1")').first().waitFor();
    const attese = await p.evaluate(() => !!LogicaLab.suite.concludiSchede), viste = await p.locator(SCHEDA_CONFERMA).count() > 0;
    const nome = schede => (schede ? 'a schede' : 'a passi');
    if (viste !== attese) throw new Error('atteso il dialog ' + nome(attese) + ' (suite.js), compare quello ' + nome(viste));
  }],
  ['arrivare a «Concludi e cancella»', async p => {
    if (await p.locator(SCHEDA_CONFERMA).count()) return p.click(SCHEDA_CONFERMA);
    for (const n of [2, 3, 4]) {
      await p.click('.ll-dialog button:text-is("Avanti")');
      await p.locator('.ll-dialog h3:has-text("Passo ' + n + '")').waitFor();
    }
  }],
  ['premere «Concludi e cancella»', async p => {
    await p.click('button:has-text("Concludi e cancella")');
    await p.locator('.ll-dialog:has-text("Lezione conclusa")').waitFor();         // dopo che la pagina si è ricaricata
  }]
];
/* Le suite che lo dichiarano in suite.js (`lezioneComune`) condividono la lezione, salvata sotto `palestra.`. */
const COMUNE = 'palestra.';
const TIPI = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2'
};

function fermati(motivo) { console.error('FERMO: ' + motivo); process.exit(2); }
function git(repo, ...args) {
  try { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
  catch (e) { return fermati('git ' + args.join(' ') + ' in ' + path.basename(repo) + ': ' + String(e.stderr || e.message).trim()); }
}
function trova(dir, finale) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name === 'node_modules' || e.name === '.git') return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? trova(p, finale) : e.name.endsWith(finale) ? [p] : [];
  });
}
/* Esegue i lavori pochi alla volta, per non sovraccaricare il computer. */
async function inFila(lavori, quanti, esegui) {
  const coda = [...lavori];
  await Promise.all(Array.from({ length: quanti }, async () => { while (coda.length) await esegui(coda.shift()); }));
}

/* ---------- Prima di partire ---------- */
const letti = leggiRami(process.argv.slice(2));
if (letti.errore) fermati(letti.errore + ' Uso: node strumenti/prova.js [suite=ramo …]');
const RAMI = letti.rami;
/* Dove si leggono i file: accanto, oppure in una copia temporanea se si prova il ramo di una suite. */
let BANCO = ACCANTO;
function preparaBanco(temp) {
  if (!diversi(RAMI).length) return;
  BANCO = path.join(temp, 'banco');
  fs.mkdirSync(BANCO);
  fs.symlinkSync(NUCLEO, path.join(BANCO, 'nucleo'), 'dir');
  SUITE.forEach(s => {
    const qui = path.join(BANCO, s);
    if (RAMI[s] === 'main') fs.symlinkSync(path.join(ACCANTO, s), qui, 'dir');
    else estrai(path.join(ACCANTO, s), 'origin/' + RAMI[s], qui, temp);
  });
}
function estrai(repo, rif, dove, temp) {
  const tar = path.join(temp, 'copia.tar');
  git(repo, 'archive', '--format=tar', '-o', tar, rif);
  fs.mkdirSync(dove, { recursive: true });
  execFileSync('tar', ['-xf', tar, '-C', dove]);
  fs.rmSync(tar);
}
function controllaRepo() {
  if (path.basename(NUCLEO) !== 'nucleo') fermati('la cartella deve chiamarsi «nucleo»: i test di Logica Lab leggono ../nucleo.');
  SUITE.forEach(s => {
    const repo = path.join(ACCANTO, s);
    if (!fs.existsSync(path.join(repo, '.git'))) fermati('manca il repo ' + s + ' nella cartella accanto.');
    git(repo, 'fetch', '--quiet', 'origin', 'main');
    if (RAMI[s] !== 'main') {
      git(repo, 'fetch', '--quiet', 'origin', '+refs/heads/' + RAMI[s] + ':refs/remotes/origin/' + RAMI[s]);
      if (git(repo, 'merge-base', 'origin/' + RAMI[s], 'origin/main') !== git(repo, 'rev-parse', 'origin/main')) {
        fermati('il ramo ' + RAMI[s] + ' di ' + s + ' non contiene l\'ultimo main: va aggiornato prima.');
      }
      return;
    }
    if (git(repo, 'rev-parse', 'HEAD') !== git(repo, 'rev-parse', 'origin/main')) fermati(s + ' non è al suo main aggiornato.');
    if (git(repo, 'status', '--porcelain')) fermati(s + ' ha modifiche locali.');
  });
  git(NUCLEO, 'fetch', '--quiet', 'origin', 'main');
  if (git(NUCLEO, 'merge-base', 'HEAD', 'origin/main') !== git(NUCLEO, 'rev-parse', 'origin/main')) {
    fermati('il ramo non contiene l\'ultimo main del nucleo: va aggiornato prima.');
  }
}

/* ---------- 1. Test ---------- */
async function eseguiTest() {
  const guai = [];
  const dove = s => (s === 'nucleo' ? NUCLEO : path.join(BANCO, s));
  const chi = ['nucleo', ...SUITE];
  const file = chi.flatMap(s => {
    const t = trova(dove(s), '.test.js');
    if (!t.length) guai.push('nessun test trovato in ' + s);
    return t.map(f => ({ s, f }));
  });
  await inFila(file, Math.max(2, os.cpus().length - 1), ({ s, f }) => new Promise(fine => {
    execFile(process.execPath, [f], { cwd: dove(s), maxBuffer: 1 << 26 }, (err, out, stderr) => {
      if (err) guai.push(s + '/' + path.relative(dove(s), f) + '\n' + (out + stderr).split('\n').filter(r => r.trim() && !/^\s+at |^Node\.js/.test(r)).slice(-6).map(r => '      ' + r).join('\n'));
      fine();
    });
  }));
  return { titolo: 'Test: ' + chi.map(s => s + ' ' + file.filter(x => x.s === s).length).join(', ') + ' file', guai };
}

/* ---------- Pagine servite dal disco ---------- */
/* stato.nucleo è la cartella da usare come nucleo; stato.usati raccoglie i file del nucleo chiesti dalla pagina. */
async function apriContesto(browser, stato) {
  const contesto = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await contesto.route('**/*', rotta => {
    const url = new URL(rotta.request().url());
    if (url.origin !== SITO) { stato.errori.push('chiede un indirizzo esterno: ' + url.href); return rotta.abort(); }
    const p = decodeURIComponent(url.pathname);
    const delNucleo = p.startsWith('/nucleo/');
    if (delNucleo) stato.usati.add(p.slice('/nucleo/'.length));
    const file = delNucleo ? path.join(stato.nucleo, p.slice('/nucleo/'.length)) : path.join(BANCO, p);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      stato.errori.push('file mancante: ' + p);
      return rotta.fulfill({ status: 404, body: '' });
    }
    let corpo = fs.readFileSync(file);
    if (stato.schede && p.endsWith('/shared/js/suite.js')) corpo = corpo + '\n;LogicaLab.suite.concludiSchede = true;';
    if (stato.sondaggio && p.endsWith('/shared/js/suite.js')) corpo = corpo + '\n;LogicaLab.suite.sondaggio = true;';
    return rotta.fulfill({ body: corpo, contentType: TIPI[path.extname(file)] || 'application/octet-stream' });
  });
  const pagina = await contesto.newPage();
  pagina.setDefaultTimeout(5000);
  pagina.on('pageerror', e => stato.errori.push('errore: ' + e.message));
  pagina.on('console', m => {
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) stato.errori.push('console: ' + m.text());
  });
  return { contesto, pagina };
}
const nuovoStato = nucleo => ({ nucleo, errori: [], usati: new Set() });
const unaVolta = errori => [...new Set(errori)].slice(0, 4).join(' | ');

/* ---------- 2. Apertura ---------- */
async function apriPagine(browser, usatiDa) {
  const guai = [];
  const pagine = SUITE.flatMap(s => trova(path.join(BANCO, s), '.html').map(f => ({ s, f })));
  await inFila(pagine, 4, async ({ s, f }) => {
    const stato = nuovoStato(NUCLEO);
    const nome = path.relative(BANCO, f).split(path.sep).join('/');
    const { contesto, pagina } = await apriContesto(browser, stato);
    try {
      await pagina.goto(SITO + '/' + nome, { waitUntil: 'load' });
      await pagina.waitForTimeout(400);                      // alcune parti si montano subito dopo il caricamento
      const link = await pagina.evaluate(() => [...document.querySelectorAll('a')].filter(a => a.textContent.trim() === 'Tutte le suite').map(a => a.href));
      const attesi = HOME.includes(nome) ? TUTTE_LE_SUITE : '';
      if (link.join() !== attesi) stato.errori.push('«Tutte le suite»: ' + (attesi ? 'atteso un collegamento a ' + attesi : 'non deve esserci') + ', trovato ' + (link.join() || 'nessuno'));
    } catch (e) { stato.errori.push(e.message.split('\n')[0]); }
    await contesto.close();
    stato.usati.forEach(u => usatiDa[s].add(u));
    if (stato.errori.length) guai.push(nome + ': ' + unaVolta(stato.errori));
  });
  return { titolo: 'Apertura: ' + pagine.length + ' pagine', guai };
}

/* ---------- 3. Mini-giro ---------- */
async function miniGiro(browser, cartellaMain) {
  const guai = [];
  const versi = [['ramo', NUCLEO, 'ramo', NUCLEO], ['main', cartellaMain, 'ramo', NUCLEO], ['ramo', NUCLEO, 'main', cartellaMain]];
  const prove = GIRI.flatMap(g => versi.map(v => ({ g, v })));
  await inFila(prove, 3, async ({ g, v }) => {
    const [da, nucleoDa, a, nucleoA] = v;
    const stato = nuovoStato(nucleoDa);
    const { contesto, pagina } = await apriContesto(browser, stato);
    let passo = 'aprire la pagina';
    const leggi = () => pagina.evaluate(() => ({
      id: LogicaLab.session.list().map(s => s.id),
      inCorso: !!LogicaLab.session.summary(),
      prove: (LogicaLab.session.summary() || {}).total,
      chiavi: [...Object.keys(localStorage), ...Object.keys(sessionStorage)],
      comune: !!(LogicaLab.suite || {}).lezioneComune,
      dove: Object.keys(localStorage).filter(k => LogicaLab.session.list().some(s => localStorage.getItem(k).includes(s.id)))
    }));
    try {
      await pagina.goto(SITO + '/' + g.pagina, { waitUntil: 'load' });
      for (const [nome, fai] of [...g.inizia, ...(g.prova || [])]) { passo = nome; await fai(pagina); }
      passo = 'leggere la sessione';
      const prima = await leggi();
      stato.nucleo = nucleoA;
      passo = 'ricaricare la pagina';
      await pagina.reload({ waitUntil: 'load' });
      const dopo = await leggi();
      if (prima.id.length !== 1 || !prima.inCorso) stato.errori.push('la sessione non è partita');
      else if (dopo.id.join() !== prima.id.join() || !dopo.inCorso) stato.errori.push('dopo aver ricaricato la sessione non c\'è più');
      else if (g.prova && prima.prove !== 1) stato.errori.push('la prova svolta non è contata nella sessione');
      else if (g.prova && dopo.prove !== 1) stato.errori.push('dopo aver ricaricato la prova svolta non c\'è più');
      const estranee = [...new Set([...prima.chiavi, ...dopo.chiavi])].filter(k => ![...g.prefissi, ...(dopo.comune ? [COMUNE] : [])].some(x => k.startsWith(x)));
      if (estranee.length) stato.errori.push('salva fuori da «' + g.prefissi.join('» e «') + '»: ' + estranee.join(', '));
      if (!dopo.dove.length) stato.errori.push('la sessione non è salvata nel browser');
    } catch (e) { stato.errori.push('non riesco a ' + passo + ' (' + e.message.split('\n')[0] + ')'); }
    await contesto.close();
    if (stato.errori.length) guai.push(g.pagina + ', da ' + da + ' a ' + a + ': ' + unaVolta(stato.errori));
  });
  return { titolo: 'Mini-giro: ' + prove.length + ' prove', guai };
}

/* ---------- 4. Giro tra due suite ---------- */
/* Una lezione con la chiave in Logica Lab, poi una sessione in Labirinti nella stessa scheda, poi «Concludi e cancella».
   Finché le due suite non usano tutte e due la lezione comune, Labirinti resta fuori: la sua sessione non è della lezione e non si cancella.
   Quando la usano, la sessione è della stessa lezione, si può concludere da una o dall'altra e si cancella tutto. */
async function giroTraSuite(browser) {
  const guai = [];
  const [A, B] = GIRI;
  const nome = g => g.pagina.split('/')[0];
  async function giro(chiudi) {
    const stato = nuovoStato(NUCLEO);
    const { contesto, pagina } = await apriContesto(browser, stato);
    let passo = '', insieme = false;
    const vai = async g => { passo = 'aprire ' + nome(g); await pagina.goto(SITO + '/' + g.pagina, { waitUntil: 'load' }); };
    const fai = async (g, gesti) => { for (const [n, gesto] of gesti) { passo = n + ' in ' + nome(g); await gesto(pagina); } };
    const leggi = () => pagina.evaluate(() => ({
      comune: !!(LogicaLab.suite || {}).lezioneComune,
      lezione: LogicaLab.activity ? LogicaLab.activity.currentId() : null,
      sessioni: LogicaLab.session.list().map(s => s.activity)
    }));
    /* Dopo la chiusura le app creano una partita nuova: per riconoscere i dati di prima li si segna. */
    const DATI = /\.(sessions|game|progress)\.v\d+(:\w+)?$/;
    const segna = () => pagina.evaluate(re => Object.keys(localStorage).filter(k => new RegExp(re).test(k)).forEach(k => {
      localStorage.setItem(k, JSON.stringify(Object.assign(JSON.parse(localStorage.getItem(k)), { diPrima: true })));
    }), DATI.source);
    const salvato = g => pagina.evaluate(([pre, re]) => Object.keys(localStorage).filter(k => pre.some(x => k.startsWith(x)) && new RegExp(re).test(k)).filter(k => {
      const v = JSON.parse(localStorage.getItem(k));
      return v.sessions ? v.sessions.length : v.diPrima;
    }), [g.prefissi, DATI.source]);
    try {
      const [regole, ...inizia] = CON_IL_NUCLEO;
      await vai(A);
      await fai(A, [regole, ...ENTRA, ...inizia]);
      const a = await leggi();
      if (!a.lezione || a.sessioni.join() !== a.lezione) stato.errori.push('in ' + nome(A) + ' la sessione non fa parte della lezione');
      await vai(B);
      await fai(B, CON_IL_NUCLEO);
      const b = await leggi();
      insieme = a.comune && b.comune;
      if (b.sessioni.length !== 1) stato.errori.push('in ' + nome(B) + ' la sessione non è partita');
      if (insieme && (b.lezione !== a.lezione || b.sessioni[0] !== a.lezione)) stato.errori.push('in ' + nome(B) + ' la lezione non continua');
      if (!insieme && b.lezione === a.lezione) stato.errori.push('in ' + nome(B) + ' c\'è la lezione di ' + nome(A) + ', ma le due suite non la condividono');
      const chi = insieme && chiudi === B ? B : A;
      await vai(chi);
      await segna();
      await fai(chi, CONCLUDI);
      passo = 'leggere che cosa resta';
      /* Noto: senza la lezione comune resta la partita iniziata prima della chiave (sotto il nome senza lezione). */
      const restaA = (await salvato(A)).filter(k => a.comune || k !== 'logicalab.game.v1'), restaB = await salvato(B);
      if (restaA.length) stato.errori.push('dopo «Concludi e cancella» restano dati di ' + nome(A) + ': ' + restaA.join(', '));
      if (insieme && restaB.length) stato.errori.push('dopo «Concludi e cancella» restano dati di ' + nome(B) + ': ' + restaB.join(', '));
      if (!insieme && !restaB.some(k => k.includes('.sessions.'))) stato.errori.push('«Concludi e cancella» ha tolto la sessione di ' + nome(B) + ', che non è della lezione');
    } catch (e) { stato.errori.push('non riesco a ' + passo + ' (' + e.message.split('\n')[0] + ')'); }
    await contesto.close();
    if (stato.errori.length) guai.push('conclusa in ' + nome(insieme ? chiudi : A) + ': ' + unaVolta(stato.errori));
    return insieme;
  }
  const insieme = await giro(A);
  if (insieme) await giro(B);
  return { titolo: 'Giro tra due suite: ' + nome(A) + ' e ' + nome(B) + (insieme ? ', con la lezione comune' : ', ognuna per conto suo'), guai };
}

/* «Come ho lavorato»: si risponde a una domanda, poi il codice, reinserito nelle «Impostazioni», deve ridare la stessa risposta.
   Parte dal dialog «Concludi lezione» aperto e lascia tutto chiuso. */
const SONDAGGIO = ['rispondere a «Come ho lavorato» e reinserire il codice', async p => {
  await p.click('#conc-scheda-sondaggio');
  await p.click('input[name="conc-domanda-0"] >> nth=1');
  const codice = await p.locator('.conc-codice').textContent();
  await p.keyboard.press('Escape');
  await p.click('#ll-open-settings');
  await p.fill('#set-mio-codice', codice.toLowerCase());
  await p.click('button:has-text("Usa il codice")');
  if (!await p.locator('input[name="conc-domanda-0"] >> nth=1').isChecked()) throw new Error('il codice reinserito non ridà la stessa risposta');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
}];

/* ---------- «Concludi lezione» in ogni suite ---------- */
/* Una lezione con la chiave e una sessione, poi «Concludi e cancella» con il dialog che la suite ha davvero. Se è a schede si apre ogni scheda
   e si guarda che il resoconto sia largo 1200 px. Dove le schede sono spente si rifà anche accendendole per finta.
   Con le schede si accende per prova anche il sondaggio (`sondaggio: true` in suite.js). */
async function giroConcludi(browser) {
  const guai = [], provati = [];
  async function giro(g, accese) {
    const suite = g.pagina.split('/')[0];
    const stato = Object.assign(nuovoStato(NUCLEO), { schede: accese, sondaggio: true });
    const { contesto, pagina } = await apriContesto(browser, stato);
    let passo = 'aprire la pagina', schede = accese;
    const fai = async gesti => { for (const [n, gesto] of gesti) { passo = n; await gesto(pagina); } };
    const striscia = async () => { if (await pagina.locator('.conc-striscia').evaluate(c => c.width) !== 1200) stato.errori.push('il resoconto non è largo 1200 px'); };
    try {
      await pagina.goto(SITO + '/' + g.pagina, { waitUntil: 'load' });
      const [regole, ...inizia] = CON_IL_NUCLEO, [premi, riconosci, ...chiudi] = CONCLUDI;
      await fai([regole, ...ENTRA, ...inizia, ...(g.prova || [])]);
      if (!await pagina.evaluate(() => LogicaLab.session.list().length)) stato.errori.push('la sessione non è partita');
      schede = await pagina.evaluate(() => !!LogicaLab.suite.concludiSchede);
      provati.push(suite + (accese ? ' a schede accese per prova' : schede ? ' a schede' : ' a passi'));
      await fai([premi, riconosci]);
      if (schede) {
        passo = 'guardare la scheda «Sessioni»';
        await striscia();
        for (const scheda of ['lezione', 'dati', 'conferma']) {
          passo = 'aprire la scheda «' + scheda + '»';
          await pagina.click('#conc-scheda-' + scheda);
          if (scheda === 'lezione') await striscia();
        }
        await fai([SONDAGGIO, premi, riconosci]);
      }
      await fai(chiudi);
      if (await pagina.evaluate(() => LogicaLab.session.list().length)) stato.errori.push('dopo «Concludi e cancella» la sessione resta');
    } catch (e) { stato.errori.push('non riesco a ' + passo + ' (' + e.message.split('\n')[0] + ')'); }
    await contesto.close();
    if (stato.errori.length) guai.push(g.pagina + (accese ? ', schede accese per prova' : '') + ': ' + unaVolta(stato.errori));
    return schede;
  }
  for (const g of GIRI.slice(0, 3)) if (!await giro(g, false)) await giro(g, true);
  return { titolo: '«Concludi lezione»: ' + provati.join(', '), guai };
}

/* ---------- Dimostrazione (?demo) ---------- */
/* Con qualcosa già salvato in tutte le app del mini-giro, si rifà tutto in dimostrazione, lezione con la chiave e «Concludi e cancella»
   compresi: alla fine ciò che era salvato deve essere identico. Poi «Esci». */
async function giroDimostrazione(browser) {
  const guai = [];
  const stato = nuovoStato(NUCLEO);
  const { contesto, pagina } = await apriContesto(browser, stato);
  let passo = '';
  /* Object.entries legge l'archivio vero, senza passare dai metodi che la dimostrazione sostituisce. */
  const veri = () => pagina.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  const vai = async (g, coda) => { passo = 'aprire ' + g.pagina; await pagina.goto(SITO + '/' + g.pagina + (coda || ''), { waitUntil: 'load' }); };
  const fai = async (g, gesti) => { for (const [n, gesto] of gesti) { passo = n + ' in ' + g.pagina; await gesto(pagina); } };
  try {
    const avviate = new Set();
    for (const g of GIRI) {                                // in ogni suite la sessione si inizia una volta sola
      const suite = g.pagina.split('/')[0];
      await vai(g);
      await fai(g, [...(avviate.has(suite) ? [g.inizia[0]] : g.inizia), ...(g.prova || [])]);
      avviate.add(suite);
    }
    await pagina.evaluate(() => sessionStorage.clear());
    const [A] = GIRI, [regole, ...inizia] = CON_IL_NUCLEO;
    await vai(A, '?demo');
    const prima = await veri();
    for (const g of GIRI) {
      await vai(g);
      const vede = await pagina.evaluate(() => ({ demo: !!LogicaLab.demo, sessioni: LogicaLab.session.list().length }));
      if (!vede.demo) stato.errori.push('in ' + g.pagina + ' la dimostrazione non continua');
      if (g === A && vede.sessioni) stato.errori.push('si vedono sessioni salvate');
      await pagina.locator('#ll-demo button').waitFor();
    }
    await vai(A);
    await fai(A, [...ENTRA, ...inizia, ...CONCLUDI]);
    passo = 'confrontare i dati salvati';
    if (await veri() !== prima) stato.errori.push('i dati salvati sono cambiati');
    passo = 'premere «Esci»';
    await pagina.keyboard.press('Escape');
    await Promise.all([pagina.waitForEvent('load'), pagina.click('#ll-demo button')]);
    const dopo = await pagina.evaluate(() => ({ demo: !!LogicaLab.demo, sessioni: LogicaLab.session.list().length,
      resti: Object.keys(sessionStorage).filter(k => k.startsWith('demo.')) }));
    if (dopo.demo || dopo.resti.length) stato.errori.push('dopo «Esci» la dimostrazione resta');
  } catch (e) { stato.errori.push('non riesco a ' + passo + ' (' + e.message.split('\n')[0] + ')'); }
  await contesto.close();
  if (stato.errori.length) guai.push(unaVolta(stato.errori));
  return { titolo: 'Dimostrazione: con ?demo i dati salvati non cambiano', guai };
}

/* ---------- 5. Suite da ricontrollare ---------- */
function daRicontrollare(usatiDa) {
  const nuovi = git(NUCLEO, 'ls-files', '--others', '--exclude-standard', '--', 'v1', 'v2');
  const cambiati = (git(NUCLEO, 'diff', '--name-only', 'origin/main', '--', 'v1', 'v2') + '\n' + nuovi).split('\n').filter(Boolean);
  if (!cambiati.length) return ['nessun file di v1/ o v2/ è cambiato'];
  const chi = f => SUITE.filter(s => usatiDa[s].has(f)).join(', ');
  const mai = cambiati.filter(f => !chi(f)), cartelle = [...new Set(mai.map(f => path.posix.dirname(f)))];
  return cambiati.filter(chi).map(f => f + ': ' + chi(f)).concat(cartelle.map(c => {
    const nomi = mai.filter(f => path.posix.dirname(f) === c).map(f => path.posix.basename(f));
    return c + '/ ' + (nomi.length > 12 ? '(' + nomi.length + ' file)' : nomi.join(', ')) + ': nessuna pagina li carica all\'apertura, da verificare a mano';
  }));
}

/* ---------- Tutto insieme ---------- */
(async () => {
  controllaRepo();
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { fermati('manca Playwright.'); }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nucleo-main-'));
  let browser;
  try {
    const nucleoMain = path.join(temp, 'main');
    estrai(NUCLEO, 'origin/main', nucleoMain, temp);
    preparaBanco(temp);
    browser = await chromium.launch();
    const usatiDa = Object.fromEntries(SUITE.map(s => [s, new Set()]));
    if (diversi(RAMI).length) console.log('Con questi rami delle suite: ' + diversi(RAMI).join(', ') + '. Le altre sono al main.');
    console.log('Controlli in corso: circa due minuti.');
    /* Prima il browser, poi i test: insieme si rallentano e le attese del mini-giro potrebbero scadere. */
    const esiti = [await apriPagine(browser, usatiDa), ...await Promise.all([miniGiro(browser, nucleoMain), giroTraSuite(browser), giroDimostrazione(browser), giroConcludi(browser)]), await eseguiTest()];
    esiti.forEach(e => {
      console.log((e.guai.length ? 'KO  ' : 'ok  ') + e.titolo);
      e.guai.sort().forEach(g => console.log('    - ' + g));
    });
    console.log('Suite da ricontrollare:');
    daRicontrollare(usatiDa).forEach(r => console.log('    ' + r));
    const sospeso = git(NUCLEO, 'status', '--porcelain');
    if (sospeso) console.log('Attenzione: ci sono modifiche non ancora in un commit. I controlli valgono per i file di adesso.');
    const bene = esiti.every(e => !e.guai.length);
    console.log(bene ? 'ESITO: tutto a posto.' : 'ESITO: non unire.');
    process.exitCode = bene ? 0 : 1;
  } finally {
    if (browser) await browser.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch(e => { console.error(e); process.exit(2); });
