'use strict';
// Dimensions are in metres. Positive local Z is forward, positive X the boxer's left.
// Stats are power, speed, stamina, defense, chin and reach, in that order.
const ROSTER = [
  {name: 'Marcus Reed', flag: 'us', country: 'United States', style: 'All-rounder', bio: 'A Detroit gym regular with a sharp one-two. Switch between pressure and patient defense.',
   stats: [81, 82, 84, 82, 83, 81], h: 1, width: 1.04, skin: '#9e5538', hair: '#19151a', trunks: '#15233d', trim: '#f4dfb0', gloves: '#ed292e', stance: .32, bounce: 5.7},
  {name: 'Diego Vega', flag: 'mx', country: 'Mexico', style: 'Swarmer', bio: 'Raised in the small rings of Tijuana. Close the gap and throw hooks in bunches.',
   stats: [82, 91, 98, 74, 85, 66], h: .945, width: .99, skin: '#c67c50', hair: '#281918', trunks: '#047258', trim: '#f6e7cb', gloves: '#00a985', stance: .18, bounce: 7.7},
  {name: 'Ren Sato', flag: 'jp', country: 'Japan', style: 'Out-boxer', bio: 'A measured technician from Osaka. Use the long jab and circle out of trouble.',
   stats: [68, 96, 85, 82, 72, 99], h: 1.045, width: .91, skin: '#e1a373', hair: '#13131b', trunks: '#eeeae1', trim: '#dc213c', gloves: '#f2ede2', stance: .49, bounce: 6.6},
  {name: 'Leon Okafor', flag: 'ng', country: 'Nigeria', style: 'Slugger', bio: 'Lagos heavyweight with a devastating right hand. Pick your moment and save energy for the finish.',
   stats: [99, 65, 69, 73, 96, 87], h: 1.063, width: 1.15, skin: '#6e3829', hair: '#211518', trunks: '#2a1b35', trim: '#f7bd4c', gloves: '#f5a51e', stance: .25, bounce: 4.3},
  {name: 'Luca Moretti', flag: 'it', country: 'Italy', style: 'Counter-puncher', bio: 'A veteran of Milan’s boxing clubs. Catch a punch on your gloves and fire back while the opening lasts.',
   stats: [79, 84, 78, 98, 81, 83], h: .985, width: 1, skin: '#d5936a', hair: '#49291f', trunks: '#264399', trim: '#f1efe8', gloves: '#2354e1', stance: .42, bounce: 5.1}
];
// Timings in seconds: load, travel, contact, retract. Range is glove-center travel.
const PUNCHES = [
  {name: 'Jab', side: 1, damage: 5.6, cost: 6, range: .94, load: .065, travel: .095, active: .065, recover: .177},
  {name: 'Cross', side: -1, damage: 9, cost: 10, range: .97, load: .115, travel: .125, active: .071, recover: .246},
  {name: 'Left hook', side: 1, damage: 10.4, cost: 12, range: .767, load: .142, travel: .137, active: .085, recover: .28},
  {name: 'Right hook', side: -1, damage: 12, cost: 14, range: .782, load: .17, travel: .146, active: .087, recover: .312},
  {name: 'Uppercut', side: -1, damage: 13.5, cost: 16, range: .70, load: .18, travel: .165, active: .09, recover: .345}
];
function blankStats() { return {thrown: 0, landed: 0, head: 0, body: 0, blocks: 0, dodges: 0, combos: 0, damage: 0, taken: 0, kd: 0, counters: 0, best: 0}; }
class Fighter {
  constructor(id, bot=false) {
    this.id = id;
    this.info = ROSTER[id];
    this.bot = bot;
    this.hp = this.energy = 100;
    this.total = blankStats();
    this.round = blankStats();
    this.history = [];
    this.x = this.z = this.yaw = this.step = this.speed = 0;
    this.downs = 0;
    this.resetPose();
  }
  resetPose() {
    this.guard = this.blockAge = this.slip = this.slipCD = this.breakTime = this.counter = this.stun = this.flinch = 0;
    this.cool = this.hurt = this.push = this.fall = this.celebrate = this.comboTime = this.combo = this.stepTime = 0;
    this.moveX = this.moveZ = this.speed = this.slipDir = this.snap = this.feint = 0;
    this.punch = null;
    this.blocking = false;
    this.missed = 0;
  }
  stat(key, n=1) {
    this.total[key] += n;
    this.round[key] += n;
  }
  get reach() { return (this.info.stats[5]-80)*.004; }
  get duck() { return this.slip > 0 ? sin(Math.PI*this.slip/.43) : 0; }
  get fatigue() { return max(0, 1-this.energy/38); }
  get headHeight() { return (1.695-this.duck*.14-this.fatigue*.055-this.guard*.044)*this.info.h; }
  get torsoHeight() { return 1.265*this.info.h; }
  get lean() { return this.slipDir*this.duck*.265; }
  get ready() { return !this.punch && this.slip <= .08 && this.stun <= 0 && this.breakTime <= 0 && this.feint <= 0; }
  attack(type, body, target, rate=1) {
    const spec = PUNCHES[type];
    if (!this.ready || this.blocking || this.energy < spec.cost*.53) return false;
    let speed = (.99+(this.info.stats[1]-80)*.007)*(.69+.31*min(1, this.energy/52))*rate;
    if ((this.id === 1 && (type === 2 || type === 3)) || (this.id === 2 && type === 0)) speed *= 1.12;
    const bonus = this.counter > 0;
    this.punch = {type, spec, t: 0, speed: speed*(bonus ? 1.17 : 1), body, bonus, resolved: false,
      aim: body ? target.torsoHeight : target.info.h*1.68, range: spec.range+this.reach,
      dist: hypot(target.x-this.x, target.z-this.z), power: .64+.36*min(1, this.energy/56)};
    this.counter = 0;
    this.energy = max(0, this.energy-spec.cost);
    this.cool = .52;
    this.stat('thrown');
    this.history.push(type);
    if (this.history.length > 12) this.history.shift();
    return true;
  }
  evade(dir) {
    if (!this.ready || this.slipCD > 0 || this.energy < 9) return false;
    this.slip = .43;
    this.slipDir = dir || 1;
    this.slipCD = .68;
    this.energy -= 8;
    this.cool = .36;
    this.blocking = false;
    return true;
  }
}
// The same path drives both the rendered glove and contact tests, in the attacker's frame.
function handPath(p) {
  const s = p.spec, t = p.t, start = s.load+s.travel, end = start+s.active;
  const ext = smooth((t-s.load)/s.travel)*(1-smooth((t-end)/(s.recover*.8)));
  const wind = sin(Math.PI*clamp(t/(s.load+s.travel*.66)));
  const hook = p.type === 2 || p.type === 3, up = p.type === 4;
  const arc = sin(Math.PI*clamp((t-s.load)/(s.travel+s.active)));
  const side = s.side, progress = clamp((t-start)/s.active);
  const x = side*(.187*(1-ext)+(hook ? .28*wind+.105*arc-.1*progress*ext : .04*ext));
  const y = mix(1.48, p.aim, ext)-(up ? .39 : .075)*wind+(up ? (.115*progress-.046)*ext : 0);
  const z = mix(.335, min(p.range, max(.39, p.dist-(p.body ? .163 : .145))), ext)-wind*.07;
  p.ext = ext;
  p.wind = wind;
  p.x = x;
  p.y = y;
  p.z = z;
}
const WHITE = '#f7f1df', INK = '#10131d', DARK = '#211519';
function solid(e, id, parent, x, y, z, w, h, d, c, g=.2, rx=0, ry=0, rz=0) {
  e.add(id, transform(parent, x, y, z, rx, ry, rz, w, h, d), c, g);
}
function ball(e, m, x, y, z, w, h, d, c, g=.25, rx=0, ry=0, rz=0) {
  // Tiny details (eyes, brows, ears) need fewer vertices at fight distance.
  const id = !e.menu && max(w,h,d) < .05 ? (e.compact ? 'tiny' : 'small') : 'ball';
  solid(e, id, m, x, y, z, w, h, d, c, g, rx, ry, rz);
}
function stripeLogo(e, m, x, y, z, size, c) {
  for (let j = -1; j <= 1; j++) solid(e, 'block', m, x+j*size*.64, y, z, size*.4, size*1.46, size*.08, c, .2, 0, 0, -.35);
}
function face(e, m, b, detail, t) {
  const {skin, hair} = b.info, id = b.id;
  const shade = tone(skin, .72), shadow = tone(skin, .46);
  e.add('face', m, skin, .39);
  e.add('nose', m, skin, .39);
  const blink = (t+1.25)%4.7 < .077 || b.flinch > .08 || b.fall > .6;
  for (let sign = -1; sign <= 1; sign += 2) {
    const s = sign;
    ball(e, m, s*.106, -.012, -.009, .018, .036, .022, skin, .22, .16, 0, s*-.11);
    if (detail) ball(e, m, s*.115, -.011, .003, .009, .022, .009, shade, .1);
    // Eyelids sit in a recessed socket, with a tilted brow above.
    const eye = transform(m, s*.044, .002, .093, 0, s*.41, s*.097);
    ball(e, eye, 0, .002, 0, .029, .012, .006, shadow, .08);
    if (!blink) {
      ball(e, eye, 0, 0, .003, .022, .007, .005, '#cfbba6', .05);
      ball(e, eye, -s*.003, 0, .007, .008, .0075, .0025, '#20161a', .3);
      if (detail) ball(e, eye, -s*.003-.002, .002, .009, .0016, .0016, .001, '#e5dacd', -1);
    }
    ball(e, eye, .002*s, .017, .015, .036, .0073, .006, hair, .08, 0, 0, s*.18);
    if (detail) {
      ball(e, eye, .034*s, .022, .014, .012, .004, .004, hair, .1, 0, 0, -s*.43);
      ball(e, m, s*.018, -.042, .12, .011, .009, .013, skin, .2);
      ball(e, m, s*.014, -.047, .127, .006, .0034, .006, shadow, .04);
      if (b.hp < 48 && s === 1) ball(e, eye, 0, -.012, .005, .022, .007, .004, '#653335', .18);
    }
  }
  if (id === 0 || id === 3 || id === 4) {
    e.add('beard', transform(m, 0, 0, 0, 0, 0, 0, 1.009, 1.003, 1.013), hair, .115);
    for (let s = -1; s <= 1; s += 2) ball(e, m, s*.018, -.066, .108, .024, .007, .007, hair, .08, 0, s*.34, -s*.18);
  }
  const lip = vec(rgb(skin)[0]*.77, rgb(skin)[1]*.53, rgb(skin)[2]*.6);
  ball(e, m, 0, -.083, .109, .032, .009, .007, lip, .15);
  ball(e, m, 0, -.078, .111, .035, .0026+.004*b.fatigue, .006, DARK, .05);
  if (id !== 3) {
    e.add('hair', transform(m, 0, 0, 0, 0, 0, 0, 1, id === 1 ? 1.14 : 1, 1), hair, .13);
    if (id === 0) {
      // Tight curls over a tapered cut.
      for (let j = 0; j < (detail ? 44 : 18); j++) {
        const a = j*2.4, r = sqrt((j+.5)/(detail ? 44 : 18)), h = .154-r*r*.048;
        solid(e, e.compact ? 'tiny' : 'small', m, sin(a)*r*.089, h, cos(a)*r*.098-.009, .027, .024, .03, hair, .13);
      }
    } else if (id === 1 || id === 4) {
      for (let j = 0; j < 8; j++) ball(e, m, (j-3.5)*.022, .124-abs(j-3)*.005, .015, .033, .052, .109, hair, .21, -.12, .12, -.5);
      if (id === 4) ball(e, m, 0, .115, -.14, .068, .062, .061, hair, .15);
    } else for (let j = 0; j < 10; j++) ball(e, m, (j-4.5)*.018, .109-abs(j-4)*.006, .083, .019, .051, .028, hair, .25, .2, .2, -.72);
  }
}
// Analytic two-bone IK. The elbow or knee is on the circle formed by the two bone lengths.
function joint(a, b, pole, upper, lower) {
  const ab = sub(b, a), dir = unit(ab), dist = clamp(length3(ab), .035, upper+lower-.001);
  const along = (upper*upper-lower*lower+dist*dist)/(2*dist);
  const out = unit(plus(pole, dir, -dot(dir, pole)));
  return plus(plus(a, dir, along), out, sqrt(max(.0001, upper*upper-along*along)));
}
function drawBoxer(e, b, t, poster=false) {
  const info = b.info, {skin, trunks, trim, gloves, width: w, h} = info, detail = poster || e.quality > 0;
  const beat = t*info.bounce+b.id, breath = sin(beat*(.49+b.fatigue*.22));
  const down = smooth(b.fall), win = b.celebrate, guard = b.guard, slip = b.duck, lean = b.lean;
  const pulse = (sin(beat)*.012+breath*(.005+.014*b.fatigue))*(1-down);
  const p = b.punch, ext = p ? p.ext || 0 : 0, wind = p ? p.wind || 0 : 0, side = p ? p.spec.side : 0;
  const twist = info.stance*(1-ext)+side*(ext*.79-wind*.25)+sin(beat*.5)*.027;
  const roll = b.flinch*4*b.snap, stagger = b.stun > 0 ? sin(t*14)*.085 : 0;
  const walk = clamp(b.speed*1.8), stride = sin(b.step)*walk;
  // Rotate the entire skeleton around the pelvis as the fighter falls.
  const root = transform(null, b.x, 0, b.z, 0, b.yaw, 0, h, h, h);
  const pelvisY = .934+pulse-.099*slip-.034*guard-.04*b.fatigue-.033*abs(stride);
  const body = transform(root, 0, mix(pelvisY, .165, down), -down*.29, -down*1.55, 0, down*.07);
  const hip = transform(body, 0, 0, 0, 0, -twist*.61, 0);
  const bend = .082+.092*guard+.13*slip+.13*b.fatigue+ext*(p?.body ? .39 : .12)-b.flinch*.78+.18*b.feint;
  const localChest = transform(null, lean*.32, .006, ext*.042, bend, -twist, -lean*.98+roll*.25+stagger);
  const chest = mul(body, localChest);
  solid(e, 'torso', chest, 0, .025, 0, w, .96, w+.019*breath, skin, .42);
  // Trapezius and sternocleidomastoid.
  for (let s = -1; s <= 1; s += 2) {
    ball(e, chest, s*.12*w, .564, -.007, .127*w, .052, .077, skin, .34, 0, 0, -s*.32);
    if (detail) ball(e, chest, s*.062, .623, .024, .019, .096, .026, skin, .26, .16, 0, s*.23);
  }
  ball(e, chest, 0, .632, .015, .082, .155, .082, skin, .26);
  const head = transform(chest, 0, .766-b.fatigue*.015, .064, .058-bend*.56-b.flinch*1.8+down*.18, twist*.88+roll, .025*sin(beat*.48)-roll*.55);
  face(e, head, b, detail, t);
  const waist = transform(hip, 0, 0, 0, 0, 0, 0, w, 1, w);
  e.add('trunks', waist, trunks, .34);
  solid(e, 'belt', waist, 0, .072, 0, .177, .095, .149, trim, .36);
  for (let j = -1; j <= 1; j += 2) solid(e, 'belt', waist, 0, .072+j*.033, 0, .178, .008, .15, trunks, .3);
  solid(e, 'block', waist, 0, .072, .15, .084, .058, .008, INK, .2);
  stripeLogo(e, waist, 0, .072, .155, .023, WHITE);
  for (let s = -1; s <= 1; s += 2) {
    const footLift = max(0, sin(b.step+s*1.571))*walk*.065;
    const a = vec(s*.103*w, 0, 0), foot = vec(s*(.17+.065*down)+s*stride*.069, -pelvisY+.092+footLift+down*.013, mix(s*(.223+stride*.107)-.024, -.068, down));
    const knee = joint(a, foot, vec(s*.34, 0, 1), .449, .447);
    e.add('upper', segment(body, a, knee, .095*w, .097*w, .10), skin, .26);
    ball(e, body, knee[0], knee[1], knee[2], .071*w, .079, .077, skin, .29);
    e.add('calf', segment(body, knee, foot, .071*w, .074*w, .063), skin, .29);
    const thigh = sub(knee, a), end = plus(a, thigh, .58);
    e.add('shortLeg', segment(body, plus(a, thigh, -.085), end, .12*w, .129*w), trunks, .37);
    e.add('belt', segment(body, plus(a, thigh, .53), end, .124*w, .133*w), trim, .34);
    e.add('belt', segment(body, plus(a, thigh, .49), plus(a, thigh, .507), .124*w, .133*w), gloves, .32);
    const strip = vec(s*.114*w, 0, 0);
    e.add('capsule', segment(body, plus(a, strip), plus(end, strip), .012, .032, .022), trim, .35);
    e.add('pole', segment(body, foot, plus(foot, sub(knee, foot), .32), .057*w, .06*w), WHITE, .08);
    const shoe = transform(body, foot[0], foot[1]-.028, foot[2], down*.42, s === -1 ? -.57 : .08, 0);
    e.add('shoe', shoe, INK, .45);
    ball(e, shoe, 0, -.04, .052, .064, .017, .148, trim, .28);
    solid(e, 'belt', shoe, 0, .089, -.009, .052, .019, .064, gloves, .33);
    if (detail) for (let j = 0; j < 4; j++) solid(e, 'block', shoe, 0, j*.019, .1-j*.014, .069, .007, .014, WHITE, .16, .4, 0, (j%2-.5)*.23);
    const shoulder = point(localChest, s*.223*w, .517, 0);
    ball(e, chest, s*.223*w, .517, 0, .099*w, .103, .108*w, skin, .44, 0, 0, -s*.4);
    const punching = side === s, stretch = punching ? ext : 0;
    const lead = s === 1;
    // The rear hand protects the cheek, with the lead hand slightly lower and farther out.
    const stanceWidth = (lead ? .165 : .156) + .065*(w-1);
    let x = s*(stanceWidth+.008*sin(beat*.63+s)-.052*guard)+lean*.83;
    let y = (lead ? .566 : .634)+(lead ? .111 : .08)*guard+sin(beat+s)*.012-b.fatigue*.106+win*.53;
    let z = (lead ? .434 : .306)+.011*breath+(lead ? -.068 : .014)*guard+b.feint*(lead ? .42 : 0);
    if (poster) {
      x += s*.036;
      y -= lead ? .023 : .034;
    }
    if (punching) {
      x = mix(x, p.x, clamp(wind*1.5+ext));
      y = mix(y, p.y/h-pelvisY, clamp(wind+ext));
      z = mix(z, p.z/h, clamp(wind+ext));
    }
    x = mix(x, s*.4, down+win*.5);
    y = mix(y, .13, down);
    z = mix(z, 0, down);
    // Include the fist in the lower segment so cuff, wrist and knuckles stay in line.
    // Solve once to the actual glove center used by hit detection.
    const hand = vec(x, y, z);
    const hook = punching && (p.type === 2 || p.type === 3);
    const uppercut = punching && p.type === 4;
    const flare = hook ? stretch*1.9 : 0;
    const pole = vec(s*(.16+flare), -1+flare*.42, -.08);
    const elbow = joint(shoulder, hand, pole, .315+b.reach*.35, .402+b.reach*.3);
    const axis = unit(sub(hand, elbow));
    const wrist = plus(hand, axis, -.137);
    // Rotate around the forearm, keeping thumbs inward in guard. Turn the knuckles
    // over during straights and hooks without hinging the wrist backwards.
    const yaw = s*(.33+.16*guard)*(1-stretch);
    let dorsal = unit(cross(vec(cos(yaw), 0, -sin(yaw)), axis));
    if (length3(dorsal) < .5) dorsal = unit(cross(vec(0, 0, 1), axis));
    const across = cross(axis, dorsal);
    const rollAngle = -s*stretch*(uppercut ? .36 : hook ? 1.22 : 2.51);
    const localGlove = basis(across, axis, dorsal, hand);
    const glove = mul(body, rollAngle ? mul(localGlove, transform(null, 0, 0, 0, 0, rollAngle)) : localGlove);
    e.add('upper', segment(body, shoulder, elbow, .083*w, .082*w, .096), skin, .41);
    ball(e, body, elbow[0], elbow[1], elbow[2], .058*w, .064, .059*w, skin, .33);
    e.add('fore', segment(body, elbow, wrist, .064*w, .068*w, .072), skin, .41);
    // Bound wrist, ribbed cuff, hand and rolled thumb.
    solid(e, 'belt', glove, 0, -.148, 0, .065, .066, .059, WHITE, .12);
    solid(e, 'belt', glove, 0, -.111, 0, .079, .087, .075, gloves, .48);
    solid(e, 'belt', glove, 0, -.14, 0, .08, .012, .076, trim, .38);
    solid(e, 'block', glove, 0, -.105, .075, .078, .049, .008, INK, .24);
    stripeLogo(e, glove, 0, -.104, .08, .02, WHITE);
    e.add('glove', glove, gloves, .76);
    ball(e, glove, -s*.085, -.006, -.012, .046, .079, .048, gloves, .61, -.46, 0, -s*.17);
    if (detail) stripeLogo(e, glove, 0, .042, .113, .026, WHITE);
  }
}
