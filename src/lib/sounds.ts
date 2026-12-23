// Tiny synthesized sound effects via WebAudio - no audio files needed.
// A mute flag lives in localStorage and is toggled on the Statistics page.

const MUTE_KEY = 'quizem.sound.muted';

export function isMuted(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

export function setMuted(muted: boolean) {
  try {
    if (muted) localStorage.setItem(MUTE_KEY, '1');
    else localStorage.removeItem(MUTE_KEY);
  } catch { /* ignore */ }
}

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (isMuted()) return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Cartoon meow: a pitch contour that rises then falls. */
export function playMeow() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1900;
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(620, t);
  osc.frequency.linearRampToValueAtTime(950, t + 0.12);
  osc.frequency.linearRampToValueAtTime(480, t + 0.38);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.16, t + 0.05);
  gain.gain.linearRampToValueAtTime(0.0001, t + 0.4);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.42);
}

/** Purr: a low rumble pulsed at ~27 Hz. */
export function playPurr() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 160;
  lfo.type = 'sine';
  lfo.frequency.value = 27;
  lfoGain.gain.value = 0.07;
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.linearRampToValueAtTime(0.0001, t + 0.7);
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 0.72);
  lfo.stop(t + 0.72);
}

/** Jingle: a rising four-note arpeggio (C5 E5 G5 C6). */
export function playJingle() {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const t = t0 + i * 0.13;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  });
}
