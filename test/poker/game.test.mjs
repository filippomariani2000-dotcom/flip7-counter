import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../../docs/poker/game.js';
const abc = 'abcdefghijklmnopqrstuvwxyz234567', id = i => 'player' + abc[i >> 5] + abc[i & 31];
const wire = o => G.clean(JSON.parse(JSON.stringify(o)));
function world(n, rules) {
  const host = G.newState('ABCDEF'); host.table = G.newTable(rules); G.join(host, id(0), 'P0', 'd', 1); G.claim(host);
  const ph = [host];
  for (let i = 1; i < n; i++) { const s = G.newState('ABCDEF'); mix([ph[0], s]); G.join(s, id(i), 'P' + i, 'd', 2); ph.push(s); mix(ph); }
  return ph;
}
function mix(ph) { for (const a of ph) for (const b of ph) if (a !== b) for (const d of [a.table, ...Object.values(a.players)]) if (d) G.receive(b, wire(d)); }
const turn = ph => ph.find(s => s.me === ph[0].table.hand.turn);
const go = (ph, type, to) => { const s = turn(ph); assert(G.act(s, type, to), `${s.me} ${type} ${to}`); mix(ph); };
const chips = (ph, i) => G.stack(ph[0], id(i));

test('blinds, turn order, streets and a fold win', () => {
  const ph = world(3); assert(G.deal(ph[0])); mix(ph);
  const h = ph[0].table.hand; assert.deepEqual([ph[0].table.button, h.sb, h.bb, h.turn], [id(0), id(1), id(2), id(0)]);
  assert.equal(G.act(ph[1], 'fold'), null, 'not your turn');
  assert.equal(G.act(ph[0], 'check'), null, 'cannot check facing a bet'); assert.equal(G.act(ph[0], 'raise', 3), null, 'below the minimum raise');
  go(ph, 'call'); go(ph, 'call'); assert.equal(ph[0].table.hand.turn, id(2), 'big blind has the option'); go(ph, 'check');
  assert.equal(ph[0].table.hand.street, 1); assert.equal(ph[0].table.hand.turn, id(1));
  go(ph, 'raise', 10); go(ph, 'fold'); go(ph, 'fold');
  assert.equal(ph[0].table.hand, null); assert.deepEqual([chips(ph, 0), chips(ph, 1), chips(ph, 2)], [98, 104, 98]);
  G.deal(ph[0]); assert.equal(ph[0].table.button, id(1), 'button moves');
});
test('heads up: the button posts the small blind and acts first before the flop, last after', () => {
  const ph = world(2); G.deal(ph[0]); mix(ph); assert.deepEqual([ph[0].table.hand.sb, ph[0].table.hand.turn], [id(0), id(0)]);
  go(ph, 'call'); go(ph, 'check'); assert.equal(ph[0].table.hand.turn, id(1));
});
test('all ins make side pots; ties split with the odd chip left of the button', () => {
  const ph = world(3, { start: 100 });
  ph[0].table.bal = { [id(0)]: 0, [id(1)]: -70, [id(2)]: -40 }; ph[0].table.rev += 10000; mix(ph);
  G.deal(ph[0]); mix(ph); // stacks 100, 30, 60
  go(ph, 'raise', 100); go(ph, 'call'); go(ph, 'call');
  const t = ph[0].table; assert.equal(t.hand.show, 1);
  assert.deepEqual(G.pots(t.hand).map(p => [p.size, p.who.length]), [[90, 3], [60, 2], [40, 1]]);
  assert.equal(G.award(ph[1], [[id(1)], [id(2)]]), null, 'leader only');
  assert(G.award(ph[0], [[id(1)], [id(2)]])); mix(ph);
  assert.deepEqual([chips(ph, 0), chips(ph, 1), chips(ph, 2)], [40, 90, 60]);
  assert(G.undo(ph[0])); assert.equal(ph[0].table.hand.show, 1); assert(G.award(ph[0], [[id(1), id(2), id(0)], [id(0), id(2)]]));
  assert.deepEqual([chips(ph, 0), chips(ph, 1), chips(ph, 2)], [100, 0, 0].map((v, i) => [100, 30, 60][i]));
});
test('rebuy only without cards, rules between hands, leaving folds, leader passes on', () => {
  const ph = world(3); G.deal(ph[0]); mix(ph);
  assert.equal(G.rebuy(ph[1], 'd'), null); assert.equal(G.setRules(ph[0], { sb: 5, bb: 10 }), null);
  G.drop(ph[1], id(1)); G.leave(ph[1], 'd'); mix(ph); assert(ph[0].table.hand.folded.includes(id(1)));
  go(ph, 'fold'); assert.equal(ph[0].table.hand, null);
  assert(G.setRules(ph[0], { sb: 5, bb: 10, start: 500 })); assert.equal(ph[0].table.rules.start, 100, 'buy-in is fixed once play has begun');
  assert(G.rebuy(ph[2], 'd')); G.leave(ph[0], 'd'); mix(ph); assert.equal(G.leader(ph[2]), id(2)); assert(G.claim(ph[2]));
});
test('random games never create or lose chips, and always finish', () => {
  for (let r = 0; r < 300; r++) {
    const n = 2 + (Math.random() * 7 | 0), ph = world(n, { start: 20 + (Math.random() * 80 | 0) }), s = ph[0];
    let bought = n * s.table.rules.start;
    for (let k = 0; k < 8 && G.canDeal(s); k++) {
      G.deal(s); let steps = 0;
      while (s.table.hand) {
        assert(++steps < 500, 'hand does not end');
        const h = s.table.hand;
        if (h.show) { assert(G.award(s, G.pots(h).map(p => p.who.filter(() => Math.random() < .5).concat(p.who[0])))); continue; }
        const who = h.turn, x = Math.random(), rr = G.raiseRange(s, who);
        const ok = x < .15 ? G.act(s, 'fold') : x < .45 && G.canRaise(s, who) ? G.act(s, 'raise', Math.random() < .3 ? rr.max : rr.min) : G.act(s, G.toCall(s, who) ? 'call' : 'check');
        assert(ok, 'legal move refused');
        for (const p of G.seats(s)) assert(G.stack(s, p.id) >= 0);
      }
      assert.equal(G.seats(s).reduce((a, p) => a + G.stack(s, p.id), 0), bought);
    }
    assert.equal(G.results(s).reduce((a, x) => a + x.money, 0), 0);
    const left = new Map(G.results(s).map(x => [x.id, x.money]));
    for (const p of G.settle(s)) { left.set(p.from, left.get(p.from) + p.cents); left.set(p.to, left.get(p.to) - p.cents); }
    assert([...left.values()].every(v => v === 0));
  }
});
import * as C from '../../docs/poker/cards.js';
import { packs } from '../../docs/shared/players.js';
const c = t => t.split(' ').map(x => '23456789TJQKA'.indexOf(x[0]) * 4 + 'shdc'.indexOf(x[1]));
test('hand ranking', () => {
  const order = ['As Kd 9h 7c 3s', '2s 2d 9h 7c 3s', '2s 2d 3h 3c 9s', '2s 2d 2h 7c 3s', 'As 2d 3h 4c 5s', '2s 3d 4h 5c 6s', '2s 4s 6s 8s Ts', '2s 2d 2h 3c 3s', '2s 2d 2h 2c 3s', 'As 2s 3s 4s 5s', 'Ts Js Qs Ks As'].map(x => C.score(c(x)));
  assert.deepEqual([...order].sort((a, b) => a - b), order); assert.equal(new Set(order).size, order.length);
  assert.equal(C.handName(C.score(c('As Ah Kd Kc Ks 2d 3h'))), 'Full house'); assert(C.score(c('As Ah 9d 7c 5s')) > C.score(c('Ad Ac 9h 7s 4s')));
  assert.equal(C.score(c('As Kd Qh Jc Ts 2d 3h')), C.score(c('Ac Ks Qd Jh Td 4s 5h')), 'split');
  assert.equal(new Set(C.shuffle()).size, 52);
});
test('locked cards open only with the right key', async () => {
  const a = await C.newKey(), b = await C.newKey(), box = await C.lock(a.pub, [3, 50]);
  assert.deepEqual(await C.unlock(a.priv, box), [3, 50]); assert.equal(await C.unlock(b.priv, box), null); assert.equal(await C.unlock(a.priv, 'x.y.z'), null);
});
test('virtual cards: the winner is found from the cards once everyone has shown', () => {
  const ph = world(2, { cards: 1 }); assert.equal(G.deal(ph[0]), null, 'needs a deck');
  assert(G.deal(ph[0], { board: c('2s 7d 9h Jc 4s'), hole: { [id(0)]: 'a', [id(1)]: 'b' } })); mix(ph);
  go(ph, 'raise', 100); go(ph, 'call'); const h = ph[0].table.hand; assert.equal(h.show, 1); assert.equal(G.faceUp(h), 5); assert.equal(G.winners(ph[0]), null);
  G.reveal(ph[0], c('As Ad'), 'd'); G.reveal(ph[1], c('Ks Kd'), 'd'); mix(ph);
  assert.deepEqual(G.winners(ph[1]), [[id(0)]]); assert(G.award(ph[0], G.winners(ph[0]))); mix(ph);
  assert.equal(G.stack(ph[1], id(0)), 200); assert.deepEqual(ph[1].table.past[0].hands[id(1)], c('Ks Kd'));
});
test('the leader can name another',()=>{const ph=world(3);assert.equal(G.nominate(ph[1],id(2)),null);assert(G.nominate(ph[0],id(2)));mix(ph);
 assert(ph.every(s=>G.leader(s)===id(2)));assert.equal(G.deal(ph[0]),null);assert(G.deal(ph[2]));});
test('prizes by places: the pool is shared, ties split, and it still settles to zero',()=>{const ph=world(4,{start:100,chip:10}),s=ph[0];
 assert.equal(G.setSplit(s,[100]),null,'only at the end');s.table.bal={[id(0)]:50,[id(1)]:-50,[id(2)]:30,[id(3)]:-30};G.end(s);
 assert.equal(G.setSplit(s,[50,40]),null);assert(G.setSplit(s,[50,30,20]));
 const m=Object.fromEntries(G.results(s).map(r=>[r.id,r.money]));assert.deepEqual([m[id(0)],m[id(2)],m[id(3)],m[id(1)]],[1000,200,-200,-1000]);
 s.table.bal={[id(0)]:0,[id(1)]:0,[id(2)]:0,[id(3)]:0};assert(G.setSplit(s,[67,33]));assert.equal(G.results(s).reduce((a,r)=>a+r.money,0),0);assert(G.results(s).every(r=>r.money===0));
 assert(G.setSplit(s,null));});
test('blinds double after the set minutes, never past the buy-in, and a new game restores them',()=>{const ph=world(2,{up:10,start:100}),s=ph[0];
 assert(G.deal(s,undefined,1000));assert.equal(s.table.rules.bb,2);G.act(s,'fold')||G.act(ph[1],'fold');mix(ph);
 assert(G.deal(s,undefined,1000+9*60000));assert.equal(s.table.rules.bb,2);s.table.hand=null;
 assert(G.deal(s,undefined,1000+10*60000));assert.deepEqual([s.table.rules.sb,s.table.rules.bb],[2,4]);assert(G.clean(s.table));s.table.hand=null;
 G.end(s);G.again(s);assert.deepEqual([s.table.rules.sb,s.table.rules.bb],[1,2]);});
test('the record keeps every hand on every phone, never the cards nobody saw',()=>{const ph=world(3,{cards:1,start:1000});
 const box=Object.fromEntries([0,1,2].map(i=>[id(i),'x']));
 for(let n=1;n<=12;n++){assert(G.deal(ph[0],{board:[1,5,9,13,17],hole:box}));const L=ph[0].table.hand;for(let k=0;k<2;k++)assert(G.act(ph[0],'fold'));assert.equal(ph[0].table.hand,null);G.archive(ph[0]);if(n===12)mix(ph);}
 assert.equal(G.record(ph[0]).length,12);assert.equal(ph[0].table.past.length,5);
 for(const h of Object.values(ph[0].hands)){assert.deepEqual(G.clean(JSON.parse(JSON.stringify(h))),h);assert.equal(h.board.length,0);assert.equal(h.log.length,4);G.receive(ph[2],G.clean(h));}
 assert.equal(G.record(ph[2]).length,12);
 G.undo(ph[0]);assert.equal(G.record(ph[0]).length,11,'an undone hand is not in the record');assert(G.act(ph[0],'fold'));G.archive(ph[0]);assert.equal(G.record(ph[0]).length,12);});
test('chips given to somebody move between hands and never appear or vanish',()=>{const ph=world(3),all=()=>ph.map(s=>[0,1,2].map(i=>G.stack(s,id(i))).join());
 assert(G.gift(ph[1],id(2),30,'d'));assert.equal(G.gift(ph[1],id(2),71,'d'),null,'only 70 left');assert.equal(G.gift(ph[1],id(1),1,'d'),null);mix(ph);assert(G.moveGifts(ph[0]));assert.equal(G.moveGifts(ph[0]),null,'once');mix(ph);
 assert.deepEqual(all(),['100,70,130','100,70,130','100,70,130']);
 assert(G.deal(ph[0]));mix(ph);assert.equal(G.spare(ph[1],id(1)),0,'not while holding cards');assert.equal(G.gift(ph[1],id(0),5,'d'),null);go(ph,'fold');
 assert(G.gift(ph[0],id(1),40,'d'));mix(ph);assert.equal(G.moveGifts(ph[0]),null,'waits for the end of the hand');assert.equal(G.spare(ph[0],id(0)),60);
 go(ph,'fold');assert.deepEqual(all(),['60,109,131','60,109,131','60,109,131']);assert.equal(G.giftList(ph[2]).length,2);
 G.undo(ph[0]);mix(ph);assert.equal(G.stack(ph[0],id(0)),100);go(ph,'fold');assert.equal(all()[1],'60,109,131');
 G.gift(ph[2],id(0),131,'d');mix(ph);G.moveGifts(ph[0]);mix(ph);assert.equal(all()[0],'191,109,0');assert.deepEqual(G.playing(ph[1]),[id(0),id(1)]);G.gift(ph[0],id(2),1,'d');mix(ph);
 G.end(ph[0]);assert.equal(G.stack(ph[0],id(2)),1);assert.equal(G.results(ph[0]).reduce((a,r)=>a+r.money,0),0);G.again(ph[0]);mix(ph);assert.deepEqual(all(),['100,100,100','100,100,100','100,100,100']);});
test('big tables: more packs, no more copies of a card than packs', () => {
  for (const [n, size] of [[2, 1], [22, 1], [23, 2], [48, 2], [49, 3], [60, 3]]) {
    assert.equal(packs.poker(n), size); const d = C.shuffle(packs.poker(n)), count = {};
    assert.equal(d.length, 52 * size); assert(d.length >= 2 * n + 5);
    for (const x of d) count[x] = (count[x] || 0) + 1;
    assert(Object.keys(count).length === 52 && Object.values(count).every(v => v === size));
  }
});
test('five of a kind beats a straight flush and is neither a straight nor a flush', () => {
  const five = C.score(c('As Ah Ad Ac As')), royal = C.score(c('Ts Js Qs Ks As'));
  assert(five > royal); assert.equal(C.handName(five), 'Five of a kind'); assert.equal(C.handName(C.score(c('2s 2s 2s 2s 2s 3d 4h'))), 'Five of a kind');
  assert(C.score(c('3s 3h 3d 3c 3s')) > C.score(c('2s 2h 2d 2c 2s')));
  assert(C.score(c('As Ks 9s 5s 3s')) > C.score(c('Ks Ks 9s 5s 3s')), 'a flush goes by the highest cards');
});
test('sixty players: hands are dealt and the table still fits through the relays', () => {
  const s = G.newState('ABCDEF'); s.table = G.newTable({ cards: 1, start: 1000 });
  for (let i = 0; i < 60; i++) { s.me = null; G.join(s, id(i), 'P' + i, 'd', i + 1); }
  s.me = id(0); G.claim(s); let most = 0;
  const check = () => { const json = JSON.stringify(s.table); most = Math.max(most, json.length); const a = G.clean(JSON.parse(json)); assert.deepEqual(G.clean(JSON.parse(JSON.stringify(a))), a); assert.equal(a.past.length, s.table.past.length); };
  const hole = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [id(i), 'x'.repeat(130)])); // as long as a locked pair
  for (let n = 0; n < 8; n++) {
    assert(G.deal(s, { board: [1, 5, 9, 13, 17], hole })); check();
    for (let i = 0; i < 2000 && s.table.hand && !s.table.hand.show; i++) { assert(G.act(s, G.toCall(s, s.table.hand.turn) ? 'call' : 'check')); check(); }
    const h = s.table.hand; assert(G.award(s, G.pots(h).map(p => p.who))); check(); G.archive(s);
  }
  assert.equal(G.record(s).length, 8); assert(most < 55000, String(most));
  console.log(`poker 60 players: largest ${most} bytes, ${s.table.past.length} past hands kept, prev ${s.table.prev ? 'kept' : 'left out'}`);
});
