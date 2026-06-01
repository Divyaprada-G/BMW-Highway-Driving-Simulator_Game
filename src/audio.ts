/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Engine Sythesizers
  private engineOscs: OscillatorNode[] = [];
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private exhaustDistortion: WaveShaperNode | null = null;

  // Turbo Synthesizers
  private turboNoise: AudioWorkletNode | ScriptProcessorNode | null = null;
  private turboFilter: BiquadFilterNode | null = null;
  private turboGain: GainNode | null = null;

  // Wind Synthesizers
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  // Screech Synthesizers
  private screechFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;

  // Static/Trigger Audio Units
  private hornOscs: OscillatorNode[] = [];
  private hornGain: GainNode | null = null;
  private indicatorGain: GainNode | null = null;

  // Siren
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenLfo: OscillatorNode | null = null;

  private isEnabled: boolean = true;
  private baseVolume: number = 0.5;

  constructor() {}

  public init() {
    if (this.ctx) return;

    try {
      // @ts-ignore
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.baseVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Set up Subsystems
      this.setupEngine();
      this.setupTurbo();
      this.setupWind();
      this.setupScreech();
      this.setupHorn();
      this.setupSiren();
    } catch (e) {
      console.error("Failed to initialize Web Audio API:", e);
    }
  }

  public setEnabled(enabled: boolean) {
    this.isEnabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        enabled ? this.baseVolume : 0,
        this.ctx.currentTime
      );
    }
  }

  public setVolume(vol: number) {
    this.baseVolume = Math.max(0, Math.min(1, vol));
    if (this.isEnabled && this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.baseVolume, this.ctx.currentTime);
    }
  }

  private setupEngine() {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.setValueAtTime(0, ctx.currentTime);

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.setValueAtTime(400, ctx.currentTime);
    this.engineFilter.Q.setValueAtTime(2.0, ctx.currentTime);

    this.exhaustDistortion = ctx.createWaveShaper();
    this.exhaustDistortion.curve = this.makeDistortionCurve(15);
    this.exhaustDistortion.oversample = "4x";

    // Set up standard 4 engine harmonics for a roaring V8
    // Fundamental, second harmonic, third harmonic, half-harmonic (vibration)
    const ratios = [ 1.0, 1.5, 2.0, 4.0 ];
    const gains = [ 0.8, 0.5, 0.4, 0.15 ];

    for (let i = 0; i < ratios.length; i++) {
      const osc = ctx.createOscillator();
      // V8 engines sound rich with sawtooth and triangle waves mixed
      osc.type = i === 0 ? "sawtooth" : i === 2 ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(50 * ratios[i], ctx.currentTime);

      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(gains[i], ctx.currentTime);

      osc.connect(oscGain);
      oscGain.connect(this.engineFilter);

      this.engineOscs.push(osc);
      try {
        osc.start(0);
      } catch (err) {}
    }

    this.engineFilter.connect(this.exhaustDistortion);
    this.exhaustDistortion.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
  }

  private makeDistortionCurve(amount: number) {
    const k = typeof amount === "number" ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private setupTurbo() {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    this.turboGain = ctx.createGain();
    this.turboGain.gain.setValueAtTime(0, ctx.currentTime);

    this.turboFilter = ctx.createBiquadFilter();
    this.turboFilter.type = "bandpass";
    this.turboFilter.frequency.setValueAtTime(4000, ctx.currentTime);
    this.turboFilter.Q.setValueAtTime(12, ctx.currentTime);

    // Create custom noise buffer for turbo air rush whistle
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    noiseSource.connect(this.turboFilter);
    this.turboFilter.connect(this.turboGain);
    this.turboGain.connect(this.masterGain);

    try {
      noiseSource.start(0);
    } catch (e) {}
  }

  private setupWind() {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    this.windGain = ctx.createGain();
    this.windGain.gain.setValueAtTime(0, ctx.currentTime);

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = "lowpass";
    this.windFilter.frequency.setValueAtTime(200, ctx.currentTime);

    // Dynamic wind friction noise buffer
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    noiseSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    try {
      noiseSource.start(0);
    } catch (e) {}
  }

  private setupScreech() {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    this.screechGain = ctx.createGain();
    this.screechGain.gain.setValueAtTime(0, ctx.currentTime);

    this.screechFilter = ctx.createBiquadFilter();
    this.screechFilter.type = "bandpass";
    this.screechFilter.frequency.setValueAtTime(1000, ctx.currentTime);
    this.screechFilter.Q.setValueAtTime(5, ctx.currentTime);

    const bufferSize = 1 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    noiseSource.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.masterGain);

    try {
      noiseSource.start(0);
    } catch (e) {}
  }

  private setupHorn() {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    this.hornGain = ctx.createGain();
    this.hornGain.gain.setValueAtTime(0, ctx.currentTime);

    // High fidelity discordant European electric car horn (420Hz and 480Hz combined)
    const pitches = [420, 480];
    for (let i = 0; i < pitches.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(pitches[i], ctx.currentTime);

      osc.connect(this.hornGain);
      try {
        osc.start(0);
      } catch (err) {}
      this.hornOscs.push(osc);
    }

    this.hornGain.connect(this.masterGain);
  }

  private setupSiren() {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    this.sirenGain = ctx.createGain();
    this.sirenGain.gain.setValueAtTime(0, ctx.currentTime);

    this.sirenOsc = ctx.createOscillator();
    this.sirenOsc.type = "sine";
    this.sirenOsc.frequency.setValueAtTime(600, ctx.currentTime);

    this.sirenLfo = ctx.createOscillator();
    this.sirenLfo.type = "sine";
    this.sirenLfo.frequency.setValueAtTime(2.0, ctx.currentTime); // 2Hz siren oscillation

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(150, ctx.currentTime); // freq modulation of +-150Hz

    this.sirenLfo.connect(lfoGain);
    // @ts-ignore
    lfoGain.connect(this.sirenOsc.frequency);

    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);

    try {
      this.sirenOsc.start(0);
      this.sirenLfo.start(0);
    } catch (e) {}
  }

  /**
   * Updates state parameters of synthesis engines dynamically.
   * @param speed Current car speed in m/s
   * @param rpm Engine RPM (usually 1000 - 9000)
   * @param throttle Throttle input (0 to 1)
   * @param driftSlip Side slip/braking coefficient (0 to 1)
   */
  public updateState(speed: number, rpm: number, throttle: number, driftSlip: number) {
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;

    // 1. Update Engine RPM and load
    const normalRpm = (rpm - 1000) / 8000; // 0 to 1
    const baseFreq = 30 + normalRpm * 130; // V8 base hum pitches 30Hz - 160Hz

    // Set engine oscillator frequencies
    const ratios = [1.0, 1.5, 2.0, 4.0];
    for (let i = 0; i < this.engineOscs.length; i++) {
      this.engineOscs[i].frequency.setTargetAtTime(
        baseFreq * ratios[i],
        time,
        0.05
      );
    }

    // Filter frequency and volume depends on throttle (load) and RPM
    // High throttle opens lowpass filter, revealing rich harmonics
    const filterFreq = 300 + throttle * 1200 + normalRpm * 1500;
    if (this.engineFilter) {
      this.engineFilter.frequency.setTargetAtTime(filterFreq, time, 0.08);
    }

    // Engine volume: higher RPM and throttle = louder
    const engineVol = 0.15 + throttle * 0.45 + normalRpm * 0.4;
    // Cap overall engine sound safe
    if (this.engineGain) {
      this.engineGain.gain.setTargetAtTime(engineVol, time, 0.05);
    }

    // 2. Update Turbo whistling spool
    const turboWhistlePitch = 2500 + throttle * 3500 + normalRpm * 2500; // Whistle goes pitchy 2.5kHz - 8.5kHz
    const turboVol = Math.pow(throttle, 2) * 0.18 * (0.3 + normalRpm * 0.7);

    if (this.turboFilter) {
      this.turboFilter.frequency.setTargetAtTime(turboWhistlePitch, time, 0.1);
    }
    if (this.turboGain) {
      this.turboGain.gain.setTargetAtTime(turboVol, time, 0.15);
    }

    // 3. Wind resistance howling
    const normSpeed = Math.min(speed / 80, 1); // 80 m/s = ~288 km/h
    const windVol = Math.pow(normSpeed, 2) * 0.25;
    const windCutoff = 80 + normSpeed * 400; // Wind deep to whistling

    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(windCutoff, time, 0.1);
    }
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(windVol, time, 0.15);
    }

    // 4. Tire Screech (skidding/braking)
    const screechVol = Math.pow(Math.min(driftSlip, 1.0), 1.5) * 0.35;
    if (this.screechGain) {
      this.screechGain.gain.setTargetAtTime(screechVol, time, 0.05);
    }
  }

  /**
   * Sets the siren status of approaching police blocks.
   * @param relativeDistance Distance in meters from emergency vehicle.
   * @param approachingSpeed Difference in speed (m/s) for Doppler bending.
   */
  public updateSiren(isActive: boolean, relativeDistance: number = 200, approachingSpeed: number = 0) {
    if (!this.ctx || !this.sirenGain || !this.sirenOsc || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    if (!isActive || relativeDistance > 180) {
      this.sirenGain.gain.setTargetAtTime(0, time, 0.1);
      return;
    }

    // Compute sound attenuation
    const vol = Math.max(0, 1 - (relativeDistance / 180)) * 0.35;
    this.sirenGain.gain.setTargetAtTime(vol, time, 0.08);

    // Apply Doppler frequency shifting
    // Speed of sound = 343 m/s
    const baseSirenFreq = 650;
    const dopplerShiftFactor = 343 / (343 + approachingSpeed);
    const sirenPitch = baseSirenFreq * dopplerShiftFactor;

    this.sirenOsc.frequency.setTargetAtTime(sirenPitch, time, 0.1);
  }

  public setHornActive(active: boolean) {
    if (!this.ctx || !this.hornGain || !this.isEnabled) return;
    const time = this.ctx.currentTime;
    this.hornGain.gain.setTargetAtTime(active ? 0.35 : 0, time, 0.05);
  }

  public playCrash(impactForce: number) {
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    const intensity = Math.min(1, Math.max(0.1, impactForce / 15)); // Cap structural force

    try {
      // Procedural synthetic crash sound buffer
      const bufferSize = this.ctx.sampleRate * 0.6; // 0.6 second duration crash
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      // Create brownian noise decays for deep thuds combined with high pitch crackles
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brownian noise filter (damping high frequencies for baseline structure crash)
        lastOut = (lastOut + 0.05 * white) / 1.05;
        // Exponential decay envelope
        const envelope = Math.pow(1 - i / bufferSize, 2);
        output[i] = (lastOut * 0.8 + white * 0.2 * Math.sin(i * 0.005)) * envelope * intensity * 0.8;
      }

      const crashSource = this.ctx.createBufferSource();
      crashSource.buffer = noiseBuffer;

      const crashFilter = this.ctx.createBiquadFilter();
      crashFilter.type = "lowpass";
      crashFilter.frequency.setValueAtTime(250 + (1 - intensity) * 300, time);

      crashSource.connect(crashFilter);
      crashFilter.connect(this.masterGain!);

      crashSource.start(0);
    } catch (e) {
      console.warn("Could not play procedural crash audio", e);
    }
  }

  public playClick() {
    if (!this.ctx || !this.isEnabled) return;
    const time = this.ctx.currentTime;

    try {
      // Synthesize indicator toggle ticks
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(800, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(0);
      osc.stop(time + 0.05);
    } catch (e) {}
  }
}

// Global instance exports
export const gameAudio = new GameAudioEngine();
