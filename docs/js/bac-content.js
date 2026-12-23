// Baccarat lessons, questions, pictures, charts and settings.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, BC = BJ.bac, { rnd, pick } = BJ, { gen, choose, digits, mcq, near, hbars, table, mcs, kc, p1, p2, bank } = BJ.kit;
  const set = () => BJ.store.s.games.baccarat, rules = () => BC.table(set().rules), cap = U.cap;
  const NAME = { P: 'Player', B: 'Banker', T: 'Tie' };

  // ---------- Pictures ----------
  const card = v => ({ r: v || 10 + rnd(4), s: rnd(4) });
  const two = t => { const a = rnd(10); return [card(a), card((t - a + 10) % 10)]; };
  const tag = k => `<span class="bc-tag ${k}">${NAME[k]}</span>`;
  // Both hands. tp and tb: totals to show, or undefined.
  const hands = (p, b, o) => { o = o || {}; const h = (k, cs, t) => `<div>${tag(k)}${U.cards(cs, { deal: o.deal })}${t === undefined ? '' : `<span class="tot">${t}</span>`}</div>`; return `<div class="bc-two">${h('P', p, o.tp)}${h('B', b, o.tb)}</div>`; };
  const scene = (p, b, o) => () => `<div class="scene">${hands(p, b, Object.assign({ deal: true }, o))}</div>`;
  // Big road: a new column starts when the winner changes. The board shows the last columns that fit.
  const road = (log, cols, fit) => {
    let m = BC.bigRoad(log), n = Math.max(0, ...m.map(x => x.col + 1)) + 1;
    if (fit && n > cols) m = m.map(x => Object.assign(x, { col: x.col - n + cols })).filter(x => x.col >= 0);
    n = fit ? cols : Math.max(n, cols);
    const ties = t => t ? `<s>${t > 1 ? t : ''}</s>` : '', lead = !m.length && log ? log.length : 0;
    return `<div class="bc-road" style="--n:${n}" role="img" aria-label="${m.length ? `Score board. ${told(log)}` : 'Empty score board'}">${m.map(x => `<i class="${x.w}" style="grid-area:${x.row + 1}/${x.col + 1}">${ties(x.t)}</i>`).join('')}${lead ? `<i class="T" style="grid-area:1/1">${ties(lead)}</i>` : ''}</div>`;
  };
  const told = log => { const c = k => log.split(k).length - 1; return `Banker ${c('B')}, Player ${c('P')}, Tie ${c('T')}.`; };
  const bead = log => `<div class="bc-bead" role="img" aria-label="Bead plate. ${told(log)}">${log.split('').map(w => `<i class="${w}">${w}</i>`).join('')}</div>`;
  // The bet spots. cell(k) gives [tag attributes, content], so the lesson picture and the live table look the same.
  const pays = (r, k) => k === 'B' ? { comm: '1 to 1, less 5%', ez: '1 to 1, push on a three-card 7', half: '1 to 1, half on a 6' }[r.kind] : BC.BETS[k].pays;
  const spots = (r, cell) => {
    const one = (k, c) => { const [at, inner, cls] = cell ? cell(k) : ['', '', '']; return `<${cell ? 'button' : 'div'} class="bc-spot ${c} ${k} ${cls || ''}" ${at || ''}><b>${BC.BETS[k].name}</b><small>${pays(r, k)}</small>${inner || ''}</${cell ? 'button' : 'div'}>`; };
    const s = BC.sides(r);
    return `<div class="bc-spots">${one('P', 'main')}${one('T', 'main')}${one('B', 'main')}<div class="bc-side">${s.map(k => one(k, 'side')).join('')}</div></div>`;
  };
  // The Banker rule as a chart. Columns: the Player's third card. The last column: the Player stands.
  const bKey = (t, c) => `g|bcbanker|${t}-${c}`;
  const chart = o => {
    o = o || {}; const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 's'], K = BJ.store.s.cards;
    return `<table class="chart bc-chart ${o.heat ? 'heat' : ''}"><thead><tr><td></td><th colspan="10">Player's third card</th><th></th></tr><tr><th scope="col" aria-label="Banker total">Total</th>${cols.map(c => `<th scope="col">${c === 's' ? 'None' : c}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2, 3, 4, 5, 6, 7].map(t => `<tr><th scope="row">${t}</th>${cols.map(c => {
      const d = BC.bankerDraws(t, c === 's' ? null : c), f = K[bKey(t, c)], pc = f && f.n ? f.ok / f.n : -1, h = pc < 0 ? 0 : pc < 0.6 ? 1 : pc < 0.8 ? 2 : pc < 0.95 ? 3 : 4;
      return `<td class="${o.heat ? 'h' + h : d ? 'a-H' : 'a-S'}"><span${o.heat && pc >= 0 ? ` aria-label="${Math.round(pc * 100)}%"` : ''}>${o.heat ? (pc < 0 ? '' : Math.round(pc * 100)) : d ? 'D' : 'S'}</span></td>`;
    }).join('')}</tr>`).join('')}</tbody></table>`;
  };
  const KEY = '<p class="key"><span><i class="a-H">D</i>Draw a card</span><span><i class="a-S">S</i>Stand</span></p>';
  // One line of ten cells for the Player rule.
  const pRule = () => `<div class="cells ten" role="img" aria-label="Player total 0 to 5: draw. 6 and 7: stand. 8 and 9: natural">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(t => `<div><b>${t}</b><i class="a-${t < 6 ? 'H' : t < 8 ? 'S' : 'P'}">${t < 6 ? 'D' : t < 8 ? 'S' : 'N'}</i></div>`).join('')}</div><p class="key"><span><i class="a-H">D</i>Draw a card</span><span><i class="a-S">S</i>Stand</span><span><i class="a-P">N</i>Natural, the hand is over</span></p>`;
  BC.ui = { NAME, tag, hands, road, spots, pays, chart, told };

  // ---------- Reasons ----------
  const val = c => BC.val(c), tot = cs => BC.total(cs);
  const sum = cs => { const s = cs.reduce((a, c) => a + val(c), 0), zero = cs.some(c => c.r > 9); return `${cs.map(val).join(' + ')} = ${s}. ${s > 9 ? `Only the last digit counts, so the total is ${s % 10}.` : zero ? 'Tens and picture cards are 0.' : ''}`.trim(); };
  const third = v => v === 0 ? 'a ten or a picture card (0)' : v === 1 ? 'an ace (1)' : v === 8 ? 'an 8' : 'a ' + v;
  const RULE = { 4: '2 to 7', 5: '4 to 7', 6: '6 or 7' };
  const bWhy = (t, p3) => p3 === null ? `The Player hand stood, so the Banker uses the same rule: draw with 0 to 5, stand with 6 and 7. It has ${t}.`
    : t <= 2 ? `With 0, 1 or 2, the Banker always draws. The Player's third card does not matter.` : t === 7 ? 'The Banker always stands on 7.'
      : t === 3 ? `With 3, the Banker draws on each third card except an 8. This card is ${third(p3)}.` : `With ${t}, the Banker draws only when the Player's third card is ${RULE[t]}. This card is ${third(p3)}.`;
  const DS = [['D', 'Draw', 'd', 'H'], ['S', 'Stand', 's', 'S']], PTB = [['P', 'Player', 'p', 'D'], ['T', 'Tie', 't', 'H'], ['B', 'Banker', 'b', 'S']];

  BC.ui.reason = bWhy;

  // ---------- Question generators ----------
  const pointPool = () => { const out = []; for (const n of [2, 3]) for (let t = 0; t < 10; t++) out.push(gen('bcpoints', `${n}.${t}`, n === 3 ? 1.3 : 1, `${n === 2 ? 'Two' : 'Three'} cards, total ${t}`, () => { const cs = n === 2 ? two(t) : (() => { const a = rnd(10); return [card(a)].concat(two((t - a + 10) % 10)); })(); return digits('What is the total?', t, sum(cs), () => `<div class="scene">${U.cards(cs, { deal: true })}</div>`); })); return out; };

  const playerPool = () => {
    const q = (p, b, why) => choose('Does the Player hand get a third card?', DS, BC.playerDraws(tot(p)) && tot(b) < 8 ? 'D' : 'S', why, scene(p, b)), out = [];
    for (let t = 0; t < 8; t++) out.push(gen('bcplayer', String(t), t === 5 || t === 6 ? 2 : 1, `The Player hand has ${t}`, () => q(two(t), two(rnd(8)), `The Player hand has ${t}. ${t < 6 ? 'It draws with 0 to 5.' : 'It stands with 6 and 7.'}`)));
    for (const t of [8, 9]) out.push(gen('bcplayer', String(t), 1, `The Player hand has a natural ${t}`, () => q(two(t), two(rnd(8)), `${t} with two cards is a natural. The hand is over, and nobody draws.`)));
    for (const t of [8, 9]) out.push(gen('bcplayer', 'b' + t, 1.5, `The Banker hand has a natural ${t}`, () => { const p = rnd(6); return q(two(p), two(t), `The Player hand has ${p}, but the Banker hand has a natural ${t}. The hand is over, and nobody draws.`); }));
    return out;
  };

  const bankerPool = () => {
    const out = [], name = (t, c) => `Banker has ${t}, ${c === 's' ? 'the Player stood' : `third card ${c}`}`;
    const add = (t, c, w) => out.push(gen('bcbanker', `${t}-${c}`, w, name(t, c), () => {
      const p3 = c === 's' ? null : c, p = p3 === null ? two(6 + rnd(2)) : two(rnd(6)).concat(card(c)), b = two(t);
      return choose('Does the Banker hand get a third card?', DS, BC.bankerDraws(t, p3) ? 'D' : 'S', bWhy(t, p3), x => `<div class="scene">${hands(p, b, { deal: true, tp: x === 'practice' ? tot(p) : undefined, tb: x === 'practice' ? t : undefined })}</div>`);
    }));
    for (let t = 0; t < 8; t++) { for (let c = 0; c < 10; c++) { const e = [c - 1, c + 1].some(x => x >= 0 && x < 10 && BC.bankerDraws(t, x) !== BC.bankerDraws(t, c)); add(t, c, t < 3 || t === 7 ? 0.15 : e ? 2 : 0.7); } add(t, 's', t === 5 || t === 6 ? 2 : 0.4); }
    return out;
  };

  const HANDS = [
    ['nat', 'A natural ends the hand', 1.4, h => h.nat], ['pd', 'The Player draws first', 1, h => h.p.length === 3], ['bd', 'The Player stands, the Banker draws', 1.2, h => h.p3 === null && h.b.length === 3], ['ss', 'Both hands stand', 1, h => !h.nat && h.p3 === null && h.b.length === 2],
    ['db', 'After a third card for the Player, the Banker draws', 1.6, h => h.p.length === 3 && h.b.length === 3], ['ds', 'After a third card for the Player, the Banker stands', 1.6, h => h.p.length === 3 && h.b.length === 2],
  ];
  const make = f => { for (;;) { const h = BC.play(() => card(rnd(13) > 8 ? 0 : 1 + rnd(9))); if (f(h)) return h; } };
  const NEXT = [['P', 'Player draws', 'p', 'D'], ['B', 'Banker draws', 'b', 'S'], ['O', 'Hand is over', 'o', 'R']];
  const handPool = () => HANDS.map(([k, name, w, f], i) => gen('bchand', k, w, name, () => {
    const h = make(f), late = i > 3, p = late ? h.p : h.p.slice(0, 2), b = h.b.slice(0, 2);
    const ans = late ? (h.b.length === 3 ? 'B' : 'O') : h.nat ? 'O' : h.p.length === 3 ? 'P' : h.b.length === 3 ? 'B' : 'O';
    const why = h.nat ? `${h.p2 > 7 ? `The Player hand has a natural ${h.p2}` : `The Banker hand has a natural ${h.b2}`}. The hand is over at once.` : late ? bWhy(h.b2, h.p3) : h.p.length === 3 ? `Nobody has a natural. The Player hand has ${h.p2}, so it draws first.` : `The Player hand has ${h.p2} and stands. The Banker hand has ${h.b2}, so it ${h.b2 < 6 ? 'draws' : 'stands too'}.`;
    return choose('What happens next?', NEXT, ans, why, scene(p, b));
  })).concat(['P', 'B', 'T'].map(w => gen('bchand', 'w' + w, w === 'T' ? 1 : 1.6, `${w === 'T' ? 'A tie' : `${NAME[w]} wins`}`, () => {
    const h = make(x => x.win === w); return choose('The hand is over. Who wins?', PTB, w, `The Player hand has ${h.pt} and the Banker hand has ${h.bt}. ${w === 'T' ? 'The totals are the same, so it is a tie.' : `${Math.max(h.pt, h.bt)} is closer to 9.`}`, scene(h.p, h.b));
  })));

  const payPool = () => {
    const out = [], money = (key, ask, right, wrong, why) => mcq(key, ask, U.money(right), Array.from(new Set(wrong.filter(x => x !== right && x >= 0))).slice(0, 3).map(U.money), why);
    for (const a of [20, 25, 40, 50, 60, 75, 100, 200]) out.push(gen('bcpay', 'c.' + a, 1, `Commission on a $${a} Banker win`, k => money(k, `Commission table. You bet $${a} on Banker, and Banker wins. How much do you win after the 5% commission?`, a * 0.95, [a, a * 0.9, a * 1.05, a * 0.5], `10% of $${a} is ${U.money(a / 10)}. Half of that is the commission: ${U.money(a / 20)}. You win ${U.money(a * 0.95)}.`)));
    for (const a of [5, 10, 25]) out.push(gen('bcpay', 't.' + a, 1, `A $${a} Tie bet`, k => money(k, `You bet $${a} on Tie, and the hand is a tie. The sign says 8 to 1. How much do you win?`, a * 8, [a * 7, a * 9, a * 11], `8 times $${a} is $${a * 8}. You also get your bet back.`)));
    for (const a of [20, 50, 100]) out.push(gen('bcpay', 'h.' + a, 1, `Banker wins with 6, no commission`, k => money(k, `The sign says "No commission. Banker 6 pays 1 to 2". You bet $${a} on Banker, and Banker wins with a 6. How much do you win?`, a / 2, [a, a * 0.95, a * 2, 0], `A Banker win with a total of 6 pays half of the bet: $${a / 2}. All other Banker wins pay the full $${a}.`)));
    for (const [k3, n, x] of [['d', 'Dragon 7', 40], ['p', 'Panda 8', 25], ['u', 'Player pair', 11]]) for (const a of [5, 10]) out.push(gen('bcpay', `${k3}.${a}`, 0.7, `A $${a} ${n} bet`, k => money(k, `You bet $${a} on ${n}, and it wins. It pays ${x} to 1. How much do you win?`, a * x, [a * (x - 5), a * (x + 5), a * (x - 1)], `${x} times $${a} is $${a * x}.`)));
    const ez = ['g|bcpay|e.7', 'EZ Baccarat, Banker wins with a three-card 7'];
    out.push(gen('bcpay', 'e.7', 1.4, ez[1], k => { const a = pick([15, 25, 50]); return mcq(k, `EZ Baccarat. You bet $${a} on Banker. Banker wins with three cards and a total of 7. What happens to your bet?`, 'It is a push. You keep the $' + a, [`You win $${a}`, `You win ${U.money(a * 0.95)}`, `You lose $${a}`], 'This push replaces the commission. All other Banker wins pay the full bet.'); }));
    out.push(gen('bcpay', 'e.w', 1, 'EZ Baccarat, a normal Banker win', k => { const a = pick([20, 40, 60]); return money(k, `EZ Baccarat. You bet $${a} on Banker. Banker wins with two cards and a total of 7. How much do you win?`, a, [a * 0.95, 0, a / 2], `Only a three-card 7 is a push. This hand has two cards, so you win the full $${a}, with no commission.`); }));
    out.push(gen('bcpay', 'x.t', 1, 'Main bets on a tie', k => { const a = pick([15, 25, 50]), s = pick(['Player', 'Banker']); return mcq(k, `You bet $${a} on ${s}. The hand is a tie. What happens to your bet?`, `You keep the $${a}`, [`You lose the $${a}`, `You win $${a * 8}`, `You lose half`], 'Bets on Player and Banker push on a tie.'); }));
    return out;
  };

  const HR = 70, hourly = (bet, e) => bet * HR * e;
  const edgePool = () => {
    const c = BC.TABLES[0], ez = BC.table('ez'), half = BC.table('half'), E = (r, k) => BC.edge(r, k), out = [];
    const low = (id, r, ks, text) => out.push(gen('bcedge', 'low.' + id, 1.2, `The cheapest bet: ${ks.map(k => BC.BETS[k].name).join(', ')}`, k => { const s = ks.slice().sort((a, b) => E(r, a) - E(r, b)), n = x => BC.BETS[x].name; return mcq(k, `${text} Which bet has the lowest house edge?`, n(s[0]), s.slice(1).map(n), s.map(x => `${n(x)}: ${p2(E(r, x))}`).join('. ') + '.'); }));
    low('main', c, ['P', 'B', 'T'], 'Commission table.'); low('pair', c, ['P', 'PP', 'T'], 'Commission table.'); low('ez', ez, ['P', 'B', 'D7', 'P8'], 'EZ Baccarat.'); low('half', half, ['P', 'B', 'S6'], 'The sign says "No commission, Banker 6 pays 1 to 2".');
    for (const [k3, r, k2] of [['B', c, 'B'], ['P', c, 'P'], ['T', c, 'T'], ['PP', c, 'PP'], ['D7', ez, 'D7']]) out.push(gen('bcedge', 'e.' + k3, 1, `House edge on ${BC.BETS[k2].name}`, k => mcq(k, `About how large is the house edge on ${BC.BETS[k2].name}?`, p1(E(r, k2)), near(p1(E(r, k2)), ['0.5%', '1.1%', '1.2%', '4.2%', '7.6%', '10.4%', '14.4%', '25.0%'].filter(x => Math.abs(parseFloat(x) - E(r, k2) * 100) > 0.5), 3), `${BC.BETS[k2].name} costs ${p2(E(r, k2))} of each bet on average.`)));
    out.push(gen('bcedge', 'hour', 1.5, 'Average loss in one hour', k => { const b = pick([15, 25, 50, 100]), e = E(c, 'B'), x = hourly(b, e), m = n => '$' + Math.max(1, Math.round(n)); return mcq(k, `You bet $${b} on Banker for one hour, about ${HR} hands. What is your average loss?`, m(x), [m(x * 4), m(x * 10), m(x / 3)], `$${b} \u00d7 ${HR} hands \u00d7 ${p2(e)} is about ${m(x)}.`); }));
    out.push(gen('bcedge', 'tie', 1.5, 'A small Tie bet on each hand', k => { const e = E(c, 'T'), x = hourly(5, e), m = n => '$' + Math.round(n); return mcq(k, `You add a $5 Tie bet to each hand. About how much does this cost in one hour, or ${HR} hands?`, m(x), [m(x / 10), m(x / 4), m(x * 3)], `$5 \u00d7 ${HR} hands \u00d7 ${p1(e)} is about ${m(x)}. A $25 bet on Banker costs only about ${m(hourly(25, E(c, 'B')))} in the same hour.`); }));
    return out.concat(bank('bcedge', BANK.edge));
  };

  // A score board with a clear last streak of n results.
  const story = (w, n) => { let s = ''; for (let i = 0; i < 8 + rnd(6); i++) s += pick(['P', 'B'])[0].repeat(1 + rnd(3)) + (rnd(5) === 0 ? 'T' : ''); const o = w === 'P' ? 'B' : 'P'; return s + o + w.repeat(n); };
  const roadPool = () => {
    const pic = log => () => `<div class="scene">${road(log, 18, true)}</div>`, out = [];
    for (const n of [1, 2, 3, 4, 5, 6]) out.push(gen('bcroads', 'run.' + n, 1, `Read a streak of ${n}`, k => { const w = pick(['P', 'B']); return Object.assign(mcq(k, `How many times in a row did ${NAME[w]} win at the end of this board?`, U.count(n, 'time'), near(n, [1, 2, 3, 4, 5, 6], 3).map(x => U.count(x, 'time')), `The last column shows the current streak. Each mark in it is one ${NAME[w]} win.`), { scene: pic(story(w, n)) }); }));
    const mark = (id, name, res, right, why) => out.push(gen('bcroads', 'mark.' + id, 1.2, name, k => { const w = pick(['P', 'B']), next = res === 'T' ? 'a tie' : `a ${NAME[res === 'same' ? w : w === 'P' ? 'B' : 'P']} win`, all = ['Under the last mark', 'At the top of a new column', 'On the last mark, as a green line', 'Nowhere']; return Object.assign(mcq(k, `The last mark on this board is a ${NAME[w]} win. The next result is ${next}. Where does the mark go?`, right, all.filter(x => x !== right), why), { scene: pic(story(w, 1 + rnd(3))) }); }));
    mark('same', 'The same side wins again', 'same', 'Under the last mark', 'The same winner stays in the same column.'); mark('other', 'The other side wins', 'other', 'At the top of a new column', 'A new column starts each time the winner changes.'); mark('tie', 'A tie on the board', 'T', 'On the last mark, as a green line', 'A tie does not start a column. It is a green line on the last mark, with a number when there is more than one.');
    out.push(gen('bcroads', 'fair', 2, 'The next hand after a streak', k => { const n = 4 + rnd(4), w = pick(['P', 'B']), x = w === 'B' ? 51 : 49; return Object.assign(mcq(k, `${NAME[w]} won the last ${n} hands. The next hand is not a tie. About how often does ${NAME[w]} win it?`, x + '%', ['20%', '35%', '70%'], `The streak has no effect. Without ties, Banker wins about 51% of the hands and Player about 49%, after any pattern.`), { scene: pic(story(w, n)) }); }));
    return out.concat(bank('bcroads', BANK.roads));
  };

  const bankPool = () => {
    const out = [], m = n => '$' + Math.round(n).toLocaleString('en-US');
    out.push(gen('bcbank', 'need', 1.5, 'Session bank for one table', k => { const u = pick([15, 25, 50]), n = 30; return mcq(k, `You bet $${u} per hand and you want ${n} units for the session. How much do you bring?`, m(u * n), [m(u * 10), m(u * 20), m(u * 60)], `$${u} \u00d7 ${n} = ${m(u * n)}.`); }));
    out.push(gen('bcbank', 'unit', 1.5, 'The bet that fits your bank', k => { const b = pick([[600, 20], [750, 25], [1500, 50], [3000, 100]]); return mcq(k, `Your session bank is ${m(b[0])}. You want 30 units. What is one unit?`, m(b[1]), [m(b[1] * 2), m(b[1] / 2), m(b[1] * 3)], `${m(b[0])} \u00f7 30 = ${m(b[1])}.`); }));
    out.push(gen('bcbank', 'cost', 1.5, 'Average loss for a full session', k => { const b = pick([25, 50, 100]), n = 160, e = BC.edge(BC.TABLES[0], 'B'), x = b * n * e; return mcq(k, `You bet $${b} on Banker for two shoes, about ${n} hands. What is your average loss?`, m(x), [m(x * 3), m(x / 4), m(x * 8)], `$${b} \u00d7 ${n} \u00d7 1.06% is about ${m(x)}. One session can be much better or much worse.`); }));
    out.push(gen('bcbank', 'mart', 1.5, 'Double after each loss', k => { const n = 5 + rnd(3), b = 25; return mcq(k, `You start with $${b} and double your bet after each loss. You lose ${n} times in a row. How large is the next bet?`, m(b * 2 ** n), [m(b * n), m(b * 2 ** (n - 1)), m(b * 2 ** (n + 1))], `$${b} doubles ${n} times: ${m(b * 2 ** n)}. The full loss before this bet is ${m(b * (2 ** n - 1))}, and you try to win back $${b}.`); }));
    return out.concat(bank('bcbank', BANK.bank));
  };

  // ---------- Fixed questions: [question, right answer, wrong answers, reason] ----------
  const BANK = {
    table: [
      ['What do the words Player and Banker mean on the layout?', 'They are the names of the two hands', ['Player is you, and Banker is the casino', 'Player is the person with the shoe', 'Banker is the person with the most chips'], 'Nobody owns the hands. You can bet on either one, on each hand.'],
      ['Which hand wins?', 'The hand with the total closest to 9', ['The hand with the total closest to 21', 'The hand with more cards', 'The hand with the highest single card'], 'Each hand has a total from 0 to 9. The higher total wins.'],
      ['When must your chips be on the layout?', 'Before the dealer says "No more bets"', ['After the first two cards', 'After you see the Player hand', 'At any time before the third card'], 'The bet comes before the cards. After "No more bets", do not touch your chips.'],
      ['You bet $25 on Banker, and the hand is a tie. What happens?', 'It is a push. You keep your $25', ['You lose $25', 'You win $25', 'You win $200'], 'Bets on Player and Banker push on a tie. Only the Tie bet wins.'],
      ['How many decisions do you make after the first card is dealt?', 'None', ['One: draw or stand', 'Two: one for each hand', 'One: raise or fold'], 'Fixed rules decide each third card. Your only decision is the bet.'],
      ['In which order do the first four cards come out?', 'Player, Banker, Player, Banker', ['Player, Player, Banker, Banker', 'Banker, Player, Banker, Player', 'Banker, Banker, Player, Player'], 'The Player hand always gets its card first.'],
      ['What is the largest number of cards in one hand?', '3 cards', ['2 cards', '4 cards', '5 cards'], 'Each hand has two cards, and sometimes a third one. There is never a fourth card.'],
      ['What is a natural?', 'A total of 8 or 9 with the first two cards', ['Two cards of the same rank', 'A total of 9 with three cards', 'An ace and a ten'], 'A natural ends the hand at once. Nobody gets a third card.'],
      ['How are a mini table and a big table different?', 'The mini table is faster, and the dealer turns all cards', ['The big table has better odds', 'The mini table uses only one deck', 'The big table has other drawing rules'], 'The rules and the odds are the same. A slower table gives the house fewer hands each hour, so it costs you less per hour at the same bet.'],
      ['The sign says "EZ Baccarat". What is different?', 'No commission, but a Banker win with a three-card 7 is a push', ['You can choose the third card', 'Player wins all ties', 'Banker pays 2 to 1'], 'That one push replaces the 5% commission.'],
      ['The sign says "No commission. Banker 6 pays 1 to 2". What does this mean?', 'A Banker win with a total of 6 pays half of your bet', ['A Banker win with a total of 6 loses', 'A Player win with a total of 6 pays double', 'You pay a commission only on a 6'], 'All other Banker wins pay 1 to 1.'],
      ['The cut card comes out of the shoe. What happens now?', 'The dealer finishes this hand and deals one more', ['The shoe stops at once, and bets push', 'The dealer deals ten more hands', 'All players must leave the table'], 'After the last hand the dealer shuffles. The commission is also paid at this time.'],
      ['A new shoe starts. The dealer turns the first card, and it is a 6. What happens?', 'The dealer puts 6 cards away', ['The first bet pays 6 to 1', 'The Player hand starts with a 6', 'Six hands are dealt before you can bet'], 'This is the burn. The value of the first card shows how many cards go away. A ten or a picture card means 10 cards.'],
      ['How many decks are in a typical baccarat shoe?', '8 decks', ['1 deck', '2 decks', '4 decks'], 'Most casinos use 8 decks. A few use 6. The odds are almost the same.'],
    ],
    manners: [
      ['You arrive in the middle of a hand, and you want to buy in. What do you do?', 'Wait until the hand ends, then put your cash on the table', ['Put the cash on Player', 'Put the cash in the dealer\'s hand', 'Throw the cash to the dealer now'], 'The dealer stops for you between hands. Cash goes on the table, not in the hand of the dealer and not on a bet spot.'],
      ['The dealer said "No more bets". You want to change your bet. What do you do?', 'Leave the bet where it is', ['Take it back quickly', 'Add chips, but do not remove any', 'Ask the next player to move it'], 'After "No more bets", nobody touches a bet. The cameras and the dealer watch for this.'],
      ['You play at a mini table. When do you touch the cards?', 'Never', ['When you have the largest bet', 'When you bet on Player', 'For each third card'], 'At a mini table the dealer handles all cards. That is why it is fast.'],
      ['At a big table the shoe comes to you, but you do not want to deal. What do you do?', 'Pass it to the next person', ['Leave the table', 'Deal one hand first', 'Give it to the pit boss'], 'You do not have to deal. The person with the shoe has no advantage.'],
      ['At a big table, when does the shoe go to the next person?', 'When the Banker hand loses', ['After each hand', 'When the Player hand loses', 'After ten hands'], 'You keep the shoe while Banker wins. After a tie, you also keep it.'],
      ['When do you pay the commission on your Banker wins?', 'At the end of the shoe, or before you leave', ['Before each hand', 'Only if you are ahead', 'At the cashier'], 'The dealer keeps a record of what you owe. Keep a few small chips for it.'],
      ['Your neighbor writes down each result and bets on the pattern. What do you do?', 'Nothing. Everybody plays in their own way', ['Explain that the pattern is not real', 'Copy each bet', 'Ask the dealer to stop it'], 'The pattern does not change the odds, but a lecture at the table does not help anybody.'],
      ['Somebody bends the cards and turns them very slowly. What is this?', 'The squeeze, a normal ritual at big and midi tables', ['Cheating', 'A signal to the dealer', 'A way to get better odds'], 'It is only for suspense. The cards are already decided. Be quiet and wait.'],
      ['At a midi table the dealer gives you the Player cards to turn. What do you do after you see them?', 'Give them back to the dealer face up', ['Keep them until the next hand', 'Show them only to your neighbor', 'Put them in the shoe'], 'The dealer puts them on the layout and calls the total.'],
      ['How do you tip the dealer?', 'Give a chip and say that it is for the dealer', ['Put it on your own bet without a word', 'Hide it under your score card', 'You cannot tip at baccarat'], 'You can also place a small bet for the dealer. Say it clearly, so the dealer knows.'],
      ['You owe $12.50 of commission, and you want to leave now. What do you do?', 'Pay it before you stand up', ['Leave it. It is a small amount', 'Pay it next time', 'Wait until you lose a hand'], 'The commission belongs to bets that you already won. Pay it when you color up.'],
      ['The casino gives you a free score card and a pen. How much do they help you to win?', 'Not at all', ['A little, if you write each hand', 'A lot, after 20 hands', 'Only on Banker'], 'Results that are over do not change the next hand. The card is only a pastime.'],
      ['You want to miss one hand and keep your seat. What do you do?', 'Do not bet, and tell the dealer', ['Bet one dollar', 'Bet on both sides', 'You must leave the table'], 'One or two hands without a bet are usually no problem. On a full table, do not keep a seat for a long time without a bet.'],
      ['Before you go to the cashier you have many small chips. What do you do?', 'Ask the dealer to color up between hands', ['Put them all on Tie', 'Leave them on the table', 'Exchange them with your neighbor'], 'Color up means that you get a few large chips for your small ones.'],
    ],
    edge: [
      ['Why does the casino take 5% of a Banker win?', 'Because Banker wins more often than Player', ['Because Banker bets are larger', 'Because the dealer works for the Banker', 'Because the law says so'], 'Without ties, Banker wins 50.7% of the hands. With no commission, a bet on Banker would beat the casino.'],
      ['Can you count cards in baccarat, as in blackjack?', 'It is possible, but the gain is too small to be useful', ['Yes, it gives a large edge', 'Yes, but only on Player', 'No, the shoe is shuffled after each hand'], 'Good situations are very rare, and their edge is very small. Wizard of Odds shows that it is not worth your time.'],
      ['The Tie bet pays 9 to 1 at a rare table, not 8 to 1. Is it a good bet now?', 'No. The house edge is still 4.8%', ['Yes. Now you have the edge', 'Yes. It is better than Banker', 'It is the same as Player'], 'The edge falls from 14.4% to 4.8%. Player and Banker are still much cheaper.'],
      ['You play at an EZ Baccarat table. Which side bet is a good idea?', 'None of them', ['Dragon 7', 'Panda 8', 'Both, because they are different'], 'Dragon 7 costs 7.6% and Panda 8 costs 10.2%. The main bets cost about 1%.'],
    ],
    roads: [
      ['The board shows 7 Banker wins in a row. Which bet is better now?', 'Neither. The odds are the same as before', ['Player, because it is due', 'Banker, because the streak is strong', 'Tie, because a change comes'], 'The cards do not know the past. The cost of Player and Banker does not change.'],
      ['Why do casinos show the score boards and give out score cards?', 'Because players like them, and they do not help the players to win', ['Because the law says so', 'Because the boards show the next card', 'Because the dealer needs them'], 'If the boards helped you to win, the casino would remove them.'],
      ['What do the red and blue marks on the big road mean?', 'Red is a Banker win, and blue is a Player win', ['Red is a loss, and blue is a win', 'Red is a natural, and blue is a third card', 'Red is a big bet, and blue is a small bet'], 'Ties are green.'],
      ['A friend doubles the bet after each loss. What does this system change?', 'You win small amounts often, and sometimes you lose a very large amount', ['It lowers the house edge', 'It makes a loss impossible', 'It makes Banker win more often'], 'Each bet has the same house edge. A system only changes when you lose, not how much you lose on average.'],
    ],
    bank: [
      ['You lose your session bank after 40 minutes. You planned two hours. What do you do?', 'Stop. The session is over', ['Take more cash from the machine', 'Borrow from a friend at the table', 'Double your next bets'], 'The session bank is your loss limit. You decided it when you were calm.'],
      ['What is the best bet size for a player with no edge?', 'The same small bet on each hand', ['A larger bet after each loss', 'A larger bet after each win', 'The table maximum'], 'With a fixed bet, your bank lasts longer, and you always know what the game costs.'],
      ['Two tables have the same rules and a $25 minimum. One deals 70 hands an hour, the other 40. Which one costs less per hour?', 'The table with 40 hands', ['The table with 70 hands', 'They cost the same', 'It depends on the shoe'], 'You pay the house edge on each bet. Fewer hands mean fewer bets.'],
      ['You are $400 ahead, and your planned time is over. What do you do?', 'Color up and leave', ['Stay until the streak ends', 'Put the $400 on Tie', 'Raise your unit to $400'], 'A plan works only if you follow it when you win, too.'],
    ],
  };

  // ---------- Levels ----------
  const TRACKS = [
    { id: 'learn', name: 'Learn the game', text: 'The table, the points and the manners.' },
    { id: 'draw', name: 'The draw', text: 'Know the next card before the dealer moves.' },
    { id: 'money', name: 'The money', text: 'Payouts, costs, score boards and your bank.' },
    { id: 'live', name: 'The live table', text: 'Follow a real game from start to finish.' },
  ];
  const edgeBars = () => { const c = BC.TABLES[0], ez = BC.table('ez'), h = BC.table('half'), l = [[c, 'B'], [c, 'P'], [ez, 'D7'], [ez, 'P8'], [c, 'PP'], [c, 'T'], [h, 'S6']]; return hbars(l.map(([r, k]) => [BC.BETS[k].name + (k === 'PP' ? ' or Banker pair' : ''), BC.edge(r, k) / 0.3, p1(BC.edge(r, k))]), 'House edge of each bet, 8 decks. Dragon 7 and Panda 8 are EZ Baccarat side bets.'); };
  const versions = () => table(['Table', 'Player', 'Banker'], BC.TABLES.map(t => [t.name, p2(BC.edge(t, 'P')), p2(BC.edge(t, 'B'))]));
  const bustTable = () => `<table class="plain"><thead><tr><th>Session bank</th><th>1 shoe</th><th>2 shoes</th><th>3 shoes</th></tr></thead><tbody>${[10, 20, 30, 40].map(u => `<tr><td>${u} units</td>${BC.risk(u, [80, 160, 240]).map(x => `<td>${x < 0.001 ? 'Below 0.1' : (x * 100).toFixed(x < 0.1 ? 1 : 0)}%</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">Chance that you lose the full session bank with the same bet on Banker each hand.</p>`;
  const LOG = 'BBPBBBBTPPBPPPTBBPBPPBBBBBP';
  const L = [
    { id: 'bctable', track: 'learn', name: 'Read the table', goal: 'Know the layout and the order of a hand.', art: kc('9h Ks'), test: { n: 14, pass: 12 }, pool: () => bank('bctable', BANK.table), lesson: () => [
      { h: 'You bet on a hand', p: 'The dealer deals two hands, Player and Banker. These words are only names. You are not the Player, and the casino is not the Banker. Put your chips on the hand that you think will win, or on Tie.', v: spots(BC.TABLES[0]) },
      { h: 'Closest to 9 wins', p: 'Each hand has two or three cards. The hand with the total closest to 9 wins. If the totals are the same, it is a tie: bets on Player and Banker come back, and the Tie bet wins.', v: hands(kc('4c 3d'), kc('Ks 6h'), { tp: '7, wins', tb: 6 }) },
      { h: 'One hand, from start to end', p: 'Your only decision is the bet. After that, nobody makes a choice, not even the dealer.', v: table(['Step', 'What happens'], [['Bets', 'You place your chips. The dealer says "No more bets".'], ['Four cards', 'Player, Banker, Player, Banker.'], ['Third cards', 'Fixed rules decide if a hand gets one more card.'], ['Result', 'The dealer calls the winner and pays the bets.']]) },
      { h: 'Mini, midi and big tables', p: 'The rules and the odds are the same at each table. Beginners start at a mini table.', v: table(['Table', 'Who turns the cards', 'Speed', 'Bets'], [['Mini', 'The dealer', 'Fast', 'Lowest'], ['Midi', 'Often the players with the largest bets', 'Medium', 'Medium'], ['Big', 'The players. They also deal in turn', 'Slow', 'Highest']]) },
      { h: 'Read the sign first', p: 'Casinos charge for the Banker bet in different ways. Look for these three versions.', v: table(['Sign', 'What it means'], [['5% commission', 'A Banker win pays 1 to 1, and the casino keeps 5% of the win.'], ['EZ Baccarat', 'No commission. A Banker win with a three-card 7 is a push.'], ['Banker 6 pays half', 'No commission. A Banker win with a total of 6 pays 1 to 2.']]) },
    ] },
    { id: 'bcpoints', track: 'learn', name: 'Count the points', goal: 'Say the total of any hand in two seconds.', art: kc('7s 8d'), test: { n: 30, pass: 27, sec: 6 }, pool: pointPool, lesson: () => [
      { h: 'Card values', p: 'An ace is 1. Tens and picture cards are 0. All other cards count as their number. Suits do not matter.', v: `<div class="tags words"><div><span>1 point</span>${U.cards(kc('Ah'))}</div><div><span>The number on the card</span>${U.cards(kc('2s 3d 4c 5h 6s 7d 8c 9h'))}</div><div><span>0 points</span>${U.cards(kc('10s Jd Qc Kh'))}</div></div>` },
      { h: 'Use only the last digit', p: 'Add the cards. When the sum is 10 or more, drop the ten. 7 and 8 make 15, so the total is 5. A hand can never go over 9, so nobody busts.', v: table(['Cards', 'Sum', 'Total'], [[mcs('7s 8d'), '15', '<b>5</b>'], [mcs('Kh 6c'), '6', '<b>6</b>'], [mcs('9s 9d 4h'), '22', '<b>2</b>'], [mcs('5c 5h'), '10', '<b>0</b>']]) },
      { h: 'Three shortcuts', p: 'With these, you do not add anything.', v: table(['Shortcut', 'Example', 'Total'], [['Skip tens and pictures', mcs('Qs 7h'), '<b>7</b>'], ['Two cards that make ten cancel', mcs('6d 4s 8h'), '<b>8</b>'], ['A 9 takes one away from the other card', mcs('9c 6h'), '<b>5</b>']]) },
    ] },
    { id: 'bcmanners', track: 'learn', name: 'Table manners', goal: 'Sit down, buy in and fit in.', art: kc('Qd Qs'), test: { n: 14, pass: 12 }, pool: () => bank('bcmanners', BANK.manners), lesson: () => [
      { h: 'Sit down and buy in', p: 'Read the sign for the minimum bet. Wait until the hand ends. Then put your cash on the table in front of you, not on a bet spot. The dealer does not take money from your hand.', v: U.spotPic('buy') },
      { h: 'Who touches the cards', p: 'At a mini table, keep your hands away from the cards. At the other tables the players do some of the work.', v: table(['Table', 'What you do'], [['Mini', 'Nothing. The dealer deals and turns all cards.'], ['Midi', 'If the dealer gives you the cards, turn them and give them back face up.'], ['Big', 'The shoe goes around. Deal when the dealer tells you, or pass the shoe. It goes on when the Banker hand loses.']]) },
      { h: 'Pay the commission', p: 'At a commission table the dealer records what you owe for each Banker win. You pay at the end of the shoe, or before you leave. Keep a few small chips for this.', v: table(['Banker win', 'You owe 5%', 'You keep'], [20, 25, 50, 100].map(x => [U.money(x), U.money(x / 20), U.money(x * 0.95)])) },
      { h: 'Good company', p: 'Many baccarat players take the game very seriously. Some write down each result. Some wait for a pattern. It does not change the odds, but respect it.', v: U.checks([[true, 'Be quiet when somebody turns the cards slowly'], [true, 'Tip with a chip, and say that it is for the dealer'], [false, 'Tell other people which side to bet'], [false, 'Touch a bet after "No more bets"']]) },
    ] },
    { id: 'bcplayer', track: 'draw', name: 'When the Player draws', goal: 'Know in one second if the Player hand gets a card.', art: kc('2d 3c'), test: { n: 20, pass: 19, sec: 6 }, pool: playerPool, lesson: () => [
      { h: 'First, look for a natural', p: 'If either hand has 8 or 9 with two cards, the hand is over. Nobody draws, not even a hand with a total of 0.', v: hands(kc('5h Ad'), kc('Ks 9c'), { tp: 6, tb: '9, natural' }) },
      { h: 'The Player rule', p: 'With no natural, the Player hand draws on 0 to 5 and stands on 6 and 7. The Player hand always goes first.', v: pRule() },
      { h: 'Examples', p: 'Read both hands before you answer.', v: table(['Player', 'Banker', 'Player hand'], [[mcs('2h 3c'), mcs('Kd 7s'), 'Draws with 5'], [mcs('Qs 6d'), mcs('4c 4h') , 'The Banker has a natural 8. Nobody draws'], [mcs('9h 7c'), mcs('As 2d'), 'Stands with 6']]) },
    ] },
    { id: 'bcbanker', track: 'draw', name: 'When the Banker draws', goal: 'Learn the one difficult chart in baccarat.', art: kc('Jc 4h'), test: { n: 30, pass: 27, sec: 8 }, pool: bankerPool, lesson: () => [
      { h: 'If the Player stands', p: 'Then the Banker uses the Player rule: draw with 0 to 5, stand with 6 and 7.', v: hands(kc('Kd 6s'), kc('2h 3s'), { tp: '6, stands', tb: '5, draws' }) },
      { h: 'If the Player draws', p: 'Now the Banker looks at its own total and at the Player\'s third card. Only totals 3 to 6 need this chart.', v: chart() + KEY },
      { h: 'A way to remember it', p: 'With 3, only an 8 stops the Banker. After that, the range starts two cards higher for each step, and it always ends at 7.', v: table(['Banker total', 'Draws when the third card is'], [['0, 1, 2', 'Any card'], ['3', 'Any card except 8'], ['4', '2 to 7'], ['5', '4 to 7'], ['6', '6 or 7'], ['7', 'Never']]) },
      { h: 'Why Banker wins more often', p: 'The Banker hand goes last, and its rule uses the Player\'s third card. This is a small advantage. The commission is the price for it.', v: hbars([['Banker', BC.odds(8).B, p1(BC.odds(8).B)], ['Player', BC.odds(8).P, p1(BC.odds(8).P)], ['Tie', BC.odds(8).T, p1(BC.odds(8).T)]].map(([n, w, t]) => [n, w / 0.5, t]), 'How often each result comes, 8 decks.') },
    ] },
    { id: 'bchand', track: 'draw', name: 'Call the full hand', goal: 'Follow a hand from the first card to the winner.', art: kc('3s 9d'), test: { n: 24, pass: 22, sec: 10 }, pool: handPool, lesson: () => [
      { h: 'Three questions, always in this order', p: 'Ask the first question for both hands. Then go to the Player hand, and then to the Banker hand.', v: `<ol class="flow nums">${['Does either hand have 8 or 9? Then the hand is over.', 'Does the Player hand have 0 to 5? Then it draws one card.', 'Did the Player draw? Use the Banker chart. If not, the Banker draws with 0 to 5.'].map((t, i) => `<li><b>${i + 1}</b>${t}</li>`).join('')}</ol>` },
      { h: 'One hand, step by step', p: 'The Player hand starts with 5 and the Banker hand with 6.', v: table(['Step', 'Cards', 'Reason'], [['Player draws', mcs('2c 3h 4d'), '5 always draws. The new total is 9.'], ['Banker stands', mcs('Kc 6s'), 'With 6, the Banker draws only on a 6 or a 7. The third card was a 4.'], ['Player wins', '9 to 6', '9 is closer to 9.']]) },
      { h: 'How long is a hand?', p: 'More than a third of the hands end with the first four cards.', v: hbars([4, 5, 6].map(n => [`${n} cards`, BC.odds(8).cards[n] / 0.4, p1(BC.odds(8).cards[n])]), 'Cards in both hands together.') },
    ] },
    { id: 'bcpay', track: 'money', name: 'Payouts and commission', goal: 'Know what you win before the dealer pays.', art: kc('As 7h'), test: { n: 16, pass: 14, sec: 20 }, pool: payPool, lesson: () => [
      { h: 'What each bet pays', p: 'Player and Banker pay even money. The other bets pay more, because they win much less often.', v: table(['Bet', 'Pays', 'Wins'], [['Player', '1 to 1', p1(BC.odds(8).P)], ['Banker', '1 to 1, less 5%', p1(BC.odds(8).B)], ['Tie', '8 to 1', p1(BC.odds(8).T)], ['Player pair or Banker pair', '11 to 1', p1(BC.odds(8).pair)]]) },
      { h: 'The 5% shortcut', p: 'Take 10% and divide it by two. For $60, 10% is $6, and half of that is $3. You win $57.', v: table(['Bet on Banker', '10%', 'Commission', 'You win'], [40, 60, 75, 200].map(x => [U.money(x), U.money(x / 10), U.money(x / 20), `<b>${U.money(x * 0.95)}</b>`])) },
      { h: 'Tables without commission', p: 'The casino always finds a way to charge for the Banker bet.', v: table(['Table', 'Special rule', 'Side bets'], [['EZ Baccarat', 'Banker wins with a three-card 7: push', 'Dragon 7 pays 40 to 1. Panda 8 pays 25 to 1'], ['Banker 6 pays half', 'Banker wins with a 6: pays 1 to 2', 'Super 6 pays 12 to 1']]) },
    ] },
    { id: 'bcedge', track: 'money', name: 'Good bets and bad bets', goal: 'Use the two bets that cost the least.', art: kc('8c 8d'), test: { n: 14, pass: 12 }, pool: edgePool, lesson: () => [
      { h: 'Two good bets', p: 'Player and Banker are two of the cheapest bets in the casino. All others cost 7 to 30 times as much.', v: edgeBars() },
      { h: 'What it costs in one hour', p: `Average loss = bet \u00d7 hands \u00d7 house edge. A mini table deals about ${HR} hands an hour. A small bet on Tie costs more than a large bet on Banker.`, v: table(['Bet on each hand', 'House edge', 'Average loss in one hour'], [['$25 on Banker', p2(BC.edge(BC.TABLES[0], 'B')), '$' + hourly(25, BC.edge(BC.TABLES[0], 'B')).toFixed(2)], ['$5 on Tie', p2(BC.edge(BC.TABLES[0], 'T')), '$' + hourly(5, BC.edge(BC.TABLES[0], 'T')).toFixed(2)]]) },
      { h: 'The table changes the best bet', p: 'At most tables, Banker is a little cheaper. When a Banker 6 pays half, bet on Player.', v: versions() },
      { h: 'Can you count cards?', p: 'Not in a useful way. Wizard of Odds studied it: good situations are very rare, and the gain is tiny. Do not spend your time on it. Choose the right bet and keep the bet small.', v: U.facts([[p2(BC.edge(BC.TABLES[0], 'B')), 'Banker, with commission'], [p2(BC.edge(BC.TABLES[0], 'P')), 'Player'], [p2(BC.edge(BC.TABLES[0], 'T')), 'Tie']]) },
    ] },
    { id: 'bcroads', track: 'money', name: 'Score boards and systems', goal: 'Read the board, and know what it cannot tell you.', art: kc('6h 6c'), test: { n: 16, pass: 14 }, pool: roadPool, lesson: () => [
      { h: 'The bead plate', p: 'The simplest board shows each hand in order. Fill a column from top to bottom, then start the next one. Red is Banker, blue is Player, green is Tie.', v: bead(LOG) },
      { h: 'The big road', p: 'This board shows streaks. The same winner stays in the same column. A new column starts when the winner changes. A tie is a green line on the last mark. After six marks, a long streak turns to the right.', v: road(LOG, 18, true) },
      { h: 'What the board cannot tell you', p: 'We dealt 200 million hands in a simulation. After a streak of any length, Banker wins the next hand just as often. The cards have no memory.', v: hbars([['After any hand', 50.7], ['After 3 Banker wins', 50.7], ['After 6 Banker wins', 50.7], ['After 6 Player wins', 50.7]].map(([n, x]) => [n, x / 100, x.toFixed(1) + '%']), 'How often Banker wins the next hand, without ties.') },
      { h: 'Why systems fail', p: 'Many people double the bet after each loss. In two shoes, a run of seven losses on Banker comes in about 4 of 10 sessions. After seven losses, a $25 player must bet $3,200 to win back $25.', v: hbars([25, 50, 100, 200, 400, 800, 1600, 3200].map((v, i) => [i ? `After ${i} ${i === 1 ? 'loss' : 'losses'}` : 'First bet', v / 3200, U.money(v)]), 'The bet doubles after each loss.') },
    ] },
    { id: 'bcbank', track: 'money', name: 'Bankroll control', goal: 'Bring enough, bet flat, leave on plan.', art: kc('5s 10h'), test: { n: 14, pass: 12 }, pool: bankPool, sim: true, lesson: () => [
      { h: 'Think in units', p: 'One unit is your bet on each hand. Keep it the same. Bring about 30 units for one or two shoes. One shoe has about 80 hands.', v: bustTable() },
      { h: 'See the swings', p: 'Each line is one session, hand by hand. Change the bet to Tie and see what happens.', v: '<div data-sim="baccarat"></div>' },
      { h: 'Your plan', p: '<ul><li>Decide your loss limit and your end time before you sit.</li><li>Stop when you reach one of them.</li><li>Use a slower table. Fewer hands cost less.</li><li>Do not raise a bet to win back a loss.</li></ul>If play stops being fun or you chase losses, call 1-800-GAMBLER. It is free and private in the US.', v: U.facts([['30 units', 'for a session'], ['1 unit', 'on each hand'], ['2 shoes', 'are a full session']]) },
    ] },
    { id: 'bcsession', track: 'live', name: 'First live session', goal: 'Call each card at a real table and bet by the plan.', art: kc('4d 5s'), live: 'bcsession', test: { n: 40, pass: 36 }, testText: 'A live table. 40 calls, 36 correct to pass. Coach off.', warm: 'Use free play with "Call the draw" on.', lesson: () => [
      { h: 'Put it together', p: 'You sit at a $15 table with a $450 session bank. That is 30 units. On each hand, you call what the Player hand does, what the Banker hand does, and who wins. The totals are hidden.', v: U.facts([['$450', 'session bank'], ['$15', 'one unit'], ['40', 'calls']]) },
      { h: 'How you pass', p: '<ul><li>36 of 40 calls correct.</li><li>Bet one unit on each hand, on Player or on Banker.</li><li>No Tie bets and no side bets.</li></ul>', v: U.facts([['36 of 40', 'correct calls'], ['1 unit', 'on each hand'], ['0', 'bad bets']]) },
    ] },
  ];

  BJ.SIMS.baccarat = {
    start: { on: 0, bet: 25, units: 30, len: 160 }, ctl: [['on', 'Bet on', [0, 1, 2], x => ['Banker', 'Player', 'Tie'][x]], ['bet', 'Bet', [15, 25, 50, 100], x => '$' + x], ['units', 'Session bank in units', [10, 20, 30, 40], String], ['len', 'Length', [80, 160, 240], x => U.count(x / 80, 'shoe')]],
    run: v => { const o = BC.odds(8), b = v.bet; return BJ.sessions(b * v.units, v.len, 200, b, () => { const x = BJ.random(), w = x < o.B ? 'B' : x < o.B + o.P ? 'P' : 'T'; return v.on === 2 ? (w === 'T' ? 8 * b : -b) : w === 'T' ? 0 : v.on === 0 ? (w === 'B' ? 0.95 * b : -b) : w === 'P' ? b : -b; }); },
  };

  // ---------- Pages ----------
  let heat = false;
  const opts = () => `<select id="bctable" data-c="table" aria-label="Table rules">${BC.TABLES.map(t => `<option value="${t.id}" ${rules().id === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}</select>`;
  const cost = r => `House edge: Player ${p2(BC.edge(r, 'P'))}, Banker ${p2(BC.edge(r, 'B'))}`;
  function play() {
    const p = set().prefs, r = rules(), P = BJ.store.s.prefs, f = U.field;
    return `${f('Table', opts(), `${cap(r.tag)}. ${cost(r)}.`)}
      ${f('Session length', U.seg('hands', p.hands, [[160, 'Two shoes'], [80, 'One shoe'], [25, 'Short'], [0, 'No limit']], 'Session length'), `${p.hands ? `About ${p.hands} hands, which is ${{ 160: 'a little more than two hours', 80: 'a little more than one hour', 25: '20 minutes' }[p.hands]} at a mini table.` : 'You stop when you want.'} It is faster here, and you can keep your seat and continue later.`)}
      ${f('Other players', U.seg('seats', p.seats, [[1, 'Quiet table'], [2, 'Busy table'], [0, 'Only you']], 'Other players'), ['You play alone with the dealer.', 'Usually two other players. They come and go at random.', 'Usually five other players, each with their own system.'][p.seats])}
      ${f('Minimum bet', U.seg('min', p.min, [10, 15, 25, 50, 100].map(x => [x, '$' + x]), 'Minimum bet'), `Your session bank is ${U.money(p.min * 30)}, which is 30 units.`)}
      ${f('Coach', U.seg('coach', P.coach, [['before', 'Stop me first'], ['after', 'Tell me after'], ['off', 'Off']], 'Coach'), { before: 'You see the price of a bad bet before the cards come out.', after: 'You see the price of a bad bet after the hand.', off: 'No help. You see your mistakes in the report at the end.' }[P.coach])}
      ${f('Call the draw', U.seg('call', p.call, [[true, 'On'], [false, 'Off']], 'Call the draw'), p.call ? 'You say if each hand draws or stands before the card comes. This is the best practice.' : 'The dealer deals each hand without a stop.')}`;
  }
  function charts() {
    const r = rules(), o = BC.odds(r.decks), all = ['B', 'P', 'T', ...BC.sides(r)];
    const wins = { P: o.P, B: o.B, T: o.T, PP: o.pair, BP: o.pair, P8: o.p8, D7: o.b7, S6: o.b6 };
    return `<h1>Baccarat charts</h1><div class="chartcols"><div><div class="chartbar">${opts()}<div class="seg" role="group" aria-label="Chart view"><button data-a="heat" data-v="" aria-pressed="${!heat}">Rules</button><button data-a="heat" data-v="1" aria-pressed="${heat}">My accuracy</button></div></div>
      <h2>When the Banker draws</h2><p class="note">${heat ? 'Each cell shows your percentage of correct answers.' : 'Use this chart only when no hand has a natural 8 or 9.'}</p>${chart({ heat })}${heat ? BJ.HEATKEY : KEY}
      <h2>When the Player draws</h2>${pRule()}</div>
      <section><h2>What each bet costs</h2><p class="note">${r.name}, ${r.decks} decks.</p><table class="plain"><thead><tr><th>Bet</th><th>Pays</th><th>Wins</th><th>House edge</th></tr></thead><tbody>${all.map(k => `<tr><td>${BC.BETS[k].name}</td><td>${pays(r, k)}</td><td>${p1(wins[k])}</td><td>${p2(BC.edge(r, k))}</td></tr>`).join('')}</tbody></table>
      <h2>Card values</h2>${table(['Card', 'Points'], [['Ace', '1'], ['2 to 9', 'The number on the card'], ['10, jack, queen, king', '0']])}<p class="note">Use only the last digit of the sum. 7 and 8 make 5.</p></section></div>`;
  }
  function settings() {
    const s = set(), r = rules();
    return `<h2>Your baccarat table</h2><p>Free play and the charts follow these rules. The drawing rules are the same at each table.</p>${U.radios('Your table', r.id, BC.TABLES.map(t => [t.id, t.name, t.tag, p2(BC.edge(t, 'B')), t.seen]))}<p class="note">The percentage is the house edge on Banker. On Player it is ${p2(BC.edge(r, 'P'))}.</p>
      <div class="cf"><span>Call the draw at the table</span>${U.seg('call', s.prefs.call, [[true, 'On'], [false, 'Off']], 'Call the draw')}</div><div class="cf"><span>Score board at the table</span>${U.seg('road', s.prefs.road, [[true, 'On'], [false, 'Off']], 'Score board')}</div>`;
  }
  function onAct(a, v) {
    if (a === 'heat') heat = !!v; else if (a === 'table') { set().rules = BC.table(v).id; BJ.store.save(); } else return false;
    return true;
  }
  function exam({ S: s }) {
    const l = s.level, acc = s.ok / s.dec, need = l.test.pass / l.test.n;
    const checks = [['Correct calls', `${s.ok} of ${s.dec}`, acc >= need - 1e-9], ['One unit on each hand', s.betBad ? U.count(s.betBad, 'other bet') : 'Yes', !s.betBad], ['No Tie or side bets', s.badBets ? U.count(s.badBets, 'bad bet') : 'Yes', !s.badBets]];
    const ok = checks.every(c => c[2]);
    return { level: l, checks, stars: ok ? BJ.stars(s.ok, s.dec, Math.ceil(need * s.dec)) : 0, unit: 'hand' };
  }
  BJ.addGame({
    id: 'baccarat', name: 'Baccarat', levels: L, tracks: TRACKS, rules, play, charts, settings, onAct, exam,
    ranks: [[0, 'New player'], [3, 'Seated player'], [6, 'Reads every hand'], [10, 'Disciplined player'], [11, 'Table ready']],
    lead: 'A full session at a baccarat table. Other players sit down, follow their systems and leave when they want.',
    hero: () => { const r = rules(); return U.arcs('bh', ['Closest to 9 wins', { comm: 'Banker pays 1 to 1, less 5% commission', ez: 'No commission. Banker three-card 7 is a push', half: 'No commission. Banker 6 pays 1 to 2' }[r.kind], 'Tie pays 8 to 1'], 'Table sign: closest to 9 wins, tie pays 8 to 1'); },
    prefs: () => set().prefs, stats: () => set().play, get free() { return set().free; }, set free(x) { set().free = x; },
    tableName: id => BC.table(id).name, variants: () => BC.TABLES.map(t => t.id), decided: 'decisions', reviewText: 'Review missed calls',
  });
})(typeof window !== 'undefined' ? window : globalThis);
