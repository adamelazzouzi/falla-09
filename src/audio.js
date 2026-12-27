// =========================================================================
// FALLA-09 — Motor procedural Web Audio (compresor, reverb, muffle, tinnitus)
// Cero archivos externos de audio.
// =========================================================================
import { SOUND_KEY } from './config.js';

function readSoundPrefs() {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (!raw) return { sfx: 0.85, music: 0.55 };
    const p = JSON.parse(raw);
    return {
      sfx: typeof p.sfx === 'number' ? Math.max(0, Math.min(1, p.sfx)) : 0.85,
      music: typeof p.music === 'number' ? Math.max(0, Math.min(1, p.music)) : 0.55,
    };
  } catch {
    return { sfx: 0.85, music: 0.55 };
  }
}

export function createAudio() {
  let ctx = null;
  let comp = null;
  let master = null;
  let muffle = null;
  let sfxGain = null;
  let musicGain = null;
  let reverb = null;
  let noiseBuf = null;

  // Capas continuas
  let droneGain = null;
  let droneOsc = null;
  let alarmGain = null;
  let steamGain = null;
  let steamFilter = null;
  let tinnitusOsc = null;
  let tinnitusGain = null;
  let evacActive = false;

  let alarmTimer = 0;
  let geigerTimer = 0;
  let heartTimer = 0;
  let currentGeiger = 0;
  let currentTension = 0;

  const prefs = readSoundPrefs();

  function savePrefs() {
    try {
      localStorage.setItem(SOUND_KEY, JSON.stringify(prefs));
    } catch { /* ignore */ }
  }

  function makeImpulse(audioCtx, duration = 1.6, decay = 2.6) {
    const len = Math.floor(audioCtx.sampleRate * duration);
    const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function makeNoiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function applyVolumes() {
    if (!ctx) return;
    sfxGain.gain.setTargetAtTime(prefs.sfx * prefs.sfx * 1.15, ctx.currentTime, 0.04);
    musicGain.gain.setTargetAtTime(prefs.music * prefs.music * 0.65, ctx.currentTime, 0.08);
  }

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();

    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.01;
    comp.release.value = 0.16;
    comp.connect(ctx.destination);

    muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 18000;
    muffle.Q.value = 0.7;
    muffle.connect(comp);

    master = ctx.createGain();
    master.gain.value = 0.92;
    master.connect(muffle);

    sfxGain = ctx.createGain();
    sfxGain.connect(master);

    musicGain = ctx.createGain();
    musicGain.connect(master);

    reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(ctx, 1.5, 2.8);
    const wet = ctx.createGain();
    wet.gain.value = 0.24;
    reverb.connect(wet);
    wet.connect(master);

    noiseBuf = makeNoiseBuffer(ctx);

    // Dron industrial subterráneo
    droneOsc = ctx.createOscillator();
    droneOsc.type = 'sawtooth';
    droneOsc.frequency.value = 46;
    const droneLp = ctx.createBiquadFilter();
    droneLp.type = 'lowpass';
    droneLp.frequency.value = 115;
    droneGain = ctx.createGain();
    droneGain.gain.value = 0.11;
    droneOsc.connect(droneLp);
    droneLp.connect(droneGain);
    droneGain.connect(musicGain);
    droneOsc.start();

    // Bus de alarma lejana / evacuación
    alarmGain = ctx.createGain();
    alarmGain.gain.value = 0.0;
    alarmGain.connect(musicGain);

    // Bucle de vapor
    const steamSrc = ctx.createBufferSource();
    steamSrc.buffer = noiseBuf;
    steamSrc.loop = true;
    steamFilter = ctx.createBiquadFilter();
    steamFilter.type = 'bandpass';
    steamFilter.frequency.value = 1600;
    steamFilter.Q.value = 1.4;
    steamGain = ctx.createGain();
    steamGain.gain.value = 0;
    steamSrc.connect(steamFilter);
    steamFilter.connect(steamGain);
    steamGain.connect(sfxGain);
    steamSrc.start();

    // Pitido en oídos (evita el muffle para sentirse dentro de la cabeza)
    tinnitusOsc = ctx.createOscillator();
    tinnitusOsc.type = 'sine';
    tinnitusOsc.frequency.value = 3920;
    tinnitusGain = ctx.createGain();
    tinnitusGain.gain.value = 0;
    tinnitusOsc.connect(tinnitusGain);
    tinnitusGain.connect(comp);
    tinnitusOsc.start();

    applyVolumes();
  }

  function setMuffle(amount) {
    if (!ctx) return;
    const clamped = Math.max(0, Math.min(1, amount));
    const freq = 18000 * Math.pow(380 / 18000, clamped);
    muffle.frequency.setTargetAtTime(freq, ctx.currentTime, 0.08);
  }

  function setTinnitus(amount) {
    if (!ctx) return;
    const val = Math.max(0, Math.min(1, amount)) * 0.085 * prefs.sfx;
    tinnitusGain.gain.setTargetAtTime(val, ctx.currentTime, 0.06);
  }

  function setSteamLevel(level) {
    if (!ctx) return;
    steamGain.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.24, ctx.currentTime, 0.06);
  }

  function setEvacMode(active) {
    evacActive = !!active;
    if (!ctx) return;
    droneOsc.frequency.setTargetAtTime(evacActive ? 58 : 46, ctx.currentTime, 0.4);
    droneGain.gain.setTargetAtTime(evacActive ? 0.2 : 0.11, ctx.currentTime, 0.3);
  }

  function setGeiger(level) {
    currentGeiger = Math.max(0, Math.min(1, level));
  }

  function setTension(level) {
    currentTension = Math.max(0, Math.min(1, level));
  }

  function playNoiseBurst(dur, freq, q = 1.2, gainVal = 0.2, toReverb = false) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = freq;
    flt.Q.value = q;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    if (toReverb) g.connect(reverb);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playTone(freq, endFreq, dur, type = 'sine', gainVal = 0.2, toReverb = false) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(sfxGain);
    if (toReverb) g.connect(reverb);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function playFootstep(surface = 'concrete', intensity = 0.6) {
    if (!ctx) return;
    const jitter = 0.9 + Math.random() * 0.2;
    if (surface === 'metal') {
      playNoiseBurst(0.09, 980 * jitter, 2.2, 0.14 * intensity, true);
      playTone(135 * jitter, 70, 0.07, 'triangle', 0.1 * intensity);
    } else if (surface === 'tile') {
      playNoiseBurst(0.07, 1450 * jitter, 1.8, 0.11 * intensity, true);
      playTone(190 * jitter, 85, 0.05, 'sine', 0.08 * intensity);
    } else {
      playNoiseBurst(0.08, 620 * jitter, 1.1, 0.13 * intensity, false);
      playTone(105 * jitter, 52, 0.06, 'sine', 0.11 * intensity);
    }
  }

  function playDoorSlide() {
    if (!ctx) return;
    playNoiseBurst(0.45, 520, 2.5, 0.24, true);
    playTone(95, 62, 0.42, 'sawtooth', 0.08, true);
  }

  function playLocked() {
    playTone(180, 140, 0.11, 'square', 0.08);
    setTimeout(() => playTone(145, 110, 0.14, 'square', 0.08), 95);
  }

  function playPickup() {
    playTone(540, 760, 0.1, 'triangle', 0.16);
    setTimeout(() => playTone(760, 1080, 0.14, 'sine', 0.15), 75);
  }

  function playPowerUp() {
    playTone(72, 220, 1.35, 'sawtooth', 0.15, true);
    setTimeout(() => playTone(440, 660, 0.45, 'triangle', 0.14, true), 480);
  }

  function playKeyBeep(ok = false, err = false) {
    if (err) {
      playTone(190, 120, 0.24, 'sawtooth', 0.16);
    } else if (ok) {
      playTone(620, 620, 0.09, 'triangle', 0.16);
      setTimeout(() => playTone(930, 930, 0.18, 'triangle', 0.18), 90);
    } else {
      playTone(780 + Math.random() * 140, 780, 0.055, 'sine', 0.11);
    }
  }

  function playSpark(intensity = 0.5) {
    playNoiseBurst(0.08, 3200 + Math.random() * 1200, 1.8, 0.18 * intensity);
  }

  function playDuctThud() {
    playTone(105, 34, 0.55, 'triangle', 0.36, true);
    playNoiseBurst(0.4, 240, 1.2, 0.25, true);
  }

  function playEntityRoar() {
    playTone(165, 58, 0.95, 'sawtooth', 0.34, true);
    playTone(312, 110, 0.85, 'square', 0.12, true);
    playNoiseBurst(0.8, 480, 1.5, 0.28, true);
  }

  function playEntityStep(proximity = 0.5) {
    if (!ctx || proximity <= 0.02) return;
    playTone(88, 36, 0.18, 'sine', 0.3 * proximity, true);
    playNoiseBurst(0.11, 320, 1.2, 0.15 * proximity, true);
  }

  function playDeathImpact() {
    playTone(130, 28, 0.75, 'sawtooth', 0.42, true);
    playNoiseBurst(0.55, 650, 0.8, 0.34, true);
  }

  function playBulkheadSlam() {
    playTone(92, 32, 0.65, 'square', 0.32, true);
    playNoiseBurst(0.5, 290, 0.9, 0.34, true);
  }

  function playClick() {
    playTone(620, 420, 0.04, 'triangle', 0.09);
  }

  function playHeartbeat() {
    playTone(62, 42, 0.14, 'sine', 0.26);
    setTimeout(() => playTone(56, 38, 0.11, 'sine', 0.18), 160);
  }

  function playAlarmPulse() {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(evacActive ? 540 : 410, now);
    osc.frequency.linearRampToValueAtTime(evacActive ? 760 : 340, now + 0.42);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = evacActive ? 1600 : 720;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(evacActive ? 0.16 : 0.045, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(flt);
    flt.connect(g);
    g.connect(alarmGain);
    g.connect(reverb);
    alarmGain.gain.setValueAtTime(1.0, now);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  function update(dt) {
    if (!ctx || ctx.state !== 'running') return;

    // Alarma periódica
    alarmTimer += dt;
    const alarmPeriod = evacActive ? 1.05 : 4.2;
    if (alarmTimer >= alarmPeriod) {
      alarmTimer = 0;
      playAlarmPulse();
    }

    // Contador Geiger cerca de fuga biológica
    if (currentGeiger > 0.05) {
      geigerTimer -= dt;
      if (geigerTimer <= 0) {
        geigerTimer = 0.05 + (1 - currentGeiger) * 0.28 + Math.random() * 0.08;
        playNoiseBurst(0.015, 2900 + Math.random() * 1200, 3.0, 0.08 + currentGeiger * 0.14);
      }
    }

    // Latido de tensión con Sujeto-09
    if (currentTension > 0.08) {
      heartTimer -= dt;
      if (heartTimer <= 0) {
        heartTimer = 0.4 + (1 - currentTension) * 0.65;
        playHeartbeat();
      }
    }
  }

  return {
    unlock,
    setMuffle,
    setTinnitus,
    setSteamLevel,
    setEvacMode,
    setGeiger,
    setTension,
    playFootstep,
    playDoorSlide,
    playLocked,
    playPickup,
    playPowerUp,
    playKeyBeep,
    playSpark,
    playDuctThud,
    playEntityRoar,
    playEntityStep,
    playDeathImpact,
    playBulkheadSlam,
    playClick,
    update,
    get sfxVolume() { return prefs.sfx; },
    get musicVolume() { return prefs.music; },
    setSfxVolume(v) {
      prefs.sfx = Math.max(0, Math.min(1, v));
      applyVolumes();
      savePrefs();
    },
    setMusicVolume(v) {
      prefs.music = Math.max(0, Math.min(1, v));
      applyVolumes();
      savePrefs();
    },
  };
}
