#pragma once
#include <cstdint>

#ifndef JP8_MAX_VOICES
#define JP8_MAX_VOICES 8
#endif

#ifndef JP8_OVERSAMPLE
#define JP8_OVERSAMPLE 2
#endif

#ifndef JP8_USE_ZDF
#define JP8_USE_ZDF 1
#endif

#ifndef JP8_STEREO_PAN
#define JP8_STEREO_PAN 1
#endif

enum class JP8Wave : uint8_t {
  TRIANGLE = 0,
  SAWTOOTH = 1,
  PULSE    = 2,
  SQUARE   = 3,
  NOISE    = 4
};

enum class JP8LfoWave : uint8_t {
  SINE      = 0,
  TRIANGLE  = 1,
  SAWTOOTH  = 2,
  SQUARE    = 3,
  RANDOM_SH = 4
};

enum class JP8KeyMode : uint8_t {
  POLY1  = 0,
  POLY2  = 1,
  UNISON = 2,
  SOLO   = 3
};

struct JP8Parameters {
  const char* patchName   = "A1: Imperial Jupiter Brass";

  // VCO-1 (Module Board OPH124, Pág. 15) — 16' Sub-Octave Foundation (-1) p/ graves profundos e marcantes
  int8_t  vco1OctaveShift = -1;
  JP8Wave vco1Wave        = JP8Wave::SAWTOOTH;
  float   crossModDepth   = 0.00f; // 0..10 (Zero FM por padrão p/ eliminar assovios inarmônicos!)
  float   vco1ModEnv      = 0.00f;   // 0..10
  float   vco1ModLfo      = 0.00f;   // 0..10
  float   vco1Pw          = 0.500f;       // 0.05..0.95
  float   vco1PwmDepth    = 0.00f; // 0..10

  // VCO-2 (Module Board OPH124, Pág. 15) — 8' Concert Pitch (0) com detune analógico sutil (+3.8c, afinação firme nos acordes)
  int8_t  vco2OctaveShift = 0;
  bool    vco2LowFreq     = false;
  float   vco2FineCents   = 3.80f;     // -50..+50 cents
  JP8Wave vco2Wave        = JP8Wave::SAWTOOTH;
  bool    hardSync        = false;
  float   vco2Pw          = 0.500f;

  // Source Mix (BA662 IC28A Pág. 15 & Mod Pág. 48 Item 9) & HPF (TR19A + IC26A)
  // 0.52 = equilíbrio autêntico entre fundação 16' encorpada (VCO-1) e definição cristalina 8' (VCO-2)
  float   sourceMix       = 0.520f;
  float   hpfCutoffHz     = 20.0f;  // 20 Hz (Bypass Flat): preserva 100% do sub-grave fundamental!

  // VCF Roland IR3109 (IC27A Quad OTA + BA662 IC25A, Pág. 16 & Calibração VR16/VR21 Pág. 31)
  // Cutoff base 1150 Hz + Key-Follow 82% (1V/Oct) + ENV-1 5.20:
  // -> Notas graves (C1..C2) recebem impacto profundo de modulação no ataque e assentam num sub-grave quente e limpo (< 800 Hz, zero embolo nos médios!)
  // -> Notas agudas (C5..C6) abrem seu próprio cartão IR3109 até 5..18 kHz, flutuando cristalinas e independentes por cima dos graves!
  float   vcfCutoffHz     = 1150.0f;
  float   vcfResonance    = 1.85f;   // 0..10 (Ressonância analógica quente do BA662 IC25A)
  uint8_t vcfSlopeDb      = 24;      // 12 ou 24 dB/oct
  float   vcfEnvMod       = 5.20f;   // 0..10 (Sweep exponencial VR21 Pág. 31 com impacto marcante no sub)
  int8_t  vcfEnvPolarity  = 1;       // +1 ou -1
  bool    vcfEnvFromEnv2  = false;
  float   vcfLfoMod       = 0.06f;
  float   vcfKeyFollow    = 0.820f;  // 0..1.2 (Calibração VR16 Pág. 31: separa espectro de graves e agudos por voz!)

  // VCA (BA662A Selecionado por Offset IC29A/IC30A — Pág. 16 & 32 TP-6 3V p-p)
  float   vcaLevel        = 1.000f;
  float   vcaLfoMod       = 0.00f;

  // ENV-1 (IR3R01 IC38A + 555 PWM Key-Follow IC50 — Ataque vivo e modulação encorpada no sub-grave)
  float   env1AttackSec   = 0.0160f;
  float   env1DecaySec    = 0.5200f;
  float   env1Sustain     = 0.380f;
  float   env1ReleaseSec  = 0.4000f;
  bool    env1KeyFollow   = true;

  // ENV-2 (IR3R01 IC36A — Ataque firme, Sustain cheio e Release natural)
  float   env2AttackSec   = 0.0035f;
  float   env2DecaySec    = 0.6800f;
  float   env2Sustain     = 0.980f;
  float   env2ReleaseSec  = 0.4400f;
  bool    env2KeyFollow   = false;

  // LFO, Bender & Assign (MOD CON OPH123A & Bender OPH132)
  float      lfoRateHz         = 4.80f;
  float      lfoDelaySec       = 0.450f;
  JP8LfoWave lfoWave           = JP8LfoWave::TRIANGLE;
  float      portamentoSec     = 0.000f;
  JP8KeyMode keyMode           = JP8KeyMode::POLY1;
  float      unisonDetuneCents = 4.5f;
  float      pitchBendRangeSemi = 2.0f; // Ajustável de 2 a 12 semitons

  // Master Effect Plus (7ª Tela FX — DESLIGADOS por padrão: caminho 100% analógico seco OPH-124 -> OPH-125/126 como no Jupiter-8 real!)
  // Modos 100% Estéreo: 0 = STEREO, 1 = STUDIO, 2 = HALL
  bool       chorusEnabled     = false;   // Switch R3 (Pad 6 / CC 49 na Tela FX — OFF por padrão: zero batimento/desafinação artificial)
  bool       delayEnabled      = false;   // Switch R1 (Pad 8 / CC 51 na Tela FX)
  uint8_t    delayMode         = 1;       // Switch R5 (Pad 15 / CC 42 na Tela FX: 0=STEREO, 1=STUDIO, 2=HALL)
  bool       delayPingPong     = true;    // Mantido para compatibilidade binária (mapeado junto aos modos estéreo)
  float      delayTimeSec      = 0.360f;  // Knob K1 (CC 21 na Tela FX: 40 ms .. 720 ms)
  float      delayFeedback     = 0.420f;  // Knob K2 (CC 22 na Tela FX: 0% .. 88%)
  float      delayToneHz       = 4800.0f; // Knob K3 (CC 23 na Tela FX: 800 Hz .. 12 kHz)
  float      delayMix          = 0.340f;  // Knob K4 (CC 24 na Tela FX: 0% .. 100%)

  bool       reverbEnabled     = false;   // Switch R2 (Pad 7 / CC 50 na Tela FX)
  uint8_t    reverbMode        = 2;       // Switch R4 (Pad 16 / CC 43 na Tela FX: 0=STEREO, 1=STUDIO, 2=HALL)
  float      reverbSize        = 0.780f;  // Knob K5 (CC 25 na Tela FX: 10% .. 100%)
  float      reverbDecay       = 0.720f;  // Knob K6 (CC 26 na Tela FX: 10% .. 95%)
  float      reverbToneHz      = 5800.0f; // Knob K7 (CC 27 na Tela FX: 1 kHz .. 14 kHz)
  float      reverbMix         = 0.380f;  // Knob K8 (CC 28 na Tela FX: 0% .. 100%)

  // Roland Jupiter-8 Authentic Dual Layer Mode (KEY MODE: DUAL — Service Notes Pág. 12-13 & 18)
  // Upper Layer = Cartões OPH-124 #1..#4 (Barramentos UP-L / UP-R)
  // Lower Layer = Cartões OPH-124 #5..#8 (Barramentos LO-L / LO-R) + Balanço BA662 IC10/IC11 na Motherboard OPH-125
  bool       dualModeEnabled   = false;   // Pad 5 (CC 48) ou Switch na Tela PATCH/MOD (WHOLE <-> DUAL)
  uint8_t    dualLowerSlot     = 2;       // Slot A1..H8 (0..63) da camada Lower (Default: 2 = A3: Lush PWM Strings)
  float      dualBalance       = 0.500f;  // Balanço Upper/Lower (0.0 = 100% Upper, 0.5 = 50/50, 1.0 = 100% Lower)
};

inline JP8Parameters makeDefaultJP8Patch() {
  JP8Parameters p;
  return p;
}

// Banco de 5 Presets de Fábrica calibrados conforme o Service Notes Roland Jupiter-8 (OPH-124 / OPH-125)
inline JP8Parameters makeFactoryPresetBank(uint8_t slot) {
  JP8Parameters p = makeDefaultJP8Patch();
  p.vco1OctaveShift    = -1;
  p.vco1Wave           = JP8Wave::SAWTOOTH;
  p.crossModDepth      = 0.00f;
  p.vco1ModEnv         = 0.00f;
  p.vco1ModLfo         = 0.00f;
  p.vco1Pw             = 0.500f;
  p.vco1PwmDepth       = 0.00f;
  p.vco2OctaveShift    = 0;
  p.vco2LowFreq        = false;
  p.vco2FineCents      = 3.80f;
  p.vco2Wave           = JP8Wave::SAWTOOTH;
  p.hardSync           = false;
  p.vco2Pw             = 0.500f;
  p.sourceMix          = 0.520f;
  p.hpfCutoffHz        = 20.0f;
  p.vcfCutoffHz        = 1150.0f;
  p.vcfResonance       = 1.85f;
  p.vcfSlopeDb         = 24;
  p.vcfEnvMod          = 5.20f;
  p.vcfEnvPolarity     = 1;
  p.vcfEnvFromEnv2     = false;
  p.vcfLfoMod          = 0.06f;
  p.vcfKeyFollow       = 0.820f;
  p.vcaLevel           = 1.000f;
  p.vcaLfoMod          = 0.00f;
  p.env1AttackSec      = 0.0160f;
  p.env1DecaySec       = 0.5200f;
  p.env1Sustain        = 0.380f;
  p.env1ReleaseSec     = 0.4000f;
  p.env1KeyFollow      = true;
  p.env2AttackSec      = 0.0035f;
  p.env2DecaySec       = 0.6800f;
  p.env2Sustain        = 0.980f;
  p.env2ReleaseSec     = 0.4400f;
  p.env2KeyFollow      = false;
  p.lfoRateHz          = 4.80f;
  p.lfoDelaySec        = 0.450f;
  p.lfoWave            = JP8LfoWave::TRIANGLE;
  p.portamentoSec      = 0.000f;
  p.keyMode            = JP8KeyMode::POLY1;
  p.unisonDetuneCents  = 4.5f;
  p.pitchBendRangeSemi = 2.0f;
  p.chorusEnabled      = false;
  p.delayEnabled       = false;
  p.reverbEnabled      = false;
  p.dualModeEnabled    = false;
  switch (slot % 5) {
    case 0: // A1: Imperial Jupiter Brass (16' + 8' Poly Brass — sub-grave quente/impactante + agudos cristalinos independentes)
      p.patchName = "A1: Imperial JP8 Brass";
      break;
    case 1: // A2: Warm Hard-Sync Lead (Solo articulado com varredura harmônica ENV-1 -> VCO-1 autêntica)
      p.patchName = "A2: Hard-Sync Lead";
      p.vco1OctaveShift = 0;
      p.vco2OctaveShift = -1;
      p.vco2FineCents = 2.5f;
      p.vco1ModEnv = 3.8f;
      p.crossModDepth = 0.0f;
      p.hardSync = true;
      p.sourceMix = 0.25f;
      p.vcfCutoffHz = 1650.0f;
      p.vcfResonance = 2.4f;
      p.vcfEnvMod = 4.2f;
      p.vcfKeyFollow = 0.78f;
      p.env1ReleaseSec = 0.25f;
      p.env2ReleaseSec = 0.28f;
      p.keyMode = JP8KeyMode::SOLO;
      break;
    case 2: // A3: Lush Dual-PWM Strings (Cordas sedosas -12dB/oct Tap 2 IR3109 com afinação firme e HPF limpo)
      p.patchName = "A3: Lush PWM Strings";
      p.vco1OctaveShift = 0;
      p.vco2OctaveShift = 0;
      p.vco1Wave = JP8Wave::PULSE;
      p.vco1Pw = 0.48f;
      p.vco1PwmDepth = 5.2f;
      p.vco2FineCents = -4.5f;
      p.hpfCutoffHz = 55.0f;
      p.vcfCutoffHz = 1850.0f;
      p.vcfResonance = 1.3f;
      p.vcfEnvMod = 2.8f;
      p.vcfKeyFollow = 0.80f;
      p.vcfSlopeDb = 12;
      p.env1AttackSec = 0.22f;
      p.env1ReleaseSec = 0.75f;
      p.env2AttackSec = 0.24f;
      p.env2ReleaseSec = 0.82f;
      break;
    case 3: // A4: Warm Analog Chiming Bell (X-MOD calibrado conforme Pág. 33 Para. 10: 3 oitavas @ 5.0)
      p.patchName = "A4: Warm Analog Bell";
      p.vco1OctaveShift = 1;
      p.vco1Wave = JP8Wave::TRIANGLE;
      p.crossModDepth = 0.95f;
      p.vco2OctaveShift = -1;
      p.vco2Wave = JP8Wave::SQUARE;
      p.vco2FineCents = 2.0f;
      p.vcfCutoffHz = 1800.0f;
      p.vcfResonance = 1.8f;
      p.vcfEnvMod = 4.0f;
      p.vcfKeyFollow = 0.85f;
      p.env1AttackSec = 0.0015f;
      p.env1DecaySec = 1.15f;
      p.env1Sustain = 0.0f;
      p.env1ReleaseSec = 0.65f;
      p.env2AttackSec = 0.0015f;
      p.env2DecaySec = 1.35f;
      p.env2Sustain = 0.0f;
      p.env2ReleaseSec = 0.72f;
      break;
    case 4: // B1: 16-VCO Unison Analog Sub-Bass (Sub-grave gordo, quente e com impacto marcante de modulação ENV-1)
      p.patchName = "B1: 16-VCO Unison Bass";
      p.vco1OctaveShift = -1;
      p.vco2OctaveShift = -1;
      p.vco2Wave = JP8Wave::SQUARE;
      p.vco2FineCents = -3.2f;
      p.sourceMix = 0.48f;
      p.vcfCutoffHz = 360.0f;
      p.vcfResonance = 2.6f;
      p.vcfEnvMod = 5.6f;
      p.vcfKeyFollow = 0.55f;
      p.env1AttackSec = 0.001f;
      p.env1DecaySec = 0.28f;
      p.env1Sustain = 0.20f;
      p.env1ReleaseSec = 0.20f;
      p.env2AttackSec = 0.001f;
      p.env2DecaySec = 0.42f;
      p.env2Sustain = 0.88f;
      p.env2ReleaseSec = 0.22f;
      p.keyMode = JP8KeyMode::UNISON;
      p.unisonDetuneCents = 4.2f;
      break;
  }
  return p;
}
