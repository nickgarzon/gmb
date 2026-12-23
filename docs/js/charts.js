// Strategy chart, line chart and the session simulator.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, { $ } = U, up$ = BJ.upShort;
  const face = c => c[0] === 'D' ? (c[1] === 's' ? 'Ds' : 'D') : c[0];

  // o.tap: cells open details. o.heat: show your accuracy in place of the plays.
  BJ.chartTable = (r, rows, o) => {
    o = o || {};
    const cards = BJ.store.s.cards;
    const cell = (row, u) => {
      const c = BJ.code(r, row, u), name = BJ.codeName(c), k = cards[BJ.cellKey(row, u, c)];
      let cls = 'a-' + c[0], txt = face(c), more = '';
      if (o.heat) { const p = k && k.n ? k.ok / k.n : -1; cls = p < 0 ? 'h0' : p < 0.6 ? 'h1' : p < 0.8 ? 'h2' : p < 0.95 ? 'h3' : 'h4'; txt = p < 0 ? '' : Math.round(p * 100); more = p < 0 ? ', not tried' : `, ${txt}% correct`; }
      const lab = `${BJ.rowName(row)} against ${BJ.upName(u)}: ${name}${more}`;
      return `<td class="${cls}">${o.tap ? `<button data-a="cell" data-v="${row}|${u}" aria-label="${lab}">${txt}</button>` : `<span title="${lab}">${txt}</span>`}</td>`;
    };
    const grp = [['h', 'Hard total'], ['s', 'Soft hand'], ['p', 'Pair']].map(([k, n]) => { const rs = rows.filter(x => x[0] === k); return !rs.length ? '' : `<tbody><tr class="gh"><th scope="rowgroup" colspan="11">${n}</th></tr>${rs.map(row => `<tr><th scope="row">${BJ.rowShort(row)}</th>${BJ.UPS.map(u => cell(row, u)).join('')}</tr>`).join('')}</tbody>`; }).join('');
    const used = new Set(); rows.forEach(row => BJ.UPS.forEach(u => used.add(BJ.code(r, row, u)[0])));
    const key = o.heat ? '' : `<p class="key">${['H', 'S', 'D', 'P', 'R'].filter(a => used.has(a)).map(a => `<span><i class="a-${a}">${a}</i>${BJ.ACTIONS[a]}</span>`).join('')}${rows.some(row => BJ.UPS.some(u => BJ.code(r, row, u) === 'Ds')) ? '<span><i class="a-D">Ds</i>Double, or stand</span>' : ''}</p>`;
    return `<table class="chart ${o.heat ? 'heat' : ''}"><thead><tr><th scope="col"><span class="vh">Your hand</span></th>${BJ.UPS.map(u => `<th scope="col">${up$(u)}</th>`).join('')}</tr></thead>${grp}</table>${key}`;
  };

  BJ.HEATKEY = '<p class="key"><span><i class="h1"></i>Below 60%</span><span><i class="h2"></i>60 to 79%</span><span><i class="h3"></i>80 to 94%</span><span><i class="h4"></i>95% or more</span></p>';

  // One line, one scale. Values are read with the pointer or with the arrow keys.
  BJ.lineChart = (ys, o) => {
    if (ys.length > 160) { const k = ys.length / 160; ys = Array.from({ length: 160 }, (_, i) => ys[Math.min(ys.length - 1, Math.round(i * k))]).concat(ys[ys.length - 1]); }
    let lo = Math.min(...ys, o.base === undefined ? Infinity : o.base), hi = Math.max(...ys, o.base === undefined ? -Infinity : o.base);
    if (o.min !== undefined) lo = Math.min(lo, o.min); if (o.max !== undefined) hi = o.max;
    if (hi === lo) { hi += 1; lo -= 1; }
    const X = i => (i / Math.max(1, ys.length - 1) * 100).toFixed(2), Y = v => ((hi - v) / (hi - lo) * 100).toFixed(2);
    return `<figure class="lc" tabindex="0" data-ys="${ys.join(',')}" data-lo="${lo}" data-hi="${hi}" data-f="${o.fmt === U.money ? '$' : '%'}" aria-label="Line chart from ${o.fmt(ys[0])} to ${o.fmt(ys[ys.length - 1])}">
      <span class="yl t">${o.fmt(hi)}</span><span class="yl b">${o.fmt(lo)}</span>
      <div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${o.base !== undefined ? `<path class="base" d="M0 ${Y(o.base)}H100"/>` : ''}<path class="ln" d="M${ys.map((v, i) => `${X(i)} ${Y(v)}`).join('L')}"/></svg><i class="dot" hidden></i><output hidden></output></div>${o.ends ? `<div class="xl"><span>${o.ends[0]}</span><span>${o.ends[1]}</span></div>` : ''}</figure>`;
  };
  function probe(fig, frac) {
    const ys = fig.dataset.ys.split(',').map(Number), i = Math.max(0, Math.min(ys.length - 1, Math.round(frac * (ys.length - 1)))), v = ys[i], dot = $('.dot', fig), out = $('output', fig);
    fig.dataset.i = i;
    const x = i / Math.max(1, ys.length - 1) * 100, y = (fig.dataset.hi - v) / (fig.dataset.hi - fig.dataset.lo) * 100;
    dot.hidden = out.hidden = false; dot.style.left = out.style.left = x + '%'; dot.style.top = y + '%';
    out.className = x > 70 ? 'l' : ''; out.textContent = (fig.dataset.f === '$' ? U.money(v) : v + '%');
  }
  if (g.document) {
    document.addEventListener('pointermove', e => { const p = e.target.closest && e.target.closest('.lc .plot'); if (p) { const b = p.getBoundingClientRect(); probe(p.parentNode, (e.clientX - b.left) / b.width); } });
    document.addEventListener('pointerout', e => { const f = e.target.closest && e.target.closest('.lc'); if (f && !f.contains(e.relatedTarget)) { $('.dot', f).hidden = $('output', f).hidden = true; } });
    document.addEventListener('keydown', e => { const f = document.activeElement; if (f && f.classList.contains('lc') && /^Arrow(Left|Right)$/.test(e.key)) { const n = f.dataset.ys.split(',').length - 1; probe(f, Math.max(0, Math.min(1, ((+f.dataset.i || 0) + (e.key === 'ArrowRight' ? 1 : -1)) / n))); e.preventDefault(); } });
  }

  // ---------- Session simulator ----------
  // Plays many sessions. step(m) gives the result of one round when the player has m left. The session stops below min.
  BJ.sessions = (bank, n, runs, min, step) => {
    const paths = [], ends = []; let broke = 0, ahead = 0;
    for (let s = 0; s < runs; s++) {
      let m = bank; const p = [m];
      for (let i = 0; i < n; i++) { if (m >= min) m = Math.max(0, m + step(m)); p.push(m); }
      if (m < min) broke++; if (m > bank) ahead++; ends.push(m); if (s < 40) paths.push(p);
    }
    ends.sort((a, b) => a - b);
    return { paths, broke, ahead, runs, mid: ends[runs >> 1], low: ends[Math.floor(runs * 0.1)], high: ends[Math.floor(runs * 0.9)] };
  };
  BJ.simulate = (r, bet, bank, hands, runs) => {
    const G = new BJ.Game(r);
    return BJ.sessions(bank, hands, runs, bet, () => { G.deal(bet); if (G.phase === 'insurance') G.afterInsurance(false); while (G.phase === 'play') G.act(BJ.basic(r, G.hand.cards, G.up, G.legal()).act); return G.net; });
  };
  // ctl: the choices, as [name, title, values, text for a value]. start: the values that show first.
  const hours = n => U.count(n, 'hour'), dollars = x => '$' + x;
  BJ.SIMS = {
    blackjack: { start: { bet: 15, units: 30, len: 160 }, ctl: [['bet', 'Bet', [10, 15, 25, 50], dollars], ['units', 'Session bank in units', [10, 20, 30, 40], String], ['len', 'Length', [80, 160, 320], x => hours(x / 80)]], run: v => BJ.simulate(BJ.store.rules(), v.bet, v.bet * v.units, v.len, 200) },
  };
  BJ.simBox = box => {
    const D = BJ.SIMS[box.dataset.sim || 'blackjack'], v = Object.assign({}, D.start);
    box.innerHTML = `<div class="sim"><div class="ctl">${D.ctl.map(([k, n, os, f]) => `<div><span id="sim-${k}">${n}</span><div class="seg" role="group" aria-labelledby="sim-${k}">${os.map(x => `<button data-k="${k}" data-x="${x}" aria-pressed="${v[k] === x}">${f(x)}</button>`).join('')}</div></div>`).join('')}</div><div class="simout"></div><button class="go" data-k="run">Run 200 sessions again</button></div>`;
    const draw = () => {
      const bank = D.bank ? D.bank(v) : v.bet * v.units, min = D.min ? D.min(v) : v.bet, d = D.run(v), hi = Math.max(bank * 1.2, ...d.paths.map(p => Math.max(...p))), skip = Math.max(2, Math.round(v.len / 100));
      const line = p => 'M' + p.filter((_, i) => i % skip === 0 || i === p.length - 1).map((m, i, a) => `${(i / (a.length - 1) * 100).toFixed(1)} ${(100 - m / hi * 100).toFixed(1)}`).join('L');
      $('.simout', box).innerHTML = `<div class="simplot"><span class="yl t">${U.money(Math.round(hi))}</span><span class="yl b">$0</span><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${d.paths.length} simulated sessions">${d.paths.map(p => `<path class="${p[p.length - 1] < min ? 'dead' : ''}" d="${line(p)}"/>`).join('')}<path class="base" d="M0 ${100 - bank / hi * 100}H100"/></svg></div>
        <div class="facts3"><div><b>${d.broke}</b><span>of 200 lost the full ${U.money(bank)}</span></div><div><b>${d.ahead}</b><span>of 200 finished ahead</span></div><div><b>${U.money(Math.round(d.low))} to ${U.money(Math.round(d.high))}</b><span>is where 8 of 10 sessions end</span></div></div>`;
    };
    box.onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; e.stopPropagation(); if (b.dataset.k !== 'run') { v[b.dataset.k] = +b.dataset.x; U.$$(`[data-k="${b.dataset.k}"]`, box).forEach(x => x.setAttribute('aria-pressed', x === b)); } draw(); };
    draw();
  };
})(typeof window !== 'undefined' ? window : globalThis);
