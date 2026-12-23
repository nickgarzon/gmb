// The live baccarat table: free play and the last test.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, BC = BJ.bac, V = BC.ui, { $ } = U, N = V.NAME;
  let L = null;
  const sum = b => Object.values(b).reduce((a, x) => a + x, 0), bad = b => Object.keys(b).filter(k => !BC.BETS[k].good);
  const idle = T => !T.h || T.at.done, over = T => !T.free && T.dec >= T.level.test.n && idle(T);
  const list = b => Object.keys(b).map(k => `${U.money(b[k])} on ${BC.BETS[k].name}`).join(', ');

  const D = {
    id: 'baccarat', unit: 'hand', counts: 'calls', more: 40, exam: { min: 15, bank: 450, about: 0, busy: 1 }, costText: 'expected cost of your bad bets',
    sit: p => ({ min: p.min, bank: p.min * 30, about: p.hands, busy: p.seats }),
    start(T, s, shell) {
      L = shell;
      const r = T.free ? s ? BC.table(s.rules) : BJ.game('baccarat').rules() : BC.TABLES[0], shoe = new BC.Shoe(r);
      Object.assign(T, { r, shoe, bets: {}, last: {}, chip: [100, 25, 5].find(c => c <= T.min) || 5, owed: 0, h: null, at: null, ask: '', sure: '', res: {}, tally: {}, fresh: false, betBad: 0, badBets: 0 });
      T.crowd = new BC.Guests({ busy: T.busyness, min: T.min });
      if (s) { shoe.cards = BJ.openShoe(s.shoe); shoe.log = s.log; shoe.last = s.last; T.owed = s.owed; T.last = s.bets; T.crowd.load(s.people); if (T.hands) T.note = 'Welcome back. Your chips are on the rack.'; }
      else T.note = burnt(T);
    },
    save: T => ({ rules: T.r.id, shoe: BJ.packShoe(T.shoe.cards), log: T.shoe.log, last: T.shoe.last, owed: T.owed, bets: T.last }),
    counted: T => T.h && T.at.done && !T.fresh, locked: T => !idle(T),
    mid: T => idle(T) ? '' : 'The hand in play does not count.',
    close(T) { if (!idle(T)) T.h = null; T.bank -= T.owed; T.owed = 0; },
    broke: T => T.bank - T.owed < T.min ? ['Your session bank is gone', 'This is the loss limit that you set when you sat down. In a casino, this is the time to leave.'] : null,
    table: T => T.r.id,
    rulesText: T => `${U.cap(T.r.tag)}. House edge: Player ${(BC.edge(T.r, 'P') * 100).toFixed(2)}%, Banker ${(BC.edge(T.r, 'B') * 100).toFixed(2)}%.`,
    options: T => (T.free ? [['call', 'Call the draw', [[true, 'On'], [false, 'Off']]]] : []).concat([['road', 'Score board', [[true, 'On'], [false, 'Off']]]]),
    felt, dock, act, key, verdict, report,
    painted(T) { const r = $('.bc-road', T.root); if (r) r.scrollLeft = 1e5; },
    peopleText: 'Each player followed a system. Compare what their bets cost for each $100.',
  };
  const burnt = T => `New shoe. The first card is ${BJ.upShort(Math.min(10, T.shoe.burn.r)).replace(/^A$/, 'an ace').replace(/^(\d+)$/, (x => (x === '8' ? 'an ' : 'a ') + x))}, so the dealer puts ${U.count(T.shoe.burned, 'card')} away.`;

  // ---------- Drawing ----------
  function felt(T) {
    const { h, at, r } = T, show = h && !T.fresh, done = show && at.done, k = T.ask;
    const side = (s, cs, n, t) => {
      const cards = show ? cs.slice(0, n) : [], win = done && h.win === s, open = show && (done || (T.free && n > 1 && !T.hide));
      return `<div class="bc-hand ${s} ${win ? 'win' : ''} ${k === s ? 'now' : ''}"><p>${V.tag(s)}${open ? `<span class="tot">${BC.total(cards)}</span>` : ''}</p><div class="cards">${cards.length ? cards.map((c, i) => U.card(c, { c: (i === n - 1 && at.newest === s ? 'in ' : '') + (i === 2 ? 'side' : '') })).join('') : '<div class="ghost"></div><div class="ghost"></div>'}</div></div>`;
    };
    const road = L.prefs().road ? `<div class="bc-board"><div class="bc-tally"><span class="B">${count(T, 'B')}</span><span class="P">${count(T, 'P')}</span><span class="T">${count(T, 'T')}</span></div>${V.road(done || !show ? T.shoe.log : T.shoe.log.slice(0, -1), 12)}</div>` : '';
    const spots = V.spots(r, s => {
      const bet = show ? T.last[s] : T.bets[s], x = done ? T.res[s] : null, lit = done && (s === h.win || (x && x.net > 0));
      const text = x ? (x.net > 0 ? U.gain(x.net) : x.net < 0 ? U.money(x.net) : 'Push') : bet ? U.money(bet) : '';
      return [`data-a="spot" data-v="${s}" aria-label="${BC.BETS[s].name}, pays ${V.pays(r, s)}${bet ? `, your bet is ${U.money(bet)}` : ''}" ${idle(T) && !T.busy && !over(T) ? '' : 'disabled'}`, `<span class="bc-bet">${bet && !(x && x.net < 0) ? U.stack(bet) : ''}${text ? `<em>${text}</em>` : ''}</span>`, `${lit ? 'lit' : ''} ${x ? (x.net > 0 ? 'won' : x.net < 0 ? 'lost' : '') : ''}`];
    });
    const seats = L.seats(b => `<span class="bc-put">${Object.keys(b.bets || {}).map(s => `<i class="bc-dot ${s}">${s.length > 1 ? '+' : s}</i>`).join('')}</span>`, b => done && b.bets ? U.gain(b.net) : show && b.bets ? U.money(sum(b.bets)) : U.money(b.unit));
    return `<div class="felt bc-felt ${road ? '' : 'noroad'} ${seats ? '' : 'alone'}">${road}<div class="bc-hands">${side('P', h ? h.p : [], show ? at.p : 0)}${side('B', h ? h.b : [], show ? at.b : 0)}</div>${seats}${spots}</div>`;
  }
  const count = (T, w) => { const l = idle(T) ? T.shoe.log : T.shoe.log.slice(0, -1); return l.split(w).length - 1; };
  const ASK = { P: 'Player hand: third card?', B: 'Banker hand: third card?', W: 'Who wins this hand?' };
  function dock(T) {
    if (T.ask) return `<div class="bc-ask"><p>${ASK[T.ask]}</p>${T.ask === 'W' ? `<div class="row acts three">${[['P', 'Player', 'D'], ['T', 'Tie', 'H'], ['B', 'Banker', 'S']].map(([v, t, c]) => `<button class="act a-${c}" data-a="call" data-v="${v}">${t}<kbd>${v}</kbd></button>`).join('')}</div>` : '<div class="row acts two2"><button class="act a-H" data-a="call" data-v="D">Draw<kbd>D</kbd></button><button class="act a-S" data-a="call" data-v="S">Stand<kbd>S</kbd></button></div>'}</div>`;
    if (T.busy || !idle(T)) return '<div class="row wait"></div>';
    if (over(T)) return '<div class="row"><button class="go" data-a="end">See your results<kbd>Space</kbd></button></div>';
    const now = sum(T.bets), again = !now && sum(T.last) && sum(T.last) <= T.bank - T.owed;
    const chips = [5, 25, 100, 500].map(v => `<button class="cb" data-a="chip" data-v="${v}" aria-pressed="${T.chip === v}" aria-label="Use $${v} chips" ${v > T.bank - T.owed ? 'disabled' : ''}>${U.chip(v)}</button>`).join('');
    return `<div class="row betrow"><div class="bank"><span>${T.owed ? `Owe ${U.money(T.owed)}` : 'Chips'}</span><b>${U.money(T.bank - now)}</b></div><div class="chips pickc">${chips}<button class="txt" data-a="clear" ${now ? '' : 'disabled'}>Clear</button></div><button class="go" data-a="deal" ${now || again ? '' : 'disabled'}>${now ? `Deal, ${U.money(now)}` : again ? `Same bet, ${U.money(sum(T.last))}` : 'Tap a bet spot'}${now || again ? '<kbd>Space</kbd>' : ''}</button></div>`;
  }

  // ---------- Bets ----------
  function put(T, k) {
    if (T.busy || !idle(T) || over(T) || !BC.BETS[k]) return;
    if (T.h && T.at.done) { T.fresh = true; T.news = []; T.note = ''; }
    const add = BC.BETS[k].good && !T.bets[k] ? Math.max(T.chip, T.min) : T.chip;
    if (sum(T.bets) + add > T.bank - T.owed) { U.toast('You do not have enough chips for this bet.', 'bad'); return L.paint(); }
    T.bets[k] = (T.bets[k] || 0) + add; U.sound('chip'); L.paint();
  }
  const price = (r, b) => { const l = bad(b); return l.map(k => `${BC.BETS[k].name} costs ${(BC.edge(r, k) * 100).toFixed(1)}% of the bet on average`).join('. ') + '. Player and Banker cost about 1%.'; };
  async function deal() {
    const T = L.T; if (!T || T.busy || !idle(T) || over(T) || (T.h && L.timeToStop())) return;
    if (!sum(T.bets)) { if (!sum(T.last) || sum(T.last) > T.bank - T.owed) return; T.bets = Object.assign({}, T.last); }
    const worse = bad(T.bets), id = JSON.stringify(T.bets);
    if (worse.length && L.coach() === 'before' && T.sure !== id) {
      return U.sheet(`<h2>${worse.length > 1 ? 'These bets are' : 'This bet is'} expensive</h2><p>${price(T.r, T.bets)}</p>${bars(T.r, worse)}<div class="row"><button class="go" data-s="off">Take ${worse.length > 1 ? 'them' : 'it'} back</button><button class="txt" data-s="on">Bet anyway</button></div>`, v => {
        if (v === 'off') { for (const k of worse) delete T.bets[k]; U.closeSheet(); if (sum(T.bets)) deal(); else { T.fresh = !!T.h; L.paint(); } return false; }
        if (v === 'on') { T.sure = id; U.closeSheet(); deal(); return false; }
        T.fresh = !!T.h; L.paint();
      });
    }
    T.busy = true; T.fresh = false; T.note = ''; T.news = T.hands ? T.crowd.turn() : [];
    T.last = T.bets; T.bets = {}; T.res = {}; T.hide = !T.free || L.prefs().call;
    if (T.shoe.over) { T.shoe.shuffle(); T.note = burnt(T); }
    // The bet is a decision too: only Player and Banker are correct.
    const cost = worse.reduce((a, k) => a + T.last[k] * BC.edge(T.r, k), 0);
    if (T.free) L.grade(null, !worse.length, cost); else { const main = (T.last.P || 0) + (T.last.B || 0); if (main !== T.min || (T.last.P && T.last.B)) { T.betBad++; T.wrong.push(`You bet ${list(T.last)}. The plan is ${U.money(T.min)} on Player or on Banker.`); } if (worse.length) T.badBets++; }
    T.worse = worse;
    T.crowd.bet({ r: T.r, log: T.shoe.log });
    T.h = T.shoe.deal(); T.at = { p: 0, b: 0, done: false, newest: '' };
    for (const s of ['p', 'b', 'p', 'b']) { T.at[s]++; T.at.newest = s.toUpperCase(); U.sound('card'); L.paint(); await L.nap(260); if (!T.live) return; }
    await L.nap(200); if (!T.live) return;
    if (T.hide) return ask(T, 'P');
    T.hide = false; await third(T, 'p'); if (!T.live) return; await third(T, 'b'); if (!T.live) return; finish(T);
  }
  async function third(T, s) { if (T.h[s].length < 3) return; T.at.p = Math.max(T.at.p, 2); T.at[s] = 3; T.at.newest = s.toUpperCase(); U.sound('card'); L.paint(); await L.nap(620); }
  function ask(T, k) { T.ask = k; T.at.newest = ''; T.busy = false; L.paint(); }
  async function call(v) {
    const T = L.T; if (!T || T.busy || !T.ask) return;
    const { h, ask: k } = T, right = k === 'W' ? h.win : h[k.toLowerCase()].length === 3 ? 'D' : 'S';
    if (!(k === 'W' ? 'PTB' : 'DS').includes(v)) return;
    const ok = v === right, key = k === 'P' ? `g|bcplayer|${h.nat && h.p2 < 8 ? 'b' + h.b2 : h.p2}` : k === 'B' ? `g|bcbanker|${h.b2}-${h.p3 === null ? 's' : h.p3}` : `g|bchand|w${h.win}`;
    const why = k === 'P' ? (h.nat ? `${h.p2 > 7 ? `The Player hand has a natural ${h.p2}` : `The Banker hand has a natural ${h.b2}`}, so nobody draws.` : `The Player hand has ${h.p2}, so it ${right === 'D' ? 'draws' : 'stands'}.`) : k === 'B' ? V.reason(h.b2, h.p3) : `The totals are ${h.pt} and ${h.bt}.`;
    const said = k === 'W' ? N[v] : v === 'D' ? 'draw' : 'stand';
    L.grade(key, ok, 0, `${k === 'W' ? 'Result' : `${N[k]} hand`}: you said ${said}. ${why}`);
    T.note = T.free ? (ok ? 'Correct.' : `Not correct. ${why}`) : ''; T.news = []; U.sound(ok ? 'ok' : 'no'); T.ask = ''; T.busy = true;
    if (k === 'P') { await third(T, 'p'); if (!T.live) return; if (!h.nat) return ask(T, 'B'); }
    if (k === 'B') { await third(T, 'b'); if (!T.live) return; }
    if (k !== 'W' && !T.free) return ask(T, 'W');
    L.paint(); await L.nap(250); if (!T.live) return; finish(T);
  }
  async function finish(T) {
    const { h, r } = T; let net = 0, fee = 0, moved = 0;
    for (const k in T.last) { const x = T.res[k] = BC.settle(r, k, T.last[k], h), t = T.tally[k] = T.tally[k] || { n: 0, put: 0, net: 0 }; net += x.net; fee += x.fee; t.n++; t.put += T.last[k]; t.net += x.net - x.fee; if (x.net) moved++; }
    T.bank += net; T.owed += fee; T.at = { p: h.p.length, b: h.b.length, done: true, newest: '' }; T.crowd.settle({ r }, h);
    const hi = Math.max(h.pt, h.bt), lo = Math.min(h.pt, h.bt), wrong = /^Not/.test(T.note) ? T.note : '';
    let text = `${h.win === 'T' ? `Tie, ${h.pt} to ${h.bt}.` : `${N[h.win]} wins, ${hi} to ${lo}${h.nat ? ', with a natural' : ''}.`} ${!moved ? 'Your bet is a push.' : net > 0 ? `You win ${U.money(net)}${fee ? ` and owe ${U.money(fee)} commission` : ''}.` : net < 0 ? `You lose ${U.money(-net)}.` : 'You finish even on this hand.'}`;
    if (T.worse && T.worse.length && L.coach() === 'after') text += ` ${price(r, T.last)}`;
    if (T.shoe.over) { if (T.owed) { text += ` That was the last hand of the shoe. The dealer collects ${U.money(T.owed)} commission.`; T.bank -= T.owed; T.owed = 0; } else text += ' That was the last hand of the shoe.'; } else if (T.shoe.last) text += ' The cut card is out. One more hand.';
    T.note = [wrong, text].filter(Boolean).join(' '); T.news = []; T.busy = false;
    const b = T.bank; T.bank = b - T.owed; L.round(); T.bank = b; if (T.free) L.keep(); // The chart shows your chips after the commission.
    if (!T.free && T.bank - T.owed < T.min) { T.buy += D.exam.bank - T.bank + T.owed; T.bank = D.exam.bank; T.owed = 0; T.note += ' Your session bank is gone. For this test you get a new one.'; }
    U.sound(net > 0 ? 'chip' : ''); L.paint(); await L.nap(900); if (T.live && idle(T) && !T.busy) L.timeToStop();
  }
  const bars = (r, ks) => `<div class="hbars fit">${['B', 'P', ...ks].map(k => `<div><span>${BC.BETS[k].name}</span><span class="track"><i style="width:${Math.max(1, BC.edge(r, k) / 0.3 * 100)}%"></i></span><b>${(BC.edge(r, k) * 100).toFixed(1)}%</b></div>`).join('')}</div>`;

  // ---------- Report ----------
  function verdict(S, acc) {
    const calls = Object.keys(S.tally).some(k => !BC.BETS[k].good), swing = U.money(Math.round(0.93 * Math.sqrt(Math.max(1, S.hands)) * S.min));
    return `${S.dec < 20 ? 'This was a short session. ' : acc >= 95 ? 'You know this game well enough for a real table. ' : `Aim for 95% or more.${calls ? ' Leave out the Tie and the side bets.' : ' The calls that you missed are in your daily review.'} `}The result is mostly luck: in ${U.count(S.hands, 'hand')}, a normal swing is about ${swing} up or down at ${U.money(S.min)} per hand.`;
  }
  function report(S) {
    const ks = Object.keys(S.tally).sort((a, b) => S.tally[b].put - S.tally[a].put), cost = ks.reduce((a, k) => a + S.tally[k].put * BC.edge(S.r, k), 0);
    return `${ks.length ? `<h2>Your bets</h2><p>The house edge on these bets costs about ${U.money(Math.round(cost * 100) / 100)} on average.</p><table class="plain"><thead><tr><th>Bet</th><th>Total bet</th><th>House edge</th><th>Result</th></tr></thead><tbody>${ks.map(k => `<tr><td>${BC.BETS[k].name}<small>${U.count(S.tally[k].n, 'hand')}</small></td><td>${U.money(S.tally[k].put)}</td><td>${(BC.edge(S.r, k) * 100).toFixed(1)}%</td><td>${U.gain(S.tally[k].net)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${L.people(S, 'Cost per $100', b => b.put ? '$' + (b.exp / b.put * 100).toFixed(2) : '')}`;
  }

  // ---------- Controls ----------
  function act(T, a, v) {
    if (a === 'spot') put(T, v); else if (a === 'deal') deal(); else if (a === 'call') call(v); else if (a === 'end') { if (over(T)) L.finish(); }
    else if (a === 'chip') { T.chip = +v; L.paint(); } else if (a === 'clear') { if (idle(T) && !T.busy) { T.bets = {}; L.paint(); } }
  }
  function key(T, k) {
    if (T.ask) { const u = k.toUpperCase(); if (k.length === 1 && (T.ask === 'W' ? 'PTB' : 'DS').includes(u)) { call(u); return true; } return false; }
    if (k === ' ' || k === 'Enter') { if (over(T)) L.finish(); else deal(); return true; }
    if (/^[1-4]$/.test(k)) { act(T, 'chip', [5, 25, 100, 500][k - 1]); return true; }
    if ('pbt'.includes(k)) { put(T, k.toUpperCase()); return true; }
    if (k === 'c') { act(T, 'clear'); return true; }
    return false;
  }
  BJ.game('baccarat').live = BJ.makeLive(D);
})(typeof window !== 'undefined' ? window : globalThis);
