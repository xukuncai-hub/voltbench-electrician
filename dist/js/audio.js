/**
 * Pure Web Audio API synthesizer for authentic electrician workbench sounds.
 * Zero external audio assets required.
 */
window.VoltAudio = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setMuted(val) {
    muted = !!val;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playBreakerClick() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.05);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  function playRelayClack() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [0, 0.025].forEach((offset, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(i === 0 ? 340 : 180, now + offset);
      osc.frequency.exponentialRampToValueAtTime(80, now + offset + 0.03);
      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.035);
      osc.connect(gain).connect(ac.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.04);
    });
  }

  function playShortSpark() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const bufSize = Math.floor(ac.sampleRate * 0.28);
    const buffer = ac.createBuffer(1, bufSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 1.2;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

    noise.connect(filter).connect(gain).connect(ac.destination);
    noise.start(now);

    // Breaker trip snap right after arc
    setTimeout(playBreakerClick, 65);
  }

  function playBeep(freq = 2400, duration = 0.09) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playSuccess() {
    const ac = ensureCtx();
    if (!ac) return;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      setTimeout(() => playBeep(freq, 0.14), idx * 90);
    });
  }

  function playExplosionBoom() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;

    // Sub-bass boom thump
    const osc = ac.createOscillator();
    const oscGain = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.52);
    oscGain.gain.setValueAtTime(0.45, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(oscGain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.58);

    // Wide blast noise + crackle
    const bufSize = Math.floor(ac.sampleRate * 0.65);
    const buffer = ac.createBuffer(1, bufSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.32));
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.62);

    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.005, now + 0.65);

    noise.connect(filter).connect(nGain).connect(ac.destination);
    noise.start(now);
  }

  function playFusePop() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function playMotorStallBuzz() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 105;
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.25);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  return {
    setMuted,
    isMuted,
    playBreakerClick,
    playRelayClack,
    playShortSpark,
    playExplosionBoom,
    playFusePop,
    playMotorStallBuzz,
    playBeep,
    playSuccess
  };
})();
