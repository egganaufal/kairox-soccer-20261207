// Synthesized sound for Comet Cup: every effect is built with WebAudio, so the
// game ships no audio files and makes no network request.
export function createAudio() {
  let context = null;
  let muted = false;
  let crowdGain = null;
  let crowdSource = null;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return context;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    return context;
  }

  function noiseBuffer(ctx, seconds) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function blip(frequency, duration, type, volume, slideTo) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  function whistleBlast(count) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    for (let i = 0; i < count; i += 1) {
      const start = ctx.currentTime + i * 0.32;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = 2150;
      lfo.frequency.value = 28;
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain).connect(oscillator.frequency);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.setValueAtTime(0.12, start + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.3);
      lfo.start(start);
      lfo.stop(start + 0.3);
    }
  }

  function crowdCheer(big) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx, 2.2);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    const peak = big ? 0.5 : 0.22;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.1);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + 2.2);
  }

  function startCrowdBed() {
    const ctx = ensureContext();
    if (!ctx || crowdSource) return;
    crowdSource = ctx.createBufferSource();
    crowdSource.buffer = noiseBuffer(ctx, 3);
    crowdSource.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = muted ? 0 : 0.035;
    crowdSource.connect(filter).connect(crowdGain).connect(ctx.destination);
    crowdSource.start();
  }

  return {
    unlock() {
      ensureContext();
      startCrowdBed();
    },
    kick(power) {
      blip(150, 0.09, 'sine', 0.25 + power * 0.3, 60);
    },
    pass() {
      blip(320, 0.07, 'triangle', 0.18, 180);
    },
    bounce() {
      blip(90, 0.05, 'sine', 0.12, 55);
    },
    whistle(count) {
      whistleBlast(count);
    },
    goal() {
      crowdCheer(true);
      blip(220, 0.5, 'sawtooth', 0.1, 440);
      blip(277, 0.5, 'sawtooth', 0.1, 554);
      blip(330, 0.5, 'sawtooth', 0.1, 660);
    },
    cheer() {
      crowdCheer(false);
    },
    toggleMute() {
      muted = !muted;
      if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.035;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
