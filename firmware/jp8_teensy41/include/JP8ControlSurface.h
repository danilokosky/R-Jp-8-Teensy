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
  SYS   = 5
};

enum class PanelButton : uint8_t {
  BTN_VCO        = 0, // GPB0
  BTN_VCF        = 1, // GPB1
  BTN_ENV        = 2, // GPB2
  BTN_MOD        = 3, // GPB3
  BTN_PATCH      = 4, // GPB4
  BTN_SYS        = 5, // GPB5
  BTN_COMPARE    = 6, // GPB6
  BTN_ENV_TOGGLE = 7  // GPB7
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
  static constexpr uint16_t kVersion = 1;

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
    activeParams_ = p;
    if (p.patchName) {
      std::strncpy(activeNameBuf_, p.patchName, sizeof(activeNameBuf_) - 1);
      activeNameBuf_[sizeof(activeNameBuf_) - 1] = '\0';
      activeParams_.patchName = activeNameBuf_;
    }
    savedSnapshot_ = activeParams_;
    currentSlot_ = slotIndex % kNumPatchSlots;
    compareActive_ = false;
    invalidateAllFaders();
  }

  const JP8Parameters& parameters() const { return activeParams_; }
  JP8Page activePage() const { return page_; }
  void selectPage(JP8Page p) {
    if (page_ != p) {
      page_ = p;
      selectedParam_ = 0;
    }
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
      std::strncpy(activeNameBuf_, p.patchName, sizeof(activeNameBuf_) - 1);
      activeNameBuf_[sizeof(activeNameBuf_) - 1] = '\0';
      activeParams_.patchName = activeNameBuf_;
    }
    invalidateAllFaders();
  }

  // --- Mapeamento Contextual por Página dos 8 Knobs do Launchkey MK4 (CC 21..28 -> knobIdx 0..7) ---
  // Cada tela ativa (VCO, VCF, ENV, MOD, PATCH, SYS) possui seu próprio mapa para os 8 Knobs!
  bool applyContextualKnob(uint8_t knobIdx0To7, uint8_t val0To127) {
    const uint8_t k = knobIdx0To7 & 0x07u;
    const float norm = std::clamp(static_cast<float>(val0To127) / 127.0f, 0.0f, 1.0f);
    if (compareActive_) compareActive_ = false;

    switch (page_) {
      case JP8Page::VCO:
        selectedParam_ = k;
        switch (k) {
          case 0: // Knob 1 (CC 21) -> VCO-1 Wave
            activeParams_.vco1Wave = static_cast<JP8Wave>(std::clamp<int>((val0To127 * 5) / 128, 0, 4));
            break;
          case 1: // Knob 2 (CC 22) -> VCO-1 Range (16', 8', 4', 2')
            activeParams_.vco1OctaveShift = static_cast<int8_t>(std::clamp<int>((val0To127 * 4) / 128, 0, 3) - 1);
            break;
          case 2: // Knob 3 (CC 23) -> VCO-1 Pulse Width (5%..95%)
            activeParams_.vco1Pw = 0.05f + norm * 0.90f;
            break;
          case 3: // Knob 4 (CC 24) -> Cross-Mod (X-MOD Depth 0..10)
            activeParams_.crossModDepth = norm * 10.0f;
            break;
          case 4: // Knob 5 (CC 25) -> VCO-2 Wave
            activeParams_.vco2Wave = static_cast<JP8Wave>(std::clamp<int>((val0To127 * 5) / 128, 0, 4));
            break;
          case 5: // Knob 6 (CC 26) -> VCO-2 Range (16', 8', 4', 2')
            activeParams_.vco2OctaveShift = static_cast<int8_t>(std::clamp<int>((val0To127 * 4) / 128, 0, 3) - 1);
            break;
          case 6: // Knob 7 (CC 27) -> VCO-2 Fine Detune (-50c..+50c)
            activeParams_.vco2FineCents = (norm - 0.5f) * 100.0f;
            break;
          case 7: // Knob 8 (CC 28) -> Source Mix (VCO-1 <-> VCO-2)
            activeParams_.sourceMix = norm;
            break;
        }
        invalidateAllFaders();
        return true;

      case JP8Page::VCF:
        selectedParam_ = k;
        switch (k) {
          case 0: // Knob 1 (CC 21) -> IR3109 Cutoff (30 Hz..18 kHz)
            activeParams_.vcfCutoffHz = 30.0f * std::exp2(norm * 9.2f);
            break;
          case 1: // Knob 2 (CC 22) -> IR3109 Resonance (0..10)
            activeParams_.vcfResonance = norm * 10.0f;
            break;
          case 2: // Knob 3 (CC 23) -> VCF Env Mod Depth (0..10)
            activeParams_.vcfEnvMod = norm * 10.0f;
            break;
          case 3: // Knob 4 (CC 24) -> HPF Cutoff (20 Hz..1480 Hz)
            activeParams_.hpfCutoffHz = 20.0f * std::exp2(norm * 6.2f);
            break;
          case 4: // Knob 5 (CC 25) -> VCF Slope (-12 dB / -24 dB)
            activeParams_.vcfSlopeDb = (val0To127 >= 64) ? 24 : 12;
            break;
          case 5: // Knob 6 (CC 26) -> VCF Env Polarity (INV - / NORM +)
            activeParams_.vcfEnvPolarity = (val0To127 >= 64) ? 1 : -1;
            break;
          case 6: // Knob 7 (CC 27) -> VCF Env Source (ENV-1 / ENV-2)
            activeParams_.vcfEnvFromEnv2 = (val0To127 >= 64);
            break;
          case 7: // Knob 8 (CC 28) -> VCF Key Follow (0%..120%)
            activeParams_.vcfKeyFollow = norm * 1.2f;
            break;
        }
        invalidateAllFaders();
        return true;

      case JP8Page::ENV:
        selectedParam_ = k;
        if (k < 4) {
          editingEnv2_ = false; // Foca automaticamente o gráfico e faders em ENV-1 (VCF/Pitch)
        } else {
          editingEnv2_ = true;  // Foca automaticamente o gráfico e faders em ENV-2 (VCA Amp)
        }
        switch (k) {
          case 0: // Knob 1 (CC 21) -> ENV-1 Attack (1 ms..2500 ms)
            activeParams_.env1AttackSec = 0.001f + norm * 2.5f;
            break;
          case 1: // Knob 2 (CC 22) -> ENV-1 Decay (10 ms..4000 ms)
            activeParams_.env1DecaySec = 0.010f + norm * 4.0f;
            break;
          case 2: // Knob 3 (CC 23) -> ENV-1 Sustain (0%..100%)
            activeParams_.env1Sustain = norm;
            break;
          case 3: // Knob 4 (CC 24) -> ENV-1 Release (10 ms..4000 ms)
            activeParams_.env1ReleaseSec = 0.010f + norm * 4.0f;
            break;
          case 4: // Knob 5 (CC 25) -> ENV-2 Attack (1 ms..2500 ms)
            activeParams_.env2AttackSec = 0.001f + norm * 2.5f;
            break;
          case 5: // Knob 6 (CC 26) -> ENV-2 Decay (10 ms..4000 ms)
            activeParams_.env2DecaySec = 0.010f + norm * 4.0f;
            break;
          case 6: // Knob 7 (CC 27) -> ENV-2 Sustain (0%..100%)
            activeParams_.env2Sustain = norm;
            break;
          case 7: // Knob 8 (CC 28) -> ENV-2 Release (10 ms..4000 ms)
            activeParams_.env2ReleaseSec = 0.010f + norm * 4.0f;
            break;
        }
        invalidateAllFaders();
        return true;

      case JP8Page::MOD:
        selectedParam_ = k;
        switch (k) {
          case 0: // Knob 1 (CC 21) -> LFO Wave (SINE/TRI/SAW/SQR/S&H)
            activeParams_.lfoWave = static_cast<JP8LfoWave>(std::clamp<int>((val0To127 * 5) / 128, 0, 4));
            break;
          case 1: // Knob 2 (CC 22) -> LFO Rate (0.1..30 Hz)
            activeParams_.lfoRateHz = 0.1f + norm * 29.9f;
            break;
          case 2: // Knob 3 (CC 23) -> LFO Delay (0.0..3.0 s)
            activeParams_.lfoDelaySec = norm * 3.0f;
            break;
          case 3: // Knob 4 (CC 24) -> VCF LFO Mod (0..10)
            activeParams_.vcfLfoMod = norm * 10.0f;
            break;
          case 4: // Knob 5 (CC 25) -> Key Assign Mode (POLY-1/POLY-2/UNISON/SOLO)
            activeParams_.keyMode = static_cast<JP8KeyMode>(std::clamp<int>((val0To127 * 4) / 128, 0, 3));
            break;
          case 5: // Knob 6 (CC 26) -> Unison Detune (0..50 cents)
            activeParams_.unisonDetuneCents = norm * 50.0f;
            break;
          case 6: // Knob 7 (CC 27) -> Portamento Time (0..1.5 s)
            activeParams_.portamentoSec = norm * 1.5f;
            break;
          case 7: // Knob 8 (CC 28) -> Pitch Bend Range (1..12 semitones)
            activeParams_.pitchBendRangeSemi = std::round(1.0f + norm * 11.0f);
            break;
        }
        return true;

      case JP8Page::PATCH: {
        selectedParam_ = k;
        switch (k) {
          case 0: // Knob 1 (CC 21) -> Varre todos os 64 Slots (A1..H8)
            currentSlot_ = static_cast<uint8_t>(std::clamp<int>((val0To127 * 64) / 128, 0, 63));
            return false;
          case 1: { // Knob 2 (CC 22) -> Seleciona o Banco A..H (mantendo o número 1..8)
            const uint8_t bank = static_cast<uint8_t>(std::clamp<int>((val0To127 * 8) / 128, 0, 7));
            currentSlot_ = static_cast<uint8_t>(bank * 8 + (currentSlot_ % 8));
            return false;
          }
          case 2: { // Knob 3 (CC 23) -> Seleciona o Patch 1..8 dentro do Banco atual
            const uint8_t num = static_cast<uint8_t>(std::clamp<int>((val0To127 * 8) / 128, 0, 7));
            currentSlot_ = static_cast<uint8_t>((currentSlot_ / 8) * 8 + num);
            return false;
          }
          case 3: // Knob 4 (CC 24) -> Quick VCF Cutoff no Patch Atual
            activeParams_.vcfCutoffHz = 30.0f * std::exp2(norm * 9.2f);
            return true;
          case 4: // Knob 5 (CC 25) -> Quick VCF Resonance no Patch Atual
            activeParams_.vcfResonance = norm * 10.0f;
            return true;
          case 5: // Knob 6 (CC 26) -> Quick VCF Env Mod no Patch Atual
            activeParams_.vcfEnvMod = norm * 10.0f;
            return true;
          case 6: // Knob 7 (CC 27) -> Quick VCO-2 Detune no Patch Atual
            activeParams_.vco2FineCents = (norm - 0.5f) * 100.0f;
            return true;
          case 7: // Knob 8 (CC 28) -> Quick ENV-2 Release no Patch Atual
            activeParams_.env2ReleaseSec = 0.010f + norm * 4.0f;
            return true;
        }
        return false;
      }

      case JP8Page::SYS:
        selectedParam_ = k;
        switch (k) {
          case 0: // Knob 1 (CC 21) -> Master VCA Volume (5%..100%)
            activeParams_.vcaLevel = std::clamp(0.05f + norm * 0.95f, 0.05f, 1.0f);
            return true;
          case 1: // Knob 2 (CC 22) -> Unison Spread Detune (0..50 cents)
            activeParams_.unisonDetuneCents = norm * 50.0f;
            return true;
          case 2: // Knob 3 (CC 23) -> Pitch Bend Range (+/-1..12 ST)
            activeParams_.pitchBendRangeSemi = std::round(1.0f + norm * 11.0f);
            return true;
          case 3: // Knob 4 (CC 24) -> Portamento Glide Time (0..1.5 s)
            activeParams_.portamentoSec = norm * 1.5f;
            return true;
          case 4: // Knob 5 (CC 25) -> VCO-1 PWM Depth (0..10)
            activeParams_.vco1PwmDepth = norm * 10.0f;
            return true;
          case 5: // Knob 6 (CC 26) -> VCA LFO Tremolo Mod (0..10)
            activeParams_.vcaLfoMod = norm * 10.0f;
            return true;
          case 6: // Knob 7 (CC 27) -> Fader Mode (CATCH / JUMP)
            faderPickupEnabled_ = (val0To127 >= 64);
            invalidateAllFaders();
            return false;
          case 7: // Knob 8 (CC 28) -> Step Resolution (COARSE / FINE)
            fineMode_ = (val0To127 >= 64);
            return false;
        }
        return false;
    }
    return false;
  }

  // --- Mapeamento Contextual dos 6 Pads da Direita (Recrutados da Direita para a Esquerda: R1..R6) ---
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
          case 1: // R1 (Pad 8 / CC 51): Toggle Hard Sync
            activeParams_.hardSync = !activeParams_.hardSync;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 8 (R1) -> HARD SYNC %s", activeParams_.hardSync ? "ON" : "OFF");
            break;
          case 2: // R2 (Pad 7 / CC 50): Cicla VCO-1 Wave
            activeParams_.vco1Wave = cycleWave(activeParams_.vco1Wave, 1);
            selectedParam_ = 0;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 7 (R2) -> VCO1 %s", waveName(activeParams_.vco1Wave));
            break;
          case 3: // R3 (Pad 6 / CC 49): Cicla VCO-2 Wave
            activeParams_.vco2Wave = cycleWave(activeParams_.vco2Wave, 1);
            selectedParam_ = 4;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 6 (R3) -> VCO2 %s", waveName(activeParams_.vco2Wave));
            break;
          case 4: // R4 (Pad 16 / CC 43): Toggle VCO-2 Low Freq (LFO/Sub Mode)
            activeParams_.vco2LowFreq = !activeParams_.vco2LowFreq;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 16 (R4) -> VCO2 LO-FREQ %s", activeParams_.vco2LowFreq ? "ON" : "OFF");
            break;
          case 5: // R5 (Pad 15 / CC 42): Cicla VCO-1 Range (16'..2')
            activeParams_.vco1OctaveShift = static_cast<int8_t>(((activeParams_.vco1OctaveShift + 2) % 4) - 1);
            selectedParam_ = 1;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 15 (R5) -> VCO1 %s", octaveFootName(activeParams_.vco1OctaveShift));
            break;
          case 6: // R6 (Pad 14 / CC 41): Cicla VCO-2 Range (16'..2')
            activeParams_.vco2OctaveShift = static_cast<int8_t>(((activeParams_.vco2OctaveShift + 2) % 4) - 1);
            selectedParam_ = 5;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 14 (R6) -> VCO2 %s", octaveFootName(activeParams_.vco2OctaveShift));
            break;
        }
        return SurfaceAction::NONE;

      case JP8Page::VCF:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Toggle IR3109 Slope -24dB / -12dB
            activeParams_.vcfSlopeDb = (activeParams_.vcfSlopeDb == 24) ? 12 : 24;
            selectedParam_ = 4;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 8 (R1) -> IR3109 -%u dB", static_cast<unsigned>(activeParams_.vcfSlopeDb));
            break;
          case 2: // R2 (Pad 7 / CC 50): Toggle VCF Env Source (ENV-1 / ENV-2)
            activeParams_.vcfEnvFromEnv2 = !activeParams_.vcfEnvFromEnv2;
            selectedParam_ = 6;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 7 (R2) -> VCF SRC %s", activeParams_.vcfEnvFromEnv2 ? "ENV-2" : "ENV-1");
            break;
          case 3: // R3 (Pad 6 / CC 49): Toggle VCF Env Polarity (+ / -)
            activeParams_.vcfEnvPolarity = (activeParams_.vcfEnvPolarity >= 0) ? -1 : 1;
            selectedParam_ = 5;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 6 (R3) -> POLARITY %s", activeParams_.vcfEnvPolarity >= 0 ? "NORM (+)" : "INV (-)");
            break;
          case 4: // R4 (Pad 16 / CC 43): Toggle VCF Key Follow (0% / 100%)
            activeParams_.vcfKeyFollow = (activeParams_.vcfKeyFollow > 0.5f) ? 0.0f : 1.0f;
            selectedParam_ = 7;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 16 (R4) -> KEY FOL %.0f%%", activeParams_.vcfKeyFollow * 100.0f);
            break;
          case 5: // R5 (Pad 15 / CC 42): Toggle HPF Bass Cut (20 Hz / 180 Hz)
            activeParams_.hpfCutoffHz = (activeParams_.hpfCutoffHz > 50.0f) ? 20.0f : 180.0f;
            selectedParam_ = 3;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 15 (R5) -> HPF %.0f Hz", activeParams_.hpfCutoffHz);
            break;
          case 6: // R6 (Pad 14 / CC 41): Sweet-Spot Reset do Filtro IR3109
            activeParams_.vcfCutoffHz = 1800.0f;
            activeParams_.vcfResonance = 2.5f;
            selectedParam_ = 0;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 14 (R6) -> VCF 1800Hz RESET");
            break;
        }
        invalidateAllFaders();
        return SurfaceAction::NONE;

      case JP8Page::ENV:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Toggle Edição ENV-1 <-> ENV-2
            toggleActiveEnv();
            std::snprintf(bannerOut, bannerLen, "PAD 8 (R1) -> EDIT %s", editingEnv2_ ? "ENV-2 (VCA)" : "ENV-1 (VCF)");
            break;
          case 2: // R2 (Pad 7 / CC 50): Toggle Key Follow do Envelope Ativo
            if (editingEnv2_) activeParams_.env2KeyFollow = !activeParams_.env2KeyFollow;
            else              activeParams_.env1KeyFollow = !activeParams_.env1KeyFollow;
            selectedParam_ = 4;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 7 (R2) -> ENV KEY FOL %s",
                          (editingEnv2_ ? activeParams_.env2KeyFollow : activeParams_.env1KeyFollow) ? "ON" : "OFF");
            break;
          case 3: // R3 (Pad 6 / CC 49): Seleciona diretamente ENV-1 (VCF)
            if (editingEnv2_) toggleActiveEnv();
            std::snprintf(bannerOut, bannerLen, "PAD 6 (R3) -> FOCO ENV-1 (VCF)");
            break;
          case 4: // R4 (Pad 16 / CC 43): Seleciona diretamente ENV-2 (VCA)
            if (!editingEnv2_) toggleActiveEnv();
            std::snprintf(bannerOut, bannerLen, "PAD 16 (R4) -> FOCO ENV-2 (VCA)");
            break;
          case 5: // R5 (Pad 15 / CC 42): Macro ADSR Snappy Brass / Pluck
            if (editingEnv2_) {
              activeParams_.env2AttackSec = 0.005f; activeParams_.env2DecaySec = 0.28f;
              activeParams_.env2Sustain   = 0.25f;  activeParams_.env2ReleaseSec = 0.18f;
            } else {
              activeParams_.env1AttackSec = 0.005f; activeParams_.env1DecaySec = 0.28f;
              activeParams_.env1Sustain   = 0.25f;  activeParams_.env1ReleaseSec = 0.18f;
            }
            outParamsChanged = true;
            invalidateAllFaders();
            std::snprintf(bannerOut, bannerLen, "PAD 15 (R5) -> ADSR PLUCK/BRASS");
            break;
          case 6: // R6 (Pad 14 / CC 41): Macro ADSR Lush Strings / Pad
            if (editingEnv2_) {
              activeParams_.env2AttackSec = 0.45f; activeParams_.env2DecaySec = 0.95f;
              activeParams_.env2Sustain   = 0.80f; activeParams_.env2ReleaseSec = 1.10f;
            } else {
              activeParams_.env1AttackSec = 0.45f; activeParams_.env1DecaySec = 0.95f;
              activeParams_.env1Sustain   = 0.80f; activeParams_.env1ReleaseSec = 1.10f;
            }
            outParamsChanged = true;
            invalidateAllFaders();
            std::snprintf(bannerOut, bannerLen, "PAD 14 (R6) -> ADSR LUSH PAD");
            break;
        }
        return SurfaceAction::NONE;

      case JP8Page::MOD:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Cicla Key Assign Mode (POLY-1/POLY-2/UNISON/SOLO)
            activeParams_.keyMode = cycleKeyMode(activeParams_.keyMode, 1);
            selectedParam_ = 4;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 8 (R1) -> MODE %s", keyModeName(activeParams_.keyMode));
            break;
          case 2: // R2 (Pad 7 / CC 50): Cicla LFO Wave (SINE/TRI/SAW/SQR/S&H)
            activeParams_.lfoWave = cycleLfoWave(activeParams_.lfoWave, 1);
            selectedParam_ = 0;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 7 (R2) -> LFO %s", lfoWaveName(activeParams_.lfoWave));
            break;
          case 3: // R3 (Pad 6 / CC 49): Toggle Direto UNISON 8-Voice <-> POLY-1
            activeParams_.keyMode = (activeParams_.keyMode == JP8KeyMode::UNISON) ? JP8KeyMode::POLY1 : JP8KeyMode::UNISON;
            selectedParam_ = 4;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 6 (R3) -> %s",
                          (activeParams_.keyMode == JP8KeyMode::UNISON) ? "UNISON 8-VOZES" : "POLY-1 MODE");
            break;
          case 4: // R4 (Pad 16 / CC 43): Toggle Portamento Glide (0 ms <-> 180 ms)
            activeParams_.portamentoSec = (activeParams_.portamentoSec > 0.01f) ? 0.0f : 0.18f;
            selectedParam_ = 6;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 16 (R4) -> GLIDE %.0f ms", activeParams_.portamentoSec * 1000.0f);
            break;
          case 5: // R5 (Pad 15 / CC 42): Toggle LFO Delay (0.0 s <-> 0.8 s)
            activeParams_.lfoDelaySec = (activeParams_.lfoDelaySec > 0.05f) ? 0.0f : 0.80f;
            selectedParam_ = 2;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 15 (R5) -> LFO DLY %.1f s", activeParams_.lfoDelaySec);
            break;
          case 6: // R6 (Pad 14 / CC 41): Toggle Pitch Bend Range (2 ST <-> 12 ST)
            activeParams_.pitchBendRangeSemi = (activeParams_.pitchBendRangeSemi > 2.5f) ? 2.0f : 12.0f;
            selectedParam_ = 7;
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 14 (R6) -> BEND +/-%.0f ST", activeParams_.pitchBendRangeSemi);
            break;
        }
        return SurfaceAction::NONE;

      case JP8Page::PATCH:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): LOAD PATCH (Carrega o Slot selecionado A1..H8)
            return SurfaceAction::LOAD_PATCH_SD;
          case 2: // R2 (Pad 7 / CC 50): SAVE PATCH SD (Salva no MicroSD)
            savedSnapshot_ = activeParams_;
            compareActive_ = false;
            return SurfaceAction::SAVE_PATCH_SD;
          case 3: // R3 (Pad 6 / CC 49): Toggle COMPARE
            toggleCompare();
            outParamsChanged = true;
            std::snprintf(bannerOut, bannerLen, "PAD 6 (R3) -> COMPARE %s", compareActive_ ? "ON" : "OFF");
            return SurfaceAction::NONE;
          case 4: // R4 (Pad 16 / CC 43): Próximo Slot (+1) e Carrega
            currentSlot_ = static_cast<uint8_t>((currentSlot_ + 1) % kNumPatchSlots);
            return SurfaceAction::LOAD_PATCH_SD;
          case 5: // R5 (Pad 15 / CC 42): Slot Anterior (-1) e Carrega
            currentSlot_ = static_cast<uint8_t>((currentSlot_ + kNumPatchSlots - 1) % kNumPatchSlots);
            return SurfaceAction::LOAD_PATCH_SD;
          case 6: { // R6 (Pad 14 / CC 41): Próximo Banco (+8 Slots)
            currentSlot_ = static_cast<uint8_t>((currentSlot_ + 8) % kNumPatchSlots);
            char code[8];
            formatSlotCode(currentSlot_, code, sizeof(code));
            std::snprintf(bannerOut, bannerLen, "PAD 14 (R6) -> CURSOR [%s]", code);
            return SurfaceAction::NONE;
          }
        }
        return SurfaceAction::NONE;

      case JP8Page::SYS:
        switch (rightIdx1To6) {
          case 1: // R1 (Pad 8 / CC 51): Dispara Calibração COMPU-TUNE 14-Bit
            selectedParam_ = 0;
            return SurfaceAction::RUN_COMPU_TUNE;
          case 2: // R2 (Pad 7 / CC 50): Toggle Fader Mode (CATCH / JUMP)
            faderPickupEnabled_ = !faderPickupEnabled_;
            selectedParam_ = 1;
            invalidateAllFaders();
            std::snprintf(bannerOut, bannerLen, "PAD 7 (R2) -> FADER %s", faderPickupEnabled_ ? "CATCH" : "JUMP");
            return SurfaceAction::NONE;
          case 3: // R3 (Pad 6 / CC 49): All Notes Off (Panic) — sinalizado via banner
            std::snprintf(bannerOut, bannerLen, "PAD 6 (R3) -> ALL NOTES OFF");
            return SurfaceAction::NONE;
          case 4: // R4 (Pad 16 / CC 43): Toggle Fine / Coarse Mode
            fineMode_ = !fineMode_;
            std::snprintf(bannerOut, bannerLen, "PAD 16 (R4) -> %s MODE", fineMode_ ? "FINE" : "COARSE");
            return SurfaceAction::NONE;
          case 5: // R5 (Pad 15 / CC 42): Cicla MIDI Channel (OMNI -> CH 1..16)
            midiChannel_ = static_cast<uint8_t>((midiChannel_ + 1) % 17);
            selectedParam_ = 2;
            if (midiChannel_ == 0) std::snprintf(bannerOut, bannerLen, "PAD 15 (R5) -> MIDI OMNI");
            else std::snprintf(bannerOut, bannerLen, "PAD 15 (R5) -> MIDI CH %u", static_cast<unsigned>(midiChannel_));
            return SurfaceAction::NONE;
          case 6: // R6 (Pad 14 / CC 41): Foca Master VCA
            selectedParam_ = 3;
            std::snprintf(bannerOut, bannerLen, "PAD 14 (R6) -> MASTER VCA %.0f%%", activeParams_.vcaLevel * 100.0f);
            return SurfaceAction::NONE;
        }
        return SurfaceAction::NONE;
    }
    return SurfaceAction::NONE;
  }

  // Retorna valor normalizado [0.06..1.0] de qualquer um dos 8 Knobs (0..7) da página ativa
  float knobNormalized(uint8_t knobIdx0To7) const {
    const uint8_t k = knobIdx0To7 & 0x07u;
    float norm = 0.5f;
    switch (page_) {
      case JP8Page::VCO:
        switch (k) {
          case 0: norm = static_cast<float>(activeParams_.vco1Wave) / 4.0f; break;
          case 1: norm = static_cast<float>(activeParams_.vco1OctaveShift + 1) / 3.0f; break;
          case 2: norm = (activeParams_.vco1Pw - 0.05f) / 0.90f; break;
          case 3: norm = activeParams_.crossModDepth / 10.0f; break;
          case 4: norm = static_cast<float>(activeParams_.vco2Wave) / 4.0f; break;
          case 5: norm = static_cast<float>(activeParams_.vco2OctaveShift + 1) / 3.0f; break;
          case 6: norm = (activeParams_.vco2FineCents + 50.0f) / 100.0f; break;
          case 7: norm = activeParams_.sourceMix; break;
        }
        break;
      case JP8Page::VCF:
        switch (k) {
          case 0: norm = std::log2(std::max(30.0f, activeParams_.vcfCutoffHz) / 30.0f) / 9.2f; break;
          case 1: norm = activeParams_.vcfResonance / 10.0f; break;
          case 2: norm = activeParams_.vcfEnvMod / 10.0f; break;
          case 3: norm = std::log2(std::max(20.0f, activeParams_.hpfCutoffHz) / 20.0f) / 6.2f; break;
          case 4: norm = (activeParams_.vcfSlopeDb == 24) ? 1.0f : 0.25f; break;
          case 5: norm = (activeParams_.vcfEnvPolarity >= 0) ? 1.0f : 0.15f; break;
          case 6: norm = activeParams_.vcfEnvFromEnv2 ? 1.0f : 0.25f; break;
          case 7: norm = activeParams_.vcfKeyFollow / 1.2f; break;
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
          case 0: norm = static_cast<float>(activeParams_.lfoWave) / 4.0f; break;
          case 1: norm = (activeParams_.lfoRateHz - 0.1f) / 29.9f; break;
          case 2: norm = activeParams_.lfoDelaySec / 3.0f; break;
          case 3: norm = activeParams_.vcfLfoMod / 10.0f; break;
          case 4: norm = static_cast<float>(activeParams_.keyMode) / 3.0f; break;
          case 5: norm = activeParams_.unisonDetuneCents / 50.0f; break;
          case 6: norm = activeParams_.portamentoSec / 1.5f; break;
          case 7: norm = (activeParams_.pitchBendRangeSemi - 1.0f) / 11.0f; break;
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
          case 6: norm = (activeParams_.vco2FineCents + 50.0f) / 100.0f; break;
          case 7: norm = (activeParams_.env2ReleaseSec - 0.010f) / 4.0f; break;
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
          case 6: norm = faderPickupEnabled_ ? 1.0f : 0.2f; break;
          case 7: norm = fineMode_ ? 1.0f : 0.2f; break;
        }
        break;
    }
    return std::clamp(norm, 0.06f, 1.0f);
  }

  float activeParamNormalized() const {
    return knobNormalized(selectedParam_ & 0x07u);
  }

  // --- Botões de Seção (MCP23017 Port B: GPB0..GPB7) ---
  SurfaceAction pressButton(PanelButton btn) {
    switch (btn) {
      case PanelButton::BTN_VCO:   selectOrCyclePage(JP8Page::VCO, 4);   break;
      case PanelButton::BTN_VCF:   selectOrCyclePage(JP8Page::VCF, 4);   break;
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
          case 0: activeParams_.vco1Wave = cycleWave(activeParams_.vco1Wave, delta); break;
          case 1: activeParams_.vco1OctaveShift = static_cast<int8_t>(std::clamp(static_cast<int>(activeParams_.vco1OctaveShift) + delta, -1, 2)); break;
          case 2: activeParams_.vco1Pw = std::clamp(activeParams_.vco1Pw + d * (fineMode_ ? 0.005f : 0.03f), 0.05f, 0.95f); break;
          case 3: activeParams_.crossModDepth = std::clamp(activeParams_.crossModDepth + d * (0.4f * fineScale), 0.0f, 10.0f); break;
          case 4: activeParams_.vco2Wave = cycleWave(activeParams_.vco2Wave, delta); break;
          case 5: activeParams_.vco2OctaveShift = static_cast<int8_t>(std::clamp(static_cast<int>(activeParams_.vco2OctaveShift) + delta, -1, 2)); break;
          case 6: activeParams_.vco2FineCents = std::clamp(activeParams_.vco2FineCents + d * (fineMode_ ? 0.5f : 2.0f), -50.0f, 50.0f); break;
          case 7: activeParams_.sourceMix = std::clamp(activeParams_.sourceMix + d * (fineMode_ ? 0.01f : 0.05f), 0.0f, 1.0f); break;
        }
        break;

      case JP8Page::VCF:
        switch (selectedParam_ & 0x07u) {
          case 0: {
            const float step = fineMode_ ? 5.0f : std::max(15.0f, activeParams_.vcfCutoffHz * 0.06f);
            activeParams_.vcfCutoffHz = std::clamp(activeParams_.vcfCutoffHz + d * step, 25.0f, 18000.0f);
            invalidateFader(0);
            break;
          }
          case 1:
            activeParams_.vcfResonance = std::clamp(activeParams_.vcfResonance + d * (0.3f * fineScale), 0.0f, 10.0f);
            invalidateFader(1);
            break;
          case 2:
            activeParams_.vcfEnvMod = std::clamp(activeParams_.vcfEnvMod + d * (0.3f * fineScale), 0.0f, 10.0f);
            invalidateFader(2);
            break;
          case 3:
            activeParams_.hpfCutoffHz = std::clamp(activeParams_.hpfCutoffHz + d * (fineMode_ ? 5.0f : 35.0f), 20.0f, 1500.0f);
            break;
          case 4: activeParams_.vcfSlopeDb = (delta > 0) ? 24 : 12; break;
          case 5: activeParams_.vcfEnvPolarity = (delta > 0) ? 1 : -1; break;
          case 6: activeParams_.vcfEnvFromEnv2 = (delta > 0); break;
          case 7: activeParams_.vcfKeyFollow = std::clamp(activeParams_.vcfKeyFollow + d * (fineMode_ ? 0.02f : 0.08f), 0.0f, 1.2f); break;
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
          case 0: activeParams_.lfoWave = cycleLfoWave(activeParams_.lfoWave, delta); break;
          case 1: activeParams_.lfoRateHz = std::clamp(activeParams_.lfoRateHz + d * (fineMode_ ? 0.05f : 0.5f), 0.05f, 40.0f); break;
          case 2: activeParams_.lfoDelaySec = std::clamp(activeParams_.lfoDelaySec + d * (fineMode_ ? 0.02f : 0.1f), 0.0f, 3.0f); break;
          case 3: activeParams_.vcfLfoMod = std::clamp(activeParams_.vcfLfoMod + d * (0.3f * fineScale), 0.0f, 10.0f); break;
          case 4: activeParams_.keyMode = cycleKeyMode(activeParams_.keyMode, delta); break;
          case 5: activeParams_.unisonDetuneCents = std::clamp(activeParams_.unisonDetuneCents + d * (fineMode_ ? 0.5f : 2.0f), 0.0f, 50.0f); break;
          case 6: activeParams_.portamentoSec = std::clamp(activeParams_.portamentoSec + d * (fineMode_ ? 0.01f : 0.05f), 0.0f, 1.5f); break;
          case 7: activeParams_.pitchBendRangeSemi = std::clamp(activeParams_.pitchBendRangeSemi + d, 1.0f, 12.0f); break;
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
          case 6: faderPickupEnabled_ = (delta > 0); return false;
          case 7: fineMode_ = (delta > 0); return false;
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

  // --- Formatação de Labels & Valores para os 8 Knobs (K1..K8) na Tela ILI9341 ---
  const char* activeParamLabel() const {
    const uint8_t k = selectedParam_ & 0x07u;
    switch (page_) {
      case JP8Page::VCO: {
        static constexpr const char* kLabels[8] = {
          "VCO1 WAVE", "VCO1 RANGE", "VCO1 PW", "X-MOD DEPTH",
          "VCO2 WAVE", "VCO2 RANGE", "VCO2 FINE", "SOURCE MIX"
        };
        return kLabels[k];
      }
      case JP8Page::VCF: {
        static constexpr const char* kLabels[8] = {
          "IR3109 CUTOFF", "RESONANCE", "VCF ENV MOD", "HPF CUTOFF",
          "VCF SLOPE", "ENV POLARITY", "VCF ENV SRC", "KEY FOLLOW"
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
          "LFO WAVE", "LFO RATE", "LFO DELAY", "VCF LFO MOD",
          "KEY ASSIGN", "UNISON DETUNE", "PORTAMENTO", "BEND RANGE"
        };
        return kLabels[k];
      }
      case JP8Page::PATCH: {
        static constexpr const char* kLabels[8] = {
          "PATCH SLOT", "PATCH BANK", "PATCH NUM", "QUICK CUTOFF",
          "QUICK RESO", "QUICK ENVMOD", "QUICK DETUNE", "QUICK RELEAS"
        };
        return kLabels[k];
      }
      case JP8Page::SYS: {
        static constexpr const char* kLabels[8] = {
          "MASTER VCA", "UNISON SPREAD", "BEND RANGE", "PORTAMENTO",
          "VCO1 PWM DEP", "VCA TREMOLO", "FADER MODE", "ENC STEP"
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
          case 0: std::snprintf(out, len, "%s", waveName(activeParams_.vco1Wave)); return;
          case 1: std::snprintf(out, len, "%s", octaveFootName(activeParams_.vco1OctaveShift)); return;
          case 2: std::snprintf(out, len, "%.0f%%", activeParams_.vco1Pw * 100.0f); return;
          case 3: std::snprintf(out, len, "%.2f", activeParams_.crossModDepth); return;
          case 4: std::snprintf(out, len, "%s", waveName(activeParams_.vco2Wave)); return;
          case 5: std::snprintf(out, len, "%s", octaveFootName(activeParams_.vco2OctaveShift)); return;
          case 6: std::snprintf(out, len, "%+.1fc", activeParams_.vco2FineCents); return;
          case 7: std::snprintf(out, len, "%.0f%% VCO2", activeParams_.sourceMix * 100.0f); return;
        }
        break;
      case JP8Page::VCF:
        switch (k) {
          case 0: std::snprintf(out, len, "%.0f Hz", activeParams_.vcfCutoffHz); return;
          case 1: std::snprintf(out, len, "%.2f", activeParams_.vcfResonance); return;
          case 2: std::snprintf(out, len, "%.2f", activeParams_.vcfEnvMod); return;
          case 3: std::snprintf(out, len, "%.0f Hz", activeParams_.hpfCutoffHz); return;
          case 4: std::snprintf(out, len, "-%u dB", static_cast<unsigned>(activeParams_.vcfSlopeDb)); return;
          case 5: std::snprintf(out, len, "%s", activeParams_.vcfEnvPolarity >= 0 ? "NORM (+)" : "INV (-)"); return;
          case 6: std::snprintf(out, len, "%s", activeParams_.vcfEnvFromEnv2 ? "ENV-2" : "ENV-1"); return;
          case 7: std::snprintf(out, len, "%.0f%%", activeParams_.vcfKeyFollow * 100.0f); return;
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
          case 0: std::snprintf(out, len, "%s", lfoWaveName(activeParams_.lfoWave)); return;
          case 1: std::snprintf(out, len, "%.2f Hz", activeParams_.lfoRateHz); return;
          case 2: std::snprintf(out, len, "%.2f s", activeParams_.lfoDelaySec); return;
          case 3: std::snprintf(out, len, "%.2f", activeParams_.vcfLfoMod); return;
          case 4: std::snprintf(out, len, "%s", keyModeName(activeParams_.keyMode)); return;
          case 5: std::snprintf(out, len, "%.1fc", activeParams_.unisonDetuneCents); return;
          case 6: std::snprintf(out, len, "%.0f ms", activeParams_.portamentoSec * 1000.0f); return;
          case 7: std::snprintf(out, len, "+/-%.0f ST", activeParams_.pitchBendRangeSemi); return;
        }
        break;
      case JP8Page::PATCH: {
        char code[8];
        formatSlotCode(currentSlot_, code, sizeof(code));
        switch (k) {
          case 0: std::snprintf(out, len, "SD [%s]", code); return;
          case 1: std::snprintf(out, len, "BANK %c [%s]", static_cast<char>('A' + (currentSlot_ / 8)), code); return;
          case 2: std::snprintf(out, len, "NUM %u [%s]", static_cast<unsigned>((currentSlot_ % 8) + 1), code); return;
          case 3: std::snprintf(out, len, "%.0f Hz", activeParams_.vcfCutoffHz); return;
          case 4: std::snprintf(out, len, "%.2f", activeParams_.vcfResonance); return;
          case 5: std::snprintf(out, len, "%.2f", activeParams_.vcfEnvMod); return;
          case 6: std::snprintf(out, len, "%+.1fc", activeParams_.vco2FineCents); return;
          case 7: std::snprintf(out, len, "%.0f ms", activeParams_.env2ReleaseSec * 1000.0f); return;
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
          case 6: std::snprintf(out, len, "%s", faderPickupEnabled_ ? "CATCH" : "JUMP"); return;
          case 7: std::snprintf(out, len, "%s", fineMode_ ? "FINE" : "COARSE"); return;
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
  char activeNameBuf_[24] = "A1: Imperial JP8";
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
