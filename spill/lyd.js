;(function () {
'use strict';
// V001 Prosjekt Elsa, lyd til driftspillet. Alt er syntetisert i kode, ingen lydopptak.
// Codex: motor, is, vind og effekter. Claude: musikksløyfen.
// All levels below are linear gains.
const IDLE_RPM = 750;
const MAX_RPM = 6000;
const FIRINGS_PER_REV = 6 / 2; // six cylinders, two crank revolutions per cycle
const LEVEL = { exhaust: 0.83, intake: 0.33, ice: 0.42, studs: 0.36, wind: 0.28 };
const PITCH_TIME = 0.045;
const MIX_TIME = 0.032;
const FADE_TIME = 0.015;
const CEILING = 0.88;
const MAX_EVENTS = 8;
const MAX_LAYERS = 4;
const MUSIC_LEVEL = 0.32;
const LOOKAHEAD = 0.060;

// Relative strengths of the firing harmonics, starting at the fundamental.
// A rounded pressure pulse, with much less energy in the upper harmonics.
const PULSE = [1, 0.68, 0.43, 0.27, 0.18, 0.13, 0.095, 0.068, 0.048, 0.034, 0.023, 0.014];
// One cycle lasts 720 degrees. Weak components around orders 6, 12 and 18
// give successive firings slightly different weights without a second pitch.
const CYCLE = [0, 0, 0.65, 0, 1, 0, 0.76, 0, 0.27, 0, 0.46, 0, 0.34, 0, 0, 0, 0.17, 0, 0.14];

function unit(value, previous) {
  return typeof value === 'number' && !Number.isNaN(value)
    ? Math.min(1, Math.max(0, value)) : previous;
}

function limiterCurve() {
  // Linear up to the knee. The curve is bounded even when the mix exceeds
  // +/-1, since WaveShaper clamps the lookup index. No post-filter overshoot.
  const curve = new Float32Array(4097);
  const knee = 0.58;
  const room = CEILING - knee;
  for (let i = 0; i < curve.length; i++) {
    const x = 2 * i / (curve.length - 1) - 1;
    const over = Math.max(0, Math.abs(x) - knee);
    curve[i] = over === 0 ? x : Math.sign(x) * (knee + room * Math.tanh(over / room));
  }
  return curve;
}

function makeTexture(ctx, studs) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.round(rate * (studs ? 3.83 : 5.17)), rate);
  const data = buffer.getChannelData(0);
  if (!studs) {
    for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
    return buffer;
  }

  // Scattered impacts. Each stud excites a short, damped ring in the ice.
  // Wrap the tails across the loop boundary. No impulses are scheduled by update().
  for (let n = 0; n < buffer.duration * 720; n++) {
    const start = Math.floor(Math.random() * data.length);
    const step = 2 * Math.PI * (2100 + Math.random() * 3500) / rate;
    const decay = Math.exp(-1 / (rate * (0.00028 + Math.random() * 0.00065)));
    let amplitude = 0.14 + 0.60 * Math.random() ** 2;
    for (let i = 0; i < rate * 0.004; i++) {
      data[(start + i) % data.length] += amplitude * Math.sin(i * step);
      amplitude *= decay;
    }
  }
  return buffer;
}

// Non-musical game cues. Each sound is a single transient, including its
// attack and release. Cache the generated waveform, never a used source.
const durations = new Map([
  ['lysglimt', 0.56], ['krasj', 0.48], ['kombo', 0.20],
  ['nedtelling', 0.13], ['start', 0.32], ['maal', 0.68], ['boost', 1.1]
]);

function makeEffect(ctx, name) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * durations.get(name)), rate);
  const data = buffer.getChannelData(0);
  const tau = 2 * Math.PI;
  let low = 0, mid = 0;
  const slow = 1 - Math.exp(-tau * 310 / rate);
  const fast = 1 - Math.exp(-tau * 2900 / rate);
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const x = t / buffer.duration;
    const env = Math.min(1, t / 0.003, (data.length - 1 - i) / (rate * 0.018));
    let value;
    switch (name) {
      case 'lysglimt':
        // Inharmonic glass resonances, with a very short high-frequency edge.
        value = 0.21 * Math.exp(-8 * t) * Math.sin(tau * 1830 * t)
              + 0.12 * Math.exp(-14 * t) * Math.sin(tau * 3167 * t)
              + 0.07 * Math.exp(-35 * t) * Math.sin(tau * 5270 * t);
        break;
      case 'krasj': {
        const noise = 2 * Math.random() - 1;
        low += slow * (noise - low);
        mid += fast * (noise - mid);
        const thump = Math.sin(tau * (48 * t + 3.6 * (1 - Math.exp(-42 * t))));
        value = 0.64 * thump * Math.exp(-20 * t) + 1.5 * low * Math.exp(-9 * t)
              + 0.55 * (mid - low) * Math.exp(-14 * t);
        break;
      }
      case 'kombo':
        value = 0.29 * Math.sin(tau * t * (470 + 870 * x)) * (1 - x * x);
        break;
      case 'boost': { // snøsmell og fem stigende istoner
        low += slow * (2 * Math.random() - 1 - low);
        value = 1.6 * low * Math.exp(-11 * t);
        for (let n = 0; n < 5; n++) { const u = t - 0.09 * n; if (u > 0) value += 0.17 * Math.exp(-6 * u) * Math.sin(tau * 784 * [1, 1.26, 1.5, 2, 2.52][n] * u); }
        break;
      }
      case 'nedtelling':
        value = 0.29 * Math.sin(tau * 825 * t) * Math.exp(-7 * t);
        break;
      case 'start':
        value = 0.34 * Math.sin(tau * (1520 * t - 5 * (1 - Math.exp(-65 * t))))
              * (1 - x ** 3);
        break;
      case 'maal': {
        // A passing air horn with falling pitch and a trail of air.
        mid += fast * (2 * Math.random() - 1 - mid);
        const phase = tau * t * (496 - 72 * x);
        value = (0.33 * Math.tanh(2.3 * Math.sin(phase)) + 0.24 * mid)
              * Math.min(1, t * 24) * (1 - x * x);
        break;
      }
    }
    data[i] = env * value;
  }
  return buffer;
}

function createPlayback(ctx, limiter) {
  const effects = new Map();
  const voices = new Set();
  let tracks = [];

  function play(buffer, when, level, loop) {
    const source = ctx.createBufferSource();
    const volume = ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    volume.gain.value = loop ? 0 : level;
    if (loop) volume.gain.setTargetAtTime(level, when, MIX_TIME);
    source.connect(volume).connect(limiter);
    let timer;
    function disconnect() {
      clearTimeout(timer);
      source.onended = null;
      source.disconnect();
      volume.disconnect();
      voices.delete(handle);
    }
    const handle = {
      gain: volume.gain,
      when,
      cancel() {
        if (timer !== undefined) return;
        const now = ctx.currentTime;
        volume.gain.cancelScheduledValues(now);
        volume.gain.setTargetAtTime(0, now, 0.004);
        source.stop(now + 0.025);
        // Also clean up when the context is suspended before onended fires.
        timer = setTimeout(disconnect, 80);
      }
    };
    source.onended = disconnect;
    source.start(when);
    if (!loop) source.stop(when + buffer.duration);
    return handle;
  }

  function event(name, strength) {
    if (!strength || !durations.has(name) || voices.size >= MAX_EVENTS) return;
    if (!effects.has(name)) effects.set(name, makeEffect(ctx, name));
    voices.add(play(effects.get(name), ctx.currentTime, strength, false));
  }

  function level(index, count, intensity) {
    const blend = index === 0 ? 0.65 + 0.35 * intensity
      : unit(intensity * (count - 1) - (index - 1), 0);
    return MUSIC_LEVEL * blend / Math.sqrt(count);
  }

  function startLayers(layers, intensity) {
    if (tracks.length || !layers.length) return;
    // The audio thread repeats the supplied buffers. One shared future start
    // keeps them aligned, even when background JS timers are throttled.
    const when = ctx.currentTime + LOOKAHEAD;
    tracks = layers.map((buffer, i) => play(buffer, when, level(i, layers.length, intensity), true));
  }

  function stopLayers() {
    for (const track of tracks) track.cancel();
    tracks = [];
  }

  return {
    event, startLayers, stopLayers,
    mix(intensity) {
      const now = ctx.currentTime;
      tracks.forEach((track, i) => {
        const at = Math.max(now, track.when);
        track.gain.cancelScheduledValues(at);
        track.gain.setTargetAtTime(level(i, tracks.length, intensity), at, 0.08);
      });
    },
    stop() {
      stopLayers();
      for (const voice of voices) voice.cancel();
    }
  };
}

// --- Musikk (skrevet av Claude, motorlyden og effektene over er fra Codex) ---
// Egen synthsløyfe: 120 bpm, fire takter i e-moll (Em C Am Bm), fire lag på 8 s.
// Lag 1 flate, 2 bass, 3 arpeggio, 4 trommer. Haler legges rundt skjøten, så den ikke høres.
const BPM = 120;
function makeMusic(ctx) {
  const rate = Math.min(ctx.sampleRate, 24000), beat = 60 / BPM, length = Math.round(16 * beat * rate);
  const hz = n => 440 * 2 ** ((n - 69) / 12), tau = 2 * Math.PI;
  const chords = [[52, 59, 67, 71], [48, 60, 64, 71], [45, 60, 64, 67], [47, 59, 62, 66]];
  const buffers = [0, 1, 2, 3].map(() => ctx.createBuffer(1, length, rate)), [pad, bass, arp, drums] = buffers.map(b => b.getChannelData(0));
  // Legg til en tone. wave(fase, tid) gir bølgen, env(tid) styrken.
  function add(out, at, dur, f, level, wave, env) {
    const first = Math.round(at * rate), n = Math.round(dur * rate);
    for (let i = 0; i < n; i++) { const t = i / rate; out[(first + i) % length] += level * env(t) * Math.min(1, (n - i) / (rate * 0.01)) * wave(tau * f * t, t); }
  }
  const soft = p => Math.sin(p) + 0.35 * Math.sin(2 * p) + 0.12 * Math.sin(3 * p);
  chords.forEach((c, bar) => {
    const at = bar * 4 * beat;
    for (const n of c.slice(1)) for (const d of [-0.12, 0.12])
      add(pad, at, 4 * beat + 0.8, hz(n) + d * 4, 0.11, soft, t => Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (4 * beat + 0.8 - t) / 0.8)));
    for (let i = 0; i < 8; i++) add(bass, at + i * beat / 2, 0.24, hz(c[0] - (i === 7 ? 0 : 12)), i % 2 ? 0.34 : 0.46, (p, t) => Math.sin(p) + 0.5 * Math.exp(-9 * t) * Math.sin(2 * p) + 0.3 * Math.exp(-16 * t) * Math.sin(3 * p), t => Math.min(1, t / 0.004) * Math.exp(-5 * t));
    const notes = [c[1], c[2], c[3], c[1] + 12, c[2] + 12, c[3], c[1] + 12, c[2]];
    for (let i = 0; i < 16; i++) if (i % 8 !== 5) add(arp, at + i * beat / 4, 0.4, hz(notes[i % 8] + 12), i % 4 ? 0.13 : 0.2, (p, t) => Math.sin(p + 1.4 * Math.exp(-14 * t) * Math.sin(2 * p)), t => Math.min(1, t / 0.003) * Math.exp(-9 * t));
    for (let i = 0; i < 4; i++) add(drums, at + i * beat, 0.24, 1, 0.75, (p, t) => Math.sin(tau * (46 * t + 3.2 * (1 - Math.exp(-34 * t)))), t => Math.min(1, t / 0.002) * Math.exp(-13 * t));
    let last = 0; const hiss = () => { const w = 2 * Math.random() - 1, h = w - last; last = w; return h; };
    for (let i = 0; i < 8; i++) add(drums, at + i * beat / 2, 0.06, 1, i % 2 ? 0.17 : 0.07, hiss, t => Math.exp(-75 * t));
    for (const i of [1, 3]) add(drums, at + i * beat, 0.16, 1, 0.22, hiss, t => Math.min(1, t / 0.001) * Math.exp(-26 * t));
  });
  return buffers;
}

// Musikk til Julebanen: «Jingle Bells» (J. L. Pierpont, 1857, falt i det fri), eget arrangement i samme synth.
// 16 takter i C, 120 bpm. Lag 1 klokker og bjeller, 2 flate, 3 bass, 4 trommer.
function makeChristmas(ctx) {
  const rate = Math.min(ctx.sampleRate, 24000), beat = 60 / BPM, length = Math.round(64 * beat * rate), tau = 2 * Math.PI, hz = n => 440 * 2 ** ((n - 69) / 12);
  const buffers = [0, 1, 2, 3].map(() => ctx.createBuffer(1, length, rate)), [bell, pad, bass, drums] = buffers.map(b => b.getChannelData(0));
  function add(out, at, dur, f, level, wave, env) { const first = Math.round(at * beat * rate), n = Math.round(dur * rate); for (let i = 0; i < n; i++) { const t = i / rate; out[(first + i) % length] += level * env(t) * Math.min(1, (n - i) / (rate * 0.01)) * wave(tau * f * t, t); } }
  const E = 76, F = 77, G = 79, D = 74, C = 72;
  const forste = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5]];
  const tone = [...forste, [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2], ...forste, [G, 1], [G, 1], [F, 1], [D, 1], [C, 4]];
  let at = 0; for (const [n, l] of tone) { for (const [o, s] of [[0, 0.34], [12, 0.1]]) add(bell, at, 1.1, hz(n + o), s, (p, t) => Math.sin(p) + 0.45 * Math.exp(-5 * t) * Math.sin(2.76 * p) + 0.22 * Math.exp(-11 * t) * Math.sin(5.4 * p), t => Math.min(1, t / 0.002) * Math.exp(-4.2 * t)); at += l; }
  const CH = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], D: [38, 57, 62, 66] };
  'CCCCFCDGCCCCFCGC'.split('').forEach((k, bar) => {
    const c = CH[k], a = bar * 4;
    for (const n of c.slice(1)) for (const d of [-0.1, 0.1]) add(pad, a, 4 * beat + 0.3, hz(n) + d * 4, 0.1, p => Math.sin(p) + 0.3 * Math.sin(2 * p) + 0.1 * Math.sin(3 * p), t => Math.min(1, t / 0.12) * Math.min(1, (4 * beat + 0.3 - t) / 0.3));
    for (let i = 0; i < 4; i++) add(bass, a + i, 0.34, hz(c[0] + (i % 2 ? 7 : 0)), 0.5, (p, t) => Math.sin(p) + 0.5 * Math.exp(-9 * t) * Math.sin(2 * p) + 0.25 * Math.exp(-14 * t) * Math.sin(3 * p), t => Math.min(1, t / 0.004) * Math.exp(-4.5 * t));
    for (let i = 0; i < 4; i++) { add(drums, a + i, 0.24, 1, 0.7, (p, t) => Math.sin(tau * (46 * t + 3.2 * (1 - Math.exp(-34 * t)))), t => Math.min(1, t / 0.002) * Math.exp(-13 * t)); if (i % 2) add(drums, a + i, 0.16, 1, 0.2, () => 2 * Math.random() - 1, t => Math.exp(-26 * t)); }
    // dombjeller på åttedelene
    for (let i = 0; i < 8; i++) for (const f of [3120, 4170, 5230, 6480]) add(bell, a + i / 2, 0.16, f * (1 + (i % 2) * 0.01), i % 2 ? 0.022 : 0.042, (p, t) => Math.sin(p) * (0.6 + 0.4 * Math.sin(tau * 38 * t)), t => Math.min(1, t / 0.003) * Math.exp(-21 * t));
  });
  return buffers;
}

function createGraph(ctx, rpm, throttle, slip, speed) {
  const sources = [];
  const nodes = [];
  function node(value) {
    nodes.push(value);
    return value;
  }
  function gain(amount) {
    const g = node(ctx.createGain());
    g.gain.value = amount;
    return g;
  }
  function filter(type, frequency, q, boost = 0) {
    const f = node(ctx.createBiquadFilter());
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.gain.value = boost;
    return f;
  }
  function voice(harmonics) {
    const real = new Float32Array(harmonics.length + 1);
    const imag = new Float32Array(real.length);
    real.set(harmonics, 1);
    const osc = node(ctx.createOscillator());
    osc.setPeriodicWave(ctx.createPeriodicWave(real, imag));
    sources.push(osc);
    return osc;
  }
  function loop(buffer, rate = 1) {
    const source = node(ctx.createBufferSource());
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    sources.push(source);
    return source;
  }

  const limiter = node(ctx.createWaveShaper());
  limiter.curve = limiterCurve();
  limiter.oversample = 'none';
  const output = gain(0);
  limiter.connect(output).connect(ctx.destination);

  const noise = makeTexture(ctx, false);
  const pulse = voice(PULSE);
  const cycle = voice(CYCLE);
  const uneven = gain(0.11);
  const tone = filter('lowpass', 300, -3);
  const body = filter('peaking', 128, 0.85, 3.5);
  const pipe = filter('peaking', 410, 1.1, 2);
  const exhaust = gain(0);
  pulse.connect(tone);
  cycle.connect(uneven).connect(tone);
  tone.connect(body).connect(pipe).connect(exhaust).connect(limiter);

  // A little common crank-speed variation, strongest at idle. Detune is in cents.
  const flutter = gain(0);
  loop(noise, 0.87).connect(filter('lowpass', 14, -3)).connect(flutter);
  flutter.connect(pulse.detune);
  flutter.connect(cycle.detune);

  // Modulate the filtered air with the actual firing pulses.
  const intakeBand = filter('bandpass', 600, 0.82);
  const breath = gain(1);
  const intake = gain(0);
  pulse.connect(gain(0.8)).connect(breath.gain);
  loop(noise).connect(intakeBand).connect(breath).connect(intake).connect(limiter);

  const edge = filter('bandpass', 1600, 0.78);
  const scrape = gain(0);
  loop(noise, 1.13).connect(edge).connect(scrape).connect(limiter);
  const ticks = loop(makeTexture(ctx, true));
  const studs = gain(0);
  ticks.connect(studs).connect(limiter);
  const air = filter('lowpass', 500, -3);
  const wind = gain(0);
  loop(noise, 0.73).connect(filter('highpass', 105, -3)).connect(air).connect(wind).connect(limiter);

  function target(param, value, now, time = MIX_TIME) {
    if (now === null) param.value = value;
    else param.setTargetAtTime(value, now, time);
  }

  function drive(r, load, drift, velocity, now) {
    const firing = (IDLE_RPM + (MAX_RPM - IDLE_RPM) * r) * FIRINGS_PER_REV / 60;
    target(pulse.frequency, firing, now, PITCH_TIME);
    target(cycle.frequency, firing / 6, now, PITCH_TIME);
    target(flutter.gain, (330 - 245 * r) * Math.sqrt(ctx.sampleRate / 44100), now);
    target(tone.frequency, 235 + 1550 * r + 2050 * load, now);
    target(exhaust.gain, LEVEL.exhaust * (0.52 + 0.14 * r + 0.55 * load), now);
    target(intakeBand.frequency, 480 + 1070 * r + 460 * load, now);
    target(intake.gain, LEVEL.intake * (0.04 + 0.16 * r + 0.8 * load ** 2), now);

    const rolling = Math.sqrt(velocity);
    const contact = 0.86 * rolling + 0.14 * drift;
    target(edge.frequency, 1350 + 1230 * drift + 550 * velocity, now);
    target(scrape.gain, LEVEL.ice * contact * (0.055 + 0.945 * drift), now);
    target(ticks.playbackRate, 0.48 + 0.74 * velocity + 0.22 * drift, now);
    target(studs.gain, LEVEL.studs * contact * (0.33 + 0.67 * drift), now);
    target(air.frequency, 410 + 540 * velocity, now, 0.09);
    target(wind.gain, LEVEL.wind * velocity ** 2, now, 0.09);
  }

  drive(rpm, throttle, slip, speed, null);
  const when = ctx.currentTime;
  for (const source of sources) source.start(when);

  return {
    drive,
    playback: createPlayback(ctx, limiter),
    fade(level) {
      output.gain.setTargetAtTime(level, ctx.currentTime, FADE_TIME);
    },
    release() {
      for (const source of sources) source.stop();
      for (const item of nodes) item.disconnect();
    }
  };
}

/** Reuse one instance per car. Call start() directly from a user gesture. */
window.createElsaAudio = function (ctx, options = {}) {
  let volume = unit(options.volume, 0.8);
  let muted = Boolean(options.muted);
  let rpm = 0, throttle = 0, slip = 0, speed = 0;
  let graph = null;
  let playing = false;
  let disposed = false;
  let generation = 0;
  let releaseTimer;
  let music = false;
  let intensity = 0;
  let layers = null; // lages første gang musikken slås på

  function applyVolume() {
    if (playing) graph.fade(muted ? 0 : volume);
  }

  function playMusic() {
    if (!layers) layers = makeMusic(ctx);
    graph.playback.startLayers(layers, intensity);
  }

  async function start() {
    if (disposed) return;
    const request = ++generation;
    // Call resume inside the gesture, before the first await (iOS Safari).
    if (ctx.state !== 'running') await ctx.resume();
    // stop(), dispose() or another start() may have won during resume.
    if (request !== generation || playing || disposed) return;
    clearTimeout(releaseTimer);
    if (!graph) graph = createGraph(ctx, rpm, throttle, slip, speed);
    else graph.drive(rpm, throttle, slip, speed, ctx.currentTime);
    playing = true;
    if (music) playMusic();
    applyVolume();
  }

  function stop() {
    generation++;
    if (!playing) return;
    playing = false;
    graph.playback.stop();
    graph.fade(0);
    // Reuse the graph on a quick restart. Otherwise free it after the fade.
    releaseTimer = setTimeout(() => {
      graph.release();
      graph = null;
    }, FADE_TIME * 12000);
  }

  function update(values) {
    if (!values || disposed) return;
    const r = unit(values.rpm, rpm);
    const t = unit(values.throttle, throttle);
    const s = unit(values.slip, slip);
    const v = unit(values.speed, speed);
    if (r === rpm && t === throttle && s === slip && v === speed) return;
    rpm = r;
    throttle = t;
    slip = s;
    speed = v;
    if (playing) graph.drive(r, t, s, v, ctx.currentTime);
  }

  function setMuted(value) {
    muted = Boolean(value);
    applyVolume();
  }

  function setVolume(value) {
    volume = unit(value, volume);
    applyVolume();
  }

  function event(name, strength = 1) {
    if (playing && ctx.state === 'running') graph.playback.event(name, unit(strength, 0));
  }

  // Optional second argument supplies synchronized, user-provided AudioBuffers.
  function setMusic(value, buffers) {
    if (disposed) return;
    if (buffers !== undefined) {
      if (!Array.isArray(buffers) || buffers.length > MAX_LAYERS ||
          !Array.from(buffers).every(b => b && b.duration > 0 && b.duration === buffers[0].duration &&
            typeof b.getChannelData === 'function')) {
        throw new TypeError('Expected up to four AudioBuffers of equal duration');
      }
      if (playing) graph.playback.stopLayers();
      layers = buffers.slice();
    }
    music = Boolean(value);
    if (!playing) return;
    if (music) playMusic();
    else graph.playback.stopLayers();
  }

  function setIntensity(value) {
    if (disposed) return;
    const next = unit(value, intensity);
    if (next === intensity) return; // spillet kaller denne hvert bilde
    intensity = next;
    if (playing && music) graph.playback.mix(intensity);
  }

  function dispose() {
    stop();
    layers = null;
    disposed = true;
  }

  return { start, stop, update, setMuted, setVolume, event, setMusic, setIntensity, dispose };
};
window.createElsaAudio.musikk = { is: makeMusic, jul: makeChristmas };
window.createElsaAudio.rpmRange = Object.freeze([IDLE_RPM, MAX_RPM]);
})();
