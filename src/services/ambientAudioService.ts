// Soothing Web Audio API synthesis engine for Müneccime:
// - Crystal Orb singing-bowl opening chimes
// - Tarot card parchment rustle + pentatonic celesta chimes
// - Natal chart interactive degree selection bell ticks
// - Continuous optional ambient harmonic soundscape

let audioCtx: AudioContext | null = null;
let sfxEnabled = true;
let ambientEnabled = false;

interface AmbientNodes {
  masterGain: GainNode;
  oscillators: OscillatorNode[];
  lfo: OscillatorNode;
  chimeTimer: number | null;
}

let ambientNodes: AmbientNodes | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay blocks before explicit user gesture
    });
  }
  return audioCtx;
}

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function setSfxEnabled(next: boolean): void {
  sfxEnabled = next;
  if (!next) {
    stopAmbientSoundscape();
  }
}

export function isAmbientPlaying(): boolean {
  return ambientEnabled;
}

function playSoftBellPartial(
  ctx: AudioContext,
  freq: number,
  duration: number,
  peakGain: number,
  attack = 0.03,
  type: OscillatorType = 'sine',
  delay = 0
): void {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(3200, freq * 3.5), now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

/**
 * Warm Tibetan / Crystal Singing Bowl harmonic chime for Crystal Orb openings & scans.
 */
export function playOrbChime(): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // 432Hz-rooted warm singing bowl harmonic cluster
  playSoftBellPartial(ctx, 216, 2.9, 0.065, 0.08, 'sine', 0);
  playSoftBellPartial(ctx, 218.2, 2.7, 0.04, 0.1, 'sine', 0.02); // warm beating detune
  playSoftBellPartial(ctx, 432, 2.4, 0.045, 0.06, 'sine', 0.04);
  playSoftBellPartial(ctx, 648, 2.0, 0.022, 0.05, 'triangle', 0.08);
  playSoftBellPartial(ctx, 864, 1.5, 0.012, 0.08, 'sine', 0.14);
}

/**
 * Crisp parchment card rustle + ascending pentatonic celesta chime on Tarot card pick/flip.
 */
export function playTarotCardChime(cardIndex = 0): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Subtle torn-paper / velvet card slide brush (~55ms filtered noise)
  try {
    const bufferSize = Math.floor(ctx.sampleRate * 0.06);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, now);
    filter.Q.setValueAtTime(1.4, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.032, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  } catch {
    // Ignore buffer failure on constrained browsers
  }

  // Pentatonic chime progression (C5, E5, G5, A5, D6)
  const scale = [523.25, 659.25, 783.99, 880.0, 1174.66];
  const baseFreq = scale[Math.abs(cardIndex) % scale.length];

  playSoftBellPartial(ctx, baseFreq, 1.45, 0.055, 0.015, 'sine', 0.02);
  playSoftBellPartial(ctx, baseFreq * 1.5, 1.15, 0.02, 0.02, 'sine', 0.06);
  playSoftBellPartial(ctx, baseFreq * 2, 0.85, 0.012, 0.02, 'triangle', 0.09);
}

/**
 * Gentle brass-and-wood chime tick when clicking Natal Wheel houses or planets.
 */
export function playAstrolabeTick(kind: 'planet' | 'house' = 'planet'): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const freq = kind === 'planet' ? 587.33 : 440; // D5 or A4
  playSoftBellPartial(ctx, freq, 0.42, 0.032, 0.01, 'sine', 0);
  playSoftBellPartial(ctx, freq * 2, 0.25, 0.01, 0.01, 'sine', 0.02);
}

/** Three bronze coins landing one after the other. */
export function playCoinDrop(): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  [1480, 1720, 1610].forEach((freq, i) => {
    playSoftBellPartial(ctx, freq, 0.34, 0.03, 0.004, 'triangle', i * 0.075);
    playSoftBellPartial(ctx, freq * 1.52, 0.2, 0.014, 0.004, 'sine', i * 0.075 + 0.008);
  });
}

/**
 * Starts a soft, warm cosmic ambient harmonic drone with periodic soft wind-chime drops.
 */
export function startAmbientSoundscape(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ambientNodes) {
    ambientEnabled = true;
    return true;
  }

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.04, now + 1.8);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, now);

  // Subtle slow breathing LFO on filter cutoff
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(0.075, now);
  lfoGain.gain.setValueAtTime(140, now);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start(now);

  filter.connect(masterGain);
  masterGain.connect(ctx.destination);

  const droneFreqs = [108, 162, 216, 324];
  const oscillators = droneFreqs.map((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(f + (idx === 1 ? 0.35 : 0), now);

    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(idx === 0 ? 0.45 : idx === 1 ? 0.25 : 0.16, now);

    osc.connect(pGain);
    pGain.connect(filter);
    osc.start(now);
    return osc;
  });

  // Gentle sparse wind-chime accents every ~6.5 seconds
  const ambientChimeNotes = [432, 540, 648, 864, 972];
  const chimeTimer = window.setInterval(() => {
    if (!ambientEnabled || !audioCtx || audioCtx.state !== 'running') return;
    const f = ambientChimeNotes[Math.floor(Math.random() * ambientChimeNotes.length)];
    playSoftBellPartial(audioCtx, f, 2.2, 0.015, 0.08, 'sine', 0);
  }, 6500);

  ambientNodes = {
    masterGain,
    oscillators,
    lfo,
    chimeTimer,
  };
  ambientEnabled = true;
  return true;
}

export function stopAmbientSoundscape(): void {
  ambientEnabled = false;
  if (!ambientNodes || !audioCtx) {
    ambientNodes = null;
    return;
  }

  const nodes = ambientNodes;
  ambientNodes = null;

  if (nodes.chimeTimer !== null) {
    window.clearInterval(nodes.chimeTimer);
  }

  const now = audioCtx.currentTime;
  try {
    nodes.masterGain.gain.cancelScheduledValues(now);
    nodes.masterGain.gain.setValueAtTime(Math.max(0.0001, nodes.masterGain.gain.value), now);
    nodes.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    window.setTimeout(() => {
      nodes.oscillators.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        nodes.lfo.stop();
        nodes.lfo.disconnect();
        nodes.masterGain.disconnect();
      } catch {
        // ignore
      }
    }, 650);
  } catch {
    // ignore cleanup errors
  }
}

export function toggleAmbientSoundscape(): boolean {
  if (ambientEnabled) {
    stopAmbientSoundscape();
    return false;
  }
  return startAmbientSoundscape();
}
