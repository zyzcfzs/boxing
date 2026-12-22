'use strict';
const KEYS = {KeyJ: 0, KeyQ: 0, KeyK: 1, KeyE: 1, KeyU: 2, KeyI: 3, KeyO: 4};
const GAME_KEYS = new Set([...Object.keys(KEYS), 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft',
  'ArrowRight', 'ArrowDown', 'KeyZ', 'KeyC', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyF']);
const Input = {
  down: new Set(), buffer: null, slip: 0, slipTime: 0,
  clear() {
    this.down.clear();
    this.slip = this.slipTime = 0;
    this.buffer = null;
  },
  held(a, b) { return this.down.has(a) || this.down.has(b); },
  get side() { return +this.held('KeyA', 'ArrowLeft')-this.held('KeyD', 'ArrowRight'); },
  get forward() { return +this.held('KeyW', 'ArrowUp')-this.held('KeyS', 'ArrowDown'); },
  get block() { return this.held('Space', 'ShiftLeft') || this.down.has('ShiftRight'); },
  punch(type) { this.buffer = {type, body: this.down.has('KeyF'), time: .23}; },
  update(dt) {
    if (this.buffer && ((this.buffer.time -= dt) <= 0 || this.block)) this.buffer = null;
    if (this.slip && (this.slipTime -= dt) <= 0) this.slip = 0;
  },
  bind(g) {
    window.addEventListener('keydown', e => {
      if (!UI.screen || lostContext || e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
      const key = e.code;
      if (!e.repeat) Sound.unlock();
      if (key === 'Escape' || key === 'KeyP') {
        if (!e.repeat) UI.escape(key === 'Escape');
        e.preventDefault();
        return;
      }
      if (g.paused || g.phase === 'menu' || g.phase === 'result') {
        UI.menuKey(e);
        return;
      }
      if (key === 'Tab' || GAME_KEYS.has(key) || g.phase === 'count' || key === 'Enter' || key === 'NumpadEnter') e.preventDefault();
      if (e.repeat) return;
      if (g.phase === 'rest' && (key === 'Enter' || key === 'NumpadEnter' || key === 'Space')) {
        g.nextRound();
        return;
      }
      if (g.phase === 'count') {
        g.mash();
        return;
      }
      if (g.phase !== 'fight' || !GAME_KEYS.has(key)) return;
      this.down.add(key);
      if (key in KEYS) this.punch(KEYS[key]);
      // Positive X is the boxer's left. A short buffer covers the end of a punch.
      if (key === 'KeyZ' || key === 'KeyC') {
        this.slip = key === 'KeyZ' ? 1 : -1;
        this.slipTime = .12;
      }
    });
    window.addEventListener('keyup', e => this.down.delete(e.code));
    const lost = () => {
      this.clear();
      g.pause();
    };
    window.addEventListener('blur', lost);
    document.addEventListener('visibilitychange', () => { if (document.hidden) lost(); });
  }
};
