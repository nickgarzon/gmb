// The live craps table: free play and the last test.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, CR = BJ.craps, V = CR.ui, { rnd } = BJ, { NUMS } = CR;
  let L = null;
  const sum = CR.sum, idle = T => !T.busy && !T.ask, over = T => !T.free && T.dec >= T.level.test.n && idle(T), all = T => T.bank + sum(T.bets);
  const lineOf = T => T.bets.pass ? 'pass' : T.bets.dont ? 'dont' : '', oddsKey = k => ({ pass: 'passO', dont: 'dontO' }[k] || k.replace(/^(come|dc)/, '$1O'));
  const NOW = 'Your session bank is gone';

  const D = {
    id: 'craps', unit: 'roll', counts: 'calls', more: 60, seat: 'place', sat: 'stepped up', stood: 'played', exam: { min: 15, bank: 750, about: 0, busy: 1 }, costText: 'expected cost of your bad bets',
    sit: p => ({ min: p.min, bank: p.min * 50, about: p.rolls, busy: p.seats }),
    start(T, s, shell) {
      L = shell; const r = T.free ? s ? CR.table(s.rules) : BJ.game('craps').rules() : CR.TABLES[0];
      Object.assign(T, { r, point: 0, bets: {}, fresh: {}, sure: [], line: null, chip: [25, 5, 1].find(c => c <= T.min) || 5, log: '', dice: null, shooter: 0, res: {}, ask: null, sq: 0, tally: {}, drop: false, told: {}, asked: 0, skips: 0, noLine: 0, noOdds: 0, badBets: 0 });
      T.crowd = new CR.Guests({ busy: T.busyness, min: T.min });
      if (s) { for (const k of ['point', 'bets', 'log', 'shooter', 'line', 'sq', 'sure', 'tally']) T[k] = s[k]; T.crowd.load(s.people); if (T.shooter && !T.crowd.at(T.shooter)) T.shooter = 0; const n = T.log.length; if (n) T.dice = [+T.log[n - 2], +T.log[n - 1]]; T.note = T.hands ? 'Welcome back. Your bets are still on the layout.' : ''; if (!sum(T.bets) && T.hands) T.note = 'Welcome back.'; }
      if (!T.note) T.note = 'The puck is off, and you have the dice. Bet on the line, then roll.';
    },
    save: T => ({ rules: T.r.id, log: T.log.slice(-60), point: T.point, bets: T.bets, shooter: T.shooter, line: T.line, sq: T.sq, sure: T.sure, tally: T.tally }),
    counted: T => T.hands > 0, locked: T => !idle(T),
    mid: T => sum(T.bets) ? 'Your bets on the layout come back to you. In a casino, a pass line bet must stay until it wins or loses.' : '',
    close(T) { T.bank += sum(T.bets); T.bets = {}; },
    broke: T => (T.bank < T.min && !sum(T.bets)) || all(T) < 1 ? [NOW, 'This is the loss limit that you set when you stepped up. In a casino, this is the time to leave.'] : null,
    table: T => T.r.id,
    rulesText: T => `${T.r.tag}. House edge on the pass line: 1.41%. With full odds: ${(CR.withOdds(T.r.odds) * 100).toFixed(2)}%.`,
    options: T => (T.free ? [['call', 'Call the roll', [[true, 'On'], [false, 'Off']]]] : []).concat([['size', 'Odds button', [['single', 'Single'], ['double', 'Double'], ['full', 'Full']]]]),
    felt, dock, act, key, verdict, report,
    peopleText: 'Everybody had the same dice. Compare what their bets cost for each $100.',
  };

  // ---------- Drawing ----------
  const amt = (k, x, T) => `<span class="cr-bet">${U.stack(x)}<em>${U.money(x)}</em></span>${CR.off(T.point, k) ? '<i class="cr-offs">Off</i>' : ''}`;
  function felt(T) {
    const { r, bets, point, res } = T, able = idle(T) && !over(T) ? '' : 'disabled';
    const cls = ks => { const e = ks.map(k => res[k]).filter(Boolean); return e.some(x => x > 0) ? 'won' : e.some(x => x < 0) ? 'lost' : ''; };
    const cell = k => {
      const [t, n] = CR.parse(k), lab = (name, x) => `data-a="spot" data-v="${k}" aria-label="${name}${x ? `, your bet is ${U.money(x)}` : ''}" ${able}`;
      if (t === 'place') { const own = ['place', 'buy'].filter(y => bets[y + n]), lay = bets['lay' + n]; return [lab(`Place ${n}, pays ${CR.payText(k)}`, bets[k]), own.length ? own.map(y => `${y === 'buy' ? '<small>Buy</small>' : ''}${amt(y + n, bets[y + n], T)}`).join('') : `<small>${lay ? 'Lay ' + U.money(lay) : CR.payText(k)}</small>`, `${own.length ? 'has' : ''} ${cls(['place' + n, 'buy' + n, 'lay' + n])}`]; }
      if (t === 'cbox') { const c = ['come', 'dc'].filter(y => bets[y + n]); return [lab(c.length ? `Odds on ${n}` : `Come box of ${n}, empty`, c.length ? bets[c[0] + n] + (bets[c[0] + 'O' + n] || 0) : 0) + (c.length ? '' : ' tabindex="-1"'), c.length ? c.map(y => `<small>${y === 'dc' ? 'Don\'t' : 'Come'}</small><em class="${y}">$${bets[y + n]}</em>${bets[y + 'O' + n] ? `<em class="${y} o">+$${bets[y + 'O' + n]}</em>` : ''}`).join('') : '<small>Come</small>', `${c.length ? 'has' : 'none0'} ${cls(['come' + n, 'comeO' + n, 'dc' + n, 'dcO' + n])}`]; }
      if (k === 'odds') { const l = lineOf(T), o = l && oddsKey(l), x = o && bets[o]; return [lab(`Odds behind ${l === 'dont' ? 'don\'t pass' : 'the pass line'}`, x), x ? amt(o, x, T) : `<small>${point && l ? `Up to ${U.money(CR.maxOdds(r, o, point, bets[l]))}` : 'No house edge'}</small>`, `${x ? 'has' : point && l ? 'call' : ''} ${cls(['passO', 'dontO'])}`]; }
      if (k === 'more') { const x = Object.keys(bets).filter(y => MORE.includes(y)).reduce((a, y) => a + bets[y], 0); return [`data-a="more" aria-label="More bets${x ? `, ${U.money(x)} in play` : ''}" ${able}`, x ? amt('field', x, T) : '<small>Buy, lay, center</small>', `${x ? 'has' : ''} ${cls(MORE)}`]; }
      const x = bets[k], small = { come: point ? 'Next roll is a come-out for this bet' : 'After the point', dc: 'Bar 12', dont: 'Bar 12. Wins with a 7 after the point', pass: '7 and 11 win, 2, 3 and 12 lose' }[k];
      return [lab(CR.name(k), x), x ? amt(k, x, T) : small ? `<small>${small}</small>` : '', `${x ? 'has' : ''} ${cls([k])}`];
    };
    const d = T.dice, hist = T.log.match(/../g) || [], tot = d ? d[0] + d[1] : 0, who = T.shooter ? T.crowd.at(T.shooter) : null;
    const top = `<div class="cr-top">${V.puck(point)}<div class="cr-dice ${T.rolling ? 'roll' : ''}" ${d && !T.rolling ? `role="img" aria-label="The dice show ${tot}"` : ''}>${d ? U.dice(d[0], d[1]) : U.dice(6, 5, 'idle')}</div><b class="cr-tot">${d && !T.rolling ? tot : ''}</b><p class="cr-who">${who ? `${who.name} shoots` : 'You shoot'}</p><ol class="cr-hist" aria-label="Last rolls">${hist.slice(-14).reverse().map(x => { const s = +x[0] + +x[1]; return `<li class="${s === 7 ? 'x7' : ''}">${s}</li>`; }).join('')}</ol></div>`;
    const seats = L.seats(b => `<span class="cr-put">${tag(b)}</span>`, b => T.showNet && b.net ? U.gain(b.net) : sum(b.bets || {}) ? U.money(sum(b.bets)) : U.money(b.unit), b => b.seat === T.shooter);
    return `<div class="felt cr-felt ${seats ? '' : 'alone'}">${top}${seats}${V.layout(r, cell, { point })}<div class="cr-side">${more(T, 'a', able)}</div></div>`;
  }
  const tag = b => { const k = Object.keys(b.bets || {}); return k.some(x => MORE.includes(x) && !/^(buy|lay)/.test(x)) ? 'Center' : k.includes('field') ? 'Field' : k.some(x => x.startsWith('place')) ? 'Place' : k.some(x => x.startsWith('come')) ? 'Come' : k.includes('dont') ? 'Don\'t' : k.includes('pass') ? 'Pass' : ''; };
  // The bets that do not have their own place on the small layout.
  const CENTER = [['hard4', 'Hard 4'], ['hard6', 'Hard 6'], ['hard8', 'Hard 8'], ['hard10', 'Hard 10'], ['any7', 'Any seven'], ['crap', 'Any craps'], ['x2', 'Two'], ['x3', 'Three'], ['x11', 'Yo, 11'], ['x12', 'Twelve'], ['horn', 'Horn']], BL = ['buy', 'lay'].flatMap(t => [4, 5, 6, 8, 9, 10].map(n => [t + n, `${t === 'buy' ? 'Buy' : 'Lay'} ${n}`]));
  const MORE = CENTER.concat(BL).map(x => x[0]);
  const more = (T, at, able) => { const row = l => `<div class="cr-list">${l.map(([k, n]) => { const x = T.bets[k]; return `<button data-${at}="${at === 'a' ? `spot" data-v="${k}` : 'b:' + k}" class="${x ? 'has' : ''}" ${able}><b>${n}</b><span>${x ? `<em>${U.money(x)}</em>` : k === 'horn' ? '27 to 4' : CR.payText(k)} <small class="${CR.good(T.r, k) ? 'good' : ''}">${(CR.edge(T.r, k) * 100).toFixed(1)}%</small></span></button>`; }).join('')}</div>`; return `<h3>Center bets</h3>${row(CENTER)}<h3>Buy and lay</h3>${row(BL)}`; };
  function moreSheet() {
    const T = L.T; if (!T || !idle(T) || over(T)) return;
    U.sheet(`<h2>More bets</h2><p>Each line shows the payout and the house edge. Tap a bet to add ${U.money(T.chip)}. ${T.drop ? 'Now a tap takes the bet down.' : ''}</p>${more(T, 's', '')}<div class="row"><button class="go" data-s="close">Done</button><button class="txt" data-s="drop" aria-pressed="${T.drop}">${T.drop ? 'Add bets' : 'Take down'}</button></div>`, v => { if (v === 'close') { T.drop = false; L.paint(); return; } if (v === 'drop') T.drop = !T.drop; else if (v.startsWith('b:')) spot(v.slice(2)); moreSheet(); return false; });
  }

  // Odds that are still missing behind the line bet and the come bets.
  const missing = T => { const out = []; let left = T.bank; const add = (k, n) => { const o = oddsKey(k); if (!T.bets[k] || T.bets[o]) return; const u = CR.unit(o, n), x = Math.min(V.oddsAmt(T.r, o, n, T.bets[k], L.prefs().size), Math.floor(left / u) * u); if (x > 0) { left -= x; out.push([o, x]); } }; if (T.point) { add('pass', T.point); add('dont', T.point); } for (const n of NUMS) { add('come' + n, n); add('dc' + n, n); } return out; };
  function dock(T) {
    if (T.ask) { const q = T.ask; return `<div class="cr-ask"><p>${q.ask}</p>${q.pay ? `<div class="row nums four">${q.opts.map(([v, t], i) => `<button class="opt" data-a="call" data-v="${v}">${t}<kbd>${i + 1}</kbd></button>`).join('')}</div>` : `<div class="row acts three">${q.opts.map(([v, t, k, c]) => `<button class="act a-${c}" data-a="call" data-v="${v}">${t}<kbd>${k.toUpperCase()}</kbd></button>`).join('')}</div>`}</div>`; }
    if (T.busy) return '<div class="row wait"></div>';
    if (over(T)) return '<div class="row"><button class="go" data-a="end">See your results<kbd>Space</kbd></button></div>';
    const chips = [1, 5, 25, 100].map(v => `<button class="cb" data-a="chip" data-v="${v}" aria-pressed="${T.chip === v && !T.drop}" aria-label="Use $${v} chips" ${v > T.bank ? 'disabled' : ''}>${U.chip(v)}</button>`).join('');
    const mine = !T.shooter, line = lineOf(T), again = !T.point && !line && T.line && T.line.amt <= T.bank, miss = missing(T), need = mine && !T.point && !line;
    const quick = again ? `<button class="go" data-a="again">Same bet, ${U.money(T.line.amt)}<kbd>Space</kbd></button>` : miss.length ? `<button class="txt" data-a="odds">Add ${U.money(miss.reduce((a, x) => a + x[1], 0))} odds<kbd>O</kbd></button>` : '';
    const pass = need && T.crowd.list.length ? '<button class="txt" data-a="passdice">Pass the dice</button>' : '';
    const roll = need ? (again ? '' : '<button class="go" data-a="roll" disabled>Bet on the line first</button>') : `<button class="${again ? 'txt' : 'go'}" data-a="roll">${mine ? 'Roll the dice' : 'Next roll'}${again ? '' : '<kbd>Space</kbd>'}</button>`;
    return `<div class="row betrow cr-dock"><div class="bank"><span>Chips</span><b>${U.money(T.bank)}</b></div><div class="chips pickc">${chips}<button class="txt" data-a="drop" aria-pressed="${T.drop}" aria-label="Take a bet down" ${sum(T.bets) ? '' : 'disabled'}><span class="cr-lg">Take down</span><span class="cr-sm">Down</span></button></div><div class="cr-go">${again ? '' : quick}${pass}${roll}${again ? quick : ''}</div></div>`;
  }

  // ---------- Bets ----------
  const no = t => { U.toast(t, 'bad'); L.paint(); };
  function spot(v) {
    const T = L.T; if (!T || !idle(T) || over(T)) return;
    let k = v; const [t, n] = CR.parse(v), { point, bets, r } = T;
    if (v === 'odds') { const l = lineOf(T); if (!l) return no('The odds go behind a pass line or don\'t pass bet.'); if (!point) return no('Odds bets start after the point is set.'); k = oddsKey(l); }
    if (t === 'cbox') { k = bets['come' + n] ? 'comeO' + n : bets['dc' + n] ? 'dcO' + n : ''; if (!k) return no('Bet on Come first. The next roll moves that bet to its number.'); }
    if (t === 'place' && !bets[k]) { if (T.drop) k = bets['buy' + n] ? 'buy' + n : bets['lay' + n] ? 'lay' + n : k; else if (bets['buy' + n]) k = 'buy' + n; }
    if (T.drop) return down(k);
    if (!CR.KEYS.includes(k)) return;
    if (!CR.can(point, bets, k)) return no(/^(pass|dont)$/.test(k) ? 'The point is set. Bet on Come now, or wait for the next come-out roll.' : /^(come|dc)$/.test(k) ? 'Come bets start after the point is set. Now use the pass line.' : 'This bet is not possible now.');
    if ((k === 'pass' && bets.dont) || (k === 'dont' && bets.pass)) return no('Pass and don\'t pass cancel each other, and a 12 takes your pass line bet. Use only one of them.');
    const [kt, kn] = CR.parse(k), u = CR.unit(k, point), have = bets[k] || 0, odds = /O$/.test(kt), main = /^(pass|dont|come|dc|place|buy|lay|field)$/.test(kt), up = x => Math.ceil(x / u) * u;
    const base = odds ? bets[{ passO: 'pass', dontO: 'dont' }[kt] || kt.slice(0, -1) + kn] : 0, top = odds ? CR.maxOdds(r, k, kn || point, base) : Infinity;
    if (have >= top) return no(`This is the maximum: ${U.money(top)}.`);
    let to = odds && !have ? V.oddsAmt(r, k, kn || point, base, L.prefs().size) : up(have + Math.max(T.chip, main && !have ? T.min : 0)); to = Math.min(to, top);
    if (to - have > T.bank) { const x = Math.floor((have + T.bank) / u) * u; if (!odds || x <= have) return no('You do not have enough chips for this bet.'); to = x; }
    const add = to - have; put(T, k, add); if (!odds && !T.told[kt + u] && add % T.chip && add % T.min) { T.told[kt + u] = 1; U.toast(`${CR.name(k)} pays ${CR.payText(k)}, so bet in steps of $${u}.`); }
    U.sound('chip'); L.paint();
  }
  function put(T, k, x) { T.bets[k] = (T.bets[k] || 0) + x; T.bank -= x; T.fresh[k] = (T.fresh[k] || 0) + x; if (k === 'pass' || k === 'dont') T.line = { k, amt: T.bets[k] }; T.res = {}; }
  function down(k) {
    const T = L.T, x = T.bets[k]; if (!x) return no('You have no bet there.');
    if (CR.locked(T.point, k)) return no(k === 'pass' ? 'The pass line bet stays until it wins or loses.' : 'A come bet on a number stays until it wins or loses.');
    const o = oddsKey(k); for (const y of o !== k && T.bets[o] ? [k, o] : [k]) { T.bank += T.bets[y]; delete T.bets[y]; delete T.fresh[y]; }
    if (!sum(T.bets)) T.drop = false; U.sound('chip'); L.paint();
  }
  function addOdds() { const T = L.T, m = missing(T); for (const [k, x] of m) put(T, k, x); if (m.length) { U.sound('chip'); L.paint(); } }
  function again() { const T = L.T, l = T.line; if (!l || T.point || lineOf(T) || l.amt > T.bank) return; put(T, l.k, l.amt); U.sound('chip'); L.paint(); }
  const next = T => { const s = T.crowd.list.map(b => b.seat); T.shooter = s.find(x => x > T.shooter) || 0; };
  function passDice() { const T = L.T; if (T.shooter || T.point || lineOf(T) || !T.crowd.list.length) return; next(T); T.note = `You pass the dice to ${T.crowd.at(T.shooter).name}.`; T.news = []; L.paint(); }

  // ---------- One roll ----------
  const price = (T, ks) => ks.map(k => `${CR.name(k)} costs ${(CR.edge(T.r, k) * 100).toFixed(1)}% of each bet`).join('. ') + '. The pass line costs 1.4%.';
  const bars = (T, ks) => `<div class="hbars fit">${['pass', 'place6', ...ks].map(k => `<div><span>${k === 'place6' ? 'Place 6 or 8' : CR.name(k)}</span><span class="track"><i style="width:${Math.max(1, CR.edge(T.r, k) / 0.17 * 100)}%"></i></span><b>${(CR.edge(T.r, k) * 100).toFixed(1)}%</b></div>`).join('')}</div>`;
  async function roll() {
    const T = L.T; if (!T || !idle(T) || over(T)) return;
    if (T.hands && !T.point && L.timeToStop()) return;
    if (!T.shooter && !T.point && !lineOf(T)) return no('The shooter needs a bet on pass or don\'t pass.');
    const worse = Object.keys(T.fresh).filter(k => !CR.good(T.r, k)), stop = worse.filter(k => !T.sure.includes(k)), miss = missing(T);
    if (L.coach() === 'before') {
      if (stop.length) return U.sheet(`<h2>${stop.length > 1 ? 'These bets are' : 'This bet is'} expensive</h2><p>${price(T, stop)}</p>${bars(T, stop)}<div class="row"><button class="go" data-s="off">Take ${stop.length > 1 ? 'them' : 'it'} back</button><button class="txt" data-s="on">Bet anyway</button></div>`, v => {
        if (v === 'off') { for (const k of stop) { const x = T.fresh[k]; T.bank += x; T.bets[k] -= x; if (!T.bets[k]) delete T.bets[k]; delete T.fresh[k]; } U.closeSheet(); L.paint(); return false; }
        if (v === 'on') { T.sure = T.sure.concat(stop); U.closeSheet(); roll(); return false; }
        L.paint();
      });
      const id = T.point + ':' + T.hands;
      if (miss.length && T.skips < 2 && T.asked !== id) { T.asked = id; const x = miss.reduce((a, y) => a + y[1], 0); return U.sheet(`<h2>Your bet has no odds</h2><p>The odds bet pays the true odds, so it has no house edge. Put ${U.money(x)} behind your ${miss.length > 1 ? 'bets' : /^dont/.test(miss[0][0]) ? 'don\'t pass bet' : /^pass/.test(miss[0][0]) ? 'pass line bet' : 'come bet'}?</p><div class="row"><button class="go" data-s="add">Add ${U.money(x)} odds</button><button class="txt" data-s="on">Roll without odds</button></div>`, v => { if (v === 'add') { T.skips = 0; addOdds(); U.closeSheet(); roll(); return false; } if (v === 'on') { T.skips++; U.closeSheet(); roll(); return false; } L.paint(); }); }
    }
    // The bets are decisions, too. A bet with a house edge above 2% is a mistake.
    for (const k in T.fresh) if (T.free) L.grade(null, CR.good(T.r, k), T.fresh[k] * CR.edge(T.r, k)); else if (!CR.good(T.r, k)) { T.badBets++; T.wrong.push(`You bet ${U.money(T.fresh[k])} on ${V.the(k)}. This bet has a house edge of ${(CR.edge(T.r, k) * 100).toFixed(1)}%.`); }
    if (!T.free) { const l = lineOf(T); if (!T.point && T.bets[l] !== T.min) { T.noLine++; T.wrong.push(l ? `Your line bet was ${U.money(T.bets[l])}. The plan is ${U.money(T.min)}.` : 'You had no line bet on a come-out roll.'); } if (T.point && l && !T.bets[oddsKey(l)] && T.oddsFor !== T.hands0) { T.oddsFor = T.hands0; T.noOdds++; T.wrong.push(`The point was ${T.point}, and your line bet had no odds.`); } }
    const S = { r: T.r, point: T.point, shooter: T.shooter }, late = worse.slice();
    T.busy = true; T.fresh = {}; T.drop = false; T.res = {}; T.note = ''; T.showNet = false; T.news = T.hands ? T.crowd.turn(S) : [];
    if (T.shooter && !T.crowd.at(T.shooter)) next(T); S.shooter = T.shooter;
    T.crowd.bet(S); L.paint(); await L.nap(260); if (!T.live) return;
    T.rolling = true; T.dice = [1 + rnd(6), 1 + rnd(6)]; U.sound('dice'); L.paint(); await L.nap(720); if (!T.live) return;
    const [a, b] = T.dice, o = CR.roll(T.r, T.point, T.bets, a, b); T.rolling = false; T.log += '' + a + b; T.late = late;
    const qs = T.free && !L.prefs().call ? [] : questions(T, o);
    if (qs.length) { T.out = o; T.queue = qs; T.said = []; return ask(T); }
    done(T, o, '');
  }
  // What the player can say about this roll: the line bet, and one payout.
  function questions(T, o) {
    const out = [], l = lineOf(T), s = o.s, p = T.point;
    if (l && (!p || s === p || s === 7 || s === 11 || s < 4 || s === 12)) out.push({ key: V.keyOf(l, p, s), ask: `What happens to your ${l === 'pass' ? 'pass line' : 'don\'t pass'} bet?`, opts: V.WLS, ans: V.answer(l, p, s), why: (l === 'pass' ? V.passWhy : V.dontWhy)(p, s), what: p ? `Point ${p}, roll ${s}` : `Come-out roll ${s}` });
    const e = o.ev.filter(x => x.res === 'win' && /^(passO|dontO|comeO\d+|dcO\d+|place\d+)$/.test(x.k)).sort((x, y) => y.amt - x.amt)[0];
    if (e) {
      const [t, n0] = CR.parse(e.k), n = n0 || p, x = e.amt, [q, w] = CR.pays(e.k, n), lay = t === 'dontO' || t === 'dcO', wrong = BJ.shuffle([x, x * 2, x * 1.5, x * 1.2, x * 1.4, x / 2, x * 1.8, x * 2 / 3].map(y => Math.floor(y)).filter((y, i, all) => y !== e.win && y > 0 && all.indexOf(y) === i)).slice(0, 3);
      out.push({ pay: true, key: t === 'place' ? 'g|crplace|pay.' + n : lay ? 'g|crdont|lay.' + n : 'g|crodds|pay.' + n, ask: `Your ${U.money(x)} ${t === 'place' ? `on place ${n} wins` : `odds ${lay ? 'against' : 'on'} the ${n} win`}. How much?`, ans: String(e.win), opts: [e.win, ...wrong].sort((y, z) => y - z).map(y => [String(y), U.money(y)]), why: `${CR.name(e.k)} pays ${q} to ${w} on the ${n}, so ${U.money(x)} wins ${U.money(e.win)}.`, what: 'Payout' });
    }
    return out;
  }
  function ask(T) { T.ask = T.queue.shift(); T.busy = false; T.note = `"${CR.call(T.point, T.dice[0], T.dice[1])}."`; T.news = []; if (T.said.length) T.note = T.said[T.said.length - 1]; L.paint(); }
  function call(v) {
    const T = L.T, q = T && T.ask; if (!q || T.busy || !q.opts.some(o => o[0] === v)) return;
    const ok = v === q.ans, said = q.opts.find(o => o[0] === v)[1];
    L.grade(q.key, ok, 0, `${q.what}: you said "${said}". ${q.why}`); U.sound(ok ? 'ok' : 'no');
    if (T.free) T.said.push(ok ? 'Correct.' : `Not correct. ${q.why}`);
    T.ask = null; T.busy = true; if (T.queue.length) return ask(T);
    done(T, T.out, T.free ? T.said.filter(x => /^Not/.test(x)).join(' ') || 'Correct.' : '');
  }
  async function done(T, o, said) {
    const S = { r: T.r, point: T.point, shooter: T.shooter }, [a, b] = T.dice, was = T.point, before = all(T);
    T.crowd.roll(S, a, b); T.showNet = true; T.bets = o.bets; T.bank += o.back; T.point = o.point; T.res = {}; if (!was && o.point) T.hands0 = T.hands + 1;
    let win = 0, loss = 0; const wins = [], moves = [];
    for (const e of o.ev) {
      T.res[e.k] = e.win; if (e.win > 0) { win += e.win; wins.push(e); } else loss -= e.win;
      if (e.res === 'move') moves.push(`Your ${e.k === 'come' ? 'come' : 'don\'t come'} bet moves to the ${e.to}.`); if (e.res === 'off') moves.push('The odds on your come bet come back.');
      if (e.res !== 'move' && e.res !== 'off') { const g = CR.kind(e.k), t = T.tally[g] = T.tally[g] || { n: 0, put: 0, exp: 0, net: 0 }; t.n++; t.put += e.amt; t.exp += e.amt * CR.edge(T.r, e.k); t.net += e.win; }
    }
    const nm = e => /O$/.test(CR.parse(e.k)[0]) && !/\d/.test(e.k) ? 'the odds' : V.the(e.k);
    const detail = wins.length > 1 && wins.length < 4 ? `: ${wins.map(e => `${U.money(e.win)} for ${nm(e)}`).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : '';
    const money = [win ? `You win ${U.money(win)}${detail}.` : '', loss ? `You lose ${U.money(loss)}.` : '', o.ev.some(e => e.res === 'push') ? 'Your don\'t bet is a push.' : ''].filter(Boolean);
    const late = T.late && T.late.length && L.coach() === 'after' ? price(T, T.late) : '';
    const talk = `"${CR.call(was, a, b)}."`;
    T.note = [said, talk, ...money, ...moves, late].filter(Boolean).join(' '); T.news = [];
    if (o.seven) { next(T); T.note += T.shooter ? ` ${T.crowd.at(T.shooter).name} gets the dice.` : ' The dice come to you.'; }
    T.sq += (all(T) - before) ** 2; T.busy = false;
    const x = T.bank; T.bank = all(T); L.round(); T.bank = x; if (T.free) L.keep(); // The chart shows all your chips, also the ones on the layout.
    if (!T.free && T.bank < T.min * 6 && !sum(T.bets)) { T.buy += D.exam.bank - T.bank; T.bank = D.exam.bank; T.note += ' Your session bank is almost gone. For this test you get a new one.'; }
    U.sound(win > loss ? 'chip' : ''); L.paint(); await L.nap(1000); if (T.live && idle(T) && !T.point && !sheetOpen()) L.timeToStop();
  }
  const sheetOpen = () => { const d = U.$('#sheet'); return d && d.open; };

  // ---------- Report ----------
  function verdict(S, acc) {
    const kinds = Object.keys(S.tally), bad = kinds.filter(k => S.tally[k].put && S.tally[k].exp / S.tally[k].put > 0.0201), swing = Math.round(Math.sqrt(S.sq));
    const free = S.tally.odds, line = S.tally.pass || S.tally.dont;
    return `${S.dec < 20 ? 'This was a short session. ' : acc >= 95 ? 'You know this game well enough for a real table. ' : `Aim for 95% or more.${bad.length ? ' Leave out the bets with a high house edge.' : ' The calls that you missed are in your daily review.'} `}${line && !free ? 'You did not use the odds bet. It is the only bet with no house edge. ' : ''}${S.hands ? `The result is mostly luck: with your bets, a normal swing in ${U.count(S.hands, 'roll')} is about ${U.money(swing)} up or down.` : ''}`;
  }
  function report(S) {
    const ks = Object.keys(S.tally).sort((a, b) => S.tally[b].put - S.tally[a].put), cost = ks.reduce((a, k) => a + S.tally[k].exp, 0), pc = t => (t.put ? t.exp / t.put * 100 : 0).toFixed(1) + '%';
    return `${ks.length ? `<h2>Your bets</h2><p>The house edge on these bets costs about ${U.money(Math.round(cost * 100) / 100)} on average.</p><table class="plain"><thead><tr><th>Bet</th><th>Total bet</th><th>House edge</th><th>Result</th></tr></thead><tbody>${ks.map(k => `<tr><td>${CR.KINDS[k]}<small>${U.count(S.tally[k].n, 'time')}</small></td><td>${U.money(S.tally[k].put)}</td><td>${pc(S.tally[k])}</td><td>${U.gain(S.tally[k].net)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${L.people(S, 'Cost per $100', b => b.put ? '$' + (b.exp / b.put * 100).toFixed(2) : '')}`;
  }

  // ---------- Controls ----------
  function act(T, a, v) {
    if (a === 'spot') spot(v); else if (a === 'roll') roll(); else if (a === 'call') call(v); else if (a === 'end') { if (over(T)) L.finish(); }
    else if (!idle(T) || over(T)) return;
    else if (a === 'chip') { T.chip = +v; T.drop = false; L.paint(); } else if (a === 'drop') { T.drop = !T.drop; if (T.drop) U.toast('Tap a bet to take it down.'); L.paint(); } else if (a === 'odds') addOdds(); else if (a === 'again') again(); else if (a === 'passdice') passDice(); else if (a === 'more') moreSheet();
  }
  function key(T, k) {
    if (T.ask) { const q = T.ask, o = q.pay ? /^[1-4]$/.test(k) && q.opts[k - 1] : q.opts.find(x => x[2] === k.toLowerCase()); if (o) { call(o[0]); return true; } return false; }
    if (!idle(T)) return false;
    if (k === ' ' || k === 'Enter') { if (over(T)) L.finish(); else if (!T.point && !lineOf(T) && T.line && T.line.amt <= T.bank) again(); else roll(); return true; }
    if (/^[1-4]$/.test(k)) { act(T, 'chip', [1, 5, 25, 100][k - 1]); return true; }
    const m = { p: 'pass', d: 'dont', c: 'come', f: 'field' }[k]; if (m) { spot(m); return true; }
    if (k === 'o') { if (missing(T).length) addOdds(); else spot('odds'); return true; }
    if (k === 'm') { moreSheet(); return true; } if (k === 't') { if (sum(T.bets)) act(T, 'drop'); return true; }
    return false;
  }
  BJ.game('craps').live = BJ.makeLive(D);
})(typeof window !== 'undefined' ? window : globalThis);
