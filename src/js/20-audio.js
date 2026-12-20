// ---------------------------------------------------------------------------
// Procedural WebAudio soundscape: wind, birds, soft music, fire, foley
// ---------------------------------------------------------------------------
const AudioSys = {
  ctx: null, master: null, muted: false, started: false,
  windGain: null, windFilter: null, noiseBuf: null,
  timers: { bird: 2, chord: 0.6, fire: 0.4, windGust: 5, gustT: 0, gustAmt: 0 },
  chordIdx: 0, fireLevel: 0, snowLevel: 0, nearWater: 0, listener: null,
  _lastStep: 0
};

AudioSys.ensure = function () {
  if (this.ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    this.ctx = new AC();
  } catch (e) { return false; }
  const ctx = this.ctx;
  this.master = ctx.createGain();
  this.master.gain.value = this.muted ? 0 : 0.82;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
  this.master.connect(comp); comp.connect(ctx.destination);
  // reusable noise buffer
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    last = last * 0.55 + w * 0.45;
    d[i] = last;
  }
  this.noiseBuf = buf;
  // ambient wind bed
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 420; nf.Q.value = 0.55;
  const ng = ctx.createGain(); ng.gain.value = 0.0;
  src.connect(nf); nf.connect(ng); ng.connect(this.master); src.start();
  this.windFilter = nf; this.windGain = ng;
  this.started = true;
  return true;
};

AudioSys.start = function () {
  if (!this.ensure()) return;
  if (this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) { } }
  this.setMuted(this.muted);
  this.timers.chord = 0.6; this.timers.bird = 1.8;
};

AudioSys.setMuted = function (m) {
  this.muted = !!m;
  if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.82, this.ctx.currentTime, 0.04);
};
AudioSys.toggleMute = function () { this.setMuted(!this.muted); return this.muted; };

AudioSys.resume = function () {
  if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) { } }
};

AudioSys._ok = function () { return this.ctx && this.ctx.state !== 'closed'; };

AudioSys.tone = function (freq, dur, type, gain, when, slideTo, filterFreq, q) {
  if (!this._ok()) return;
  const ctx = this.ctx, t = (when || 0) + ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.1), t + Math.min(0.02, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (filterFreq) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq; f.Q.value = q || 0.7;
    o.connect(f); node = f;
  }
  node.connect(g); g.connect(this.master);
  o.start(t); o.stop(t + dur + 0.03);
};

AudioSys.noise = function (dur, gain, type, freq, q, when, slideTo, vol) {
  if (!this._ok()) return;
  const ctx = this.ctx, t = (when || 0) + ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq || 800, t); f.Q.value = q || 0.8;
  if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  const g = ctx.createGain();
  const v = Math.max(0.0002, (gain || 0.1) * (vol === undefined ? 1 : vol));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.018, dur * 0.22));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(this.master);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.04);
};

// ------------------------------- foley -------------------------------------
AudioSys.step = function (surface) {
  if (!this._ok()) return;
  const now = this.ctx.currentTime;
  if (now - this._lastStep < 0.09) return;
  this._lastStep = now;
  if (surface === 'snow') {
    this.noise(0.11, 0.10, 'bandpass', 1500 + Math.random() * 400, 0.9, 0, 600);
    this.noise(0.07, 0.06, 'highpass', 2600, 0.5);
  } else if (surface === 'wood') {
    this.tone(120 + Math.random() * 20, 0.08, 'sine', 0.10, 0, 70, 400);
    this.noise(0.05, 0.05, 'bandpass', 900, 1.2);
  } else {
    this.noise(0.085, 0.055 + Math.random() * 0.02, 'lowpass', 780 + Math.random() * 260, 0.6, 0, 260);
    this.noise(0.035, 0.018, 'highpass', 3200, 0.5);
  }
};
AudioSys.pickup = function () {
  this.tone(520, 0.09, 'sine', 0.09, 0, 780);
  this.tone(780, 0.12, 'triangle', 0.05, 0.04, 980);
  this.noise(0.06, 0.04, 'highpass', 2200, 0.5);
};
AudioSys.place = function () {
  this.tone(110, 0.16, 'sine', 0.20, 0, 58, 380);
  this.noise(0.12, 0.10, 'lowpass', 520, 0.7);
  this.tone(240, 0.07, 'triangle', 0.05, 0.02, 170);
};
AudioSys.chop = function () {
  this.tone(150 + Math.random() * 25, 0.13, 'triangle', 0.20, 0, 72, 600);
  this.noise(0.07, 0.16, 'bandpass', 1250, 1.6, 0, 520);
  this.noise(0.16, 0.05, 'highpass', 2400, 0.5, 0.02);
};
AudioSys.cut = function () {
  this.noise(0.09, 0.13, 'highpass', 2600, 0.8, 0, 1000);
  this.tone(410, 0.09, 'triangle', 0.07, 0, 230);
};
AudioSys.treeFall = function () {
  this.noise(0.55, 0.10, 'bandpass', 900, 0.6, 0.25, 260);
  this.tone(82, 0.5, 'sine', 0.32, 0.62, 38, 300);
  this.noise(0.38, 0.20, 'lowpass', 340, 0.6, 0.62);
  this.noise(0.5, 0.08, 'highpass', 2100, 0.5, 0.5, 900);
};
AudioSys.craft = function () {
  this.noise(0.05, 0.10, 'bandpass', 1300, 1.2);
  this.tone(310, 0.07, 'triangle', 0.10, 0.02, 200);
  this.tone(660, 0.12, 'sine', 0.07, 0.12, 880);
  this.tone(990, 0.22, 'sine', 0.055, 0.2, 1320);
};
AudioSys.build = function () {
  for (let i = 0; i < 3; i++) {
    const w = i * 0.13;
    this.tone(120 + i * 16, 0.11, 'sine', 0.18, w, 66, 420);
    this.noise(0.06, 0.12, 'bandpass', 1500 + i * 200, 1.4, w);
  }
  this.tone(210, 0.3, 'triangle', 0.06, 0.38, 160);
};
AudioSys.dogBark = function (vol) {
  vol = vol === undefined ? 1 : vol;
  if (!this._ok() || vol < 0.03) return;
  const f = 300 + Math.random() * 30;
  this.tone(f, 0.13, 'sawtooth', 0.14 * vol, 0, f * 0.48, 1400, 1.4);
  this.noise(0.09, 0.11 * vol, 'bandpass', 900, 1.1, 0.01);
  this.tone(f * 1.06, 0.14, 'sawtooth', 0.12 * vol, 0.16, f * 0.45, 1300, 1.4);
  this.noise(0.08, 0.09 * vol, 'bandpass', 850, 1.1, 0.17);
};
AudioSys.dogWhine = function (vol) {
  vol = vol === undefined ? 1 : vol;
  if (!this._ok()) return;
  this.tone(720, 0.22, 'sine', 0.045 * vol, 0, 980);
  this.tone(980, 0.26, 'sine', 0.04 * vol, 0.22, 640);
};
AudioSys.bearGrowl = function (vol) {
  vol = vol === undefined ? 1 : vol;
  if (!this._ok()) return;
  this.noise(0.95, 0.30 * vol, 'lowpass', 190, 1.2, 0, 95);
  this.tone(64, 0.9, 'sawtooth', 0.16 * vol, 0, 48, 190, 2.0);
  this.tone(88, 0.5, 'sawtooth', 0.10 * vol, 0.25, 60, 240, 2.0);
};
AudioSys.bearHit = function () {
  this.tone(70, 0.25, 'sawtooth', 0.22, 0, 42, 240, 1.4);
  this.noise(0.2, 0.2, 'lowpass', 380, 0.7);
};
AudioSys.hurt = function () {
  this.tone(190, 0.2, 'triangle', 0.16, 0, 80, 500);
  this.noise(0.16, 0.12, 'lowpass', 600, 0.7);
};
AudioSys.trapSnap = function () {
  this.noise(0.04, 0.16, 'highpass', 2400, 0.8);
  this.tone(520, 0.08, 'triangle', 0.10, 0, 280);
  this.tone(1150, 0.1, 'sine', 0.07, 0.07, 1500);
  this.tone(1350, 0.16, 'sine', 0.06, 0.16, 950);
};
AudioSys.eat = function () {
  for (let i = 0; i < 3; i++) this.noise(0.07, 0.07, 'bandpass', 1100 + i * 220, 1.0, i * 0.11, 520);
  this.tone(300, 0.12, 'sine', 0.04, 0.3, 420);
};
AudioSys.heal = function () {
  this.tone(523, 0.18, 'sine', 0.07, 0, 660);
  this.tone(784, 0.26, 'sine', 0.055, 0.12, 880);
};
AudioSys.cook = function () {
  this.noise(0.65, 0.07, 'highpass', 3200, 0.5, 0, 2400);
  this.noise(0.22, 0.05, 'bandpass', 1700, 0.8, 0.12);
  this.noise(0.18, 0.04, 'bandpass', 2000, 0.8, 0.4);
};
AudioSys.splash = function () {
  this.noise(0.2, 0.09, 'bandpass', 650, 0.8, 0, 320);
  this.noise(0.12, 0.05, 'highpass', 1900, 0.5);
};
AudioSys.sleep = function () {
  this.tone(392, 0.9, 'sine', 0.045, 0, 330, 800);
  this.tone(294, 1.2, 'sine', 0.04, 0.3, 220, 600);
};
AudioSys.click = function () { this.tone(640, 0.045, 'sine', 0.045, 0, 760); };
AudioSys.complete = function () {
  const notes = [392, 494, 587, 784, 988, 1175];
  notes.forEach((f, i) => {
    this.tone(f, 1.8, 'sine', 0.075, i * 0.17, f * 1.002);
    this.tone(f / 2, 2.2, 'triangle', 0.035, i * 0.17, f / 2);
  });
  this.noise(2.0, 0.03, 'bandpass', 1200, 0.5, 0.2, 2600);
};
AudioSys.fail = function () {
  this.tone(220, 0.9, 'triangle', 0.12, 0, 90, 500);
  this.tone(165, 1.2, 'sine', 0.10, 0.15, 70, 400);
};
AudioSys.birdChirp = function () {
  if (!this._ok()) return;
  const base = 2100 + Math.random() * 1500;
  const kind = Math.random();
  if (kind < 0.4) {
    this.tone(base, 0.09, 'sine', 0.035, 0, base * 1.35);
    this.tone(base * 1.25, 0.12, 'sine', 0.03, 0.11, base * 0.95);
  } else if (kind < 0.75) {
    for (let i = 0; i < 3; i++) this.tone(base * (1 + i * 0.08), 0.055, 'sine', 0.03, i * 0.085, base * (1.25 + i * 0.08));
  } else {
    this.tone(base * 0.8, 0.22, 'sine', 0.032, 0, base * 1.1);
    this.tone(base * 1.1, 0.18, 'sine', 0.028, 0.24, base * 0.82);
  }
};

// soft ambient pad chord, very quiet
AudioSys.padChord = function () {
  if (!this._ok()) return;
  const chords = [[130.81, 196.0, 293.66, 329.63], [110.0, 164.81, 246.94, 293.66], [146.83, 220.0, 329.63, 369.99], [98.0, 146.83, 220.0, 293.66]];
  const ch = chords[this.chordIdx % chords.length]; this.chordIdx++;
  const dur = 7.5, t = this.ctx.currentTime + 0.05;
  for (let i = 0; i < ch.length; i++) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o.type = i === 0 ? 'triangle' : 'sine'; o.frequency.value = ch[i] * (1 + (Math.random() - 0.5) * 0.004);
    f.type = 'lowpass'; f.frequency.value = 700;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(i === 0 ? 0.035 : 0.022, t + 2.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.1);
  }
};

AudioSys.tick = function (dt, env) {
  if (!this._ok()) return;
  env = env || {};
  const snow = clamp(env.snow || 0, 0, 1);
  this.snowLevel = damp(this.snowLevel, snow, 1.5, dt);
  this.fireLevel = damp(this.fireLevel, env.fire || 0, 3, dt);
  const T = this.timers;
  // wind bed with real gusts (the gust envelope is held for its full duration)
  const now = this.ctx.currentTime;
  T.windGust -= dt;
  if (T.windGust <= 0) {
    T.windGust = 6 + Math.random() * 8;
    T.gustT = 1.6 + Math.random() * 1.8;
    T.gustAmt = 0.035 + Math.random() * 0.05;
  }
  if (this.windGain) {
    if (T.gustT > 0) {
      T.gustT -= dt;
      const gust = T.gustAmt * (1 + this.snowLevel * 1.4);
      this.windGain.gain.setTargetAtTime(0.03 + this.snowLevel * 0.1 + gust, now, 1.1);
      this.windFilter.frequency.setTargetAtTime(380 + this.snowLevel * 380 + gust * 5200, now, 1.3);
    } else {
      const calm = 0.026 + this.snowLevel * 0.095 + 0.008 * Math.sin(now * 0.7);
      this.windGain.gain.setTargetAtTime(calm, now, 0.9);
      this.windFilter.frequency.setTargetAtTime(320 + this.snowLevel * 330, now, 1.1);
    }
  }
  // birds in the valley only
  T.bird -= dt;
  if (T.bird <= 0) {
    T.bird = 2.2 + Math.random() * 5.5 + this.snowLevel * 8;
    if (this.snowLevel < 0.55) this.birdChirp();
  }
  // soft music, skip in snow? keep quieter
  T.chord -= dt;
  if (T.chord <= 0) { T.chord = 8.2 + Math.random() * 2.5; this.padChord(); }
  // fire crackle
  if (this.fireLevel > 0.05) {
    T.fire -= dt;
    if (T.fire <= 0) {
      T.fire = 0.05 + Math.random() * 0.35;
      this.noise(0.025 + Math.random() * 0.035, 0.03 + Math.random() * 0.05, 'bandpass', 1400 + Math.random() * 2400, 1.2, 0, 900, this.fireLevel);
      if (Math.random() < 0.18) this.tone(320 + Math.random() * 380, 0.04, 'triangle', 0.025 * this.fireLevel, 0, 190);
    }
  }
};
