// The blackjack parts of the pages: free play setup, strategy chart, table settings and test results.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, ST = BJ.store, S = () => ST.s, cap = U.cap;
  let heat = false;
  BJ.SOURCES = '<p>The charts, house edges and index numbers come from calculations and simulations in this project. They were compared with <a href="https://wizardofodds.com/games/blackjack/">Wizard of Odds</a>.</p>';

  const tableOpts = () => BJ.TABLES.concat(S().custom ? [{ id: 'custom', name: 'My table' }] : []).map(t => `<option value="${t.id}" ${S().table === t.id ? 'selected' : ''}>${t.name}${t.id === 'custom' ? '' : ' (' + BJ.ruleTag(t) + ')'}</option>`).join('');

  function play() {
    const p = S().prefs, r = ST.rules(), bank = p.min * 40;
    return `${U.field('Table', `<select id="tablesel" data-c="table" aria-label="Table rules">${tableOpts()}</select>`, `${cap(BJ.ruleText(r))}. House edge ${(BJ.edge(r) * 100).toFixed(2)}%.`)}
      ${U.field('Session length', U.seg('hands', p.hands, [[160, 'Full, 2 hours'], [80, '1 hour'], [25, 'Short'], [0, 'No limit']], 'Session length'), `${p.hands ? `About ${p.hands} hands, which is ${p.hands === 25 ? '20 minutes' : p.hands === 80 ? 'one hour' : 'two hours'} at a real table.` : 'You stop when you want.'} It is faster here, and you can keep your seat and continue later.`)}
      ${U.field('Other players', U.seg('seats', p.seats, [[1, 'Quiet table'], [2, 'Busy table'], [0, 'Only you']], 'Other players'), ['You play alone with the dealer.', 'Usually two other players. They come and go at random.', 'Usually three to five other players. Good for counting practice.'][p.seats])}
      ${U.field('Minimum bet', U.seg('min', p.min, [10, 15, 25, 50, 100].map(x => [x, '$' + x]), 'Minimum bet'), `Your session bank is ${U.money(bank)}, which is 40 units.`)}
      ${U.field('Coach', U.seg('coach', p.coach, [['before', 'Stop me first'], ['after', 'Tell me after'], ['off', 'Off']], 'Coach'), { before: 'You see the better play before a mistake costs you.', after: 'You see the better play after your decision.', off: 'No help. You see your mistakes in the report at the end.' }[p.coach])}
      ${U.field('Count', U.seg('count', p.count, [[false, 'Hidden'], [true, 'Show it']], 'Card count'), p.count ? 'The running count and true count stay on the table. The coach uses index plays.' : 'The coach uses basic strategy.')}`;
  }

  function charts() {
    const r = ST.rules(), all = [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR];
    return `<h1>Strategy chart</h1><div class="chartcols"><div><div class="chartbar"><select id="charttable" data-c="table" aria-label="Table rules">${tableOpts()}</select><div class="seg" role="group" aria-label="Chart view"><button data-a="heat" data-v="" aria-pressed="${!heat}">Plays</button><button data-a="heat" data-v="1" aria-pressed="${heat}">My accuracy</button></div></div>
      <p class="note">${cap(BJ.ruleText(r))}. ${heat ? 'Each cell shows your percentage of correct answers.' : 'Select a cell to see the reason and the numbers.'}</p>${BJ.chartTable(r, all, { tap: true, heat })}
      ${heat ? BJ.HEATKEY : `<p class="note">Hard 18 or more: stand. Hard 7 or less: hit.${r.ls ? '' : ' This table has no surrender.'}</p>`}
      </div><section><h2>Index plays for card counters</h2><p class="note">Use the play at this true count or higher. Hi-Lo count, rounded down.</p><table class="plain"><thead><tr><th>Hand</th><th>True count</th><th>Play</th></tr></thead><tbody>${BJ.devsFor(r).map(d => `<tr><td>${d.act === 'I' ? 'Insurance' : `${BJ.rowShort(d.row)} against ${BJ.upShort(d.up)}`}</td><td>${U.signed(d.at)}</td><td>${d.act === 'I' ? 'Take it' : BJ.ACTIONS[d.act]}</td></tr>`).join('')}</tbody></table></section></div>`;
  }
  function cellSheet(v) {
    const [row, u] = v.split('|'), up = +u, r = ST.rules(), code = BJ.code(r, row, up), act = BJ.resolve(code, { D: 1, R: 1, P: 1 }), k = S().cards[BJ.cellKey(row, up, code)];
    U.sheet(`<h2>${cap(BJ.rowName(row))} against ${up === 1 ? 'an ace' : up === 8 ? 'an 8' : 'a ' + up}</h2><p class="big a-${code[0]}">${BJ.codeName(code)}</p><p>${BJ.why(r, row, up, code, act)}</p>${U.evBars(BJ.evs(r, row, up), act)}<p class="note">${k ? `You answered this hand ${U.count(k.n, 'time')}, ${k.ok} correct.` : 'You did not practice this hand yet.'}</p><div class="row"><button class="go" data-s="close">Close</button></div>`);
  }

  // Which rules the level uses.
  function note(l, r) {
    if (l.track !== 'basic' && l.id !== 'index' && !l.live) return '';
    if (l.id === 'rules') return '<p class="note">This level uses many tables. Each question shows its rules.</p>';
    const t = l.id === 'surrender' ? (!r.peek ? 'This level uses a six deck table with late surrender, because your table does not have it' : r.ls ? `This level uses your table: ${BJ.ruleText(r)}` : `This level uses your table, but with late surrender: ${BJ.ruleText(Object.assign({}, r, { ls: true }))}`) : `This level uses your table: ${BJ.ruleText(r)}`;
    return `<p class="note">${t}. You can change your table in <a href="#prefs">Settings</a>.</p>`;
  }

  function settings() {
    const s = S(), c = s.custom || BJ.TABLES[0], cu = s.table === 'custom';
    const sg = (k, os, l) => `<div class="cf"><span>${l}</span>${U.seg(k, c[k], os, l, 'custom')}</div>`;
    return `<h2>Your blackjack table</h2><p>Lessons, charts and tests follow these rules. The first tables are the most useful ones in Las Vegas.</p>
      <div class="tables" role="radiogroup" aria-label="Your table">${BJ.TABLES.map(t => `<button role="radio" aria-checked="${s.table === t.id}" data-a="table" data-v="${t.id}"><b>${t.name}</b><span>${BJ.ruleTag(t)}, pays ${BJ.payText(t)}</span><em>${(BJ.edge(t) * 100).toFixed(2)}%</em><small>${t.seen}</small></button>`).join('')}
        <button role="radio" aria-checked="${cu}" data-a="table" data-v="custom"><b>My table</b><span>${cu ? BJ.ruleTag(ST.rules()) + ', pays ' + BJ.payText(ST.rules()) : 'Set each rule yourself'}</span><em>${cu ? (BJ.edge(ST.rules()) * 100).toFixed(2) + '%' : ''}</em><small>Copy the rules from the sign at your casino.</small></button></div><p class="note">The percentage is the house edge with perfect basic strategy.</p><dl class="tagkey">${BJ.TAGS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      ${cu ? `<div class="custom">${sg('decks', [[1, '1'], [2, '2'], [6, '6'], [8, '8']], 'Decks')}${sg('h17', [[true, 'Hits'], [false, 'Stands']], 'Dealer on soft 17')}${sg('das', [[true, 'Yes'], [false, 'No']], 'Double after split')}${sg('ls', [[true, 'Yes'], [false, 'No']], 'Late surrender')}${sg('rsa', [[true, 'Yes'], [false, 'No']], 'Resplit aces')}${sg('pay', [[1.5, '3 to 2'], [1.2, '6 to 5']], 'Blackjack pays')}${sg('peek', [[true, 'Yes'], [false, 'No']], 'Dealer checks for blackjack')}</div>` : ''}
      <div class="cf"><span>Touch signals at the table</span>${U.seg('signals', s.prefs.signals, [[true, 'On'], [false, 'Off']], 'Touch signals')}</div><p class="note">With touch signals on, tap the felt to hit and swipe across it to stand.</p>`;
  }

  function onAct(a, v) {
    if (a === 'heat') heat = !!v;
    else if (a === 'cell') { cellSheet(v); return 'done'; }
    else if (a === 'table') { if (v === 'custom' && !S().custom) { const t = ST.rules(); S().custom = { decks: t.decks, h17: t.h17, das: t.das, ls: t.ls, rsa: t.rsa, peek: t.peek, pay: t.pay, pen: 0.75 }; } S().table = v; ST.save(); }
    else if (a === 'custom') { const [k, x] = v.split(':'), c = S().custom; c[k] = x === 'true' ? true : x === 'false' ? false : +x; if (!c.peek) { c.ls = false; if (c.decks === 1) c.decks = 2; } ST.save(); }
    else return false;
    return true;
  }

  // The checks of the two live tests.
  function exam({ mode, S: s }) {
    const l = BJ.level(mode), acc = s.ok / s.dec, need = l.test.pass / l.test.n;
    const checks = mode === 'session' ? [['Correct decisions', `${s.ok} of ${s.dec}`, acc >= need - 1e-9], ['One unit on every hand', s.betBad ? U.count(s.betBad, 'other bet') : 'Yes', !s.betBad]]
      : [['Correct decisions', `${s.ok} of ${s.dec}`, acc >= need - 1e-9], ['Bets that match the ramp', `${s.betOk} of ${s.bets}`, s.betOk / s.bets >= 0.8], ['Count checks within 1', `${s.checkOk} of ${s.checks}`, s.checkOk / s.checks >= 0.8]];
    const ok = checks.every(c => c[2]);
    return { level: l, checks, stars: ok ? (acc === 1 ? 3 : acc >= 0.98 ? 2 : 1) : 0, unit: 'hand' };
  }

  const cellName = k => { const [, row, up] = k.split('|'); return `${BJ.rowShort(row)} against ${BJ.upShort(+up)}`; };
  Object.assign(BJ.game('blackjack'), {
    live: BJ.live, play, charts, note, settings, onAct, exam,
    lead: 'A full session at a live table. Other players sit down, play in their own style and leave when they want.',
    ranks: [[0, 'New player'], [3, 'Seated player'], [8, 'Basic strategist'], [13, 'Disciplined player'], [16, 'Card counter'], [19, 'Table ready']],
    hero: () => U.felt(ST.rules(), 'he'),
    prefs: () => S().prefs, stats: () => S().play,
    get free() { return S().free; }, set free(x) { S().free = x; },
    tableName: id => (BJ.table(id) || { name: 'My table' }).name,
    // Facts for the review and progress pages.
    fact: k => k[0] === 'c', known: 'chart cells learned', weakTitle: 'Your weakest hands',
    factName: cellName, factAnswer: k => BJ.codeName(k.split('|')[3]),
    wrongName: q => { const [t, a, b, c] = q.key.split('|'); return t === 'c' ? `${cap(BJ.rowName(a))} against ${BJ.upName(+b)}` : t === 'x' && a !== 'ins' ? `${BJ.rowShort(b)} against ${BJ.upShort(+c)}` : ''; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
