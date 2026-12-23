// The list of games, and the simulated people at the baccarat, craps and hold'em tables. No page code here.
(function (g) {
  'use strict';
  const BJ = g.BJ, { rnd, pick } = BJ, chance = p => BJ.random() < p;

  // ---------- Games ----------
  // Each game adds its levels here. The page code reads everything else from the same object.
  const GAMES = BJ.GAMES = [];
  BJ.addGame = d => { d.levels.forEach((l, i) => { l.n = i + 1; l.game = d.id; }); GAMES.push(d); return d; };
  BJ.game = id => GAMES.find(x => x.id === id);
  BJ.level = id => { for (const x of GAMES) { const l = x.levels.find(y => y.id === id); if (l) return l; } return undefined; };
  // The game that a saved answer belongs to. Most keys are "b|level|number" or "g|level|name".
  // Blackjack chart cells start with c, and index plays start with x.
  BJ.gameOf = key => { const [t, a] = key.split('|'); if (t === 'c' || t === 'x') return 'blackjack'; const l = BJ.level(a); return l ? l.game : ''; };

  // ---------- Saved data ----------
  // Each game describes its own saved data: fresh() gives the start values, clean(o) rebuilds them from known fields only.
  BJ.saves = {};
  const num = (x, d) => typeof x === 'number' && isFinite(x) ? x : d, list = a => Array.isArray(a) ? a : [];
  const V = BJ.valid = {
    num, list,
    in: (x, all, d) => all.includes(x) ? x : d,
    word: (x, d) => typeof x === 'string' && x !== '__proto__' && /^[\w:|+\- .]{0,60}$/.test(x) ? x : d,
    nums: (a, n, d) => list(a).slice(-n).map(x => num(x, d || 0)),
    prefs: (o, spec) => { const p = {}; o = o || {}; for (const k in spec) p[k] = spec[k].includes(o[k]) ? o[k] : spec[k][0]; return p; },
    play: q => { q = q || {}; return { bank: num(q.bank, 1000), hands: num(q.hands, 0), dec: num(q.dec, 0), ok: num(q.ok, 0), cost: num(q.cost, 0), hist: list(q.hist).length ? V.nums(q.hist, 300) : [1000] }; },
    // The part of a saved session that is the same in each game.
    live: f => ({ min: num(f.min, 15), busy: V.in(f.busy, [0, 1, 2], 1), target: num(f.target, 0), about: num(f.about, 0), hands: num(f.hands, 0), bank: num(f.bank, 0), buy: num(f.buy, 0), dec: num(f.dec, 0), ok: num(f.ok, 0), cost: num(f.cost, 0), sec: num(f.sec, 0), hist: V.nums(f.hist, 400), miss: list(f.miss).filter(k => typeof k === 'string' && V.word(k, '')).slice(-200) }),
  };
  BJ.playStats = V.play;

  // ---------- People at the table ----------
  // o.styles: { id: { name, w, stay, text, note } }. w: how common the style is. stay: average number of rounds before the person leaves.
  // o.spots: number of seats for other people. o.goal: how many people to expect for each traffic level (0, 1, 2).
  // o.make(b): adds the fields that one game needs. o.keep: the names of those fields, for saving.
  BJ.Guests = class {
    constructor(o) { Object.assign(this, { spots: 6, goal: [0, 2, 4], busy: 1, min: 15, make: () => ({}), keep: [], buys: [15, 20, 30, 40], units: [1, 1, 1, 2, 3], ahead: 'colors up', list: [], gone: [], news: [] }, o); }
    get target() { return this.goal[this.busy]; }
    kind(b) { return this.styles[b.style]; }
    open() { const out = []; for (let i = 1; i <= this.spots; i++) if (!this.list.some(b => b.seat === i)) out.push(i); return out; }
    at(seat) { return this.list.find(b => b.seat === seat); }
    join(style, seat) {
      const f = this.open(); if (!f.length) return null;
      const used = this.list.map(b => b.name).concat(this.gone.slice(-8).map(b => b.name)), left = BJ.NAMES.filter(n => !used.includes(n)), taken = this.list.map(b => b.style);
      const st = style || BJ.weighted(Object.keys(this.styles), k => this.styles[k].w * (taken.includes(k) ? 0.35 : 1)), k = this.styles[st];
      const unit = this.min * pick(k.units || this.units), buy = unit * pick(k.buys || this.buys);
      const b = { name: pick(left.length ? left : BJ.NAMES), style: st, seat: seat || pick(f), unit, bank: buy, buy, stay: Math.max(4, Math.round(k.stay * (0.33 + BJ.random() * 1.67))), rounds: 0, total: 0, net: 0 };
      Object.assign(b, this.make(b)); this.list.push(b); this.list.sort((x, y) => x.seat - y.seat); return b;
    }
    fill() { while (this.list.length < this.target) { const b = this.join(); if (!b) break; b.stay = Math.max(3, Math.round(b.stay * BJ.random())); } }
    leave(b, text) { this.list = this.list.filter(x => x !== b); this.gone.push(b); if (text) this.news.push(text); }
    // Call between rounds: some people leave, and others sit down. can(b) is false while a person must stay, for example with a bet on the table.
    turn(can) {
      this.news = [];
      if (!this.busy) return this.news;
      for (const b of this.list.slice()) {
        if (can && !can(b)) continue;
        if (b.bank < this.min) this.leave(b, `${b.name} is out of chips and leaves.`);
        else if (b.rounds >= b.stay) this.leave(b, b.total >= 0 ? `${b.name} ${this.ahead} ${b.total ? '$' + Math.round(b.total).toLocaleString('en-US') + ' ahead' : 'even'} and leaves.` : `${b.name} calls it a night.`);
      }
      const gap = this.target - this.list.length, p = gap > 0 ? 0.12 * gap : gap === 0 ? 0.03 : 0.01;
      if (chance(p * (this.rate || 1))) { const b = this.join(); if (b) this.news.push(`${b.name} ${this.arrives || 'joins'} with $${b.buy.toLocaleString('en-US')}.`); }
      return this.news;
    }
    all() { return this.gone.concat(this.list).filter(b => b.rounds > 0); }
    pack(b) { const o = {}; for (const k of BASE.concat(this.keep)) o[k] = b[k]; return o; }
    save() { return { list: this.list.map(b => this.pack(b)), gone: this.gone.slice(-60).map(b => this.pack(b)) }; }
    load(d) { this.list = d.list.map(b => Object.assign(b, { ...this.make(b), ...b })); this.gone = d.gone.slice(); }
  };
  const BASE = ['name', 'style', 'seat', 'unit', 'bank', 'buy', 'stay', 'rounds', 'total', 'net'];
  // Rebuild saved people. extra(b) returns the clean fields of one game.
  V.guests = (d, styles, spots, extra) => {
    const seats = new Set(), one = here => b => {
      if (!b || !styles[b.style] || !BJ.NAMES.includes(b.name)) return null;
      const seat = Math.max(1, Math.min(spots, num(b.seat, 1) | 0)); if (here) { if (seats.has(seat)) return null; seats.add(seat); }
      return Object.assign({ name: b.name, style: b.style, seat, unit: Math.max(1, num(b.unit, 15)), bank: num(b.bank, 0), buy: num(b.buy, 0), stay: num(b.stay, 20), rounds: num(b.rounds, 0), total: num(b.total, 0), net: num(b.net, 0) }, extra ? extra(b) : {});
    };
    d = d || {}; return { list: list(d.list).slice(0, spots).map(one(true)).filter(Boolean), gone: list(d.gone).slice(-60).map(one(false)).filter(Boolean) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
