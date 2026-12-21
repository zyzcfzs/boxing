'use strict';
const KEYS = {KeyJ: 0, KeyQ: 0, KeyK: 1, KeyE: 1, KeyU: 2, KeyI: 3, KeyO: 4};
const GAME_KEYS = new Set([...Object.keys(KEYS), 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft',
  'ArrowRight', 'ArrowDown', 'KeyC', 'ControlLeft', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyF']);
const Input = {
  down: new Set(), buttons: 0, buffer: null, pending: null, slip: 0, dx: 0, dy: 0,
  clear() {
    this.down.clear();
    this.buttons = this.slip = this.dx = this.dy = 0;
    this.pending = this.buffer = null;
  },
  held(a, b) { return this.down.has(a) || this.down.has(b); },
  get side() { return +this.held('KeyA', 'ArrowLeft')-this.held('KeyD', 'ArrowRight'); },
  get forward() { return +this.held('KeyW', 'ArrowUp')-this.held('KeyS', 'ArrowDown'); },
  get block() { return this.held('Space', 'ShiftLeft') || this.down.has('ShiftRight') || (this.buttons&4) !== 0 || (this.buttons&3) === 3; },
  punch(type) { this.buffer = {type, body: this.down.has('KeyF'), time: .23}; },
  mouseStrike() {
    const p = this.pending;
    if (!p) return;
    this.pending = null;
    if (this.block) return;
    const type = this.dy < -25 && -this.dy > abs(this.dx) ? 4 : abs(this.dx) > 29 ? p.type+2 : p.type;
    this.punch(type);
    this.dx = this.dy = 0;
  },
  update(dt) {
    if (this.pending && (this.pending.time -= dt) <= 0) this.mouseStrike();
    if (this.buffer && ((this.buffer.time -= dt) <= 0 || this.block)) this.buffer = null;
  },
  bind(g) {
    window.addEventListener('keydown', e => {
      if (!UI.screen || lostContext) return;
      Sound.unlock();
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) UI.escape(e.code === 'Escape');
        e.preventDefault();
        return;
      }
      if (g.paused || g.phase === 'menu' || g.phase === 'result') return;
      if (g.phase === 'rest' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        if (!e.repeat) g.nextRound();
        return;
      }
      if (GAME_KEYS.has(e.code) || g.phase === 'count') e.preventDefault();
      if (e.repeat) return;
      if (g.phase === 'count') {
        g.mash();
        return;
      }
      if (g.phase !== 'fight' || !GAME_KEYS.has(e.code)) return;
      this.down.add(e.code);
      if (e.code in KEYS) this.punch(KEYS[e.code]);
      if (e.code === 'KeyC' || e.code === 'ControlLeft') this.slip = this.side || 1;
    });
    window.addEventListener('keyup', e => this.down.delete(e.code));
    window.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mousedown', e => {
      Sound.unlock();
      if (g.paused || e.target.closest('button,input,select,label')) return;
      if (g.phase === 'count') {
        e.preventDefault();
        g.mash();
        return;
      }
      if (g.phase !== 'fight') return;
      e.preventDefault();
      this.buttons = e.buttons;
      if (this.block) {
        this.pending = this.buffer = null;
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      // Hold for a short chord window to distinguish a guard from either punch.
      // Only motion during the press counts. Moving the cursor into the ring
      // before a click must not turn the first straight into a hook.
      this.dx = this.dy = 0;
      this.pending = {type: e.button === 0 ? 0 : 1, time: .135};
    });
    window.addEventListener('mousemove', e => {
      if (!this.pending || g.paused || g.phase !== 'fight') return;
      this.dx += e.movementX;
      this.dy += e.movementY;
    });
    window.addEventListener('mouseup', e => {
      this.buttons = e.buttons;
      if (e.button !== 1) this.mouseStrike();
    });
    const lost = () => {
      this.clear();
      g.pause();
    };
    window.addEventListener('blur', lost);
    document.addEventListener('visibilitychange', () => { if (document.hidden) lost(); });
  }
};
