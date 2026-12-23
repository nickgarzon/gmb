// Pages, navigation and input.
{
  const BJ = window.BJ, U = BJ.ui, { $, icon } = U, ST = BJ.store, S = () => ST.s;
  const app = $('#app'), nav = $('#nav');
  let view = 'levels', levelId = null, live = null, step = 0, heat = false, playing = false;

  const stars = id => S().levels[id] ? S().levels[id].stars : 0;
  const isOpen = l => l.n === 1 || stars(BJ.LEVELS[l.n - 2].id) > 0 || stars(l.id) > 0;
  const current = () => BJ.LEVELS.find(l => !stars(l.id));
  const passed = () => BJ.LEVELS.filter(l => stars(l.id)).length;
  const RANKS = [[0, 'New player'], [3, 'Seated player'], [8, 'Basic strategist'], [13, 'Disciplined player'], [16, 'Card counter'], [19, 'Table ready']];
  const rank = () => RANKS.filter(r => passed() >= r[0]).pop()[1];
  const TRACK_END = { sit: 'Take a seat', basic: 'Basic strategy', money: 'Bankroll', count: 'Card counting' };

  // ---------- Navigation ----------
  const TABS = [['levels', 'Levels', 'levels'], ['play', 'Free play', 'table'], ['charts', 'Charts', 'charts'], ['progress', 'Progress', 'progress'], ['prefs', 'Settings', 'gear']];
  function drawNav() { nav.innerHTML = TABS.map(([v, t, i]) => `<a href="#${v}" ${view === v || (v === 'levels' && view === 'level') ? 'aria-current="page"' : ''}>${icon(i)}<span>${t}</span></a>`).join(''); }
  function full(on) { playing = on; document.body.classList.toggle('playing', on); }
  function route() {
    if (playing) { if (live) live.stop(); BJ.run.stop(); live = null; full(false); U.closeSheet(); }
    const h = location.hash.slice(1);
    const m = /^level-([a-z]+)$/.exec(h);
    if (m && BJ.level(m[1])) { view = 'level'; levelId = m[1]; } else view = TABS.some(t => t[0] === h) ? h : 'levels';
    render(); scrollTo(0, 0);
  }
  const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
  const VIEWS = { levels, level, play, charts, progress, prefs };
  function render() { drawNav(); app.innerHTML = `<div class="page ${view}">${VIEWS[view]()}</div>`; const s = $('[data-sim]'); if (s) BJ.simBox(s); }

  // ---------- Levels ----------
  const chipsFor = n => `<span class="stars" role="img" aria-label="${n} of 3 chips">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  function levels() {
    const c = current(), r = ST.rules(), t = ST.today(), goal = S().prefs.goal, due = ST.due().length, streak = ST.streak(), l = c || BJ.LEVELS[BJ.LEVELS.length - 1], part = Math.min(1, t.n / goal);
    const st = S().levels[l.id];
    return `<section class="hero"><div class="table">${U.felt(r, 'he')}<div class="heroin">${U.cards(l.art, { deal: true })}
        <h1>${c ? l.name : 'You are table ready'}</h1><p>${c ? l.goal : 'You passed all 19 levels. Keep your skills with the daily review and free play.'}</p>
        <div class="row">${c ? `<a class="go" href="#level-${l.id}">${st && (st.learn || st.recent.length) ? 'Continue' : 'Start'} level ${l.n}</a>` : ''}<a class="${c ? 'txt' : 'go'}" href="#play">${S().free ? 'Return to your seat' : 'Free play'}</a></div></div></div></section>
      <section class="today"><div class="ring" style="--p:${part * 100}" role="img" aria-label="${t.n} of ${goal} answers today"><b>${t.n}</b></div><div><h2>${t.n >= goal ? 'Daily goal complete' : `${goal - t.n} more to your daily goal`}</h2><p>${streak ? `${U.count(streak, 'day')} in a row.${due ? '' : ' Nothing is due for review.'}` : 'Short daily practice works better than one long session.'}</p></div>
        ${due ? `<button class="go" data-a="review">Review ${Math.min(20, due)} due</button>` : ''}</section>
      ${BJ.TRACKS.map(k => { const ls = BJ.LEVELS.filter(x => x.track === k.id), done = ls.filter(x => stars(x.id)).length; return `<section class="track"><header><h2>${k.name}</h2><p>${k.text}</p><span>${done} of ${ls.length}</span></header><ol>${ls.map(x => { const o = isOpen(x), cur = c && x.id === c.id; return `<li class="${stars(x.id) ? 'done' : cur ? 'cur' : o ? '' : 'locked'}"><a href="#level-${x.id}"><span class="spot">${stars(x.id) ? chipsFor(stars(x.id)) : o ? x.n : icon('lock')}</span><span class="nm"><b>${x.name}</b><small>${x.goal}</small></span></a></li>`; }).join('')}</ol></section>`; }).join('')}`;
  }
  function level() {
    const l = BJ.level(levelId), r = ST.rules(), o = isOpen(l), st = S().levels[l.id] || { recent: [], stars: 0, tries: 0, best: 0 }, ok = st.recent.reduce((a, b) => a + b, 0), prev = BJ.LEVELS[l.n - 2], t = l.test;
    const lesson = l.lesson(r), nx = BJ.LEVELS[l.n];
    const testText = l.live ? 'A live table. Coach off.' : `${t.n} questions${t.sec ? `, ${t.sec} seconds each` : ''}. ${t.pass} correct to pass.`;
    return `<a class="backl" href="#levels">${icon('back')}All levels</a>
      <header class="lvh"><div><p>Level ${l.n}, ${TRACK_END[l.track]}</p><h1>${l.name}</h1><p class="lead">${l.goal}</p>${stars(l.id) ? chipsFor(stars(l.id)) : ''}</div>${U.cards(l.art)}</header>
      ${o ? '' : `<p class="lockmsg">${icon('lock')}<span>This level is locked. ${isOpen(prev) ? `Pass <a href="#level-${prev.id}">level ${prev.n}, ${prev.name}</a>, first. If you know that level already, take its test now.` : `You are now at <a href="#level-${current().id}">level ${current().n}, ${current().name}</a>. If you know the levels before this one, take their tests to get here faster.`} You can read the lesson at any time.</span></p>`}
      <ol class="steps"><li><div><h2>Learn</h2><p>${lesson.length} short steps.</p></div><button class="${st.learn || !o ? 'txt' : 'go'}" data-a="learn">${st.learn ? 'Read again' : 'Start lesson'}</button></li>
        ${l.live ? `<li><div><h2>Warm up</h2><p>Use free play with the coach on.</p></div><a class="txt" href="#play">Open free play</a></li>` : `<li><div><h2>Practice</h2><p>${st.recent.length ? `${ok} of your last ${st.recent.length} correct.` : 'Answers with reasons. Weak spots come back more often.'}</p></div><button class="${st.learn && !st.stars && !(st.recent.length === 20 && ok >= 18) ? 'go' : 'txt'}" data-a="practice" ${o ? '' : 'disabled'}>Practice</button></li>`}
        ${l.countdown ? `<li><div><h2>Deck countdown</h2><p>${S().best.deck ? `Best time: ${S().best.deck.toFixed(1)} seconds. Target: 30.` : 'Count one deck against the clock.'}</p></div><button class="txt" data-a="deck" ${o ? '' : 'disabled'}>Start</button></li>` : ''}
        <li><div><h2>Test</h2><p>${testText}${st.tries ? ` Best score: ${Math.round(st.best * 100)}%.` : ''}</p></div><button class="${st.recent.length === 20 && ok >= 18 && !st.stars || l.live && st.learn && !st.stars ? 'go' : 'txt'}" data-a="test" ${o ? '' : 'disabled'}>${st.stars ? 'Take it again' : st.learn || st.recent.length ? 'Take the test' : 'Test out now'}</button></li></ol>
      ${stars(l.id) && nx ? `<p class="nextl"><a class="go" href="#level-${nx.id}">Go to level ${nx.n}, ${nx.name}</a></p>` : ''}
      ${note(l, r)}`;
  }
  // Which rules the level uses.
  function note(l, r) {
    if (l.track !== 'basic' && l.id !== 'index' && !l.live) return '';
    if (l.id === 'rules') return '<p class="note">This level uses many tables. Each question shows its rules.</p>';
    const t = l.id === 'surrender' ? (!r.peek ? 'This level uses a six deck table with late surrender, because your table does not have it' : r.ls ? `This level uses your table: ${BJ.ruleText(r)}` : `This level uses your table, but with late surrender: ${BJ.ruleText(Object.assign({}, r, { ls: true }))}`) : `This level uses your table: ${BJ.ruleText(r)}`;
    return `<p class="note">${t}. You can change your table in <a href="#prefs">Settings</a>.</p>`;
  }
  function lessonView() {
    const l = BJ.level(levelId), ls = l.lesson(ST.rules()), s = ls[step], last = step === ls.length - 1;
    app.innerHTML = `<section class="run lesson"><header class="tbar"><button class="icb" data-a="lclose" aria-label="Close the lesson">${icon('close')}</button><div class="tprog"><span>${l.name}: step ${step + 1} of ${ls.length}</span><i><b style="width:${(step + 1) / ls.length * 100}%"></b></i></div><span class="run-s"></span></header>
      <div class="stage text"><h1 tabindex="-1">${s.h}</h1>${s.p ? (/^</.test(s.p) ? s.p.replace(/(<\/[uo]l>)([^<]+)$/, '$1<p>$2</p>') : `<p>${s.p}</p>`) : ''}${s.v || ''}</div>
      <div class="dock"><div class="row"><button class="txt" data-a="lprev" ${step ? '' : 'disabled'}>Back</button><button class="go" data-a="${last ? 'lend' : 'lnext'}">${last ? (l.live ? 'Finish the lesson' : 'Practice now') : 'Next'}<kbd>Space</kbd></button></div></div></section>`;
    const b = $('[data-sim]'); if (b) BJ.simBox(b);
    scrollTo(0, 0); $('h1', app).focus({ preventScroll: true });
  }

  function startRun(kind, l, keys) {
    full(true);
    if (l && l.live && kind === 'test') { live = BJ.live.open(app, { mode: l.live, done: liveDone }); return; }
    BJ.run.start(app, { kind, level: l, title: keys ? 'Weakest hands' : kind === 'review' ? 'Daily review' : '', keys: keys || (kind === 'review' ? ST.due() : null), done: o => runDone(o, !!keys) });
    scrollTo(0, 0);
  }
  const passSave = (l, ok, n, st) => { const x = ST.level(l.id), first = !x.stars; x.tries++; x.best = Math.max(x.best, n ? ok / n : 0); if (st > x.stars) { ST.xp((first ? 100 : 0) + (st - x.stars) * 50); x.stars = st; x.at = Date.now(); } ST.save(); return first && st > 0; };
  function runDone(o, weak) {
    if (o.test) return startRun('test', o.level);
    if (o.quit || !o.n) { full(false); return render(); }
    const l = o.level, test = o.kind === 'test', st = test ? BJ.stars(o.ok, o.n, l.test.pass) : 0;
    const first = test ? passSave(l, o.ok, o.n, st) : false;
    ST.flush(); if (st) U.sound('win');
    const uniq = []; o.wrong.forEach(w => { if (!uniq.some(x => x.q.key === w.q.key)) uniq.push(w); });
    const nx = test && st && BJ.LEVELS[l.n];
    results(`<h1>${test ? (st ? `You passed ${l.name}` : 'Not yet') : weak ? 'Practice complete' : o.kind === 'review' ? 'Review complete' : 'Practice complete'}</h1>${st ? chipsFor(st) : ''}
      <div class="facts3"><div><b>${o.ok} of ${o.n}</b><span>correct</span></div><div><b>${o.avg.toFixed(1)} s</b><span>average answer time</span></div>${test ? `<div><b>${l.test.pass}</b><span>needed to pass</span></div>` : `<div><b>${ST.today().n}</b><span>answers today</span></div>`}</div>
      ${test && !st ? '<p>Practice the answers below, then try again. The hands that you missed now appear more often.</p>' : ''}${first && !nx ? '<p>That was the last level. You are table ready.</p>' : ''}
      ${uniq.length ? `<h2>What to fix</h2><ul class="fixes">${uniq.slice(0, 12).map(w => fix(w)).join('')}</ul>` : ''}`,
      nx ? [['a', '#level-' + nx.id, `Go to level ${nx.n}`], ...(st < 3 ? [['b', 'again', 'Try for more chips']] : [])] : test && st ? [['a', '#levels', 'All levels']] : test ? [['b', 'practice', 'Practice'], ['b', 'again', 'Take the test again']] : o.kind === 'review' ? [['a', weak ? '#progress' : '#levels', 'Done']] : [['b', 'practice', 'Practice more'], ['b', 'again', 'Take the test'], ['a', '#level-' + l.id, 'Level page']]);
  }
  function fix(w) {
    const q = w.q, [t, a, b] = q.key.split('|'), op = (q.opts || []).find(o => o.v === q.ans), ans = op ? op.t : q.gest ? '' : U.signed(+q.ans);
    const name = t === 'c' ? `${cap(BJ.rowName(a))} against ${BJ.upName(+b)}` : t === 'x' && a !== 'ins' ? `${BJ.rowShort(b)} against ${BJ.upShort(+q.key.split('|')[3])}` : q.ask;
    return `<li><b>${name}</b><span>${ans}</span><p>${q.why}</p></li>`;
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function results(html, btns) {
    app.innerHTML = `<section class="run result"><div class="stage text">${html}</div><div class="dock"><div class="row">${btns.map(([k, v, t], i) => k === 'a' ? `<a class="${i ? 'txt' : 'go'}" href="${v}" data-a="leave-r">${t}</a>` : `<button class="${i ? 'txt' : 'go'}" data-a="r-${v}">${t}</button>`).join('')}</div></div></section>`;
    scrollTo(0, 0); const h = $('h1', app); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  function liveDone({ mode, S: s, html }) {
    live = null;
    if (mode === 'free') { if (!html) { full(false); return render(); } return results(html, [['a', '#play', 'Done']].concat(ST.due().length ? [['b', 'review', 'Review missed hands']] : [])); }
    if (!s) { full(false); return render(); }
    const l = BJ.level(mode), acc = s.ok / s.dec, need = l.test.pass / l.test.n;
    const checks = mode === 'session' ? [['Correct decisions', `${s.ok} of ${s.dec}`, acc >= need - 1e-9], ['One unit on every hand', s.betBad ? U.count(s.betBad, 'other bet') : 'Yes', !s.betBad]]
      : [['Correct decisions', `${s.ok} of ${s.dec}`, acc >= need - 1e-9], ['Bets that match the ramp', `${s.betOk} of ${s.bets}`, s.betOk / s.bets >= 0.8], ['Count checks within 1', `${s.checkOk} of ${s.checks}`, s.checkOk / s.checks >= 0.8]];
    const ok = checks.every(c => c[2]), st = ok ? (acc === 1 ? 3 : acc >= 0.98 ? 2 : 1) : 0;
    passSave(l, s.ok, s.dec, st); ST.log({ k: 'test', id: l.id, n: s.dec, ok: s.ok, sec: Math.round(s.sec), net: s.net, pass: ok }); ST.flush(); if (ok) U.sound('win');
    const nx = ok && BJ.LEVELS[l.n];
    results(`<h1>${ok ? `You passed ${l.name}` : 'Not yet'}</h1>${st ? chipsFor(st) : ''}<ul class="checks">${checks.map(c => `<li class="${c[2] ? 'good' : 'bad'}">${icon(c[2] ? 'check' : 'close')}<span>${c[0]}</span><b>${c[1]}</b></li>`).join('')}</ul>
      <p>Your chips changed by ${U.gain(s.net)} in ${U.count(s.hands, 'hand')}. That number does not affect your score. Good decisions can lose in one session.</p>${ok && !nx ? '<p>That was the last level. You are table ready.</p>' : ''}
      ${s.wrong.length ? `<h2>What to fix</h2><ul class="fixes">${s.wrong.slice(0, 15).map(w => `<li><p>${w}</p></li>`).join('')}</ul>` : ''}`, nx ? [['a', '#level-' + nx.id, `Go to level ${nx.n}`]] : ok ? [['a', '#levels', 'All levels']] : [['b', 'again', 'Try again'], ['a', '#play', 'Free play']]);
  }

  // ---------- Free play ----------
  const seg = (k, val, os, lab) => `<div class="seg" role="group" aria-label="${lab}">${os.map(([v, t]) => `<button data-a="set" data-v="${k}:${v}" aria-pressed="${String(val) === String(v)}">${t}</button>`).join('')}</div>`;
  function play() {
    const p = S().prefs, r = ST.rules(), f = S().free, bank = p.min * 40;
    return `<h1>Free play</h1><p class="lead">A full session at a live table. Other players sit down, play in their own style and leave when they want.</p>
      ${f ? `<section class="resume"><div><h2>Your seat is still open</h2><p>${f.about ? `${f.hands} of about ${f.about} hands played` : `${U.count(f.hands, 'hand')} played`}. You have ${U.money(f.bank)}. ${f.dec ? `${U.pct(f.ok, f.dec)}% correct plays.` : ''}</p></div><button class="go" data-a="resume">Return to the table</button></section>` : ''}
      <section class="setup"><div class="field"><h2>Table</h2><select id="tablesel" data-c="table" aria-label="Table rules">${tableOpts()}</select><p>${cap(BJ.ruleText(r))}. House edge ${(BJ.edge(r) * 100).toFixed(2)}%.</p></div>
        <div class="field"><h2>Session length</h2>${seg('hands', p.hands, [[160, 'Full, 2 hours'], [80, '1 hour'], [25, 'Short'], [0, 'No limit']], 'Session length')}<p>${p.hands ? `About ${p.hands} hands, which is ${p.hands === 25 ? '20 minutes' : p.hands === 80 ? 'one hour' : 'two hours'} at a real table.` : 'You stop when you want.'} It is faster here, and you can keep your seat and continue later.</p></div>
        <div class="field"><h2>Other players</h2>${seg('seats', p.seats, [[1, 'Quiet table'], [2, 'Busy table'], [0, 'Only you']], 'Other players')}<p>${['You play alone with the dealer.', 'Usually two other players. They come and go at random.', 'Usually three to five other players. Good for counting practice.'][p.seats]}</p></div>
        <div class="field"><h2>Minimum bet</h2>${seg('min', p.min, [10, 15, 25, 50, 100].map(x => [x, '$' + x]), 'Minimum bet')}<p>Your session bank is ${U.money(bank)}, which is 40 units.</p></div>
        <div class="field"><h2>Coach</h2>${seg('coach', p.coach, [['before', 'Stop me first'], ['after', 'Tell me after'], ['off', 'Off']], 'Coach')}<p>${{ before: 'You see the better play before a mistake costs you.', after: 'You see the better play after your decision.', off: 'No help. You see your mistakes in the report at the end.' }[p.coach]}</p></div>
        <div class="field"><h2>Count</h2>${seg('count', p.count, [[false, 'Hidden'], [true, 'Show it']], 'Card count')}<p>${p.count ? 'The running count and true count stay on the table. The coach uses index plays.' : 'The coach uses basic strategy.'}</p></div></section>
      <div class="row start"><button class="${f ? 'txt' : 'go'}" data-a="sit">${f ? 'Start a new session' : 'Sit down'}</button></div>`;
  }
  const tableOpts = () => BJ.TABLES.concat(S().custom ? [{ id: 'custom', name: 'My table' }] : []).map(t => `<option value="${t.id}" ${S().table === t.id ? 'selected' : ''}>${t.name}${t.id === 'custom' ? '' : ' (' + BJ.ruleTag(t) + ')'}</option>`).join('');

  // ---------- Charts ----------
  function charts() {
    const r = ST.rules(), all = [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR];
    return `<h1>Strategy chart</h1><div class="chartcols"><div><div class="chartbar"><select id="charttable" data-c="table" aria-label="Table rules">${tableOpts()}</select><div class="seg" role="group" aria-label="Chart view"><button data-a="heat" data-v="" aria-pressed="${!heat}">Plays</button><button data-a="heat" data-v="1" aria-pressed="${heat}">My accuracy</button></div></div>
      <p class="note">${cap(BJ.ruleText(r))}. ${heat ? 'Each cell shows your percentage of correct answers.' : 'Select a cell to see the reason and the numbers.'}</p>${BJ.chartTable(r, all, { tap: true, heat })}
      ${heat ? '<p class="key"><span><i class="h1"></i>Below 60%</span><span><i class="h2"></i>60 to 79%</span><span><i class="h3"></i>80 to 94%</span><span><i class="h4"></i>95% or more</span></p>' : `<p class="note">Hard 18 or more: stand. Hard 7 or less: hit.${r.ls ? '' : ' This table has no surrender.'}</p>`}
      </div><section><h2>Index plays for card counters</h2><p class="note">Use the play at this true count or higher. Hi-Lo count, rounded down.</p><table class="plain"><thead><tr><th>Hand</th><th>True count</th><th>Play</th></tr></thead><tbody>${BJ.devsFor(r).map(d => `<tr><td>${d.act === 'I' ? 'Insurance' : `${BJ.rowShort(d.row)} against ${BJ.upShort(d.up)}`}</td><td>${U.signed(d.at)}</td><td>${d.act === 'I' ? 'Take it' : BJ.ACTIONS[d.act]}</td></tr>`).join('')}</tbody></table></section></div>`;
  }
  function cellSheet(v) {
    const [row, u] = v.split('|'), up = +u, r = ST.rules(), code = BJ.code(r, row, up), act = BJ.resolve(code, { D: 1, R: 1, P: 1 }), k = S().cards[BJ.cellKey(row, up, code)];
    U.sheet(`<h2>${cap(BJ.rowName(row))} against ${up === 1 ? 'an ace' : up === 8 ? 'an 8' : 'a ' + up}</h2><p class="big a-${code[0]}">${BJ.codeName(code)}</p><p>${BJ.why(r, row, up, code, act)}</p>${U.evBars(BJ.evs(r, row, up), act)}<p class="note">${k ? `You answered this hand ${U.count(k.n, 'time')}, ${k.ok} correct.` : 'You did not practice this hand yet.'}</p><div class="row"><button class="go" data-s="close">Close</button></div>`);
  }

  // ---------- Progress ----------
  const weakest = () => Object.entries(S().cards).filter(([k, c]) => k[0] === 'c' && c.n >= 2 && c.ok / c.n < 0.9).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).slice(0, 8);
  function progress() {
    const s = S(), days = Object.keys(s.days).sort(), tot = days.reduce((a, d) => ({ n: a.n + s.days[d].n, ok: a.ok + s.days[d].ok }), { n: 0, ok: 0 }), last = days.slice(-30);
    const weak = weakest(), day = d => new Date(+d.slice(0, 4), d.slice(5, 7) - 1, +d.slice(8)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const known = Object.entries(s.cards).filter(([k, c]) => k[0] === 'c' && c.b >= 3).length, log = s.log.slice(-25).reverse(), KIND = { practice: 'Practice', test: 'Test', review: 'Daily review', free: 'Free play', deck: 'Deck countdown' };
    const nm = e => e.k === 'free' ? (BJ.table(e.id) || { name: 'My table' }).name : e.k === 'review' ? '' : (BJ.level(e.id) || { name: '' }).name;
    if (!tot.n) return `<h1>Your progress</h1><p class="lead">No results yet. Answer your first questions and they appear here.</p><p class="nextl"><a class="go" href="#levels">Go to the levels</a></p>`;
    return `<h1>${rank()}</h1><p class="lead">${passed()} of ${BJ.LEVELS.length} levels passed. ${s.xp.toLocaleString('en-US')} points.</p>
      <div class="facts3 four"><div><b>${tot.n.toLocaleString('en-US')}</b><span>answers</span></div><div><b>${U.pct(tot.ok, tot.n)}%</b><span>correct</span></div><div><b>${ST.streak()}</b><span>${ST.streak() === 1 ? 'day' : 'days'} in a row</span></div><div><b>${known}</b><span>chart cells learned</span></div></div>
      <div class="cols">${last.length > 1 ? `<section><h2>Accuracy by day</h2>${BJ.lineChart(last.map(d => U.pct(s.days[d].ok, s.days[d].n)), { fmt: x => x + '%', min: 50, max: 100, ends: [day(last[0]), day(last[last.length - 1])] })}</section>` : ''}
      ${weak.length ? `<section class="weak"><h2>Your weakest hands</h2><ul class="misses">${weak.map(([k, c]) => { const [, row, up, code] = k.split('|'); return `<li><b>${BJ.rowShort(row)} against ${BJ.upShort(+up)}</b><span>${BJ.codeName(code)}</span><small>${c.ok} of ${c.n} correct</small></li>`; }).join('')}</ul><p><button class="go" data-a="weak">Practice these hands</button></p></section>` : ''}
      <section><h2>Free play</h2>${s.play.hands ? `<p>${U.count(s.play.hands, 'hand')}, ${U.pct(s.play.ok, s.play.dec)}% correct plays. The expected cost of your mistakes is ${U.money(Math.round(s.play.cost * 100) / 100)}.</p>${s.play.hist.length > 2 ? BJ.lineChart(s.play.hist, { base: s.play.hist[0], fmt: U.money, ends: ['Start', `After ${U.count(s.play.hist.length - 1, 'session')}`] }) : ''}` : '<p>No sessions yet.</p>'}</section>
      ${log.length ? `<section><h2>History</h2><table class="plain hist"><thead><tr><th>Date</th><th>Activity</th><th>Score</th></tr></thead><tbody>${log.map(e => `<tr><td>${new Date(e.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td><td>${KIND[e.k] || ''}<small>${nm(e)}</small></td><td>${e.k === 'deck' ? e.sec + ' s' : `${e.ok} of ${e.n}`}<small>${e.k === 'test' ? (e.pass ? 'Passed' : 'Not passed') : e.k === 'free' ? U.gain(e.net) : ''}</small></td></tr>`).join('')}</tbody></table></section>` : ''}</div>`;
  }

  // ---------- Settings ----------
  function prefs() {
    const s = S(), p = s.prefs, c = s.custom || BJ.TABLES[0], cu = s.table === 'custom';
    const sg = (k, os, l) => `<div class="cf"><span>${l}</span><div class="seg" role="group" aria-label="${l}">${os.map(([v, t]) => `<button data-a="custom" data-v="${k}:${v}" aria-pressed="${String(c[k]) === String(v)}">${t}</button>`).join('')}</div></div>`;
    return `<h1>Settings</h1><h2>Your table</h2><p>Lessons, charts and tests follow these rules. The first tables are the most useful ones in Las Vegas.</p>
      <div class="tables" role="radiogroup" aria-label="Your table">${BJ.TABLES.map(t => `<button role="radio" aria-checked="${s.table === t.id}" data-a="table" data-v="${t.id}"><b>${t.name}</b><span>${BJ.ruleTag(t)}, pays ${BJ.payText(t)}</span><em>${(BJ.edge(t) * 100).toFixed(2)}%</em><small>${t.seen}</small></button>`).join('')}
        <button role="radio" aria-checked="${cu}" data-a="table" data-v="custom"><b>My table</b><span>${cu ? BJ.ruleTag(ST.rules()) + ', pays ' + BJ.payText(ST.rules()) : 'Set each rule yourself'}</span><em>${cu ? (BJ.edge(ST.rules()) * 100).toFixed(2) + '%' : ''}</em><small>Copy the rules from the sign at your casino.</small></button></div><p class="note">The percentage is the house edge with perfect basic strategy.</p><dl class="tagkey">${BJ.TAGS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      ${cu ? `<div class="custom">${sg('decks', [[1, '1'], [2, '2'], [6, '6'], [8, '8']], 'Decks')}${sg('h17', [[true, 'Hits'], [false, 'Stands']], 'Dealer on soft 17')}${sg('das', [[true, 'Yes'], [false, 'No']], 'Double after split')}${sg('ls', [[true, 'Yes'], [false, 'No']], 'Late surrender')}${sg('rsa', [[true, 'Yes'], [false, 'No']], 'Resplit aces')}${sg('pay', [[1.5, '3 to 2'], [1.2, '6 to 5']], 'Blackjack pays')}${sg('peek', [[true, 'Yes'], [false, 'No']], 'Dealer checks for blackjack')}</div>` : ''}
      <h2>Practice</h2><div class="cf"><span>Daily goal</span>${seg('goal', p.goal, [15, 30, 60, 100].map(x => [x, x]), 'Daily goal')}</div><div class="cf"><span>Sound</span>${seg('sound', p.sound, [[true, 'On'], [false, 'Off']], 'Sound')}</div><div class="cf"><span>Table speed</span>${seg('speed', p.speed, [[0.5, 'Slow'], [1, 'Normal'], [1.6, 'Fast']], 'Table speed')}</div><div class="cf"><span>Touch signals at the table</span>${seg('signals', p.signals, [[true, 'On'], [false, 'Off']], 'Touch signals')}</div><p class="note">With touch signals on, tap the felt to hit and swipe across it to stand.</p>
      <h2>Offline use</h2><p id="offline">${offlineText()}</p>
      <h2>Backup</h2><p>Your progress stays on this device only. Use a backup to move it to another device.</p>${ST.broken ? '<p class="lockmsg">This browser does not let the trainer save your progress. Private browsing can cause this.</p>' : ''}<div class="row left">${framed ? '' : '<button class="txt" data-a="save">Save a backup file</button>'}<button class="txt" data-a="copy">Copy as text</button><button class="txt" data-a="load">Restore a backup</button></div>
      <h2>Sources</h2><p>The charts, house edges and index numbers come from calculations and simulations in this project. They were compared with <a href="https://wizardofodds.com/games/blackjack/">Wizard of Odds</a>. This is a trainer with play money. It is not connected to a casino.</p><p>If gambling stops being fun, call 1-800-GAMBLER (US, free, 24 hours).</p>
      <p><button class="txt danger" data-a="reset">Delete all progress</button></p>`;
  }
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const framed = self !== top; // Inside another page, downloads and offline storage are blocked.
  let offlineReady = false;
  function offlineText() {
    if (location.protocol === 'file:') return 'You opened the trainer from a file. It works without a connection. Keep the full folder together.';
    if (offlineReady) return `Ready. The trainer is saved on this device and works without a connection.${standalone() ? '' : ' On iPhone or iPad, open Share and select Add to Home Screen. On Windows, select the install icon in the address bar of Edge or Chrome.'}`;
    return 'The trainer is not saved for offline use in this window. Open it from its own web address, not inside another page, and wait a few seconds.';
  }

  // ---------- Backup ----------
  async function saveFile() {
    const name = `table-ready-${ST.dayKey()}.json`, blob = new Blob([ST.text()], { type: 'application/json' });
    try { const f = new File([blob], name, { type: 'application/json' }); if (/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function loadSheet() {
    U.sheet('<h2>Restore a backup</h2><p>This replaces the progress on this device.</p><p><input type="file" id="bfile" accept=".json,application/json,text/plain" aria-label="Backup file"></p><p>Or paste the text here:</p><textarea id="btext" rows="4" aria-label="Backup text"></textarea><div class="row"><button class="go" data-s="load">Restore</button><button class="txt" data-s="close">Cancel</button></div>', v => {
      if (v !== 'load') return; const f = $('#bfile').files[0], done = t => { if (ST.load(t)) { U.closeSheet(); U.toast('Backup restored.'); render(); } else U.toast('This is not a Table Ready backup. Your progress did not change.', 'bad'); };
      if (f) f.text().then(done); else done($('#btext').value); return false;
    });
  }

  // ---------- Input ----------
  const setPref = v => { const [k, x] = v.split(':'), p = S().prefs; p[k] = x === 'true' ? true : x === 'false' ? false : k === 'coach' ? x : +x; ST.save(); };
  function keepScroll(f) { const y = scrollY, a = document.activeElement, q = a && a.dataset && a.dataset.v !== undefined ? `[data-a="${a.dataset.a}"][data-v="${a.dataset.v}"]` : a && a.id ? '#' + a.id : null; f(); scrollTo(0, y); const n = q && $(q); if (n) n.focus({ preventScroll: true }); }
  function onAct(a, v) {
    const l = BJ.level(levelId);
    if (BJ.run.on && BJ.run.onAct(a, v)) return;
    if (BJ.live.on) return BJ.live.onAct(a, v);
    if (a === 'learn') { step = 0; full(true); lessonView(); }
    else if (a === 'lnext') { step++; lessonView(); } else if (a === 'lprev') { step--; lessonView(); } else if (a === 'lclose') { full(false); render(); }
    else if (a === 'lend') { ST.level(l.id).learn = true; ST.xp(5); if (l.live || !isOpen(l)) { full(false); render(); } else startRun('practice', l); }
    else if (a === 'practice' || a === 'r-practice') startRun('practice', l);
    else if (a === 'test' || a === 'r-again') startRun('test', l);
    else if (a === 'deck') startRun('deck', l);
    else if (a === 'review' || a === 'r-review') { if (ST.due().length) startRun('review'); else { U.toast('Nothing is due for review.'); go('levels'); } }
    else if (a === 'weak') startRun('review', null, weakest().map(([k]) => k));
    else if (a === 'set') { setPref(v); keepScroll(render); }
    else if (a === 'sit' || a === 'resume') { const res = a === 'resume' ? S().free : null; if (a === 'sit') S().free = null; full(true); live = BJ.live.open(app, { mode: 'free', resume: res, done: liveDone }); scrollTo(0, 0); }
    else if (a === 'heat') { heat = !!v; keepScroll(render); } else if (a === 'cell') cellSheet(v);
    else if (a === 'table') { if (v === 'custom' && !S().custom) { const t = ST.rules(); S().custom = { decks: t.decks, h17: t.h17, das: t.das, ls: t.ls, rsa: t.rsa, peek: t.peek, pay: t.pay, pen: 0.75 }; } S().table = v; ST.save(); keepScroll(render); }
    else if (a === 'custom') { const [k, x] = v.split(':'), c = S().custom; c[k] = x === 'true' ? true : x === 'false' ? false : +x; if (!c.peek) { c.ls = false; if (c.decks === 1) c.decks = 2; } ST.save(); keepScroll(render); }
    else if (a === 'save') saveFile();
    else if (a === 'copy') navigator.clipboard.writeText(ST.text()).then(() => U.toast('Copied. Paste it in Restore on the other device.'), () => U.sheet('<h2>Copy this text</h2><textarea id="ctext" rows="6" readonly aria-label="Backup text"></textarea><div class="row"><button class="go" data-s="close">Close</button></div>') || ($('#ctext').value = ST.text(), $('#ctext').select()));
    else if (a === 'load') loadSheet();
    else if (a === 'reset') U.sheet('<h2>Delete all progress?</h2><p>This removes your levels, review schedule and history from this device. Your settings stay. You cannot undo it. Save a backup first if you are not sure.</p><div class="row"><button class="go" data-s="close">Keep my progress</button><button class="txt danger" data-s="yes">Delete</button></div>', x => { if (x === 'yes') { ST.reset(); U.toast('Progress deleted.'); render(); } });
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.tagName === 'A') { if (b.dataset.a === 'leave-r') { full(false); if (location.hash === b.getAttribute('href')) { e.preventDefault(); route(); } } return; } onAct(b.dataset.a, b.dataset.v); });
  document.addEventListener('change', e => { if (e.target.dataset.c === 'table') { S().table = e.target.value; ST.save(); keepScroll(render); } });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const tag = e.target.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, sheet = $('#sheet').open;
    if (sheet) { if ($('.pad', $('#sheet')) && BJ.run.onKey(k)) e.preventDefault(); return; }
    if (!playing) return;
    // Space and Enter press the focused button when there is one.
    if ((k === ' ' || k === 'Enter') && (tag === 'BUTTON' || tag === 'A')) return;
    if (BJ.run.on ? BJ.run.onKey(k) : BJ.live.on ? BJ.live.onKey(k) : lessonKey(k)) e.preventDefault();
  });
  function lessonKey(k) { const done = $('.result .dock .go'); if (done && (k === ' ' || k === 'Enter')) { done.click(); return true; } const n = $('.lesson .dock .go'); if (!n) return false; if (k === ' ' || k === 'Enter' || k === 'ArrowRight') { n.click(); return true; } if (k === 'ArrowLeft' && step) { onAct('lprev'); return true; } if (k === 'Escape') { onAct('lclose'); return true; } return false; }

  // Touch signals: a tap means hit, a sideways swipe means stand.
  let sw = null;
  document.addEventListener('pointerdown', e => { const z = e.target.closest('[data-pad],[data-felt]'); sw = z && !e.target.closest('button,a') ? { x: e.clientX, y: e.clientY, t: Date.now(), z } : null; });
  document.addEventListener('pointerup', e => { if (!sw) return; const dx = Math.abs(e.clientX - sw.x), dy = Math.abs(e.clientY - sw.y), z = sw.z; sw = null; const s = dx > 50 && dx > dy * 1.3 ? 'S' : dx < 14 && dy < 14 ? 'H' : null; if (!s) return; if ('pad' in z.dataset) BJ.run.onSignal(s); else BJ.live.onSignal(s); });
  document.addEventListener('pointercancel', () => { sw = null; });

  // ---------- Start ----------
  addEventListener('hashchange', route);
  route();
  if (!framed && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { offlineReady = true; const o = $('#offline'); if (o) o.textContent = offlineText(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }).catch(() => {});
  }
}
