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

  // VCO-2 (Module Board OPH124, Pág. 15) — 8' Concert Pitch (0) dominante (66%) com detune analógico (+8.0c)
  int8_t  vco2OctaveShift = 0;
  bool    vco2LowFreq     = false;
  float   vco2FineCents   = 8.00f;     // -50..+50 cents
  JP8Wave vco2Wave        = JP8Wave::SAWTOOTH;
  bool    hardSync        = false;
  float   vco2Pw          = 0.500f;

  // Source Mix (BA662 IC28A) & HPF (TR19A + IC26A)
  // 0.66 = 66% VCO-2 (8' claro e definido nos acordes) + 34% VCO-1 (16' grave profundo e marcante sem embolar!)
  float   sourceMix       = 0.660f;
  float   hpfCutoffHz     = 20.0f;  // 20 Hz (Flat): preserva 100% do sub-grave fundamental nas notas graves!

  // VCF Roland IR3109 (IC27A Quad OTA + BA662 IC25A, Pág. 16)
  float   vcfCutoffHz     = 2200.0f; // Filtro aberto, claro e articulado (zero som abafado/embolado!)
  float   vcfResonance    = 1.85f;   // 0..10 (Ressonância cremosa com compensação de grave no passband)
  uint8_t vcfSlopeDb      = 24;      // 12 ou 24 dB/oct
  float   vcfEnvMod       = 4.50f;   // 0..10 (Sweep clássico de Brass analógico do Jupiter-8)
  int8_t  vcfEnvPolarity  = 1;       // +1 ou -1
  bool    vcfEnvFromEnv2  = false;
  float   vcfLfoMod       = 0.10f;
  float   vcfKeyFollow    = 0.620f;  // 0..1.2 (Tracking natural que abre os acordes médios/agudos com clareza)

  // VCA (BA662A Selecionado por Offset IC29A/IC30A — Volume 100% Full-Scale)
  float   vcaLevel        = 1.000f;
  float   vcaLfoMod       = 0.00f;

  // ENV-1 (IR3R01 IC38A — Modulação viva do filtro IR3109, compensada com ENV-2)
  float   env1AttackSec   = 0.0180f;
  float   env1DecaySec    = 0.5500f;
  float   env1Sustain     = 0.620f;
  float   env1ReleaseSec  = 0.2500f;
  bool    env1KeyFollow   = true;

  // ENV-2 (IR3R01 IC36A — Ataque imediato, Sustain cheio em 90% e Release firme de 280 ms sem cauda longa)
  float   env2AttackSec   = 0.0045f;
  float   env2DecaySec    = 0.7500f;
  float   env2Sustain     = 0.900f;
  float   env2ReleaseSec  = 0.2800f;
  bool    env2KeyFollow   = false;

  // LFO, Bender & Assign (MOD CON OPH123A & Bender OPH132)
  float      lfoRateHz         = 4.80f;
  float      lfoDelaySec       = 0.450f;
  JP8LfoWave lfoWave           = JP8LfoWave::TRIANGLE;
  float      portamentoSec     = 0.000f;
  JP8KeyMode keyMode           = JP8KeyMode::POLY1;
  float      unisonDetuneCents = 7.5f;
  float      pitchBendRangeSemi = 2.0f; // Ajustável de 2 a 12 semitons
};

inline JP8Parameters makeDefaultJP8Patch() {
  JP8Parameters p;
  return p;
}

// Banco de 5 Presets de Fábrica calibrados p/ clareza tridimensional, graves marcantes e release compensado
inline JP8Parameters makeFactoryPresetBank(uint8_t slot) {
  JP8Parameters p = makeDefaultJP8Patch();
  switch (slot % 5) {
    case 0: // A1: Imperial Jupiter Brass (16' + 8' Analog Poly Brass — claro, forte, graves marcantes e release firme)
      p.patchName = "A1: Imperial JP8 Brass";
      break;
    case 1: // A2: Warm Hard-Sync Lead (Release rápido e preciso de 180 ms para solos articulados)
      p.patchName = "A2: Hard-Sync Lead";
      p.vco1OctaveShift = 0;
      p.vco2OctaveShift = -1;
      p.vco1ModEnv = 4.2f;
      p.crossModDepth = 0.0f;
      p.hardSync = true;
      p.sourceMix = 0.25f;
      p.vcfCutoffHz = 2600.0f;
      p.vcfResonance = 2.8f;
      p.vcfEnvMod = 3.6f;
      p.vcfKeyFollow = 0.45f;
      p.env1ReleaseSec = 0.16f;
      p.env2ReleaseSec = 0.18f;
      p.keyMode = JP8KeyMode::SOLO;
      break;
    case 2: // A3: Lush Dual-PWM Strings (Release equilibrado ENV-1/ENV-2 de 580/600 ms sem cauda de reverb exagerada)
      p.patchName = "A3: Lush PWM Strings";
      p.vco1OctaveShift = 0;
      p.vco2OctaveShift = 0;
      p.vco1Wave = JP8Wave::PULSE;
      p.vco1PwmDepth = 5.2f;
      p.vco2FineCents = -9.5f;
      p.hpfCutoffHz = 65.0f;
      p.vcfCutoffHz = 2450.0f;
      p.vcfResonance = 1.4f;
      p.vcfEnvMod = 2.8f;
      p.vcfSlopeDb = 12;
      p.env1AttackSec = 0.18f;
      p.env1ReleaseSec = 0.55f;
      p.env2AttackSec = 0.22f;
      p.env2ReleaseSec = 0.60f;
      break;
    case 3: // A4: Warm Analog Chiming Bell (Decay/Release sincronizados e limpos sem sobra longa)
      p.patchName = "A4: Warm Analog Bell";
      p.vco1OctaveShift = 1;
      p.vco1Wave = JP8Wave::TRIANGLE;
      p.crossModDepth = 1.65f;
      p.vco2OctaveShift = -1;
      p.vco2Wave = JP8Wave::SQUARE;
      p.vcfCutoffHz = 2600.0f;
      p.vcfResonance = 1.8f;
      p.vcfEnvMod = 3.5f;
      p.vcfKeyFollow = 0.35f;
      p.env1AttackSec = 0.002f;
      p.env1DecaySec = 0.65f;
      p.env1Sustain = 0.0f;
      p.env1ReleaseSec = 0.40f;
      p.env2AttackSec = 0.002f;
      p.env2DecaySec = 0.85f;
      p.env2Sustain = 0.0f;
      p.env2ReleaseSec = 0.45f;
      break;
    case 4: // B1: 16-VCO Unison Analog Sub-Bass (Release curto e seco de 140/150 ms p/ graves super definidos)
      p.patchName = "B1: 16-VCO Unison Bass";
      p.vco1OctaveShift = -1;
      p.vco2OctaveShift = -1;
      p.vco2Wave = JP8Wave::SQUARE;
      p.vcfCutoffHz = 340.0f;
      p.vcfResonance = 3.8f;
      p.vcfEnvMod = 5.2f;
      p.vcfKeyFollow = 0.30f;
      p.env1AttackSec = 0.001f;
      p.env1DecaySec = 0.24f;
      p.env1Sustain = 0.12f;
      p.env1ReleaseSec = 0.14f;
      p.env2AttackSec = 0.001f;
      p.env2DecaySec = 0.32f;
      p.env2Sustain = 0.35f;
      p.env2ReleaseSec = 0.15f;
      p.keyMode = JP8KeyMode::UNISON;
      p.unisonDetuneCents = 11.0f;
      break;
  }
  return p;
}
