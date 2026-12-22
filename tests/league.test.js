import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { League, Player, Person, scoreError } from '../js/models.js';
import { restoreResults, saveResults, clearResults, debounce } from '../js/storage.js';

const data=JSON.parse(readFileSync(new URL('../data/league.json',import.meta.url)));
const fresh=()=>new League(data);
const simple=()=>new League({teams:[
  {id:'a',name:'A',short:'A'},{id:'b',name:'B',short:'B'},{id:'c',name:'C',short:'C'}],
  players:[],matches:[
  {id:'1',round:1,homeId:'a',awayId:'b',homeScore:null,awayScore:null},
  {id:'2',round:2,homeId:'a',awayId:'c',homeScore:null,awayScore:null},
  {id:'3',round:3,homeId:'b',awayId:'c',homeScore:null,awayScore:null}]});
test('8 teams, 40 players, 28 unique fixtures, 12 played',()=>{
  const league=fresh();
  assert.equal(league.teams.length,8);
  assert.equal(league.players.length,40);
  assert.equal(league.matches.length,28);
  assert.equal(league.played.length,12);
  assert.equal(new Set(league.matches.map(m=>[m.homeId,m.awayId].sort().join(':'))).size,28);
  for(const team of league.teams) assert.equal(league.matches.filter(m=>m.homeId===team.id||m.awayId===team.id).length,7);
});
test('players inherit from Person',()=>{const player=fresh().players[0];assert.ok(player instanceof Player);assert.ok(player instanceof Person);});
test('win = 3; draw = 1 each; loss = 0',()=>{
  const league=simple();league.setResult('1',2,1);league.setResult('2',0,0);
  const a=league.standings().find(row=>row.team.id==='a'),b=league.standings().find(row=>row.team.id==='b');
  assert.deepEqual([a.played,a.won,a.drawn,a.lost,a.gf,a.ga,a.gd,a.points],[2,1,1,0,2,1,1,4]);
  assert.equal(b.points,0);
});
test('edit replaces a previous score, no duplication',()=>{
  const league=simple();league.setResult('1',3,0);league.setResult('1',0,2);
  const [b,a]=[league.standings().find(r=>r.team.id==='b'),league.standings().find(r=>r.team.id==='a')];
  assert.deepEqual([a.played,a.points,a.gf,a.ga],[1,0,0,2]);
  assert.deepEqual([b.played,b.points,b.gf,b.ga],[1,3,2,0]);
});
test('sorting prioritizes points, then goal difference, then goals for',()=>{
  const league=simple();league.setResult('1',3,0);league.setResult('2',1,2);league.setResult('3',2,0);
  assert.deepEqual(league.standings().map(r=>r.team.id),['a','b','c']);
  const league2=simple();league2.setResult('1',2,1);league2.setResult('2',2,3);league2.setResult('3',1,0);
  assert.deepEqual(league2.standings().map(r=>r.team.id),['a','c','b']);
});
test('statistics reconcile with standings',()=>{
  const league=fresh(),stats=league.stats(),rows=league.standings();
  assert.equal(rows.reduce((a,r)=>a+r.gf,0),stats.goals);
  assert.equal(rows.reduce((a,r)=>a+r.ga,0),stats.goals);
  assert.equal(stats.homeWins+stats.awayWins+stats.draws,stats.played);
  assert.equal(rows.reduce((a,r)=>a+r.points,0),3*(stats.homeWins+stats.awayWins)+2*stats.draws);
});
test('invalid scores rejected and valid zeros allowed',()=>{
  const league=simple();
  for(const value of [-1,31,0.5,NaN,Infinity,null,'1']) assert.throws(()=>league.setResult('1',value,1));
  assert.throws(()=>league.setResult('missing',1,1));
  assert.ok(scoreError(''));assert.ok(scoreError('-1'));assert.ok(scoreError('1.5'));
  assert.equal(scoreError('0'),'');assert.equal(scoreError('30'),'');
  league.setResult('1',0,0);assert.equal(league.played.length,1);
});
test('invalid references, same-team fixture, partial score rejected',()=>{
  for(const match of [{homeId:'a',awayId:'a',homeScore:null,awayScore:null},{homeId:'a',awayId:'x',homeScore:null,awayScore:null},{homeId:'a',awayId:'b',homeScore:1,awayScore:null}]){
    assert.throws(()=>new League({teams:[{id:'a'},{id:'b'}],players:[],matches:[{id:'1',...match}]}));
  }
});
test('localStorage saves and restores edited scores and resets',()=>{
  const mock=new Map();
  globalThis.localStorage={getItem:k=>mock.get(k)??null,setItem:(k,v)=>mock.set(k,v),removeItem:k=>mock.delete(k)};
  const league=fresh();league.setResult('m13',4,2);saveResults(league);
  const recovered=fresh();restoreResults(recovered);assert.equal(recovered.match('m13').homeScore,4);
  assert.deepEqual(recovered.stats(),league.stats());
  clearResults();assert.equal(mock.size,0);
});
test('corrupt storage is rejected before applying records',()=>{
  globalThis.localStorage={getItem:()=>JSON.stringify([{id:'m13',homeScore:1,awayScore:0},{id:'m14',homeScore:-1,awayScore:2}])};
  const league=fresh();assert.throws(()=>restoreResults(league));assert.equal(league.match('m13').played,false);
});
test('debounce closure keeps latest call',async()=>{
  const seen=[];const run=debounce(x=>seen.push(x),10);run(1);run(2);await new Promise(r=>setTimeout(r,30));assert.deepEqual(seen,[2]);
});

test('Real Madrid leads the starting simulated season',()=>{const leader=fresh().standings()[0];assert.equal(leader.team.id,'real-madrid');assert.equal(leader.points,9);assert.equal(leader.played,3);});
