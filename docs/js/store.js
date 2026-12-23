// Saved progress. Everything stays on this device in localStorage.
(function (g) {
  'use strict';
  const BJ = g.BJ, KEY = 'table-ready-v1', DAY = 864e5;
  const fresh = () => ({
    v: 1, made: Date.now(), xp: 0, game: 'blackjack', table: 'strip6', custom: null,
    prefs: { sound: true, speed: 1, coach: 'before', seats: 1, count: false, signals: false, goal: 30, hands: 160, min: 15 },
    levels: {}, cards: {}, days: {}, log: [], best: {}, free: null,
    play: { bank: 1000, hands: 0, dec: 0, ok: 0, cost: 0, hist: [1000] },
    games: Object.fromEntries(Object.entries(BJ.saves).map(([k, m]) => [k, m.fresh()])), // The blackjack data stays in the fields above, as in the first version.
  });
  const { num, word } = BJ.valid, GAMES = () => ['blackjack', ...Object.keys(BJ.saves)];
  // Rebuild a saved object from known fields only, so a damaged or edited backup cannot break the page.
  function clean(o) {
    const s = fresh();
    if (!o || typeof o !== 'object' || o.v !== 1) return null;
    s.made = num(o.made, s.made); s.xp = Math.max(0, num(o.xp, 0));
    if (o.game === 'blackjack' || Object.keys(BJ.saves).includes(o.game)) s.game = o.game;
    if (BJ.table(o.table) || o.table === 'custom') s.table = o.table;
    if (o.custom && typeof o.custom === 'object') {
      const c = o.custom;
      s.custom = { decks: [1, 2, 6, 8].includes(c.decks) ? c.decks : 6, h17: !!c.h17, das: !!c.das, ls: !!c.ls, rsa: !!c.rsa, peek: c.peek !== false, pay: [1.5, 1.2, 1].includes(c.pay) ? c.pay : 1.5, pen: 0.75 };
    }
    if (s.table === 'custom' && !s.custom) s.table = 'strip6';
    const p = o.prefs || {};
    s.prefs = { sound: p.sound !== false, speed: [0.5, 1, 1.6].includes(p.speed) ? p.speed : 1, coach: ['before', 'after', 'off'].includes(p.coach) ? p.coach : 'before', seats: [0, 1, 2].includes(p.seats) ? p.seats : 1, hands: [25, 80, 160, 0].includes(p.hands) ? p.hands : 160, min: [5, 10, 15, 25, 50, 100].includes(p.min) ? p.min : 15, count: !!p.count, signals: !!p.signals, goal: [15, 30, 60, 100].includes(p.goal) ? p.goal : 30 };
    for (const [k, l] of Object.entries(o.levels || {})) if (word(k) && l) s.levels[k] = { learn: !!l.learn, recent: (Array.isArray(l.recent) ? l.recent : []).slice(-20).map(x => x ? 1 : 0), stars: Math.min(3, Math.max(0, num(l.stars, 0) | 0)), best: num(l.best, 0), tries: num(l.tries, 0), at: num(l.at, 0) };
    for (const [k, c] of Object.entries(o.cards || {})) if (word(k) && c) s.cards[k] = { b: Math.min(5, Math.max(0, num(c.b, 0) | 0)), due: num(c.due, 0), n: num(c.n, 0), ok: num(c.ok, 0) };
    for (const [k, d] of Object.entries(o.days || {})) if (/^\d{4}-\d\d-\d\d$/.test(k) && d) {
      const x = s.days[k] = { n: num(d.n, 0), ok: num(d.ok, 0), g: {} };
      // Days from the first version have no split by game. All of their answers are blackjack.
      if (d.g && typeof d.g === 'object') { for (const id of GAMES()) if (Array.isArray(d.g[id])) x.g[id] = [num(d.g[id][0], 0), num(d.g[id][1], 0)]; } else x.g.blackjack = [x.n, x.ok];
    }
    s.log = (Array.isArray(o.log) ? o.log : []).slice(-400).filter(Boolean).map(e => ({ t: num(e.t, 0), g: GAMES().includes(e.g) ? e.g : 'blackjack', k: word(e.k, ''), id: word(e.id, ''), n: num(e.n, 0), ok: num(e.ok, 0), sec: num(e.sec, 0), net: num(e.net, 0), pass: !!e.pass }));
    for (const [k, v] of Object.entries(o.best || {})) if (word(k)) s.best[k] = num(v, 0);
    s.free = BJ.cleanFree ? BJ.cleanFree(o.free) : null;
    const saved = o.games && typeof o.games === 'object' ? o.games : {};
    for (const [k, m] of Object.entries(BJ.saves)) s.games[k] = m.clean(saved[k] && typeof saved[k] === 'object' ? saved[k] : {});
    const q = o.play || {};
    s.play = { bank: num(q.bank, 1000), hands: num(q.hands, 0), dec: num(q.dec, 0), ok: num(q.ok, 0), cost: num(q.cost, 0), hist: (Array.isArray(q.hist) ? q.hist : [1000]).slice(-300).map(x => num(x, 0)) };
    return s;
  }
  let S = null, broken = false;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = null; }
  if (!S) S = fresh();
  let timer = 0;
  const flush = () => { clearTimeout(timer); timer = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); broken = false; } catch (e) { broken = true; } };
  const save = () => { if (!timer) timer = setTimeout(flush, 150); };
  if (g.addEventListener) { g.addEventListener('pagehide', flush); g.document && document.addEventListener('visibilitychange', () => document.hidden && flush()); }

  const dayKey = t => { const d = new Date(t === undefined ? Date.now() : t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const GAPS = [0, 1, 3, 7, 16, 35];

  BJ.store = {
    get s() { return S; }, save, flush, get broken() { return broken; }, dayKey,
    rules: () => BJ.normRules(S.table === 'custom' ? Object.assign({ id: 'custom', name: 'My table' }, S.custom) : BJ.table(S.table)),
    level: id => S.levels[id] || (S.levels[id] = { learn: false, recent: [], stars: 0, best: 0, tries: 0, at: 0 }),
    xp(n) { S.xp += n; save(); },
    // One answered question. key identifies the fact for spaced review.
    answer(key, ok) {
      const d = S.days[dayKey()] || (S.days[dayKey()] = { n: 0, ok: 0, g: {} }), id = (key && BJ.gameOf(key)) || S.game, by = d.g[id] || (d.g[id] = [0, 0]);
      d.n++; by[0]++; if (ok) { d.ok++; by[1]++; }
      if (key) {
        const c = S.cards[key] || (S.cards[key] = { b: 0, due: 0, n: 0, ok: 0 }), now = Date.now();
        c.n++; if (ok) c.ok++;
        // A correct answer moves the fact up one step, but only when it was due. A mistake sends it back to the start.
        if (!ok) { c.b = 0; c.due = now; }
        else if (c.due <= now) { c.b = Math.min(5, c.b + 1); c.due = now + GAPS[c.b] * DAY - 36e5 * 6; }
      }
      save();
    },
    // The answers that are due for review, for one game or for all games.
    due: game => { const now = Date.now(); return Object.keys(S.cards).filter(k => S.cards[k].due <= now && S.cards[k].b < 6 && (!game || BJ.gameOf(k) === game)).sort((a, b) => S.cards[a].b - S.cards[b].b || S.cards[a].due - S.cards[b].due); },
    log(e) { S.log.push(Object.assign({ t: Date.now(), g: S.game, k: '', id: '', n: 0, ok: 0, sec: 0, net: 0, pass: false }, e)); if (S.log.length > 400) S.log.shift(); save(); },
    today: () => S.days[dayKey()] || { n: 0, ok: 0, g: {} },
    streak() {
      // Step through calendar days at noon, so a clock change cannot skip a day.
      let n = 0; const d = new Date(); d.setHours(12, 0, 0, 0);
      const hit = () => { const x = S.days[dayKey(d.getTime())]; return x && x.n >= Math.min(10, S.prefs.goal); }, back = () => d.setDate(d.getDate() - 1);
      if (!hit()) back();
      while (hit()) { n++; back(); }
      return n;
    },
    text: () => JSON.stringify(S),
    load(txt) { let o; try { o = clean(JSON.parse(txt)); } catch (e) { return false; } if (!o) return false; S = o; flush(); return true; },
    // Deletes the progress. The tables and the settings stay.
    reset() { const { prefs, table, custom, game, games } = S; S = Object.assign(fresh(), { prefs, table, custom, game }); for (const k in S.games) Object.assign(S.games[k], { prefs: games[k].prefs, rules: games[k].rules }); flush(); },
    clean,
  };
})(typeof window !== 'undefined' ? window : globalThis);
