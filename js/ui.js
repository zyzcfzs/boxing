'use strict';
const $ = id => document.getElementById(id);
const iconPaths = {
  next: 'M8 5l7 7-7 7', back: 'M16 5l-7 7 7 7', arrow: 'M3 12h17m-6-6 6 6-6 6',
  sound: 'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
  close: 'M5 5l14 14M19 5 5 19', pause: 'M8 5v14m8-14v14',
  match: 'M7 3h10v5c0 4-2 7-5 7s-5-3-5-7zM7 5H3c0 5 1 7 5 7M17 5h4c0 5-1 7-5 7m-4 3v5m-4 1h8',
  spar: 'M12 2v2m-2-1L7 7m7-4 3 4M8 7h8q2 0 2 2v10q0 2-2 2H8q-2 0-2-2V9q0-2 2-2zM6 11h12M6 17h12',
  settings: 'M10 2h4l.6 2.6L17 6l2.5-.8 2 3.5-1.9 1.8v3l1.9 1.8-2 3.5L17 18l-2.4 1.4L14 22h-4l-.6-2.6L7 18l-2.5.8-2-3.5 1.9-1.8v-3L2.5 8.7l2-3.5L7 6l2.4-1.4zM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0',
  help: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M9 9a3 3 0 1 1 4 2.8q-1 .3-1 2.2m0 3v.1',
  stats: 'M4 20v-7h3v7zM11 20V4h3v16zM18 20V9h3v11z',
  diff: 'M3 20v-4h3v4zM10 20v-9h3v9zM17 20V5h3v15z',
  reset: 'M4 4v6h6M4 10a8 8 0 1 1 1 7', shuffle: 'M2 6h4c4 0 7 12 11 12h4m-3-3 3 3-3 3M2 18h4q2 0 4-4m4-5q1-3 4-3h3m-3-3 3 3-3 3'
};
const icon = k => '<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+iconPaths[k]+'"/></svg>';
const flag = id => '<i role="img" aria-label="'+ROSTER[id].country+'" class="flag '+ROSTER[id].flag+'"></i>';
const cap = s => s.charAt(0).toUpperCase()+s.slice(1);
const last = id => ROSTER[id].name.split(' ')[1];
function button(action, label, style='', title='') {
  return '<button class="'+style+'" data-do="'+action+'" '+(title ? 'aria-label="'+title+'" title="'+title+'"' : '')+'>'+label+'</button>';
}
const arrowBtn = (a, i, label) => button(a, icon(i), 'round', label);
const kbd = k => '<kbd>'+k+'</kbd>';
const explainMode = (name, desc) => '<div class="explain">'+icon(name)+'<div>'+desc+'</div></div>';
const controls = () => '<div class="controls">'+[
  ['Move & circle', 'W A S D / Arrows'], ['Left jab', 'J / Q'], ['Right cross', 'K / E'],
  ['Left / right hook', 'U / I'], ['Uppercut', 'O'],
  ['Body shot', 'Hold F + punch'], ['Guard', 'Space / Shift'],
  ['Slip left / right', 'Z / C'], ['Get up', 'Tap keys repeatedly'], ['Pause', 'Esc / P']
].map(([key, v]) => '<div><span>'+key+'</span><b>'+v+'</b></div>').join('')+'</div>';
const menuHints = (special='') => '<div class="menuHints">'+special+'<span>'+kbd('↑ ↓')+' Navigate</span><span>'+kbd('Enter')+' Select</span></div>';
// Custom condensed wordmark drawn as paths, including a distressed print texture.
const logo = `<div class="brand" role="img" aria-label="Ringside Boxing">
<svg viewBox="0 0 540 137" aria-hidden="true">
<defs>
<filter id="wear"><feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="3" seed="12"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="1.4" intercept="-.73"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/></filter>
<path id="mark" fill-rule="evenodd" d="M0 0H54L65 11V52L54 62L67 100H42L31 65H25V100H0ZM25 20V45H40V20Z
M72 0H98V100H72Z M106 0H130L151 50V0H174V100H150L129 50V100H106Z
M194 0H238L250 12V33H224V21H207V79H224V61H215V42H250V89L239 100H193L182 89V12Z
M269 0H312L325 12V33H300V20H283V37L315 46L325 56V88L313 100H269L257 88V67H283V80H300V63L268 54L257 43V12Z
M332 0H358V100H332Z M366 0H419L434 15V85L419 100H366ZM392 21V79H404L408 75V25L404 21Z
M442 0H506V21H468V39H499V59H468V79H506V100H442Z"/>
</defs>
<g transform="translate(24 1) skewX(-11)"><use href="#mark" fill="#060b16" transform="translate(1 5)"/><use href="#mark" fill="#fffaf0"/><use href="#mark" filter="url(#wear)" opacity=".8"/></g>
<g fill="#ff4038"><path d="M2 119H158L154 124H0Z M359 119H513L511 124H355Z"/>
<path id="star" d="m175 111 2.5 7 7 .2-5.5 4.4 1.9 7-6-4-6 4 2-7-5.6-4.4 7-.2Z"/><use href="#star" x="165"/></g>
<text x="260" y="130" fill="#fffaf0" font-family="Arial,sans-serif" font-size="22" text-anchor="middle" font-weight="900" font-style="italic" letter-spacing="8">BOXING</text></svg></div>`;
const TUTORIAL = [
  ['Step into the ring', `<p>Pick your boxer. The game draws a random opponent from the other four fighters. Land clean shots and protect your chin.</p>
    ${explainMode('match', '<b>Match</b>Three rounds of three minutes. Win by KO, TKO or decision.')}
    ${explainMode('spar', '<b>Sparring</b>Practice for as long as you like. Health refills and the fight never ends in a knockout.')}`],
  ['Find your range', `<p>Both boxers turn to face each other. Use ${kbd('W')} to step in and ${kbd('S')} to back away.</p>
    <p>Circle with ${kbd('A')} and ${kbd('D')}. The arrow keys work too. Stay off the ropes so you have room to retreat.</p>
    <p>Use the keyboard to box. Open with a jab and step closer if it falls short.</p>`],
  ['Throw a punch', `<div class="controls">
    <div>Left jab<b>J / Q</b></div><div>Right cross<b>K / E</b></div>
    <div>Left hook<b>U</b></div><div>Right hook<b>I</b></div>
    <div>Uppercut<b>O</b></div></div>
    <p>Hold ${kbd('F')} with any punch to target the body and drain stamina. Aim high for damage and stun. Chain clean hits for a combo bonus.</p>`],
  ['Guard & counter', `<p>Hold ${kbd('Space')} or ${kbd('Shift')} to guard. Release to strike.</p>
    <p>Tap ${kbd('Z')} to slip left or ${kbd('C')} to slip right. You can slip while standing still or moving. Body shots can still connect.</p>
    <p>Block just before impact or slip a punch to earn a short, faster and stronger counter. Try a cross.</p>`],
  ['Beat the count', `<p>The upper bar shows health. The lower bar shows stamina. Tired fighters move and punch more slowly. At zero stamina, your guard breaks. Step back to recover.</p>
    <p>If you go down, <b>tap keys repeatedly</b> to stand before ten. Miss the count and you lose by KO.</p>
    <p>A fifth knockdown in the same round ends the match by TKO. A clean hook or uppercut to the head can very rarely score a direct KO.</p>`],
  ['Go the distance', `<p>Each of the three rounds lasts 3 minutes. Both boxers start each round with full health and zero knockdowns. Press ${kbd('Enter')} to skip the 30-second break.</p>
    <p>Three judges weigh clean punches, damage and defense. The round winner earns 10 points, the loser usually 9, or 8 after a knockdown.</p>
    <p>Win two scorecards to take the decision. Press ${kbd('P')} or ${kbd('Esc')} to pause and check controls at any time.</p>`],
  ['Controls', controls()]
];
const statRows = [['Landed / thrown', s => s.landed+' / '+s.thrown], ['Accuracy', s => accuracy(s)+'%'], ['Blocks', s => s.blocks], ['Dodges', s => s.dodges],
  ['Combos', s => s.combos], ['Damage dealt', s => s.damage.toFixed(1)], ['Damage taken', s => s.taken.toFixed(1)], ['Head shots', s => s.head],
  ['Body shots', s => s.body], ['Counters', s => s.counters], ['Best combo', s => s.best], ['Knockdowns scored', s => s.kd]];
function statsTable(ids, stats, live=false) {
  return '<table class="stats"><thead><tr><th>'+(live ? 'Live stats' : 'Fight stats')+'</th><th>'+last(ids[0])+'</th><th>'+last(ids[1])+'</th></tr></thead><tbody>'+
    statRows.slice(0, live ? 7 : statRows.length).map(([label, fn], i) => '<tr><td>'+label+'</td>'+stats.map((s, j) => '<td id="stat'+i+j+'">'+fn(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function pointPair(c) { return c[0]+'–'+c[1]; }
function scorecard(cards, ids) {
  const row = (label, arr) => '<tr><td>'+label+'</td>'+arr.map(p => '<td>'+pointPair(p)+'</td>').join('')+'</tr>';
  return '<div><h3>Judges’ scorecard</h3><p class="note">'+last(ids[0])+' vs '+last(ids[1])+' · Completed rounds</p><table><thead><tr><th>Round</th><th>J1</th><th>J2</th><th>J3</th></tr></thead><tbody>'+
    cards.map((r, i) => row(i+1, r)).join('')+'</tbody><tfoot>'+row('Total', totals(cards))+'</tfoot></table></div>';
}
const UI = {
  page: '', step: 0, pick: 0, pool: [], cursor: 0, pendingMode: null,
  init() {
    this.screen = $('screen');
    this.hud = $('hud');
    // Retain keyboard selection if the browser focuses the page background.
    this.screen.addEventListener('focusout', event => {
      if (event.relatedTarget) return;
      const previous = event.target;
      queueMicrotask(() => {
        if (document.hasFocus() && document.activeElement === document.body && previous.isConnected)
          previous.focus({preventScroll:true});
      });
    });
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    for (let i = 0; i < 10; i++) {
      const el = document.createElement('strong');
      $('effects').appendChild(el);
      // Replay pooled animations without forcing a layout pass on every hit.
      el.motion = el.animate([
        {opacity: 0, transform: 'translate(-50%,0) scale(.6)'},
        {offset: .14, opacity: 1, transform: 'translate(-50%,-1em) scale(1.1)'},
        {offset: .70, opacity: 1},
        {opacity: 0, transform: 'translate(-50%,-3em)'}
      ], {duration: 920, easing: 'ease-out'});
      el.motion.cancel();
      this.pool.push(el);
    }
    this.flare = $('flash').animate([{opacity: .56}, {opacity: 0}], {duration: 180, easing: 'ease-out'});
    this.flare.cancel();
    // Only explicit interface buttons handle clicks. The canvas and count
    // overlay never convert pointer input into boxing or recovery commands.
    this.screen.addEventListener('click', e => {
      const control = e.target.closest('button[data-do]');
      if (!control || control.disabled || lostContext) return;
      Sound.unlock();
      Sound.tap();
      this.action(control.dataset.do);
    });
    this.screen.addEventListener('input', e => {
      const key = e.target.dataset.setting;
      if (key) {
        const s = Store.data.settings;
        s[key] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value;
        if (e.target.type === 'range') $(key+'Val').textContent = s[key]+'%';
        Store.save();
        Sound.adjust();
      }
      if (e.target.id === 'remember') this.remember = e.target.checked;
    });
    if (!Store.data.seen) this.tutorial(0); else this.home();
  },
  focusAction(action) {
    const el = this.screen.querySelector('[data-do="'+action+'"]') || this.screen.querySelector('button,input,select');
    if (el) el.focus({preventScroll: true});
  },
  menuKey(e) {
    const key = e.code, el = document.activeElement;
    if (key === 'PageDown' || key === 'PageUp') {
      const panel = this.screen.querySelector('.panel') || this.screen;
      panel.scrollBy(0, (key === 'PageDown' ? .8 : -.8)*panel.clientHeight);
      e.preventDefault();
      return;
    }
    const action = el.dataset.do;
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
    const dir = key === 'ArrowLeft' || key === 'ArrowUp' || (key === 'Tab' && e.shiftKey) ? -1 : 1;
    if (key === 'Tab' || key === 'ArrowUp' || key === 'ArrowDown') {
      e.preventDefault();
      const items = [...this.screen.querySelectorAll('button,input,select')];
      if (!items.length) return;
      const i = items.indexOf(el);
      const next = items[i < 0 ? 0 : (i+dir+items.length)%items.length];
      next.focus({preventScroll: true});
      next.scrollIntoView({block:'nearest'});
      return;
    }
    // Native ranges use left/right. Keep up/down available for navigation.
    if (horizontal && el.type === 'range') return;
    const enter = key === 'Enter' || key === 'NumpadEnter' || key === 'Space';
    if (!horizontal && !enter) return;
    e.preventDefault();
    if (e.repeat) return;
    if (el.tagName === 'SELECT') {
      el.selectedIndex = (el.selectedIndex+dir+el.length)%el.length;
      el.dispatchEvent(new Event('input', {bubbles:true}));
    } else if (el.type === 'checkbox') {
      el.checked = !el.checked;
      el.dispatchEvent(new Event('input', {bubbles:true}));
    } else if (horizontal && action === 'difficulty') this.action(action);
    else if (horizontal && this.page === 'select') this.cycle(dir);
    else if (horizontal && this.page === 'tutorial') {
      if (dir < 0 && !this.step) return;
      this.action(dir < 0 ? 'pageBack' : 'pageNext');
    } else if (enter && action) this.action(action);
    else return;
    Sound.tap();
  },
  view(page, html, kind='menu') {
    this.page = page;
    this.screen.className = kind;
    this.screen.innerHTML = html;
    this.screen.scrollTop = 0;
    this.hud.hidden = kind !== 'live' && !game.paused;
    document.body.className = kind;
    if (kind !== 'live') {
      for (const el of this.pool) el.motion.cancel();
      this.flare.cancel();
      const preferred = {home: 'match', tutorial: 'pageNext', select: 'pick', pause: 'resume',
        result: 'restart', settings: 'dismiss', reset: 'settings', records: 'tab-'+this.recordLevel};
      this.focusAction(preferred[page] || 'dismiss');
    }
  },
  tools() {
    return '<div class="tools">'+arrowBtn('mute', Store.data.settings.muted ? 'mute' : 'sound', 'Toggle sound')+
      (document.fullscreenEnabled ? arrowBtn('full', 'expand', 'Toggle fullscreen') : '')+'</div>';
  },
  identity() {
    const id = Store.data.boxer;
    return `<aside class="identity"><div><strong>${ROSTER[id].name}</strong><span>${flag(id)}${ROSTER[id].style}</span></div></aside>`;
  },
  difficulty() {
    return '<div class="difficulty">'+icon('diff')+'Difficulty'+button('difficulty', icon('back')+'<strong>'+cap(Store.data.difficulty)+'</strong>'+icon('next'), 'level', 'Change difficulty')+'</div>';
  },
  home() {
    this.pendingMode = null;
    const mode = (id, name, detail) => button(id, icon(id)+'<strong>'+name+'</strong><small>'+detail+'</small>'+icon('next'), 'mode '+id);
    this.view('home', this.tools()+`<section class="column home">${logo}<div class="modes">
      ${mode('match', 'Match', ROUNDS+' × '+(ROUND_TIME/60)+' min')}${mode('spar', 'Sparring', 'Endless')}
      ${this.difficulty()}</div>
      <nav>${button('tutorial', icon('help')+'How to play')}${button('records', icon('stats')+'Records')}${button('settings', icon('settings')+'Settings')}</nav>${menuHints()}</section>`+this.identity());
  },
  tutorial(step) {
    if (step === 0 && this.page !== 'tutorial') this.remember = true;
    this.step = step;
    const [title, copy] = TUTORIAL[step], final = step === TUTORIAL.length-1;
    this.view('tutorial', this.tools()+`<section class="column tutorial ${final ? 'reference' : ''}">${logo}
      <div class="guide">
      <div class="eyebrow"><i></i> How to play <span>0${step+1} / 0${TUTORIAL.length}</span></div>
      <div class="steps">${TUTORIAL.map((_, i) => '<i class="'+(i <= step ? 'lit' : '')+'"></i>').join('')}</div>
      <h1>${title}</h1>${copy}</div>
      <div class="actions">${step ? button('pageBack', icon('back')+'Back', 'plain') : ''}
      ${button('skip', 'Skip'+(step ? '' : ' tutorial'), 'plain')}${button('pageNext', (final ? 'Main menu' : 'Next')+icon('arrow'), 'primary')}</div>
      <label class="remember"><input id="remember" type="checkbox" ${this.remember ? 'checked' : ''}> Don’t show again</label>
      ${menuHints('<span>'+kbd('← →')+' Pages</span>')}
      </section>`+this.identity());
  },
  closeTutorial() {
    Store.data.seen = !!this.remember;
    Store.save();
    this.home();
  },
  cycle(dir) {
    this.pick = (this.pick+dir+ROSTER.length)%ROSTER.length;
    this.select();
  },
  select() {
    renderer.angle = -.53;
    const f = ROSTER[this.pick];
    const stats = ['Power', 'Speed', 'Stamina', 'Defense', 'Chin', 'Reach'].map((k, i) =>
      `<div><span>${k}</span><div class="track"><i style="width:${f.stats[i]}%"></i></div><b>${f.stats[i]}</b></div>`).join('');
    this.view('select', this.tools()+`<section class="column select">
      <header>${button('selectBack', icon('back')+'Back', 'back')}<span class="eyebrow">${this.pendingMode === 'spar' ? 'Sparring' : 'Match'}</span></header>
      <h2>Choose your boxer</h2>
      <div class="picker">${arrowBtn('prev', 'back', 'Previous boxer')}<h1>${f.name}</h1>${arrowBtn('next', 'next', 'Next boxer')}</div>
      <div class="country">${flag(this.pick)}${f.country}<span>/</span>${f.style}</div>
      <p>${f.bio}</p><div class="attributes">${stats}</div>
      ${this.difficulty()}
      <div class="actions"><span class="draw-note">${icon('shuffle')} Random opponent</span>
      ${button('pick', 'Start fight'+icon('arrow'), 'primary')}</div>
      ${menuHints('<span>'+kbd('← →')+' Boxer</span>')}</section>`);
  },
  choose() {
    Store.data.boxer = this.pick;
    Store.save();
    game.start(this.pendingMode);
  },
  panel(page, title, content, extra='') {
    this.view(page, '<section class="panel '+extra+'"><header><h1>'+title+'</h1>'+arrowBtn('dismiss', 'close', 'Close')+'</header>'+content+'</section>', 'overlay');
  },
  settings() {
    const s = Store.data.settings;
    this.panel('settings', 'Settings', `<p class="note">${kbd('↑ ↓')} Navigate &nbsp; ${kbd('← →')} Adjust &nbsp; ${kbd('Enter')} Toggle</p><div class="form">
      ${[['master', 'Master volume'], ['sfx', 'Sound effects'], ['crowd', 'Crowd']].map(([k, text]) => `<label>${text}<input type="range" data-setting="${k}" min="0" max="100" value="${s[k]}"><output id="${k}Val">${s[k]}%</output></label>`).join('')}
      <label>Graphics quality<select data-setting="quality">${['Low', 'Medium', 'High'].map((v, i) => '<option value="'+i+'" '+(s.quality === i ? 'selected' : '')+'>'+v+'</option>').join('')}</select></label>
      ${[['shake', 'Camera shake'], ['hints', 'HUD hints']].map(([k, label]) => `<label>${label}<input type="checkbox" data-setting="${k}" ${s[k] ? 'checked' : ''}></label>`).join('')}
      </div><p class="note">${Store.memory ? 'Local storage unavailable. Changes last for this session.' : 'Settings and match records are saved in this browser.'}</p>
      <div class="actions">${button('reset', 'Reset all data', 'plain danger')}${button('dismiss', 'Done', 'primary')}</div>`);
  },
  records() {
    const d = Store.data, level = this.recordLevel;
    const list = ROSTER.map((f, id) => {
      const r = Store.stats(id, level);
      return `<tr><td>${flag(id)} ${f.name}</td><td>${r.wins}–${r.losses}–${r.draws}</td><td>${r.kos}</td><td>${r.landed} / ${r.thrown}</td><td>${accuracy(r)}%</td><td>${r.best}</td></tr>`;
    }).join('');
    this.panel('records', 'Records', `<div class="tabs">${['easy', 'difficult'].map(s => button('tab-'+s, cap(s), level === s ? 'active' : '')).join('')}</div>
      <table><thead><tr><th>Boxer</th><th>W–L–D</th><th>KOs</th><th>Landed / thrown</th><th>Accuracy</th><th>Best streak</th></tr></thead><tbody>${list}</tbody></table>
      <h3>Recent matches</h3>${d.history.length ? d.history.map((v, i) => button('history-'+i, `<b>${['W', 'L'][v.winner] || 'D'}</b>
      <span>${last(v.player)} vs ${last(v.opponent)}</span><span>${v.result}</span><small>${cap(v.diff)} · R${v.round}</small>${icon('next')}`, 'history')).join('') : '<p>Finish a match to see the scorecard here.</p>'}`, 'wide');
  },
  history(i) {
    const v = Store.data.history[i], ids = [v.player, v.opponent];
    this.panel('history', last(v.player)+' vs '+last(v.opponent), '<p>'+new Date(v.date).toLocaleDateString()+' · '+cap(v.diff)+' · '+v.result+'</p><div class="split">'+statsTable(ids, v.stats)+scorecard(v.scores, ids)+'</div>', 'wide');
  },
  pause() {
    this.panel('pause', 'Paused', `<div class="split"><div class="options">
      ${button('resume', 'Resume'+icon('arrow'), 'primary')}${button('restart', 'Restart')}${button('controls', 'Controls')}
      ${game.mode === 'spar' ? this.difficulty() : button('cards', 'Scorecard')}${button('quit', 'Quit to menu', 'plain')}</div>
      <div><h3>Controls</h3>${controls()}</div></div>`, 'wide');
  },
  results() {
    const ids = game.fighters.map(f => f.id);
    this.panel('result', ['Victory', 'Defeat'][game.winner] || 'Draw', `
      <div class="eyebrow">${game.verdict} &nbsp; / &nbsp; Round ${game.round} &nbsp; / &nbsp; ${cap(game.level)}</div>
      <div class="split">${statsTable(ids, game.fighters.map(f => f.total))}${scorecard(game.scores, ids)}</div>
      <div class="actions">${button('quit', 'Main menu', 'plain')}${button('change', 'Change boxer')}${button('restart', 'Rematch'+icon('reset'), 'primary')}</div>`, 'wide');
  },
  escape(esc) {
    if (!esc && game.paused) {
      game.resume();
      return;
    }
    if (game.paused || game.phase === 'menu' || game.phase === 'result') {
      if (esc) this.action('dismiss');
      return;
    }
    game.pause();
  },
  action(a) {
    switch (a){
      case 'dismiss':
        if (this.page === 'pause') {
          game.resume();
          break;
        }
        if (game.paused) {
          this.pause();
          break;
        }
        if (this.page === 'history') {
          this.records();
          break;
        }
        if (this.page === 'reset') {
          this.settings();
          break;
        }
        if (this.page === 'tutorial') {
          this.closeTutorial();
          break;
        }
        if (this.page === 'select') {
          this.action('selectBack');
          break;
        }
        if (this.page === 'result') {
          game.quit();
          break;
        }
        this.home(); break;
      case 'match':case 'spar':case 'change':
        if (a === 'change') game.quit();
        this.pendingMode = a === 'change' ? 'match' : a;
        this.pick = Store.data.boxer;
        this.select();
        break;
      case 'selectBack':this.home(); break;
      case 'prev':case 'next':this.cycle(a === 'prev' ? -1 : 1); break;
      case 'pick':this.choose(); break;
      case 'difficulty':
        Store.data.difficulty = Store.data.difficulty === 'easy' ? 'difficult' : 'easy'; Store.save();
        if (game.paused) {
          game.level = Store.data.difficulty;
          game.ai = new Coach(game.level);
        }
        document.querySelector('.level strong').textContent = cap(Store.data.difficulty); break;
      case 'full':
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen().catch(() => {}); break;
      case 'mute':
        Store.data.settings.muted = !Store.data.settings.muted; Store.save(); Sound.adjust();
        document.querySelector('.tools').outerHTML = this.tools(); this.focusAction('mute'); break;
      case 'tutorial':this.tutorial(0); break;
      case 'pageBack':this.tutorial(this.step-1); break;
      case 'pageNext':if (this.step < TUTORIAL.length-1) {
        this.tutorial(this.step+1);
        break;
      }
      case 'skip':this.closeTutorial(); break;
      case 'settings':this.settings(); break;
      case 'reset':this.panel('reset', 'Reset all data?', `<p>This permanently clears your records, match history, settings and tutorial preferences in this browser.</p><div class="actions">${button('settings', 'Cancel')}${button('confirm', 'Reset all data', 'primary')}</div>`); break;
      case 'confirm':Store.reset(); Sound.adjust(); this.home(); break;
      case 'records':this.recordLevel = Store.data.difficulty; this.records(); break;
      case 'controls':this.panel('controls', 'Controls', controls()+button('dismiss', icon('back')+'Back to pause', 'plain')); break;
      case 'cards':this.panel('cards', 'Match', scorecard(game.scores, game.fighters.map(f => f.id))); break;
      case 'pause':game.pause(); break;
      case 'resume':game.resume(); break;
      case 'rest':game.nextRound(); break;
      case 'restart':game.start(game.mode, game.fighters[1].id); break;
      case 'quit':game.quit(); break;
      default:
        if (a.startsWith('history-')) this.history(+a.slice(8));
        if (a.startsWith('tab-')) {
          this.recordLevel = a.slice(4);
          this.records();
        }
    }
  },
  battle() {
    const g = game, spar = g.mode === 'spar';
    const pause = g.phase === 'finish' ? '' : arrowBtn('pause', 'pause', 'Pause (P or Esc)');
    const ids = g.fighters.map(f => f.id);
    const hp = i => `<div class="corner c${i}"><header>${flag(ids[i])}<strong>${ROSTER[ids[i]].name}</strong><span>${i ? 'CPU · '+cap(g.level) : 'You'}</span></header>
      <div class="bar health"><i id="hp${i}"></i><b id="life${i}"></b></div>
      <div class="bar energy"><i id="en${i}"></i></div>
      <div class="punchLine"><span id="hits${i}"></span>${spar ? '' : '<span class="downs" id="downs'+i+'"></span>'}<b id="combo${i}"></b></div>
      <div class="status" id="state${i}"></div></div>`;
    let info = '';
    if (g.phase === 'intro') info = '<div class="announce" id="intro"></div>';
    if (g.phase === 'rest') info = `<div class="break"><section class="panel"><header><h1>Round break</h1><strong id="restClock"></strong></header>
      ${scorecard(g.scores, ids)}<p>Both boxers start the next round at 100 HP with zero knockdowns. Skipping the break gives the same stamina recovery.</p>
      <div class="nextRound">${kbd('Enter')} or ${kbd('Space')} ${button('rest', 'Next round'+icon('arrow'), 'primary')}</div></section></div>`;
    if (g.phase === 'count') info = `<div class="count"><h2>${g.fallen.bot ? 'Opponent down' : 'Knockdown'}</h2>
      <strong id="ten">1</strong><div class="track"><i id="rise"></i></div><b>${g.fallen.bot ? 'Counting…' : 'Tap keys repeatedly to get up'}</b></div>`;
    if (g.phase === 'rise') info = '<div class="announce">Up!<small>Boxers ready</small></div>';
    if (g.phase === 'finish') info = '<div class="announce" id="verdict">'+(g.verdict.includes('KO') ? g.verdict.split(' ')[0] : 'Final bell')+'<small>'+g.verdict+'</small></div>';
    this.view('battle', pause+info, 'live');
    // Keep the bars and stats alive through counts, recoveries and pauses.
    const hudKey = [g.mode,g.round,g.level,g.scores.length,...ids,Store.data.settings.hints].join('/');
    if (hudKey === this.hudKey) {
      this.draw();
      return;
    }
    this.hudKey = hudKey;
    const timer = `<div class="timer"><span>${spar ? 'Sparring' : 'Round '+g.round+' / '+ROUNDS}</span><strong id="clock"></strong></div>`;
    const scores = totals(g.scores).map((s, i) => '<span>J'+(i+1)+' <b>'+pointPair(s)+'</b></span>').join('');
    this.hud.innerHTML = `<div class="top">${hp(0)}${timer}${hp(1)}</div>
      ${spar ? '<div class="liveStats">'+statsTable(ids, g.fighters.map(f => f.total), true)+'</div>' : '<div class="judges">'+scores+'</div>'}
      ${Store.data.settings.hints ? '<div class="hints"><span>'+kbd('WASD')+' Move</span><span>'+kbd('J K')+' Straight</span><span>'+kbd('U I O')+' Power</span><span>'+kbd('F')+' Body</span><span>'+kbd('Space')+' Guard</span><span>'+kbd('Z')+' Slip left</span><span>'+kbd('C')+' Slip right</span></div>' : ''}`;
    this.corners = g.fighters.map((_,i) => ({
      hp: $('hp'+i), energy: $('en'+i), downs: $('downs'+i), health: -1, stamina: -1, n: -1
    }));
    this.draw();
  },
  draw() {
    if (this.page !== 'battle') return;
    const g = game, spar = g.mode === 'spar';
    const put = (id, text) => {
      const e = $(id);
      if (e && e.textContent !== text) e.textContent = text;
    };
    put('clock', clock(spar ? g.elapsed : Math.ceil(max(0, g.left))));
    for (let i = 0; i < 2; i++) {
      const f = g.fighters[i], s = f.total, c = this.corners[i];
      if (c.health !== f.hp) {
        c.health = f.hp;
        c.hp.style.transform = 'scaleX('+f.hp/100+')';
        put('life'+i, Math.ceil(f.hp)+' HP');
      }
      if (c.stamina !== f.energy) {
        c.stamina = f.energy;
        c.energy.style.transform = 'scaleX('+f.energy/100+')';
      }
      put('hits'+i, s.landed+' / '+s.thrown+' landed');
      if (!spar && c.n !== f.downs) {
        c.n = f.downs;
        c.downs.textContent = 'Down '+f.downs+' / '+DOWN_LIMIT;
        c.downs.classList.toggle('danger', f.downs >= DOWN_LIMIT-1);
      }
      put('combo'+i, f.combo >= 2 ? f.combo+'× combo' : '');
      put('state'+i, f.breakTime ? 'Guard broken' : f.stun ? '✦ Stunned ✦' : f.counter ? 'Counter!' : f.energy < 18 ? 'Exhausted' : f.blocking ? 'Guard' : '');
      if (spar) for (let j = 0; j < 7; j++) put('stat'+j+i, String(statRows[j][1](s)));
    }
    if (g.phase === 'intro') {
      const id = g.delay > .86 ? 'versus' : 'fight', el = $('intro');
      if (el.dataset.stage !== id) {
        el.dataset.stage = id;
        el.innerHTML = id === 'versus' ? last(g.fighters[0].id)+' <em>vs</em> '+last(g.fighters[1].id)+'<small>'+(spar ? 'Westside Boxing Club' : 'Ringside Arena')+'</small>' :
          '<small>'+(spar ? 'Sparring' : 'Round '+g.round)+'</small>Fight!';
      }
    }
    if (g.phase === 'finish' && g.replay) {
      const banner = $('verdict');
      if (g.delay > 1.74) {
        banner.className = 'replay';
        put('verdict', 'Slow motion');
      }
      else if (banner.className === 'replay') {
        banner.className = 'announce';
        banner.innerHTML = g.verdict.split(' ')[0]+'<small>'+ROSTER[g.fighters[g.winner].id].name+' wins</small>';
      }
    }
    if (g.phase === 'rest') put('restClock', clock(Math.ceil(g.delay)));
    if (g.phase === 'count') {
      put('ten', String(min(10, Math.floor(g.count)+1)));
      $('rise').style.transform = 'scaleX('+min(1,g.taps/g.need)+')';
    }
  },
  float(f, text, good) {
    const el = this.pool[this.cursor++%this.pool.length];
    el.textContent = text;
    el.style.left = clamp(f.screenX+(f.bot ? 6 : -6), 8, 92)+'%';
    el.style.top = clamp(f.screenY+15, 26, 74)+'%';
    el.className = 'fly '+(good ? 'good' : f.bot ? '' : 'bad');
    el.motion.cancel();
    el.motion.play();
    if (this.reducedMotion.matches) {
      el.motion.currentTime = 280;
      el.motion.pause();
      clearTimeout(el.hideTimer);
      el.hideTimer = setTimeout(() => el.motion.cancel(), 650);
    }
  },
  flash(heavy, bot) {
    if (this.reducedMotion.matches) return;
    $('flash').className = bot ? 'white' : 'red';
    this.flare.cancel();
    this.flare.playbackRate = heavy ? 180/320 : 1;
    this.flare.play();
  }
};
