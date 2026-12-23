// Checks the lessons and the questions of baccarat, craps and hold'em, and the saved data of all games.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: () => null, setItem() {} };
// The page loads the files in this order. The table and page files need a browser.
const files = [...readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8').matchAll(/src="js\/([\w-]+)\.js"/g)].map(m => m[1]);
for (const f of files) if (!/^(app|run|table|blackjack|live|.*-table)$/.test(f)) await import(`../docs/js/${f}.js`);
const { BJ } = globalThis, BAD = /undefined|NaN|\bnull\b|\u2014|\u2013|Infinity|\[object|\$-|-\$|\u2212\$0\b/;
const plain = h => h.replace(/<[^>]*>/g, ' ');

test('every lesson step has text and a picture, for each table', () => {
  for (const G of BJ.GAMES) {
    const s = BJ.store.s.games[G.id];
    for (const id of G.variants ? G.variants() : ['']) {
      if (id) s.rules = id;
      for (const l of G.levels) {
        const steps = l.lesson(G.rules()); assert.ok(steps.length >= 2, l.id);
        assert.ok(l.art || l.dice, l.id); assert.match(l.id, /^[a-z]+$/); assert.ok(G.tracks.some(t => t.id === l.track), l.id);
        if (l.test) assert.ok(l.test.pass <= l.test.n && l.test.pass >= l.test.n * 0.8, l.id);
        for (const x of steps) { if (G.id === 'blackjack') { assert.ok(x.h && (x.p || x.v), l.id); continue; } assert.ok(x.h && x.p && x.v, `${l.id}: ${x.h}`); assert.ok(!BAD.test(x.h + x.p + x.v), `${l.id} ${x.h}: ${(x.p + x.v).match(BAD)}`); assert.ok(plain(x.p).length < 420, `${l.id} ${x.h}: too long`); }
      }
    }
  }
  assert.equal(new Set(BJ.GAMES.flatMap(G => G.levels.map(l => l.id))).size, BJ.GAMES.reduce((a, G) => a + G.levels.length, 0));
});
test('every question has one correct answer among its choices', () => {
  BJ.seed(9); let n = 0;
  for (const G of BJ.GAMES) for (const l of G.levels) if (l.pool) {
    const pool = l.pool(G.rules()), keys = pool.map(x => x.key); assert.equal(new Set(keys).size, keys.length, l.id); assert.ok(pool.length >= (G.id === 'blackjack' ? 2 : 8), `${l.id} has ${pool.length} facts`);
    for (const it of pool) for (let i = 0; i < 25; i++) {
      const q = it.q(), id = `${it.key}: ${q.ask}`; n++;
      assert.equal(q.key, it.key, id); assert.equal(BJ.gameOf(it.key), G.id, id); assert.match(it.key, /^[\w:|+\- .]{1,60}$/); assert.ok(it.w > 0 && (it.name || G.id === 'blackjack') && q.ask && q.why, id);
      if (q.opts) { assert.equal(q.opts.filter(o => o.v === q.ans && !o.off).length, 1, id); assert.equal(new Set(q.opts.map(o => o.t)).size, q.opts.length, `${id} ${q.opts.map(o => o.t)}`); assert.ok(q.opts.length > 1, id); if (q.acts) for (const o of q.opts) assert.equal(o.k, o.v.toLowerCase(), id); }
      const all = [q.ask, q.why, it.name, ...(q.opts || []).map(o => o.t), ...(q.scene ? [q.scene('practice'), q.scene('test')] : [])].join(' ');
      if (G.id !== 'blackjack') assert.ok(!BAD.test(all), `${id} ${all.match(BAD)}`);
    }
  }
  assert.ok(n > 5000);
});
test('saved data keeps its shape, also when the file is damaged', () => {
  BJ.seed(3); const good = JSON.parse(BJ.store.text()), junk = [null, 0, -5, 1e308, '', 'x', '<b>', [], {}, [1], { a: 1 }, true, '__proto__'];
  const paths = []; const walk = (o, p) => { for (const k in o) { paths.push([...p, k]); if (o[k] && typeof o[k] === 'object') walk(o[k], [...p, k]); } }; walk(good, []);
  const own = BJ.GAMES.filter(G => BJ.saves[G.id]); assert.ok(own.length >= 1); for (const G of own) assert.ok(good.games[G.id].prefs && good.games[G.id].play, G.id);
  for (const p of paths) for (const j of junk) {
    const o = structuredClone(good); let x = o; for (const k of p.slice(0, -1)) x = x[k]; x[p[p.length - 1]] = j;
    const c = BJ.store.clean(o); if (p[0] === 'v') continue; assert.ok(c, p.join('.'));
    assert.ok(BJ.game(c.game), 'game'); for (const G of own) { const g = c.games[G.id]; assert.deepEqual(Object.keys(g.prefs), Object.keys(good.games[G.id].prefs)); assert.ok(Number.isFinite(g.play.bank) && g.play.hist.length); }
  }
});
test('the offline copy has every file of the page', () => {
  const page = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), sw = readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8'), list = eval(sw.match(/const FILES = (\[[\s\S]*?\]);\n/)[1]);
  for (const m of page.matchAll(/(?:src|href)="((?:js|css|icons|fonts)\/[^"]+|manifest\.webmanifest)"/g)) assert.ok(list.includes(m[1]), m[1]);
  for (const f of list) if (f !== './') assert.ok(readFileSync(new URL('../docs/' + f, import.meta.url)).length, f);
});
