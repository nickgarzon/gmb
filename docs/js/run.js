// Runs practice, tests, the daily review and the deck countdown.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, { $ } = U, ST = BJ.store;
  let R = null;

  // ---------- Number pad ----------
  const pad = () => `<div class="pad"><output class="padv" aria-live="polite">0</output><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-p="${n}">${n}</button>`).join('')}<button data-p="-" aria-label="Change sign">+/\u2212</button><button data-p="0">0</button><button data-p="x" aria-label="Delete">${U.icon('back')}</button></div><button class="go" data-p="ok">Enter</button></div>`;
  let padKey = null;
  function usePad(el, cb) {
    let s = '', neg = false; const show = () => { $('.padv', el).textContent = (neg ? '\u2212' : '') + (s || '0'); };
    const press = k => { if (k === 'ok') { padKey = null; cb(s ? (neg ? -s : +s) + 0 : 0); return; } if (k === 'x') { if (s) s = s.slice(0, -1); else neg = false; } else if (k === '-') neg = !neg; else if (s.length < 2) s = (s + k).replace(/^0+(?=\d)/, ''); show(); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { e.stopPropagation(); press(b.dataset.p); } });
    padKey = k => { if (/^\d$/.test(k)) press(k); else if (k === '-' || k === '+') press('-'); else if (k === 'Backspace') press('x'); else if (k === 'Enter') press('ok'); else return false; return true; };
    show();
  }

  // ---------- Question choice ----------
  const boxOf = key => { const c = ST.s.cards[key]; return c ? c.b : -1; };
  function nextPractice() {
    if (R.again.length && R.again[0].at <= R.n) return R.again.shift().it;
    const recent = R.seen.slice(-Math.min(4, R.pool.length - 1));
    const list = R.pool.filter(p => !recent.includes(p.key));
    return BJ.weighted(list.length ? list : R.pool, p => { const b = boxOf(p.key), c = ST.s.cards[p.key]; return p.w * (b < 0 ? 1.5 : b === 0 ? 3 : 1.4 / (b + 1)) * (c && c.n > 2 && c.ok / c.n < 0.7 ? 2 : 1); });
  }
  function planTest(pool, n) {
    let left = pool.slice(); const out = [];
    while (out.length < n) { if (!left.length) left = pool.slice(); const it = BJ.weighted(left, p => p.w); out.push(it); left.splice(left.indexOf(it), 1); }
    return BJ.shuffle(out);
  }

  // o: { kind: 'practice' | 'test' | 'review' | 'deck', level, title, done, keys }
  function start(root, o) {
    R = { root, kind: o.kind, level: o.level, title: o.title, done: o.done, n: 0, ok: 0, streak: 0, seen: [], again: [], wrong: [], t0: Date.now(), ms: 0, q: null, state: 'idle', timer: 0 };
    if (o.kind === 'deck') { deckStart(); return { stop }; }
    if (o.kind === 'review') { R.plan = o.keys.slice(0, 20).map(k => ({ key: k, q: () => BJ.fromKey(k) })); R.total = R.plan.length; }
    else { R.pool = o.level.pool(BJ.game(o.level.game).rules()); if (o.kind === 'test') { R.total = o.level.test.n; R.plan = planTest(R.pool, R.total); } }
    ask();
    return { stop };
  }
  const stop = () => { if (R) { clearTimeout(R.timer); clearTimeout(R.auto); R = null; padKey = null; } };

  function ask() {
    const it = R.plan ? R.plan[R.n] : nextPractice();
    if (!it) return end();
    const q = it.q(); if (!q) { R.plan.splice(R.n, 1); R.total--; return R.total > R.n ? ask() : end(); }
    R.it = it; R.q = q; R.seen.push(it.key); R.state = 'ask';
    if (q.flash) return flash(q);
    paint(); arm();
  }
  function arm() {
    R.at = Date.now(); clearTimeout(R.timer);
    const sec = R.kind === 'test' && R.level.test.sec;
    if (sec) R.timer = setTimeout(() => R && R.state === 'ask' && answer(null), sec * 1000);
  }
  async function flash(q) {
    const me = R; R.state = 'flash';
    paint(`<div class="scene flash"><p class="startat">Start at <b>${U.signed(q.start)}</b></p></div>`); await U.wait(1300);
    for (const grp of q.flash) { if (R !== me || R.q !== q) return; $('.flash', R.root).innerHTML = U.cards(grp, { cc: 'big' }); U.sound('card'); await U.wait(q.ms); if (R !== me || R.q !== q) return; $('.flash', R.root).innerHTML = ''; await U.wait(90); }
    if (R !== me || R.q !== q) return;
    R.state = 'ask'; paint(); usePad($('.pad', R.root), v => answer(String(v))); arm();
  }

  function head() {
    const r = R; let mid;
    if (r.kind === 'practice') { const rec = ST.level(r.level.id).recent, ok = rec.reduce((a, b) => a + b, 0); mid = `<div class="tprog"><span>${rec.length < 20 ? `${rec.length} of 20 answers, ${ok} correct` : `${ok} of your last 20 correct${ready() ? '. Ready for the test.' : ''}`}</span><i class="${ready() ? 'full' : ''}"><b style="width:${ok * 5}%"></b><u style="left:90%"></u></i></div>`; }
    else mid = `<div class="tprog"><span>${r.title || r.level.name}: ${Math.min(r.n + 1, r.total)} of ${r.total}</span><i><b style="width:${r.n / r.total * 100}%"></b></i></div>`;
    return `<header class="tbar"><button class="icb" data-a="quit" aria-label="Stop">${U.icon('close')}</button>${mid}<span class="run-s">${r.streak >= 3 ? r.streak + ' in a row' : ''}</span></header>`;
  }
  const ready = () => { const l = ST.level(R.level.id).recent; return l.length >= 20 && l.reduce((a, b) => a + b, 0) >= 18; };

  function paint(sceneHtml, fb) {
    const q = R.q, sec = R.kind === 'test' && R.level.test.sec;
    const sc = sceneHtml || (q.scene ? q.scene(R.kind === 'practice' || R.kind === 'review' ? 'practice' : 'test') : '');
    const asking = R.state === 'ask' || R.state === 'fb';
    // After the answer, small screens show only the right answer and your answer, so the reason fits.
    const kind = q.acts ? 'acts' : q.pics ? 'pics' : q.opts && q.opts.every(o => o.t.length < 9) ? 'short' : '', drop = kind === 'pics' || !kind ? 'drop' : '';
    const opts = !asking ? '' : q.num ? (R.state === 'ask' ? pad() : '') : q.gest ? '' : `<div class="opts ${kind} ${drop}">${q.opts.map((o, i) => { const st = R.state === 'fb' ? (o.v === q.ans ? 'yes' : o.v === R.mine ? 'nope' : 'dim') : ''; return `<button class="${q.acts ? 'act ' + o.c : 'opt'} ${st}" data-a="ans" data-v="${o.v}" ${o.off || R.state === 'fb' ? 'disabled' : ''}>${o.pic || ''}<span>${o.t}</span>${o.s ? `<small>${o.s}</small>` : ''}${st === 'yes' ? U.icon('check') : st === 'nope' ? U.icon('close') : `<kbd>${q.acts ? o.v : o.k ? o.k.toUpperCase() : i + 1}</kbd>`}</button>`; }).join('')}</div>`;
    R.root.innerHTML = `<section class="run ${R.kind} ${R.state === 'fb' ? 'answered' : ''} ${R.state === 'flash' ? 'dealing' : ''}">${head()}${sec ? `<div class="clock" style="--t:${sec}s">${R.state === 'ask' ? '<i></i>' : ''}</div>` : ''}
      <div class="stage" ${q.gest && R.state === 'ask' ? 'data-pad' : ''}>${sc}${asking ? `<h2 class="ask">${q.ask}</h2>` : ''}${q.gest && R.state === 'ask' ? `<p class="note">Tap the table to hit. Swipe across it to stand.</p><div class="row small"><button class="txt" data-a="ans" data-v="H">I tap the felt<kbd>H</kbd></button><button class="txt" data-a="ans" data-v="S">I wave across<kbd>S</kbd></button></div>` : ''}</div>
      ${opts}${fb || ''}</section>`;
    if (R.state === 'fb') { const n = $('.fb .go', R.root); if (n) n.focus({ preventScroll: false }); }
  }

  function answer(v) {
    if (!R || R.state !== 'ask') return;
    clearTimeout(R.timer); padKey = null;
    const q = R.q, ok = v === q.ans, t = Date.now() - R.at;
    R.ms += Math.min(t, 6e4); R.mine = v; R.n++; if (ok) { R.ok++; R.streak++; } else R.streak = 0;
    ST.answer(q.key, ok);
    if (R.kind === 'practice') { const l = ST.level(R.level.id); l.recent.push(ok ? 1 : 0); if (l.recent.length > 20) l.recent.shift(); if (ok) ST.xp(2); if (!ok && R.pool.length > 3) R.again.push({ at: R.n + 2 + BJ.rnd(3), it: R.it }); }
    else if (ok) ST.xp(R.kind === 'test' ? 4 : 3);
    if (!ok) R.wrong.push({ q, mine: v });
    U.sound(ok ? 'ok' : 'no'); R.state = 'fb';
    if (R.kind === 'test') { R.n--; paint(null, `<p class="flashy ${ok ? 'good' : 'bad'}" role="status">${U.icon(ok ? 'check' : 'close')}${ok ? 'Correct' : v === null ? 'Out of time' : 'Not correct'}</p>`); R.n++; R.auto = setTimeout(go, ok ? 380 : 700); return; }
    const right = q.opts ? (q.opts.find(o => o.v === q.ans) || {}).t : q.gest ? '' : U.signed(+q.ans);
    const strat = q.evs && !ok ? U.evBars(q.evs, q.ans, v) : '';
    const strip = q.show && !ok ? `<div class="recap">${q.show.map(c => `<span class="mc ${c.s === 1 || c.s === 2 ? 'red' : ''}">${BJ.rank(c)}<sub>${U.signed(BJ.tag(c))}</sub></span>`).join('')}</div>` : '';
    const isReady = R.kind === 'practice' && ready();
    R.n--; paint(null, `<div class="fb ${ok ? 'good' : 'bad'}" role="status"><h3>${U.icon(ok ? 'check' : 'close')}${ok ? 'Correct' : right ? right.length < 44 ? `Answer: ${right}` : 'The answer is marked above' : 'Not this signal'}</h3><p>${q.why}</p>${strip}${strat}<div class="row"><button class="go" data-a="go">Continue<kbd>Space</kbd></button>${isReady ? '<button class="txt" data-a="totest">Take the test now</button>' : ''}</div></div>`); R.n++;
  }
  function go() { if (!R || R.state !== 'fb') return; clearTimeout(R.auto); if (R.plan && R.n >= R.total) return end(); ask(); }
  function end() {
    const r = R; stop();
    const sec = Math.round((Date.now() - r.t0) / 1000);
    if (r.n) ST.log({ k: r.kind, id: r.level ? r.level.id : 'review', n: r.n, ok: r.ok, sec, pass: r.kind === 'test' && r.ok >= r.level.test.pass });
    r.done({ kind: r.kind, level: r.level, n: r.n, ok: r.ok, wrong: r.wrong, sec, avg: r.n ? r.ms / r.n / 1000 : 0 });
  }

  // ---------- Deck countdown ----------
  function deckStart() {
    R.deck = BJ.newShoe(1); R.i = -1; R.state = 'deck'; R.per = R.per || 2; deckPaint();
  }
  const deckHead = w => `<header class="tbar"><button class="icb" data-a="quit" aria-label="Stop">${U.icon('close')}</button><div class="tprog"><span>Deck countdown</span><i><b style="width:${w}%"></b></i></div><span class="run-s"></span></header>`;
  function deckPaint() {
    const best = ST.s.best.deck;
    const body = R.i < 0 ? `<div class="stage"><h2>Deck countdown</h2><p>One card stays hidden. Count the other 51 cards. Then use your count to find the value of the hidden card: a complete deck adds to 0.</p><p>Tap the cards or press Space for the next ones. The target is 30 seconds.${best ? ` Your best time is ${best.toFixed(1)} seconds.` : ''}</p><div class="seg" role="group" aria-label="Cards at one time">${[1, 2, 3].map(n => `<button data-a="per" data-v="${n}" aria-pressed="${R.per === n}">${n} at a time</button>`).join('')}</div><div class="row"><button class="go" data-a="dgo">Start</button></div></div>`
      : R.i < 51 ? `<button class="stage deckstage" data-a="dnext" aria-label="Next cards">${U.cards(R.deck.slice(R.i, Math.min(51, R.i + R.per)), { cc: 'big' })}<span class="note">${U.count(51 - R.i, 'card')} left</span></button>`
        : `<div class="stage"><h2 class="ask">What is the value of the hidden card?</h2></div><div class="opts short">${[-1, 0, 1].map((n, i) => `<button class="opt" data-a="dend" data-v="${n}"><span>${U.signed(n)}</span><kbd>${i + 1}</kbd></button>`).join('')}</div>`;
    R.root.innerHTML = `<section class="run deck">${deckHead(Math.max(0, R.i) / 51 * 100)}${body}</section>`;
  }
  function deckNext() { if (R.i < 0) { R.i = 0; R.t1 = Date.now(); } else R.i += R.per; if (R.i >= 51) { R.i = 51; R.took = (Date.now() - R.t1) / 1000; } else U.sound('card'); deckPaint(); }
  function deckEnd(v) {
    const last = R.deck[51], ok = +v === BJ.tag(last), t = R.took, old = ST.s.best.deck;
    if (ok && (!old || t < old)) ST.s.best.deck = t; ST.answer('g|running|d', ok); if (ok) ST.xp(10); ST.log({ k: 'deck', id: 'running', n: 1, ok: ok ? 1 : 0, sec: Math.round(t), pass: ok && t <= 30 }); U.sound(ok ? 'win' : 'no');
    R.root.innerHTML = `<section class="run deck">${deckHead(100)}<div class="stage"><h2>${ok ? 'Correct count' : 'The count was not right'}</h2>${U.cards([last], { cc: 'big' })}<p>The hidden card is ${U.signed(BJ.tag(last))}, so your count must end at ${U.signed(-BJ.tag(last))}. You took ${t.toFixed(1)} seconds.${ok ? (t <= 30 ? ' That is fast enough for a real table.' : ' Try to get to 30 seconds.') : ' Go slower. Accuracy comes first.'}</p><div class="row"><button class="go" data-a="dagain">Again</button><button class="txt" data-a="quit">Finish</button></div></div></section>`;
    R.state = 'deckdone';
  }

  function onAct(a, v) {
    if (!R) return false;
    if (a === 'ans') answer(v); else if (a === 'go') go(); else if (a === 'quit') { if (R.kind === 'practice' || R.kind === 'review' ? R.n > 0 : false) end(); else { const r = R; stop(); r.done({ kind: r.kind, level: r.level, n: 0, quit: true }); } }
    else if (a === 'totest') { const r = R; stop(); if (r.n) ST.log({ k: 'practice', id: r.level.id, n: r.n, ok: r.ok, sec: Math.round((Date.now() - r.t0) / 1000) }); r.done({ kind: 'practice', level: r.level, n: r.n, test: true }); }
    else if (a === 'per') { R.per = +v; deckPaint(); } else if (a === 'dgo' || a === 'dnext') deckNext(); else if (a === 'dend') deckEnd(v); else if (a === 'dagain') deckStart();
    else return false;
    return true;
  }
  function onKey(k) {
    if (padKey && padKey(k)) return true;
    if (!R) return false;
    if (k === 'Escape') { onAct('quit'); return true; }
    if (R.kind === 'deck') { if (k === ' ' || k === 'Enter') { if (R.state === 'deckdone') deckStart(); else if (R.i < 51) deckNext(); return true; } if (R.state === 'deck' && R.i >= 51 && /^[123]$/.test(k)) { deckEnd(+k - 2); return true; } return false; }
    if (R.state === 'fb' && (k === ' ' || k === 'Enter')) { go(); return true; }
    if (R.state === 'ask' && R.q.gest && (k === 'h' || k === 's')) { answer(k.toUpperCase()); return true; }
    if (R.state === 'ask' && R.q.opts) { const i = R.q.opts.findIndex((o, j) => (o.k || String(j + 1)) === k && !o.off); if (i >= 0) { answer(R.q.opts[i].v); return true; } }
    return false;
  }
  const onSignal = s => { if (R && R.state === 'ask' && R.q.gest) answer(s); };
  BJ.run = { start, stop, onAct, onKey, onSignal, pad, usePad, get on() { return !!R; }, get state() { return R; } };
})(typeof window !== 'undefined' ? window : globalThis);
