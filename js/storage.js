'use strict';
const SAVE_KEY = 'ringside.boxing', SAVE_VERSION = 1;
const defaults = () => ({version: SAVE_VERSION, seen: false, boxer: 0, difficulty: 'easy',
  settings: {master: 72, sfx: 85, crowd: 46, quality: 1, shake: true, hints: true, muted: false},
  career: {}, history: []});
const Store = {
  data: defaults(), memory: false,
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!s) return;
      if (s.version !== SAVE_VERSION || !ROSTER[s.boxer] || !['easy', 'difficult'].includes(s.difficulty) ||
        !Array.isArray(s.history) || !s.career || typeof s.career !== 'object' || !s.settings) {
        this.reset();
          return;
      }
      const settings = defaults().settings;
      for (const k of Object.keys(settings)) if (typeof s.settings[k] === typeof settings[k]) settings[k] = s.settings[k];
      for (const k of ['master', 'sfx', 'crowd']) settings[k] = clamp(settings[k], 0, 100);
      settings.quality = Math.round(clamp(settings.quality, 0, 2));
      this.data = {...s, settings, history: s.history.slice(0, 20)};
    } catch (err) {
      this.data = defaults();
      this.save();
    }
  },
  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      this.memory = false;
    }
    catch (err) { this.memory = true; }
  },
  reset() {
    this.data = defaults();
    this.save();
  },
  stats(id, diff) {
    return this.data.career[id+'-'+diff] || {wins: 0, losses: 0, draws: 0, kos: 0, landed: 0, thrown: 0, streak: 0, best: 0};
  },
  record(g) {
    const [a, b] = g.fighters, diff = g.level, r = this.stats(a.id, diff), win = g.winner === 0;
    if (win) r.wins++; else if (g.winner === 1) r.losses++; else r.draws++;
    if (win && /KO/.test(g.verdict)) r.kos++;
    r.streak = win ? r.streak+1 : 0;
    r.best = max(r.streak, r.best);
    r.landed += a.total.landed;
    r.thrown += a.total.thrown;
    this.data.career[a.id+'-'+diff] = r;
    this.data.history.unshift({date: Date.now(), player: a.id, opponent: b.id, diff, winner: g.winner,
      result: g.verdict, round: g.round, scores: g.scores, stats: [a.total, b.total]});
    this.data.history.length = min(20, this.data.history.length);
    this.save();
  }
};
