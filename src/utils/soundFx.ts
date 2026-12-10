let audioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let masterGain: GainNode | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

let ambientCarrier: OscillatorNode | null = null;
let ambientMod: OscillatorNode | null = null;
let ambientModGain: GainNode | null = null;
let ambientOutGain: GainNode | null = null;
let userUnlocked = false;
let ambientRequested = false;
let ambientMuted = false;
let visibilityHookAttached = false;

function ensureAudioGraph(): { ctx: AudioContext; bus: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
    masterCompressor = audioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-18, audioCtx.currentTime);
    masterCompressor.knee.setValueAtTime(24, audioCtx.currentTime);
    masterCompressor.ratio.setValueAtTime(4, audioCtx.currentTime);
    masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
    masterCompressor.release.setValueAtTime(0.18, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);

    masterCompressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    // Pre-generate & cache 0.5s white noise buffer once
    const length = Math.floor(audioCtx.sampleRate * 0.5);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      channel[i] = Math.random() * 2 - 1;
    }
    cachedNoiseBuffer = buffer;
  }

  if (!visibilityHookAttached && typeof document !== 'undefined') {
    visibilityHookAttached = true;
    document.addEventListener('visibilitychange', () => {
      if (!audioCtx) return;
      if (document.hidden) {
        if (audioCtx.state === 'running') {
          void audioCtx.suspend();
        }
      } else if (userUnlocked && ambientRequested && !ambientMuted) {
        void audioCtx.resume();
      }
    });
  }

  return { ctx: audioCtx, bus: masterCompressor! };
}

export async function unlockAudioContext(): Promise<void> {
  const graph = ensureAudioGraph();
  if (!graph) return;
  userUnlocked = true;
  if (graph.ctx.state === 'suspended') {
    try {
      await graph.ctx.resume();
    } catch {
      // Ignore autoplay blocks
    }
  }
}

function playFilteredNoise(
  ctx: AudioContext,
  bus: AudioNode,
  filterType: BiquadFilterType,
  freq: number,
  q: number,
  dur: number,
  vol: number,
  offset = 0
): void {
  if (!cachedNoiseBuffer) return;
  const now = ctx.currentTime + offset;
  const src = ctx.createBufferSource();
  src.buffer = cachedNoiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, now);
  filter.Q.setValueAtTime(q, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  src.start(now);
  src.stop(now + dur);
}

export function startAmbientBed(enabled: boolean): void {
  ambientRequested = enabled;
  if (!enabled || ambientMuted || !userUnlocked) return;
  const graph = ensureAudioGraph();
  if (!graph || ambientCarrier) return;

  const { ctx, bus } = graph;
  const now = ctx.currentTime;

  const carrier = ctx.createOscillator();
  carrier.type = 'sine';
  carrier.frequency.setValueAtTime(110, now);

  const mod = ctx.createOscillator();
  mod.type = 'sine';
  mod.frequency.setValueAtTime(55, now);

  const modGain = ctx.createGain();
  modGain.gain.setValueAtTime(14, now);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(340, now);

  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(0.0001, now);
  outGain.gain.linearRampToValueAtTime(0.015, now + 0.8);

  mod.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(filter);
  filter.connect(outGain);
  outGain.connect(bus);

  carrier.start(now);
  mod.start(now);

  ambientCarrier = carrier;
  ambientMod = mod;
  ambientModGain = modGain;
  ambientOutGain = outGain;
}

export function stopAmbientBed(): void {
  ambientRequested = false;
  if (!ambientCarrier || !audioCtx) return;
  const now = audioCtx.currentTime;
  try {
    ambientOutGain?.gain.setTargetAtTime(0.0001, now, 0.08);
    ambientCarrier.stop(now + 0.25);
    ambientMod?.stop(now + 0.25);
  } catch {
    // Ignore stop race
  }
  ambientCarrier = null;
  ambientMod = null;
  ambientModGain = null;
  ambientOutGain = null;
}

export function setAmbientMuted(muted: boolean, soundEnabled: boolean): void {
  ambientMuted = muted;
  if (muted || !soundEnabled) {
    stopAmbientBed();
  } else {
    void unlockAudioContext().then(() => startAmbientBed(true));
  }
}

export function isAmbientBedActive(): boolean {
  return Boolean(ambientCarrier) && !ambientMuted;
}

export function playGameSound(
  type: 'click' | 'attack' | 'conquer' | 'defense' | 'turn' | 'victory' | 'error',
  enabled: boolean
): void {
  if (!enabled) return;
  try {
    const graph = ensureAudioGraph();
    if (!graph) return;
    userUnlocked = true;
    const { ctx, bus } = graph;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      dur: number,
      offset = 0,
      wave: OscillatorType = 'sine',
      vol = 0.06
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(vol, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now + offset);
      osc.stop(now + offset + dur);
    };

    switch (type) {
      case 'click':
        playTone(540, 0.055, 0, 'sine', 0.04);
        break;
      case 'attack':
        playFilteredNoise(ctx, bus, 'lowpass', 360, 1.2, 0.22, 0.08, 0);
        playTone(210, 0.13, 0, 'sawtooth', 0.045);
        playTone(145, 0.16, 0.08, 'triangle', 0.045);
        break;
      case 'defense':
        playFilteredNoise(ctx, bus, 'bandpass', 1450, 2.2, 0.11, 0.03, 0);
        playTone(480, 0.09, 0, 'triangle', 0.05);
        playTone(720, 0.12, 0.07, 'sine', 0.05);
        break;
      case 'conquer':
        playFilteredNoise(ctx, bus, 'lowpass', 480, 1.0, 0.28, 0.06, 0);
        playTone(440, 0.12, 0, 'triangle', 0.06);
        playTone(554, 0.12, 0.1, 'triangle', 0.06);
        playTone(659, 0.24, 0.2, 'triangle', 0.07);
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
