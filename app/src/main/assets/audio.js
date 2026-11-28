// Synthesized Web Audio API sound engine (V6 Crown engine, bus, 3-wheeler, dual-tone horn, turn blinker click, chimes)
(function (global) {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.started = false;

      this.engineGain = null;
      this.osc1 = null;
      this.osc2 = null;
      this.engineFilter = null;

      this.hornOsc1 = null;
      this.hornOsc2 = null;
      this.hornGain = null;

      this.vehicleProfile = 'crown';
    }

    init() {
      if (this.started) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.started = true;

      // Continuous Engine Oscillator Pair
      this.osc1 = this.ctx.createOscillator();
      this.osc2 = this.ctx.createOscillator();
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineGain = this.ctx.createGain();

      this.osc1.type = 'sawtooth';
      this.osc2.type = 'triangle';
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 260;
      this.engineGain.gain.value = 0.0;

      this.osc1.connect(this.engineFilter);
      this.osc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);

      this.osc1.start();
      this.osc2.start();
    }

    setEnabled(val) {
      this.enabled = val;
      if (!val && this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
      if (!val) this.stopHorn();
    }

    setVehicleProfile(profile) {
      this.vehicleProfile = profile;
      if (!this.started || !this.osc1) return;
      if (profile === 'bus') {
        this.osc1.type = 'sawtooth';
        this.osc2.type = 'square';
      } else if (profile === 'tuk') {
        this.osc1.type = 'square';
        this.osc2.type = 'sawtooth';
      } else {
        this.osc1.type = 'sawtooth';
        this.osc2.type = 'triangle';
      }
    }

    updateEngine(rpmNorm, throttle) {
      if (!this.started || !this.ctx || !this.enabled) return;
      if (this.ctx.state === 'suspended') return;

      const t = this.ctx.currentTime;
      let baseFreq = 46;
      let maxFreq = 195;
      let vol = 0.045;

      if (this.vehicleProfile === 'bus') {
        baseFreq = 32; maxFreq = 115; vol = 0.055;
      } else if (this.vehicleProfile === 'tuk') {
        baseFreq = 62; maxFreq = 255; vol = 0.042;
      } else if (this.vehicleProfile === 'pickup') {
        baseFreq = 40; maxFreq = 165; vol = 0.05;
      }

      const freq = baseFreq + rpmNorm * (maxFreq - baseFreq);
      this.osc1.frequency.setTargetAtTime(freq, t, 0.04);
      this.osc2.frequency.setTargetAtTime(freq * (this.vehicleProfile === 'crown' ? 1.5 : 2.0), t, 0.04);
      this.engineFilter.frequency.setTargetAtTime(190 + rpmNorm * 680 + throttle * 240, t, 0.05);
      this.engineGain.gain.setTargetAtTime(vol + throttle * 0.035 + rpmNorm * 0.025, t, 0.06);
    }

    startHorn() {
      this.init();
      if (!this.started || !this.ctx || !this.enabled || this.hornGain) return;
      const t = this.ctx.currentTime;
      this.hornOsc1 = this.ctx.createOscillator();
      this.hornOsc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      this.hornGain = this.ctx.createGain();

      // Luxury Crown Dual-Tone Horn (400Hz + 500Hz major third)
      let f1 = 415, f2 = 523;
      if (this.vehicleProfile === 'bus') { f1 = 185; f2 = 233; }
      else if (this.vehicleProfile === 'tuk') { f1 = 580; f2 = 620; }

      this.hornOsc1.type = 'sawtooth';
      this.hornOsc2.type = 'sawtooth';
      this.hornOsc1.frequency.setValueAtTime(f1, t);
      this.hornOsc2.frequency.setValueAtTime(f2, t);
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      this.hornGain.gain.setValueAtTime(0.001, t);
      this.hornGain.gain.exponentialRampToValueAtTime(0.11, t + 0.03);

      this.hornOsc1.connect(filter);
      this.hornOsc2.connect(filter);
      filter.connect(this.hornGain);
      this.hornGain.connect(this.ctx.destination);

      this.hornOsc1.start(t);
      this.hornOsc2.start(t);
    }

    stopHorn() {
      if (!this.hornGain || !this.ctx) return;
      const t = this.ctx.currentTime;
      try {
        this.hornGain.gain.setTargetAtTime(0.0001, t, 0.02);
        this.hornOsc1.stop(t + 0.08);
        this.hornOsc2.stop(t + 0.08);
      } catch (_) {}
      this.hornOsc1 = null;
      this.hornOsc2 = null;
      this.hornGain = null;
    }

    playBlinkerClick(isOnPhase) {
      if (!this.started || !this.ctx || !this.enabled) return;
      if (this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isOnPhase ? 1250 : 920, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.03);
    }

    playChime(type) {
      this.init();
      if (!this.started || !this.ctx || !this.enabled) return;
      const t = this.ctx.currentTime;
      const notes = type === 'reward' ? [523.25, 659.25, 783.99, 1046.5] :
                    type === 'pickup' ? [440, 587.33] :
                    [392, 523.25];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.085);
        gain.gain.setValueAtTime(0.001, t + i * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.1, t + i * 0.085 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.085 + 0.28);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t + i * 0.085);
        osc.stop(t + i * 0.085 + 0.3);
      });
    }
  }

  global.MDAudio = new SoundEngine();
})(window);
