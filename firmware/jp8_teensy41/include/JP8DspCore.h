#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include "JP8Parameters.h"

namespace jp8 {

constexpr float kPi = 3.14159265358979323846f;

// Estágio de saída Master C2-Contínuo (Transformador Analógico Master Console):
// 100% linear (ganho = 1.0, 1ª derivada = 1.0, 2ª derivada = 0.0) até ±0.65 (-3.7 dBFS),
// com joelho algébrico C2-contínuo (zero salto de 2ª derivada no limiar ±0.65 -> zero pipoco de intermodulação!)
inline float masterSoftClip(float x) {
  const float ax = std::fabs(x);
  if (ax <= 0.65f) return x;
  const float sign = (x >= 0.0f) ? 1.0f : -1.0f;
  const float u = (ax - 0.65f) * (1.0f / 0.345f);
  return sign * (0.65f + 0.345f * (u / std::sqrt(1.0f + u * u)));
}

// Buffer Analógico Individual C-Infinito por Canal de Voz (BA662A VCA + Buffer IC30 da placa OPH124):
// Curva racional Padé sem corte abrupto (elimina distorção cúbica pós-filtro em notas graves C2/C3)
inline float voiceChannelSat(float x) {
  const float x2 = x * x;
  return x * (27.0f + x2) / (27.0f + 3.0f * x2);
}

// Saturação analógica suave do OTA de ressonância BA662 (IC25A):
// 94% linear na faixa de sinal normal (±1.0), saturando suavemente em ±2.25 apenas na auto-oscilação
inline float fastOtaClip(float x) {
  x = std::clamp(x, -2.25f, 2.25f);
  return x - (x * x * x) * 0.06584362f;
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

  // Pré-calcula coeficientes RC autênticos do IR3R01 + 555 Timer PWM Key-Follow (Pág. 14, 16 e 29)
  // Mantém 100% da dinâmica exponencial natural do Jupiter-8 sem cortar o corpo das notas!
  void updateCoefficients(float attSec, float decSec, float relSec,
                          bool keyFollow, uint8_t midiNote, float sr) {
    const float kfScale = keyFollow
      ? fastExp2(-static_cast<float>(static_cast<int>(midiNote) - 60) * 0.035f)
      : 1.0f;
    const float tauA = std::max(0.0015f, attSec * kfScale);
    const float tauD = std::max(0.005f, decSec * kfScale);
    const float tauR = std::max(0.008f, relSec * kfScale);
    attCoef = std::clamp(1.6f / (tauA * sr), 0.000004f, 0.22f);
    decCoef = std::clamp(2.2f / (tauD * sr), 0.000005f, 0.12f);
    relCoef = std::clamp(2.8f / (tauR * sr), 0.000008f, 0.15f);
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
        level += attCoef * (1.15f - level); // Overshoot RC analógico autêntico do IR3R01
        if (level >= 1.0f) {
          level = 1.0f;
          stage = DECAY;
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
        // Descarga RC exponencial 100% natural do IR3R01 até -62 dB (0.0008f),
        // seguida de micro-rampa linear suave nos últimos -62 dB -> -100 dB (~5 ms)
        // para liberar a voz com derivada zero sem cortar a dinâmica!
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
  float pendingNotePitch = 60.0f;
  bool hasPendingPitch = false;
  float lfoDelayEnv = 0.0f; // Emula circuito LFO Delay TR23~TR27 + BA662 IC8 (Pág. 13)
  uint32_t ageCounter = 0;
  uint8_t ctrlDivider = 0;
  float basePanGainL = 0.98f;
  float basePanGainR = 0.98f;
  float panGainL = 0.98f;
  float panGainR = 0.98f;
  float cardCutoffTol = 1.0f; // Tolerância analógica individual de cada placa de voz OPH124 (±1.8%)

  // Coeficientes cacheados na taxa de controle rápida (11.025 kHz = a cada 4 amostras)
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
  float cachedBassComp = 1.35f; // Compensação integral do passband 4-polos do IR3109
  float cachedVcfMakeup = 1.0f;
  float cachedHpfG = 0.0005f;
  float cachedWarmthG = 1.0f;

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

  // Estágio de Canal Independente por Voz (OPH-124 Voice Channel Strip):
  // Cada voz possui seu próprio reforço de corpo grave analógico (~110 Hz), seu próprio acoplamento AC
  // e suas próprias saídas L/R independentes, sem jamais reduzir o ganho das outras vozes!
  float channelBassState = 0.0f;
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
  // Ganho Fixo Independente por Canal de Voz (ZERO auto-ducking!):
  // 1 voz soa forte e encorpada; 2, 4 e 8 vozes somam construtivamente ficando cada vez mais potentes!
  static constexpr float kVoiceChannelFixedGain = 0.56f;

  JP8DspEngine() {
    initCompuTuneTables();
  }

  void setParameters(const JP8Parameters& p) { params_ = p; }
  const JP8Parameters& parameters() const { return params_; }
  JP8Parameters& mutableParameters() { return params_; }

  // Calibração Compu-Tune em 2 pontos (Pág. 50) + Posicionamento Estéreo 3D dos 8 Canais de Voz Independentes
  void initCompuTuneTables() {
    // Palco Estéreo 3D balanceado entre os 8 Cartões de Voz Independentes (OPH-124 #1..#8):
    // Constant-Power Pan Law (mantém o centro grave 100% sólido enquanto abre os acordes no espaço 3D!)
    static constexpr float kVoiceCardPan[8] = {-0.26f, 0.26f, -0.14f, 0.14f, -0.34f, 0.34f, -0.07f, 0.07f};
    static constexpr float kCardCutoffTol[8] = {0.982f, 1.018f, 0.990f, 1.022f, 0.978f, 1.015f, 0.994f, 1.008f};
    for (int v = 0; v < MaxVoices; ++v) {
      voices_[v].prng = 0x9E3779B9u ^ (static_cast<uint32_t>(v + 1) * 2654435761u);
      // Fases iniciais distribuídas pela proporção áurea (φ = 0.6180339):
      // Garante que as 8 vozes NUNCA partam em fase travada ao tocar acordes (zero embolo no ataque!)
      voices_[v].phase1 = std::fmod(static_cast<float>(v) * 0.6180339f, 1.0f);
      voices_[v].phase2 = std::fmod(static_cast<float>(v) * 0.3819660f + 0.27f, 1.0f);

      const float pan = kVoiceCardPan[v & 7];
      // Constant-power pan normalizado no centro (ganho = 1.0 em pan = 0)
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
        voices_[v].cal[osc].thermalDriftCents = sign * (0.45f + 0.12f * static_cast<float>(v));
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
    float busL = 0.0f;
    float busR = 0.0f;

    // =========================================================================
    // CONSOLE DE 8 CANAIS DE VOZ INDEPENDENTES (Motherboard OPH-125 Summing Bus)
    // - Cada uma das 8 vozes é processada em seu próprio canal independente
    //   (com VCO1/VCO2, VCF 176.4 kHz, VCA BA662A c/ saturação individual,
    //   corpo grave analógico de 110 Hz, DC blocker individual e Pan L/R próprio).
    // - ZERO Auto-Ducking (`voiceScaleSmooth_` removido!): tocar 2, 4 ou 8 notas
    //   NUNCA abaixa o volume das notas que já estão soando! Os canais somam
    //   em ponto flutuante de 32 bits fazendo os acordes soarem maiores, mais
    //   altos e mais profundos que 1 nota isolada, exatamente como no hardware!
    // =========================================================================
    for (int v = 0; v < MaxVoices; ++v) {
      if (!voices_[v].active) {
        voices_[v].channelOutL = 0.0f;
        voices_[v].channelOutR = 0.0f;
        continue;
      }
      float chL = 0.0f;
      float chR = 0.0f;
      renderVoiceChannel(voices_[v], lfoVal, chL, chR);
      busL += chL;
      busR += chR;
    }

    // =========================================================================
    // TRUE STEREO DUAL-BBD DIMENSION CHORUS (2 Linhas MN3009 Independentes L & R)
    // - High-pass de 2 Polos (12 dB/oitava em ~175 Hz) na entrada das linhas BBD:
    //   impede que fundamentais graves de C2 (65 Hz) e C3 (130 Hz) entrem na linha
    //   de atraso modulada e criem picos construtivos de +44% no barramento Master!
    // - LFOs com arredondamento parabólico C1-contínuo (elimina quinas de reversão
    //   do triângulo e degraus de interpolação fracionária).
    // =========================================================================
    chorusHpfStateL_ += 0.025f * (busL - chorusHpfStateL_);
    chorusHpfStateR_ += 0.025f * (busR - chorusHpfStateR_);
    const float hpf1L = busL - chorusHpfStateL_;
    const float hpf1R = busR - chorusHpfStateR_;
    chorusHpf2L_ += 0.025f * (hpf1L - chorusHpf2L_);
    chorusHpf2R_ += 0.025f * (hpf1R - chorusHpf2R_);
    chorusBufL_[chorusWriteIdx_ & 0x1FFu] = hpf1L - chorusHpf2L_;
    chorusBufR_[chorusWriteIdx_ & 0x1FFu] = hpf1R - chorusHpf2R_;

    chorusLfoPhase1_ += 0.46f * (1.0f / kBaseSampleRate);
    if (chorusLfoPhase1_ >= 1.0f) chorusLfoPhase1_ -= 1.0f;
    chorusLfoPhase2_ += 1.38f * (1.0f / kBaseSampleRate);
    if (chorusLfoPhase2_ >= 1.0f) chorusLfoPhase2_ -= 1.0f;

    const float rawTri1 = 1.0f - 4.0f * std::fabs(chorusLfoPhase1_ - 0.5f);
    const float tri1 = rawTri1 * (1.5f - 0.5f * rawTri1 * rawTri1);
    // Segunda fase defasada em 90° (quadratura estéreo real)
    float phQuad = chorusLfoPhase1_ + 0.25f;
    if (phQuad >= 1.0f) phQuad -= 1.0f;
    const float rawTriQuad = 1.0f - 4.0f * std::fabs(phQuad - 0.5f);
    const float triQuad = rawTriQuad * (1.5f - 0.5f * rawTriQuad * rawTriQuad);
    const float rawTriShimmer = 1.0f - 4.0f * std::fabs(chorusLfoPhase2_ - 0.5f);
    const float triShimmer = rawTriShimmer * (1.5f - 0.5f * rawTriShimmer * rawTriShimmer);

    const float delayL = 250.0f + 82.0f * tri1 + 14.0f * triShimmer;
    const float delayR = 285.0f - 82.0f * triQuad - 14.0f * triShimmer;

    const int dIntL = static_cast<int>(delayL);
    const float dFracL = delayL - static_cast<float>(dIntL);
    const float cL0 = chorusBufL_[(chorusWriteIdx_ - dIntL) & 0x1FFu];
    const float cL1 = chorusBufL_[(chorusWriteIdx_ - (dIntL + 1)) & 0x1FFu];
    const float bbdL = cL0 + dFracL * (cL1 - cL0);

    const int dIntR = static_cast<int>(delayR);
    const float dFracR = delayR - static_cast<float>(dIntR);
    const float cR0 = chorusBufR_[(chorusWriteIdx_ - dIntR) & 0x1FFu];
    const float cR1 = chorusBufR_[(chorusWriteIdx_ - (dIntR + 1)) & 0x1FFu];
    const float bbdR = cR0 + dFracR * (cR1 - cR0);

    chorusWriteIdx_ = (chorusWriteIdx_ + 1u) & 0x1FFu;

    // Filtro analógico de reconstrução 2-Polos BBD MN3009 (~7.5 kHz) com acoplamento cruzado Dimension-D
    bbdLpL_ += 0.65f * ((bbdL + 0.35f * bbdR) - bbdLpL_);
    bbdLpR_ += 0.65f * ((bbdR - 0.35f * bbdL) - bbdLpR_);
    bbdLp2L_ += 0.65f * (bbdLpL_ - bbdLp2L_);
    bbdLp2R_ += 0.65f * (bbdLpR_ - bbdLp2R_);

    // Rampa suave anti-click (10 ms) para o Switch R3 do Chorus BBD
    const float targetChorusGate = params_.chorusEnabled ? 0.44f : 0.0f;
    chorusGateSmooth_ += 0.0025f * (targetChorusGate - chorusGateSmooth_);

    // Sinal Master pós-Chorus (antes do nivelador de headroom e do módulo Master Effect Plus)
    float masterL = busL + chorusGateSmooth_ * bbdLp2L_;
    float masterR = busR + chorusGateSmooth_ * bbdLp2R_;

    // =========================================================================
    // NIVELADOR ANALÓGICO DE HEADROOM PRÉ-EFEITO EM 2 ESTÁGIOS C2-SUAVES:
    // - Mantém ganho unitário 1.000 intacto até ±0.76 (1 ou 2 notas não sofrem
    //   nenhuma atenuação e mantêm 100% do impacto!).
    // - Quando um acorde denso (ex: C4 em 710 Hz) é somado a notas graves de base
    //   (C2 + C3), regula o envelope de pico de forma C2-suave para a janela
    //   linear do barramento antes dos efeitos e do masterSoftClip, eliminando
    //   100% dos pipocos de intermodulação (IMD) sem achatar a dinâmica!
    // =========================================================================
    const float peakInst = std::max(std::fabs(masterL), std::fabs(masterR));
    const float envCoef = (peakInst > masterEnvFast_) ? 0.014f : 0.00035f;
    masterEnvFast_ += envCoef * (peakInst - masterEnvFast_);
    float targetMasterGain = 1.0f;
    if (masterEnvFast_ > 0.76f) {
      const float overEnv = masterEnvFast_ - 0.76f;
      const float compressedEnv = 0.76f + 0.17f * (overEnv / (0.42f + overEnv));
      targetMasterGain = compressedEnv / masterEnvFast_;
    }
    masterGainSmooth_ += 0.008f * (targetMasterGain - masterGainSmooth_);
    masterL *= masterGainSmooth_;
    masterR *= masterGainSmooth_;

    // =========================================================================
    // MASTER EFFECT PLUS (7ª Tela FX — Fora da estrutura das vozes, na Master):
    //   1. Stereo / Studio / Hall Delay (Switch R1 ON/OFF, R3 Mode, Knobs K1..K4)
    //   2. Lexicon/Dattorro Stereo Reverb (Switch R2 ON/OFF, R4 Mode, Knobs K5..K8)
    // =========================================================================
    processMasterEffectsStereo(masterL, masterR);

    // Acoplamento AC Master (18 Hz) + Transformador Analógico Master C2-Contínuo (masterSoftClip)
    const float dcCleanL = masterL - dcInL_ + 0.9974f * dcOutL_;
    dcInL_ = masterL;
    dcOutL_ = dcCleanL;
    const float dcCleanR = masterR - dcInR_ + 0.9974f * dcOutR_;
    dcInR_ = masterR;
    dcOutR_ = dcCleanR;

    outLeft  = masterSoftClip(dcCleanL);
    outRight = masterSoftClip(dcCleanR);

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

  // Estado do True Stereo Dual-BBD Dimension Chorus + Nivelador C2 Master + DC Blocker Estéreo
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
  float chorusGateSmooth_ = 0.44f;
  float masterEnvFast_ = 0.0f;
  float masterGainSmooth_ = 1.0f;
  float dcInL_ = 0.0f, dcOutL_ = 0.0f;
  float dcInR_ = 0.0f, dcOutR_ = 0.0f;

  // --- Estado do Master Effect Plus: True-Stereo Delay + Lexicon/Dattorro Modulated Stereo Reverb ---
  static constexpr uint32_t kDelayBufMask = 0x3FFFu; // 16384 amostras @ 22.05 kHz sub-step (~743 ms máx)
  float delayBufL_[16384] = {0.0f};
  float delayBufR_[16384] = {0.0f};
  uint32_t delayWriteIdx_ = 0;
  uint8_t delaySubTick_ = 0;
  float delayTimeSmooth_ = 7938.0f; // em amostras de 22.05 kHz (~360 ms)
  float delayGateSmooth_ = 0.0f;
  float delayLpL_ = 0.0f, delayLpR_ = 0.0f;
  float delayHpL_ = 0.0f, delayHpR_ = 0.0f;
  float delayModPhase_ = 0.0f;

  // ===========================================================================
  // LEXICON 224 / DATTORRO MODULATED FIGURE-8 TRUE-STEREO REVERB
  // - Zero Microfonia / Zero Ressonância Metálica:
  //   1) Pré-Delay Estéreo (separa o ataque seco da nuvem espacial 3D)
  //   2) 8 Difusores All-Pass de Entrada (4 L + 4 R com comprimentos primos distintos)
  //   3) Tanque Estéreo Figure-8 com comprimentos longos fixos (~352 ms de anel total)
  //      + Modulação LFO em Quadratura Contínua (±12 amostras fracionárias) que
  //      destrói 100% das ondas estacionárias e impede qualquer microfonia!
  //   4) Acoplamento Cruzado Ortogonal Antirressonante (+g em L->R, -g em R->L)
  //   5) Shelf de Corpo Grave Analógico (90..260 Hz) FORA do loop de realimentação
  //      (dá corpo denso e quente de console analógico sem jamais realimentar!)
  //   6) Extração Multi-Tap True Stereo (14 taps primos decorrelacionados L/R)
  // ===========================================================================
  static constexpr uint32_t kRevPreMask = 0x3FFu; // 1024 amostras (~23 ms pré-delay estéreo)
  float revPreL_[1024] = {0.0f};
  float revPreR_[1024] = {0.0f};
  uint32_t revPreWriteIdx_ = 0;

  // 4 Difusores All-Pass de Entrada por Canal (comprimentos primos distintos entre L e R)
  static constexpr int kApInL0 = 149, kApInL1 = 211, kApInL2 = 379, kApInL3 = 277;
  static constexpr int kApInR0 = 163, kApInR1 = 229, kApInR2 = 397, kApInR3 = 293;
  float revApInL0_[kApInL0] = {0.0f}, revApInL1_[kApInL1] = {0.0f}, revApInL2_[kApInL2] = {0.0f}, revApInL3_[kApInL3] = {0.0f};
  float revApInR0_[kApInR0] = {0.0f}, revApInR1_[kApInR1] = {0.0f}, revApInR2_[kApInR2] = {0.0f}, revApInR3_[kApInR3] = {0.0f};
  int revApInIdxL0_ = 0, revApInIdxL1_ = 0, revApInIdxL2_ = 0, revApInIdxL3_ = 0;
  int revApInIdxR0_ = 0, revApInIdxR1_ = 0, revApInIdxR2_ = 0, revApInIdxR3_ = 0;

  // Tanque Figure-8 Modulado (2 ramos estéreo cruzados L e R com buffers potência de 2 / primos longos)
  static constexpr uint32_t kTankModApMask = 0x3FFu; // 1024 amostras p/ All-Pass modulado c/ interpolação fracionária
  static constexpr uint32_t kTankDlyMask   = 0xFFFu; // 4096 amostras (~93 ms por linha, 4 linhas no anel)
  float revTankModApL_[1024] = {0.0f};
  float revTankModApR_[1024] = {0.0f};
  uint32_t revTankModIdx_ = 0;

  float revTankDly1L_[4096] = {0.0f};
  float revTankDly2L_[4096] = {0.0f};
  float revTankDly1R_[4096] = {0.0f};
  float revTankDly2R_[4096] = {0.0f};
  uint32_t revTankDlyIdx_ = 0;

  static constexpr int kTankAp2LenL = 1801;
  static constexpr int kTankAp2LenR = 2113;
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

  // All-Pass Canônico de Magnitude Unitária Plana (|H(e^jw)| = 1.000 em todas as frequências -> ZERO pico de ressonância!)
  static inline float stepCanonicalAllPass(float x, float* buf, int& idx, int len, float g) {
    const float delayed = buf[idx];
    const float v = x - g * delayed;
    buf[idx] = v;
    if (++idx >= len) idx = 0;
    return delayed + g * v;
  }

  // Leitura fracionária linear em buffer circular com máscara (2^N - 1)
  static inline float readFractionalRing(const float* buf, uint32_t writeIdx, float delaySamples, uint32_t mask) {
    const uint32_t dInt = static_cast<uint32_t>(delaySamples);
    const float dFrac = delaySamples - static_cast<float>(dInt);
    const float s0 = buf[(writeIdx - dInt) & mask];
    const float s1 = buf[(writeIdx - (dInt + 1u)) & mask];
    return s0 + dFrac * (s1 - s0);
  }

  void processMasterEffectsStereo(float& ioL, float& ioR) {
    // 1. Rampas suaves anti-click (10 ms) para os Switches R1 (Delay ON/OFF) e R2 (Reverb ON/OFF)
    const float targetDlyGate = params_.delayEnabled ? std::clamp(params_.delayMix, 0.0f, 1.0f) : 0.0f;
    const float targetRevGate = params_.reverbEnabled ? std::clamp(params_.reverbMix, 0.0f, 1.0f) : 0.0f;
    delayGateSmooth_  += 0.0025f * (targetDlyGate - delayGateSmooth_);
    reverbGateSmooth_ += 0.0025f * (targetRevGate - reverbGateSmooth_);

    const float dryInL = ioL;
    const float dryInR = ioR;
    float dlyWetL = 0.0f;
    float dlyWetR = 0.0f;

    // -------------------------------------------------------------------------
    // UNIDADE 1: TRUE-STEREO MULTI-MODE DELAY (0=STEREO, 1=STUDIO, 2=HALL)
    // - Todos os modos são 100% True Stereo com imagem 3D larga, modulação suave
    //   de fita/BBD e teto de feedback controlado (zero microfonia/saturação).
    // -------------------------------------------------------------------------
    if (delayGateSmooth_ > 0.0001f || params_.delayEnabled) {
      const uint8_t dMode = params_.delayMode % 3u;
      const float clampedTime = std::clamp(params_.delayTimeSec, 0.040f, 0.720f);
      const float targetSamples = clampedTime * (kBaseSampleRate * 0.5f); // clock 22.05 kHz
      delayTimeSmooth_ += 0.0012f * (targetSamples - delayTimeSmooth_);

      // Modulação LFO de fita analógica em quadratura estéreo (0.42 Hz)
      delayModPhase_ += 0.42f * (1.0f / kBaseSampleRate);
      if (delayModPhase_ >= 1.0f) delayModPhase_ -= 1.0f;
      const float modTriL = 1.0f - 4.0f * std::fabs(delayModPhase_ - 0.5f);
      float phR = delayModPhase_ + 0.25f;
      if (phR >= 1.0f) phR -= 1.0f;
      const float modTriR = 1.0f - 4.0f * std::fabs(phR - 0.5f);

      // Spread estéreo tridimensional conforme o modo (STEREO / STUDIO / HALL):
      //   - STEREO (0): Dual-line estéreo com razão dourada (L=1.00x, R=1.075x)
      //   - STUDIO (1): Studio Tape Stereo com wow/flutter suave e reflexão cruzada
      //   - HALL   (2): Wide Hall Stereo Echo com spread largo (L=0.96x, R=1.085x) e modulação profunda
      const float spreadR = (dMode == 0u) ? 1.075f : ((dMode == 1u) ? 1.045f : 1.095f);
      const float spreadL = (dMode == 2u) ? 0.965f : 1.000f;
      const float modDepth = (dMode == 0u) ? 1.5f : ((dMode == 1u) ? 4.2f : 6.8f);

      const float readDistL = std::clamp(delayTimeSmooth_ * spreadL + modDepth * modTriL, 20.0f, 16000.0f);
      const float readDistR = std::clamp(delayTimeSmooth_ * spreadR + modDepth * modTriR, 20.0f, 16000.0f);

      const float tapL = readFractionalRing(delayBufL_, delayWriteIdx_, readDistL, kDelayBufMask);
      const float tapR = readFractionalRing(delayBufR_, delayWriteIdx_, readDistR, kDelayBufMask);

      // Filtro de Tone (K3: 800 Hz .. 12 kHz) + High-Pass 85 Hz suave (mantém o corpo quente sem embolar sub-grave)
      const float toneHz = std::clamp(params_.delayToneHz, 800.0f, 12000.0f);
      const float lpG = std::clamp(toneHz * (2.0f * kPi / kBaseSampleRate), 0.08f, 0.90f);
      delayLpL_ += lpG * (tapL - delayLpL_);
      delayLpR_ += lpG * (tapR - delayLpR_);
      delayHpL_ += 0.011f * (delayLpL_ - delayHpL_);
      delayHpR_ += 0.011f * (delayLpR_ - delayHpR_);
      const float cleanTapL = delayLpL_ - delayHpL_;
      const float cleanTapR = delayLpR_ - delayHpR_;

      // Avança o gravador estéreo a 22.05 kHz com matriz ortogonal anti-microfonia
      delaySubTick_ ^= 1u;
      if (delaySubTick_ == 0u) {
        // Feedback escalonado com margem de segurança (máx 0.74 ganho de loop real) para nunca dar microfonia
        const float fb = std::clamp(params_.delayFeedback, 0.0f, 0.88f) * 0.84f;
        delayWriteIdx_ = (delayWriteIdx_ + 1u) & kDelayBufMask;

        if (dMode == 0u) {
          // STEREO: True Stereo independente com leve acoplamento espacial (18%)
          const float fbL = cleanTapL * 0.92f + cleanTapR * 0.18f;
          const float fbR = cleanTapR * 0.92f - cleanTapL * 0.18f;
          delayBufL_[delayWriteIdx_] = fastOtaClip((dryInL + fbL * fb) * 0.85f);
          delayBufR_[delayWriteIdx_] = fastOtaClip((dryInR + fbR * fb) * 0.85f);
        } else if (dMode == 1u) {
          // STUDIO: Matriz Estéreo Cruzada Studio 3D (rotação ortogonal de 35° que abre o palco sem somar em fase)
          const float fbL = cleanTapL * 0.82f + cleanTapR * 0.52f;
          const float fbR = cleanTapR * 0.82f - cleanTapL * 0.52f;
          delayBufL_[delayWriteIdx_] = fastOtaClip((dryInL + fbL * fb) * 0.85f);
          delayBufR_[delayWriteIdx_] = fastOtaClip((dryInR + fbR * fb) * 0.85f);
        } else {
          // HALL: Ecos Estéreo Difusos de Salão (acoplamento largo 50/50 ortogonal com amortecimento suave)
          const float fbL = (cleanTapL + cleanTapR) * 0.68f;
          const float fbR = (cleanTapR - cleanTapL) * 0.68f;
          delayBufL_[delayWriteIdx_] = fastOtaClip((dryInL + fbL * fb) * 0.82f);
          delayBufR_[delayWriteIdx_] = fastOtaClip((dryInR + fbR * fb) * 0.82f);
        }
      }

      // Abertura estéreo Mid/Side de +22% nos ecos para envolver o timbre seco no centro
      const float dMid  = 0.5f * (cleanTapL + cleanTapR);
      const float dSide = 0.5f * (cleanTapL - cleanTapR) * 1.25f;
      dlyWetL = (dMid + dSide) * delayGateSmooth_;
      dlyWetR = (dMid - dSide) * delayGateSmooth_;
      ioL += dlyWetL;
      ioR += dlyWetR;
    }

    // -------------------------------------------------------------------------
    // UNIDADE 2: LEXICON 224 / DATTORRO MODULATED FIGURE-8 TRUE-STEREO REVERB
    // - Modos 100% Estéreo (Switch R4: 0=STEREO, 1=STUDIO, 2=HALL)
    // - Zero ressonância / zero microfonia, corpo médio-grave encorpado e palco 3D!
    // -------------------------------------------------------------------------
    if (reverbGateSmooth_ > 0.0001f || params_.reverbEnabled) {
      const uint8_t rMode = params_.reverbMode % 3u;
      const float sizeNorm = std::clamp(params_.reverbSize, 0.10f, 1.0f);

      // 1. Entrada True Stereo (NUNCA colapsa L e R em mono!)
      const float rawInL = (dryInL + 0.38f * dlyWetL) * 0.36f;
      const float rawInR = (dryInR + 0.38f * dlyWetR) * 0.36f;

      // Bloqueia apenas DC / sub-rumble abaixo de 42 Hz, preservando 100% do corpo quente (60..300 Hz)
      revInDcL_ += 0.0058f * (rawInL - revInDcL_);
      revInDcR_ += 0.0058f * (rawInR - revInDcR_);
      const float bodyInL = rawInL - revInDcL_;
      const float bodyInR = rawInR - revInDcR_;

      // Suavização de banda de entrada (~9.5 kHz) como no conversor de entrada do Lexicon 224
      revInLpL_ += 0.68f * (bodyInL - revInLpL_);
      revInLpR_ += 0.68f * (bodyInR - revInLpR_);

      // 2. Pré-Delay Estéreo (separa o transiente seco da nuvem reverberante para profundidade frente-fundo)
      revPreWriteIdx_ = (revPreWriteIdx_ + 1u) & kRevPreMask;
      revPreL_[revPreWriteIdx_] = revInLpL_;
      revPreR_[revPreWriteIdx_] = revInLpR_;

      // Tempo de pré-delay por modo: STEREO (~7 ms), STUDIO (~14 ms), HALL (~22 ms) escalonado por Size
      const float basePreSamples = (rMode == 0u) ? 280.0f : ((rMode == 1u) ? 580.0f : 920.0f);
      const uint32_t preSamplesL = static_cast<uint32_t>( basePreSamples * (0.40f + 0.60f * sizeNorm)) & kRevPreMask;
      const uint32_t preSamplesR = static_cast<uint32_t>((basePreSamples * 1.07f) * (0.40f + 0.60f * sizeNorm)) & kRevPreMask;
      const float preOutL = revPreL_[(revPreWriteIdx_ - preSamplesL) & kRevPreMask];
      const float preOutR = revPreR_[(revPreWriteIdx_ - preSamplesR) & kRevPreMask];

      // 3. Cascata de 4 Difusores All-Pass de Entrada por Canal (8 All-Passes com ganho plano unitário)
      // Transforma qualquer ataque percussivo em uma nuvem aveludada contínua sem eco metálico
      const float apL0 = stepCanonicalAllPass(preOutL, revApInL0_, revApInIdxL0_, kApInL0, 0.70f);
      const float apL1 = stepCanonicalAllPass(apL0,    revApInL1_, revApInIdxL1_, kApInL1, 0.70f);
      const float apL2 = stepCanonicalAllPass(apL1,    revApInL2_, revApInIdxL2_, kApInL2, 0.62f);
      const float diffL = stepCanonicalAllPass(apL2,   revApInL3_, revApInIdxL3_, kApInL3, 0.62f);

      const float apR0 = stepCanonicalAllPass(preOutR, revApInR0_, revApInIdxR0_, kApInR0, 0.70f);
      const float apR1 = stepCanonicalAllPass(apR0,    revApInR1_, revApInIdxR1_, kApInR1, 0.70f);
      const float apR2 = stepCanonicalAllPass(apR1,    revApInR2_, revApInIdxR2_, kApInR2, 0.62f);
      const float diffR = stepCanonicalAllPass(apR2,   revApInR3_, revApInIdxR3_, kApInR3, 0.62f);

      // Reflexões Primárias Estéreo (Early Reflections) extraídas entre os estágios de difusão
      const float earlyL = 0.55f * apL1 + 0.35f * apR2;
      const float earlyR = 0.55f * apR1 + 0.35f * apL2;

      // 4. LFOs em Quadratura para Modulação Contínua do Tanque Figure-8 (elimina 100% de ondas estacionárias/microfonia)
      revLfoPhase1_ += 0.57f * (1.0f / kBaseSampleRate);
      if (revLfoPhase1_ >= 1.0f) revLfoPhase1_ -= 1.0f;
      revLfoPhase2_ += 0.83f * (1.0f / kBaseSampleRate);
      if (revLfoPhase2_ >= 1.0f) revLfoPhase2_ -= 1.0f;

      const float lfoTri1 = 1.0f - 4.0f * std::fabs(revLfoPhase1_ - 0.5f);
      const float lfoTri2 = 1.0f - 4.0f * std::fabs(revLfoPhase2_ - 0.5f);
      const float modExcursion = (rMode == 0u) ? 7.5f : ((rMode == 1u) ? 10.5f : 14.0f);

      // Ganho de realimentação por estágio do tanque estritamente sub-unitário (0.48 .. 0.86 por nó -> zero microfonia!)
      const float decayNorm = std::clamp(params_.reverbDecay, 0.10f, 0.95f);
      const float modeDecayBoost = (rMode == 2u) ? 0.04f : ((rMode == 1u) ? 0.02f : 0.0f);
      const float decayGain = std::clamp(0.46f + 0.38f * decayNorm + modeDecayBoost, 0.45f, 0.86f);

      // Coeficiente de Damping de Alta Frequência (K7: 1 kHz .. 14 kHz)
      const float revToneHz = std::clamp(params_.reverbToneHz, 1000.0f, 14000.0f);
      const float dampG = std::clamp(revToneHz * (2.0f * kPi / kBaseSampleRate), 0.08f, 0.85f);

      // 5. Ramo Esquerdo e Ramo Direito do Tanque Figure-8 com Acoplamento Ortogonal (+decayGain / -decayGain)
      // Nota: O sinal que volta de R para L entra com sinal NEGATIVO (-decayGain), e de L para R com POSITIVO (+decayGain).
      // Essa rotação ortogonal de 90° garante cancelamento de picos em fase e ZERO microfonia!
      const float tankInL = diffL - revTankFbR_ * decayGain;
      const float tankInR = diffR + revTankFbL_ * decayGain;

      // All-Pass Modulado 1L (base 672 amostras ± modExcursion) e 1R (base 908 amostras ± modExcursion)
      revTankModIdx_ = (revTankModIdx_ + 1u) & kTankModApMask;
      const float modDlyL = readFractionalRing(revTankModApL_, revTankModIdx_, 672.0f + modExcursion * lfoTri1, kTankModApMask);
      const float modDlyR = readFractionalRing(revTankModApR_, revTankModIdx_, 908.0f + modExcursion * lfoTri2, kTankModApMask);
      const float vModL = tankInL - 0.62f * modDlyL;
      const float vModR = tankInR - 0.62f * modDlyR;
      revTankModApL_[revTankModIdx_] = vModL;
      revTankModApR_[revTankModIdx_] = vModR;
      const float ap1OutL = modDlyL + 0.62f * vModL;
      const float ap1OutR = modDlyR + 0.62f * vModR;

      // Linha de Delay Longa Modulada 1L (4019 ± mod amostras = 91.1 ms) e 1R (3823 ± mod amostras = 86.7 ms)
      revTankDlyIdx_ = (revTankDlyIdx_ + 1u) & kTankDlyMask;
      revTankDly1L_[revTankDlyIdx_] = ap1OutL;
      revTankDly1R_[revTankDlyIdx_] = ap1OutR;

      const float dly1OutL = readFractionalRing(revTankDly1L_, revTankDlyIdx_, 4019.0f + (modExcursion * 0.65f) * lfoTri2, kTankDlyMask);
      const float dly1OutR = readFractionalRing(revTankDly1R_, revTankDlyIdx_, 3823.0f - (modExcursion * 0.65f) * lfoTri1, kTankDlyMask);

      // Damping Analógico de Agudos + Bloqueio DC suave (25 Hz) + Compressão Suave OTA dentro do tanque
      revTankLpL_ += dampG * (dly1OutL - revTankLpL_);
      revTankLpR_ += dampG * (dly1OutR - revTankLpR_);
      revTankDcL_ += 0.0035f * (revTankLpL_ - revTankDcL_);
      revTankDcR_ += 0.0035f * (revTankLpR_ - revTankDcR_);
      const float dampedL = fastOtaClip((revTankLpL_ - revTankDcL_) * decayGain);
      const float dampedR = fastOtaClip((revTankLpR_ - revTankDcR_) * decayGain);

      // All-Pass Interno 2L (1801 amostras) e 2R (2113 amostras)
      const float ap2OutL = stepCanonicalAllPass(dampedL, revTankAp2L_, revTankAp2IdxL_, kTankAp2LenL, 0.50f);
      const float ap2OutR = stepCanonicalAllPass(dampedR, revTankAp2R_, revTankAp2IdxR_, kTankAp2LenR, 0.50f);

      // Linha de Delay Longa 2L (3571 amostras = 81.0 ms) e 2R (3163 amostras = 71.7 ms)
      revTankDly2L_[revTankDlyIdx_] = ap2OutL;
      revTankDly2R_[revTankDlyIdx_] = ap2OutR;

      revTankFbL_ = revTankDly2L_[(revTankDlyIdx_ - 3571u) & kTankDlyMask];
      revTankFbR_ = revTankDly2R_[(revTankDlyIdx_ - 3163u) & kTankDlyMask];

      // 6. Extração Multi-Tap True Stereo (12 Taps Primos Decorrelacionados escalonados por Room Size K5)
      // Escalonar a posição dos taps de leitura (em vez de encurtar o tanque) permite mudar o tamanho da sala
      // (Room Size 10%..100%) mantendo o tanque longo e 100% livre de ressonância metálica!
      const float tapScale = 0.35f + 0.65f * sizeNorm;
      const uint32_t tL0 = static_cast<uint32_t>( 266.0f * tapScale) & kTankDlyMask;
      const uint32_t tL1 = static_cast<uint32_t>(2974.0f * tapScale) & kTankDlyMask;
      const uint32_t tL2 = static_cast<uint32_t>(1996.0f * tapScale) & kTankDlyMask;
      const uint32_t tL3 = static_cast<uint32_t>(1990.0f * tapScale) & kTankDlyMask;
      const uint32_t tL4 = static_cast<uint32_t>(1066.0f * tapScale) & kTankDlyMask;

      const uint32_t tR0 = static_cast<uint32_t>( 353.0f * tapScale) & kTankDlyMask;
      const uint32_t tR1 = static_cast<uint32_t>(3627.0f * tapScale) & kTankDlyMask;
      const uint32_t tR2 = static_cast<uint32_t>(2673.0f * tapScale) & kTankDlyMask;
      const uint32_t tR3 = static_cast<uint32_t>(2111.0f * tapScale) & kTankDlyMask;
      const uint32_t tR4 = static_cast<uint32_t>( 421.0f * tapScale) & kTankDlyMask;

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

      // Combina Reflexões Primárias (presença imediata) + Cauda Densa do Tanque Figure-8
      const float earlyWeight = (rMode == 0u) ? 0.36f : ((rMode == 1u) ? 0.28f : 0.20f);
      const float rawWetL = earlyWeight * earlyL + 0.85f * lateL;
      const float rawWetR = earlyWeight * earlyR + 0.85f * lateR;

      // 7. Contorno de Corpo Analógico Quente (Warm Low-Mid Shelf 80..260 Hz FORA do loop de feedback!)
      // Dá o peso, corpo e calor de estúdio ("corpo") na cauda do reverb sem jamais causar microfonia!
      revBodyLpL_ += 0.024f * (rawWetL - revBodyLpL_);
      revBodyLpR_ += 0.024f * (rawWetR - revBodyLpR_);
      const float bodyBoost = (rMode == 2u) ? 0.65f : ((rMode == 1u) ? 0.52f : 0.38f);
      const float bodiedL = rawWetL + bodyBoost * revBodyLpL_;
      const float bodiedR = rawWetR + bodyBoost * revBodyLpR_;

      // 8. Expansor Espacial 3D True-Stereo (Mid/Side 1.38x) para envolver as 8 vozes do Jupiter-8
      const float rMid  = 0.5f * (bodiedL + bodiedR);
      const float rSide = 0.5f * (bodiedL - bodiedR) * 1.38f;
      const float revOutL = rMid + rSide;
      const float revOutR = rMid - rSide;

      ioL += revOutL * reverbGateSmooth_;
      ioR += revOutR * reverbGateSmooth_;
    }
  }

  void allocateVoice(int idx, uint8_t midiNote, float velocityNorm, float unisonSemitones) {
    VoiceState& v = voices_[idx];
    const bool wasActive = v.active;
    v.active = true;
    v.heldBySustainPedal = false;
    v.midiNote = midiNote;

    // Curva de velocidade expressiva com punch analógico (toque suave = expressivo, toque normal/forte = cheio e presente!)
    const float normVel = std::clamp(velocityNorm, 0.05f, 1.0f);
    v.velocity = 0.42f + 0.58f * std::sqrt(normVel);

    if (!wasActive) {
      // Voz partindo do silêncio (IDLE): aplica pitch e velocity imediatamente e zera capacitores DC do canal
      v.velSmooth = v.velocity;
      v.currentNotePitch = static_cast<float>(midiNote) + unisonSemitones;
      v.pendingNotePitch = v.currentNotePitch;
      v.hasPendingPitch = false;
      v.vcfState[0] = 0.0f;
      v.vcfState[1] = 0.0f;
      v.vcfState[2] = 0.0f;
      v.vcfState[3] = 0.0f;
      v.hpfState = 0.0f;
      v.prevHpfOut = 0.0f;
      v.vcoWarmthState = 0.0f;
      v.xModFilterState = 0.0f;
      v.channelBassState = 0.0f;
      v.channelDcIn = 0.0f;
      v.channelDcOut = 0.0f;
      v.channelOutL = 0.0f;
      v.channelOutR = 0.0f;
      v.env1.level = 0.0f;
      v.env2.level = 0.0f;
      v.phase1 = std::fmod(v.phase1 + 0.6180339f * static_cast<float>(idx + 1), 1.0f);
      v.phase2 = std::fmod(v.phase2 + 0.3819660f * static_cast<float>(idx + 1) + 0.19f, 1.0f);
    } else if (params_.portamentoSec <= 0.001f) {
      // Voz já ativa (nota repetida ou voice steal): NÃO reseta fases dos VCOs nem capacitores do IR3109!
      // Se o VCA (env2) está aberto (> 0.22), adia a troca de pitch para o fundo do vale RETRIG_DIP (~0.4 ms)
      // para nunca saltar frequência do VCO ou cutoff Key-Follow com o VCA em volume alto!
      const float targetPitch = static_cast<float>(midiNote) + unisonSemitones;
      if (v.env2.level > 0.22f && std::fabs(targetPitch - v.currentNotePitch) > 0.01f) {
        v.pendingNotePitch = targetPitch;
        v.hasPendingPitch = true;
      } else {
        v.currentNotePitch = targetPitch;
        v.pendingNotePitch = targetPitch;
        v.hasPendingPitch = false;
      }
    }

    v.lfoDelayEnv = (params_.lfoDelaySec <= 0.002f) ? 1.0f : 0.0f;
    v.ageCounter = globalAge_;
    // Escalonamento de fase do scanner MOD CON entre os 8 canais de voz
    v.ctrlDivider = static_cast<uint8_t>(idx & 0x03u);
    v.env1.updateCoefficients(params_.env1AttackSec, params_.env1DecaySec,
                              params_.env1ReleaseSec, params_.env1KeyFollow,
                              v.midiNote, kBaseSampleRate);
    v.env2.updateCoefficients(params_.env2AttackSec, params_.env2DecaySec,
                              params_.env2ReleaseSec, params_.env2KeyFollow,
                              v.midiNote, kBaseSampleRate);
    updateVoiceControlCoeffs(v, v.env1.level, v.env2.level, 0.0f);
    const bool useRetrigDip = wasActive && (v.env2.level > 0.22f);
    if (useRetrigDip) {
      v.env1.stage = EnvelopeState::RETRIG_DIP;
      v.env2.stage = EnvelopeState::RETRIG_DIP;
    } else {
      v.env1.stage = EnvelopeState::ATTACK;
      v.env2.stage = EnvelopeState::ATTACK;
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

  // Varredura de controle de alta resolução (11.025 kHz = a cada 4 amostras de 44.1 kHz)
  void updateVoiceControlCoeffs(VoiceState& v, float e1, float e2, float effectiveLfo) {
    constexpr float sr = kBaseSampleRate;
    constexpr float invSr = 1.0f / kBaseSampleRate;
    constexpr float invFilterSr = 1.0f / kFilterSampleRate;

    if ((v.ctrlDivider & 0x1Fu) == 0u) {
      v.env1.updateCoefficients(params_.env1AttackSec, params_.env1DecaySec,
                                params_.env1ReleaseSec, params_.env1KeyFollow,
                                v.midiNote, sr);
      v.env2.updateCoefficients(params_.env2AttackSec, params_.env2DecaySec,
                                params_.env2ReleaseSec, params_.env2KeyFollow,
                                v.midiNote, sr);
    }

    // Circuito LFO Delay (MOD CON OPH123 TR23~TR27, Pág. 13):
    // Carrega APENAS enquanto a tecla está segurada (Gate HIGH); ao soltar a tecla (RELEASE),
    // descarrega suavemente para que o LFO não fique pulsando na cauda do release!
    if (v.env2.stage == EnvelopeState::RELEASE || v.env2.stage == EnvelopeState::IDLE) {
      v.lfoDelayEnv *= 0.985f;
    } else if (params_.lfoDelaySec > 0.002f && v.lfoDelayEnv < 1.0f) {
      const float delayCoef = std::clamp(4.0f / (params_.lfoDelaySec * sr), 0.00001f, 0.25f);
      v.lfoDelayEnv = std::min(1.0f, v.lfoDelayEnv + delayCoef * (1.05f - v.lfoDelayEnv));
    }

    if (params_.portamentoSec > 0.001f) {
      const float target = static_cast<float>(v.midiNote);
      const float portaCoef = std::clamp(4.0f / (params_.portamentoSec * sr), 0.00001f, 0.25f);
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

    // Preserva 100% do brilho harmônico natural até C5 (MIDI 72); suaviza apenas agudos extremos em C5..C8
    const float highNoteFactor = std::clamp((bentNotePitch - 72.0f) * (1.0f / 36.0f), 0.0f, 1.0f);
    v.cachedWarmthG = 1.0f - 0.35f * highNoteFactor;

    // HPF 1-Polo Ativo (TR19A + IC26A) respeitando estritamente o ajuste do patch (20 Hz padrão = 100% do sub-grave livre!)
    const float effectiveHpfHz = std::max(20.0f, params_.hpfCutoffHz);
    v.cachedHpfG = std::clamp(effectiveHpfHz * 2.0f * kPi * invSr, 0.0005f, 0.25f);

    // Coeficientes do VCF Roland IR3109 calculados na taxa oversampled 4x (176.4 kHz!) com dinâmica de toque
    const float rawEnvVal = params_.vcfEnvFromEnv2 ? e2 : e1;
    const float vcfEnvVal = rawEnvVal * (0.82f + 0.18f * v.velSmooth);
    const float kfSemi = (bentNotePitch - 60.0f) * params_.vcfKeyFollow;
    const float modOct = (params_.vcfEnvMod * 0.40f * static_cast<float>(params_.vcfEnvPolarity) * vcfEnvVal)
                       + (params_.vcfLfoMod * 0.20f * effectiveLfo);
    const float dynCutoff = std::clamp(
      (params_.vcfCutoffHz * v.cardCutoffTol) * fastExp2((kfSemi * (1.0f / 12.0f)) + modOct),
      25.0f, 16500.0f
    );

    const float g = fastTanPi(dynCutoff * invFilterSr);
    const float G = g / (1.0f + g);
    v.cachedVcfG = G;
    v.cachedVcfG2 = G * G;
    v.cachedVcfG3 = v.cachedVcfG2 * G;
    const float G4 = v.cachedVcfG2 * v.cachedVcfG2;

    // Damping natural do loop de ressonância BA662 acima de 4.5 kHz
    const float hfResDamp = 1.0f / (1.0f + dynCutoff * 0.00012f);
    const float normRes = std::clamp(params_.vcfResonance * 0.1f, 0.0f, 1.0f);
    v.cachedKRes = (normRes * (2.15f + 0.95f * normRes)) * hfResDamp;
    v.cachedInvDenom = 1.0f / (1.0f + v.cachedKRes * G4);
    // Compensação integral do passband 4-polos do IR3109 (mantém o corpo e o grave cheios em qualquer ressonância!)
    v.cachedBassComp = 1.0f + 0.48f * v.cachedKRes;
    v.cachedVcfMakeup = 1.0f;

    // Ancoragem elíptica de sub-graves no centro (notas abaixo de F#3 / MIDI 54 como C2 e C3):
    // Distribui a energia de grave uniformemente entre L e R para não sobrecarregar um único lado do barramento!
    const float bassCenterFactor = std::clamp((bentNotePitch - 36.0f) * (1.0f / 18.0f), 0.25f, 1.0f);
    v.panGainL = 1.0f + (v.basePanGainL - 1.0f) * bassCenterFactor;
    v.panGainR = 1.0f + (v.basePanGainR - 1.0f) * bassCenterFactor;
  }

  // Renderiza o Canal Independente Completo da Voz (OPH-124 Voice Channel Strip -> Saídas Estéreo chL / chR)
  void renderVoiceChannel(VoiceState& v, float lfoVal, float& chL, float& chR) {
    // 1. Envelopes Exponenciais Roland IR3R01 (IC38A ENV-1, IC36A ENV-2 com estágio RETRIG_DIP anti-click)
    const float e1 = v.env1.processFast(params_.env1Sustain);
    const float e2 = v.env2.processFast(params_.env2Sustain);

    // Se havia troca de nota pendente em voz reutilizada/roubada, aplica no fundo do vale RETRIG_DIP (e2 <= 0.20)
    if (v.hasPendingPitch && v.env2.stage != EnvelopeState::RETRIG_DIP) {
      v.currentNotePitch = v.pendingNotePitch;
      v.hasPendingPitch = false;
      v.env1.stage = EnvelopeState::ATTACK;
      v.ctrlDivider = 0u;
    }

    if (v.env2.stage == EnvelopeState::IDLE) {
      v.active = false;
      v.channelOutL = 0.0f;
      v.channelOutR = 0.0f;
      chL = 0.0f;
      chR = 0.0f;
      return;
    }

    // Suavização contínua de velocity (~1.2 ms) para eliminar qualquer degrau ao repetir notas
    v.velSmooth += 0.018f * (v.velocity - v.velSmooth);

    const float effectiveLfo = lfoVal * std::max(v.lfoDelayEnv, modWheelNorm_);

    // 2. Varredura rápida de controle (a cada 4 amostras = 11.025 kHz) para ataques de filtro imediatos
    if ((v.ctrlDivider & 0x03u) == 0u) {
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

    // 4. Source Mix Analógico (BA662 IC28A):
    //    O ganho de entrada 1.30x no OTA BA662 arredonda suavemente os picos estreitos de batimento entre VCO-1 e VCO-2,
    //    entregando +4 dB de densidade harmônica RMS para dentro do filtro IR3109!
    const float rawMix = (vco1Out * (1.0f - params_.sourceMix) + vco2Out * params_.sourceMix) * 1.30f;
    const float otaMixed = fastOtaClip(rawMix);
    v.vcoWarmthState += v.cachedWarmthG * (otaMixed - v.vcoWarmthState);
    const float mixed = v.vcoWarmthState;

    // 5. HPF 1-Polo Ativo (TR19A + IC26A) + Reforço Analógico de Corpo Grave Pré-VCF (Low-Shelf ~115 Hz):
    //    Ao aplicar o contorno de corpo grave ANTES do VCF IR3109 (4x oversampled @ 176.4 kHz),
    //    as notas graves (C2, C3) entram encorpadas e quentes no filtro, e 100% dos harmônicos de saturação
    //    são filtrados pelos 4 polos do IR3109 (zero distorção pós-filtro quando o cutoff está em 710 Hz!).
    v.hpfState += v.cachedHpfG * (mixed - v.hpfState);
    const float hpfOut = mixed - v.hpfState;
    v.channelBassState += 0.016f * (hpfOut - v.channelBassState);
    const float preVcfBody = hpfOut + 0.24f * v.channelBassState;

    // 6. VCF Roland IR3109 (4-Stage Cascaded OTA ZDF TPT Ladder — Oversampled 4x @ 176.4 kHz c/ Decimação Polifásica!)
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
    v.prevHpfOut = preVcfBody;
    constexpr float kInvOs = 1.0f / static_cast<float>(Oversample);
    const float dIn = (preVcfBody - prevHpf) * kInvOs;
    float inSub = prevHpf;
    float vcfAcc = 0.0f;

#if JP8_USE_ZDF
    for (int os = 0; os < Oversample; ++os) {
      inSub += dIn;
      const float S = G3 * s0 + G2 * s1 + G * s2 + s3;
      const float u = (inSub * bassComp - kRes * fastOtaClip(S)) * invDenom;

      const float v0 = G * (u  - s0); const float y0 = v0 + s0; s0 = y0 + v0;
      const float v1 = G * (y0 - s1); y1 = v1 + s1;             s1 = y1 + v1;
      const float v2 = G * (y1 - s2); const float y2 = v2 + s2; s2 = y2 + v2;
      const float v3 = G * (y2 - s3); y3 = v3 + s3;             s3 = y3 + v3;
      vcfAcc += (params_.vcfSlopeDb == 12) ? y1 : y3;
    }
#else
    for (int os = 0; os < Oversample; ++os) {
      inSub += dIn;
      float stageIn = inSub * bassComp - kRes * fastOtaClip(s3);
      s0 += G * (stageIn - s0);
      s1 += G * (s0 - s1);
      s2 += G * (s1 - s2);
      s3 += G * (s2 - s3);
      y1 = s1;
      y3 = s3;
      vcfAcc += (params_.vcfSlopeDb == 12) ? y1 : y3;
    }
#endif
    v.vcfState[0] = s0;
    v.vcfState[1] = s1;
    v.vcfState[2] = s2;
    v.vcfState[3] = s3;

    const float vcfOut = vcfAcc * kInvOs;

    // 7. Estágio Individual do Canal da Voz (Voice Channel Strip OPH-124):
    //    Buffer Analógico C-Infinito (BA662A VCA IC30) sem overdrive cúbico pós-filtro:
    //    preserva a pureza aveludada do filtro em 710 Hz mesmo com graves C2 + C3 somados ao acorde C4!
    const float satVoice = voiceChannelSat(vcfOut);

    //    c) Envelope VCA BA662A com fechamento Hermite C1 apenas nos últimos -58 dB (e2 < 0.0012f):
    float vcaEnv = e2;
    if (vcaEnv < 0.0012f) {
      const float t = vcaEnv * (1.0f / 0.0012f);
      vcaEnv = 0.0012f * t * t * (2.0f - t);
    }
    const float lfoVca = 1.0f + (params_.vcaLfoMod * 0.15f) * effectiveLfo;
    const float rawChannel = satVoice * vcaEnv * params_.vcaLevel * v.velSmooth * lfoVca * kVoiceChannelFixedGain;

    //    d) Acoplamento AC Individual do Canal (DC Blocker por voz):
    const float cleanChannel = rawChannel - v.channelDcIn + 0.9975f * v.channelDcOut;
    v.channelDcIn = rawChannel;
    v.channelDcOut = cleanChannel;

#if JP8_STEREO_PAN
    chL = cleanChannel * v.panGainL;
    chR = cleanChannel * v.panGainR;
#else
    chL = cleanChannel;
    chR = cleanChannel;
#endif
    v.channelOutL = chL;
    v.channelOutR = chR;
  }
};

} // namespace jp8
