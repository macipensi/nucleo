/* Controlli da fare prima di unire una modifica del nucleo (procedura nel README):

     node strumenti/prova.js

   Servono i repo logica-lab, labirinti, circuiti e suite-dashboard nella cartella accanto, aggiornati al loro main, e Playwright.
   La dashboard non è una suite, ma carica il nucleo: qui si controlla insieme a loro.
   1. test di tutte le suite;
   2. ogni pagina delle suite si apre con il nucleo di questa cartella, senza errori, e «Tutte le suite» c'è solo nelle loro home;
   3. mini-giro: una sessione iniziata (in Circuiti anche con una prova svolta) si ritrova dopo aver ricaricato, anche passando da main al ramo e viceversa;
   4. elenco delle suite che usano i file cambiati, per REGISTRO.md.
   Le pagine si aprono al loro indirizzo vero, ma ogni file viene letto dal disco: i siti pubblicati non sono toccati.
   Esce con 0 se si può unire, 1 se qualcosa non va, 2 se i controlli non possono partire. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, execFileSync } = require('child_process');

const NUCLEO = path.resolve(__dirname, '..');
const ACCANTO = path.dirname(NUCLEO);
const SUITE = ['logica-lab', 'labirinti', 'circuiti', 'suite-dashboard'];
const SITO = 'https://prof-pedrelli.github.io';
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
const CON_CIRCUITI = [                                         // finestre proprie, più semplici
  /* Con la testata del nucleo si apre da sola la prima volta, prima della fine del caricamento; con quella di Circuiti no.
     Si chiude solo questa: se si apre un altro dialog, il giro deve fermarsi. */
  ['chiudere «Come si usa», se è aperto', async p => { if (await p.locator('#rules-dialog[open]').count()) await p.keyboard.press('Escape'); }],
  ['premere «Inizia una sessione»', p => p.click('#session-panel button:has-text("Inizia una sessione")')],
  ['scegliere l\'allenamento libero', p => p.check('input[name="sd-goal"][value="libera"]')],
  ['premere «Inizia»', p => p.click('[data-suite-modal] button[type="submit"]')]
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
  { pagina: 'circuiti/apps/01-breadboard-trainer/index.html', prefissi: ['circuiti.', 'circuit_suite_'], inizia: CON_CIRCUITI, prova: PROVA_TRAINER },
  { pagina: 'circuiti/apps/02-breadboard-connector/index.html', prefissi: ['circuiti.', 'circuit_suite_'], inizia: CON_CIRCUITI, prova: PROVA_CONNECTOR }
];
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
function controllaRepo() {
  if (path.basename(NUCLEO) !== 'nucleo') fermati('la cartella deve chiamarsi «nucleo»: i test di Logica Lab leggono ../nucleo.');
  SUITE.forEach(s => {
    const repo = path.join(ACCANTO, s);
    if (!fs.existsSync(path.join(repo, '.git'))) fermati('manca il repo ' + s + ' nella cartella accanto.');
    git(repo, 'fetch', '--quiet', 'origin', 'main');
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
  const file = SUITE.flatMap(s => {
    const t = trova(path.join(ACCANTO, s), '.test.js');
    if (!t.length) guai.push('nessun test trovato in ' + s);
    return t.map(f => ({ s, f }));
  });
  await inFila(file, Math.max(2, os.cpus().length - 1), ({ s, f }) => new Promise(fine => {
    execFile(process.execPath, [f], { cwd: path.join(ACCANTO, s), maxBuffer: 1 << 26 }, (err, out, stderr) => {
      if (err) guai.push(path.relative(ACCANTO, f) + '\n' + (out + stderr).split('\n').filter(r => r.trim() && !/^\s+at |^Node\.js/.test(r)).slice(-6).map(r => '      ' + r).join('\n'));
      fine();
    });
  }));
  return { titolo: 'Test: ' + SUITE.map(s => s + ' ' + file.filter(x => x.s === s).length).join(', ') + ' file', guai };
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
    const file = delNucleo ? path.join(stato.nucleo, p.slice('/nucleo/'.length)) : path.join(ACCANTO, p);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      stato.errori.push('file mancante: ' + p);
      return rotta.fulfill({ status: 404, body: '' });
    }
    return rotta.fulfill({ body: fs.readFileSync(file), contentType: TIPI[path.extname(file)] || 'application/octet-stream' });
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
  const pagine = SUITE.flatMap(s => trova(path.join(ACCANTO, s), '.html').map(f => ({ s, f })));
  await inFila(pagine, 4, async ({ s, f }) => {
    const stato = nuovoStato(NUCLEO);
    const nome = path.relative(ACCANTO, f).split(path.sep).join('/');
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
      const estranee = [...new Set([...prima.chiavi, ...dopo.chiavi])].filter(k => !g.prefissi.some(x => k.startsWith(x)));
      if (estranee.length) stato.errori.push('salva fuori da «' + g.prefissi.join('» e «') + '»: ' + estranee.join(', '));
      if (!dopo.dove.length) stato.errori.push('la sessione non è salvata nel browser');
    } catch (e) { stato.errori.push('non riesco a ' + passo + ' (' + e.message.split('\n')[0] + ')'); }
    await contesto.close();
    if (stato.errori.length) guai.push(g.pagina + ', da ' + da + ' a ' + a + ': ' + unaVolta(stato.errori));
  });
  return { titolo: 'Mini-giro: ' + prove.length + ' prove', guai };
}

/* ---------- 4. Suite da ricontrollare ---------- */
function daRicontrollare(usatiDa) {
  const nuovi = git(NUCLEO, 'ls-files', '--others', '--exclude-standard', '--', 'v1', 'v2');
  const cambiati = (git(NUCLEO, 'diff', '--name-only', 'origin/main', '--', 'v1', 'v2') + '\n' + nuovi).split('\n').filter(Boolean);
  if (!cambiati.length) return ['nessun file di v1/ o v2/ è cambiato'];
  return cambiati.map(f => {
    const chi = SUITE.filter(s => usatiDa[s].has(f));
    return f + ': ' + (chi.join(', ') || 'nessuna pagina lo carica all\'apertura, da verificare a mano');
  });
}

/* ---------- Tutto insieme ---------- */
(async () => {
  controllaRepo();
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { fermati('manca Playwright.'); }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nucleo-main-'));
  let browser;
  try {
    git(NUCLEO, 'archive', '--format=tar', '-o', path.join(temp, 'main.tar'), 'origin/main');
    execFileSync('tar', ['-xf', path.join(temp, 'main.tar'), '-C', temp]);
    browser = await chromium.launch();
    const usatiDa = Object.fromEntries(SUITE.map(s => [s, new Set()]));
    console.log('Controlli in corso: circa due minuti.');
    /* Prima il browser, poi i test: insieme si rallentano e le attese del mini-giro potrebbero scadere. */
    const esiti = [await apriPagine(browser, usatiDa), await miniGiro(browser, temp), await eseguiTest()];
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
