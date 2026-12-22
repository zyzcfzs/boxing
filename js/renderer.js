'use strict';
// Keep the last two simulation poses separate from the displayed pose.
// Only the last tick before a frame needs a snapshot. In particular, the
// interpolated punch must never be used for collision tests or scoring.
class Pose {
  constructor() {
    this.hand = {};
  }
  capture(f) {
    if (this.source !== f) {
      this.source = f;
      this.view = Object.create(f);
    }
    this.x = f.x;
    this.z = f.z;
    this.yaw = f.yaw;
    this.guard = f.guard;
    this.step = f.step;
    this.speed = f.speed;
    this.slip = f.slip;
    this.strike = f.punch;
    if (this.strike) this.t = this.strike.t;
  }
  sample(f, alpha) {
    if (f !== this.source || alpha >= 1) return f;
    const v = this.view;
    v.x = mix(this.x, f.x, alpha);
    v.z = mix(this.z, f.z, alpha);
    const turn = f.yaw-this.yaw;
    v.yaw = this.yaw + alpha*atan2(sin(turn), cos(turn));
    v.guard = mix(this.guard, f.guard, alpha);
    v.step = mix(this.step, f.step, alpha);
    v.speed = mix(this.speed, f.speed, alpha);
    v.slip = mix(this.slip || f.slip, f.slip, alpha);
    v.punch = f.punch;
    if (f.punch && f.punch === this.strike) {
      const p = this.hand;
      p.type = f.punch.type;
      p.spec = f.punch.spec;
      p.body = f.punch.body;
      p.aim = f.punch.aim;
      p.range = f.punch.range;
      p.dist = f.punch.dist;
      p.t = mix(this.t, f.punch.t, alpha);
      handPath(p);
      v.punch = p;
    }
    return v;
  }
}
class Renderer {
  constructor(canvas) {
    this.e = new Engine(canvas);
    registerMeshes(this.e);
    this.preview = new Fighter(0);
    this.angle = 0;
    this.cam = 0;
    this.poses = [new Pose(), new Pose()];
  }
  load() { registerVenues(this.e); }
  capture(game) {
    this.interpolate = game.phase === 'fight';
    if (this.interpolate) for (let i=0; i<2; i++) this.poses[i].capture(game.fighters[i]);
  }
  render(game, t, dt, alpha=1) {
    const e = this.e, menu = game.phase === 'menu', select = menu && UI.page === 'select';
    e.begin(Store.data.settings.quality, dt, menu);
    let eye, target, a, b, offset = 0, fov = .68;
    const gym = !menu && game.mode === 'spar';
    if (menu) {
      const id = select ? UI.pick : Store.data.boxer;
      if (this.preview.id !== id) this.preview = new Fighter(id);
      const h = this.preview.info.h;
      const narrow = max(1, 1.43/e.aspect);
      const dist = select ? 3.47 : 1.84;
      eye = vec(0, (select ? 1.11 : 1.41)*h, dist*h*narrow);
      target = vec(0, (select ? 1.0 : 1.348)*h, 0);
      offset = select ? .415 : .411;
      this.angle = select ? this.angle+dt*.48 : -.38+.064*sin(t*.62);
      this.preview.yaw = this.angle;
      a = b = this.preview;
    } else {
      if (!this.interpolate || game.phase !== 'fight') alpha = 1;
      a = this.poses[0].sample(game.fighters[0], alpha);
      b = this.poses[1].sample(game.fighters[1], alpha);
      const midX = (a.x+b.x)/2, midZ = (a.z+b.z)/2;
      const bearing = atan2(b.x-a.x, b.z-a.z), d = hypot(a.x-b.x, a.z-b.z);
      const wide = game.phase === 'count' ? smooth(game.count/.55)
        : game.phase === 'rise' ? smooth(game.delay/1.35)
        : game.phase === 'finish' ? smooth(((game.replay ? 4.25 : 3)-game.delay)/.5) : 0;
      const desired = bearing+1.01+.13*wide;
      const delta = atan2(sin(desired-this.cam), cos(desired-this.cam));
      this.cam += delta*(1-Math.exp(-dt*9));
      const dist = (3.08+.56*d+.62*wide-.16*game.impact)*max(1, 1.45/e.aspect);
      const shake = Store.data.settings.shake ? game.shake : 0;
      const center = mix(1.078, .9, wide);
      target = vec(midX+sin(t*127)*shake, center+cos(t*162)*shake, midZ);
      eye = vec(midX-sin(this.cam)*dist, mix(1.59+d*.16, 2.37, wide), midZ-cos(this.cam)*dist);
      fov = .78;
    }
    e.camera(eye, target, fov, offset, gym, menu);
    e.scene(gym, t, a, b);
    if (gym) hangingBags(e, eye, t);
    for (let i=0; i<(menu ? 1 : 2); i++) {
      const boxer = i === 0 ? a : b;
      drawBoxer(e, boxer, t, menu && !select);
      solid(e, 'shadow', null, boxer.x, .004, boxer.z, 1.57, 1, 1.35+boxer.fall, '#d00000', 0, 0, boxer.yaw);
      for (let s = -1; s <= 1; s += 2) {
        const x = boxer.x+s*(.17*cos(boxer.yaw)+.22*sin(boxer.yaw)), z = boxer.z+s*(.22*cos(boxer.yaw)-.17*sin(boxer.yaw));
        solid(e, 'shadow', null, x, .006, z, .47, 1, .73, '#ed0000', 0, 0, boxer.yaw);
      }
      if (!menu) {
        const pt = e.project(boxer.x, boxer.headHeight+.17, boxer.z);
        game.fighters[i].screenX = pt[0];
        game.fighters[i].screenY = pt[1];
      }
    }
    e.flush();
  }
}
