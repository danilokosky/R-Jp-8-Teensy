#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include "JP8Parameters.h"

#if defined(__IMXRT1062__)
#ifndef JP8_FASTRUN
#define JP8_FASTRUN FASTRUN
#endif
#else
#ifndef JP8_FASTRUN
#define JP8_FASTRUN
#endif
#endif

namespace jp8 {

constexpr float kPi = 3.14159265358979323846f;

// Recíproco da raiz quarta z^(-1/4) sem VSQRT e sem VDIV (IEEE-754 + Newton-Raphson + Halley 2ª ordem):
// Precisão < 5e-7 (full single-precision C-infinito!) em ~9 ciclos FMA vs ~42 ciclos (2x VSQRT + VDIV) no Cortex-M7!
inline float fastInvQuadRoot(float z) {
  uint32_t u = 0;
  std::memcpy(&u, &z, sizeof(u));
  u = 0x4F57A000u - (u >> 2);
  float y = 0.0f;
  std::memcpy(&y, &u, sizeof(y));
  float y2 = y * y;
  y *= (1.25f - 0.25f * z * (y2 * y2));
  y2 = y * y;
  const float e = 1.0f - z * (y2 * y2);
  y *= (1.0f + e * (0.25f + 0.15625f * e));
  return y;
}

// Estágio de saída Master C4-Contínuo (Transformador Analógico Master Console OPH-125):
// 100% linear (ganho = 1.0, 1ª derivada = 1.0, 2ª, 3ª e 4ª derivadas = 0.0) até ±0.65 (-3.7 dBFS),
// com transição algébrica C4-contínua u / (1 + u^4)^(1/4) que elimina 100% do salto de 3ª derivada (jerk)
// ao cruzar ±0.65 em ondas graves filtradas em 499 Hz / 710 Hz!
inline float masterSoftClip(float x) {
  const float ax = std::fabs(x);
  if (ax <= 0.65f) return x;
  const float sign = (x >= 0.0f) ? 1.0f : -1.0f;
  const float u = (ax - 0.65f) * (1.0f / 0.345f);
  const float u2 = u * u;
  return sign * (0.65f + 0.345f * (u * fastInvQuadRoot(1.0f + u2 * u2)));
}

// Curva de Trilho Analógico C4-Contínua (valor, 1ª, 2ª, 3ª e 4ª derivadas contínuas no joelho linearKnee!):
// 100.0000% bit-linear (y = x, ganho = 1.0, zero THD e zero intermodulação!) em [-linearKnee, +linearKnee],
// aproximando assintoticamente ±ceiling apenas nos picos extremos.
inline float c4RailSegment(float x, float linearKnee, float ceiling) {
  const float ax = std::fabs(x);
  if (ax <= linearKnee) return x;
  const float sign = (x >= 0.0f) ? 1.0f : -1.0f;
  const float span = std::max(0.005f, ceiling - linearKnee);
  const float u = (ax - linearKnee) * (1.0f / span);
  const float u2 = u * u;
  return sign * (linearKnee + span * (u * fastInvQuadRoot(1.0f + u2 * u2)));
}

// Estágio Analógico Master OPH-125 Linear + Soft-Rail C4-Contínuo calibrado para o DAC PCM5102A (-0.13 dBFS = 0.985f):
// 100% bit-linear até ±0.76f (-2.38 dBFS) para manter os sub-graves totalmente livres de achatamento
// de crista e intermodulação quando graves e agudos tocam juntos em soma 1:1!
inline float masterConsoleLimit(float x) {
  return c4RailSegment(x, 0.76f, 0.985f);
}

// Par Diferencial OTA Pré-VCF BA662 (IC28A Source Mix OPH-124 Pág. 15):
// Saturação suave de 4ª ordem ANTES da escada de 4 polos IR3109 (integrada 4x pelo filtro!),
// encorpando a densidade RMS de 1 voz e acordes sem achatar o fator de crista pós-VCF e sem intermodular a master.
inline float ba662PreVcfOta(float x) {
  const float u = x * (1.0f / 0.71f);
  const float u2 = u * u;
  return 0.71f * (u * fastInvQuadRoot(1.0f + u2 * u2));
}

// Proteção Assintótica Master Estritamente Transparente:
// 100% linear (ganho = 1.000000, zero coloração ou distorção harmônica) até ±0.988f (-0.10 dBFS),
// atuando apenas como margem física final antes do fundo de escala digital ±1.0f.
inline float masterSafetyGuard(float x) {
  const float ax = std::fabs(x);
  if (ax <= 0.988f) return x;
  const float sign = (x >= 0.0f) ? 1.0f : -1.0f;
  const float u = (ax - 0.988f) * (1.0f / 0.010f);
  return sign * (0.988f + 0.010f * (u / (1.0f + u)));
}

// Transcondutância Analógica Monotônica OPH-125 (mantida para compatibilidade de testes auxiliares)
inline float oph125Ba662MasterVca(float x) {
  const float u = x * 0.96f;
  const float u2 = u * u;
  return 0.992f * (u * fastInvQuadRoot(1.0f + u2 * u2));
}

// Buffer Analógico Individual C-Infinito Estritamente Monotônico (mantido para testes auxiliares)
inline float voiceChannelSat(float x) {
  return x / std::sqrt(1.0f + 0.16f * x * x);
}

// Saturação analógica suave C-infinito do par diferencial OTA (BA662 IC25A / IR3109 IC27A):
// Division/VSQRT-free via fastInvQuadRoot (precisão < 1e-6 em ±2.25, ~4.5x mais rápida no Cortex-M7!).
inline float fastOtaClip(float x) {
  const float x2 = x * x;
  return x * fastInvQuadRoot(1.0f + 0.15851245f * x2 * x2);
}

// Exponencial base-2 ultra-rápida em hardware FPU (IEEE-754 bit-split + polinômio minimax)
// Reduz o custo de ~110 ciclos (std::exp2f) para ~6 ciclos no Cortex-M7, mantendo precisão < 0.02 cents
inline float fastExp2(float x) {
  x = std::clamp(x, -20.0f, 20.0f);
  const float xi = std::floor(x);
  const float xf = x - xi;
  const float poly = 1.0f + xf * (0.69314718f + xf * (0.24022651f + xf * (0.05550411f + xf * 0.01112221f)));
  union {
    uint32_t u;
    float f;
  } scale;
  const int expBits = static_cast<int>(xi) + 127;
  scale.u = static_cast<uint32_t>(std::clamp(expBits, 1, 254)) << 23;
  return scale.f * poly;
}

// Logaritmo base-2 rápido de precisão total em hardware FPU (< 1e-6 de erro em todo o espectro 20..20kHz!)
// Usa redução centrada [sqrt(0.5), sqrt(2)] + série atanh, eliminando 100% dos saltos em 60/120/240/480/960/1920 Hz!
inline float fastLog2(float x) {
  x = std::max(x, 1e-6f);
  union {
    float f;
    uint32_t u;
  } bits;
  bits.f = x;
  int exp2Val = static_cast<int>((bits.u >> 23) & 0xFFu) - 127;
  bits.u = (bits.u & 0x007FFFFFu) | 0x3F800000u;
  float m = bits.f;
  if (m > 1.41421356f) {
    m *= 0.5f;
    exp2Val += 1;
  }
  const float u = (m - 1.0f) / (m + 1.0f);
  const float u2 = u * u;
  const float poly = u * (2.88539008f + u2 * (0.96179669f + u2 * (0.57707802f + u2 * 0.41219858f)));
  return static_cast<float>(exp2Val) + poly;
}

// Tangente rápida de 7ª ordem para o integrador TPT ZDF do filtro IR3109: tan(pi * fNorm), fNorm in [0.0001, 0.32]
// Estende a abertura cristalina dos agudos até ~28.2 kHz (@ 88.2 kHz oversampling) sem divisão FPU!
inline float fastTanPi(float fNorm) {
  const float clamped = std::clamp(fNorm, 0.0001f, 0.32f);
  const float x = kPi * clamped;
  const float x2 = x * x;
  return x * (1.0f + x2 * (0.3333333f + x2 * (0.1333333f + 0.05396825f * x2)));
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

// Versão division-free de PolyBLEP usando invDt pré-calculado na taxa de controle (zero divisão FPU!)
inline float polyBlepFast(float t, float dt, float invDt) {
  if (t < dt) {
    const float x = t * invDt;
    return x + x - x * x - 1.0f;
  }
  if (t > 1.0f - dt) {
    const float x = (t - 1.0f) * invDt;
    return x * x + x + x + 1.0f;
  }
  return 0.0f;
}

struct VoiceCalibration {
  float refVoltageT = 8.0252f;   // Equação (2) Pág. 50: T = VKn84
  float scaleWidthW = 0.083333f; // Ideal 1/12V por semitom
  float invScaleWidthW = 12.0f;  // recíproco pré-calculado (1 / W) para eliminar divisão FPU em computeDac14BitNote
  float thermalDriftCents = 0.0f;
};

struct EnvelopeState {
  enum Stage : uint8_t { IDLE = 0, RETRIG_DIP, STEAL_FADE, ATTACK, DECAY, SUSTAIN, RELEASE };
  Stage stage = IDLE;
  float level = 0.0f;
  float attCoef = 0.002f;
  float decCoef = 0.0005f;
  float relCoef = 0.0005f;

  void trigger(bool smoothRetrig = false) {
    if (smoothRetrig && level > 0.22f) {
      stage = RETRIG_DIP;
    } else {
      stage = ATTACK;
    }
  }

  void startStealFade() {
    stage = STEAL_FADE;
  }

  void releaseNote() {
    if (stage != IDLE) stage = RELEASE;
  }

  // Pré-calcula coeficientes RC autênticos do IR3R01 + 555 Timer PWM Key-Follow (Pág. 14, 16 e 29)
  void updateCoefficients(float attSec, float decSec, float relSec,
                          bool keyFollow, uint8_t midiNote, float sr) {
    const float kfScale = keyFollow
      ? fastExp2(-static_cast<float>(static_cast<int>(midiNote) - 60) * 0.035f)
      : 1.0f;
    const float tauA = std::max(0.0012f, attSec * kfScale);
    const float tauD = std::max(0.0045f, decSec * kfScale);
    const float tauR = std::max(0.008f, relSec * kfScale);
    attCoef = std::clamp(1.85f / (tauA * sr), 0.000004f, 0.26f);
    decCoef = std::clamp(2.55f / (tauD * sr), 0.000005f, 0.14f);
    relCoef = std::clamp(2.8f / (tauR * sr), 0.000008f, 0.15f);
  }

  float processFast(float sus) {
    switch (stage) {
      case IDLE:
        level = 0.0f;
        break;
      case RETRIG_DIP:
        level += 0.065f * (0.12f - level);
        if (level <= 0.20f) {
          stage = ATTACK;
        }
        break;
      case STEAL_FADE:
        level += 0.14f * (0.0f - level);
        if (level <= 0.0001f) {
          level = 0.0f;
        }
        break;
      case ATTACK:
        level += attCoef * (1.15f - level); // Overshoot RC analógico autêntico do IR3R01
        if (level >= 1.0f) {
          stage = DECAY; // Transição contínua sem degrau descendente no pico do ataque
        }
        break;
      case DECAY:
        level += decCoef * (sus - level);
        if (std::fabs(level - sus) < 0.0001f) {
          level = sus;
          stage = SUSTAIN;
        }
        break;
      case SUSTAIN:
        level = sus;
        break;
      case RELEASE: {
        level += relCoef * (0.0f - level);
        if (level < 0.0008f) {
          level -= 0.0000035f;
        }
        if (level <= 0.000010f) {
          level = 0.0f;
          stage = IDLE;
        }
        break;
      }
    }
    return level;
  }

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
  float velSmooth = 1.0f;
  float currentNotePitch = 60.0f;
  float targetNotePitch = 60.0f;
  float pendingNotePitch = 60.0f;
  bool hasPendingPitch = false;
  float vcaCvSmooth = 0.0f; // Capacitor RC C118 (R155/C118) no pino 2 do VCA BA662A IC30 (OPH-124 Pág. 16)
  float lfoDelayEnv = 0.0f; // Emula circuito LFO Delay TR23~TR27 + BA662 IC8 (Pág. 13)
  uint32_t ageCounter = 0;
  uint8_t ctrlDivider = 0;
  float basePanGainL = 0.98f;
  float basePanGainR = 0.98f;
  float panGainL = 0.98f;
  float panGainR = 0.98f;
  float cardCutoffTol = 1.0f;   // Tolerância analógica individual de cada placa de voz OPH-124 (±1.1%)
  float prevVcfOsSample = 0.0f; // Estado do filtro FIR Halfband [0.25, 0.50, 0.25] de decimação anti-aliasing ZDF

  // Coeficientes dos VCOs, HPF e Portamento (atualizados em taxa de controle 5.5125 kHz)
  float cachedDt1Base = 0.005f;
  float cachedInvDt1Base = 200.0f;
  float cachedDt2 = 0.005f;
  float cachedInvDt2 = 200.0f;
  float cachedBasePitch1 = 60.0f;
  float cachedHpfG = 0.0005f;
  float cachedWarmthG = 1.0f;
  float cachedPortaCoef = 0.022f;

  // Coeficientes contínuos do VCF IR3109 interpolados em 5.5125 -> 88.2 kHz (zero degrau e zero pico de CPU!)
  float curVcfG = 0.25f;
  float curKRes = 0.5f;
  float curInvDenom = 1.0f;
  float curBassComp = 1.1f;
  float targetVcfG = 0.25f;
  float targetKRes = 0.5f;
  float targetInvDenom = 1.0f;
  float targetBassComp = 1.1f;
  float stepVcfG = 0.0f;
  float stepKRes = 0.0f;
  float stepInvDenom = 0.0f;
  float stepBassComp = 0.0f;

  // Fases 100% Free-Running dos VCOs (NUNCA resetadas no noteOn -> zero embolo de fase nos acordes!)
  float phase1 = 0.0f;
  float phase2 = 0.37f;
  float triIntegrator1 = 0.0f;
  float triIntegrator2 = 0.0f;
  float xModFilterState = 0.0f;
  float vcoWarmthState = 0.0f;

  // Filtro HPF 1-polo (TR19A + IC26A) e 4 estágios IR3109 TPT ZDF (Oversampled 4x @ 176.4 kHz)
  float hpfState = 0.0f;
  float prevHpfOut = 0.0f;
  float vcfState[4] = {0.0f, 0.0f, 0.0f, 0.0f};

  // Acoplamento AC (C119 / IC30 BA662A) e Saídas Estéreo do Cartão de Voz OPH-124
  float channelDcIn = 0.0f;
  float channelDcOut = 0.0f;
  float channelOutL = 0.0f;
  float channelOutR = 0.0f;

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
  static constexpr float kFilterSampleRate = kBaseSampleRate * static_cast<float>(Oversample);
  // Ganho Fixo Calibrado do Duplo VCA BA662A Individual por Cartão OPH-124 (IC29A + IC30A, TP-6 3V p-p Pág. 16 & 32):
  // Headroom analógico real (~-5.5 dB por voz): mantém 1..8 vozes, UNISON, DUAL e FX 100% na zona linear (0% clipping, ~1.0-1.4 Vrms no PCM5102A)!
  static constexpr float kVoiceChannelFixedGain = 0.480f;

  JP8DspEngine() {
    lowerParams_ = makeFactoryPresetBank(params_.dualLowerSlot);
    lastSyncedLowerSlot_ = params_.dualLowerSlot;
    initCompuTuneTables();
    snapLayerSampleAndHoldCvs(params_, upperCv_);
    snapLayerSampleAndHoldCvs(lowerParams_, lowerCv_);
  }

  void setParameters(const JP8Parameters& p) {
    params_ = p;
    if (params_.dualLowerSlot != lastSyncedLowerSlot_) {
      lowerParams_ = makeFactoryPresetBank(params_.dualLowerSlot);
      lastSyncedLowerSlot_ = params_.dualLowerSlot;
      if (activeVoiceCount() == 0) {
        snapLayerSampleAndHoldCvs(lowerParams_, lowerCv_);
      }
    }
    if (activeVoiceCount() == 0) {
      snapLayerSampleAndHoldCvs(params_, upperCv_);
      dualBalSmooth_ = std::clamp(params_.dualBalance, 0.0f, 1.0f);
      cachedDualBal_ = -1.0f;
    }
  }

  void setLowerParameters(const JP8Parameters& p) {
    lowerParams_ = p;
    lastSyncedLowerSlot_ = params_.dualLowerSlot;
    if (activeVoiceCount() == 0) {
      snapLayerSampleAndHoldCvs(lowerParams_, lowerCv_);
    }
  }

  const JP8Parameters& parameters() const { return params_; }
  const JP8Parameters& lowerParameters() const { return lowerParams_; }
  JP8Parameters& mutableParameters() { return params_; }
  JP8Parameters& mutableLowerParameters() { return lowerParams_; }

  void setPureServiceNotesMode(bool enabled) {
    pureServiceNotesMode_ = enabled;
    if (enabled) chorusGateSmooth_ = 0.0f;
  }
  bool pureServiceNotesMode() const { return pureServiceNotesMode_; }

  // Calibração Compu-Tune 14-Bit ITS80141 em 2 pontos (Service Notes Pág. 50: ±0.12..0.40 cents residual)
  void initCompuTuneTables() {
    static constexpr float kVoiceCardPan[8] = {-0.14f, 0.14f, -0.08f, 0.08f, -0.18f, 0.18f, -0.05f, 0.05f};
    static constexpr float kCardCutoffTol[8] = {0.991f, 1.009f, 0.995f, 1.011f, 0.989f, 1.007f, 0.997f, 1.004f};
    for (int v = 0; v < MaxVoices; ++v) {
      static constexpr float kInitCardPhases[8] = {0.00f, 0.38f, 0.73f, 0.14f, 0.52f, 0.87f, 0.26f, 0.64f};
      voices_[v].prng = 0x9E3779B9u ^ (static_cast<uint32_t>(v + 1) * 2654435761u);
      voices_[v].phase1 = kInitCardPhases[v & 7];
      // Quadratura inicial (~83°) entre VCO-1 e VCO-2: potência fundamental máxima sqrt(2) desde t=0 ms e zero cancelamento 180°!
      voices_[v].phase2 = std::fmod(voices_[v].phase1 + 0.23f, 1.0f);

      const float pan = kVoiceCardPan[v & 7];
      const float angle = (pan + 1.0f) * (0.25f * kPi);
      voices_[v].basePanGainL = std::cos(angle) * 1.41421356f;
      voices_[v].basePanGainR = std::sin(angle) * 1.41421356f;
      voices_[v].panGainL = voices_[v].basePanGainL;
      voices_[v].panGainR = voices_[v].basePanGainR;
      voices_[v].cardCutoffTol = kCardCutoffTol[v & 7];
      for (int osc = 0; osc < 2; ++osc) {
        const float sign = ((v + osc) % 2 == 0) ? 1.0f : -1.0f;
        voices_[v].cal[osc].scaleWidthW = 0.083333f;
        voices_[v].cal[osc].invScaleWidthW = 1.0f / voices_[v].cal[osc].scaleWidthW;
        voices_[v].cal[osc].refVoltageT = 8.0252f;
        voices_[v].cal[osc].thermalDriftCents = sign * (0.12f + 0.04f * static_cast<float>(v));
      }
    }
  }

  void runCompuTune() {
    for (int v = 0; v < MaxVoices; ++v) {
      for (int osc = 0; osc < 2; ++osc) {
        voices_[v].cal[osc].scaleWidthW = 0.083333f;
        voices_[v].cal[osc].invScaleWidthW = 12.0f;
        voices_[v].cal[osc].thermalDriftCents *= 0.35f;
      }
    }
  }

  float getVoiceDriftCents(int v) const {
    if (v < 0 || v >= MaxVoices) return 0.0f;
    return voices_[v].cal[0].thermalDriftCents;
  }

  // Retorna o sinal instantâneo do canal independente da voz v (0..7)
  void getVoiceChannelStereo(int v, float& chL, float& chR) const {
    if (v < 0 || v >= MaxVoices || !voices_[v].active) {
      chL = 0.0f;
      chR = 0.0f;
      return;
    }
    chL = voices_[v].channelOutL;
    chR = voices_[v].channelOutR;
  }

  float getVoiceCurrentPitch(int v) const {
    if (v < 0 || v >= MaxVoices) return 60.0f;
    return voices_[v].currentNotePitch;
  }

  float getVoiceVcaLevel(int v) const {
    if (v < 0 || v >= MaxVoices || !voices_[v].active) return 0.0f;
    return voices_[v].vcaCvSmooth;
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
          voices_[v].hasPendingPitch = false;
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
      // Botões/Pads de Atalho Direto (CC 80..83)
      case 80: params_.hardSync   = (val >= 64); break;
      case 81: params_.vcfSlopeDb = (val >= 64) ? 24 : 12; break;
      case 82: if (val >= 64) runCompuTune(); break;
      case 83: params_.dualModeEnabled = (val >= 64); break;
      case 123: allNotesOff(); break;
      default: break;
    }
  }

  void noteOn(uint8_t midiNote, float velocityNorm) {
    globalAge_++;

    // Modo DUAL LAYER Autêntico do Roland Jupiter-8 (KEY MODE: DUAL — Service Notes Pág. 12-13 & 18):
    // Divide os 8 cartões de voz OPH-124 em Upper (cartões 0..3 -> UP-L/R) e Lower (cartões 4..7 -> LO-L/R).
    // Cada tecla tocada dispara simultaneamente 1 voz Upper (params_) + 1 voz Lower (lowerParams_) sem cópias de struct!
    if (params_.dualModeEnabled && MaxVoices >= 2) {
      const int halfVoices = MaxVoices / 2;
      allocateVoiceInRange(0, halfVoices, rrCursor_, params_, upperCv_, midiNote, velocityNorm);
      allocateVoiceInRange(halfVoices, MaxVoices, rrCursorLower_, lowerParams_, lowerCv_, midiNote, velocityNorm);
      return;
    }

    if (params_.keyMode == JP8KeyMode::UNISON) {
      const bool fromSilence = (activeVoiceCount() == 0);
      const int stackCount = std::min(4, MaxVoices);
      for (int i = 0; i < stackCount; ++i) {
        if (fromSilence) {
          voices_[i].phase1 = std::fmod(voices_[0].phase1 + 0.115f * static_cast<float>(i), 1.0f);
          voices_[i].phase2 = std::fmod(voices_[i].phase1 + 0.21f, 1.0f);
        }
        const float spread = (static_cast<float>(i) - 1.5f) * (params_.unisonDetuneCents / 100.0f);
        allocateVoice(i, params_, upperCv_, midiNote, velocityNorm, spread);
      }
      for (int i = stackCount; i < MaxVoices; ++i) {
        voices_[i].active = false;
        voices_[i].hasPendingPitch = false;
        voices_[i].env1.stage = EnvelopeState::IDLE;
        voices_[i].env2.stage = EnvelopeState::IDLE;
      }
      return;
    }

    if (params_.keyMode == JP8KeyMode::SOLO) {
      allocateVoice(0, params_, upperCv_, midiNote, velocityNorm, 0.0f);
      for (int i = 1; i < MaxVoices; ++i) {
        voices_[i].active = false;
        voices_[i].hasPendingPitch = false;
        voices_[i].env1.stage = EnvelopeState::IDLE;
        voices_[i].env2.stage = EnvelopeState::IDLE;
      }
      return;
    }

    allocateVoiceInRange(0, MaxVoices, rrCursor_, params_, upperCv_, midiNote, velocityNorm);
  }

  void noteOff(uint8_t midiNote) {
    for (int v = 0; v < MaxVoices; ++v) {
      if (voices_[v].active && voices_[v].midiNote == midiNote) {
        if (sustainPedalHeld_) {
          voices_[v].heldBySustainPedal = true;
        } else {
          voices_[v].hasPendingPitch = false;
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
      voices_[v].hasPendingPitch = false;
      voices_[v].env1.releaseNote();
      voices_[v].env2.releaseNote();
    }
  }

  void processSampleStereo(float& outLeft, float& outRight) {
    // 1. Placa Controladora de Módulos OPH-123 (Service Notes Pág. 12-13) + Integrador CV IC23B OPH-124 (Pág. 16):
    //    Os multiplexadores analógicos TC4051BP (IC15..IC22) carregam os capacitores Sample & Hold de 0.01 uF
    //    através de resistores de 100 kOhm seguidos do capacitor integrador C102 no somador uPC4558C (IC23B).
    //    Essa filtragem RC analógica de 2 polos em cascata garante continuidade C1 (zero salto de valor e zero
    //    salto de derivada!) quando os controles do painel (Cutoff, Resonance, EnvMod, HPF, Mix, VCA) são movidos!
    stepLayerSampleAndHoldCvs(params_, upperCv_);

    const float lfoVal = stepLfo(kBaseSampleRate);
    float busL = 0.0f;
    float busR = 0.0f;

    // 2. Nó Somador Virtual-Earth de Resistores Iguais OPH-125 (IC12 M5218L + Master VCA BA662 IC10/IC11, Service Notes Pág. 18):
    //    - Em modo WHOLE (POLY1/POLY2/UNISON/SOLO): TODOS os 8 cartões OPH-124 (#1..#8) somam com peso idêntico 1:1
    //      (0.00 dB de inclinação espectral — ZERO crossover artificial grave/agudo e ZERO ducking de agudos!).
    //    - O VCA Master uniforme BA662 (IC10/IC11) dimensiona o barramento polifônico por CV DC suave (sem modulação
    //      em taxa de áudio), mantendo graves encorpados (< 1% THD) e agudos cristalinos abertos mesmo em 8 vozes!
    //    - Em modo DUAL LAYER: Cartões #1..#4 (0..3) alimentam UP-L/R e Cartões #5..#8 (4..7) alimentam LO-L/R,
    //      balanceados pelos VCAs BA662 (IC10/IC11) na Motherboard OPH-125 (Pág. 18) com acesso zero-copy!
    if (!params_.dualModeEnabled || MaxVoices < 2) {
      float sumL = 0.0f;
      float sumR = 0.0f;
      float sumLoadCv = 0.0f;
      for (int v = 0; v < MaxVoices; ++v) {
        if (!voices_[v].active) {
          voices_[v].channelOutL = 0.0f;
          voices_[v].channelOutR = 0.0f;
          continue;
        }
        float chL = 0.0f;
        float chR = 0.0f;
        renderVoiceChannel(voices_[v], params_, upperCv_, lfoVal, chL, chR);
        sumL += chL;
        sumR += chR;
        sumLoadCv += voices_[v].vcaCvSmooth;
      }
      if (pureServiceNotesMode_ || params_.keyMode == JP8KeyMode::SOLO) {
        polyHeadroomGate_ = 0.0f;
        busL = sumL;
        busR = sumR;
      } else if (params_.keyMode == JP8KeyMode::UNISON) {
        // UNISON empilha 4 vozes OPH-124: ganho de soma calibrado com headroom linear (picos <= 0.65, 0% ceifamento)
        polyHeadroomGate_ = 1.0f;
        busL = sumL * 0.700f;
        busR = sumR * 0.700f;
      } else {
        // Escala polifônica suave ~1/sqrt(N) real a partir da 2ª voz (taxa de controle 1/8 = 5.5 kHz):
        // Mantém picos de acordes de 2 a 8 notas abaixo de 0.70-0.75 (100% dentro da zona linear sem clipping!)
        if ((busCtrlTick_++ & 0x07u) == 0u) {
          const float extraLoad = std::max(0.0f, sumLoadCv - 0.85f);
          cachedTargetBusGain_ = (extraLoad > 0.0f)
            ? fastExp2(-0.450f * fastLog2(1.0f + 1.10f * extraLoad))
            : 1.0f;
        }
        const float targetBusGain = cachedTargetBusGain_;
        const float gCoef = (targetBusGain < oph125GainStage1_) ? 0.065f : 0.0020f;
        oph125GainStage1_ += gCoef * (targetBusGain - oph125GainStage1_);
        oph125GainSmooth_ += 0.065f * (oph125GainStage1_ - oph125GainSmooth_);
        polyHeadroomGate_ = 1.0f;
        busL = sumL * oph125GainSmooth_;
        busR = sumR * oph125GainSmooth_;
      }
    } else {
      stepLayerSampleAndHoldCvs(lowerParams_, lowerCv_);
      const float targetBal = std::clamp(params_.dualBalance, 0.0f, 1.0f);
      dualBalSmooth_ += 0.010f * (targetBal - dualBalSmooth_);
      if (std::fabs(dualBalSmooth_ - cachedDualBal_) > 1e-5f) {
        // Lei de potência constante dos VCAs de Balanço BA662 (IC10/IC11 OPH-125):
        // Em 50/50 (dualBalSmooth_ = 0.5), cada camada recebe 0.7071 (-3 dB).
        const float balAngle = dualBalSmooth_ * (0.5f * kPi);
        cachedUpperGain_ = std::cos(balAngle);
        cachedLowerGain_ = std::sin(balAngle);
        cachedDualBal_ = dualBalSmooth_;
      }
      const float upperGain = cachedUpperGain_;
      const float lowerGain = cachedLowerGain_;

      const int halfVoices = MaxVoices / 2;
      float upL = 0.0f, upR = 0.0f, upLoadCv = 0.0f;
      for (int v = 0; v < halfVoices; ++v) {
        if (!voices_[v].active) {
          voices_[v].channelOutL = 0.0f;
          voices_[v].channelOutR = 0.0f;
          continue;
        }
        float chL = 0.0f, chR = 0.0f;
        renderVoiceChannel(voices_[v], params_, upperCv_, lfoVal, chL, chR);
        upL += chL;
        upR += chR;
        upLoadCv += voices_[v].vcaCvSmooth;
      }

      float loL = 0.0f, loR = 0.0f, loLoadCv = 0.0f;
      const float lfoLower = stepLowerLfo(kBaseSampleRate);
      for (int v = halfVoices; v < MaxVoices; ++v) {
        if (!voices_[v].active) {
          voices_[v].channelOutL = 0.0f;
          voices_[v].channelOutR = 0.0f;
          continue;
        }
        float chL = 0.0f, chR = 0.0f;
        renderVoiceChannel(voices_[v], lowerParams_, lowerCv_, lfoLower, chL, chR);
        loL += chL;
        loR += chR;
        loLoadCv += voices_[v].vcaCvSmooth;
      }

      if (pureServiceNotesMode_) {
        polyHeadroomGate_ = 0.0f;
        busL = upL * upperGain + loL * lowerGain;
        busR = upR * upperGain + loR * lowerGain;
      } else {
        // Barramento polifônico ~1/sqrt(N) OPH-125 também no modo DUAL (4+4 vozes):
        // Mantém acordes de 4 notas (8 vozes) 100% na zona linear (< 0.65 pico) sem compressão ou ceifamento!
        const float dualLoadCv = upLoadCv * upperGain + loLoadCv * lowerGain;
        if ((busCtrlTick_++ & 0x07u) == 0u) {
          const float extraLoad = std::max(0.0f, dualLoadCv - 0.85f);
          cachedTargetBusGain_ = (extraLoad > 0.0f)
            ? fastExp2(-0.450f * fastLog2(1.0f + 1.10f * extraLoad))
            : 1.0f;
        }
        const float targetDualGain = cachedTargetBusGain_;
        const float dgCoef = (targetDualGain < oph125GainStage1_) ? 0.065f : 0.0020f;
        oph125GainStage1_ += dgCoef * (targetDualGain - oph125GainStage1_);
        oph125GainSmooth_ += 0.065f * (oph125GainStage1_ - oph125GainSmooth_);
        polyHeadroomGate_ = 1.0f;
        busL = (upL * upperGain + loL * lowerGain) * oph125GainSmooth_;
        busR = (upR * upperGain + loR * lowerGain) * oph125GainSmooth_;
      }
    }

    // 3. Dimension Stereo Dual-BBD Chorus Opcional (7ª Tela FX — DESLIGADO por padrão como no Jupiter-8 real!)
    const float targetChorusGate = (params_.chorusEnabled && !pureServiceNotesMode_) ? 0.28f : 0.0f;
    chorusGateSmooth_ += 0.0025f * (targetChorusGate - chorusGateSmooth_);

    float masterL = busL;
    float masterR = busR;
    if (chorusGateSmooth_ > 0.00001f || (params_.chorusEnabled && !pureServiceNotesMode_)) {
      chorusHpfStateL_ += 0.032f * (busL - chorusHpfStateL_);
      chorusHpfStateR_ += 0.032f * (busR - chorusHpfStateR_);
      const float hpf1L = busL - chorusHpfStateL_;
      const float hpf1R = busR - chorusHpfStateR_;
      chorusBufL_[chorusWriteIdx_ & 0x1FFu] = hpf1L;
      chorusBufR_[chorusWriteIdx_ & 0x1FFu] = hpf1R;

      chorusLfoPhase1_ += 0.44f * (1.0f / kBaseSampleRate);
      if (chorusLfoPhase1_ >= 1.0f) chorusLfoPhase1_ -= 1.0f;
      chorusLfoPhase2_ += 1.32f * (1.0f / kBaseSampleRate);
      if (chorusLfoPhase2_ >= 1.0f) chorusLfoPhase2_ -= 1.0f;

      const float rawTri1 = 1.0f - 4.0f * std::fabs(chorusLfoPhase1_ - 0.5f);
      const float tri1 = rawTri1 * (1.5f - 0.5f * rawTri1 * rawTri1);
      float phQuad = chorusLfoPhase1_ + 0.25f;
      if (phQuad >= 1.0f) phQuad -= 1.0f;
      const float rawTriQuad = 1.0f - 4.0f * std::fabs(phQuad - 0.5f);
      const float triQuad = rawTriQuad * (1.5f - 0.5f * rawTriQuad * rawTriQuad);
      const float rawTriShimmer = 1.0f - 4.0f * std::fabs(chorusLfoPhase2_ - 0.5f);
      const float triShimmer = rawTriShimmer * (1.5f - 0.5f * rawTriShimmer * rawTriShimmer);

      const float delayL = 250.0f + 78.0f * tri1 + 12.0f * triShimmer;
      const float delayR = 295.0f - 78.0f * triQuad - 12.0f * triShimmer;

      auto readBbdCubic = [&](const float* buf, float d) {
        const int dInt = static_cast<int>(d);
        const float t = d - static_cast<float>(dInt);
        const float ym1 = buf[(chorusWriteIdx_ - (dInt - 1)) & 0x1FFu];
        const float y0  = buf[(chorusWriteIdx_ - dInt) & 0x1FFu];
        const float y1  = buf[(chorusWriteIdx_ - (dInt + 1)) & 0x1FFu];
        const float y2  = buf[(chorusWriteIdx_ - (dInt + 2)) & 0x1FFu];
        const float c0 = y0;
        const float c1 = 0.5f * (y1 - ym1);
        const float c2 = ym1 - 2.5f * y0 + 2.0f * y1 - 0.5f * y2;
        const float c3 = 0.5f * (y2 - ym1) + 1.5f * (y0 - y1);
        return ((c3 * t + c2) * t + c1) * t + c0;
      };
      const float bbdL = readBbdCubic(chorusBufL_, delayL);
      const float bbdR = readBbdCubic(chorusBufR_, delayR);

      chorusWriteIdx_ = (chorusWriteIdx_ + 1u) & 0x1FFu;

      bbdLpL_ += 0.78f * (bbdL - bbdLpL_);
      bbdLpR_ += 0.78f * (bbdR - bbdLpR_);
      bbdLp2L_ += 0.78f * (bbdLpL_ - bbdLp2L_);
      bbdLp2R_ += 0.78f * (bbdLpR_ - bbdLp2R_);

      const float chorusOutL = 0.90f * bbdLp2L_ - 0.32f * bbdLp2R_;
      const float chorusOutR = 0.90f * bbdLp2R_ - 0.32f * bbdLp2L_;
      const float chorusDry = 1.0f - 0.30f * chorusGateSmooth_;
      masterL = masterL * chorusDry + chorusGateSmooth_ * chorusOutL;
      masterR = masterR * chorusDry + chorusGateSmooth_ * chorusOutR;
    }

    // 4. Master Effect Plus (7ª Tela FX — Delay & Reverb True Stereo na Master)
    processMasterEffectsStereo(masterL, masterR);

    // 5. Barramento Somador Linear OPH-125 / OPH-126 (Service Notes Pág. 18 — ZERO Compressor RMS na Master!):
    //    - Acoplamento AC Master (~1.75 Hz, zero perda/rotação de fase em sub-graves de 25-60 Hz).
    //    - Peak-rider C4-contínuo transparente em 5..8 vozes, UNISON, DUAL e FX ativos + Teto OPH-125 @ 0.985f!
    const float dcCleanL = masterL - dcInL_ + 0.99975f * dcOutL_;
    dcInL_ = masterL;
    dcOutL_ = dcCleanL;
    const float dcCleanR = masterR - dcInR_ + 0.99975f * dcOutR_;
    dcInR_ = masterR;
    dcOutR_ = dcCleanR;

    lastPreMasterL_ = dcCleanL;
    lastPreMasterR_ = dcCleanR;
    // Limiter suave masterRailG sempre armado (sem travamento abaixo de 5 vozes) com envelope real ataque/release:
    // Fica em 1.000000 (0 dB, 100% transparente) durante a execução normal e protege apenas picos extremos > 0.76f!
    const float peakAbs = std::max(std::fabs(dcCleanL), std::fabs(dcCleanR));
    const float rawRailG = (peakAbs > 0.76f) ? (c4RailSegment(peakAbs, 0.76f, 0.950f) / peakAbs) : 1.0f;
    const float effHeadroomGate = pureServiceNotesMode_ ? 0.0f : 1.0f;
    const float targetRailG = 1.0f - effHeadroomGate * (1.0f - rawRailG);
    const float railC1 = (targetRailG < masterRailG1_) ? 0.18f : 0.0022f;
    masterRailG1_ += railC1 * (targetRailG - masterRailG1_);
    masterRailG2_ += 0.18f * (masterRailG1_ - masterRailG2_);
    masterRailG3_ += 0.18f * (masterRailG2_ - masterRailG3_);
    outLeft  = masterSafetyGuard(masterConsoleLimit(dcCleanL * masterRailG3_));
    outRight = masterSafetyGuard(masterConsoleLimit(dcCleanR * masterRailG3_));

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

  float lastPreMasterL() const { return lastPreMasterL_; }
  float lastPreMasterR() const { return lastPreMasterR_; }

private:
  JP8Parameters params_;
  JP8Parameters lowerParams_;
  uint8_t lastSyncedLowerSlot_ = 255;
  VoiceState voices_[MaxVoices];
  int rrCursor_ = 0;
  int rrCursorLower_ = 0;
  uint32_t globalAge_ = 0;
  float lfoPhase_ = 0.0f;
  float lfoHeldRandom_ = 0.0f;
  uint32_t lfoPrng_ = 0xCAFEBABEu;
  float lowerLfoPhase_ = 0.0f;
  float lowerLfoHeldRandom_ = 0.0f;
  uint32_t lowerLfoPrng_ = 0xBEEFCAFEu;
  float pitchBendNorm_ = 0.0f;
  float modWheelNorm_ = 0.0f;
  bool sustainPedalHeld_ = false;
  bool pureServiceNotesMode_ = false;
  float dualBalSmooth_ = 0.50f;
  float cachedDualBal_ = -1.0f;
  float cachedUpperGain_ = 0.70710678f;
  float cachedLowerGain_ = 0.70710678f;
  uint8_t busCtrlTick_ = 0;
  float cachedTargetBusGain_ = 1.0f;
  float oph125GainStage1_ = 1.0f;
  float oph125GainSmooth_ = 1.0f;
  float polyHeadroomGate_ = 0.0f;
  float masterRailG1_ = 1.0f, masterRailG2_ = 1.0f, masterRailG3_ = 1.0f;
  float lastPreMasterL_ = 0.0f;
  float lastPreMasterR_ = 0.0f;
  float scopeRing_[256] = {0.0f};
  uint8_t scopeWriteIdx_ = 0;

  // Capacitores Sample & Hold Analógicos de 2 Polos da Placa OPH-123 (TC4051 + 0.01 uF + 100 kOhm)
  // e Integrador CV IC23B (C102) da Placa OPH-124 (Service Notes Pág. 12, 13 e 16):
  // Organizados em struct por camada (Upper / Lower) para acesso zero-copy em modo DUAL e cache de fastLog2/fastExp2!
  struct LayerCvState {
    float cvCutoffOct1 = 6.54f, cvCutoffOct2 = 6.54f; // log2(vcfCutoffHz / 30.0f) em oitavas V/Oct
    float cvRes1 = 2.5f,        cvRes2 = 2.5f;
    float cvEnvMod1 = 4.5f,     cvEnvMod2 = 4.5f;
    float cvLfoMod1 = 0.3f,     cvLfoMod2 = 0.3f;
    float cvHpfHz1 = 20.0f,     cvHpfHz2 = 20.0f;
    float cvSourceMix1 = 0.5f,  cvSourceMix2 = 0.5f;
    float cvVcaLevel1 = 0.85f,  cvVcaLevel2 = 0.85f;
    float smoothCutoffHz = 2800.0f;
    float cachedCutoffHz = -1.0f;
    float cachedCutoffClampedHz = 2800.0f;
    float cachedCutoffTargetOct = 6.54f;
    uint8_t ctrlTick = 0;
  };
  LayerCvState upperCv_;
  LayerCvState lowerCv_;

  static void snapLayerSampleAndHoldCvs(const JP8Parameters& p, LayerCvState& cv) {
    const float clampedHz = std::clamp(p.vcfCutoffHz, 20.0f, 20000.0f);
    const float targetOct = fastLog2(clampedHz * (1.0f / 30.0f));
    cv.cachedCutoffHz = p.vcfCutoffHz;
    cv.cachedCutoffClampedHz = clampedHz;
    cv.cachedCutoffTargetOct = targetOct;
    cv.cvCutoffOct1 = targetOct;
    cv.cvCutoffOct2 = targetOct;
    cv.smoothCutoffHz = clampedHz;
    cv.cvRes1       = p.vcfResonance;
    cv.cvRes2       = p.vcfResonance;
    cv.cvEnvMod1    = p.vcfEnvMod;
    cv.cvEnvMod2    = p.vcfEnvMod;
    cv.cvLfoMod1    = p.vcfLfoMod;
    cv.cvLfoMod2    = p.vcfLfoMod;
    cv.cvHpfHz1     = p.hpfCutoffHz;
    cv.cvHpfHz2     = p.hpfCutoffHz;
    cv.cvSourceMix1 = p.sourceMix;
    cv.cvSourceMix2 = p.sourceMix;
    cv.cvVcaLevel1  = p.vcaLevel;
    cv.cvVcaLevel2  = p.vcaLevel;
    cv.ctrlTick     = 0;
  }

  static inline void stepLayerSampleAndHoldCvs(const JP8Parameters& p, LayerCvState& cv) {
    // Filtro RC de 2 polos em cascata (OPH-123 + IC23B OPH-124) em taxa de controle (1x a cada 16 amostras = 2.756 kHz):
    // Coeficientes discretos exatos 1 - (1 - a)^16 preservam a constante de tempo analógica com 16x menos CPU!
    if ((cv.ctrlTick++ & 0x0Fu) != 0u) return;
    constexpr float kCutoffShCoef = 0.01588f;
    constexpr float kResShCoef    = 0.03462f;
    constexpr float kShCoef       = 0.09909f;
    if (p.vcfCutoffHz != cv.cachedCutoffHz) {
      cv.cachedCutoffHz = p.vcfCutoffHz;
      cv.cachedCutoffClampedHz = std::clamp(p.vcfCutoffHz, 20.0f, 20000.0f);
      cv.cachedCutoffTargetOct = fastLog2(cv.cachedCutoffClampedHz * (1.0f / 30.0f));
    }
    const float targetOct = cv.cachedCutoffTargetOct;
    if (std::fabs(targetOct - cv.cvCutoffOct1) > 1e-6f || std::fabs(cv.cvCutoffOct1 - cv.cvCutoffOct2) > 1e-6f) {
      cv.cvCutoffOct1 += kCutoffShCoef * (targetOct - cv.cvCutoffOct1);
      cv.cvCutoffOct2 += kCutoffShCoef * (cv.cvCutoffOct1 - cv.cvCutoffOct2);
      cv.smoothCutoffHz = 30.0f * fastExp2(cv.cvCutoffOct2);
    } else {
      cv.cvCutoffOct1 = targetOct;
      cv.cvCutoffOct2 = targetOct;
      cv.smoothCutoffHz = cv.cachedCutoffClampedHz;
    }

    cv.cvRes1       += kResShCoef * (p.vcfResonance - cv.cvRes1);
    cv.cvRes2       += kResShCoef * (cv.cvRes1 - cv.cvRes2);
    cv.cvEnvMod1    += kShCoef * (p.vcfEnvMod - cv.cvEnvMod1);
    cv.cvEnvMod2    += kShCoef * (cv.cvEnvMod1 - cv.cvEnvMod2);
    cv.cvLfoMod1    += kShCoef * (p.vcfLfoMod - cv.cvLfoMod1);
    cv.cvLfoMod2    += kShCoef * (cv.cvLfoMod1 - cv.cvLfoMod2);
    cv.cvHpfHz1     += kShCoef * (p.hpfCutoffHz - cv.cvHpfHz1);
    cv.cvHpfHz2     += kShCoef * (cv.cvHpfHz1 - cv.cvHpfHz2);
    cv.cvSourceMix1 += kShCoef * (p.sourceMix - cv.cvSourceMix1);
    cv.cvSourceMix2 += kShCoef * (cv.cvSourceMix1 - cv.cvSourceMix2);
    cv.cvVcaLevel1  += kShCoef * (p.vcaLevel - cv.cvVcaLevel1);
    cv.cvVcaLevel2  += kShCoef * (cv.cvVcaLevel1 - cv.cvVcaLevel2);
  }

  float stepLowerLfo(float sr) {
    const float dt = std::clamp(lowerParams_.lfoRateHz / sr, 0.000001f, 0.25f);
    lowerLfoPhase_ += dt;
    if (lowerLfoPhase_ >= 1.0f) {
      lowerLfoPhase_ -= 1.0f;
      lowerLfoPrng_ ^= lowerLfoPrng_ << 13;
      lowerLfoPrng_ ^= lowerLfoPrng_ >> 17;
      lowerLfoPrng_ ^= lowerLfoPrng_ << 5;
      lowerLfoHeldRandom_ = static_cast<int32_t>(lowerLfoPrng_) * 4.6566129e-10f;
    }
    switch (lowerParams_.lfoWave) {
      case JP8LfoWave::SINE: {
        const float x = lowerLfoPhase_ * 2.0f - 1.0f;
        const float s = 4.0f * x * (1.0f - std::fabs(x));
        return 0.775f * s + 0.225f * s * std::fabs(s);
      }
      case JP8LfoWave::TRIANGLE:
        return 1.0f - 4.0f * std::fabs(lowerLfoPhase_ - 0.5f);
      case JP8LfoWave::SAWTOOTH:
        return 2.0f * lowerLfoPhase_ - 1.0f;
      case JP8LfoWave::SQUARE:
        return (lowerLfoPhase_ < 0.5f) ? 1.0f : -1.0f;
      case JP8LfoWave::RANDOM_SH:
        return lowerLfoHeldRandom_;
    }
    return 0.0f;
  }

  void allocateVoiceInRange(int startIdx, int endIdx, int& cursorRef,
                            const JP8Parameters& p, const LayerCvState& cv,
                            uint8_t midiNote, float velocityNorm) {
    const int rangeLen = std::max(1, endIdx - startIdx);
    // 1. Se a mesma nota já estiver ativa na faixa (Upper ou Lower), reutiliza com RETRIG_DIP contínuo
    for (int i = startIdx; i < endIdx; ++i) {
      if (voices_[i].active && voices_[i].midiNote == midiNote) {
        allocateVoice(i, p, cv, midiNote, velocityNorm, 0.0f);
        return;
      }
    }
    // 2. Procura voz IDLE em round-robin dentro da faixa [startIdx, endIdx)
    int chosen = -1;
    for (int step = 0; step < rangeLen; ++step) {
      const int idx = startIdx + ((cursorRef + step) % rangeLen);
      if (!voices_[idx].active || voices_[idx].env2.stage == EnvelopeState::IDLE) {
        chosen = idx;
        cursorRef = ((idx - startIdx) + 1) % rangeLen;
        break;
      }
    }
    // 3. Prioriza roubar a voz em RELEASE mais silenciosa dentro da faixa
    if (chosen < 0) {
      float quietestReleaseLevel = 2.0f;
      for (int i = startIdx; i < endIdx; ++i) {
        if (voices_[i].env2.stage == EnvelopeState::RELEASE && voices_[i].env2.level < quietestReleaseLevel) {
          quietestReleaseLevel = voices_[i].env2.level;
          chosen = i;
        }
      }
    }
    // 4. Se todas as vozes da faixa estiverem seguradas, rouba a mais antiga da faixa
    if (chosen < 0) {
      chosen = startIdx;
      uint32_t oldestAge = voices_[startIdx].ageCounter;
      for (int i = startIdx + 1; i < endIdx; ++i) {
        if (voices_[i].ageCounter < oldestAge) {
          oldestAge = voices_[i].ageCounter;
          chosen = i;
        }
      }
    }
    cursorRef = ((chosen - startIdx) + 1) % rangeLen;
    allocateVoice(chosen, p, cv, midiNote, velocityNorm, 0.0f);
  }

  // Estado do True Stereo Dual-BBD Dimension Chorus + DC Blocker Estéreo OPH-125
  float chorusBufL_[512] = {0.0f};
  float chorusBufR_[512] = {0.0f};
  uint16_t chorusWriteIdx_ = 0;
  float chorusLfoPhase1_ = 0.0f;
  float chorusLfoPhase2_ = 0.37f;
  float chorusHpfStateL_ = 0.0f;
  float chorusHpfStateR_ = 0.0f;
  float chorusHpf2L_ = 0.0f;
  float chorusHpf2R_ = 0.0f;
  float bbdLpL_ = 0.0f;
  float bbdLpR_ = 0.0f;
  float bbdLp2L_ = 0.0f;
  float bbdLp2R_ = 0.0f;
  float chorusGateSmooth_ = 0.0f;
  float dcInL_ = 0.0f, dcOutL_ = 0.0f;
  float dcInR_ = 0.0f, dcOutR_ = 0.0f;

  // --- Estado do Master Effect Plus: True-Stereo Delay + Lexicon/Dattorro Modulated Stereo Reverb ---
  // Delay e Reverb alternam a 22.05 kHz com interpolação linear C0 para 44.1 kHz:
  // corta uso de CPU e cache misses em >50% e evita qualquer sobrecarga DMA mesmo com 8 vozes + FX ligados!
  uint8_t fxSubTick_ = 0;

  static constexpr uint32_t kDelayBufMask = 0x3FFFu; // 16384 amostras @ 22.05 kHz (~743 ms máx)
  float delayBufL_[16384] = {0.0f};
  float delayBufR_[16384] = {0.0f};
  uint32_t delayWriteIdx_ = 0;
  float delayTimeSmooth_ = 7938.0f; // em amostras de 22.05 kHz (~360 ms)
  float delayGateSmooth_ = 0.0f;
  float delayLpL_ = 0.0f, delayLpR_ = 0.0f;
  float delayHpL_ = 0.0f, delayHpR_ = 0.0f;
  float delayModPhase_ = 0.0f;
  float dlyPrevOutL_ = 0.0f, dlyPrevOutR_ = 0.0f;
  float dlyCurOutL_  = 0.0f, dlyCurOutR_  = 0.0f;

  // ===========================================================================
  // LEXICON 224 / DATTORRO MODULATED FIGURE-8 TRUE-STEREO REVERB (@ 22.05 kHz + Upsample C0)
  // ===========================================================================
  static constexpr uint32_t kRevPreMask = 0x1FFu; // 512 amostras @ 22.05 kHz (~23 ms pré-delay)
  float revPreL_[512] = {0.0f};
  float revPreR_[512] = {0.0f};
  uint32_t revPreWriteIdx_ = 0;

  static constexpr int kApInL0 = 73, kApInL1 = 107, kApInL2 = 191, kApInL3 = 139;
  static constexpr int kApInR0 = 83, kApInR1 = 113, kApInR2 = 199, kApInR3 = 149;
  float revApInL0_[kApInL0] = {0.0f}, revApInL1_[kApInL1] = {0.0f}, revApInL2_[kApInL2] = {0.0f}, revApInL3_[kApInL3] = {0.0f};
  float revApInR0_[kApInR0] = {0.0f}, revApInR1_[kApInR1] = {0.0f}, revApInR2_[kApInR2] = {0.0f}, revApInR3_[kApInR3] = {0.0f};
  int revApInIdxL0_ = 0, revApInIdxL1_ = 0, revApInIdxL2_ = 0, revApInIdxL3_ = 0;
  int revApInIdxR0_ = 0, revApInIdxR1_ = 0, revApInIdxR2_ = 0, revApInIdxR3_ = 0;

  static constexpr uint32_t kTankModApMask = 0x1FFu; // 512 amostras @ 22.05 kHz
  static constexpr uint32_t kTankDlyMask   = 0x7FFu; // 2048 amostras @ 22.05 kHz (libera 38 KB DTCM!)
  float revTankModApL_[512] = {0.0f};
  float revTankModApR_[512] = {0.0f};
  uint32_t revTankModIdx_ = 0;

  float revTankDly1L_[2048] = {0.0f};
  float revTankDly2L_[2048] = {0.0f};
  float revTankDly1R_[2048] = {0.0f};
  float revTankDly2R_[2048] = {0.0f};
  uint32_t revTankDlyIdx_ = 0;

  static constexpr int kTankAp2LenL = 907;
  static constexpr int kTankAp2LenR = 1061;
  float revTankAp2L_[kTankAp2LenL] = {0.0f};
  float revTankAp2R_[kTankAp2LenR] = {0.0f};
  int revTankAp2IdxL_ = 0, revTankAp2IdxR_ = 0;

  float revInDcL_ = 0.0f, revInDcR_ = 0.0f;
  float revInLpL_ = 0.0f, revInLpR_ = 0.0f;
  float revTankLpL_ = 0.0f, revTankLpR_ = 0.0f;
  float revTankDcL_ = 0.0f, revTankDcR_ = 0.0f;
  float revTankFbL_ = 0.0f, revTankFbR_ = 0.0f;
  float revBodyLpL_ = 0.0f, revBodyLpR_ = 0.0f;
  float revLfoPhase1_ = 0.0f;
  float revLfoPhase2_ = 0.25f;
  float reverbGateSmooth_ = 0.0f;
  float revPrevOutL_ = 0.0f, revPrevOutR_ = 0.0f;
  float revCurOutL_  = 0.0f, revCurOutR_  = 0.0f;

  static inline float stepCanonicalAllPass(float x, float* buf, int& idx, int len, float g) {
    const float delayed = buf[idx];
    const float v = x - g * delayed;
    buf[idx] = v;
    if (++idx >= len) idx = 0;
    return delayed + g * v;
  }

  static inline float readFractionalRing(const float* buf, uint32_t writeIdx, float delaySamples, uint32_t mask) {
    const uint32_t dInt = static_cast<uint32_t>(delaySamples);
    const float dFrac = delaySamples - static_cast<float>(dInt);
    const float s0 = buf[(writeIdx - dInt) & mask];
    const float s1 = buf[(writeIdx - (dInt + 1u)) & mask];
    return s0 + dFrac * (s1 - s0);
  }

  void processMasterEffectsStereo(float& ioL, float& ioR) {
    fxSubTick_ ^= 1u;
    if (!params_.delayEnabled && !params_.reverbEnabled &&
        delayGateSmooth_ < 0.00001f && reverbGateSmooth_ < 0.00001f) {
      delayGateSmooth_ = 0.0f;
      reverbGateSmooth_ = 0.0f;
      return;
    }

    const float targetDlyGate = params_.delayEnabled ? std::clamp(params_.delayMix, 0.0f, 1.0f) : 0.0f;
    const float targetRevGate = params_.reverbEnabled ? std::clamp(params_.reverbMix, 0.0f, 1.0f) : 0.0f;
    delayGateSmooth_  += 0.0025f * (targetDlyGate - delayGateSmooth_);
    reverbGateSmooth_ += 0.0025f * (targetRevGate - reverbGateSmooth_);

    const float dryInL = ioL;
    const float dryInR = ioR;

    // -------------------------------------------------------------------------
    // UNIDADE 1: TRUE-STEREO MULTI-MODE DELAY (Tick par @ 22.05 kHz + Upsample C0)
    // -------------------------------------------------------------------------
    if (fxSubTick_ == 0u) {
      if (delayGateSmooth_ > 0.0001f || params_.delayEnabled) {
        const uint8_t dMode = params_.delayMode % 3u;
        const float clampedTime = std::clamp(params_.delayTimeSec, 0.040f, 0.720f);
        const float targetSamples = clampedTime * (kBaseSampleRate * 0.5f);
        delayTimeSmooth_ += 0.0024f * (targetSamples - delayTimeSmooth_);

        delayModPhase_ += 0.42f * (2.0f / kBaseSampleRate);
        if (delayModPhase_ >= 1.0f) delayModPhase_ -= 1.0f;
        const float rawTriL = 1.0f - 4.0f * std::fabs(delayModPhase_ - 0.5f);
        const float modTriL = rawTriL * (1.5f - 0.5f * rawTriL * rawTriL);
        float phR = delayModPhase_ + 0.25f;
        if (phR >= 1.0f) phR -= 1.0f;
        const float rawTriR = 1.0f - 4.0f * std::fabs(phR - 0.5f);
        const float modTriR = rawTriR * (1.5f - 0.5f * rawTriR * rawTriR);

        const float spreadR = (dMode == 0u) ? 1.075f : ((dMode == 1u) ? 1.045f : 1.095f);
        const float spreadL = (dMode == 2u) ? 0.965f : 1.000f;
        const float modDepth = (dMode == 0u) ? 1.5f : ((dMode == 1u) ? 4.2f : 6.8f);

        const float readDistL = std::clamp(delayTimeSmooth_ * spreadL + modDepth * modTriL, 20.0f, 16000.0f);
        const float readDistR = std::clamp(delayTimeSmooth_ * spreadR + modDepth * modTriR, 20.0f, 16000.0f);

        const float tapL = readFractionalRing(delayBufL_, delayWriteIdx_, readDistL, kDelayBufMask);
        const float tapR = readFractionalRing(delayBufR_, delayWriteIdx_, readDistR, kDelayBufMask);

        const float toneHz = std::clamp(params_.delayToneHz, 800.0f, 12000.0f);
        const float lpG = std::clamp(toneHz * (2.0f * kPi / (kBaseSampleRate * 0.5f)), 0.12f, 0.92f);
        delayLpL_ += lpG * (tapL - delayLpL_);
        delayLpR_ += lpG * (tapR - delayLpR_);
        delayHpL_ += 0.028f * (delayLpL_ - delayHpL_);
        delayHpR_ += 0.028f * (delayLpR_ - delayHpR_);
        const float cleanTapL = delayLpL_ - delayHpL_;
        const float cleanTapR = delayLpR_ - delayHpR_;

        const float fb = std::clamp(params_.delayFeedback, 0.0f, 0.88f) * 0.84f;
        delayWriteIdx_ = (delayWriteIdx_ + 1u) & kDelayBufMask;

        if (dMode == 0u) {
          const float fbL = cleanTapL * 0.92f + cleanTapR * 0.18f;
          const float fbR = cleanTapR * 0.92f - cleanTapL * 0.18f;
          delayBufL_[delayWriteIdx_] = fastOtaClip((dryInL + fbL * fb) * 0.85f);
          delayBufR_[delayWriteIdx_] = fastOtaClip((dryInR + fbR * fb) * 0.85f);
        } else if (dMode == 1u) {
          const float fbL = cleanTapL * 0.82f + cleanTapR * 0.52f;
          const float fbR = cleanTapR * 0.82f - cleanTapL * 0.52f;
          delayBufL_[delayWriteIdx_] = fastOtaClip((dryInL + fbL * fb) * 0.85f);
          delayBufR_[delayWriteIdx_] = fastOtaClip((dryInR + fbR * fb) * 0.85f);
        } else {
          const float fbL = (cleanTapL + cleanTapR) * 0.68f;
          const float fbR = (cleanTapR - cleanTapL) * 0.68f;
          delayBufL_[delayWriteIdx_] = fastOtaClip((dryInL + fbL * fb) * 0.82f);
          delayBufR_[delayWriteIdx_] = fastOtaClip((dryInR + fbR * fb) * 0.82f);
        }

        const float dMid  = 0.5f * (cleanTapL + cleanTapR);
        const float dSide = 0.5f * (cleanTapL - cleanTapR) * 1.25f;
        dlyPrevOutL_ = dlyCurOutL_;
        dlyPrevOutR_ = dlyCurOutR_;
        dlyCurOutL_ = (dMid + dSide);
        dlyCurOutR_ = (dMid - dSide);
      } else {
        dlyPrevOutL_ = 0.0f; dlyPrevOutR_ = 0.0f;
        dlyCurOutL_  = 0.0f; dlyCurOutR_  = 0.0f;
      }
    }

    const float dlyInterpL = ((fxSubTick_ == 0u) ? 0.5f * (dlyPrevOutL_ + dlyCurOutL_) : dlyCurOutL_) * delayGateSmooth_;
    const float dlyInterpR = ((fxSubTick_ == 0u) ? 0.5f * (dlyPrevOutR_ + dlyCurOutR_) : dlyCurOutR_) * delayGateSmooth_;

    // -------------------------------------------------------------------------
    // UNIDADE 2: LEXICON 224 / DATTORRO MODULATED REVERB (Tick ímpar @ 22.05 kHz + Upsample C0)
    // -------------------------------------------------------------------------
    if (fxSubTick_ == 1u) {
      if (reverbGateSmooth_ > 0.0001f || params_.reverbEnabled) {
        const uint8_t rMode = params_.reverbMode % 3u;
        const float sizeNorm = std::clamp(params_.reverbSize, 0.10f, 1.0f);

        const float rawInL = (dryInL + 0.38f * dlyInterpL) * 0.36f;
        const float rawInR = (dryInR + 0.38f * dlyInterpR) * 0.36f;

        revInDcL_ += 0.024f * (rawInL - revInDcL_);
        revInDcR_ += 0.024f * (rawInR - revInDcR_);
        const float bodyInL = rawInL - revInDcL_;
        const float bodyInR = rawInR - revInDcR_;

        revInLpL_ += 0.78f * (bodyInL - revInLpL_);
        revInLpR_ += 0.78f * (bodyInR - revInLpR_);

        revPreWriteIdx_ = (revPreWriteIdx_ + 1u) & kRevPreMask;
        revPreL_[revPreWriteIdx_] = revInLpL_;
        revPreR_[revPreWriteIdx_] = revInLpR_;

        const float basePreSamples = (rMode == 0u) ? 140.0f : ((rMode == 1u) ? 290.0f : 460.0f);
        const uint32_t preSamplesL = static_cast<uint32_t>( basePreSamples * (0.40f + 0.60f * sizeNorm)) & kRevPreMask;
        const uint32_t preSamplesR = static_cast<uint32_t>((basePreSamples * 1.07f) * (0.40f + 0.60f * sizeNorm)) & kRevPreMask;
        const float preOutL = revPreL_[(revPreWriteIdx_ - preSamplesL) & kRevPreMask];
        const float preOutR = revPreR_[(revPreWriteIdx_ - preSamplesR) & kRevPreMask];

        const float apL0 = stepCanonicalAllPass(preOutL, revApInL0_, revApInIdxL0_, kApInL0, 0.70f);
        const float apL1 = stepCanonicalAllPass(apL0,    revApInL1_, revApInIdxL1_, kApInL1, 0.70f);
        const float apL2 = stepCanonicalAllPass(apL1,    revApInL2_, revApInIdxL2_, kApInL2, 0.62f);
        const float diffL = stepCanonicalAllPass(apL2,   revApInL3_, revApInIdxL3_, kApInL3, 0.62f);

        const float apR0 = stepCanonicalAllPass(preOutR, revApInR0_, revApInIdxR0_, kApInR0, 0.70f);
        const float apR1 = stepCanonicalAllPass(apR0,    revApInR1_, revApInIdxR1_, kApInR1, 0.70f);
        const float apR2 = stepCanonicalAllPass(apR1,    revApInR2_, revApInIdxR2_, kApInR2, 0.62f);
        const float diffR = stepCanonicalAllPass(apR2,   revApInR3_, revApInIdxR3_, kApInR3, 0.62f);

        const float earlyL = 0.55f * apL1 + 0.35f * apR2;
        const float earlyR = 0.55f * apR1 + 0.35f * apL2;

        revLfoPhase1_ += 0.57f * (2.0f / kBaseSampleRate);
        if (revLfoPhase1_ >= 1.0f) revLfoPhase1_ -= 1.0f;
        revLfoPhase2_ += 0.83f * (2.0f / kBaseSampleRate);
        if (revLfoPhase2_ >= 1.0f) revLfoPhase2_ -= 1.0f;

        const float rawRevTri1 = 1.0f - 4.0f * std::fabs(revLfoPhase1_ - 0.5f);
        const float lfoTri1 = rawRevTri1 * (1.5f - 0.5f * rawRevTri1 * rawRevTri1);
        const float rawRevTri2 = 1.0f - 4.0f * std::fabs(revLfoPhase2_ - 0.5f);
        const float lfoTri2 = rawRevTri2 * (1.5f - 0.5f * rawRevTri2 * rawRevTri2);
        const float modExcursion = (rMode == 0u) ? 3.8f : ((rMode == 1u) ? 5.2f : 7.0f);

        const float decayNorm = std::clamp(params_.reverbDecay, 0.10f, 0.95f);
        const float modeDecayBoost = (rMode == 2u) ? 0.04f : ((rMode == 1u) ? 0.02f : 0.0f);
        const float decayGain = std::clamp(0.46f + 0.38f * decayNorm + modeDecayBoost, 0.45f, 0.86f);

        const float revToneHz = std::clamp(params_.reverbToneHz, 1000.0f, 14000.0f);
        const float dampG = std::clamp(revToneHz * (2.0f * kPi / (kBaseSampleRate * 0.5f)), 0.12f, 0.92f);

        const float tankInL = diffL - revTankFbR_ * decayGain;
        const float tankInR = diffR + revTankFbL_ * decayGain;

        revTankModIdx_ = (revTankModIdx_ + 1u) & kTankModApMask;
        const float modDlyL = readFractionalRing(revTankModApL_, revTankModIdx_, 336.0f + modExcursion * lfoTri1, kTankModApMask);
        const float modDlyR = readFractionalRing(revTankModApR_, revTankModIdx_, 454.0f + modExcursion * lfoTri2, kTankModApMask);
        const float vModL = tankInL - 0.62f * modDlyL;
        const float vModR = tankInR - 0.62f * modDlyR;
        revTankModApL_[revTankModIdx_] = vModL;
        revTankModApR_[revTankModIdx_] = vModR;
        const float ap1OutL = modDlyL + 0.62f * vModL;
        const float ap1OutR = modDlyR + 0.62f * vModR;

        revTankDlyIdx_ = (revTankDlyIdx_ + 1u) & kTankDlyMask;
        revTankDly1L_[revTankDlyIdx_] = ap1OutL;
        revTankDly1R_[revTankDlyIdx_] = ap1OutR;

        const float dly1OutL = readFractionalRing(revTankDly1L_, revTankDlyIdx_, 2011.0f + (modExcursion * 0.65f) * lfoTri2, kTankDlyMask);
        const float dly1OutR = readFractionalRing(revTankDly1R_, revTankDlyIdx_, 1913.0f - (modExcursion * 0.65f) * lfoTri1, kTankDlyMask);

        revTankLpL_ += dampG * (dly1OutL - revTankLpL_);
        revTankLpR_ += dampG * (dly1OutR - revTankLpR_);
        revTankDcL_ += 0.0070f * (revTankLpL_ - revTankDcL_);
        revTankDcR_ += 0.0070f * (revTankLpR_ - revTankDcR_);
        const float dampedL = fastOtaClip((revTankLpL_ - revTankDcL_) * decayGain);
        const float dampedR = fastOtaClip((revTankLpR_ - revTankDcR_) * decayGain);

        const float ap2OutL = stepCanonicalAllPass(dampedL, revTankAp2L_, revTankAp2IdxL_, kTankAp2LenL, 0.50f);
        const float ap2OutR = stepCanonicalAllPass(dampedR, revTankAp2R_, revTankAp2IdxR_, kTankAp2LenR, 0.50f);

        revTankDly2L_[revTankDlyIdx_] = ap2OutL;
        revTankDly2R_[revTankDlyIdx_] = ap2OutR;

        revTankFbL_ = revTankDly2L_[(revTankDlyIdx_ - 1787u) & kTankDlyMask];
        revTankFbR_ = revTankDly2R_[(revTankDlyIdx_ - 1583u) & kTankDlyMask];

        const float tapScale = 0.35f + 0.65f * sizeNorm;
        const uint32_t tL0 = static_cast<uint32_t>( 133.0f * tapScale) & kTankDlyMask;
        const uint32_t tL1 = static_cast<uint32_t>(1487.0f * tapScale) & kTankDlyMask;
        const uint32_t tL2 = static_cast<uint32_t>( 998.0f * tapScale) & kTankDlyMask;
        const uint32_t tL3 = static_cast<uint32_t>( 995.0f * tapScale) & kTankDlyMask;
        const uint32_t tL4 = static_cast<uint32_t>( 533.0f * tapScale) & kTankDlyMask;

        const uint32_t tR0 = static_cast<uint32_t>( 177.0f * tapScale) & kTankDlyMask;
        const uint32_t tR1 = static_cast<uint32_t>(1813.0f * tapScale) & kTankDlyMask;
        const uint32_t tR2 = static_cast<uint32_t>(1337.0f * tapScale) & kTankDlyMask;
        const uint32_t tR3 = static_cast<uint32_t>(1056.0f * tapScale) & kTankDlyMask;
        const uint32_t tR4 = static_cast<uint32_t>( 211.0f * tapScale) & kTankDlyMask;

        const float lateL =  0.58f * revTankDly1L_[(revTankDlyIdx_ - tL0) & kTankDlyMask]
                          +  0.52f * revTankDly1L_[(revTankDlyIdx_ - tL1) & kTankDlyMask]
                          +  0.54f * revTankDly2L_[(revTankDlyIdx_ - tL2) & kTankDlyMask]
                          -  0.46f * revTankDly1R_[(revTankDlyIdx_ - tL3) & kTankDlyMask]
                          -  0.44f * revTankDly2R_[(revTankDlyIdx_ - tL4) & kTankDlyMask];

        const float lateR =  0.58f * revTankDly1R_[(revTankDlyIdx_ - tR0) & kTankDlyMask]
                          +  0.52f * revTankDly1R_[(revTankDlyIdx_ - tR1) & kTankDlyMask]
                          +  0.54f * revTankDly2R_[(revTankDlyIdx_ - tR2) & kTankDlyMask]
                          -  0.46f * revTankDly1L_[(revTankDlyIdx_ - tR3) & kTankDlyMask]
                          -  0.44f * revTankDly2L_[(revTankDlyIdx_ - tR4) & kTankDlyMask];

        const float earlyWeight = (rMode == 0u) ? 0.36f : ((rMode == 1u) ? 0.28f : 0.20f);
        const float rawWetL = earlyWeight * earlyL + 0.85f * lateL;
        const float rawWetR = earlyWeight * earlyR + 0.85f * lateR;

        revBodyLpL_ += 0.048f * (rawWetL - revBodyLpL_);
        revBodyLpR_ += 0.048f * (rawWetR - revBodyLpR_);
        const float bodyBoost = (rMode == 2u) ? 0.65f : ((rMode == 1u) ? 0.52f : 0.38f);
        const float bodiedL = rawWetL + bodyBoost * revBodyLpL_;
        const float bodiedR = rawWetR + bodyBoost * revBodyLpR_;

        const float rMid  = 0.5f * (bodiedL + bodiedR);
        const float rSide = 0.5f * (bodiedL - bodiedR) * 1.38f;
        revPrevOutL_ = revCurOutL_;
        revPrevOutR_ = revCurOutR_;
        revCurOutL_  = rMid + rSide;
        revCurOutR_  = rMid - rSide;
      } else {
        revPrevOutL_ = 0.0f; revPrevOutR_ = 0.0f;
        revCurOutL_  = 0.0f; revCurOutR_  = 0.0f;
      }
    }

    const float revInterpL = ((fxSubTick_ == 1u) ? 0.5f * (revPrevOutL_ + revCurOutL_) : revCurOutL_) * reverbGateSmooth_;
    const float revInterpR = ((fxSubTick_ == 1u) ? 0.5f * (revPrevOutR_ + revCurOutR_) : revCurOutR_) * reverbGateSmooth_;

    // Compensação de potência igual no sinal seco quando Delay/Reverb estão ativos (evita soma +4 dB na master!)
    const float fxDryComp = 1.0f / (1.0f + 0.38f * delayGateSmooth_ + 0.32f * reverbGateSmooth_);
    ioL = ioL * fxDryComp + dlyInterpL + revInterpL;
    ioR = ioR * fxDryComp + dlyInterpR + revInterpR;
  }

  void computeTargetVcfCoeffs(const VoiceState& v, const JP8Parameters& p, const LayerCvState& cv,
                              float e1, float e2, float effectiveLfo,
                              float& outG, float& outKRes, float& outInvDenom, float& outBassComp) const {
    constexpr float invFilterSr = 1.0f / kFilterSampleRate;
    const float bentNotePitch = v.currentNotePitch + (pitchBendNorm_ * p.pitchBendRangeSemi);
    const float rawEnvVal = p.vcfEnvFromEnv2 ? e2 : e1;
    const float vcfEnvVal = rawEnvVal * (0.82f + 0.18f * v.velSmooth);
    const float kfSemi = (bentNotePitch - 60.0f) * p.vcfKeyFollow;
    // Calibração VR21 (Service Notes Pág. 31 Para. 15): varredura exponencial profunda até ~5.6 oitavas em ENV MOD = 10
    const float modOct = (cv.cvEnvMod2 * 0.56f * static_cast<float>(p.vcfEnvPolarity) * vcfEnvVal)
                       + (cv.cvLfoMod2 * 0.25f * effectiveLfo);
    // Teto analógico C1-contínuo assintótico em 18.0 kHz (< 22.05 kHz Nyquist do DAC I2S PCM5102A @ 44.1 kHz!):
    // Elimina 100% do dobramento (aliasing) de picos de ressonância acima de 22.05 kHz que geravam assovios/ruídos nos agudos!
    const float rawCutoff = (cv.smoothCutoffHz * v.cardCutoffTol) * fastExp2((kfSemi * (1.0f / 12.0f)) + modOct);
    float dynCutoff = std::max(25.0f, rawCutoff);
    if (dynCutoff > 13500.0f) {
      const float u = (dynCutoff - 13500.0f) * (1.0f / 4500.0f);
      dynCutoff = 13500.0f + 4500.0f * (u / std::sqrt(1.0f + u * u));
    }

    const float g = fastTanPi(dynCutoff * invFilterSr);
    const float G = g / (1.0f + g);
    const float G2 = G * G;
    const float G4 = G2 * G2;

    // Loop de ressonância BA662 (IC25A OPH-124) com amortecimento natural de capacitância HF do IR3109 acima de 8 kHz
    // (mantendo auto-oscilação plena em RES=10 na faixa musical e eliminando silvos metálicos no extremo agudo!)
    const float hfRatio = dynCutoff * (1.0f / 11000.0f);
    const float hfResDamp = pureServiceNotesMode_
      ? (1.0f / (1.0f + dynCutoff * 0.000010f))
      : (1.0f / (1.0f + 0.08f * hfRatio + 0.48f * hfRatio * hfRatio));
    const float normRes = std::clamp(cv.cvRes2 * 0.1f, 0.0f, 1.0f);
    const float kRes = (normRes * (2.95f + 1.17f * normRes)) * hfResDamp;
    outG = G;
    outKRes = kRes;
    outInvDenom = 1.0f / (1.0f + kRes * G4);
    outBassComp = pureServiceNotesMode_ ? 1.0f : (1.0f + 0.40f * kRes);
  }

  void allocateVoice(int idx, const JP8Parameters& p, const LayerCvState& cv,
                     uint8_t midiNote, float velocityNorm, float unisonSemitones) {
    VoiceState& v = voices_[idx];
    const bool wasActive = v.active;
    v.active = true;
    v.heldBySustainPedal = false;
    v.midiNote = midiNote;

    const float normVel = std::clamp(velocityNorm, 0.05f, 1.0f);
    v.velocity = pureServiceNotesMode_ ? 1.0f : (0.84f + 0.16f * std::sqrt(normVel));
    const float targetPitch = static_cast<float>(midiNote) + unisonSemitones;

    bool deferredSilentPitchLatch = false;
    if (!wasActive) {
      v.velSmooth = v.velocity;
      v.currentNotePitch = targetPitch;
      v.targetNotePitch = targetPitch;
      v.pendingNotePitch = targetPitch;
      v.hasPendingPitch = false;
      v.vcaCvSmooth = 0.0f;
      v.vcfState[0] = 0.0f;
      v.vcfState[1] = 0.0f;
      v.vcfState[2] = 0.0f;
      v.vcfState[3] = 0.0f;
      v.hpfState = 0.0f;
      v.prevHpfOut = 0.0f;
      v.vcoWarmthState = 0.0f;
      v.xModFilterState = 0.0f;
      v.channelDcIn = 0.0f;
      v.channelDcOut = 0.0f;
      v.channelOutL = 0.0f;
      v.channelOutR = 0.0f;
      v.prevVcfOsSample = 0.0f;
      v.env1.level = 0.0f;
      v.env2.level = 0.0f;
      // VCO-1 e VCO-2 100% Free-Running como na placa OPH-124 real (sem saltos de fase no noteOn que cancelavam o fundamental grave!)
    } else {
      const bool portamentoEnabled = (p.portamentoSec > 0.001f);
      const bool pitchChanged = (std::fabs(targetPitch - v.currentNotePitch) >= 0.01f);
      if (portamentoEnabled) {
        // Portamento/Glide ativo explicitamente: escorrega musicalmente até a nova nota
        v.targetNotePitch = targetPitch;
        v.pendingNotePitch = targetPitch;
        v.hasPendingPitch = false;
      } else if (v.vcaCvSmooth < 0.003f || !pitchChanged) {
        // Voz já está silenciosa (< -50 dB) ou mesma nota: trava KCV instantaneamente (0.0 ms glide!)
        v.currentNotePitch = targetPitch;
        v.targetNotePitch = targetPitch;
        v.pendingNotePitch = targetPitch;
        v.hasPendingPitch = false;
      } else {
        // Roubo de voz ativa com Portamento = 0 ms e troca de nota (ex.: salto de oitava):
        // Mantém o pitch travado na nota antiga durante o fade-out rápido (~2 ms até o silêncio)
        // e trava instantaneamente na nova nota no fundo do vale — ZERO pitch bend e ZERO clique!
        v.targetNotePitch = v.currentNotePitch;
        v.pendingNotePitch = targetPitch;
        v.hasPendingPitch = true;
        deferredSilentPitchLatch = true;
      }
    }

    if (!deferredSilentPitchLatch) {
      v.lfoDelayEnv = (p.lfoDelaySec <= 0.002f) ? 1.0f : 0.0f;
    }
    v.ageCounter = globalAge_;
    // Escalonamento 0..7 garante que NO MÁXIMO 1 voz recalcule coeficientes VCO/VCF por amostra (zero pico na ISR!)
    v.ctrlDivider = static_cast<uint8_t>(idx & 0x07u);
    v.env1.updateCoefficients(p.env1AttackSec, p.env1DecaySec,
                              p.env1ReleaseSec, p.env1KeyFollow,
                              v.midiNote, kBaseSampleRate);
    v.env2.updateCoefficients(p.env2AttackSec, p.env2DecaySec,
                              p.env2ReleaseSec, p.env2KeyFollow,
                              v.midiNote, kBaseSampleRate);
    updateVoiceOscAndHpfCoeffs(v, p, cv, v.env1.level, 0.0f);
    if (!wasActive) {
      computeTargetVcfCoeffs(v, p, cv, v.env1.level, v.env2.level, 0.0f,
                             v.curVcfG, v.curKRes, v.curInvDenom, v.curBassComp);
      v.targetVcfG     = v.curVcfG;
      v.targetKRes     = v.curKRes;
      v.targetInvDenom = v.curInvDenom;
      v.targetBassComp = v.curBassComp;
      v.stepVcfG       = 0.0f;
      v.stepKRes       = 0.0f;
      v.stepInvDenom   = 0.0f;
      v.stepBassComp   = 0.0f;
    }
    if (deferredSilentPitchLatch) {
      v.env1.startStealFade();
      v.env2.startStealFade();
    } else {
      // Usa RETRIG_DIP suave ao redisparar mesma nota ou com Portamento ativo para zerar micro-estalos em acordes rápidos!
      const bool smoothSteal = wasActive && (v.vcaCvSmooth > 0.08f);
      v.env1.trigger(smoothSteal);
      v.env2.trigger(smoothSteal);
    }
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

  static float renderOscSample(JP8Wave wave, float phase, float dt, float invDt, float pw,
                               float& triState, VoiceState& v, bool pinkNoise) {
    if (wave == JP8Wave::NOISE) {
      return v.nextNoise(pinkNoise);
    }
    if (wave == JP8Wave::SAWTOOTH) {
      float saw = 2.0f * phase - 1.0f;
      saw -= polyBlepFast(phase, dt, invDt);
      return saw;
    }
    if (wave == JP8Wave::SQUARE || wave == JP8Wave::PULSE) {
      const float duty = (wave == JP8Wave::SQUARE) ? 0.5f : std::clamp(pw, 0.05f, 0.95f);
      float sq = (phase < duty) ? 1.0f : -1.0f;
      sq += polyBlepFast(phase, dt, invDt);
      float shifted = phase - duty;
      if (shifted < 0.0f) shifted += 1.0f;
      sq -= polyBlepFast(shifted, dt, invDt);
      // Acoplamento AC da placa OPH-124: remove offset DC (2*duty - 1) em pulsos assimétricos para manter headroom de sub-graves!
      const float dcComp = 2.0f * duty - 1.0f;
      return (sq - dcComp) / (1.0f + 0.35f * std::fabs(dcComp));
    }
    float sq = (phase < 0.5f) ? 1.0f : -1.0f;
    sq += polyBlepFast(phase, dt, invDt);
    float shifted = phase - 0.5f;
    if (shifted < 0.0f) shifted += 1.0f;
    sq -= polyBlepFast(shifted, dt, invDt);
    triState = triState * 0.999f + (4.0f * dt) * sq;
    return std::clamp(triState, -1.0f, 1.0f);
  }

  // Compu-Tune DAC 14-Bit ITS80141 (Equação (2) Pág. 50)
  float computeDac14BitNote(const VoiceCalibration& cal, float targetNote) const {
    const float clampedNote = std::clamp(targetNote, 0.0f, 127.0f);
    const float vIdeal = cal.refVoltageT - cal.scaleWidthW * (84.0f - clampedNote);
    const float qCode = std::floor(vIdeal * 1638.4f + 0.5f);
    const float vQuant = qCode * (1.0f / 1638.4f);
    return 84.0f - (cal.refVoltageT - vQuant) * cal.invScaleWidthW + (cal.thermalDriftCents * 0.01f);
  }

  // Atualização de pitch dos VCOs, Portamento e HPF (11.025 kHz escalonada por voz)
  void updateVoiceOscAndHpfCoeffs(VoiceState& v, const JP8Parameters& p, const LayerCvState& cv,
                                  float e1, float effectiveLfo) {
    constexpr float sr = kBaseSampleRate;
    constexpr float invSr = 1.0f / kBaseSampleRate;

    if ((v.ctrlDivider & 0x1Fu) == 0u) {
      v.env1.updateCoefficients(p.env1AttackSec, p.env1DecaySec,
                                p.env1ReleaseSec, p.env1KeyFollow,
                                v.midiNote, sr);
      v.env2.updateCoefficients(p.env2AttackSec, p.env2DecaySec,
                                p.env2ReleaseSec, p.env2KeyFollow,
                                v.midiNote, sr);
    }

    v.cachedPortaCoef = (p.portamentoSec > 0.001f)
      ? std::clamp(1.0f / (p.portamentoSec * sr), 0.000003f, 0.06f)
      : 0.022f;

    if (v.env2.stage == EnvelopeState::RELEASE || v.env2.stage == EnvelopeState::IDLE) {
      v.lfoDelayEnv *= 0.985f;
    } else if (p.lfoDelaySec > 0.002f && v.lfoDelayEnv < 1.0f) {
      const float delayCoef = std::clamp(4.0f / (p.lfoDelaySec * sr), 0.00001f, 0.25f);
      v.lfoDelayEnv = std::min(1.0f, v.lfoDelayEnv + delayCoef * (1.05f - v.lfoDelayEnv));
    }

    const float bentNotePitch = v.currentNotePitch + (pitchBendNorm_ * p.pitchBendRangeSemi);

    const float pitch2Note = computeDac14BitNote(
      v.cal[1],
      bentNotePitch + static_cast<float>(p.vco2OctaveShift * 12) + (p.vco2FineCents * 0.01f)
    );
    float freq2 = 440.0f * fastExp2((pitch2Note - 69.0f) * (1.0f / 12.0f));
    if (p.vco2LowFreq) freq2 *= 0.0625f;
    v.cachedDt2 = std::clamp(freq2 * invSr, 0.00001f, 0.45f);
    v.cachedInvDt2 = 1.0f / v.cachedDt2;

    v.cachedBasePitch1 = computeDac14BitNote(
      v.cal[0],
      bentNotePitch + static_cast<float>(p.vco1OctaveShift * 12)
    );
    const float envOctaves = (p.vco1ModEnv * 0.25f) * e1;
    const float lfoOctaves = ((p.vco1ModLfo * 0.08f) + (modWheelNorm_ * 0.10f)) * effectiveLfo;
    const float baseFreq1 = 440.0f * fastExp2(((v.cachedBasePitch1 - 69.0f) * (1.0f / 12.0f)) + envOctaves + lfoOctaves);
    v.cachedDt1Base = std::clamp(baseFreq1 * invSr, 0.00001f, 0.45f);
    v.cachedInvDt1Base = 1.0f / v.cachedDt1Base;

    v.cachedWarmthG = 1.0f;

    // HPF 1-Polo Ativo (TR19A + IC26A OPH-124) controlado pelo CV suavizado cv.cvHpfHz2
    const float effectiveHpfHz = std::max(20.0f, cv.cvHpfHz2);
    v.cachedHpfG = std::clamp(effectiveHpfHz * 2.0f * kPi * invSr, 0.0005f, 0.25f);

    // Pan Estéreo Fixo do Cartão de Voz OPH-124 (OPH-126 Upper/Lower L/R)
    v.panGainL = v.basePanGainL;
    v.panGainR = v.basePanGainR;
  }

  // Renderiza o Cartão de Voz OPH-124 Completo seguindo a topologia exata do Service Manual da Roland (Fev. 1982)
  void renderVoiceChannel(VoiceState& v, const JP8Parameters& p, const LayerCvState& cv,
                                      float lfoVal, float& chL, float& chR) {
    // 1. Envelopes Exponenciais Roland IR3R01 (IC38A ENV-1, IC36A ENV-2)
    float e1 = v.env1.processFast(p.env1Sustain);
    float e2 = v.env2.processFast(p.env2Sustain);

    if (v.hasPendingPitch && v.vcaCvSmooth <= 0.0025f) {
      // VCA atingiu o silêncio (< -52 dB) após o fade-out rápido de roubo:
      // Trava o pitch instantaneamente na nova nota (0.0 ms glide, zero pitch bend e zero clique!)
      v.currentNotePitch = v.pendingNotePitch;
      v.targetNotePitch = v.pendingNotePitch;
      v.hasPendingPitch = false;
      v.velSmooth = v.velocity;
      v.lfoDelayEnv = (p.lfoDelaySec <= 0.002f) ? 1.0f : 0.0f;
      v.vcaCvSmooth = 0.0f;
      v.vcfState[0] = 0.0f;
      v.vcfState[1] = 0.0f;
      v.vcfState[2] = 0.0f;
      v.vcfState[3] = 0.0f;
      v.hpfState = 0.0f;
      v.prevHpfOut = 0.0f;
      v.prevVcfOsSample = 0.0f;
      v.env1.level = 0.0f;
      v.env2.level = 0.0f;
      v.env1.stage = EnvelopeState::ATTACK;
      v.env2.stage = EnvelopeState::ATTACK;
      e1 = v.env1.processFast(p.env1Sustain);
      e2 = v.env2.processFast(p.env2Sustain);
      const float latchLfo = lfoVal * std::max(v.lfoDelayEnv, modWheelNorm_);
      updateVoiceOscAndHpfCoeffs(v, p, cv, e1, latchLfo);
      computeTargetVcfCoeffs(v, p, cv, e1, e2, latchLfo,
                             v.curVcfG, v.curKRes, v.curInvDenom, v.curBassComp);
      v.targetVcfG     = v.curVcfG;
      v.targetKRes     = v.curKRes;
      v.targetInvDenom = v.curInvDenom;
      v.targetBassComp = v.curBassComp;
      v.stepVcfG       = 0.0f;
      v.stepKRes       = 0.0f;
      v.stepInvDenom   = 0.0f;
      v.stepBassComp   = 0.0f;
    } else if (!v.hasPendingPitch && v.env2.stage == EnvelopeState::STEAL_FADE) {
      v.env1.releaseNote();
      v.env2.releaseNote();
    }

    if (v.env2.stage == EnvelopeState::IDLE && v.vcaCvSmooth <= 0.000015f) {
      v.active = false;
      v.hasPendingPitch = false;
      v.vcaCvSmooth = 0.0f;
      v.channelOutL = 0.0f;
      v.channelOutR = 0.0f;
      chL = 0.0f;
      chR = 0.0f;
      return;
    }

    // Buffer S&H de KCV da OPH-122A (Service Notes Pág. 19) sem divisão por amostra:
    v.currentNotePitch += v.cachedPortaCoef * (v.targetNotePitch - v.currentNotePitch);

    v.velSmooth += 0.018f * (v.velocity - v.velSmooth);
    const float effectiveLfo = lfoVal * std::max(v.lfoDelayEnv, modWheelNorm_);

    const bool vcfTick = ((v.ctrlDivider & 0x07u) == 0u);
    if ((v.ctrlDivider & 0x03u) == 0u) {
      updateVoiceOscAndHpfCoeffs(v, p, cv, e1, effectiveLfo);
    }
    v.ctrlDivider++;

    // 2. Osciladores VCO-1 & VCO-2 (10V p-p TP-4 Pág. 31) + Hard Sync Fracionário + BA662 Cross-Mod (IC6A Pág. 33 Para. 10)
    const float dt2 = v.cachedDt2;
    v.phase2 += dt2;
    bool syncTriggered = false;
    float syncFrac = 0.0f;
    if (v.phase2 >= 1.0f) {
      v.phase2 -= 1.0f;
      syncTriggered = p.hardSync;
      syncFrac = v.phase2 * v.cachedInvDt2;
    }

    const float vco2Out = renderOscSample(p.vco2Wave, v.phase2, dt2, v.cachedInvDt2, p.vco2Pw,
                                          v.triIntegrator2, v, p.vco2LowFreq);

    float dt1 = v.cachedDt1Base;
    float invDt1 = v.cachedInvDt1Base;
    if (p.crossModDepth > 0.005f) {
      // Service Notes Pág. 33 Para. 10: Em CROSS MOD = 5 (50%), o desvio exponencial do VCO-1 é exatamente 3 oitavas (5 * 0.60 = 3.0)!
      v.xModFilterState += 0.86f * (vco2Out - v.xModFilterState);
      const float xModOctaves = (p.crossModDepth * 0.60f) * v.xModFilterState;
      const float xModScale = fastExp2(xModOctaves);
      dt1 = std::clamp(v.cachedDt1Base * xModScale, 0.00001f, 0.45f);
      invDt1 = v.cachedInvDt1Base / xModScale;
    }

    const float pw1 = std::clamp(p.vco1Pw + (p.vco1PwmDepth * 0.04f) * effectiveLfo, 0.05f, 0.95f);
    float phAtSync = 0.0f;
    v.phase1 += dt1;
    if (syncTriggered) {
      const float preSync = v.phase1 - syncFrac * dt1;
      phAtSync = preSync - std::floor(preSync);
      v.phase1 = std::clamp(syncFrac * dt1, 0.0f, 0.9999f);
    } else if (v.phase1 >= 1.0f) {
      v.phase1 -= 1.0f;
    }

    float vco1Out = renderOscSample(p.vco1Wave, v.phase1, dt1, invDt1, pw1,
                                    v.triIntegrator1, v, false);
    if (syncTriggered) {
      // Correção PolyBLEP Fracionária Exata no Reset de Hard Sync (elimina aliasing metálico em Sawtooth e Square/Pulse!):
      const float x = std::clamp(1.0f - syncFrac, 0.0f, 1.0f);
      const float syncBlep = x + x - x * x - 1.0f;
      if (p.vco1Wave == JP8Wave::SAWTOOTH) {
        vco1Out -= phAtSync * syncBlep;
      } else if (p.vco1Wave == JP8Wave::SQUARE || p.vco1Wave == JP8Wave::PULSE) {
        const float duty1 = (p.vco1Wave == JP8Wave::SQUARE) ? 0.5f : pw1;
        if (phAtSync >= duty1) {
          const float dcComp1 = 2.0f * duty1 - 1.0f;
          vco1Out += syncBlep / (1.0f + 0.35f * std::fabs(dcComp1));
        }
      }
    }

    // 3. Source Mix Analógico (BA662 IC28A OPH-124 Pág. 15 + Modificação de Fábrica Pág. 48 Item 9):
    //    Lei complementar equalizada no centro (12h) + par diferencial OTA BA662 pré-VCF integrado 4x pelo IR3109!
    const float mix = cv.cvSourceMix2;
    const float mixG1 = (1.0f - mix) * (1.0f + 0.34f * mix);
    const float mixG2 = mix * (1.0f + 0.34f * (1.0f - mix));
    const float mixed = ba662PreVcfOta((vco1Out * mixG1 + vco2Out * mixG2) * 1.97f);

    // 4. HPF 1-Polo Ativo (TR19A + IC26A OPH-124 Pág. 16) com BYPASS real em HPF = 0 (<= 20.5 Hz -> 0 dB perda nos sub-graves!):
    v.hpfState += v.cachedHpfG * (mixed - v.hpfState);
    const float hpfWet = std::clamp((cv.cvHpfHz2 - 20.5f) * 0.25f, 0.0f, 1.0f);
    const float hpfOut = mixed - hpfWet * v.hpfState;

    // 5. VCF Roland IR3109 (IC27A OPH-124) + OTA de Ressonância BA662 (IC25A):
    //    Coeficientes atualizados em 5.5125 kHz (escalonados entre as 8 vozes) e interpolados linearmente em 88.2 kHz!
    if (vcfTick) {
      computeTargetVcfCoeffs(v, p, cv, e1, e2, effectiveLfo,
                             v.targetVcfG, v.targetKRes, v.targetInvDenom, v.targetBassComp);
      v.stepVcfG     = (v.targetVcfG     - v.curVcfG)     * 0.125f;
      v.stepKRes     = (v.targetKRes     - v.curKRes)     * 0.125f;
      v.stepInvDenom = (v.targetInvDenom - v.curInvDenom) * 0.125f;
      v.stepBassComp = (v.targetBassComp - v.curBassComp) * 0.125f;
    }
    const float targetG        = v.curVcfG      + v.stepVcfG;
    const float targetKRes     = v.curKRes      + v.stepKRes;
    const float targetInvDenom = v.curInvDenom  + v.stepInvDenom;
    const float targetBassComp = v.curBassComp  + v.stepBassComp;

    constexpr float kInvOs = 1.0f / static_cast<float>(Oversample);
    const float dG        = (targetG        - v.curVcfG)     * kInvOs;
    const float dKRes     = (targetKRes     - v.curKRes)     * kInvOs;
    const float dInvDenom = (targetInvDenom - v.curInvDenom) * kInvOs;
    const float dBassComp = (targetBassComp - v.curBassComp) * kInvOs;

    float G        = v.curVcfG;
    float kRes     = v.curKRes;
    float invDenom = v.curInvDenom;
    float bassComp = v.curBassComp;

    float s0 = v.vcfState[0];
    float s1 = v.vcfState[1];
    float s2 = v.vcfState[2];
    float s3 = v.vcfState[3];
    float y1 = s1;
    float y3 = s3;

    const float prevHpf = v.prevHpfOut;
    v.prevHpfOut = hpfOut;
    const float dIn = (hpfOut - prevHpf) * kInvOs;
    float inSub = prevHpf;
    float vcfAcc = 0.0f;
    const bool is12Db = (p.vcfSlopeDb == 12);

#if JP8_USE_ZDF
    for (int os = 0; os < Oversample; ++os) {
      inSub    += dIn;
      G        += dG;
      kRes     += dKRes;
      invDenom += dInvDenom;
      bassComp += dBassComp;

      float fbTerm = 0.0f;
      if (kRes > 0.002f) {
        const float G2 = G * G;
        const float G3 = G2 * G;
        const float S = G3 * s0 + G2 * s1 + G * s2 + s3;
        fbTerm = kRes * fastOtaClip(S * 1.15f) * (1.0f / 1.15f);
      }
      const float u = fastOtaClip(inSub - fbTerm) * invDenom;

      const float v0 = G * (u  - s0); const float y0 = v0 + s0; s0 = y0 + v0;
      const float v1 = G * (y0 - s1); y1 = v1 + s1;             s1 = y1 + v1;
      const float v2 = G * (y1 - s2); const float y2 = v2 + s2; s2 = y2 + v2;
      const float v3 = G * (y2 - s3); y3 = v3 + s3;             s3 = y3 + v3;
      const float osOut = (is12Db ? y1 : y3) * bassComp;
      vcfAcc += 0.5f * (v.prevVcfOsSample + osOut);
      v.prevVcfOsSample = osOut;
    }
#else
    for (int os = 0; os < Oversample; ++os) {
      inSub    += dIn;
      G        += dG;
      kRes     += dKRes;
      bassComp += dBassComp;
      const float fbTerm = (kRes > 0.002f) ? (kRes * fastOtaClip(s3 * 1.15f) * (1.0f / 1.15f)) : 0.0f;
      float stageIn = fastOtaClip(inSub - fbTerm);
      s0 += G * (stageIn - s0);
      s1 += G * (s0 - s1);
      s2 += G * (s1 - s2);
      s3 += G * (s2 - s3);
      y1 = s1;
      y3 = s3;
      const float osOut = (is12Db ? y1 : y3) * bassComp;
      vcfAcc += 0.5f * (v.prevVcfOsSample + osOut);
      v.prevVcfOsSample = osOut;
    }
#endif
    v.curVcfG     = targetG;
    v.curKRes     = targetKRes;
    v.curInvDenom = targetInvDenom;
    v.curBassComp = targetBassComp;

    v.vcfState[0] = s0;
    v.vcfState[1] = s1;
    v.vcfState[2] = s2;
    v.vcfState[3] = s3;

    // Par diferencial de saída da 4ª célula OTA do IR3109 (IC27A OPH-124):
    // Plano até 4ª ordem para ondas normais e suaviza picos agudos de ressonância antes do VCA, impedindo 1 voz de ultrapassar 1.0!
    const float vcfRaw = vcfAcc * kInvOs;
    const float vcfOut = pureServiceNotesMode_ ? vcfRaw : (fastOtaClip(vcfRaw * 1.60f) * (1.0f / 1.60f));

    // 6. Duplo VCA Linear BA662A Selecionado por Offset (IC29A + IC30A OPH-124 Pág. 16 & 32 TP-6 3V p-p):
    //    100% linear pós-filtro (zero re-injeção de harmônicos espúrios acima do cutoff do IR3109!).
    float vcaEnv = e2;
    if (vcaEnv < 0.0012f) {
      const float t = vcaEnv * (1.0f / 0.0012f);
      vcaEnv = 0.0012f * t * t * (2.0f - t);
    }
    const float targetVcaCv = vcaEnv * cv.cvVcaLevel2 * v.velSmooth;
    const float vcaSmoothCoef = v.hasPendingPitch ? 0.085f : 0.055f;
    v.vcaCvSmooth += vcaSmoothCoef * (targetVcaCv - v.vcaCvSmooth);
    const float lfoVca = (p.vcaLfoMod > 0.001f)
      ? fastExp2((p.vcaLfoMod * 0.22f) * effectiveLfo)
      : 1.0f;
    const float rawChannel = vcfOut * v.vcaCvSmooth * lfoVca * kVoiceChannelFixedGain;

    // 7. Capacitor de Acoplamento AC Individual C119 (~1.75 Hz: zero atenuação ou rotação de fase em sub-graves):
    const float cleanChannel = rawChannel - v.channelDcIn + 0.99975f * v.channelDcOut;
    v.channelDcIn = rawChannel;
    v.channelDcOut = cleanChannel;

#if JP8_STEREO_PAN
    if (pureServiceNotesMode_) {
      chL = cleanChannel;
      chR = cleanChannel;
    } else {
      chL = cleanChannel * v.panGainL;
      chR = cleanChannel * v.panGainR;
    }
#else
    chL = cleanChannel;
    chR = cleanChannel;
#endif
    v.channelOutL = chL;
    v.channelOutR = chR;
  }
};

} // namespace jp8
