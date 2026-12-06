const MUTE_KEY = "ipl_mern_muted";

let audioCtx = null;
let masterBus = null;
let stadiumDelaySend = null;
let currentHtmlAudio = null;
let currentSfxAudio = null;
let sfxTimers = [];
let activeNodes = [];
let activeTimers = [];

export function getMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setMuted(val) {
  const muted = Boolean(val);
  try {
    localStorage.setItem(MUTE_KEY, String(muted));
  } catch {}
  if (muted) stopMatchAnthem();
  return muted;
}

export function toggleMuted() {
  return setMuted(!getMuted());
}

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.18;

    masterBus = audioCtx.createGain();
    masterBus.gain.value = 0.35; // Balanced master gain so mobile speakers never distort
    masterBus.connect(compressor);
    compressor.connect(audioCtx.destination);

    // Subtle stadium reverb/echo send
    const delay = audioCtx.createDelay(1.0);
    delay.delayTime.value = 0.19;
    const fb = audioCtx.createGain();
    fb.gain.value = 0.24;
    const damp = audioCtx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 1500;
    const wet = audioCtx.createGain();
    wet.gain.value = 0.28;

    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wet);
    wet.connect(masterBus);
    stadiumDelaySend = delay;
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopSfx() {
  sfxTimers.forEach((t) => {
    clearTimeout(t);
    clearInterval(t);
  });
  sfxTimers = [];
  if (currentSfxAudio) {
    try {
      currentSfxAudio.pause();
      currentSfxAudio.currentTime = 0;
    } catch {}
    currentSfxAudio = null;
  }
}

export function stopMatchAnthem() {
  stopSfx();
  activeTimers.forEach((t) => clearTimeout(t));
  activeTimers = [];
  activeNodes.forEach((n) => {
    try {
      n.stop?.();
      n.disconnect?.();
    } catch {}
  });
  activeNodes = [];
  if (currentHtmlAudio) {
    try {
      currentHtmlAudio.pause();
      currentHtmlAudio.currentTime = 0;
    } catch {}
    currentHtmlAudio = null;
  }
}

function scheduleBrassHorn(ctx, { freq, startTime, duration, gain = 0.22 }) {
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 2.2;
  filter.frequency.setValueAtTime(800, startTime);
  filter.frequency.exponentialRampToValueAtTime(2200, startTime + Math.min(0.14, duration * 0.4));
  filter.frequency.exponentialRampToValueAtTime(1100, startTime + duration);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.001, startTime);
  env.gain.linearRampToValueAtTime(gain, startTime + 0.05);
  env.gain.setValueAtTime(gain * 0.85, startTime + Math.max(0.06, duration - 0.08));
  env.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  filter.connect(env);
  env.connect(masterBus);
  if (stadiumDelaySend) env.connect(stadiumDelaySend);

  // Detuned sawtooth brass chorus + sub-octave warmth
  [-7, 0, 7].forEach((cents) => {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, startTime);
    osc.detune.setValueAtTime(cents, startTime);
    osc.connect(filter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
    activeNodes.push(osc);
  });

  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = "triangle";
  sub.frequency.setValueAtTime(freq * 0.5, startTime);
  subGain.gain.value = 0.45;
  sub.connect(subGain);
  subGain.connect(filter);
  sub.start(startTime);
  sub.stop(startTime + duration + 0.03);

  activeNodes.push(sub, subGain, filter, env);
}

function scheduleDholKick(ctx, startTime, accent = false) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(accent ? 135 : 120, startTime);
  osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.2);

  g.gain.setValueAtTime(0.001, startTime);
  g.gain.linearRampToValueAtTime(accent ? 0.55 : 0.42, startTime + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.24);

  osc.connect(g);
  g.connect(masterBus);
  osc.start(startTime);
  osc.stop(startTime + 0.26);
  activeNodes.push(osc, g);
}

function scheduleSnareClap(ctx, startTime) {
  const bufferSize = Math.floor(ctx.sampleRate * 0.14);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1400;
  filter.Q.value = 0.9;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.28, startTime);
  g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);

  noise.connect(filter);
  filter.connect(g);
  g.connect(masterBus);
  if (stadiumDelaySend) g.connect(stadiumDelaySend);
  noise.start(startTime);
  activeNodes.push(noise, filter, g);
}

function scheduleCrowdRoar(ctx, startTime, duration = 1.6, peak = 0.26) {
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Pink-ish filtered noise approximation
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.12) * 0.5;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.7;
  bp.frequency.setValueAtTime(450, startTime);
  bp.frequency.exponentialRampToValueAtTime(1250, startTime + duration * 0.45);
  bp.frequency.exponentialRampToValueAtTime(600, startTime + duration);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, startTime);
  g.gain.linearRampToValueAtTime(peak, startTime + duration * 0.35);
  g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  noise.connect(bp);
  bp.connect(g);
  g.connect(masterBus);
  noise.start(startTime);
  activeNodes.push(noise, bp, g);
}

function playSynthStadiumFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.04;

  // Stadium Crowd Roar swell at intro
  scheduleCrowdRoar(ctx, now, 2.2, 0.28);

  // Bold D-minor / Dorian sports brass horn riff
  const riff = [
    [293.66, 0.0, 0.28],   // D4
    [349.23, 0.32, 0.24],  // F4
    [392.0, 0.6, 0.26],    // G4
    [440.0, 0.9, 0.52],    // A4
    [523.25, 1.48, 0.24],  // C5
    [587.33, 1.76, 0.62],  // D5 (heroic hold)
    [440.0, 2.48, 0.26],   // A4
    [392.0, 2.78, 0.26],   // G4
    [440.0, 3.08, 0.28],   // A4
    [523.25, 3.4, 0.28],   // C5
    [587.33, 3.74, 0.95]   // D5 finale
  ];
  riff.forEach(([freq, offset, duration]) => {
    scheduleBrassHorn(ctx, { freq, startTime: now + offset, duration, gain: 0.22 });
  });

  // Driving Dhol & Stadium Snare groove
  const dholBeats = [0.0, 0.32, 0.6, 0.9, 1.22, 1.48, 1.76, 2.1, 2.48, 2.78, 3.08, 3.4, 3.74, 4.1];
  dholBeats.forEach((off, i) => {
    scheduleDholKick(ctx, now + off, i % 2 === 0);
    if (i % 2 === 1) scheduleSnareClap(ctx, now + off);
  });
}

export async function playMatchAnthem() {
  if (getMuted()) return;
  stopMatchAnthem();

  try {
    const res = await fetch("/audio/match-anthem.mp3", { method: "HEAD" });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("audio")) {
      const audio = new Audio("/audio/match-anthem.mp3");
      audio.volume = 0.02;
      currentHtmlAudio = audio;
      await audio.play();

      // Smooth fade-in to 0.65
      const fadeIn = setInterval(() => {
        if (!currentHtmlAudio || currentHtmlAudio !== audio || audio.volume >= 0.63) {
          clearInterval(fadeIn);
          return;
        }
        audio.volume = Math.min(0.65, +(audio.volume + 0.08).toFixed(2));
      }, 90);

      // Smooth fade-out after ~8.5s
      const fadeTimer = setTimeout(() => {
        if (!currentHtmlAudio || currentHtmlAudio !== audio) return;
        const fadeOut = setInterval(() => {
          if (!currentHtmlAudio || currentHtmlAudio !== audio || audio.volume <= 0.05) {
            clearInterval(fadeOut);
            stopMatchAnthem();
            return;
          }
          audio.volume = Math.max(0, +(audio.volume - 0.07).toFixed(2));
        }, 120);
      }, 8500);
      activeTimers.push(fadeTimer);
      return;
    }
  } catch {}

  playSynthStadiumFanfare();
}

const optionalAudioCache = new Map();

async function tryPlayOptionalSfx(urls, volume = 0.65) {
  const list = Array.isArray(urls) ? urls : [urls];
  for (const url of list) {
    try {
      let available = optionalAudioCache.get(url);
      if (available === undefined) {
        const res = await fetch(url, { method: "HEAD" });
        const ct = res.headers.get("content-type") || "";
        available = Boolean(res.ok && ct.includes("audio"));
        optionalAudioCache.set(url, available);
      }
      if (!available) continue;
      stopSfx();
      const audio = new Audio(url);
      audio.volume = volume;
      currentSfxAudio = audio;
      await audio.play();

      // Fade out smoothly around 4.5s and stop completely at 5.0s max
      const fadeStart = setTimeout(() => {
        if (!currentSfxAudio || currentSfxAudio !== audio) return;
        const fadeStep = setInterval(() => {
          if (!currentSfxAudio || currentSfxAudio !== audio || audio.volume <= 0.06) {
            clearInterval(fadeStep);
            return;
          }
          audio.volume = Math.max(0, +(audio.volume - 0.1).toFixed(2));
        }, 70);
        sfxTimers.push(fadeStep);
      }, 4450);

      const hardStop = setTimeout(() => {
        if (currentSfxAudio === audio) stopSfx();
      }, 5000);

      sfxTimers.push(fadeStart, hardStop);
      audio.onended = () => {
        if (currentSfxAudio === audio) stopSfx();
      };
      return true;
    } catch {
      continue;
    }
  }
  return false;
}

function scheduleBatCrack(ctx, startTime, power = 1) {
  // Crisp willow-bat crack transient + woody body thud
  const bufSize = Math.floor(ctx.sampleRate * 0.045);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.18));
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1850;
  bp.Q.value = 1.4;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.45 * power, startTime);
  g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.045);
  src.connect(bp);
  bp.connect(g);
  g.connect(masterBus);
  src.start(startTime);

  const wood = ctx.createOscillator();
  const wg = ctx.createGain();
  wood.type = "triangle";
  wood.frequency.setValueAtTime(210 * power, startTime);
  wood.frequency.exponentialRampToValueAtTime(85, startTime + 0.05);
  wg.gain.setValueAtTime(0.32 * power, startTime);
  wg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);
  wood.connect(wg);
  wg.connect(masterBus);
  wood.start(startTime);
  wood.stop(startTime + 0.06);
}

function scheduleStumpHit(ctx, startTime) {
  // Sharp timber/stump rattle (double knock)
  [0, 0.04].forEach((offset, idx) => {
    const bufSize = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.16));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = idx === 0 ? 1100 : 780;
    bp.Q.value = 2.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, startTime + offset);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + offset + 0.05);
    src.connect(bp);
    bp.connect(g);
    g.connect(masterBus);
    src.start(startTime + offset);
  });
}

function scheduleApplauseShimmer(ctx, startTime, duration = 2.2, peak = 0.22) {
  const bufSize = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    // Modulated applause texture
    const envMod = 0.75 + 0.25 * Math.sin((i / ctx.sampleRate) * 28);
    data[i] = (Math.random() * 2 - 1) * envMod;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2400;
  bp.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, startTime);
  g.gain.linearRampToValueAtTime(peak, startTime + 0.25);
  g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  src.connect(bp);
  bp.connect(g);
  g.connect(masterBus);
  src.start(startTime);
}

export async function playFourSfx() {
  if (getMuted()) return;
  if (await tryPlayOptionalSfx(["/audio/crowd-4.wav", "/audio/crowd-4.mp3"], 0.65)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleBatCrack(ctx, now, 1.0);
  scheduleCrowdRoar(ctx, now + 0.04, 1.5, 0.34);
  scheduleApplauseShimmer(ctx, now + 0.1, 1.35, 0.14);
}

export async function playSixSfx() {
  if (getMuted()) return;
  if (await tryPlayOptionalSfx(["/audio/crowd-6.wav", "/audio/crowd-6.mp3"], 0.7)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleBatCrack(ctx, now, 1.25);
  scheduleCrowdRoar(ctx, now + 0.04, 2.5, 0.44);
  scheduleApplauseShimmer(ctx, now + 0.12, 2.35, 0.22);
}

export async function playWicketSfx() {
  if (getMuted()) return;
  if (await tryPlayOptionalSfx(["/audio/crowd-wicket.wav", "/audio/crowd-wicket.mp3"], 0.7)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleStumpHit(ctx, now);
  // Dramatic crowd gasp followed by loud celebratory roar
  scheduleCrowdRoar(ctx, now + 0.06, 0.45, 0.26);
  scheduleCrowdRoar(ctx, now + 0.28, 1.8, 0.42);
  scheduleApplauseShimmer(ctx, now + 0.35, 1.6, 0.18);
}

export function playTrophySfx() {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleCrowdRoar(ctx, now, 1.8, 0.3);
  [293.66, 392.0, 440.0, 587.33].forEach((f, idx) => {
    scheduleBrassHorn(ctx, { freq: f, startTime: now + idx * 0.14, duration: 0.42, gain: 0.22 });
  });
}
