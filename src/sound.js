// Theatre sounds, synthesised with Web Audio: no audio files. Off until the visitor turns it on.
// Knock (a thump on the stage floor), the ghost light's hum, the curtain, cardboard falling, applause, the Morse key.

export function createSound() {
  let ctx = null;
  let master = null;
  let hum = null;
  let on = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);
    return ctx;
  }

  function noiseBuffer(seconds) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function noise({ at = 0, seconds = 0.3, type = 'lowpass', freq = 800, q = 0.7, gain = 0.3, attack = 0.005, sweepTo }) {
    const t0 = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(seconds);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + seconds + 0.05);
  }

  function tone({ at = 0, freq = 80, to, seconds = 0.25, gain = 0.5, type = 'sine' }) {
    const t0 = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + seconds);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  // A radio operator's key: a steady tone for as long as the key is down.
  function beep(seconds) {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.frequency.value = 640;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.012);
    g.gain.setValueAtTime(0.07, t0 + Math.max(0.02, seconds - 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function startHum() {
    if (!ctx || hum) return;
    const a = ctx.createOscillator();
    const b = ctx.createOscillator();
    a.type = 'sawtooth';
    b.type = 'sine';
    a.frequency.value = 60;
    b.frequency.value = 120.4;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.022, ctx.currentTime + 1.2);
    a.connect(filter);
    b.connect(filter);
    filter.connect(g).connect(master);
    a.start();
    b.start();
    hum = { a, b, g };
  }

  function stopHum() {
    if (!hum || !ctx) return;
    const { a, b, g } = hum;
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    a.stop(ctx.currentTime + 0.35);
    b.stop(ctx.currentTime + 0.35);
    hum = null;
  }

  const effects = {
    knock() {
      tone({ freq: 140, to: 55, seconds: 0.22, gain: 0.9 });
      noise({ seconds: 0.09, type: 'bandpass', freq: 1800, q: 1.2, gain: 0.35 });
      noise({ at: 0.03, seconds: 0.5, type: 'lowpass', freq: 300, gain: 0.08 });
    },
    curtain() {
      noise({ seconds: 1.8, type: 'bandpass', freq: 400, sweepTo: 2400, q: 0.6, gain: 0.16, attack: 0.4 });
    },
    rustle() {
      for (let i = 0; i < 5; i += 1) noise({ at: i * 0.06 + Math.random() * 0.03, seconds: 0.08, type: 'highpass', freq: 2500, gain: 0.12 });
    },
    fall() {
      noise({ seconds: 0.35, type: 'lowpass', freq: 900, sweepTo: 200, gain: 0.3 });
      tone({ at: 0.28, freq: 110, to: 60, seconds: 0.2, gain: 0.5 });
    },
    applause() {
      for (let i = 0; i < 70; i += 1) noise({ at: Math.random() * 2.2, seconds: 0.05, type: 'bandpass', freq: 1200 + Math.random() * 1600, q: 0.9, gain: 0.05 + Math.random() * 0.05 });
    },
    beep,
    // The bed of an old broadcast under the understudy's voice: band-limited hiss and the odd crackle.
    static(seconds = 3) {
      noise({ seconds, type: 'bandpass', freq: 2600, q: 0.45, gain: 0.03, attack: 0.25 });
      for (let i = 0; i < seconds * 5; i += 1) noise({ at: Math.random() * seconds, seconds: 0.025, type: 'highpass', freq: 3200, gain: 0.05 + Math.random() * 0.05 });
    },
  };

  // The understudy's lines, spoken by the browser's own voice (no audio files, nothing sent anywhere). Only with
  // sound on, and only in a voice for the page's language: no Malay read out by an English voice.
  const synth = () => (globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance ? globalThis.speechSynthesis : null);
  function voiceFor(lang) {
    const voices = synth()?.getVoices() || [];
    const ours = voices.filter((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(lang));
    if (lang === 'en') return ours.find((v) => /en-gb/i.test(v.lang)) || ours[0] || null;
    return ours[0] || null;
  }

  return {
    get on() {
      return on;
    },
    async setOn(value) {
      on = Boolean(value);
      if (!on) {
        stopHum();
        synth()?.cancel();
        if (ctx && ctx.state === 'running') await ctx.suspend().catch(() => {});
        return on;
      }
      if (!ensure()) {
        on = false;
        return on;
      }
      if (ctx.state !== 'running') await ctx.resume().catch(() => {});
      synth()?.getVoices(); // some browsers load their voices on first ask
      startHum();
      return on;
    },
    /** Say a line on air. Stage directions in brackets are not read out. Returns true if a voice was found. */
    say(text, lang = 'en') {
      const s = synth();
      if (!on || !s) return false;
      const words = String(text).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
      const voice = voiceFor(lang);
      if (!words || !voice) return false;
      try {
        const line = new globalThis.SpeechSynthesisUtterance(words);
        line.voice = voice;
        line.lang = voice.lang;
        line.rate = 0.94;
        line.pitch = 0.85;
        s.speak(line);
        effects.static(Math.min(12, words.length / 13));
        return true;
      } catch {
        return false;
      }
    },
    quiet() {
      synth()?.cancel();
    },
    play(name, ...args) {
      if (!on || !ctx || !effects[name]) return;
      try {
        effects[name](...args);
      } catch {
        /* sound is decoration; never let it break the page */
      }
    },
  };
}
