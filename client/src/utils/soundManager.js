const MUTE_KEY = "ipl_mern_muted";

let audioCtx = null;
let currentHtmlAudio = null;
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
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopMatchAnthem() {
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

function scheduleTone(ctx, { freq, startTime, duration, type = "sawtooth", gain = 0.12, slideTo = null }) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), startTime + duration);
  }
  g.gain.setValueAtTime(0.001, startTime);
  g.gain.linearRampToValueAtTime(gain, startTime + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
  activeNodes.push(osc, g);
}

function scheduleDrum(ctx, startTime, isSnare = false) {
  if (isSnare) {
    // Crisp stadium snare/clap burst
    const bufferSize = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);
    noise.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    noise.start(startTime);
    activeNodes.push(noise, filter, g);
  } else {
    // Punchy stadium kick
    scheduleTone(ctx, { freq: 140, slideTo: 42, startTime, duration: 0.18, type: "sine", gain: 0.25 });
  }
}

function playSynthStadiumFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.03;

  // Energetic IPL-style brass trumpet melody (C major / Mixolydian stadium fanfare)
  const melody = [
    [523.25, 0.0, 0.18],   // C5
    [659.25, 0.2, 0.18],   // E5
    [783.99, 0.4, 0.22],   // G5
    [1046.5, 0.65, 0.42],  // C6
    [783.99, 1.12, 0.18],  // G5
    [880.0, 1.32, 0.18],   // A5
    [1046.5, 1.54, 0.55],  // C6
    [523.25, 2.2, 0.18],   // C5
    [659.25, 2.4, 0.18],   // E5
    [783.99, 2.6, 0.2],    // G5
    [987.77, 2.85, 0.22],  // B5
    [1046.5, 3.12, 0.75]   // C6 hold
  ];

  melody.forEach(([freq, offset, dur]) => {
    scheduleTone(ctx, { freq, startTime: now + offset, duration: dur, type: "sawtooth", gain: 0.09 });
    scheduleTone(ctx, { freq: freq * 0.5, startTime: now + offset, duration: dur, type: "triangle", gain: 0.08 });
  });

  // Stadium drum groove
  const beatOffsets = [0.0, 0.4, 0.65, 1.1, 1.54, 1.9, 2.2, 2.6, 2.85, 3.12, 3.5];
  beatOffsets.forEach((off, idx) => {
    scheduleDrum(ctx, now + off, idx % 2 === 1);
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
      audio.volume = 0.7;
      currentHtmlAudio = audio;
      await audio.play();
      // Fade out cleanly after ~8.5s
      const fadeTimer = setTimeout(() => {
        if (!currentHtmlAudio || currentHtmlAudio !== audio) return;
        const step = setInterval(() => {
          if (!currentHtmlAudio || currentHtmlAudio !== audio || audio.volume <= 0.05) {
            clearInterval(step);
            stopMatchAnthem();
            return;
          }
          audio.volume = Math.max(0, +(audio.volume - 0.08).toFixed(2));
        }, 120);
      }, 8500);
      activeTimers.push(fadeTimer);
      return;
    }
  } catch {}

  playSynthStadiumFanfare();
}

export function playFourSfx() {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleTone(ctx, { freq: 523.25, startTime: now, duration: 0.12, type: "triangle", gain: 0.14 });
  scheduleTone(ctx, { freq: 659.25, startTime: now + 0.1, duration: 0.16, type: "triangle", gain: 0.14 });
}

export function playSixSfx() {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleTone(ctx, { freq: 523.25, startTime: now, duration: 0.12, type: "sawtooth", gain: 0.1 });
  scheduleTone(ctx, { freq: 783.99, startTime: now + 0.09, duration: 0.14, type: "sawtooth", gain: 0.1 });
  scheduleTone(ctx, { freq: 1046.5, startTime: now + 0.18, duration: 0.32, type: "sawtooth", gain: 0.12 });
}

export function playWicketSfx() {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleTone(ctx, { freq: 380, slideTo: 110, startTime: now, duration: 0.28, type: "sawtooth", gain: 0.15 });
  scheduleDrum(ctx, now, true);
}

export function playTrophySfx() {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    scheduleTone(ctx, { freq: f, startTime: now + idx * 0.11, duration: 0.35, type: "triangle", gain: 0.14 });
  });
}
