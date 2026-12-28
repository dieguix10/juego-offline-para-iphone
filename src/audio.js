let ac, master, wind; export const snd = { on: true };
export function startAudio() {
  if (ac) { ac.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.gain.value = snd.on ? .5 : 0; master.connect(ac.destination);
  const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .98 + (Math.random() * 2 - 1) * .02; d[i] = l * 6; }
  const s = ac.createBufferSource(); s.buffer = n; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; wind = ac.createGain(); wind.gain.value = .12; s.connect(f).connect(wind).connect(master); s.start(); noise = n;
}
let noise;
export const setSound = v => { snd.on = v; if (master) master.gain.value = v ? .5 : 0; };
export const setWind = v => { if (wind) wind.gain.setTargetAtTime(.1 + v * .5, ac.currentTime, 1); };
const tone = (f, t, dur, type = 'sine', g = .15, to) => { const o = ac.createOscillator(), a = ac.createGain(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + dur); a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + dur); o.connect(a).connect(master); o.start(n); o.stop(n + dur); };
const boom = (g, fr, dur) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; f.type = 'lowpass'; f.frequency.value = fr; a.gain.setValueAtTime(g, ac.currentTime); a.gain.exponentialRampToValueAtTime(.001, ac.currentTime + dur); s.connect(f).connect(a).connect(master); s.start(0, Math.random() * 2, dur); };
export function play(k) {
  if (!ac || !snd.on) return;
  ({ tap: () => tone(620, 0, .06, 'triangle', .1), place: () => { tone(180, 0, .15, 'square', .08); boom(.4, 700, .2); }, done: () => [523, 659, 784].forEach((f, i) => tone(f, i * .08, .25, 'triangle', .12)), alarm: () => [0, .3, .6].forEach(t => tone(520, t, .24, 'sawtooth', .06, 390)), hit: () => boom(1.6, 500, 1.1), pop: () => { tone(1500, 0, .18, 'square', .06, 200); boom(.5, 1800, .3); }, event: () => [392, 523].forEach((f, i) => tone(f, i * .14, .4, 'sine', .14)), death: () => tone(220, 0, 1.2, 'sine', .2, 90), win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * .16, .6, 'triangle', .14)), no: () => tone(160, 0, .15, 'square', .06) })[k]?.();
}
