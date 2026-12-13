#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include "JP8Parameters.h"

namespace jp8 {

// ============================================================================
// JP8ControlSurface.h — Superfície de Controle Profissional Desktop (C++17 Puro)
//
// Arquitetura Modular (Protoboard -> Gabinete Impresso em 3D):
//   - 1x MCP23017 (I2C 0x20 @ Pinos 18 SDA, 19 SCL, 22 INT):
//       * Port A: 2 Encoders EC11 c/ Push (ENC1=PARAM, ENC2=VALUE/FINE) + 2 LEDs
//       * Port B: 6 Botões de Seção (VCO, VCF, ENV, MOD, PATCH, SYS)
//                 + 2 Botões Utilitários (COMPARE, ENV 1/2)
//   - 1x CD74HC4067 (MUX 16-ch @ SIG=Pino 14/A0, S0..S3=Pinos 2,3,4,5):
//       * C0..C3: VCF Cutoff, VCF Resonance, VCF Env Mod, Source Mix
//       * C4..C7: ENV Attack, Decay, Sustain, Release (acompanha ENV-1 ou ENV-2)
//       * Modo Catch / Pickup profissional (sem saltos bruscos ao trocar preset!)
//   - Banco de 64 Memórias (A1..H8) com serialização binária + checksum para MicroSD
// ============================================================================

enum class JP8Page : uint8_t {
  VCO   = 0,
  VCF   = 1,
  ENV   = 2,
  MOD   = 3,
  PATCH = 4,
  SYS   = 5,
  FX    = 6 // 7ª Tela: Master Effect Plus (Delay + Reverb, mapeada no Pad 4 / CC 47 — Topo Coluna 4)
};

enum class PanelButton : uint8_t {
  BTN_PAGE_MINUS = 0, // GPB0 (Pino 1 MCP23017) — Botão 1: PÁGINA - (Desce / Volta página: FX->SYS->PATCH->MOD->ENV->VCF->VCO)
  BTN_SW1        = 1, // GPB1 (Pino 2 MCP23017) — Switch Contextual R1 da Página Ativa
  BTN_SW2        = 2, // GPB2 (Pino 3 MCP23017) — Switch Contextual R2 da Página Ativa
  BTN_PAGE_PLUS  = 3, // GPB3 (Pino 4 MCP23017) — Botão 4: PÁGINA + (Sobe / Avança página: VCO->VCF->ENV->MOD->PATCH->SYS->FX)
  BTN_SW3        = 4, // GPB4 (Pino 5 MCP23017) — Switch Contextual R3 da Página Ativa
  BTN_SW4        = 5, // GPB5 (Pino 6 MCP23017) — Switch Contextual R4 da Página Ativa
  BTN_SW5        = 6, // GPB6 (Pino 7 MCP23017) — Switch Contextual R5 da Página Ativa
  BTN_SW6        = 7, // GPB7 (Pino 8 MCP23017) — Switch Contextual R6 da Página Ativa
  // Aliases compatíveis:
  BTN_VCO        = 0,
  BTN_VCF        = 1,
  BTN_ENV        = 1,
  BTN_MOD        = 2,
  BTN_PATCH      = 4,
  BTN_SYS        = 5,
  BTN_COMPARE    = 6,
  BTN_ENV_TOGGLE = 7
};

enum class SurfaceAction : uint8_t {
  NONE          = 0,
  LOAD_PATCH_SD = 1,
  SAVE_PATCH_SD = 2,
  RUN_COMPU_TUNE = 3
};

// Decodificador de quadratura Gray-Code imune a ruído mecânico para encoders EC11
inline int8_t decodeQuadratureStep(uint8_t prevAB, uint8_t currAB) {
  static constexpr int8_t kTable[16] = {
     0, -1,  1,  0,
     1,  0,  0, -1,
    -1,  0,  0,  1,
     0,  1, -1,  0
  };
  return kTable[((prevAB & 0x03u) << 2) | (currAB & 0x03u)];
}

// Registro serializável de Patch para cartão MicroSD (/JP8_PATCHES/SLOT_XX.JP8)
struct JP8PatchRecord {
  static constexpr uint32_t kMagic = 0x4A503831u; // "JP81"
  static constexpr uint16_t kVersion = 2;

  uint32_t magic = kMagic;
  uint16_t version = kVersion;
  uint16_t reserved = 0;
  char name[24] = {0};

  // Campos escalares determinísticos (sem ponteiros) para gravação segura em SD
  int8_t  vco1OctaveShift = 0;
  uint8_t vco1Wave = 1;
  float   crossModDepth = 0.0f;
  float   vco1ModEnv = 0.0f;
  float   vco1ModLfo = 0.0f;
  float   vco1Pw = 0.5f;
  float   vco1PwmDepth = 0.0f;

  int8_t  vco2OctaveShift = 0;
  uint8_t vco2LowFreq = 0;
  float   vco2FineCents = 0.0f;
  uint8_t vco2Wave = 1;
  uint8_t hardSync = 0;
  float   vco2Pw = 0.5f;

  float   sourceMix = 0.5f;
  float   hpfCutoffHz = 20.0f;

  float   vcfCutoffHz = 1800.0f;
  float   vcfResonance = 2.0f;
  uint8_t vcfSlopeDb = 24;
  float   vcfEnvMod = 4.0f;
  int8_t  vcfEnvPolarity = 1;
  uint8_t vcfEnvFromEnv2 = 0;
  float   vcfLfoMod = 0.0f;
  float   vcfKeyFollow = 0.5f;

  float   vcaLevel = 0.8f;
  float   vcaLfoMod = 0.0f;

  float   env1AttackSec = 0.02f;
  float   env1DecaySec = 0.45f;
  float   env1Sustain = 0.35f;
  float   env1ReleaseSec = 0.35f;
  uint8_t env1KeyFollow = 0;

  float   env2AttackSec = 0.02f;
  float   env2DecaySec = 0.55f;
  float   env2Sustain = 0.70f;
  float   env2ReleaseSec = 0.45f;
  uint8_t env2KeyFollow = 0;

  float   lfoRateHz = 4.2f;
  float   lfoDelaySec = 0.0f;
  uint8_t lfoWave = 1;
  float   portamentoSec = 0.0f;
  uint8_t keyMode = 0;
  float   unisonDetuneCents = 10.0f;
  float   pitchBendRangeSemi = 2.0f;

  // Master Effect Plus (True-Stereo Delay + Lexicon/Dattorro Reverb + Chorus)
  uint8_t chorusEnabled = 0;
  uint8_t delayEnabled = 0;
  uint8_t delayMode = 1; // 0=STEREO, 1=STUDIO, 2=HALL
  uint8_t delayPingPong = 1;
  float   delayTimeSec = 0.360f;
  float   delayFeedback = 0.420f;
  float   delayToneHz = 4800.0f;
  float   delayMix = 0.340f;
  uint8_t reverbEnabled = 0;
  uint8_t reverbMode = 2; // 0=STEREO, 1=STUDIO, 2=HALL
  float   reverbSize = 0.780f;
  float   reverbDecay = 0.720f;
  float   reverbToneHz = 5800.0f;
  float   reverbMix = 0.380f;

  // Roland Jupiter-8 Dual Layer Mode (KEY MODE: DUAL)
  uint8_t dualModeEnabled = 0;
  uint8_t dualLowerSlot = 2;
  float   dualBalance = 0.500f;

  uint32_t checksum = 0;

  static uint32_t computeFnv1a(const uint8_t* data, size_t len) {
    uint32_t hash = 2166136261u;
    for (size_t i = 0; i < len; ++i) {
      hash ^= data[i];
      hash *= 16777619u;
    }
    return hash;
  }

  void sealChecksum() {
    checksum = 0;
    checksum = computeFnv1a(reinterpret_cast<const uint8_t*>(this), sizeof(JP8PatchRecord) - sizeof(uint32_t));
  }

  bool verifyChecksum() const {
    if (magic != kMagic || version != kVersion) return false;
    const uint32_t expected = computeFnv1a(
      reinterpret_cast<const uint8_t*>(this),
      sizeof(JP8PatchRecord) - sizeof(uint32_t)
    );
    return checksum == expected;
  }

  static JP8PatchRecord fromParameters(const JP8Parameters& p, const char* customName = nullptr) {
    JP8PatchRecord r;
    const char* srcName = (customName && customName[0] != '\0') ? customName : (p.patchName ? p.patchName : "JP-8 Patch");
    std::snprintf(r.name, sizeof(r.name), "%s", srcName);

    r.vco1OctaveShift = p.vco1OctaveShift;
    r.vco1Wave = static_cast<uint8_t>(p.vco1Wave);
    r.crossModDepth = p.crossModDepth;
    r.vco1ModEnv = p.vco1ModEnv;
    r.vco1ModLfo = p.vco1ModLfo;
    r.vco1Pw = p.vco1Pw;
    r.vco1PwmDepth = p.vco1PwmDepth;

    r.vco2OctaveShift = p.vco2OctaveShift;
    r.vco2LowFreq = p.vco2LowFreq ? 1 : 0;
    r.vco2FineCents = p.vco2FineCents;
    r.vco2Wave = static_cast<uint8_t>(p.vco2Wave);
    r.hardSync = p.hardSync ? 1 : 0;
    r.vco2Pw = p.vco2Pw;

    r.sourceMix = p.sourceMix;
    r.hpfCutoffHz = p.hpfCutoffHz;

    r.vcfCutoffHz = p.vcfCutoffHz;
    r.vcfResonance = p.vcfResonance;
    r.vcfSlopeDb = p.vcfSlopeDb;
    r.vcfEnvMod = p.vcfEnvMod;
    r.vcfEnvPolarity = p.vcfEnvPolarity;
    r.vcfEnvFromEnv2 = p.vcfEnvFromEnv2 ? 1 : 0;
    r.vcfLfoMod = p.vcfLfoMod;
    r.vcfKeyFollow = p.vcfKeyFollow;

    r.vcaLevel = p.vcaLevel;
    r.vcaLfoMod = p.vcaLfoMod;

    r.env1AttackSec = p.env1AttackSec;
    r.env1DecaySec = p.env1DecaySec;
    r.env1Sustain = p.env1Sustain;
    r.env1ReleaseSec = p.env1ReleaseSec;
    r.env1KeyFollow = p.env1KeyFollow ? 1 : 0;

    r.env2AttackSec = p.env2AttackSec;
    r.env2DecaySec = p.env2DecaySec;
    r.env2Sustain = p.env2Sustain;
    r.env2ReleaseSec = p.env2ReleaseSec;
    r.env2KeyFollow = p.env2KeyFollow ? 1 : 0;

    r.lfoRateHz = p.lfoRateHz;
    r.lfoDelaySec = p.lfoDelaySec;
    r.lfoWave = static_cast<uint8_t>(p.lfoWave);
    r.portamentoSec = p.portamentoSec;
    r.keyMode = static_cast<uint8_t>(p.keyMode);
    r.unisonDetuneCents = p.unisonDetuneCents;
    r.pitchBendRangeSemi = p.pitchBendRangeSemi;

    r.chorusEnabled = p.chorusEnabled ? 1 : 0;
    r.delayEnabled = p.delayEnabled ? 1 : 0;
    r.delayMode = p.delayMode % 3u;
    r.delayPingPong = p.delayPingPong ? 1 : 0;
    r.delayTimeSec = p.delayTimeSec;
    r.delayFeedback = p.delayFeedback;
    r.delayToneHz = p.delayToneHz;
    r.delayMix = p.delayMix;
    r.reverbEnabled = p.reverbEnabled ? 1 : 0;
    r.reverbMode = p.reverbMode % 3u;
    r.reverbSize = p.reverbSize;
    r.reverbDecay = p.reverbDecay;
    r.reverbToneHz = p.reverbToneHz;
    r.reverbMix = p.reverbMix;

    r.dualModeEnabled = p.dualModeEnabled ? 1 : 0;
    r.dualLowerSlot = p.dualLowerSlot % 64u;
    r.dualBalance = std::clamp(p.dualBalance, 0.0f, 1.0f);

    r.sealChecksum();
    return r;
  }

  JP8Parameters toParameters(char* stableNameStorage, size_t storageSize) const {
    JP8Parameters p = makeDefaultJP8Patch();
    if (stableNameStorage && storageSize > 1) {
      std::snprintf(stableNameStorage, storageSize, "%s", name);
      p.patchName = stableNameStorage;
    }

    p.vco1OctaveShift = vco1OctaveShift;
    p.vco1Wave = static_cast<JP8Wave>(std::min<uint8_t>(vco1Wave, 4));
    p.crossModDepth = crossModDepth;
    p.vco1ModEnv = vco1ModEnv;
    p.vco1ModLfo = vco1ModLfo;
    p.vco1Pw = vco1Pw;
    p.vco1PwmDepth = vco1PwmDepth;

    p.vco2OctaveShift = vco2OctaveShift;
    p.vco2LowFreq = (vco2LowFreq != 0);
    p.vco2FineCents = vco2FineCents;
    p.vco2Wave = static_cast<JP8Wave>(std::min<uint8_t>(vco2Wave, 4));
    p.hardSync = (hardSync != 0);
    p.vco2Pw = vco2Pw;

    p.sourceMix = sourceMix;
    p.hpfCutoffHz = hpfCutoffHz;

    p.vcfCutoffHz = vcfCutoffHz;
    p.vcfResonance = vcfResonance;
    p.vcfSlopeDb = (vcfSlopeDb == 12) ? 12 : 24;
    p.vcfEnvMod = vcfEnvMod;
    p.vcfEnvPolarity = (vcfEnvPolarity < 0) ? -1 : 1;
    p.vcfEnvFromEnv2 = (vcfEnvFromEnv2 != 0);
    p.vcfLfoMod = vcfLfoMod;
    p.vcfKeyFollow = vcfKeyFollow;

    p.vcaLevel = vcaLevel;
    p.vcaLfoMod = vcaLfoMod;

    p.env1AttackSec = env1AttackSec;
    p.env1DecaySec = env1DecaySec;
    p.env1Sustain = env1Sustain;
    p.env1ReleaseSec = env1ReleaseSec;
    p.env1KeyFollow = (env1KeyFollow != 0);

    p.env2AttackSec = env2AttackSec;
    p.env2DecaySec = env2DecaySec;
    p.env2Sustain = env2Sustain;
    p.env2ReleaseSec = env2ReleaseSec;
    p.env2KeyFollow = (env2KeyFollow != 0);

    p.lfoRateHz = lfoRateHz;
    p.lfoDelaySec = lfoDelaySec;
    p.lfoWave = static_cast<JP8LfoWave>(std::min<uint8_t>(lfoWave, 4));
    p.portamentoSec = portamentoSec;
    p.keyMode = static_cast<JP8KeyMode>(std::min<uint8_t>(keyMode, 3));
    p.unisonDetuneCents = unisonDetuneCents;
    p.pitchBendRangeSemi = pitchBendRangeSemi;

    p.chorusEnabled = (chorusEnabled != 0);
    p.delayEnabled = (delayEnabled != 0);
    p.delayMode = delayMode % 3u;
    p.delayPingPong = (delayPingPong != 0);
    p.delayTimeSec = std::clamp(delayTimeSec, 0.040f, 0.720f);
    p.delayFeedback = std::clamp(delayFeedback, 0.0f, 0.88f);
    p.delayToneHz = std::clamp(delayToneHz, 800.0f, 12000.0f);
    p.delayMix = std::clamp(delayMix, 0.0f, 1.0f);
    p.reverbEnabled = (reverbEnabled != 0);
    p.reverbMode = reverbMode % 3u;
    p.reverbSize = std::clamp(reverbSize, 0.10f, 1.0f);
    p.reverbDecay = std::clamp(reverbDecay, 0.10f, 0.95f);
    p.reverbToneHz = std::clamp(reverbToneHz, 1000.0f, 14000.0f);
    p.reverbMix = std::clamp(reverbMix, 0.0f, 1.0f);

    p.dualModeEnabled = (dualModeEnabled != 0);
    p.dualLowerSlot = dualLowerSlot % 64u;
    p.dualBalance = std::clamp(dualBalance, 0.0f, 1.0f);
    return p;
  }
};

struct FaderChannelState {
  uint16_t rawAdc = 0;
  float    physicalNorm = 0.0f;
  float    targetNorm = 0.0f;
  bool     initialized = false;
  bool     caught = true;
};

class JP8ControlSurface {
public:
  static constexpr uint8_t  kNumFaders = 8;
  static constexpr uint8_t  kNumPatchSlots = 64; // Bancos A1..H8
  static constexpr uint16_t kAdcHysteresis = 14; // ~0.34% deadband em ADC 12-bit (0..4095)
  static constexpr float    kCatchWindow = 0.035f;

  JP8ControlSurface() {
    JP8Parameters initP = makeDefaultJP8Patch();
    loadParameters(initP, 0);
  }

  void loadParameters(const JP8Parameters& p, uint8_t slotIndex) {
    const bool keepDualMode = activeParams_.dualModeEnabled;
    const uint8_t keepLowerSlot = activeParams_.dualLowerSlot;
    const float keepDualBal = activeParams_.dualBalance;
    activeParams_ = p;
    if (keepDualMode && !p.dualModeEnabled) {
      activeParams_.dualModeEnabled = true;
      activeParams_.dualLowerSlot = keepLowerSlot;
      activeParams_.dualBalance = keepDualBal;
    }
    if (p.patchName) {
      std::snprintf(activeNameBuf_, sizeof(activeNameBuf_), "%s", p.patchName);
      activeParams_.patchName = activeNameBuf_;
    }
    savedSnapshot_ = activeParams_;
    currentSlot_ = slotIndex % kNumPatchSlots;
    compareActive_ = false;
    invalidateAllFaders();
  }

  static constexpr uint8_t kNumPages = 7; // VCO(0), VCF(1), ENV(2), MOD(3), PATCH(4), SYS(5), FX(6)

  const JP8Parameters& parameters() const { return activeParams_; }
  JP8Page activePage() const { return page_; }
  void selectPage(JP8Page p) {
    if (page_ != p) {
      page_ = p;
      selectedParam_ = 0;
    }
  }
  // Navegação cíclica de páginas (+1 = Sobe/Próxima página via Botão 1 GPB0; -1 = Desce/Página anterior via Botão 2 GPB1)
  void stepPage(int8_t delta) {
    const int cur = static_cast<int>(page_);
    const int next = ((cur + static_cast<int>(delta)) % static_cast<int>(kNumPages) + static_cast<int>(kNumPages)) % static_cast<int>(kNumPages);
    page_ = static_cast<JP8Page>(next);
    selectedParam_ = 0;
  }
  void setSelectedParam(uint8_t idx) {
    const uint8_t count = paramCountForPage(page_);
    selectedParam_ = (count > 0) ? (idx % count) : 0;
  }
  void setCurrentSlot(uint8_t slot) {
    currentSlot_ = slot % kNumPatchSlots;
  }
  void setMasterVolumeNorm(float norm0To1) {
    activeParams_.vcaLevel = std::clamp(norm0To1, 0.0f, 1.0f);
    if (compareActive_) compareActive_ = false;
  }
  void toggleDualMode(char* bannerOut = nullptr, size_t bannerLen = 0) {
    activeParams_.dualModeEnabled = !activeParams_.dualModeEnabled;
    if (compareActive_) compareActive_ = false;
    if (bannerOut && bannerLen > 0) {
      char loCode[8];
      formatSlotCode(activeParams_.dualLowerSlot, loCode, sizeof(loCode));
      std::snprintf(bannerOut, bannerLen, "%s (LOW [%s] %.0f%%)",
                    activeParams_.dualModeEnabled ? "DUAL LAYER" : "WHOLE 8-V",
                    loCode, activeParams_.dualBalance * 100.0f);
    }
  }
  uint8_t selectedParamIndex() const { return selectedParam_; }
  bool isFineMode() const { return fineMode_; }
  bool isEditingEnv2() const { return editingEnv2_; }
  bool isCompareActive() const { return compareActive_; }
  bool isFaderPickupEnabled() const { return faderPickupEnabled_; }
  uint8_t currentSlot() const { return currentSlot_; }
  uint8_t midiChannel() const { return midiChannel_; }
  const FaderChannelState& faderState(uint8_t ch) const { return faders_[ch % kNumFaders]; }

  static void formatSlotCode(uint8_t slot, char* out, size_t len) {
    const uint8_t clamped = slot % kNumPatchSlots;
    const char bank = static_cast<char>('A' + (clamped / 8));
    const uint8_t num = static_cast<uint8_t>((clamped % 8) + 1);
    std::snprintf(out, len, "%c%u", bank, static_cast<unsigned>(num));
  }

  // Sincroniza parâmetros externos vindos do Launchkey MK4 via TRS MIDI
  void syncExternalParameters(const JP8Parameters& p) {
    activeParams_ = p;
    if (p.patchName && p.patchName != activeNameBuf_) {
      std::snprintf(activeNameBuf_, sizeof(activeNameBuf_), "%s", p.patchName);
      activeParams_.patchName = activeNameBuf_;
    }
    invalidateAllFaders();
  }

  // --- Mapeamento Contextual por Página dos 8 Knobs do Launchkey MK4 (CC 21..28 -> knobIdx 0..7) ---
  // REGRA ESTRITA DEFINIDA PELO USUÁRIO:
  //   - K1..K8 (CC 21..28): 100% CONTROLES DESLIZANTES CONTÍNUOS (Sliders 0..127) da página ativa!
  //   - R1..R6 (6 Pads da Direita: CC 51,50,49,43,42,41): 100% SWITCHES / SELETORES DISCRETOS da página ativa!
  //   - 6 Pads da Esquerda (CC 44,45,46,36,37,38): Seleção das 6 Páginas de Tela (VCO, VCF, ENV, MOD, PATCH, SYS).
  //   - Fader 9 (CC 79): Reservado para Volume Geral (Master VCA).
  bool applyContextualKnob(uint8_t knobIdx0To7, uint8_t val0To127) {
    const uint8_t k = knobIdx0To7 & 0x07u;
    const float norm = std::clamp(static_cast<float>(val0To127) / 127.0f, 0.0f, 1.0f);
    if (compareActive_) compareActive_ = false;

    switch (page_) {
      case JP8Page::VCO:
        selectedParam_ = k;
        switch (k) {
          case 0: // K1 (CC 21) -> VCO-1 Pulse Width Slider (5%..95%)
            activeParams_.vco1Pw = 0.05f + norm * 0.90f;
            break;
          case 1: // K2 (CC 22) -> VCO-1 PWM Depth Slider (0.0..10.0)
            activeParams_.vco1PwmDepth = norm * 10.0f;
            break;
          case 2: // K3 (CC 23) -> Cross-Mod Depth Slider (0.0..10.0)
            activeParams_.crossModDepth = norm * 10.0f;
            break;
          case 3: // K4 (CC 24) -> VCO-1 LFO Mod Depth Slider (0.0..10.0)
            activeParams_.vco1ModLfo = norm * 10.0f;
            break;
          case 4: // K5 (CC 25) -> VCO-1 Env-1 Mod Depth Slider (0.0..10.0)
            activeParams_.vco1ModEnv = norm * 10.0f;
            break;
          case 5: // K6 (CC 26) -> VCO-2 Fine Tune / Detune Slider (-50c..+50c)
            activeParams_.vco2FineCents = (norm - 0.5f) * 100.0f;
            break;
          case 6: // K7 (CC 27) -> VCO-2 Pulse Width Slider (5%..95%)
            activeParams_.vco2Pw = 0.05f + norm * 0.90f;
            break;
          case 7: // K8 (CC 28) -> Source Mix Slider (VCO-1 <-> VCO-2)
            activeParams_.sourceMix = norm;
            break;
        }
        invalidateAllFaders();
        return true;

      case JP8Page::VCF:
        selectedParam_ = k;
        switch (k) {
          case 0: // K1 (CC 21) -> HPF Cutoff Slider (20 Hz..1480 Hz)
            activeParams_.hpfCutoffHz = 20.0f * std::exp2(norm * 6.2f);
            break;
          case 1: // K2 (CC 22) -> IR3109 VCF Cutoff Slider (30 Hz..18 kHz)
            activeParams_.vcfCutoffHz = 30.0f * std::exp2(norm * 9.2f);
            break;
          case 2: // K3 (CC 23) -> IR3109 VCF Resonance Slider (0.0..10.0)
            activeParams_.vcfResonance = norm * 10.0f;
            break;
          case 3: // K4 (CC 24) -> VCF Env Mod Depth Slider (0.0..10.0)
            activeParams_.vcfEnvMod = norm * 10.0f;
            break;
          case 4: // K5 (CC 25) -> VCF LFO Mod Depth Slider (0.0..10.0)
            activeParams_.vcfLfoMod = norm * 10.0f;
            break;
          case 5: // K6 (CC 26) -> VCF Key Follow Slider (0%..120%)
            activeParams_.vcfKeyFollow = norm * 1.2f;
            break;
          case 6: // K7 (CC 27) -> VCA Level Slider (5%..100%)
            activeParams_.vcaLevel = std::clamp(0.05f + norm * 0.95f, 0.05f, 1.0f);
            break;
          case 7: // K8 (CC 28) -> VCA LFO Mod (Tremolo) Slider (0.0..10.0)
            activeParams_.vcaLfoMod = norm * 10.0f;
            break;
        }
        invalidateAllFaders();
        return true;

      case JP8Page::ENV:
        selectedParam_ = k;
        editingEnv2_ = (k >= 4);
        switch (k) {
          case 0: // K1 (CC 21) -> ENV-1 Attack Slider (1 ms..2500 ms)
            activeParams_.env1AttackSec = 0.001f + norm * 2.5f;
            break;
          case 1: // K2 (CC 22) -> ENV-1 Decay Slider (10 ms..4000 ms)
            activeParams_.env1DecaySec = 0.010f + norm * 4.0f;
            break;
          case 2: // K3 (CC 23) -> ENV-1 Sustain Slider (0%..100%)
            activeParams_.env1Sustain = norm;
            break;
          case 3: // K4 (CC 24) -> ENV-1 Release Slider (10 ms..4000 ms)
            activeParams_.env1ReleaseSec = 0.010f + norm * 4.0f;
            break;
          case 4: // K5 (CC 25) -> ENV-2 Attack Slider (1 ms..2500 ms)
            activeParams_.env2AttackSec = 0.001f + norm * 2.5f;
            break;
          case 5: // K6 (CC 26) -> ENV-2 Decay Slider (10 ms..4000 ms)
            activeParams_.env2DecaySec = 0.010f + norm * 4.0f;
            break;
          case 6: // K7 (CC 27) -> ENV-2 Sustain Slider (0%..100%)
            activeParams_.env2Sustain = norm;
            break;
          case 7: // K8 (CC 28) -> ENV-2 Release Slider (10 ms..4000 ms)
            activeParams_.env2ReleaseSec = 0.010f + norm * 4.0f;
            break;
        }
        invalidateAllFaders();
        return true;

      case JP8Page::MOD:
        selectedParam_ = k;
        switch (k) {
          case 0: // K1 (CC 21) -> LFO Rate Slider (0.1..30.0 Hz)
            activeParams_.lfoRateHz = 0.1f + norm * 29.9f;
            break;
          case 1: // K2 (CC 22) -> LFO Delay Time Slider (0.0..3.0 s)
            activeParams_.lfoDelaySec = norm * 3.0f;
            break;
          case 2: // K3 (CC 23) -> VCO LFO Mod Depth Slider (0.0..10.0)
            activeParams_.vco1ModLfo = norm * 10.0f;
            break;
          case 3: // K4 (CC 24) -> VCF LFO Mod Depth Slider (0.0..10.0)
            activeParams_.vcfLfoMod = norm * 10.0f;
            break;
          case 4: // K5 (CC 25) -> VCA LFO Mod Depth Slider (0.0..10.0)
            activeParams_.vcaLfoMod = norm * 10.0f;
            break;
          case 5: // K6 (CC 26) -> VCO-1 PWM Depth Slider (0.0..10.0)
            activeParams_.vco1PwmDepth = norm * 10.0f;
            break;
          case 6: // K7 (CC 27) -> Portamento Glide Time Slider (0..1500 ms)
            activeParams_.portamentoSec = norm * 1.5f;
            break;
          case 7: // K8 (CC 28) -> Unison Detune Spread Slider (0..50 cents)
            activeParams_.unisonDetuneCents = norm * 50.0f;
            break;
        }
        return true;

      case JP8Page::PATCH: {
        selectedParam_ = k;
        switch (k) {
          case 0: // K1 (CC 21) -> Varre todos os 64 Slots Upper (A1..H8)
            currentSlot_ = static_cast<uint8_t>(std::clamp<int>((val0To127 * 64) / 128, 0, 63));
            return false;
          case 1: { // K2 (CC 22) -> Varre o Banco A..H (mantendo o número 1..8)
            const uint8_t bank = static_cast<uint8_t>(std::clamp<int>((val0To127 * 8) / 128, 0, 7));
            currentSlot_ = static_cast<uint8_t>(bank * 8 + (currentSlot_ % 8));
            return false;
          }
          case 2: { // K3 (CC 23) -> Varre o Patch 1..8 dentro do Banco atual
            const uint8_t num = static_cast<uint8_t>(std::clamp<int>((val0To127 * 8) / 128, 0, 7));
            currentSlot_ = static_cast<uint8_t>((currentSlot_ / 8) * 8 + num);
            return false;
          }
          case 3: // K4 (CC 24) -> Macro VCF Cutoff Slider
            activeParams_.vcfCutoffHz = 30.0f * std::exp2(norm * 9.2f);
            return true;
          case 4: // K5 (CC 25) -> Macro VCF Resonance Slider
            activeParams_.vcfResonance = norm * 10.0f;
            return true;
          case 5: // K6 (CC 26) -> Macro VCF Env Mod Slider
            activeParams_.vcfEnvMod = norm * 10.0f;
            return true;
          case 6: // K7 (CC 27) -> Dual Layer Lower Patch Slot Selector (A1..H8 = 0..63)
            activeParams_.dualLowerSlot = static_cast<uint8_t>(std::clamp<int>((val0To127 * 64) / 128, 0, 63));
            return true;
          case 7: // K8 (CC 28) -> Dual Layer Upper/Lower Balance Slider (0% = Upper, 50% = 50/50, 100% = Lower)
            activeParams_.dualBalance = norm;
            return true;
        }
        return false;
      }

      case JP8Page::SYS:
        selectedParam_ = k;
        switch (k) {
          case 0: // K1 (CC 21) -> Master VCA Volume Slider (5%..100%)
            activeParams_.vcaLevel = std::clamp(0.05f + norm * 0.95f, 0.05f, 1.0f);
            return true;
          case 1: // K2 (CC 22) -> Unison Spread Detune Slider (0..50 cents)
            activeParams_.unisonDetuneCents = norm * 50.0f;
            return true;
          case 2: // K3 (CC 23) -> Pitch Bend Range Slider (+/-1..12 ST)
            activeParams_.pitchBendRangeSemi = std::round(1.0f + norm * 11.0f);
            return true;
          case 3: // K4 (CC 24) -> Portamento Glide Time Slider (0..1.5 s)
            activeParams_.portamentoSec = norm * 1.5f;
            return true;
          case 4: // K5 (CC 25) -> VCO-1 PWM Depth Slider (0..10)
            activeParams_.vco1PwmDepth = norm * 10.0f;
            return true;
          case 5: // K6 (CC 26) -> VCA LFO Tremolo Mod Slider (0..10)
            activeParams_.vcaLfoMod = norm * 10.0f;
            return true;
          case 6: // K7 (CC 27) -> HPF Bass Trim Slider (20 Hz..1480 Hz)
            activeParams_.hpfCutoffHz = 20.0f * std::exp2(norm * 6.2f);
            return true;
          case 7: // K8 (CC 28) -> VCO-2 Analog Drift / Detune Slider (-50c..+50c)
            activeParams_.vco2FineCents = (norm - 0.5f) * 100.0f;
            return true;
        }
        return false;

      case JP8Page::FX:
        selectedParam_ = k;
        switch (k) {
          case 0: // K1 (CC 21) -> Delay Time Slider (40 ms .. 720 ms)
            activeParams_.delayTimeSec = 0.040f + norm * 0.680f;
            return true;
          case 1: // K2 (CC 22) -> Delay Feedback Slider (0% .. 88%)
            activeParams_.delayFeedback = norm * 0.88f;
            return true;
          case 2: // K3 (CC 23) -> Delay Tone / High-Cut Slider (800 Hz .. 12 kHz)
            activeParams_.delayToneHz = 800.0f * std::exp2(norm * 3.90689f);
            return true;
          case 3: // K4 (CC 24) -> Delay Mix / Wet Level Slider (0% .. 100%)
            activeParams_.delayMix = norm;
            return true;
          case 4: // K5 (CC 25) -> Reverb Room Size Slider (10% .. 100%)
            activeParams_.reverbSize = 0.10f + norm * 0.90f;
            return true;
          case 5: // K6 (CC 26) -> Reverb Decay Time Slider (10% .. 95%)
            activeParams_.reverbDecay = 0.10f + norm * 0.85f;
            return true;
          case 6: // K7 (CC 27) -> Reverb Tone / Damping Slider (1.0 kHz .. 14 kHz)
            activeParams_.reverbToneHz = 1000.0f * std::exp2(norm * 3.80735f);
            return true;
          case 7: // K8 (CC 28) -> Reverb Mix / Wet Level Slider (0% .. 100%)
            activeParams_.reverbMix = norm;
            return true;
        }
        return false;
    }
    return false;
  }

  // --- Mapeamento Contextual dos 6 Pads da Direita (Recrutados da Direita para a Esquerda: R1..R6) ---
  // Dedicados 100% aos SWITCHES / SELETORES DISCRETOS de cada página!
  // Topo Direita -> Esquerda:  R1 = Pad 8 (CC 51), R2 = Pad 7 (CC 50), R3 = Pad 6 (CC 49)
  // Base Direita -> Esquerda:  R4 = Pad 16 (CC 43), R5 = Pad 15 (CC 42), R6 = Pad 14 (CC 41)
  SurfaceAction applyContextualRightPad(uint8_t rightIdx1To6, bool& outParamsChanged, char* bannerOut, size_t bannerLen) {
    outParamsChanged = false;
    if (compareActive_ && !(page_ == JP8Page::PATCH && rightIdx1To6 == 3)) {
      compareActive_ = false;
    }

    switch (page_) {
      case JP8Page::VCO:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Switch VCO-1 Waveform (TRI/SAW/PULSE/SQR/NOISE)
            activeParams_.vco1Wave = cycleWave(activeParams_.vco1Wave, 1);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R1 (PAD8) -> VCO1 WAVE: %s", waveName(activeParams_.vco1Wave));
            break;
          case 2: // R2 (Pad 7 / CC 50): Switch VCO-1 Range (16'/8'/4'/2')
            activeParams_.vco1OctaveShift = static_cast<int8_t>(((activeParams_.vco1OctaveShift + 2) % 4) - 1);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R2 (PAD7) -> VCO1 RANGE: %s", octaveFootName(activeParams_.vco1OctaveShift));
            break;
          case 3: // R3 (Pad 6 / CC 49): Switch VCO-2 Waveform (TRI/SAW/PULSE/SQR/NOISE)
            activeParams_.vco2Wave = cycleWave(activeParams_.vco2Wave, 1);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R3 (PAD6) -> VCO2 WAVE: %s", waveName(activeParams_.vco2Wave));
            break;
          case 4: // R4 (Pad 16 / CC 43): Switch VCO-2 Range (16'/8'/4'/2')
            activeParams_.vco2OctaveShift = static_cast<int8_t>(((activeParams_.vco2OctaveShift + 2) % 4) - 1);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R4 (PAD16) -> VCO2 RANGE: %s", octaveFootName(activeParams_.vco2OctaveShift));
            break;
          case 5: // R5 (Pad 15 / CC 42): Switch VCO-2 Hard Sync (ON / OFF)
            activeParams_.hardSync = !activeParams_.hardSync;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R5 (PAD15) -> HARD SYNC: %s", activeParams_.hardSync ? "ON" : "OFF");
            break;
          case 6: // R6 (Pad 14 / CC 41): Switch VCO-2 Low Freq (SUB / LFO MODE)
            activeParams_.vco2LowFreq = !activeParams_.vco2LowFreq;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> VCO2 LO-FREQ: %s", activeParams_.vco2LowFreq ? "ON" : "OFF");
            break;
        }
        return SurfaceAction::NONE;

      case JP8Page::VCF:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Switch IR3109 Slope (-24dB / -12dB)
            activeParams_.vcfSlopeDb = (activeParams_.vcfSlopeDb == 24) ? 12 : 24;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R1 (PAD8) -> SLOPE: -%u dB", static_cast<unsigned>(activeParams_.vcfSlopeDb));
            break;
          case 2: // R2 (Pad 7 / CC 50): Switch VCF Env Polarity (NORM + / INV -)
            activeParams_.vcfEnvPolarity = (activeParams_.vcfEnvPolarity >= 0) ? -1 : 1;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R2 (PAD7) -> POLARITY: %s", activeParams_.vcfEnvPolarity >= 0 ? "NORM (+)" : "INV (-)");
            break;
          case 3: // R3 (Pad 6 / CC 49): Switch VCF Env Source (ENV-1 / ENV-2)
            activeParams_.vcfEnvFromEnv2 = !activeParams_.vcfEnvFromEnv2;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R3 (PAD6) -> ENV SRC: %s", activeParams_.vcfEnvFromEnv2 ? "ENV-2" : "ENV-1");
            break;
          case 4: // R4 (Pad 16 / CC 43): Switch VCF Key Follow (0% / 100%)
            activeParams_.vcfKeyFollow = (activeParams_.vcfKeyFollow > 0.5f) ? 0.0f : 1.0f;
            selectedParam_ = 5;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R4 (PAD16) -> KEY FOL: %.0f%%", activeParams_.vcfKeyFollow * 100.0f);
            break;
          case 5: // R5 (Pad 15 / CC 42): Switch HPF Bass-Cut (20 Hz / 180 Hz)
            activeParams_.hpfCutoffHz = (activeParams_.hpfCutoffHz > 50.0f) ? 20.0f : 180.0f;
            selectedParam_ = 0;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R5 (PAD15) -> HPF: %.0f Hz", activeParams_.hpfCutoffHz);
            break;
          case 6: // R6 (Pad 14 / CC 41): Switch IR3109 Sweet-Spot Reset (1800 Hz / RES 2.5)
            activeParams_.vcfCutoffHz = 1800.0f;
            activeParams_.vcfResonance = 2.5f;
            selectedParam_ = 1;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> VCF 1800Hz RESET");
            break;
        }
        invalidateAllFaders();
        return SurfaceAction::NONE;

      case JP8Page::ENV:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Switch ENV-1 Key Follow (ON / OFF)
            activeParams_.env1KeyFollow = !activeParams_.env1KeyFollow;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R1 (PAD8) -> ENV1 KEY FOL: %s", activeParams_.env1KeyFollow ? "ON" : "OFF");
            break;
          case 2: // R2 (Pad 7 / CC 50): Switch ENV-2 Key Follow (ON / OFF)
            activeParams_.env2KeyFollow = !activeParams_.env2KeyFollow;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R2 (PAD7) -> ENV2 KEY FOL: %s", activeParams_.env2KeyFollow ? "ON" : "OFF");
            break;
          case 3: // R3 (Pad 6 / CC 49): Switch Foco do Gráfico ADSR (ENV-1 <-> ENV-2)
            toggleActiveEnv();
            std::snprintf(bannerOut, bannerLen, "SW R3 (PAD6) -> VIEW %s", editingEnv2_ ? "ENV-2 (K5..K8)" : "ENV-1 (K1..K4)");
            break;
          case 4: // R4 (Pad 16 / CC 43): Switch VCF Env Source (ENV-1 <-> ENV-2)
            activeParams_.vcfEnvFromEnv2 = !activeParams_.vcfEnvFromEnv2;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R4 (PAD16) -> VCF SRC: %s", activeParams_.vcfEnvFromEnv2 ? "ENV-2" : "ENV-1");
            break;
          case 5: // R5 (Pad 15 / CC 42): Switch Macro ADSR Snappy Brass / Pluck (ENV-1 e ENV-2 compensados)
            activeParams_.env1AttackSec = 0.005f; activeParams_.env1DecaySec = 0.26f;
            activeParams_.env1Sustain   = 0.25f;  activeParams_.env1ReleaseSec = 0.16f;
            activeParams_.env2AttackSec = 0.004f; activeParams_.env2DecaySec = 0.28f;
            activeParams_.env2Sustain   = 0.25f;  activeParams_.env2ReleaseSec = 0.18f;
            outParamsChanged = true;
            invalidateAllFaders();
            std::snprintf(bannerOut, bannerLen, "SW R5 (PAD15) -> ADSR PLUCK/BRASS");
            break;
          case 6: // R6 (Pad 14 / CC 41): Switch Macro ADSR Lush Strings / Pad (ENV-1 e ENV-2 compensados)
            activeParams_.env1AttackSec = 0.25f; activeParams_.env1DecaySec = 0.75f;
            activeParams_.env1Sustain   = 0.80f; activeParams_.env1ReleaseSec = 0.55f;
            activeParams_.env2AttackSec = 0.28f; activeParams_.env2DecaySec = 0.85f;
            activeParams_.env2Sustain   = 0.80f; activeParams_.env2ReleaseSec = 0.60f;
            outParamsChanged = true;
            invalidateAllFaders();
            std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> ADSR LUSH PAD");
            break;
        }
        return SurfaceAction::NONE;

      case JP8Page::MOD:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Switch LFO Waveform (SINE/TRI/SAW/SQR/S&H)
            activeParams_.lfoWave = cycleLfoWave(activeParams_.lfoWave, 1);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R1 (PAD8) -> LFO WAVE: %s", lfoWaveName(activeParams_.lfoWave));
            break;
          case 2: // R2 (Pad 7 / CC 50): Switch Key Assign Mode (POLY-1/POLY-2/UNISON/SOLO)
            activeParams_.keyMode = cycleKeyMode(activeParams_.keyMode, 1);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R2 (PAD7) -> KEY MODE: %s", keyModeName(activeParams_.keyMode));
            break;
          case 3: // R3 (Pad 6 / CC 49): Switch Direto UNISON 8-Voice <-> POLY-1
            activeParams_.keyMode = (activeParams_.keyMode == JP8KeyMode::UNISON) ? JP8KeyMode::POLY1 : JP8KeyMode::UNISON;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R3 (PAD6) -> %s",
                          (activeParams_.keyMode == JP8KeyMode::UNISON) ? "UNISON 8-VOZES" : "POLY-1 MODE");
            break;
          case 4: // R4 (Pad 16 / CC 43): Switch Portamento Glide ON/OFF (0 ms <-> 180 ms)
            activeParams_.portamentoSec = (activeParams_.portamentoSec > 0.01f) ? 0.0f : 0.18f;
            selectedParam_ = 6;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R4 (PAD16) -> GLIDE: %.0f ms", activeParams_.portamentoSec * 1000.0f);
            break;
          case 5: // R5 (Pad 15 / CC 42): Switch LFO Delay ON/OFF (0.0 s <-> 0.8 s)
            activeParams_.lfoDelaySec = (activeParams_.lfoDelaySec > 0.05f) ? 0.0f : 0.80f;
            selectedParam_ = 1;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R5 (PAD15) -> LFO DLY: %.1f s", activeParams_.lfoDelaySec);
            break;
          case 6: // R6 (Pad 14 / CC 41): Switch Pitch Bend Range (2 ST -> 7 ST -> 12 ST)
            if (activeParams_.pitchBendRangeSemi < 4.0f) activeParams_.pitchBendRangeSemi = 7.0f;
            else if (activeParams_.pitchBendRangeSemi < 10.0f) activeParams_.pitchBendRangeSemi = 12.0f;
            else activeParams_.pitchBendRangeSemi = 2.0f;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> BEND: +/-%.0f ST", activeParams_.pitchBendRangeSemi);
            break;
        }
        return SurfaceAction::NONE;

      case JP8Page::PATCH:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Switch LOAD PATCH (Carrega o Slot selecionado A1..H8)
            return SurfaceAction::LOAD_PATCH_SD;
          case 2: // R2 (Pad 7 / CC 50): Switch SAVE PATCH SD (Salva no MicroSD)
            savedSnapshot_ = activeParams_;
            compareActive_ = false;
            return SurfaceAction::SAVE_PATCH_SD;
          case 3: // R3 (Pad 6 / CC 49): Switch COMPARE (EDITED <-> SAVED)
            toggleCompare();
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R3 (PAD6) -> COMPARE: %s", compareActive_ ? "ON" : "OFF");
            return SurfaceAction::NONE;
          case 4: // R4 (Pad 16 / CC 43): Switch NEXT PATCH (+1) e Carrega
            currentSlot_ = static_cast<uint8_t>((currentSlot_ + 1) % kNumPatchSlots);
            return SurfaceAction::LOAD_PATCH_SD;
          case 5: // R5 (Pad 15 / CC 42): Switch PREV PATCH (-1) e Carrega
            currentSlot_ = static_cast<uint8_t>((currentSlot_ + kNumPatchSlots - 1) % kNumPatchSlots);
            return SurfaceAction::LOAD_PATCH_SD;
          case 6: { // R6 (Pad 14 / CC 41): Switch KEY MODE DUAL LAYER (WHOLE 8-Voice <-> DUAL 4+4 Layer)
            activeParams_.dualModeEnabled = !activeParams_.dualModeEnabled;
            outParamsChanged = true;
            char loCode[8];
            formatSlotCode(activeParams_.dualLowerSlot, loCode, sizeof(loCode));
            std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> %s (LOWER [%s])",
                          activeParams_.dualModeEnabled ? "DUAL LAYER ON" : "WHOLE 8-V MODE",
                          loCode);
            return SurfaceAction::NONE;
          }
        }
        return SurfaceAction::NONE;

      case JP8Page::SYS:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Switch COMPU-TUNE 14-Bit Auto-Calibration
            return SurfaceAction::RUN_COMPU_TUNE;
          case 2: // R2 (Pad 7 / CC 50): Switch Fader Mode (CATCH / JUMP)
            faderPickupEnabled_ = !faderPickupEnabled_;
            invalidateAllFaders();
            std::snprintf(bannerOut, bannerLen, "SW R2 (PAD7) -> FADER: %s", faderPickupEnabled_ ? "CATCH" : "JUMP");
            return SurfaceAction::NONE;
          case 3: // R3 (Pad 6 / CC 49): Switch ALL NOTES OFF (PANIC)
            std::snprintf(bannerOut, bannerLen, "SW R3 (PAD6) -> ALL NOTES OFF");
            return SurfaceAction::NONE;
          case 4: // R4 (Pad 16 / CC 43): Switch Encoder Step Resolution (COARSE / FINE)
            fineMode_ = !fineMode_;
            std::snprintf(bannerOut, bannerLen, "SW R4 (PAD16) -> STEP: %s", fineMode_ ? "FINE" : "COARSE");
            return SurfaceAction::NONE;
          case 5: // R5 (Pad 15 / CC 42): Switch Test Chord Audition (tratado em main.cpp)
            std::snprintf(bannerOut, bannerLen, "SW R5 (PAD15) -> TEST CHORD");
            return SurfaceAction::NONE;
          case 6: // R6 (Pad 14 / CC 41): Switch Reset Analog Drift (9.0 cents)
            activeParams_.vco2FineCents = 9.0f;
            selectedParam_ = 7;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> DRIFT RESET +9c");
            return SurfaceAction::NONE;
        }
        return SurfaceAction::NONE;

      case JP8Page::FX: {
        static constexpr const char* kFxModes[3] = {"STEREO", "STUDIO", "HALL"};
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Switch DELAY ON / OFF
            activeParams_.delayEnabled = !activeParams_.delayEnabled;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R1 (PAD8) -> DELAY: %s (%s)",
                          activeParams_.delayEnabled ? "ON" : "OFF",
                          kFxModes[activeParams_.delayMode % 3u]);
            break;
          case 2: // R2 (Pad 7 / CC 50): Switch REVERB ON / OFF
            activeParams_.reverbEnabled = !activeParams_.reverbEnabled;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R2 (PAD7) -> REVERB: %s (%s)",
                          activeParams_.reverbEnabled ? "ON" : "OFF",
                          kFxModes[activeParams_.reverbMode % 3u]);
            break;
          case 3: // R3 (Pad 6 / CC 49): Switch CHORUS BBD ON / OFF
            activeParams_.chorusEnabled = !activeParams_.chorusEnabled;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R3 (PAD6) -> CHORUS BBD: %s", activeParams_.chorusEnabled ? "ON" : "OFF");
            break;
          case 4: // R4 (Pad 16 / CC 43): Switch REVERB MODE (STEREO -> STUDIO -> HALL)
            activeParams_.reverbMode = static_cast<uint8_t>((activeParams_.reverbMode + 1u) % 3u);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R4 (PAD16) -> REV MODE: %s", kFxModes[activeParams_.reverbMode]);
            break;
          case 5: // R5 (Pad 15 / CC 42): Switch DELAY MODE (STEREO -> STUDIO -> HALL)
            activeParams_.delayMode = static_cast<uint8_t>((activeParams_.delayMode + 1u) % 3u);
            activeParams_.delayPingPong = (activeParams_.delayMode != 0u);
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "SW R5 (PAD15) -> DLY MODE: %s", kFxModes[activeParams_.delayMode]);
            break;
          case 6: // R6 (Pad 14 / CC 41): Switch Macro STUDIO+HALL FX ON <-> BYPASS
            if (!activeParams_.delayEnabled || !activeParams_.reverbEnabled) {
              activeParams_.delayEnabled = true;
              activeParams_.delayMode = 1u; // STUDIO
              activeParams_.reverbEnabled = true;
              activeParams_.reverbMode = 2u; // HALL
              std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> STUDIO DLY + HALL REV ON");
            } else {
              activeParams_.delayEnabled = false;
              activeParams_.reverbEnabled = false;
              std::snprintf(bannerOut, bannerLen, "SW R6 (PAD14) -> FX BYPASS (DLY+REV OFF)");
            }
            outParamsChanged = true;
            break;
        }
        return SurfaceAction::NONE;
      }
    }
    return SurfaceAction::NONE;
  }

  // Retorna valor normalizado [0.06..1.0] de qualquer um dos 8 Sliders K1..K8 (0..7) da página ativa
  float knobNormalized(uint8_t knobIdx0To7) const {
    const uint8_t k = knobIdx0To7 & 0x07u;
    float norm = 0.5f;
    switch (page_) {
      case JP8Page::VCO:
        switch (k) {
          case 0: norm = (activeParams_.vco1Pw - 0.05f) / 0.90f; break;
          case 1: norm = activeParams_.vco1PwmDepth / 10.0f; break;
          case 2: norm = activeParams_.crossModDepth / 10.0f; break;
          case 3: norm = activeParams_.vco1ModLfo / 10.0f; break;
          case 4: norm = activeParams_.vco1ModEnv / 10.0f; break;
          case 5: norm = (activeParams_.vco2FineCents + 50.0f) / 100.0f; break;
          case 6: norm = (activeParams_.vco2Pw - 0.05f) / 0.90f; break;
          case 7: norm = activeParams_.sourceMix; break;
        }
        break;
      case JP8Page::VCF:
        switch (k) {
          case 0: norm = std::log2(std::max(20.0f, activeParams_.hpfCutoffHz) / 20.0f) / 6.2f; break;
          case 1: norm = std::log2(std::max(30.0f, activeParams_.vcfCutoffHz) / 30.0f) / 9.2f; break;
          case 2: norm = activeParams_.vcfResonance / 10.0f; break;
          case 3: norm = activeParams_.vcfEnvMod / 10.0f; break;
          case 4: norm = activeParams_.vcfLfoMod / 10.0f; break;
          case 5: norm = activeParams_.vcfKeyFollow / 1.2f; break;
          case 6: norm = activeParams_.vcaLevel; break;
          case 7: norm = activeParams_.vcaLfoMod / 10.0f; break;
        }
        break;
      case JP8Page::ENV:
        switch (k) {
          case 0: norm = (activeParams_.env1AttackSec - 0.001f) / 2.5f; break;
          case 1: norm = (activeParams_.env1DecaySec - 0.010f) / 4.0f; break;
          case 2: norm = activeParams_.env1Sustain; break;
          case 3: norm = (activeParams_.env1ReleaseSec - 0.010f) / 4.0f; break;
          case 4: norm = (activeParams_.env2AttackSec - 0.001f) / 2.5f; break;
          case 5: norm = (activeParams_.env2DecaySec - 0.010f) / 4.0f; break;
          case 6: norm = activeParams_.env2Sustain; break;
          case 7: norm = (activeParams_.env2ReleaseSec - 0.010f) / 4.0f; break;
        }
        break;
      case JP8Page::MOD:
        switch (k) {
          case 0: norm = (activeParams_.lfoRateHz - 0.1f) / 29.9f; break;
          case 1: norm = activeParams_.lfoDelaySec / 3.0f; break;
          case 2: norm = activeParams_.vco1ModLfo / 10.0f; break;
          case 3: norm = activeParams_.vcfLfoMod / 10.0f; break;
          case 4: norm = activeParams_.vcaLfoMod / 10.0f; break;
          case 5: norm = activeParams_.vco1PwmDepth / 10.0f; break;
          case 6: norm = activeParams_.portamentoSec / 1.5f; break;
          case 7: norm = activeParams_.unisonDetuneCents / 50.0f; break;
        }
        break;
      case JP8Page::PATCH:
        switch (k) {
          case 0: norm = static_cast<float>(currentSlot_) / 63.0f; break;
          case 1: norm = static_cast<float>(currentSlot_ / 8) / 7.0f; break;
          case 2: norm = static_cast<float>(currentSlot_ % 8) / 7.0f; break;
          case 3: norm = std::log2(std::max(30.0f, activeParams_.vcfCutoffHz) / 30.0f) / 9.2f; break;
          case 4: norm = activeParams_.vcfResonance / 10.0f; break;
          case 5: norm = activeParams_.vcfEnvMod / 10.0f; break;
          case 6: norm = static_cast<float>(activeParams_.dualLowerSlot % 64u) / 63.0f; break;
          case 7: norm = activeParams_.dualBalance; break;
        }
        break;
      case JP8Page::SYS:
        switch (k) {
          case 0: norm = activeParams_.vcaLevel; break;
          case 1: norm = activeParams_.unisonDetuneCents / 50.0f; break;
          case 2: norm = (activeParams_.pitchBendRangeSemi - 1.0f) / 11.0f; break;
          case 3: norm = activeParams_.portamentoSec / 1.5f; break;
          case 4: norm = activeParams_.vco1PwmDepth / 10.0f; break;
          case 5: norm = activeParams_.vcaLfoMod / 10.0f; break;
          case 6: norm = std::log2(std::max(20.0f, activeParams_.hpfCutoffHz) / 20.0f) / 6.2f; break;
          case 7: norm = (activeParams_.vco2FineCents + 50.0f) / 100.0f; break;
        }
        break;
      case JP8Page::FX:
        switch (k) {
          case 0: norm = (activeParams_.delayTimeSec - 0.040f) / 0.680f; break;
          case 1: norm = activeParams_.delayFeedback / 0.88f; break;
          case 2: norm = std::log2(std::max(800.0f, activeParams_.delayToneHz) / 800.0f) / 3.90689f; break;
          case 3: norm = activeParams_.delayMix; break;
          case 4: norm = (activeParams_.reverbSize - 0.10f) / 0.90f; break;
          case 5: norm = (activeParams_.reverbDecay - 0.10f) / 0.85f; break;
          case 6: norm = std::log2(std::max(1000.0f, activeParams_.reverbToneHz) / 1000.0f) / 3.80735f; break;
          case 7: norm = activeParams_.reverbMix; break;
        }
        break;
    }
    return std::clamp(norm, 0.06f, 1.0f);
  }

  float activeParamNormalized() const {
    return knobNormalized(selectedParam_ & 0x07u);
  }

  // Rótulo curto de 3 letras para cada um dos 8 Sliders K1..K8 na página ativa
  const char* knobShortLabel(uint8_t knobIdx0To7) const {
    const uint8_t k = knobIdx0To7 & 0x07u;
    switch (page_) {
      case JP8Page::VCO: {
        static constexpr const char* kShort[8] = {"PW1", "PWM", "XMD", "LFO", "ENV", "DET", "PW2", "MIX"};
        return kShort[k];
      }
      case JP8Page::VCF: {
        static constexpr const char* kShort[8] = {"HPF", "CUT", "RES", "ENV", "LFO", "KEY", "VCA", "TRM"};
        return kShort[k];
      }
      case JP8Page::ENV: {
        static constexpr const char* kShort[8] = {"A1", "D1", "S1", "R1", "A2", "D2", "S2", "R2"};
        return kShort[k];
      }
      case JP8Page::MOD: {
        static constexpr const char* kShort[8] = {"RAT", "DLY", "VCO", "VCF", "VCA", "PWM", "GLD", "UNI"};
        return kShort[k];
      }
      case JP8Page::PATCH: {
        static constexpr const char* kShort[8] = {"SLT", "BNK", "NUM", "CUT", "RES", "ENV", "LOW", "BAL"};
        return kShort[k];
      }
      case JP8Page::SYS: {
        static constexpr const char* kShort[8] = {"VOL", "UNI", "BND", "GLD", "PWM", "TRM", "HPF", "DFT"};
        return kShort[k];
      }
      case JP8Page::FX: {
        static constexpr const char* kShort[8] = {"DTM", "DFB", "DTN", "DMX", "RSZ", "RDC", "RTN", "RMX"};
        return kShort[k];
      }
    }
    return "PRM";
  }

  // Mapeia cada bit GPB0..GPB7 (Pinos 1..8 do MCP23017) para o índice do Switch Contextual R1..R6 (ou 0 p/ PAGE-/PAGE+):
  //   Pino 1 (bit 0) = PAGE - | Pino 4 (bit 3) = PAGE +
  //   Pino 2 (bit 1) = R1 | Pino 3 (bit 2) = R2 | Pino 5 (bit 4) = R3 | Pino 6 (bit 5) = R4 | Pino 7 (bit 6) = R5 | Pino 8 (bit 7) = R6
  static constexpr uint8_t contextualSwitchIndexForPortBBit(uint8_t bit0To7) {
    switch (bit0To7) {
      case 1: return 1; // Pino 2 (GPB1) -> Switch Contextual R1
      case 2: return 2; // Pino 3 (GPB2) -> Switch Contextual R2
      case 4: return 3; // Pino 5 (GPB4) -> Switch Contextual R3
      case 5: return 4; // Pino 6 (GPB5) -> Switch Contextual R4
      case 6: return 5; // Pino 7 (GPB6) -> Switch Contextual R5
      case 7: return 6; // Pino 8 (GPB7) -> Switch Contextual R6
      default: return 0; // Pino 1 (PAGE -) e Pino 4 (PAGE +)
    }
  }

  // --- Botões do Painel Frontal (MCP23017 Port B: GPB0..GPB7 — Pinos 1 a 8 do CI) ---
  // Botão 1 (GPB0 / Pino 1): PÁGINA - (Desce / Volta página ciclicamente: FX<-SYS<-PATCH<-MOD<-ENV<-VCF<-VCO)
  // Botão 4 (GPB3 / Pino 4): PÁGINA + (Sobe / Avança página ciclicamente: VCO->VCF->ENV->MOD->PATCH->SYS->FX->VCO)
  SurfaceAction pressButton(PanelButton btn) {
    switch (btn) {
      case PanelButton::BTN_PAGE_PLUS:  stepPage(1);  break;
      case PanelButton::BTN_PAGE_MINUS: stepPage(-1); break;
      case PanelButton::BTN_ENV:
        if (page_ == JP8Page::ENV) {
          toggleActiveEnv();
        } else {
          page_ = JP8Page::ENV;
          selectedParam_ = 0;
        }
        break;
      case PanelButton::BTN_MOD:   selectOrCyclePage(JP8Page::MOD, 4);   break;
      case PanelButton::BTN_PATCH: page_ = JP8Page::PATCH; selectedParam_ = 0; break;
      case PanelButton::BTN_SYS:   page_ = JP8Page::SYS;   selectedParam_ = 0; break;
      case PanelButton::BTN_COMPARE:
        toggleCompare();
        break;
      case PanelButton::BTN_ENV_TOGGLE:
        toggleActiveEnv();
        break;
    }
    return SurfaceAction::NONE;
  }

  // --- Encoder 1 (Esquerda: PARAM / SLOT) ---
  void turnParamEncoder(int8_t delta) {
    if (delta == 0) return;
    if (page_ == JP8Page::PATCH) {
      const int next = (static_cast<int>(currentSlot_) + delta + kNumPatchSlots) % kNumPatchSlots;
      currentSlot_ = static_cast<uint8_t>(next);
      return;
    }
    const uint8_t count = paramCountForPage(page_);
    const int next = (static_cast<int>(selectedParam_) + delta + count) % count;
    selectedParam_ = static_cast<uint8_t>(next);
  }

  SurfaceAction pressParamEncoder() {
    if (page_ == JP8Page::PATCH) {
      return SurfaceAction::LOAD_PATCH_SD;
    }
    if (page_ == JP8Page::SYS && selectedParam_ == 0) {
      return SurfaceAction::RUN_COMPU_TUNE;
    }
    if (page_ == JP8Page::ENV) {
      toggleActiveEnv();
      return SurfaceAction::NONE;
    }
    // Alterna rapidamente entre Sub-página A (0..3) e Sub-página B (4..7)
    const uint8_t count = paramCountForPage(page_);
    if (count > 4) {
      selectedParam_ = (selectedParam_ < 4) ? 4 : 0;
    }
    return SurfaceAction::NONE;
  }

  // --- Encoder 2 (Direita: VALUE / FINE / SAVE) ---
  bool turnValueEncoder(int8_t delta) {
    if (delta == 0) return false;
    const float d = static_cast<float>(delta);
    const float fineScale = fineMode_ ? 0.15f : 1.0f;

    switch (page_) {
      case JP8Page::VCO:
        switch (selectedParam_ & 0x07u) {
          case 0: activeParams_.vco1Pw = std::clamp(activeParams_.vco1Pw + d * (fineMode_ ? 0.005f : 0.03f), 0.05f, 0.95f); break;
          case 1: activeParams_.vco1PwmDepth = std::clamp(activeParams_.vco1PwmDepth + d * (0.4f * fineScale), 0.0f, 10.0f); break;
          case 2: activeParams_.crossModDepth = std::clamp(activeParams_.crossModDepth + d * (0.4f * fineScale), 0.0f, 10.0f); break;
          case 3: activeParams_.vco1ModLfo = std::clamp(activeParams_.vco1ModLfo + d * (0.4f * fineScale), 0.0f, 10.0f); break;
          case 4: activeParams_.vco1ModEnv = std::clamp(activeParams_.vco1ModEnv + d * (0.4f * fineScale), 0.0f, 10.0f); break;
          case 5: activeParams_.vco2FineCents = std::clamp(activeParams_.vco2FineCents + d * (fineMode_ ? 0.5f : 2.0f), -50.0f, 50.0f); break;
          case 6: activeParams_.vco2Pw = std::clamp(activeParams_.vco2Pw + d * (fineMode_ ? 0.005f : 0.03f), 0.05f, 0.95f); break;
          case 7: activeParams_.sourceMix = std::clamp(activeParams_.sourceMix + d * (fineMode_ ? 0.01f : 0.05f), 0.0f, 1.0f); break;
        }
        break;

      case JP8Page::VCF:
        switch (selectedParam_ & 0x07u) {
          case 0:
            activeParams_.hpfCutoffHz = std::clamp(activeParams_.hpfCutoffHz + d * (fineMode_ ? 5.0f : 35.0f), 20.0f, 1500.0f);
            break;
          case 1: {
            const float step = fineMode_ ? 5.0f : std::max(15.0f, activeParams_.vcfCutoffHz * 0.06f);
            activeParams_.vcfCutoffHz = std::clamp(activeParams_.vcfCutoffHz + d * step, 25.0f, 18000.0f);
            invalidateFader(0);
            break;
          }
          case 2:
            activeParams_.vcfResonance = std::clamp(activeParams_.vcfResonance + d * (0.3f * fineScale), 0.0f, 10.0f);
            invalidateFader(1);
            break;
          case 3:
            activeParams_.vcfEnvMod = std::clamp(activeParams_.vcfEnvMod + d * (0.3f * fineScale), 0.0f, 10.0f);
            invalidateFader(2);
            break;
          case 4:
            activeParams_.vcfLfoMod = std::clamp(activeParams_.vcfLfoMod + d * (0.3f * fineScale), 0.0f, 10.0f);
            break;
          case 5:
            activeParams_.vcfKeyFollow = std::clamp(activeParams_.vcfKeyFollow + d * (fineMode_ ? 0.02f : 0.08f), 0.0f, 1.2f);
            break;
          case 6:
            activeParams_.vcaLevel = std::clamp(activeParams_.vcaLevel + d * (fineMode_ ? 0.01f : 0.05f), 0.05f, 1.0f);
            break;
          case 7:
            activeParams_.vcaLfoMod = std::clamp(activeParams_.vcaLfoMod + d * (0.3f * fineScale), 0.0f, 10.0f);
            break;
        }
        break;

      case JP8Page::ENV:
        switch (selectedParam_ & 0x07u) {
          case 0: activeParams_.env1AttackSec  = std::clamp(activeParams_.env1AttackSec  + d * (fineMode_ ? 0.002f : 0.04f), 0.001f, 3.0f); invalidateFader(4); break;
          case 1: activeParams_.env1DecaySec   = std::clamp(activeParams_.env1DecaySec   + d * (fineMode_ ? 0.005f : 0.06f), 0.010f, 5.0f); invalidateFader(5); break;
          case 2: activeParams_.env1Sustain    = std::clamp(activeParams_.env1Sustain    + d * (fineMode_ ? 0.01f  : 0.05f), 0.0f,   1.0f); invalidateFader(6); break;
          case 3: activeParams_.env1ReleaseSec = std::clamp(activeParams_.env1ReleaseSec + d * (fineMode_ ? 0.005f : 0.06f), 0.010f, 5.0f); invalidateFader(7); break;
          case 4: activeParams_.env2AttackSec  = std::clamp(activeParams_.env2AttackSec  + d * (fineMode_ ? 0.002f : 0.04f), 0.001f, 3.0f); invalidateFader(4); break;
          case 5: activeParams_.env2DecaySec   = std::clamp(activeParams_.env2DecaySec   + d * (fineMode_ ? 0.005f : 0.06f), 0.010f, 5.0f); invalidateFader(5); break;
          case 6: activeParams_.env2Sustain    = std::clamp(activeParams_.env2Sustain    + d * (fineMode_ ? 0.01f  : 0.05f), 0.0f,   1.0f); invalidateFader(6); break;
          case 7: activeParams_.env2ReleaseSec = std::clamp(activeParams_.env2ReleaseSec + d * (fineMode_ ? 0.005f : 0.06f), 0.010f, 5.0f); invalidateFader(7); break;
        }
        break;

      case JP8Page::MOD:
        switch (selectedParam_ & 0x07u) {
          case 0: activeParams_.lfoRateHz = std::clamp(activeParams_.lfoRateHz + d * (fineMode_ ? 0.05f : 0.5f), 0.05f, 40.0f); break;
          case 1: activeParams_.lfoDelaySec = std::clamp(activeParams_.lfoDelaySec + d * (fineMode_ ? 0.02f : 0.1f), 0.0f, 3.0f); break;
          case 2: activeParams_.vco1ModLfo = std::clamp(activeParams_.vco1ModLfo + d * (0.3f * fineScale), 0.0f, 10.0f); break;
          case 3: activeParams_.vcfLfoMod = std::clamp(activeParams_.vcfLfoMod + d * (0.3f * fineScale), 0.0f, 10.0f); break;
          case 4: activeParams_.vcaLfoMod = std::clamp(activeParams_.vcaLfoMod + d * (0.3f * fineScale), 0.0f, 10.0f); break;
          case 5: activeParams_.vco1PwmDepth = std::clamp(activeParams_.vco1PwmDepth + d * (0.3f * fineScale), 0.0f, 10.0f); break;
          case 6: activeParams_.portamentoSec = std::clamp(activeParams_.portamentoSec + d * (fineMode_ ? 0.01f : 0.05f), 0.0f, 1.5f); break;
          case 7: activeParams_.unisonDetuneCents = std::clamp(activeParams_.unisonDetuneCents + d * (fineMode_ ? 0.5f : 2.0f), 0.0f, 50.0f); break;
        }
        break;

      case JP8Page::PATCH: {
        // Girar Encoder 2 na tela PATCH também navega bancos (A..H) em saltos de 8 slots
        const int next = (static_cast<int>(currentSlot_) + delta * 8 + kNumPatchSlots) % kNumPatchSlots;
        currentSlot_ = static_cast<uint8_t>(next);
        return false;
      }

      case JP8Page::SYS:
        switch (selectedParam_ & 0x07u) {
          case 0: activeParams_.vcaLevel = std::clamp(activeParams_.vcaLevel + d * (fineMode_ ? 0.01f : 0.05f), 0.05f, 1.0f); break;
          case 1: activeParams_.unisonDetuneCents = std::clamp(activeParams_.unisonDetuneCents + d * (fineMode_ ? 0.5f : 2.0f), 0.0f, 50.0f); break;
          case 2: activeParams_.pitchBendRangeSemi = std::clamp(activeParams_.pitchBendRangeSemi + d, 1.0f, 12.0f); break;
          case 3: activeParams_.portamentoSec = std::clamp(activeParams_.portamentoSec + d * (fineMode_ ? 0.01f : 0.05f), 0.0f, 1.5f); break;
          case 4: activeParams_.vco1PwmDepth = std::clamp(activeParams_.vco1PwmDepth + d * (0.3f * fineScale), 0.0f, 10.0f); break;
          case 5: activeParams_.vcaLfoMod = std::clamp(activeParams_.vcaLfoMod + d * (0.3f * fineScale), 0.0f, 10.0f); break;
          case 6: activeParams_.hpfCutoffHz = std::clamp(activeParams_.hpfCutoffHz + d * (fineMode_ ? 5.0f : 35.0f), 20.0f, 1500.0f); break;
          case 7: activeParams_.vco2FineCents = std::clamp(activeParams_.vco2FineCents + d * (fineMode_ ? 0.5f : 2.0f), -50.0f, 50.0f); break;
        }
        break;

      case JP8Page::FX:
        switch (selectedParam_ & 0x07u) {
          case 0: activeParams_.delayTimeSec = std::clamp(activeParams_.delayTimeSec + d * (fineMode_ ? 0.005f : 0.025f), 0.040f, 0.720f); break;
          case 1: activeParams_.delayFeedback = std::clamp(activeParams_.delayFeedback + d * (fineMode_ ? 0.01f : 0.04f), 0.0f, 0.88f); break;
          case 2: activeParams_.delayToneHz = std::clamp(activeParams_.delayToneHz + d * (fineMode_ ? 50.0f : 250.0f), 800.0f, 12000.0f); break;
          case 3: activeParams_.delayMix = std::clamp(activeParams_.delayMix + d * (fineMode_ ? 0.01f : 0.05f), 0.0f, 1.0f); break;
          case 4: activeParams_.reverbSize = std::clamp(activeParams_.reverbSize + d * (fineMode_ ? 0.01f : 0.05f), 0.10f, 1.0f); break;
          case 5: activeParams_.reverbDecay = std::clamp(activeParams_.reverbDecay + d * (fineMode_ ? 0.01f : 0.04f), 0.10f, 0.95f); break;
          case 6: activeParams_.reverbToneHz = std::clamp(activeParams_.reverbToneHz + d * (fineMode_ ? 50.0f : 300.0f), 1000.0f, 14000.0f); break;
          case 7: activeParams_.reverbMix = std::clamp(activeParams_.reverbMix + d * (fineMode_ ? 0.01f : 0.05f), 0.0f, 1.0f); break;
        }
        break;
    }

    if (compareActive_) compareActive_ = false;
    return true;
  }

  SurfaceAction pressValueEncoder() {
    if (page_ == JP8Page::PATCH) {
      savedSnapshot_ = activeParams_;
      compareActive_ = false;
      return SurfaceAction::SAVE_PATCH_SD;
    }
    fineMode_ = !fineMode_;
    return SurfaceAction::NONE;
  }

  // --- Leitura dos 8 Faders Deslizantes B10K via CD74HC4067 (12-bit ADC 0..4095) ---
  // Retorna true apenas quando o fader venceu a histerese E cruzou o ponto Catch/Pickup!
  bool updateFaderAdc(uint8_t ch, uint16_t rawAdc12Bit) {
    if (ch >= kNumFaders) return false;
    FaderChannelState& f = faders_[ch];
    const uint16_t clampedAdc = std::min<uint16_t>(rawAdc12Bit, 4095u);
    const float newNorm = static_cast<float>(clampedAdc) / 4095.0f;

    if (!f.initialized) {
      f.rawAdc = clampedAdc;
      f.physicalNorm = newNorm;
      f.targetNorm = currentParameterNormForFader(ch);
      f.caught = !faderPickupEnabled_ || (std::fabs(newNorm - f.targetNorm) <= kCatchWindow);
      f.initialized = true;
      return false;
    }

    const int diff = static_cast<int>(clampedAdc) - static_cast<int>(f.rawAdc);
    if (std::abs(diff) < static_cast<int>(kAdcHysteresis)) {
      return false;
    }

    const float prevNorm = f.physicalNorm;
    f.rawAdc = clampedAdc;
    f.physicalNorm = newNorm;

    if (faderPickupEnabled_ && !f.caught) {
      const bool crossedUp   = (prevNorm <= f.targetNorm && newNorm >= f.targetNorm);
      const bool crossedDown = (prevNorm >= f.targetNorm && newNorm <= f.targetNorm);
      const bool insideBand  = (std::fabs(newNorm - f.targetNorm) <= kCatchWindow);
      if (crossedUp || crossedDown || insideBand) {
        f.caught = true;
      } else {
        return false; // Ainda aguardando o fader cruzar a marca fantasma (sem salto de áudio!)
      }
    }

    f.targetNorm = newNorm;
    applyFaderNormToParameters(ch, newNorm);
    if (compareActive_) compareActive_ = false;
    return true;
  }

  // --- Formatação de Labels & Valores para os 8 Sliders (K1..K8) na Tela ILI9341 ---
  const char* activeParamLabel() const {
    const uint8_t k = selectedParam_ & 0x07u;
    switch (page_) {
      case JP8Page::VCO: {
        static constexpr const char* kLabels[8] = {
          "VCO1 PULSE WIDTH", "VCO1 PWM DEPTH", "CROSS-MOD DEPTH", "VCO1 LFO MOD",
          "VCO1 ENV1 MOD", "VCO2 FINE TUNE", "VCO2 PULSE WIDTH", "SOURCE MIX V1/V2"
        };
        return kLabels[k];
      }
      case JP8Page::VCF: {
        static constexpr const char* kLabels[8] = {
          "HPF CUTOFF FREQ", "IR3109 VCF CUT", "IR3109 RESONANCE", "VCF ENV MOD",
          "VCF LFO MOD", "VCF KEY FOLLOW", "VCA LEVEL TRIM", "VCA LFO TREMOLO"
        };
        return kLabels[k];
      }
      case JP8Page::ENV: {
        static constexpr const char* kLabels[8] = {
          "ENV1 ATTACK", "ENV1 DECAY", "ENV1 SUSTAIN", "ENV1 RELEASE",
          "ENV2 ATTACK", "ENV2 DECAY", "ENV2 SUSTAIN", "ENV2 RELEASE"
        };
        return kLabels[k];
      }
      case JP8Page::MOD: {
        static constexpr const char* kLabels[8] = {
          "LFO RATE FREQ", "LFO DELAY TIME", "VCO LFO DEPTH", "VCF LFO DEPTH",
          "VCA LFO DEPTH", "PWM LFO DEPTH", "PORTAMENTO GLIDE", "UNISON DETUNE"
        };
        return kLabels[k];
      }
      case JP8Page::PATCH: {
        static constexpr const char* kLabels[8] = {
          "PATCH SLOT A1..H8", "PATCH BANK A..H", "PATCH NUM 1..8", "MACRO VCF CUT",
          "MACRO RESONANCE", "MACRO ENV MOD", "DUAL LOWER PATCH", "DUAL U/L BALANCE"
        };
        return kLabels[k];
      }
      case JP8Page::SYS: {
        static constexpr const char* kLabels[8] = {
          "MASTER VCA LEVEL", "UNISON SPREAD", "PITCH BEND RANGE", "PORTAMENTO TIME",
          "VCO1 PWM DEPTH", "VCA TREMOLO MOD", "HPF BASS TRIM", "VCO2 DRIFT TRIM"
        };
        return kLabels[k];
      }
      case JP8Page::FX: {
        static constexpr const char* kLabels[8] = {
          "DELAY TIME", "DELAY FEEDBACK", "DELAY TONE FILTER", "DELAY WET MIX",
          "REVERB ROOM SIZE", "REVERB DECAY TIME", "REVERB DAMP TONE", "REVERB WET MIX"
        };
        return kLabels[k];
      }
    }
    return "PARAM";
  }

  void formatActiveParamValue(char* out, size_t len) const {
    const uint8_t k = selectedParam_ & 0x07u;
    switch (page_) {
      case JP8Page::VCO:
        switch (k) {
          case 0: std::snprintf(out, len, "%.0f%%", activeParams_.vco1Pw * 100.0f); return;
          case 1: std::snprintf(out, len, "%.2f", activeParams_.vco1PwmDepth); return;
          case 2: std::snprintf(out, len, "%.2f", activeParams_.crossModDepth); return;
          case 3: std::snprintf(out, len, "%.2f", activeParams_.vco1ModLfo); return;
          case 4: std::snprintf(out, len, "%.2f", activeParams_.vco1ModEnv); return;
          case 5: std::snprintf(out, len, "%+.1fc", activeParams_.vco2FineCents); return;
          case 6: std::snprintf(out, len, "%.0f%%", activeParams_.vco2Pw * 100.0f); return;
          case 7: std::snprintf(out, len, "%.0f%% VCO2", activeParams_.sourceMix * 100.0f); return;
        }
        break;
      case JP8Page::VCF:
        switch (k) {
          case 0: std::snprintf(out, len, "%.0f Hz", activeParams_.hpfCutoffHz); return;
          case 1: std::snprintf(out, len, "%.0f Hz", activeParams_.vcfCutoffHz); return;
          case 2: std::snprintf(out, len, "%.2f", activeParams_.vcfResonance); return;
          case 3: std::snprintf(out, len, "%.2f", activeParams_.vcfEnvMod); return;
          case 4: std::snprintf(out, len, "%.2f", activeParams_.vcfLfoMod); return;
          case 5: std::snprintf(out, len, "%.0f%%", activeParams_.vcfKeyFollow * 100.0f); return;
          case 6: std::snprintf(out, len, "%.0f%%", activeParams_.vcaLevel * 100.0f); return;
          case 7: std::snprintf(out, len, "%.2f", activeParams_.vcaLfoMod); return;
        }
        break;
      case JP8Page::ENV:
        switch (k) {
          case 0: std::snprintf(out, len, "%.0f ms", activeParams_.env1AttackSec * 1000.0f); return;
          case 1: std::snprintf(out, len, "%.0f ms", activeParams_.env1DecaySec * 1000.0f); return;
          case 2: std::snprintf(out, len, "%.0f%%", activeParams_.env1Sustain * 100.0f); return;
          case 3: std::snprintf(out, len, "%.0f ms", activeParams_.env1ReleaseSec * 1000.0f); return;
          case 4: std::snprintf(out, len, "%.0f ms", activeParams_.env2AttackSec * 1000.0f); return;
          case 5: std::snprintf(out, len, "%.0f ms", activeParams_.env2DecaySec * 1000.0f); return;
          case 6: std::snprintf(out, len, "%.0f%%", activeParams_.env2Sustain * 100.0f); return;
          case 7: std::snprintf(out, len, "%.0f ms", activeParams_.env2ReleaseSec * 1000.0f); return;
        }
        break;
      case JP8Page::MOD:
        switch (k) {
          case 0: std::snprintf(out, len, "%.2f Hz", activeParams_.lfoRateHz); return;
          case 1: std::snprintf(out, len, "%.2f s", activeParams_.lfoDelaySec); return;
          case 2: std::snprintf(out, len, "%.2f", activeParams_.vco1ModLfo); return;
          case 3: std::snprintf(out, len, "%.2f", activeParams_.vcfLfoMod); return;
          case 4: std::snprintf(out, len, "%.2f", activeParams_.vcaLfoMod); return;
          case 5: std::snprintf(out, len, "%.2f", activeParams_.vco1PwmDepth); return;
          case 6: std::snprintf(out, len, "%.0f ms", activeParams_.portamentoSec * 1000.0f); return;
          case 7: std::snprintf(out, len, "%.1fc", activeParams_.unisonDetuneCents); return;
        }
        break;
      case JP8Page::PATCH: {
        char code[8];
        formatSlotCode(currentSlot_, code, sizeof(code));
        char loCode[8];
        formatSlotCode(activeParams_.dualLowerSlot, loCode, sizeof(loCode));
        switch (k) {
          case 0: std::snprintf(out, len, "SD [%s]", code); return;
          case 1: std::snprintf(out, len, "BANK %c [%s]", static_cast<char>('A' + (currentSlot_ / 8)), code); return;
          case 2: std::snprintf(out, len, "NUM %u [%s]", static_cast<unsigned>((currentSlot_ % 8) + 1), code); return;
          case 3: std::snprintf(out, len, "%.0f Hz", activeParams_.vcfCutoffHz); return;
          case 4: std::snprintf(out, len, "%.2f", activeParams_.vcfResonance); return;
          case 5: std::snprintf(out, len, "%.2f", activeParams_.vcfEnvMod); return;
          case 6: std::snprintf(out, len, "LOW [%s]", loCode); return;
          case 7: std::snprintf(out, len, "U:%2.0f/L:%2.0f", (1.0f - activeParams_.dualBalance) * 100.0f, activeParams_.dualBalance * 100.0f); return;
        }
        return;
      }
      case JP8Page::SYS:
        switch (k) {
          case 0: std::snprintf(out, len, "%.0f%%", activeParams_.vcaLevel * 100.0f); return;
          case 1: std::snprintf(out, len, "%.1fc", activeParams_.unisonDetuneCents); return;
          case 2: std::snprintf(out, len, "+/-%.0f ST", activeParams_.pitchBendRangeSemi); return;
          case 3: std::snprintf(out, len, "%.0f ms", activeParams_.portamentoSec * 1000.0f); return;
          case 4: std::snprintf(out, len, "%.1f", activeParams_.vco1PwmDepth); return;
          case 5: std::snprintf(out, len, "%.1f", activeParams_.vcaLfoMod); return;
          case 6: std::snprintf(out, len, "%.0f Hz", activeParams_.hpfCutoffHz); return;
          case 7: std::snprintf(out, len, "%+.1fc", activeParams_.vco2FineCents); return;
        }
        break;
      case JP8Page::FX:
        switch (k) {
          case 0: std::snprintf(out, len, "%.0f ms", activeParams_.delayTimeSec * 1000.0f); return;
          case 1: std::snprintf(out, len, "%.0f%%", activeParams_.delayFeedback * 100.0f); return;
          case 2: std::snprintf(out, len, "%.0f Hz", activeParams_.delayToneHz); return;
          case 3: std::snprintf(out, len, "%.0f%%", activeParams_.delayMix * 100.0f); return;
          case 4: std::snprintf(out, len, "%.0f%%", activeParams_.reverbSize * 100.0f); return;
          case 5: std::snprintf(out, len, "%.0f%%", activeParams_.reverbDecay * 100.0f); return;
          case 6: std::snprintf(out, len, "%.0f Hz", activeParams_.reverbToneHz); return;
          case 7: std::snprintf(out, len, "%.0f%%", activeParams_.reverbMix * 100.0f); return;
        }
        break;
    }
    std::snprintf(out, len, "--");
  }

  static uint8_t paramCountForPage(JP8Page p) {
    (void)p;
    return 8;
  }

private:
  JP8Parameters activeParams_;
  JP8Parameters savedSnapshot_;
  JP8Parameters editBackup_;
  char activeNameBuf_[32] = "A1: Imperial JP8";
  JP8Page page_ = JP8Page::VCF;
  uint8_t selectedParam_ = 0;
  uint8_t currentSlot_ = 0;
  uint8_t midiChannel_ = 0; // 0 = OMNI
  bool fineMode_ = false;
  bool editingEnv2_ = true;
  bool compareActive_ = false;
  bool faderPickupEnabled_ = true;
  FaderChannelState faders_[kNumFaders];

  void selectOrCyclePage(JP8Page target, uint8_t secondHalfStart) {
    if (page_ == target) {
      selectedParam_ = (selectedParam_ < secondHalfStart) ? secondHalfStart : 0;
    } else {
      page_ = target;
      selectedParam_ = 0;
    }
  }

  void toggleActiveEnv() {
    editingEnv2_ = !editingEnv2_;
    // Invalida Catch dos Faders 5..8 ao alternar entre ENV-1 e ENV-2!
    for (uint8_t ch = 4; ch < 8; ++ch) {
      invalidateFader(ch);
    }
  }

  void toggleCompare() {
    if (!compareActive_) {
      editBackup_ = activeParams_;
      activeParams_ = savedSnapshot_;
      compareActive_ = true;
    } else {
      activeParams_ = editBackup_;
      compareActive_ = false;
    }
    invalidateAllFaders();
  }

  void invalidateFader(uint8_t ch) {
    if (ch >= kNumFaders) return;
    faders_[ch].targetNorm = currentParameterNormForFader(ch);
    if (faderPickupEnabled_) {
      faders_[ch].caught = (std::fabs(faders_[ch].physicalNorm - faders_[ch].targetNorm) <= kCatchWindow);
    } else {
      faders_[ch].caught = true;
    }
  }

  void invalidateAllFaders() {
    for (uint8_t ch = 0; ch < kNumFaders; ++ch) {
      invalidateFader(ch);
    }
  }

  float currentParameterNormForFader(uint8_t ch) const {
    switch (ch) {
      case 0: return std::clamp(std::log2(std::max(30.0f, activeParams_.vcfCutoffHz) / 30.0f) / 9.2f, 0.0f, 1.0f);
      case 1: return std::clamp(activeParams_.vcfResonance / 10.0f, 0.0f, 1.0f);
      case 2: return std::clamp(activeParams_.vcfEnvMod / 10.0f, 0.0f, 1.0f);
      case 3: return std::clamp(activeParams_.sourceMix, 0.0f, 1.0f);
      case 4: return std::clamp(((editingEnv2_ ? activeParams_.env2AttackSec  : activeParams_.env1AttackSec)  - 0.001f) / 2.5f, 0.0f, 1.0f);
      case 5: return std::clamp(((editingEnv2_ ? activeParams_.env2DecaySec   : activeParams_.env1DecaySec)   - 0.010f) / 4.0f, 0.0f, 1.0f);
      case 6: return std::clamp( (editingEnv2_ ? activeParams_.env2Sustain    : activeParams_.env1Sustain),                     0.0f, 1.0f);
      case 7: return std::clamp(((editingEnv2_ ? activeParams_.env2ReleaseSec : activeParams_.env1ReleaseSec) - 0.010f) / 4.0f, 0.0f, 1.0f);
      default: return 0.0f;
    }
  }

  void applyFaderNormToParameters(uint8_t ch, float norm) {
    switch (ch) {
      case 0: activeParams_.vcfCutoffHz = 30.0f * std::exp2(norm * 9.2f); break;
      case 1: activeParams_.vcfResonance = norm * 10.0f; break;
      case 2: activeParams_.vcfEnvMod = norm * 10.0f; break;
      case 3: activeParams_.sourceMix = norm; break;
      case 4:
        if (editingEnv2_) activeParams_.env2AttackSec = 0.001f + norm * 2.5f;
        else              activeParams_.env1AttackSec = 0.001f + norm * 2.5f;
        break;
      case 5:
        if (editingEnv2_) activeParams_.env2DecaySec = 0.010f + norm * 4.0f;
        else              activeParams_.env1DecaySec = 0.010f + norm * 4.0f;
        break;
      case 6:
        if (editingEnv2_) activeParams_.env2Sustain = norm;
        else              activeParams_.env1Sustain = norm;
        break;
      case 7:
        if (editingEnv2_) activeParams_.env2ReleaseSec = 0.010f + norm * 4.0f;
        else              activeParams_.env1ReleaseSec = 0.010f + norm * 4.0f;
        break;
      default: break;
    }
  }

  static JP8Wave cycleWave(JP8Wave w, int8_t delta) {
    const int n = (static_cast<int>(w) + delta + 5) % 5;
    return static_cast<JP8Wave>(n);
  }

  static JP8LfoWave cycleLfoWave(JP8LfoWave w, int8_t delta) {
    const int n = (static_cast<int>(w) + delta + 5) % 5;
    return static_cast<JP8LfoWave>(n);
  }

  static JP8KeyMode cycleKeyMode(JP8KeyMode m, int8_t delta) {
    const int n = (static_cast<int>(m) + delta + 4) % 4;
    return static_cast<JP8KeyMode>(n);
  }

  static const char* waveName(JP8Wave w) {
    switch (w) {
      case JP8Wave::TRIANGLE: return "TRI";
      case JP8Wave::SAWTOOTH: return "SAW";
      case JP8Wave::PULSE:    return "PULSE";
      case JP8Wave::SQUARE:   return "SQUARE";
      case JP8Wave::NOISE:    return "NOISE";
    }
    return "SAW";
  }

  static const char* lfoWaveName(JP8LfoWave w) {
    switch (w) {
      case JP8LfoWave::SINE:      return "SINE";
      case JP8LfoWave::TRIANGLE:  return "TRI";
      case JP8LfoWave::SAWTOOTH:  return "SAW";
      case JP8LfoWave::SQUARE:    return "SQR";
      case JP8LfoWave::RANDOM_SH: return "S&H";
    }
    return "TRI";
  }

  static const char* keyModeName(JP8KeyMode m) {
    switch (m) {
      case JP8KeyMode::POLY1:  return "POLY-1";
      case JP8KeyMode::POLY2:  return "POLY-2";
      case JP8KeyMode::UNISON: return "UNISON";
      case JP8KeyMode::SOLO:   return "SOLO";
    }
    return "POLY-1";
  }

  static const char* octaveFootName(int8_t shift) {
    switch (shift) {
      case -1: return "16'";
      case  0: return "8'";
      case  1: return "4'";
      case  2: return "2'";
      default: return "8'";
    }
  }
};

} // namespace jp8
