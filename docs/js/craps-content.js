// Craps lessons, questions, pictures, charts and settings.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, CR = BJ.craps, { rnd, pick } = BJ, { gen, choose, mcq, near, hbars, p1, p2, bank } = BJ.kit;
  const { NUMS, ways, group } = CR, set = () => BJ.store.s.games.craps, rules = () => CR.table(set().rules), cap = U.cap, R0 = CR.TABLES[0];
  const E = (k, r) => CR.edge(r || R0, k), an = n => (n === 8 || n === 11 ? 'an ' : 'a ') + n, m0 = n => '$' + Math.round(n).toLocaleString('en-US');
  const HR = 140; // rolls in one hour
  // Short words in the first column stay on one line.
  const table = (head, rows) => BJ.kit.table(head, rows.map(x => [String(x[0]).length < 11 ? String(x[0]).replace(/ /g, '\u00a0') : x[0], ...x.slice(1)]));
  const low = k => CR.name(k).replace(/^[A-Z]/, c => c.toLowerCase()), the = k => (/^(pass|field|horn)$/.test(k) ? 'the ' : '') + low(k), X345 = '<span class="nb">3-4-5X</span>';

  // ---------- Pictures ----------
  // Two dice with a given total.
  const dice = s => { const lo = Math.max(1, s - 6), a = lo + rnd(Math.min(6, s - 1) - lo + 1); return [a, s - a]; };
  const puck = p => p ? `<span class="cr-puck on" role="img" aria-label="The puck is on. The point is ${p}"><small>On</small><b>${p}</b></span>` : '<span class="cr-puck" role="img" aria-label="The puck is off"><b>Off</b></span>';
  const scene = (p, d, more) => () => `<div class="scene cr-scene">${p === null ? '' : puck(p)}${U.dice(d[0], d[1])}${more || ''}</div>`;
  const seq = l => `<ol class="cr-seq">${l.map(([a, b, t]) => `<li>${U.dice(a, b)}<span>${t}</span></li>`).join('')}</ol>`;
  // All 36 combinations as a pyramid.
  const pyramid = () => `<div class="cr-pyr" role="img" aria-label="Ways to roll each total: ${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `${n}: ${ways(n)}`).join(', ')}">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `<div class="${n === 7 ? 'hot' : ''}">${Array.from({ length: ways(n) }, (_, i) => { const a = Math.max(1, n - 6) + i; return U.dice(a, n - a); }).join('')}<b>${n}</b></div>`).join('')}</div>`;
  // The layout. cell(k) gives [tag attributes, content, class], so the lesson picture and the live table look the same.
  const WORDS = { 4: '4', 5: '5', 6: 'Six', 8: '8', 9: 'Nine', 10: '10' };
  const layout = (r, cell, o) => {
    o = o || {}; const el = cell ? 'button' : 'div';
    const one = (k, c, label, small) => { const [at, inner, cls] = cell ? cell(k) : ['', '', '']; if (o.blank && !/^place/.test(k)) label = small = ''; return `<${el} class="cr-spot ${c} ${o.mark === k ? 'lit' : ''} ${cls || ''}" ${at || ''}>${label ? `<b>${label}</b>` : ''}${small ? `<small>${small}</small>` : ''}${inner || ''}</${el}>`; };
    return `<div class="cr-lay ${cell ? '' : 'pic'}"><div class="cr-nums">${NUMS.map(n => `<div class="cr-num ${o.point === n ? 'on' : ''} ${o.mark === 'num' ? 'lit' : ''}">${o.point === n ? '<i class="cr-on">On</i>' : ''}${one('place' + n, 'cr-place', WORDS[n], '')}${one('cbox' + n, 'cr-box', '', cell ? '' : '')}</div>`).join('')}</div>
      ${one('come', 'cr-come', 'Come', '')}${one('dc', 'cr-dc', 'Don\'t come', cell ? '' : 'Bar 12')}${one('field', 'cr-field', 'Field', cell ? '' : `2, 3, 4, 9, 10, 11, 12. 2 pays 2 to 1, 12 pays ${r.f12} to 1`)}${one('more', 'cr-more', cell ? 'More bets' : 'Center bets', cell ? '' : 'Long shots')}${one('dont', 'cr-dont', 'Don\'t pass', cell ? '' : 'Bar 12')}${one('odds', 'cr-odds', 'Odds', cell ? '' : 'Behind the line')}${one('pass', 'cr-pass', 'Pass line', '')}</div>`;
  };
  // What each roll does to a line bet. k: pass or dont. Rows: the come-out roll and the six points.
  const result = (k, p, s) => { const a = Math.max(1, s - 6), o = CR.roll(R0, p, { [k]: 10 }, a, s - a), e = o.ev[0]; return e ? { win: 'W', lose: 'L', push: '=' }[e.res] : !p ? 'P' : ''; };
  const TOT = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], keyOf = (k, p, s) => `g|${k === 'pass' ? 'crpass' : 'crdont'}|${p}-${s}`;
  const chart = (k, o) => {
    o = o || {}; const K = BJ.store.s.cards;
    return `<table class="chart cr-chart ${o.heat ? 'heat' : ''}"><thead><tr><td></td><th colspan="11">Roll</th></tr><tr><th scope="col">Point</th>${TOT.map(s => `<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${[0, ...NUMS].map(p => `<tr><th scope="row">${p || 'None'}</th>${TOT.map(s => {
      const v = result(k, p, s), f = K[keyOf(k, p, s)], pc = f && f.n ? f.ok / f.n : -1, h = pc < 0 ? 0 : pc < 0.6 ? 1 : pc < 0.8 ? 2 : pc < 0.95 ? 3 : 4, c = o.heat ? 'h' + h : { W: 'a-H', L: 'a-S', P: 'a-P', '=': 'a-R' }[v] || 'nil';
      return `<td class="${c}"><span aria-label="${{ W: 'win', L: 'lose', P: 'the point is set', '=': 'push' }[v] || 'stays'}${o.heat && pc >= 0 ? `, ${Math.round(pc * 100)}%` : ''}">${o.heat ? (pc < 0 ? '' : Math.round(pc * 100)) : v}</span></td>`;
    }).join('')}</tr>`).join('')}</tbody></table>`;
  };
  const chartKey = k => `<p class="key"><span><i class="a-H">W</i>Wins</span><span><i class="a-S">L</i>Loses</span><span><i class="a-P">P</i>Sets the point</span>${k === 'dont' ? '<span><i class="a-R">=</i>Push</span>' : ''}<span><i class="nil"></i>Stays</span></p>`;
  const fieldRow = r => `<div class="cells cr-fr" role="img" aria-label="The field wins with 2, 3, 4, 9, 10, 11 and 12, and loses with 5, 6, 7 and 8">${TOT.map(s => { const w = [2, 3, 4, 9, 10, 11, 12].includes(s); return `<div><b>${s}</b><i class="a-${w ? 'H' : 'S'}">${w ? (s === 2 ? '2x' : s === 12 ? r.f12 + 'x' : 'W') : 'L'}</i></div>`; }).join('')}</div>`;
  const throwPic = `<svg class="pict" viewBox="0 0 360 168" role="img" aria-label="Both dice fly over the table and hit the far wall"><rect x="6" y="14" width="348" height="140" rx="26" fill="var(--felt)" stroke="var(--rail)" stroke-width="12"/><path d="M340 40v88" stroke="var(--paper)" stroke-width="5" stroke-linecap="round"/><path class="trail" d="M62 96Q190 20 318 74"/><text x="62" y="128" text-anchor="middle" class="pt">You</text><circle cx="62" cy="102" r="9" fill="var(--paper)"/><text x="296" y="140" text-anchor="middle" class="pt">Far wall</text>${[[300, 66, 14], [312, 96, -20]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 10}" y="${y - 10}" width="20" height="20" rx="4" fill="#c5303b" stroke="#fff" stroke-opacity=".5"/><circle cx="${x - 4}" cy="${y - 4}" r="2.2" fill="#fff"/><circle cx="${x + 4}" cy="${y + 4}" r="2.2" fill="#fff"/></g>`).join('')}</svg>`;
  CR.ui = { puck, dice, layout, chart, chartKey, result, keyOf, WORDS, low, the };

  // ---------- Reasons ----------
  const passWhy = CR.ui.passWhy = (p, s) => !p ? (s === 7 || s === 11 ? '7 and 11 win on the come-out roll.' : s < 4 || s === 12 ? '2, 3 and 12 are craps. They lose on the come-out roll.' : `The ${s} becomes the point. Your bet stays until ${an(s)} or a 7 comes.`) : s === p ? `The ${p} came before a 7, so you win.` : s === 7 ? `The 7 came before the ${p}. This is a seven out, and the pass line loses.` : `After the point is set, only the ${p} and the 7 matter. ${cap(an(s))} changes nothing.`;
  const dontWhy = CR.ui.dontWhy = (p, s) => !p ? (s === 7 || s === 11 ? '7 and 11 lose on the come-out roll. This is the dangerous part of the bet.' : s === 2 || s === 3 ? '2 and 3 win on the come-out roll.' : s === 12 ? '12 is barred. It is a push: you do not win and you do not lose.' : `The ${s} becomes the point. Now you want a 7 before ${an(s)}.`) : s === p ? `The ${p} came before a 7, so don't pass loses.` : s === 7 ? `The 7 came before the ${p}, so you win.` : `Only the ${p} and the 7 matter now. ${cap(an(s))} changes nothing.`;
  const WLS = CR.ui.WLS = [['W', 'It wins', 'w', 'H'], ['L', 'It loses', 'l', 'S'], ['S', 'It stays', 's', 'R']], ansOf = v => v === 'W' || v === 'L' ? v : 'S';
  CR.ui.answer = (k, p, s) => ansOf(result(k, p, s));

  // ---------- Question generators ----------
  const six = (ask, ans, why, sc) => ({ ask, ans: String(ans), why, scene: sc, opts: [1, 2, 3, 4, 5, 6].map(n => ({ v: String(n), t: String(n), k: String(n) })) });
  const money = (key, ask, right, wrong, why, extra) => mcq(key, ask, U.money(right), BJ.shuffle(Array.from(new Set(wrong.map(x => Math.floor(x)).filter(x => x !== right && x > 0)))).slice(0, 3).map(U.money), why, extra);
  const dicePool = () => {
    const out = TOT.map(n => gen('crdice', 'w.' + n, n === 7 ? 1.4 : 1, `Ways to roll ${n}`, () => six(`In how many of the 36 ways do two dice make ${n}?`, ways(n), n === 7 ? '7 has six ways: 1-6, 2-5, 3-4, and the same pairs in reverse.' : `${n} is ${U.count(Math.abs(n - 7), 'step')} away from 7, so it has ${ways(n)} ${ways(n) === 1 ? 'way' : 'ways'}: 6 less ${Math.abs(n - 7)}.`)));
    for (const [a, b] of [[6, 5], [7, 6], [4, 10], [8, 9], [11, 4], [5, 9], [2, 11], [6, 8]]) out.push(gen('crdice', `c.${a}-${b}`, 1, `Compare ${a} and ${b}`, k => { const x = ways(a), y = ways(b); return mcq(k, `Which total comes more often: ${a} or ${b}?`, x === y ? 'Both the same' : String(x > y ? a : b), x === y ? [String(a), String(b)] : [String(x > y ? b : a), 'Both the same'], `${cap(an(a))} has ${U.count(x, 'way')}, and ${an(b)} has ${U.count(y, 'way')}.`); }));
    for (const n of NUMS) out.push(gen('crdice', 't.' + n, 1.4, `True odds against ${n}`, k => mcq(k, `The point is ${n}. What are the odds against ${an(n)} before a 7?`, CR.TRUE[group(n)].join(' to '), ['2 to 1', '3 to 2', '6 to 5', '3 to 1', '1 to 1'].filter(x => x !== CR.TRUE[group(n)].join(' to ')).slice(0, 3), `A 7 has 6 ways and ${an(n)} has ${ways(n)}. That is 6 to ${ways(n)}${ways(n) === 5 ? '' : `, the same as ${CR.TRUE[group(n)].join(' to ')}`}.`)));
    return out.concat(bank('crdice', BANK.dice));
  };
  const lineW = (p, s) => !p ? (ways(s) < 3 || s === 7 ? 2 : 0.5) : s === p || s === 7 ? 1 : s === 11 || s < 4 || s === 12 ? 0.5 : 0.12;
  const linePool = (k, why, label) => [0, ...NUMS].flatMap(p => TOT.map(s => gen(k === 'pass' ? 'crpass' : 'crdont', `${p}-${s}`, lineW(p, s), `${p ? `Point ${p}` : 'Come-out roll'}, the dice show ${s}`, () => { const d = dice(s); return choose(`${p ? `The point is ${p}.` : 'This is a come-out roll.'} What happens to your ${label} bet?`, WLS, ansOf(result(k, p, s)), `${s === 7 || s === 11 || s < 4 || s === 12 || p ? '' : `The total is ${s}. `}${why(p, s)}`, scene(p, d)); })));
  const areas = [['pass', 'Pass line', 'The long line next to you. Almost everybody starts here.'], ['dont', 'Don\'t pass', 'The bar above the pass line. It wins when most of the table loses.'], ['come', 'Come', 'The large box in the middle. It works like a new pass line bet.'], ['dc', 'Don\'t come', 'The small box next to the numbers.'], ['field', 'Field', 'A bet for one roll only.'], ['num', 'Place bets', 'The six numbered boxes. The dealer puts your place bets and your come bets there.'], ['odds', 'Odds', 'Behind the pass line. The real layout has no mark for it.'], ['more', 'Hardways and one-roll bets', 'The center of the table belongs to the stickman.']];
  const tablePool = () => areas.map(([k, n, why]) => gen('crtable', 'a.' + k, 1.2, `Find on the layout: ${n}`, key => Object.assign(mcq(key, 'What is the name of the marked area?', n, near(n, areas.map(a => a[1]), 3), why), { scene: () => `<div class="scene cr-q">${layout(R0, null, { mark: k, blank: true })}</div>` }))).concat(bank('crtable', BANK.table));

  // One odds bet that is legal at this table. mult: 1, 2 or the maximum.
  const oddsAmt = CR.ui.oddsAmt = (r, k, n, base, size) => { const [t] = CR.parse(k), i = group(n), top = CR.maxOdds(r, k, n, base), u = CR.unit(k, n), lay = t === 'dontO' || t === 'dcO' ? CR.LAY[i][1] / CR.LAY[i][0] : 1; return size === 'full' ? top : Math.min(top, Math.ceil(base * (size === 'single' ? 1 : 2) * lay / u) * u); };
  const oddsPool = r => {
    const out = [], TXT = ['Double the bet.', 'Add half of the bet.', 'For each $5 you get $6.'];
    for (const n of NUMS) {
      const i = group(n), [p, q] = CR.TRUE[i];
      out.push(gen('crodds', 'pay.' + n, 2, `Pay the odds on ${n}`, k => { const x = oddsAmt(r, 'passO', n, pick([5, 10, 15, 25]), pick(['single', 'double', 'full'])); return money(k, `The shooter makes the point ${n}. You have ${U.money(x)} odds. How much do the odds win?`, x * p / q, [x, x * 2, x * 1.5, x * 1.2, x * 1.4], `Odds pay ${p} to ${q} on the ${n}. ${TXT[i]} ${U.money(x)} wins ${U.money(x * p / q)}.`, { scene: scene(n, dice(n)) }); }));
      out.push(gen('crodds', 'true.' + n, 1, `What odds pay on ${n}`, k => mcq(k, `What do odds pay on the ${n}?`, `${p} to ${q}`, near(`${p} to ${q}`, ['2 to 1', '3 to 2', '6 to 5', '7 to 5', '1 to 1'], 3), `A 7 has 6 ways and ${an(n)} has ${ways(n)}. The payout is the true chance.`)));
    }
    for (const n of [10, 5, 8]) out.push(gen('crodds', 'max.' + n, 1.4, `The largest odds bet on ${n}`, k => { const b = pick([10, 15, 25]), i = group(n), x = CR.maxOdds(r, 'passO', n, b); return money(k, `The sign says ${r.name.replace(', low field', '')}. You have $${b} on the pass line, and the point is ${n}. What is the largest odds bet?`, x, [b, b * 2, b * 3, b * 4, b * 5, b * 10, b * 20].filter(y => y !== x), `On the ${n} the limit is ${r.odds[i]} times your line bet: ${r.odds[i]} \u00d7 $${b} = ${U.money(x)}.`, { scene: () => `<div class="scene cr-scene">${puck(n)}</div>` }); }));
    out.push(gen('crodds', 'unit.5', 1.4, 'Odds that pay exactly on 5 and 9', k => { const n = pick([5, 9]), x = pick([10, 20, 30, 40]); return money(k, `The point is ${n}. Which odds bet can the dealer pay exactly?`, x, [x + 5, x - 5, x + 15], `Odds pay 3 to 2 on the ${n}, so use an even number of dollars. ${U.money(x)} wins ${U.money(x * 1.5)}.`, { scene: () => `<div class="scene cr-scene">${puck(n)}</div>` }); }));
    out.push(gen('crodds', 'unit.6', 1.4, 'Odds that pay exactly on 6 and 8', k => { const n = pick([6, 8]), x = pick([25, 35, 45]); return money(k, `The point is ${n}. Which odds bet can the dealer pay exactly?`, x, [x + 1, x + 3, x - 3], `Odds pay 6 to 5 on the ${n}, so bet in steps of $5. ${U.money(x)} wins ${U.money(x * 1.2)}.`, { scene: () => `<div class="scene cr-scene">${puck(n)}</div>` }); }));
    return out.concat(bank('crodds', BANK.odds));
  };
  const comePool = () => {
    const out = TOT.map(s => gen('crcome', 'r.' + s, s === 7 || ways(s) < 3 ? 1.5 : 0.7, `A new come bet, the dice show ${s}`, () => { const p = pick(NUMS.filter(n => n !== s)); return choose(`The point is ${p}. You just put a bet on Come. What happens to it?`, [['W', 'It wins', 'w', 'H'], ['L', 'It loses', 'l', 'S'], ['M', 'It moves', 'm', 'P']], s === 7 || s === 11 ? 'W' : NUMS.includes(s) ? 'M' : 'L', s === 7 ? 'The first roll after a come bet works like a come-out roll, so 7 wins. The pass line loses on the same roll.' : s === 11 ? 'The first roll after a come bet works like a come-out roll, so 11 wins.' : NUMS.includes(s) ? `The ${s} is now the point for this come bet. The dealer moves your chips to the ${s} box.` : '2, 3 and 12 lose on the first roll of a come bet.', scene(p, dice(s))); }));
    const on = (id, name, w, f) => out.push(gen('crcome', 'on.' + id, w, name, () => { const n = pick(NUMS), p = pick(NUMS.filter(x => x !== n)), [pt, s, ans, why] = f(n, p); return choose(`${pt ? `The point is ${pt}.` : 'This is a new come-out roll.'} You have a come bet on the ${n}. What happens to it?`, WLS, ans, why, scene(pt, dice(s))); }));
    on('hit', 'The number of your come bet', 1.2, (n, p) => [p, n, 'W', `The ${n} came before a 7. The come bet wins 1 to 1, and its odds win too.`]);
    on('seven', 'A 7 with a come bet on a number', 1.2, (n, p) => [p, 7, 'L', `The 7 came before the ${n}. All come bets on numbers lose.`]);
    on('point', 'The shooter makes the point', 1.4, (n, p) => [p, p, 'S', `The pass line wins. Your come bet waits for its own number, the ${n}.`]);
    on('eleven', 'An 11 with a come bet on a number', 1, (n, p) => [p, 11, 'S', `Only the ${n} and the 7 matter for this bet now.`]);
    on('out', 'A 7 on the next come-out roll', 1.6, n => [0, 7, 'L', `The 7 wins for the pass line, but it came before the ${n}. The come bet loses. Its odds come back to you, because they are off on a come-out roll.`]);
    return out.concat(bank('crcome', BANK.come));
  };
  const placePool = () => {
    const out = [];
    for (const n of NUMS) {
      const [p, q] = CR.PLACE[group(n)];
      out.push(gen('crplace', 'pay.' + n, 1.6, `Pay a place bet on ${n}`, k => { const x = q * pick([1, 2, 3, 4, 5]) * (q === 5 && rnd(2) ? 2 : 1); return money(k, `You have ${U.money(x)} on place ${n}, and the ${n} rolls. How much do you win?`, x * p / q, [x, x * 2, x * 1.5, x * 1.2, x * (group(n) === 0 ? 1.4 : 1.8), x + q], `Place ${n} pays ${p} to ${q}. ${U.money(x)} is ${x / q} \u00d7 $${q}, so you win ${x / q} \u00d7 $${p} = ${U.money(x * p / q)}.`, { scene: scene(null, dice(n)) }); }));
    }
    out.push(gen('crplace', 'unit.6', 1.6, 'The right amount for place 6 and 8', k => { const n = pick([6, 8]), x = pick([12, 18, 24]); return money(k, `You want to place the ${n}. Which amount is paid exactly?`, x, [x - 2, x + 2, x + 1].map(y => y % 6 ? y : y + 1), `Place ${n} pays 7 to 6, so bet in steps of $6. ${U.money(x)} wins ${U.money(x * 7 / 6)}.`); }));
    out.push(gen('crplace', 'unit.5', 1.2, 'The right amount for place 5 and 9', k => { const n = pick([5, 9]), x = pick([10, 15, 20, 25]); return money(k, `You want to place the ${n}. Which amount is paid exactly?`, x, [x + 2, x - 2, x + 3], `Place ${n} pays 7 to 5, so bet in steps of $5. ${U.money(x)} wins ${U.money(x * 1.4)}.`); }));
    const on = (id, name, w, f) => out.push(gen('crplace', 'r.' + id, w, name, () => { const n = pick(NUMS), p = pick(NUMS.filter(x => x !== n)), [pt, s, ans, why] = f(n, p); return choose(`${pt ? `The point is ${pt}.` : 'This is a come-out roll.'} You have a bet on place ${n}. What happens to it?`, WLS, ans, why, scene(pt, dice(s))); }));
    on('hit', 'Your place number rolls', 1, (n, p) => [p, n, 'W', `The ${n} wins. The dealer pays you, and the bet stays up for the next roll.`]);
    on('seven', 'A 7 with a place bet', 1, (n, p) => [p, 7, 'L', 'A 7 takes all place bets.']);
    on('point', 'The shooter makes the point', 1, (n, p) => [p, p, 'S', `The place bet waits for the ${n} or a 7.`]);
    on('off', 'Your number on a come-out roll', 1.6, n => [0, n, 'S', 'Place bets are off on a come-out roll. The bet does not win and does not lose.']);
    on('off7', 'A 7 on a come-out roll', 1.6, () => [0, 7, 'S', 'Place bets are off on a come-out roll, so the 7 does not take them.']);
    return out.concat(bank('crplace', BANK.place));
  };
  const dontPool = r => linePool('dont', dontWhy, 'don\'t pass').concat(NUMS.map(n => { const i = group(n), [p, q] = CR.LAY[i]; return gen('crdont', 'lay.' + n, 2, `Pay the odds behind don't pass on ${n}`, k => { const x = oddsAmt(r, 'dontO', n, pick([5, 10, 15, 25]), pick(['single', 'double', 'full'])); return money(k, `The point is ${n}. You have ${U.money(x)} odds behind don't pass, and a 7 comes. How much do the odds win?`, x * p / q, [x, x * 2, x / 2, x * 2 / 3, x * 5 / 6, x * 1.5], `Behind don't pass, odds pay ${p} to ${q} on the ${n}. ${U.money(x)} wins ${U.money(x * p / q)}.`, { scene: scene(n, dice(7)) }); }); }), bank('crdont', BANK.dont));
  const propPool = r => {
    const EDTL = [['E', '1 to 1', 'e', 'D'], ['D', '2 to 1', 'd', 'H'], ['T', '3 to 1', 't', 'P'], ['L', 'It loses', 'l', 'S']];
    const out = TOT.map(s => gen('crprops', 'f.' + s, s === 2 || s === 12 ? 1.6 : 0.8, `Field bet, the dice show ${s}`, () => choose(`You have a field bet. ${r.f12 === 3 ? 'The layout says "12 pays triple".' : 'The layout says "2 and 12 pay double".'} What does it pay?`, EDTL, s === 2 ? 'D' : s === 12 ? (r.f12 === 3 ? 'T' : 'D') : [3, 4, 9, 10, 11].includes(s) ? 'E' : 'L', s === 2 ? '2 pays 2 to 1.' : s === 12 ? `At this table a 12 pays ${r.f12} to 1.` : s > 4 && s < 9 ? '5, 6, 7 and 8 lose. They come on 20 of 36 rolls.' : `${s} pays even money. 2 and 12 pay more.`, scene(null, dice(s)))));
    for (const [id, n, a, b, ans, why, nm] of [['h', 6, 3, 3, 'W', '3-3 is a hard 6. It pays 9 to 1.', 'the hard number'], ['e', 8, 5, 3, 'L', '5-3 is an easy 8. A hard 8 needs 4-4.', 'the same total the easy way'], ['s', 4, 5, 2, 'L', 'A 7 takes all hardway bets.', 'a 7'], ['o', 10, 4, 2, 'S', 'This bet waits for 5-5, an easy 10 or a 7.', 'another number'], ['h4', 4, 2, 2, 'W', '2-2 is a hard 4. It pays 7 to 1.', 'a hard 4']]) out.push(gen('crprops', 'hw.' + id, 1.2, `Hardway bet: ${nm}`, () => choose(`You have a bet on hard ${n}. What happens to it?`, WLS, ans, why, scene(null, [a, b]))));
    for (const [k, w] of [['any7', 'Any seven'], ['crap', 'Any craps, which is 2, 3 or 12,'], ['x11', 'Yo, which is 11,'], ['x12', 'Twelve'], ['hard6', 'Hard 6'], ['hard10', 'Hard 10']]) out.push(gen('crprops', 'p.' + k, 1, `What ${low(k)} pays`, key => mcq(key, `${w} wins. What does it pay?`, CR.payText(k), near(CR.payText(k), ['4 to 1', '7 to 1', '9 to 1', '15 to 1', '30 to 1'], 3), `${CR.name(k)} pays ${CR.payText(k)}. The house edge is ${p1(E(k, r))}.`)));
    return out.concat(bank('crprops', BANK.props));
  };
  const hour = CR.ui.hour = (k, amt, r) => CR.perRoll(r || R0, k) * amt * HR * (/^(place|buy)/.test(k) ? 392 / 557 : 1);
  const costPool = () => {
    const out = [], cheap = (id, ks) => out.push(gen('crcost', 'low.' + id, 1.2, `The cheapest bet: ${ks.map(low).join(', ')}`, k => { const s = ks.slice().sort((a, b) => E(a) - E(b)); return mcq(k, 'Which bet has the lowest house edge?', CR.name(s[0]), s.slice(1).map(CR.name), s.map(x => `${CR.name(x)}: ${p1(E(x))}`).join('. ') + '.'); }));
    cheap('a', ['pass', 'place5', 'field', 'any7']); cheap('b', ['place6', 'place4', 'hard6', 'crap']); cheap('c', ['dont', 'place9', 'hard8', 'x11']); cheap('d', ['place8', 'field', 'x12', 'hard4']); cheap('e', ['come', 'buy4', 'place10', 'horn']);
    for (const k of ['pass', 'place6', 'place5', 'place4', 'field', 'hard6', 'any7']) out.push(gen('crcost', 'e.' + k, 1, `House edge on ${the(k)}`, key => mcq(key, `About how large is the house edge on ${the(k)}?`, p1(E(k)), near(p1(E(k)), ['1.4%', '2.8%', '4.0%', '6.7%', '9.1%', '16.7%'].filter(x => Math.abs(parseFloat(x) - E(k) * 100) > 0.4), 3), `${cap(the(k))} costs ${p2(E(k))} of each bet, on average.`)));
    out.push(gen('crcost', 'hr7', 1.6, 'Any seven for one hour', k => { const b = pick([1, 5, 10]), x = hour('any7', b); return mcq(k, `You bet $${b} on any seven on each roll for one hour, about ${HR} rolls. What is your average loss?`, m0(x), [x / 8, x / 3, x * 3].map(m0), `$${b} \u00d7 ${HR} rolls \u00d7 16.7% is about ${m0(x)}.`); }));
    out.push(gen('crcost', 'hrf', 1.4, 'The field for one hour', k => { const b = pick([10, 15, 25]), x = hour('field', b); return mcq(k, `You bet $${b} on the field on each roll for one hour, about ${HR} rolls. What is your average loss?`, m0(x), [x / 5, x * 2.5, x * 6].map(m0), `$${b} \u00d7 ${HR} rolls \u00d7 2.8% is about ${m0(x)}. A pass line bet of $${b} costs only about ${m0(hour('pass', b))} in the same hour.`); }));
    return out.concat(bank('crcost', BANK.cost));
  };
  const bankPool = () => {
    const out = [];
    out.push(gen('crbank', 'need', 1.5, 'Session bank for one table', k => { const u = pick([5, 10, 15, 25]); return mcq(k, `You bet $${u} on the line with double odds, and you want 50 units. How much do you bring?`, m0(u * 50), [u * 15, u * 25, u * 100].map(m0), `50 \u00d7 $${u} = ${m0(u * 50)}.`); }));
    out.push(gen('crbank', 'unit', 1.5, 'The line bet that fits your bank', k => { const [b, u] = pick([[250, 5], [500, 10], [750, 15], [1250, 25]]); return mcq(k, `Your session bank is ${m0(b)}. You want 50 units. What is your line bet?`, m0(u), [u * 2, u * 3, u * 5].map(m0), `${m0(b)} \u00f7 50 = ${m0(u)}.`); }));
    out.push(gen('crbank', 'risk', 1.5, 'Money at risk with odds', k => { const u = pick([10, 15, 25]), n = pick([4, 10]); return mcq(k, `You have $${u} on the pass line and double odds on the ${n}. How much do you lose with a 7?`, m0(u * 3), [u, u * 2, u * 4].map(m0), `$${u} on the line and $${u * 2} odds: ${m0(u * 3)}.`, { scene: scene(n, dice(7)) }); }));
    out.push(gen('crbank', 'all', 1.5, 'One 7 with three bets', k => { const u = pick([10, 15, 25]); return mcq(k, `You have a line bet and two come bets on numbers, $${u} each, all with $${u * 2} odds. A 7 comes. What do you lose?`, m0(u * 9), [u * 3, u * 6, u * 5].map(m0), `Three bets with $${u * 3} each: ${m0(u * 9)}. One 7 takes them all.`); }));
    out.push(gen('crbank', 'mart', 1.2, 'Double after each loss', k => { const n = 5 + rnd(3), b = 15; return mcq(k, `You start with $${b} and double your bet after each loss. You lose ${n} times in a row. How large is the next bet?`, m0(b * 2 ** n), [b * n, b * 2 ** (n - 1), b * 2 ** (n + 1)].map(m0), `$${b} doubles ${n} times: ${m0(b * 2 ** n)}. You already lost ${m0(b * (2 ** n - 1))}, and you try to win back $${b}.`); }));
    return out.concat(bank('crbank', BANK.bank));
  };

  // ---------- Fixed questions: [question, right answer, wrong answers, reason] ----------
  const BANK = {
    dice: [
      ['How often does a 7 come, on average?', 'Once in 6 rolls', ['Once in 4 rolls', 'Once in 8 rolls', 'Once in 11 rolls'], '6 of the 36 combinations make 7.'],
      ['Three 7s came in a row. How likely is a 7 on the next roll?', '1 in 6, the same as always', ['Lower, because 7 came too often', 'Higher, because 7 is hot', 'Impossible'], 'The dice have no memory.'],
      ['Which two totals come most often after the 7?', '6 and 8', ['5 and 9', '4 and 10', '2 and 12'], 'Each of them has five ways.'],
    ],
    pass: [
      ['The puck is black and says OFF. What comes next?', 'A come-out roll', ['The point is 7', 'The table is closed', 'A new pair of dice'], 'OFF means that there is no point. The next roll starts a new round.'],
      ['The white side of the puck lies on the 8. What does it mean?', 'The point is 8', ['The last roll was 8', 'The 8 is closed', 'A place bet on 8 won'], 'ON marks the point. Now the shooter wants an 8 before a 7.'],
      ['What does a pass line bet pay when it wins?', 'Even money, 1 to 1', ['2 to 1', '3 to 2', '7 to 6'], 'A $15 bet wins $15. The odds bet behind it pays more.'],
      ['The shooter makes the point. Who rolls next?', 'The same shooter, with a new come-out roll', ['The next person', 'The dealer', 'The person with the largest bet'], 'The dice move to the next person only after a seven out.'],
      ['What is a seven out?', 'A 7 after the point is set', ['A 7 on the come-out roll', 'Seven winners in a row', 'A die that leaves the table'], 'The pass line loses, and the next person gets the dice.'],
      ['You arrive, and the puck is on the 5. When do you make a pass line bet?', 'On the next come-out roll', ['Now, before the 5 comes', 'After the next roll', 'When the shooter tells you'], 'The come-out roll is the good part of this bet. A late bet skips it, and the house edge jumps to 20% on a 5.'],
      ['Why is the pass line a good bet?', 'It has a house edge of only 1.4%', ['It wins more than half of the time', 'It pays 2 to 1', 'It cannot lose on a 7'], 'It wins 49.3% of the time. Few bets in the casino are this close to fair.'],
    ],
    table: [
      ['Who calls each roll and moves the dice with a long stick?', 'The stickman', ['The boxman', 'The shooter', 'The floor supervisor'], 'The stickman also handles the bets in the center.'],
      ['Who pays your pass line bet?', 'The dealer on your side of the table', ['The stickman', 'The boxman', 'The shooter'], 'There is one dealer for each end of the table. These two dealers handle most of the chips.'],
      ['What does the boxman do?', 'Sits in the middle and watches the game and the chips', ['Rolls the dice', 'Sells drinks', 'Calls each roll'], 'The boxman also decides when there is a question about a payout. Some tables have no boxman.'],
      ['Which bets do you put down with your own hand?', 'Pass line, come and field', ['Place 6 and place 8', 'Hardways', 'Any seven'], 'You can also put down don\'t pass, don\'t come and the odds behind your line bet. The crew handles all others.'],
      ['You want to place the 6. What do you do?', 'Put chips in front of the dealer and say "Place the 6"', ['Put the chips on the 6 yourself', 'Give the chips to the shooter', 'Throw the chips to the stickman'], 'The dealer puts your bet in the box, in a position that matches your place at the rail.'],
      ['You want a bet on hard 8. Who handles it?', 'The stickman', ['Your dealer', 'The boxman', 'You put it there yourself'], 'Put or toss the chip to the center and say "Hard 8".'],
      ['Some layouts show Big 6 and Big 8, which pay even money. What is the better bet?', 'Place the 6 or the 8', ['Big 6, because it is bigger', 'They are the same', 'The field'], 'The same roll wins both bets, but a place bet pays 7 to 6. Big 6 and Big 8 have a house edge of 9.1%.'],
      ['Where do you put the odds behind your pass line bet?', 'Directly behind the bet, outside the line', ['On the number box', 'In the come box', 'On top of the line bet'], 'You put it there yourself after the point is set.'],
      ['Where do your chips go when you do not bet them?', 'In the wooden rail in front of you', ['On the pass line', 'In the come box', 'On the floor of the table'], 'Watch your own rail. The large chips belong in the middle, not at the ends.'],
    ],
    manners: [
      ['You step up to a table and want chips. What do you do?', 'Put your cash on the layout between rolls and ask for chips', ['Give the cash to the dealer\'s hand', 'Put the cash on the pass line', 'Go to the cashier first'], 'The dealer cannot take money from your hand. Cash on the pass line could count as a bet.'],
      ['The stickman pushes five dice to you. What do you do?', 'Pick two of them with one hand', ['Take all five', 'Take one die in each hand', 'Ask for new dice'], 'You are the shooter now. Use one hand only, so that everybody can see the dice.'],
      ['How do you throw the dice?', 'With one hand, so that both dice hit the far wall', ['With both hands', 'Softly, so that they stop in the middle', 'High in the air'], 'The wall makes the roll random. The crew asks you to throw again if the dice are short too often.'],
      ['It is your turn, and you do not want to shoot. What do you do?', 'Say "Pass the dice"', ['Leave the table', 'Shoot one time first', 'Ask for a new table'], 'Nobody minds. The dice go to the next person.'],
      ['The shooter gets the dice. Where are your hands?', 'Above the rail, out of the way', ['On the layout', 'Near the come box', 'Under the table'], 'If a die hits your hand and a 7 comes, the table will remember you.'],
      ['Which word do craps players not want to hear?', 'Seven', ['Eleven', 'Winner', 'Hard'], 'It is only superstition, but it is an easy way to show respect.'],
      ['Where does your drink go?', 'On the shelf below the rail', ['On the rail', 'On the layout', 'Next to the dice'], 'A drink over the table can spill on the layout and stop the game.'],
      ['How do you thank the crew?', 'Toss a chip and say that it is for the dealers', ['Tip the shooter', 'Leave a chip on the pass line without a word', 'You cannot tip at craps'], 'You can also make a small bet for the dealers. The crew shares the tips.'],
      ['The person next to you makes only bad bets. What do you do?', 'Nothing, unless they ask you', ['Explain the house edge', 'Move their chips', 'Tell the dealer'], 'Everybody plays in their own way.'],
      ['You bet on don\'t pass, and a 7 takes all pass line bets. What do you do?', 'Collect your chips quietly', ['Cheer loudly', 'Explain that you knew it', 'Leave the table at once'], 'Your bet is allowed, but most of the table just lost.'],
      ['You have the dice for a come-out roll. What must you do first?', 'Bet on pass or don\'t pass', ['Tip the crew', 'Bet on the field', 'Nothing'], 'The shooter needs a line bet.'],
      ['The dice are already out, and you want one more bet. What do you do?', 'Wait for the next roll', ['Throw a chip on the layout', 'Reach over the dice', 'Shout until the dealer looks'], 'Late bets slow the game, and the crew can refuse them.'],
      ['You want to leave with a rail full of small chips. What do you do?', 'Ask the dealer to color up between rolls', ['Carry them in your pockets', 'Bet them all on Any seven', 'Exchange them with your neighbor'], 'You get a few large chips for your small ones.'],
      ['When is a good time to play for the first time?', 'On a quiet weekday morning', ['On Saturday night', 'During a big game on TV', 'When the table is full'], 'With few people, the crew has time to help you.'],
      ['You do not understand a payout. What do you do?', 'Ask your dealer between rolls', ['Argue with the shooter', 'Take the chips back yourself', 'Wait until the end of the night'], 'The crew helps new players. Ask at once, because old bets are hard to check.'],
    ],
    odds: [
      ['What is the house edge on the odds bet?', 'Zero', ['1.4%', '2.8%', '5%'], 'It pays exactly what it should. That is very rare in a casino.'],
      ['Why does the layout show no place for the odds bet?', 'The casino earns nothing on it, so it does not advertise it', ['It is against the rules', 'Only the shooter can make it', 'It is a new bet'], 'Put the chips behind your line bet. The dealer knows what it is.'],
      ['The sign says 3-4-5X odds. What does it mean?', '3 times on 4 and 10, 4 times on 5 and 9, 5 times on 6 and 8', ['The odds pay 3, 4 or 5 to 1', 'You can bet odds 3 to 5 times each hour', 'You need $345'], 'With full odds, the odds win six times your line bet on each point.'],
      ['You want about $30 in play for each point. Which plan is cheaper?', '$10 on the line and $20 odds', ['$30 on the line and no odds', 'They cost the same', '$30 on the field'], 'You pay the house edge only on the line bet. The odds are free.'],
      ['Can you take your odds down before the round ends?', 'Yes, at any time', ['No, never', 'Only after three rolls', 'Only if the dealer agrees'], 'The line bet must stay, but the odds are yours to move.'],
    ],
    come: [
      ['What is a come bet?', 'A pass line bet that starts on the next roll', ['A bet that the shooter leaves', 'A bet for one roll only', 'A bet on the number 12'], 'It has the same rules and the same house edge of 1.4%.'],
      ['When can you bet on Come?', 'After a point is set', ['Only on the come-out roll', 'Only when you shoot', 'Only after a 7'], 'On a come-out roll you use the pass line. It is the same bet.'],
      ['Your come bet is on the 5. How do you add odds?', 'Put the chips in the come box and say "Odds on my 5"', ['Put them on the 5 yourself', 'Put them behind the pass line', 'You cannot add odds'], 'The dealer puts the odds on top of your come bet, a little to the side.'],
      ['Can you take a come bet back after it moved to a number?', 'No. It stays until it wins or loses', ['Yes, at any time', 'Yes, but you lose half', 'Only on the come-out roll'], 'You can take the odds back, but not the come bet.'],
      ['Your come bet with odds is on the 6. The next come-out roll is a 7. What happens?', 'The come bet loses, and the odds come back', ['Both lose', 'Both win', 'Nothing happens'], 'Come odds are off on a come-out roll, unless you ask the dealer to keep them on.'],
      ['What is the danger of many come bets?', 'One 7 takes them all', ['They have a higher house edge', 'They slow the game', 'The dealer mixes them up'], 'Each bet is cheap, but the swings become large.'],
    ],
    place: [
      ['Which place bets are good bets?', '6 and 8', ['5 and 9', '4 and 10', 'All of them'], '6 and 8 cost 1.5%. 5 and 9 cost 4%, and 4 and 10 cost 6.7%.'],
      ['Are your place bets on during a come-out roll?', 'No, unless you say "Working"', ['Yes, always', 'Only on 6 and 8', 'Only if you shoot'], 'They stay on the layout, but they do not win and do not lose.'],
      ['You want the 4. The fee for a buy bet is due only on a win. What is better?', 'Buy the 4', ['Place the 4', 'They are the same', 'Bet hard 4'], 'The buy bet costs 1.7%, and the place bet costs 6.7%.'],
      ['The dealer asks: "Press it?" What does this mean?', 'Use the win to make the bet larger', ['Take the bet down', 'Move the bet to the pass line', 'Start a new round'], 'Say "No, just pay me" if you want the chips.'],
      ['What do you get when you say "$32 across"?', '$5 on 4, 5, 9 and 10, and $6 on 6 and 8', ['$32 on the 6', '$16 on 6 and $16 on 8', '$32 on the pass line'], 'Players use this for a bet on all six numbers. The good part is only the 6 and the 8.'],
      ['How do you end a place bet that did not lose?', 'Ask the dealer to take it down', ['Take the chips yourself', 'You cannot end it', 'Wait for the come-out roll'], 'You can take a place bet down before any roll.'],
    ],
    dont: [
      ['Why is the 12 a push on don\'t pass?', 'Without it, the player would have the edge', ['Because 12 is unlucky', 'Because 12 is the point', 'To make the game faster'], 'That one push gives the casino its 1.4%.'],
      ['Which bet is cheaper, pass or don\'t pass?', 'Don\'t pass, but only by 0.05%', ['Pass, by 1%', 'Don\'t pass, by 1%', 'Exactly the same'], 'Pass costs 1.41% and don\'t pass costs 1.36%. Play the one that you like more.'],
      ['The point is 10, and you have a don\'t pass bet. What do you do?', 'Leave it. You win 2 of 3 times from here', ['Take it down now', 'Move it to the pass line', 'Ask for a new shooter'], 'The dangerous part is over. Never take this bet down after the point is set.'],
      ['What is the dangerous part of don\'t pass?', 'The come-out roll', ['The point', 'The second shooter', 'The odds bet'], '7 and 11 lose at once. That is 8 of 36 rolls, and only 3 rolls win.'],
      ['Do other players mind a don\'t pass bet?', 'Some do, so win quietly', ['No, they cheer for you', 'Yes, it is not allowed', 'Only the dealer minds'], 'You win when most people lose. It is a normal bet, but do not celebrate a 7.'],
    ],
    props: [
      ['How long does a field bet last?', 'One roll', ['Until a 7', 'Until the point', 'Ten rolls'], 'It wins or loses on each roll. That is why it becomes expensive.'],
      ['The field wins with seven of the eleven totals. Why does it lose money?', 'The other four totals come more often', ['The dice are not fair', 'The dealer takes a fee', 'The 7 wins too'], '5, 6, 7 and 8 come on 20 of 36 rolls.'],
      ['What does "Yo" mean?', 'A bet on 11', ['A bet on 7', 'A greeting for the shooter', 'A bet on 2 and 12'], 'Eleven sounds like seven, so the crew says "Yo".'],
      ['The stickman offers the center bets again and again. Why?', 'They earn the most for the casino', ['They are the best bets', 'The rules say so', 'The shooter asks for them'], 'The house edge in the center is 9 to 17%.'],
      ['What is the horn?', 'One bet that covers 2, 3, 11 and 12', ['A bet on 7', 'The end of a round', 'A bet on all hardways'], 'It loses on 30 of 36 rolls. The house edge is 12.5%.'],
    ],
    cost: [
      ['The shooter made five points in a row. What do you change?', 'Nothing. The next roll has the same chances', ['Bet more, because the shooter is hot', 'Bet on don\'t pass, because a 7 is due', 'Bet on Any seven'], 'Each roll is new. A hot shooter is easy to see only after the end.'],
      ['Somebody sells a course to control the dice. What does the evidence say?', 'Nobody has proved that it works in a casino', ['It works for most people', 'It works on Mondays', 'Casinos teach it, too'], 'Wizard of Odds looked at this for years and stays skeptical. Do not pay for such a course.'],
      ['You bet the same amount on pass and don\'t pass. What happens in the long run?', 'You lose, because a 12 takes only the pass line bet', ['You always break even', 'You win on each point', 'You win on a 7'], 'The two bets cancel each other on all other rolls. The 12 on a come-out roll is the price.'],
      ['The iron cross wins on every roll except a 7. Is it a good system?', 'No. The 7 takes more than the small wins give', ['Yes, it wins 30 of 36 times', 'Yes, if you stop in time', 'Only on 3-4-5X tables'], 'Several bets with an edge for the house never add up to an edge for you.'],
    ],
    bank: [
      ['You want to play two hours with full 3-4-5X odds. What do you need?', 'About 100 units', ['About 10 units', 'About 20 units', 'It does not matter'], 'Full odds make large swings. With 50 units you lose the full bank in about 1 of 4 sessions.'],
      ['Your bank is small, and you like the odds bet. What do you do?', 'Use a table with a lower minimum', ['Skip the line bet', 'Bet the odds with borrowed money', 'Bet on the center'], 'A small line bet with double odds is better than a large line bet without odds.'],
      ['You lose your session bank after 30 minutes. What do you do?', 'Stop. The session is over', ['Take more cash from the machine', 'Double your line bet', 'Bet on the field to win it back'], 'The session bank is your loss limit. You decided it when you were calm.'],
      ['You are $300 ahead, and your planned time is over. What do you do?', 'Color up and leave', ['Stay until a seven out', 'Bet $300 on the hardways', 'Raise your line bet'], 'A plan works only if you follow it when you win, too.'],
    ],
  };

  // ---------- Levels ----------
  const TRACKS = [
    { id: 'rail', name: 'At the rail', text: 'The dice, the pass line, the layout and the manners.' },
    { id: 'good', name: 'Good bets', text: 'Odds, come bets, place bets and the dark side.' },
    { id: 'cost', name: 'Costly bets', text: 'What the noise in the center really costs.' },
    { id: 'live', name: 'Bankroll and live play', text: 'Survive the swings and play a full session.' },
  ];
  const oddsRows = r => [[4, '4 or 10'], [5, '5 or 9'], [6, '6 or 8']].map(([n, t], i) => [t, r.odds[i] + ' times', U.money(CR.maxOdds(r, 'passO', n, 15)), U.money(CR.maxOdds(r, 'passO', n, 15) * CR.TRUE[i][0] / CR.TRUE[i][1])]);
  const edges = ks => hbars(ks.map(([k, n]) => [n || CR.name(k), E(k) / 0.17, p1(E(k))]));
  const riskTable = () => `<table class="plain"><thead><tr><th>Session bank</th><th>No odds</th><th>Double odds</th><th>3-4-5X odds</th></tr></thead><tbody>${CR.RISK.units.map((u, i) => `<tr><td>${u} units</td>${CR.RISK.p[i].map(x => `<td>${x < 0.1 ? '&lt;\u00a00.1' : x < 10 ? x.toFixed(1) : Math.round(x)}%</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">Chance that you lose the full session bank in 240 rolls, about two hours.</p>`;
  const L = [
    { id: 'crdice', track: 'rail', name: 'Two dice', goal: 'Know how often each total comes.', dice: [3, 4], test: { n: 24, pass: 22, sec: 10 }, pool: dicePool, lesson: () => [
      { h: '36 combinations', p: 'Two dice can land in 36 ways. A 7 can come in six ways, more than any other total. That is why the whole game turns around the 7.', v: pyramid() },
      { h: 'Count the ways fast', p: 'Start with 6 ways for the 7. For each step away from 7, take one way off. A 5 is two steps away, so it has four ways.', v: hbars(TOT.map(n => [String(n), ways(n) / 6, `${ways(n)} of 36`])) },
      { h: 'Why the points are different', p: 'After a point is set, only two totals matter: the point and the 7. A 6 comes almost as often as a 7. A 4 comes only half as often.', v: table(['Point', 'Ways to win', 'Ways to lose', 'True odds'], [['4 or 10', 3, 6, '2 to 1'], ['5 or 9', 4, 6, '3 to 2'], ['6 or 8', 5, 6, '6 to 5']]) },
    ] },
    { id: 'crpass', track: 'rail', name: 'The pass line', goal: 'Say what each roll does to your bet.', dice: [6, 5], test: { n: 26, pass: 24, sec: 8 }, pool: () => linePool('pass', passWhy, 'pass line').concat(bank('crpass', BANK.pass)), lesson: () => [
      { h: 'The come-out roll', p: 'A round starts when the puck is black and says OFF. Put your chips on the pass line before the dice go out. The first roll can end the bet at once.', v: table(['First roll', 'Pass line'], [['7 or 11', 'Wins 1 to 1'], ['2, 3 or 12', 'Loses. These totals are called craps'], ['4, 5, 6, 8, 9 or 10', 'This number becomes the point']]) },
      { h: 'The point', p: 'The dealer turns the puck to ON and puts it on the number. The shooter rolls until the point or a 7 comes. The point wins for you. The 7 loses, and the dice go to the next person.', v: seq([[5, 3, 'Come-out roll. The point is 8'], [4, 2, 'Nothing happens'], [6, 5, 'Nothing happens now'], [4, 4, 'The point. You win']]) },
      { h: 'Every roll on one chart', p: 'The first line is the come-out roll. The other lines show what happens after each point.', v: chart('pass') + chartKey('pass') },
      { h: 'Do not come late', p: 'The come-out roll is the good part of this bet: 8 ways to win and only 4 to lose. After that, the 7 is the favorite. If you arrive in the middle of a round, wait for the next come-out roll, or use a come bet.', v: hbars([['On the come-out roll', 244 / 495], ['Point 6 or 8', 5 / 11], ['Point 5 or 9', 0.4], ['Point 4 or 10', 1 / 3]].map(([n, x]) => [n, x / 0.55, p1(x)]), 'How often the pass line wins from this moment.') },
    ] },
    { id: 'crtable', track: 'rail', name: 'Read the layout', goal: 'Find each bet and know who handles it.', dice: [2, 6], test: { n: 16, pass: 14 }, pool: tablePool, lesson: () => [
      { h: 'One half is enough', p: 'The two ends of a craps table are the same, so learn only one. The pass line is next to you. The numbers are far away, because the dealer handles them.', v: layout(R0, null, {}) },
      { h: 'Who does what', p: 'A full crew has four people. One dealer stands at each end, so your dealer is always the same person.', v: table(['Person', 'Job'], [['Stickman', 'Moves the dice, calls the roll, handles the center bets'], ['Two dealers', 'Pay and take the bets, one at each end'], ['Boxman', 'Sits in the middle and watches the game and the chips']]) },
      { h: 'Your hands or their hands', p: 'You put some bets down yourself. For all others, put your chips on the layout in front of the dealer and say what you want.', v: table(['Who puts it down', 'Bets'], [['You', 'Pass line, don\'t pass, come, don\'t come, field, odds behind your line bet'], ['Your dealer', 'Place, buy and lay bets, odds on come bets'], ['The stickman', 'Hardways and all bets for one roll in the center']]) },
      { h: 'The puck', p: 'Look at the puck first when you step up. Black and OFF: the next roll is a come-out roll. White and ON: the number under it is the point.', v: `<div class="scene cr-scene left">${puck(0)}${puck(6)}</div>` },
    ] },
    { id: 'crmanners', track: 'rail', name: 'Table manners', goal: 'Step up, buy in and throw like a regular.', dice: [1, 1], test: { n: 14, pass: 12 }, pool: () => bank('crmanners', BANK.manners), lesson: () => [
      { h: 'Step up and buy in', p: 'Find a free place at the rail and look for the sign with the minimum bet. Wait until the roll is over.', v: U.checks([[true, 'Put your cash on the layout and ask for chips'], [true, 'Keep your chips in the rail in front of you'], [false, 'Put cash in the dealer\'s hand'], [false, 'Put cash on a bet by accident']]) },
      { h: 'When you shoot', p: 'The dice go around the table. When they come to you, make a line bet and pick two dice with one hand. Throw them so that both hit the far wall. You can also pass.', v: throwPic },
      { h: 'Hands and drinks', p: 'The dice need the whole table.', v: U.checks([[true, 'Hands up and out when the dice are out'], [true, 'Drinks on the shelf below the rail'], [false, 'Lean over the table during a roll'], [false, 'Hold the dice with two hands']]) },
      { h: 'Good company', p: 'Craps is loud and friendly. People win and lose together.', v: U.checks([[true, 'Tip with a chip or with a small bet for the dealers'], [true, 'Ask your dealer when you do not understand'], [false, 'Say "seven" at the table'], [false, 'Give advice that nobody asked for']]) },
    ] },
    { id: 'crodds', track: 'good', name: 'The odds bet', goal: 'Use the one bet with no house edge.', dice: [5, 5], test: { n: 22, pass: 20, sec: 20 }, pool: oddsPool, lesson: r => [
      { h: 'A bet without a price', p: 'After a point is set, you can put more chips behind your pass line bet. This is the odds bet. It pays the true odds, so the casino has no edge on it.', v: table(['Point', 'Odds pay', 'Bet in steps of', 'Example'], [['4 or 10', '2 to 1', '$1', '$30 wins $60'], ['5 or 9', '3 to 2', '$2', '$30 wins $45'], ['6 or 8', '6 to 5', '$5', '$30 wins $36']]) },
      { h: 'How much you can bet', p: `A sign shows the limit as a multiple of your line bet. On most tables in Las Vegas it is ${X345}. With full odds there, the odds win six times your line bet on each point.`, v: table(['Point', `Limit, ${r.name.replace(', low field', '')}`, 'With $15 on the line', 'Odds win'], oddsRows(r)) },
      { h: 'Small line bet, large odds', p: 'You pay the house edge only on the line bet. When you move money from the line to the odds, the same action costs you less.', v: hbars([['No odds', 7 / 495], ['Single odds', CR.withOdds([1, 1, 1])], ['Double odds', CR.withOdds([2, 2, 2])], ['3-4-5X odds', CR.withOdds([3, 4, 5])], ['10X odds', CR.withOdds([10, 10, 10])]].map(([n, x]) => [n, x / 0.0165, p2(x)]), 'House edge on all the money that you bet.') },
      { h: 'Pay yourself', p: 'Learn three shortcuts and you can check the dealer. For 2 to 1, double the bet. For 3 to 2, add half. For 6 to 5, take $6 for each $5.', v: table(['Odds bet', 'Point', 'You win'], [['$45', 'Point 4', '$90'], ['$40', 'Point 9', '$60'], ['$25', 'Point 6', '$30'], ['$75', 'Point 8', '$90']]) },
    ] },
    { id: 'crcome', track: 'good', name: 'Come bets', goal: 'Start a new pass line bet in the middle of a round.', dice: [4, 5], test: { n: 18, pass: 16, sec: 12 }, pool: comePool, lesson: () => [
      { h: 'A pass line bet at any time', p: 'After a point is set, put a bet in the come box. The next roll works like a come-out roll for this bet only.', v: table(['Next roll', 'Come bet'], [['7 or 11', 'Wins 1 to 1'], ['2, 3 or 12', 'Loses'], ['4, 5, 6, 8, 9 or 10', 'Moves to this number']]) },
      { h: 'Then it has its own number', p: 'The dealer moves your chips to the number. Now this bet wants its number before a 7, and the point does not matter. Example: the point is 8, and you put $15 on Come.', v: seq([[3, 2, 'Your chips move to the 5'], [6, 3, 'Nothing happens'], [4, 4, 'The pass line wins. The 5 waits'], [4, 1, 'The come bet wins $15']]) },
      { h: 'Odds on a come bet', p: 'You can add odds with the same limits and payouts. Say "Odds on my 5" to the dealer. On a come-out roll these odds are off.', v: table(['Come-out roll', 'Come bet on 5', 'Its odds'], [['5', 'Wins 1 to 1', 'Come back, no win'], ['7', 'Loses', 'Come back, no loss'], ['Other', 'Stays', 'Stay']]) },
      { h: 'How many numbers?', p: 'Each come bet costs the same 1.4% as the pass line. But one 7 takes all bets that wait on numbers. Start with the line bet and one come bet.', v: hbars([['Line bet', 15], ['Plus 1 come bet', 30], ['Plus 2 come bets', 45], ['The same with double odds', 135]].map(([n, x]) => [n, x / 135, U.money(x)]), 'What one 7 takes at a $15 table.') },
    ] },
    { id: 'crplace', track: 'good', name: 'Place the 6 and 8', goal: 'Bet on a number, in the right amount.', dice: [3, 3], test: { n: 20, pass: 18, sec: 20 }, pool: placePool, lesson: () => [
      { h: 'Choose your number', p: 'A place bet wins each time your number comes before a 7. It stays up after a win. Use the right steps, or the dealer rounds your win down.', v: table(['Number', 'Pays', 'Steps of', 'Example'], [['6 or 8', '7 to 6', '$6', '$18 wins $21'], ['5 or 9', '7 to 5', '$5', '$15 wins $21'], ['4 or 10', '9 to 5', '$5', '$15 wins $27']]) },
      { h: 'Only two of them are good', p: 'The 6 and the 8 cost almost as little as the pass line. The other numbers pay less than they should.', v: edges([['pass'], ['place6', 'Place 6 or 8'], ['place5', 'Place 5 or 9'], ['place4', 'Place 4 or 10']]) },
      { h: 'Buy the 4 and the 10', p: 'Say "Buy the 4". A buy bet pays the true 2 to 1, less a fee of 5% of the bet. Ask when the fee is due. That makes the difference.', v: table(['Bet on 4 or 10', 'House edge'], [['Place', p2(E('place4'))], ['Buy, fee on each bet', p2(CR.edgeAlways('buy', 4))], ['Buy, fee only on a win', p2(E('buy4'))]]) },
      { h: 'On and off', p: 'On a come-out roll your place bets are off. They stay on the layout, but they do not win and do not lose. If you want them on, say "Working".', v: table(['Bet', 'On the come-out roll'], [['Place and buy bets', 'Off'], ['Odds on come bets', 'Off'], ['Come bets', 'On'], ['Hardways and lay bets', 'On in Las Vegas']]) },
      { h: 'The words to say', p: 'Put your chips on the layout first, then speak.', v: table(['You say', 'You get'], [['"Place the 6 and 8, $18 each"', '$18 on the 6 and $18 on the 8'], ['"$22 inside"', '$5 on 5 and 9, $6 on 6 and 8'], ['"Press my 6"', 'The win goes on top of the bet'], ['"Take my 6 down"', 'The bet comes back to you']]) },
    ] },
    { id: 'crdont', track: 'good', name: 'The dark side', goal: 'Bet that the 7 comes first.', dice: [5, 2], test: { n: 26, pass: 24, sec: 12 }, pool: dontPool, lesson: () => [
      { h: 'Bet with the 7', p: 'Don\'t pass is almost the opposite of the pass line. It costs a little less, 1.36%. Some players do not like it, because you win when they lose. It is allowed. Be quiet when you win.', v: table(['First roll', 'Don\'t pass'], [['7 or 11', 'Loses'], ['2 or 3', 'Wins 1 to 1'], ['12', 'Push. You keep your bet'], ['A point number', 'Now you want a 7 first']]) },
      { h: 'Every roll on one chart', p: 'Compare this with the pass line chart. Only the 12 is not the opposite.', v: chart('dont') + chartKey('dont') },
      { h: 'After the point, you are ahead', p: 'The come-out roll is the dangerous part. After that, the 7 is the favorite, and it works for you. You can take this bet down, but that is a mistake.', v: hbars([['Point 4 or 10', 2 / 3], ['Point 5 or 9', 0.6], ['Point 6 or 8', 6 / 11]].map(([n, x]) => [n, x, p1(x)]), 'How often don\'t pass wins from this moment.') },
      { h: 'Lay the odds', p: 'You can add odds here, too. The 7 is the favorite, so you bet more to win less. This is called to lay odds. The house edge is zero again.', v: table(['Point', 'Pays', 'To win $30 you bet'], [['4 or 10', '1 to 2', '$60'], ['5 or 9', '2 to 3', '$45'], ['6 or 8', '5 to 6', '$36']]) },
    ] },
    { id: 'crprops', track: 'cost', name: 'Field and center bets', goal: 'Know the loud bets and what they pay.', dice: [6, 6], test: { n: 22, pass: 20, sec: 12 }, pool: propPool, lesson: r => [
      { h: 'The field', p: 'A field bet is over after one roll. Seven totals win, which looks good. But the four losing totals come on 20 of 36 rolls.', v: fieldRow(r) },
      { h: 'The center', p: 'These bets are for one roll. The stickman handles them. Say the name and toss the chip to the center.', v: table(['Bet', 'Wins with', 'Pays', 'House edge'], [['any7', '7'], ['crap', '2, 3 or 12'], ['x11', '11'], ['x12', '12'], ['horn', '2, 3, 11 or 12']].map(([k, w]) => [{ x11: 'Yo', x12: 'Twelve' }[k] || CR.name(k), w, k === 'horn' ? 'Different for each' : CR.payText(k), p1(E(k))])) },
      { h: 'Hardways', p: 'A hard 8 is 4 and 4. An easy 8 is 5-3 or 6-2. A hardway bet wins with the pair. It loses with the easy way or with a 7.', v: seq([[4, 4, 'Hard 8 wins 9 to 1'], [5, 3, 'Easy 8. The bet loses'], [3, 4, 'A 7. The bet loses'], [2, 3, 'Another number. The bet stays']]) },
      { h: 'Why the center is so expensive', p: `The house edge is high, and most of these bets end on each roll. In one hour you see about ${HR} rolls.`, v: hbars([['$15 on the pass line', hour('pass', 15)], ['$5 on hard 8', hour('hard8', 5)], ['$15 on the field', hour('field', 15)], ['$5 on Yo', hour('x11', 5)], ['$5 on Any seven', hour('any7', 5)]].map(([n, x]) => [n, x / 120, m0(x)]), 'Average loss in one hour.') },
    ] },
    { id: 'crcost', track: 'cost', name: 'What each bet costs', goal: 'Put your money on the cheap bets.', dice: [1, 6], test: { n: 14, pass: 12 }, pool: costPool, lesson: () => [
      { h: 'All bets in one picture', p: 'The house edge is the part of each bet that you lose on average. The best bets are at the top. Bets at the bottom cost ten times more.', v: edges([['dont', 'Don\'t pass'], ['pass', 'Pass line, come'], ['place6', 'Place 6 or 8'], ['buy4', 'Buy 4 or 10'], ['field'], ['place5', 'Place 5 or 9'], ['place4', 'Place 4 or 10'], ['hard6', 'Hard 6 or 8'], ['x11', 'Yo, any craps'], ['any7']]) },
      { h: 'Speed counts, too', p: 'A pass line bet needs about 3.4 rolls. A center bet ends on each roll, so you pay the edge again and again.', v: table(['Bet', 'Edge for each bet', 'Edge for each roll'], ['pass', 'place6', 'field', 'hard6', 'any7'].map(k => [CR.name(k), p2(E(k)), p2(CR.perRoll(R0, k))])) },
      { h: 'Systems do not help', p: 'People mix bets in clever ways. Each part has an edge for the house, so the sum has one, too.', v: table(['System', 'What really happens'], [['Iron cross: field, 5, 6 and 8', 'Many small wins. One 7 takes everything'], ['Pass and don\'t pass together', 'Nothing, until a 12 on the come-out roll takes your pass line bet'], ['Double after a loss', 'Works until a long bad run. Then you lose the full bank'], ['Wait for a hot shooter', 'The next roll has the same chances for each shooter']]) },
      { h: 'The dice have no memory', p: 'It does not matter what came before, or who throws. Some people sell courses for dice control. Nobody has proved that it works in a casino.', v: U.facts([['1 in 6', 'for a 7 on any roll'], ['1 in 6', 'after three 7s in a row'], ['1 in 6', 'after 20 rolls without a 7']]) },
    ] },
    { id: 'crbank', track: 'live', name: 'Bankroll control', goal: 'Bring enough for your odds, and leave on plan.', dice: [4, 4], test: { n: 14, pass: 12 }, pool: bankPool, sim: true, lesson: () => [
      { h: 'Think in units', p: 'One unit is your line bet. The odds are free, but they make the swings larger. Choose the odds that fit your bank: about 50 units for double odds, and 100 for full odds.', v: riskTable() },
      { h: 'See the swings', p: 'Each line is one session. Change the odds and see what happens to the lines.', v: '<div data-sim="craps"></div>' },
      { h: 'Your plan', p: '<ul><li>Decide your loss limit and your end time before you step up.</li><li>Bet one unit on the line, and add odds.</li><li>Stop when you reach the limit or the time.</li><li>Never bet on the center to win back a loss.</li></ul>If play stops being fun or you chase losses, call 1-800-GAMBLER. It is free and private in the US.', v: U.facts([['50 units', 'with double odds'], ['1 unit', 'on the line'], ['2 hours', 'are a full session']]) },
    ] },
    { id: 'crsession', track: 'live', name: 'First live session', goal: 'Follow the dice at a real table and bet by the plan.', dice: [6, 1], live: 'crsession', test: { n: 40, pass: 36 }, testText: 'A live table. 40 calls, 36 correct to pass. Coach off.', warm: 'Use free play with "Call the roll" on.', lesson: () => [
      { h: 'Put it together', p: 'You stand at a $15 table with a $750 session bank. That is 50 units. After each important roll, you say what happens to your line bet. When your odds win, you say how much the dealer pays.', v: U.facts([['$750', 'session bank'], ['$15', 'one unit'], ['40', 'calls']]) },
      { h: 'How you pass', p: '<ul><li>36 of 40 calls correct.</li><li>One unit on the line for each come-out roll, on pass or on don\'t pass.</li><li>Odds behind your line bet on each point.</li><li>No bets with a house edge above 2%.</li></ul>', v: U.facts([['36 of 40', 'correct calls'], ['Odds', 'on each point'], ['0', 'bad bets']]) },
    ] },
  ];

  // One step of the simulator is one line bet from the come-out roll to the end, about 3.4 rolls.
  BJ.SIMS.craps = {
    start: { odds: 2, bet: 15, units: 50, len: 2 }, ctl: [['odds', 'Odds', [0, 1, 2, 3], x => ['None', 'Single', 'Double', '3-4-5X'][x]], ['bet', 'Line bet', [5, 10, 15, 25], x => '$' + x], ['units', 'Session bank in units', [20, 30, 50, 100], String], ['len', 'Length', [1, 2, 4], x => U.count(x, 'hour')]],
    run: v => BJ.sessions(v.bet * v.units, Math.round(v.len * 120 / 3.376), 200, v.bet, m => {
      const b = v.bet, r = rnd(36); if (r < 8) return b; if (r < 12) return -b;
      const i = r < 18 ? 0 : r < 26 ? 1 : 2, u = [1, 2, 5][i], mult = v.odds === 3 ? [3, 4, 5][i] : v.odds, x = Math.floor(Math.min(b * mult, m - b) / u) * u;
      return rnd(9 + i) < 3 + i ? b + x * CR.TRUE[i][0] / CR.TRUE[i][1] : -b - x;
    }),
  };

  // ---------- Pages ----------
  let heat = false, side = 'pass';
  const opts = () => `<select id="crtable" data-c="table" aria-label="Table rules">${CR.TABLES.map(t => `<option value="${t.id}" ${rules().id === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}</select>`;
  const cost = r => `House edge on the pass line with full odds: ${p2(CR.withOdds(r.odds))}`, SIZES = [['single', 'Single'], ['double', 'Double'], ['full', 'Full']];
  function play() {
    const p = set().prefs, r = rules(), P = BJ.store.s.prefs, f = U.field;
    return `${f('Table', opts(), `${r.tag}. ${cost(r)}.`)}
      ${f('Session length', U.seg('rolls', p.rolls, [[240, 'Full, 2 hours'], [120, '1 hour'], [30, 'Short'], [0, 'No limit']], 'Session length'), p.rolls ? `About ${p.rolls} rolls. It is faster here than at a real table. You can keep your place and continue later.` : 'You stop when you want. You can keep your place and continue later.')}
      ${f('Other players', U.seg('seats', p.seats, [[1, 'Quiet table'], [2, 'Busy table'], [0, 'Only you']], 'Other players'), ['You play alone, and you always shoot.', 'Usually three other players. They come and go at random.', 'Usually five other players, each with their own way to bet.'][p.seats])}
      ${f('Minimum bet', U.seg('min', p.min, [5, 10, 15, 25, 50].map(x => [x, '$' + x]), 'Minimum bet'), `Your session bank is ${U.money(p.min * 50)}, which is 50 units.`)}
      ${f('Odds button', U.seg('size', p.size, SIZES, 'Odds button'), { single: 'One tap puts single odds behind your bets.', double: 'One tap puts double odds behind your bets. This fits a bank of 50 units.', full: 'One tap puts the maximum odds behind your bets. This needs about 100 units.' }[p.size])}
      ${f('Coach', U.seg('coach', P.coach, [['before', 'Stop me first'], ['after', 'Tell me after'], ['off', 'Off']], 'Coach'), { before: 'You see the price of a bad bet before the roll, and a reminder when you forget the odds.', after: 'You see the price of a bad bet after the roll.', off: 'No help. You see your mistakes in the report at the end.' }[P.coach])}
      ${f('Call the roll', U.seg('call', p.call, [[true, 'On'], [false, 'Off']], 'Call the roll'), p.call ? 'After an important roll, you say what happens to your bet and what it pays. This is the best practice.' : 'The dealer pays and takes the bets without a question.')}`;
  }
  const ALL = [['dont', 'Don\'t pass, don\'t come', '1 to 1'], ['pass', 'Pass line, come', '1 to 1'], ['place6', 'Place 6 or 8'], ['buy4', 'Buy 4 or 10', '2 to 1, less 5%'], ['lay4', 'Lay 4 or 10', '1 to 2, less 5%'], ['field', 'Field', ''], ['place5', 'Place 5 or 9'], ['place4', 'Place 4 or 10'], ['hard6', 'Hard 6 or 8'], ['hard4', 'Hard 4 or 10'], ['x11', 'Three or eleven'], ['crap', 'Any craps'], ['horn', 'Horn', '27 to 4 or 3 to 1'], ['x12', 'Two or twelve'], ['any7', 'Any seven']];
  function charts() {
    const r = rules();
    return `<h1>Craps charts</h1><div class="chartcols"><div><div class="chartbar">${opts()}<div class="seg" role="group" aria-label="Bet"><button data-a="side" data-v="pass" aria-pressed="${side === 'pass'}">Pass line</button><button data-a="side" data-v="dont" aria-pressed="${side === 'dont'}">Don't pass</button></div><div class="seg" role="group" aria-label="Chart view"><button data-a="heat" data-v="" aria-pressed="${!heat}">Rules</button><button data-a="heat" data-v="1" aria-pressed="${heat}">My accuracy</button></div></div>
      <h2>What each roll does</h2><p class="note">${heat ? 'Each cell shows your percentage of correct answers.' : 'The first line is the come-out roll.'}</p>${chart(side, { heat })}${heat ? BJ.HEATKEY : chartKey(side)}
      <h2>Odds and place bets</h2>${table(['Number', 'Odds pay', 'Lay odds pay', 'Place pays'], [['4 or 10', '2 to 1', '1 to 2', '9 to 5'], ['5 or 9', '3 to 2', '2 to 3', '7 to 5'], ['6 or 8', '6 to 5', '5 to 6', '7 to 6']])}
      <h2>The largest odds bet</h2>${table(['Point', 'Limit', 'With $15 on the line', 'Odds win'], oddsRows(r))}</div>
      <section><h2>What each bet costs</h2><p class="note">${r.tag}. The fee on buy and lay bets is due only on a win.</p><table class="plain"><thead><tr><th>Bet</th><th>Pays</th><th>House edge</th></tr></thead><tbody><tr><td>Odds</td><td>True odds</td><td>0%</td></tr>${ALL.slice().sort((a, b) => E(a[0], r) - E(b[0], r)).map(([k, n, t]) => `<tr><td>${n}</td><td>${k === 'field' ? `1 to 1, 2 to 1 on 2, ${r.f12} to 1 on 12` : t || CR.payText(k)}</td><td>${p2(E(k, r))}</td></tr>`).join('')}</tbody></table>
      <h2>Ways to roll each total</h2>${pyramid()}</section></div>`;
  }
  function settings() {
    const s = set(), r = rules();
    return `<h2>Your craps table</h2><p>Free play, the lessons and the charts follow these rules.</p>${U.radios('Your table', r.id, CR.TABLES.map(t => [t.id, t.name, t.tag, p2(CR.withOdds(t.odds)), t.seen]))}<p class="note">The percentage is the house edge on the pass line with full odds. Without odds it is 1.41% at each table.</p>
      <div class="cf"><span>Call the roll at the table</span>${U.seg('call', s.prefs.call, [[true, 'On'], [false, 'Off']], 'Call the roll')}</div><div class="cf"><span>Size of the odds button</span>${U.seg('size', s.prefs.size, SIZES, 'Size of the odds button')}</div>`;
  }
  function onAct(a, v) {
    if (a === 'heat') heat = !!v; else if (a === 'side') side = v === 'dont' ? 'dont' : 'pass'; else if (a === 'table') { set().rules = CR.table(v).id; BJ.store.save(); } else return false;
    return true;
  }
  function exam({ S: s }) {
    const l = s.level, acc = s.ok / s.dec, need = l.test.pass / l.test.n;
    const checks = [['Correct calls', `${s.ok} of ${s.dec}`, acc >= need - 1e-9], ['One unit on the line for each come-out roll', s.noLine ? U.count(s.noLine, 'other roll') : 'Yes', !s.noLine], ['Odds on each point', s.noOdds ? `Missed ${s.noOdds === 1 ? 'once' : s.noOdds + ' times'}` : 'Yes', !s.noOdds], ['No expensive bets', s.badBets ? U.count(s.badBets, 'bad bet') : 'Yes', !s.badBets]];
    return { level: l, checks, stars: checks.every(c => c[2]) ? BJ.stars(s.ok, s.dec, Math.ceil(need * s.dec)) : 0, unit: 'roll' };
  }
  BJ.addGame({
    id: 'craps', name: 'Craps', levels: L, tracks: TRACKS, rules, play, charts, settings, onAct, exam, unit: 'roll', seat: 'place', sit: 'Step up to the table',
    ranks: [[0, 'New at the rail'], [4, 'Line player'], [7, 'Odds player'], [10, 'Smart money'], [11, 'Ready to shoot'], [12, 'Table ready']],
    lead: 'A full session at a craps table. Other players step up, bet in their own way and leave when they want. The dice go around the table, and sometimes they come to you.',
    hero: () => { const r = rules(); return U.arcs('ch', ['Pass line pays 1 to 1', 'Don\u2019t pass bar 12', `Field pays 2 to 1 on 2, ${r.f12} to 1 on 12`], 'Table layout: pass line, don\'t pass bar 12, field'); },
    prefs: () => set().prefs, stats: () => set().play, get free() { return set().free; }, set free(x) { set().free = x; }, chips: f => f.bank + CR.sum(f.bets),
    tableName: id => CR.table(id).name, decided: 'decisions', reviewText: 'Review missed calls', variants: () => CR.TABLES.map(t => t.id),
  });
})(typeof window !== 'undefined' ? window : globalThis);
