// Pages, navigation and input. The parts that differ for each game come from BJ.GAMES.
{
  const BJ = window.BJ, U = BJ.ui, { $, icon, cap } = U, ST = BJ.store, S = () => ST.s;
  const app = $('#app'), nav = $('#nav');
  let view = 'levels', levelId = null, live = null, step = 0, playing = false;

  const G = () => BJ.game(S().game) || BJ.GAMES[0];
  const stars = id => S().levels[id] ? S().levels[id].stars : 0;
  const isOpen = l => l.n === 1 || stars(l.id) > 0 || stars(BJ.game(l.game).levels[l.n - 2].id) > 0;
  const current = () => G().levels.find(l => !stars(l.id));
  const passed = () => G().levels.filter(l => stars(l.id)).length;
  const rank = () => G().ranks.filter(r => passed() >= r[0]).pop()[1];
  const nextOf = l => BJ.game(l.game).levels[l.n];
  const liveOn = () => { const x = BJ.GAMES.find(y => y.live && y.live.on); return x && x.live; };

  // ---------- Navigation ----------
  const TABS = [['levels', 'Levels', 'levels'], ['play', 'Free play', 'table'], ['charts', 'Charts', 'charts'], ['progress', 'Progress', 'progress'], ['prefs', 'Settings', 'gear']];
  function drawNav() { nav.innerHTML = TABS.map(([v, t, i]) => `<a href="#${v}" ${view === v || (v === 'levels' && view === 'level') ? 'aria-current="page"' : ''}>${icon(i)}<span>${t}</span></a>`).join(''); }
  // Each game has its own felt color. The colors are in the stylesheet, under data-game.
  function theme() { const d = document.documentElement; if (d.dataset.game === G().id) return; d.dataset.game = G().id; const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(d).getPropertyValue('--ground').trim(); }
  const games = () => `<div class="games" role="group" aria-label="Game">${BJ.GAMES.map(x => { const on = x.id === G().id, due = !on && ST.due(x.id).length; return `<button data-a="game" data-v="${x.id}" aria-pressed="${on}">${x.name}${due ? `<i role="img" aria-label="${due} due for review"></i>` : ''}</button>`; }).join('')}</div>`;
  function full(on) { playing = on; document.body.classList.toggle('playing', on); }
  function route() {
    if (playing) { if (live) live.stop(); BJ.run.stop(); live = null; full(false); U.closeSheet(); }
    const h = location.hash.slice(1);
    const m = /^level-([a-z]+)$/.exec(h), l = m && BJ.level(m[1]);
    if (l) { view = 'level'; levelId = l.id; if (S().game !== l.game) { S().game = l.game; ST.save(); } } else view = TABS.some(t => t[0] === h) ? h : 'levels';
    render(); scrollTo(0, 0);
  }
  const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
  const VIEWS = { levels, level, play, charts: () => G().charts(), progress, prefs };
  function render() { theme(); drawNav(); app.innerHTML = `<div class="page ${view} g-${G().id}">${view === 'level' ? '' : games()}${VIEWS[view]()}</div>`; const s = $('[data-sim]'); if (s) BJ.simBox(s); }

  // ---------- Levels ----------
  const chipsFor = n => `<span class="stars" role="img" aria-label="${n} of 3 chips">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  function levels() {
    const g = G(), L = g.levels, c = current(), t = ST.today(), goal = S().prefs.goal, due = ST.due(g.id).length, streak = ST.streak(), l = c || L[L.length - 1], part = Math.min(1, t.n / goal);
    const st = S().levels[l.id];
    return `<section class="hero"><div class="table">${g.hero()}<div class="heroin">${U.art(l, { deal: true })}
        <h1>${c ? l.name : 'You are table ready'}</h1><p>${c ? l.goal : `You passed all ${L.length} levels. Keep your skills with the daily review and free play.`}</p>
        <div class="row">${c ? `<a class="go" href="#level-${l.id}">${st && (st.learn || st.recent.length) ? 'Continue' : 'Start'} level ${l.n}</a>` : ''}<a class="${c ? 'txt' : 'go'}" href="#play">${g.free ? `Return to your ${g.seat || 'seat'}` : 'Free play'}</a></div></div></div></section>
      <section class="today"><div class="ring" style="--p:${part * 100}" role="img" aria-label="${t.n} of ${goal} answers today"><b>${t.n}</b></div><div><h2>${t.n >= goal ? 'Daily goal complete' : `${goal - t.n} more to your daily goal`}</h2><p>${streak ? `${U.count(streak, 'day')} in a row.${due ? '' : ' Nothing is due for review.'}` : 'Short daily practice works better than one long session.'}</p></div>
        ${due ? `<button class="go" data-a="review">Review ${Math.min(20, due)} due</button>` : ''}</section>
      ${g.tracks.map(k => { const ls = L.filter(x => x.track === k.id), done = ls.filter(x => stars(x.id)).length; return `<section class="track"><header><h2>${k.name}</h2><p>${k.text}</p><span>${done} of ${ls.length}</span></header><ol>${ls.map(x => { const o = isOpen(x), cur = c && x.id === c.id; return `<li class="${stars(x.id) ? 'done' : cur ? 'cur' : o ? '' : 'locked'}"><a href="#level-${x.id}"><span class="spot">${stars(x.id) ? chipsFor(stars(x.id)) : o ? x.n : icon('lock')}</span><span class="nm"><b>${x.name}</b><small>${x.goal}</small></span></a></li>`; }).join('')}</ol></section>`; }).join('')}`;
  }
  function level() {
    const l = BJ.level(levelId), g = BJ.game(l.game), r = g.rules(), o = isOpen(l), st = S().levels[l.id] || { recent: [], stars: 0, tries: 0, best: 0 }, ok = st.recent.reduce((a, b) => a + b, 0), prev = g.levels[l.n - 2], t = l.test;
    const lesson = l.lesson(r), nx = nextOf(l);
    const testText = l.live ? (l.testText || 'A live table. Coach off.') : `${t.n} questions${t.sec ? `, ${t.sec} seconds each` : ''}. ${t.pass} correct to pass.`;
    return `<a class="backl" href="#levels">${icon('back')}All ${g.name.toLowerCase()} levels</a>
      <header class="lvh"><div><p>Level ${l.n}, ${g.tracks.find(k => k.id === l.track).name}</p><h1>${l.name}</h1><p class="lead">${l.goal}</p>${stars(l.id) ? chipsFor(stars(l.id)) : ''}</div>${U.art(l)}</header>
      ${o ? '' : `<p class="lockmsg">${icon('lock')}<span>This level is locked. ${isOpen(prev) ? `Pass <a href="#level-${prev.id}">level ${prev.n}, ${prev.name}</a>, first. If you know that level already, take its test now.` : `You are now at <a href="#level-${current().id}">level ${current().n}, ${current().name}</a>. If you know the levels before this one, take their tests to get here faster.`} You can read the lesson at any time.</span></p>`}
      <ol class="steps"><li><div><h2>Learn</h2><p>${lesson.length} short steps.</p></div><button class="${st.learn || !o ? 'txt' : 'go'}" data-a="learn">${st.learn ? 'Read again' : 'Start lesson'}</button></li>
        ${l.live ? `<li><div><h2>Warm up</h2><p>${l.warm || 'Use free play with the coach on.'}</p></div><a class="txt" href="#play">Open free play</a></li>` : `<li><div><h2>Practice</h2><p>${st.recent.length ? `${ok} of your last ${st.recent.length} correct.` : 'Answers with reasons. Weak spots come back more often.'}</p></div><button class="${st.learn && !st.stars && !(st.recent.length === 20 && ok >= 18) ? 'go' : 'txt'}" data-a="practice" ${o ? '' : 'disabled'}>Practice</button></li>`}
        ${l.countdown ? `<li><div><h2>Deck countdown</h2><p>${S().best.deck ? `Best time: ${S().best.deck.toFixed(1)} seconds. Target: 30.` : 'Count one deck against the clock.'}</p></div><button class="txt" data-a="deck" ${o ? '' : 'disabled'}>Start</button></li>` : ''}
        <li><div><h2>Test</h2><p>${testText}${st.tries ? ` Best score: ${Math.round(st.best * 100)}%.` : ''}</p></div><button class="${st.recent.length === 20 && ok >= 18 && !st.stars || l.live && st.learn && !st.stars ? 'go' : 'txt'}" data-a="test" ${o ? '' : 'disabled'}>${st.stars ? 'Take it again' : st.learn || st.recent.length ? 'Take the test' : 'Test out now'}</button></li></ol>
      ${stars(l.id) && nx ? `<p class="nextl"><a class="go" href="#level-${nx.id}">Go to level ${nx.n}, ${nx.name}</a></p>` : ''}
      ${g.note ? g.note(l, r) : ''}`;
  }
  function lessonView() {
    const l = BJ.level(levelId), ls = l.lesson(BJ.game(l.game).rules()), s = ls[step], last = step === ls.length - 1;
    app.innerHTML = `<section class="run lesson"><header class="tbar"><button class="icb" data-a="lclose" aria-label="Close the lesson">${icon('close')}</button><div class="tprog"><span>${l.name}: step ${step + 1} of ${ls.length}</span><i><b style="width:${(step + 1) / ls.length * 100}%"></b></i></div><span class="run-s"></span></header>
      <div class="stage text"><h1 tabindex="-1">${s.h}</h1>${s.p ? (/^</.test(s.p) ? s.p.replace(/(<\/[uo]l>)([^<]+)$/, '$1<p>$2</p>') : `<p>${s.p}</p>`) : ''}${s.v || ''}</div>
      <div class="dock"><div class="row"><button class="txt" data-a="lprev" ${step ? '' : 'disabled'}>Back</button><button class="go" data-a="${last ? 'lend' : 'lnext'}">${last ? (l.live ? 'Finish the lesson' : 'Practice now') : 'Next'}<kbd>Space</kbd></button></div></div></section>`;
    const b = $('[data-sim]'); if (b) BJ.simBox(b);
    scrollTo(0, 0); $('h1', app).focus({ preventScroll: true });
  }

  function startRun(kind, l, keys) {
    full(true);
    if (l && l.live && kind === 'test') { live = BJ.game(l.game).live.open(app, { mode: l.live, level: l, done: liveDone }); scrollTo(0, 0); return; }
    BJ.run.start(app, { kind, level: l, title: keys ? 'Weak spots' : kind === 'review' ? 'Daily review' : '', keys: keys || (kind === 'review' ? ST.due(G().id) : null), done: o => runDone(o, !!keys) });
    scrollTo(0, 0);
  }
  const passSave = (l, ok, n, st) => { const x = ST.level(l.id), first = !x.stars; x.tries++; x.best = Math.max(x.best, n ? ok / n : 0); if (st > x.stars) { ST.xp((first ? 100 : 0) + (st - x.stars) * 50); x.stars = st; x.at = Date.now(); } ST.save(); return first && st > 0; };
  const LAST = '<p>That was the last level. You are table ready.</p>';
  function runDone(o, weak) {
    if (o.test) return startRun('test', o.level);
    if (o.quit || !o.n) { full(false); return render(); }
    const l = o.level, test = o.kind === 'test', st = test ? BJ.stars(o.ok, o.n, l.test.pass) : 0;
    const first = test ? passSave(l, o.ok, o.n, st) : false;
    ST.flush(); if (st) U.sound('win');
    const uniq = []; o.wrong.forEach(w => { if (!uniq.some(x => x.q.key === w.q.key)) uniq.push(w); });
    const nx = test && st && nextOf(l);
    results(`<h1>${test ? (st ? `You passed ${l.name}` : 'Not yet') : weak ? 'Practice complete' : o.kind === 'review' ? 'Review complete' : 'Practice complete'}</h1>${st ? chipsFor(st) : ''}
      <div class="facts3"><div><b>${o.ok} of ${o.n}</b><span>correct</span></div><div><b>${o.avg.toFixed(1)} s</b><span>average answer time</span></div>${test ? `<div><b>${l.test.pass}</b><span>needed to pass</span></div>` : `<div><b>${ST.today().n}</b><span>answers today</span></div>`}</div>
      ${test && !st ? '<p>Practice the answers below, then try again. The questions that you missed now appear more often.</p>' : ''}${first && !nx ? LAST : ''}
      ${uniq.length ? `<h2>What to fix</h2><ul class="fixes">${uniq.slice(0, 12).map(w => fix(w)).join('')}</ul>` : ''}`,
      nx ? [['a', '#level-' + nx.id, `Go to level ${nx.n}`], ...(st < 3 ? [['b', 'again', 'Try for more chips']] : [])] : test && st ? [['a', '#levels', 'All levels']] : test ? [['b', 'practice', 'Practice'], ['b', 'again', 'Take the test again']] : o.kind === 'review' ? [['a', weak ? '#progress' : '#levels', 'Done']] : [['b', 'practice', 'Practice more'], ['b', 'again', 'Take the test'], ['a', '#level-' + l.id, 'Level page']]);
  }
  function fix(w) {
    const q = w.q, op = (q.opts || []).find(o => o.v === q.ans), ans = op ? op.t : q.gest ? '' : U.signed(+q.ans), g = BJ.game(BJ.gameOf(q.key));
    return `<li><b>${q.name || (g && g.wrongName && g.wrongName(q)) || q.ask}</b><span>${ans}</span><p>${q.why}</p></li>`;
  }
  function results(html, btns) {
    app.innerHTML = `<section class="run result"><div class="stage text">${html}</div><div class="dock"><div class="row">${btns.map(([k, v, t], i) => k === 'a' ? `<a class="${i ? 'txt' : 'go'}" href="${v}" data-a="leave-r">${t}</a>` : `<button class="${i ? 'txt' : 'go'}" data-a="r-${v}">${t}</button>`).join('')}</div></div></section>`;
    scrollTo(0, 0); const h = $('h1', app); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  function liveDone(o) {
    const { mode, S: s, html } = o; live = null;
    if (mode === 'free') { if (!html) { full(false); return render(); } return results(html, [['a', '#play', 'Done']].concat(ST.due(G().id).length ? [['b', 'review', G().reviewText || 'Review missed hands']] : [])); }
    if (!s) { full(false); return render(); }
    const e = G().exam(o), l = e.level, st = e.stars, ok = st > 0;
    passSave(l, s.ok, s.dec, st); ST.log({ k: 'test', id: l.id, n: s.dec, ok: s.ok, sec: Math.round(s.sec), net: s.net, pass: ok }); ST.flush(); if (ok) U.sound('win');
    const nx = ok && nextOf(l);
    results(`<h1>${ok ? `You passed ${l.name}` : 'Not yet'}</h1>${st ? chipsFor(st) : ''}<ul class="checks">${e.checks.map(c => `<li class="${c[2] ? 'good' : 'bad'}">${icon(c[2] ? 'check' : 'close')}<span>${c[0]}</span><b>${c[1]}</b></li>`).join('')}</ul>
      <p>Your chips changed by ${U.gain(s.net)} in ${U.count(s.hands, e.unit)}. That number does not affect your score. Good decisions can lose in one session.</p>${ok && !nx ? LAST : ''}
      ${s.wrong.length ? `<h2>What to fix</h2><ul class="fixes">${s.wrong.slice(0, 15).map(w => `<li><p>${w}</p></li>`).join('')}</ul>` : ''}`, nx ? [['a', '#level-' + nx.id, `Go to level ${nx.n}`]] : ok ? [['a', '#levels', 'All levels']] : [['b', 'again', 'Try again'], ['a', '#play', 'Free play']]);
  }

  // ---------- Free play ----------
  function play() {
    const g = G(), f = g.free, w = g.unit || 'hand';
    return `<h1>Free play</h1><p class="lead">${g.lead}</p>
      ${f ? `<section class="resume"><div><h2>Your ${g.seat || 'seat'} is still open</h2><p>${f.about ? `${f.hands} of about ${f.about} ${w}s played` : `${U.count(f.hands, w)} played`}. You have ${U.money(g.chips ? g.chips(f) : f.bank)}. ${f.dec ? `${U.pct(f.ok, f.dec)}% correct ${g.decided || 'plays'}.` : ''}</p></div><button class="go" data-a="resume">Return to the table</button></section>` : ''}
      <section class="setup">${g.play()}</section>
      <div class="row start"><button class="${f ? 'txt' : 'go'}" data-a="sit">${f ? 'Start a new session' : g.sit || 'Sit down'}</button></div>`;
  }

  // ---------- Progress ----------
  const facts = () => { const g = G(); return Object.entries(S().cards).filter(([k]) => BJ.gameOf(k) === g.id && (!g.fact || g.fact(k))); };
  const nameOf = k => { const g = G(); if (g.factName) return g.factName(k); const l = BJ.level(k.split('|')[1]), it = l && l.pool && l.pool(g.rules()).find(p => p.key === k); return it ? it.name || it.q().ask : ''; };
  const weakest = () => facts().filter(([, c]) => c.n >= 2 && c.ok / c.n < 0.9).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([k, c]) => ({ k, c, name: nameOf(k) })).filter(x => x.name).slice(0, 8);
  const KIND = { practice: 'Practice', test: 'Test', review: 'Daily review', free: 'Free play', deck: 'Deck countdown' };
  function progress() {
    const s = S(), g = G(), days = Object.keys(s.days).filter(d => s.days[d].g[g.id]).sort(), by = d => s.days[d].g[g.id], tot = days.reduce((a, d) => ({ n: a.n + by(d)[0], ok: a.ok + by(d)[1] }), { n: 0, ok: 0 }), last = days.slice(-30);
    const weak = weakest(), day = d => new Date(+d.slice(0, 4), d.slice(5, 7) - 1, +d.slice(8)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const known = facts().filter(([, c]) => c.b >= 3).length, log = s.log.filter(e => e.g === g.id).slice(-25).reverse(), P = g.stats(), w = g.unit || 'hand';
    const nm = e => e.k === 'free' ? g.tableName(e.id) : e.k === 'review' ? '' : (BJ.level(e.id) || { name: '' }).name;
    if (!tot.n && !P.hands) return `<h1>Your progress</h1><p class="lead">No ${g.name.toLowerCase()} results yet. Answer your first questions and they appear here.</p><p class="nextl"><a class="go" href="#levels">Go to the levels</a></p>`;
    return `<h1>${rank()}</h1><p class="lead">${passed()} of ${g.levels.length} ${g.name.toLowerCase()} levels passed. ${s.xp.toLocaleString('en-US')} points in all games.</p>
      <div class="facts3 four"><div><b>${tot.n.toLocaleString('en-US')}</b><span>answers</span></div><div><b>${U.pct(tot.ok, tot.n)}%</b><span>correct</span></div><div><b>${ST.streak()}</b><span>${ST.streak() === 1 ? 'day' : 'days'} in a row</span></div><div><b>${known}</b><span>${g.known || 'facts learned'}</span></div></div>
      <div class="cols">${last.length > 1 ? `<section><h2>Accuracy by day</h2>${BJ.lineChart(last.map(d => U.pct(by(d)[1], by(d)[0])), { fmt: x => x + '%', min: 50, max: 100, ends: [day(last[0]), day(last[last.length - 1])] })}</section>` : ''}
      ${weak.length ? `<section class="weak"><h2>${g.weakTitle || 'Your weak spots'}</h2><ul class="misses ${g.factAnswer ? '' : 'long'}">${weak.map(({ k, c, name }) => `<li><b>${name}</b>${g.factAnswer ? `<span>${g.factAnswer(k)}</span>` : ''}<small>${c.ok} of ${c.n} correct</small></li>`).join('')}</ul><p><button class="go" data-a="weak">Practice these</button></p></section>` : ''}
      <section><h2>Free play</h2>${P.hands ? `<p>${U.count(P.hands, w)}, ${U.pct(P.ok, P.dec)}% correct ${g.decided || 'plays'}. The expected cost of your mistakes is ${U.money(Math.round(P.cost * 100) / 100)}.</p>${P.hist.length > 2 ? BJ.lineChart(P.hist, { base: P.hist[0], fmt: U.money, ends: ['Start', `After ${U.count(P.hist.length - 1, 'session')}`] }) : ''}` : '<p>No sessions yet.</p>'}</section>
      ${log.length ? `<section><h2>History</h2><table class="plain hist"><thead><tr><th>Date</th><th>Activity</th><th>Score</th></tr></thead><tbody>${log.map(e => `<tr><td>${new Date(e.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td><td>${KIND[e.k] || ''}<small>${nm(e)}</small></td><td>${e.k === 'deck' ? e.sec + ' s' : `${e.ok} of ${e.n}`}<small>${e.k === 'test' ? (e.pass ? 'Passed' : 'Not passed') : e.k === 'free' ? U.gain(e.net) : ''}</small></td></tr>`).join('')}</tbody></table></section>` : ''}</div>`;
  }

  // ---------- Settings ----------
  function prefs() {
    const p = S().prefs;
    return `<h1>Settings</h1>${G().settings()}
      <h2>All games</h2><div class="cf"><span>Daily goal</span>${U.seg('goal', p.goal, [15, 30, 60, 100].map(x => [x, x]), 'Daily goal')}</div><div class="cf"><span>Sound</span>${U.seg('sound', p.sound, [[true, 'On'], [false, 'Off']], 'Sound')}</div><div class="cf"><span>Table speed</span>${U.seg('speed', p.speed, [[0.5, 'Slow'], [1, 'Normal'], [1.6, 'Fast']], 'Table speed')}</div>
      <h2>Offline use</h2><p id="offline">${offlineText()}</p>
      <h2>Backup</h2><p>Your progress stays on this device only. Use a backup to move it to another device.</p>${ST.broken ? '<p class="lockmsg">This browser does not let the trainer save your progress. Private browsing can cause this.</p>' : ''}<div class="row left">${framed ? '' : '<button class="txt" data-a="save">Save a backup file</button>'}<button class="txt" data-a="copy">Copy as text</button><button class="txt" data-a="load">Restore a backup</button></div>
      <h2>Sources</h2>${BJ.SOURCES}<p>This is a trainer with play money. It is not connected to a casino.</p><p>If gambling stops being fun, call 1-800-GAMBLER (US, free, 24 hours).</p>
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
  // These settings are the same in all games. The others belong to one game.
  const SHARED = ['sound', 'speed', 'coach', 'goal'];
  const setPref = v => { const [k, x] = v.split(':'), p = SHARED.includes(k) ? S().prefs : G().prefs(); p[k] = x === 'true' ? true : x === 'false' ? false : x === '' || isNaN(x) ? x : +x; ST.save(); };
  function keepScroll(f) { const y = scrollY, a = document.activeElement, q = a && a.dataset && a.dataset.v !== undefined ? `[data-a="${a.dataset.a}"][data-v="${a.dataset.v}"]` : a && a.id ? '#' + a.id : null; f(); scrollTo(0, y); const n = q && $(q); if (n) n.focus({ preventScroll: true }); }
  function onAct(a, v) {
    const l = BJ.level(levelId), on = liveOn();
    if (BJ.run.on && BJ.run.onAct(a, v)) return;
    if (on) return on.onAct(a, v);
    if (a === 'learn') { step = 0; full(true); lessonView(); }
    else if (a === 'lnext') { step++; lessonView(); } else if (a === 'lprev') { step--; lessonView(); } else if (a === 'lclose') { full(false); render(); }
    else if (a === 'lend') { ST.level(l.id).learn = true; ST.xp(5); if (l.live || !isOpen(l)) { full(false); render(); } else startRun('practice', l); }
    else if (a === 'practice' || a === 'r-practice') startRun('practice', l);
    else if (a === 'test' || a === 'r-again') startRun('test', l);
    else if (a === 'deck') startRun('deck', l);
    else if (a === 'review' || a === 'r-review') { if (ST.due(G().id).length) startRun('review'); else { U.toast('Nothing is due for review.'); go('levels'); } }
    else if (a === 'weak') startRun('review', null, weakest().map(x => x.k));
    else if (a === 'game') { if (v !== G().id) { S().game = v; ST.save(); } keepScroll(render); }
    else if (a === 'set') { setPref(v); keepScroll(render); }
    else if (a === 'sit' || a === 'resume') { const g = G(), res = a === 'resume' ? g.free : null; if (a === 'sit') g.free = null; full(true); live = g.live.open(app, { mode: 'free', resume: res, done: liveDone }); scrollTo(0, 0); }
    else if (a === 'save') saveFile();
    else if (a === 'copy') navigator.clipboard.writeText(ST.text()).then(() => U.toast('Copied. Paste it in Restore on the other device.'), () => U.sheet('<h2>Copy this text</h2><textarea id="ctext" rows="6" readonly aria-label="Backup text"></textarea><div class="row"><button class="go" data-s="close">Close</button></div>') || ($('#ctext').value = ST.text(), $('#ctext').select()));
    else if (a === 'load') loadSheet();
    else if (a === 'reset') U.sheet('<h2>Delete all progress?</h2><p>This removes your levels, review schedule and history for all games from this device. Your settings stay. You cannot undo it. Save a backup first if you are not sure.</p><div class="row"><button class="go" data-s="close">Keep my progress</button><button class="txt danger" data-s="yes">Delete</button></div>', x => { if (x === 'yes') { ST.reset(); U.toast('Progress deleted.'); render(); } });
    else if (G().onAct) { const r = G().onAct(a, v); if (r === true) keepScroll(render); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.tagName === 'A') { if (b.dataset.a === 'leave-r') { full(false); if (location.hash === b.getAttribute('href')) { e.preventDefault(); route(); } } return; } onAct(b.dataset.a, b.dataset.v); });
  document.addEventListener('change', e => { const c = e.target.dataset.c; if (c) onAct(c, e.target.value); });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const tag = e.target.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, sheet = $('#sheet').open, on = liveOn();
    if (sheet) { if ($('.pad', $('#sheet')) && BJ.run.onKey(k)) e.preventDefault(); return; }
    if (!playing) return;
    // Space and Enter press the focused button when there is one.
    if ((k === ' ' || k === 'Enter') && (tag === 'BUTTON' || tag === 'A')) return;
    if (BJ.run.on ? BJ.run.onKey(k) : on ? on.onKey(k) : lessonKey(k)) e.preventDefault();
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
