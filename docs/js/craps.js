// Craps: the bets, exact odds, one roll of the dice and the simulated players. No page code here.
(function (g) {
  'use strict';
  const BJ = g.BJ, { rnd, pick } = BJ, V = BJ.valid, chance = p => BJ.random() < p;
  const CR = BJ.craps = {};
  const NUMS = CR.NUMS = [4, 5, 6, 8, 9, 10], isNum = n => NUMS.includes(n);
  // The number of dice combinations for a total, out of 36.
  const ways = CR.ways = n => 6 - Math.abs(7 - n), group = n => n === 4 || n === 10 ? 0 : n === 5 || n === 9 ? 1 : 2;
  CR.group = group;

  // ---------- Tables ----------
  // odds: the largest odds bet as a multiple of the line bet, on 4 and 10, on 5 and 9, on 6 and 8. f12: what the field pays on a 12.
  CR.TABLES = [
    { id: 's345', name: '3-4-5X odds', odds: [3, 4, 5], f12: 3, tag: '3-4-5X odds, field pays triple on 12', seen: 'The most common table in Las Vegas. Start here.' },
    { id: 's345d', name: '3-4-5X odds, low field', odds: [3, 4, 5], f12: 2, tag: '3-4-5X odds, field pays double on 12', seen: 'The same table, but the field bet costs twice as much. Read the layout.' },
    { id: 'x2', name: 'Double odds', odds: [2, 2, 2], f12: 3, tag: '2X odds, field pays triple on 12', seen: 'Small casinos and some older tables.' },
    { id: 'x10', name: '10X odds', odds: [10, 10, 10], f12: 3, tag: '10X odds, field pays triple on 12', seen: 'Some casinos downtown and away from the Strip.' },
    { id: 'x20', name: '20X odds', odds: [20, 20, 20], f12: 3, tag: '20X odds, field pays triple on 12', seen: 'Rare. A few casinos use it to bring in regular players.' },
  ];
  CR.table = id => CR.TABLES.find(t => t.id === id) || CR.TABLES[0];

  // ---------- Bets ----------
  // A key is a type and sometimes a number. pass, dont: line bets. come, dc: the Come and Don't come boxes. come6, dc6: such a bet after it moved to the 6.
  // passO, dontO, comeO6, dcO6: the odds behind these bets. place6, buy4, lay4, hard6. field, any7, crap (any craps), x2, x3, x11, x12, horn: one roll.
  const parse = CR.parse = k => { const m = /^([a-z]+O?)(\d*)$/.exec(k); return m ? [m[1], +m[2] || 0] : ['', 0]; };
  const KEYS = CR.KEYS = ['pass', 'passO', 'dont', 'dontO', 'come', 'dc', 'field', 'any7', 'crap', 'x2', 'x3', 'x11', 'x12', 'horn', 'hard4', 'hard6', 'hard8', 'hard10', ...['come', 'comeO', 'dc', 'dcO', 'place', 'buy', 'lay'].flatMap(t => NUMS.map(n => t + n))];
  const FIX = { pass: 'Pass line', passO: 'Pass line odds', dont: 'Don\'t pass', dontO: 'Don\'t pass odds', come: 'Come', dc: 'Don\'t come', field: 'Field', any7: 'Any seven', crap: 'Any craps', x2: 'Two', x3: 'Three', x11: 'Eleven', x12: 'Twelve', horn: 'Horn' };
  // Groups of bets in the report. The short names are also in the saved sessions.
  CR.KINDS = { pass: 'Pass line', dont: 'Don\'t pass', odds: 'Odds', come: 'Come bets', dc: 'Don\'t come', in: 'Place 6 and 8', out: 'Place 4, 5, 9, 10', buy: 'Buy bets', lay: 'Lay bets', field: 'Field', hard: 'Hardways', one: 'Center bets for one roll' };
  CR.kind = k => { const [t, n] = parse(k); return /O$/.test(t) ? 'odds' : t === 'place' ? (group(n) === 2 ? 'in' : 'out') : CR.KINDS[t] ? t : 'one'; };
  CR.name = k => { if (FIX[k]) return FIX[k]; const [t, n] = parse(k); return { come: `Come bet on ${n}`, comeO: `Odds on the come ${n}`, dc: `Don't come on ${n}`, dcO: `Odds on the don't come ${n}`, place: `Place ${n}`, buy: `Buy ${n}`, lay: `Lay ${n}`, hard: `Hard ${n}` }[t]; };
  // Payouts as [win, for each]. True odds: 2 to 1, 3 to 2, 6 to 5.
  const TRUE = CR.TRUE = [[2, 1], [3, 2], [6, 5]], LAY = CR.LAY = [[1, 2], [2, 3], [5, 6]], PLACE = CR.PLACE = [[9, 5], [7, 5], [7, 6]], ONE = [1, 1];
  CR.pays = (k, point) => { const [t, n0] = parse(k), n = n0 || point || 4, i = group(n); return t === 'passO' || t === 'comeO' || t === 'buy' ? TRUE[i] : t === 'dontO' || t === 'dcO' || t === 'lay' ? LAY[i] : t === 'place' ? PLACE[i] : t === 'hard' ? (i ? [9, 1] : [7, 1]) : { any7: [4, 1], crap: [7, 1], x2: [30, 1], x12: [30, 1], x3: [15, 1], x11: [15, 1] }[k] || ONE; };
  CR.payText = (k, point) => CR.pays(k, point).join(' to ');
  // Bets are even multiples of a unit, so that the dealer can pay them exactly.
  CR.unit = (k, point) => { const [t, n0] = parse(k), i = group(n0 || point || 4); return t === 'place' ? (i === 2 ? 6 : 5) : t === 'passO' || t === 'comeO' || t === 'buy' ? [1, 2, 5][i] : t === 'dontO' || t === 'dcO' || t === 'lay' ? [2, 3, 6][i] : t === 'horn' ? 4 : 1; };
  // The fee on a buy or lay bet: 5%, at least $1, in full dollars, and only on a win.
  const fee = CR.fee = amt => Math.max(1, Math.floor(amt * 0.05 + 1e-9));

  // House edge as a part of the bet, for each bet that ends. Pushes on don't pass count as bets.
  CR.edge = (r, k) => {
    const [t, n] = parse(k), w = ways(n), p = w / (w + 6), pay = q => q[0] / q[1];
    switch (t) {
      case 'pass': case 'come': return 7 / 495; case 'dont': case 'dc': return 3 / 220; case 'passO': case 'comeO': case 'dontO': case 'dcO': return 0;
      case 'place': return 1 - p * (1 + pay(PLACE[group(n)])); case 'buy': return 1 - p * (1 + pay(TRUE[group(n)]) - 0.05); case 'lay': return 1 - (1 - p) * (1 + 0.95 * pay(LAY[group(n)]));
      case 'field': return (r.f12 === 3 ? 1 : 2) / 36; case 'hard': return n === 4 || n === 10 ? 1 / 9 : 1 / 11; case 'any': return 1 / 6; case 'crap': return 1 / 9; case 'x': return n === 2 || n === 12 ? 5 / 36 : 1 / 9; case 'horn': return 1 / 8;
    }
    return 0;
  };
  // If the fee is due on each bet, not only on a win.
  CR.edgeAlways = (t, n) => { const x = t === 'buy' ? 1 : LAY[group(n)][0] / LAY[group(n)][1]; return 0.05 * x / (1 + 0.05 * x); };
  // Chance that a bet ends on one roll. A line bet needs 3.38 rolls on average.
  CR.ends = k => { const [t, n] = parse(k); return n && t !== 'x' && t !== 'any' ? (ways(n) + 6) / 36 : ['pass', 'come', 'dont', 'dc'].includes(t) ? 165 / 557 : 1; };
  CR.perRoll = (r, k) => CR.edge(r, k) * CR.ends(k);
  // The house edge on all your money when you add odds behind the line bet. o: multiples like [3, 4, 5].
  CR.withOdds = o => 7 / 495 / (1 + (6 * o[0] + 8 * o[1] + 10 * o[2]) / 36);
  CR.withLay = o => 3 / 220 / (1 + (6 * o[0] * 2 + 8 * o[1] * 1.5 + 10 * o[2] * 1.2) / 36);
  // Good bets cost 2% or less.
  CR.good = (r, k) => CR.edge(r, k) <= 0.0201;
  // The largest odds bet behind a line, come, don't pass or don't come bet. n: the number.
  CR.maxOdds = (r, k, n, base) => { const [t] = parse(k), i = group(n), top = base * r.odds[i], u = CR.unit(k, n), x = t === 'dontO' || t === 'dcO' ? top * LAY[i][1] / LAY[i][0] : top; return Math.floor(x / u + 1e-9) * u; };
  // Can this bet go on the layout now?
  CR.can = (point, bets, k) => { const [t, n] = parse(k); if (!KEYS.includes(k)) return false; if (t === 'pass' || t === 'dont') return !point; if (t === 'passO') return !!(point && bets.pass); if (t === 'dontO') return !!(point && bets.dont); if (t === 'comeO') return !!bets['come' + n]; if (t === 'dcO') return !!bets['dc' + n]; if (t === 'come' || t === 'dc') return !!point && !n; return true; };
  // A pass line bet after the point and a come bet on a number stay until they win or lose.
  CR.locked = (point, k) => { const [t, n] = parse(k); return t === 'pass' ? !!point : t === 'come' && n > 0; };
  // These bets do nothing on a come-out roll.
  CR.off = (point, k) => !point && /^(place|buy|comeO)/.test(k);

  // ---------- One roll ----------
  // Returns the new bets, the chips that come back to the player, the new point, and one line for each bet that ends or moves.
  CR.roll = (r, point, bets, a, b) => {
    const s = a + b, hard = a === b, next = {}, ev = [], out = { bets: next, ev, back: 0, net: 0, point, s, a, b, made: false, seven: false };
    const keep = (k, x) => { next[k] = (next[k] || 0) + x; };
    const win = (k, x, [p, q], stays, f) => { const w = Math.max(0, Math.floor(x * p / q + 1e-9) - (f || 0)); ev.push({ k, amt: x, res: 'win', win: w }); out.back += w + (stays ? 0 : x); out.net += w; if (stays) keep(k, x); };
    const lose = (k, x) => { ev.push({ k, amt: x, res: 'lose', win: -x }); out.net -= x; }, back = (k, x, res) => { ev.push({ k, amt: x, res, win: 0 }); out.back += x; };
    for (const k in bets) {
      const x = bets[k], [t, n] = parse(k), pay = CR.pays(k, point), on = point > 0;
      if (t === 'pass') { if (on ? s === point : s === 7 || s === 11) win(k, x, ONE, true); else if (on ? s === 7 : s < 4 || s === 12) lose(k, x); else keep(k, x); }
      else if (t === 'dont') { if (on ? s === 7 : s === 2 || s === 3) win(k, x, ONE, true); else if (on ? s === point : s === 7 || s === 11) lose(k, x); else { if (!on && s === 12) ev.push({ k, amt: x, res: 'push', win: 0 }); keep(k, x); } }
      else if (t === 'passO') { if (s === point) win(k, x, pay); else if (s === 7) lose(k, x); else keep(k, x); }
      else if (t === 'dontO') { if (s === 7) win(k, x, pay); else if (s === point) lose(k, x); else keep(k, x); }
      else if (t === 'come' && !n) { if (s === 7 || s === 11) win(k, x, ONE); else if (!isNum(s)) lose(k, x); else { ev.push({ k, amt: x, res: 'move', win: 0, to: s }); keep('come' + s, x); } }
      else if (t === 'dc' && !n) { if (s === 7 || s === 11) lose(k, x); else if (s === 2 || s === 3) win(k, x, ONE); else if (s === 12) back(k, x, 'push'); else { ev.push({ k, amt: x, res: 'move', win: 0, to: s }); keep('dc' + s, x); } }
      else if (t === 'come' || t === 'comeO') { if (s !== n && s !== 7) keep(k, x); else if (t === 'comeO' && !on) back(k, x, 'off'); else if (s === n) win(k, x, pay); else lose(k, x); }
      else if (t === 'dc' || t === 'dcO') { if (s === 7) win(k, x, pay); else if (s === n) lose(k, x); else keep(k, x); }
      else if (t === 'place' || t === 'buy') { if (!on || (s !== n && s !== 7)) keep(k, x); else if (s === n) win(k, x, pay, true, t === 'buy' ? fee(x) : 0); else lose(k, x); }
      else if (t === 'lay') { if (s === 7) win(k, x, pay, true, fee(Math.floor(x * pay[0] / pay[1]))); else if (s === n) lose(k, x); else keep(k, x); }
      else if (t === 'hard') { if (s === n && hard) win(k, x, pay, true); else if (s === n || s === 7) lose(k, x); else keep(k, x); }
      else if (t === 'field') { if (s === 2) win(k, x, [2, 1]); else if (s === 12) win(k, x, [r.f12, 1]); else if ([3, 4, 9, 10, 11].includes(s)) win(k, x, ONE); else lose(k, x); }
      else if (t === 'horn') { if (s === 2 || s === 12) win(k, x, [27, 4]); else if (s === 3 || s === 11) win(k, x, [3, 1]); else lose(k, x); }
      else if (t === 'any' ? s === 7 : t === 'crap' ? s < 4 || s === 12 : s === n) win(k, x, pay); else lose(k, x);
    }
    if (!point) { if (isNum(s)) out.point = s; } else if (s === point) { out.point = 0; out.made = true; } else if (s === 7) { out.point = 0; out.seven = true; }
    return out;
  };
  CR.sum = bets => { let s = 0; for (const k in bets) s += bets[k]; return s; };

  // What the stickman says.
  const WORD = CR.WORD = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Yo, eleven', 12: 'Twelve' };
  CR.call = (point, a, b) => {
    const s = a + b, w = WORD[s] + (a === b && isNum(s) ? ', the hard way' : '');
    if (!point) return { 2: 'Two, craps, aces', 3: 'Three, craps, ace deuce', 7: 'Seven, front line winner', 11: 'Yo, eleven, front line winner', 12: 'Twelve, craps, boxcars' }[s] || `${w}. Mark the ${WORD[s].toLowerCase()}`;
    return s === point ? `${w}, winner, pay the line` : s === 7 ? 'Seven out, line away' : s === 2 ? 'Aces, craps two' : s === 3 ? 'Ace deuce, craps three' : s === 12 ? 'Boxcars, craps twelve' : w;
  };

  // ---------- The shooter ----------
  // Chance that the same person still rolls after n rolls.
  CR.survive = n => { let c = 1, p = NUMS.map(() => 0); for (let i = 0; i < n; i++) { const q = NUMS.map((x, j) => p[j] * (1 - (ways(x) + 6) / 36) + c * ways(x) / 36), back = NUMS.reduce((a, x, j) => a + p[j] * ways(x) / 36, 0); c = c * 12 / 36 + back; p = q; } return c + p.reduce((a, x) => a + x, 0); };
  // Average number of rolls for one shooter: 1671 / 196.
  CR.HAND = 1671 / 196;

  // Chance to lose a session bank with one unit on the pass line each time, plus odds. Exact, in steps of a tenth of a unit.
  // o: odds multiples. at: the numbers of rolls to report, from low to high.
  CR.risk = (units, o, at) => {
    const S = 10, top = (units + 400) * S, N = at[at.length - 1], out = [], cap = x => Math.min(x, top), mk = () => new Float64Array(top + 1);
    // Odds that the bank can pay, in steps that pay exactly.
    const odd = [0, 1, 2].map(i => { const m = new Int32Array(top + 1), u = [1, 2, 5][i]; for (let x = S; x <= top; x++) m[x] = Math.floor(Math.min(o[i] * S, x - S) / u) * u; return m; });
    let c = mk(), p = [mk(), mk(), mk()], dead = 0; c[units * S] = 1;
    for (let n = 1; n <= N; n++) {
      const c2 = mk(), p2 = [mk(), mk(), mk()], add = (x, w) => { if (x < S) dead += w; else c2[cap(x)] += w; };
      for (let x = S; x <= top; x++) {
        const w = c[x]; if (w > 1e-13) { add(x + S, w * 8 / 36); add(x - S, w * 4 / 36); for (let i = 0; i < 3; i++) p2[i][x] += w * (6 + 2 * i) / 36; }
        for (let i = 0; i < 3; i++) { const q = p[i][x]; if (q < 1e-13) continue; const k = 3 + i, d = odd[i][x]; add(x + S + d * TRUE[i][0] / TRUE[i][1], q * k / 36); add(x - S - d, q * 6 / 36); p2[i][x] += q * (30 - k) / 36; }
      }
      c = c2; p = p2; if (at.includes(n)) out.push(dead);
    }
    return out;
  };

  // The same numbers for 240 rolls, about two hours, so that a phone does not calculate them again. Rows: 20, 30, 50 and 100 units. Columns: no odds, 2X, 3-4-5X.
  CR.RISK = { units: [20, 30, 50, 100], odds: [[0, 0, 0], [2, 2, 2], [3, 4, 5]], p: [[2.1, 42.1, 63.4], [0, 22.1, 47.2], [0, 3.8, 22.7], [0, 0, 1.4]] };

  // ---------- Simulated players ----------
  // plan(b, S, put): put(key, amount) adds a bet when the rules and the chips allow it. It brings the bet up to this amount.
  const odds = (b, S, put, x) => { if (S.point && b.bets.pass) put('passO', b.bets.pass * x); }, six = u => Math.max(6, Math.round(u * 1.2 / 6) * 6), five = u => Math.max(5, Math.round(u / 5) * 5);
  CR.STYLES = {
    line: { name: 'Line and odds', w: 5, stay: 110, text: 'Pass line with double odds', note: 'The cheapest way to play. The odds have no house edge.', plan(b, S, put) { put('pass', b.unit); odds(b, S, put, 2); } },
    come: { name: 'Line and come bets', w: 3, stay: 110, text: 'Pass line, come bets and odds', note: 'Many numbers in play, all at the lowest price. The swings are large.', plan(b, S, put) { put('pass', b.unit); odds(b, S, put, 2); if (S.point && NUMS.filter(n => b.bets['come' + n]).length < 2) put('come', b.unit); for (const n of NUMS) if (b.bets['come' + n]) put('comeO' + n, b.unit * 2); } },
    six: { name: 'Six and eight', w: 4, stay: 90, text: 'Places the 6 and the 8', note: 'Place 6 and place 8 cost 1.5%. Only the line bets are cheaper.', plan(b, S, put) { if (S.shooter === b.seat) put('pass', b.unit); if (S.point) for (const n of [6, 8]) if (n !== S.point || !b.bets.pass) put('place' + n, six(b.unit)); } },
    across: { name: 'Bets across', w: 3, stay: 70, text: 'Places every number', note: 'Wins often, but the 4, 5, 9 and 10 cost 4 to 6.7%.', plan(b, S, put) { put('pass', b.unit); if (S.point) for (const n of NUMS) if (n !== S.point) put('place' + n, group(n) === 2 ? six(b.unit) : five(b.unit)); } },
    dark: { name: 'Dark side', w: 2, stay: 90, text: 'Bets on don\'t pass', note: 'Bets that the 7 comes first. It is a little cheaper than the pass line.', plan(b, S, put) { put('dont', b.unit); if (S.point && b.bets.dont && b.stay % 2) put('dontO', b.unit * 2); } },
    center: { name: 'Loves the center', w: 3, stay: 45, text: 'Hardways and long shots', note: 'Center bets cost 9 to 17% of each bet.', plan(b, S, put) { put('pass', b.unit); const u = Math.max(1, Math.round(b.unit / 15)); if (S.point) { if (b.stay % 2) { put('hard6', u * 5); put('hard8', u * 5); } else { put('hard4', u * 5); put('hard10', u * 5); } } if (chance(0.35)) put(pick(['x11', 'crap', 'any7', 'horn']), pick([4, 8]) * u); } },
    field: { name: 'Field player', w: 2, stay: 50, text: 'Bets the field on every roll', note: 'The field looks good, but it loses 20 of 36 rolls, and a bet ends on each roll.', plan(b, S, put) { if (S.shooter === b.seat) put('pass', b.unit); put('field', b.unit); } },
    iron: { name: 'Iron cross', w: 2, stay: 60, text: 'Field, 5, 6 and 8 together', note: 'Wins on every roll except a 7, and then loses everything. The average is still negative.', plan(b, S, put) { put('pass', b.unit); if (S.point) { put('field', b.unit); for (const n of [5, 6, 8]) if (n !== S.point) put('place' + n, n === 5 ? five(b.unit) : six(b.unit)); } } },
    press: { name: 'Presses the wins', w: 2, stay: 60, text: 'Doubles a place bet after it wins', note: 'Turns small wins into larger bets. Most of them end with a 7.', plan(b, S, put) { put('pass', b.unit); if (S.point) for (const n of [6, 8]) if (n !== S.point) put('place' + n, six(b.unit) * Math.min(16, 2 ** ((b.hit || {})[n] || 0))); } },
    first: { name: 'First timer', w: 2, stay: 40, units: [1], buys: [10, 15], text: 'Plays the line, and forgets the odds', note: 'A good bet, but without the free odds.', plan(b, S, put) { put('pass', b.unit); if (chance(0.06)) put('field', b.unit); } },
  };
  CR.TYPES = [['pass', 'Pass'], ['dont', 'Don\'t'], ['place', 'Place'], ['field', 'Field'], ['hard', 'Hard'], ['come', 'Come']];
  CR.Guests = class extends BJ.Guests {
    constructor(o) { super(Object.assign({ styles: CR.STYLES, spots: 6, goal: [0, 3, 5], buys: [20, 30, 40], units: [1, 1, 1, 2], rate: 0.4, arrives: 'steps up', keep: ['put', 'exp', 'bets', 'hit'], make: () => ({ put: 0, exp: 0, bets: {}, hit: {} }) }, o)); }
    // Everybody bets before the dice go out. S: { r, point, shooter }.
    bet(S) {
      for (const b of this.list) {
        const put = (k, want) => {
          if (!CR.can(S.point, b.bets, k)) return;
          const [t, n] = parse(k), u = CR.unit(k, S.point), top = /O$/.test(t) ? CR.maxOdds(S.r, k, n || S.point, b.bets[{ passO: 'pass', dontO: 'dont' }[t] || t.slice(0, -1) + n]) : Infinity;
          const have = b.bets[k] || 0, add = Math.min(Math.ceil(Math.min(want, top) / u) * u, top) - have, x = Math.min(add, Math.floor(b.bank / u) * u);
          if (x > 0 && (have || x >= Math.min(this.min, want))) { b.bets[k] = have + x; b.bank -= x; }
        };
        if (b.bank >= this.min || CR.sum(b.bets)) this.kind(b).plan(b, S, put);
        // The person with the dice needs a line bet.
        if (S.shooter === b.seat && !S.point && !b.bets.pass && !b.bets.dont) put('pass', this.min);
      }
    }
    roll(S, a, c) {
      for (const b of this.list) {
        const o = CR.roll(S.r, S.point, b.bets, a, c); b.bets = o.bets; b.bank += o.back; b.net = o.net; b.total += o.net; b.rounds++;
        for (const e of o.ev) if (e.res === 'win' || e.res === 'lose' || e.res === 'push') { b.put += e.amt; b.exp += e.amt * CR.edge(S.r, e.k); }
        b.hit = b.hit || {}; for (const e of o.ev) { const [t, n] = parse(e.k); if (t === 'place') { if (e.res === 'win') b.hit[n] = (b.hit[n] || 0) + 1; else b.hit[n] = 0; } }
      }
    }
    // People leave only between points, without bets on the layout.
    turn(S) {
      for (const b of this.list) if (!S.point && b.rounds >= b.stay && !Object.keys(b.bets).some(k => CR.locked(0, k))) { b.bank += CR.sum(b.bets); b.bets = {}; }
      return super.turn(b => !CR.sum(b.bets));
    }
  };

  // ---------- Saved data ----------
  const SPEC = { rolls: [240, 120, 30, 0], seats: [1, 2, 0], min: [15, 5, 10, 25, 50], call: [true, false], size: ['double', 'single', 'full'] };
  const DICE = /^([1-6][1-6]){0,60}$/, whole = x => typeof x === 'number' && x > 0 && x < 1e7 && x === Math.floor(x);
  const cleanBets = CR.cleanBets = (o, point) => {
    const b = {}; o = o && typeof o === 'object' ? o : {};
    for (const k of KEYS) if (whole(o[k])) b[k] = o[k];
    for (const k in b) { const [t, n] = parse(k); if (/O$/.test(t) && !b[{ passO: 'pass', dontO: 'dont' }[t] || t.slice(0, -1) + n] || (!point && (k === 'passO' || k === 'dontO'))) delete b[k]; }
    return b;
  };
  BJ.saves.craps = {
    fresh: () => ({ rules: 's345', prefs: V.prefs({}, SPEC), play: V.play(), free: null }),
    clean(o) {
      const f = o.free; let free = null;
      if (f && typeof f === 'object' && typeof f.log === 'string' && DICE.test(f.log)) {
        const point = isNum(f.point) ? f.point : 0, tally = {}; for (const k in f.tally && typeof f.tally === 'object' ? f.tally : {}) if (CR.KINDS[k] && f.tally[k] && typeof f.tally[k] === 'object') tally[k] = { n: V.num(f.tally[k].n, 0), put: V.num(f.tally[k].put, 0), exp: V.num(f.tally[k].exp, 0), net: V.num(f.tally[k].net, 0) };
        free = Object.assign(V.live(f), { rules: CR.table(f.rules).id, log: f.log, point, bets: cleanBets(f.bets, point), shooter: Math.max(0, Math.min(6, V.num(f.shooter, 0) | 0)), line: f.line && ['pass', 'dont'].includes(f.line.k) && whole(f.line.amt) ? { k: f.line.k, amt: f.line.amt } : null, sq: Math.max(0, V.num(f.sq, 0)), sure: V.list(f.sure).filter(k => KEYS.includes(k)), tally, people: V.guests(f.people, CR.STYLES, 6, b => ({ put: Math.max(0, V.num(b.put, 0)), exp: Math.max(0, V.num(b.exp, 0)), bets: cleanBets(b.bets, point), hit: {} })) });
      }
      return { rules: CR.table(o.rules).id, prefs: V.prefs(o.prefs, SPEC), play: V.play(o.play), free };
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
