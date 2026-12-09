export interface DragonflyFlightAudioInput {
  active: boolean;
  mounted: boolean;
  speed3d: number;
  verticalSpeed: number;
  bankAngle: number;
  boostActive: boolean;
  altitude: number;
  dfX: number;
  dfY: number;
  dfZ: number;
  listenerX: number;
  listenerY: number;
  listenerZ: number;
}

export interface DragonflyFlightAudioParams {
  distance: number;
  wingGain: number;
  wingFreqHz: number;
  wingSubFreqHz: number;
  wingFlutterHz: number;
  wingFilterHz: number;
  wingNoiseGain: number;
  flightWindGain: number;
  flightWindFreqHz: number;
  flightWindPan: number;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function computeDragonflyFlightAudioParams(
  input: DragonflyFlightAudioInput
): DragonflyFlightAudioParams {
  const dx = input.dfX - input.listenerX;
  const dy = input.dfY - input.listenerY;
  const dz = input.dfZ - input.listenerZ;
  const distance = Math.hypot(dx, dy, dz);

  if (!input.active) {
    return {
      distance,
      wingGain: 0,
      wingFreqHz: 108,
      wingSubFreqHz: 216,
      wingFlutterHz: 14,
      wingFilterHz: 380,
      wingNoiseGain: 0,
      flightWindGain: 0,
      flightWindFreqHz: 280,
      flightWindPan: 0,
    };
  }

  if (!input.mounted) {
    // Parked / idling dragonfly near the cabin: gentle positional wing buzz audible within ~28m
    const farFade = distance >= 28 ? 0 : clamp(1 - Math.max(0, distance - 18) / 10, 0, 1);
    return {
      distance,
      wingGain: 0.036 * farFade,
      wingFreqHz: 98,
      wingSubFreqHz: 196,
      wingFlutterHz: 13.5,
      wingFilterHz: 390,
      wingNoiseGain: 0.024 * farFade,
      flightWindGain: 0,
      flightWindFreqHz: 280,
      flightWindPan: 0,
    };
  }

  const speedNorm = clamp(input.speed3d / 20, 0, 1.35);
  const climbEffort = clamp(Math.abs(input.verticalSpeed) / 10, 0, 1);
  const boostFactor = input.boostActive ? 1 : 0;
  const altFactor = clamp(input.altitude / 24, 0, 1);

  const effort = clamp(speedNorm * 0.65 + climbEffort * 0.25 + boostFactor * 0.35, 0, 1.3);

  const wingGain = 0.044 + effort * 0.026;
  const wingFreqHz = 112 + effort * 24;
  const wingSubFreqHz = wingFreqHz * 2;
  const wingFlutterHz = 21 + effort * 11;
  const wingFilterHz = 460 + effort * 340;
  const wingNoiseGain = 0.032 + effort * 0.022;

  // Rushing wind builds with airspeed, altitude, and dive/climb speed
  const flightWindGain = clamp(
    0.007 + speedNorm * 0.075 + altFactor * 0.018 + climbEffort * 0.02 + boostFactor * 0.028,
    0,
    0.135
  );
  const flightWindFreqHz = clamp(290 + speedNorm * 680 + climbEffort * 190 + boostFactor * 220, 260, 1380);
  const flightWindPan = clamp(-input.bankAngle * 2.2, -0.35, 0.35);

  return {
    distance,
    wingGain,
    wingFreqHz,
    wingSubFreqHz,
    wingFlutterHz,
    wingFilterHz,
    wingNoiseGain,
    flightWindGain,
    flightWindFreqHz,
    flightWindPan,
  };
}

export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private droneGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private creakTimer = 4.5;

  // Positional dragonfly wing-buzz audio nodes
  private wingOsc: OscillatorNode | null = null;
  private wingSubOsc: OscillatorNode | null = null;
  private wingNoiseSource: AudioBufferSourceNode | null = null;
  private wingNoiseFilter: BiquadFilterNode | null = null;
  private wingNoiseGain: GainNode | null = null;
  private wingFilter: BiquadFilterNode | null = null;
  private wingLfo: OscillatorNode | null = null;
  private wingLfoFilterGain: GainNode | null = null;
  private wingGain: GainNode | null = null;
  private wingPanner: PannerNode | null = null;
  private wingFallbackStereoPanner: StereoPannerNode | null = null;
  private wingFallbackDistGain: GainNode | null = null;

  // Dynamic flight wind rush audio nodes
  private flightWindSource: AudioBufferSourceNode | null = null;
  private flightWindFilter: BiquadFilterNode | null = null;
  private flightWindSmoothFilter: BiquadFilterNode | null = null;
  private flightWindPanner: StereoPannerNode | null = null;
  private flightWindGain: GainNode | null = null;

  private lastListenerPos = { x: 0, y: 0, z: 0 };
  private lastListenerFwd = { x: 0, y: 0, z: -1 };

  public setMuted(muted: boolean) {
    this.muted = muted;
    const now = this.ctx?.currentTime ?? 0;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(muted ? 0 : 0.02, now, 0.08);
    }
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(muted ? 0 : 0.015, now, 0.12);
    }
    if (muted && this.ctx) {
      if (this.wingGain) {
        this.wingGain.gain.setTargetAtTime(0, now, 0.05);
      }
      if (this.flightWindGain) {
        this.flightWindGain.gain.setTargetAtTime(0, now, 0.05);
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.55;
    }
    const fade = Math.min(2000, Math.floor(len * 0.05));
    for (let i = 0; i < fade; i++) {
      const w = i / fade;
      data[i] *= w;
      data[len - 1 - i] *= w;
    }
    return buffer;
  }

  private ensureFlightAndWingNodes(ctx: AudioContext) {
    if (!this.wingGain) {
      const wingOsc = ctx.createOscillator();
      wingOsc.type = 'sawtooth';
      wingOsc.frequency.value = 104;

      const wingSubOsc = ctx.createOscillator();
      wingSubOsc.type = 'triangle';
      wingSubOsc.frequency.value = 208;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.48;

      const wingNoiseSource = ctx.createBufferSource();
      wingNoiseSource.buffer = this.createPinkNoiseBuffer(ctx, 2.5);
      wingNoiseSource.loop = true;

      const wingNoiseFilter = ctx.createBiquadFilter();
      wingNoiseFilter.type = 'bandpass';
      wingNoiseFilter.frequency.value = 460;
      wingNoiseFilter.Q.value = 1.9;

      const wingNoiseGain = ctx.createGain();
      wingNoiseGain.gain.value = 0.024;

      const wingFilter = ctx.createBiquadFilter();
      wingFilter.type = 'lowpass';
      wingFilter.frequency.value = 400;
      wingFilter.Q.value = 1.4;

      // Wingbeat LFO modulates lowpass cutoff for organic dragonfly flutter pulsation
      const wingLfo = ctx.createOscillator();
      wingLfo.type = 'sine';
      wingLfo.frequency.value = 14;
      const wingLfoFilterGain = ctx.createGain();
      wingLfoFilterGain.gain.value = 135;
      wingLfo.connect(wingLfoFilterGain);
      wingLfoFilterGain.connect(wingFilter.frequency);

      const wingGain = ctx.createGain();
      wingGain.gain.value = 0;

      wingOsc.connect(wingFilter);
      wingSubOsc.connect(subGain);
      subGain.connect(wingFilter);
      wingNoiseSource.connect(wingNoiseFilter);
      wingNoiseFilter.connect(wingNoiseGain);
      wingNoiseGain.connect(wingFilter);
      wingFilter.connect(wingGain);

      if (typeof ctx.createPanner === 'function') {
        const panner = ctx.createPanner();
        try {
          panner.panningModel = 'HRTF';
        } catch {
          panner.panningModel = 'equalpower';
        }
        panner.distanceModel = 'inverse';
        panner.refDistance = 2.2;
        panner.maxDistance = 34;
        panner.rolloffFactor = 1.35;
        panner.coneInnerAngle = 360;
        panner.coneOuterAngle = 360;
        panner.coneOuterGain = 1;
        wingGain.connect(panner);
        panner.connect(ctx.destination);
        this.wingPanner = panner;
      } else {
        const distGain = ctx.createGain();
        distGain.gain.value = 1;
        wingGain.connect(distGain);
        if (typeof ctx.createStereoPanner === 'function') {
          const stereoPanner = ctx.createStereoPanner();
          distGain.connect(stereoPanner);
          stereoPanner.connect(ctx.destination);
          this.wingFallbackStereoPanner = stereoPanner;
        } else {
          distGain.connect(ctx.destination);
        }
        this.wingFallbackDistGain = distGain;
      }

      wingOsc.start();
      wingSubOsc.start();
      wingNoiseSource.start();
      wingLfo.start();

      this.wingOsc = wingOsc;
      this.wingSubOsc = wingSubOsc;
      this.wingNoiseSource = wingNoiseSource;
      this.wingNoiseFilter = wingNoiseFilter;
      this.wingNoiseGain = wingNoiseGain;
      this.wingFilter = wingFilter;
      this.wingLfo = wingLfo;
      this.wingLfoFilterGain = wingLfoFilterGain;
      this.wingGain = wingGain;
    }

    if (!this.flightWindGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 3.2);
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 320;
      bandpass.Q.value = 0.85;

      const smoothLp = ctx.createBiquadFilter();
      smoothLp.type = 'lowpass';
      smoothLp.frequency.value = 1850;
      smoothLp.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(bandpass);
      bandpass.connect(smoothLp);
      smoothLp.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = 0;
        gain.connect(panner);
        panner.connect(ctx.destination);
        this.flightWindPanner = panner;
      } else {
        gain.connect(ctx.destination);
      }

      src.start();
      this.flightWindSource = src;
      this.flightWindFilter = bandpass;
      this.flightWindSmoothFilter = smoothLp;
      this.flightWindGain = gain;
    }
  }

  public startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.droneOsc) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 64;
      filter.type = 'lowpass';
      filter.frequency.value = 160;
      gain.gain.value = this.muted ? 0 : 0.016;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.droneOsc = osc;
      this.droneGain = gain;
    }

    if (!this.windSource) {
      const buffer = this.createPinkNoiseBuffer(ctx, 3);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 250;
      windFilter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);

      const windGain = ctx.createGain();
      windGain.gain.value = this.muted ? 0 : 0.014;

      src.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);

      src.start();
      lfo.start();
      this.windSource = src;
      this.windGain = windGain;
      this.windLfo = lfo;
    }

    this.ensureFlightAndWingNodes(ctx);
  }

  public updateAmbience(dt: number, nightFactor: number, outdoors: boolean) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const nf = Math.max(0, Math.min(1, nightFactor));
    if (this.droneGain) {
      const targetDrone = this.muted ? 0 : 0.012 + nf * 0.018;
      this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.25);
    }
    if (this.windGain) {
      const outdoorScale = outdoors ? 1.0 : 0.3;
      const targetWind = this.muted ? 0 : (0.012 + nf * 0.036) * outdoorScale;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.35);
    }

    if (!this.muted && outdoors && nf > 0.2) {
      this.creakTimer -= dt;
      if (this.creakTimer <= 0) {
        this.creakTimer = 5.5 + Math.random() * 8.5;
        this.playBranchCreak();
      }
    }
  }

  public updateListenerPose(
    posX: number,
    posY: number,
    posZ: number,
    fwdX: number,
    fwdY: number,
    fwdZ: number,
    upX: number,
    upY: number,
    upZ: number
  ) {
    this.lastListenerPos = { x: posX, y: posY, z: posZ };
    this.lastListenerFwd = { x: fwdX, y: fwdY, z: fwdZ };
    const ctx = this.ctx;
    if (!ctx) return;

    const listener = ctx.listener;
    if (!listener) return;
    const now = ctx.currentTime;

    if (
      listener.positionX &&
      listener.forwardX &&
      listener.upX
    ) {
      listener.positionX.setTargetAtTime(posX, now, 0.02);
      listener.positionY.setTargetAtTime(posY, now, 0.02);
      listener.positionZ.setTargetAtTime(posZ, now, 0.02);
      listener.forwardX.setTargetAtTime(fwdX, now, 0.02);
      listener.forwardY.setTargetAtTime(fwdY, now, 0.02);
      listener.forwardZ.setTargetAtTime(fwdZ, now, 0.02);
      listener.upX.setTargetAtTime(upX, now, 0.02);
      listener.upY.setTargetAtTime(upY, now, 0.02);
      listener.upZ.setTargetAtTime(upZ, now, 0.02);
    } else {
      try {
        listener.setPosition?.(posX, posY, posZ);
        listener.setOrientation?.(fwdX, fwdY, fwdZ, upX, upY, upZ);
      } catch {
        // ignore unsupported legacy AudioListener signatures
      }
    }
  }

  public updateDragonflyFlightAudio(input: Omit<DragonflyFlightAudioInput, 'listenerX' | 'listenerY' | 'listenerZ'> & {
    listenerX?: number;
    listenerY?: number;
    listenerZ?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.muted) {
      this.silenceDragonflyFlightAudio();
      return;
    }
    this.ensureFlightAndWingNodes(ctx);

    const listenerX = input.listenerX ?? this.lastListenerPos.x;
    const listenerY = input.listenerY ?? this.lastListenerPos.y;
    const listenerZ = input.listenerZ ?? this.lastListenerPos.z;

    const params = computeDragonflyFlightAudioParams({
      ...input,
      listenerX,
      listenerY,
      listenerZ,
    });

    const now = ctx.currentTime;

    if (this.wingPanner) {
      if (this.wingPanner.positionX) {
        this.wingPanner.positionX.setTargetAtTime(input.dfX, now, 0.025);
        this.wingPanner.positionY.setTargetAtTime(input.dfY, now, 0.025);
        this.wingPanner.positionZ.setTargetAtTime(input.dfZ, now, 0.025);
      } else {
        try {
          this.wingPanner.setPosition?.(input.dfX, input.dfY, input.dfZ);
        } catch {
          // ignore
        }
      }
    } else if (this.wingFallbackDistGain) {
      const dist = Math.max(2.2, params.distance);
      const distAtten = params.distance >= 34 ? 0 : 2.2 / (2.2 + 1.35 * (dist - 2.2));
      this.wingFallbackDistGain.gain.setTargetAtTime(distAtten, now, 0.05);
      if (this.wingFallbackStereoPanner) {
        const dx = input.dfX - listenerX;
        const dz = input.dfZ - listenerZ;
        const horizLen = Math.hypot(dx, dz) || 1;
        // Right vector in XZ plane from forward (fwdX, fwdZ): right = (-fwdZ, fwdX)
        const rightX = -this.lastListenerFwd.z;
        const rightZ = this.lastListenerFwd.x;
        const pan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);
        this.wingFallbackStereoPanner.pan.setTargetAtTime(pan, now, 0.04);
      }
    }

    if (this.wingOsc) {
      this.wingOsc.frequency.setTargetAtTime(params.wingFreqHz, now, 0.08);
    }
    if (this.wingSubOsc) {
      this.wingSubOsc.frequency.setTargetAtTime(params.wingSubFreqHz, now, 0.08);
    }
    if (this.wingLfo) {
      this.wingLfo.frequency.setTargetAtTime(params.wingFlutterHz, now, 0.08);
    }
    if (this.wingFilter) {
      this.wingFilter.frequency.setTargetAtTime(params.wingFilterHz, now, 0.08);
    }
    if (this.wingLfoFilterGain) {
      this.wingLfoFilterGain.gain.setTargetAtTime(input.mounted ? 185 : 120, now, 0.08);
    }
    if (this.wingNoiseGain) {
      this.wingNoiseGain.gain.setTargetAtTime(params.wingNoiseGain, now, 0.08);
    }
    if (this.wingGain) {
      this.wingGain.gain.setTargetAtTime(params.wingGain, now, 0.07);
    }

    if (this.flightWindFilter) {
      this.flightWindFilter.frequency.setTargetAtTime(params.flightWindFreqHz, now, 0.1);
    }
    if (this.flightWindPanner) {
      this.flightWindPanner.pan.setTargetAtTime(params.flightWindPan, now, 0.08);
    }
    if (this.flightWindGain) {
      this.flightWindGain.gain.setTargetAtTime(params.flightWindGain, now, 0.09);
    }
  }

  public silenceDragonflyFlightAudio() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.wingGain) {
      this.wingGain.gain.setTargetAtTime(0, now, 0.06);
    }
    if (this.flightWindGain) {
      this.flightWindGain.gain.setTargetAtTime(0, now, 0.07);
    }
  }

  private playBranchCreak() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.42 + Math.random() * 0.38;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const startFreq = 88 + Math.random() * 55;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.74, now + dur * 0.65);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.85, now + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340 + Math.random() * 220, now);
    filter.Q.value = 5.5;

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.014, now + dur * 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime((Math.random() - 0.5) * 1.7, now);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
    }

    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playTone(freq: number, duration: number, type: OscillatorType = 'triangle', volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const pitchJitter = 1 + (Math.random() - 0.5) * 0.08;
    osc.frequency.setValueAtTime(freq * pitchJitter, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playFootstep() {
    this.playTone(95, 0.07, 'sine', 0.045);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.14);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playInteract() {
    this.playTone(440, 0.11, 'triangle', 0.08);
    setTimeout(() => this.playTone(587, 0.14, 'triangle', 0.07), 65);
  }

  public playDelivery() {
    this.playTone(523.25, 0.14, 'triangle', 0.09);
    setTimeout(() => this.playTone(659.25, 0.16, 'triangle', 0.09), 90);
    setTimeout(() => this.playTone(783.99, 0.24, 'sine', 0.1), 180);
  }

  public playHurt() {
    this.playTone(130, 0.2, 'sawtooth', 0.1);
  }

  public playLanternSwitch(isBright: boolean) {
    this.playTone(isBright ? 520 : 280, 0.08, 'triangle', 0.06);
  }

  public playFairyScreech() {
    this.playTone(840, 0.16, 'sine', 0.07);
    setTimeout(() => this.playTone(1080, 0.14, 'triangle', 0.05), 60);
  }

  public playDirectionalAlert(pan: number) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.32);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      osc.connect(gain);
      gain.connect(ctx.destination);
    }

    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playPullGrab() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.38);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.43);
  }

  public playUncannyRustle() {
    this.playTone(170, 0.08, 'triangle', 0.035);
    setTimeout(() => this.playTone(135, 0.09, 'sine', 0.03), 55);
  }

  public playSporeLeap() {
    this.playTone(280, 0.14, 'sawtooth', 0.075);
    setTimeout(() => this.playTone(190, 0.12, 'triangle', 0.06), 60);
  }

  private stopAndDisconnect(node: { stop?: () => void; disconnect: () => void } | null) {
    if (!node) return;
    if (node.stop) {
      try {
        node.stop();
      } catch {
        // ignore
      }
    }
    try {
      node.disconnect();
    } catch {
      // ignore
    }
  }

  public dispose() {
    this.stopAndDisconnect(this.droneOsc);
    this.droneOsc = null;
    this.stopAndDisconnect(this.droneGain);
    this.droneGain = null;

    this.stopAndDisconnect(this.windSource);
    this.windSource = null;
    this.stopAndDisconnect(this.windLfo);
    this.windLfo = null;
    this.stopAndDisconnect(this.windGain);
    this.windGain = null;

    this.stopAndDisconnect(this.wingOsc);
    this.wingOsc = null;
    this.stopAndDisconnect(this.wingSubOsc);
    this.wingSubOsc = null;
    this.stopAndDisconnect(this.wingNoiseSource);
    this.wingNoiseSource = null;
    this.stopAndDisconnect(this.wingNoiseFilter);
    this.wingNoiseFilter = null;
    this.stopAndDisconnect(this.wingNoiseGain);
    this.wingNoiseGain = null;
    this.stopAndDisconnect(this.wingLfo);
    this.wingLfo = null;
    this.stopAndDisconnect(this.wingLfoFilterGain);
    this.wingLfoFilterGain = null;
    this.stopAndDisconnect(this.wingFilter);
    this.wingFilter = null;
    this.stopAndDisconnect(this.wingGain);
    this.wingGain = null;
    this.stopAndDisconnect(this.wingPanner);
    this.wingPanner = null;
    this.stopAndDisconnect(this.wingFallbackStereoPanner);
    this.wingFallbackStereoPanner = null;
    this.stopAndDisconnect(this.wingFallbackDistGain);
    this.wingFallbackDistGain = null;

    this.stopAndDisconnect(this.flightWindSource);
    this.flightWindSource = null;
    this.stopAndDisconnect(this.flightWindFilter);
    this.flightWindFilter = null;
    this.stopAndDisconnect(this.flightWindSmoothFilter);
    this.flightWindSmoothFilter = null;
    this.stopAndDisconnect(this.flightWindPanner);
    this.flightWindPanner = null;
    this.stopAndDisconnect(this.flightWindGain);
    this.flightWindGain = null;

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
