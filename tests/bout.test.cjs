'use strict';
// Run with node --test tests/bout.test.cjs. No browser or packages required.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const noop = () => {};
const box = vm.createContext({
  Math: Object.create(Math),
  UI: {battle: noop, float: noop, flash: noop, results: noop, pause: noop},
  renderer: {}, lostContext: false,
  Sound: new Proxy({}, {get: () => noop}),
  localStorage: {setItem: noop}
});
for (const file of ['engine', 'boxer', 'renderer', 'ai', 'storage', 'input', 'game']) {
  const js = readFileSync(join(__dirname, '../js', file+'.js'), 'utf8');
  vm.runInContext(js, box, {filename: file+'.js'});
}
const {Bout, Store, Input, STEP, Pose, handPath} = vm.runInContext('({Bout, Store, Input, STEP, Pose, handPath})', box);
const advance = (g, n) => { for (let i=0; i<n; i++) g.tick(STEP); };
function reach(g, phase, seconds) {
  for (let i=0; i<seconds/STEP && g.phase!==phase; i++) g.tick(STEP);
  assert.equal(g.phase, phase);
}
function fight(mode='match', difficulty='easy') {
  box.Math.random = () => .5;
  Store.data.difficulty = difficulty;
  const g = new Bout();
  g.start(mode, 1);
  reach(g, 'fight', 3);
  return g;
}
// Feed a real attack to the damage resolver. Choose health and the random
// draw separately, so tests for rare KOs are reproducible.
function hit(g, {attacker=0, type=0, body=false, block=false, hp=.01, roll=.5}={}) {
  const a = g.fighters[attacker], b = g.fighters[1-attacker];
  a.energy = 100;
  assert.ok(a.attack(type, body, b));
  b.hp = hp;
  b.blocking = block;
  b.blockAge = .5;
  box.Math.random = () => roll;
  g.land(a,b,a.punch);
}
test('three exact three-minute rounds, full HP after skipped and complete breaks', () => {
  const g = fight();
  for (let round=1; round<=3; round++) {
    assert.equal(g.round, round);
    assert.equal(g.left, 180);
    assert.equal(g.scores.length, round-1);
    for (const f of g.fighters) {
      assert.equal(f.hp, 100);
      assert.equal(f.downs, 0);
      assert.equal(f.round.kd, 0);
      f.hp = 5;
      f.downs = 3;
    }
    g.ai.think = noop;
    advance(g, 21600-1);
    assert.equal(g.phase, 'fight');
    assert.ok(Math.abs(g.left-STEP)<1e-10);
    advance(g,1);
    if (round === 3) break;
    assert.equal(g.phase,'rest');
    if (round === 1) g.nextRound();
    else reach(g,'intro',31);
    reach(g,'fight',3);
  }
  assert.equal(g.phase,'finish');
  assert.equal(g.scores.length,3);
  assert.equal(g.verdict,'Draw');
  reach(g,'result',4);
});
for (const side of [0,1]) for (const level of ['easy','difficult']) {
  test(level+' attacker '+side+' needs five downs per round despite cumulative damage', () => {
    const g = fight('match', level);
    const a = g.fighters[side], b = g.fighters[1-side];
    for (let round=1; round<=2; round++) {
      for (let i=1; i<=5; i++) {
        b.total.taken = 999;
        b.round.taken = 499;
        hit(g, {attacker:side, type:4, roll:i===5 ? 0 : .99999});
        assert.equal(b.downs,i);
        assert.equal(a.round.kd,i);
        assert.equal(a.total.kd,(round-1)*4+i);
        if (i===5) break;
        assert.equal(g.phase,'count');
        assert.equal(g.need,14+2*i);
        if (!b.bot) for (let j=0; j<g.need; j++) g.mash();
        reach(g,'rise',10);
        reach(g,'fight',2);
        if (round===1 && i===4) {
          g.endRound();
          g.nextRound();
          reach(g,'fight',3);
          assert.equal(b.hp,100);
          assert.equal(b.downs,0);
          break;
        }
      }
    }
    assert.equal(g.winner,side);
    assert.equal(g.verdict,'TKO • Five knockdowns');
    assert.ok(g.replay);
    reach(g,'result',5);
    assert.equal(a.total.kd,9);
  });
}
test('a clean head hook or uppercut causing a down has a 1/200 KO chance for either side', () => {
  for (const attacker of [0,1]) for (const type of [2,3,4]) {
    const ko = fight();
    hit(ko,{attacker,type,roll:.004999});
    assert.equal(ko.verdict,'KO • Power punch');
    assert.equal(ko.winner,attacker);
    assert.ok(ko.replay);
    const ordinary = fight();
    hit(ordinary,{attacker,type,roll:.005});
    assert.equal(ordinary.phase,'count');
  }
  for (const opt of [{type:0},{type:1},{type:2,body:true},{type:4,block:true}]) {
    const g = fight();
    hit(g,{...opt,roll:0});
    assert.equal(g.phase,'count');
  }
  const healthy = fight();
  hit(healthy,{type:4,hp:100,roll:0});
  assert.equal(healthy.phase,'fight');
});
test('missing the ten-count still loses by KO, and pause freezes the count', () => {
  const g = fight();
  hit(g,{attacker:1});
  g.pause();
  advance(g,1200);
  assert.equal(g.count,0);
  g.resume();
  advance(g,1199);
  assert.equal(g.phase,'count');
  advance(g,1);
  assert.equal(g.verdict,'KO');
  assert.equal(g.winner,1);
});
test('sparring stays live at minimum health, with no knockdowns or time limit', () => {
  const g = fight('spar');
  hit(g,{type:4,roll:0});
  assert.equal(g.fighters[1].hp,1);
  assert.equal(g.fighters[1].downs,0);
  g.ai.think = noop;
  advance(g,22000);
  assert.equal(g.phase,'fight');
  assert.equal(g.fighters[1].hp,100);
});
test('interpolating footwork, turns and punches does not alter game state', () => {
  const g = fight(), pose = new Pose(), [f,b] = g.fighters;
  assert.ok(f.attack(3,false,b));
  f.punch.t = .2;
  handPath(f.punch);
  f.yaw = Math.PI-.1;
  pose.capture(f);
  f.yaw = -Math.PI+.1;
  f.x = 2;
  f.punch.t = .3;
  handPath(f.punch);
  const before = JSON.stringify(f), sample = pose.sample(f,.5);
  assert.equal(sample.x,1);
  assert.ok(Math.abs(sample.yaw-Math.PI)<1e-9);
  assert.equal(sample.punch.t,.25);
  assert.equal(JSON.stringify(f),before);
});
