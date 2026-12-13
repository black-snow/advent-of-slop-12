let ctx: AudioContext | null = null;

export function unlockAudio(): void {
  if (ctx === null) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
}

function tone(freq: number, dur: number, type: OscillatorType, gain = 0.15, slide = 0): void {
  if (ctx === null) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slide !== 0) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + dur);
}

function noise(dur: number, gain = 0.2): void {
  if (ctx === null) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = gain;
  s.buffer = buf;
  s.connect(g).connect(ctx.destination);
  s.start();
}

export function sfx(name: string): void {
  if (ctx === null) return;
  switch (name) {
    case 'hit': noise(0.08, 0.12); break;
    case 'creepdie': tone(300, 0.2, 'square', 0.1, -200); break;
    case 'towerhit': tone(120, 0.15, 'triangle', 0.15, -60); break;
    case 'levelup': tone(440, 0.1, 'square'); tone(660, 0.12, 'square'); break;
    case 'party': tone(300, 0.25, 'sawtooth', 0.1, 400); break;
    case 'drunk': tone(200, 0.3, 'sine', 0.12, 120); break;
    case 'subscribe': tone(520, 0.08, 'square'); tone(780, 0.1, 'square'); break;
    case 'ngf': tone(80, 0.4, 'sawtooth', 0.18, -40); break;
    case 'ancientfall': noise(0.8, 0.25); tone(60, 0.8, 'triangle', 0.2, -30); break;
    case 'cast': tone(600, 0.08, 'triangle', 0.08, 200); break;
    case 'death': tone(150, 0.4, 'sawtooth', 0.15, -100); break;
    default: break;
  }
}