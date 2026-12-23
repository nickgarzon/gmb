// The frame that the baccarat, craps and hold'em tables share: header, felt, dock, saving, options and the end of a session.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, { $ } = U, ST = () => BJ.store.s;
  const tables = [];

  // D describes one game:
  //   id, unit ('hand' or 'roll'), sit(prefs) -> { min, bank, about, busy }, exam -> the same values for the test
  //   start(T, saved), save(T) -> game fields for the saved session, felt(T) and dock(T) -> html, act(T, a, v), key(T, k)
  //   seat, sat, stood -> words for the report and the dialogs (a craps table has places, not seats)
  //   mid(T) -> text when a round is in play, options(T), report(T), broke(T) -> [title, text] or null
  BJ.makeLive = D => {
    let T = null;
    const prefs = () => ST().prefs, mine = () => ST().games[D.id].prefs, play = () => ST().games[D.id].play;
    const nap = ms => U.wait(U.calm() ? Math.min(ms, 120) : ms / (prefs().speed || 1));
    // "About" 160 hands: the exact number changes a little, as in a real session.
    const length = n => n ? Math.round(n * (0.92 + BJ.random() * 0.16)) : 0;
    const coach = () => T.free ? prefs().coach : 'off';

    function open(root, o) {
      const free = o.mode === 'free', s = o.resume, q = s || (free ? D.sit(mine()) : D.exam);
      T = { root, free, mode: o.mode, level: o.level, done: o.done, live: true, busy: false, over: false, min: q.min, bank: q.bank, buy: q.bank, busyness: q.busy, about: q.about || 0, target: length(q.about), hands: 0, dec: 0, ok: 0, cost: 0, sec: 0, t0: Date.now(), hist: [q.bank], miss: [], wrong: [], note: '', news: [] };
      if (s) for (const k of ['target', 'about', 'hands', 'bank', 'buy', 'dec', 'ok', 'cost', 'sec', 'hist', 'miss']) T[k] = s[k];
      D.start(T, s, L); if (T.crowd && !s) T.crowd.fill();
      if (!s) keep(); paint(); if (s) timeToStop();
      return { stop: () => { if (T) { T.live = false; T = null; } } };
    }
    const net = () => T.bank - T.buy;
    function keep() {
      if (!T || !T.free || T.over) return;
      const c = {}; for (const k of ['min', 'target', 'about', 'hands', 'bank', 'buy', 'dec', 'ok', 'cost']) c[k] = T[k];
      ST().games[D.id].free = Object.assign(c, { busy: T.busyness, sec: Math.round(T.sec + (Date.now() - T.t0) / 1000), hist: T.hist.slice(-400), miss: T.miss.slice(-200) }, T.crowd ? { people: T.crowd.save() } : {}, D.save(T));
      BJ.store.save();
    }

    // ---------- Drawing ----------
    function paint() {
      if (!T || !T.live) return;
      const n = T.free ? T.hands + (D.counted(T) ? 0 : 1) : T.dec, goal = T.free ? 0 : T.level.test.n;
      const text = T.free ? `${U.cap(D.unit)} ${n}${T.target ? ` of about ${T.about || T.target}` : ''}` : `${Math.min(T.dec, goal)} of ${goal} ${D.counts || 'decisions'}`;
      const part = T.free ? (T.target ? T.hands / T.target : 0) : T.dec / goal;
      const a = document.activeElement, q = a && T.root.contains(a) && a.dataset.a ? `[data-a="${a.dataset.a}"]${a.dataset.v !== undefined ? `[data-v="${a.dataset.v}"]` : ''}` : '';
      T.root.innerHTML = `<section class="tbl t-${D.id}"><header class="tbar"><button class="icb" data-a="leave" aria-label="Leave the table">${U.icon('close')}</button><div class="tprog"><span>${text}</span><i><b style="width:${Math.min(100, part * 100)}%"></b></i></div><button class="icb" data-a="opts" aria-label="Table options">${U.icon('gear')}</button></header>
        ${D.felt(T)}<p class="say" aria-live="polite">${[T.note, ...T.news].filter(Boolean).join(' ')}</p><div class="dock">${T.over ? '' : D.dock(T)}</div></section>`;
      if (q) { const e = $(q, T.root); if (e) e.focus({ preventScroll: true }); }
      if (D.painted) D.painted(T);
    }

    // ---------- Decisions and rounds ----------
    // One decision: key = the fact in the daily review, '' = no fact, null = do not count it as an answer. cost = what the mistake costs on average, text = the line in the report.
    function grade(key, ok, cost, text) {
      T.dec++; if (ok) T.ok++; else { T.cost += cost || 0; if (key) T.miss.push(key); if (text) T.wrong.push(text); }
      if (T.free) { const p = play(); p.dec++; if (ok) p.ok++; else p.cost += cost || 0; }
      if (key !== null) { BJ.store.answer(key, ok); if (ok) BJ.store.xp(1); }
    }
    function round() { T.hands++; T.hist.push(T.bank); if (T.hist.length > 400) T.hist = T.hist.filter((x, i, a) => i % 2 === 0 || i === a.length - 1); if (T.free) { play().hands++; keep(); } }
    // The session ends when your bank or your planned time is gone.
    function timeToStop() {
      if (!T || !T.live || !T.free) return false;
      const b = D.broke(T);
      if (b) { stopSheet(b[0], b[1], b[2]); return true; }
      if (T.target && T.hands >= T.target) { stopSheet('That was a full session', `You played ${U.count(T.hands, D.unit)}. You make more mistakes when you are tired, so this is a good time to leave.`, [['more', `Play ${D.more} more ${D.unit}s`]]); return true; }
      return false;
    }
    function stopSheet(h, p, extra) {
      U.sheet(`<h2>${h}</h2><p>${p}</p><div class="row"><button class="go" data-s="end">See your results</button>${(extra || []).map(([v, t]) => `<button class="txt" data-s="${v}">${t}</button>`).join('')}</div>`, v => {
        if (v === 'more') { T.target = T.about = T.hands + D.more; keep(); paint(); }
        else if (v !== 'end' && v !== 'close' && D.extra) { D.extra(T, v); keep(); paint(); }
        else { U.closeSheet(); finish(); return false; }
      });
    }
    function finish() {
      const S = T; if (!S || S.over) return;
      if (D.close) D.close(S);
      S.over = true; S.live = false; S.sec += (Date.now() - S.t0) / 1000; S.net = S.bank - S.buy;
      let html = null;
      if (S.free) {
        const s = ST().games[D.id]; s.free = null;
        if (S.hands) { const p = s.play; p.bank += S.net; p.hist.push(p.bank); if (p.hist.length > 300) p.hist.shift(); BJ.store.log({ k: 'free', id: D.table(S), n: S.dec, ok: S.ok, sec: Math.round(S.sec), net: S.net }); html = report(S); }
        BJ.store.flush();
      }
      T = null; S.done({ mode: S.mode, S, html });
    }
    function report(S) {
      const acc = U.pct(S.ok, S.dec);
      return `<h1>Session report</h1>
        <div class="facts3"><div><b>${S.dec ? acc + '%' : 'None'}</b><span>${S.dec ? `correct decisions (${S.ok} of ${S.dec})` : 'decisions'}</span></div><div><b>${U.gain(S.net)}</b><span>result in ${U.count(S.hands, D.unit)}</span></div><div><b>${U.money(Math.round(S.cost * 100) / 100)}</b><span>${D.costText || 'expected cost of your mistakes'}</span></div></div>
        <p>${D.verdict(S, acc)}</p>
        ${S.hist.length > 2 ? `<h2>Your chips</h2>${BJ.lineChart(S.hist, { base: S.buy, fmt: U.money, ends: ['Start', `${U.cap(D.unit)} ${S.hands}`] })}` : ''}
        ${missed(S)}${D.report(S)}`;
    }
    // The facts that were missed most, with their names from the question banks.
    function missed(S) {
      const n = {}; S.miss.forEach(k => { n[k] = (n[k] || 0) + 1; });
      const g = BJ.game(D.id), pools = {}, name = k => { const id = k.split('|')[1], l = BJ.level(id); if (!l || !l.pool) return ''; pools[id] = pools[id] || l.pool(g.rules()); const it = pools[id].find(x => x.key === k); return it ? it.name : ''; };
      const top = Object.entries(n).map(([k, c]) => [name(k), c]).filter(x => x[0]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      return top.length ? `<h2>Practice these</h2><ul class="misses long">${top.map(([t, c]) => `<li><b>${t}</b><small>${c === 1 ? 'missed once' : `missed ${c} times`}</small></li>`).join('')}</ul>` : '';
    }

    // ---------- People ----------
    // One line of seats. body(b) and foot(b) are the parts that change with the game.
    function seats(body, foot, turn) {
      const c = T.crowd; if (!c || (!c.busy && !c.list.length)) return '';
      const out = []; for (let i = 1; i <= c.spots; i++) { const b = c.at(i); out.push(b ? `<li class="${turn && turn(b) ? 'turn' : ''}"><button class="who" data-a="who" data-v="${i}" aria-label="${b.name}, ${c.kind(b).text}">${b.name}</button>${body(b)}<small>${foot(b)}</small></li>` : '<li class="empty"><b>Open</b></li>'); }
      return `<ol class="seats" aria-label="Other people at the table">${out.join('')}</ol>`;
    }
    function who(v) {
      const b = T.crowd && T.crowd.at(+v); if (!b) return;
      const k = T.crowd.kind(b);
      U.sheet(`<h2>${b.name}</h2><p>${k.name}. ${k.text}.</p><p>${b.rounds ? `${U.count(b.rounds, D.unit)} at the table, ${b.total ? `${b.total > 0 ? 'up' : 'down'} ${U.money(Math.abs(Math.round(b.total)))}` : 'even'}.` : `This player just ${D.sat || 'sat down'}.`}</p><div class="row"><button class="go" data-s="close">Close</button></div>`);
    }
    // The people part of the report: the style and what it costs.
    const people = (S, head, cell) => { const l = S.crowd ? S.crowd.all().sort((a, b) => b.rounds - a.rounds).slice(0, 14) : []; return l.length ? `<h2>Who ${D.stood || 'sat'} with you</h2><p>${D.peopleText}</p><table class="plain people"><thead><tr><th>Player</th><th>Style</th><th>${head}</th><th>Result</th></tr></thead><tbody>${l.map(b => `<tr><td>${b.name}<small>${U.count(b.rounds, D.unit)}</small></td><td>${S.crowd.kind(b).name}<small>${S.crowd.kind(b).note}</small></td><td>${cell(b)}</td><td>${U.gain(Math.round(b.total))}</td></tr>`).join('')}</tbody></table>` : ''; };

    // ---------- Controls ----------
    function leave() {
      if (!T || T.over) return;
      if (!T.free) return U.sheet('<h2>Stop this test?</h2><p>Your answers so far do not count.</p><div class="row"><button class="go" data-s="close">Continue the test</button><button class="txt" data-s="stop">Stop</button></div>', v => { if (v !== 'stop') return; const S = T; S.live = false; T = null; U.closeSheet(); S.done({ mode: S.mode, S: null }); return false; });
      const mid = D.mid(T);
      U.sheet(`<h2>Leave the table?</h2><p>You can keep your ${D.seat || 'seat'} and continue later. If you cash out, the session ends${T.hands ? ' and you get your report' : ''}.${mid ? ' ' + mid : ''}</p><div class="row"><button class="go" data-s="keep">Keep my ${D.seat || 'seat'}</button><button class="txt" data-s="out">Cash out</button></div>`, v => {
        if (v === 'keep') { const S = T; if (!D.locked || !D.locked(S)) keep(); S.live = false; T = null; U.closeSheet(); BJ.store.flush(); S.done({ mode: 'free', S, html: null }); return false; }
        if (v === 'out') { U.closeSheet(); finish(); return false; }
      });
    }
    function options() {
      const p = prefs(), seg = (id, val, os, lab) => `<div class="seg" role="group" aria-label="${lab}">${os.map(([v, t]) => `<button data-s="${id}:${v}" aria-pressed="${String(val) === String(v)}">${t}</button>`).join('')}</div>`;
      U.sheet(`<h2>Table options</h2>${T.free ? `<h3>Coach</h3>${seg('coach', p.coach, [['before', 'Stop me first'], ['after', 'Tell me after'], ['off', 'Off']], 'Coach')}` : ''}${D.options(T).map(([k, h, os]) => `<h3>${h}</h3>${seg(k, mine()[k], os, h)}`).join('')}<h3>Speed</h3>${seg('speed', p.speed, [[0.5, 'Slow'], [1, 'Normal'], [1.6, 'Fast']], 'Speed')}<p class="note">${D.rulesText(T)}</p><div class="row"><button class="go" data-s="close">Done</button></div>`, v => {
        if (v === 'close') return; const [k, x] = v.split(':'), y = x === 'true' ? true : x === 'false' ? false : x === '' || isNaN(x) ? x : +x;
        if (k === 'coach' || k === 'speed') p[k] = y; else { mine()[k] = y; if (D.changed) D.changed(T, k, y); }
        BJ.store.save(); paint(); options(); return false;
      });
    }
    function onAct(a, v) { if (!T) return; if (a === 'leave') leave(); else if (a === 'opts') options(); else if (a === 'who') who(v); else D.act(T, a, v); }
    function onKey(k) { if (!T) return false; if (k === 'Escape') { leave(); return true; } return D.key(T, k); }
    const L = { nap, paint, keep, grade, round, coach, timeToStop, finish, seats, people, net, prefs: mine, get T() { return T; } };
    const M = { open, onAct, onKey, get on() { return !!T; }, get state() { return T; } };
    tables.push(() => { if (T && T.live && T.root.querySelector('.tbl')) paint(); });
    return M;
  };
  if (g.addEventListener) g.addEventListener('resize', () => tables.forEach(f => f()));
})(typeof window !== 'undefined' ? window : globalThis);
