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

export interface Thunder3DAudioInput {
  kind: 'distant' | 'near';
  strikeX: number;
  strikeY: number;
  strikeZ: number;
  listenerX: number;
  listenerY: number;
  listenerZ: number;
  listenerFwdX?: number;
  listenerFwdZ?: number;
  outdoors: boolean;
}

export interface Thunder3DAudioParams {
  distance: number;
  stereoPan: number;
  elevationRatio: number;
  rumblePeakGain: number;
  lowpassStartHz: number;
  lowpassEndHz: number;
  crackGain: number;
  subGain: number;
  echoDelaySec: number;
  echoGain: number;
  strikeSparkGain: number;
}

export function computeThunder3DAudioParams(
  input: Thunder3DAudioInput
): Thunder3DAudioParams {
  const dx = input.strikeX - input.listenerX;
  const dy = input.strikeY - input.listenerY;
  const dz = input.strikeZ - input.listenerZ;
  const distance = Math.max(1, Math.hypot(dx, dy, dz));
  const shelterMult = input.outdoors ? 1.0 : 0.38;

  const fwdX = input.listenerFwdX ?? 0;
  const fwdZ = input.listenerFwdZ ?? -1;
  const fwdLen = Math.hypot(fwdX, fwdZ) || 1;
  const nfX = fwdX / fwdLen;
  const nfZ = fwdZ / fwdLen;
  // Right vector in XZ plane: (-nfZ, nfX) -> matches THREE right-handed world
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);

  const elevationRatio = clamp(dy / distance, -1, 1);

  // Air absorption reduces high frequencies as distance increases (18m..125m)
  const distNorm = clamp((distance - 18) / 105, 0, 1);
  const isNear = input.kind === 'near';

  const rumblePeakGain =
    (isNear ? 0.34 - distNorm * 0.06 : 0.16 - distNorm * 0.05) * shelterMult;
  const lowpassStartHz = isNear
    ? (input.outdoors ? 1480 - distNorm * 420 : 420)
    : (input.outdoors ? 340 - distNorm * 110 : 160);
  const lowpassEndHz = isNear ? 68 : 50;

  const crackGain = isNear
    ? (0.21 - distNorm * 0.06) * shelterMult
    : 0.022 * (1 - distNorm * 0.45) * shelterMult;
  const subGain = isNear ? 0.22 * shelterMult : 0.048 * shelterMult;

  const echoDelaySec = isNear
    ? 0.46 + distNorm * 0.14
    : 0.68 + distNorm * 0.24;
  const echoGain =
    (isNear ? 0.115 : 0.068) * shelterMult;
  const strikeSparkGain = isNear
    ? 0.15 * shelterMult
    : 0.028 * shelterMult;

  return {
    distance,
    stereoPan,
    elevationRatio,
    rumblePeakGain,
    lowpassStartHz,
    lowpassEndHz,
    crackGain,
    subGain,
    echoDelaySec,
    echoGain,
    strikeSparkGain,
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

  // Dynamic rain ambience nodes (light drizzle patter + heavy downpour roar)
  private rainLightSource: AudioBufferSourceNode | null = null;
  private rainLightFilter: BiquadFilterNode | null = null;
  private rainLightGain: GainNode | null = null;
  private rainHeavySource: AudioBufferSourceNode | null = null;
  private rainHeavyFilter: BiquadFilterNode | null = null;
  private rainHeavyGain: GainNode | null = null;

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
      if (this.rainLightGain) {
        this.rainLightGain.gain.setTargetAtTime(0, now, 0.06);
      }
      if (this.rainHeavyGain) {
        this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.06);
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

    if (!this.rainLightGain) {
      const lightSrc = ctx.createBufferSource();
      lightSrc.buffer = this.createPinkNoiseBuffer(ctx, 3.0);
      lightSrc.loop = true;

      const lightFilter = ctx.createBiquadFilter();
      lightFilter.type = 'bandpass';
      lightFilter.frequency.value = 1850;
      lightFilter.Q.value = 0.65;

      const lightGain = ctx.createGain();
      lightGain.gain.value = 0;

      lightSrc.connect(lightFilter);
      lightFilter.connect(lightGain);
      lightGain.connect(ctx.destination);
      lightSrc.start();

      this.rainLightSource = lightSrc;
      this.rainLightFilter = lightFilter;
      this.rainLightGain = lightGain;
    }

    if (!this.rainHeavyGain) {
      const heavySrc = ctx.createBufferSource();
      heavySrc.buffer = this.createPinkNoiseBuffer(ctx, 3.4);
      heavySrc.loop = true;

      const heavyFilter = ctx.createBiquadFilter();
      heavyFilter.type = 'lowpass';
      heavyFilter.frequency.value = 720;
      heavyFilter.Q.value = 0.55;

      const heavyGain = ctx.createGain();
      heavyGain.gain.value = 0;

      heavySrc.connect(heavyFilter);
      heavyFilter.connect(heavyGain);
      heavyGain.connect(ctx.destination);
      heavySrc.start();

      this.rainHeavySource = heavySrc;
      this.rainHeavyFilter = heavyFilter;
      this.rainHeavyGain = heavyGain;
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
    if (this.rainLightGain) {
      this.rainLightGain.gain.setTargetAtTime(0, now, 0.08);
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public updateRainAudio(rainIntensity: number, outdoors: boolean, active = true) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.muted || !active || rainIntensity <= 0.01) {
      const now = ctx.currentTime;
      if (this.rainLightGain) this.rainLightGain.gain.setTargetAtTime(0, now, 0.14);
      if (this.rainHeavyGain) this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.14);
      return;
    }
    this.ensureFlightAndWingNodes(ctx);

    const now = ctx.currentTime;
    const r = clamp(rainIntensity, 0, 1);
    const shelterMult = outdoors ? 1.0 : 0.24;

    const lightTarget = (0.018 + Math.min(1, r * 1.4) * 0.048) * shelterMult;
    const heavyNorm = clamp((r - 0.32) / 0.68, 0, 1);
    const heavyTarget = heavyNorm * heavyNorm * 0.085 * shelterMult;

    if (this.rainLightFilter) {
      this.rainLightFilter.frequency.setTargetAtTime(
        outdoors ? 1650 + r * 750 : 620,
        now,
        0.2
      );
    }
    if (this.rainLightGain) {
      this.rainLightGain.gain.setTargetAtTime(lightTarget, now, 0.18);
    }
    if (this.rainHeavyFilter) {
      this.rainHeavyFilter.frequency.setTargetAtTime(
        outdoors ? 540 + heavyNorm * 580 : 280,
        now,
        0.22
      );
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.setTargetAtTime(heavyTarget, now, 0.2);
    }
  }

  private createSpatialOutput3D(
    ctx: AudioContext,
    x: number,
    y: number,
    z: number,
    refDistance: number,
    maxDistance: number,
    rolloffFactor: number,
    fallbackPan: number,
    fallbackGainScale = 1
  ): AudioNode {
    const now = ctx.currentTime;
    if (typeof ctx.createPanner === 'function') {
      const panner = ctx.createPanner();
      try {
        panner.panningModel = 'HRTF';
      } catch {
        panner.panningModel = 'equalpower';
      }
      panner.distanceModel = 'inverse';
      panner.refDistance = refDistance;
      panner.maxDistance = maxDistance;
      panner.rolloffFactor = rolloffFactor;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 360;
      panner.coneOuterGain = 1;

      if (panner.positionX) {
        panner.positionX.setValueAtTime(x, now);
        panner.positionY.setValueAtTime(y, now);
        panner.positionZ.setValueAtTime(z, now);
      } else {
        try {
          panner.setPosition?.(x, y, z);
        } catch {
          // ignore
        }
      }
      panner.connect(ctx.destination);
      return panner;
    }

    const attenGain = ctx.createGain();
    attenGain.gain.setValueAtTime(fallbackGainScale, now);
    if (typeof ctx.createStereoPanner === 'function') {
      const stereo = ctx.createStereoPanner();
      stereo.pan.setValueAtTime(clamp(fallbackPan, -1, 1), now);
      attenGain.connect(stereo);
      stereo.connect(ctx.destination);
    } else {
      attenGain.connect(ctx.destination);
    }
    return attenGain;
  }

  private scheduleDisconnect(node: AudioNode, delayMs: number) {
    setTimeout(() => {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }, delayMs);
  }

  /**
   * Instantaneous 3D electric arc snap / sky ionization flash at the lightning bolt's 3D coordinates.
   */
  public playLightningStrike3D(
    kind: 'distant' | 'near',
    strikeX: number,
    strikeY: number,
    strikeZ: number,
    outdoors = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const params = computeThunder3DAudioParams({
      kind,
      strikeX,
      strikeY,
      strikeZ,
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      outdoors,
    });

    const now = ctx.currentTime;
    const isNear = kind === 'near';
    const dur = isNear ? 0.24 : 0.16;

    const spatialOut = this.createSpatialOutput3D(
      ctx,
      strikeX,
      strikeY,
      strikeZ,
      isNear ? 16 : 30,
      isNear ? 110 : 210,
      isNear ? 0.95 : 0.62,
      params.stereoPan
    );

    const sparkSrc = ctx.createBufferSource();
    sparkSrc.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.08);

    const sparkBp = ctx.createBiquadFilter();
    sparkBp.type = 'bandpass';
    sparkBp.frequency.setValueAtTime(isNear ? 2550 : 1120, now);
    sparkBp.frequency.exponentialRampToValueAtTime(isNear ? 840 : 420, now + dur);
    sparkBp.Q.value = isNear ? 1.35 : 0.9;

    const sparkGain = ctx.createGain();
    sparkGain.gain.setValueAtTime(0.0005, now);
    sparkGain.gain.linearRampToValueAtTime(params.strikeSparkGain, now + 0.012);
    sparkGain.gain.exponentialRampToValueAtTime(0.0006, now + dur);

    sparkSrc.connect(sparkBp);
    sparkBp.connect(sparkGain);
    sparkGain.connect(spatialOut);
    sparkSrc.start(now);
    sparkSrc.stop(now + dur + 0.03);

    if (isNear) {
      const arcOsc = ctx.createOscillator();
      arcOsc.type = 'sawtooth';
      arcOsc.frequency.setValueAtTime(640, now);
      arcOsc.frequency.exponentialRampToValueAtTime(145, now + 0.11);

      const arcGain = ctx.createGain();
      arcGain.gain.setValueAtTime(params.strikeSparkGain * 0.45, now);
      arcGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.12);

      arcOsc.connect(arcGain);
      arcGain.connect(spatialOut);
      arcOsc.start(now);
      arcOsc.stop(now + 0.13);
    }

    this.scheduleDisconnect(spatialOut, Math.round((dur + 0.2) * 1000));
  }

  /**
   * 3D spatialized thunderclap & rolling forest valley echo placed at the lightning bolt's world position.
   */
  public playThunder3D(
    kind: 'distant' | 'near',
    strikeX: number,
    strikeY: number,
    strikeZ: number,
    outdoors = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const params = computeThunder3DAudioParams({
      kind,
      strikeX,
      strikeY,
      strikeZ,
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      outdoors,
    });

    const now = ctx.currentTime;
    const isNear = kind === 'near';
    const dur = isNear ? 3.1 + Math.random() * 0.75 : 2.8 + Math.random() * 1.1;

    const spatialOut = this.createSpatialOutput3D(
      ctx,
      strikeX,
      strikeY,
      strikeZ,
      isNear ? 22 : 44,
      isNear ? 160 : 280,
      isNear ? 0.85 : 0.55,
      params.stereoPan
    );

    // Primary rolling thunder body
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.25);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.value = isNear ? 1.2 : 0.78;
    lowpass.frequency.setValueAtTime(params.lowpassStartHz, now);
    lowpass.frequency.exponentialRampToValueAtTime(params.lowpassEndHz, now + dur * 0.88);

    const gain = ctx.createGain();
    const peakVol = params.rumblePeakGain;
    gain.gain.setValueAtTime(0.0008, now);
    if (isNear) {
      gain.gain.linearRampToValueAtTime(peakVol, now + 0.04);
      gain.gain.linearRampToValueAtTime(peakVol * 0.54, now + 0.36);
      gain.gain.linearRampToValueAtTime(peakVol * 0.76, now + 0.68);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    } else {
      gain.gain.linearRampToValueAtTime(peakVol * 0.78, now + 0.34);
      gain.gain.linearRampToValueAtTime(peakVol, now + 0.92);
      gain.gain.linearRampToValueAtTime(peakVol * 0.62, now + 1.55);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    }

    noiseSrc.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(spatialOut);
    noiseSrc.start(now);
    noiseSrc.stop(now + dur + 0.05);

    // Secondary 3D forest canopy / ravine echo reflected across the opposite quadrant
    const echoStart = now + params.echoDelaySec;
    const echoDur = dur * 0.82;
    const dx = strikeX - this.lastListenerPos.x;
    const dz = strikeZ - this.lastListenerPos.z;
    const echoX = this.lastListenerPos.x - dx * 0.65 + dz * 0.45;
    const echoY = Math.max(this.lastListenerPos.y + 4, strikeY * 0.6);
    const echoZ = this.lastListenerPos.z - dz * 0.65 - dx * 0.45;
    const echoSpatial = this.createSpatialOutput3D(
      ctx,
      echoX,
      echoY,
      echoZ,
      30,
      260,
      0.55,
      -params.stereoPan * 0.75
    );

    const echoSrc = ctx.createBufferSource();
    echoSrc.buffer = this.createPinkNoiseBuffer(ctx, echoDur + 0.2);
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.setValueAtTime(outdoors ? 210 : 120, echoStart);
    echoLp.frequency.exponentialRampToValueAtTime(46, echoStart + echoDur * 0.9);
    echoLp.Q.value = 0.7;

    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.0005, echoStart);
    echoGain.gain.linearRampToValueAtTime(params.echoGain, echoStart + 0.38);
    echoGain.gain.exponentialRampToValueAtTime(0.0006, echoStart + echoDur);

    echoSrc.connect(echoLp);
    echoLp.connect(echoGain);
    echoGain.connect(echoSpatial);
    echoSrc.start(echoStart);
    echoSrc.stop(echoStart + echoDur + 0.05);

    // Sub-bass pressure wave (strong on near strikes, subtle atmospheric boom on distant)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(isNear ? 116 : 74, now);
    subOsc.frequency.exponentialRampToValueAtTime(isNear ? 28 : 34, now + (isNear ? 0.62 : 0.85));
    subGain.gain.setValueAtTime(params.subGain, now);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + (isNear ? 0.66 : 0.92));
    subOsc.connect(subGain);
    subGain.connect(spatialOut);
    subOsc.start(now);
    subOsc.stop(now + 0.95);

    // Sharp close lightning crack for near strikes
    if (isNear) {
      const snapSrc = ctx.createBufferSource();
      snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.28);
      const snapBp = ctx.createBiquadFilter();
      snapBp.type = 'bandpass';
      snapBp.frequency.setValueAtTime(outdoors ? 1320 : 480, now);
      snapBp.Q.value = 1.25;
      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(params.crackGain, now);
      snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
      snapSrc.connect(snapBp);
      snapBp.connect(snapGain);
      snapGain.connect(spatialOut);
      snapSrc.start(now);
      snapSrc.stop(now + 0.22);
    }

    const cleanupMs = Math.round((params.echoDelaySec + echoDur + 0.4) * 1000);
    this.scheduleDisconnect(spatialOut, cleanupMs);
    this.scheduleDisconnect(echoSpatial, cleanupMs);
  }

  public playThunder(kind: 'distant' | 'near', pan = 0, outdoors = true) {
    const dist = kind === 'near' ? 24 : 85;
    const clampedPan = clamp(pan, -1, 1);
    const rightX = -this.lastListenerFwd.z;
    const rightZ = this.lastListenerFwd.x;
    const fwdWeight = Math.sqrt(Math.max(0, 1 - clampedPan * clampedPan));
    const dirX = this.lastListenerFwd.x * fwdWeight + rightX * clampedPan;
    const dirZ = this.lastListenerFwd.z * fwdWeight + rightZ * clampedPan;
    const strikeX = this.lastListenerPos.x + dirX * dist;
    const strikeY = this.lastListenerPos.y + (kind === 'near' ? 14 : 24);
    const strikeZ = this.lastListenerPos.z + dirZ * dist;
    this.playThunder3D(kind, strikeX, strikeY, strikeZ, outdoors);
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

  public playHealPotionDrink() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Crisp rustic glass clink + cork pop
    const clinkOsc = ctx.createOscillator();
    const clinkGain = ctx.createGain();
    clinkOsc.type = 'triangle';
    clinkOsc.frequency.setValueAtTime(1240, now);
    clinkOsc.frequency.exponentialRampToValueAtTime(1680, now + 0.055);
    clinkGain.gain.setValueAtTime(0.055, now);
    clinkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    clinkOsc.connect(clinkGain);
    clinkGain.connect(ctx.destination);
    clinkOsc.start(now);
    clinkOsc.stop(now + 0.11);

    const corkOsc = ctx.createOscillator();
    const corkGain = ctx.createGain();
    corkOsc.type = 'sine';
    corkOsc.frequency.setValueAtTime(220, now + 0.08);
    corkOsc.frequency.exponentialRampToValueAtTime(460, now + 0.13);
    corkGain.gain.setValueAtTime(0.065, now + 0.08);
    corkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    corkOsc.connect(corkGain);
    corkGain.connect(ctx.destination);
    corkOsc.start(now + 0.08);
    corkOsc.stop(now + 0.16);

    // 2. Three gentle liquid gulps timed with the bottle tilt
    const gulpTimes = [0.22, 0.42, 0.62];
    gulpTimes.forEach((offset, idx) => {
      const start = now + offset;
      const gulpOsc = ctx.createOscillator();
      const gulpGain = ctx.createGain();
      gulpOsc.type = 'sine';
      const baseFreq = 240 + idx * 32;
      gulpOsc.frequency.setValueAtTime(baseFreq, start);
      gulpOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, start + 0.06);
      gulpOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, start + 0.12);
      gulpGain.gain.setValueAtTime(0.001, start);
      gulpGain.gain.linearRampToValueAtTime(0.07, start + 0.025);
      gulpGain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
      gulpOsc.connect(gulpGain);
      gulpGain.connect(ctx.destination);
      gulpOsc.start(start);
      gulpOsc.stop(start + 0.14);
    });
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

  public playCauldronBubble(ready: boolean, spoiled: boolean) {
    if (spoiled) {
      this.playTone(170, 0.16, 'sawtooth', 0.075);
      setTimeout(() => this.playTone(125, 0.22, 'sawtooth', 0.07), 80);
      return;
    }
    this.playTone(320, 0.09, 'sine', 0.06);
    setTimeout(() => this.playTone(430, 0.09, 'sine', 0.055), 70);
    setTimeout(() => this.playTone(ready ? 640 : 510, ready ? 0.16 : 0.08, 'triangle', 0.065), 145);
    if (ready) {
      setTimeout(() => this.playTone(860, 0.2, 'sine', 0.06), 240);
    }
  }

  public playCauldronEmpty() {
    this.playTone(240, 0.1, 'triangle', 0.055);
    setTimeout(() => this.playTone(175, 0.14, 'sine', 0.055), 65);
    setTimeout(() => this.playTone(125, 0.18, 'sine', 0.045), 140);
  }

  public playBottlingPotion() {
    this.playTone(540, 0.08, 'sine', 0.06);
    setTimeout(() => this.playTone(680, 0.11, 'triangle', 0.065), 75);
    setTimeout(() => this.playTone(910, 0.16, 'sine', 0.07), 160);
  }

  public playBoxPack() {
    this.playTone(260, 0.07, 'square', 0.045);
    setTimeout(() => this.playTone(390, 0.09, 'triangle', 0.05), 65);
  }

  public playBoxSeal() {
    this.playTone(310, 0.08, 'triangle', 0.06);
    setTimeout(() => this.playTone(440, 0.09, 'triangle', 0.06), 75);
    setTimeout(() => this.playTone(620, 0.14, 'sine', 0.07), 160);
  }

  public playOilBarrelRefill() {
    const notes = [210, 260, 320, 410];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.12, 'sine', 0.065), idx * 85);
    });
  }

  public playWateringPour() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.88;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 1.0);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1450, now);
    bandpass.frequency.exponentialRampToValueAtTime(840, now + duration);
    bandpass.Q.value = 1.65;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.14);
    gain.gain.setValueAtTime(0.068, now + 0.56);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.02);

    const dropNotes = [610, 760, 640, 840, 560];
    dropNotes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.065, 'sine', 0.022), 110 + i * 130);
    });
  }

  public playBackpackOpen() {
    this.playTone(210, 0.09, 'triangle', 0.055);
    setTimeout(() => this.playTone(340, 0.08, 'sine', 0.045), 65);
    setTimeout(() => this.playTone(480, 0.06, 'triangle', 0.04), 140);
  }

  public playBackpackClose() {
    this.playTone(410, 0.06, 'triangle', 0.045);
    setTimeout(() => this.playTone(250, 0.09, 'triangle', 0.05), 75);
  }

  public playBackpackHover() {
    this.playTone(580, 0.035, 'sine', 0.018);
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

    this.stopAndDisconnect(this.rainLightSource);
    this.rainLightSource = null;
    this.stopAndDisconnect(this.rainLightFilter);
    this.rainLightFilter = null;
    this.stopAndDisconnect(this.rainLightGain);
    this.rainLightGain = null;

    this.stopAndDisconnect(this.rainHeavySource);
    this.rainHeavySource = null;
    this.stopAndDisconnect(this.rainHeavyFilter);
    this.rainHeavyFilter = null;
    this.stopAndDisconnect(this.rainHeavyGain);
    this.rainHeavyGain = null;

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
