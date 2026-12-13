// Tiny WebAudio synth: no audio files, everything is oscillators.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start(); o.stop(a.currentTime + dur);
  } catch (e) { /* audio is decoration */ }
}
export const sfx = {
  select: () => tone(660, 0.07, "triangle", 0.06),
  move:   () => tone(300, 0.12, "sine", 0.05, 420),
  swing:  () => tone(900, 0.14, "sawtooth", 0.05, 220),
  hit:    () => { tone(140, 0.18, "square", 0.12, 70); },
  miss:   () => tone(500, 0.16, "sine", 0.06, 900),
  heal:   () => { tone(523, 0.18, "sine", 0.08); setTimeout(() => tone(784, 0.24, "sine", 0.08), 110); },
  death:  () => tone(220, 0.5, "triangle", 0.12, 55),
  turn:   () => { tone(392, 0.14, "triangle", 0.08); setTimeout(() => tone(587, 0.2, "triangle", 0.08), 120); },
  win:    () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, "triangle", 0.1), i * 150)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.36, "triangle", 0.1), i * 180)),
};
