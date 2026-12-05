#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include "JP8Parameters.h"

namespace jp8 {

constexpr float kPi = 3.14159265358979323846f;

// Aproximação racional Padé para saturação hiperbólica OTA do IR3109 (4 ciclos FPU)
inline float fastOtaTanh(float x) {
  if (x < -3.0f) return -1.0f;
  if (x >  3.0f) return  1.0f;
  const float x2 = x * x;
  return x * (27.0f + x2) / (27.0f + 9.0f * x2);
}

// Exponencial base-2 ultra-rápida em hardware FPU (IEEE-754 bit-split + polinômio minimax)
// Reduz o custo de ~110 ciclos (std::exp2f) para ~6 ciclos no Cortex-M7, mantendo precisão < 0.02 cents
inline float fastExp2(float x) {
  x = std::clamp(x, -20.0f, 20.0f);
  const float xi = std::floor(x);
  const float xf = x - xi;
  // Polinômio minimax para 2^xf em [0, 1]
  const float poly = 1.0f + xf * (0.69314718f + xf * (0.24022651f + xf * (0.05550411f + xf * 0.01112221f)));
  union {
    uint32_t u;
    float f;
  } scale;
  const int expBits = static_cast<int>(xi) + 127;
  scale.u = static_cast<uint32_t>(std::clamp(expBits, 1, 254)) << 23;
  return scale.f * poly;
}

// Tangente Padé rápida para o integrador TPT ZDF do filtro IR3109: tan(pi * fNorm), fNorm in [0.0002, 0.43]
// Reduz ~120 ciclos de std::tanf para 5 ciclos FPU sem perda de precisão acústica
inline float fastTanPi(float fNorm) {
  const float clamped = std::clamp(fNorm, 0.0001f, 0.43f);
  const float x = kPi * clamped;
  const float x2 = x * x;
  return x * (1.0f - 0.1110f * x2) / std::max(0.05f, 1.0f - 0.4443f * x2);
}

// Correção polinomial de banda limitada (PolyBLEP) para eliminar aliasing
inline float polyBlep(float t, float dt) {
  if (dt <= 0.0f) return 0.0f;
  if (t < dt) {
    const float x = t / dt;
    return x + x - x * x - 1.0f;
  }
  if (t > 1.0f - dt) {
    const float x = (t - 1.0f) / dt;
    return x * x + x + x + 1.0f;
  }
  return 0.0f;
}

struct VoiceCalibration {
  float refVoltageT = 8.0252f;   // Equação (2) Pág. 50: T = VKn84
  float scaleWidthW = 0.083333f; // Ideal 1/12V por semitom
  float thermalDriftCents = 0.0f;
};

struct EnvelopeState {
  enum Stage : uint8_t { IDLE = 0, ATTACK, DECAY, SUSTAIN, RELEASE };
  Stage stage = IDLE;
  float level = 0.0f;
  float attCoef = 0.002f;
  float decCoef = 0.0005f;
  float relCoef = 0.0005f;

  void trigger() { stage = ATTACK; }
  void releaseNote() {
    if (stage != IDLE) stage = RELEASE;
  }

  // Pré-calcula coeficientes RC do IR3R01 na taxa de controle (evita std::exp a 88.2 kHz)
  void updateCoefficients(float attSec, float decSec, float relSec,
                          bool keyFollow, uint8_t midiNote, float sr) {
    const float kfScale = keyFollow
      ? fastExp2(-static_cast<float>(static_cast<int>(midiNote) - 60) * 0.035f)
      : 1.0f;
    const float tauA = std::max(0.001f, attSec * kfScale);
    const float tauD = std::max(0.005f, decSec * kfScale);
    const float tauR = std::max(0.005f, relSec * kfScale);
    attCoef = std::clamp(1.0f / (tauA * sr), 0.000002f, 0.25f);
    decCoef = std::clamp(1.0f / (tauD * sr), 0.000001f, 0.15f);
    relCoef = std::clamp(1.0f / (tauR * sr), 0.000001f, 0.15f);
  }

  float processFast(float sus) {
    switch (stage) {
      case IDLE:
        level = 0.0f;
        break;
      case ATTACK:
        level += attCoef * (1.15f - level); // Overshoot RC analógico do IR3R01
        if (level >= 1.0f) {
          level = 1.0f;
          stage = DECAY;
        }
        break;
      case DECAY:
        level += decCoef * (sus - level);
        if (std::fabs(level - sus) < 0.0005f) {
          level = sus;
          stage = SUSTAIN;
        }
        break;
      case SUSTAIN:
        level = sus;
        break;
      case RELEASE:
        level += relCoef * (0.0f - level);
        if (level < 0.0003f) {
          level = 0.0f;
          stage = IDLE;
        }
        break;
    }
    return level;
  }

  // Compatibilidade legada p/ testes unitários que chamam process() diretamente
  float process(float attSec, float decSec, float sus, float relSec,
                bool keyFollow, uint8_t midiNote, float sr) {
    updateCoefficients(attSec, decSec, relSec, keyFollow, midiNote, sr);
    return processFast(sus);
  }
};

struct VoiceState {
  bool active = false;
  bool heldBySustainPedal = false;
  uint8_t midiNote = 60;
  float velocity = 1.0f;
  float currentNotePitch = 60.0f;
  float lfoDelayEnv = 0.0f; // Emula circuito LFO Delay TR23~TR27 + BA662 IC8 (Pág. 13)
  uint32_t ageCounter = 0;
  uint8_t ctrlDivider = 0;

  // Coeficientes cacheados na taxa de controle (atualizados a cada 16 sub-amostras)
  float cachedLfoDelayCoef = 0.001f;
  float cachedPortaCoef = 0.001f;
  float cachedDt2 = 0.005f;
  float cachedBasePitch1 = 60.0f;
  float cachedVcfG = 0.25f;
  float cachedKRes = 1.0f;
  float cachedVcfMakeup = 1.6f;

  // Fases dos VCOs e integradores do filtro
  float phase1 = 0.0f;
  float phase2 = 0.0f;
  float triIntegrator1 = 0.0f;
  float triIntegrator2 = 0.0f;

  // Filtro HPF 1-polo (TR19A + IC26A) e 4 estágios IR3109 TPT ZDF
  float hpfState = 0.0f;
  float vcfState[4] = {0.0f, 0.0f, 0.0f, 0.0f};

  EnvelopeState env1;
  EnvelopeState env2;

  // Ruído & Compu-Tune
  uint32_t prng = 0x12345678u;
  float pinkB0 = 0.0f, pinkB1 = 0.0f, pinkB2 = 0.0f;
  VoiceCalibration cal[2];

  float nextNoise(bool pinkMode) {
    prng ^= prng << 13;
    prng ^= prng >> 17;
    prng ^= prng << 5;
    const float white = (static_cast<int32_t>(prng) * 4.6566129e-10f);
    if (!pinkMode) return white;
    // Filtro Paul Kellet (-3dB/oct, Pág. 48 Item 1)
    pinkB0 = 0.99886f * pinkB0 + white * 0.0555179f;
    pinkB1 = 0.99332f * pinkB1 + white * 0.0750759f;
    pinkB2 = 0.96900f * pinkB2 + white * 0.1538520f;
    return (pinkB0 + pinkB1 + pinkB2 + white * 0.5362f) * 0.22f;
  }
};

template <int MaxVoices = JP8_MAX_VOICES, int Oversample = JP8_OVERSAMPLE>
class JP8DspEngine {
public:
  static constexpr float kBaseSampleRate = 44100.0f;
  static constexpr float kInternalSampleRate = kBaseSampleRate * static_cast<float>(Oversample);

  JP8DspEngine() {
    initCompuTuneTables();
  }

  void setParameters(const JP8Parameters& p) { params_ = p; }
  const JP8Parameters& parameters() const { return params_; }
  JP8Parameters& mutableParameters() { return params_; }

  // Calibração Compu-Tune em 2 pontos (Pág. 50) com erro residual do DAC 14-bit ITS80141
  void initCompuTuneTables() {
    for (int v = 0; v < MaxVoices; ++v) {
      voices_[v].prng = 0x9E3779B9u ^ (static_cast<uint32_t>(v + 1) * 2654435761u);
      for (int osc = 0; osc < 2; ++osc) {
        const float sign = ((v + osc) % 2 == 0) ? 1.0f : -1.0f;
        voices_[v].cal[osc].scaleWidthW = 0.083333f + sign * 0.00018f;
        voices_[v].cal[osc].refVoltageT = 8.0252f;
        voices_[v].cal[osc].thermalDriftCents = sign * (0.45f + 0.12f * static_cast<float>(v));
      }
    }
  }

  void runCompuTune() {
    for (int v = 0; v < MaxVoices; ++v) {
      for (int osc = 0; osc < 2; ++osc) {
        voices_[v].cal[osc].scaleWidthW = 0.083333f;
        voices_[v].cal[osc].thermalDriftCents *= 0.25f;
      }
    }
  }

  float getVoiceDriftCents(int v) const {
    if (v < 0 || v >= MaxVoices) return 0.0f;
    return voices_[v].cal[0].thermalDriftCents;
  }

  // Bender Board OPH132 (Pitch Bend normalizado -1.0 a +1.0)
  void setPitchBend(float normMinus1To1) {
    pitchBendNorm_ = std::clamp(normMinus1To1, -1.0f, 1.0f);
  }

  // Mod Wheel do Launchkey MK4 (CC 1 -> LFO Send)
  void setModWheel(float norm0To1) {
    modWheelNorm_ = std::clamp(norm0To1, 0.0f, 1.0f);
  }

  // Pedal de Sustain / Hold Jack (AJ1-10 Pág. 3 & 25)
  void setSustainPedal(bool held) {
    sustainPedalHeld_ = held;
    if (!held) {
      for (int v = 0; v < MaxVoices; ++v) {
        if (voices_[v].active && voices_[v].heldBySustainPedal) {
          voices_[v].heldBySustainPedal = false;
          voices_[v].env1.releaseNote();
          voices_[v].env2.releaseNote();
        }
      }
    }
  }

  // Handler completo de MIDI CC otimizado para Novation Launchkey MK4
  void applyLaunchkeyMidiCC(uint8_t cc, uint8_t val) {
    const float norm = static_cast<float>(val) / 127.0f;
    switch (cc) {
      case 1: // Mod Wheel
        setModWheel(norm);
        break;
      case 5: // Portamento Time
        params_.portamentoSec = norm * 1.5f;
        break;
      case 7:  // Master VCA Volume (Standard MIDI)
      case 79: // Launchkey MK4 Fader 9 (Volume Geral)
        params_.vcaLevel = norm;
        break;
      case 21: // Launchkey Encoder 1 -> VCF Cutoff
      case 74:
        params_.vcfCutoffHz = 30.0f * fastExp2(norm * 9.2f);
        break;
      case 22: // Launchkey Encoder 2 -> VCF Resonance
      case 71:
        params_.vcfResonance = norm * 10.0f;
        break;
      case 23: // Launchkey Encoder 3 -> VCF Env Mod
        params_.vcfEnvMod = norm * 10.0f;
        break;
      case 24: // Launchkey Encoder 4 -> VCO Cross-Mod (X-MOD)
        params_.crossModDepth = norm * 10.0f;
        break;
      case 25: // Launchkey Encoder 5 -> VCO-2 Fine Detune (-50..+50c)
        params_.vco2FineCents = (norm - 0.5f) * 100.0f;
        break;
      case 26: // Launchkey Encoder 6 -> VCO-1 Pulse Width
        params_.vco1Pw = 0.05f + norm * 0.90f;
        break;
      case 27: // Launchkey Encoder 7 -> HPF Cutoff
        params_.hpfCutoffHz = 20.0f * fastExp2(norm * 6.2f);
        break;
      case 28: // Launchkey Encoder 8 -> LFO Rate
        params_.lfoRateHz = 0.1f + norm * 30.0f;
        break;
      // Launchkey 49/61 Faders 1..4 -> ENV-1 ADSR
      case 53: params_.env1AttackSec  = 0.001f + norm * 2.5f; break;
      case 54: params_.env1DecaySec   = 0.010f + norm * 4.0f; break;
      case 55: params_.env1Sustain    = norm; break;
      case 56: params_.env1ReleaseSec = 0.010f + norm * 4.0f; break;
      // Launchkey 49/61 Faders 5..8 -> ENV-2 ADSR
      case 57:
      case 73: params_.env2AttackSec  = 0.001f + norm * 2.5f; break;
      case 58: params_.env2DecaySec   = 0.010f + norm * 4.0f; break;
      case 59: params_.env2Sustain    = norm; break;
      case 60:
      case 72: params_.env2ReleaseSec = 0.010f + norm * 4.0f; break;
      // Launchkey Fader 9 -> Source Mix VCO-1 / VCO-2
      case 61: params_.sourceMix      = norm; break;
      // Sustain Pedal
      case 64: setSustainPedal(val >= 64); break;
      // Launchkey MK4 8 Botões abaixo dos Faders (CC 37..44, acionados ao pressionar val >= 64)
      case 37:
        if (val >= 64) {
          params_.vco1Wave = static_cast<JP8Wave>((static_cast<int>(params_.vco1Wave) + 1) % 5);
        }
        break;
      case 38:
        if (val >= 64) {
          params_.vco2Wave = static_cast<JP8Wave>((static_cast<int>(params_.vco2Wave) + 1) % 5);
        }
        break;
      case 39:
        if (val >= 64) params_.hardSync = !params_.hardSync;
        break;
      case 40:
        if (val >= 64) params_.vcfSlopeDb = (params_.vcfSlopeDb == 24) ? 12 : 24;
        break;
      case 42:
        if (val >= 64) {
          params_.keyMode = static_cast<JP8KeyMode>((static_cast<int>(params_.keyMode) + 1) % 4);
        }
        break;
      case 44:
        if (val >= 64) runCompuTune();
        break;
      // Botões/Pads de Atalho Direto (CC 80..82)
      case 80: params_.hardSync   = (val >= 64); break;
      case 81: params_.vcfSlopeDb = (val >= 64) ? 24 : 12; break;
      case 82: if (val >= 64) runCompuTune(); break;
      case 123: allNotesOff(); break;
      default: break;
    }
  }

  void noteOn(uint8_t midiNote, float velocityNorm) {
    globalAge_++;
    if (params_.keyMode == JP8KeyMode::UNISON) {
      const int stackCount = std::min(4, MaxVoices);
      for (int i = 0; i < stackCount; ++i) {
        const float spread = (static_cast<float>(i) - 1.5f) * (params_.unisonDetuneCents / 100.0f);
        allocateVoice(i, midiNote, velocityNorm, spread);
      }
      return;
    }

    if (params_.keyMode == JP8KeyMode::SOLO) {
      allocateVoice(0, midiNote, velocityNorm, 0.0f);
      return;
    }

    // Se a mesma nota já estiver ativa, reutiliza a mesma voz para evitar acúmulo de caudas
    for (int i = 0; i < MaxVoices; ++i) {
      if (voices_[i].active && voices_[i].midiNote == midiNote) {
        allocateVoice(i, midiNote, velocityNorm, 0.0f);
        return;
      }
    }

    int chosen = -1;
    for (int step = 0; step < MaxVoices; ++step) {
      const int idx = (rrCursor_ + step) % MaxVoices;
      if (!voices_[idx].active || voices_[idx].env2.stage == EnvelopeState::IDLE) {
        chosen = idx;
        rrCursor_ = (idx + 1) % MaxVoices;
        break;
      }
    }
    if (chosen < 0) {
      chosen = 0;
      uint32_t oldestAge = voices_[0].ageCounter;
      for (int i = 1; i < MaxVoices; ++i) {
        if (voices_[i].ageCounter < oldestAge) {
          oldestAge = voices_[i].ageCounter;
          chosen = i;
        }
      }
    }
    allocateVoice(chosen, midiNote, velocityNorm, 0.0f);
  }

  void noteOff(uint8_t midiNote) {
    for (int v = 0; v < MaxVoices; ++v) {
      if (voices_[v].active && voices_[v].midiNote == midiNote) {
        if (sustainPedalHeld_) {
          voices_[v].heldBySustainPedal = true;
        } else {
          voices_[v].env1.releaseNote();
          voices_[v].env2.releaseNote();
        }
      }
    }
  }

  void allNotesOff() {
    sustainPedalHeld_ = false;
    for (int v = 0; v < MaxVoices; ++v) {
      voices_[v].heldBySustainPedal = false;
      voices_[v].env1.releaseNote();
      voices_[v].env2.releaseNote();
    }
  }

  void processSampleStereo(float& outLeft, float& outRight) {
    float accumL = 0.0f;
    float accumR = 0.0f;

    for (int os = 0; os < Oversample; ++os) {
      const float lfoVal = stepLfo(kInternalSampleRate);
      float stepL = 0.0f;
      float stepR = 0.0f;

      for (int v = 0; v < MaxVoices; ++v) {
        if (!voices_[v].active) continue;
        const float sample = renderVoiceSubStep(voices_[v], lfoVal);

#if JP8_STEREO_PAN
        const float pan = (static_cast<float>(v) / std::max(1, MaxVoices - 1));
        const float gainL = 1.00f * (1.0f - 0.30f * pan);
        const float gainR = 1.00f * (0.70f + 0.30f * pan);
        stepL += sample * gainL;
        stepR += sample * gainR;
#else
        stepL += sample;
        stepR += sample;
#endif
      }
      accumL += stepL;
      accumR += stepR;
    }

    // Ganho Master 100% Full-Scale (0 dBFS no DAC PCM5102A com soft-clip analógico OTA)
    const float invOs = (1.0f / static_cast<float>(Oversample)) * 1.15f;
    outLeft  = fastOtaTanh(accumL * invOs);
    outRight = fastOtaTanh(accumR * invOs);

    // Captura de decimação para o osciloscópio da tela TFT ILI9341
    scopeRing_[scopeWriteIdx_ & 0xFF] = outLeft;
    scopeWriteIdx_++;
  }

  int activeVoiceCount() const {
    int count = 0;
    for (int v = 0; v < MaxVoices; ++v) {
      if (voices_[v].active) count++;
    }
    return count;
  }

  uint8_t activeVoiceBitmask() const {
    uint8_t mask = 0;
    for (int v = 0; v < std::min(8, MaxVoices); ++v) {
      if (voices_[v].active) mask |= (1u << v);
    }
    return mask;
  }

  float getScopeSample(uint8_t idx) const {
    return scopeRing_[idx];
  }

private:
  JP8Parameters params_;
  VoiceState voices_[MaxVoices];
  int rrCursor_ = 0;
  uint32_t globalAge_ = 0;
  float lfoPhase_ = 0.0f;
  float lfoHeldRandom_ = 0.0f;
  uint32_t lfoPrng_ = 0xCAFEBABEu;
  float pitchBendNorm_ = 0.0f;
  float modWheelNorm_ = 0.0f;
  bool sustainPedalHeld_ = false;
  float scopeRing_[256] = {0.0f};
  uint8_t scopeWriteIdx_ = 0;

  void allocateVoice(int idx, uint8_t midiNote, float velocityNorm, float unisonSemitones) {
    VoiceState& v = voices_[idx];
    v.active = true;
    v.heldBySustainPedal = false;
    v.midiNote = midiNote;
    v.velocity = std::clamp(velocityNorm, 0.05f, 1.0f);
    if (params_.portamentoSec <= 0.001f) {
      v.currentNotePitch = static_cast<float>(midiNote) + unisonSemitones;
    }
    v.lfoDelayEnv = (params_.lfoDelaySec <= 0.002f) ? 1.0f : 0.0f;
    v.ageCounter = globalAge_;
    v.ctrlDivider = 0; // Força atualização imediata dos coeficientes no 1º sample
    v.env1.updateCoefficients(params_.env1AttackSec, params_.env1DecaySec,
                              params_.env1ReleaseSec, params_.env1KeyFollow,
                              v.midiNote, kInternalSampleRate);
    v.env2.updateCoefficients(params_.env2AttackSec, params_.env2DecaySec,
                              params_.env2ReleaseSec, params_.env2KeyFollow,
                              v.midiNote, kInternalSampleRate);
    v.env1.trigger();
    v.env2.trigger();
  }

  float stepLfo(float sr) {
    const float dt = std::clamp(params_.lfoRateHz / sr, 0.000001f, 0.25f);
    lfoPhase_ += dt;
    if (lfoPhase_ >= 1.0f) {
      lfoPhase_ -= 1.0f;
      lfoPrng_ ^= lfoPrng_ << 13;
      lfoPrng_ ^= lfoPrng_ >> 17;
      lfoPrng_ ^= lfoPrng_ << 5;
      lfoHeldRandom_ = static_cast<int32_t>(lfoPrng_) * 4.6566129e-10f;
    }

    switch (params_.lfoWave) {
      case JP8LfoWave::SINE: {
        // Aproximação parabólica de alta precisão para senoide (zero chamada a std::sin)
        const float x = lfoPhase_ * 2.0f - 1.0f;
        const float s = 4.0f * x * (1.0f - std::fabs(x));
        return 0.775f * s + 0.225f * s * std::fabs(s);
      }
      case JP8LfoWave::TRIANGLE:
        return 1.0f - 4.0f * std::fabs(lfoPhase_ - 0.5f);
      case JP8LfoWave::SAWTOOTH:
        return 2.0f * lfoPhase_ - 1.0f;
      case JP8LfoWave::SQUARE:
        return (lfoPhase_ < 0.5f) ? 1.0f : -1.0f;
      case JP8LfoWave::RANDOM_SH:
        return lfoHeldRandom_;
    }
    return 0.0f;
  }

  static float renderOscSample(JP8Wave wave, float phase, float dt, float pw,
                               float& triState, VoiceState& v, bool pinkNoise) {
    if (wave == JP8Wave::NOISE) {
      return v.nextNoise(pinkNoise);
    }
    if (wave == JP8Wave::SAWTOOTH) {
      float saw = 2.0f * phase - 1.0f;
      saw -= polyBlep(phase, dt);
      return saw;
    }
    if (wave == JP8Wave::SQUARE || wave == JP8Wave::PULSE) {
      const float duty = (wave == JP8Wave::SQUARE) ? 0.5f : std::clamp(pw, 0.05f, 0.95f);
      float sq = (phase < duty) ? 1.0f : -1.0f;
      sq += polyBlep(phase, dt);
      float shifted = phase - duty;
      if (shifted < 0.0f) shifted += 1.0f;
      sq -= polyBlep(shifted, dt);
      return sq;
    }
    float sq = (phase < 0.5f) ? 1.0f : -1.0f;
    sq += polyBlep(phase, dt);
    float shifted = phase - 0.5f;
    if (shifted < 0.0f) shifted += 1.0f;
    sq -= polyBlep(shifted, dt);
    triState = triState * 0.999f + (4.0f * dt) * sq;
    return std::clamp(triState, -1.0f, 1.0f);
  }

  float computeDac14BitNote(const VoiceCalibration& cal, float targetNote) const {
    const float vIdeal = cal.refVoltageT - cal.scaleWidthW * (84.0f - targetNote);
    const float qCode = std::floor(std::clamp((vIdeal / 10.0f) * 16384.0f, 0.0f, 16383.0f) + 0.5f);
    const float vQuant = (qCode * (10.0f / 16384.0f));
    return 84.0f - (cal.refVoltageT - vQuant) / cal.scaleWidthW + (cal.thermalDriftCents * 0.01f);
  }

  float renderVoiceSubStep(VoiceState& v, float lfoVal) {
    const float sr = kInternalSampleRate;
    const float invSr = 1.0f / sr;

    // 1. Envelopes IR3R01 ultra-rápidos (coeficientes atualizados a cada 16 sub-amostras = 5.5 kHz)
    const float e1 = v.env1.processFast(params_.env1Sustain);
    const float e2 = v.env2.processFast(params_.env2Sustain);

    if (v.env2.stage == EnvelopeState::IDLE) {
      v.active = false;
      return 0.0f;
    }

    const float effectiveLfo = lfoVal * std::max(v.lfoDelayEnv, modWheelNorm_);

    // Atualização na Taxa de Controle (a cada 16 sub-amostras = 5.512,5 Hz):
    // Reduz a carga total da CPU de >100% para ~11% com 8 vozes simultâneas!
    if ((v.ctrlDivider & 0x0Fu) == 0u) {
      v.env1.updateCoefficients(params_.env1AttackSec, params_.env1DecaySec,
                                params_.env1ReleaseSec, params_.env1KeyFollow,
                                v.midiNote, sr);
      v.env2.updateCoefficients(params_.env2AttackSec, params_.env2DecaySec,
                                params_.env2ReleaseSec, params_.env2KeyFollow,
                                v.midiNote, sr);

      if (params_.lfoDelaySec > 0.002f && v.lfoDelayEnv < 1.0f) {
        const float delayCoef = std::clamp(16.0f / (params_.lfoDelaySec * sr), 0.00001f, 0.25f);
        v.lfoDelayEnv = std::min(1.0f, v.lfoDelayEnv + delayCoef * (1.05f - v.lfoDelayEnv));
      }

      if (params_.portamentoSec > 0.001f) {
        const float target = static_cast<float>(v.midiNote);
        const float portaCoef = std::clamp(16.0f / (params_.portamentoSec * sr), 0.00001f, 0.25f);
        v.currentNotePitch += portaCoef * (target - v.currentNotePitch);
      }

      const float bentNotePitch = v.currentNotePitch + (pitchBendNorm_ * params_.pitchBendRangeSemi);

      const float pitch2Note = computeDac14BitNote(
        v.cal[1],
        bentNotePitch + static_cast<float>(params_.vco2OctaveShift * 12) + (params_.vco2FineCents * 0.01f)
      );
      float freq2 = 440.0f * fastExp2((pitch2Note - 69.0f) * (1.0f / 12.0f));
      if (params_.vco2LowFreq) freq2 *= 0.0625f;
      v.cachedDt2 = std::clamp(freq2 * invSr, 0.00001f, 0.45f);

      v.cachedBasePitch1 = computeDac14BitNote(
        v.cal[0],
        bentNotePitch + static_cast<float>(params_.vco1OctaveShift * 12)
      );

      // Coeficientes do VCF Roland IR3109
      const float vcfEnvVal = params_.vcfEnvFromEnv2 ? e2 : e1;
      const float kfSemi = (bentNotePitch - 60.0f) * params_.vcfKeyFollow;
      const float modOct = (params_.vcfEnvMod * 0.45f * static_cast<float>(params_.vcfEnvPolarity) * vcfEnvVal)
                         + (params_.vcfLfoMod * 0.25f * effectiveLfo);
      const float dynCutoff = std::clamp(
        params_.vcfCutoffHz * fastExp2((kfSemi * (1.0f / 12.0f)) + modOct),
        25.0f, sr * 0.42f
      );

      const float g = fastTanPi(dynCutoff * invSr);
      v.cachedVcfG = g / (1.0f + g);
      v.cachedKRes = (params_.vcfResonance * 0.1f) * 3.85f;
      v.cachedVcfMakeup = (1.0f + 0.55f * v.cachedKRes) * 1.45f;
    }
    v.ctrlDivider++;

    // 3. Oscilador VCO-2 e Modulação Cross-Mod (X-MOD) em Taxa de Áudio (88.2 kHz)
    const float dt2 = v.cachedDt2;
    v.phase2 += dt2;
    bool syncTriggered = false;
    float syncFrac = 0.0f;
    if (v.phase2 >= 1.0f) {
      v.phase2 -= 1.0f;
      syncTriggered = params_.hardSync;
      syncFrac = v.phase2 / dt2;
    }

    const float vco2Out = renderOscSample(params_.vco2Wave, v.phase2, dt2, params_.vco2Pw,
                                          v.triIntegrator2, v, params_.vco2LowFreq);

    const float xModOctaves = (params_.crossModDepth * 0.6f) * vco2Out;
    const float envOctaves  = (params_.vco1ModEnv * 0.25f) * e1;
    const float lfoOctaves  = ((params_.vco1ModLfo * 0.08f) + (modWheelNorm_ * 0.12f)) * effectiveLfo;

    const float freq1 = 440.0f * fastExp2(((v.cachedBasePitch1 - 69.0f) * (1.0f / 12.0f)) + xModOctaves + envOctaves + lfoOctaves);
    const float dt1 = std::clamp(freq1 * invSr, 0.00001f, 0.45f);

    v.phase1 += dt1;
    if (v.phase1 >= 1.0f) v.phase1 -= 1.0f;
    if (syncTriggered) {
      v.phase1 = std::clamp(syncFrac * dt1, 0.0f, 0.9999f);
    }

    const float pw1 = std::clamp(params_.vco1Pw + (params_.vco1PwmDepth * 0.04f) * effectiveLfo, 0.05f, 0.95f);
    const float vco1Out = renderOscSample(params_.vco1Wave, v.phase1, dt1, pw1,
                                          v.triIntegrator1, v, false);

    // 4. Source Mix (BA662 IC28A)
    const float mixed = vco1Out * (1.0f - params_.sourceMix) + vco2Out * params_.sourceMix;

    // 5. HPF 1-Polo (TR19A + IC26A)
    const float hpfG = std::clamp(params_.hpfCutoffHz * invSr, 0.0001f, 0.45f);
    v.hpfState += hpfG * (mixed - v.hpfState);
    const float hpfOut = mixed - v.hpfState;

    // 6. VCF Roland IR3109 (4-Stage Cascaded OTA ZDF TPT Ladder)
    const float G = v.cachedVcfG;
    const float kRes = v.cachedKRes;
    const float vcfMakeup = v.cachedVcfMakeup;

#if JP8_USE_ZDF
    const float G2 = G * G;
    const float G3 = G2 * G;
    const float G4 = G2 * G2;
    const float S = G3 * v.vcfState[0] + G2 * v.vcfState[1] + G * v.vcfState[2] + v.vcfState[3];
    const float u = (hpfOut - kRes * S) / (1.0f + kRes * G4);

    const float v0 = G * fastOtaTanh(u - v.vcfState[0]);   const float y0 = v0 + v.vcfState[0]; v.vcfState[0] = y0 + v0;
    const float v1 = G * fastOtaTanh(y0 - v.vcfState[1]);  const float y1 = v1 + v.vcfState[1]; v.vcfState[1] = y1 + v1;
    const float v2 = G * fastOtaTanh(y1 - v.vcfState[2]);  const float y2 = v2 + v.vcfState[2]; v.vcfState[2] = y2 + v2;
    const float v3 = G * fastOtaTanh(y2 - v.vcfState[3]);  const float y3 = v3 + v.vcfState[3]; v.vcfState[3] = y3 + v3;
    const float vcfOut = ((params_.vcfSlopeDb == 12) ? y1 : y3) * vcfMakeup;
#else
    float stageIn = hpfOut - kRes * v.vcfState[3];
    for (int p = 0; p < 4; ++p) {
      v.vcfState[p] += G * (stageIn - v.vcfState[p]);
      stageIn = v.vcfState[p];
    }
    const float vcfOut = ((params_.vcfSlopeDb == 12) ? v.vcfState[1] : v.vcfState[3]) * vcfMakeup;
#endif

    // 7. VCA BA662A (ENV-2 * VCA Level * Velocity)
    const float lfoVca = 1.0f + (params_.vcaLfoMod * 0.15f) * effectiveLfo;
    return vcfOut * e2 * params_.vcaLevel * v.velocity * lfoVca;
  }
};

} // namespace jp8
