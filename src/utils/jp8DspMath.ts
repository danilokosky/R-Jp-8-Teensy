/**
 * Pure DSP & Schematic Engineering Math for Roland Jupiter-8 -> Teensy 4.1 Port
 */

export type WaveformType = 'triangle' | 'sawtooth' | 'pulse' | 'square';
export type FilterSlope = 12 | 24;
export type KeyAssignMode = 'POLY1' | 'POLY2' | 'UNISON' | 'SOLO';
export type OversamplingFactor = 1 | 2 | 4;

export interface JP8Patch {
  id: string;
  name: string;
  category: string;
  description: string;
  // VCO-1
  vco1Range: 16 | 8 | 4 | 2;
  vco1Wave: WaveformType;
  vco1CrossMod: number; // 0 to 10 (FM depth from VCO-2 to VCO-1, up to 3 octaves at 5)
  vco1ModEnv: number;   // 0 to 10
  vco1ModLfo: number;   // 0 to 10
  vco1Pw: number;       // 0.05 to 0.95
  vco1PwmDepth: number; // 0 to 10
  vco1PwmSource: 'MAN' | 'LFO' | 'ENV1';

  // VCO-2
  vco2Range: 16 | 8 | 4 | 2;
  vco2LowFreq: boolean;
  vco2Fine: number;     // -50 to +50 cents
  vco2Wave: WaveformType | 'noise';
  vco2Sync: boolean;    // Hard sync VCO-2 to VCO-1
  vco2Pw: number;       // 0.05 to 0.95

  // Source Mix & HPF
  sourceMix: number;    // 0 (100% VCO-1) to 10 (100% VCO-2)
  hpfCutoffHz: number;  // 20 to 2000 Hz (1-pole 6dB/oct TR19A/IC26A)

  // VCF (IR3109 Quad OTA)
  vcfCutoffHz: number;  // 20 to 18000 Hz
  vcfResonance: number; // 0 to 10 (BA662 feedback loop)
  vcfSlope: FilterSlope;// 12dB (2-pole) or 24dB (4-pole)
  vcfEnvMod: number;    // 0 to 10
  vcfEnvSource: 'ENV1' | 'ENV2';
  vcfEnvPolarity: 1 | -1;
  vcfLfoMod: number;    // 0 to 10
  vcfKeyFollow: number; // 0 to 1.2 (0% to 120%)

  // VCA (BA662A + ENV-2)
  vcaLevel: number;     // 0 to 10
  vcaLfoMod: number;    // 0 to 3

  // ENV-1 (IR3R01 IC38A)
  env1AttackMs: number; // 1 to 5000 ms
  env1DecayMs: number;  // 1 to 10000 ms
  env1Sustain: number;  // 0 to 1.0
  env1ReleaseMs: number;// 1 to 10000 ms
  env1KeyFollow: boolean;

  // ENV-2 (IR3R01 IC36A)
  env2AttackMs: number; // 1 to 5000 ms
  env2DecayMs: number;  // 1 to 10000 ms
  env2Sustain: number;  // 0 to 1.0
  env2ReleaseMs: number;// 1 to 10000 ms
  env2KeyFollow: boolean;

  // LFO & Global
  lfoRateHz: number;    // 0.05 to 40 Hz
  lfoDelayMs: number;   // 0 to 4000 ms
  lfoWave: 'sine' | 'triangle' | 'sawtooth' | 'square' | 'random';
  portamentoMs: number; // 0 to 2000 ms
  keyAssignMode: KeyAssignMode;
  unisonDetuneCents: number; // 0 to 35 cents (Compu-Tune drift simulation)
}

export interface TeensyDspBudget {
  totalCyclesPerSample: number;
  cpuLoadPercentAt44k1: number;
  sramBytesUsed: number;
  sramPercentOfDTCM: number;
  vcoCycles: number;
  vcfCycles: number;
  envLfoCycles: number;
  overheadCycles: number;
  canRunAt600MHz: boolean;
}

export interface CompuTuneVoiceResult {
  voiceLabel: string;
  vcoIndex: 1 | 2;
  moduleBoard: 'MOD AB' | 'MOD CD' | 'MOD EF' | 'MOD GH';
  rawErrorCentsAt3V: number;
  rawErrorCentsAt8V: number;
  scaleFactorW: number;
  referenceVoltageT: number;
  dac14BitCodeAtC2: number;
  calibratedResidualCents: number;
}

/**
 * Calculates PolyBLEP (Polynomial Bandlimited Step) correction for anti-aliased
 * sawtooth and pulse oscillators on Teensy 4.1.
 * @param t Normalized phase [0, 1)
 * @param dt Normalized phase increment (freq / sampleRate)
 */
export function polyBlep(t: number, dt: number): number {
  if (dt <= 0) return 0;
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1.0;
  } else if (t > 1.0 - dt) {
    const x = (t - 1.0) / dt;
    return x * x + x + x + 1.0;
  }
  return 0.0;
}

/**
 * Calculates frequency in Hz for a MIDI note with range multiplier, fine tune cents,
 * and cross-modulation (X-MOD) offset.
 * Per page 33 (Para 10: VCO CROSS MOD DEPTH), when CROSS MOD is at 5 (50%) and range at 2',
 * VCO-1 frequency shifts by 3 octaves.
 */
export function calculateVcoFrequency(
  midiNote: number,
  rangeFeet: 16 | 8 | 4 | 2,
  fineCents: number,
  xModAmount0To10: number = 0,
  modulatorInstantValueMinus1To1: number = 0
): number {
  const rangeOctaveOffset =
    rangeFeet === 16 ? -1 : rangeFeet === 8 ? 0 : rangeFeet === 4 ? 1 : 2;
  const effectiveNote = midiNote + rangeOctaveOffset * 12 + fineCents / 100;
  const baseFreq = 440 * Math.pow(2, (effectiveNote - 69) / 12);

  // At xMod = 5, shift is 3 octaves; full scale (10) reaches up to 6 octaves peak exponential FM
  const xModOctaves = (xModAmount0To10 / 5.0) * 3.0 * modulatorInstantValueMinus1To1;
  return Math.max(10, Math.min(22000, baseFreq * Math.pow(2, xModOctaves)));
}

/**
 * Simulates the Roland Jupiter-8 Compu-Tune algorithm documented on Page 50 of the Service Notes.
 * Equations (1) & (2):
 * VKn_x = VKn_0 + W(WIDTH) * Kn_x
 * VKn_x = T(TUNE) - W * (84 - Kn_x)
 * Where W = (8V - 3V) / (9570 - 3620 cents) = 0.084V per semitone (ideal 1/12V = 0.08333V)
 * And fine tune bias = 0.084 * (30 / 100) = 0.0252V
 */
export function calculateCompuTuneCalibration(
  errorCentsAt3V: number, // e.g., +20 cents at Kn24 (3V)
  errorCentsAt8V: number, // e.g., -30 cents at Kn84 (8V)
  keyNumber: number = 24
): {
  measuredSpanCents: number;
  scaleFactorW: number;
  biasVoltage: number;
  kcvVoltage: number;
  dac12BitStepMv: number;
  dac14BitStepMv: number;
  dac14BitCode: number;
} {
  // Ideal span between 3V (Kn24 = 3600 cents) and 8V (Kn84 = 9600 cents) is 6000 cents (5 octaves)
  const measuredLowCents = 3600 + errorCentsAt3V;
  const measuredHighCents = 9600 + errorCentsAt8V;
  const measuredSpanCents = measuredHighCents - measuredLowCents;

  // W in Volts per 100 cents (1 semitone)
  const scaleFactorW = Number(((5.0 / measuredSpanCents) * 100).toFixed(5));
  const biasVoltage = Number((scaleFactorW * (-errorCentsAt8V / 100)).toFixed(4));
  const referenceT = 8.0 + biasVoltage;

  // Equation (2): VKn_x = T - W * (84 - Kn_x)
  const kcvVoltage = Number((referenceT - scaleFactorW * (84 - keyNumber)).toFixed(4));

  // Page 50: 14-bit DAC ITS80141 output range 0-10V -> 10V / 2^14 = 0.61035 mV (~0.7 cents)
  const dac12BitStepMv = Number(((10000 / 4096)).toFixed(3));
  const dac14BitStepMv = Number(((10000 / 16384)).toFixed(3));
  const dac14BitCode = Math.max(0, Math.min(16383, Math.round((kcvVoltage / 10.0) * 16384)));

  return {
    measuredSpanCents,
    scaleFactorW,
    biasVoltage,
    kcvVoltage,
    dac12BitStepMv,
    dac14BitStepMv,
    dac14BitCode,
  };
}

/**
 * Computes the frequency response magnitude (in dB) of the Roland IR3109 cascaded OTA filter
 * (switchable 2-pole -12dB/oct or 4-pole -24dB/oct) plus the 1-pole -6dB/oct High Pass Filter.
 */
export function computeIr3109MagnitudeDb(
  freqHz: number,
  hpfCutoffHz: number,
  vcfCutoffHz: number,
  vcfResonance0To10: number,
  slope: FilterSlope
): number {
  const safeFreq = Math.max(10, freqHz);
  const safeHpf = Math.max(10, hpfCutoffHz);
  const safeVcf = Math.max(20, vcfCutoffHz);

  // 1-pole HPF (TR19A + IC26A TL082): |H_hpf(f)| = (f/fc) / sqrt(1 + (f/fc)^2)
  const hpfRatio = safeFreq / safeHpf;
  const hpfMag = hpfRatio / Math.sqrt(1 + hpfRatio * hpfRatio);

  // IR3109 2-pole or 4-pole cascade with BA662 resonance feedback k in [0, 3.95]
  const vcfRatio = safeFreq / safeVcf;
  const poles = slope === 24 ? 4 : 2;
  const baseAtten = Math.pow(1 + vcfRatio * vcfRatio, poles / 2);

  // Resonance peak modeling around cutoff (f / fc == 1)
  const k = (vcfResonance0To10 / 10) * 3.85;
  const gaussianWidth = slope === 24 ? 0.18 : 0.28;
  const logDist = Math.log2(vcfRatio);
  const resBell = 1 + k * Math.exp(-(logDist * logDist) / (2 * gaussianWidth * gaussianWidth));

  const totalMag = Math.max(1e-5, (hpfMag * resBell) / baseAtten);
  return Number((20 * Math.log10(totalMag)).toFixed(2));
}

/**
 * Estimates exact ARM Cortex-M7 @ 600MHz cycle budget and DTCM SRAM usage on Teensy 4.1
 * for the complete Jupiter-8 audio engine.
 */
export function calculateTeensy41DspBudget(
  activeVoices: number,
  oversampling: OversamplingFactor,
  enableZdfNewtonRaphson: boolean,
  enableChorusBbd: boolean
): TeensyDspBudget {
  const clampedVoices = Math.max(1, Math.min(16, activeVoices));
  const sampleRate = 44100;
  const cpuClockHz = 600_000_000;
  const availableCyclesPerSample = cpuClockHz / sampleRate; // ~13,605.4 cycles/sample

  // Per-voice cycle cost on Cortex-M7 FPU (dual-issue superscalar float32)
  // 2x VCO with PolyBLEP + Hard Sync + X-MOD + PWM
  const vcoPerVoice = 95 * oversampling;
  // IR3109 4-pole OTA ladder with tanh() OTA saturation + HPF
  const vcfBase = enableZdfNewtonRaphson ? 165 : 85;
  const vcfPerVoice = vcfBase * oversampling;
  // 2x IR3R01 Envelopes (with 555 Key-Follow timer scaling) + LFO + VCA BA662 curve
  const envLfoPerVoice = 42;

  const vcoCycles = clampedVoices * vcoPerVoice;
  const vcfCycles = clampedVoices * vcfPerVoice;
  const envLfoCycles = clampedVoices * envLfoPerVoice;
  const overheadCycles = 65 + (enableChorusBbd ? 140 : 0);

  const totalCyclesPerSample = vcoCycles + vcfCycles + envLfoCycles + overheadCycles;
  const cpuLoadPercentAt44k1 = Number(
    ((totalCyclesPerSample / availableCyclesPerSample) * 100).toFixed(2)
  );

  // Teensy 4.1 DTCM / tightly coupled RAM1 is 512 KB (524,288 bytes)
  const audioBlockBuffers = 32 * 256; // 32 AudioStream blocks
  const voiceStateStructBytes = clampedVoices * 384;
  const polyBlepLutAndTanhLutBytes = 16384; // 4096 float32 tanh table for OTA nonlinearity
  const chorusDelayLineBytes = enableChorusBbd ? 32768 : 0;
  const sramBytesUsed =
    audioBlockBuffers + voiceStateStructBytes + polyBlepLutAndTanhLutBytes + chorusDelayLineBytes;
  const sramPercentOfDTCM = Number(((sramBytesUsed / 524288) * 100).toFixed(2));

  return {
    totalCyclesPerSample,
    cpuLoadPercentAt44k1,
    sramBytesUsed,
    sramPercentOfDTCM,
    vcoCycles,
    vcfCycles,
    envLfoCycles,
    overheadCycles,
    canRunAt600MHz: cpuLoadPercentAt44k1 < 85,
  };
}

/**
 * Generates an instantaneous 1-cycle waveform buffer (256 samples) for visual oscilloscope
 * preview and harmonic verification of a given JP8Patch.
 */
export function synthesizeSingleCyclePreview(patch: JP8Patch, numSamples: number = 256): number[] {
  const out: number[] = new Array(numSamples);
  const ratio2To1 =
    (patch.vco2Range === 16 ? 0.5 : patch.vco2Range === 8 ? 1 : patch.vco2Range === 4 ? 2 : 4) /
    (patch.vco1Range === 16 ? 0.5 : patch.vco1Range === 8 ? 1 : patch.vco1Range === 4 ? 2 : 4);
  const detuneMult = Math.pow(2, patch.vco2Fine / 1200);
  const vco2FreqMult = ratio2To1 * detuneMult;

  const mix2 = patch.sourceMix / 10;
  const mix1 = 1 - mix2;

  let lpState1 = 0;
  let lpState2 = 0;
  const normCutoff = Math.min(0.95, Math.max(0.05, patch.vcfCutoffHz / 12000));
  const resBoost = (patch.vcfResonance / 10) * 1.35;

  for (let i = 0; i < numSamples; i++) {
    const phase1 = i / numSamples;
    // Hard sync resets phase2 every time phase1 wraps (at i === 0)
    let phase2 = ((i / numSamples) * vco2FreqMult) % 1.0;
    if (phase2 < 0) phase2 += 1.0;

    // VCO-2 sample (also acts as X-MOD modulator for VCO-1)
    let s2 = 0;
    if (patch.vco2Wave === 'sawtooth') {
      s2 = 2 * phase2 - 1;
    } else if (patch.vco2Wave === 'triangle') {
      s2 = 1 - 4 * Math.abs(Math.round(phase2 - 0.25) - (phase2 - 0.25));
    } else if (patch.vco2Wave === 'pulse' || patch.vco2Wave === 'square') {
      const pw2 = patch.vco2Wave === 'square' ? 0.5 : patch.vco2Pw;
      s2 = phase2 < pw2 ? 1 : -1;
    } else {
      // Pseudo-deterministic pink noise for preview
      s2 = Math.sin(i * 12.9898) * 0.7;
    }

    // Apply X-MOD phase perturbation to VCO-1
    const xModPhaseOffset = (patch.vco1CrossMod / 10) * 0.45 * s2;
    let modPhase1 = (phase1 + xModPhaseOffset) % 1.0;
    if (modPhase1 < 0) modPhase1 += 1.0;

    let s1 = 0;
    if (patch.vco1Wave === 'sawtooth') {
      s1 = 2 * modPhase1 - 1;
    } else if (patch.vco1Wave === 'triangle') {
      s1 = 1 - 4 * Math.abs(Math.round(modPhase1 - 0.25) - (modPhase1 - 0.25));
    } else {
      const pw1 = patch.vco1Wave === 'square' ? 0.5 : patch.vco1Pw;
      s1 = modPhase1 < pw1 ? 1 : -1;
    }

    const mixed = s1 * mix1 + s2 * mix2;
    // Simple 2-stage OTA saturation filter approximation for time-domain preview
    const feedback = resBoost * Math.tanh(lpState2);
    const inputDrive = Math.tanh(mixed - feedback);
    lpState1 += normCutoff * (inputDrive - lpState1);
    lpState2 += normCutoff * (lpState1 - lpState2);

    out[i] = Number(Math.max(-1, Math.min(1, lpState2 * 1.25)).toFixed(4));
  }

  return out;
}

export type AudioCalibrationMode = 'balanced' | 'pure';

export interface GainStageComparison {
  id: string;
  stageLabel: string;
  serviceNotesRef: string;
  originalGainDb: number;
  currentDspGainDb: number;
  deltaDb: number;
  explanation: string;
}

export interface GainStagingAuditReport {
  mode: AudioCalibrationMode;
  stages: GainStageComparison[];
  singleVoiceOriginalRmsDb: number;
  singleVoiceCurrentRmsDb: number;
  chord8OriginalRmsDb: number;
  chord8CurrentRmsDb: number;
  ir3109KRes: number;
  ir3109BassLossOriginalDb: number;
  ir3109BassNetCurrentDb: number;
  selfOscillationActive: boolean;
  diagnosisHeadline: string;
}

function toDb(linear: number): number {
  return Number((20 * Math.log10(Math.max(1e-4, linear))).toFixed(1));
}

/**
 * Pure stage-by-stage mathematical comparison between the original Roland Jupiter-8
 * Service Notes (OPH-123 / OPH-124 / OPH-125, ±15V analog rails) and the digital DSP chain.
 */
export function computeGainStagingComparison(
  patch: JP8Patch,
  mode: AudioCalibrationMode,
  activeVoices: number = 1
): GainStagingAuditReport {
  const mix2 = Math.max(0, Math.min(1, patch.sourceMix / 10));
  const mix1 = 1 - mix2;
  // Uncorrelated dual-oscillator RMS sum power factor
  const dualOscSumFactor = Math.sqrt(mix1 * mix1 + mix2 * mix2);

  // Stage 1: VCO Source Mix (BA662 IC28A - Service Notes p.27: 10V p-p AC-coupled)
  const origMixLinear = 1.0 * dualOscSumFactor;
  const dspMixMult = 1.42; // Teensy JP8DspCore.h: +3.0 dB clean uncorrelated phase-sum compensation
  const dspMixLinear = dspMixMult * dualOscSumFactor;

  // Stage 2: IR3109 VCF + BA662 Resonance (Point 1) + Post-VCF clean bass recovery
  const normRes = Math.max(0, Math.min(1, patch.vcfResonance / 10));
  const hfDamp = mode === 'pure' ? 1.0 : 1.0 / (1.0 + patch.vcfCutoffHz * 0.000018);
  const ir3109KRes = Number((normRes * (2.95 + 1.17 * normRes) * hfDamp).toFixed(2));
  const origFilterPassbandGain = 1.0 / (1.0 + ir3109KRes);
  const dspBassComp = mode === 'pure' ? 1.0 : 1.0 + 0.62 * ir3109KRes;
  const dspFilterPassbandGain = dspBassComp / (1.0 + ir3109KRes);

  // Cutoff roll-off estimate for sawtooth harmonics
  const cutoffFactor = Math.min(1.0, Math.max(0.42, Math.log2(Math.max(60, patch.vcfCutoffHz) / 40) / 8.5));

  // Stage 3: VCA BA662A + Velocity (Point 6 - Service Notes p.28: 3V p-p at TP-6)
  // Original JP-8 has no keyboard velocity sensitivity (always 1.0 trigger).
  const vcaSliderNorm = Math.max(0.05, Math.min(1, patch.vcaLevel / 10));
  const velFactor = mode === 'pure' ? 1.0 : 0.98; // Teensy: 0.84 + 0.16*sqrt(vel)
  const envSustainFactor = Math.max(0.25, patch.env2Sustain);
  const origVcaLinear = vcaSliderNorm * envSustainFactor;
  const dspVoiceFixedGain = mode === 'pure' ? 1.0 : 1.30; // Teensy kVoiceChannelFixedGain = 1.30f
  const dspVcaLinear = vcaSliderNorm * envSustainFactor * velFactor * dspVoiceFixedGain;

  // Stage 4: OPH-125/126 Summing Bus (Point 5: 1 Voice vs 8 Voices)
  const voicesClamped = Math.max(1, Math.min(8, activeVoices));
  const voiceSumSqrt = Math.sqrt(voicesClamped);

  const sawRms = 0.57735; // 1/sqrt(3)
  const singleOriginalRms = sawRms * origMixLinear * origFilterPassbandGain * cutoffFactor * origVcaLinear;
  const singleCurrentRms = sawRms * dspMixLinear * dspFilterPassbandGain * cutoffFactor * dspVcaLinear;

  const chord8OriginalRms = singleOriginalRms * Math.sqrt(8);
  const chord8RawDspRms = singleCurrentRms * Math.sqrt(8);
  // Estágio Console RMS Headroom (limiar 0.58) + teto C-infinito -0.50 dBFS (0.944f)
  const rmsThresh = 0.58;
  const chord8RmsGain =
    chord8RawDspRms > rmsThresh
      ? rmsThresh / (rmsThresh + 0.85 * (chord8RawDspRms - rmsThresh))
      : 1.0;
  const chord8CurrentRms = Math.min(0.68, chord8RawDspRms * chord8RmsGain);

  const rawVoiceSumRms = singleCurrentRms * voiceSumSqrt;
  const busRmsGain =
    rawVoiceSumRms > rmsThresh
      ? rmsThresh / (rmsThresh + 0.85 * (rawVoiceSumRms - rmsThresh))
      : 1.0;
  const currentVoiceSumRms = Math.min(0.68, rawVoiceSumRms * busRmsGain);
  const origVoiceSumRms = singleOriginalRms * voiceSumSqrt;

  // Stage 5: Final Output Ceiling (±15V analog rails vs Console RMS + C-infinity -0.50 dBFS DAC)
  const origHeadroomDb = 0.0; // ±15V rails have ~+18 dB above nominal before op-amp clip
  const limGainReductionDb = busRmsGain < 1.0 ? toDb(busRmsGain) : 0.0;

  const stages: GainStageComparison[] = [
    {
      id: 'vco-mix',
      stageLabel: '1. VCO-1 + VCO-2 Mix',
      serviceNotesRef: 'BA662 IC28A (10V p-p TP-4)',
      originalGainDb: toDb(origMixLinear),
      currentDspGainDb: toDb(dspMixLinear),
      deltaDb: Number((toDb(dspMixLinear) - toDb(origMixLinear)).toFixed(1)),
      explanation:
        'Teensy DSP aplica +3.0 dB (1.42x) p/ compensar soma fora de fase + pulso AC-acoplado (zero DC em PWM).',
    },
    {
      id: 'ir3109-vcf',
      stageLabel: '2. VCF IR3109 + Res (Ponto 1)',
      serviceNotesRef: 'IC27A + BA662 IC25A',
      originalGainDb: toDb(origFilterPassbandGain),
      currentDspGainDb: toDb(dspFilterPassbandGain),
      deltaDb: Number((toDb(dspFilterPassbandGain) - toDb(origFilterPassbandGain)).toFixed(1)),
      explanation:
        mode === 'pure'
          ? `IR3109 cru (k=${ir3109KRes}): queda natural 1/(1+k) e auto-oscilação real em RES 9-10.`
          : `k=${ir3109KRes} com entrada OTA limpa + reposição linear pós-VCF (${dspBassComp.toFixed(2)}x) e bypass real em HPF=0.`,
    },
    {
      id: 'vca-vel',
      stageLabel: '3. VCA BA662A & Vel (Ponto 6)',
      serviceNotesRef: 'IC30 (TP-6 3V p-p, s/ Vel.)',
      originalGainDb: toDb(origVcaLinear),
      currentDspGainDb: toDb(dspVcaLinear),
      deltaDb: Number((toDb(dspVcaLinear) - toDb(origVcaLinear)).toFixed(1)),
      explanation:
        mode === 'pure'
          ? 'Trigger 100% fixo (0 dB perda de velocity) + barramento mono OPH-126 como no teclado original.'
          : 'Ganho Teensy 1.30x (+2.28 dB), piso de velocity 84% (0.84 + 0.16*sqrt) e LFO VCA exponencial.',
    },
    {
      id: 'bus-headroom',
      stageLabel: `4. Bus OPH-126 (${voicesClamped}V vs 8V) (Ponto 5)`,
      serviceNotesRef: 'IC1/IC4 4558 (±15V Rails)',
      originalGainDb: toDb(origVoiceSumRms),
      currentDspGainDb: toDb(currentVoiceSumRms),
      deltaDb: Number((toDb(currentVoiceSumRms) - toDb(origVoiceSumRms)).toFixed(1)),
      explanation:
        'Em ±15V analógico 1 voz não encolhe p/ caber 8 vozes; no DAC PCM5102A da Teensy o teto é 0 dBFS.',
    },
    {
      id: 'master-ceiling',
      stageLabel: '5. Saída Master / Console RMS',
      serviceNotesRef: 'OPH-125 ±15V vs -0.50 dBFS DAC',
      originalGainDb: origHeadroomDb,
      currentDspGainDb: limGainReductionDb,
      deltaDb: limGainReductionDb,
      explanation:
        limGainReductionDb === 0
          ? '100% livre de bombeamento (0.0 dB de redução RMS); teto C-infinito -0.50 dBFS sem degrau.'
          : `Console RMS Headroom contendo excesso de ${Math.abs(limGainReductionDb).toFixed(1)} dB sem pumping de transientes.`,
    },
  ];

  const singleVoiceOriginalRmsDb = toDb(singleOriginalRms);
  const singleVoiceCurrentRmsDb = toDb(singleCurrentRms);

  return {
    mode,
    stages,
    singleVoiceOriginalRmsDb,
    singleVoiceCurrentRmsDb,
    chord8OriginalRmsDb: toDb(chord8OriginalRms),
    chord8CurrentRmsDb: toDb(chord8CurrentRms),
    ir3109KRes,
    ir3109BassLossOriginalDb: toDb(origFilterPassbandGain),
    ir3109BassNetCurrentDb: toDb(dspFilterPassbandGain),
    selfOscillationActive: ir3109KRes >= 3.9,
    diagnosisHeadline:
      mode === 'pure'
        ? 'Firmware Teensy — Modo Service Notes Puro: VCA 100% fixo, IR3109 sem compensação pós-VCF e soma mono OPH-126.'
        : 'Firmware Teensy — Modo Balanceado 8V: VCOs 1.42x, VCA 1.30x, HPF=0 bypass, Console RMS + teto C-infinito -0.50 dBFS.',
  };
}

/**
 * Generates side-by-side 1-cycle (256 samples) output curves comparing:
 * - originalRef: Roland Service Notes OPH-124/126 analog signal path (10V p-p VCOs, raw 4-pole IR3109, ±15V rail headroom)
 * - currentDsp: Teensy 4.1 C++ Firmware DSP path (JP8DspCore.h) with clean sub-bass path & -0.50 dBFS C-infinity ceiling
 */
export function synthesizeOriginalVsCompensatedComparison(
  patch: JP8Patch,
  mode: AudioCalibrationMode,
  numSamples: number = 256
): { originalRef: number[]; currentDsp: number[] } {
  const originalRef: number[] = new Array(numSamples);
  const currentDsp: number[] = new Array(numSamples);

  const ratio2To1 =
    (patch.vco2Range === 16 ? 0.5 : patch.vco2Range === 8 ? 1 : patch.vco2Range === 4 ? 2 : 4) /
    (patch.vco1Range === 16 ? 0.5 : patch.vco1Range === 8 ? 1 : patch.vco1Range === 4 ? 2 : 4);
  const detuneMult = Math.pow(2, patch.vco2Fine / 1200);
  const vco2FreqMult = ratio2To1 * detuneMult;

  const mix2 = patch.sourceMix / 10;
  const mix1 = 1 - mix2;

  const normCutoff = Math.min(0.88, Math.max(0.035, patch.vcfCutoffHz / 9000));
  const normRes = Math.max(0, Math.min(1, patch.vcfResonance / 10));
  const kOrig = normRes * (2.95 + 1.17 * normRes);
  const hfDamp = mode === 'pure' ? 1.0 : 1.0 / (1.0 + patch.vcfCutoffHz * 0.000018);
  const kCurr = kOrig * hfDamp;
  const bassCompCurr = mode === 'pure' ? 1.0 : 1.0 + 0.62 * kCurr;

  // 4-stage ladder states for Original vs Teensy C++ Firmware
  let o1 = 0, o2 = 0, o3 = 0, o4 = 0;
  let c1 = 0, c2 = 0, c3 = 0, c4 = 0;

  // Run 2 warm-up cycles so filter states reflect steady-state amplitude & resonance
  const totalSteps = numSamples * 3;
  const startRecord = numSamples * 2;
  const vcaAmp = Math.max(0.05, Math.min(1, patch.vcaLevel / 10)) * Math.max(0.2, patch.env2Sustain);

  for (let idx = 0; idx < totalSteps; idx++) {
    const i = idx % numSamples;
    const phase1 = i / numSamples;
    let phase2 = ((i / numSamples) * vco2FreqMult) % 1.0;
    if (phase2 < 0) phase2 += 1.0;

    let s2 = 0;
    if (patch.vco2Wave === 'sawtooth') {
      s2 = 2 * phase2 - 1;
    } else if (patch.vco2Wave === 'triangle') {
      s2 = 1 - 4 * Math.abs(Math.round(phase2 - 0.25) - (phase2 - 0.25));
    } else if (patch.vco2Wave === 'pulse' || patch.vco2Wave === 'square') {
      const pw2 = patch.vco2Wave === 'square' ? 0.5 : patch.vco2Pw;
      const rawSq = phase2 < pw2 ? 1 : -1;
      const dcComp = 2 * pw2 - 1;
      s2 = (rawSq - dcComp) / (1 + 0.35 * Math.abs(dcComp));
    } else {
      s2 = Math.sin(idx * 12.9898) * 0.7;
    }

    const xModPhaseOffset = (patch.vco1CrossMod / 10) * 0.45 * s2;
    let modPhase1 = (phase1 + xModPhaseOffset) % 1.0;
    if (modPhase1 < 0) modPhase1 += 1.0;

    let s1 = 0;
    if (patch.vco1Wave === 'sawtooth') {
      s1 = 2 * modPhase1 - 1;
    } else if (patch.vco1Wave === 'triangle') {
      s1 = 1 - 4 * Math.abs(Math.round(modPhase1 - 0.25) - (modPhase1 - 0.25));
    } else {
      const pw1 = patch.vco1Wave === 'square' ? 0.5 : patch.vco1Pw;
      const rawSq = modPhase1 < pw1 ? 1 : -1;
      const dcComp = 2 * pw1 - 1;
      s1 = (rawSq - dcComp) / (1 + 0.35 * Math.abs(dcComp));
    }

    const baseMix = s1 * mix1 + s2 * mix2;

    // Original Roland analog path: 10V p-p VCOs + raw 4-pole IR3109 (no bassComp) + ±15V soft op-amp rail
    const oU = Math.tanh(baseMix * 1.12 - kOrig * Math.tanh(o4));
    o1 += normCutoff * (oU - o1);
    o2 += normCutoff * (o1 - o2);
    o3 += normCutoff * (o2 - o3);
    o4 += normCutoff * (o3 - o4);
    const oVcf = patch.vcfSlope === 12 ? o2 : o4;
    const oOut = Math.tanh(oVcf * vcaAmp * 1.18);

    // Current Teensy 4.1 C++ Firmware path: 1.42x source mix + clean OTA + post-VCF bassComp + 1.30x + C-infinity -0.50 dBFS
    const mixMult = 1.42;
    const cU = Math.tanh(baseMix * mixMult - kCurr * Math.tanh(c4));
    c1 += normCutoff * (cU - c1);
    c2 += normCutoff * (c1 - c2);
    c3 += normCutoff * (c2 - c3);
    c4 += normCutoff * (c3 - c4);
    const cVcf = (patch.vcfSlope === 12 ? c2 : c4) * bassCompCurr;
    const voiceFixed = mode === 'pure' ? 1.0 : 1.30;
    const cRaw = cVcf * vcaAmp * voiceFixed;
    const uLim = cRaw / 0.944;
    const cOut = cRaw / Math.sqrt(Math.sqrt(1 + uLim * uLim * uLim * uLim));

    if (idx >= startRecord) {
      const outIdx = idx - startRecord;
      originalRef[outIdx] = Number(Math.max(-1.15, Math.min(1.15, oOut)).toFixed(4));
      currentDsp[outIdx] = Number(Math.max(-1, Math.min(1, cOut)).toFixed(4));
    }
  }

  return { originalRef, currentDsp };
}
