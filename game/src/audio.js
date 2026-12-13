// Sound: every effect is a small WebAudio synth — no audio files, no network.
// A soft plip for a bite, a rising reel whirr, a coin chime for a catch, a low
// buzz when the line snaps. Muted until the first user gesture, as browsers require.

export function createAudio() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') void ctx.resume();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    cast() {
      tone(520, 0.18, 'sine', 0.12, 180);
    },
    splash() {
      tone(300, 0.12, 'triangle', 0.1, 90);
    },
    bite() {
      tone(880, 0.09, 'square', 0.09);
      setTimeout(() => tone(1170, 0.12, 'square', 0.09), 90);
    },
    hook() {
      tone(660, 0.1, 'triangle', 0.12, 990);
    },
    reelTick() {
      tone(1400, 0.03, 'sine', 0.04);
    },
    catch() {
      tone(523, 0.12, 'triangle', 0.14);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.14), 110);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.16), 220);
    },
    snap() {
      tone(180, 0.35, 'sawtooth', 0.14, 60);
    },
    coin() {
      tone(988, 0.08, 'sine', 0.1);
      setTimeout(() => tone(1319, 0.14, 'sine', 0.1), 80);
    },
    dayOver() {
      tone(392, 0.2, 'triangle', 0.12);
      setTimeout(() => tone(330, 0.2, 'triangle', 0.12), 200);
      setTimeout(() => tone(262, 0.35, 'triangle', 0.12), 400);
    },
  };
}
