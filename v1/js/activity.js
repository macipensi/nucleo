/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo macipensi/nucleo. */
/* La lezione, una sola per tutte le suite che la usano; nel codice comune si chiama «attività».
   - Le suite stanno allo stesso indirizzo: la lezione è in un archivio comune (chiave, orari, avatar), insieme all'elenco delle suite che la
     usano, con i nomi delle loro app. Sessioni, partite, progressi e tema restano sotto la chiave di ogni suite.
   - Una suite la usa se carica questi file e ha `lezioneComune: true` in suite.js (lo legge anche settings.js). Dalla prima volta che si apre
     in un browser è nell'elenco: da lì in poi la lezione unisce e cancella anche i suoi dati. Le suite non in elenco non si toccano.
   Con o senza chiave la lezione è la stessa cosa: session.js segna con il suo id le sessioni fatte finché è aperta e mostra
   solo quelle; partite a metà e progressi stanno in chiavi a parte (vedi progress.js); remove() cancella tutto, in tutte le suite.
   - Con la chiave (lesson-key.js) si apre con start(); senza, da sola con la prima sessione: open().
   - Dura 1 ora, prorogabile a 2 (default-lesson.js). Alla scadenza non interrompe chi lavora.
   - CHIUSURA: si riconosce perché la scheda del browser non ricorda più la lezione (sessionStorage). Ricaricare, cambiare app
     o restare fermi non sono una chiusura; nemmeno aprire una seconda scheda con la prima ancora aperta.
   - Alla riapertura: senza chiave si riprende; con la chiave va reinserita (la pagina resta «bloccata»: current() è null);
     se intanto è scaduta si cancella.
   - Una lezione scaduta si cancella anche quando si torna dopo più di 10 minuti fermi o in un altro giorno: ended().
   - Una lezione con chiave lasciata aperta resta da parte fino alla scadenza: ci si rientra con la stessa chiave.
   Va caricato dopo ui.js e lesson-key.js, prima di progress.js e delle app: decide appena la pagina si apre.
   Test: node test/activity.test.js e node test/lezione-suite.test.js */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.activity = (function () {
  const QUI = LogicaLab.suite || {};
  const KEY = 'palestra.lezione.v1';                // { v: 1, current: id | null, items: [...] }; `current` lo legge anche settings.js
  const TAB_KEY = 'palestra.lezione.tab';           // sessionStorage: la lezione di questa scheda
  const SUITE_KEY = 'palestra.suite.v1';            // { chiave: { nome, chiaveFile, app: { id: { nome, serie } } } }: le suite che usano la lezione
  const SESSIONI = '.sessions.v2';                  // di session.js, dopo la chiave della suite: si cancellano o si spostano quelle di una lezione
  const TEMA = '.tema.v1';                          // di settings.js: { id, at, activity }
  const DATI = ['.progress.v1', '.game.v1'];        // di progress.js; durante una lezione hanno in fondo «:id»
  const MIN = 60 * 1000;
  const DURATA = 60 * MIN, FERMO = 10 * MIN, RISPOSTA_MS = 250;
  const SEGNI = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  let bloccata = false;                             // c'è una lezione, ma questa pagina non ci può ancora entrare
  let nota = null;                                  // la lezione che questa pagina conosce

  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignora */ } }
  function read() {
    const db = get(KEY);
    return db && db.v === 1 && Array.isArray(db.items) ? db : { v: 1, current: null, items: [] };
  }
  function write(db) { set(KEY, db); nota = db.current; }
  function find(db, id) { return id ? db.items.find(x => x.id === id) || null : null; }
  function setTab(id) { try { if (id) sessionStorage.setItem(TAB_KEY, id); else sessionStorage.removeItem(TAB_KEY); } catch (e) { /* ignora */ } }
  function tab() { try { return sessionStorage.getItem(TAB_KEY); } catch (e) { return null; } }

  /* ---------- Le suite che usano la lezione ---------- */
  function elenco() { const e = get(SUITE_KEY); return e && typeof e === 'object' && !Array.isArray(e) ? e : {}; }
  const chiavi = () => Object.keys(elenco());
  /* Una suite dell'elenco: { chiave, nome, chiaveFile, app }. */
  function suite(chiave) { return Object.assign({ chiave: chiave, nome: chiave, chiaveFile: chiave, app: {} }, elenco()[chiave]); }
  function altre() { return chiavi().filter(k => k !== QUI.chiave).map(suite); }
  /* Questa suite entra nell'elenco, con i nomi delle sue app come nei tasselli della Home. La prima volta si toglie ciò che aveva
     salvato prima di usare la lezione comune: sessioni, partite, progressi e dati delle prove. Le impostazioni restano. */
  function registra() {
    const e = elenco(), prima = e[QUI.chiave];
    if (!prima) {
      const via = [SESSIONI, '.session.v1', '.activity.v1', '.lesson.v1', '.misure.v1', '.misure.viste.v1'].map(x => QUI.chiave + x);
      const tutte = [];
      try { for (let i = 0; i < localStorage.length; i++) tutte.push(localStorage.key(i)); } catch (x) { /* ignora */ }
      tutte.filter(k => via.indexOf(k) >= 0 || DATI.some(d => k === QUI.chiave + d || k.indexOf(QUI.chiave + d + ':') === 0)).forEach(del);
    }
    const app = Object.assign({}, prima && prima.app);
    (LogicaLab.apps || []).forEach(function (a) {
      const g = (LogicaLab.gruppi || []).filter(x => x.id === a.gruppo)[0];
      app[a.id] = { nome: a.breve || a.title || a.id, serie: g ? g.titolo : '' };
      /* Il simbolo, per la striscia del resoconto (certificate.js): il logo con il suo indirizzo intero, perché la legge anche un'altra suite. */
      if (a.icon) app[a.id].icon = a.icon;
      const radice = typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.root;
      if (a.logo && radice && typeof location !== 'undefined') app[a.id].logo = new URL(radice + 'shared/loghi/' + a.logo, location.href).href;
    });
    const voce = { nome: QUI.nome, chiaveFile: QUI.chiaveFile, app: app };
    if (JSON.stringify(voce) === JSON.stringify(prima)) return;
    e[QUI.chiave] = voce;
    set(SUITE_KEY, e);
  }

  /* ---------- Sessioni, partite e progressi di una lezione ---------- */
  function archivio(k) { const s = get(k + SESSIONI); return s && Array.isArray(s.sessions) ? s : { sessions: [], last: null }; }
  /* Le sessioni di una lezione, di tutte le suite, come sono salvate (servono anche al codice del resoconto). */
  function sessions(id) { return [].concat(...chiavi().map(k => archivio(k).sessions.filter(x => x.activity === id))); }
  function sessionIds(id) { return sessions(id).map(s => s.id); }
  function sessionData(id) { return sessions(id); }

  /* I nomi scritti nella sessione più recente che ne ha. */
  function who(id) {
    const s = sessions(id).filter(x => (x.name || '').trim()).sort((a, b) => b.lastActive - a.lastActive)[0];
    return s ? { name: s.name.trim(), pair: !!(s.pair && s.names && s.names[0].trim() && s.names[1].trim()) } : { name: '', pair: false };
  }

  const chiaveDati = (base, id) => (id ? base + ':' + id : base);
  /* Partite e progressi passano da una lezione (o da prima della lezione: da = null) a un'altra. Quelli già presenti restano. */
  function moveData(da, a) {
    chiavi().forEach(function (k) {
      DATI.forEach(function (d) {
        const v = get(chiaveDati(k + d, da));
        if (v) set(chiaveDati(k + d, a), Object.assign(v, get(chiaveDati(k + d, a))));
        del(chiaveDati(k + d, da));
      });
      const t = get(k + TEMA);
      if (t && (t.activity || null) === da) { t.activity = a; set(k + TEMA, t); }
    });
  }

  /* ---------- Il numero degli allenamenti ----------
     «Allenamento N»: N conta le sessioni della lezione, di tutte le suite. numero() dice il prossimo, numero(true) lo prende (session.js). */
  function numero(prendi) {
    const a = current();
    if (!a) return 1;
    const n = Math.max(a.n || 0, sessions(a.id).length) + 1;
    if (prendi) update(x => { x.n = n; });
    return n;
  }
  /* Unendo due allenamenti i numeri si ripeterebbero: i titoli automatici si rifanno, in ordine di inizio. */
  function rinumera(id) {
    const ordine = sessions(id).sort((x, y) => (x.startedAt || 0) - (y.startedAt || 0)).map(x => x.id);
    chiavi().forEach(function (k) {
      const s = archivio(k);
      let cambiato = false;
      s.sessions.forEach(function (x) {
        if (x.activity !== id || !x.titleAuto) return;
        const t = String(x.title).replace(/^Allenamento \d+/, 'Allenamento ' + (ordine.indexOf(x.id) + 1));
        if (t !== x.title) { x.title = t; cambiato = true; }
      });
      if (cambiato) set(k + SESSIONI, s);
    });
    return ordine.length;
  }

  /* L'ultimo segno di vita: un gesto sulla pagina (seenAt) o il lavoro in una sessione. */
  function lastActive(a) { return sessions(a.id).reduce((t, s) => Math.max(t, s.lastActive || 0), a.seenAt); }

  /* ---------- Lezione in corso ---------- */
  function vera() { const db = read(); return find(db, db.current); }
  function current() { return bloccata ? null : vera(); }
  function currentId() { const a = current(); return a ? a.id : null; }
  function list() { return read().items.slice(); }
  /* Cambia la lezione in corso rileggendo l'archivio: due schede non si sovrascrivono. */
  function update(fn) {
    if (bloccata) return false;
    const db = read(), a = find(db, db.current);
    if (!a) return false;
    fn(a);
    write(db);
    return true;
  }

  function newId() {
    let s = '';
    for (let i = 0; i < 8; i++) s += SEGNI[Math.floor(Math.random() * SEGNI.length)];
    return s;
  }
  function enter(db, a) {
    db.current = a.id;
    bloccata = false;
    write(db);
    setTab(a.id);
    return a;
  }
  function create(k, now) {
    const db = read();
    const a = { id: newId(), code: k ? k.code : null, classe: k ? k.classe : null, startedAt: now, endsAt: now + DURATA, seenAt: now,
      asked: false, avatar: null, size: 'normale', check: false };
    db.items.push(a);
    return enter(db, a);
  }

  /* La lezione senza chiave: parte con la prima sessione e tiene la partita già cominciata. */
  function open(now) {
    if (current()) return current();
    const a = create(null, now || Date.now());
    moveData(null, a.id);
    return a;
  }

  /* Entra con la chiave. Chi chiama ricarica poi la pagina. Risposte:
     { ok: false, messaggio } chiave non valida; { ok: true, activity, uguale? } fatto;
     { ok: true, chiedi: { startedAt, name, pair } } c'è già un allenamento senza chiave: va richiamata con unisci = true
     (le sue sessioni passano nella lezione con la chiave) o false (si cancella). */
  function start(testo, unisci, now) {
    now = now || Date.now();
    const K = LogicaLab.lessonKey, letta = K.parse(testo, now);
    if (!letta.ok) return letta;
    const gia = read().items.find(x => x.code === letta.code && now < x.endsAt);      // su questo computer vale fino alla fine
    const c = gia ? letta : K.check(testo, now);
    if (!c.ok) return c;
    const cur = vera();
    if (gia && cur && cur.id === gia.id) {
      const uguale = !bloccata;
      enter(read(), gia);
      return { ok: true, activity: gia, uguale: uguale };
    }
    const scaduta = !!cur && now >= cur.endsAt;
    const libera = cur && !cur.code && !scaduta && sessionIds(cur.id).length ? cur : null;
    if (libera && unisci === undefined) {
      const w = who(libera.id);
      return { ok: true, chiedi: { startedAt: libera.startedAt, name: w.name, pair: w.pair } };
    }
    const a = gia ? enter(read(), gia) : create(c, now);
    if (libera && unisci) unite(libera, a.id);
    else if (cur && (scaduta || !cur.code)) remove(cur.id, scaduta);
    return { ok: true, activity: a };
  }
  /* L'allenamento senza chiave entra nella lezione a: sessioni, partite, avatar. */
  function unite(da, a) {
    chiavi().forEach(function (k) {
      const s = archivio(k);
      if (!s.sessions.some(x => x.activity === da.id)) return;
      s.sessions.forEach(x => { if (x.activity === da.id) x.activity = a; });
      set(k + SESSIONI, s);
    });
    moveData(da.id, a);
    const db = read(), l = find(db, a);
    if (!l.avatar) { l.avatar = da.avatar; l.size = da.size; }
    if (!l.sondaggio && da.sondaggio) l.sondaggio = da.sondaggio;      // «Come ho lavorato»
    l.n = rinumera(a);
    l.da = da.id;                                    // per misure.js: è la stessa lezione
    db.items = db.items.filter(x => x.id !== da.id);
    write(db);
  }

  /* Lascia da parte la lezione con chiave («Continua senza chiave»). */
  function leave() {
    const db = read();
    db.current = null;
    bloccata = false;
    write(db);
    setTab(null);
  }

  /* Un gesto sulla pagina: il segno si riscrive al massimo ogni 5 secondi. */
  function seen(now) {
    now = now || Date.now();
    const a = current();
    if (a && now - a.seenAt >= 5000) update(x => { x.seenAt = now; });
    if (a) setTab(a.id);
  }

  /* Cancella una lezione in tutte le suite: sessioni, partite e progressi. Chi chiama ricarica la pagina.
     anchePrima = true toglie anche le partite e i progressi nati fuori dalla lezione, cioè prima della chiave: quando la lezione in corso si
     conclude o scade. Non quando scade una lezione lasciata da parte: potrebbero essere di chi si sta allenando adesso. */
  function remove(id, anchePrima) {
    chiavi().forEach(function (k) {
      const s = archivio(k);
      const via = s.sessions.filter(x => x.activity === id).map(x => x.id);
      if (via.length) {
        s.sessions = s.sessions.filter(x => x.activity !== id);
        if (via.indexOf(s.last) >= 0) s.last = null;
        set(k + SESSIONI, s);
      }
      DATI.forEach(d => { del(chiaveDati(k + d, id)); if (anchePrima) del(k + d); });
    });
    const db = read();
    db.items = db.items.filter(a => a.id !== id);
    if (db.current === id) db.current = null;
    write(db);
    if (anchePrima) { try { sessionStorage.removeItem('palestra.lezione.frasi'); } catch (e) { /* ignora */ } }     // testi scritti per il resoconto
    if (tab() === id) setTab(null);
  }

  /* Scaduta e abbandonata: più di 10 minuti fermi, o un altro giorno. */
  function abbandonata(a, now) {
    return now >= a.endsAt && (now - lastActive(a) > FERMO || new Date(a.startedAt).toDateString() !== new Date(now).toDateString());
  }
  function ended(now) { const a = current(); return !!a && abbandonata(a, now || Date.now()); }

  /* Che cosa fare quando si apre una pagina: 'nessuna' | 'continua' | 'finita' (cancellata) | 'verifica' (riaperta dopo una
     chiusura, o seconda scheda: lo dice verify). */
  function onOpen(now) {
    now = now || Date.now();
    registra();
    read().items.filter(a => a.id !== read().current && now >= a.endsAt).forEach(a => remove(a.id));
    const a = vera();
    nota = a ? a.id : null;
    if (!a) return 'nessuna';
    if (tab() === a.id) {
      if (abbandonata(a, now)) { remove(a.id, true); return 'finita'; }
      seen(now);
      return 'continua';
    }
    if (!a.code && now < a.endsAt) { seen(now); return 'continua'; }
    bloccata = true;
    return 'verifica';
  }

  /* Dopo 'verifica': aperta = un'altra scheda è già nella lezione. Risponde 'entra' (va ricaricata la pagina) | 'finita' | 'chiave'. */
  function resolve(aperta, now) {
    now = now || Date.now();
    const a = vera();
    if (!a) { bloccata = false; return 'finita'; }
    if (aperta) { enter(read(), a); return 'entra'; }
    if (now >= a.endsAt) { remove(a.id, true); bloccata = false; return 'finita'; }
    return 'chiave';
  }

  /* Le schede si parlano: chi è già nella lezione risponde a chi si apre. */
  let canale = null;
  function verify(fine) {
    const id = (vera() || {}).id;
    let deciso = false;
    const decidi = aperta => { if (!deciso) { deciso = true; fine(resolve(aperta)); } };
    if (canale) {
      canale.addEventListener('message', e => { if (e.data && e.data.presente === id) decidi(true); });
      canale.postMessage({ cerca: id });
    }
    setTimeout(() => decidi(false), RISPOSTA_MS);
  }

  let esito = null;
  if (typeof document !== 'undefined' && LogicaLab.ui) {
    if (window.BroadcastChannel) {
      canale = new BroadcastChannel('palestra.lezione');
      canale.addEventListener('message', e => { if (e.data && e.data.cerca && e.data.cerca === currentId()) canale.postMessage({ presente: e.data.cerca }); });
    }
    if (!QUI.lezioneComune) console.error('Lezione: in suite.js manca lezioneComune: true.');     // settings.js cercherebbe un'altra lezione
    esito = onOpen();
    if (LogicaLab.settings) LogicaLab.settings.applyGlobal();     // se la lezione è finita, il suo tema non vale più
    /* Con «Indietro» il browser può mostrare una pagina ferma a prima: se intanto la lezione è cambiata, si ricarica. */
    window.addEventListener('pageshow', e => { if (e.persisted && ((vera() || {}).id || null) !== nota) location.reload(); });
    /* Un'altra scheda ha aperto o chiuso una lezione: questa pagina riparte dai dati giusti, senza richiedere la chiave. */
    window.addEventListener('storage', function (e) {
      if (e.key !== KEY) return;
      const id = (vera() || {}).id || null;
      if (id === nota) return;
      if (!bloccata) setTab(id);
      location.reload();
    });
  }

  return { altre, suite, numero, start, open, leave, remove, current, currentId, list, who, sessionIds, sessionData, update, seen, ended, onOpen, resolve, verify,
    lastActive, DURATA, FERMO, esito: () => esito };
})();
