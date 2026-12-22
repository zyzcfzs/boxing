'use strict';
const ROUND_TIME = 180, REST_TIME = 30, ROUNDS = 3, STEP = 1/120, LIMIT = 2.84;
const DOWN_LIMIT = 5, PUNCH_KO_CHANCE = 1/200;
const accuracy = s => s.thrown ? Math.round(100*s.landed/s.thrown) : 0;
const clock = t => Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2, '0');
const timers = ['cool', 'stun', 'flinch', 'breakTime', 'counter', 'slip', 'slipCD', 'comboTime', 'hurt', 'stepTime', 'feint'];

// Independent preferences for effective damage, clean volume, and defense.
// Round scores are always [player, bot] for each judge.
const JUDGES = [
  s => s.damage+.72*s.head+.3*s.counters,
  s => 2.6*s.landed+.3*s.damage+.13*s.thrown+.5*s.body,
  s => .46*s.damage+1.3*s.landed+1.65*s.counters+.62*s.dodges+.22*s.blocks+.035*accuracy(s)
];
function judgeRound(a, b) {
  return JUDGES.map(value => {
    const diff = a.kd-b.kd, margin = value(a)-value(b);
    if (!diff && abs(margin) < .001) return [10, 10];
    const loser = max(7, 9-abs(diff));
    return (diff || margin) > 0 ? [10, loser] : [loser, 10];
  });
}
function totals(cards) {
  const out = [[0, 0], [0, 0], [0, 0]];
  for (const row of cards) for (let i = 0; i < 3; i++) {
    out[i][0] += row[i][0];
    out[i][1] += row[i][1];
  }
  return out;
}
function decision(cards) {
  let p = 0, b = 0;
  for (const [x, y] of totals(cards)) {
    if (x > y) p++;
    if (x < y) b++;
  }
  if (max(p, b) < 2) return [-1, 'Draw'];
  const label = max(p, b) === 3 ? 'Unanimous' : min(p, b) === 1 ? 'Split' : 'Majority';
  return [p > b ? 0 : 1, label+' decision'];
}
// Bout owns the match state. Its tick function always receives STEP, regardless of display refresh.
class Bout {
  constructor() {
    this.phase = 'menu';
    this.paused = false;
    this.fighters = [];
    this.time = 0;
    this.shake = this.impact = 0;
  }
  start(mode, opponent) {
    // Fresh bouts draw a uniform opponent. Explicit rematches and restarts keep the pairing.
    const player = Store.data.boxer;
    if (opponent == null || opponent === player) {
      opponent = (player + 1 + Math.floor(Math.random()*(ROSTER.length-1))) % ROSTER.length;
    }
    this.mode = mode;
    this.level = Store.data.difficulty;
    this.paused = false;
    this.fighters = [new Fighter(Store.data.boxer), new Fighter(opponent, true)];
    this.replay = null;
    this.round = 1;
    this.elapsed = 0;
    this.scores = [];
    this.winner = -1;
    this.verdict = '';
    this.shake = this.impact = 0;
    this.begin();
  }
  begin() {
    this.ai = new Coach(this.level);
    this.roundTicks = 0;
    this.left = ROUND_TIME;
    this.lastStrike = this.fallen = null;
    this.count = this.taps = this.need = 0;
    this.place();
    this.phase = 'intro';
    this.delay = 2.42;
    this.rang = false;
    for (const f of this.fighters) {
      f.hp = 100;
      f.downs = 0;
      f.round = blankStats();
    }
    UI.battle();
    Sound.audience(this.mode === 'match' ? .127 : .009);
  }
  place() {
    // Re-center the camera with the fighters after a count. Otherwise a
    // knockdown near the ropes can trigger a rapid half-turn on restart.
    renderer.cam = Math.PI+1.01;
    for (const f of this.fighters) {
      f.resetPose();
      f.x = 0;
      f.yaw = f.bot ? 0 : Math.PI;
      f.z = f.bot ? -.82 : .82;
    }
    Input.clear();
  }
  pause() {
    if (this.paused || ['menu', 'result', 'finish'].includes(this.phase)) return;
    this.paused = true;
    Input.clear();
    Sound.audience(0);
    UI.pause();
  }
  resume() {
    if (!this.paused || lostContext) return;
    this.paused = false;
    Input.clear();
    UI.battle();
    Sound.audience(this.mode === 'match' ? .127 : .009);
  }
  quit() {
    this.paused = false;
    this.phase = 'menu';
    this.fighters = [];
    Input.clear();
    Sound.audience(0);
    UI.home();
  }
  // Update continuous effects before consuming new commands on this tick.
  maintain(f, dt) {
    for (const k of timers) f[k] = max(0, f[k]-dt);
    if (!f.comboTime) f.combo = 0;
    if (!f.cool && !f.punch) {
      const rate = 11.8+(f.info.stats[2]-80)*.21;
      f.energy = min(100, f.energy+dt*rate*(f.blocking ? .42 : 1));
    }
    if (this.mode === 'spar' && !f.hurt) f.hp = min(100, f.hp+dt*4.8);
    f.guard = mix(f.guard, +f.blocking, 1-Math.exp(-dt*24));
  }
  move(f, opponent, forward, side, guard, dt) {
    const face = atan2(opponent.x-f.x, opponent.z-f.z);
    // Commit to the attack line after wind-up. Circling can now evade a shot.
    if (!f.punch || f.punch.t < f.punch.spec.load*.66) f.yaw = face;
    f.blocking = !!(guard && f.ready && f.slip === 0 && f.energy > 0);
    f.blockAge = f.blocking ? f.blockAge+dt : 0;
    const speed = (1.21+(f.info.stats[1]-80)*.008)*(1-f.fatigue*.37)*
      (f.stun || f.breakTime ? .14 : f.punch ? .24 : f.blocking ? .56 : 1)/max(1, hypot(forward, side));
    const dx = (sin(face)*forward+cos(face)*side)*speed, dz = (cos(face)*forward-sin(face)*side)*speed;
    f.moveX = mix(f.moveX, dx, dt*16);
    f.moveZ = mix(f.moveZ, dz, dt*16);
    f.x += (f.moveX-sin(face)*f.push)*dt;
    f.z += (f.moveZ-cos(face)*f.push)*dt;
    f.push *= Math.exp(-dt*10);
    f.speed = hypot(f.moveX, f.moveZ);
    f.step += dt*(5+f.speed*6);
    if (f.speed > .4 && !f.stepTime) {
      Sound.step();
      f.stepTime = .35;
    }
  }
  separate() {
    const [a, b] = this.fighters;
    for (let i = 0; i < 3; i++) {
      const dx = b.x-a.x, dz = b.z-a.z, d = hypot(dx, dz) || .001;
      const push = max(0, .724-d)/d*.5;
      const ax = a.x-dx*push, az = a.z-dz*push, bx = b.x+dx*push, bz = b.z+dz*push;
      a.x = clamp(ax, -LIMIT, LIMIT);
      a.z = clamp(az, -LIMIT, LIMIT);
      b.x = clamp(bx, -LIMIT, LIMIT);
      b.z = clamp(bz, -LIMIT, LIMIT);
      // Only a rope can keep an already separated pair too close.
      if (ax === a.x && az === a.z && bx === b.x && bz === b.z) break;
    }
  }
  punch(a, b, dt) {
    const p = a.punch;
    if (!p) return;
    const s = p.spec, hit = s.load+s.travel, end = hit+s.active;
    const past = p.t;
    p.t += dt*p.speed;
    handPath(p);
    if (past < s.load && p.t >= s.load) Sound.swish();
    if (!p.resolved && p.t >= hit && p.t <= end) {
      // Oriented head and chest ellipsoids expanded by the padded glove radius.
      const x = a.x+cos(a.yaw)*p.x+sin(a.yaw)*p.z;
      const z = a.z-sin(a.yaw)*p.x+cos(a.yaw)*p.z;
      const dx = x-b.x, dz = z-b.z, body = p.body;
      const lateral = dx*cos(b.yaw)-dz*sin(b.yaw)-(body ? b.lean*.23 : b.lean);
      const depth = dx*sin(b.yaw)+dz*cos(b.yaw)-(body ? .044 : .126);
      const height = p.y-(body ? b.torsoHeight : b.headHeight);
      const contact = (lateral/(body ? .286 : .222))**2+(depth/(body ? .239 : .227))**2+(height/(body ? .315 : .245))**2 <= 1;
      if (contact) {
        p.resolved = true;
        this.land(a, b, p);
        return;
      }
      if (b.duck > .31 && hypot(dx, dz) < .52) p.slipped = true;
    }
    if (p.t > end && !p.resolved) {
      p.resolved = true;
      a.missed++;
      a.combo = 0;
      if (p.slipped) {
        b.stat('dodges');
        b.counter = .73+(b.id === 4 ? .21 : 0);
        UI.float(b, 'SLIP', true);
      }
    }
    if (p.t >= end+s.recover) a.punch = null;
  }
  land(a, b, p) {
    const s = p.spec, stats = b.info.stats;
    const block = b.blocking && b.breakTime <= 0;
    const perfect = block && b.blockAge < .142+(b.id === 4 ? .045 : 0);
    const chain = a.comboTime > 0 ? a.combo : 0;
    const heavy = p.type > 1 || p.bonus;
    const damage = s.damage*.66*p.power*(1+(a.info.stats[0]-80)*.012)*(1-(stats[4]-80)*.008)
      *(p.body ? .72 : 1)*(a.bot ? this.ai.cfg.power : 1)*(1+min(.18, chain*.045))*(p.bonus ? 1.26 : 1);
    let hurt = damage;
    if (block) {
      b.stat('blocks');
      a.combo = 0;
      hurt *= perfect ? 0 : (p.body ? .36 : .16)*(1+b.fatigue*.5)*(1-(stats[3]-80)*.015);
      b.energy = max(0, b.energy-(perfect ? 2 : (s.cost*.93+2)*(p.body ? 1.55 : 1)*(1-(stats[3]-80)*.012)));
      if (perfect) b.counter = .68+(b.id === 4 ? .25 : 0);
      UI.float(b, perfect ? 'PERFECT' : b.energy ? 'BLOCK' : 'GUARD BREAK', true);
    } else {
      a.stat('landed');
      a.stat(p.body ? 'body' : 'head');
      if (p.bonus) a.stat('counters');
      a.combo = chain+1;
      a.comboTime = 1.26;
      if (a.combo === 2) a.stat('combos');
      a.total.best = max(a.combo, a.total.best);
      a.round.best = max(a.combo, a.round.best);
      b.combo = 0;
      b.energy = max(0, b.energy-(p.body ? damage*2.25 : damage*.21));
      b.flinch = heavy ? .205 : .13;
      b.snap = s.side;
      if (!p.body && (hurt >= 8.6 || b.hp < 25 && heavy || a.combo >= 4)) {
        b.stun = .44+(heavy ? .23 : 0);
        b.punch = null;
      }
      UI.float(b, (p.bonus ? 'COUNTER  ' : '')+'−'+hurt.toFixed(1)+(p.body ? '  BODY' : ''), false);
      this.impact = heavy ? 1 : .35;
      this.shake = heavy ? .038 : .013;
      UI.flash(heavy, b.bot);
    }
    if (b.energy <= 0) {
      b.blocking = false;
      b.breakTime = 1.12;
      b.punch = null;
      b.cool = .21;
    } else b.cool = max(b.cool, p.body ? .87 : .35);
    b.push = block ? .28 : heavy ? 1.13 : .55;
    b.hurt = 1.85;
    a.stat('damage', hurt);
    b.stat('taken', hurt);
    b.hp = max(this.mode === 'spar' ? 1 : 0, b.hp-hurt);
    Sound.impact(block, heavy && !block);
    if (this.mode === 'match' && b.hp <= 0) {
      // Resolve the punch exactly once, independently of frame rate and replay.
      this.lastStrike = {...p};
      this.knockdown(a, b, !block && !p.body && p.type >= 2);
    }
  }
  knockdown(a, b, powerHeadShot=false) {
    a.stat('kd');
    b.downs++;
    const winner = a.bot ? 1 : 0;
    if (b.downs >= DOWN_LIMIT) {
      this.finish(winner, 'TKO • Five knockdowns');
      return;
    }
    if (powerHeadShot && Math.random() < PUNCH_KO_CHANCE) {
      this.finish(winner, 'KO • Power punch');
      return;
    }
    this.fallen = b;
    this.phase = 'count';
    this.count = 0;
    this.taps = 0;
    this.need = 14+2*b.downs;
    // Ordinary CPU knockdowns always allow a recovery. Even the fourth
    // rise completes before ten, so a random tap rate cannot produce a KO.
    if (b.bot) this.riseTime = (this.level === 'easy' ? 5.3 : 4.3)+.8*(b.downs-1)+Math.random()*1.4;
    for (const f of this.fighters) { f.resetPose(); }
    this.ai.state = b.bot ? 'knocked down' : 'idle';
    Input.clear();
    UI.battle();
  }
  mash() { if (this.phase === 'count' && !this.fallen.bot && !this.paused) this.taps++; }
  countTick(dt) {
    const b = this.fallen, old = this.count;
    this.count += dt;
    b.fall = min(1, this.count/1.03);
    if (Math.floor(old) !== Math.floor(this.count)) Sound.hit(215, 135, .32, .16);
    if (b.bot) this.taps = Math.floor(this.need*clamp((this.count-.65)/(this.riseTime-.65)));
    if (this.taps >= this.need && this.count >= 3 && this.count <= 10) {
      this.phase = 'rise';
      this.delay = 1.35;
      b.hp = max(26, 49-b.downs*5);
      b.energy = max(38, b.energy);
      UI.battle();
    } else if (this.count >= 10) this.finish(b.bot ? 0 : 1, 'KO');
  }
  endRound() {
    const [a, b] = this.fighters;
    this.scores.push(judgeRound(a.round, b.round));
    if (this.round === ROUNDS) {
      this.finish(...decision(this.scores));
      return;
    }
    Sound.bell();
    Input.clear();
    this.phase = 'rest';
    this.delay = REST_TIME;
    for (const f of this.fighters) f.resetPose();
    UI.battle();
  }
  recover(dt) {
    for (const f of this.fighters) {
      f.hp = min(100, f.hp+dt*.85);
      f.energy = min(100, f.energy+dt*2.25);
    }
  }
  nextRound() {
    if (this.phase !== 'rest') return;
    this.recover(max(0, this.delay));
    this.round++;
    this.begin();
  }
  finish(winner, verdict) {
    this.phase = 'finish';
    this.winner = winner;
    this.verdict = verdict;
    this.delay = 3;
    if (this.lastStrike && verdict.includes('KO')) {
      this.replay = {...this.lastStrike, t: 0};
      this.delay = 4.25;
      this.fighters[1-winner].fall = 0;
      handPath(this.replay);
    }
    Input.clear();
    Sound.bell();
    Store.record(this);
    for (const f of this.fighters) {
      f.punch = null;
      f.guard = 0;
      f.speed = 0;
      f.stun = 0;
      f.flinch = 0;
    }
    UI.battle();
  }
  tick(dt) {
    if (this.paused || this.phase === 'result') return;
    this.time += dt*(this.phase === 'finish' ? .42 : 1);
    if (this.phase === 'menu') return;
    this.shake *= Math.exp(-dt*16);
    this.impact *= Math.exp(-dt*6);
    const [a, b] = this.fighters;
    if (this.phase === 'intro') {
      this.delay -= dt;
      if (this.delay < .85 && !this.rang) {
        this.rang = true;
        Sound.bell();
      }
      if (this.delay <= 0) {
        this.phase = 'fight';
        UI.battle();
      }
      return;
    }
    if (this.phase === 'finish') {
      this.delay -= dt;
      if (this.replay) {
        const strike = this.replay, s = strike.spec, elapsed = 4.25-this.delay;
        // Slow the decisive blow, then follow the fall from the ringside camera.
        const hit = s.load+s.travel;
        const striker = this.fighters[this.winner], loser = this.fighters[1-this.winner];
        strike.t = elapsed <= 1 ? elapsed*hit : hit+(elapsed-1)*.33;
        handPath(strike);
        striker.punch = strike.t < hit+s.active+s.recover ? strike : null;
        if (elapsed >= 1 && !strike.played) {
          strike.played = true;
          Sound.impact(false, true);
          this.shake = .027;
          UI.flash(true, striker.bot);
        }
        if (elapsed < 1) return;
        loser.flinch = max(0, .21-(elapsed-1)*.34);
        loser.snap = s.side;
      }
      for (let i = 0; i < 2; i++) {
        const f = this.fighters[i];
        if (this.winner === i) f.celebrate = smooth((2.54-this.delay)/.88);
        else if (this.verdict.includes('KO')) f.fall = min(1, f.fall+dt*.76);
      }
      if (this.delay <= 0) {
        this.phase = 'result';
        Sound.audience(0);
        UI.results();
      }
      return;
    }
    if (this.phase === 'count') {
      this.countTick(dt);
      return;
    }
    if (this.phase === 'rise') {
      this.delay -= dt;
      this.fallen.fall = clamp((this.delay-.38)/.97);
      if (this.delay <= 0) {
        this.place();
        this.ai = new Coach(this.level);
        this.phase = 'fight';
        UI.battle();
      }
      return;
    }
    if (this.phase === 'rest') {
      this.recover(min(this.delay, dt));
      this.delay -= dt;
      if (this.delay <= 0) this.nextRound();
      return;
    }
    Input.update(dt);
    this.elapsed += dt;
    if (this.mode === 'match') {
      // Derive the clock from fixed ticks so the bell rings exactly on 3:00.
      this.left = ROUND_TIME-(++this.roundTicks)*STEP;
      if (this.left <= 0) {
        this.endRound();
        return;
      }
    }
    this.maintain(a, dt);
    this.maintain(b, dt);
    if (Input.slip && a.evade(Input.slip)) Input.slip = 0;
    this.move(a, b, Input.forward, Input.side, Input.block, dt);
    if (Input.buffer && a.attack(Input.buffer.type, Input.buffer.body, b)) Input.buffer = null;
    this.ai.think(b, a, hypot(a.x-b.x, a.z-b.z), dt);
    this.move(b, a, this.ai.forward, this.ai.side, this.ai.block, dt);
    this.separate();
    this.punch(a, b, dt);
    if (this.phase === 'fight') this.punch(b, a, dt);
  }
}
