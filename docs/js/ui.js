// Shared drawing helpers: cards, chips, hand signals, felt lettering, sound and dialogs.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui = {};
  const $ = U.$ = (s, r) => (r || document).querySelector(s);
  U.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  U.wait = ms => new Promise(r => setTimeout(r, ms));
  U.calm = () => g.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  U.money = n => (n < 0 ? '\u2212' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  U.signed = n => n > 0 ? '+' + n : n < 0 ? '\u2212' + Math.abs(n) : '0';
  U.gain = n => (n > 0 ? '+' : '') + U.money(n);
  U.count = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
  U.pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  // ---------- Icons ----------
  const I = {
    levels: '<path d="M4 19c0-8 16-6 16-14"/><circle cx="4.5" cy="19.5" r="2"/><circle cx="19.5" cy="4.5" r="2"/>',
    table: '<path d="M2.5 8h19a9.5 9.5 0 0 1-19 0z"/><path d="M8 13.2l1 0M15 13.2l1 0M11.5 14.8h1"/>',
    review: '<path d="M4 12a8 8 0 0 1 14-5.3L20.5 9M20 12a8 8 0 0 1-14 5.3L3.5 15"/><path d="M20.5 4.500v4.500H16M3.500 19.500V15H8"/>',
    charts: '<rect x="3.500" y="3.500" width="17" height="17" rx="2.500"/><path d="M3.500 9.200h17M3.500 14.800h17M9.200 3.500v17M14.800 3.500v17"/>',
    progress: '<path d="M4 20V12M10 20V5M16 20v-6M21 20H3"/>',
    gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M4.500 12.500l5 5 10-11"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
    lock: '<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>', flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 .3 1.800 1 2.600 2 3C10.500 9 10.500 6 12 3z"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.300l3.500 2"/>', book: '<path d="M12 6c-2-1.700-5-2-8-1.500V19c3-.5 6-.2 8 1.500 2-1.700 5-2 8-1.500V4.500C17 4 14 4.300 12 6zM12 6v14"/>', target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.800v.2"/>',
  };
  U.icon = (n, c) => `<svg class="ic ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  // ---------- Playing cards ----------
  const SUIT = [
    '<path d="M12 2C9 7 3 9.500 3 14.500A4.300 4.300 0 0 0 10.600 17.300C10.500 19.500 9.800 21 8.500 22h7c-1.300-1-2-2.500-2.100-4.700A4.300 4.300 0 0 0 21 14.500C21 9.500 15 7 12 2z"/>',
    '<path d="M12 21.500C6 16.500 2.500 13 2.500 8.600 2.500 5.500 4.900 3.300 7.500 3.300c1.900 0 3.500 1 4.500 2.700 1-1.700 2.600-2.700 4.500-2.700 2.600 0 5 2.200 5 5.300 0 4.400-3.500 7.900-9.500 12.900z"/>',
    '<path d="M12 1.800L20 12l-8 10.200L4 12z"/>',
    '<path d="M12 2.200a4.600 4.600 0 0 0-3.900 7.100 4.600 4.600 0 1 0 2.500 7.900C10.400 19.600 9.800 21 8.500 22h7c-1.300-1-1.900-2.400-2.100-4.800a4.600 4.600 0 1 0 2.500-7.900A4.600 4.600 0 0 0 12 2.200z"/>'];
  const SN = ['spades', 'hearts', 'diamonds', 'clubs'], RW = { 1: 'ace', 11: 'jack', 12: 'queen', 13: 'king' };
  U.suit = s => `<svg viewBox="0 0 24 24" aria-hidden="true">${SUIT[s]}</svg>`;
  U.cardName = c => `${RW[c.r] || c.r} of ${SN[c.s]}`;
  U.card = (c, o) => {
    o = o || {};
    const st = o.d !== undefined ? ` style="--d:${o.d}ms"` : '';
    if (!c) return `<div class="card back ${o.c || ''}"${st} role="img" aria-label="face down card"></div>`;
    return `<div class="card ${c.s === 1 || c.s === 2 ? 'red' : ''} ${o.c || ''}"${st} role="img" aria-label="${U.cardName(c)}"><b>${BJ.rank(c)}</b>${U.suit(c.s)}<i>${U.suit(c.s)}</i></div>`;
  };
  U.cards = (cs, o) => `<div class="cards ${o && o.c || ''}">${cs.map((c, i) => U.card(c, { c: o && o.cc, d: o && o.deal ? i * 90 : undefined })).join('')}</div>`;
  U.handText = cards => { const h = BJ.hand(cards); return BJ.isBJ(cards) ? 'Blackjack' : h.t > 21 ? `${h.t}, bust` : h.soft && h.t < 21 ? `Soft ${h.t}` : String(h.t); };

  // ---------- Chips, trays, signals ----------
  const CHIP = { 1: 'c1', 5: 'c5', 25: 'c25', 100: 'c100', 500: 'c500' };
  U.chip = (v, o) => `<span class="chip ${CHIP[v] || 'c5'} ${o || ''}" aria-hidden="true"><em>${v}</em></span>`;
  U.stack = amt => {
    const out = []; let a = amt;
    for (const v of [500, 100, 25, 5, 1]) while (a >= v && out.length < 9) { out.push(v); a -= v; }
    return `<span class="stack" aria-hidden="true">${out.map((v, i) => `<span class="chip ${CHIP[v]}" style="--i:${i}"></span>`).join('')}</span>`;
  };
  // One die. The pips sit on a grid of three by three.
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  U.die = (n, c) => `<svg class="die ${c || ''}" viewBox="0 0 48 48" role="img" aria-label="${n}"><rect x="1.5" y="1.5" width="45" height="45" rx="9"/>${PIPS[n].map(i => `<circle cx="${12 + i % 3 * 12}" cy="${12 + Math.floor(i / 3) * 12}" r="4.3"/>`).join('')}</svg>`;
  U.dice = (a, b, c) => `<span class="dice ${c || ''}">${U.die(a)}${U.die(b)}</span>`;
  // The picture of a level: cards or dice.
  U.art = (l, o) => l.dice ? U.dice(l.dice[0], l.dice[1]) : U.cards(l.art, o);

  // ---------- Setting controls ----------
  U.seg = (k, val, os, lab, a) => `<div class="seg" role="group" aria-label="${lab}">${os.map(([v, t]) => `<button data-a="${a || 'set'}" data-v="${k}:${v}" aria-pressed="${String(val) === String(v)}">${t}</button>`).join('')}</div>`;
  U.field = (h, ctl, text) => `<div class="field"><h2>${h}</h2>${ctl}<p>${text}</p></div>`;
  // A list of tables to choose from. items: [id, name, line, value on the right, small text].
  U.radios = (label, cur, items) => `<div class="tables" role="radiogroup" aria-label="${label}">${items.map(([id, n, line, val, small]) => `<button role="radio" aria-checked="${cur === id}" data-a="table" data-v="${id}"><b>${n}</b><span>${line}</span><em>${val}</em><small>${small}</small></button>`).join('')}</div>`;
  // Good and bad points. items: [good, text].
  U.checks = items => `<ul class="checks">${items.map(([ok, t]) => `<li class="${ok ? 'good' : 'bad'}">${U.icon(ok ? 'check' : 'close')}<span>${t}</span></li>`).join('')}</ul>`;
  U.cap = s => s[0].toUpperCase() + s.slice(1);
  U.facts = l => `<div class="facts3">${l.map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('')}</div>`;

  // Discard tray. used = decks already played.
  U.tray = (used, decks) => {
    const H = 132, h = Math.max(2, used / decks * H), lines = Math.max(1, Math.round(h / 3));
    return `<svg class="tray" viewBox="0 0 120 168" role="img" aria-label="Discard tray of a ${decks} deck shoe, about ${Math.round(used * 2) / 2} decks used">
      <path d="M14 12v142h92V12" fill="none" stroke="var(--line-2)" stroke-width="5" stroke-linejoin="round"/>
      ${Array.from({ length: decks }, (_, i) => `<path d="M14 ${152 - (i + 1) * H / decks}h9" stroke="var(--dim)" stroke-width="2"/>`).join('')}
      <rect x="26" y="${152 - h}" width="70" height="${h}" rx="2" fill="var(--paper)"/>
      ${Array.from({ length: lines }, (_, i) => `<path d="M26 ${(152 - (i + 0.5) * h / lines).toFixed(1)}h70" stroke="#b9b3a2" stroke-width=".8"/>`).join('')}
      <rect x="26" y="${152 - h}" width="70" height="3" rx="1.500" fill="var(--redsuit)"/></svg>`;
  };
  // Hands are drawn from rounded bars, seen from above.
  const bar = (x, y, w, h, r, rot) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${rot ? `transform="rotate(${rot} ${x + w / 2} ${y + h})"` : ''}/>`;
  const palm = (f) => `<g class="skin">${f}<rect x="38" y="62" width="44" height="46" rx="16"/><rect x="46" y="98" width="30" height="42" rx="6"/></g><path d="M44 118h34v24H44z" class="cuff"/>`;
  const chips2 = '<g class="bets"><ellipse cx="26" cy="38" rx="15" ry="15"/><ellipse cx="26" cy="38" rx="8" ry="8" class="in"/><ellipse cx="60" cy="38" rx="15" ry="15"/><ellipse cx="60" cy="38" rx="8" ry="8" class="in"/></g>';
  const minis = (x, y, up) => `<g class="mini"><rect x="${x}" y="${y}" width="30" height="42" rx="4" class="${up ? 'face' : 'bk'}"/><rect x="${x + 16}" y="${y + 5}" width="30" height="42" rx="4" class="${up ? 'face' : 'bk'}"/></g>`;
  const SIG = {
    tap: `<g class="ripple"><circle cx="60" cy="20" r="9"/><circle cx="60" cy="20" r="16"/></g><g class="m-tap">${palm(bar(54, 22, 12, 52, 6) + bar(40, 56, 11, 22, 5) + bar(68, 56, 11, 22, 5) + bar(78, 70, 10, 24, 5, 40))}</g>`,
    wave: `<path class="trail" d="M14 24q46-18 92 0M24 38q36-12 72 0"/><g class="m-wave">${palm(bar(38, 26, 10, 48, 5, -6) + bar(49, 20, 10, 52, 5, -2) + bar(60, 21, 10, 52, 5, 2) + bar(71, 28, 10, 46, 5, 7) + bar(80, 62, 10, 30, 5, 50))}</g>`,
    one: `${chips2}<g transform="translate(34 14)">${palm(bar(54, 24, 12, 50, 6) + bar(40, 56, 11, 22, 5) + bar(68, 56, 11, 22, 5))}</g>`,
    two: `${chips2}<g transform="translate(34 14)">${palm(bar(48, 26, 11, 50, 5, -14) + bar(62, 26, 11, 50, 5, 14) + bar(38, 60, 10, 20, 5) + bar(73, 60, 10, 20, 5))}</g>`,
    line: `<path class="trail solid" d="M12 26h88"/><g class="m-line">${palm(bar(54, 22, 12, 52, 6) + bar(40, 56, 11, 22, 5) + bar(68, 56, 11, 22, 5))}</g><text x="60" y="14" text-anchor="middle">"Surrender"</text>`,
    scratch: `<path class="trail" d="M30 104q14 10 30 0t30 0"/><g class="m-scratch">${minis(37, 44, false)}</g>`,
    tuck: `<g class="bets"><ellipse cx="60" cy="34" rx="20" ry="20"/><ellipse cx="60" cy="34" rx="11" ry="11" class="in"/></g><g class="m-tuck">${minis(37, 58, false)}</g>`,
    faceD: `${chips2.replace('<g class="bets">', '<g class="bets" transform="translate(17 0)">')}${minis(37, 70, true)}`,
    faceP: `${chips2.replace('<g class="bets">', '<g class="bets" transform="translate(17 0)">')}<g class="mini"><rect x="22" y="70" width="32" height="44" rx="4" class="face"/><rect x="66" y="70" width="32" height="44" rx="4" class="face"/></g>`,
  };
  U.signal = k => `<svg class="signal" viewBox="0 0 120 146" aria-hidden="true">${SIG[k]}</svg>`;

  // ---------- Small pictures for the lessons ----------
  // The table from above. mine = your spot, counted from the right.
  U.seatMap = mine => `<svg class="pict" viewBox="0 0 360 188" role="img" aria-label="The dealer plays the spots from your right to your left. Your spot is number ${mine}.">
    <path d="M12 12H348C348 122 270 178 180 178S12 122 12 12Z" fill="var(--felt)" stroke="var(--rail)" stroke-width="9"/><text x="180" y="42" text-anchor="middle" class="pt">Dealer</text>
    ${[18, 53, 90, 127, 162].map((g, i) => { const a = g * Math.PI / 180, x = 180 + 132 * Math.cos(a), y = 30 + 108 * Math.sin(a), me = i + 1 === mine; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="${me ? 'var(--paper)' : 'none'}" stroke="var(--line-2)" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" class="pt ${me ? 'on' : ''}">${me ? 'You' : i + 1}</text>`; }).join('')}
    <path class="trail" d="M258 62Q180 112 102 62M112 60l-10 2 4 10" /></svg>`;
  const edgeChip = (x, y, c, w) => `<rect x="${x}" y="${y}" width="${w || 84}" height="16" rx="4" fill="${c}" stroke="var(--deep)"/><path d="M${x + 8} ${y + 8}h${(w || 84) - 16}" stroke="var(--paper)" stroke-width="8" stroke-dasharray="9 11"/>`;
  U.spotPic = k => `<svg class="pict" viewBox="0 0 360 168" aria-hidden="true"><rect x="0" y="0" width="360" height="168" rx="14" fill="var(--felt)"/>${{
    buy: `<circle cx="92" cy="92" r="48" fill="none" stroke="var(--line-2)" stroke-width="3"/><text x="92" y="97" text-anchor="middle" class="pt dim">Bets only</text>${[[-7, 196, 62], [4, 206, 72]].map(([a, x, y]) => `<g transform="rotate(${a} ${x + 60} ${y + 28})"><rect x="${x}" y="${y}" width="122" height="54" rx="4" fill="#d5e3cf" stroke="#13262c"/><rect x="${x + 7}" y="${y + 7}" width="108" height="40" rx="2" fill="none" stroke="#6f8f72"/><text x="${x + 61}" y="${y + 34}" text-anchor="middle" class="pt on">$100</text></g>`).join('')}<text x="262" y="36" text-anchor="middle" class="pt">Cash here</text>`,
    tip: `<circle cx="180" cy="112" r="42" fill="none" stroke="var(--line-2)" stroke-width="3"/>${edgeChip(150, 116, '#b3323d', 60)}${edgeChip(150, 100, '#b3323d', 60)}${edgeChip(150, 36, '#b3323d', 60)}<text x="226" y="50" class="pt">For the dealer</text><text x="236" y="118" class="pt">Your bet</text>`,
    stack: `${edgeChip(58, 112, '#20262b')}${edgeChip(58, 94, '#1d7a5f')}${edgeChip(58, 76, '#1d7a5f')}${edgeChip(58, 58, '#b3323d')}${edgeChip(58, 40, '#b3323d')}<text x="162" y="125" class="pt">$100 at the bottom</text><text x="162" y="98" class="pt">$25 in the middle</text><text x="162" y="62" class="pt">$5 on top</text>`,
  }[k]}</svg>`;

  // The lettering on the felt. Three lines: the main rule, the second rule and one payout.
  U.arcs = (id, [a, b, c], label) => `<svg class="feltarc" viewBox="0 0 800 250" role="img" aria-label="${label}">
    <defs><path id="${id}a" d="M40 20Q400 250 760 20"/><path id="${id}b" d="M70 66Q400 292 730 66"/><path id="${id}c" d="M110 118Q400 318 690 118"/></defs>
    <text class="f1"><textPath href="#${id}a" startOffset="50%" text-anchor="middle">${a}</textPath></text>
    <text class="f2"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${b}</textPath></text>
    <path class="f3l" d="M92 84Q400 306 708 84M126 132Q400 334 674 132"/>
    <text class="f3"><textPath href="#${id}c" startOffset="50%" text-anchor="middle">${c}</textPath></text></svg>`;
  // On a blackjack table the lettering changes with the rules.
  U.felt = (r, id) => U.arcs(id, [`Blackjack pays ${BJ.payText(r)}`, `Dealer must ${r.h17 ? 'hit soft 17' : 'stand on all 17s'}`, 'Insurance pays 2 to 1'], `Table sign: blackjack pays ${BJ.payText(r)}, dealer ${r.h17 ? 'must hit' : 'must stand on'} soft 17, insurance pays 2 to 1`);

  // ---------- Sound ----------
  let ac = null;
  const tone = (f, t, d, type, v) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(v, ac.currentTime + t); a.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + d); o.connect(a).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + d); };
  const noise = (d, f, v) => { const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; a.gain.value = v; s.connect(q).connect(a).connect(ac.destination); s.start(); };
  U.sound = k => {
    if (!BJ.store.s.prefs.sound) return;
    try {
      ac = ac || new (g.AudioContext || g.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      if (k === 'card') noise(0.07, 2600, 0.5);
      else if (k === 'chip') { tone(2100, 0, 0.05, 'triangle', 0.09); tone(2900, 0.03, 0.05, 'triangle', 0.06); }
      else if (k === 'ok') { tone(660, 0, 0.12, 'sine', 0.1); tone(990, 0.07, 0.16, 'sine', 0.09); }
      else if (k === 'no') { tone(220, 0, 0.18, 'triangle', 0.14); tone(165, 0.09, 0.22, 'triangle', 0.12); }
      else if (k === 'dice') [0, 90, 150, 230, 300].forEach((t, i) => setTimeout(() => noise(0.04, 1500 + i * 260, 0.55), t));
      else if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.25, 'sine', 0.09));
    } catch (e) { /* Sound is optional. */ }
  };

  // ---------- Dialog and short messages ----------
  let last = null;
  const toastTo = p => { const t = $('#toast'); if (t.parentNode !== p) p.append(t); };
  U.sheet = (html, onAct) => {
    const d = $('#sheet'), a = document.activeElement, same = d.open && a && d.contains(a) ? a.dataset.s : null;
    if (!d.open) last = a;
    toastTo(document.body);
    d.innerHTML = `<div class="sheet-in">${html}</div>`;
    d.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { const v = b.dataset.s; if (!onAct || onAct(v, d) !== false) U.closeSheet(); } else if (e.target === d && !d.dataset.hold) { if (onAct) onAct('close', d); U.closeSheet(); } };
    d.oncancel = e => { e.preventDefault(); if (d.dataset.hold) return; if (onAct) onAct('close', d); U.closeSheet(); };
    if (!d.open) d.showModal(); else { const b = same && U.$$('[data-s]', d).find(x => x.dataset.s === same); if (b) b.focus({ preventScroll: true }); }
  };
  U.closeSheet = () => { const d = $('#sheet'); delete d.dataset.hold; toastTo(document.body); if (d.open) d.close(); if (last && last.isConnected) last.focus({ preventScroll: true }); };
  let tt = 0;
  // An open dialog covers the page, so the message moves into it.
  U.toast = (msg, c) => { const t = $('#toast'), d = $('#sheet'); toastTo(d.open ? d : document.body); t.className = 'show ' + (c || ''); t.textContent = msg; clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, 2600); };

  // Expected value bars for each play. Bars share one scale and one zero line.
  U.evBars = (evs, right, mine) => {
    const ks = Object.keys(evs).filter(k => evs[k] > -5).sort((a, b) => evs[b] - evs[a]);
    const lo = Math.min(0, ...ks.map(k => evs[k])), hi = Math.max(0, ...ks.map(k => evs[k])), w = hi - lo || 1, z = -lo / w * 100;
    return `<div class="evs" role="table" aria-label="Average result for each dollar you bet">${ks.map(k => {
      const v = evs[k], x = v < 0 ? z - (-v / w * 100) : z, len = Math.abs(v) / w * 100;
      return `<div role="row" class="${k === right ? 'right' : ''}"><span role="cell">${BJ.ACTIONS[k]}${k === mine && mine !== right ? ' (you)' : ''}</span><span class="track" role="presentation"><i class="zero" style="left:${z}%"></i><i class="bar a-${k}" style="left:${x}%;width:${Math.max(len, 0.8)}%"></i></span><span role="cell" class="n">${v < 0 ? '\u2212' : '+'}${Math.abs(v * 100).toFixed(1)}\u00a2</span></div>`;
    }).join('')}<p>Average result per $1 bet.</p></div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
