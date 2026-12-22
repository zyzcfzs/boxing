'use strict';
// Reaction times are in seconds. All probabilities are per decision, never per frame.
// Adjust these profiles to change how often the CPU commits to a strike or a defense.
// "reserve" is the stamina threshold for disengaging. "adapt" weights repeated attacks.
const AI_LEVELS = {
  easy: {
    react: [.275, .405], pause: [.43, 1.14], power: .85, speed: .88,
    block: .47, slip: .13, reply: .37, chain: .34, feint: .045,
    reserve: 17, footwork: .86, blunder: .14, adapt: .24,
    body: .21, guardTarget: .37, pressure: .24, maxChain: 2
  },
  difficult: {
    react: [.115, .185], pause: [.19, .55], power: 1.055, speed: 1.055,
    block: .79, slip: .37, reply: .92, chain: .74, feint: .14,
    reserve: 24, footwork: 1, blunder: .018, adapt: .87,
    body: .29, guardTarget: .73, pressure: .59, maxChain: 3
  }
};
const randomRange = ([a, b]) => mix(a, b, Math.random());
class Coach {
  constructor(level) {
    this.level = level;
    this.cfg = AI_LEVELS[level];
    this.state = 'approach';
    this.timer = .15;
    this.wait = .48;
    this.direction = 1;
    this.chain = 0;
    this.forward = this.side = 0;
    this.block = false;
    this.observed = null;
    this.lastMiss = 0;
    this.pending = null;
    this.reaction = 0;
    this.read = 0;
    this.jabRun = 0;
    this.lastType = -1;
    this.closing = false;
  }
  set(state, time) {
    this.state = state;
    this.timer = time;
  }
  think(b, a, d, dt) {
    const c = this.cfg, r = Math.random, hard = this.level === 'difficult';
    this.timer -= dt;
    this.wait -= dt;
    this.reaction -= dt;
    this.forward = this.side = 0;
    this.block = false;
    if (b.fall) {
      this.set('knocked down', .1);
      return;
    }
    if (b.stun > 0 || b.breakTime > 0) {
      this.set('stunned', .1);
      this.chain = 0;
      return;
    }
    // Observe the start of a strike. A trained read on a repeated jab may trigger a preemptive slip.
    if (a.punch && a.punch !== this.observed) {
      this.observed = a.punch;
      this.pending = a.punch;
      this.reaction = randomRange(c.react);
      const hist = a.history;
      this.jabRun = a.punch.type === 0 ? this.jabRun+1 : 0;
      let same = 0;
      for (const move of hist) if (move === hist[hist.length-1]) same++;
      this.read = hist.length >= 4 ? max(0, same/hist.length-.36)*1.5 : 0;
      if (r() < this.read*c.adapt) this.reaction *= hard ? .23 : .47;
    }
    if (a.missed !== this.lastMiss) {
      this.lastMiss = a.missed;
      if (a.missed && r() < c.reply && b.energy > 15) {
        this.set('counter', randomRange(c.react));
        this.wait = 0;
      }
    }
    if (b.punch || b.feint > 0) return;
    if (this.pending && this.reaction <= 0) {
      const p = this.pending;
      this.pending = null;
      if (p === a.punch && !p.resolved && d < 1.41 && b.ready) {
        const roll = r();
        // Slipping too late leaves the head on the original line. Catch a
        // fast jab on the gloves if there is no longer time to move clear.
        const timeToHit = (p.spec.load+p.spec.travel-p.t)/p.speed;
        if (!p.body && timeToHit>.085 && roll < c.slip+this.read*c.adapt && b.evade(-p.spec.side)) {
          this.set('counter', .34);
          this.wait = 0;
          return;
        }
        if (roll < min(.96, c.block+this.read*c.adapt*.32)) {
          this.set('defend', .29+r()*.17);
          this.chain = 0;
        }
      }
    }
    if (this.state === 'defend' && this.timer > 0) {
      this.block = true;
      this.forward = -.13;
      if (b.counter > 0) {
        if (r() < c.reply) {
          this.set('counter', .09);
          this.wait = 0;
        }
        else b.counter = 0;
      }
      return;
    }
    // Cash in a successful slip before retreating, provided the counter is affordable.
    const canReply = hard && b.counter > 0 && b.energy > 15;
    if (!canReply && (b.energy < c.reserve || this.state === 'recover' && b.energy < 58)) {
      this.set('recover', .13);
      this.forward = d < 1.68 ? -.73 : 0;
      this.side = this.direction*.52;
      this.chain = 0;
      this.block = d < 1.16 && b.energy > 19;
      return;
    }
    if (this.state === 'counter' && this.timer > 0) return;
    if (this.state === 'feint' && this.timer > 0) return;
    const counter = this.state === 'counter' || b.counter > 0;
    if (this.timer <= 0 && !counter) {
      if (r() < .27) this.direction *= -1;
      // Exploit fatigue and a broken guard. A healthy opponent still gets openings.
      this.closing = b.energy>35 && (a.stun>0 || a.breakTime>0 ||
        (a.energy<30 && hard) || r()<c.pressure);
      if (r() < c.blunder) {
        this.set('idle', .23+r()*.38);
      } else if (d > 1.05) this.set('approach', .26);
      else this.set('circle', .36+r()*.41);
    }
    // Infighters try to get under the jab. Long-reach fighters are comfortable outside.
    const press = this.closing || b.id === 1 || b.id === 3;
    const jabRange = (counter ? 1.19 : press ? .90 : 1.14)+b.reach;
    if (this.state === 'idle') return;
    const open = a.breakTime>0 || a.stun>.17;
    const finish = hard && open && b.energy>24;
    if (d > jabRange && !(finish && d<1.14+b.reach) || this.wait > 0 && !counter && !finish) {
      this.forward = (d > jabRange ? .91 : d < .83 ? -.53 : .05)*c.footwork;
      this.side = (d > 1.34 ? .18 : .55)*this.direction*c.footwork;
      // Step across the escape route and stay off the ropes.
      if (hard) {
        this.side += clamp(a.moveX*cos(b.yaw)-a.moveZ*sin(b.yaw), -.5, .5);
        this.side -= .19*(b.x*cos(b.yaw)-b.z*sin(b.yaw));
        if (this.jabRun >= 4 && this.wait < .26 && d < 1.15) this.block = true;
      }
      return;
    }
    if (!b.ready) return;
    if (!hard && !counter && !this.chain && r() < .15) {
      this.set('defend', .41);
      this.wait = .51;
      return;
    }
    if (!counter && !open && !this.chain && r() < c.feint) {
      b.feint = .23;
      this.set('feint', .34);
      this.wait = .35;
      return;
    }
    const short = d < .91+b.reach, roll = r();
    let type = short && roll > .39 ? 2+Math.floor(r()*3) : r() < .6 ? 0 : 1;
    if (this.chain && type===this.lastType) type = this.lastType===0 ? 1 : 0;
    if (counter) type = short && hard ? 2 : 1;
    if (finish) type = short && b.energy>32 ? 3 : 1;
    if (b.energy < 22) type = 0;
    b.blocking = false;
    const targetBody = !open && r() < (a.blocking ? c.guardTarget : c.body);
    if (b.attack(type, targetBody, a, c.speed)) {
      this.lastType = type;
      this.set('attack', .1);
      if (this.chain < c.maxChain && r() < c.chain && b.energy > c.reserve+7) {
        this.chain++;
        this.wait = .1;
      }
      else {
        this.chain = 0;
        this.wait = randomRange(c.pause)+.49;
      }
    }
  }
}
