// Web Audio API synthesizer for distinct money sounds (Entrada = positive, Saída = negative)

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Bright, joyful "cha-ching!" ascending coin & register chime for Entradas (bom).
 */
export function playIncomePaidSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Short crisp mechanical register click (filtered noise)
    const bufferSize = Math.floor(ctx.sampleRate * 0.045);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(3400, now);
    bandpass.Q.setValueAtTime(2.5, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Ascending bright coin notes: C6 -> E6 -> G6 -> C7
    const notes = [
      { freq: 1046.5, time: 0.0, dur: 0.14, gain: 0.14 },
      { freq: 1318.51, time: 0.055, dur: 0.16, gain: 0.15 },
      { freq: 1567.98, time: 0.11, dur: 0.22, gain: 0.16 },
      { freq: 2093.0, time: 0.165, dur: 0.55, gain: 0.2 },
    ];

    notes.forEach(({ freq, time, dur, gain }) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + time);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now + time);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.22, now + time);

      env.gain.setValueAtTime(0.001, now + time);
      env.gain.linearRampToValueAtTime(gain, now + time + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0008, now + time + dur);

      osc.connect(env);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);
      env.connect(ctx.destination);

      osc.start(now + time);
      overtone.start(now + time);
      osc.stop(now + time + dur + 0.02);
      overtone.stop(now + time + dur + 0.02);
    });
  } catch {
    // Ignore audio errors silently
  }
}

/**
 * Distinct descending "money leaving / spending" tone for Saídas (ruim).
 */
export function playExpensePaidSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Soft coin tap followed by descending minor steps + downward pitch slide
    const steps = [
      {
        startFreq: 587.33,
        endFreq: 554.37,
        time: 0.0,
        dur: 0.11,
        gain: 0.13,
        type: "triangle" as OscillatorType,
      },
      {
        startFreq: 440.0,
        endFreq: 415.3,
        time: 0.1,
        dur: 0.13,
        gain: 0.14,
        type: "triangle" as OscillatorType,
      },
      {
        startFreq: 349.23,
        endFreq: 311.13,
        time: 0.21,
        dur: 0.16,
        gain: 0.15,
        type: "sawtooth" as OscillatorType,
      },
      {
        startFreq: 293.66,
        endFreq: 185.0,
        time: 0.33,
        dur: 0.36,
        gain: 0.14,
        type: "sawtooth" as OscillatorType,
      },
    ];

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.65);
    filter.connect(ctx.destination);

    steps.forEach(({ startFreq, endFreq, time, dur, gain, type }) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now + time);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + time + dur);

      env.gain.setValueAtTime(0.001, now + time);
      env.gain.linearRampToValueAtTime(gain, now + time + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0008, now + time + dur);

      osc.connect(env);
      env.connect(filter);

      osc.start(now + time);
      osc.stop(now + time + dur + 0.02);
    });
  } catch {
    // Ignore audio errors silently
  }
}

/**
 * Celebratory uplifting chime when an order is marked as "Concluído".
 */
export function playOrderCompletedSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [
      { freq: 783.99, time: 0.0, dur: 0.14, gain: 0.14 }, // G5
      { freq: 987.77, time: 0.07, dur: 0.16, gain: 0.15 }, // B5
      { freq: 1174.66, time: 0.14, dur: 0.2, gain: 0.16 }, // D6
      { freq: 1567.98, time: 0.21, dur: 0.58, gain: 0.2 }, // G6
    ];

    notes.forEach(({ freq, time, dur, gain }) => {
      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      const env = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + time);

      shimmer.type = "sine";
      shimmer.frequency.setValueAtTime(freq * 2, now + time);
      shimmerGain.gain.setValueAtTime(0.2, now + time);

      env.gain.setValueAtTime(0.001, now + time);
      env.gain.linearRampToValueAtTime(gain, now + time + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0008, now + time + dur);

      osc.connect(env);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(env);
      env.connect(ctx.destination);

      osc.start(now + time);
      shimmer.start(now + time);
      osc.stop(now + time + dur + 0.02);
      shimmer.stop(now + time + dur + 0.02);
    });
  } catch {
    // Ignore audio errors silently
  }
}

/**
 * Crisp, friendly confirmation pop/chime when saving or registering items across the system.
 */
export function playSaveSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [
      { freq: 659.25, time: 0.0, dur: 0.11, gain: 0.11 }, // E5
      { freq: 880.0, time: 0.055, dur: 0.13, gain: 0.12 }, // A5
      { freq: 1174.66, time: 0.11, dur: 0.28, gain: 0.14 }, // D6
    ];

    notes.forEach(({ freq, time, dur, gain }) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + time);

      env.gain.setValueAtTime(0.001, now + time);
      env.gain.linearRampToValueAtTime(gain, now + time + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0008, now + time + dur);

      osc.connect(env);
      env.connect(ctx.destination);

      osc.start(now + time);
      osc.stop(now + time + dur + 0.02);
    });
  } catch {
    // Ignore audio errors silently
  }
}
