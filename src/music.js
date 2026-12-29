// Música que se compone sola según lo que pasa: acordes lentos, notas sueltas y un pulso en los combates.
const N = m => 440 * 2 ** ((m - 69) / 12);
const MOODS = { // acordes en notas MIDI, escala para la melodía, cuánto suena
  title: { ch: [[38, 57, 62, 65], [34, 58, 62, 65], [41, 57, 60, 65], [36, 55, 60, 64]], sc: [69, 72, 74, 77, 81], gap: 2.2, cut: 900 },
  day: { ch: [[41, 57, 60, 67], [38, 57, 62, 65], [34, 58, 62, 69], [36, 55, 60, 67]], sc: [72, 74, 77, 79, 81, 84], gap: 2.6, cut: 1100 },
  night: { ch: [[38, 53, 57, 64], [34, 53, 58, 65], [43, 55, 58, 62], [33, 55, 57, 64]], sc: [69, 72, 74, 76, 81], gap: 4.5, cut: 620 },
  dung: { ch: [[26, 38, 45, 53], [27, 39, 46, 51], [26, 38, 45, 50], [24, 36, 43, 51]], sc: [62, 63, 69, 70, 74], gap: 5.5, cut: 420 },
  soft: { ch: [[45, 57, 60, 64], [41, 53, 60, 65], [48, 55, 60, 67], [43, 55, 59, 62]], sc: [69, 72, 76, 79, 81, 84], gap: 1.5, cut: 1000 },
  fight: { ch: [[26, 38, 50, 57], [29, 41, 53, 56], [24, 36, 48, 55], [27, 39, 51, 58]], sc: [62, 65, 69, 72], gap: 1.6, cut: 800, beat: .3 },
};
export class Music {
  constructor(ac, out) {
    this.ac = ac; this.g = ac.createGain(); this.g.gain.value = 0; this.g.connect(out); this.lp = ac.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 800; this.lp.connect(this.g);
    const d = ac.createDelay(1.5), f = ac.createGain(), t = ac.createBiquadFilter(); d.delayTime.value = .47; f.gain.value = .46; t.type = 'lowpass'; t.frequency.value = 1700; this.echo = ac.createGain(); this.echo.gain.value = .55; this.echo.connect(d); d.connect(t).connect(f).connect(d); t.connect(this.g); this.i = 0; this.nextC = this.nextN = this.nextB = 0;
  }
  voice(f, at, dur, type, vol, to, atk) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + atk); g.gain.setValueAtTime(vol, Math.max(at + atk, at + dur * .55)); g.gain.linearRampToValueAtTime(0, at + dur); o.connect(g).connect(to); o.start(at); o.stop(at + dur + .05); }
  tick(mood, on) { // se llama varias veces por segundo y deja programado el siguiente trozo
    const a = this.ac, t = a.currentTime, M = MOODS[mood] || MOODS.day; this.g.gain.setTargetAtTime(on ? .85 : 0, t, .8); if (!on || a.state !== 'running') return; this.lp.frequency.setTargetAtTime(M.cut, t, 1.5);
    if (mood === 'fight' && this.mood !== 'fight') this.nextC = Math.min(this.nextC, t + .1); this.mood = mood; for (const k of ['nextC', 'nextN', 'nextB']) if (this[k] < t) this[k] = t + .05;
    if (this.nextC < t + .6) { const c = M.ch[this.i++ % 4], len = M.beat ? 4.8 : 9, at = this.nextC; this.chord = c; c.forEach((n, i) => { this.voice(N(n), at, len + 2.4, i ? 'triangle' : 'sine', i ? .05 : .15, this.lp, M.beat ? .5 : 2.6); if (i) this.voice(N(n) * 1.004, at, len + 2.4, 'sawtooth', .011, this.lp, M.beat ? .5 : 3); }); this.nextC += len; }
    if (this.nextN < t + .6) { const n = M.sc[Math.floor(Math.random() * M.sc.length)], at = this.nextN; if (Math.random() < .8) { this.voice(N(n), at, 1.5, 'sine', .05, this.echo, .01); if (Math.random() < .35) this.voice(N(n + (Math.random() < .5 ? 5 : 7)), at + .235, 1.3, 'sine', .03, this.echo, .01); } this.nextN += M.gap * (.5 + Math.random()); }
    if (M.beat) while (this.nextB < t + .6) { const at = this.nextB, k = this.k = ((this.k ?? -1) + 1) % 8, r = N((this.chord || M.ch[0])[0] + 12); this.voice(r * (k === 6 ? 1.5 : 1), at, .22, 'sawtooth', k % 4 ? .05 : .09, this.lp, .008); if (k % 4 === 0) this.voice(48, at, .26, 'sine', .3, this.g, .004); this.nextB += M.beat; }
  }
}
