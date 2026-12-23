// The live table: free play with simulated players, and the two live exams.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, { $ } = U, ST = () => BJ.store.s;
  const ACT = BJ.ACT;
  let T = null; // the open session

  const speed = () => ST().prefs.speed || 1;
  const nap = ms => U.wait(U.calm() ? Math.min(ms, 120) : ms / speed());
  const avg = (a, b) => b ? Math.round(a / b * 100) : 0;

  // mode: 'free' | 'session' | 'counter'
  function open(root, o) {
    const mode = o.mode, saved = o.resume, r = saved ? saved.rules : mode === 'free' ? BJ.store.rules() : Object.assign({}, BJ.store.rules(), mode === 'counter' && !BJ.store.rules().peek ? { peek: true } : {});
    const G = new BJ.Game(r), min = saved ? saved.min : mode === 'free' ? ST().prefs.min : 15;
    const crowd = new BJ.Crowd(G, { seats: 5, mine: mode === 'counter' ? 2 : 3, min, busy: saved ? saved.busy : mode === 'free' ? ST().prefs.seats : 0 });
    T = {
      root, mode, G, crowd, min, done: o.done, live: true, busy: false, bet: min, lastBet: min,
      hands: 0, target: mode === 'free' ? length(ST().prefs.hands) : 0, about: mode === 'free' ? ST().prefs.hands : 0, bank: min * 40, buy: min * 40, net: 0, dec: 0, ok: 0, cost: 0, bets: 0, betOk: 0, checks: 0, checkOk: 0, wrong: [], miss: [], hist: [min * 40],
      t0: Date.now(), sec: 0, show: null, note: '', news: [], showCount: mode === 'free' && ST().prefs.count, over: false,
    };
    if (saved) {
      Object.assign(G, { shoe: BJ.openShoe(saved.shoe), rc: saved.rc });
      crowd.bots = saved.bots.map(b => new BJ.Bot(b)); crowd.gone = saved.gone.map(b => new BJ.Bot(b)); crowd.seat();
      for (const k of ['target', 'about', 'hands', 'bank', 'buy', 'bet', 'dec', 'ok', 'cost', 'sec', 'hist', 'miss']) T[k] = saved[k];
      T.net = T.bank - T.buy; T.lastBet = T.bet; T.bet = nextBet();
      if (G.mustShuffle) shuffle();
    } else if (mode === 'free') { crowd.fill(); keep(); }
    else if (mode === 'counter') { for (let i = 0; i < 2; i++) { const b = crowd.join('book'); b.seat = i; b.bank = 1e6; b.unit = min; b.stay = 1e9; } crowd.seat(); }
    paint(); if (saved) timeToStop();
    return { stop: () => { if (T) { T.live = false; T = null; } } };
  }
  // "About" 160 hands: the exact number changes a little, as in a real session.
  const length = n => n ? Math.round(n * (0.92 + BJ.random() * 0.16)) : 0;
  const nextBet = () => Math.min(T.lastBet, Math.floor(T.bank / 5) * 5);
  const NOTE = { shuffle: 'The dealer shuffles. The count starts again at 0.', noBJ: 'The dealer does not have blackjack.', chips: 'You do not have enough chips to double or split.' };
  // The shuffle comes before the bet, so a counter always bets on the new count.
  const shuffle = () => { T.G.shuffle(); T.note = NOTE.shuffle; };
  // Chips that are not in a bet. The tests give you all the chips that you need.
  const spare = () => T.mode === 'free' ? T.bank - T.G.hands.reduce((a, h) => a + h.bet, 0) - T.G.ins : Infinity;
  const legal = () => { const l = T.G.legal(); if (T.G.hand && spare() < T.G.hand.bet) l.D = l.P = false; return l; };
  function keep() {
    if (T.mode !== 'free') return;
    const { G, crowd: c } = T;
    ST().free = { rules: G.r, shoe: BJ.packShoe(G.shoe), rc: G.rc, min: T.min, busy: c.busy, target: T.target, about: T.about, hands: T.hands, bank: T.bank, buy: T.buy, bet: T.lastBet, dec: T.dec, ok: T.ok, cost: T.cost, sec: Math.round(T.sec + (Date.now() - T.t0) / 1000), hist: T.hist.slice(-400), miss: T.miss, bots: c.bots.map(b => b.save()), gone: c.gone.slice(-60).map(b => b.save()) };
    BJ.store.save();
  }

  // ---------- Drawing ----------
  const mini = c => c ? `<span class="mc ${c.s === 1 || c.s === 2 ? 'red' : ''}">${BJ.rank(c)}</span>` : '<span class="mc back"></span>';
  function seatHtml(b, i) {
    const { G, show } = T;
    if (i === T.crowd.mine) return `<li class="you ${show && show.turn === 'me' ? 'turn' : ''}"><b>You</b></li>`;
    if (!b) return '<li class="empty"><b>Open</b></li>';
    const st = show && show.bots.get(b), playing = show && G.phase !== 'bet' && b.hands.length;
    const hands = !playing ? '' : st === 'done' ? b.hands.map(h => `<span class="mh ${G.phase === 'done' && show.dealerDone ? (h.net > 0 ? 'w' : h.net < 0 ? 'l' : '') : ''}" style="--k:${h.cards.length}">${h.cards.map(mini).join('')}</span>`).join('') : `<span class="mh" style="--k:2">${(b.first || []).map(mini).join('')}</span>`;
    const said = playing && st === 'done' ? (b.acts.length ? BJ.ACTIONS[b.acts[b.acts.length - 1]] : 'Blackjack') : '';
    const res = playing && G.phase === 'done' && show.dealerDone ? U.gain(b.net) : said || U.money(b.bet || b.unit);
    return `<li class="${show && show.turn === b ? 'turn' : ''}"><button class="who" data-a="who" data-v="${b.seat}" aria-label="${b.name}, ${b.kind.text}">${b.name}</button><div class="mhs">${hands}</div><small>${res}</small></li>`;
  }
  const seatsHtml = () => { const c = T.crowd; if (!c.busy && !c.bots.length) return ''; const n = T.mode === 'counter' ? 2 : c.seats, out = []; for (let i = n; i >= 0; i--) out.push(seatHtml(c.bots.find(b => b.seat === i), i)); return `<ol class="seats" aria-label="Seats at the table">${out.join('')}</ol>`; };

  function paint() {
    if (!T || !T.live) return;
    const { G, show, mode } = T, r = G.r, inRound = G.phase !== 'bet' && show;
    const pr = mode === 'free' ? `Hand ${T.hands + (show && show.dealerDone ? 0 : 1)}${T.target ? ` of about ${T.about || T.target}` : ''}` : `${T.dec} of ${goal().n} decisions`;
    const part = mode === 'free' ? (T.target ? T.hands / T.target : 0) : T.dec / goal().n;
    const used = (G.size - G.shoe.length) / 52;
    const dealer = inRound ? G.dealer.slice(0, show.dealer) : [];
    const dcards = dealer.map((c, i) => U.card(i === 1 && !show.hole ? null : c, { c: i >= show.dealerOld ? 'in' : '' })).join('');
    const dv = inRound && show.hole ? U.handText(dealer) : inRound && dealer.length ? BJ.upShort(G.up) : '';
    const sz = sizes(inRound ? G.hands : [], dealer.length || 2);
    T.root.innerHTML = `<section class="tbl${inRound && G.hands.length > 1 ? ' split' : ''}">
      <header class="tbar"><button class="icb" data-a="leave" aria-label="Leave the table">${U.icon('close')}</button>
        <div class="tprog"><span>${pr}</span><i><b style="width:${Math.min(100, part * 100)}%"></b></i></div>
        <button class="icb" data-a="opts" aria-label="Table options">${U.icon('gear')}</button></header>
      <div class="felt" data-felt>
        <div class="tray-s" title="Discard tray">${U.tray(used, r.decks)}</div>
        <div class="dealer" style="--cw:${sz.dealer}px"><div class="cards">${dcards || '<div class="ghost"></div><div class="ghost"></div>'}</div>${dv ? `<span class="tot">${dv}</span>` : ''}</div>
        ${T.showCount ? `<div class="count"><span><b>${U.signed(G.rc - (inRound ? hiddenTags() : 0))}</b> running</span><span><b>${G.decksLeft}</b> decks</span><span><b>${U.signed(BJ.trueCount(G.rc - (inRound ? hiddenTags() : 0), G.decksLeft))}</b> true</span></div>` : ''}
        ${U.felt(r, 'tb')}
        ${seatsHtml()}
        <div class="mine n${inRound ? G.hands.length : 1}" style="--cw:${sz.mine}px">${inRound ? G.hands.map((h, i) => myHand(h, i)).join('') : `<div class="hand"><div class="circle">${T.bet ? U.stack(T.bet) + `<em>${U.money(T.bet)}</em>` : '<em>Place a bet</em>'}</div></div>`}</div>
      </div>
      <p class="say" aria-live="polite">${[T.note, ...T.news].filter(Boolean).join(' ')}</p>
      <div class="dock">${dock()}</div></section>`;
  }
  // Card widths, so that long hands and split hands stay on one line.
  function sizes(hands, dealt) {
    const W = innerWidth, H = innerHeight, flat = H <= 480 && W >= 600, base = flat ? 48 : H <= 700 ? 52 : W >= 700 && H <= 860 ? 62 : Math.max(56, Math.min(108, W * 0.155, H * 0.1));
    const long = h => 1 + 0.58 * (h.cards.length - 1) + (h.dbl ? 0.48 : 0), n = hands.length, room = (flat ? W * 0.36 : Math.min(W, 900)) - 20;
    const mine = n ? (room - n * (n > 1 ? 18 : 20)) / hands.reduce((a, h) => a + long(h), 0) : base;
    return { dealer: Math.floor(Math.min(base, (flat ? W * 0.24 : W - (T.showCount ? 240 : 130)) / (1 + 0.58 * (dealt - 1)))), mine: Math.floor(Math.min(n > 1 ? base * 0.86 : base, mine)) };
  }
  if (g.addEventListener) g.addEventListener('resize', () => { if (T && T.live && T.root.querySelector('.tbl')) paint(); });

  // Cards that the engine already dealt but that the screen has not shown yet.
  function hiddenTags() {
    const { G, show } = T; let x = 0;
    if (!show.hole && G.holeShown && G.dealer[1]) x += BJ.tag(G.dealer[1]);
    G.dealer.slice(Math.max(2, show.dealer)).forEach(c => { x += BJ.tag(c); });
    for (const b of G.bots) if (show.bots.get(b) !== 'done' && b.first) { const all = b.hands.reduce((a, h) => a.concat(h.cards), []); x += all.reduce((a, c) => a + BJ.tag(c), 0) - b.first.reduce((a, c) => a + BJ.tag(c), 0); }
    return x;
  }
  function myHand(h, i) {
    const { G, show } = T, now = G.phase === 'play' && i === G.active && show.turn === 'me', end = G.phase === 'done' && show.dealerDone;
    const n = h.shown || 0; h.shown = h.cards.length;
    return `<div class="hand ${now ? 'now' : ''} ${end ? (h.net > 0 ? 'w' : h.net < 0 ? 'l' : 'p') : ''}"><div class="cards">${h.cards.map((c, j) => U.card(c, { c: (j >= n ? 'in ' : '') + (h.dbl && j === 2 ? 'side' : '') })).join('')}</div>
      <span class="tot">${U.handText(h.cards)}</span>${end ? `<strong class="res"><span>${RES[h.result]}</span>${h.net ? ` <span>${U.gain(h.net)}</span>` : ''}</strong>` : `<div class="stake">${U.stack(h.bet)}<em>${U.money(h.bet)}</em></div>`}</div>`;
  }
  const RES = { win: 'Win', lose: 'Lose', push: 'Push', bust: 'Bust', blackjack: 'Blackjack', surrender: 'Surrender', 'dealer bust': 'Dealer busts' };
  const goal = () => BJ.level(T.mode === 'counter' ? 'counter' : 'session').test;

  function dock() {
    const { G, show, mode } = T;
    if (T.over) return '';
    if (G.phase === 'insurance' && show && show.turn === 'me') return `<div class="row two"><button class="act plain" data-a="ins" data-v="N">No insurance<kbd>N</kbd></button><button class="act plain" data-a="ins" data-v="I" ${spare() < G.hands[0].bet / 2 ? 'disabled' : ''}>Take insurance<kbd>I</kbd></button></div>`;
    if (G.phase === 'play' && show && show.turn === 'me') {
      const l = legal(), a = ['H', 'S', 'D', 'P'].concat(G.r.ls ? 'R' : []);
      return `<div class="row acts">${a.map(k => `<button class="act a-${k}" data-a="act" data-v="${k}" ${l[k] ? '' : 'disabled'}>${ACT[k][0]}<kbd>${k}</kbd></button>`).join('')}</div>`;
    }
    if (show && G.phase !== 'done') return '<div class="row wait"></div>';
    if (show && !show.dealerDone) return '<div class="row wait"></div>';
    const bankline = `<div class="bank"><span>Chips</span><b>${U.money(T.bank - (show ? 0 : T.bet))}</b></div>`;
    if (show) return `<div class="row">${bankline}<button class="go" data-a="next">Next hand<kbd>Space</kbd></button></div>`;
    if (mode === 'counter') { const ramp = Array.from(new Set(BJ.rampFor(G.r))); return `<div class="row">${ramp.map((u, i) => `<button class="act unit" data-a="unit" data-v="${u}">${u} unit${u > 1 ? 's' : ''}<small>$${u * T.min}</small><kbd>${i + 1}</kbd></button>`).join('')}</div>`; }
    const chips = [5, 25, 100, 500].map(v => `<button class="cb" data-a="chip" data-v="${v}" aria-label="Add $${v}" ${T.bet + v > T.bank ? 'disabled' : ''}>${U.chip(v)}</button>`).join('');
    return `<div class="row betrow">${bankline}<div class="chips">${chips}<button class="txt" data-a="clear">Clear</button></div><button class="go" data-a="deal" ${T.bet < T.min || T.bet > T.bank ? 'disabled' : ''}>${T.bet < T.min ? `Minimum $${T.min}` : 'Deal'}<kbd>Space</kbd></button></div>`;
  }

  // ---------- Round flow ----------
  async function deal() {
    if (T.busy || T.show || T.over) return;
    const S = T, { G, crowd } = T;
    if (S.bet < S.min || S.bet > S.bank) return;
    S.busy = true; S.lastBet = S.bet; S.note = ''; S.news = [];
    if (S.mode === 'counter') { S.bets++; if (S.bet === BJ.units(G.r, G.tc) * S.min) S.betOk++; else S.wrong.push(`Bet ${U.money(S.bet)} at a true count of ${U.signed(G.tc)}. The ramp says ${U.money(BJ.units(G.r, G.tc) * S.min)}.`); }
    if (S.mode === 'session' && S.bet !== S.min) { S.betBad = (S.betBad || 0) + 1; }
    crowd.bet();
    G.deal(S.bet);
    S.show = { dealer: G.dealer.length, dealerOld: 0, hole: false, bots: new Map(), turn: null, dealerDone: false };
    if (G.phase === 'done' || G.phase === 'play') { S.show.dealer = Math.min(G.dealer.length, G.r.peek ? 2 : 1); }
    U.sound('card'); paint(); await nap(520); if (!S.live) return;
    if (G.phase === 'insurance') { S.show.turn = 'me'; S.busy = false; paint(); return; }
    await others('before'); if (!S.live) return;
    await myTurn();
  }
  async function others(side) {
    const S = T, { G, show } = S;
    show.dealerOld = show.dealer;
    if (G.phase === 'done' && !G.hands[0].done && side === 'before') return; // the dealer had blackjack
    for (const b of G[side]) {
      show.turn = b; paint(); await nap(b.acts.length > 1 ? 480 : 300); if (!S.live) return;
      show.bots.set(b, 'done'); if (b.acts.some(a => a !== 'S')) U.sound('card'); paint(); await nap(260); if (!S.live) return;
    }
    show.turn = null;
  }
  async function myTurn() {
    const S = T, { G, show } = S;
    if (G.phase === 'play') { show.turn = 'me'; S.busy = false; const all = G.legal(); if (!S.note && (all.D || all.P) && spare() < G.hand.bet) S.note = NOTE.chips; paint(); return; }
    S.busy = true; show.turn = null; paint();
    if (G.hands[0].done) await others('after');
    if (!S.live) return;
    await nap(260); show.hole = true; show.dealerOld = Math.min(show.dealer, 1); show.dealer = Math.min(2, G.dealer.length); U.sound('card'); paint();
    while (show.dealer < G.dealer.length) { await nap(480); if (!S.live) return; show.dealerOld = show.dealer; show.dealer++; U.sound('card'); paint(); }
    await nap(380); if (!S.live) return;
    for (const b of G.bots) show.bots.set(b, 'done');
    if (S.note === NOTE.noBJ) S.note = '';
    show.dealerOld = show.dealer; show.dealerDone = true; S.bank += G.net; S.net += G.net; S.hands++; S.hist.push(S.bank); S.busy = false;
    if (S.mode === 'free') { ST().play.hands++; keep(); }
    U.sound(G.net > 0 ? 'chip' : ''); paint();
    if (S.mode === 'counter' && (S.hands % 3 === 0)) countCheck();
  }

  const best = () => { const { G } = T, l = legal(); return T.mode === 'counter' || T.showCount ? BJ.withCount(G.r, G.hand.cards, G.up, l, G.tc) : BJ.basic(G.r, G.hand.cards, G.up, l); };
  function act(a, sure) {
    if (!T || T.busy || !T.show || T.show.turn !== 'me' || T.G.phase !== 'play') return;
    const { G } = T, l = legal(); if (!l[a]) return;
    const b = best(), ok = a === b.act, coach = T.mode === 'free' ? ST().prefs.coach : 'off';
    const row = b.row, up = G.up, h = G.hand, dealtTwo = h.cards.length === 2;
    if (!sure) grade(ok, b, a, row, up);
    if (!ok && !sure && coach !== 'off') {
      const why = b.dev ? `The true count is ${U.signed(G.tc)}. The index for this play is ${U.signed(b.dev.at)}.` : BJ.why(G.r, row, up, b.code, b.act);
      const ev = dealtTwo && !(row[0] === 'h' && +row.slice(1) >= 20) ? U.evBars(only(BJ.evs(G.r, row, up), l), b.act, a) : '';
      if (coach === 'before') return U.sheet(`<h2>${BJ.ACTIONS[b.act]} is better</h2><p>You have ${BJ.rowName(row)} against ${up === 1 ? 'an ace' : up === 8 ? 'an 8' : 'a ' + up}. ${why}</p>${ev}<div class="row"><button class="go" data-s="${b.act}">${BJ.ACTIONS[b.act]}</button><button class="txt" data-s="${a}">${BJ.ACTIONS[a]} anyway</button></div>`, v => { if (v === 'close') return; U.closeSheet(); act(v, true); return false; });
      T.note = `${BJ.ACTIONS[b.act]} was better. ${why}`;
    } else if (!sure) T.note = '';
    go(a);
  }
  const only = (e, l) => { const o = {}; for (const k in e) if (l[k]) o[k] = e[k]; return o; };
  function grade(ok, b, a, row, up) {
    T.dec++; if (ok) T.ok++;
    const n = +row.slice(1), known = row[0] === 'p' || (row[0] === 'h' ? n >= 5 && n < 20 : n >= 13);
    let cost = 0;
    if (!ok && known) { const e = BJ.evs(T.G.r, row, up); cost = Math.max(0, (e[b.act] || 0) - (e[a] === undefined ? -0.5 : e[a])) * T.G.hand.bet; }
    T.cost += cost;
    const key = !known ? null : b.dev ? `x|${b.dev.set}|${b.dev.row}|${b.dev.up}` : BJ.cellKey(row, up, b.code);
    const inChart = row[0] !== 'h' || (n >= 8 && n <= 17);
    if (T.mode === 'free') { const p = ST().play; p.dec++; if (ok) p.ok++; p.cost += cost; }
    BJ.store.answer(inChart ? key : null, ok); if (ok) BJ.store.xp(1);
    if (!ok) { if (inChart && known && !b.dev) T.miss.push(key); T.wrong.push(`${cap(BJ.rowName(row))} against ${BJ.upShort(up)}: you chose ${BJ.ACTIONS[a].toLowerCase()}, the right play is ${BJ.ACTIONS[b.act].toLowerCase()}${b.dev ? ` at a true count of ${U.signed(T.G.tc)}` : ''}.`); }
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  async function go(a) {
    const S = T, { G } = S; S.busy = true;
    G.act(a); U.sound(a === 'S' ? '' : a === 'D' || a === 'P' ? 'chip' : 'card');
    if (G.phase !== 'play') S.show.turn = null;
    paint(); await nap(a === 'S' ? 120 : 420); if (!S.live) return;
    await myTurn();
    S.busy = G.phase === 'done' && !S.show.dealerDone;
  }
  async function insure(v) {
    if (!T || T.busy || T.G.phase !== 'insurance' || (v === 'I' && spare() < T.G.hands[0].bet / 2)) return;
    const S = T, { G } = S, tc = G.tc, right = (S.mode === 'counter' || S.showCount) && tc >= 3 ? 'I' : 'N', ok = v === right;
    S.busy = true; S.dec++; if (ok) S.ok++; else { S.wrong.push(right === 'N' ? 'You took insurance. Without a true count of +3 or higher, decline it.' : `You declined insurance at a true count of ${U.signed(tc)}. Take it at +3 or higher.`); S.cost += G.hands[0].bet / 2 * 0.07; }
    BJ.store.answer(S.mode === 'counter' ? 'x|ins|1' : null, ok);
    if (S.mode === 'free') { const p = ST().play; p.dec++; if (ok) p.ok++; }
    if (S.mode === 'free' && !ok && ST().prefs.coach !== 'off') U.toast(right === 'N' ? 'Insurance is a losing bet. Decline it next time.' : 'The count is +3 or higher. Take insurance.', 'bad');
    G.afterInsurance(v === 'I'); S.show.turn = null; paint(); await nap(420); if (!S.live) return;
    if (G.phase !== 'done' || G.hands[0].done) { S.note = NOTE.noBJ; await others('before'); if (!S.live) return; }
    await myTurn();
  }
  function countCheck() {
    const S = T, G = S.G, truth = G.rc;
    U.sheet(`<h2>What is the running count?</h2><p>Include all cards on the table now.</p>${BJ.run.pad()}`, null);
    const d = $('#sheet'); d.dataset.hold = '1';
    BJ.run.usePad($('.pad', d), v => {
      delete d.dataset.hold; U.closeSheet(); if (T !== S) return;
      const ok = Math.abs(v - truth) <= 1; S.checks++; if (ok) S.checkOk++; else S.wrong.push(`You counted ${U.signed(v)}. The running count was ${U.signed(truth)}.`);
      S.note = ok ? `The count is ${U.signed(truth)}. ${v === truth ? 'Exact.' : 'You were within 1.'}` : `The count is ${U.signed(truth)}. You said ${U.signed(v)}.`; U.sound(ok ? 'ok' : 'no'); paint();
    });
  }
  function next() {
    if (!T || T.busy || !T.show || !T.show.dealerDone) return;
    const S = T; S.show = null; S.note = ''; S.G.phase = 'bet';
    if (S.mode !== 'free') {
      if (S.dec >= goal().n && (S.mode !== 'counter' || S.checks)) return finish();
      if (S.bank < S.min) { S.bank = S.buy; S.note = 'Your session bank is gone. For this test you get a new one.'; }
      if (S.G.mustShuffle) { const old = S.note; shuffle(); S.note = [old, S.note].filter(Boolean).join(' '); }
      S.bet = S.min; paint(); return;
    }
    S.news = S.crowd.turn(); if (S.G.mustShuffle) shuffle();
    S.bet = nextBet(); keep(); paint(); timeToStop();
  }
  // The session ends when your bank or your planned time is gone.
  function timeToStop() {
    const S = T;
    if (S.bank < S.min) stopSheet('Your session bank is gone', 'This is the loss limit that you set when you sat down. In a casino, this is the time to leave.', false);
    else if (S.target && S.hands >= S.target) stopSheet('That was a full session', `You played ${U.count(S.hands, 'hand')}. You make more mistakes when you are tired, so this is a good time to leave.`, true);
  }
  const stopSheet = (h, p, more) => { U.sheet(`<h2>${h}</h2><p>${p}</p><div class="row"><button class="go" data-s="end">See your results</button>${more ? '<button class="txt" data-s="more">Play 40 more hands</button>' : ''}</div>`, v => { if (v === 'more') { T.target = T.about = T.hands + 40; keep(); paint(); } else { U.closeSheet(); finish(); return false; } }); };
  function finish() {
    const S = T; if (!S || S.over) return; S.over = true; S.live = false;
    S.sec += (Date.now() - S.t0) / 1000;
    if (S.mode === 'free') { const s = ST(); s.free = null; if (S.hands) { s.play.bank += S.net; s.play.hist.push(s.play.bank); if (s.play.hist.length > 300) s.play.hist.shift(); BJ.store.log({ k: 'free', id: S.G.r.id || 'custom', n: S.dec, ok: S.ok, sec: Math.round(S.sec), net: S.net }); } BJ.store.flush(); }
    const out = S.mode === 'free' && S.hands ? freeReport(S) : null; T = null;
    S.done({ mode: S.mode, S, html: out });
  }
  function freeReport(S) {
    const net = S.net, people = S.crowd.all().sort((a, b) => b.rounds - a.rounds), counts = {};
    S.miss.forEach(k => { counts[k] = (counts[k] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const edge = BJ.edge(S.G.r), acc = avg(S.ok, S.dec);
    return `<h1>Session report</h1>
      <div class="facts3"><div><b>${S.dec ? acc + '%' : 'None'}</b><span>${S.dec ? `correct plays (${S.ok} of ${S.dec})` : 'decisions'}</span></div><div><b>${U.gain(net)}</b><span>result in ${U.count(S.hands, 'hand')}</span></div><div><b>${U.money(Math.round(S.cost * 100) / 100)}</b><span>expected cost of your mistakes</span></div></div>
      <p>${!S.dec ? '' : S.dec < 20 ? 'This was a short session. Play more hands to get a reliable score. ' : acc >= 95 ? 'Your decisions were good enough for a real table. ' : 'Aim for 95% or more. The hands that you missed are in your daily review. '}The result is mostly luck: in ${U.count(S.hands, 'hand')}, a normal swing is about ${U.money(Math.round(1.16 * Math.sqrt(Math.max(1, S.hands)) * S.min))} up or down at one unit per hand.</p>
      ${S.hist.length > 2 ? `<h2>Your chips</h2>${BJ.lineChart(S.hist, { base: S.buy, fmt: U.money, ends: ['Start', `Hand ${S.hands}`] })}` : ''}
      ${top.length ? `<h2>Practice these hands</h2><ul class="misses">${top.map(([k, n]) => { const [, row, up, code] = k.split('|'); return `<li><b>${BJ.rowShort(row)} against ${BJ.upShort(+up)}</b><span>${BJ.codeName(code)}</span><small>${n === 1 ? 'missed once' : `missed ${n} times`}</small></li>`; }).join('')}</ul>` : ''}
      ${people.length ? `<h2>Who sat with you</h2><p>Each player followed a style. Compare how often they made the correct play.</p><table class="plain people"><thead><tr><th>Player</th><th>Style</th><th>Correct</th><th>Result</th></tr></thead><tbody>${people.slice(0, 14).map(b => `<tr><td>${b.name}<small>${U.count(b.rounds, 'hand')}</small></td><td>${b.kind.name}<small>${b.kind.note}</small></td><td>${avg(b.ok, b.dec)}%</td><td>${U.gain(b.total)}</td></tr>`).join('')}</tbody></table>` : ''}
      <p class="note">House edge at this table: ${(edge * 100).toFixed(2)}%.</p>`;
  }

  // ---------- Controls ----------
  function onAct(a, v) {
    if (!T) return;
    if (a === 'act') act(v); else if (a === 'ins') insure(v); else if (a === 'deal') deal(); else if (a === 'next') next();
    else if (a === 'chip') { if (!T.show && T.bet + +v <= T.bank) { T.bet += +v; U.sound('chip'); paint(); } }
    else if (a === 'clear') { if (!T.show) { T.bet = 0; paint(); } }
    else if (a === 'unit') { if (!T.busy && !T.show) { T.bet = +v * T.min; if (T.bet > T.bank) T.bank = T.bet * 4; deal(); } }
    else if (a === 'who') { const b = T.crowd.bots.find(x => x.seat === +v); if (b) U.sheet(`<h2>${b.name}</h2><p>${b.kind.name}. ${b.kind.text}.</p><p>${b.rounds ? `${U.count(b.rounds, 'hand')} at the table, ${b.total ? `${b.total > 0 ? 'up' : 'down'} ${U.money(Math.abs(b.total))}` : 'even'}.` : 'This player just sat down.'}</p><div class="row"><button class="go" data-s="close">Close</button></div>`); }
    else if (a === 'opts') options();
    else if (a === 'leave') leave();
  }
  function leave() {
    if (!T || T.over) return;
    const mid = T.show && !T.show.dealerDone ? ' The hand in play does not count.' : '';
    if (T.mode === 'free') U.sheet(`<h2>Leave the table?</h2><p>You can keep your seat and continue later. If you cash out, the session ends${T.hands ? ' and you get your report' : ''}.${mid}</p><div class="row"><button class="go" data-s="keep">Keep my seat</button><button class="txt" data-s="out">Cash out</button></div>`, v => { if (v === 'keep') { const S = T; if (!S.show) keep(); S.live = false; T = null; U.closeSheet(); S.done({ mode: 'free', S, html: null }); return false; } if (v === 'out') { U.closeSheet(); finish(); return false; } });
    else U.sheet('<h2>Stop this test?</h2><p>Your answers so far do not count.</p><div class="row"><button class="go" data-s="close">Continue the test</button><button class="txt" data-s="stop">Stop</button></div>', v => { if (v === 'stop') { const S = T; S.live = false; T = null; U.closeSheet(); S.done({ mode: S.mode, S: null }); return false; } });
  }
  function options() {
    const p = ST().prefs, free = T.mode === 'free', seg = (id, val, os) => `<div class="seg" role="group">${os.map(([v, t]) => `<button data-s="${id}:${v}" aria-pressed="${String(val) === String(v)}">${t}</button>`).join('')}</div>`;
    U.sheet(`<h2>Table options</h2>${free ? `<h3>Coach</h3>${seg('coach', p.coach, [['before', 'Stop me first'], ['after', 'Tell me after'], ['off', 'Off']])}<h3>Show the count</h3>${seg('count', T.showCount, [[true, 'On'], [false, 'Off']])}` : ''}<h3>Speed</h3>${seg('speed', p.speed, [[0.5, 'Slow'], [1, 'Normal'], [1.6, 'Fast']])}<h3>Touch signals</h3>${seg('signals', p.signals, [[true, 'On'], [false, 'Off']])}<p class="note">With touch signals on, tap the felt to hit and swipe across it to stand.</p><p class="note">${cap(BJ.ruleText(T.G.r))}.</p><div class="row"><button class="go" data-s="close">Done</button></div>`, v => {
      if (v === 'close') return; const [k, x] = v.split(':');
      if (k === 'count') T.showCount = p.count = x === 'true'; else if (k === 'signals') p.signals = x === 'true'; else p[k] = k === 'speed' ? +x : x;
      BJ.store.save(); paint(); options(); return false;
    });
  }
  function onKey(k) {
    if (!T) return false;
    const { G, show } = T;
    if (k === 'Escape') { leave(); return true; }
    if (k === ' ' || k === 'Enter') { if (show) next(); else if (T.mode !== 'counter') deal(); return true; }
    if (G.phase === 'insurance' && show && 'ni'.includes(k)) { insure(k.toUpperCase()); return true; }
    if (show && 'hsdpr'.includes(k)) { act(k.toUpperCase()); return true; }
    if (!show && T.mode === 'counter' && /^[1-4]$/.test(k)) { const u = Array.from(new Set(BJ.rampFor(G.r)))[k - 1]; if (u) onAct('unit', u); return true; }
    return false;
  }
  const onSignal = s => { if (T && ST().prefs.signals && T.G.phase === 'play') act(s); };
  BJ.live = { open, onAct, onKey, onSignal, get on() { return !!T; }, get state() { return T; } };
})(typeof window !== 'undefined' ? window : globalThis);
