// Cinder Peak Courier — audio.js
// One clear job: all sound is synthesised in WebAudio — engine hum, wind,
// ring chimes and touchdown thuds. No audio files, no network.

const AudioBus = {
  ctx: null,
  master: null,
  engineOsc: null,
  engineOsc2: null,
  engineGain: null,
  windGain: null,
  windFilter: null,
  muted: false,
  started: false,

  // Must be called from a user gesture (click / key) the first time.
  ensure() {
    if (this.started) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      // Engine: two detuned saws through a low-pass, pitch follows throttle.
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'sawtooth';
      this.engineOsc2.frequency.value = 55.7;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 420;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(lp); this.engineOsc2.connect(lp);
      lp.connect(this.engineGain); this.engineGain.connect(this.master);
      this.engineOsc.start(); this.engineOsc2.start();
      // Wind: looped noise through a band-pass, loudness follows airspeed.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf; noise.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 700; this.windFilter.Q.value = 0.6;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      noise.connect(this.windFilter); this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      noise.start();
      this.started = true;
    } catch (e) {
      // No audio device, or autoplay policy: the game plays silent.
      this.started = false;
    }
  },

  // Every frame: engine note and wind follow throttle and speed.
  update() {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    const thr = Aircraft.throttle;
    const spd = Aircraft.speed / CPC.MAX_SPEED;
    this.engineOsc.frequency.setTargetAtTime(48 + thr * 95, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(48.7 + thr * 96, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.05 + thr * 0.11, t, 0.1);
    this.windGain.gain.setTargetAtTime(spd * spd * 0.16, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(420 + spd * 900, t, 0.15);
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    const b = document.getElementById('muteBtn');
    if (b) b.textContent = this.muted ? '🔇 Sound off' : '🔊 Sound on';
  },

  // Two-note chime when a ring is threaded.
  chime() {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.22, t + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.5);
      o.connect(g); g.connect(this.master);
      o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.55);
    });
  },

  // Low thud: a soft landing or a hard crash (hard = louder, lower).
  thud(soft) {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(soft ? 120 : 70, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(soft ? 0.25 : 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 0.4);
  },
};
