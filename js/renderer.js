'use strict';
class Renderer {
  constructor(canvas) {
    this.e = new Engine(canvas);
    registerMeshes(this.e);
    this.preview = new Fighter(0);
    this.angle = 0;
    this.cam = 0;
  }
  load() { registerVenues(this.e); }
  render(game, t, dt) {
    const e = this.e, menu = game.phase === 'menu', select = menu && UI.page === 'select';
    e.begin(Store.data.settings.quality, dt, menu);
    let eye, target, offset = 0, fov = .68;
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
    } else {
      const [a, b] = game.fighters, midX = (a.x+b.x)/2, midZ = (a.z+b.z)/2;
      const bearing = atan2(b.x-a.x, b.z-a.z), d = hypot(a.x-b.x, a.z-b.z);
      const kd = game.phase === 'count' || game.phase === 'finish';
      const desired = bearing+ (kd ? 1.14 : 1.01);
      const delta = atan2(sin(desired-this.cam), cos(desired-this.cam));
      this.cam += delta*(1-Math.exp(-dt*9));
      const dist = (3.08+.56*d+(kd ? .62 : 0)-.16*game.impact)*max(1, 1.45/e.aspect);
      const shake = Store.data.settings.shake ? game.shake : 0;
      const center = kd ? .9 : 1.078;
      target = vec(midX+sin(t*127)*shake, center+cos(t*162)*shake, midZ);
      eye = vec(midX-sin(this.cam)*dist, kd ? 2.37 : 1.59+d*.16, midZ-cos(this.cam)*dist);
      fov = .78;
    }
    e.camera(eye, target, fov, offset, gym, menu);
    e.scene(gym, t, menu ? this.preview : game.fighters[0], menu ? this.preview : game.fighters[1]);
    if (gym) hangingBags(e, eye, t);
    for (let i=0; i<(menu ? 1 : 2); i++) {
      const b = menu ? this.preview : game.fighters[i];
      drawBoxer(e, b, t, menu && !select);
      solid(e, 'shadow', null, b.x, .004, b.z, 1.57, 1, 1.35+b.fall, '#d00000', 0, 0, b.yaw);
      for (let s = -1; s <= 1; s += 2) {
        const x = b.x+s*(.17*cos(b.yaw)+.22*sin(b.yaw)), z = b.z+s*(.22*cos(b.yaw)-.17*sin(b.yaw));
        solid(e, 'shadow', null, x, .006, z, .47, 1, .73, '#ed0000', 0, 0, b.yaw);
      }
      if (!menu) {
        const pt = e.project(b.x, b.headHeight+.17, b.z);
        b.screenX = pt[0];
        b.screenY = pt[1];
      }
    }
    e.flush();
  }
}
