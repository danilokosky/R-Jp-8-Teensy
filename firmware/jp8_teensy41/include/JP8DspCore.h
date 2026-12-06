#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include "JP8Parameters.h"

namespace jp8 {

constexpr float kPi = 3.14159265358979323846f;

// Estágio de saída Master C1-Contínuo (sem memória, zero pumping e zero pipoco!):
// 100% linear (ganho = 1.0, derivada = 1.0) até ±0.72, com curvatura analógica suave até ±0.985
inline float masterSoftClip(float x) {
  const float ax = std::fabs(x);
  if (ax <= 0.72f) return x;
  const float sign = (x >= 0.0f) ? 1.0f : -1.0f;
  const float over = ax - 0.72f;
  return sign * (0.72f + 0.265f * (over / (0.265f + over)));
}

// Saturação polinomial cúbica division-free para os 4 estágios internos do IR3109 (2 ciclos FPU, ZERO divisão!)
inline float fastOtaClip(float x) {
  x = std::clamp(x, -1.5f, 1.5f);
  return x - (x * x * x) * 0.14814815f;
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

// Tangente Padé rápida para o integrador TPT ZDF do filtro IR3109: tan(pi * fNorm), fNorm in [0.0002, 0.25]
inline float fastTanPi(float fNorm) {
  const float clamped = std::clamp(fNorm, 0.0001f, 0.25f);
  const float x = kPi * clamped;
  const float x2 = x * x;
  return x * (1.0f + 0.3333333f * x2 + 0.1333333f * x2 * x2);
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
  enum Stage : uint8_t { IDLE = 0, RETRIG_DIP, ATTACK, DECAY, SUSTAIN, RELEASE };
  Stage stage = IDLE;
  float level = 0.0f;
  float attCoef = 0.002f;
  float decCoef = 0.0005f;
  float relCoef = 0.0005f;

  void trigger(bool smoothRetrig = false) {
    // Se a voz já está soando acima de 22%, faz descarga RC analógica suave de ~0.7 ms (RETRIG_DIP)
    // antes do novo ATTACK: garante 100% de continuidade sem micro-clip e sem pulso DC ("pipoco"),
    // mantendo o punch de ataque completo em notas repetidas!
    if (smoothRetrig && level > 0.22f) {
      stage = RETRIG_DIP;
    } else {
      stage = ATTACK;
    }
  }

  void releaseNote() {
    if (stage != IDLE) stage = RELEASE;
  }

  // Pré-calcula coeficientes RC do IR3R01 + 555 Timer PWM Key-Follow (Pág. 14, 16 e 29)
  // Calibrados para T60 real (4.2 / tauR): o tempo de release configurado corresponde fielmente
  // à duração auditiva real, sem cauda longa descompensada!
  void updateCoefficients(float attSec, float decSec, float relSec,
                          bool keyFollow, uint8_t midiNote, float sr) {
    const float kfScale = keyFollow
      ? fastExp2(-static_cast<float>(static_cast<int>(midiNote) - 60) * 0.035f)
      : 1.0f;
    const float tauA = std::max(0.0018f, attSec * kfScale);
    const float tauD = std::max(0.005f, decSec * kfScale);
    const float tauR = std::max(0.008f, relSec * kfScale);
    attCoef = std::clamp(1.6f / (tauA * sr), 0.000004f, 0.22f);
    decCoef = std::clamp(3.2f / (tauD * sr), 0.000006f, 0.15f);
    relCoef = std::clamp(4.2f / (tauR * sr), 0.000010f, 0.18f);
  }

  float processFast(float sus) {
    switch (stage) {
      case IDLE:
        level = 0.0f;
        break;
      case RETRIG_DIP:
        // Descarga RC rápida e 100% contínua (~0.7 ms) para re-articular notas repetidas sem clique
        level += 0.065f * (0.12f - level);
        if (level <= 0.20f) {
          stage = ATTACK;
        }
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
        if (sus <= 0.001f && level < 0.008f) {
          // Em presets com Sustain = 0 (ex: Bell/Pluck), aplica a mesma finalização C1 suave até zero real
          const float tailDepth = (0.008f - level) * (1.0f / 0.008f);
          level -= level * (0.0012f * tailDepth * tailDepth) + (0.00000035f * tailDepth);
        }
        if (std::fabs(level - sus) < 0.000015f) {
          level = sus;
          stage = SUSTAIN;
        }
        break;
      case SUSTAIN:
        level = sus;
        break;
      case RELEASE: {
        // 1. Descarga RC exponencial autêntica do IR3R01 durante o corpo da nota
        level += relCoef * (0.0f - level);
        // 2. Finalizador de Cauda C1-Contínuo (abaixo de -42 dB = 0.008f):
        //    Substitui o corte abrupto antigo em 0.0018f (-55 dB) por um amortecimento quadrático
        //    progressivo (derivada zero na transição em 0.008f) que leva o envelope suavemente
        //    até 0.000012f (-98 dB < 0.4 LSB de 16 bits) antes de encerrar a voz!
        if (level < 0.008f) {
          const float tailDepth = (0.008f - level) * (1.0f / 0.008f);
          const float smoothFadeRate = 0.0014f * tailDepth * tailDepth;
          level -= level * smoothFadeRate + (0.00000035f * tailDepth);
        }
        if (level <= 0.000012f) {
          level = 0.0f;
          stage = IDLE;
        }
        break;
      }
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
  float velSmooth = 1.0f; // Suavizador de velocity (~1.2 ms) p/ eliminar degrau em notas repetidas
  float currentNotePitch = 60.0f;
  float lfoDelayEnv = 0.0f; // Emula circuito LFO Delay TR23~TR27 + BA662 IC8 (Pág. 13)
  uint32_t ageCounter = 0;
  uint8_t ctrlDivider = 0;
  float panGainL = 0.98f;
  float panGainR = 0.98f;
  float cardCutoffTol = 1.0f; // Tolerância analógica individual de cada placa de voz OPH124 (±1.8%)

  // Coeficientes cacheados na taxa de varredura do MOD CON OPH123 (2.75 kHz = a cada 16 amostras)
  float cachedDt1Base = 0.005f;
  float cachedInvDt1Base = 200.0f;
  float cachedDt2 = 0.005f;
  float cachedInvDt2 = 200.0f;
  float cachedBasePitch1 = 60.0f;
  float cachedVcfG = 0.25f;
  float cachedVcfG2 = 0.0625f;
  float cachedVcfG3 = 0.015625f;
  float cachedInvDenom = 1.0f;
  float cachedKRes = 1.0f;
  float cachedBassComp = 1.25f; // Compensação de grave no passband do IR3109 (graves marcantes e profundos!)
  float cachedVcfMakeup = 1.35f;
  float cachedHpfG = 0.0005f;
  float cachedWarmthG = 1.0f;

  // Fases 100% Free-Running dos VCOs (NUNCA resetadas no noteOn -> zero embolo de fase nos acordes!)
  float phase1 = 0.0f;
  float phase2 = 0.37f;
  float triIntegrator1 = 0.0f;
  float triIntegrator2 = 0.0f;
  float xModFilterState = 0.0f;
  float vcoWarmthState = 0.0f;

  // Filtro HPF 1-polo (TR19A + IC26A) e 4 estágios IR3109 TPT ZDF (Oversampled 2x @ 88.2 kHz)
  float hpfState = 0.0f;
  float prevHpfOut = 0.0f;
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
  static constexpr float kFilterSampleRate = kBaseSampleRate * static_cast<float>(Oversample);

  JP8DspEngine() {
    initCompuTuneTables();
  }

  void setParameters(const JP8Parameters& p) { params_ = p; }
  const JP8Parameters& parameters() const { return params_; }
  JP8Parameters& mutableParameters() { return params_; }

  // Calibração Compu-Tune em 2 pontos (Pág. 50) + Fases Free-Running Descorrelacionadas (Proporção Áurea)
  void initCompuTuneTables() {
    // Pan sutil e centrado (±8% apenas): mantém o grave sólido nos 2 lados L+R simultaneamente
    // sem ficar pulando aleatoriamente entre esquerda e direita a cada tecla pressionada!
    static constexpr float kSubtlePan[8] = {-0.08f, 0.08f, -0.05f, 0.05f, -0.10f, 0.10f, -0.03f, 0.03f};
    static constexpr float kCardCutoffTol[8] = {0.985f, 1.014f, 0.992f, 1.018f, 0.982f, 1.011f, 0.995f, 1.006f};
    for (int v = 0; v < MaxVoices; ++v) {
      voices_[v].prng = 0x9E3779B9u ^ (static_cast<uint32_t>(v + 1) * 2654435761u);
      // Fases iniciais distribuídas pela proporção áurea (φ = 0.6180339):
      // Garante que as 8 vozes NUNCA partam em fase travada ao tocar acordes (zero embolo no ataque!)
      voices_[v].phase1 = std::fmod(static_cast<float>(v) * 0.6180339f, 1.0f);
      voices_[v].phase2 = std::fmod(static_cast<float>(v) * 0.3819660f + 0.27f, 1.0f);

      const float pan = kSubtlePan[v & 7];
      voices_[v].panGainL = 1.0f - pan;
      voices_[v].panGainR = 1.0f + pan;
      voices_[v].cardCutoffTol = kCardCutoffTol[v & 7];
      for (int osc = 0; osc < 2; ++osc) {
        const float sign = ((v + osc) % 2 == 0) ? 1.0f : -1.0f;
        voices_[v].cal[osc].scaleWidthW = 0.083333f;
        voices_[v].cal[osc].invScaleWidthW = 1.0f / voices_[v].cal[osc].scaleWidthW;
        voices_[v].cal[osc].refVoltageT = 8.0252f;
        voices_[v].cal[osc].thermalDriftCents = sign * (0.35f + 0.10f * static_cast<float>(v));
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
      for (int i = stackCount; i < MaxVoices; ++i) {
        voices_[i].active = false;
        voices_[i].env1.stage = EnvelopeState::IDLE;
        voices_[i].env2.stage = EnvelopeState::IDLE;
      }
      return;
    }

    if (params_.keyMode == JP8KeyMode::SOLO) {
      allocateVoice(0, midiNote, velocityNorm, 0.0f);
      for (int i = 1; i < MaxVoices; ++i) {
        voices_[i].active = false;
        voices_[i].env1.stage = EnvelopeState::IDLE;
        voices_[i].env2.stage = EnvelopeState::IDLE;
      }
      return;
    }

    // 1. Se a mesma nota já estiver ativa, reutiliza a mesma voz com descarga RC RETRIG_DIP contínua!
    for (int i = 0; i < MaxVoices; ++i) {
      if (voices_[i].active && voices_[i].midiNote == midiNote) {
        allocateVoice(i, midiNote, velocityNorm, 0.0f);
        return;
      }
    }

    // 2. Procura voz livre (IDLE) em round-robin autêntico do Z80 do Jupiter-8
    int chosen = -1;
    for (int step = 0; step < MaxVoices; ++step) {
      const int idx = (rrCursor_ + step) % MaxVoices;
      if (!voices_[idx].active || voices_[idx].env2.stage == EnvelopeState::IDLE) {
        chosen = idx;
        rrCursor_ = (idx + 1) % MaxVoices;
        break;
      }
    }

    // 3. Voice Stealing inteligente: prioriza roubar a voz em RELEASE mais silenciosa antes de notas seguradas!
    if (chosen < 0) {
      float quietestReleaseLevel = 2.0f;
      for (int i = 0; i < MaxVoices; ++i) {
        if (voices_[i].env2.stage == EnvelopeState::RELEASE && voices_[i].env2.level < quietestReleaseLevel) {
          quietestReleaseLevel = voices_[i].env2.level;
          chosen = i;
        }
      }
    }

    // 4. Se todas as 8 vozes estiverem seguradas (SUSTAIN/ATTACK/DECAY), rouba a mais antiga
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
    rrCursor_ = (chosen + 1) % MaxVoices;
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
    const float lfoVal = stepLfo(kBaseSampleRate);
    float stepL = 0.0f;
    float stepR = 0.0f;
    float envSum = 0.0f;
    bool hasSustainingVoice = false;

    for (int v = 0; v < MaxVoices; ++v) {
      if (!voices_[v].active) continue;
      const float sample = renderVoiceSample(voices_[v], lfoVal);
      if (!voices_[v].active) continue;
      envSum += voices_[v].env2.level;
      if (voices_[v].env2.stage != EnvelopeState::RELEASE && params_.env2Sustain > 0.05f) {
        hasSustainingVoice = true;
      }

#if JP8_STEREO_PAN
      stepL += sample * voices_[v].panGainL;
      stepR += sample * voices_[v].panGainR;
#else
      stepL += sample;
      stepR += sample;
#endif
    }

    // Controle de Headroom Polifônico Assimétrico Anti-Pumping no Release:
    // - Quando entram mais vozes (targetScale < voiceScaleSmooth_), acomoda o headroom suavemente (~1.5 ms).
    // - Quando todas as notas estão em RELEASE (hasSustainingVoice == false), CONGELA voiceScaleSmooth_
    //   para NUNCA inflar o ganho da cauda de release (impede que o release pareça um reverb longo descompensado!).
    const float activeExcess = std::max(0.0f, envSum - 1.50f);
    const float targetScale = 0.86f / (1.0f + 0.16f * activeExcess);
    if (targetScale < voiceScaleSmooth_) {
      voiceScaleSmooth_ += 0.035f * (targetScale - voiceScaleSmooth_);
    } else if (envSum <= 0.00002f) {
      voiceScaleSmooth_ = 0.86f;
    } else if (hasSustainingVoice) {
      voiceScaleSmooth_ += 0.0012f * (targetScale - voiceScaleSmooth_);
    }

    const float dryL = stepL * voiceScaleSmooth_;
    const float dryR = stepR * voiceScaleSmooth_;

    // Roland Dimension Dual-BBD Stereo Chorus (100% Interpolado Linearmente — ZERO Pipoco!):
    // 1. High-Pass em 220 Hz na entrada do BBD:
    //    Todo o grave e sub-grave (< 220 Hz) passa 100% seco, firme e focado no centro dos 2 alto-falantes
    //    (graves marcantes e zero cancelamento de fase!), enquanto apenas médios e agudos ganham largura estéreo 3D!
    const float monoIn = 0.5f * (dryL + dryR);
    chorusHpfState_ += 0.031f * (monoIn - chorusHpfState_);
    const float chorusIn = monoIn - chorusHpfState_;
    chorusBuf_[chorusWriteIdx_ & 0x1FFu] = chorusIn;

    // 2. LFO Triangular Suave (0.52 Hz) modulando as duas linhas BBD MN3009 em oposição de fase de 180°
    chorusLfoPhase_ += 0.52f * (1.0f / kBaseSampleRate);
    if (chorusLfoPhase_ >= 1.0f) chorusLfoPhase_ -= 1.0f;
    const float tri = 1.0f - 4.0f * std::fabs(chorusLfoPhase_ - 0.5f);

    // Tap Esquerdo (~6.0 ms +/- 1.6 ms) e Tap Direito (~6.7 ms -/+ 1.6 ms) 100% interpolados com fração exata
    const float delayL = 265.0f + 72.0f * tri;
    const float delayR = 295.0f - 72.0f * tri;

    const int dIntL = static_cast<int>(delayL);
    const float dFracL = delayL - static_cast<float>(dIntL);
    const float cL0 = chorusBuf_[(chorusWriteIdx_ - dIntL) & 0x1FFu];
    const float cL1 = chorusBuf_[(chorusWriteIdx_ - (dIntL + 1)) & 0x1FFu];
    const float bbdL = cL0 + dFracL * (cL1 - cL0);

    const int dIntR = static_cast<int>(delayR);
    const float dFracR = delayR - static_cast<float>(dIntR);
    const float cR0 = chorusBuf_[(chorusWriteIdx_ - dIntR) & 0x1FFu];
    const float cR1 = chorusBuf_[(chorusWriteIdx_ - (dIntR + 1)) & 0x1FFu];
    const float bbdR = cR0 + dFracR * (cR1 - cR0);

    chorusWriteIdx_ = (chorusWriteIdx_ + 1u) & 0x1FFu;

    // Filtro analógico BBD (~7.5 kHz) + Injeção Estéreo Dimension Cross-Phase (abre o estéreo sem embolar o centro!)
    bbdLpL_ += 0.68f * ((bbdL - 0.25f * bbdR) - bbdLpL_);
    bbdLpR_ += 0.68f * ((bbdR - 0.25f * bbdL) - bbdLpR_);

    // Estágio Master Analógico C1-Contínuo (sem limiter com memória -> zero pipoco em graves e acordes!)
    const float masterL = (dryL + 0.34f * bbdLpL_) * 1.42f;
    const float masterR = (dryR + 0.34f * bbdLpR_) * 1.42f;
    outLeft  = masterSoftClip(masterL);
    outRight = masterSoftClip(masterR);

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

  // Estado do Roland Dimension Dual-BBD Stereo Chorus (512 samples = 11.6 ms, 100% interpolado)
  float chorusBuf_[512] = {0.0f};
  uint16_t chorusWriteIdx_ = 0;
  float chorusLfoPhase_ = 0.0f;
  float chorusHpfState_ = 0.0f;
  float bbdLpL_ = 0.0f;
  float bbdLpR_ = 0.0f;
  float voiceScaleSmooth_ = 0.86f;

  void allocateVoice(int idx, uint8_t midiNote, float velocityNorm, float unisonSemitones) {
    VoiceState& v = voices_[idx];
    const bool wasActive = v.active;
    v.active = true;
    v.heldBySustainPedal = false;
    v.midiNote = midiNote;

    // Curva de velocidade analógica encorpada: toque normal (vel 64) entrega ~88% de pressão sonora!
    const float normVel = std::clamp(velocityNorm, 0.05f, 1.0f);
    v.velocity = 0.58f + 0.42f * std::sqrt(normVel);

    if (!wasActive) {
      // Voz partindo do silêncio (IDLE): aplica pitch e velocity imediatamente e zera capacitores DC do filtro
      v.velSmooth = v.velocity;
      v.currentNotePitch = static_cast<float>(midiNote) + unisonSemitones;
      v.vcfState[0] = 0.0f;
      v.vcfState[1] = 0.0f;
      v.vcfState[2] = 0.0f;
      v.vcfState[3] = 0.0f;
      v.hpfState = 0.0f;
      v.prevHpfOut = 0.0f;
      v.vcoWarmthState = 0.0f;
      v.xModFilterState = 0.0f;
      v.env1.level = 0.0f;
      v.env2.level = 0.0f;
      v.phase1 = std::fmod(v.phase1 + 0.6180339f * static_cast<float>(idx + 1), 1.0f);
      v.phase2 = std::fmod(v.phase2 + 0.3819660f * static_cast<float>(idx + 1) + 0.19f, 1.0f);
    } else if (params_.portamentoSec <= 0.001f) {
      // Voz já ativa (nota repetida ou voice steal): NÃO reseta fases dos VCOs nem capacitores do IR3109!
      // A transição usa a descarga RC contínua RETRIG_DIP (~0.7 ms) + suavização velSmooth (zero micro-clip e zero pipoco!)
      v.currentNotePitch = static_cast<float>(midiNote) + unisonSemitones;
    }

    v.lfoDelayEnv = (params_.lfoDelaySec <= 0.002f) ? 1.0f : 0.0f;
    v.ageCounter = globalAge_;
    // Escalonamento de fase do scanner MOD CON entre as 8 vozes (evita pico de CPU no mesmo sample!)
    v.ctrlDivider = static_cast<uint8_t>((idx * 2) & 0x0Fu);
    v.env1.updateCoefficients(params_.env1AttackSec, params_.env1DecaySec,
                              params_.env1ReleaseSec, params_.env1KeyFollow,
                              v.midiNote, kBaseSampleRate);
    v.env2.updateCoefficients(params_.env2AttackSec, params_.env2DecaySec,
                              params_.env2ReleaseSec, params_.env2KeyFollow,
                              v.midiNote, kBaseSampleRate);
    updateVoiceControlCoeffs(v, v.env1.level, v.env2.level, 0.0f);
    v.env1.trigger(wasActive);
    v.env2.trigger(wasActive);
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
      return sq;
    }
    float sq = (phase < 0.5f) ? 1.0f : -1.0f;
    sq += polyBlepFast(phase, dt, invDt);
    float shifted = phase - 0.5f;
    if (shifted < 0.0f) shifted += 1.0f;
    sq -= polyBlepFast(shifted, dt, invDt);
    triState = triState * 0.999f + (4.0f * dt) * sq;
    return std::clamp(triState, -1.0f, 1.0f);
  }

  // Compu-Tune DAC 14-Bit ITS80141 (Equação (2) Pág. 50) usando invScaleWidthW (zero divisão FPU!)
  float computeDac14BitNote(const VoiceCalibration& cal, float targetNote) const {
    const float clampedNote = std::clamp(targetNote, 0.0f, 127.0f);
    const float vIdeal = cal.refVoltageT - cal.scaleWidthW * (84.0f - clampedNote);
    const float qCode = std::floor(vIdeal * 1638.4f + 0.5f);
    const float vQuant = qCode * (1.0f / 1638.4f);
    return 84.0f - (cal.refVoltageT - vQuant) * cal.invScaleWidthW + (cal.thermalDriftCents * 0.01f);
  }

  // Varredura de hardware da placa MOD CON OPH123 (74LS161 @ 2.75 kHz = a cada 16 amostras de 44.1 kHz)
  void updateVoiceControlCoeffs(VoiceState& v, float e1, float e2, float effectiveLfo) {
    constexpr float sr = kBaseSampleRate;
    constexpr float invSr = 1.0f / kBaseSampleRate;
    constexpr float invFilterSr = 1.0f / kFilterSampleRate;

    if ((v.ctrlDivider & 0x3Fu) == 0u) {
      v.env1.updateCoefficients(params_.env1AttackSec, params_.env1DecaySec,
                                params_.env1ReleaseSec, params_.env1KeyFollow,
                                v.midiNote, sr);
      v.env2.updateCoefficients(params_.env2AttackSec, params_.env2DecaySec,
                                params_.env2ReleaseSec, params_.env2KeyFollow,
                                v.midiNote, sr);
    }

    // Circuito LFO Delay (MOD CON OPH123 TR23~TR27, Pág. 13):
    // Carrega APENAS enquanto a tecla está segurada (Gate HIGH); ao soltar a tecla (RELEASE),
    // descarrega suavemente para que o LFO não fique pulsando como um reverb longo na cauda do release!
    if (v.env2.stage == EnvelopeState::RELEASE || v.env2.stage == EnvelopeState::IDLE) {
      v.lfoDelayEnv *= 0.96f;
    } else if (params_.lfoDelaySec > 0.002f && v.lfoDelayEnv < 1.0f) {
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
    v.cachedInvDt2 = 1.0f / v.cachedDt2;

    v.cachedBasePitch1 = computeDac14BitNote(
      v.cal[0],
      bentNotePitch + static_cast<float>(params_.vco1OctaveShift * 12)
    );
    const float envOctaves = (params_.vco1ModEnv * 0.22f) * e1;
    const float lfoOctaves = ((params_.vco1ModLfo * 0.06f) + (modWheelNorm_ * 0.10f)) * effectiveLfo;
    const float baseFreq1 = 440.0f * fastExp2(((v.cachedBasePitch1 - 69.0f) * (1.0f / 12.0f)) + envOctaves + lfoOctaves);
    v.cachedDt1Base = std::clamp(baseFreq1 * invSr, 0.00001f, 0.45f);
    v.cachedInvDt1Base = 1.0f / v.cachedDt1Base;

    // Largura de banda natural do mixer BA662 IC28A + suavização progressiva de agudos extremos em C5..C8
    const float highNoteFactor = std::clamp((bentNotePitch - 72.0f) * (1.0f / 36.0f), 0.0f, 1.0f);
    v.cachedWarmthG = 0.68f - 0.32f * highNoteFactor;

    // HPF Inteligente com Key-Tracking Sub-Fundamental:
    // - Nas notas graves (C1..C3, MIDI <= 52): mantém HPF plano em 20 Hz para graves profundos e marcantes!
    // - Nos acordes médios/agudos (MIDI > 52): limpa apenas o sub-ruído abaixo da fundamental (até 68 Hz) p/ zero embolo!
    const float keyCleanHz = (bentNotePitch > 52.0f)
      ? std::min(68.0f, 20.0f + (bentNotePitch - 52.0f) * 1.8f)
      : 20.0f;
    const float effectiveHpfHz = std::max(params_.hpfCutoffHz, keyCleanHz);
    v.cachedHpfG = std::clamp(effectiveHpfHz * 2.0f * kPi * invSr, 0.0005f, 0.25f);

    // Coeficientes do VCF Roland IR3109 calculados na taxa oversampled (88.2 kHz = 2x) com tolerância da placa OPH124
    const float vcfEnvVal = params_.vcfEnvFromEnv2 ? e2 : e1;
    const float kfSemi = (bentNotePitch - 60.0f) * params_.vcfKeyFollow;
    const float modOct = (params_.vcfEnvMod * 0.38f * static_cast<float>(params_.vcfEnvPolarity) * vcfEnvVal)
                       + (params_.vcfLfoMod * 0.20f * effectiveLfo);
    const float dynCutoff = std::clamp(
      (params_.vcfCutoffHz * v.cardCutoffTol) * fastExp2((kfSemi * (1.0f / 12.0f)) + modOct),
      25.0f, 8800.0f
    );

    const float g = fastTanPi(dynCutoff * invFilterSr);
    const float G = g / (1.0f + g);
    v.cachedVcfG = G;
    v.cachedVcfG2 = G * G;
    v.cachedVcfG3 = v.cachedVcfG2 * G;
    const float G4 = v.cachedVcfG2 * v.cachedVcfG2;

    // Damping natural do loop de ressonância BA662 acima de 3.5 kHz (elimina assovios/limit-cycles!)
    const float hfResDamp = 1.0f / (1.0f + dynCutoff * 0.00014f);
    const float normRes = std::clamp(params_.vcfResonance * 0.1f, 0.0f, 1.0f);
    v.cachedKRes = (normRes * (2.15f + 0.95f * normRes)) * hfResDamp;
    v.cachedInvDenom = 1.0f / (1.0f + v.cachedKRes * G4);
    // Compensação de grave no passband do ladder 4-polos (impede que a ressonância enfraqueça o grave!)
    v.cachedBassComp = 1.0f + 0.45f * v.cachedKRes;
    v.cachedVcfMakeup = (1.32f + 0.30f * v.cachedKRes);
  }

  float renderVoiceSample(VoiceState& v, float lfoVal) {
    // 1. Envelopes Exponenciais Roland IR3R01 (IC38A ENV-1, IC36A ENV-2 com estágio RETRIG_DIP anti-click)
    const float e1 = v.env1.processFast(params_.env1Sustain);
    const float e2 = v.env2.processFast(params_.env2Sustain);

    if (v.env2.stage == EnvelopeState::IDLE) {
      v.active = false;
      return 0.0f;
    }

    // Suavização contínua de velocity (~1.2 ms) para eliminar qualquer degrau ao repetir notas
    v.velSmooth += 0.018f * (v.velocity - v.velSmooth);

    const float effectiveLfo = lfoVal * std::max(v.lfoDelayEnv, modWheelNorm_);

    // 2. Varredura MOD CON OPH123 (74LS161 @ 2.75 kHz = a cada 16 amostras, defasada entre as 8 vozes)
    if ((v.ctrlDivider & 0x0Fu) == 0u) {
      updateVoiceControlCoeffs(v, e1, e2, effectiveLfo);
    }
    v.ctrlDivider++;

    // 3. Oscilador VCO-2 + Hard Sync Fracionário + Modulação Exponencial BA662 Cross-Mod (X-MOD)
    const float dt2 = v.cachedDt2;
    v.phase2 += dt2;
    bool syncTriggered = false;
    float syncFrac = 0.0f;
    if (v.phase2 >= 1.0f) {
      v.phase2 -= 1.0f;
      syncTriggered = params_.hardSync;
      syncFrac = v.phase2 * v.cachedInvDt2;
    }

    const float vco2Out = renderOscSample(params_.vco2Wave, v.phase2, dt2, v.cachedInvDt2, params_.vco2Pw,
                                          v.triIntegrator2, v, params_.vco2LowFreq);

    float dt1 = v.cachedDt1Base;
    float invDt1 = v.cachedInvDt1Base;
    if (params_.crossModDepth > 0.005f) {
      v.xModFilterState += 0.35f * (vco2Out - v.xModFilterState);
      const float xModOctaves = (params_.crossModDepth * 0.35f) * v.xModFilterState;
      const float xModScale = fastExp2(xModOctaves);
      dt1 = std::clamp(v.cachedDt1Base * xModScale, 0.00001f, 0.45f);
      invDt1 = v.cachedInvDt1Base / xModScale;
    }

    v.phase1 += dt1;
    if (v.phase1 >= 1.0f) v.phase1 -= 1.0f;
    if (syncTriggered) {
      v.phase1 = std::clamp(syncFrac * dt1, 0.0f, 0.9999f);
    }

    const float pw1 = std::clamp(params_.vco1Pw + (params_.vco1PwmDepth * 0.04f) * effectiveLfo, 0.05f, 0.95f);
    const float vco1Out = renderOscSample(params_.vco1Wave, v.phase1, dt1, invDt1, pw1,
                                          v.triIntegrator1, v, false);

    // 4. Source Mix (BA662 IC28A) — 100% transparente até C5, suavizando apenas C5..C8
    const float rawMix = vco1Out * (1.0f - params_.sourceMix) + vco2Out * params_.sourceMix;
    v.vcoWarmthState += v.cachedWarmthG * (rawMix - v.vcoWarmthState);
    const float mixed = v.vcoWarmthState;

    // 5. HPF 1-Polo Ativo (TR19A + IC26A) — graves 100% livres em C1..C3, acordes limpos em C4..C7
    v.hpfState += v.cachedHpfG * (mixed - v.hpfState);
    const float hpfOut = mixed - v.hpfState;

    // 6. VCF Roland IR3109 (4-Stage Cascaded OTA ZDF TPT Ladder — Oversampled 2x @ 88.2 kHz em Registradores FPU!)
    const float G = v.cachedVcfG;
    const float G2 = v.cachedVcfG2;
    const float G3 = v.cachedVcfG3;
    const float kRes = v.cachedKRes;
    const float bassComp = v.cachedBassComp;
    const float invDenom = v.cachedInvDenom;

    float s0 = v.vcfState[0];
    float s1 = v.vcfState[1];
    float s2 = v.vcfState[2];
    float s3 = v.vcfState[3];
    float y1 = s1;
    float y3 = s3;

    const float prevHpf = v.prevHpfOut;
    v.prevHpfOut = hpfOut;

#if JP8_USE_ZDF
    for (int os = 0; os < Oversample; ++os) {
      const float inSub = (Oversample == 2 && os == 0) ? (0.5f * (prevHpf + hpfOut)) : hpfOut;
      const float S = fastOtaClip(G3 * s0 + G2 * s1 + G * s2 + s3);
      const float u = (inSub * bassComp - kRes * S) * invDenom;

      const float v0 = G * fastOtaClip(u  - s0); const float y0 = v0 + s0; s0 = y0 + v0;
      const float v1 = G * fastOtaClip(y0 - s1); y1 = v1 + s1;             s1 = y1 + v1;
      const float v2 = G * fastOtaClip(y1 - s2); const float y2 = v2 + s2; s2 = y2 + v2;
      const float v3 = G * fastOtaClip(y2 - s3); y3 = v3 + s3;             s3 = y3 + v3;
    }
#else
    for (int os = 0; os < Oversample; ++os) {
      const float inSub = (Oversample == 2 && os == 0) ? (0.5f * (prevHpf + hpfOut)) : hpfOut;
      float stageIn = inSub * bassComp - kRes * fastOtaClip(s3);
      s0 += G * (stageIn - s0);
      s1 += G * (s0 - s1);
      s2 += G * (s1 - s2);
      s3 += G * (s2 - s3);
      y1 = s1;
      y3 = s3;
    }
#endif
    v.vcfState[0] = s0;
    v.vcfState[1] = s1;
    v.vcfState[2] = s2;
    v.vcfState[3] = s3;

    const float vcfOut = ((params_.vcfSlopeDb == 12) ? y1 : y3) * v.cachedVcfMakeup;

    // 7. Duplo VCA BA662A Selecionado por Offset (IC29A/IC30A) com Curva de Fechamento C1-Contínua:
    //    Nos últimos -48 dB (e2 < 0.004f), aplica o polinômio de Hermite W(t) = t^2 * (2 - t),
    //    que tem valor=1 e derivada=1 em t=1 (junção 100% invisível) e derivada=0 em t=0 (-142 dB),
    //    eliminando 100% a sensação de nota cortada no final quando a voz é liberada!
    float vcaEnv = e2;
    if (vcaEnv < 0.004f) {
      const float t = vcaEnv * (1.0f / 0.004f);
      vcaEnv = 0.004f * t * t * (2.0f - t);
    }
    const float lfoVca = 1.0f + (params_.vcaLfoMod * 0.15f) * effectiveLfo;
    return vcfOut * vcaEnv * params_.vcaLevel * v.velSmooth * lfoVca;
  }
};

} // namespace jp8
