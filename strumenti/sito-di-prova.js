/* Sito di prova del nucleo, https://profped.github.io/ (procedura nel README):

     node strumenti/sito-di-prova.js prepara   ../profped.github.io [ramo del nucleo, di solito main] [suite=ramo …]
     node strumenti/sito-di-prova.js controlla ../profped.github.io [online]
     node strumenti/sito-di-prova.js svuota    ../profped.github.io

   Servono i repo logica-lab, labirinti, circuiti e suite-dashboard nella cartella accanto; per «controlla» anche Playwright.
   prepara:   riempie la cartella con suite e dashboard (dal loro main su GitHub, o dal ramo indicato con «logica-lab=nome-del-ramo») e con il ramo del nucleo scelto (già caricato su GitHub).
              Nella copia, e solo lì, sostituisce gli indirizzi, aggiunge l'etichetta «PROVA» ed esclude le pagine dai motori di ricerca.
   controlla: apre tutte le pagine della cartella o, con «online», le stesse pagine pubblicate.
   svuota:    lascia una sola pagina, «Nessuna prova in corso».
   Non pubblica nulla: commit e push si fanno a parte, nel repo di prova. Le suite e il nucleo non vengono modificati.
   Esce con 0 se tutto va bene, 1 se una pagina non va, 2 se non può partire. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const { SUITE, leggiRami, diversi } = require('./rami.js');

const NUCLEO = path.resolve(__dirname, '..');
const ACCANTO = path.dirname(NUCLEO);
const HOME = ['logica-lab/index.html', 'labirinti/index.html', 'circuiti/index.html'];
const SITO_VERO = 'https://prof-pedrelli.github.io';
const SITO_PROVA = 'https://profped.github.io';
const REPO_PROVA = /[/:]profped\/profped\.github\.io(\.git)?$/;
/* Documenti, test e strumenti: alle pagine non servono. */
const ESCLUSI = [/\.md$/, /\.test\.js$/, /(^|\/)(tools|strumenti|docs)\//, /(^|\/)\.[^/]+$/, /^(package(-lock)?\.json|netlify\.toml)$/];
const TESTI = ['.html', '.js', '.css', '.json', '.svg', '.txt'];
const TIPI = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2'
};
const NOINDEX = '<meta name="robots" content="noindex, nofollow">';

function fermati(motivo) { console.error('FERMO: ' + motivo); process.exit(2); }
function git(repo, ...args) {
  try { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
  catch (e) { return fermati('git ' + args.join(' ') + ' in ' + path.basename(repo) + ': ' + String(e.stderr || e.message).trim()); }
}
function elenca(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name === '.git') return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? elenca(p, base) : [path.relative(base, p).split(path.sep).join('/')];
  });
}
const html = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const data = opzioni => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...opzioni }).format(new Date());

/* ---------- La cartella del repo di prova ---------- */
/* Viene svuotata: per sicurezza si accetta solo un clone del repo di prova, senza lavori in sospeso. */
function controllaCartella(cartella) {
  if (!fs.existsSync(path.join(cartella, '.git'))) fermati(cartella + ' non è un clone di profped/profped.github.io.');
  if (!REPO_PROVA.test(git(cartella, 'remote', 'get-url', 'origin'))) fermati(cartella + ' è il clone di un altro repo.');
}
function pulisci(cartella) {
  controllaCartella(cartella);
  if (git(cartella, 'status', '--porcelain')) fermati(cartella + ' ha modifiche non ancora in un commit.');
  fs.readdirSync(cartella).filter(n => n !== '.git').forEach(n => fs.rmSync(path.join(cartella, n), { recursive: true, force: true }));
  fs.writeFileSync(path.join(cartella, '.nojekyll'), '');
}
function pagina(titolo, corpo) {
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${NOINDEX}
  <title>${titolo}</title>
  <style>
    body { max-width: 40rem; margin: 0 auto; padding: 2rem 1rem 5rem; font: 1.1rem/1.5 system-ui, sans-serif; color: #1d2433; background: #fff; }
    a { color: #1a4fa3; } li { margin: .4rem 0; }
  </style>
</head>
<body>
  <h1>${titolo}</h1>
${corpo}
</body>
</html>
`;
}

/* ---------- prepara ---------- */
/* Scarica un ramo da GitHub e ne estrae i file; restituisce il commit. */
function estrai(repo, ramo, dove, temp) {
  const dir = path.join(ACCANTO, repo);
  if (!fs.existsSync(path.join(dir, '.git'))) fermati('manca il repo ' + repo + ' nella cartella accanto.');
  git(dir, 'fetch', '--quiet', 'origin', '+refs/heads/' + ramo + ':refs/remotes/origin/' + ramo);
  const rif = 'refs/remotes/origin/' + ramo;
  const tar = path.join(temp, repo + '.tar');
  git(dir, 'archive', '--format=tar', '-o', tar, rif);
  fs.mkdirSync(dove, { recursive: true });
  execFileSync('tar', ['-xf', tar, '-C', dove]);
  return git(dir, 'rev-parse', '--short', rif);
}
function etichetta(testo) {
  return '<div id="etichetta-prova" role="note" style="position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:2147483647;' +
    'pointer-events:none;box-sizing:border-box;width:max-content;max-width:100vw;margin:0;padding:.15rem .7rem;border-radius:.5rem .5rem 0 0;' +
    'background:#ffd400;color:#000;font:700 14px/1.4 system-ui,sans-serif;text-align:center;overflow-wrap:anywhere">' + html(testo) + '</div>';
}
/* Sostituisce una volta sola, e si ferma se il punto non c'è: una pagina senza etichetta non deve uscire. */
function inserisci(testo, punto, aggiunta, nome) {
  const dove = punto === '</body>' ? testo.lastIndexOf(punto) : testo.indexOf(punto);
  if (dove < 0) fermati('in ' + nome + ' manca ' + punto + '.');
  return testo.slice(0, dove) + aggiunta + '\n' + testo.slice(dove);
}
function adatta(radice, testoEtichetta) {
  elenca(radice).forEach(nome => {
    const file = path.join(radice, nome);
    if (!TESTI.includes(path.extname(nome))) return;
    const prima = fs.readFileSync(file, 'utf8');
    let dopo = prima.split(SITO_VERO).join(SITO_PROVA);
    if (nome.endsWith('.html')) {
      if (!dopo.includes(NOINDEX)) dopo = inserisci(dopo, '</head>', '  ' + NOINDEX, nome);
      dopo = inserisci(dopo, '</body>', etichetta(testoEtichetta), nome);
    }
    if (dopo !== prima) fs.writeFileSync(file, dopo);
  });
  const rimasti = elenca(radice).filter(n => fs.readFileSync(path.join(radice, n)).includes('prof-pedrelli.github.io'));
  if (rimasti.length) fermati('indirizzi del sito vero rimasti in: ' + rimasti.join(', '));
}
function prepara(cartella, ramo, rami) {
  controllaCartella(cartella);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'sito-di-prova-'));
  process.on('exit', () => fs.rmSync(temp, { recursive: true, force: true }));
  const copia = path.join(temp, 'copia');
  const commit = [['nucleo', ramo], ...SUITE.map(s => [s, rami[s]])].map(([repo, r]) => {
    const dove = path.join(copia, repo);
    const c = estrai(repo, r, dove, temp);
    elenca(dove).filter(n => ESCLUSI.some(e => e.test(n))).forEach(n => fs.rmSync(path.join(dove, n)));
    return { repo, ramo: r, commit: c };
  });
  const quando = data({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ore ' + data({ hour: '2-digit', minute: '2-digit' });
  fs.writeFileSync(path.join(copia, 'index.html'), pagina('Sito di prova', `  <p>Copia delle suite per provare il nucleo. <strong>Non è il sito per le lezioni</strong>: qui le cose possono cambiare o non funzionare.</p>
  <p><a href="${SITO_PROVA}/suite-dashboard/">Apri la palestra di prova</a></p>
  <p>Preparata ${html(quando)}, con:</p>
  <ul>
${commit.map(c => `    <li>${c.repo}: ramo ${html(c.ramo)}, commit ${c.commit}</li>`).join('\n')}
  </ul>`));
  adatta(copia, 'PROVA · ' + [ramo, ...diversi(rami)].join(' · ') + ' · ' + data({ weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + data({ hour: '2-digit', minute: '2-digit' }));
  /* La cartella si svuota solo adesso: se qualcosa non va prima, resta com'era. */
  pulisci(cartella);
  fs.cpSync(copia, cartella, { recursive: true });
  commit.forEach(c => console.log(c.repo + ': ' + c.ramo + ' ' + c.commit));
  console.log('Pronta: ' + elenca(cartella).length + ' file in ' + cartella + '. Ora «controlla».');
}

/* ---------- svuota ---------- */
function svuota(cartella) {
  pulisci(cartella);
  const vuota = pagina('Nessuna prova in corso', '  <p>Questo indirizzo serve a provare le suite prima di pubblicarle.</p>\n' +
    '  <p>Le attività per allenarsi sono nella <a href="' + SITO_VERO + '/suite-dashboard/">Palestra di logica</a>.</p>');
  /* GitHub Pages mostra 404.html a chi apre un vecchio collegamento a una pagina di prova. */
  ['index.html', '404.html'].forEach(n => fs.writeFileSync(path.join(cartella, n), vuota));
  console.log('Svuotata: resta «Nessuna prova in corso».');
}

/* ---------- controlla ---------- */
async function controlla(cartella, online) {
  controllaCartella(cartella);
  const pagine = elenca(cartella).filter(n => n.endsWith('.html'));
  if (!pagine.includes('suite-dashboard/index.html')) fermati('nella cartella non c\'è una prova: prima «prepara».');
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { fermati('manca Playwright.'); }
  const attesa = /<div id="etichetta-prova"[^>]*>([^<]*)</.exec(fs.readFileSync(path.join(cartella, 'index.html'), 'utf8'))[1];
  const proxy = online && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const browser = await chromium.launch({ proxy });
  const guai = [];
  const coda = [...pagine];
  async function apri(nome) {
    const errori = [];
    const contesto = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await contesto.route('**/*', rotta => {
      const url = new URL(rotta.request().url());
      if (url.origin !== SITO_PROVA) { errori.push('chiede un indirizzo esterno: ' + url.href); return rotta.abort(); }
      if (online) return rotta.continue();
      const file = path.join(cartella, decodeURIComponent(url.pathname));
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return rotta.fulfill({ status: 404, body: '' });
      return rotta.fulfill({ body: fs.readFileSync(file), contentType: TIPI[path.extname(file)] || 'application/octet-stream' });
    });
    const p = await contesto.newPage();
    p.on('pageerror', e => errori.push('errore: ' + e.message));
    p.on('response', r => { if (r.status() >= 400) errori.push(r.status() + ': ' + r.url()); });
    p.on('requestfailed', r => { if (r.url().startsWith(SITO_PROVA)) errori.push('non caricato: ' + r.url()); });
    p.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errori.push('console: ' + m.text()); });
    try {
      await p.goto(SITO_PROVA + '/' + nome, { waitUntil: 'load' });
      await p.waitForTimeout(400);                          // alcune parti si montano subito dopo il caricamento
      const v = await p.evaluate(() => {
        const e = document.getElementById('etichetta-prova');
        const link = [...document.querySelectorAll('a[href]')];
        return {
          etichetta: e && e.getClientRects().length ? e.textContent : '',
          noindex: !!document.querySelector('meta[name="robots"][content*="noindex"]'),
          fuori: link.filter(a => /^https?:$/.test(a.protocol) && a.origin !== location.origin).map(a => a.href),
          tutte: link.filter(a => a.textContent.trim() === 'Tutte le suite').map(a => a.href).join()
        };
      });
      const e = v.etichetta;
      if (e !== attesa) errori.push(e ? 'è una versione diversa: «' + e + '» invece di «' + attesa + '»' : 'manca l\'etichetta «PROVA»');
      if (!v.noindex) errori.push('non è esclusa dai motori di ricerca');
      if (v.fuori.length) errori.push('collegamenti fuori dal sito di prova: ' + v.fuori.join(', '));
      const dash = HOME.includes(nome) ? SITO_PROVA + '/suite-dashboard/' : '';
      if (v.tutte !== dash) errori.push('«Tutte le suite»: atteso ' + (dash || 'nessuno') + ', trovato ' + (v.tutte || 'nessuno'));
    } catch (e) { errori.push(e.message.split('\n')[0]); }
    await contesto.close();
    if (errori.length) guai.push(nome + ': ' + [...new Set(errori)].slice(0, 4).join(' | '));
  }
  await Promise.all(Array.from({ length: 4 }, async () => { while (coda.length) await apri(coda.shift()); }));
  await browser.close();
  guai.sort().forEach(g => console.log('    - ' + g));
  console.log((guai.length ? 'KO: ' : 'Tutto a posto: ') + pagine.length + ' pagine ' + (online ? 'online' : 'nella cartella') + ', «' + attesa + '»' +
    (guai.length ? ', ' + guai.length + ' da guardare.' : '.'));
  process.exitCode = guai.length ? 1 : 0;
}

/* ---------- Avvio ---------- */
const [compito, dove, ...resto] = process.argv.slice(2);
const extra = resto[0] && !resto[0].includes('=') ? resto.shift() : undefined;
const letti = leggiRami(resto);
if (letti.errore) fermati(letti.errore);
if (!dove || (resto.length && compito !== 'prepara') || !['prepara', 'controlla', 'svuota'].includes(compito) || (compito === 'controlla' && extra && extra !== 'online')) {
  fermati('uso: node strumenti/sito-di-prova.js prepara|controlla|svuota <cartella del repo di prova> [ramo | online] [suite=ramo …]');
}
const cartella = path.resolve(dove);
if (compito === 'prepara') prepara(cartella, extra || 'main', letti.rami);
else if (compito === 'svuota') svuota(cartella);
else controlla(cartella, extra === 'online').catch(e => { console.error(e); process.exit(2); });
