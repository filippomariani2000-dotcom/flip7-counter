import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../../docs/chips/game.js';
const abc='abcdefghijklmnopqrstuvwxyz234567';
const id=i=>'player'+abc[i>>5]+abc[i&31];
function world(n){const ph=[];const first=G.newState('ABCDEF');first.room=G.roomDoc();G.join(first,id(0),'P0','d0',1);G.claim(first,'d0');G.openRules(first,{max:1000},'d0');ph.push(first);
 for(let i=1;i<n;i++){const s=G.newState('ABCDEF');copy(ph[0],s);G.join(s,id(i),'P'+i,'d'+i,5);copy(s,ph[0]);ph.push(s);}
 mix(ph);return ph;}
const copy=(a,b)=>{for(const d of [a.room,...Object.values(a.players)])G.receive(b,G.clean(JSON.parse(JSON.stringify(d))));};
const mix=ph=>{for(const a of ph)for(const b of ph)if(a!==b)copy(a,b);};
test('20 phones trading out of order never lose a chip and never go negative',()=>{
 const ph=world(20);let bought=0;const old=[];
 for(let k=0;k<6000;k++){const i=Math.random()*20|0,s=ph[i],r=Math.random();
  if(r<.5)G.send(s,id(Math.random()*20|0),1+(Math.random()*15|0),'d'+i);
  else if(r<.53){if(G.buy(s,10,'d'+i))bought+=10;}
  else{const o=ph[Math.random()*20|0];const d=structuredClone(o.players[id(Math.random()*20|0)]);old.push(d);G.receive(s,G.clean(structuredClone(old[Math.random()*old.length|0])));G.receive(s,G.clean(d));}
  assert(G.chips(s,id(i))>=0);}
 mix(ph);const t=G.table(ph[0]);assert.equal(t.reduce((a,r)=>a+r.chips,0),400+bought);
 assert.equal(t.reduce((a,r)=>a+r.bought,0),bought);for(const s of ph)assert.deepEqual(G.table(s),t);});
test('limits',()=>{const ph=world(20),s=ph[3];assert.equal(G.send(s,id(1),21,'d3'),null);assert.equal(G.send(s,id(3),1,'d3'),null);assert.equal(G.send(s,id(1),-1,'d3'),null);assert.equal(G.buy(s,15,'d3'),null);
 const full=world(60)[0],x=G.newState('ABCDEF');copy(full,x);assert.equal(G.MAX_PLAYERS,60);assert.equal(G.join(x,id(60),'late','z',9),null);});
test('only the leader ends; a random player follows a leader who leaves; all agree',()=>{const heirs=new Set();
 for(let r=0;r<40;r++){const ph=world(5);for(let i=0;i<5;i++){const p=ph[0].players[id(i)];}
  assert.equal(G.finish(ph[1]),null);assert(ph.every(s=>G.leader(s)===id(0)));
  G.leave(ph[0],'d0');mix(ph);const l=G.leader(ph[1]);assert.notEqual(l,id(0));assert(ph.every(s=>G.leader(s)===l));heirs.add(l);
  const h=ph.find(s=>s.me===l);G.claim(h,'d'+ph.indexOf(h));mix(ph);assert(ph.every(s=>G.leader(s)===l));
  G.takeOver(ph[0],id(0),'d0');mix(ph);assert(ph.every(s=>G.leader(s)===l),'returning founder is ordinary');
  assert(G.finish(h));mix(ph);assert(ph.every(s=>s.room.end));assert.equal(G.buy(ph[2],10,'d2'),null);
  assert(G.again(h));mix(ph);assert(ph.every(s=>G.chips(s,id(2))===20&&!s.room.end));}});
test('bad documents are refused or cleaned',()=>{for(const d of [null,{},{id:'x'},{id:'room',g:-1},{id:id(1),rev:1,g:1.5}])assert.equal(G.clean(d),null);
 assert.deepEqual(G.clean({id:id(1),rev:1,g:1,sent:{[id(2)]:-5,__proto__:4,x:3},bought:'9'}).sent,{});});
test('requests: only approval moves chips, once, whatever the message order',()=>{const ph=world(3),[a,b]=ph;
 assert(G.ask(a,id(1),7,'d0'));mix(ph);assert.equal(G.asked(ph[2],id(0),id(1)),7);assert.equal(G.chips(b,id(1)),20);
 const [r]=G.requests(b);assert.equal(G.answer(b,r.from,r.k+1,'give','d1'),null);assert(G.answer(b,r.from,r.k,'give','d1'));assert.equal(G.answer(b,r.from,r.k,'give','d1'),null);
 mix(ph);mix(ph);assert(ph.every(s=>G.chips(s,id(0))===27&&G.chips(s,id(1))===13&&!G.requests(s).length));
 G.ask(a,id(1),50,'d0');mix(ph);assert.equal(G.answer(b,id(0),G.requests(b)[0].k,'give','d1'),null);assert(G.answer(b,id(0),G.requests(b)[0].k,'no','d1'));mix(ph);assert.equal(G.asked(a,id(0),id(1)),0);
 G.ask(a,id(1),2,'d0');mix(ph);G.ask(a,id(1),0,'d0');mix(ph);assert.equal(G.requests(b).length,0);
 G.ask(a,id(1),2,'d0');G.finish(a);mix(ph);G.again(a);mix(ph);assert(ph.every(s=>!G.requests(s).length&&G.chips(s,id(0))===20));});
test('double and ask back',()=>{const ph=world(2),[a,b]=ph;
 G.ask(a,id(1),11,'d0');mix(ph);assert.equal(G.answer(b,id(0),1,'double','d1'),null);assert(G.answer(b,id(0),1,'back','d1'));mix(ph);
 assert.equal(G.asked(a,id(0),id(1)),0);assert.deepEqual(G.requests(a).map(r=>[r.n,r.back]),[[11,true]]);assert.equal(G.chips(a,id(0)),20);
 assert(G.answer(a,id(1),1,'double','d0')===null);assert(G.answer(a,id(1),1,'no','d0'));mix(ph);
 G.ask(a,id(1),10,'d0');mix(ph);assert(G.answer(b,id(0),2,'double','d1'));mix(ph);assert(ph.every(s=>G.chips(s,id(0))===40&&G.chips(s,id(1))===0));});
test('history and total: every movement once, on every phone',()=>{const ph=world(3),[a,b]=ph;
 G.send(a,id(1),3,'d0');G.buy(b,10,'d1');mix(ph);G.ask(a,id(1),2,'d0');mix(ph);G.answer(b,id(0),1,'double','d1');mix(ph);mix(ph);
 for(const s of ph){assert.deepEqual(G.history(s).map(m=>m.n).sort((x,y)=>x-y),[3,4,10]);assert.equal(G.total(s),70);}
 G.finish(a);mix(ph);G.again(a);mix(ph);assert(ph.every(s=>!G.history(s).length&&G.total(s)===60));});
test('money adds up to zero and the payments even everybody out',()=>{
 for(let r=0;r<200;r++){const ph=world(2+Math.random()*9|0),n=ph.length,s=ph[0];
  for(let k=0;k<40;k++){const i=Math.random()*n|0;if(Math.random()<.1)G.buy(ph[i],10,'d'+i);else G.send(ph[i],id(Math.random()*n|0),1+(Math.random()*12|0),'d'+i);mix(ph);}
  if(r%3===0){G.leave(ph[n-1],'d');mix(ph);}
  const rows=G.table(s),left=new Map(rows.map(x=>[x.id,G.money(s,x.id)]));assert.equal([...left.values()].reduce((a,b)=>a+b,0),0);
  const pays=G.settle(s);assert(pays.length<rows.length);
  for(const p of pays){assert(p.cents>0&&left.get(p.from)<0&&left.get(p.to)>0);left.set(p.from,left.get(p.from)+p.cents);left.set(p.to,left.get(p.to)-p.cents);}
  assert([...left.values()].every(v=>v===0));}});
test('rules: limits, double beyond the limit, start and chip value, leader only',()=>{
 const s0=G.newState('ABCDEF');s0.room=G.roomDoc();G.join(s0,id(0),'A','d0',1);G.claim(s0,'d0');assert(G.openRules(s0,{chip:25,start:50,min:2,max:6},'d0'));
 const s1=G.newState('ABCDEF');copy(s0,s1);G.join(s1,id(1),'B','d1',5);copy(s1,s0);const ph=[s0,s1];
 assert.equal(G.chips(s1,id(1)),50);assert.equal(G.ask(s1,id(0),1,'d1'),null);assert.equal(G.ask(s1,id(0),7,'d1'),null);
 assert(G.ask(s1,id(0),6,'d1'));mix(ph);assert(G.answer(s0,id(1),1,'double','d0'));mix(ph);assert.equal(G.money(s1,id(1)),12*25);
 assert.equal(G.setLimits(s1,1,9,'d1'),null);assert.equal(G.setLimits(s0,5,4,'d0'),null);assert(G.setLimits(s0,3,9,'d0'));mix(ph);
 assert(G.send(s1,id(0),12,'d1'));assert(G.ask(s1,id(0),9,'d1'));assert.deepEqual([G.rules(s1).chip,G.rules(s1).start,G.rules(s1).min,G.rules(s1).max],[25,50,3,9]);
 G.leave(s0,'d0');mix(ph);G.claim(s1,'d1');assert.equal(G.rules(s1).max,9);assert(G.setLimits(s1,1,2,'d1'));});
test('a game saved before the rules existed gets the defaults',()=>{const s=G.newState('ABCDEF');assert.deepEqual([G.rules(s).chip,G.rules(s).start,G.rules(s).min,G.rules(s).max],[10,20,1,4]);});
test('the leader can name another, who can name back',()=>{const ph=world(3),[a,b,c]=ph;
 assert.equal(G.nominate(b,id(2),'d1'),null);assert(G.nominate(a,id(2),'d0'));mix(ph);assert(ph.every(s=>G.leader(s)===id(2)));assert(G.finish(a)===null);
 assert(G.nominate(c,id(0),'d2'));mix(ph);assert(ph.every(s=>G.leader(s)===id(0)));
 G.nominate(a,id(1),'d0');mix(ph);G.leave(b,'d1');mix(ph);assert(ph.every(s=>G.leader(s)!==id(1)));});
