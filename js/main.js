'use strict';
const game = new Bout(), canvas = $('ring'), curtain = $('curtain');
let renderer, lostContext = false, frameId, previous = 0, bank = 0, hudWait = 0;
function frame(now) {
  if (lostContext) return;
  // Cap catch-up to 12 steps. Never simulate a long hidden-tab interval.
  const dt = previous ? clamp((now-previous)/1000, 0, .1) : 0;
  previous = now;
  if (!game.paused && game.phase !== 'result') {
    bank += dt;
    while (bank >= STEP) {
      if (bank < STEP*2) renderer.capture(game);
      game.tick(STEP);
      bank -= STEP;
    }
    if (game.phase !== 'result') {
      const rate = game.phase === 'finish' ? .42 : 1;
      renderer.render(game, game.time+(bank-STEP)*rate, dt, bank/STEP);
      if (game.phase !== 'menu') {
        hudWait -= dt;
        if (hudWait <= 0) {
          UI.draw();
          hudWait = max(0, hudWait+1/30);
        }
      }
    }
  } else bank = 0;
  frameId = requestAnimationFrame(frame);
}
function message(title, body) {
  curtain.hidden = false;
  curtain.innerHTML = '<div><h2></h2><p></p></div>';
  curtain.querySelector('h2').textContent = title;
  curtain.querySelector('p').textContent = body;
}
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  lostContext = true;
  cancelAnimationFrame(frameId);
  game.pause();
  message('Graphics interrupted', 'Waiting for the browser to restore the ring. Your fight is paused.');
});
canvas.addEventListener('webglcontextrestored', () => boot(true));
const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
async function boot(restoring=false) {
  try {
    if (!restoring) {
      Store.load();
      Input.bind(game);
      await nextPaint();
      curtain.querySelector('progress').value = 20;
    }
    renderer = new Renderer(canvas);
    if (!restoring) curtain.querySelector('progress').value = 49;
    await nextPaint();
    renderer.load();
    if (!restoring) {
      curtain.querySelector('progress').value = 95;
      UI.init();
    }
    if (restoring && game.fighters.length) renderer.cam = game.fighters[0].yaw+1.01;
    renderer.render(game, game.time, 0);
    if (!restoring) curtain.querySelector('progress').value = 100;
    await nextPaint();
    curtain.hidden = true;
    lostContext = false;
    previous = bank = 0;
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(frame);
  } catch (err) { message('Unable to start Ringside', err.message || 'Please reload with WebGL enabled.'); }
}
boot();
