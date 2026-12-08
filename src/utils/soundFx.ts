let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function playGameSound(
  type: 'click' | 'attack' | 'conquer' | 'defense' | 'turn' | 'victory' | 'error',
  enabled: boolean
): void {
  if (!enabled) return;
  try {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (freq: number, dur: number, offset = 0, wave: OscillatorType = 'sine', vol = 0.06) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(vol, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur);
    };

    switch (type) {
      case 'click':
        playTone(540, 0.06, 0, 'sine', 0.04);
        break;
      case 'attack':
        playTone(220, 0.12, 0, 'sawtooth', 0.05);
        playTone(150, 0.16, 0.08, 'triangle', 0.05);
        break;
      case 'defense':
        playTone(480, 0.09, 0, 'triangle', 0.05);
        playTone(720, 0.12, 0.07, 'sine', 0.05);
        break;
      case 'conquer':
        playTone(440, 0.12, 0, 'triangle', 0.06);
        playTone(554, 0.12, 0.1, 'triangle', 0.06);
        playTone(659, 0.22, 0.2, 'triangle', 0.07);
        break;
      case 'turn':
        playTone(392, 0.09, 0, 'sine', 0.05);
        playTone(523, 0.14, 0.08, 'sine', 0.05);
        break;
      case 'victory':
        playTone(523, 0.15, 0, 'triangle', 0.07);
        playTone(659, 0.15, 0.12, 'triangle', 0.07);
        playTone(784, 0.18, 0.24, 'triangle', 0.07);
        playTone(1046, 0.35, 0.38, 'triangle', 0.08);
        break;
      case 'error':
        playTone(190, 0.14, 0, 'sawtooth', 0.05);
        break;
    }
  } catch {
    // Ignore audio errors
  }
}
