// Lessons, question banks and question builders for all levels.
(function (g) {
  'use strict';
  const BJ = g.BJ, U = BJ.ui, { rnd, pick, UPS } = BJ;
  const card = BJ.card, up$ = BJ.upShort;
  const rules = () => BJ.store.rules();
  const withLS = r => Object.assign({}, r, { ls: r.peek });
  const noLS = r => Object.assign({}, r, { ls: false });
  // Tables without a hole card have no late surrender, so that level uses the six deck table with surrender.
  const surRules = r => r.peek ? withLS(r) : BJ.table('strip6ls');
  const p1 = x => (x * 100).toFixed(1) + '%', p2 = x => (x * 100).toFixed(2) + '%';

  // Dealer bust chance by upcard, after the dealer checks for blackjack. Six decks. From tools/gen-strategy.mjs.
  BJ.BUST = { H: { 2: 35.7, 3: 37.7, 4: 39.8, 5: 42.0, 6: 43.9, 7: 26.2, 8: 24.4, 9: 22.9, 10: 23.0, 1: 20.1 }, S: { 2: 35.4, 3: 37.4, 4: 39.6, 5: 41.8, 6: 42.3, 7: 26.2, 8: 24.4, 9: 22.9, 10: 23.0, 1: 16.7 } };
  // With no hole card, the dealer does not check first, so a ten or an ace also makes blackjacks and busts less often.
  const bustPct = (r, u) => BJ.BUST[r.h17 ? 'H' : 'S'][u] * (r.peek || (u !== 1 && u !== 10) ? 1 : 1 - (u === 1 ? 16 : 4) * r.decks / (52 * r.decks - 1));
  const bust = (r, u) => Math.round(bustPct(r, u));

  // ---------- Text helpers ----------
  const span = us => { // [2,3,4] -> "2 to 4"
    const o = us.map(u => UPS.indexOf(u)).sort((a, b) => a - b), runs = [];
    for (const i of o) { const l = runs[runs.length - 1]; if (l && l[1] === i - 1) l[1] = i; else runs.push([i, i]); }
    const t = [].concat(...runs.map(([a, b]) => b - a > 1 ? `${nm(UPS[a])} to ${nm(UPS[b])}` : a === b ? nm(UPS[a]) : [nm(UPS[a]), nm(UPS[b])]));
    return t.length > 1 ? t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1] : t[0] || 'nothing';
  };
  const nm = u => u === 1 ? 'ace' : String(u);
  const where = (r, row, a) => UPS.filter(u => BJ.code(r, row, u)[0] === a);
  const says = (r, row, a) => span(where(r, row, a)).replace(/^ace$/, 'an ace');
  BJ.span = span;

  // One reason for each cell of the chart.
  BJ.why = (r, row, up, code, act) => {
    const n = +row.slice(1), k = row[0], weak = up >= 2 && up <= 6, b = bust(r, up), U1 = nm(up), A = code[0];
    if (A === 'D' && act !== 'D') return `The chart says double, but you can double only on your first two cards. The second choice is to ${act === 'S' ? 'stand' : 'hit'}.`;
    if (A === 'R' && act === 'R') return `${cap(BJ.rowName(row))} against ${art(up)} loses more than half of your bet on average, whatever you do. Surrender and keep half.`;
    if (A === 'R') return `Surrender is the best play here. When it is not available, ${act === 'S' ? 'stand' : act === 'P' ? 'split' : 'hit'}.`;
    if (k === 'p') {
      if (!r.peek && A === 'H' && (n === 1 || n === 8)) return `Hit. The dealer has no hole card at this table, so a dealer blackjack takes both bets after a split. Do not split ${n === 1 ? 'aces' : '8s'} against ${art(up)}.`;
      if (n === 1) return `${r.peek ? 'Always split' : 'Split'} aces. Together they make a weak 12. Apart, each one can make 21.`;
      if (n === 10) return 'Stand. Never split tens. You already have 20, and 20 wins most of the time.';
      if (n === 8) return `${r.peek ? 'Always split' : 'Split'} 8s. A total of 16 is the worst hand in the game. Two hands that start with 8 lose less.`;
      if (n === 5) return A === 'D' ? 'Never split 5s. Play them as a hard 10 and double.' : 'Never split 5s. Play them as a hard 10. Against a ten or an ace, hit.';
      if (n === 9) return A === 'P' ? `Split 9s against ${U1}. Two hands that start with 9 win more than one 18.` : up === 7 ? 'Stand. The dealer often finishes with 17, and your 18 beats it.' : `Stand. Against ${art(up)}, a split puts a second bet on a weak hand.`;
      if (n === 4) return A === 'P' ? `Split 4s only against ${says(r, row, 'P')}, because you can double after the split.` : A === 'D' ? 'With one deck and no double after split, play 4s as a hard 8 and double.' : 'Play 4s as a hard 8 and hit. One 8 is a better start than two 4s here.';
      return A === 'P' ? `Split ${n}s against ${says(r, row, 'P')}. The dealer's ${U1} is weak enough for two bets.` : A === 'S' ? `Stand. Too many sevens are gone, so a hit rarely makes 21.` : `Hit. The dealer's ${U1} is too strong for a second bet.${r.das ? '' : ' You cannot double after a split at this table.'}`;
    }
    if (k === 's') {
      if (n >= 20) return 'Soft 20 is almost a winning hand. Always stand.';
      if (n === 19) return A === 'D' ? `Double soft 19 only against ${says(r, row, 'D')}${r.h17 ? ', because the dealer must hit soft 17' : ', because there is only one deck'}. The gain is small.` : 'Soft 19 is strong. Stand.';
      if (n === 18) return A === 'D' ? `You cannot bust with one card, and the dealer's ${U1} is weak. Double to get more money on the table.` : A === 'S' ? `Your 18 is good enough against ${art(up)}. Stand.` : `Against ${art(up)}, 18 loses more often than it wins. One hit cannot bust you, so try to improve.`;
      return A === 'D' ? `One card cannot bust a soft hand, and the dealer busts ${b}% of the time with ${art(up)}. Double against ${says(r, row, 'D')}.` : n === 17 ? 'Never stand on soft 17. It can only win if the dealer busts, and one hit cannot hurt you.' : `The dealer's ${U1} is not weak enough for a double. Hit. You cannot bust.`;
    }
    if (n >= 17) return 'Always stand on hard 17 or more. A hit busts at least 9 times in 13.';
    if (n >= 12) {
      if (A === 'S') return `The dealer busts ${b}% of the time with ${art(up)}. Stand, and let the dealer take the risk.`;
      if (n === 12 && weak) return `This is the exception. Only a ten-value card busts 12 (4 of 13 cards), and the dealer's ${U1} is not weak enough. Hit.`;
      return `With ${art(up)}, the dealer makes 17 or more ${100 - b}% of the time. You need a better hand, so hit.`;
    }
    if (n === 11) return A === 'D' ? '11 is the best total to double. Any ten-value card gives you 21.' : !r.peek ? `Hit. The dealer has no hole card at this table, so a dealer blackjack takes your full double. Do not double 11 against ${art(up)}.` : 'In a shoe game where the dealer stands on soft 17, a hit earns slightly more than a double against an ace.';
    if (n === 10) return A === 'D' ? `Your 10 is ahead of the dealer's ${U1}. Double against ${says(r, row, 'D')}.` : `The dealer's ${U1} is as strong as your 10. Hit, but do not double.`;
    if (n === 9) return A === 'D' ? `Double 9 against ${says(r, row, 'D')}, when the dealer is weak.` : up === 2 ? 'A 2 is not weak enough to double 9 in a shoe game. Hit.' : `The dealer's ${U1} is too strong to double 9. Hit.`;
    return A === 'D' ? 'With one deck, 8 is good enough to double against 5 and 6.' : `${n} is too low to double. Hit. You cannot bust.`;
  };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const art = u => u === 1 ? 'an ace' : u === 8 ? 'an 8' : 'a ' + u;

  // ---------- Hands for questions ----------
  function dealRow(row, multi) {
    const n = +row.slice(1);
    if (row[0] === 'p') return [card(n), card(n)];
    if (row[0] === 's') {
      const o = n - 11;
      if (multi && o >= 4) { const a = 2 + rnd(o - 3); return BJ.shuffle([card(1), card(a), card(o - a)]); }
      return BJ.shuffle([card(1), card(o)]);
    }
    const two = [], three = [];
    for (let a = 2; a <= 10; a++) for (let b = a; b <= 10; b++) { if (a !== b && a + b === n) two.push([a, b]); for (let c = b; c <= 10; c++) if (a + b + c === n) three.push([a, b, c]); }
    return BJ.shuffle(pick(multi && three.length ? three : two).slice()).map(v => card(v));
  }
  const ACT = { H: ['Hit', 'h'], S: ['Stand', 's'], D: ['Double', 'd'], P: ['Split', 'p'], R: ['Surrender', 'r'] };
  const actOpts = legal => ['H', 'S', 'D', 'P', 'R'].filter(a => legal[a] !== undefined).map(a => ({ v: a, t: ACT[a][0], k: ACT[a][1], c: 'a-' + a, off: !legal[a] }));
  // The rules appear with a question only when they are not the rules of your table.
  const mineToo = r => BJ.ruleTag(noLS(r)) === BJ.ruleTag(noLS(rules()));
  const scene = (r, up, cards, o) => `<div class="scene hand">${o.tag || !mineToo(r) ? `<p class="ruletag">${BJ.ruleTag(r)}</p>` : ''}
    <div class="spot"><span class="who">Dealer</span>${U.cards([up])}</div>${o.mid || ''}
    <div class="spot me"><span class="who">You${o.total ? `: ${U.handText(cards).toLowerCase()}` : ''}</span>${U.cards(cards, { deal: true })}</div></div>`;

  BJ.cellKey = (row, up, code) => `c|${row}|${up}|${code}`;
  function cellQ(r, row, up, o) {
    o = o || {};
    const cards = dealRow(row, o.multi), upc = card(up), two = cards.length === 2;
    const legal = { H: true, S: true, D: two, P: row[0] === 'p' }; if (r.ls) legal.R = two;
    const b = BJ.basic(r, cards, up, legal);
    return { key: BJ.cellKey(row, up, BJ.code(r, row, up)), scene: x => scene(r, upc, cards, { total: x === 'practice', tag: o.tag }), ask: 'What is your play?', opts: actOpts(legal), ans: b.act, evs: two ? BJ.evs(r, row, up) : null, why: BJ.why(r, row, up, b.code, b.act), acts: true };
  }
  // Cells next to a different play are the ones that people miss, so they appear more often.
  function cellPool(r, rows, o) {
    const out = [], codes = rows.map(row => UPS.map(u => BJ.code(r, row, u)));
    rows.forEach((row, i) => UPS.forEach((u, j) => {
      const c = codes[i][j], edge = [codes[i][j - 1], codes[i][j + 1], codes[i - 1] && codes[i - 1][j], codes[i + 1] && codes[i + 1][j]].some(x => x && x !== c);
      const dull = !edge && (row === 'h17' || row === 's20' || row === 'h8' || row === 'p10');
      out.push({ key: BJ.cellKey(row, u, c), w: edge ? 3 : dull ? 0.3 : 1, q: () => cellQ(r, row, u, { multi: o && o.multi && rnd(4) === 0 && row[0] !== 'p' }) });
    }));
    return out;
  }
  // Answers that are numbers go from low to high. Other answers go in random order.
  const mcq = (key, ask, right, wrong, why, extra) => { const o = [{ v: 'y', t: right }].concat(wrong.map((t, i) => ({ v: 'n' + i, t }))), num = x => parseFloat(x.t.replace(/[$,]/g, '')); return Object.assign({ key, ask, ans: 'y', opts: o.every(x => /^\$?[\d,.]+(%| to 1| [a-z]+)?$/.test(x.t)) ? o.sort((a, b) => num(a) - num(b)) : BJ.shuffle(o), why }, extra || {}); };
  const bankPool = id => BANK[id].map((b, i) => ({ key: `b|${id}|${i}`, w: 1, q: () => mcq(`b|${id}|${i}`, b[0], b[1], b[2], b[3]) }));
  const near = (right, all, n) => BJ.shuffle(all.filter((x, i) => x !== right && all.indexOf(x) === i)).slice(0, n);

  // ---------- Fixed questions: [question, right answer, wrong answers, reason] ----------
  const BANK = {
    felt: [
      ['The sign says "Dealer must hit soft 17". The dealer has an ace and a 6. What happens?', 'The dealer takes a card', ['The dealer stands', 'The dealer chooses', 'The hand is a push'], 'An ace and a 6 is soft 17. On an H17 table the dealer must draw again.'],
      ['All other rules are the same. Which table is better for you?', 'Dealer stands on soft 17', ['Dealer hits soft 17', 'No difference'], 'When the dealer hits soft 17, the house edge goes up by about 0.2%.'],
      ['What does DAS mean?', 'You can double after you split a pair', ['The dealer always stands', 'You can double any three cards', 'Double pays 2 to 1'], 'DAS means double after split. It lowers the house edge by about 0.14%.'],
      ['What is late surrender?', 'You give up half of your bet after the dealer checks for blackjack', ['You leave the table in the middle of a shoe', 'You give up your bet after you bust', 'You take back your full bet before the deal'], 'Late surrender costs half of your bet and ends the hand. It is available only on your first two cards.'],
      ['Insurance pays 2 to 1. When does it win?', 'When the dealer has blackjack', ['When you have blackjack', 'When the dealer busts', 'When you lose the hand'], 'Insurance is a separate bet that the dealer has a ten-value card under the ace.'],
      ['The sign says "No mid-shoe entry". What must you do?', 'Wait for the next shuffle to join', ['Bet the maximum on your first hand', 'Ask the other players for permission', 'Stand behind a seat and bet'], 'The dealer will tell you when the new shoe starts. You can sit and wait.'],
      ['You split aces and get a king on one of them. What does that hand pay if it wins?', 'Even money', ['3 to 2', '6 to 5', '2 to 1'], 'After a split, an ace and a ten-value card is a normal 21. It is not a blackjack.'],
      ['Your blackjack is up against a dealer 21 made with three cards. What happens?', 'You win the blackjack payout', ['Push', 'You lose', 'You win even money'], 'A blackjack beats every other 21.'],
      ['You and the dealer both have 19. What happens?', 'You keep your bet and win nothing', ['You lose', 'You win even money', 'The dealer draws again'], 'A tie is a push. Your bet stays yours.'],
      ['The table uses a continuous shuffling machine. What is the main effect?', 'More hands each hour, and counting does not work', ['Fewer hands each hour', 'Blackjack pays more', 'You can surrender at any time'], 'There are no shuffle breaks, so you play more hands and your expected loss each hour goes up.'],
      ['The dealer offers you even money on your blackjack. What is it?', 'The same as taking insurance', ['A free bonus', 'A bet on the next hand', 'A tip'], 'Even money gives the same result as insurance on a blackjack. Decline it unless you count cards and the count is high.'],
      ['A colored plastic card comes out of the shoe. What does it mean?', 'The dealer will shuffle after this round', ['You win a bonus', 'All bets lose', 'The table closes'], 'It is the cut card. It shows that the shoe is almost finished.'],
    ],
    manners: [
      ['You want to buy chips. What do you do?', 'Lay the cash flat on the felt between hands', ['Hand the cash to the dealer', 'Put the cash in your betting circle', 'Pay the player next to you'], 'The dealer cannot take money from your hand. The cameras must see the cash on the table. Cash in the circle can look like a bet.'],
      ['The cards are out. You want to raise your bet. What do you do?', 'Leave the bet alone until the next hand', ['Add a chip quickly', 'Ask the player next to you', 'Move the bet to a new circle'], 'Do not touch your bet after the deal starts. Late changes look like cheating.'],
      ['Another player hits hard 16 against a 6. What do you say?', 'Nothing', ['Tell them the correct play', 'Complain to the dealer', 'Ask them to leave'], 'Their play does not change your long-term result. It helps you as often as it hurts you.'],
      ['You want to tip the dealer. Which way is correct?', 'Put a chip in front of your bet, or give it between hands and say it is for the dealer', ['Throw a chip into the chip tray', 'Put the tip under your cards', 'Tip only the floor supervisor'], 'A bet for the dealer wins or loses with your hand. Many dealers like it because they join the game.'],
      ['You are ready to leave with many $5 chips. What do you do?', 'Push them forward between hands and ask to color up', ['Carry them all to the cashier', 'Trade them with another player', 'Leave them for the next player'], 'To color up means to change small chips for larger ones. It keeps the chip tray full and your pockets light.'],
      ['Your phone rings at the table. What do you do?', 'Step away from the table to answer', ['Answer and keep playing', 'Put it on speaker', 'Film the table while you talk'], 'Most casinos do not permit phone use during a hand. Miss a hand if you must.'],
      ['How do you stack a bet with mixed chips?', 'Largest value at the bottom, smallest on top', ['Smallest value at the bottom', 'In random order', 'In separate stacks across the circle'], 'The dealer and the cameras can read the bet quickly.'],
      ['At a table where the cards are dealt face up, when do you touch your cards?', 'Never', ['Before you double', 'When you split', 'After you win'], 'In a face up game only the dealer touches the cards.'],
      ['In a double deck pitch game, how do you hold your cards?', 'With one hand, over the table', ['With two hands, close to your body', 'Below the edge of the table', 'You give them to the player next to you'], 'One hand, always in view. This is a security rule.'],
      ['You think the dealer paid you the wrong amount. What do you do?', 'Speak up at once and leave the chips where they are', ['Take the chips and say nothing', 'Wait until the end of the shoe', 'Add the missing chips yourself'], 'Be polite and quick. The dealer can call the floor supervisor, who can check the hand.'],
      ['You need a restroom break but want to keep your seat. What do you do?', 'Tell the dealer between hands and leave your chips at your spot', ['Leave in the middle of a hand', 'Ask a stranger to play for you', 'Put a jacket on the table'], 'Most tables hold your seat for a short time. The dealer may put a marker on your spot.'],
      ['Can you use a printed basic strategy card at the table?', 'Usually yes. Keep it off the felt and do not slow the game', ['No, it is illegal', 'Only at the $5 tables', 'Only if you tip first'], 'Most casinos permit a strategy card. Ask the dealer first. Phones and apps are not permitted.'],
      ['When is the right time to sit down and buy in?', 'After the current hand ends', ['While the dealer deals', 'When the dealer turns the hole card', 'Any time, if you are quick'], 'Wait for the hand to finish. Also look for a "No mid-shoe entry" sign.'],
      ['You want to play two spots. What must you check first?', 'The minimum bet for two spots, and if other people wait for a seat', ['Your phone', 'That you have two chairs', 'That the dealer has a blackjack'], 'Many tables ask for double the minimum on each spot when you play two.'],
    ],
    signals: [
      ['Why do casinos use hand signals?', 'The cameras can see them, so there is a record of each play', ['It is an old tradition with no purpose', 'Dealers are not permitted to speak', 'To make the game slower'], 'If there is a dispute, the video shows your signal. Your voice is not enough.'],
      ['You say "hit" but you wave your hand for stand. What does the dealer do?', 'Follows the signal, or asks you to repeat it', ['Follows your voice', 'Ends your hand', 'Gives you two cards'], 'The hand signal is the official instruction.'],
      ['When do you make your signal?', 'When the dealer comes to your hand', ['As soon as you see your cards', 'After the dealer turns the hole card', 'At any time'], 'The dealer starts with the player on your far right and moves across the table. Wait for your turn.'],
    ],
    cost: [
      ['What does house edge mean?', 'The average part of each first bet that the casino keeps', ['The chance that you lose a hand', 'The amount you lose each hour', 'The fee to sit down'], 'An edge of 0.6% means an average loss of 60 cents for each $100 of first bets.'],
      ['A side bet pays 25 to 1. What is usually true?', 'Its house edge is much higher than the main game', ['It is a good way to win money back', 'It lowers the house edge', 'It has no house edge'], 'Side bets have large payouts and a large house edge, often between 3% and 25%. Skip them.'],
      ['You have no information about the count. Do you take insurance?', 'No, never', ['Yes, on a hand of 20', 'Yes, on a blackjack', 'Yes, against every ace'], 'In a six deck game, insurance loses about 7% of the insurance bet on average.'],
      ['Two tables have the same rules. One has 7 players and one has 2. You bet $25 on each hand. Where is your expected loss each hour lower?', 'At the full table', ['At the table with 2 players', 'It is the same'], 'A full table is slower. Fewer hands each hour means less money lost to the house edge.'],
      ['A single deck table pays 6 to 5. A six deck table pays 3 to 2. Which is better?', 'Six decks at 3 to 2', ['One deck at 6 to 5', 'They are equal'], 'The 6 to 5 payout costs you about 1.4%. That is far more than you gain from one deck.'],
      ['What gives you the largest reduction in the house edge?', 'Correct basic strategy on every hand', ['A lucky seat', 'A change of table after a loss', 'Larger bets after a win'], 'Simple habits cost far more than the rules do. A player who never risks a bust gives up almost 4%. A player who copies the dealer gives up more than 5%.'],
    ],
    bank: [
      ['You lost four hands in a row. What is your next bet?', 'The same unit as before', ['Double, to win it back', 'Half, because you are cold', 'All of your chips'], 'Cards do not remember your last hand. Your bet size must not follow your results.'],
      ['You double your bet after each loss, starting at $15. You lose six hands in a row. What is the next bet?', '$960', ['$90', '$180', '$480'], '15, 30, 60, 120, 240, 480, then 960. You risk $960 more to win $15, and the table maximum can stop you.'],
      ['What does a loss limit do?', 'It limits how much one session can cost you', ['It lowers the house edge', 'It makes you win more often', 'It gives you better cards'], 'No limit changes the edge. It protects the rest of your money.'],
      ['Where does your blackjack money come from?', 'Money that you can lose without any effect on your bills', ['A cash advance on a credit card', 'Next month\u2019s rent', 'A loan from a friend at the table'], 'Set the amount before you go. Leave your cards at home or in the room safe if that helps you.'],
      ['You reach your loss limit after 30 minutes. What do you do?', 'Stop for this session', ['Get more cash', 'Move to a table with a higher limit', 'Play two spots'], 'The limit works only if you follow it. A break is also a good choice.'],
      ['You are $300 ahead. What is true about the next hand?', 'It has the same house edge as all the others', ['You are more likely to win', 'You are due to lose', 'The casino pays less'], 'Each hand is a new bet. A win goal can help you leave, but it does not change the odds.'],
      ['Which player has the lowest risk to lose the full session bank?', '$600 bank with $15 bets', ['$600 bank with $50 bets', '$300 bank with $25 bets', '$200 bank with $15 bets'], '$600 at $15 is 40 units. More units means more time to absorb bad runs.'],
    ],
  };

  // ---------- Signals ----------
  const SIGQ = {
    up: { H: ['tap', 'Tap the felt with a finger'], S: ['wave', 'Wave a flat hand over the cards'], D: ['one', 'Put equal chips beside the bet and hold up one finger'], P: ['two', 'Put equal chips beside the bet and hold up two fingers'] },
    down: { H: ['scratch', 'Scratch the cards lightly on the felt'], S: ['tuck', 'Slide the cards under your chips'], D: ['faceD', 'Lay the cards face up and add equal chips'], P: ['faceP', 'Lay the pair face up side by side and add equal chips'] },
  };
  const sigFig = (k, t) => `<figure>${U.signal(k)}<figcaption>${t}</figcaption></figure>`;
  function signalPool() {
    const out = bankPool('signals');
    for (const m of ['up', 'down']) for (const a of 'HSDP') {
      const key = `g|signals|${m}${a}`;
      out.push({ key, w: 2, q: () => ({ key, ask: `Cards ${m === 'up' ? 'face up, dealt from a shoe' : 'face down, dealt by hand'}. You want to ${ACT[a][0].toLowerCase()}. Which signal?`, pics: true, ans: a, opts: BJ.shuffle([...'HSDP']).map(x => ({ v: x, t: SIGQ[m][x][1], pic: U.signal(SIGQ[m][x][0]) })), why: `${SIGQ[m][a][1]}. ${{ H: 'This asks for one more card.', S: 'This tells the dealer that you are finished.', D: 'Put the chips beside the first bet, not on top of it.', P: 'The dealer separates the pair and plays each hand in turn.' }[a]}` }) });
    }
    for (const a of 'HS') {
      const key = `g|signals|do${a}`;
      out.push({ key, w: 2, q: () => { const row = a === 'H' ? 'h' + (12 + rnd(4)) : 'h' + (17 + rnd(3)); const cs = dealRow(row); return { key, gest: true, ask: `Make the signal to ${a === 'H' ? 'hit' : 'stand'}.`, ans: a, scene: () => scene(rules(), card(a === 'H' ? 10 : 6), cs, {}), why: a === 'H' ? 'One or two taps on the felt, near your cards.' : 'A flat hand, palm down, one wave from side to side.' }; } });
    }
    return out;
  }

  // ---------- Money questions ----------
  function feltPool() {
    const out = bankPool('felt');
    [[1.5, '3 to 2'], [1.2, '6 to 5']].forEach(([m, t]) => { const key = `g|felt|pay${m === 1.5 ? 32 : 65}`; out.push({ key, w: 3, q: () => { const b = pick([10, 15, 20, 25, 50, 100]); return mcq(key, `Blackjack pays ${t}. You bet $${b} and get a blackjack. How much do you win?`, U.money(b * m), near(b * m, [b, b * 1.2, b * 1.5, b * 2, b * 1.25], 3).map(U.money), `${U.money(b)} \u00d7 ${m} = ${U.money(b * m)}. You also keep your bet.`); } }); });
    return out;
  }
  function costPool() {
    const out = bankPool('cost'), T = BJ.TABLES.filter(t => t.id !== 'euro');
    out.push({ key: 'g|cost|hour', w: 4, q: () => { const t = pick(T), b = pick([10, 15, 25, 50]), h = pick([60, 80, 100]), e = Math.round(BJ.edge(t) * 1e4) / 1e4, v = b * h * e; return mcq('g|cost|hour', `House edge ${p2(e)}. You bet $${b} on ${h} hands each hour. What is the average loss each hour?`, '$' + v.toFixed(2), [v * 3, v / 4, v * 10].map(x => '$' + x.toFixed(2)), `$${b} \u00d7 ${h} \u00d7 ${p2(e)} = $${v.toFixed(2)}. Real sessions vary much more than this in both directions.`); } });
    out.push({ key: 'g|cost|pick', w: 5, q: () => { let a, b; do { a = pick(T); b = pick(T); } while (Math.abs(BJ.edge(a) - BJ.edge(b)) < 0.0012); if (BJ.edge(a) > BJ.edge(b)) [a, b] = [b, a]; const d = t => cap(BJ.ruleText(t)); return mcq('g|cost|pick', 'Which table costs you less?', d(a), [d(b)], `House edge: ${p2(BJ.edge(a))} against ${p2(BJ.edge(b))}. Check the payout first, then the soft 17 rule, then the other rules.`); } });
    return out;
  }
  // Chance to lose a session bank of B units within n hands.
  const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = Math.exp(-z * z / 2) * 0.3989423, p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  BJ.bustChance = (B, n, edge, sd) => { const m = -edge, s = sd * Math.sqrt(n); return Phi((-B - m * n) / s) + Math.exp(-2 * m * B / sd / sd) * Phi((-B + m * n) / s); };
  function bankrollPool() {
    const out = bankPool('bank');
    out.push({ key: 'g|bank|units', w: 3, q: () => { const b = pick([10, 15, 25, 50]), u = pick([10, 20, 30, 40]); return mcq('g|bank|units', `You bring $${b * u} to a table and bet $${b} each hand. How many units do you have?`, `${u} units`, near(u, [10, 20, 30, 40, 60, 15], 3).map(x => x + ' units'), `$${b * u} \u00f7 $${b} = ${u}. ${u >= 30 ? 'That is enough for a session of about two hours.' : 'That is a thin bank. Bring 30 units or more, or find a lower minimum.'}`); } });
    out.push({ key: 'g|bank|limit', w: 3, q: () => { const mins = [5, 10, 15, 25, 50, 100], i = 1 + rnd(4), m = mins[i], bank = m * pick([32, 36, 40]); return mcq('g|bank|limit', `Your session bank is $${bank}. You want at least 30 units. What is the highest table minimum that fits?`, '$' + m, near(m, mins, 3).map(x => '$' + x), `$${bank} \u00f7 30 = $${Math.floor(bank / 30)}. The $${m} table fits. The $${mins[i + 1]} table does not.`); } });
    out.push({ key: 'g|bank|trip', w: 2, q: () => { const s = pick([300, 450, 500, 600]), n = pick([3, 4, 5]); return mcq('g|bank|trip', `Your trip bank is $${s * n}. You plan ${n} sessions. How much do you take to the first table?`, '$' + s, near(s, [s, s * n, s * 2, Math.round(s / 2)], 3).map(x => '$' + x), 'Divide the trip bank by the number of sessions. Leave the rest in the room.'); } });
    return out;
  }

  // ---------- Counting questions ----------
  const numOpt = (ans, set) => Array.from(new Set(set)).sort((a, b) => a - b).map((n, i) => ({ v: String(n), t: U.signed(n), k: String(i + 1) }));
  const tagName = v => v >= 2 && v <= 6 ? 'Low cards, 2 to 6, are +1.' : v >= 7 && v <= 9 ? 'Middle cards, 7 to 9, are 0.' : 'Tens, faces and aces are \u22121.';
  function tagPool() {
    const out = [];
    for (let v = 1; v <= 10; v++) { const key = `g|tags|${v}`; out.push({ key, w: v === 10 ? 2 : 1, q: () => { const c = card(v); return { key, ask: 'What is the count value?', scene: () => `<div class="scene">${U.cards([c], { cc: 'big' })}</div>`, opts: numOpt(0, [-1, 0, 1]), ans: String(BJ.tag(c)), why: tagName(v) }; } }); }
    out.push({ key: 'g|tags|two', w: 8, q: () => { const a = card(1 + rnd(10)), b = card(1 + rnd(10)), t = BJ.tag(a) + BJ.tag(b); return { key: 'g|tags|two', ask: 'What do these two cards add?', scene: () => `<div class="scene">${U.cards([a, b], { cc: 'big' })}</div>`, opts: numOpt(0, [-2, -1, 0, 1, 2]), ans: String(t), why: `${U.signed(BJ.tag(a))} and ${U.signed(BJ.tag(b))} make ${U.signed(t)}. ${t === 0 && BJ.tag(a) ? 'A low card and a high card cancel. Skip such pairs.' : ''}` }; } });
    return out;
  }
  const RUNS = [['a', 8, 1, 900], ['b', 12, 1, 750], ['c', 16, 2, 1100], ['d', 20, 2, 950]];
  const runPool = () => RUNS.map(([id, n, by, ms]) => ({ key: `g|running|${id}`, w: 1, q: () => runQ(id, n, by, ms) }));
  function runQ(id, n, by, ms) {
    const start = id === 'a' ? 0 : rnd(9) - 4, sh = BJ.newShoe(1).slice(0, n), sum = sh.reduce((a, c) => a + BJ.tag(c), start), groups = [];
    for (let i = 0; i < n; i += by) groups.push(sh.slice(i, i + by));
    return { key: `g|running|${id}`, num: true, flash: groups, ms, start, ask: 'What is the running count?', ans: String(sum), why: `Start at ${U.signed(start)}. The cards add ${U.signed(sum - start)}. The running count is ${U.signed(sum)}.`, show: sh };
  }
  function truePool() {
    const mk = (id, seeTray) => ({ key: `g|true|${id}`, w: seeTray ? 2 : 1, q: () => {
      const D = seeTray ? pick([rules().decks > 1 ? rules().decks : 2, 6, 2]) : 6, used = (1 + rnd(D * 2 - 3)) / 2, left = D - used, cap = Math.min(24, Math.round(3 + used * 4)), rc = Math.max(-cap, Math.min(cap, Math.round((rnd(9) - 2 + BJ.random() * 0.8) * left))), t = BJ.trueCount(rc, left), raw = rc / left;
      return { key: `g|true|${id}`, ask: 'What is the true count? Round down.', scene: () => `<div class="scene facts"><div><b>${U.signed(rc)}</b><span>Running count</span></div>${seeTray ? `<div>${U.tray(used, D)}<span>Discard tray, ${D} deck game</span></div>` : `<div><b>${left}</b><span>Decks left</span></div>`}</div>`, opts: numOpt(t, [t - 1, t, t + 1, t + 2, rc >= t - 1 && rc <= t + 2 ? t - 2 : rc]), ans: String(t), why: `${seeTray ? `${D} decks minus about ${used} in the tray leaves ${left}. ` : ''}${U.signed(rc)}\u00a0\u00f7\u00a0${left}\u00a0=\u00a0${raw < 0 ? '\u2212' : ''}${Number.isInteger(raw) ? Math.abs(raw) : Math.abs(raw).toFixed(1)}. ${Number.isInteger(raw) ? '' : `Round down to ${U.signed(t)}.`}` };
    } });
    return [mk('plain', false), mk('tray', true)];
  }
  function spreadPool() {
    const mk = id => ({ key: `g|spread|${id}`, w: 1, q: () => {
      const shoe = id !== 'pitch', ramp = shoe ? BJ.RAMPS.shoe : BJ.RAMPS.pitch, D = shoe ? 6 : 2, u = pick([10, 15, 25]), tc = rnd(8) - 2, units = ramp[Math.max(0, Math.min(4, tc))];
      const left = shoe ? 1.5 + rnd(8) / 2 : 1 + rnd(2) / 2, rc = Math.ceil(tc * left), t = BJ.trueCount(rc, left), n = ramp[Math.max(0, Math.min(4, t))];
      const calc = id === 'calc', T = calc ? t : tc, N = calc ? n : units;
      return { key: `g|spread|${id}`, ask: `Your unit is $${u}. What is your bet?`, scene: () => `<div class="scene facts">${calc ? `<div><b>${U.signed(rc)}</b><span>Running count</span></div><div><b>${left}</b><span>Decks left</span></div>` : `<div><b>${U.signed(tc)}</b><span>True count</span></div>`}<div><b>${D}</b><span>Decks in the game</span></div></div>`, opts: Array.from(new Set(ramp)).map((x, i) => ({ v: String(x), t: `$${x * u}`, s: x === 1 ? '1 unit' : x + ' units', k: String(i + 1) })), ans: String(N), why: `${calc ? `${U.signed(rc)}\u00a0\u00f7\u00a0${left} gives a true count of ${U.signed(t)}. ` : ''}At ${T <= 1 ? '+1 or lower' : T >= 4 ? '+4 or higher' : U.signed(T)} you bet ${N} unit${N > 1 ? 's' : ''}: $${N * u}.` };
    } });
    return [mk('shoe'), mk('calc'), mk('pitch')];
  }
  const devKey = d => `x|${d.set}|${d.row}|${d.up}`;
  function devQ(d) {
    const r = d.set === 'fab4' ? withLS(rules()) : noLS(rules()), tc = d.at + pick([-2, -1, -1, 0, 0, 1, 2]), key = devKey(d);
    const mid = `<p class="tcbox"><b>${U.signed(tc)}</b> true count</p>`;
    if (d.act === 'I') { const cs = dealRow(pick(['h20', 'h16', 'h13', 's19']) === 'h20' ? 'p10' : 'h16'); return { key, ask: 'Do you take insurance?', scene: () => scene(r, card(1), cs, { mid }), opts: [{ v: 'I', t: 'Take insurance', k: 'i' }, { v: 'N', t: 'No insurance', k: 'n' }], ans: tc >= 3 ? 'I' : 'N', why: `Take insurance at a true count of +3 or higher. Your own hand does not matter.` }; }
    const cs = dealRow(d.row), legal = { H: true, S: true, D: true, P: d.row[0] === 'p' }; if (r.ls) legal.R = true;
    const b = BJ.withCount(r, cs, d.up, legal, tc), base = BJ.below(r, d);
    return { key, ask: 'What is your play?', scene: () => scene(r, card(d.up), cs, { mid }), opts: actOpts(legal), ans: b.act, acts: true, why: `The index is ${U.signed(d.at)}. At ${U.signed(d.at)} or higher, ${ACT[d.act][0].toLowerCase()}. Below it, ${ACT[base][0].toLowerCase()}.` };
  }
  const devPool = () => { const l = BJ.devsFor(noLS(rules())).concat(BJ.devsFor(withLS(rules())).filter(d => d.set === 'fab4')); return l.map((d, i) => ({ key: devKey(d), w: i < 6 ? 2 : 1, q: () => devQ(d) })); };

  // ---------- Rule changes ----------
  BJ.diff = (a, b) => { const out = []; for (const row of [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR]) for (const u of UPS) { const x = BJ.code(a, row, u), y = BJ.code(b, row, u); if (x !== y) out.push({ row, up: u, a: x, b: y }); } return out; };
  function rulePool() {
    const T = ['strip6', 'strip6ls', 'high6', 'dd', 'ddnodas', 'sd65', 'eights17'].map(BJ.table), out = [], seen = new Set();
    for (const row of [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR]) for (const u of UPS) {
      const codes = T.map(t => BJ.code(noLS(t), row, u));
      if (new Set(codes).size < 2) continue;
      T.forEach((t, i) => { const key = BJ.cellKey(row, u, codes[i]); if (seen.has(key)) return; seen.add(key); out.push({ key, w: ['strip6', 'high6', 'dd'].includes(t.id) ? 3 : 1, q: () => cellQ(noLS(pick(T.filter((_, j) => codes[j] === codes[i]))), row, u, { tag: true }) }); });
    }
    return out;
  }
  function surrenderPool() {
    const r = surRules(rules()), out = cellPool(r, ['h17', 'h16', 'h15', 'h14', 'p8']).filter(p => [8, 9, 10, 1].includes(+p.key.split('|')[2]));
    out.push({ key: 'g|surrender|ins', w: 5, q: () => { const cs = dealRow(pick(['p10', 'h11', 'h16', 's19', 'h12'])); return { key: 'g|surrender|ins', ask: 'The dealer offers insurance. What do you do?', scene: () => scene(r, card(1), cs, {}), opts: [{ v: 'N', t: 'No insurance', k: 'n' }, { v: 'I', t: 'Take insurance', k: 'i' }], ans: 'N', why: 'Without a count, insurance always loses money in the long run. This is true for good hands and bad hands.' }; } });
    return out;
  }

  // ---------- Pictures for lessons ----------
  const chart = (r, rows, o) => BJ.chartTable(r, rows, o);
  const bustBars = r => { return `<div class="bars" role="img" aria-label="Dealer bust chance for each upcard">${UPS.map(u => `<div class="${u >= 2 && u <= 6 ? 'weak' : ''}"><b>${bust(r, u)}</b><i style="height:${bustPct(r, u) * 2.2}px"></i><span>${up$(u)}</span></div>`).join('')}</div><p class="note">Dealer bust chance in percent, by upcard${r.peek ? ', after the dealer checks for blackjack' : ''}.</p>`; };
  const edgeBars = () => { const T = BJ.TABLES.filter(t => !['ddnodas', 'eights17', 'euro'].includes(t.id)).map(t => [t.name, BJ.edge(t)]).sort((a, b) => a[1] - b[1]); return `<div class="hbars">${T.map(([n, e]) => `<div><span>${n}</span><span class="track"><i style="width:${e / 0.02 * 100}%"></i></span><b>${p2(e)}</b></div>`).join('')}</div><p class="note">House edge with perfect basic strategy.</p>`; };
  const diffList = (a, b, la, lb) => { const d = BJ.diff(a, b); return `<table class="plain"><thead><tr><th>Hand</th><th>${la}</th><th>${lb}</th></tr></thead><tbody>${d.map(x => `<tr><td>${BJ.rowShort(x.row)} against ${up$(x.up)}</td><td>${codeName(x.a)}</td><td>${codeName(x.b)}</td></tr>`).join('')}</tbody></table>`; };
  const codeName = BJ.codeName = c => c[0] === 'D' ? `Double, or ${c[1] === 's' ? 'stand' : 'hit'}` : c[0] === 'R' ? `Surrender, or ${ { h: 'hit', s: 'stand', p: 'split' }[c[1]]}` : ACT[c][0];
  const rampTable = () => `<table class="plain"><thead><tr><th>True count</th><th>6 or 8 decks</th><th>2 decks</th></tr></thead><tbody>${[['+1 or lower', 1], ['+2', 2], ['+3', 3], ['+4 or higher', 4]].map(([t, i]) => `<tr><td>${t}</td><td>${BJ.RAMPS.shoe[i]} unit${i > 1 ? 's' : ''}</td><td>${BJ.RAMPS.pitch[i]} unit${i > 1 ? 's' : ''}</td></tr>`).join('')}</tbody></table>`;
  const bustTable = () => { const e = BJ.edge(BJ.TABLES[0]); return `<table class="plain"><thead><tr><th>Session bank</th><th>1 hour</th><th>2 hours</th><th>4 hours</th></tr></thead><tbody>${[10, 20, 30, 40].map(u => `<tr><td>${u} units</td>${[80, 160, 320].map(n => `<td>${Math.max(0.1, BJ.bustChance(u, n, e, 1.16) * 100).toFixed(u > 20 && n < 200 ? 1 : 0)}%</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">Chance to lose the full session bank. 80 hands each hour, flat bets, basic strategy.</p>`; };

  const facts = l => `<div class="facts3">${l.map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('')}</div>`;
  const hbars = (l, note) => `<div class="hbars fit">${l.map(([n, w, t]) => `<div><span>${n}</span><span class="track"><i style="width:${Math.max(1, w * 100)}%"></i></span><b>${t}</b></div>`).join('')}</div>${note ? `<p class="note">${note}</p>` : ''}`;
  const table = (head, rows) => `<table class="plain"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const mc = (c, sub) => c ? `<span class="mc ${c.s === 1 || c.s === 2 ? 'red' : ''}">${BJ.rank(c)}${sub === undefined ? '' : `<sub>${sub}</sub>`}</span>` : '<span class="mc back"></span>';
  // Cards with the running count under each one.
  BJ.countStrip = (cards, start) => { let n = start || 0; return `<div class="recap">${cards.map(c => mc(c, U.signed(n += BJ.tag(c)))).join('')}</div>`; };
  const mcs = t => `<span class="mcs">${t.split(' ').map(x => mc(x === '?' ? null : kc(x)[0])).join('')}</span>`;
  BJ.TAGS = [['6D', 'Number of decks'], ['H17', 'Dealer hits soft 17'], ['S17', 'Dealer stands on soft 17'], ['DAS', 'Double after split'], ['LS', 'Late surrender'], ['ENHC', 'European, no hole card']];
  // All hands that you surrender, apart from 16 and 15, in words.
  const alsoR = l => { const o = [...BJ.HARD.filter(x => x !== 'h16' && x !== 'h15'), ...BJ.PAIR].filter(x => where(l, x, 'R').length); return o.map(x => `${x[0] === 'p' ? BJ.rowName(x) : x.slice(1)} against ${says(l, x, 'R')}`); };

  // ---------- Levels ----------
  const TRACKS = BJ.TRACKS = [
    { id: 'sit', name: 'Take a seat', text: 'Read the table, signal clearly and act like a regular.' },
    { id: 'basic', name: 'Basic strategy', text: 'Learn the correct play for each hand, one group at a time.' },
    { id: 'money', name: 'Bankroll', text: 'Pick good games and make your money last.' },
    { id: 'count', name: 'Card counting', text: 'Hi-Lo from the first card to a full table.' },
  ];
  const kc = s => s.split(' ').map((x, i) => ({ r: { A: 1, J: 11, Q: 12, K: 13 }[x.slice(0, -1)] || +x.slice(0, -1), s: 'shdc'.indexOf(x.slice(-1)) }));
  const L = BJ.LEVELS = [
    { id: 'felt', track: 'sit', name: 'Read the felt', goal: 'Know a good table from a bad one before you sit.', art: kc('As Kh'), test: { n: 12, pass: 10 }, pool: feltPool, lesson: r => [
      { h: 'The table tells you the rules', p: 'Before you sit, read the felt and the small sign. Check three things: the blackjack payout, the soft 17 rule and the bet limits. This lettering follows the table that you selected in Settings.', v: U.felt(r, 'ls') },
      { h: '3 to 2 is good. 6 to 5 is not.', p: 'You get a blackjack about once in 21 hands. The payout for it is the most important rule on the table. A 6 to 5 payout adds about 1.4% to the house edge.', v: `<table class="plain"><thead><tr><th>Your bet</th><th>Pays 3 to 2</th><th>Pays 6 to 5</th></tr></thead><tbody>${[15, 25, 50, 100].map(b => `<tr><td>$${b}</td><td>${U.money(b * 1.5)}</td><td>${U.money(b * 1.2)}</td></tr>`).join('')}</tbody></table>` },
      { h: 'Soft 17', p: 'A soft hand has an ace that counts as 11. An ace and a 6 is soft 17. If the dealer must hit it (H17), the dealer improves more often and the house edge goes up by about 0.2%. If the dealer stands (S17), that is better for you.', v: U.cards(kc('Ah 6s')) },
      { h: 'Other words on the sign', p: `<dl><dt>DAS</dt><dd>You can double after a split.</dd><dt>Late surrender</dt><dd>You can give up half of your bet on your first two cards, after the dealer checks for blackjack.</dd><dt>No mid-shoe entry</dt><dd>New players wait for the shuffle.</dd><dt>Continuous shuffler</dt><dd>No breaks. You play more hands each hour, so your expected loss is higher.</dd></dl>` },
    ] },
    { id: 'signals', track: 'sit', name: 'Hand signals', goal: 'Tell the dealer your play without a word.', art: kc('9c 7d'), test: { n: 12, pass: 10 }, pool: signalPool, lesson: () => [
      { h: 'Your hand speaks for you', p: 'The dealer follows your hand signal, not your voice. The cameras record it, and it settles a dispute. Wait until the dealer comes to your hand. Then signal once, clearly. The dealer starts at your far right and moves to your left.', v: U.seatMap(3) },
      { h: 'Cards face up', p: 'Most shoe games deal your cards face up. Do not touch them.', v: `<div class="figs">${['H', 'S', 'D', 'P'].map(a => sigFig(SIGQ.up[a][0], `<b>${ACT[a][0]}.</b> ${SIGQ.up[a][1]}.`)).join('')}</div>` },
      { h: 'Cards face down', p: 'In a double deck pitch game you hold the cards. Use one hand.', v: `<div class="figs">${['H', 'S', 'D', 'P'].map(a => sigFig(SIGQ.down[a][0], `<b>${ACT[a][0]}.</b> ${SIGQ.down[a][1]}.`)).join('')}</div>` },
      { h: 'Surrender', p: 'Say "surrender" clearly and draw a line across the felt behind your bet. Some casinos use only the voice. Ask the dealer if you are not sure.', v: `<div class="figs one">${sigFig('line', 'One line, from left to right.')}</div>` },
    ] },
    { id: 'manners', track: 'sit', name: 'Table manners', goal: 'Join, play, tip and leave like a regular.', art: kc('Qs Jd'), test: { n: 12, pass: 10 }, pool: () => bankPool('manners'), lesson: () => [
      { h: 'Join the table', p: 'Wait for the hand to end. Lay your cash flat on the felt and say "change, please". The dealer cannot take money from your hand. Put your first bet in the circle when the chips arrive.', v: U.spotPic('buy') },
      { h: 'During the hand', p: '<ul><li>Do not touch your bet after the first card.</li><li>Stack mixed chips with the largest value at the bottom.</li><li>Keep drinks and phones off the felt.</li><li>Do not tell other players how to play. Their choices do not change your long-term result.</li></ul>', v: U.spotPic('stack') },
      { h: 'Tip and leave', p: 'To tip, put a small chip in front of your bet, or give it between hands and say "for the dealer". When you leave, push your small chips forward between hands and ask to color up.', v: U.spotPic('tip') },
    ] },
    { id: 'hard', track: 'basic', name: 'Hard hands', goal: 'Hit or stand on hard 12 to 17.', art: kc('Kc 6h'), test: { n: 25, pass: 23, sec: 12 }, pool: r => cellPool(noLS(r), BJ.HARD.slice(0, 6), { multi: true }), lesson: r => [
      { h: 'Look at the dealer first', p: 'The dealer is weak with 2 to 6 and strong with 7 to ace. Most of basic strategy comes from this one fact.', v: bustBars(r) },
      { h: '13 to 16', p: 'Stand against 2 to 6 and let the dealer bust. Hit against 7 to ace. You will bust often, but you will lose more if you stand.', v: chart(noLS(r), ['h16', 'h15', 'h14', 'h13']) },
      { h: '12 is different', p: `Stand on 12 only against ${says(r, 'h12', 'S')}. Only a ten-value card busts you, so against 2 and 3 you hit.`, v: chart(noLS(r), ['h12']) },
      { h: '17 and more', p: 'Always stand on hard 17 or higher. It is not a good hand, but a hit makes it worse.', v: chart(noLS(r), ['h17']) },
    ] },
    { id: 'double', track: 'basic', name: 'Double down', goal: 'Put more money out when you are ahead.', art: kc('6d 5s'), test: { n: 20, pass: 18, sec: 12 }, pool: r => cellPool(noLS(r), ['h11', 'h10', 'h9', 'h8']), lesson: r => [
      { h: 'One card, double the money', p: 'When you double, you add a bet equal to the first one and take exactly one card. Do it when one card is likely to give you a strong total and the dealer is weaker than you.', v: `<div class="dblpic">${U.cards(kc('6d 5s Kc')).replace(/card  ?"(?=[^>]*king)/, 'card side"')}<div class="two">${U.stack(15)}${U.stack(15)}</div></div><p class="note">The dealer puts the last card sideways. Your second bet goes beside the first one.</p>` },
      { h: '11, 10 and 9', p: `<ul><li>11: double against ${says(r, 'h11', 'D') === '2 to ace' ? 'everything' : says(r, 'h11', 'D')}.</li><li>10: double against ${says(r, 'h10', 'D')}. Your 10 must be higher than the dealer's card.</li><li>9: double against ${says(r, 'h9', 'D')}.</li><li>8: ${where(r, 'h8', 'D').length ? 'double against ' + says(r, 'h8', 'D') : 'always hit'}.</li></ul>`, v: chart(noLS(r), ['h11', 'h10', 'h9', 'h8']) },
      { h: 'Do not double for less', p: 'Some tables let you add less than your first bet. Do not do it. If the double is correct, the full amount is correct.', v: (() => { const e = BJ.evs(noLS(r), 'h11', 6), f = x => (20 + x) * e.D / 2, l = [['Hit only', 20 * e.H], ['Double for $5', f(5)], ['Double for $10', f(10)], ['Double for $20', f(20)]]; return hbars(l.map(([n, v]) => [n, v / f(20), '$' + v.toFixed(2)]), 'Average win when you have 11 against a 6 and your first bet is $20.'); })() },
    ] },
    { id: 'soft', track: 'basic', name: 'Soft hands', goal: 'Use the ace that cannot bust.', art: kc('Ad 7c'), test: { n: 25, pass: 23, sec: 12 }, pool: r => cellPool(noLS(r), BJ.SOFT, { multi: true }), lesson: r => [
      { h: 'One hit cannot bust you', p: 'In a soft hand the ace can change from 11 to 1. That gives you a free chance to improve, and good chances to double against a weak dealer.', v: U.cards(kc('Ad 5s')) },
      { h: 'Ace with 2 to 6', p: 'Never stand on soft 17 or less. Double against the weakest dealer cards and hit against the rest. The higher your second card, the more dealer cards you double against.', v: chart(noLS(r), ['s17', 's16', 's15', 's14', 's13']) },
      { h: 'Ace and 7 has three answers', p: `Double against ${says(r, 's18', 'D')}. Stand against ${says(r, 's18', 'S')}. Hit against ${says(r, 's18', 'H')}. Many players stand on every soft 18, and it costs them money.`, v: chart(noLS(r), ['s18']) },
      { h: 'Ace with 8 or 9', p: where(r, 's19', 'D').length ? `Stand. There is one exception at this table: double ace and 8 against ${says(r, 's19', 'D')}.` : 'Always stand at this table.', v: chart(noLS(r), ['s20', 's19']) },
    ] },
    { id: 'pairs', track: 'basic', name: 'Pairs', goal: 'Know which pairs to split and which to keep.', art: kc('8h 8s'), test: { n: 25, pass: 23, sec: 12 }, pool: r => cellPool(noLS(r), BJ.PAIR), lesson: r => [
      { h: 'Always and never', p: `<ul>${where(r, 'p1', 'P').length === 10 && where(noLS(r), 'p8', 'P').length === 10 ? '<li>Always split aces and 8s.</li>' : `<li>Split aces against ${says(noLS(r), 'p1', 'P')}, and 8s against ${says(noLS(r), 'p8', 'P')}. There is no hole card at this table, so a dealer blackjack takes both bets.</li>`}<li>Never split tens or 5s.</li></ul>These four pairs are the easy ones. A pair of 5s is a hard 10, so double it when you can.`, v: chart(noLS(r), ['p1', 'p10', 'p8', 'p5']) },
      { h: 'Small pairs', p: `Split small pairs against weak cards. At this table: ${says(r, 'p2', 'P') === says(r, 'p3', 'P') ? `2s and 3s against ${says(r, 'p2', 'P')}` : `2s against ${says(r, 'p2', 'P')}, 3s against ${says(r, 'p3', 'P')}`}, 6s against ${says(r, 'p6', 'P')}, and 7s against ${says(r, 'p7', 'P')}.${where(r, 'p4', 'P').length ? ` Split 4s only against ${says(r, 'p4', 'P')}.` : ' Do not split 4s.'}`, v: chart(noLS(r), ['p7', 'p6', 'p4', 'p3', 'p2']) },
      { h: '9s', p: `Split 9s against ${says(noLS(r), 'p9', 'P')}. Stand against 7, because your 18 beats the 17 that the dealer often makes. Also stand against ${span(where(noLS(r), 'p9', 'S').filter(u => u !== 7))}.`, v: chart(noLS(r), ['p9']) },
    ] },
    { id: 'surrender', track: 'basic', name: 'Surrender and insurance', goal: 'Give up the worst hands. Ignore the worst bet.', art: kc('10d 6c'), test: { n: 20, pass: 18, sec: 12 }, pool: surrenderPool, lesson: r => { const l = surRules(r), also = alsoR(l), h15 = where(l, 'h15', 'R').length; return [
      { h: 'Half a loss is a gain', p: 'If a hand loses more than half of your bet on average, late surrender saves money. Only a few hands are that bad. Not all tables offer surrender, so ask the dealer.', v: `${r.peek ? '' : '<p class="note">Tables without a hole card do not offer late surrender. This level uses a six deck table with surrender.</p>'}${chart(l, ['h17', 'h16', 'h15', 'p8'])}` },
      { h: h15 ? 'Remember 16 and 15' : 'Remember 16', p: `Surrender 16 against ${says(l, 'h16', 'R')}${h15 ? `, and 15 against ${says(l, 'h15', 'R')}` : ''}.${also.length ? ` Also surrender ${also.length > 1 ? also.slice(0, -1).join(', ') + ' and ' + also[also.length - 1] : also[0]}.` : ''}${where(l, 'p8', 'R').length ? '' : ' Split a pair of 8s as usual.'}`, v: `${U.evBars(BJ.evs(l, 'h16', 10), 'R')}<p class="note">This is 16 against a 10. Each choice loses, but surrender loses the least.</p>` },
      { h: 'Never take insurance', p: 'The dealer offers insurance when an ace shows. You bet that the hidden card is a ten. It pays 2 to 1, but a ten is there less than one time in three. In a six deck game you lose about 7% of each insurance bet. Even money on a blackjack is the same bet with a different name.', v: `<div class="recap ranks">${'Ah 2s 3s 4s 5s 6s 7s 8s 9s 10s Js Qs Ks'.split(' ').map((x, i) => mc(kc(x)[0]).replace('mc ', i > 8 ? 'mc win ' : 'mc ')).join('')}</div><p class="note">Only 4 of the 13 card values win the insurance bet. It needs more than 1 in 3 to earn money.</p>` },
    ]; } },
    { id: 'mix', track: 'basic', name: 'The full chart', goal: 'All hands, mixed, at table speed.', art: kc('Js 2h'), test: { n: 50, pass: 48, sec: 8 }, pool: r => cellPool(r, [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR], { multi: true }), lesson: r => [
      { h: 'Ask the questions in this order', p: 'Stop at the first yes. If you use the same order for each hand, you do not miss a play.', v: `<ol class="flow">${[['R', 'Is it a hand that I surrender?'], ['P', 'Is it a pair that I split?'], ['D', 'Is it a hand that I double?'], ['HS', 'Do I hit or stand?']].map(([k, t]) => `<li><span>${[...k].map(a => `<i class="a-${a}">${a}</i>`).join('')}</span>${t}</li>`).join('')}</ol>` },
      { h: 'Watch the third card', p: 'You can double, split or surrender only on your first two cards. With three cards, soft 18 against a 5 is a stand and soft 17 against a 5 is a hit.', v: U.cards(kc('Ah 3c 4d')) },
      { h: 'What counts as ready', p: 'The test has 50 hands with 8 seconds for each one. You must get 48 correct. Real dealers wait longer than 8 seconds, but the noise and the money make it harder.', v: chart(r, [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR]) },
    ] },
    { id: 'rules', track: 'basic', name: 'New table, new rules', goal: 'Change your play when the sign changes.', art: kc('Ac 8d'), test: { n: 20, pass: 18, sec: 15 }, pool: rulePool, lesson: () => [
      { h: 'Read the short name', p: 'Each question shows the rules in short form. <b>6D H17 DAS</b> means six decks, dealer hits soft 17, double after split. Only a few hands change between tables. Learn the changes, not a new chart.', v: table(['Short name', 'Meaning'], BJ.TAGS.map(([a, b]) => [`<b>${a}</b>`, b])) },
      { h: 'Dealer hits or stands on soft 17', p: 'Six decks, double after split. Only three hands change.', v: diffList(noLS(BJ.table('strip6')), noLS(BJ.table('high6')), 'H17', 'S17') },
      { h: 'Six decks or two', p: 'Dealer hits soft 17, double after split. With two decks, you double and split a little more often.', v: diffList(BJ.table('strip6'), BJ.table('dd'), 'Six decks', 'Two decks') },
      { h: 'No double after split', p: 'Two decks, dealer hits soft 17. Without DAS you split small pairs less often.', v: diffList(BJ.table('dd'), BJ.table('ddnodas'), 'DAS', 'No DAS') },
    ] },
    { id: 'cost', track: 'money', name: 'Pick the right game', goal: 'Know what each table costs each hour.', art: kc('Ks Ad'), test: { n: 12, pass: 10 }, pool: costPool, lesson: () => [
      { h: 'The same game has many prices', p: 'All of these tables look the same from the aisle. The payout makes the largest difference.', v: edgeBars() },
      { h: 'Work out the price', p: 'Average loss each hour = bet \u00d7 hands each hour \u00d7 house edge. At $15 and 80 hands each hour:', v: `<table class="plain"><thead><tr><th>Table</th><th>Edge</th><th>Loss each hour</th></tr></thead><tbody>${['high6', 'strip6', 'strip65'].map(BJ.table).map(t => `<tr><td>${t.name}</td><td>${p2(BJ.edge(t))}</td><td>$${(15 * 80 * BJ.edge(t)).toFixed(2)}</td></tr>`).join('')}</tbody></table>` },
      { h: 'Side bets are expensive', p: 'Pairs, 21+3 and similar bets have big payouts and a much larger house edge than the main game, often between 3% and 25%. Skip them. Insurance is also a side bet.', v: hbars([['Main game, 3 to 2', BJ.edge(BJ.TABLES[0]) / 0.25, p1(BJ.edge(BJ.TABLES[0]))], ['Insurance', 0.074 / 0.25, '7.4%'], ['Expensive side bet', 1, '25%']], 'House edge of each bet. The six deck Strip table is the main game here.') },
    ] },
    { id: 'bank', track: 'money', name: 'Bankroll control', goal: 'Bring enough, bet small, stop on plan.', art: kc('5d 5c'), test: { n: 12, pass: 10 }, pool: bankrollPool, sim: true, lesson: () => [
      { h: 'Think in units', p: 'One unit is your normal bet. Keep it the same on every hand until you learn to count. Your session bank is the money you take to one table. Bring 30 to 40 units and plan about 2 hours, which is about 160 hands. After that, it is easy to get tired and make mistakes.', v: bustTable() },
      { h: 'See the swings', p: 'Each line is one session, played hand by hand with perfect basic strategy. Change the numbers and run it again.', v: '<div data-sim></div>' },
      { h: 'Limits and systems', p: '<ul><li>Decide your loss limit and your end time before you sit.</li><li>Stop when you reach one of them.</li><li>Do not raise a bet to win back a loss. Systems such as Martingale change when you lose, not how much you lose on average.</li><li>Divide a trip bank by the number of sessions.</li></ul>If play stops being fun or you chase losses, call 1-800-GAMBLER. It is free and private in the US.', v: hbars([15, 30, 60, 120, 240, 480, 960].map((v, i) => [i ? `After ${U.count(i, 'loss').replace('losss', 'losses')}` : 'First bet', v / 960, '$' + v]), 'The Martingale system doubles the bet after each loss. Six losses in a row are not rare in a long session.') },
    ] },
    { id: 'session', track: 'money', name: 'First live session', goal: 'Play a real table by the plan.', art: kc('Qh 9s'), live: 'session', test: { n: 50, pass: 48 }, lesson: () => [
      { h: 'Put it together', p: 'You sit at a $15 table with a $600 session bank. That is 40 units. Play until you make 50 decisions. The result of the cards does not matter. Only your decisions count.', v: facts([['$600', 'session bank'], ['$15', 'one unit'], ['50', 'decisions']]) },
      { h: 'How you pass', p: '<ul><li>48 of 50 decisions correct. Insurance offers count as decisions.</li><li>Bet one unit on every hand.</li><li>The coach is silent until the end.</li></ul>', v: facts([['48 of 50', 'correct decisions'], ['1 unit', 'on every hand']]) },
    ] },
    { id: 'tags', track: 'count', name: 'Card values', goal: 'Turn each card into +1, 0 or \u22121 without thinking.', art: kc('2c Kd'), test: { n: 40, pass: 38, sec: 3 }, pool: tagPool, lesson: () => [
      { h: 'Why counting works', p: 'Tens and aces help you. They give you more blackjacks and stronger doubles, and they bust the dealer. When many low cards are gone, the cards that remain are good for you. You do not memorize cards. You keep one number.', v: `<div class="tags words"><div><span>Good for you</span>${U.cards(kc('10s Jh Qc Kd As'))}</div><div><span>Good for the dealer</span>${U.cards(kc('2s 3h 4c 5d 6s'))}</div></div>` },
      { h: 'The Hi-Lo values', p: '', v: `<div class="tags"><div><b>+1</b>${U.cards(kc('2s 3h 4c 5d 6s'), { cc: 'sm' })}</div><div><b>0</b>${U.cards(kc('7h 8c 9d'), { cc: 'sm' })}</div><div><b>\u22121</b>${U.cards(kc('10s Jh Qc Kd As'), { cc: 'sm' })}</div></div>` },
      { h: 'Cancel in pairs', p: 'A low card and a high card add to zero. Look for these pairs and skip them. It is much faster than counting each card.', v: `<div class="tags"><div><b>0</b>${U.cards(kc('5h Qs'))}</div></div>` },
      { h: 'Is it legal?', p: 'Counting in your head is legal in the US. A casino can still ask you to stop, or to leave. A phone, an app or any other device at the table is a crime in Nevada and many other places. Use this trainer at home only.', v: `<ul class="checks"><li class="good">${U.icon('check')}<span>Count in your head</span></li><li class="good">${U.icon('check')}<span>Use a printed strategy card, if the dealer permits it</span></li><li class="bad">${U.icon('close')}<span>Use a phone, an app or another device</span></li></ul>` },
    ] },
    { id: 'running', track: 'count', name: 'Running count', goal: 'Keep the count through a stream of cards.', art: kc('3d 6c'), test: { n: 8, pass: 7 }, pool: runPool, countdown: true, lesson: () => [
      { h: 'Start at zero', p: 'After each shuffle the running count is 0. Add the value of every card you see: your cards, the other hands and the dealer. A complete deck always ends at 0.', v: `${BJ.countStrip(kc('5h Ks 2c 6d 9s Ah 3c 4d'))}<p class="note">The running count is under each card.</p>` },
      { h: 'Count at the right moments', p: 'Count the first cards when all players have two. Then count each hit as it lands. Count the hidden card when the dealer turns it over.', v: table(['Moment', 'New cards', 'Count'], [['All players have two cards', mcs('7s ? 10h 5c Kd 2s'), '0'], ['A player hits', mcs('4h'), '+1'], ['The dealer turns the hidden card', mcs('Qc'), '0']]) },
      { h: 'Speed target', p: 'Count down one deck in 30 seconds or less without a mistake. Then the speed of a real table is easy. Use the deck countdown on the level page to measure your time.', v: facts([['52', 'cards'], ['30 s', 'or less'], ['1.7', 'cards each second']]) },
    ] },
    { id: 'true', track: 'count', name: 'True count', goal: 'Adjust the count for the decks that remain.', art: kc('4s Ah'), test: { n: 15, pass: 13, sec: 20 }, pool: truePool, lesson: () => [
      { h: 'The same count, a different value', p: 'A running count of +6 with 6 decks left is weak. With 1 deck left it is very strong. Divide to compare.', v: `<p class="formula">True count = running\u00a0count \u00f7\u00a0decks\u00a0left</p>${table(['Running count', 'Decks left', 'True count'], [['+6', '6', '+1'], ['+6', '3', '+2'], ['+6', '1', '+6']])}` },
      { h: 'Read the discard tray', p: 'Look at the used cards and subtract. Use half decks. This tray is from a six deck game. About 2.5 decks are used, so 3.5 are left.', v: `<div class="scene facts trayrow"><div>${U.tray(2.5, 6)}<span>2.5 decks used</span></div><div><b>3.5</b><span>decks left</span></div></div>` },
      { h: 'Round down', p: '+8 with 3.5 decks left is 2.3. Use +2. For negative counts, round away from zero: \u22121.5 becomes \u22122. The index numbers in this trainer use this method.', v: table(['Running count', 'Decks left', 'Exact', 'Use'], [['+8', '3.5', '+2.3', '+2'], ['+9', '2', '+4.5', '+4'], ['\u22123', '2', '\u22121.5', '\u22122']]) },
    ] },
    { id: 'spread', track: 'count', name: 'Bet with the count', goal: 'Bet more only when you have the edge.', art: kc('10h 10s'), test: { n: 15, pass: 14, sec: 20 }, pool: spreadPool, lesson: () => [
      { h: 'Small most of the time', p: 'At a true count of +1 or lower the casino still has the edge, or it is about even. Bet one unit. From +2 your edge grows by about half a percent for each step, and your bet grows with it.', v: rampTable() },
      { h: 'What the count is worth', p: 'We simulated 24 million rounds of the Strip six deck game with this ramp and the index plays.', v: `<div class="hbars pm">${[[-2, -1.38], [-1, -0.80], [0, -0.38], [1, 0.18], [2, 0.66], [3, 1.23], [4, 1.63], [5, 2.55]].map(([t, e]) => `<div><span>${U.signed(t)}</span><span class="track"><i class="${e < 0 ? 'neg' : ''}" style="${e < 0 ? `right:50%;width:${-e / 2.6 * 50}%` : `left:50%;width:${e / 2.6 * 50}%`}"></i></span><b>${e < 0 ? '\u2212' : '+'}${Math.abs(e).toFixed(1)}%</b></div>`).join('')}</div><p class="note">Player edge at each true count.</p>` },
      { h: 'Be realistic', p: 'The same simulation won about 1.3 units for each 100 rounds. At $15 a unit that is about $20. The normal swing over 100 rounds was about 40 units, or $600. A counter needs a separate bank of several hundred units and a lot of time.', v: facts([['+$20', 'average for 100 rounds'], ['\u00b1$600', 'normal swing for 100 rounds']]) },
    ] },
    { id: 'index', track: 'count', name: 'Index plays', goal: 'Change your play when the count is high or low.', art: kc('9h 7s'), test: { n: 30, pass: 27, sec: 15 }, pool: devPool, lesson: r => { const a = BJ.devsFor(noLS(r)), f = BJ.devsFor(withLS(r)).filter(d => d.set === 'fab4'); const row = d => `<tr><td>${d.act === 'I' ? 'Insurance' : `${BJ.rowShort(d.row)} against ${up$(d.up)}`}</td><td>${U.signed(d.at)}</td><td>${d.act === 'I' ? 'Take it' : ACT[d.act][0]}</td><td>${d.act === 'I' ? 'Decline' : ACT[BJ.below(r, d)][0]}</td></tr>`; const t = l => `<table class="plain"><thead><tr><th>Hand</th><th>Index</th><th>At or above</th><th>Below</th></tr></thead><tbody>${l.map(row).join('')}</tbody></table>`; return [
      { h: 'The index', p: 'An index is the true count at which the best play changes. At the index or higher, use the new play. Below it, use the other one. Don Schlesinger selected the 18 plays that earn the most. Players call them the Illustrious 18.', v: `<div class="cells" role="img" aria-label="16 against 10: hit below a true count of 0, stand at 0 or higher">${[-3, -2, -1, 0, 1, 2, 3].map(n => `<div><b>${U.signed(n)}</b><i class="a-${n < 0 ? 'H' : 'S'}">${n < 0 ? 'Hit' : 'Stand'}</i></div>`).join('')}</div><p class="note">Example: 16 against a 10 has the index 0. The top line is the true count.</p>` },
      { h: 'Learn these first', p: 'Insurance is the most valuable index play. 16 against 10 is second, because you see it so often.', v: t(a.slice(0, 6)) },
      { h: 'The others', p: r.h17 ? 'These numbers are for tables where the dealer hits soft 17.' : 'These numbers are for tables where the dealer stands on soft 17.', v: t(a.slice(6)) },
    ].concat(f.length ? [{ h: 'Surrender: the Fab 4', p: 'Use these only where late surrender is available.', v: t(f) }] : []); } },
    { id: 'counter', track: 'count', name: 'The full table', goal: 'Count, bet and play at the same time.', art: kc('Ks Jh'), live: 'counter', test: { n: 40, pass: 38 }, lesson: () => [
      { h: 'The last test', p: 'You sit at the last seat with two other players. Count all the cards, set your bet from the true count and use the index plays. Play until you make 40 decisions.', v: `${U.seatMap(5)}<p class="note">You act last at this seat, so you see the most cards before you decide.</p>` },
      { h: 'How you pass', p: '<ul><li>38 of 40 decisions correct, index plays included.</li><li>At least 80% of the bets match the ramp.</li><li>At least 80% of the count checks within 1 of the correct running count.</li></ul>', v: facts([['38 of 40', 'correct decisions'], ['80%', 'of the bets'], ['80%', 'of the count checks']]) },
    ] },
  ];
  BJ.addGame({ id: 'blackjack', name: 'Blackjack', levels: L, tracks: TRACKS, rules: () => rules() });

  // Build a question again from its saved key, for the daily review.
  BJ.fromKey = key => {
    const [t, a, b, c] = key.split('|');
    if (t === 'c') {
      const has = r => BJ.code(r, a, +b) === c, r = [rules(), noLS(rules()), withLS(rules()), ...BJ.TABLES].find(has);
      return r && [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR].includes(a) ? cellQ(r, a, +b) : null;
    }
    const l = BJ.level(a), pool = t === 'x' ? devPool() : l && l.pool ? l.pool(BJ.game(l.game).rules()) : [];
    const it = pool.find(p => p.key === key);
    return it ? it.q() : null;
  };
  BJ.cellQ = cellQ; BJ.kc = kc; BJ.ACT = ACT; BJ.actOpts = actOpts;
  // Tools that the other games use for their lessons and questions.
  const gen = (id, k, w, name, f) => { const key = `g|${id}|${k}`; return { key, w, name, q: () => Object.assign({ name }, f(key), { key }) }; };
  // Two or three fixed choices in a fixed order. list: [value, text, letter, color class].
  const choose = (ask, list, ans, why, scene) => ({ ask, scene, ans, why, acts: true, opts: list.map(([v, t, k, c]) => ({ v, t, k, c: 'a-' + c })) });
  // The totals 0 to 9 as buttons. The number keys work too.
  const digits = (ask, ans, why, scene) => ({ ask, scene, ans: String(ans), why, opts: Array.from({ length: 10 }, (_, n) => ({ v: String(n), t: String(n), k: String(n) })) });
  BJ.kit = { gen, choose, digits, mcq, near, facts, hbars, table, mc, mcs, cap, p1, p2, kc, numOpt, bank: (id, list) => list.map((b, i) => ({ key: `b|${id}|${i}`, w: 1, name: b[0], q: () => mcq(`b|${id}|${i}`, b[0], b[1], b[2], b[3], b[4]) })) };
  BJ.stars = (ok, n, pass) => ok >= n ? 3 : ok >= (n + pass) / 2 ? 2 : ok >= pass ? 1 : 0;
})(typeof window !== 'undefined' ? window : globalThis);
