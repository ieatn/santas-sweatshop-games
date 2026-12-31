// original music and effects, all made in the browser (no audio files)
let ctx, out, music, muted = false, room = 'parlor', next = 0, step = 0;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
export function start() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  out = ctx.createGain(); out.gain.value = muted ? 0 : 0.7; out.connect(ctx.destination);
  music = ctx.createGain(); music.gain.value = 0.2; music.connect(out);
  next = ctx.currentTime + 0.1;
  setInterval(schedule, 80);
}
export function mute(on) { muted = on; if (out) out.gain.value = on ? 0 : 0.7; }
export function setRoom(r) { room = r; step = 0; }
function tone(freq, at, len, type = 'sine', vol = 0.2, to, dest = out) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(dest); o.start(at); o.stop(at + len + 0.02);
}
function noise(at, len, freq, vol, dest = out) {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(dest); s.start(at);
}
// parlor: bouncy and far too happy.  sweatshop: a slow, tired music box.
const jolly = { beat: 0.19, lead: [72,0,76,79, 77,0,74,0, 76,77,79,84, 83,79,74,0, 72,76,79,76, 81,0,77,0, 79,76,74,77, 72,0,72,0], bass: [48,55,50,55,48,57,43,48] };
const gloom = { beat: 0.46, lead: [69,0,0,72, 71,0,0,0, 65,0,69,0, 68,0,0,0, 69,0,76,0, 74,0,72,0, 71,0,68,0, 69,0,0,0], bass: [45,41,38,40,45,41,40,45] };
function schedule() {
  if (ctx.state !== 'running') return;
  const s = room === 'shop' ? gloom : jolly;
  while (next < ctx.currentTime + 0.25) {
    const i = step % 32, n = s.lead[i];
    if (room === 'shop') {
      if (n) { tone(hz(n), next, 1.3, 'sine', 0.13, 0, music); tone(hz(n) * 1.006, next, 1.1, 'triangle', 0.05, 0, music); }
      if (i % 4 === 0) tone(hz(s.bass[i / 4]), next, 1.7, 'triangle', 0.14, 0, music);
      if (i % 11 === 5) tone(1500, next, 0.12, 'sine', 0.08, 700, music);  // drip
    } else {
      if (n) { tone(hz(n), next, 0.28, 'triangle', 0.14, 0, music); tone(hz(n + 12), next, 0.18, 'sine', 0.05, 0, music); }
      if (i % 4 === 0) tone(hz(s.bass[i / 4]), next, 0.3, 'square', 0.05, 0, music);
      if (i % 4 === 2) tone(hz(s.bass[(i - 2) / 4] + 7), next, 0.2, 'square', 0.035, 0, music);
      if (i % 2 === 0) noise(next, 0.07, 7500, 0.12, music);  // sleigh bells
    }
    next += s.beat; step++;
  }
}
// talking: soft little "boop" sounds, not words
function boop(freq, at, vol) { tone(freq * (0.94 + Math.random() * 0.12), at, 0.07, 'sine', vol, freq * 0.9); }
let spoken = 0;
export function letter(who, pitch, ch) {
  if (!ctx || ctx.state !== 'running' || !/[a-z]/i.test(ch) || spoken++ % 4) return;  // only now and then
  boop(who === 'santa' ? 210 : 420, ctx.currentTime, 0.05);
}
export function mumble(pitch) {
  if (!ctx || ctx.state !== 'running') return;
  for (let i = 0; i < 3; i++) boop(240 * pitch, ctx.currentTime + i * 0.11, 0.03);
}
export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (name === 'slap') { noise(t, 0.09, 1800, 1.6); tone(190, t, 0.14, 'sine', 0.5, 55); }
  if (name === 'squeak') { const f = 650 + Math.random() * 500; tone(f, t + 0.07, 0.16, 'square', 0.09, f * 2.1); tone(f * 2, t + 0.24, 0.14, 'square', 0.06, f); }
  if (name === 'hoho') [0, 0.24, 0.48].forEach((d, i) => { tone(150 - i * 12, t + d, 0.2, 'sawtooth', 0.2, 105 - i * 10); tone(450 - i * 40, t + d, 0.16, 'sine', 0.08, 300); });
  if (name === 'snore') { tone(85, t, 0.9, 'sawtooth', 0.05, 120); noise(t + 0.2, 0.6, 250, 0.25); }
  if (name === 'blip') tone(520 + Math.random() * 90, t, 0.06, 'square', 0.04);
  if (name === 'type') noise(t, 0.025, 3200 + Math.random() * 2000, 0.18);
  if (name === 'step') noise(t, 0.05, 380, 0.5);
  if (name === 'door') { tone(95, t, 0.5, 'sawtooth', 0.08, 150); noise(t + 0.45, 0.1, 300, 0.7); }
  if (name === 'delivery') [72, 76, 79, 84, 88].forEach((n, i) => tone(hz(n), t + i * 0.1, 0.5, 'triangle', 0.18));
}
