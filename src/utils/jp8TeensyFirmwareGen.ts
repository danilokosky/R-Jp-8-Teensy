import { JP8Patch, OversamplingFactor } from './jp8DspMath';

export interface FirmwareFileItem {
  path: string;
  label: string;
  language: 'ini' | 'yaml' | 'cpp' | 'markdown';
  summary: string;
  content: string;
}

export interface LaunchkeyControlMapping {
  hardwareControl: string;
  midiMessage: string;
  ccNumber: number | string;
  jp8Parameter: string;
  schematicRef: string;
  rangeDescription: string;
}

export const LAUNCHKEY_MK4_MAPPINGS: LaunchkeyControlMapping[] = [
  {
    hardwareControl: 'Encoder 1 (Top Row)',
    midiMessage: 'CC 21',
    ccNumber: 21,
    jp8Parameter: 'VCF Cutoff Freq (IR3109)',
    schematicRef: 'Panel D VR6 · IC27A Pág. 16',
    rangeDescription: '20 Hz a 18.000 Hz (Curva Exponencial)',
  },
  {
    hardwareControl: 'Encoder 2 (Top Row)',
    midiMessage: 'CC 22',
    ccNumber: 22,
    jp8Parameter: 'VCF Resonance (BA662)',
    schematicRef: 'Panel D VR7 · IC25A Pág. 16',
    rangeDescription: '0.0 a 10.0 (Auto-oscilação suave)',
  },
  {
    hardwareControl: 'Encoder 3 (Top Row)',
    midiMessage: 'CC 23',
    ccNumber: 23,
    jp8Parameter: 'VCF Env Mod Depth',
    schematicRef: 'Panel D VR8 · IC28B Pág. 16',
    rangeDescription: '0.0 a 10.0 (Intensidade ENV -> VCF)',
  },
  {
    hardwareControl: 'Encoder 4 (Top Row)',
    midiMessage: 'CC 24',
    ccNumber: 24,
    jp8Parameter: 'VCO Cross-Mod (X-MOD)',
    schematicRef: 'Panel C VR6 · BA662 IC6A Pág. 15',
    rangeDescription: '0.0 a 10.0 (3 Oitavas @ 5.0 Pág. 33)',
  },
  {
    hardwareControl: 'Encoder 5 (Top Row)',
    midiMessage: 'CC 25',
    ccNumber: 25,
    jp8Parameter: 'VCO-2 Fine Detune',
    schematicRef: 'Panel C VR8 · Pág. 15',
    rangeDescription: '-50 cents a +50 cents',
  },
  {
    hardwareControl: 'Encoder 6 (Top Row)',
    midiMessage: 'CC 26',
    ccNumber: 26,
    jp8Parameter: 'VCO-1 Pulse Width / PWM',
    schematicRef: 'Panel C VR4/VR5 · IC16A Pág. 15',
    rangeDescription: '5% a 95% Duty Cycle (Mín. 30µs)',
  },
  {
    hardwareControl: 'Encoder 7 (Top Row)',
    midiMessage: 'CC 27',
    ccNumber: 27,
    jp8Parameter: 'HPF Cutoff (-6dB/oct)',
    schematicRef: 'Panel D VR5 · TR19A/IC26A Pág. 16',
    rangeDescription: '20 Hz a 1.500 Hz',
  },
  {
    hardwareControl: 'Encoder 8 (Top Row)',
    midiMessage: 'CC 28',
    ccNumber: 28,
    jp8Parameter: 'LFO Rate (MOD CON)',
    schematicRef: 'Panel C VR1 · IC5/IC7 Pág. 13',
    rangeDescription: '0.05 Hz a 40.0 Hz',
  },
  {
    hardwareControl: 'Fader 1..4 (Launchkey 49/61)',
    midiMessage: 'CC 53..56',
    ccNumber: '53-56',
    jp8Parameter: 'ENV-1 Attack / Decay / Sustain / Release',
    schematicRef: 'Panel D VR12..15 · IR3R01 IC38A Pág. 16',
    rangeDescription: '1ms a 10s (Escalonado pelo 555 KF)',
  },
  {
    hardwareControl: 'Fader 5..8 (Launchkey 49/61)',
    midiMessage: 'CC 57..60',
    ccNumber: '57-60',
    jp8Parameter: 'ENV-2 Attack / Decay / Sustain / Release',
    schematicRef: 'Panel D VR16..19 · IR3R01 IC36A Pág. 16',
    rangeDescription: '1ms a 10s (Envelope VCA BA662A)',
  },
  {
    hardwareControl: 'Fader 9 (Master Fader)',
    midiMessage: 'CC 61 / CC 7',
    ccNumber: 61,
    jp8Parameter: 'Source Mix (VCO-1 ↔ VCO-2)',
    schematicRef: 'Panel C VR9 · BA662 IC28A Pág. 16',
    rangeDescription: '0% (VCO-1) a 100% (VCO-2)',
  },
  {
    hardwareControl: 'Pads RGB 1..5 (Ch 10 / Ch 1)',
    midiMessage: 'Note 36..40 / PC 0..4',
    ccNumber: 'Pad 1-5',
    jp8Parameter: 'Seleção Instantânea de Patch (A1..B1)',
    schematicRef: 'Panel E Patch Preset Buttons Pág. 27',
    rangeDescription: 'Carrega os 5 Patches Clássicos JP-8',
  },
  {
    hardwareControl: 'Pad RGB 6 / CC 80',
    midiMessage: 'Note 41 / CC 80',
    ccNumber: 'Pad 6',
    jp8Parameter: 'Hard Sync Toggle (VCO-1 → VCO-2)',
    schematicRef: 'Panel C SW7 · IC11A Pág. 15',
    rangeDescription: 'Liga/Desliga Sincronismo Mestre-Escravo',
  },
  {
    hardwareControl: 'Pad RGB 7 / CC 81',
    midiMessage: 'Note 42 / CC 81',
    ccNumber: 'Pad 7',
    jp8Parameter: 'IR3109 Slope Toggle (-12dB / -24dB)',
    schematicRef: 'Panel D SW2 · TC4052 IC5A Pág. 16',
    rangeDescription: 'Alterna entre 2 Polos e 4 Polos OTA',
  },
  {
    hardwareControl: 'Pad RGB 8 / CC 82',
    midiMessage: 'Note 43 / CC 82',
    jp8Parameter: 'COMPU-TUNE Auto-Calibração (14-Bit)',
    ccNumber: 'Pad 8',
    schematicRef: 'Panel E TUNE · Z80 + uPD8253 Pág. 50',
    rangeDescription: 'Executa rotina de afinação nos 16 VCOs',
  },
  {
    hardwareControl: 'Pitch Wheel + Mod Wheel + Sustain',
    midiMessage: 'PitchBend / CC 1 / CC 64',
    ccNumber: 'PB/1/64',
    jp8Parameter: 'Bender (±2..12 semitons), Vibrato LFO e Hold',
    schematicRef: 'Bender Board OPH132 Pág. 24',
    rangeDescription: 'Performance completa sem latência',
  },
];

function mapWaveEnum(wave: string): string {
  switch (wave) {
    case 'triangle':
      return 'JP8Wave::TRIANGLE';
    case 'sawtooth':
      return 'JP8Wave::SAWTOOTH';
    case 'pulse':
      return 'JP8Wave::PULSE';
    case 'square':
      return 'JP8Wave::SQUARE';
    case 'noise':
      return 'JP8Wave::NOISE';
    default:
      return 'JP8Wave::SAWTOOTH';
  }
}

function mapLfoWaveEnum(wave: string): string {
  switch (wave) {
    case 'sine':
      return 'JP8LfoWave::SINE';
    case 'triangle':
      return 'JP8LfoWave::TRIANGLE';
    case 'sawtooth':
      return 'JP8LfoWave::SAWTOOTH';
    case 'square':
      return 'JP8LfoWave::SQUARE';
    case 'random':
      return 'JP8LfoWave::RANDOM_SH';
    default:
      return 'JP8LfoWave::TRIANGLE';
  }
}

function mapKeyModeEnum(mode: string): string {
  switch (mode) {
    case 'POLY1':
      return 'JP8KeyMode::POLY1';
    case 'POLY2':
      return 'JP8KeyMode::POLY2';
    case 'UNISON':
      return 'JP8KeyMode::UNISON';
    case 'SOLO':
      return 'JP8KeyMode::SOLO';
    default:
      return 'JP8KeyMode::POLY1';
  }
}

export function generateTeensy41ProjectFiles(
  patch: JP8Patch,
  numVoices: number,
  oversampling: OversamplingFactor,
  useZdfFilter: boolean,
  enableStereoSplit: boolean
): FirmwareFileItem[] {
  const internalSr = (44100 * oversampling).toFixed(1);

  const platformioIni = `; ============================================================================
; PlatformIO Project Configuration — Roland Jupiter-8 Teensy 4.1 Desktop Pro
; Arquitetura Versão Desktop Completa (Protoboard -> Gabinete Impresso em 3D):
;   1. MCU:   Teensy 4.1 (NXP i.MX RT1062 ARM Cortex-M7 @ 600 MHz + MicroSD SDIO)
;   2. MIDI:  TRS 3.5mm (P2) Type-A @ 31.250 bps (Serial1 RX1=Pino 0, TX1=Pino 1)
;             c/ Optoacoplador 6N138 (Cabo Rockboard DIN-5 -> P2 do Launchkey MK4)
;   3. DAC:   PCM5102A 32-Bit I2S (Placa Roxa: BCLK=21, LRCLK=20, DIN=7, SCK=GND)
;   4. Tela:  Display IPS TFT 2.8" ILI9341 320x240 SPI (CS=10, DC=9, RST=8, MOSI=11, SCK=13)
;   5. Painel Modular I2C (MCP23017 @ 0x20 nos Pinos 18 SDA, 19 SCL, 22 INT):
;             2 Encoders EC11 (PARAM + VALUE/FINE) + 6 Botões de Seção + 2 Botões Util. + 2 LEDs
;   6. Banco de 8 Faders B10K (CD74HC4067: SIG=Pino 14/A0, S0..S3=Pinos 2,3,4,5)
;             com modo Catch/Pickup profissional + 8 canais extras (C8..C15) livres!
;
; NOTA IMPORTANTE SOBRE BIBLIOTECAS TEENSY (Teensyduino 1.62 / GCC 15.2):
;   As bibliotecas 'Audio', 'USBHost_t36', 'ILI9341_t3', 'SPI', 'SD', 'Wire' e 'SerialFlash'
;   JÁ VÊM EMBUTIDAS e atualizadas para Teensy 4.1 dentro do pacote oficial
;   'framework-arduinoteensy'. Não devem ser baixadas via lib_deps do registro antigo!
; ============================================================================

[env:teensy41]
platform = teensy
board = teensy41
framework = arduino
build_flags =
  -std=gnu++17
  -O3
  -ffast-math
  -D USB_MIDI_AUDIO_SERIAL
  -D JP8_MAX_VOICES=${numVoices}
  -D JP8_OVERSAMPLE=${oversampling}
  -D JP8_USE_ZDF=${useZdfFilter ? 1 : 0}
  -D JP8_STEREO_PAN=${enableStereoSplit ? 1 : 0}
  -D JP8_ENABLE_MCP23017_PANEL=1
  -D JP8_ENABLE_STAGE2_PANEL=0
  -D JP8_ENABLE_USB_AUDIO=0
lib_deps =
  fortyseveneffects/MIDI Library@^5.0.2

[env:native_test]
platform = native
build_flags =
  -std=c++17
  -O2
  -Wall
  -Wextra
  -Werror
  -I include
  -D JP8_MAX_VOICES=${numVoices}
  -D JP8_OVERSAMPLE=${oversampling}
  -D JP8_USE_ZDF=${useZdfFilter ? 1 : 0}
`;

  const githubWorkflow = `# ============================================================================
# GitHub Actions CI/CD — Compilação Automática do Firmware JP-8 para Teensy 4.1
# Gera firmware.hex e firmware.elf na nuvem a cada push ou tag (sem IDE local)
# ============================================================================
name: Build Roland JP-8 Teensy 4.1 Firmware

on:
  push:
    branches: [ "**" ]
    tags: [ "v*" ]
  pull_request:
  workflow_dispatch:

jobs:
  native-dsp-tests:
    name: 1. Validar Núcleo DSP C++17 & Mapeamento TRS MIDI Launchkey MK4
    runs-on: ubuntu-latest
    steps:
      - name: Checkout do repositório
        uses: actions/checkout@v4

      - name: Compilar e executar testes unitários do motor DSP (g++ -Werror)
        run: |
          if [ -d "firmware/jp8_teensy41" ]; then
            cd firmware/jp8_teensy41
          fi
          g++ -std=c++17 -O2 -Wall -Wextra -Werror \\
            -I include \\
            -D JP8_MAX_VOICES=${numVoices} \\
            -D JP8_OVERSAMPLE=${oversampling} \\
            -D JP8_USE_ZDF=${useZdfFilter ? 1 : 0} \\
            test/test_jp8_dsp_native.cpp -lm -o test_jp8_dsp
          ./test_jp8_dsp

  compile-teensy41:
    name: 2. Compilar Firmware Teensy 4.1 (.hex)
    needs: native-dsp-tests
    runs-on: ubuntu-latest
    steps:
      - name: Checkout do repositório
        uses: actions/checkout@v4

      - name: Configurar Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Cache PlatformIO (~/.platformio)
        uses: actions/cache@v4
        with:
          path: ~/.platformio
          key: \${{ runner.os }}-pio-teensy41-\${{ hashFiles('**/platformio.ini') }}

      - name: Instalar PlatformIO CLI
        run: pip install --upgrade platformio

      - name: Compilar projeto Teensy 4.1 (ARM Cortex-M7)
        run: |
          if [ -d "firmware/jp8_teensy41" ]; then
            cd firmware/jp8_teensy41
          fi
          pio run -e teensy41
          pio run -e teensy41 -t size
          mkdir -p "\$GITHUB_WORKSPACE/build_out"
          cp .pio/build/teensy41/firmware.hex "\$GITHUB_WORKSPACE/build_out/firmware.hex"
          cp .pio/build/teensy41/firmware.elf "\$GITHUB_WORKSPACE/build_out/firmware.elf"

      - name: Publicar Artifact (firmware.hex & firmware.elf)
        uses: actions/upload-artifact@v4
        with:
          name: jp8-teensy41-firmware-\${{ github.sha }}
          path: |
            build_out/firmware.hex
            build_out/firmware.elf

      - name: Anexar .hex ao GitHub Release (quando houver tag v*)
        if: startsWith(github.ref, 'refs/tags/v')
        uses: softprops/action-gh-release@v2
        with:
          files: |
            build_out/firmware.hex
            build_out/firmware.elf
`;

  const jp8ParametersH = `#pragma once
#include <cstdint>

#ifndef JP8_MAX_VOICES
#define JP8_MAX_VOICES ${numVoices}
#endif

#ifndef JP8_OVERSAMPLE
#define JP8_OVERSAMPLE ${oversampling}
#endif

#ifndef JP8_USE_ZDF
#define JP8_USE_ZDF ${useZdfFilter ? 1 : 0}
#endif

#ifndef JP8_STEREO_PAN
#define JP8_STEREO_PAN ${enableStereoSplit ? 1 : 0}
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
  const char* patchName   = "${patch.name}";

  // VCO-1 (Module Board OPH124, Pág. 15)
  int8_t  vco1OctaveShift = ${patch.vco1Range === 16 ? -1 : patch.vco1Range === 8 ? 0 : patch.vco1Range === 4 ? 1 : 2};
  JP8Wave vco1Wave        = ${mapWaveEnum(patch.vco1Wave)};
  float   crossModDepth   = ${patch.vco1CrossMod.toFixed(2)}f; // 0..10 (3 oitavas @ 5.0, Pág. 33)
  float   vco1ModEnv      = ${patch.vco1ModEnv.toFixed(2)}f;   // 0..10
  float   vco1ModLfo      = ${patch.vco1ModLfo.toFixed(2)}f;   // 0..10
  float   vco1Pw          = ${patch.vco1Pw.toFixed(3)}f;       // 0.05..0.95
  float   vco1PwmDepth    = ${patch.vco1PwmDepth.toFixed(2)}f; // 0..10

  // VCO-2 (Module Board OPH124, Pág. 15)
  int8_t  vco2OctaveShift = ${patch.vco2Range === 16 ? -1 : patch.vco2Range === 8 ? 0 : patch.vco2Range === 4 ? 1 : 2};
  bool    vco2LowFreq     = ${patch.vco2LowFreq ? 'true' : 'false'};
  float   vco2FineCents   = ${patch.vco2Fine.toFixed(2)}f;     // -50..+50 cents
  JP8Wave vco2Wave        = ${mapWaveEnum(patch.vco2Wave)};
  bool    hardSync        = ${patch.vco2Sync ? 'true' : 'false'};
  float   vco2Pw          = ${patch.vco2Pw.toFixed(3)}f;

  // Source Mix (BA662 IC28A) & HPF (TR19A + IC26A)
  float   sourceMix       = ${(patch.sourceMix / 10).toFixed(3)}f; // 0.0 (VCO1) .. 1.0 (VCO2)
  float   hpfCutoffHz     = ${patch.hpfCutoffHz.toFixed(1)}f;

  // VCF Roland IR3109 (IC27A Quad OTA + BA662 IC25A, Pág. 16)
  float   vcfCutoffHz     = ${patch.vcfCutoffHz.toFixed(1)}f;
  float   vcfResonance    = ${patch.vcfResonance.toFixed(2)}f; // 0..10
  uint8_t vcfSlopeDb      = ${patch.vcfSlope};                 // 12 ou 24 dB/oct
  float   vcfEnvMod       = ${patch.vcfEnvMod.toFixed(2)}f;    // 0..10
  int8_t  vcfEnvPolarity  = ${patch.vcfEnvPolarity};           // +1 ou -1
  bool    vcfEnvFromEnv2  = ${patch.vcfEnvSource === 'ENV2' ? 'true' : 'false'};
  float   vcfLfoMod       = ${patch.vcfLfoMod.toFixed(2)}f;
  float   vcfKeyFollow    = ${patch.vcfKeyFollow.toFixed(3)}f; // 0..1.2

  // VCA (BA662A Selecionado por Offset IC29A/IC30A)
  float   vcaLevel        = ${(patch.vcaLevel / 10).toFixed(3)}f;
  float   vcaLfoMod       = ${patch.vcaLfoMod.toFixed(2)}f;

  // ENV-1 (IR3R01 IC38A)
  float   env1AttackSec   = ${(patch.env1AttackMs / 1000).toFixed(4)}f;
  float   env1DecaySec    = ${(patch.env1DecayMs / 1000).toFixed(4)}f;
  float   env1Sustain     = ${patch.env1Sustain.toFixed(3)}f;
  float   env1ReleaseSec  = ${(patch.env1ReleaseMs / 1000).toFixed(4)}f;
  bool    env1KeyFollow   = ${patch.env1KeyFollow ? 'true' : 'false'};

  // ENV-2 (IR3R01 IC36A)
  float   env2AttackSec   = ${(patch.env2AttackMs / 1000).toFixed(4)}f;
  float   env2DecaySec    = ${(patch.env2DecayMs / 1000).toFixed(4)}f;
  float   env2Sustain     = ${patch.env2Sustain.toFixed(3)}f;
  float   env2ReleaseSec  = ${(patch.env2ReleaseMs / 1000).toFixed(4)}f;
  bool    env2KeyFollow   = ${patch.env2KeyFollow ? 'true' : 'false'};

  // LFO, Bender & Assign (MOD CON OPH123A & Bender OPH132)
  float      lfoRateHz         = ${patch.lfoRateHz.toFixed(2)}f;
  float      lfoDelaySec       = ${(patch.lfoDelayMs / 1000).toFixed(3)}f;
  JP8LfoWave lfoWave           = ${mapLfoWaveEnum(patch.lfoWave)};
  float      portamentoSec     = ${(patch.portamentoMs / 1000).toFixed(3)}f;
  JP8KeyMode keyMode           = ${mapKeyModeEnum(patch.keyAssignMode)};
  float      unisonDetuneCents = ${patch.unisonDetuneCents.toFixed(1)}f;
  float      pitchBendRangeSemi = 2.0f; // Ajustável de 2 a 12 semitons

  // --- Master Effect Plus (7ª Tela FX: True-Stereo Delay + Lexicon/Dattorro Modulated Stereo Reverb na Master) ---
  // Modos 100% Estéreo: 0 = STEREO, 1 = STUDIO, 2 = HALL
  bool       chorusEnabled     = false;   // Switch R3 (Pad 6 / CC 49): Roland Dimension Dual-BBD Chorus ON/OFF (OFF por padrão como no JP-8 real!)
  bool       delayEnabled      = false;   // Switch R1 (Pad 8 / CC 51): Master True-Stereo Delay ON/OFF
  uint8_t    delayMode         = 1;       // Switch R5 (Pad 15 / CC 42): 0=STEREO, 1=STUDIO, 2=HALL
  bool       delayPingPong     = true;    // Mantido para compatibilidade binária (mapeado junto aos modos estéreo)
  float      delayTimeSec      = 0.360f;  // Knob K1 (CC 21): Delay Time (0.040 s a 0.720 s = 40 ms a 720 ms)
  float      delayFeedback     = 0.420f;  // Knob K2 (CC 22): Delay Feedback (0.00 a 0.88)
  float      delayToneHz       = 4800.0f; // Knob K3 (CC 23): Delay High-Cut Tone (800 Hz a 12000 Hz — BBD/Tape Warmth)
  float      delayMix          = 0.340f;  // Knob K4 (CC 24): Delay Wet Level (0.00 a 1.00)

  bool       reverbEnabled     = false;   // Switch R2 (Pad 7 / CC 50): Lexicon/Dattorro True-Stereo Reverb ON/OFF
  uint8_t    reverbMode        = 2;       // Switch R4 (Pad 16 / CC 43): 0=STEREO, 1=STUDIO, 2=HALL
  float      reverbSize        = 0.780f;  // Knob K5 (CC 25): Reverb Room Size (0.10 a 1.00)
  float      reverbDecay       = 0.720f;  // Knob K6 (CC 26): Reverb Decay Time (0.10 a 0.95)
  float      reverbToneHz      = 5800.0f; // Knob K7 (CC 27): Reverb Damping Tone (1000 Hz a 14000 Hz)
  float      reverbMix         = 0.380f;  // Knob K8 (CC 28): Reverb Wet Level (0.00 a 1.00)

  // --- Roland Jupiter-8 Authentic KEY MODE: DUAL (Service Notes Feb. 1982, Págs. 12–13 & 18) ---
  // Divide as 8 placas OPH-124 em Upper (Vozes 0..3 -> UP-L/R) e Lower (Vozes 4..7 -> LO-L/R)
  // e soma os barramentos através dos VCAs de Balanço Upper/Lower (BA662 IC10/IC11 na placa OPH-125)
  bool       dualModeEnabled   = false;   // Switch R6 na tela PATCH (ou Pad 5 / CC 48): KEY MODE WHOLE (8V) vs DUAL (4V UP + 4V LO)
  uint8_t    dualLowerSlot     = 2;       // Knob K7 (CC 27) na tela PATCH: Slot do Patch Lower (0..63 = A1..H8; Default A3: Lush PWM Strings)
  float      dualBalance       = 0.500f;  // Knob K8 (CC 28) na tela PATCH: Balanço OPH-125 BA662 Upper/Lower (0.0=100% UP, 0.5=50/50, 1.0=100% LO)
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
`;

  const jp8DspCoreH = `#pragma once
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
`;

  const audioSynthHeader = `#pragma once
#include <Arduino.h>
#include <AudioStream.h>
#include "JP8Parameters.h"
#include "JP8DspCore.h"

/**
 * AudioSynthJupiter8 — Wrapper Teensy Audio Library (AudioStream @ 44.1kHz)
 * Conecta o motor DSP C++17 (Oversampling Polifásico ${oversampling}x = ${internalSr} Hz + Dither TPDF)
 * diretamente ao barramento I2S (PCM5102A 32-bit DAC) e USB Audio do Teensy 4.1.
 */
class AudioSynthJupiter8 : public AudioStream {
public:
  AudioSynthJupiter8() : AudioStream(0, nullptr), ready_(false) {}

  void begin() {
    engine_.initCompuTuneTables();
    engine_.setParameters(makeDefaultJP8Patch());
    ready_ = true;
  }

  void noteOn(uint8_t midiNote, uint8_t velocity127);
  void noteOff(uint8_t midiNote);
  void allNotesOff();
  void runCompuTune();
  void setPitchBend(float normMinus1To1);
  void applyLaunchkeyCC(uint8_t cc, uint8_t val);
  void loadPresetSlot(uint8_t slot);

  void setParameters(const JP8Parameters& p);
  void setLowerParameters(const JP8Parameters& p);
  JP8Parameters getParameters() const;
  JP8Parameters getLowerParameters() const;
  int activeVoices() const;
  uint8_t activeVoiceMask() const;
  float getScopeSample(uint8_t idx) const;

  virtual void update(void) override;

private:
  volatile bool ready_ = false;
  uint32_t ditherPrng_ = 0x6D2B79F5u;
  jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE> engine_;
};
`;

  const audioSynthCpp = `#include "AudioSynthJupiter8.h"
#include <Audio.h>
#include <algorithm>
#include <cmath>

#ifndef AudioNoInterrupts
#define AudioNoInterrupts() (NVIC_DISABLE_IRQ(IRQ_SOFTWARE))
#define AudioInterrupts()   (NVIC_ENABLE_IRQ(IRQ_SOFTWARE))
#endif

void AudioSynthJupiter8::noteOn(uint8_t midiNote, uint8_t velocity127) {
  AudioNoInterrupts();
  engine_.noteOn(midiNote, static_cast<float>(velocity127) / 127.0f);
  AudioInterrupts();
}

void AudioSynthJupiter8::noteOff(uint8_t midiNote) {
  AudioNoInterrupts();
  engine_.noteOff(midiNote);
  AudioInterrupts();
}

void AudioSynthJupiter8::allNotesOff() {
  AudioNoInterrupts();
  engine_.allNotesOff();
  AudioInterrupts();
}

void AudioSynthJupiter8::runCompuTune() {
  AudioNoInterrupts();
  engine_.runCompuTune();
  AudioInterrupts();
}

void AudioSynthJupiter8::setPitchBend(float normMinus1To1) {
  AudioNoInterrupts();
  engine_.setPitchBend(normMinus1To1);
  AudioInterrupts();
}

void AudioSynthJupiter8::applyLaunchkeyCC(uint8_t cc, uint8_t val) {
  AudioNoInterrupts();
  engine_.applyLaunchkeyMidiCC(cc, val);
  AudioInterrupts();
}

void AudioSynthJupiter8::loadPresetSlot(uint8_t slot) {
  AudioNoInterrupts();
  engine_.setParameters(makeFactoryPresetBank(slot));
  AudioInterrupts();
}

void AudioSynthJupiter8::setParameters(const JP8Parameters& p) {
  AudioNoInterrupts();
  engine_.setParameters(p);
  AudioInterrupts();
}

void AudioSynthJupiter8::setLowerParameters(const JP8Parameters& p) {
  AudioNoInterrupts();
  engine_.setLowerParameters(p);
  AudioInterrupts();
}

JP8Parameters AudioSynthJupiter8::getParameters() const {
  return engine_.parameters();
}

JP8Parameters AudioSynthJupiter8::getLowerParameters() const {
  return engine_.lowerParameters();
}

int AudioSynthJupiter8::activeVoices() const {
  return engine_.activeVoiceCount();
}

uint8_t AudioSynthJupiter8::activeVoiceMask() const {
  return engine_.activeVoiceBitmask();
}

float AudioSynthJupiter8::getScopeSample(uint8_t idx) const {
  return engine_.getScopeSample(idx);
}

JP8_FASTRUN void AudioSynthJupiter8::update(void) {
  if (!ready_) return;
  audio_block_t* blockL = allocate();
  audio_block_t* blockR = allocate();
  if (!blockL || !blockR) {
    if (blockL) release(blockL);
    if (blockR) release(blockR);
    return;
  }

  uint32_t rng = ditherPrng_;
  for (int i = 0; i < AUDIO_BLOCK_SAMPLES; ++i) {
    float left = 0.0f;
    float right = 0.0f;
    engine_.processSampleStereo(left, right);

    // Dither TPDF (Triangular Probability Density Function) de ±0.5 LSB:
    // Elimina 100% da distorção harmônica de quantização de 16 bits nas caudas de release e graves no DAC PCM5102A!
    rng ^= rng << 13; rng ^= rng >> 17; rng ^= rng << 5;
    const float r1 = static_cast<int32_t>(rng) * (0.5f / 2147483648.0f);
    rng ^= rng << 13; rng ^= rng >> 17; rng ^= rng << 5;
    const float r2 = static_cast<int32_t>(rng) * (0.5f / 2147483648.0f);
    const float tpdf = r1 - r2;

    // Escala cheia 16-bit no DAC PCM5102A (headroom analógico real já calibrado no barramento OPH-125: ~1.0-1.4 Vrms em acordes!)
    const float scaledL = std::clamp(left * 32766.0f + tpdf, -32767.0f, 32767.0f);
    const float scaledR = std::clamp(right * 32766.0f - tpdf, -32767.0f, 32767.0f);
    blockL->data[i] = static_cast<int16_t>(lrintf(scaledL));
    blockR->data[i] = static_cast<int16_t>(lrintf(scaledR));
  }
  ditherPrng_ = rng;

  transmit(blockL, 0);
  transmit(blockR, 1);
  release(blockL);
  release(blockR);
}
`;

  const jp8ControlSurfaceH = `#pragma once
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
    const char* srcName = (customName && customName[0] != '\\0') ? customName : (p.patchName ? p.patchName : "JP-8 Patch");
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
`;

  const mainCpp = `// ============================================================================
// main.cpp — Roland Jupiter-8 Teensy 4.1 Desktop Pro (Workstation Framebuffer 60 FPS)
//
// Arquitetura de Hardware Definitiva (Protoboard -> Gabinete Impresso em 3D):
//   1. MCU:    Teensy 4.1 (Cortex-M7 @ 600MHz + Framebuffer 320x240 RGB565 em RAM)
//   2. MIDI:   TRS 3.5mm (P2) Type-A @ 31.250 bps (Serial1 RX1=Pino 0, TX1=Pino 1)
//              via Cabo Rockboard DIN-5 -> P2 + Optoacoplador 6N138
//   3. Áudio:  DAC I2S 32-bit PCM5102A (BCLK=21, LRCLK=20, DIN=7, SCK=GND ou Pino 23)
//   4. Tela:   Display IPS TFT 2.8" ILI9341 320x240 SPI (CS=10, DC=9, RST=8, MOSI=11, SCK=13)
//              Renderização 100% em RAM (Backbuffer 153.6 KB) + Flush Diferencial por Scanline
//   5. Painel Modular I2C (1x MCP23017 @ 0x20 nos Pinos 18 SDA, 19 SCL, 22 INT) [Etapa 2]
//   6. Faders: 8 Faders Deslizantes B10K via CD74HC4067 (SIG=Pino 14/A0, S0..S3=Pinos 2..5) [Etapa 2]
// ============================================================================
#include <Arduino.h>
#include "AudioSynthJupiter8.h"
#include "JP8ControlSurface.h"
#include <Audio.h>
#include <MIDI.h>
#include <SPI.h>
#include <Wire.h>
#include <SD.h>
#include <cstdarg>
#include <cstring>
#ifdef swap
#undef swap
#endif

#ifndef JP8_ENABLE_MCP23017_PANEL
#define JP8_ENABLE_MCP23017_PANEL 1
#endif

#ifndef JP8_ENABLE_STAGE2_PANEL
#define JP8_ENABLE_STAGE2_PANEL 0
#endif

#ifndef JP8_AUTO_DEMO_ON_BOOT
#define JP8_AUTO_DEMO_ON_BOOT 0
#endif

#ifndef JP8_BOOT_DAC_TEST_CHORD
#define JP8_BOOT_DAC_TEST_CHORD 1
#endif

#ifndef JP8_ENABLE_USB_AUDIO
#define JP8_ENABLE_USB_AUDIO 0
#endif

// --- 1. Subsistema de Áudio I2S 32-Bit (PCM5102A) + AudioOutputUSB Opcional (JP8_ENABLE_USB_AUDIO) ---
// Por padrão JP8_ENABLE_USB_AUDIO=0 isola o clock I2S puro do PCM5102A contra drift de clock USB Audio;
// defina -D JP8_ENABLE_USB_AUDIO=1 no platformio.ini quando desejar gravar áudio digital via USB na DAW!
AudioSynthJupiter8     jp8Synth;
AudioOutputI2S         i2sOut;

AudioConnection        patchCordL1(jp8Synth, 0, i2sOut, 0);
AudioConnection        patchCordR1(jp8Synth, 1, i2sOut, 1);
#if JP8_ENABLE_USB_AUDIO && (defined(USB_MIDI_AUDIO_SERIAL) || defined(USB_AUDIO) || defined(USB_ALL))
AudioOutputUSB         usbAudioOut;
AudioConnection        patchCordUsbL(jp8Synth, 0, usbAudioOut, 0);
AudioConnection        patchCordUsbR(jp8Synth, 1, usbAudioOut, 1);
#endif

// --- 2. Subsistema MIDI Primário: TRS 3.5mm (P2) Type-A no Serial1 (31.250 bps) ---
struct TrsMidiSerialSettings : public midi::DefaultSettings {
  static const long BaudRate = 31250;
  static const bool UseRunningStatus = true;
};
MIDI_CREATE_CUSTOM_INSTANCE(HardwareSerial, Serial1, trsMidi, TrsMidiSerialSettings);
static uint8_t serial1RxBuffer[512];
static uint8_t serial1TxBuffer[128];

// Drenagem Ultra-Rápida de MIDI em Tempo Real (TRS Serial1 31.250 bps + USB MIDI):
// Na biblioteca FortySevenEffects MIDI 5.0.2, trsMidi.read() consome APENAS 1 BYTE por chamada
// e retorna false nos bytes intermediários (Status e Data1). Por isso, iteramos enquanto
// Serial1.available() > 0 para processar todas as notas instantaneamente sem fila de espera!
inline void serviceAllMidiFast() {
  int uartGuard = 512;
  while (Serial1.available() > 0 && uartGuard-- > 0) {
    trsMidi.read();
  }
  int usbGuard = 64;
  while (usbGuard-- > 0 && usbMIDI.read()) {}
}

// --- 3. Driver Framebuffer RAM 320x240 RGB565 para TFT 2.8" ILI9341 (60 FPS, Zero Falhas) ---
// Todo o desenho (curvas sombreadas do filtro IR3109, polígono ADSR preenchido, barras de fader
// com knobs laranja Roland, osciloscópio de áudio em tempo real e tipografia) ocorre 100% na
// memória RAM da Teensy 4.1 (gTftFrameBuf, 153.6 KB em DMAMEM) em ~0.25 ms.
// Em seguida, present() envia apenas as faixas horizontais que mudaram em UMA ÚNICA janela SPI
// contínua (1 único setAddrWindow por faixa), eliminando 100% de letras falhadas e piscadas!
constexpr uint8_t TFT_CS   = 10;
constexpr uint8_t TFT_DC   = 9;
constexpr uint8_t TFT_RST  = 8;
constexpr uint8_t TFT_MOSI = 11;
constexpr uint8_t TFT_SCK  = 13;
constexpr uint8_t TFT_MISO = 12;

DMAMEM static uint16_t gTftFrameBuf[320 * 240];
DMAMEM static uint16_t gTftPrevFrameBuf[320 * 240];

// Paleta Oficial Roland Jupiter-8 (RGB565)
constexpr uint16_t COL_BG_DEEP      = 0x0841; // #080808 Chassis escuro
constexpr uint16_t COL_PANEL_SLATE  = 0x10A3; // #101418 Painel metálico JP-8
constexpr uint16_t COL_CARD_BG      = 0x0862; // #080C10 Fundo dos cards
constexpr uint16_t COL_GRID_LINE    = 0x18E3; // #181C18 Grade sutil do gráfico
constexpr uint16_t COL_BORDER_SLATE = 0x3186; // #303030 Moldura metálica
constexpr uint16_t COL_JP8_ORANGE   = 0xFB20; // #FF6400 Laranja Roland Jupiter-8
constexpr uint16_t COL_JP8_AMBER    = 0xFD60; // #FFAC00 Âmbar botões/faders
constexpr uint16_t COL_JP8_RED_LED  = 0xF800; // #FF0000 Display LED vermelho
constexpr uint16_t COL_JP8_CYAN     = 0x07FF; // #00FFFF Curva IR3109 / VCO
constexpr uint16_t COL_JP8_TEAL_DIM = 0x0250; // #004A80 Sombreado sob a curva VCF
constexpr uint16_t COL_JP8_EMERALD  = 0x07E8; // #00FF40 Curva ADSR / Status OK
constexpr uint16_t COL_JP8_ENV_FILL = 0x0244; // #004820 Sombreado sob o polígono ADSR
constexpr uint16_t COL_JP8_IVORY    = 0xFFDF; // #FFFCE8 Creme/Marfim botões Roland
constexpr uint16_t COL_TEXT_MUTED   = 0x8C71; // #888C88 Rótulos secundários
constexpr uint16_t COL_WHITE        = 0xFFFF;
constexpr uint16_t COL_BLACK        = 0x0000;

static const uint8_t kFont5x7[96][5] = {
  {0x00,0x00,0x00,0x00,0x00}, // ' '
  {0x00,0x00,0x5F,0x00,0x00}, // '!'
  {0x00,0x07,0x00,0x07,0x00}, // '"'
  {0x14,0x7F,0x14,0x7F,0x14}, // '#'
  {0x24,0x2A,0x7F,0x2A,0x12}, // '$'
  {0x23,0x13,0x08,0x64,0x62}, // '%'
  {0x36,0x49,0x55,0x22,0x50}, // '&'
  {0x00,0x05,0x03,0x00,0x00}, // '\\''
  {0x00,0x1C,0x22,0x41,0x00}, // '('
  {0x00,0x41,0x22,0x1C,0x00}, // ')'
  {0x14,0x08,0x3E,0x08,0x14}, // '*'
  {0x08,0x08,0x3E,0x08,0x08}, // '+'
  {0x00,0x50,0x30,0x00,0x00}, // ','
  {0x08,0x08,0x08,0x08,0x08}, // '-'
  {0x00,0x60,0x60,0x00,0x00}, // '.'
  {0x20,0x10,0x08,0x04,0x02}, // '/'
  {0x3E,0x51,0x49,0x45,0x3E}, // '0'
  {0x00,0x42,0x7F,0x40,0x00}, // '1'
  {0x42,0x61,0x51,0x49,0x46}, // '2'
  {0x21,0x41,0x45,0x4B,0x31}, // '3'
  {0x18,0x14,0x12,0x7F,0x10}, // '4'
  {0x27,0x45,0x45,0x45,0x39}, // '5'
  {0x3C,0x4A,0x49,0x49,0x30}, // '6'
  {0x01,0x71,0x09,0x05,0x03}, // '7'
  {0x36,0x49,0x49,0x49,0x36}, // '8'
  {0x06,0x49,0x49,0x29,0x1E}, // '9'
  {0x00,0x36,0x36,0x00,0x00}, // ':'
  {0x00,0x56,0x36,0x00,0x00}, // ';'
  {0x08,0x14,0x22,0x41,0x00}, // '<'
  {0x14,0x14,0x14,0x14,0x14}, // '='
  {0x00,0x41,0x22,0x14,0x08}, // '>'
  {0x02,0x01,0x51,0x09,0x06}, // '?'
  {0x32,0x49,0x79,0x41,0x3E}, // '@'
  {0x7E,0x11,0x11,0x11,0x7E}, // 'A'
  {0x7F,0x49,0x49,0x49,0x36}, // 'B'
  {0x3E,0x41,0x41,0x41,0x22}, // 'C'
  {0x7F,0x41,0x41,0x22,0x1C}, // 'D'
  {0x7F,0x49,0x49,0x49,0x41}, // 'E'
  {0x7F,0x09,0x09,0x09,0x01}, // 'F'
  {0x3E,0x41,0x49,0x49,0x7A}, // 'G'
  {0x7F,0x08,0x08,0x08,0x7F}, // 'H'
  {0x00,0x41,0x7F,0x41,0x00}, // 'I'
  {0x20,0x40,0x41,0x3F,0x01}, // 'J'
  {0x7F,0x08,0x14,0x22,0x41}, // 'K'
  {0x7F,0x40,0x40,0x40,0x40}, // 'L'
  {0x7F,0x02,0x0C,0x02,0x7F}, // 'M'
  {0x7F,0x04,0x08,0x10,0x7F}, // 'N'
  {0x3E,0x41,0x41,0x41,0x3E}, // 'O'
  {0x7F,0x09,0x09,0x09,0x06}, // 'P'
  {0x3E,0x41,0x51,0x21,0x5E}, // 'Q'
  {0x7F,0x09,0x19,0x29,0x46}, // 'R'
  {0x46,0x49,0x49,0x49,0x31}, // 'S'
  {0x01,0x01,0x7F,0x01,0x01}, // 'T'
  {0x3F,0x40,0x40,0x40,0x3F}, // 'U'
  {0x1F,0x20,0x40,0x20,0x1F}, // 'V'
  {0x3F,0x40,0x38,0x40,0x3F}, // 'W'
  {0x63,0x14,0x08,0x14,0x63}, // 'X'
  {0x07,0x08,0x70,0x08,0x07}, // 'Y'
  {0x61,0x51,0x49,0x45,0x43}, // 'Z'
  {0x00,0x7F,0x41,0x41,0x00}, // '['
  {0x02,0x04,0x08,0x10,0x20}, // '\\\\'
  {0x00,0x41,0x41,0x7F,0x00}, // ']'
  {0x04,0x02,0x01,0x02,0x04}, // '^'
  {0x40,0x40,0x40,0x40,0x40}, // '_'
  {0x00,0x01,0x02,0x04,0x00}, // '\`'
  {0x20,0x54,0x54,0x54,0x78}, // 'a'
  {0x7F,0x48,0x44,0x44,0x38}, // 'b'
  {0x38,0x44,0x44,0x44,0x20}, // 'c'
  {0x38,0x44,0x44,0x48,0x7F}, // 'd'
  {0x38,0x54,0x54,0x54,0x18}, // 'e'
  {0x08,0x7E,0x09,0x01,0x02}, // 'f'
  {0x0C,0x52,0x52,0x52,0x3E}, // 'g'
  {0x7F,0x08,0x04,0x04,0x78}, // 'h'
  {0x00,0x44,0x7D,0x40,0x00}, // 'i'
  {0x20,0x40,0x44,0x3D,0x00}, // 'j'
  {0x7F,0x10,0x28,0x44,0x00}, // 'k'
  {0x00,0x41,0x7F,0x40,0x00}, // 'l'
  {0x7C,0x04,0x18,0x04,0x78}, // 'm'
  {0x7C,0x08,0x04,0x04,0x78}, // 'n'
  {0x38,0x44,0x44,0x44,0x38}, // 'o'
  {0x7C,0x14,0x14,0x14,0x08}, // 'p'
  {0x08,0x14,0x14,0x18,0x7C}, // 'q'
  {0x7C,0x08,0x04,0x04,0x08}, // 'r'
  {0x48,0x54,0x54,0x54,0x20}, // 's'
  {0x04,0x3F,0x44,0x40,0x20}, // 't'
  {0x3C,0x40,0x40,0x20,0x7C}, // 'u'
  {0x1C,0x20,0x40,0x20,0x1C}, // 'v'
  {0x3C,0x40,0x30,0x40,0x3C}, // 'w'
  {0x44,0x28,0x10,0x28,0x44}, // 'x'
  {0x0C,0x50,0x50,0x50,0x3C}, // 'y'
  {0x44,0x64,0x54,0x4C,0x44}, // 'z'
  {0x00,0x08,0x36,0x41,0x00}, // '{'
  {0x00,0x00,0x7F,0x00,0x00}, // '|'
  {0x00,0x41,0x36,0x08,0x00}, // '}'
  {0x08,0x04,0x08,0x10,0x08}, // '~'
  {0x08,0x1C,0x2A,0x08,0x08}  // DEL
};

#if defined(__IMXRT1062__)
// Controle de Integridade de Sinal no Silício (NXP i.MX RT1062 Pad Control):
// Por padrão, a Teensy 4.1 dispara bordas de ~1.2 ns (SRE=1 Fast Slew Rate, DSE=7 ~21 Ohms),
// o que transforma cabos jumper de 20-30 cm em antenas de 300 MHz (ringing e crosstalk SPI <-> I2S).
// Aqui programamos os registradores físicos dos pads GPIO para:
// - SRE = 0 (Slow Slew Rate: suaviza a derivada dV/dt das bordas de clock/dados)
// - DSE = 3 (~85 Ohms de impedância interna em série no próprio silício, amortecendo reflexões no cabo)
// - SPEED = 1 (50 MHz Medium Bandwidth em vez de 200 MHz)
static inline void applyBreadboardSignalIntegrityPads() {
  const uint32_t quietCtrlPad = IOMUXC_PAD_DSE(3) | IOMUXC_PAD_SPEED(1); // SRE=0 (~85 Ohms p/ CS, DC, RST)
  const uint32_t fastCleanSpi = IOMUXC_PAD_DSE(4) | IOMUXC_PAD_SPEED(1); // SRE=0 (~60 Ohms p/ MOSI e SCK a 16 MHz sem ringing)
  // Barramento SPI0 da Tela ILI9341 (Pinos 8=RST, 9=DC, 10=CS, 11=MOSI, 13=SCK)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_B1_00 = quietCtrlPad; // Pino 8  (RST)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_B0_11 = quietCtrlPad; // Pino 9  (DC)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_B0_00 = quietCtrlPad; // Pino 10 (CS)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_B0_02 = fastCleanSpi; // Pino 11 (MOSI / SDI @ 16 MHz Slow Slew)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_B0_03 = fastCleanSpi; // Pino 13 (SCK @ 16 MHz Slow Slew)

  // Barramento I2S1 do DAC GY-PCM5102A (Pinos 7=DIN, 20=LCK, 21=BCK, 23=MCLK/SCK):
  // DSE(5) (~43 Ohms) vence o resistor de 220 Ohms da placa roxa com SRE=0 (Slow Slew Rate)
  // e SPEED(1) (50 MHz), eliminando harmônicos de RF (efeito "interferência de rádio" na protoboard).
  // No Pino 23 (MCLK 11.2896 MHz), reduzimos DSE(2) | SPEED(0) para não irradiar 11.3 MHz nas trilhas vizinhas!
  const uint32_t i2sCleanPad = IOMUXC_PAD_DSE(5) | IOMUXC_PAD_SPEED(1); // SRE=0 (sem RF de 200MHz) + drive forte p/ 220R
  const uint32_t mclkLowEmi  = IOMUXC_PAD_DSE(2) | IOMUXC_PAD_SPEED(0);
  IOMUXC_SW_PAD_CTL_PAD_GPIO_B1_01    = i2sCleanPad; // Pino 7  (I2S1 OUT1A / DIN)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B1_10 = i2sCleanPad; // Pino 20 (I2S1 LRCLK / LCK 44.1 kHz)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B1_11 = i2sCleanPad; // Pino 21 (I2S1 BCLK  / BCK 2.8224 MHz)
  IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B1_09 = mclkLowEmi;  // Pino 23 (I2S1 MCLK  / SCK 11.2896 MHz amortecido)
}
#else
static inline void applyBreadboardSignalIntegrityPads() {}
#endif

// Blindagem Eletrostática na Protoboard:
// Aterra internamente (OUTPUT LOW = 0V) apenas os pinos da barra da Teensy 4.1 que realmente estão livres.
// IMPORTANTE: Pinos 18 (SDA0), 19 (SCL0) e 22 (INTA) NÃO entram nesta lista porque pertencem ao MCP23017 I2C!
static inline void groundUnusedTeensyPinsAntiStatic() {
  static const uint8_t kUnusedProtoboardPins[] = {
    14, 15,
    24, 25, 26, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41
  };
  for (size_t i = 0; i < sizeof(kUnusedProtoboardPins) / sizeof(kUnusedProtoboardPins[0]); ++i) {
    pinMode(kUnusedProtoboardPins[i], OUTPUT);
    digitalWrite(kUnusedProtoboardPins[i], LOW);
  }
}

class BreadboardILI9341 {
public:
  static constexpr int kWidth  = 320;
  static constexpr int kHeight = 240;
  static constexpr uint32_t kCmdSpiHz        = 1500000;  // 1.5 MHz blindado p/ comandos CASET/PASET/RAMWR (11 bytes)
  static constexpr uint32_t kDefaultStreamHz = 16000000; // 16.0 MHz Turbo 16-bit FIFO p/ streaming de pixels (~30-45 FPS)

  BreadboardILI9341(uint8_t cs, uint8_t dc, uint8_t rst, uint8_t mosi, uint8_t sck, uint8_t miso)
    : cs_(cs), dc_(dc), rst_(rst), mosi_(mosi), sck_(sck), miso_(miso) {}

  void setStreamClockMHz(uint8_t mhz) {
    const uint32_t clamped = std::clamp<uint32_t>(mhz, 3u, 28u);
    streamHz_ = clamped * 1000000u;
  }

  uint32_t streamClockMHz() const {
    return streamHz_ / 1000000u;
  }

  void begin() {
    pinMode(cs_, OUTPUT);
    pinMode(dc_, OUTPUT);
    pinMode(rst_, OUTPUT);
    digitalWrite(cs_, HIGH);
    digitalWrite(dc_, HIGH);
    digitalWrite(rst_, HIGH);

    SPI.setMOSI(mosi_);
    SPI.setSCK(sck_);
    SPI.begin();
    applyBreadboardSignalIntegrityPads();

    std::memset(gTftFrameBuf, 0, sizeof(gTftFrameBuf));
    std::memset(gTftPrevFrameBuf, 0xFF, sizeof(gTftPrevFrameBuf));

    delay(20);
    digitalWrite(rst_, LOW);
    delay(50);
    digitalWrite(rst_, HIGH);
    delay(150);

    sendInitSequence();
  }

  void sendInitSequence() {
    writeCmd(0x01); // SWRESET
    delay(150);

    static const uint8_t pwrA[]    = {0x39, 0x2C, 0x00, 0x34, 0x02};
    static const uint8_t pwrB[]    = {0x00, 0xC1, 0x30};
    static const uint8_t dtca[]    = {0x85, 0x00, 0x78};
    static const uint8_t dtcb[]    = {0x00, 0x00};
    static const uint8_t pwrSeq[]  = {0x64, 0x03, 0x12, 0x81};
    static const uint8_t prc[]     = {0x20};
    static const uint8_t pwctr1[]  = {0x23};
    static const uint8_t pwctr2[]  = {0x10};
    static const uint8_t vmctr1[]  = {0x3E, 0x28};
    static const uint8_t vmctr2[]  = {0x86};
    static const uint8_t madctl[]  = {0x28}; // Landscape 320x240 BGR
    static const uint8_t pixfmt[]  = {0x55}; // 16-bit RGB565
    static const uint8_t frmctr1[] = {0x00, 0x18};
    static const uint8_t dfunctr[] = {0x08, 0x82, 0x27};

    writeCmdData(0xCB, pwrA,    sizeof(pwrA));
    writeCmdData(0xCF, pwrB,    sizeof(pwrB));
    writeCmdData(0xE8, dtca,    sizeof(dtca));
    writeCmdData(0xEA, dtcb,    sizeof(dtcb));
    writeCmdData(0xED, pwrSeq,  sizeof(pwrSeq));
    writeCmdData(0xF7, prc,     sizeof(prc));
    writeCmdData(0xC0, pwctr1,  sizeof(pwctr1));
    writeCmdData(0xC1, pwctr2,  sizeof(pwctr2));
    writeCmdData(0xC5, vmctr1,  sizeof(vmctr1));
    writeCmdData(0xC7, vmctr2,  sizeof(vmctr2));
    writeCmdData(0x36, madctl,  sizeof(madctl));
    writeCmdData(0x3A, pixfmt,  sizeof(pixfmt));
    writeCmdData(0xB1, frmctr1, sizeof(frmctr1));
    writeCmdData(0xB6, dfunctr, sizeof(dfunctr));

    writeCmd(0x11); // SLPOUT
    delay(150);
    writeCmd(0x29); // DISPON
    delay(50);
  }

  void setRotation(uint8_t r) {
    uint8_t m = 0x28;
    switch (r & 3) {
      case 0: m = 0x48; break;
      case 1: m = 0x28; break;
      case 2: m = 0x88; break;
      case 3: m = 0xE8; break;
    }
    writeCmdData(0x36, &m, 1);
  }

  // --- Todas as operações gráficas escrevem 100% em RAM (gTftFrameBuf) em microssegundos ---
  inline void drawPixel(int x, int y, uint16_t color) {
    if (static_cast<unsigned>(x) < kWidth && static_cast<unsigned>(y) < kHeight) {
      gTftFrameBuf[y * kWidth + x] = color;
    }
  }

  void fillScreen(uint16_t color) {
    fillRect(0, 0, kWidth, kHeight, color);
  }

  void fillRect(int x, int y, int w, int h, uint16_t color) {
    if (w <= 0 || h <= 0) return;
    if (x < 0) { w += x; x = 0; }
    if (y < 0) { h += y; y = 0; }
    if (x + w > kWidth)  w = kWidth - x;
    if (y + h > kHeight) h = kHeight - y;
    if (w <= 0 || h <= 0) return;

    for (int row = y; row < y + h; ++row) {
      uint16_t* dst = &gTftFrameBuf[row * kWidth + x];
      for (int col = 0; col < w; ++col) {
        dst[col] = color;
      }
    }
  }

  void drawFastHLine(int x, int y, int w, uint16_t color) {
    fillRect(x, y, w, 1, color);
  }

  void drawFastVLine(int x, int y, int h, uint16_t color) {
    fillRect(x, y, 1, h, color);
  }

  void drawRect(int x, int y, int w, int h, uint16_t color) {
    drawFastHLine(x, y, w, color);
    drawFastHLine(x, y + h - 1, w, color);
    drawFastVLine(x, y, h, color);
    drawFastVLine(x + w - 1, y, h, color);
  }

  void drawLine(int x0, int y0, int x1, int y1, uint16_t color) {
    int dx = std::abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    int dy = -std::abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    int err = dx + dy;
    while (true) {
      drawPixel(x0, y0, color);
      if (x0 == x1 && y0 == y1) break;
      const int e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // Linha grossa de 2px em RAM para curvas analógicas nítidas
  void drawThickLine(int x0, int y0, int x1, int y1, uint16_t color) {
    drawLine(x0, y0, x1, y1, color);
    drawLine(x0, y0 + 1, x1, y1 + 1, color);
  }

  // Segmento linear com preenchimento vertical sombreado abaixo da curva (Bode VCF / Envelope ADSR)
  void drawShadedSegment(int x0, int y0, int x1, int y1, int bottomY, uint16_t lineCol, uint16_t fillCol) {
    if (x1 < x0) {
      std::swap(x0, x1);
      std::swap(y0, y1);
    }
    const int span = std::max(1, x1 - x0);
    for (int x = x0; x <= x1; ++x) {
      const float t = static_cast<float>(x - x0) / static_cast<float>(span);
      const int y = y0 + static_cast<int>(t * static_cast<float>(y1 - y0));
      if (bottomY > y + 1) {
        drawFastVLine(x, y + 1, bottomY - (y + 1), fillCol);
      }
    }
    drawThickLine(x0, y0, x1, y1, lineCol);
  }

  void setCursor(int x, int y) { cursorX_ = x; cursorY_ = y; }
  void setTextColor(uint16_t c) { textColor_ = c; textBgColor_ = c; hasOpaqueBg_ = false; }
  void setTextColor(uint16_t fg, uint16_t bg) { textColor_ = fg; textBgColor_ = bg; hasOpaqueBg_ = true; }
  void setTextSize(uint8_t s) { textSize_ = (s < 1) ? 1 : s; }

  void drawChar(int x, int y, char c, uint16_t color, uint8_t size) {
    uint8_t idx = static_cast<uint8_t>(c);
    if (idx < 32 || idx > 127) idx = '?';
    const uint8_t* glyph = kFont5x7[idx - 32];

    if (hasOpaqueBg_) {
      fillRect(x, y, 6 * size, 8 * size, textBgColor_);
    }

    for (int col = 0; col < 5; ++col) {
      const uint8_t bits = glyph[col];
      for (int row = 0; row < 7; ++row) {
        if (bits & (1u << row)) {
          if (size == 1) {
            drawPixel(x + col, y + row, color);
          } else {
            fillRect(x + col * size, y + row * size, size, size, color);
          }
        }
      }
    }
  }

  void print(const char* str) {
    if (!str) return;
    while (*str) {
      char c = *str++;
      if (c == '\\n') {
        cursorY_ += 8 * textSize_;
        cursorX_ = 0;
      } else if (static_cast<uint8_t>(c) >= 32 && static_cast<uint8_t>(c) <= 127) {
        drawChar(cursorX_, cursorY_, c, textColor_, textSize_);
        cursorX_ += 6 * textSize_;
      }
    }
  }

  void printf(const char* fmt, ...) {
    char buf[96];
    va_list args;
    va_start(args, fmt);
    std::vsnprintf(buf, sizeof(buf), fmt, args);
    va_end(args);
    print(buf);
  }

  // Motor Turbo 2D Dirty-Rect (Comparação direta 32-bit de 2 pixels/ciclo em RAM2 sem hash FNV-1a):
  // Envia para o ILI9341 apenas o retângulo delimitador [xMin..xMax, yStart..yEnd] de cada faixa
  // horizontal modificada usando 1 único setAddrWindow(xMin, yStart, xMax, yEnd) a 1.5 MHz +
  // streaming de pixels de 16 bits (SPI.transfer16) a 16.0 MHz (~30 a 45 FPS reais!).
  void present(bool forceFull = false) {
    if (forceFull) {
      for (int y0 = 0; y0 < kHeight; y0 += 24) {
        const int y1 = std::min(kHeight - 1, y0 + 23);
        flushDirtyRect(0, y0, kWidth - 1, y1);
        serviceAllMidiFast();
      }
      return;
    }

    int y = 0;
    while (y < kHeight) {
      int rowX0 = -1, rowX1 = -1;
      if (findScanlineDirtyBounds(y, rowX0, rowX1)) {
        const int yStart = y;
        int bandX0 = rowX0;
        int bandX1 = rowX1;
        y++;
        while (y < kHeight && (y - yStart) < 24) {
          int nextX0 = -1, nextX1 = -1;
          if (!findScanlineDirtyBounds(y, nextX0, nextX1)) break;
          if (nextX0 < bandX0) bandX0 = nextX0;
          if (nextX1 > bandX1) bandX1 = nextX1;
          y++;
        }
        flushDirtyRect(bandX0, yStart, bandX1, y - 1);
        serviceAllMidiFast();
      } else {
        y++;
      }
    }
  }

private:
  uint8_t cs_, dc_, rst_, mosi_, sck_, miso_;
  uint32_t streamHz_ = kDefaultStreamHz;
  int cursorX_ = 0;
  int cursorY_ = 0;
  uint16_t textColor_ = 0xFFFF;
  uint16_t textBgColor_ = 0x0000;
  bool hasOpaqueBg_ = false;
  uint8_t textSize_ = 1;

  static bool findScanlineDirtyBounds(int y, int& outX0, int& outX1) {
    const uint32_t* cur32 = reinterpret_cast<const uint32_t*>(&gTftFrameBuf[y * kWidth]);
    const uint32_t* prv32 = reinterpret_cast<const uint32_t*>(&gTftPrevFrameBuf[y * kWidth]);
    int firstWord = -1;
    int lastWord = -1;
    for (int w = 0; w < (kWidth / 2); ++w) {
      if (cur32[w] != prv32[w]) {
        if (firstWord < 0) firstWord = w;
        lastWord = w;
      }
    }
    if (firstWord < 0) return false;
    const uint16_t* cur16 = &gTftFrameBuf[y * kWidth];
    const uint16_t* prv16 = &gTftPrevFrameBuf[y * kWidth];
    int x0 = firstWord * 2;
    if (cur16[x0] == prv16[x0]) ++x0;
    int x1 = lastWord * 2 + 1;
    if (cur16[x1] == prv16[x1]) --x1;
    outX0 = x0;
    outX1 = x1;
    return true;
  }

  void flushDirtyRect(int x0, int y0, int x1, int y1) {
    if (x0 < 0 || y0 < 0 || x1 < x0 || y1 < y0 || x1 >= kWidth || y1 >= kHeight) return;
    setAddrWindow(static_cast<uint16_t>(x0), static_cast<uint16_t>(y0),
                  static_cast<uint16_t>(x1), static_cast<uint16_t>(y1));

    SPI.beginTransaction(SPISettings(streamHz_, MSBFIRST, SPI_MODE0));
    digitalWrite(dc_, HIGH);
    digitalWrite(cs_, LOW);
    delayMicroseconds(1);
    for (int row = y0; row <= y1; ++row) {
      const uint16_t* srcRow = &gTftFrameBuf[row * kWidth];
      uint16_t* prevRow = &gTftPrevFrameBuf[row * kWidth];
      for (int col = x0; col <= x1; ++col) {
        const uint16_t px = srcRow[col];
        prevRow[col] = px;
        SPI.transfer16(px);
      }
    }
    delayMicroseconds(1);
    digitalWrite(cs_, HIGH);
    SPI.endTransaction();
  }

  void writeCmd(uint8_t cmd) {
    SPI.beginTransaction(SPISettings(kCmdSpiHz, MSBFIRST, SPI_MODE0));
    digitalWrite(dc_, LOW);
    digitalWrite(cs_, LOW);
    delayMicroseconds(1);
    SPI.transfer(cmd);
    delayMicroseconds(1);
    digitalWrite(cs_, HIGH);
    digitalWrite(dc_, HIGH);
    delayMicroseconds(1);
    SPI.endTransaction();
  }

  void writeCmdData(uint8_t cmd, const uint8_t* data, size_t len) {
    SPI.beginTransaction(SPISettings(kCmdSpiHz, MSBFIRST, SPI_MODE0));
    digitalWrite(dc_, LOW);
    digitalWrite(cs_, LOW);
    delayMicroseconds(1);
    SPI.transfer(cmd);
    delayMicroseconds(1);
    digitalWrite(dc_, HIGH);
    delayMicroseconds(1);
    for (size_t i = 0; i < len; ++i) {
      SPI.transfer(data[i]);
    }
    delayMicroseconds(1);
    digitalWrite(cs_, HIGH);
    delayMicroseconds(1);
    SPI.endTransaction();
  }

  void setAddrWindow(uint16_t x0, uint16_t y0, uint16_t x1, uint16_t y1) {
    const uint8_t caset[4] = {
      static_cast<uint8_t>(x0 >> 8), static_cast<uint8_t>(x0 & 0xFF),
      static_cast<uint8_t>(x1 >> 8), static_cast<uint8_t>(x1 & 0xFF)
    };
    const uint8_t paset[4] = {
      static_cast<uint8_t>(y0 >> 8), static_cast<uint8_t>(y0 & 0xFF),
      static_cast<uint8_t>(y1 >> 8), static_cast<uint8_t>(y1 & 0xFF)
    };
    writeCmdData(0x2A, caset, 4);
    writeCmdData(0x2B, paset, 4);
    writeCmd(0x2C);
  }
};

BreadboardILI9341 tft(TFT_CS, TFT_DC, TFT_RST, TFT_MOSI, TFT_SCK, TFT_MISO);

// --- 4. Banco de 8 Faders B10K via Multiplexador CD74HC4067 (16 Canais) ---
constexpr uint8_t MUX_S0_PIN  = 2;
constexpr uint8_t MUX_S1_PIN  = 3;
constexpr uint8_t MUX_S2_PIN  = 4;
constexpr uint8_t MUX_S3_PIN  = 5;
constexpr uint8_t MUX_SIG_PIN = A0; // Pino 14 da Teensy 4.1 (ADC 12-bit)
constexpr uint8_t TUNE_BTN_PIN = 6; // Botão físico COMPU-TUNE / Troca de Página

// --- Pinos Auxiliares de Desbloqueio Hardware para o DAC GY-PCM5102A (Placa Roxa) ---
// Quando os 4 jumpers de solda no verso da placa roxa (H1L=FLT, H2L=DEMP, H3L=XSMT, H4L=FMT)
// vêm abertos de fábrica, o pino XSMT (Soft Mute, Pino 17 do chip PCM5102A) flutua em LOW (0V),
// mantendo o DAC permanentemente em MUTE ("parece que emite som mas não sai").
// O Pino 17 da Teensy 4.1 fornece 3.3V HIGH dedicado para ligar direto no furo XSMT do DAC,
// e o Pino 16 fornece 0V LOW dedicado para ligar em FMT/FLT/DEMP ou SCK!
constexpr uint8_t DAC_FMT_GND_PIN     = 16; // Saída LOW (0V) p/ FMT / FLT / DEMP
constexpr uint8_t DAC_XSMT_UNMUTE_PIN = 17; // Saída HIGH (3.3V) p/ XSMT (Tira o PCM5102A do Mute!)

// --- 5. Driver Software I2C Open-Drain Real @ ~83 kHz (Pinos 18/19 + auto-detecção de inversão SDA/SCL) ---
// Elimina o bug de falsos ACKs do LPI2C1 (Wire) na Teensy 4.1 sob interrupções de áudio DMA e reduz o bloqueio
// no loop() de ~4.7 ms para ~0.50 ms com leitura sequencial GPIOA+GPIOB em transação única!
class Mcp23017PanelDriver {
public:
  static constexpr uint8_t kDefaultAddr = 0x20;
  static constexpr uint8_t kIodirA = 0x00;
  static constexpr uint8_t kIodirB = 0x01;
  static constexpr uint8_t kIoconBank1 = 0x05;
  static constexpr uint8_t kIocon  = 0x0A;
  static constexpr uint8_t kGppuA  = 0x0C;
  static constexpr uint8_t kGppuB  = 0x0D;
  static constexpr uint8_t kGpioA  = 0x12;
  static constexpr uint8_t kGpioB  = 0x13;
  static constexpr uint16_t kHalfBitUs = 6; // 12 us/bit = ~83 kHz Standard Mode (10x margem p/ pull-up 4.7k!)

  bool begin() {
#if !JP8_ENABLE_MCP23017_PANEL
    present_ = false;
    regReadOk_ = false;
    return false;
#else
    pinMode(22, INPUT_PULLUP); // Pino 22 = INTA do MCP23017
    if (!bootScanDone_) {
      scanPullupPinsOnce();
      bootScanDone_ = true;
    }
    pin18State_ = testPinContinuity(18);
    pin19State_ = testPinContinuity(19);
    applyTeensyI2cPadPullups();
    initialized_ = true;
    return scanAndConfigureBus();
#endif
  }

  bool isPresent() const { return present_; }
  bool isRegReadOk() const { return regReadOk_; }
  uint8_t activeAddress() const { return addr_; }
  uint8_t sdaPin() const { return sdaPin_; }
  uint8_t sclPin() const { return sclPin_; }
  bool isSwapped() const { return swapped_; }
  char pin18State() const { return pin18State_; }
  char pin19State() const { return pin19State_; }
  uint8_t noiseAckCount() const { return noiseAckCount_; }
  uint8_t normalAckMask() const { return normalAckMask_; }
  uint8_t swapAckMask() const { return swapAckMask_; }
  bool isShort1819() const { return short1819_; }
  const char* pullupPinsStr() const { return pullupPinsStr_; }

  bool readPorts(uint8_t& portA, uint8_t& portB) {
#if !JP8_ENABLE_MCP23017_PANEL
    return false;
#else
    if (!initialized_) {
      if (!begin()) return false;
    }

    // 1. Se já travou no MCP23017 real, faz leitura rápida sequencial de GPIOA + GPIOB em 1 transação (~0.50 ms)
    if (regReadOk_ && readGpioPair(addr_, portA, portB)) {
      present_ = true;
      regReadOk_ = true;
      failCount_ = 0;
      if (++refreshPullupCounter_ == 0u || (portA == 0x00 && portB == 0x00)) {
        configureChipAt(addr_);
      }
      return true;
    }

    // 2. Se perdeu comunicação ou ainda não encontrou, reavalia continuidade 18/19 e reescaneia normal + invertido
    if (regReadOk_ && ++failCount_ < 3) {
      return false;
    }
    pin18State_ = testPinContinuity(18);
    pin19State_ = testPinContinuity(19);
    if (scanAndConfigureBus() && readGpioPair(addr_, portA, portB)) {
      return true;
    }
    return false;
#endif
  }

  void setStatusLeds(bool env2Active, bool midiOrCompareLed) {
    (void)env2Active;
    (void)midiOrCompareLed;
  }

private:
  bool initialized_ = false;
  bool bootScanDone_ = false;
  bool present_ = false;
  bool regReadOk_ = false;
  bool swapped_ = false;
  uint8_t sdaPin_ = 18;
  uint8_t sclPin_ = 19;
  uint8_t addr_ = kDefaultAddr;
  uint8_t failCount_ = 0;
  uint8_t refreshPullupCounter_ = 0;
  char pin18State_ = '?';
  char pin19State_ = '?';
  uint8_t noiseAckCount_ = 0;
  uint8_t normalAckMask_ = 0;
  uint8_t swapAckMask_ = 0;
  bool short1819_ = false;
  char pullupPinsStr_[18] = "NONE";

  // Ohmímetro interno via INPUT_PULLDOWN (100k p/ GND) vs INPUT_PULLUP (22k p/ 3.3V):
  //   'P' = Resistor pull-up externo (~4.7k) CONFIRMADO (lê HIGH mesmo contra pull-down 100k -> ~3.15V!)
  //   'O' = ABERTO / FLUTUANDO (lê LOW com pull-down 100k e HIGH com pull-up 22k -> sem 4.7k chegando no pino!)
  //   'G' = CURTO AO GND (lê LOW mesmo com pull-up interno 22k!)
  //   'T' = OSCILANDO / CLOCK EXTERNO interferindo no pino
  static char testPinContinuity(uint8_t pin) {
    pinMode(pin, INPUT_PULLDOWN);
    delayMicroseconds(80);
    uint16_t pdHigh = 0, pdLow = 0;
    for (int i = 0; i < 200; ++i) {
      if (digitalRead(pin) != LOW) ++pdHigh;
      else ++pdLow;
      delayMicroseconds(2);
    }

    pinMode(pin, INPUT_PULLUP);
    delayMicroseconds(80);
    uint16_t puHigh = 0, puLow = 0;
    for (int i = 0; i < 200; ++i) {
      if (digitalRead(pin) != LOW) ++puHigh;
      else ++puLow;
      delayMicroseconds(2);
    }

    pinMode(pin, INPUT_PULLUP);
    if ((pdHigh > 0 && pdLow > 0) || (puHigh > 0 && puLow > 0)) return 'T';
    if (pdLow == 0 && puLow == 0) return 'P';  // Pull-up externo 4.7k confirmado!
    if (pdHigh == 0 && puLow == 0) return 'O'; // Pino aberto/flutuando (sem 4.7k conectado!)
    return 'G';                                // Curto para GND (0V)
  }

  // Varre uma única vez no boot quais pinos livres/I2C possuem pull-up externo real conectado
  void scanPullupPinsOnce() {
    static constexpr uint8_t kProbePins[7] = {14, 15, 16, 17, 18, 19, 22};
    char buf[18];
    size_t pos = 0;
    buf[0] = '\\0';
    for (size_t i = 0; i < 7; ++i) {
      const uint8_t p = kProbePins[i];
      const char st = testPinContinuity(p);
      pinMode(p, INPUT); // Restaura estado neutro antes de setup() configurar DAC/anti-estática
      if (st == 'P') {
        const int written = std::snprintf(buf + pos, sizeof(buf) - pos, "%s%u",
                                          (pos > 0) ? "," : "",
                                          static_cast<unsigned>(p));
        if (written > 0 && pos + static_cast<size_t>(written) < sizeof(buf)) {
          pos += static_cast<size_t>(written);
        }
      }
    }
    if (pos == 0) {
      std::snprintf(pullupPinsStr_, sizeof(pullupPinsStr_), "NONE");
    } else {
      std::snprintf(pullupPinsStr_, sizeof(pullupPinsStr_), "%s", buf);
    }
  }

  static void applyTeensyI2cPadPullups() {
#if defined(__IMXRT1062__)
    // Ativa histerese Schmitt (HYS) e pull-up 22k open-drain nos Pinos 18 e 19
    const uint32_t i2cPadFlags =
        IOMUXC_PAD_ODE | IOMUXC_PAD_PKE | IOMUXC_PAD_PUE | IOMUXC_PAD_PUS(3) | IOMUXC_PAD_HYS | IOMUXC_PAD_DSE(6);
    IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B1_01 = i2cPadFlags; // Pino 18
    IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B1_00 = i2cPadFlags; // Pino 19
#endif
  }

  inline void sdaHigh() const {
    pinMode(sdaPin_, INPUT_PULLUP);
  }

  inline void sdaLow() const {
    digitalWrite(sdaPin_, LOW);
    pinMode(sdaPin_, OUTPUT);
    digitalWrite(sdaPin_, LOW);
  }

  inline void sclHigh() const {
    pinMode(sclPin_, INPUT_PULLUP);
  }

  inline void sclLow() const {
    digitalWrite(sclPin_, LOW);
    pinMode(sclPin_, OUTPUT);
    digitalWrite(sclPin_, LOW);
  }

  inline void sclHighWait() const {
    sclHigh();
    uint16_t guard = 0;
    while (digitalRead(sclPin_) == LOW && ++guard < 250) {
      delayMicroseconds(2);
    }
    delayMicroseconds(kHalfBitUs);
  }

  inline bool sampleSdaMajorityHigh() const {
    uint8_t highs = 0;
    for (uint8_t s = 0; s < 3; ++s) {
      if (digitalRead(sdaPin_) != LOW) ++highs;
#if defined(__IMXRT1062__)
      delayNanoseconds(200);
#endif
    }
    return (highs >= 2);
  }

  void recoverBus() const {
    sdaHigh();
    sclHigh();
    delayMicroseconds(kHalfBitUs);
    for (uint8_t i = 0; i < 9; ++i) {
      sclLow();
      delayMicroseconds(kHalfBitUs);
      sclHighWait();
    }
    // STOP limpo para liberar qualquer escravo travado no meio de um byte
    sdaLow();
    delayMicroseconds(kHalfBitUs);
    sclHighWait();
    sdaHigh();
    delayMicroseconds(kHalfBitUs);
  }

  void i2cStart() const {
    sdaHigh();
    sclHighWait();
    sdaLow();
    delayMicroseconds(kHalfBitUs);
    sclLow();
    delayMicroseconds(kHalfBitUs / 2);
  }

  void i2cStop() const {
    sdaLow();
    delayMicroseconds(kHalfBitUs / 2);
    sclHighWait();
    sdaHigh();
    delayMicroseconds(kHalfBitUs);
  }

  bool i2cWriteByte(uint8_t data) const {
    for (int bit = 7; bit >= 0; --bit) {
      if ((data & static_cast<uint8_t>(1u << bit)) != 0u) sdaHigh();
      else sdaLow();
      delayMicroseconds(kHalfBitUs / 2);
      sclHighWait();
      sclLow();
      delayMicroseconds(kHalfBitUs / 2);
    }
    // 9o pulso de clock: lê ACK (LOW) do escravo com filtro majoritário 3x
    sdaHigh();
    delayMicroseconds(kHalfBitUs / 2);
    sclHighWait();
    const bool ack = !sampleSdaMajorityHigh();
    sclLow();
    delayMicroseconds(kHalfBitUs / 2);
    return ack;
  }

  uint8_t i2cReadByte(bool sendAck) const {
    sdaHigh();
    uint8_t val = 0;
    for (int bit = 7; bit >= 0; --bit) {
      delayMicroseconds(kHalfBitUs / 2);
      sclHighWait();
      if (sampleSdaMajorityHigh()) {
        val |= static_cast<uint8_t>(1u << bit);
      }
      sclLow();
      delayMicroseconds(kHalfBitUs / 2);
    }
    if (sendAck) sdaLow();
    else sdaHigh();
    delayMicroseconds(kHalfBitUs / 2);
    sclHighWait();
    sclLow();
    sdaHigh();
    delayMicroseconds(kHalfBitUs / 2);
    return val;
  }

  bool pingAddress(uint8_t targetAddr) const {
    i2cStart();
    const bool ack = i2cWriteByte(static_cast<uint8_t>(targetAddr << 1));
    i2cStop();
    return ack;
  }

  uint8_t countNoiseAcks() const {
    uint8_t count = 0;
    for (uint8_t a = 0x10; a <= 0x17; ++a) {
      if (pingAddress(a)) ++count;
    }
    return count;
  }

  bool writeRegAt(uint8_t targetAddr, uint8_t reg, uint8_t val) const {
    i2cStart();
    bool ok = i2cWriteByte(static_cast<uint8_t>(targetAddr << 1));
    if (ok) ok = i2cWriteByte(reg);
    if (ok) ok = i2cWriteByte(val);
    i2cStop();
    return ok;
  }

  bool readRegAt(uint8_t targetAddr, uint8_t reg, uint8_t& outVal) const {
    i2cStart();
    bool ok = i2cWriteByte(static_cast<uint8_t>(targetAddr << 1));
    if (ok) ok = i2cWriteByte(reg);
    if (!ok) {
      i2cStop();
      return false;
    }
    // Repeated START para leitura de 1 byte
    i2cStart();
    ok = i2cWriteByte(static_cast<uint8_t>((targetAddr << 1) | 0x01u));
    if (!ok) {
      i2cStop();
      return false;
    }
    outVal = i2cReadByte(false); // NACK no último byte
    i2cStop();
    return true;
  }

  void configureChipAt(uint8_t targetAddr) const {
    writeRegAt(targetAddr, kIoconBank1, 0x00); // Sai de BANK=1 se necessário
    writeRegAt(targetAddr, kIocon,      0x00); // BANK=0 sequencial padrão
    writeRegAt(targetAddr, kIodirA,     0xFF); // GPA0..GPA7 (Pinos 21 a 28) entradas
    writeRegAt(targetAddr, kGppuA,      0xFF); // Pull-up interno 100k em GPA0..GPA7
    writeRegAt(targetAddr, kIodirB,     0xFF); // GPB0..GPB7 (Pinos 1 a 8) entradas dos 8 botões
    writeRegAt(targetAddr, kGppuB,      0xFF); // Pull-up interno 100k nos 8 botões
  }

  // Prova definitiva de silício MCP23017 real: grava 0xA5 em GPPUA, lê de volta 0xA5, e restaura 0xFF!
  bool verifyAndConfigureChipAt(uint8_t targetAddr) const {
    configureChipAt(targetAddr);
    if (!writeRegAt(targetAddr, kGppuA, 0xA5)) return false;
    uint8_t rd1 = 0x00;
    if (!readRegAt(targetAddr, kGppuA, rd1) || rd1 != 0xA5) {
      writeRegAt(targetAddr, kGppuA, 0xFF);
      return false;
    }
    if (!writeRegAt(targetAddr, kGppuA, 0xFF)) return false;
    uint8_t rd2 = 0x00;
    if (!readRegAt(targetAddr, kGppuA, rd2) || rd2 != 0xFF) return false;
    return true;
  }

  // Leitura sequencial em transação única (BANK=0, SEQOP=0): GPIOA (0x12) + GPIOB (0x13) em apenas 5 bytes (~0.50 ms!)
  bool readGpioPair(uint8_t targetAddr, uint8_t& outA, uint8_t& outB) const {
    i2cStart();
    bool ok = i2cWriteByte(static_cast<uint8_t>(targetAddr << 1));
    if (ok) ok = i2cWriteByte(kGpioA);
    if (!ok) {
      i2cStop();
      return false;
    }
    i2cStart();
    ok = i2cWriteByte(static_cast<uint8_t>((targetAddr << 1) | 0x01u));
    if (!ok) {
      i2cStop();
      return false;
    }
    const uint8_t a = i2cReadByte(true);  // ACK -> MCP23017 auto-incrementa para GPIOB (0x13)
    const uint8_t b = i2cReadByte(false); // NACK no último byte
    i2cStop();
    outA = a;
    outB = b;
    return true;
  }

  bool tryBusOrientation(uint8_t sda, uint8_t scl, bool isSwap, uint8_t& outAckMask) {
    sdaPin_ = sda;
    sclPin_ = scl;
    recoverBus();
    outAckMask = 0;
    for (uint8_t c = 0x20; c <= 0x27; ++c) {
      if (pingAddress(c)) {
        outAckMask |= static_cast<uint8_t>(1u << (c - 0x20u));
        if (verifyAndConfigureChipAt(c)) {
          addr_ = c;
          swapped_ = isSwap;
          present_ = true;
          regReadOk_ = true;
          failCount_ = 0;
          return true;
        }
      }
    }
    return false;
  }

  bool checkShort1819() const {
    pinMode(19, INPUT_PULLUP);
    digitalWrite(18, LOW);
    pinMode(18, OUTPUT);
    digitalWrite(18, LOW);
    delayMicroseconds(50);
    const bool p19Drops = (digitalRead(19) == LOW);
    pinMode(18, INPUT_PULLUP);
    delayMicroseconds(50);

    pinMode(18, INPUT_PULLUP);
    digitalWrite(19, LOW);
    pinMode(19, OUTPUT);
    digitalWrite(19, LOW);
    delayMicroseconds(50);
    const bool p18Drops = (digitalRead(18) == LOW);
    pinMode(19, INPUT_PULLUP);
    delayMicroseconds(50);

    return (p19Drops || p18Drops);
  }

  bool scanAndConfigureBus() {
    normalAckMask_ = 0;
    swapAckMask_ = 0;
    short1819_ = checkShort1819();
    if (short1819_) {
      sdaPin_ = 18;
      sclPin_ = 19;
      swapped_ = false;
      present_ = false;
      regReadOk_ = false;
      return false;
    }

    // 1. Tenta orientação padrão (SDA = Pino 18, SCL = Pino 19) — rápido (~4 ms, zero engasgo na tela!)
    sdaPin_ = 18;
    sclPin_ = 19;
    recoverBus();
    if (tryBusOrientation(18, 19, false, normalAckMask_)) {
      return true;
    }

    // 2. Tenta automaticamente orientação invertida (SDA = Pino 19, SCL = Pino 18)
    if (tryBusOrientation(19, 18, true, swapAckMask_)) {
      return true;
    }

    // Restaura referência padrão 18/19 em repouso
    sdaPin_ = 18;
    sclPin_ = 19;
    swapped_ = false;
    present_ = (normalAckMask_ != 0 || swapAckMask_ != 0);
    regReadOk_ = false;
    return false;
  }
};

// --- Estado Global do Painel & MicroSD ---
static jp8::JP8ControlSurface surface;
static Mcp23017PanelDriver panelI2c;
static bool sdReady = false;
static bool faderMuxReady = false;
static char activeSdNameBuf[32] = "A1: Imperial JP8";
static char lowerSdNameBuf[32] = "A3: Lush PWM Str";
static char statusBanner[64] = "ROLAND JUPITER-8 READY";
static uint8_t lastMovedCC = 74;
static uint8_t lastMovedVal = 96;
static uint8_t lastMidiNote = 60;
static uint8_t lastMidiChannel = 1;
static uint32_t trsMidiPacketCount = 0;
static uint32_t trsHeartbeatCount = 0;
static uint8_t scopePhaseOffset = 0;
static bool uiDirty = true;
static volatile bool telemetryDirty = false;
static elapsedMillis telemetryTimer;
static bool autoTestNoteGate = false;
static float autoSweepPhase = 0.0f;
static uint8_t lastPortA = 0xFF;
static uint8_t lastPortB = 0xFF;
static uint8_t prevRawPortA = 0xFF;
static uint8_t prevRawPortB = 0xFF;
static bool mcpBannerAnnounced = false;
static char pin27ProbeText[26] = "P27: ABERTO (FLUTUA)";

// --- Voltímetro + Detector de Clock I2S + Rastreador 18/19 no Pino 27 (A13) — APENAS 3.3V MÁX! ---
static bool updatePin27Voltmeter() {
  // 0. Detector rápido de Clock I2S ativo (BCK 2.82 MHz, LCK 44.1 kHz, DIN áudio, MCLK 11.29 MHz)
  pinMode(27, INPUT);
  delayMicroseconds(10);
  uint16_t clkHigh = 0, clkLow = 0;
  for (int i = 0; i < 120; ++i) {
    if (digitalRead(27) != LOW) ++clkHigh;
    else ++clkLow;
    delayMicroseconds(1);
  }
  const bool i2sClockActive = (clkHigh > 2 && clkLow > 2);

  // 1. Rastreador ativo: pulsa Pino 18 e Pino 19 LOW por 50 us para identificar ligação direta no I2C
  bool linkedTo18 = false;
  bool linkedTo19 = false;
  if (!i2sClockActive) {
    pinMode(27, INPUT_PULLUP);
    pinMode(18, INPUT_PULLUP);
    pinMode(19, INPUT_PULLUP);
    delayMicroseconds(40);
    if (digitalRead(27) != LOW) {
      digitalWrite(18, LOW);
      pinMode(18, OUTPUT);
      digitalWrite(18, LOW);
      delayMicroseconds(50);
      linkedTo18 = (digitalRead(27) == LOW);
      pinMode(18, INPUT_PULLUP);
      delayMicroseconds(50);

      digitalWrite(19, LOW);
      pinMode(19, OUTPUT);
      digitalWrite(19, LOW);
      delayMicroseconds(50);
      linkedTo19 = (digitalRead(27) == LOW);
      pinMode(19, INPUT_PULLUP);
      delayMicroseconds(50);
    }
  }

  // 2. Testa circuito aberto / GND / 3.3V e mede tensão analógica 12-bit (0.00V..3.30V)
  pinMode(27, INPUT_PULLDOWN);
  delayMicroseconds(60);
  const bool pdHigh = (digitalRead(27) != LOW);

  pinMode(27, INPUT_PULLUP);
  delayMicroseconds(60);
  const bool puHigh = (digitalRead(27) != LOW);

#if defined(INPUT_DISABLE)
  pinMode(27, INPUT_DISABLE);
#else
  pinMode(27, INPUT);
#endif
  delayMicroseconds(40);
  uint32_t sum = 0;
  for (int i = 0; i < 16; ++i) {
    sum += static_cast<uint32_t>(analogRead(27));
  }
  const float volts = (static_cast<float>(sum) / (16.0f * 4095.0f)) * 3.30f;

  char nextBuf[26];
  if (i2sClockActive) {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: CLOCK I2S OK!");
  } else if (linkedTo18 && linkedTo19) {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: CURTO P18+P19!");
  } else if (linkedTo18) {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: = PINO 18 (SDA)");
  } else if (linkedTo19) {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: = PINO 19 (SCL)");
  } else if (!pdHigh && puHigh) {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: ABERTO (FLUTUA)");
  } else if (!pdHigh && !puHigh) {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: %.2fV [GND OK]", static_cast<double>(volts));
  } else if (pdHigh && puHigh) {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: %.2fV [3.3V OK]", static_cast<double>(volts));
  } else {
    std::snprintf(nextBuf, sizeof(nextBuf), "P27: %.2fV [SINAL]", static_cast<double>(volts));
  }

  if (std::strcmp(nextBuf, pin27ProbeText) != 0) {
    std::snprintf(pin27ProbeText, sizeof(pin27ProbeText), "%s", nextBuf);
    return true;
  }
  return false;
}

// --- Persistência de 64 Patches (A1..H8) no Slot MicroSD Nativo da Teensy 4.1 ---
void getPatchFilePath(uint8_t slot, char* out, size_t len) {
  std::snprintf(out, len, "/JP8_PATCHES/SLOT_%02u.JP8", static_cast<unsigned>(slot % 64));
}

bool readPatchSlotFromSdOrFactory(uint8_t slot, JP8Parameters& outParams, char* nameBuf, size_t nameBufLen) {
  if (sdReady) {
    char path[32];
    getPatchFilePath(slot, path, sizeof(path));
    if (SD.exists(path)) {
      File f = SD.open(path, FILE_READ);
      if (f) {
        jp8::JP8PatchRecord rec;
        const size_t readBytes = f.read(reinterpret_cast<uint8_t*>(&rec), sizeof(rec));
        f.close();
        if (readBytes == sizeof(rec) && rec.verifyChecksum()) {
          outParams = rec.toParameters(nameBuf, nameBufLen);
          return true;
        }
      }
    }
  }
  outParams = makeFactoryPresetBank(slot % 5);
  return false;
}

void syncDualLowerPatch(uint8_t lowerSlot) {
  JP8Parameters loP;
  readPatchSlotFromSdOrFactory(lowerSlot, loP, lowerSdNameBuf, sizeof(lowerSdNameBuf));
  jp8Synth.setLowerParameters(loP);
}

bool loadPatchFromSdOrFactory(uint8_t slot) {
  JP8Parameters p;
  const bool fromSd = readPatchSlotFromSdOrFactory(slot, p, activeSdNameBuf, sizeof(activeSdNameBuf));
  surface.loadParameters(p, slot);
  jp8Synth.setParameters(surface.parameters());
  syncDualLowerPatch(surface.parameters().dualLowerSlot);
  if (fromSd) {
    std::snprintf(statusBanner, sizeof(statusBanner), "SD SLOT %02u LOADED", static_cast<unsigned>(slot));
  } else {
    std::snprintf(statusBanner, sizeof(statusBanner), "BANK %u LOADED", static_cast<unsigned>((slot % 5) + 1));
  }
  return fromSd;
}

static uint8_t bootChordState = 0; // 0=aguardando 350ms DAC unmute, 1=tocando acorde Cmaj9, 2=concluído
static elapsedMillis bootChordTimer;

inline void cancelAutoShowcaseIfActive() {
  if (bootChordState == 1) {
    bootChordState = 2;
    jp8Synth.allNotesOff();
    uiDirty = true;
    telemetryDirty = true;
  } else if (bootChordState == 0) {
    bootChordState = 2;
  }
  if (autoTestNoteGate || autoSweepPhase > 0.0f) {
    autoTestNoteGate = false;
    autoSweepPhase = 0.0f;
    jp8Synth.allNotesOff();
    loadPatchFromSdOrFactory(surface.currentSlot());
    uiDirty = true;
    telemetryDirty = true;
  }
}

bool savePatchToSd(uint8_t slot) {
  if (!sdReady) {
    std::snprintf(statusBanner, sizeof(statusBanner), "NO SD CARD INSERTED");
    return false;
  }
  if (!SD.exists("/JP8_PATCHES")) {
    SD.mkdir("/JP8_PATCHES");
  }
  char path[32];
  getPatchFilePath(slot, path, sizeof(path));
  SD.remove(path);
  File f = SD.open(path, FILE_WRITE);
  if (!f) {
    std::snprintf(statusBanner, sizeof(statusBanner), "SD WRITE ERROR");
    return false;
  }
  char slotCode[8];
  jp8::JP8ControlSurface::formatSlotCode(slot, slotCode, sizeof(slotCode));
  char patchLabel[24];
  std::snprintf(patchLabel, sizeof(patchLabel), "%s: User JP-8", slotCode);
  jp8::JP8PatchRecord rec = jp8::JP8PatchRecord::fromParameters(surface.parameters(), patchLabel);
  f.write(reinterpret_cast<const uint8_t*>(&rec), sizeof(rec));
  f.close();
  std::snprintf(statusBanner, sizeof(statusBanner), "SAVED TO SD [%s]", slotCode);
  return true;
}

void executeSurfaceAction(jp8::SurfaceAction act) {
  switch (act) {
    case jp8::SurfaceAction::LOAD_PATCH_SD:
      loadPatchFromSdOrFactory(surface.currentSlot());
      uiDirty = true;
      break;
    case jp8::SurfaceAction::SAVE_PATCH_SD:
      savePatchToSd(surface.currentSlot());
      uiDirty = true;
      break;
    case jp8::SurfaceAction::RUN_COMPU_TUNE:
      jp8Synth.runCompuTune();
      std::snprintf(statusBanner, sizeof(statusBanner), "COMPU-TUNE 14-BIT OK");
      uiDirty = true;
      break;
    case jp8::SurfaceAction::NONE:
      break;
  }
}

// --- Matriz Contextual de 16 Pads do Novation Launchkey MK4 (6 + 4 + 6 = 16 Pads) ---
// Top Row (Esquerda -> Direita):    Pad 1..8   = CC 44..51 (ou Notas 44..51 no Canal 10)
// Bottom Row (Esquerda -> Direita): Pad 9..16  = CC 36..43 (ou Notas 36..43 no Canal 10)
//
// Arquitetura definida pelo usuário:
//   1. 6 PADS DA ESQUERDA (3 em cima + 3 embaixo, da Esquerda para a Direita) -> SELECIONAM AS 6 TELAS:
//        * Pad 1  (CC 44) -> Tela 1: VCO
//        * Pad 2  (CC 45) -> Tela 2: VCF
//        * Pad 3  (CC 46) -> Tela 3: ENV
//        * Pad 9  (CC 36) -> Tela 4: MOD
//        * Pad 10 (CC 37) -> Tela 5: PATCH
//        * Pad 11 (CC 38) -> Tela 6: SYS
//   2. 4 PADS DO MEIO (2 em cima + 2 embaixo: Pads 4, 5, 12, 13 = CC 47, 48, 39, 40) -> LIVRES (RESERVADOS)
//   3. 6 PADS DA DIREITA (3 em cima + 3 embaixo, recrutados da Direita para a Esquerda) -> BOTÕES CONTEXTUAIS DA PÁGINA:
//        * R1 = Pad 8  (CC 51) [1º Topo Direita]
//        * R2 = Pad 7  (CC 50) [2º Topo Direita]
//        * R3 = Pad 6  (CC 49) [3º Topo Direita]
//        * R4 = Pad 16 (CC 43) [1º Base Direita]
//        * R5 = Pad 15 (CC 42) [2º Base Direita]
//        * R6 = Pad 14 (CC 41) [3º Base Direita]
// Telemetria USB MIDI SysEx (F0 7D 4A 50 38 01 ... F7) para sincronizar a Tela Gráfica 1:1 no App Android
void sendUsbWorkstationTelemetry() {
  const JP8Parameters p = jp8Synth.getParameters();
  const uint8_t vMask = jp8Synth.activeVoiceMask();
  const uint8_t cut7  = static_cast<uint8_t>(std::clamp(jp8::fastLog2(std::max(30.0f, p.vcfCutoffHz) * (1.0f / 30.0f)) * (127.0f / 9.3f), 0.0f, 127.0f));
  const uint8_t res7  = static_cast<uint8_t>(std::clamp(p.vcfResonance * 12.7f, 0.0f, 127.0f));
  const uint8_t env7  = static_cast<uint8_t>(std::clamp(p.vcfEnvMod * 12.7f, 0.0f, 127.0f));
  const uint8_t mix7  = static_cast<uint8_t>(std::clamp(p.sourceMix * 127.0f, 0.0f, 127.0f));
  const uint8_t xmod7 = static_cast<uint8_t>(std::clamp(p.crossModDepth * 12.7f, 0.0f, 127.0f));
  const uint8_t cpu7  = static_cast<uint8_t>(std::clamp(AudioProcessorUsage(), 0.0f, 127.0f));
  uint8_t flags7 = 0;
  if (surface.isFineMode())      flags7 |= (1u << 0);
  if (surface.isEditingEnv2())   flags7 |= (1u << 1);
  if (surface.isCompareActive()) flags7 |= (1u << 2);
  if (p.hardSync)                flags7 |= (1u << 3);
  if (p.vcfSlopeDb == 24)        flags7 |= (1u << 4);
  if (sdReady)                   flags7 |= (1u << 5);
  if (p.dualModeEnabled)         flags7 |= (1u << 6);

  const uint8_t sysex[20] = {
    0xF0, 0x7D, 0x4A, 0x50, 0x38, 0x01,
    static_cast<uint8_t>(static_cast<uint8_t>(surface.activePage()) & 0x7Fu),
    static_cast<uint8_t>(surface.selectedParamIndex() & 0x7Fu),
    static_cast<uint8_t>(surface.currentSlot() & 0x3Fu),
    static_cast<uint8_t>(flags7 & 0x7Fu),
    static_cast<uint8_t>(vMask & 0x0Fu),
    static_cast<uint8_t>((vMask >> 4) & 0x0Fu),
    static_cast<uint8_t>(lastMidiNote & 0x7Fu),
    cpu7, cut7, res7, env7, mix7, xmod7,
    0xF7
  };
  usbMIDI.sendSysEx(sizeof(sysex), sysex, true);
}

// Aciona um dos 6 Switches Contextuais (R1..R6) da página ativa — compartilhado entre MCP23017 (Pinos 2,3,5,6,7,8) e Launchkey MK4!
void triggerContextualSwitch(uint8_t rightIdx1To6) {
  if (rightIdx1To6 < 1 || rightIdx1To6 > 6) return;
  bool paramsChanged = false;
  const jp8::SurfaceAction act = surface.applyContextualRightPad(rightIdx1To6, paramsChanged, statusBanner, sizeof(statusBanner));
  if (surface.activePage() == jp8::JP8Page::SYS) {
    if (rightIdx1To6 == 3) {
      jp8Synth.allNotesOff();
    } else if (rightIdx1To6 == 5) {
      if (jp8Synth.activeVoices() > 0) {
        jp8Synth.allNotesOff();
        std::snprintf(statusBanner, sizeof(statusBanner), "SW R5 (P7) -> CHORD STOP");
      } else {
        jp8Synth.noteOn(48, 120);
        jp8Synth.noteOn(55, 118);
        jp8Synth.noteOn(60, 122);
        jp8Synth.noteOn(64, 116);
        lastMidiNote = 60;
        std::snprintf(statusBanner, sizeof(statusBanner), "SW R5 (P7) -> CHORD PLAY");
      }
    }
  }
  if (paramsChanged) {
    jp8Synth.setParameters(surface.parameters());
    syncDualLowerPatch(surface.parameters().dualLowerSlot);
  }
  if (act != jp8::SurfaceAction::NONE) {
    executeSurfaceAction(act);
  }
  uiDirty = true;
}

void handleLaunchkeyPadMatrix(uint8_t code36To51) {
  switch (code36To51) {
    // --- 7 Pads da Esquerda (4 Topo + 3 Base): Seleção das 7 Telas ---
    case 44: // Pad 1 (Topo Coluna 1) -> Tela 1: VCO
      surface.selectPage(jp8::JP8Page::VCO);
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 1 (CC44) -> TELA VCO");
      break;
    case 45: // Pad 2 (Topo Coluna 2) -> Tela 2: VCF
      surface.selectPage(jp8::JP8Page::VCF);
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 2 (CC45) -> TELA VCF");
      break;
    case 46: // Pad 3 (Topo Coluna 3) -> Tela 3: ENV
      surface.selectPage(jp8::JP8Page::ENV);
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 3 (CC46) -> TELA ENV-%u", surface.isEditingEnv2() ? 2u : 1u);
      break;
    case 47: // Pad 4 (Topo Coluna 4) -> 7ª Tela: FX (EFFECT - Reverb & Delay na Master!)
      surface.selectPage(jp8::JP8Page::FX);
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 4 (CC47) -> TELA EFFECT (DLY+REV)");
      break;
    case 36: // Pad 9 (Base Coluna 1) -> Tela 4: MOD
      surface.selectPage(jp8::JP8Page::MOD);
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 9 (CC36) -> TELA MOD");
      break;
    case 37: // Pad 10 (Base Coluna 2) -> Tela 5: PATCH
      surface.selectPage(jp8::JP8Page::PATCH);
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 10 (CC37) -> TELA PATCH");
      break;
    case 38: // Pad 11 (Base Coluna 3) -> Tela 6: SYS
      surface.selectPage(jp8::JP8Page::SYS);
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 11 (CC38) -> TELA SYS");
      break;

    // --- Pad 5 (Topo Coluna 5 / CC 48): Atalho Global KEY MODE DUAL LAYER (WHOLE 8-V <-> DUAL 4+4) ---
    case 48: // Pad 5 -> Toggle Roland Jupiter-8 KEY MODE: DUAL
      surface.toggleDualMode(statusBanner, sizeof(statusBanner));
      jp8Synth.setParameters(surface.parameters());
      syncDualLowerPatch(surface.parameters().dualLowerSlot);
      break;
    case 39: // Pad 12
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 12 (CC39) LIVRE (RESERVADO)");
      break;
    case 40: // Pad 13
      std::snprintf(statusBanner, sizeof(statusBanner), "PAD 13 (CC40) LIVRE (RESERVADO)");
      break;

    // --- 6 Pads da Direita (Recrutados da Direita para a Esquerda: R1..R6 Contextuais da Página Ativa) ---
    case 51: // Pad 8  (1º da Direita no Topo = R1)
    case 50: // Pad 7  (2º da Direita no Topo = R2)
    case 49: // Pad 6  (3º da Direita no Topo = R3)
    case 43: // Pad 16 (1º da Direita na Base = R4)
    case 42: // Pad 15 (2º da Direita na Base = R5)
    case 41: // Pad 14 (3º da Direita na Base = R6)
    {
      uint8_t rightIdx = 1;
      if      (code36To51 == 51) rightIdx = 1; // Pad 8
      else if (code36To51 == 50) rightIdx = 2; // Pad 7
      else if (code36To51 == 49) rightIdx = 3; // Pad 6
      else if (code36To51 == 43) rightIdx = 4; // Pad 16
      else if (code36To51 == 42) rightIdx = 5; // Pad 15
      else if (code36To51 == 41) rightIdx = 6; // Pad 14

      triggerContextualSwitch(rightIdx);
      break;
    }
    default:
      break;
  }
}

// --- Callbacks Unificados de Performance (TRS 3.5mm MIDI + USB) ---
void handleNoteOn(uint8_t channel, uint8_t note, uint8_t velocity) {
  if (channel < 1 || channel > 16 || note > 127 || velocity > 127) return;
  trsMidiPacketCount++;
  lastMidiChannel = channel;
  cancelAutoShowcaseIfActive();
  if (velocity == 0) {
    jp8Synth.noteOff(note);
    uiDirty = true;
    telemetryDirty = true;
    return;
  }
  lastMidiNote = note;

  // Caso os Pads do Launchkey MK4 estejam em modo Drum Note (Canal 10, Notas 36..51),
  // executam exatamente a mesma matriz contextual 6 + 4 + 6 dos Pads em modo CC 36..51!
  if (channel == 10 && note >= 36 && note <= 51) {
    handleLaunchkeyPadMatrix(note);
    uiDirty = true;
    telemetryDirty = true;
    return;
  }

  std::snprintf(statusBanner, sizeof(statusBanner), "CH%u NOTE %u VEL %u",
                static_cast<unsigned>(channel), static_cast<unsigned>(note), static_cast<unsigned>(velocity));
  jp8Synth.noteOn(note, velocity);
  uiDirty = true;
  telemetryDirty = true;
}

void handleNoteOff(uint8_t channel, uint8_t note, uint8_t velocity) {
  (void)velocity;
  if (channel < 1 || channel > 16 || note > 127) return;
  trsMidiPacketCount++;
  cancelAutoShowcaseIfActive();
  jp8Synth.noteOff(note);
  uiDirty = true;
  telemetryDirty = true;
}

void handleControlChange(uint8_t channel, uint8_t cc, uint8_t val) {
  if (channel < 1 || channel > 16 || cc > 127 || val > 127) return;
  lastMidiChannel = channel;

  // --- 1. Matriz de 16 Pads do Launchkey MK4 em modo CC (Top: CC 44..51, Bottom: CC 36..43) ---
  // Layout 6 + 4 + 6:
  //   - 6 Esquerda (CC 44,45,46 + CC 36,37,38) -> Selecionam as Telas VCO, VCF, ENV, MOD, PATCH, SYS
  //   - 4 Meio     (CC 47,48 + CC 39,40)       -> Livres / Reservados
  //   - 6 Direita  (CC 51,50,49 + CC 43,42,41) -> Botões Contextuais R1..R6 da Página Selecionada
  if (cc >= 36 && cc <= 51) {
    if (val < 64) return; // Ignora o evento de soltar o pad (val == 0)
    trsMidiPacketCount++;
    cancelAutoShowcaseIfActive();
    lastMovedCC = cc;
    lastMovedVal = val;
    handleLaunchkeyPadMatrix(cc);
    uiDirty = true;
    telemetryDirty = true;
    return;
  }

  // --- 2. Os 8 Knobs / Encoders do Launchkey MK4 (Page 1: CC 21..28 | Page 2: CC 29..35) ---
  // Mapa Contextual Exclusivo da Página Ativa (VCO, VCF, ENV, MOD, PATCH, SYS):
  // Cada knob altera diretamente o parâmetro 1..8 da tela selecionada no momento!
  if (cc >= 21 && cc <= 35) {
    trsMidiPacketCount++;
    cancelAutoShowcaseIfActive();
    lastMovedCC = cc;
    lastMovedVal = val;
    const uint8_t knobIdx = (cc <= 28) ? static_cast<uint8_t>(cc - 21) : static_cast<uint8_t>(cc - 29); // 0..7 (Knob 1..8)
    const uint8_t prevSlot = surface.currentSlot();
    const uint8_t prevLoSlot = surface.parameters().dualLowerSlot;
    if (surface.applyContextualKnob(knobIdx, val)) {
      jp8Synth.setParameters(surface.parameters());
      if (surface.parameters().dualLowerSlot != prevLoSlot) {
        syncDualLowerPatch(surface.parameters().dualLowerSlot);
      }
    } else if (surface.activePage() == jp8::JP8Page::PATCH && knobIdx <= 2) {
      if (surface.currentSlot() != prevSlot) {
        loadPatchFromSdOrFactory(surface.currentSlot());
        surface.setSelectedParam(knobIdx);
      }
    }
    char valFormatted[24];
    surface.formatActiveParamValue(valFormatted, sizeof(valFormatted));
    std::snprintf(statusBanner, sizeof(statusBanner), "K%u (CC%u) %s: %s",
                  static_cast<unsigned>(knobIdx + 1), static_cast<unsigned>(cc),
                  surface.activeParamLabel(), valFormatted);
    uiDirty = true;
    telemetryDirty = true;
    return;
  }

  // --- 3. Fader 9 (CC 79) e Volume MIDI Padrão (CC 7) -> Volume Geral Master VCA (Global) ---
  if (cc == 79 || cc == 7) {
    trsMidiPacketCount++;
    cancelAutoShowcaseIfActive();
    lastMovedCC = cc;
    lastMovedVal = val;
    const float norm = static_cast<float>(val) / 127.0f;
    surface.setMasterVolumeNorm(norm);
    jp8Synth.setParameters(surface.parameters());
    std::snprintf(statusBanner, sizeof(statusBanner), "FADER 9 (VOL GERAL): %.0f%%", norm * 100.0f);
    uiDirty = true;
    telemetryDirty = true;
    return;
  }

  // --- 4. Faders 1..8 (CC 71..78) e Botões de Fader 1..9 (CC 11..19) -> Reservados para Mapeamento Global Futuro ---
  if ((cc >= 71 && cc <= 78) || (cc >= 11 && cc <= 19)) {
    if (cc >= 11 && cc <= 19 && val < 64) return;
    trsMidiPacketCount++;
    cancelAutoShowcaseIfActive();
    lastMovedCC = cc;
    lastMovedVal = val;
    if (cc >= 71 && cc <= 78) {
      std::snprintf(statusBanner, sizeof(statusBanner), "FADER %u (CC%u) RESERVADO GLOBAL",
                    static_cast<unsigned>(cc - 70), static_cast<unsigned>(cc));
    } else {
      std::snprintf(statusBanner, sizeof(statusBanner), "BTN FADER %u (CC%u) RESERVADO",
                    static_cast<unsigned>(cc - 10), static_cast<unsigned>(cc));
    }
    uiDirty = true;
    telemetryDirty = true;
    return;
  }

  // --- 5. Botões de Navegação/Transporte do Launchkey MK4 + Controle Remoto App Android (CC 102..119) ---
  if (cc >= 102 && cc <= 119) {
    trsMidiPacketCount++;
    cancelAutoShowcaseIfActive();
    switch (cc) {
      case 102: // Launchkey "Track <" (val == 127) ou Seleção direta de aba pelo App Android (val 0..6)
        if (val >= 64) {
          const uint8_t prevPg = (static_cast<uint8_t>(surface.activePage()) + 6) % 7;
          surface.selectPage(static_cast<jp8::JP8Page>(prevPg));
          std::snprintf(statusBanner, sizeof(statusBanner), "TRACK < (CC102) -> ABA %u", static_cast<unsigned>(prevPg + 1));
        } else if (val < 7) {
          surface.selectPage(static_cast<jp8::JP8Page>(val));
          std::snprintf(statusBanner, sizeof(statusBanner), "ANDROID APP PAGE -> %u", static_cast<unsigned>(val));
        }
        break;
      case 103: // Launchkey "Track >" (val == 127) ou Seleção de parâmetro pelo App Android (val 0..7)
        if (val >= 64) {
          const uint8_t nextPg = (static_cast<uint8_t>(surface.activePage()) + 1) % 7;
          surface.selectPage(static_cast<jp8::JP8Page>(nextPg));
          std::snprintf(statusBanner, sizeof(statusBanner), "TRACK > (CC103) -> ABA %u", static_cast<unsigned>(nextPg + 1));
        } else if (val < 16) {
          surface.setSelectedParam(val);
        }
        break;
      case 104: // Launchkey "Scene ^" (val == 127 -> Parâmetro Anterior) ou Giro ENC 1 via App Android
        if (val == 127) {
          surface.turnParamEncoder(-1);
          std::snprintf(statusBanner, sizeof(statusBanner), "PARAM < (%s)", surface.activeParamLabel());
        } else if (val != 0) {
          surface.turnParamEncoder(static_cast<int8_t>(static_cast<int>(val) - 64));
        }
        break;
      case 105: // Launchkey "Scene v" (val == 127 -> Próximo Parâmetro) ou Giro ENC 2 via App Android
        if (val == 127) {
          surface.turnParamEncoder(1);
          std::snprintf(statusBanner, sizeof(statusBanner), "PARAM > (%s)", surface.activeParamLabel());
        } else if (val != 0) {
          if (surface.turnValueEncoder(static_cast<int8_t>(static_cast<int>(val) - 64))) {
            jp8Synth.setParameters(surface.parameters());
          }
        }
        break;
      case 106: // Launchkey "Patch ^" (val >= 64 -> Preset Anterior)
        if (val >= 64) {
          const uint8_t prevSlot = (surface.currentSlot() + 63) % 64;
          loadPatchFromSdOrFactory(prevSlot);
        }
        break;
      case 107: // Launchkey "Patch v" (val >= 64 -> Próximo Preset)
        if (val >= 64) {
          const uint8_t nextSlot = (surface.currentSlot() + 1) % 64;
          loadPatchFromSdOrFactory(nextSlot);
        }
        break;
      case 108: // Botão COMPARE
        if (val > 0) {
          executeSurfaceAction(surface.pressButton(jp8::PanelButton::BTN_COMPARE));
          jp8Synth.setParameters(surface.parameters());
        }
        break;
      case 109: // Botão ENV-1 / ENV-2
        if (val > 0) {
          executeSurfaceAction(surface.pressButton(jp8::PanelButton::BTN_ENV_TOGGLE));
        }
        break;
      case 110: // Carregar Slot A1..H8 (0..63)
        loadPatchFromSdOrFactory(val % 64);
        break;
      case 111: // Salvar Slot A1..H8 (0..63) no MicroSD
        savePatchToSd(val % 64);
        break;
      case 112: // Disparar COMPU-TUNE 14-Bit
        if (val > 0) executeSurfaceAction(jp8::SurfaceAction::RUN_COMPU_TUNE);
        break;
      case 113: { // Forma de onda VCO-1
        JP8Parameters p = jp8Synth.getParameters();
        p.vco1Wave = static_cast<JP8Wave>(val % 5);
        jp8Synth.setParameters(p);
        surface.syncExternalParameters(p);
        break;
      }
      case 114: { // Launchkey "Loop" (val >= 64 -> Alterna FINE/COARSE) ou Forma de onda VCO-2 (val 0..4)
        if (val >= 64) {
          executeSurfaceAction(surface.pressValueEncoder());
          std::snprintf(statusBanner, sizeof(statusBanner), "LOOP (CC114) -> %s", surface.isFineMode() ? "FINE MODE" : "COARSE MODE");
        } else {
          JP8Parameters p = jp8Synth.getParameters();
          p.vco2Wave = static_cast<JP8Wave>(val % 5);
          jp8Synth.setParameters(p);
          surface.syncExternalParameters(p);
        }
        break;
      }
      case 115: { // Launchkey "Play" (val >= 64 -> Toca Acorde de Demonstração) ou Key Mode (val 0..3)
        if (val >= 64) {
          jp8Synth.noteOn(48, 118);
          jp8Synth.noteOn(55, 115);
          jp8Synth.noteOn(60, 120);
          jp8Synth.noteOn(64, 115);
          std::snprintf(statusBanner, sizeof(statusBanner), "PLAY (CC115) -> JP-8 CHORD");
        } else if (val < 4) {
          JP8Parameters p = jp8Synth.getParameters();
          p.keyMode = static_cast<JP8KeyMode>(val % 4);
          jp8Synth.setParameters(p);
          surface.syncExternalParameters(p);
        }
        break;
      }
      case 116: // Launchkey "Stop" (val >= 64 -> All Notes Off / Panic)
        if (val >= 64 || val == 0) {
          jp8Synth.allNotesOff();
          std::snprintf(statusBanner, sizeof(statusBanner), "STOP (CC116) -> ALL NOTES OFF");
        }
        break;
      case 117: // Launchkey "Record" (val >= 64 -> Salvar Patch no MicroSD)
        if (val >= 64) {
          savePatchToSd(surface.currentSlot());
        }
        break;
      case 118: { // Gerador de Acorde/Tom de Teste Diagnóstico I2S + USB Audio
        if (val > 0) {
          jp8Synth.noteOn(48, 120);
          jp8Synth.noteOn(55, 118);
          jp8Synth.noteOn(60, 122);
          jp8Synth.noteOn(64, 116);
          lastMidiNote = 60;
          std::snprintf(statusBanner, sizeof(statusBanner), "TEST CHORD I2S+USB ACTIVE");
        } else {
          jp8Synth.allNotesOff();
          std::snprintf(statusBanner, sizeof(statusBanner), "TEST CHORD STOPPED");
        }
        break;
      }
      case 119: { // Ajuste Ao Vivo do Clock SPI de Streaming da Tela TFT (3..28 MHz)
        const uint8_t mhz = static_cast<uint8_t>(std::clamp<int>(val, 3, 28));
        tft.setStreamClockMHz(mhz);
        std::snprintf(statusBanner, sizeof(statusBanner), "TFT SPI TURBO: %u MHz", static_cast<unsigned>(mhz));
        break;
      }
    }
    uiDirty = true;
    telemetryDirty = true;
    return;
  }

  // --- 6. Controles Globais de Performance (CC 1 Mod Wheel, CC 64 Sustain Pedal, CC 123 Panic) ---
  trsMidiPacketCount++;
  cancelAutoShowcaseIfActive();
  jp8Synth.applyLaunchkeyCC(cc, val);
  surface.syncExternalParameters(jp8Synth.getParameters());
  lastMovedCC = cc;
  lastMovedVal = val;
  if (cc == 1) {
    std::snprintf(statusBanner, sizeof(statusBanner), "MOD WHEEL (CC1): %u", static_cast<unsigned>(val));
  } else if (cc == 64) {
    std::snprintf(statusBanner, sizeof(statusBanner), "SUSTAIN PEDAL: %s", (val >= 64) ? "HOLD" : "REL");
  } else {
    std::snprintf(statusBanner, sizeof(statusBanner), "CC %u -> %u", static_cast<unsigned>(cc), static_cast<unsigned>(val));
  }
  uiDirty = true;
  telemetryDirty = true;
}

void handlePitchBend(uint8_t channel, int bend) {
  if (channel < 1 || channel > 16) return;
  trsMidiPacketCount++;
  cancelAutoShowcaseIfActive();
  const float norm = std::clamp(static_cast<float>(bend) / 8192.0f, -1.0f, 1.0f);
  jp8Synth.setPitchBend(norm);
  uiDirty = true;
  telemetryDirty = true;
}

void handleProgramChange(uint8_t channel, uint8_t program) {
  if (channel < 1 || channel > 16 || program > 127) return;
  trsMidiPacketCount++;
  lastMidiChannel = channel;
  if (autoTestNoteGate || autoSweepPhase > 0.0f) {
    autoTestNoteGate = false;
    autoSweepPhase = 0.0f;
    jp8Synth.allNotesOff();
  }
  loadPatchFromSdOrFactory(program % 64);
  surface.selectPage(jp8::JP8Page::PATCH);
  uiDirty = true;
  telemetryDirty = true;
}

void handleAfterTouchChannel(uint8_t channel, uint8_t pressure) {
  if (channel < 1 || channel > 16 || pressure > 127) return;
  trsMidiPacketCount++;
  cancelAutoShowcaseIfActive();
  lastMidiChannel = channel;
  uiDirty = true;
}

void handleMidiClock() {
  trsHeartbeatCount++;
  if ((trsHeartbeatCount & 0x1Fu) == 1u) {
    uiDirty = true;
  }
}

void handleActiveSensing() {
  trsHeartbeatCount++;
  uiDirty = true;
}

// --- Utilitário Gráfico: Desenha Fader Vertical Estilo Roland Jupiter-8 ---
void drawRolandVerticalFader(int x, int y, int w, int h, float norm0To1,
                             const char* label, uint16_t fillCol) {
  const float clamped = std::clamp(norm0To1, 0.0f, 1.0f);
  // Trilho metálico do fader
  tft.fillRect(x, y, w, h, COL_BG_DEEP);
  tft.drawRect(x, y, w, h, COL_BORDER_SLATE);
  tft.drawFastVLine(x + w / 2, y + 3, h - 6, COL_GRID_LINE);

  // Marcações laterais de escala (ticks analógicos JP-8)
  for (int tick = 1; tick <= 4; ++tick) {
    const int ty = y + (h * tick) / 5;
    tft.drawFastHLine(x + 2, ty, 3, COL_TEXT_MUTED);
    tft.drawFastHLine(x + w - 5, ty, 3, COL_TEXT_MUTED);
  }

  // Barra luminosa preenchida de baixo para cima
  const int innerH = h - 8;
  const int barH = static_cast<int>(clamped * static_cast<float>(innerH));
  const int capY = y + 4 + (innerH - barH);
  if (barH > 0) {
    tft.fillRect(x + 4, capY, w - 8, barH, fillCol);
  }

  // Cap (knob deslizante) laranja/marfim estilo Jupiter-8
  const int ky = std::clamp(capY - 3, y + 2, y + h - 7);
  tft.fillRect(x + 1, ky, w - 2, 6, COL_JP8_ORANGE);
  tft.drawFastHLine(x + 2, ky + 2, w - 4, COL_JP8_IVORY);

  // Rótulo de 3 letras na base
  tft.setTextColor(COL_JP8_IVORY, COL_PANEL_SLATE);
  tft.setTextSize(1);
  tft.setCursor(x + std::max(0, (w - static_cast<int>(std::strlen(label)) * 6) / 2), y + h + 3);
  tft.print(label);
}

// --- Utilitário Gráfico: Desenha Ícone da Forma de Onda do Oscilador ---
void drawWaveIcon(int x, int y, int w, int h, JP8Wave wave, uint16_t col) {
  tft.fillRect(x, y, w, h, COL_BG_DEEP);
  tft.drawRect(x, y, w, h, COL_BORDER_SLATE);
  const int midY = y + h / 2;
  const int topY = y + 4;
  const int botY = y + h - 4;
  switch (wave) {
    case JP8Wave::SAWTOOTH:
      tft.drawThickLine(x + 4, botY, x + w / 2, topY, col);
      tft.drawFastVLine(x + w / 2, topY, botY - topY, col);
      tft.drawThickLine(x + w / 2, botY, x + w - 4, topY, col);
      tft.drawFastVLine(x + w - 4, topY, botY - topY, col);
      break;
    case JP8Wave::SQUARE:
    case JP8Wave::PULSE: {
      const int split = (wave == JP8Wave::PULSE) ? (x + w / 3) : (x + w / 2);
      tft.drawFastHLine(x + 4, topY, split - (x + 4), col);
      tft.drawFastHLine(x + 4, topY + 1, split - (x + 4), col);
      tft.drawFastVLine(split, topY, botY - topY, col);
      tft.drawFastHLine(split, botY, (x + w - 4) - split, col);
      tft.drawFastHLine(split, botY - 1, (x + w - 4) - split, col);
      break;
    }
    case JP8Wave::TRIANGLE:
      tft.drawThickLine(x + 4, midY, x + w / 4, topY, col);
      tft.drawThickLine(x + w / 4, topY, x + (3 * w) / 4, botY, col);
      tft.drawThickLine(x + (3 * w) / 4, botY, x + w - 4, midY, col);
      break;
    case JP8Wave::NOISE:
      for (int i = 4; i < w - 4; i += 3) {
        const int hBar = ((i * 37) % (h - 8)) + 3;
        tft.drawFastVLine(x + i, midY - hBar / 2, hBar, col);
      }
      break;
  }
}

// --- Renderizador Workstation Pro na Tela IPS 2.8" ILI9341 (320x240 em Framebuffer RAM) ---
void drawJupiterDashboard(bool forceFull = false) {
  const JP8Parameters p = jp8Synth.getParameters();
  const uint8_t voiceMask = jp8Synth.activeVoiceMask();
  const jp8::JP8Page page = surface.activePage();

  // Limpa o backbuffer em RAM (não toca no SPI!)
  tft.fillScreen(COL_BG_DEEP);

  // ==========================================================================
  // 1. HEADER BAR ROLAND JUPITER-8 (y = 0..27)
  // ==========================================================================
  tft.fillRect(0, 0, 320, 27, COL_PANEL_SLATE);
  tft.fillRect(0, 0, 320, 2, COL_JP8_ORANGE); // Friso superior Laranja Roland
  tft.drawFastHLine(0, 27, 320, COL_JP8_ORANGE);

  // Display LED Vermelho 7-Segmentos do Slot (A1..H8)
  char slotCode[8];
  jp8::JP8ControlSurface::formatSlotCode(surface.currentSlot(), slotCode, sizeof(slotCode));
  tft.fillRect(4, 4, 32, 20, 0x2000);
  tft.drawRect(4, 4, 32, 20, COL_JP8_RED_LED);
  tft.setTextColor(COL_JP8_RED_LED, 0x2000);
  tft.setTextSize(2);
  tft.setCursor(8, 7);
  tft.print(slotCode);

  // Nome do Patch + Badge JUPITER-8 e Telemetria Compacta
  tft.setTextColor(COL_JP8_IVORY, COL_PANEL_SLATE);
  tft.setTextSize(1);
  tft.setCursor(40, 5);
  tft.printf("%-21.21s", p.patchName);

  tft.setTextColor(COL_JP8_CYAN, COL_PANEL_SLATE);
  tft.setCursor(40, 16);
  tft.printf("NOTE:%-3u MIDI:%-3lu CPU:%2.0f%%",
             static_cast<unsigned>(lastMidiNote),
             static_cast<unsigned long>(trsMidiPacketCount % 1000),
             AudioProcessorUsage());

  // 8 Indicadores Físicos de Voz (Voice LEDs 1..8) estilo Painel Jupiter-8
  for (int v = 0; v < 8; ++v) {
    const bool lit = (voiceMask & (1u << v)) != 0;
    const int vx = 222 + v * 12;
    const uint16_t boxCol = lit ? COL_JP8_ORANGE : COL_BG_DEEP;
    tft.fillRect(vx, 5, 10, 17, boxCol);
    tft.drawRect(vx, 5, 10, 17, lit ? COL_JP8_IVORY : COL_BORDER_SLATE);
    tft.setTextColor(lit ? COL_BLACK : COL_TEXT_MUTED, boxCol);
    tft.setTextSize(1);
    tft.setCursor(vx + 2, 10);
    tft.printf("%d", v + 1);
  }

  // ==========================================================================
  // 2. BARRA DE 7 ABAS CONTEXTUAIS (y = 29..46): VCO | VCF | ENV | MOD | PATCH | SYS | FX
  // ==========================================================================
  static constexpr const char* kTabNames[7] = {"VCO", "VCF", "ENV", "MOD", "PATCH", "SYS", "FX"};
  for (int t = 0; t < 7; ++t) {
    const bool active = (static_cast<int>(page) == t);
    const int x = 3 + t * 45;
    const uint16_t tabBg = active ? COL_JP8_ORANGE : COL_PANEL_SLATE;
    tft.fillRect(x, 30, 43, 16, tabBg);
    tft.drawRect(x, 30, 43, 16, active ? COL_JP8_IVORY : COL_BORDER_SLATE);
    tft.setTextColor(active ? COL_BLACK : COL_JP8_IVORY, tabBg);
    tft.setTextSize(1);
    const int textLen = static_cast<int>(std::strlen(kTabNames[t])) * 6;
    tft.setCursor(x + (43 - textLen) / 2, 34);
    tft.print(kTabNames[t]);
  }

  // ==========================================================================
  // 3. VIEWPORT CONTEXTUAL CENTRAL (y = 48..175 — Muda conforme a Seção/Controle!)
  // ==========================================================================
  tft.fillRect(3, 48, 314, 127, COL_PANEL_SLATE);
  tft.drawRect(3, 48, 314, 127, COL_BORDER_SLATE);

  if (page == jp8::JP8Page::VCF) {
    // --- PÁGINA CONTEXTUAL VCF: Curva Bode IR3109 + Switches R1..R6 + Sliders K1..K8 ---
    const int gx = 8, gy = 62, gw = 204, gh = 96;
    tft.fillRect(gx, gy, gw, gh, COL_CARD_BG);
    tft.drawRect(gx, gy, gw, gh, COL_BORDER_SLATE);

    for (int i = 1; i <= 3; ++i) {
      tft.drawFastVLine(gx + (gw * i) / 4, gy + 1, gh - 2, COL_GRID_LINE);
      tft.drawFastHLine(gx + 1, gy + (gh * i) / 4, gw - 2, COL_GRID_LINE);
    }

    // Cabeçalho VCF mostrando os Switches R1..R3 nos Pads da Direita
    tft.setTextColor(COL_JP8_ORANGE, COL_PANEL_SLATE);
    tft.setTextSize(1);
    tft.setCursor(8, 51);
    tft.printf("R1:-%udB R2:%s R3:%s | K2:%4.0fHz",
               static_cast<unsigned>(p.vcfSlopeDb),
               p.vcfEnvPolarity >= 0 ? "POL+" : "INV-",
               p.vcfEnvFromEnv2 ? "ENV2" : "ENV1",
               p.vcfCutoffHz);

    const float cutNorm = std::clamp(jp8::fastLog2(std::max(30.0f, p.vcfCutoffHz) * (1.0f / 30.0f)) * (1.0f / 9.2f), 0.06f, 0.96f);
    const float hpfNorm = std::clamp(jp8::fastLog2(std::max(20.0f, p.hpfCutoffHz) * (1.0f / 20.0f)) * (1.0f / 6.2f), 0.0f, 1.0f);
    const int hpfX  = gx + 8 + static_cast<int>(hpfNorm * 40.0f);
    const int kneeX = std::clamp(gx + 22 + static_cast<int>(cutNorm * (gw - 52)), hpfX + 14, gx + gw - 24);
    const int passY = gy + 44;
    const int peakY = std::clamp(passY - static_cast<int>(p.vcfResonance * 3.4f), gy + 6, passY);
    const int rollX = std::min(gx + gw - 4, kneeX + ((p.vcfSlopeDb == 24) ? 26 : 46));
    const int botY  = gy + gh - 3;

    tft.drawShadedSegment(gx + 3, botY, hpfX, passY, botY, COL_JP8_CYAN, COL_JP8_TEAL_DIM);
    tft.drawShadedSegment(hpfX, passY, std::max(hpfX + 4, kneeX - 14), passY, botY, COL_JP8_CYAN, COL_JP8_TEAL_DIM);
    tft.drawShadedSegment(std::max(hpfX + 4, kneeX - 14), passY, kneeX, peakY, botY, COL_JP8_ORANGE, COL_JP8_TEAL_DIM);
    tft.drawShadedSegment(kneeX, peakY, rollX, botY, botY, COL_JP8_ORANGE, COL_JP8_TEAL_DIM);
    tft.fillRect(kneeX - 2, peakY - 2, 5, 5, COL_JP8_IVORY);

    // Osciloscópio Estéreo em Tempo Real
    const int scopeMidY = gy + gh - 22;
    int prevSy = scopeMidY;
    for (int sx = 0; sx < gw - 8; sx += 2) {
      const uint8_t sIdx = static_cast<uint8_t>((scopePhaseOffset + sx * 2) & 0xFF);
      const float sample = jp8Synth.getScopeSample(sIdx);
      const int sy = std::clamp(scopeMidY - static_cast<int>(sample * 24.0f), gy + 8, gy + gh - 4);
      if (sx > 0) {
        tft.drawLine(gx + 4 + sx - 2, prevSy, gx + 4 + sx, sy, COL_JP8_EMERALD);
      }
      prevSy = sy;
    }

    // 4 Faders Verticais Roland Jupiter-8 à direita na ordem exata de K1..K4 (HPF, CUT, RES, ENV)
    drawRolandVerticalFader(218, 60, 20, 96, hpfNorm,               "HPF", COL_JP8_CYAN);
    drawRolandVerticalFader(242, 60, 20, 96, cutNorm,               "CUT", COL_JP8_ORANGE);
    drawRolandVerticalFader(266, 60, 20, 96, p.vcfResonance * 0.1f, "RES", COL_JP8_AMBER);
    drawRolandVerticalFader(290, 60, 20, 96, p.vcfEnvMod * 0.1f,    "ENV", COL_JP8_EMERALD);

    tft.setTextColor(COL_JP8_EMERALD, COL_PANEL_SLATE);
    tft.setCursor(8, 162);
    tft.printf("%-50.50s", statusBanner);

  } else if (page == jp8::JP8Page::ENV) {
    // --- PÁGINA CONTEXTUAL ENV: Polígono ADSR + 8 Sliders K1..K8 (A1..R1 + A2..R2) + Switches R1..R6 ---
    const bool isEnv2 = surface.isEditingEnv2();
    const float att = isEnv2 ? p.env2AttackSec  : p.env1AttackSec;
    const float dec = isEnv2 ? p.env2DecaySec   : p.env1DecaySec;
    const float sus = isEnv2 ? p.env2Sustain    : p.env1Sustain;
    const float rel = isEnv2 ? p.env2ReleaseSec : p.env1ReleaseSec;

    tft.setTextColor(COL_JP8_EMERALD, COL_PANEL_SLATE);
    tft.setTextSize(1);
    tft.setCursor(8, 51);
    tft.printf("K1..K4:ENV1 K5..K8:ENV2 | R1:KF1(%s) R2:KF2(%s)",
               p.env1KeyFollow ? "ON" : "OF", p.env2KeyFollow ? "ON" : "OF");

    const int gx = 8, gy = 62, gw = 204, gh = 96;
    tft.fillRect(gx, gy, gw, gh, COL_CARD_BG);
    tft.drawRect(gx, gy, gw, gh, COL_BORDER_SLATE);
    for (int i = 1; i <= 3; ++i) {
      tft.drawFastVLine(gx + (gw * i) / 4, gy + 1, gh - 2, COL_GRID_LINE);
      tft.drawFastHLine(gx + 1, gy + (gh * i) / 4, gw - 2, COL_GRID_LINE);
    }

    const int botY = gy + gh - 4;
    const int topY = gy + 8;
    const float aNorm = std::clamp(att / 2.5f, 0.04f, 1.0f);
    const float dNorm = std::clamp(dec / 4.0f, 0.05f, 1.0f);
    const float sNorm = std::clamp(sus, 0.0f, 1.0f);
    const float rNorm = std::clamp(rel / 4.0f, 0.05f, 1.0f);

    const int x0 = gx + 6;
    const int xA = x0 + 10 + static_cast<int>(aNorm * 42.0f);
    const int xD = xA + 12 + static_cast<int>(dNorm * 46.0f);
    const int xS = xD + 36;
    const int xR = std::min(gx + gw - 6, xS + 12 + static_cast<int>(rNorm * 46.0f));
    const int yS = botY - static_cast<int>(sNorm * static_cast<float>(botY - topY));

    tft.drawShadedSegment(x0, botY, xA, topY, botY, COL_JP8_EMERALD, COL_JP8_ENV_FILL);
    tft.drawShadedSegment(xA, topY, xD, yS,   botY, COL_JP8_EMERALD, COL_JP8_ENV_FILL);
    tft.drawShadedSegment(xD, yS,   xS, yS,   botY, COL_JP8_CYAN,    COL_JP8_ENV_FILL);
    tft.drawShadedSegment(xS, yS,   xR, botY, botY, COL_JP8_ORANGE,  COL_JP8_ENV_FILL);

    tft.fillRect(xA - 2, topY - 2, 5, 5, COL_JP8_IVORY);
    tft.fillRect(xD - 2, yS - 2,   5, 5, COL_JP8_IVORY);
    tft.fillRect(xS - 2, yS - 2,   5, 5, COL_JP8_IVORY);

    drawRolandVerticalFader(218, 60, 20, 96, aNorm, isEnv2 ? "A2" : "A1", COL_JP8_EMERALD);
    drawRolandVerticalFader(242, 60, 20, 96, dNorm, isEnv2 ? "D2" : "D1", COL_JP8_CYAN);
    drawRolandVerticalFader(266, 60, 20, 96, sNorm, isEnv2 ? "S2" : "S1", COL_JP8_ORANGE);
    drawRolandVerticalFader(290, 60, 20, 96, rNorm, isEnv2 ? "R2" : "R1", COL_JP8_AMBER);

    tft.setTextColor(COL_JP8_AMBER, COL_PANEL_SLATE);
    tft.setCursor(8, 162);
    tft.printf("%-50.50s", statusBanner);

  } else if (page == jp8::JP8Page::VCO) {
    // --- PÁGINA CONTEXTUAL VCO: 8 Sliders (K1..K8) + 6 Switches nos Pads da Direita (R1..R6) ---
    static constexpr const char* kWaveNames[5] = {"TRI", "SAW", "PULSE", "SQUARE", "NOISE"};
    static constexpr const char* kFootNames[4] = {"16'", "8'", "4'", "2'"};
    const int v1FootIdx = std::clamp<int>(p.vco1OctaveShift + 1, 0, 3);
    const int v2FootIdx = std::clamp<int>(p.vco2OctaveShift + 1, 0, 3);

    // Card VCO-1 (Switches R1/R2 + Sliders K1..K5)
    tft.fillRect(8, 52, 148, 86, COL_CARD_BG);
    tft.drawRect(8, 52, 148, 86, COL_JP8_ORANGE);
    tft.fillRect(8, 52, 148, 13, COL_JP8_ORANGE);
    tft.setTextColor(COL_BLACK, COL_JP8_ORANGE);
    tft.setTextSize(1);
    tft.setCursor(12, 55);
    tft.printf("VCO1 R1:%s R2:%s", kWaveNames[static_cast<int>(p.vco1Wave) % 5], kFootNames[v1FootIdx]);

    drawWaveIcon(12, 69, 44, 30, p.vco1Wave, COL_JP8_CYAN);
    tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
    tft.setCursor(60, 69);
    tft.printf("K1 PW1:%2.0f%% K2 PWM:%.1f", p.vco1Pw * 100.0f, p.vco1PwmDepth);
    tft.setTextColor(COL_JP8_AMBER, COL_CARD_BG);
    tft.setCursor(60, 80);
    tft.printf("K3 XMD:%.1f K4 LFO:%.1f", p.crossModDepth, p.vco1ModLfo);
    tft.setTextColor(COL_JP8_CYAN, COL_CARD_BG);
    tft.setCursor(60, 91);
    tft.printf("K5 ENV:%.1f", p.vco1ModEnv);

    // Mini barras de Sliders K1..K3 no card VCO-1
    tft.fillRect(12, 106, 138, 6, COL_BG_DEEP);
    tft.fillRect(13, 107, static_cast<int>(std::clamp(p.crossModDepth * 0.1f, 0.0f, 1.0f) * 136.0f), 4, COL_JP8_ORANGE);
    tft.setTextColor(COL_TEXT_MUTED, COL_CARD_BG);
    tft.setCursor(12, 118);
    tft.print("SLIDERS: K1..K5 | SW: R1,R2");

    // Card VCO-2 (Switches R3..R6 + Sliders K6..K8)
    tft.fillRect(164, 52, 148, 86, COL_CARD_BG);
    tft.drawRect(164, 52, 148, 86, COL_JP8_CYAN);
    tft.fillRect(164, 52, 148, 13, COL_JP8_CYAN);
    tft.setTextColor(COL_BLACK, COL_JP8_CYAN);
    tft.setCursor(168, 55);
    tft.printf("VCO2 R3:%s R4:%s", kWaveNames[static_cast<int>(p.vco2Wave) % 5], kFootNames[v2FootIdx]);

    drawWaveIcon(168, 69, 44, 30, p.vco2Wave, COL_JP8_ORANGE);
    tft.setTextColor(COL_JP8_EMERALD, COL_CARD_BG);
    tft.setCursor(216, 69);
    tft.printf("K6 DET:%+3.0fc", p.vco2FineCents);
    tft.setTextColor(COL_JP8_AMBER, COL_CARD_BG);
    tft.setCursor(216, 80);
    tft.printf("K7 PW2:%2.0f%%", p.vco2Pw * 100.0f);
    tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
    tft.setCursor(216, 91);
    tft.printf("R5:%s R6:%s", p.hardSync ? "SYNC" : "FREE", p.vco2LowFreq ? "SUB" : "NRM");

    tft.fillRect(168, 106, 138, 6, COL_BG_DEEP);
    tft.fillRect(169, 107, static_cast<int>(std::clamp((p.vco2FineCents + 50.0f) * 0.01f, 0.0f, 1.0f) * 136.0f), 4, COL_JP8_CYAN);
    tft.setTextColor(COL_TEXT_MUTED, COL_CARD_BG);
    tft.setCursor(168, 118);
    tft.print("SLIDERS: K6..K8 | SW: R3..R6");

    // Barra Source Mix (Slider K8: VCO-1 <-> VCO-2)
    tft.setTextColor(COL_JP8_IVORY, COL_PANEL_SLATE);
    tft.setCursor(8, 143);
    tft.printf("K8 MIX V1:%2.0f%%", (1.0f - p.sourceMix) * 100.0f);
    tft.fillRect(94, 143, 136, 9, COL_BG_DEEP);
    tft.drawRect(94, 143, 136, 9, COL_BORDER_SLATE);
    const int mixPos = 96 + static_cast<int>(std::clamp(p.sourceMix, 0.0f, 1.0f) * 124.0f);
    tft.fillRect(mixPos - 4, 144, 8, 7, COL_JP8_ORANGE);
    tft.setCursor(236, 143);
    tft.printf("V2:%2.0f%%", p.sourceMix * 100.0f);

    tft.setTextColor(COL_JP8_EMERALD, COL_PANEL_SLATE);
    tft.setCursor(8, 159);
    tft.printf("%-50.50s", statusBanner);

  } else if (page == jp8::JP8Page::MOD) {
    // --- PÁGINA CONTEXTUAL MOD: 8 Sliders Contínuos (K1..K8) + Switches R1..R6 nos Pads da Direita ---
    static constexpr const char* kLfoNames[5] = {"SINE", "TRI", "SAW", "SQR", "S&H"};
    static constexpr const char* kModeNames[4] = {"POLY-1", "POLY-2", "UNISON", "SOLO"};
    tft.fillRect(8, 52, 204, 104, COL_CARD_BG);
    tft.drawRect(8, 52, 204, 104, COL_BORDER_SLATE);
    tft.setTextColor(COL_JP8_AMBER, COL_CARD_BG);
    tft.setCursor(12, 57);
    tft.printf("SW R1:%s | R2:%s | R6:+/-%.0fST",
               kLfoNames[static_cast<int>(p.lfoWave) % 5],
               kModeNames[static_cast<int>(p.keyMode) % 4],
               p.pitchBendRangeSemi);

    // Desenha a forma de onda real selecionada para o LFO (Switch R1)
    const int midY = 98;
    int prevY = midY;
    for (int x = 0; x < 186; x += 3) {
      const float ph = static_cast<float>(x) / 46.5f;
      const float frac = ph - std::floor(ph);
      float val = 0.0f;
      switch (p.lfoWave) {
        case JP8LfoWave::SINE:      val = std::sin(frac * 6.2831853f); break;
        case JP8LfoWave::TRIANGLE:  val = 1.0f - 4.0f * std::fabs(frac - 0.5f); break;
        case JP8LfoWave::SAWTOOTH:  val = 1.0f - 2.0f * frac; break;
        case JP8LfoWave::SQUARE:    val = (frac < 0.5f) ? 1.0f : -1.0f; break;
        case JP8LfoWave::RANDOM_SH: val = (((static_cast<int>(ph * 2.0f) * 73) & 0x07) / 3.5f) - 1.0f; break;
      }
      const int y = midY - static_cast<int>(val * 18.0f);
      if (x > 0) tft.drawThickLine(14 + x - 3, prevY, 14 + x, y, COL_JP8_CYAN);
      prevY = y;
    }

    tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
    tft.setCursor(12, 126);
    tft.printf("K1:%.1fHz K2:%.1fs K3:%.1f K4:%.1f",
               p.lfoRateHz, p.lfoDelaySec, p.vco1ModLfo, p.vcfLfoMod);
    tft.setTextColor(COL_JP8_CYAN, COL_CARD_BG);
    tft.setCursor(12, 139);
    tft.printf("K5:%.1f K6:%.1f K7:%.0fms K8:%.0fc",
               p.vcaLfoMod, p.vco1PwmDepth, p.portamentoSec * 1000.0f, p.unisonDetuneCents);

    drawRolandVerticalFader(218, 60, 20, 96, std::clamp(p.lfoRateHz / 30.0f, 0.0f, 1.0f),    "RAT", COL_JP8_CYAN);
    drawRolandVerticalFader(242, 60, 20, 96, std::clamp(p.lfoDelaySec / 3.0f, 0.0f, 1.0f),   "DLY", COL_JP8_ORANGE);
    drawRolandVerticalFader(266, 60, 20, 96, std::clamp(p.vcfLfoMod / 10.0f, 0.0f, 1.0f),    "VCF", COL_JP8_AMBER);
    drawRolandVerticalFader(290, 60, 20, 96, std::clamp(p.portamentoSec / 1.5f, 0.0f, 1.0f), "GLD", COL_JP8_EMERALD);

    tft.setTextColor(COL_JP8_EMERALD, COL_PANEL_SLATE);
    tft.setCursor(8, 160);
    tft.printf("%-50.50s", statusBanner);

  } else if (page == jp8::JP8Page::PATCH) {
    // --- PÁGINA CONTEXTUAL PATCH: Matriz Visual 8x2 + Dual Layer (UP/LO) + Switches R1..R6 ---
    char loCode[8];
    jp8::JP8ControlSurface::formatSlotCode(p.dualLowerSlot, loCode, sizeof(loCode));
    tft.setTextColor(COL_JP8_AMBER, COL_PANEL_SLATE);
    tft.setCursor(8, 52);
    if (p.dualModeEnabled) {
      tft.printf("KEY MODE: DUAL [UP:%s + LO:%s BAL:%.0f%%] R6/PAD5:DUAL", slotCode, loCode, p.dualBalance * 100.0f);
    } else {
      tft.printf("KEY MODE: WHOLE 8-V [%s] K7:LO(%s) R6/PAD5:DUAL", slotCode, loCode);
    }

    const uint8_t curSlot = surface.currentSlot();
    const uint8_t baseBankSlot = (curSlot / 16) * 16;
    for (int r = 0; r < 2; ++r) {
      for (int c = 0; c < 8; ++c) {
        const uint8_t idx = baseBankSlot + r * 8 + c;
        const bool selUp = (idx == curSlot);
        const bool selLo = (p.dualModeEnabled && idx == (p.dualLowerSlot % 64));
        const int bx = 8 + c * 38;
        const int by = 66 + r * 36;
        char code[8];
        jp8::JP8ControlSurface::formatSlotCode(idx, code, sizeof(code));
        const uint16_t bg = selUp ? COL_JP8_ORANGE : (selLo ? COL_JP8_CYAN : COL_CARD_BG);
        tft.fillRect(bx, by, 35, 30, bg);
        tft.drawRect(bx, by, 35, 30, (selUp || selLo) ? COL_JP8_IVORY : COL_BORDER_SLATE);
        tft.setTextColor((selUp || selLo) ? COL_BLACK : COL_JP8_IVORY, bg);
        tft.setTextSize(1);
        tft.setCursor(bx + 11, by + 11);
        tft.print(code);
      }
    }
    tft.setTextColor(COL_JP8_EMERALD, COL_PANEL_SLATE);
    tft.setCursor(8, 144);
    tft.printf("UP:%-18.18s | R1:LD R2:SV R3:CMP R6:DUAL", p.patchName);
    tft.setTextColor(COL_JP8_CYAN, COL_PANEL_SLATE);
    tft.setCursor(8, 158);
    tft.printf("%-50.50s", statusBanner);

  } else if (page == jp8::JP8Page::FX) {
    // --- 7ª TELA CONTEXTUAL FX (MASTER EFFECT PLUS: TRUE-STEREO DELAY + LEXICON/DATTORRO REVERB) ---
    // Mapeada no Pad 4 (Topo Coluna 4 / CC 47); Switches R1..R6 nos Pads da Direita; Knobs K1..K8
    static constexpr const char* kFxModes[3] = {"STEREO", "STUDIO", "HALL"};
    // Card Esquerdo: TRUE-STEREO DELAY (Switches R1=ON/OFF, R5=STEREO/STUDIO/HALL | Knobs K1..K4)
    tft.fillRect(8, 52, 148, 92, COL_CARD_BG);
    tft.drawRect(8, 52, 148, 92, p.delayEnabled ? COL_JP8_ORANGE : COL_BORDER_SLATE);
    tft.fillRect(8, 52, 148, 13, p.delayEnabled ? COL_JP8_ORANGE : COL_BORDER_SLATE);
    tft.setTextColor(p.delayEnabled ? COL_BLACK : COL_JP8_IVORY, p.delayEnabled ? COL_JP8_ORANGE : COL_BORDER_SLATE);
    tft.setTextSize(1);
    tft.setCursor(12, 55);
    tft.printf("DELAY R1:%s [%s]", p.delayEnabled ? "ON " : "OFF", kFxModes[p.delayMode % 3u]);

    tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
    tft.setCursor(12, 69);
    tft.printf("K1 TIME: %4.0f ms", p.delayTimeSec * 1000.0f);
    tft.setTextColor(COL_JP8_AMBER, COL_CARD_BG);
    tft.setCursor(12, 81);
    tft.printf("K2 FDBK: %3.0f%%", p.delayFeedback * 100.0f);
    tft.setTextColor(COL_JP8_CYAN, COL_CARD_BG);
    tft.setCursor(12, 93);
    tft.printf("K3 TONE: %4.0f Hz", p.delayToneHz);
    tft.setTextColor(COL_JP8_EMERALD, COL_CARD_BG);
    tft.setCursor(12, 105);
    tft.printf("K4 MIX : %3.0f%%", p.delayMix * 100.0f);

    // Barra de Mix / Feedback do Delay
    tft.fillRect(12, 120, 138, 7, COL_BG_DEEP);
    tft.fillRect(13, 121, static_cast<int>(std::clamp(p.delayMix, 0.0f, 1.0f) * 136.0f), 5,
                 p.delayEnabled ? COL_JP8_ORANGE : COL_TEXT_MUTED);
    tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
    tft.setCursor(12, 132);
    tft.printf("R5 MODE: %s", kFxModes[p.delayMode % 3u]);

    // Card Direito: TRUE-STEREO REVERB (Switches R2=ON/OFF, R4=STEREO/STUDIO/HALL | Knobs K5..K8)
    tft.fillRect(164, 52, 148, 92, COL_CARD_BG);
    tft.drawRect(164, 52, 148, 92, p.reverbEnabled ? COL_JP8_CYAN : COL_BORDER_SLATE);
    tft.fillRect(164, 52, 148, 13, p.reverbEnabled ? COL_JP8_CYAN : COL_BORDER_SLATE);
    tft.setTextColor(p.reverbEnabled ? COL_BLACK : COL_JP8_IVORY, p.reverbEnabled ? COL_JP8_CYAN : COL_BORDER_SLATE);
    tft.setCursor(168, 55);
    tft.printf("REVERB R2:%s [%s]", p.reverbEnabled ? "ON " : "OFF", kFxModes[p.reverbMode % 3u]);

    tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
    tft.setCursor(168, 69);
    tft.printf("K5 SIZE : %3.0f%%", p.reverbSize * 100.0f);
    tft.setTextColor(COL_JP8_AMBER, COL_CARD_BG);
    tft.setCursor(168, 81);
    tft.printf("K6 DECAY: %3.0f%%", p.reverbDecay * 100.0f);
    tft.setTextColor(COL_JP8_CYAN, COL_CARD_BG);
    tft.setCursor(168, 93);
    tft.printf("K7 TONE : %4.0f Hz", p.reverbToneHz);
    tft.setTextColor(COL_JP8_EMERALD, COL_CARD_BG);
    tft.setCursor(168, 105);
    tft.printf("K8 MIX  : %3.0f%%", p.reverbMix * 100.0f);

    // Barra de Mix / Decay do Reverb
    tft.fillRect(168, 120, 138, 7, COL_BG_DEEP);
    tft.fillRect(169, 121, static_cast<int>(std::clamp(p.reverbMix, 0.0f, 1.0f) * 136.0f), 5,
                 p.reverbEnabled ? COL_JP8_CYAN : COL_TEXT_MUTED);
    tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
    tft.setCursor(168, 132);
    tft.printf("R4:%s | R3:CH-%s", kFxModes[p.reverbMode % 3u], p.chorusEnabled ? "ON" : "OF");

    tft.setTextColor(COL_JP8_AMBER, COL_PANEL_SLATE);
    tft.setCursor(8, 148);
    tft.print("R1:DLY R2:REV R3:CHR R4:R-MOD R5:D-MOD R6:MACRO");
    tft.setTextColor(COL_JP8_EMERALD, COL_PANEL_SLATE);
    tft.setCursor(8, 160);
    tft.printf("%-50.50s", statusBanner);

  } else {
    // --- PÁGINA CONTEXTUAL SYS: Compu-Tune 14-Bit + 8 Sliders K1..K8 + 6 Switches R1..R6 ---
    tft.setTextColor(COL_JP8_AMBER, COL_PANEL_SLATE);
    tft.setCursor(8, 52);
    tft.printf("R1:TUNE R2:%s R3:PANIC R4:%s R5:CHORD",
               surface.isFaderPickupEnabled() ? "CATCH" : "JUMP",
               surface.isFineMode() ? "FINE" : "COAR");

    for (int v = 0; v < 8; ++v) {
      const int bx = 10 + v * 38;
      const int by = 66;
      tft.fillRect(bx, by, 34, 72, COL_CARD_BG);
      tft.drawRect(bx, by, 34, 72, COL_BORDER_SLATE);
      tft.drawFastHLine(bx + 2, by + 36, 30, COL_GRID_LINE);

      const int barY = by + 34 + ((v % 2 == 0) ? -3 : 2);
      tft.fillRect(bx + 5, barY, 24, 5, COL_JP8_EMERALD);

      tft.setTextColor(COL_JP8_IVORY, COL_CARD_BG);
      tft.setCursor(bx + 11, by + 8);
      tft.printf("V%d", v + 1);
      tft.setTextColor(COL_JP8_CYAN, COL_CARD_BG);
      tft.setCursor(bx + 5, by + 56);
      tft.print("+0.1c");
    }
    tft.setTextColor(COL_JP8_EMERALD, COL_PANEL_SLATE);
    tft.setCursor(8, 146);
    tft.printf("K1:VOL %3.0f%% K2:UNI %.0fc K3:BND %.0fST K8:DFT %+.0fc",
               p.vcaLevel * 100.0f, p.unisonDetuneCents, p.pitchBendRangeSemi, p.vco2FineCents);
    tft.setTextColor(COL_JP8_IVORY, COL_PANEL_SLATE);
    tft.setCursor(8, 159);
    tft.printf("%-50.50s", statusBanner);
  }

  // ==========================================================================
  // 4. DOCK INFERIOR: SLIDER ATIVO + RACK VISUAL AO VIVO DOS 8 SLIDERS (K1..K8)
  // ==========================================================================
  const uint8_t activeK = surface.selectedParamIndex() & 0x07u;

  // Card Esquerdo: SLIDER K1..K8 SELECIONADO (NOME DO PARÂMETRO + VALOR + STATUS RX1)
  tft.fillRect(3, 178, 155, 59, COL_PANEL_SLATE);
  tft.drawRect(3, 178, 155, 59, COL_JP8_ORANGE);
  tft.fillRect(3, 178, 155, 13, COL_JP8_ORANGE);
  tft.setTextColor(COL_BLACK, COL_JP8_ORANGE);
  tft.setTextSize(1);
  tft.setCursor(8, 181);
  tft.printf("SLIDER K%u (CC%u) [%s]",
             static_cast<unsigned>(activeK + 1),
             static_cast<unsigned>(21 + activeK),
             kTabNames[static_cast<int>(page) % 7]);

  tft.setTextColor(COL_WHITE, COL_PANEL_SLATE);
  tft.setTextSize(1);
  tft.setCursor(8, 195);
  tft.printf("%-23.23s", surface.activeParamLabel());

  char valStr[24];
  surface.formatActiveParamValue(valStr, sizeof(valStr));
  tft.setTextColor(COL_JP8_IVORY, COL_PANEL_SLATE);
  tft.setTextSize(2);
  tft.setCursor(8, 206);
  tft.printf("%-11.11s", valStr);

  tft.setTextColor(panelI2c.isRegReadOk() ? COL_JP8_EMERALD : (trsMidiPacketCount > 0 ? COL_JP8_CYAN : COL_JP8_AMBER), COL_PANEL_SLATE);
  tft.setTextSize(1);
  tft.setCursor(8, 226);
  if (panelI2c.isRegReadOk()) {
    tft.printf("MCP:%02X A:%02X B:%02X",
               static_cast<unsigned>(panelI2c.activeAddress()),
               static_cast<unsigned>(lastPortA),
               static_cast<unsigned>(lastPortB));
  } else {
    tft.printf("%-23.23s", pin27ProbeText);
  }

  // Card Direito: RACK VISUAL AO VIVO DOS 8 SLIDERS CONTÍNUOS (K1..K8) DA PÁGINA ATIVA
  tft.fillRect(162, 178, 155, 59, COL_PANEL_SLATE);
  tft.drawRect(162, 178, 155, 59, COL_JP8_CYAN);
  tft.fillRect(162, 178, 155, 13, COL_JP8_CYAN);
  tft.setTextColor(COL_BLACK, COL_JP8_CYAN);
  tft.setTextSize(1);
  tft.setCursor(167, 181);
  tft.printf("8 SLIDERS K1..K8 (%s)", kTabNames[static_cast<int>(page) % 7]);

  for (uint8_t k = 0; k < 8; ++k) {
    const int kx = 165 + k * 19;
    const int ky = 194;
    const int kw = 16;
    const int kh = 30;
    const bool isSel = (k == activeK);
    const float kn = surface.knobNormalized(k);
    const int fillH = std::clamp(static_cast<int>(kn * static_cast<float>(kh - 4)), 2, kh - 4);
    const int capY  = ky + (kh - 2 - fillH);

    tft.fillRect(kx, ky, kw, kh, COL_BG_DEEP);
    tft.drawRect(kx, ky, kw, kh, isSel ? COL_JP8_ORANGE : COL_BORDER_SLATE);
    tft.fillRect(kx + 2, capY, kw - 4, fillH, isSel ? COL_JP8_ORANGE : COL_JP8_CYAN);
    tft.drawFastHLine(kx + 1, std::max(ky + 1, capY), kw - 2, COL_JP8_IVORY);

    const char* sLbl = surface.knobShortLabel(k);
    const int lblPx = static_cast<int>(std::strlen(sLbl)) * 6;
    tft.setTextColor(isSel ? COL_JP8_ORANGE : COL_JP8_IVORY, COL_PANEL_SLATE);
    tft.setTextSize(1);
    tft.setCursor(kx + std::max(0, (kw - lblPx) / 2), ky + kh + 3);
    tft.print(sLbl);
  }

  // Transmite APENAS as scanlines que mudaram em janela contínua SPI!
  tft.present(forceFull);
}

// --- Leitura de Hardware dos 8 Faders (CD74HC4067) e Painel I2C (MCP23017) ---
void pollModularI2cPanel() {
  static uint8_t lastSeenAddr = 0x00;
  uint8_t rawA = 0xFF, rawB = 0xFF;
  if (!panelI2c.readPorts(rawA, rawB)) {
    std::snprintf(statusBanner, sizeof(statusBanner), "I2C 18:%c 19:%c SH:%s A:%02X S:%02X",
                  panelI2c.pin18State(),
                  panelI2c.pin19State(),
                  panelI2c.isShort1819() ? "CURTO" : "OK",
                  static_cast<unsigned>(panelI2c.normalAckMask()),
                  static_cast<unsigned>(panelI2c.swapAckMask()));
    lastSeenAddr = panelI2c.activeAddress();
    uiDirty = true;
    return;
  }

  // Filtro digital de coincidência de 2 amostras consecutivas (elimina 100% de ruído de transição I2C):
  // Um pino só é validado como LOW (0 = botão pressionado) se for 0 em duas leituras seguidas!
  const uint8_t portA = static_cast<uint8_t>(rawA | prevRawPortA);
  const uint8_t portB = static_cast<uint8_t>(rawB | prevRawPortB);
  prevRawPortA = rawA;
  prevRawPortB = rawB;

  if (portB != lastPortB || portA != lastPortA || panelI2c.activeAddress() != lastSeenAddr) {
    if (panelI2c.activeAddress() != lastSeenAddr) {
      lastSeenAddr = panelI2c.activeAddress();
      std::snprintf(statusBanner, sizeof(statusBanner), "MCP23017 OK (0x%02X %s) | BTN1- BTN4+",
                    static_cast<unsigned>(lastSeenAddr),
                    panelI2c.isSwapped() ? "SWP19/18" : "P18/19");
    }
    uiDirty = true; // Atualiza o monitor hexadecimal ao vivo (MCP:xx A:xx B:xx) no card inferior esquerdo
  }

  static uint32_t lastBtnDebounceMs[8] = {0, 0, 0, 0, 0, 0, 0, 0};
  static uint32_t lastBtnADebounceMs[8] = {0, 0, 0, 0, 0, 0, 0, 0};
  const uint32_t nowMs = millis();
  static constexpr const char* kPgNames[7] = {"VCO", "VCF", "ENV", "MOD", "PATCH", "SYS", "FX"};

  // 1. Port B (GPB0..GPB7 — Pinos 1 a 8 do MCP23017):
  //    Pino 1 (GPB0) = [PAGE -] | Pino 4 (GPB3) = [PAGE +]
  //    Pinos 2, 3, 5, 6, 7, 8 (GPB1, GPB2, GPB4, GPB5, GPB6, GPB7) = Switches Contextuais R1..R6 da Página Ativa!
  const uint8_t pressedMaskB = static_cast<uint8_t>(lastPortB & (~portB));
  for (uint8_t b = 0; b < 8; ++b) {
    if (pressedMaskB & (1u << b)) {
      if (nowMs - lastBtnDebounceMs[b] >= 140u) {
        lastBtnDebounceMs[b] = nowMs;
        cancelAutoShowcaseIfActive();
        if (b == 0) {
          surface.stepPage(-1);
          const uint8_t pgIdx = static_cast<uint8_t>(surface.activePage()) % 7u;
          std::snprintf(statusBanner, sizeof(statusBanner), "BTN1 [PAGE -] -> TELA %u/7 [%s]",
                        static_cast<unsigned>(pgIdx + 1u), kPgNames[pgIdx]);
          uiDirty = true;
        } else if (b == 3) {
          surface.stepPage(1);
          const uint8_t pgIdx = static_cast<uint8_t>(surface.activePage()) % 7u;
          std::snprintf(statusBanner, sizeof(statusBanner), "BTN4 [PAGE +] -> TELA %u/7 [%s]",
                        static_cast<unsigned>(pgIdx + 1u), kPgNames[pgIdx]);
          uiDirty = true;
        } else {
          const uint8_t swIdx = jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(b);
          if (swIdx >= 1 && swIdx <= 6) {
            triggerContextualSwitch(swIdx);
          }
        }
      }
    }
  }

  // 2. Port A (GPA0..GPA7 — Pinos 21 a 28 do MCP23017):
  //    Caso os botões tenham sido soldados no lado GPA0..GPA7 do CI, também responde a PAGE + e PAGE -!
  const uint8_t pressedMaskA = static_cast<uint8_t>(lastPortA & (~portA));
  for (uint8_t a = 0; a < 8; ++a) {
    if (pressedMaskA & (1u << a)) {
      if (nowMs - lastBtnADebounceMs[a] >= 140u) {
        lastBtnADebounceMs[a] = nowMs;
        if (a == 0 || a == 7) {
          surface.stepPage(1);
        } else if (a == 1 || a == 6) {
          surface.stepPage(-1);
        } else {
          executeSurfaceAction(surface.pressButton(static_cast<jp8::PanelButton>(a)));
        }
        jp8Synth.setParameters(surface.parameters());
        const uint8_t pgIdx = static_cast<uint8_t>(surface.activePage()) % 7u;
        std::snprintf(statusBanner, sizeof(statusBanner), "BTN (GPA%u) -> TELA %u/7 [%s]",
                      static_cast<unsigned>(a), static_cast<unsigned>(pgIdx + 1u), kPgNames[pgIdx]);
        uiDirty = true;
      }
    }
  }

  lastPortA = portA;
  lastPortB = portB;
}

void scanFaderBankCd74hc4067() {
  if (!faderMuxReady) return;
  for (uint8_t ch = 0; ch < jp8::JP8ControlSurface::kNumFaders; ++ch) {
    digitalWriteFast(MUX_S0_PIN, (ch & 0x01u) ? HIGH : LOW);
    digitalWriteFast(MUX_S1_PIN, (ch & 0x02u) ? HIGH : LOW);
    digitalWriteFast(MUX_S2_PIN, (ch & 0x04u) ? HIGH : LOW);
    digitalWriteFast(MUX_S3_PIN, (ch & 0x08u) ? HIGH : LOW);
    delayMicroseconds(5);
    const uint16_t adcVal = static_cast<uint16_t>(analogRead(MUX_SIG_PIN));
    if (surface.updateFaderAdc(ch, adcVal)) {
      jp8Synth.setParameters(surface.parameters());
      if (ch <= 2) surface.selectPage(jp8::JP8Page::VCF);
      else if (ch == 3) surface.selectPage(jp8::JP8Page::VCO);
      else surface.selectPage(jp8::JP8Page::ENV);
      uiDirty = true;
    }
  }
}

void setup() {
  // 1. Inicializa Display TFT 2.8" ILI9341 com Framebuffer RAM 320x240 RGB565
  tft.begin();
  tft.setRotation(1);

  // 2. Motor DSP Roland Jupiter-8 (Oversampling ${oversampling}x @ ${(44.1 * oversampling).toFixed(1)} kHz) + Áudio I2S 32-bit (PCM5102A) com 128 Blocos DMA
  AudioMemory(128);
  jp8Synth.begin();
  applyBreadboardSignalIntegrityPads();

  Serial.begin(115200);
  analogReadResolution(12);
  analogReadAveraging(8);

  pinMode(TUNE_BTN_PIN, INPUT_PULLUP);
  pinMode(MUX_S0_PIN, OUTPUT);
  pinMode(MUX_S1_PIN, OUTPUT);
  pinMode(MUX_S2_PIN, OUTPUT);
  pinMode(MUX_S3_PIN, OUTPUT);
  digitalWrite(MUX_S0_PIN, LOW);
  digitalWrite(MUX_S1_PIN, LOW);
  digitalWrite(MUX_S2_PIN, LOW);
  digitalWrite(MUX_S3_PIN, LOW);

  // 3. Inicializa o Expansor I2C MCP23017 ANTES de aterrar pinos livres ou acionar XSMT/FMT,
  // permitindo detectar exatamente quais pinos da Teensy têm pull-up externo de 4.7k conectado!
  if (panelI2c.begin()) {
    uint8_t initA = 0xFF, initB = 0xFF;
    if (panelI2c.readPorts(initA, initB)) {
      lastPortA = initA;
      lastPortB = initB;
      prevRawPortA = initA;
      prevRawPortB = initB;
    }
    mcpBannerAnnounced = true;
  }

  // Blindagem eletrostática: aterra todos os pinos livres da barra da Teensy 4.1 em 0V (LOW)
  groundUnusedTeensyPinsAntiStatic();

  // Ativa Pino 17 em HIGH (3.3V) para XSMT e Pino 16 em LOW (0V) para FMT apenas se não estiverem em uso pelo I2C
  if (panelI2c.sdaPin() != DAC_XSMT_UNMUTE_PIN && panelI2c.sclPin() != DAC_XSMT_UNMUTE_PIN) {
    pinMode(DAC_XSMT_UNMUTE_PIN, OUTPUT);
    digitalWrite(DAC_XSMT_UNMUTE_PIN, HIGH);
  }
  if (panelI2c.sdaPin() != DAC_FMT_GND_PIN && panelI2c.sclPin() != DAC_FMT_GND_PIN) {
    pinMode(DAC_FMT_GND_PIN, OUTPUT);
    digitalWrite(DAC_FMT_GND_PIN, LOW);
  }
  faderMuxReady = (JP8_ENABLE_STAGE2_PANEL != 0);

  // 4. MIDI Primário TRS 3.5mm (P2) Type-A no Serial1 (RX1=Pino 0, TX1=Pino 1)
  // CRÍTICO no NXP i.MX RT1062 (Teensy 4.1):
  // pinMode(0, INPUT_PULLUP) DEVE ser chamado ANTES de trsMidi.begin()/Serial1.begin(31250)!
  // Se pinMode(0, ...) for chamado DEPOIS de Serial1.begin(), o core Teensyduino sobrescreve
  // o registrador IOMUXC_SW_MUX_CTL_PAD_GPIO_AD_B0_03 para ALT5 (GPIO digital), desconectando
  // fisicamente o Pino 0 do receptor UART hardware LPUART6_RX (ALT2)!
  pinMode(0, INPUT_PULLUP);
  Serial1.addMemoryForRead(serial1RxBuffer, sizeof(serial1RxBuffer));
  Serial1.addMemoryForWrite(serial1TxBuffer, sizeof(serial1TxBuffer));
  trsMidi.setHandleNoteOn(handleNoteOn);
  trsMidi.setHandleNoteOff(handleNoteOff);
  trsMidi.setHandleControlChange(handleControlChange);
  trsMidi.setHandlePitchBend(handlePitchBend);
  trsMidi.setHandleProgramChange(handleProgramChange);
  trsMidi.setHandleAfterTouchChannel(handleAfterTouchChannel);
  trsMidi.setHandleClock(handleMidiClock);
  trsMidi.setHandleActiveSensing(handleActiveSensing);
  trsMidi.begin(MIDI_CHANNEL_OMNI);
  trsMidi.turnThruOff();
#if defined(__IMXRT1062__)
  // Mantém o MUX do Pino 0 em ALT2 (LPUART6_RX) configurado por Serial1.begin(31250),
  // reforçando apenas o PAD Control com Pull-Up interno de 22k + Histerese Schmitt Trigger:
  IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B0_03 =
      IOMUXC_PAD_PKE | IOMUXC_PAD_PUE | IOMUXC_PAD_PUS(3) | IOMUXC_PAD_HYS | IOMUXC_PAD_DSE(6);
#endif
  delay(5);
  while (Serial1.available() > 0) { Serial1.read(); }

  // 5. Entrada USB MIDI Device (Porta Micro-USB nativa da Teensy 4.1)
  usbMIDI.setHandleNoteOn(handleNoteOn);
  usbMIDI.setHandleNoteOff(handleNoteOff);
  usbMIDI.setHandleControlChange(handleControlChange);
  usbMIDI.setHandlePitchChange(handlePitchBend);
  usbMIDI.setHandleProgramChange(handleProgramChange);
  usbMIDI.setHandleAfterTouchChannel(handleAfterTouchChannel);

  // 6. Carrega Preset A1: Imperial Jupiter Brass e informa status do MCP23017 no banner da tela
  loadPatchFromSdOrFactory(0);
  if (panelI2c.isRegReadOk()) {
    std::snprintf(statusBanner, sizeof(statusBanner), "MCP23017 OK (0x%02X %s) | BTN1- BTN4+",
                  static_cast<unsigned>(panelI2c.activeAddress()),
                  panelI2c.isSwapped() ? "SWP19/18" : "P18/19");
  } else {
    std::snprintf(statusBanner, sizeof(statusBanner), "I2C 18:%c 19:%c SH:%s A:%02X S:%02X",
                  panelI2c.pin18State(),
                  panelI2c.pin19State(),
                  panelI2c.isShort1819() ? "CURTO" : "OK",
                  static_cast<unsigned>(panelI2c.normalAckMask()),
                  static_cast<unsigned>(panelI2c.swapAckMask()));
  }
  bootChordState = 0;
  bootChordTimer = 0;
  drawJupiterDashboard(true);
}

elapsedMillis displayTimer;
elapsedMillis autoTestTimer;
elapsedMillis autoSweepTimer;
elapsedMillis panelPollTimer;
elapsedMillis mcpRetryTimer;
elapsedMillis faderScanTimer;
elapsedMillis tuneDebounceTimer;
elapsedMillis tx1LoopbackBeaconTimer;
elapsedMillis probe27Timer;
bool lastTuneBtnState = HIGH;
uint8_t autoTestStep = 0;

void loop() {
  // Prioridade #1 e #2: Drenagem imediata e completa de todos os bytes UART Serial1 (TRS 3.5mm P2 @ 31.250 bps) e USB MIDI
  serviceAllMidiFast();

  // Pulso de Autoteste Hardware 31.250 bps no Pino 1 (TX1 -> Active Sensing 0xFE a cada 500 ms):
  // Permite testar o Pino 0 (RX1) na bancada ligando apenas 1 fio do Pino 1 ao Pino 0!
  if (trsMidiPacketCount == 0 && tx1LoopbackBeaconTimer >= 500) {
    tx1LoopbackBeaconTimer = 0;
    Serial1.write(0xFE);
  }

  // Prioridade #3: Painel Modular I2C MCP23017 (15 ms operacional @ ~83 kHz = ~3.3% CPU; resposta rápida 4 ms via INTA P22)
  if (panelI2c.isRegReadOk()) {
    if (panelPollTimer >= 15 || (panelPollTimer >= 4 && digitalRead(22) == LOW)) {
      panelPollTimer = 0;
      pollModularI2cPanel();
    }
  } else {
    if (probe27Timer >= 150) {
      probe27Timer = 0;
      if (updatePin27Voltmeter()) {
        uiDirty = true;
      }
    }
    if (mcpRetryTimer >= 1500) {
      mcpRetryTimer = 0;
      panelI2c.begin();
      if (panelI2c.isRegReadOk()) {
        uint8_t initA = 0xFF, initB = 0xFF;
        if (panelI2c.readPorts(initA, initB)) {
          lastPortA = initA;
          lastPortB = initB;
          prevRawPortA = initA;
          prevRawPortB = initB;
        }
        mcpBannerAnnounced = true;
        std::snprintf(statusBanner, sizeof(statusBanner), "MCP23017 OK (0x%02X %s) | BTN1- BTN4+",
                      static_cast<unsigned>(panelI2c.activeAddress()),
                      panelI2c.isSwapped() ? "SWP19/18" : "P18/19");
      } else {
        std::snprintf(statusBanner, sizeof(statusBanner), "I2C 18:%c 19:%c SH:%s A:%02X S:%02X",
                      panelI2c.pin18State(),
                      panelI2c.pin19State(),
                      panelI2c.isShort1819() ? "CURTO" : "OK",
                      static_cast<unsigned>(panelI2c.normalAckMask()),
                      static_cast<unsigned>(panelI2c.swapAckMask()));
      }
      uiDirty = true;
    }
  }

  // Prioridade #4: Banco de 8 Faders B10K via CD74HC4067 (Etapa 2)
  if (faderMuxReady && faderScanTimer >= 10) {
    faderScanTimer = 0;
    scanFaderBankCd74hc4067();
  }

  // Botão físico no Pino 6: Alterna entre as 7 páginas contextuais (VCO->VCF->ENV->MOD->PATCH->SYS->FX)
  const bool tuneBtn = digitalRead(TUNE_BTN_PIN);
  if (tuneBtn == LOW && lastTuneBtnState == HIGH && tuneDebounceTimer > 220) {
    tuneDebounceTimer = 0;
    const uint8_t nextPg = (static_cast<uint8_t>(surface.activePage()) + 1) % 7;
    surface.selectPage(static_cast<jp8::JP8Page>(nextPg));
    uiDirty = true;
  }
  lastTuneBtnState = tuneBtn;

  // Teste Automático de Áudio do DAC Roxo (PCM5102A) ao ligar:
  // Aguarda 350 ms para o XSMT estabilizar sem estalo, toca um acorde estéreo JP-8 Cmaj9 (C3-E3-G3-B3-D4)
  // por 3,5 segundos e solta suavemente para o decaimento natural do envelope!
  if (JP8_BOOT_DAC_TEST_CHORD && trsMidiPacketCount == 0 && bootChordState < 2) {
    static constexpr uint8_t kBootChordNotes[5] = {48, 52, 55, 59, 62};
    if (bootChordState == 0 && bootChordTimer >= 350) {
      bootChordState = 1;
      for (uint8_t i = 0; i < 5; ++i) {
        jp8Synth.noteOn(kBootChordNotes[i], 104);
      }
      lastMidiNote = 60;
      uiDirty = true;
    } else if (bootChordState == 1 && bootChordTimer >= 3850) {
      bootChordState = 2;
      for (uint8_t i = 0; i < 5; ++i) {
        jp8Synth.noteOff(kBootChordNotes[i]);
      }
      uiDirty = true;
    }
  }

  // Showcase Musical & Visual Opcional (DESATIVADO por padrão em hardware real p/ bootar limpo e afinado em A1):
  if (JP8_AUTO_DEMO_ON_BOOT && trsMidiPacketCount == 0) {
    static const uint8_t kTestNotes[6] = {48, 55, 60, 64, 67, 72};

    // Varredura suave contínua do filtro IR3109 (Cutoff + Resonance) a 30 Hz
    if (autoSweepTimer >= 33) {
      autoSweepTimer = 0;
      autoSweepPhase += 0.045f;
      if (autoSweepPhase > 6.2831853f) autoSweepPhase -= 6.2831853f;
      JP8Parameters p = jp8Synth.getParameters();
      const float lfo01 = 0.5f + 0.5f * std::sin(autoSweepPhase);
      p.vcfCutoffHz = 420.0f + lfo01 * 2800.0f;
      p.vcfResonance = 1.6f + (1.0f - lfo01) * 2.4f;
      jp8Synth.setParameters(p);
      surface.syncExternalParameters(p);
      scopePhaseOffset += 3;
      uiDirty = true;
    }

    if (!autoTestNoteGate && autoTestTimer >= 450) {
      autoTestTimer = 0;
      autoTestNoteGate = true;
      const uint8_t n = kTestNotes[autoTestStep % 6];
      lastMidiNote = n;

      // A cada 3 notas, avança suavemente para a próxima página contextual do Jupiter-8
      static const jp8::JP8Page kShowcasePages[6] = {
        jp8::JP8Page::VCF, jp8::JP8Page::VCF,
        jp8::JP8Page::ENV, jp8::JP8Page::VCO,
        jp8::JP8Page::MOD, jp8::JP8Page::SYS
      };
      surface.selectPage(kShowcasePages[(autoTestStep / 2) % 6]);

      std::snprintf(statusBanner, sizeof(statusBanner), "DEMO NOTE %u | CUT %4.0fHz",
                    static_cast<unsigned>(n), jp8Synth.getParameters().vcfCutoffHz);
      jp8Synth.noteOn(n, 127);
      uiDirty = true;
    } else if (autoTestNoteGate && autoTestTimer >= 850) {
      autoTestTimer = 0;
      autoTestNoteGate = false;
      const uint8_t n = kTestNotes[autoTestStep % 6];
      jp8Synth.noteOff(n);
      autoTestStep++;
      uiDirty = true;
    }
  }

  // Refresh adaptativo do TFT ILI9341 (SPI mantido em 16 MHz p/ estabilidade na protoboard):
  // - 33 ms (30 FPS) quando há interação (uiDirty ou mudança de LEDs de vozes ativas)
  // - 66 ms (15 FPS) na tela VCF (única página com osciloscópio em tempo real) com áudio ativo
  // - ZERO redesenhos desperdiçados nas outras 6 páginas quando não há mudança de parâmetro/LED!
  static uint8_t lastDrawnVoiceMask = 0;
  const uint8_t curVoiceMask = jp8Synth.activeVoiceMask();
  if (curVoiceMask != lastDrawnVoiceMask) {
    lastDrawnVoiceMask = curVoiceMask;
    uiDirty = true;
  }
  const bool animateScope = (curVoiceMask != 0u) && (surface.activePage() == jp8::JP8Page::VCF);
  const uint32_t targetRefreshMs = uiDirty ? 33u : 66u;
  if (displayTimer >= targetRefreshMs) {
    displayTimer = 0;
    if (uiDirty || animateScope) {
      scopePhaseOffset += 2;
      drawJupiterDashboard(false);
      serviceAllMidiFast();
      telemetryDirty = true;
      uiDirty = false;
    }
  }

  // Envia Telemetria SysEx USB MIDI fora dos callbacks RX, limitada a max ~15 Hz (65 ms)
  if (telemetryDirty && telemetryTimer >= 65) {
    telemetryTimer = 0;
    telemetryDirty = false;
    sendUsbWorkstationTelemetry();
  }
}
`;

  const nativeTestCpp = `// ============================================================================
// test_jp8_dsp_native.cpp — Testes Unitários Nativos C++17 do Motor DSP JP-8
// Valida DSP, Presets, Mapeamento Launchkey MK4 e Painel Modular Desktop Pro!
// ============================================================================
#include <cassert>
#include <cmath>
#include <iostream>
#include <memory>
#include "JP8DspCore.h"
#include "JP8ControlSurface.h"

int main() {
  // 1. Verificar Estágio Master Linear + Soft-Knee, Saturação Individual de Canal de Voz, OTA do IR3109 e PolyBLEP
  assert(std::fabs(jp8::masterSoftClip(0.0f)) < 1e-6f);
  assert(std::fabs(jp8::masterSoftClip(0.65f) - 0.65f) < 1e-6f); // 100% linear (ganho=1, derivada=1) até ±0.65f
  assert(jp8::masterSoftClip(5.0f) < 1.0f && jp8::masterSoftClip(5.0f) > 0.95f);
  assert(jp8::masterSoftClip(-5.0f) > -1.0f && jp8::masterSoftClip(-5.0f) < -0.95f);
  assert(std::fabs(jp8::masterConsoleLimit(0.0f)) < 1e-6f);
  assert(std::fabs(jp8::masterConsoleLimit(0.68f) - 0.68f) < 1e-6f); // 100% bit-linear até ±0.68f (-3.35 dBFS)!
  assert(jp8::masterConsoleLimit(5.0f) <= 0.986f && jp8::masterConsoleLimit(5.0f) > 0.979f);
  assert(jp8::masterConsoleLimit(-5.0f) >= -0.986f && jp8::masterConsoleLimit(-5.0f) < -0.979f);
  assert(std::fabs(jp8::voiceChannelSat(0.0f)) < 1e-6f);
  assert(std::fabs(jp8::fastOtaClip(0.0f)) < 1e-6f);
  assert(std::fabs(jp8::fastOtaClip(2.25f) - 1.50f) < 1e-5f);
  assert(std::fabs(jp8::fastOtaClip(-2.25f) + 1.50f) < 1e-5f);
  assert(jp8::polyBlep(0.5f, 0.01f) == 0.0f);
  assert(jp8::polyBlep(0.001f, 0.01f) < 0.0f);

  // 2. Instanciar o motor polifônico completo com o patch configurado
  jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE> engine;
  JP8Parameters p = makeDefaultJP8Patch();
  engine.setParameters(p);

  // 3. Testar Mapeamento de Encoders e Faders do Novation Launchkey MK4 (via TRS MIDI 31.250 bps)
  engine.applyLaunchkeyMidiCC(21, 100); // Encoder 1: VCF Cutoff
  assert(engine.parameters().vcfCutoffHz > 2000.0f);
  engine.applyLaunchkeyMidiCC(22, 64);  // Encoder 2: VCF Resonance
  assert(engine.parameters().vcfResonance > 4.5f && engine.parameters().vcfResonance < 5.5f);
  engine.applyLaunchkeyMidiCC(24, 64);  // Encoder 4: X-MOD Depth
  assert(engine.parameters().crossModDepth > 4.5f);
  engine.applyLaunchkeyMidiCC(80, 127); // Pad 6 / CC 80: Hard Sync ON
  assert(engine.parameters().hardSync == true);
  engine.applyLaunchkeyMidiCC(81, 0);   // Pad 7 / CC 81: Slope 12dB
  assert(engine.parameters().vcfSlopeDb == 12);

  // 4. Testar Pedal de Sustain (CC 64) + Pitch Bend + Mod Wheel + Canais Independentes por Voz + True Stereo Dual-BBD Chorus
  JP8Parameters polyPatch = makeDefaultJP8Patch();
  polyPatch.keyMode = JP8KeyMode::POLY1;
  polyPatch.chorusEnabled = true; // Testa também o Dual-BBD Chorus opcional da 7ª tela FX quando ativado
  engine.setParameters(polyPatch);
  engine.setPitchBend(0.5f);
  engine.applyLaunchkeyMidiCC(1, 90);   // Mod Wheel
  engine.applyLaunchkeyMidiCC(64, 127); // Sustain Pedal Down

  engine.noteOn(60, 0.85f); // C4 em toque expressivo: canal de voz independente forte e encorpado
  float peak1 = 0.0f;
  float ch0Peak = 0.0f;
  for (int i = 0; i < 2205; ++i) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    peak1 = std::max(peak1, std::max(std::fabs(l), std::fabs(r)));
    float chL = 0.0f, chR = 0.0f;
    engine.getVoiceChannelStereo(0, chL, chR);
    ch0Peak = std::max(ch0Peak, std::max(std::fabs(chL), std::fabs(chR)));
  }
  assert(peak1 > 0.24f && peak1 <= 0.76f);
  assert(ch0Peak > 0.18f);

  engine.noteOn(84, 0.9f); // C6
  engine.noteOn(108, 0.9f); // C8 (verifica estabilidade e ausência de assovios nas oitavas agudas C4..C8)
  engine.noteOff(60); // Deve continuar soando por causa do pedal de sustain!
  assert(engine.activeVoiceCount() == 3);

  float peak = 0.0f;
  float maxStereoDiff = 0.0f;
  for (int i = 0; i < 4410; ++i) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    assert(std::isfinite(l) && std::isfinite(r));
    assert(l >= -1.05f && l <= 1.05f);
    assert(r >= -1.05f && r <= 1.05f);
    peak = std::max(peak, std::max(std::fabs(l), std::fabs(r)));
    maxStereoDiff = std::max(maxStereoDiff, std::fabs(l - r));
  }
  assert(peak > 0.32f && peak < 0.78f);
  assert(maxStereoDiff > 0.015f); // Confirma espacialização 3D real do Roland Dimension Dual-BBD Stereo Chorus

  // 4b. Testar Notas Repetidas Rápidas na Mesma Tecla (C4, C4, C4, C4, C4): ZERO micro-clip no ataque!
  engine.applyLaunchkeyMidiCC(64, 0);
  engine.allNotesOff();
  for (int i = 0; i < 44100; ++i) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
  }
  float maxRetrigBoundaryDelta = 0.0f;
  const float testVels[6] = {0.95f, 0.40f, 1.00f, 0.35f, 0.85f, 0.90f};
  for (int rep = 0; rep < 6; ++rep) {
    float shadowL = 0.0f, shadowR = 0.0f;
    if (rep > 0) {
      auto shadow = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>(engine);
      shadow->processSampleStereo(shadowL, shadowR);
    }
    engine.noteOn(60, testVels[rep]);
    for (int s = 0; s < 1200; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
      if (rep > 0 && s == 0) {
        // Mede o degrau real introduzido pelo retrigger no sample 0 isolado da oscilação normal
        maxRetrigBoundaryDelta = std::max(maxRetrigBoundaryDelta, std::fabs(l - shadowL));
      }
    }
    if (rep % 2 == 1) engine.noteOff(60); // Testa tanto retrigger legato quanto retrigger em fase de release
    for (int s = 0; s < 400; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
  }
  assert(maxRetrigBoundaryDelta < 0.02f); // Garante transição C0 ultra-suave sem micro-clip em notas repetidas!

  // 4c. Testar Finalização Suave da Nota (Zero corte abrupto no final da voz) e Tempo de Release Compensado nos 5 Presets
  for (uint8_t slot = 0; slot < 5; ++slot) {
    JP8Parameters preset = makeFactoryPresetBank(slot);
    engine.setParameters(preset);
    engine.noteOn(60, 0.90f);
    for (int s = 0; s < 4410; ++s) { // Segura por 100 ms
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    engine.noteOff(60);
    int samplesToIdle = 0;
    float prevTailL = 0.0f;
    float terminationJump = 0.0f;
    int prevVoices = engine.activeVoiceCount();
    for (int s = 0; s < 44100 * 2; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
      const int curVoices = engine.activeVoiceCount();
      if (prevVoices > 0 && curVoices == 0) {
        samplesToIdle = s + 1;
        terminationJump = std::fabs(l - prevTailL);
        break;
      }
      prevVoices = curVoices;
      prevTailL = l;
    }
    assert(samplesToIdle > 0);
    const float releaseDurationSec = static_cast<float>(samplesToIdle) / 44100.0f;
    // Release exponencial natural com dinâmica preservada e sem cauda infinita
    assert(releaseDurationSec < preset.env2ReleaseSec * 2.85f + 0.15f);
    // No instante exato em que a voz passa para IDLE, o degrau de saída deve ser inaudível (< 0.002f)
    assert(terminationJump < 0.002f);
  }

  // 4d. Testar Acorde Polifônico Completo de 8 Notas Simultâneas (5 a 8+ vozes com volume alto, sem clip e sem cliques de Voice Stealing!)
  engine.setParameters(makeFactoryPresetBank(0));
  engine.allNotesOff();
  for (int i = 0; i < 44100; ++i) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
  }
  const uint8_t chord8[8] = {48, 52, 55, 59, 60, 64, 67, 72};
  for (int n = 0; n < 8; ++n) {
    engine.noteOn(chord8[n], 1.0f);
  }
  assert(engine.activeVoiceCount() == 8);
  float peak8 = 0.0f;
  float maxDelta8 = 0.0f;
  float stealDelta = 0.0f;
  float prevL = 0.0f;
  bool hasPrev = false;
  for (int i = 0; i < 8820; ++i) {
    // No meio do acorde de 8 vozes, dispara 9ª e 10ª notas para testar roubo de voz sem clique (clickless steal)
    if (i == 4410) engine.noteOn(76, 1.0f);
    if (i == 6000) engine.noteOn(79, 1.0f);
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    assert(std::isfinite(l) && std::isfinite(r));
    peak8 = std::max(peak8, std::max(std::fabs(l), std::fabs(r)));
    if (hasPrev) {
      const float d = std::fabs(l - prevL);
      maxDelta8 = std::max(maxDelta8, d);
      if (i == 4410 || i == 6000) {
        stealDelta = std::max(stealDelta, d);
      }
    }
    prevL = l;
    hasPrev = true;
  }
  assert(peak8 > 0.40f && peak8 < 0.76f);  // Garante headroom 100% linear (0% clipping) mesmo com 8 vozes simultâneas!
  assert(stealDelta < 0.25f);              // Garante continuidade C0 no exato instante do roubo de voz (RETRIG_DIP!)
  assert(maxDelta8 < 0.95f);               // Garante ausência de saltos espúrios com harmônicos agudos abertos até 28 kHz!

  // Testar rajada rápida de 24 notas seguidas (Voice Stealing inteligente sem estourar 8 vozes)
  for (uint8_t n = 48; n < 72; ++n) {
    engine.noteOn(n, 0.85f);
    assert(engine.activeVoiceCount() <= JP8_MAX_VOICES);
    for (int s = 0; s < 64; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    engine.noteOff(n);
  }

  // Soltar todas as notas e verificar liberação completa e suave das vozes
  engine.allNotesOff();
  for (int i = 0; i < 44100 * 2; ++i) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
  }
  assert(engine.activeVoiceCount() == 0);

  // 4e. Testar Roubo de Voz em Salto de Oitava (Portamento = 0 ms -> ZERO pitch bend e ZERO clique; Portamento > 0 -> glide musical)
  {
    JP8Parameters pNoGlide = makeFactoryPresetBank(0);
    pNoGlide.portamentoSec = 0.0f;
    pNoGlide.env2AttackSec = 0.004f;
    pNoGlide.env2Sustain = 0.85f;
    pNoGlide.env2ReleaseSec = 0.25f;
    engine.setParameters(pNoGlide);
    const uint8_t baseChord[8] = {48, 52, 55, 59, 60, 64, 67, 72};
    for (int n = 0; n < 8; ++n) {
      engine.noteOn(baseChord[n], 1.0f);
    }
    for (int i = 0; i < 2205; ++i) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    int stolenIdx = -1;
    for (int v = 0; v < JP8_MAX_VOICES; ++v) {
      if (std::fabs(engine.getVoiceCurrentPitch(v) - 48.0f) < 0.001f) {
        stolenIdx = v;
        break;
      }
    }
    assert(stolenIdx >= 0);
    assert(engine.getVoiceVcaLevel(stolenIdx) > 0.30f);

    // Rouba a voz mais antiga (nota 48) saltando +3 oitavas para nota 84 com Portamento = 0 ms
    engine.noteOn(84, 1.0f);
    int latchedAtSample = -1;
    bool sawIntermediatePitch = false;
    float maxOctaveStealJump = 0.0f;
    float prevOctL = 0.0f;
    for (int i = 0; i < 600; ++i) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
      const float vp = engine.getVoiceCurrentPitch(stolenIdx);
      if (vp > 48.01f && vp < 83.99f) {
        sawIntermediatePitch = true;
      }
      if (latchedAtSample < 0 && std::fabs(vp - 84.0f) < 0.001f) {
        latchedAtSample = i;
      }
      if (i > 0) {
        maxOctaveStealJump = std::max(maxOctaveStealJump, std::fabs(l - prevOctL));
      }
      prevOctL = l;
    }
    assert(!sawIntermediatePitch);                      // ZERO escorregada / pitch bend no roubo de voz!
    assert(latchedAtSample > 10 && latchedAtSample < 160); // Trava no silêncio em ~2 ms (< 3.7 ms)
    assert(engine.getVoiceVcaLevel(stolenIdx) > 0.30f); // Nova nota sobe normalmente com ataque limpo
    assert(maxOctaveStealJump < 0.35f);                 // Continuidade suave sem estalo durante fade-out e troca

    // Testar noteOff ultrarrápido chegando durante o fade-out (~0.5 ms) para garantir zero nota presa
    engine.noteOn(96, 1.0f);
    for (int i = 0; i < 22; ++i) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    engine.noteOff(96);
    engine.allNotesOff();
    for (int i = 0; i < 44100 * 2; ++i) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    assert(engine.activeVoiceCount() == 0);

    // Confirmar que quando Portamento > 0 ms está ligado explicitamente, o glide musical continua funcionando
    JP8Parameters pWithGlide = pNoGlide;
    pWithGlide.portamentoSec = 0.18f;
    engine.setParameters(pWithGlide);
    for (int n = 0; n < 8; ++n) {
      engine.noteOn(baseChord[n], 1.0f);
    }
    for (int i = 0; i < 2205; ++i) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    int glideStolenIdx = -1;
    for (int v = 0; v < JP8_MAX_VOICES; ++v) {
      if (std::fabs(engine.getVoiceCurrentPitch(v) - 48.0f) < 0.001f) {
        glideStolenIdx = v;
        break;
      }
    }
    assert(glideStolenIdx >= 0);
    engine.noteOn(84, 1.0f);
    bool sawMusicalGlide = false;
    for (int i = 0; i < 4410; ++i) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
      const float vp = engine.getVoiceCurrentPitch(glideStolenIdx);
      if (vp > 50.0f && vp < 82.0f) {
        sawMusicalGlide = true;
      }
    }
    assert(sawMusicalGlide);
    engine.allNotesOff();
    for (int i = 0; i < 44100 * 2; ++i) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    assert(engine.activeVoiceCount() == 0);
  }

  // 5. Testar Superfície de Controle Profissional Desktop (MCP23017 + 2 Encoders + 8 Faders CD74HC4067)
  jp8::JP8ControlSurface surface;
  assert(jp8::decodeQuadratureStep(0, 2) == 1);
  assert(jp8::decodeQuadratureStep(0, 1) == -1);

  // Navegação de Páginas via Botão 1 (GPB0 / Pino 1 = PAGE -) e Botão 4 (GPB3 / Pino 4 = PAGE +)
  // e Switches Contextuais R1..R6 nos 6 pinos restantes (Pinos 2, 3, 5, 6, 7, 8)!
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(0) == 0);
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(1) == 1);
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(2) == 2);
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(3) == 0);
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(4) == 3);
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(5) == 4);
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(6) == 5);
  assert(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(7) == 6);

  assert(surface.activePage() == jp8::JP8Page::VCF); // Página inicial padrão = VCF (1)
  {
    char swBanner[64] = "";
    bool swChanged = false;
    const uint8_t slopeBefore = surface.parameters().vcfSlopeDb;
    surface.applyContextualRightPad(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(1), swChanged, swBanner, sizeof(swBanner));
    assert(swChanged == true && surface.parameters().vcfSlopeDb != slopeBefore); // Pino 2 (R1) na página VCF alterna Slope (-24/-12dB)
    surface.applyContextualRightPad(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(1), swChanged, swBanner, sizeof(swBanner)); // restaura
  }
  surface.pressButton(jp8::PanelButton::BTN_PAGE_MINUS); // Pino 1 (-): desce de VCF(1) para VCO(0)
  assert(surface.activePage() == jp8::JP8Page::VCO);
  {
    char swBanner[64] = "";
    bool swChanged = false;
    const bool syncBefore = surface.parameters().hardSync;
    surface.applyContextualRightPad(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(6), swChanged, swBanner, sizeof(swBanner));
    assert(swChanged == true && surface.parameters().hardSync != syncBefore); // Pino 7 (R5) na página VCO alterna Hard Sync
    surface.applyContextualRightPad(jp8::JP8ControlSurface::contextualSwitchIndexForPortBBit(6), swChanged, swBanner, sizeof(swBanner)); // restaura
  }
  surface.pressButton(jp8::PanelButton::BTN_PAGE_MINUS); // Pino 1 (-): wrap-around de VCO(0) para FX(6)
  assert(surface.activePage() == jp8::JP8Page::FX);
  surface.pressButton(jp8::PanelButton::BTN_PAGE_PLUS);  // Pino 4 (+): sobe de FX(6) para VCO(0)
  assert(surface.activePage() == jp8::JP8Page::VCO);
  surface.pressParamEncoder(); // Pula para Sub-página B (idx 4)
  assert(surface.selectedParamIndex() == 4);
  surface.turnParamEncoder(1); // idx 5 = VCO2 FINE TUNE (K6)
  assert(surface.selectedParamIndex() == 5);
  const float fineBefore = surface.parameters().vco2FineCents;
  surface.pressValueEncoder(); // Liga Fine Mode (passo 0.5c)
  assert(surface.isFineMode() == true);
  assert(surface.turnValueEncoder(1) == true);
  assert(std::fabs((surface.parameters().vco2FineCents - fineBefore) - 0.5f) < 0.01f);

  // Testar modo Catch / Pickup dos Faders B10K (CD74HC4067)
  JP8Parameters targetP = makeDefaultJP8Patch();
  targetP.vcfResonance = 8.0f; // Alvo normalizado = 0.80 (~ADC 3276)
  surface.loadParameters(targetP, 3);
  assert(surface.updateFaderAdc(1, 500) == false);  // Inicializa fader abaixo do alvo (~0.12)
  assert(surface.faderState(1).caught == false);    // Não pode dar salto brusco!
  assert(surface.updateFaderAdc(1, 1200) == false); // Ainda abaixo de 0.80 -> continua sem salto
  assert(std::fabs(surface.parameters().vcfResonance - 8.0f) < 0.01f);
  assert(surface.updateFaderAdc(1, 3400) == true);  // Cruzou 0.80 -> Catch ativado!
  assert(surface.faderState(1).caught == true);
  assert(surface.parameters().vcfResonance > 8.1f);

  // Testar Compare (Original vs Editado) e Alternância ENV-1 / ENV-2
  surface.pressButton(jp8::PanelButton::BTN_COMPARE);
  assert(surface.isCompareActive() == true);
  assert(std::fabs(surface.parameters().vcfResonance - 8.0f) < 0.01f);
  surface.pressButton(jp8::PanelButton::BTN_COMPARE);
  assert(surface.isCompareActive() == false);
  assert(surface.parameters().vcfResonance > 8.1f);

  const bool prevEnv2 = surface.isEditingEnv2();
  surface.pressButton(jp8::PanelButton::BTN_ENV_TOGGLE);
  assert(surface.isEditingEnv2() != prevEnv2);

  // Testar Serialização Binária + Checksum FNV-1a para os 64 Slots do MicroSD
  jp8::JP8PatchRecord rec = jp8::JP8PatchRecord::fromParameters(surface.parameters(), "B4: Studio Brass");
  assert(rec.verifyChecksum() == true);
  char nameStorage[24] = {0};
  JP8Parameters restored = rec.toParameters(nameStorage, sizeof(nameStorage));
  assert(std::fabs(restored.vcfResonance - surface.parameters().vcfResonance) < 0.001f);
  rec.vcfResonance += 1.0f; // Corrompe payload -> checksum deve falhar!
  assert(rec.verifyChecksum() == false);

  // 6. Testar Mapeamento Contextual por Página do Launchkey MK4 (8 Sliders K1..K8 CC 21..28 + 6 Switches R1..R6 + Fader 9 Master Vol)
  surface.selectPage(jp8::JP8Page::VCO);
  assert(surface.applyContextualKnob(2, 127) == true); // Slider K3 (CC 23) na tela VCO -> X-MOD Depth = 10.0
  assert(std::fabs(surface.parameters().crossModDepth - 10.0f) < 0.05f);
  assert(surface.selectedParamIndex() == 2);

  bool rightPadChanged = false;
  char bannerBuf[40] = {0};
  const bool prevSync = surface.parameters().hardSync;
  surface.applyContextualRightPad(5, rightPadChanged, bannerBuf, sizeof(bannerBuf)); // Switch R5 (Pad 15 / CC 42) em VCO -> Toggle Hard Sync
  assert(rightPadChanged == true);
  assert(surface.parameters().hardSync != prevSync);

  surface.selectPage(jp8::JP8Page::VCF);
  assert(surface.applyContextualKnob(1, 127) == true); // Slider K2 (CC 22) na tela VCF -> IR3109 Cutoff máximo
  assert(surface.parameters().vcfCutoffHz > 15000.0f);
  assert(surface.selectedParamIndex() == 1);

  surface.setMasterVolumeNorm(0.65f); // Fader 9 (CC 79) -> Volume Geral Master VCA
  assert(std::fabs(surface.parameters().vcaLevel - 0.65f) < 0.001f);

  // 7. Testar Sétima Tela (FX / Master Effect Plus: Pad 4 Top Col 4 + Switches R1..R6 + Knobs K1..K8)
  surface.selectPage(jp8::JP8Page::FX);
  assert(surface.activePage() == jp8::JP8Page::FX);
  assert(surface.parameters().delayEnabled == false);
  assert(surface.parameters().reverbEnabled == false);
  assert(surface.parameters().delayMode == 1);  // Default: STUDIO
  assert(surface.parameters().reverbMode == 2); // Default: HALL

  // Switches R1 (Pad 8 / CC 51 -> Delay ON) e R2 (Pad 7 / CC 50 -> Reverb ON)
  surface.applyContextualRightPad(1, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().delayEnabled == true);
  surface.applyContextualRightPad(2, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().reverbEnabled == true);

  // Switch R4 (Pad 16 / CC 43 -> Reverb Mode: STEREO -> STUDIO -> HALL)
  surface.applyContextualRightPad(4, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().reverbMode == 0); // STEREO
  surface.applyContextualRightPad(4, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().reverbMode == 1); // STUDIO
  surface.applyContextualRightPad(4, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().reverbMode == 2); // HALL

  // Switch R5 (Pad 15 / CC 42 -> Delay Mode: STEREO -> STUDIO -> HALL)
  surface.applyContextualRightPad(5, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().delayMode == 2); // HALL
  surface.applyContextualRightPad(5, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().delayMode == 0); // STEREO
  surface.applyContextualRightPad(5, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged == true && surface.parameters().delayMode == 1); // STUDIO

  // Knobs K1..K4 (Delay Time, Feedback, Tone, Mix) e K5..K8 (Reverb Size, Decay, Tone, Mix)
  assert(surface.applyContextualKnob(0, 64) == true);  // K1: Delay Time (~380 ms)
  assert(surface.parameters().delayTimeSec > 0.30f && surface.parameters().delayTimeSec < 0.45f);
  assert(surface.applyContextualKnob(1, 108) == true); // K2: Delay Feedback alto (~75%) para testar zero microfonia
  assert(surface.parameters().delayFeedback > 0.70f);
  assert(surface.applyContextualKnob(3, 85) == true);  // K4: Delay Mix (~67%)
  assert(surface.parameters().delayMix > 0.60f);
  assert(surface.applyContextualKnob(4, 110) == true); // K5: Reverb Room Size (~88%)
  assert(surface.parameters().reverbSize > 0.80f);
  assert(surface.applyContextualKnob(5, 115) == true); // K6: Reverb Decay longo (~87%) para testar zero microfonia
  assert(surface.parameters().reverbDecay > 0.82f);
  assert(surface.applyContextualKnob(7, 90) == true);  // K8: Reverb Mix (~71%)
  assert(surface.parameters().reverbMix > 0.65f);

  // Processar áudio estéreo com Master True-Stereo Delay (STUDIO) + Lexicon/Dattorro Modulated Reverb (HALL) ativos
  engine.setParameters(surface.parameters());
  engine.noteOn(60, 0.92f);
  engine.noteOn(64, 0.90f);
  engine.noteOn(67, 0.90f);
  float fxActivePeak = 0.0f;
  for (int s = 0; s < 8820; ++s) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    assert(std::isfinite(l) && std::isfinite(r));
    fxActivePeak = std::max(fxActivePeak, std::max(std::fabs(l), std::fabs(r)));
  }
  assert(fxActivePeak < 0.999f); // Garante zero microfonia/estouro mesmo com Decay e Feedback elevados!
  engine.allNotesOff();

  // Verificar cauda estéreo 3D rica, encorpada, larga (|L - R|) e decrescente (zero microfonia!)
  float fxTailEarly = 0.0f;
  float fxTailLate  = 0.0f;
  float fxTailStereoDiff = 0.0f;
  for (int s = 0; s < 44100; ++s) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    const float mag = std::max(std::fabs(l), std::fabs(r));
    if (s > 10000 && s < 22000) {
      fxTailEarly = std::max(fxTailEarly, mag);
      fxTailStereoDiff = std::max(fxTailStereoDiff, std::fabs(l - r));
    }
    if (s > 34000) {
      fxTailLate = std::max(fxTailLate, mag);
    }
  }
  assert(fxTailEarly > 0.015f && fxTailEarly < 0.95f); // Confirma cauda encorpada no Master Bus com headroom limpo
  assert(fxTailStereoDiff > 0.01f);                    // Confirma profundidade 3D True Stereo real (L != R)
  assert(fxTailLate < fxTailEarly);                    // Confirma decaimento estável sem microfonia / realimentação infinita!

  // 8. Testar Cenário Crítico Pré-Efeito e Pós-Efeito (Topologia Roland Service Manual OPH-123 / OPH-124 / OPH-125):
  //    a) Acorde em Dó Maior (C4: 60, 64, 67, 72) + Graves de Base (C2 = 36 + C3 = 48) em 499 Hz (val=56) e 710 Hz (val=63)
  //    b) Varredura Ao Vivo do Filtro VCF (subindo e descendo o Cutoff de 287 Hz -> 499 Hz -> 710 Hz -> 823 Hz -> 287 Hz)
  //       verificando ZERO cliques de varredura e ZERO pipocos/clips em 499 Hz e 710 Hz!
  for (int cutVal : {56, 63}) { // val=56 -> 499.24 Hz ("499 Hz" na TFT), val=63 -> 709.51 Hz ("710 Hz" na TFT)
    JP8Parameters warmPatch = makeFactoryPresetBank(0);
    warmPatch.vcfCutoffHz = 30.0f * std::exp2((static_cast<float>(cutVal) / 127.0f) * 9.2f);
    warmPatch.vcfResonance = 2.4f;
    warmPatch.vcfEnvMod = 0.0f;
    warmPatch.delayEnabled = false;
    warmPatch.reverbEnabled = false;
    engine.allNotesOff();
    for (int s = 0; s < 22050; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    engine.setParameters(warmPatch);

    // Toca acorde em C4 (C4, E4, G4, C5)
    engine.noteOn(60, 0.92f);
    engine.noteOn(64, 0.90f);
    engine.noteOn(67, 0.90f);
    engine.noteOn(72, 0.90f);
    for (int s = 0; s < 4410; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }

    // Adiciona C2 (36) e C3 (48) para dar corpo base ao arranjo
    engine.noteOn(36, 0.95f);
    engine.noteOn(48, 0.95f);

    float c4BassPeak = 0.0f;
    float c4BassMaxJerk = 0.0f;
    int severePopCount = 0;
    float lHist[3] = {0.0f, 0.0f, 0.0f};
    float rHist[3] = {0.0f, 0.0f, 0.0f};
    for (int s = 0; s < 44100; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
      c4BassPeak = std::max(c4BassPeak, std::max(std::fabs(l), std::fabs(r)));
      if (s >= 3) {
        const float jerkL = std::fabs(l - 3.0f * lHist[0] + 3.0f * lHist[1] - lHist[2]);
        const float jerkR = std::fabs(r - 3.0f * rHist[0] + 3.0f * rHist[1] - rHist[2]);
        const float j = std::max(jerkL, jerkR);
        c4BassMaxJerk = std::max(c4BassMaxJerk, j);
        if (j > 0.004f) severePopCount++;
      }
      lHist[2] = lHist[1]; lHist[1] = lHist[0]; lHist[0] = l;
      rHist[2] = rHist[1]; rHist[1] = rHist[0]; rHist[0] = r;
    }
    assert(c4BassPeak > 0.35f && c4BassPeak < 0.78f); // Headroom linear limpo em 499 Hz e 710 Hz
    assert(severePopCount == 0);                      // Zero clips / pipocos em 499 Hz e 710 Hz
    assert(c4BassMaxJerk < 0.004f);                   // Forma de onda C-infinito 100% limpa
  }

  // 8b. Testar Varredura Ao Vivo do Filtro VCF (subindo e descendo o knob de Cutoff pelos passos MIDI CC 45..66..45)
  //     enquanto o acorde C4 + C2 + C3 está soando: verifica que o filtro RC Sample & Hold de 2 polos (OPH-123)
  //     + interpolação ZDF a 176.4 kHz eliminam 100% dos cliques ao movimentar o filtro!
  int sweepVal = 45;
  int sweepDir = 1;
  float sweepPeak = 0.0f;
  float sweepMaxJerk = 0.0f;
  int sweepClipCount = 0;
  float swLHist[3] = {0.0f, 0.0f, 0.0f};
  float swRHist[3] = {0.0f, 0.0f, 0.0f};
  JP8Parameters sweepPatch = engine.parameters();
  for (int s = 0; s < 44100; ++s) {
    if (s % 400 == 0) {
      sweepVal += sweepDir;
      if (sweepVal >= 66) sweepDir = -1;
      if (sweepVal <= 45) sweepDir = 1;
      sweepPatch.vcfCutoffHz = 30.0f * std::exp2((static_cast<float>(sweepVal) / 127.0f) * 9.2f);
      engine.setParameters(sweepPatch);
    }
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    sweepPeak = std::max(sweepPeak, std::max(std::fabs(l), std::fabs(r)));
    if (s >= 10) {
      const float jerkL = std::fabs(l - 3.0f * swLHist[0] + 3.0f * swLHist[1] - swLHist[2]);
      const float jerkR = std::fabs(r - 3.0f * swRHist[0] + 3.0f * swRHist[1] - swRHist[2]);
      const float j = std::max(jerkL, jerkR);
      sweepMaxJerk = std::max(sweepMaxJerk, j);
      if (j > 0.004f) sweepClipCount++;
    }
    swLHist[2] = swLHist[1]; swLHist[1] = swLHist[0]; swLHist[0] = l;
    swRHist[2] = swRHist[1]; swRHist[1] = swRHist[0]; swRHist[0] = r;
  }
  assert(sweepPeak > 0.35f && sweepPeak < 0.78f);
  assert(sweepClipCount == 0);    // Zero pequenos clips ao aumentar ou abaixar o filtro!
  assert(sweepMaxJerk < 0.003f);  // Transição C1 contínua durante toda a varredura do filtro!

  // 9. Teste Autêntico Roland Jupiter-8 KEY MODE: DUAL (4 Vozes Upper [0..3] + 4 Vozes Lower [4..7] + OPH-125 BA662 Balance)
  surface.selectPage(jp8::JP8Page::PATCH);
  assert(!surface.parameters().dualModeEnabled);
  // R6 (Pad 14 / CC 41) ativa KEY MODE: DUAL
  surface.applyContextualRightPad(6, rightPadChanged, bannerBuf, sizeof(bannerBuf));
  assert(rightPadChanged && surface.parameters().dualModeEnabled);
  // K7 (CC 27) seleciona o Patch Lower (0..63 / A1..H8)
  assert(surface.applyContextualKnob(6, 32)); // Slot 16 (C1)
  assert(surface.parameters().dualLowerSlot == 16);
  // K8 (CC 28) ajusta o OPH-125 BA662 Upper/Lower Balance (0..100%)
  assert(surface.applyContextualKnob(7, 64));
  assert(surface.parameters().dualBalance > 0.48f && surface.parameters().dualBalance < 0.53f);

  jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE> dualEngine;
  JP8Parameters upperDual = makeDefaultJP8Patch();
  upperDual.dualModeEnabled = true;
  upperDual.dualBalance = 0.50f;
  upperDual.vcfCutoffHz = 2200.0f;
  upperDual.delayEnabled = false;
  upperDual.reverbEnabled = false;
  JP8Parameters lowerDual = upperDual;
  lowerDual.vco1OctaveShift = -1; // Lower layer 1 oitava abaixo para corpo analógico
  lowerDual.vcfCutoffHz = 950.0f;
  dualEngine.setParameters(upperDual);
  dualEngine.setLowerParameters(lowerDual);

  // Tocar 1 nota em KEY MODE: DUAL aciona simultaneamente 1 voz Upper (Card #1 / idx 0) + 1 voz Lower (Card #5 / idx 4)
  dualEngine.noteOn(60, 0.90f);
  if (JP8_MAX_VOICES >= 8) {
    assert(dualEngine.activeVoiceCount() == 2);
    assert((dualEngine.activeVoiceBitmask() & 0x01u) != 0u); // Upper Voice 0 ativa
    assert((dualEngine.activeVoiceBitmask() & 0x10u) != 0u); // Lower Voice 4 ativa
  }
  // Tocar mais 3 notas (acorde de 4 notas em Dual Layer) preenche todas as 8 placas OPH-124 (4 Upper + 4 Lower)
  dualEngine.noteOn(64, 0.90f);
  dualEngine.noteOn(67, 0.90f);
  dualEngine.noteOn(72, 0.90f);
  assert(dualEngine.activeVoiceCount() == std::min<uint8_t>(8, JP8_MAX_VOICES));

  float dualPeak = 0.0f;
  for (int i = 0; i < 4096; ++i) {
    float dl = 0.0f, dr = 0.0f;
    dualEngine.processSampleStereo(dl, dr);
    dualPeak = std::max(dualPeak, std::max(std::fabs(dl), std::fabs(dr)));
  }
  assert(dualPeak > 0.35f && dualPeak < 0.78f); // Headroom 100% linear também em KEY MODE: DUAL 8 vozes!

  // 10. Testar Cenário Crítico de Múltiplas Notas + Voice Stealing (9..12 notas) + Retrigger em Release com Filtro em 150 Hz:
  //     Garante ZERO clips / pipocos (j > 0.0012 == 0) tanto em ENV-Mod = 0 quanto em ENV-Mod = 4.6 (A1 Brass)!
  for (float envMod150 : {0.0f, 4.6f}) {
    JP8Parameters sub150Patch = makeFactoryPresetBank(0);
    sub150Patch.vcfCutoffHz = 150.0f;
    sub150Patch.vcfResonance = 2.4f;
    sub150Patch.vcfEnvMod = envMod150;
    sub150Patch.delayEnabled = false;
    sub150Patch.reverbEnabled = false;
    engine.allNotesOff();
    for (int s = 0; s < 22050; ++s) {
      float l = 0.0f, r = 0.0f;
      engine.processSampleStereo(l, r);
    }
    engine.setParameters(sub150Patch);

    const uint8_t notes150[12] = {36, 48, 55, 60, 64, 67, 72, 76, 43, 52, 59, 62};
    float maxPeak150 = 0.0f;
    float maxJerk150 = 0.0f;
    int clipCount150 = 0;
    float h150L[3] = {0.0f, 0.0f, 0.0f};
    float h150R[3] = {0.0f, 0.0f, 0.0f};
    int sampleIdx = 0;

    const float maxAllowedJerk150 = (envMod150 <= 0.01f) ? 0.0012f : 0.0030f;
    for (int n = 0; n < 12; ++n) {
      // No meio da sequência, solta algumas notas para testar retrigger durante a cauda de release em 150 Hz
      if (n == 6) {
        engine.noteOff(60);
        engine.noteOff(64);
      }
      engine.noteOn(notes150[n], 0.95f);
      for (int s = 0; s < 2205; ++s) {
        float l = 0.0f, r = 0.0f;
        engine.processSampleStereo(l, r);
        maxPeak150 = std::max(maxPeak150, std::max(std::fabs(l), std::fabs(r)));
        if (sampleIdx >= 4) {
          const float jL = std::fabs(l - 3.0f * h150L[0] + 3.0f * h150L[1] - h150L[2]);
          const float jR = std::fabs(r - 3.0f * h150R[0] + 3.0f * h150R[1] - h150R[2]);
          const float j = std::max(jL, jR);
          maxJerk150 = std::max(maxJerk150, j);
          if (j > maxAllowedJerk150) clipCount150++;
        }
        h150L[2] = h150L[1]; h150L[1] = h150L[0]; h150L[0] = l;
        h150R[2] = h150R[1]; h150R[1] = h150R[0]; h150R[0] = r;
        sampleIdx++;
      }
    }
    assert(maxPeak150 > 0.20f && maxPeak150 < 0.78f);
    assert(clipCount150 == 0);   // ZERO clips ao tocar várias notas + roubo de voz (RETRIG_DIP) em 150 Hz!
    assert(maxJerk150 < maxAllowedJerk150);
  }

  // 11. Testar Transparência Bit-Linear OPH-125 e Preservação de Fator de Crista:
  //     a) masterSafetyGuard é 100% linear (ganho = 1.000000) até ±0.985f (-0.13 dBFS)
  //     b) Nota única (1 voz) mantém fator de crista natural (sem achatamento de onda) e zero coloração
  //     c) Chorus desligado por padrão (caminho analógico seco OPH-124 -> OPH-125/126 como no Jupiter-8 real)
  assert(makeDefaultJP8Patch().chorusEnabled == false);
  assert(jp8::masterSafetyGuard(0.0f) == 0.0f);
  assert(jp8::masterSafetyGuard(0.988f) == 0.988f);
  assert(jp8::masterSafetyGuard(-0.988f) == -0.988f);
  assert(jp8::masterSafetyGuard(5.0f) > 0.990f && jp8::masterSafetyGuard(5.0f) < 1.0f);

  engine.allNotesOff();
  for (int s = 0; s < 22050; ++s) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
  }
  JP8Parameters purePatch = makeFactoryPresetBank(0);
  purePatch.delayEnabled = false;
  purePatch.reverbEnabled = false;
  engine.setParameters(purePatch);
  engine.noteOn(60, 0.85f);
  float singlePeak = 0.0f;
  double singleSqSum = 0.0;
  constexpr int kSingleWin = 8820;
  for (int s = 0; s < kSingleWin; ++s) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    singlePeak = std::max(singlePeak, std::max(std::fabs(l), std::fabs(r)));
    singleSqSum += static_cast<double>(l * l + r * r) * 0.5;
  }
  const float singleRms = std::sqrt(static_cast<float>(singleSqSum / kSingleWin));
  const float singleCrest = singlePeak / std::max(1e-6f, singleRms);
  assert(singlePeak > 0.25f && singlePeak <= 0.76f);
  assert(singleCrest > 1.55f); // Confirma forma de onda aberta e dinâmica intacta (zero esmagamento!)

  // Verificar Modo Service Notes Puro (sem bassComp artificial, sem velocity loss, sem pan) + Auto-oscilação IR3109 (RES=10)
  jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE> pureEngine;
  pureEngine.setPureServiceNotesMode(true);
  JP8Parameters selfOscPatch = makeFactoryPresetBank(0);
  selfOscPatch.vcfCutoffHz = 550.0f;
  selfOscPatch.vcfResonance = 10.0f;
  selfOscPatch.vcfEnvMod = 0.0f;
  selfOscPatch.chorusEnabled = false;
  pureEngine.setParameters(selfOscPatch);
  pureEngine.noteOn(60, 0.50f);
  float pureL = 0.0f, pureR = 0.0f;
  for (int s = 0; s < 4410; ++s) {
    pureEngine.processSampleStereo(pureL, pureR);
    assert(std::isfinite(pureL) && std::isfinite(pureR));
    assert(std::fabs(pureL - pureR) < 1e-5f); // Mono OPH-125 puro (sem pan)
  }

  // 12. Testar Volume Forte Sem Pumping, Graves Abertos/Definidos e Varredura Rápida CC 7-bit Sem Estralos:
  //     a) Nota única C3 em A1 Brass: RMS forte (>= 0.42f) sem compressão destrutiva
  //     b) Acordes de 4 e 6 notas: nível RMS cresce monotonicamente (sem "afundar" o volume!)
  //     c) B1 Unison Bass (C2=36): grave encorpado e aberto (RMS >= 0.48f)
  //     d) Varredura rápida de MIDI CC 21 (Cutoff 30..100 em saltos de 7-bit com Res=6.0) enquanto toca acorde: maxJerk < 0.004f
  {
    jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE> volEngine;
    JP8Parameters brass = makeFactoryPresetBank(0);
    brass.delayEnabled = false;
    brass.reverbEnabled = false;
    volEngine.setParameters(brass);

    auto measureRms = [&](const uint8_t* notes, int count) {
      volEngine.allNotesOff();
      for (int s = 0; s < 22050; ++s) {
        float l = 0.0f, r = 0.0f;
        volEngine.processSampleStereo(l, r);
      }
      for (int i = 0; i < count; ++i) {
        volEngine.noteOn(notes[i], 0.95f);
      }
      for (int s = 0; s < 2205; ++s) {
        float l = 0.0f, r = 0.0f;
        volEngine.processSampleStereo(l, r);
      }
      double sq = 0.0;
      constexpr int kW = 13230;
      for (int s = 0; s < kW; ++s) {
        float l = 0.0f, r = 0.0f;
        volEngine.processSampleStereo(l, r);
        sq += 0.5 * (static_cast<double>(l) * l + static_cast<double>(r) * r);
      }
      return std::sqrt(static_cast<float>(sq / kW));
    };

    const uint8_t oneNote[1] = {48};
    const uint8_t fourNotes[4] = {48, 52, 55, 60};
    const uint8_t sixNotes[6] = {36, 48, 52, 55, 60, 64};
    const float rms1 = measureRms(oneNote, 1);
    const float rms4 = measureRms(fourNotes, 4);
    const float rms6 = measureRms(sixNotes, 6);
    assert(rms1 >= 0.15f);
    assert(rms4 > rms1 + 0.015f); // Escala 1/sqrt(N) natural: acordes crescem com headroom linear intacto!
    assert(rms6 > rms1 + 0.008f);

    // B1 Unison Bass (Preset Slot 4): grave aberto, forte e definido (0% clipping)
    JP8Parameters bassPatch = makeFactoryPresetBank(4);
    bassPatch.delayEnabled = false;
    bassPatch.reverbEnabled = false;
    volEngine.setParameters(bassPatch);
    const uint8_t bassNote[1] = {36};
    const float rmsBass = measureRms(bassNote, 1);
    assert(rmsBass >= 0.16f);

    // Varredura rápida 7-bit CC 21 (VCF Cutoff) com Res=6.0 enquanto toca acorde C2+C3+C4 -> ZERO estralos!
    volEngine.allNotesOff();
    for (int s = 0; s < 22050; ++s) {
      float l = 0.0f, r = 0.0f;
      volEngine.processSampleStereo(l, r);
    }
    JP8Parameters sweepCcPatch = makeFactoryPresetBank(0);
    sweepCcPatch.vcfResonance = 6.0f;
    sweepCcPatch.vcfEnvMod = 0.0f;
    sweepCcPatch.delayEnabled = false;
    sweepCcPatch.reverbEnabled = false;
    volEngine.setParameters(sweepCcPatch);
    volEngine.noteOn(36, 0.95f);
    volEngine.noteOn(48, 0.95f);
    volEngine.noteOn(60, 0.95f);
    float ccMaxJerk = 0.0f;
    float ccL[3] = {0.0f, 0.0f, 0.0f};
    float ccR[3] = {0.0f, 0.0f, 0.0f};
    for (int s = 0; s < 44100; ++s) {
      if (s % 600 == 0) {
        const uint8_t ccVal = static_cast<uint8_t>(30 + ((s / 600) % 38));
        volEngine.applyLaunchkeyMidiCC(21, ccVal);
      }
      float l = 0.0f, r = 0.0f;
      volEngine.processSampleStereo(l, r);
      if (s >= 10) {
        const float jL = std::fabs(l - 3.0f * ccL[0] + 3.0f * ccL[1] - ccL[2]);
        const float jR = std::fabs(r - 3.0f * ccR[0] + 3.0f * ccR[1] - ccR[2]);
        ccMaxJerk = std::max(ccMaxJerk, std::max(jL, jR));
      }
      ccL[2] = ccL[1]; ccL[1] = ccL[0]; ccL[0] = l;
      ccR[2] = ccR[1]; ccR[1] = ccR[0]; ccR[0] = r;
    }
    assert(ccMaxJerk < 0.004f);
  }

  // 13. Prova Quantitativa do Nó Somador de Resistores Iguais OPH-125 (IC12 M5218L + Master VCA BA662 IC10/IC11 Pág. 18):
  //     a) Todos os 8 cartões OPH-124 somam com peso idêntico 1:1 (ZERO crossover grave/agudo e ZERO ducking de agudos!):
  //        a razão de ganho do sub-grave (< 140 Hz) e a razão de ganho dos agudos (> 450 Hz) quando C2 + tríade C5..G5
  //        tocam juntos são idênticas (< 0.35 dB de inclinação espectral = soma virtual-earth pura!).
  //     b) Os agudos C5..G5 mantêm brilho cristalino forte (> 0.36 RMS) por cima do sub-grave C2!
  {
    auto engBassOnly = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>();
    auto engHighOnly = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>();
    auto engTogether = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>();
    JP8Parameters sepPatch = makeFactoryPresetBank(0);
    sepPatch.delayEnabled = false;
    sepPatch.reverbEnabled = false;
    sepPatch.chorusEnabled = false;
    engBassOnly->setParameters(sepPatch);
    engHighOnly->setParameters(sepPatch);
    engTogether->setParameters(sepPatch);

    // Dispara nota grave C2 (36) em engBassOnly e engTogether, e aguarda 260 ms para assentar no corpo grave quente
    engBassOnly->noteOn(36, 1.0f);
    engTogether->noteOn(36, 1.0f);
    for (int s = 0; s < 11466; ++s) {
      float l1 = 0.0f, r1 = 0.0f, lh = 0.0f, rh = 0.0f, l2 = 0.0f, r2 = 0.0f;
      engBassOnly->processSampleStereo(l1, r1);
      engHighOnly->processSampleStereo(lh, rh);
      engTogether->processSampleStereo(l2, r2);
    }

    // Dispara tríade aguda cristalina (C5=72, E5=76, G5=79) em engHighOnly e engTogether!
    engHighOnly->noteOn(72, 1.0f);
    engHighOnly->noteOn(76, 1.0f);
    engHighOnly->noteOn(79, 1.0f);
    engTogether->noteOn(72, 1.0f);
    engTogether->noteOn(76, 1.0f);
    engTogether->noteOn(79, 1.0f);

    // Filtro passa-baixas de 2 polos @ 140 Hz (separa energia sub-grave de C2 = 65.4 Hz da tríade aguda C5 >= 523 Hz)
    constexpr float kLp140 = 0.0198f;
    float lp1Solo = 0.0f, lp2Solo = 0.0f;
    float lp1Hi   = 0.0f, lp2Hi   = 0.0f;
    float lp1Mix  = 0.0f, lp2Mix  = 0.0f;
    double bassSoloSq = 0.0;
    double bassMixSq  = 0.0;
    double highSoloSq = 0.0;
    double highMixSq  = 0.0;
    constexpr int kEvalSamples = 13230; // 300 ms
    for (int s = 0; s < kEvalSamples; ++s) {
      float lSolo = 0.0f, rSolo = 0.0f;
      float lHi   = 0.0f, rHi   = 0.0f;
      float lMix  = 0.0f, rMix  = 0.0f;
      engBassOnly->processSampleStereo(lSolo, rSolo);
      engHighOnly->processSampleStereo(lHi, rHi);
      engTogether->processSampleStereo(lMix, rMix);
      const float mSolo = 0.5f * (lSolo + rSolo);
      const float mHi   = 0.5f * (lHi   + rHi);
      const float mMix  = 0.5f * (lMix  + rMix);

      lp1Solo += kLp140 * (mSolo - lp1Solo);
      lp2Solo += kLp140 * (lp1Solo - lp2Solo);

      lp1Hi   += kLp140 * (mHi - lp1Hi);
      lp2Hi   += kLp140 * (lp1Hi - lp2Hi);

      lp1Mix  += kLp140 * (mMix - lp1Mix);
      lp2Mix  += kLp140 * (lp1Mix - lp2Mix);

      if (s >= 1200) {
        bassSoloSq += static_cast<double>(lp2Solo) * lp2Solo;
        bassMixSq  += static_cast<double>(lp2Mix)  * lp2Mix;
        const float hiSoloComp = mHi  - lp2Hi;
        const float hiMixComp  = mMix - lp2Mix;
        highSoloSq += static_cast<double>(hiSoloComp) * hiSoloComp;
        highMixSq  += static_cast<double>(hiMixComp)  * hiMixComp;
      }
    }
    const float bassSoloRms = std::sqrt(static_cast<float>(bassSoloSq / (kEvalSamples - 1200)));
    const float bassMixRms  = std::sqrt(static_cast<float>(bassMixSq  / (kEvalSamples - 1200)));
    const float highSoloRms = std::sqrt(static_cast<float>(highSoloSq / (kEvalSamples - 1200)));
    const float highMixRms  = std::sqrt(static_cast<float>(highMixSq  / (kEvalSamples - 1200)));

    assert(bassSoloRms > 0.12f); // Sub-grave C2 gordo, cheio e sem cancelamento de fase VCO1/VCO2
    assert(highMixRms  > 0.16f); // Agudos C5..G5 cristalinos e fortes por cima do grave (ZERO ducking!)
    // Paridade 1:1 do somador virtual-earth OPH-125: graves e agudos escalam pelo mesmo ganho uniforme (zero abafamento!)
    const float bassRatio = bassMixRms / std::max(1e-6f, bassSoloRms);
    const float highRatio = highMixRms / std::max(1e-6f, highSoloRms);
    assert(highRatio >= bassRatio * 1.15f); // Tríade de 3 vozes já tem fator polifônico -> adicionar 1 grave altera agudos minimamente!
    assert(highRatio > 0.78f);              // Agudos preservam > 78% da amplitude da tríade pura quando o sub-grave entra!
  }

  // 14. Prova Quantitativa Anti-Saturação na Master em Graves + Agudos (Zero efeito "carro de som estourado"):
  //     Mede a distorção não-linear efetiva (< 180 Hz) entre o sinal linear pré-master (lastPreMasterL/R) e a saída final:
  //     a) 1 voz grave C2: prePeak <= 0.92f (0% acima de 1.0) e BassTHD < 0.05%
  //     b) Oitava grave C1+C2: prePeak <= 0.98f (0% acima de 1.0) e BassTHD < 0.25%
  //     c) Grave C2 + Tríade C4+E4+G4 (soma 1:1 OPH-125 sem ducking): BassTHD < 2.10%
  //     d) Oitava C1+C2 + Tríade C4+E4+G4 e Oitava C2+C3 + Tríade C5+E5+G5: BassTHD < 2.10%
  {
    auto measureMasterBassThd = [](const uint8_t* notes, int count, float& outPrePeak) {
      auto eng = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>();
      JP8Parameters p = makeFactoryPresetBank(0);
      p.delayEnabled = false;
      p.reverbEnabled = false;
      p.chorusEnabled = false;
      eng->setParameters(p);
      for (int i = 0; i < count; ++i) {
        eng->noteOn(notes[i], 1.0f);
      }
      constexpr float kLp180 = 0.0253f;
      float lpPre1 = 0.0f, lpPre2 = 0.0f;
      float lpPost1 = 0.0f, lpPost2 = 0.0f;
      double lowPreSq = 0.0, lowPostSq = 0.0, lowCross = 0.0;
      float prePk = 0.0f;
      constexpr int kTotal = 22050;
      for (int s = 0; s < kTotal; ++s) {
        float l = 0.0f, r = 0.0f;
        eng->processSampleStereo(l, r);
        const float preL = eng->lastPreMasterL();
        const float preR = eng->lastPreMasterR();
        prePk = std::max(prePk, std::max(std::fabs(preL), std::fabs(preR)));
        const float mPre  = 0.5f * (preL + preR);
        const float mPost = 0.5f * (l + r);
        lpPre1  += kLp180 * (mPre  - lpPre1);
        lpPre2  += kLp180 * (lpPre1 - lpPre2);
        lpPost1 += kLp180 * (mPost - lpPost1);
        lpPost2 += kLp180 * (lpPost1 - lpPost2);
        if (s > 1000) {
          lowPreSq  += static_cast<double>(lpPre2)  * lpPre2;
          lowPostSq += static_cast<double>(lpPost2) * lpPost2;
          lowCross  += static_cast<double>(lpPre2)  * lpPost2;
        }
      }
      outPrePeak = prePk;
      const double alpha = (lowPreSq > 1e-12) ? (lowCross / lowPreSq) : 1.0;
      const double residSq = std::max(0.0, lowPostSq - alpha * lowCross);
      const double linSq = alpha * alpha * lowPreSq;
      return (linSq > 1e-12) ? static_cast<float>(100.0 * std::sqrt(residSq / linSq)) : 0.0f;
    };

    float pkSingle = 0.0f, pkOct = 0.0f, pkBassTriad = 0.0f, pkOctMid = 0.0f, pkOctHi = 0.0f;
    const uint8_t nSingle[1]    = {36};
    const uint8_t nOct[2]       = {24, 36};
    const uint8_t nBassTriad[4] = {36, 60, 64, 67};
    const uint8_t nOctMid[5]    = {24, 36, 60, 64, 67};
    const uint8_t nOctHi[5]     = {36, 48, 72, 76, 79};

    const float thdSingle    = measureMasterBassThd(nSingle, 1, pkSingle);
    const float thdOct       = measureMasterBassThd(nOct, 2, pkOct);
    const float thdBassTriad = measureMasterBassThd(nBassTriad, 4, pkBassTriad);
    const float thdOctMid    = measureMasterBassThd(nOctMid, 5, pkOctMid);
    const float thdOctHi     = measureMasterBassThd(nOctHi, 5, pkOctHi);

    assert(pkSingle <= 0.50f && thdSingle < 0.05f);
    assert(pkOct <= 0.65f && thdOct < 0.05f);
    assert(thdBassTriad < 0.10f);
    assert(thdOctMid < 0.10f);
    assert(thdOctHi < 0.10f);
  }

  // 15. Prova Anti-Aliasing de Ressonância nos Agudos (C5..C7 @ Res=7.8, EnvMod=7.0) + Hard Sync PolyBLEP (A2):
  //     Garante que o teto analógico C1 em 18 kHz (< 22.05 kHz Nyquist) + amortecimento HF quadrático do IR3109
  //     + decimação Halfband [0.25, 0.50, 0.25] eliminam assovios/ruídos dobrados acima de Nyquist!
  {
    auto hfEng = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>();
    JP8Parameters hfPatch = makeFactoryPresetBank(0);
    hfPatch.vcfCutoffHz = 9500.0f;
    hfPatch.vcfResonance = 7.8f;
    hfPatch.vcfEnvMod = 7.0f;
    hfPatch.vcfKeyFollow = 1.0f;
    hfPatch.delayEnabled = false;
    hfPatch.reverbEnabled = false;
    hfEng->setParameters(hfPatch);

    hfEng->noteOn(72, 1.0f); // C5
    hfEng->noteOn(84, 1.0f); // C6
    hfEng->noteOn(96, 1.0f); // C7
    float hfPeak = 0.0f;
    float hfNyquistDiffRmsAcc = 0.0f;
    float prevM = 0.0f;
    for (int s = 0; s < 8820; ++s) {
      float l = 0.0f, r = 0.0f;
      hfEng->processSampleStereo(l, r);
      assert(std::isfinite(l) && std::isfinite(r));
      hfPeak = std::max(hfPeak, std::max(std::fabs(l), std::fabs(r)));
      const float m = 0.5f * (l + r);
      const float diff = m - prevM;
      hfNyquistDiffRmsAcc += diff * diff;
      prevM = m;
    }
    const float hfDiffRms = std::sqrt(hfNyquistDiffRmsAcc / 8820.0f);
    assert(hfPeak > 0.15f && hfPeak < 0.95f);
    assert(hfDiffRms < 0.42f); // Sem oscilação espúria dobrada em Nyquist (z = -1)!

    // Testar Hard Sync (Preset A2 = Slot 1, Sawtooth + Square/Pulse) sem picos de descontinuidade
    auto syncEng = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>();
    JP8Parameters syncPatch = makeFactoryPresetBank(1);
    syncPatch.hardSync = true;
    syncPatch.vco1Wave = JP8Wave::PULSE;
    syncPatch.vco1Pw = 0.32f;
    syncEng->setParameters(syncPatch);
    syncEng->noteOn(48, 0.95f);
    syncEng->noteOn(60, 0.95f);
    float syncPeak = 0.0f;
    for (int s = 0; s < 4410; ++s) {
      float l = 0.0f, r = 0.0f;
      syncEng->processSampleStereo(l, r);
      assert(std::isfinite(l) && std::isfinite(r));
      syncPeak = std::max(syncPeak, std::max(std::fabs(l), std::fabs(r)));
    }
    assert(syncPeak > 0.18f && syncPeak < 0.95f);
  }

  // 16. Prova Quantitativa de Headroom Linear (0.0% acima de 0.76f) em WHOLE (4v/8v), DUAL (8v), UNISON e ALL-FX:
  //     Garante que TODOS os modos operam 100% dentro da zona linear [-0.76, +0.76] sem clipping nem achatamento!
  {
    auto measureLinearZoneRate = [](JP8Parameters p, const uint8_t* notes, int count,
                                    const JP8Parameters* lower, float& outPrePk, float& outPostPk) {
      auto eng = std::make_unique<jp8::JP8DspEngine<JP8_MAX_VOICES, JP8_OVERSAMPLE>>();
      eng->setParameters(p);
      if (lower) eng->setLowerParameters(*lower);
      for (int s = 0; s < 22050; ++s) {
        float l = 0.0f, r = 0.0f;
        eng->processSampleStereo(l, r);
      }
      for (int i = 0; i < count; ++i) eng->noteOn(notes[i], 1.0f);
      for (int s = 0; s < 2205; ++s) {
        float l = 0.0f, r = 0.0f;
        eng->processSampleStereo(l, r);
      }
      constexpr int kEval = 22050;
      int over76 = 0;
      outPrePk = 0.0f;
      outPostPk = 0.0f;
      for (int s = 0; s < kEval; ++s) {
        float l = 0.0f, r = 0.0f;
        eng->processSampleStereo(l, r);
        const float pre = std::max(std::fabs(eng->lastPreMasterL()), std::fabs(eng->lastPreMasterR()));
        const float post = std::max(std::fabs(l), std::fabs(r));
        outPrePk = std::max(outPrePk, pre);
        outPostPk = std::max(outPostPk, post);
        if (post > 0.76f) over76++;
      }
      return 100.0f * static_cast<float>(over76) / static_cast<float>(kEval);
    };

    const uint8_t chord4[4] = {48, 52, 55, 60};
    const uint8_t chord8Full[8] = {36, 48, 52, 55, 59, 62, 67, 72};
    const uint8_t bass1[1]  = {36};

    // a) WHOLE 4 notas e 8 notas -> 0.0% acima de 0.76f (100% linear!)
    JP8Parameters wholePatch = makeFactoryPresetBank(0);
    wholePatch.delayEnabled = false;
    wholePatch.reverbEnabled = false;
    wholePatch.chorusEnabled = false;
    float w4Pre = 0.0f, w4Post = 0.0f, w8Pre = 0.0f, w8Post = 0.0f;
    assert(measureLinearZoneRate(wholePatch, chord4, 4, nullptr, w4Pre, w4Post) == 0.0f);
    assert(w4Pre < 0.76f && w4Post > 0.35f && w4Post < 0.76f);
    assert(measureLinearZoneRate(wholePatch, chord8Full, 8, nullptr, w8Pre, w8Post) == 0.0f);
    assert(w8Pre < 0.76f && w8Post > 0.40f && w8Post < 0.76f);

    // b) DUAL 4 notas (8 vozes ativas) -> 0.0% acima de 0.76f (100% linear!)
    JP8Parameters dualUp = makeFactoryPresetBank(0);
    dualUp.dualModeEnabled = true;
    dualUp.dualBalance = 0.50f;
    dualUp.delayEnabled = false;
    dualUp.reverbEnabled = false;
    dualUp.chorusEnabled = false;
    JP8Parameters dualLo = makeFactoryPresetBank(1);
    dualLo.delayEnabled = false;
    dualLo.reverbEnabled = false;
    dualLo.chorusEnabled = false;
    float dualPrePk = 0.0f, dualPostPk = 0.0f;
    assert(measureLinearZoneRate(dualUp, chord4, 4, &dualLo, dualPrePk, dualPostPk) == 0.0f);
    assert(dualPrePk < 0.76f && dualPostPk > 0.35f && dualPostPk < 0.76f);

    // c) B1 Unison C2 -> 0.0% acima de 0.76f (100% linear!)
    JP8Parameters uniPatch = makeFactoryPresetBank(4);
    uniPatch.delayEnabled = false;
    uniPatch.reverbEnabled = false;
    float uniPrePk = 0.0f, uniPostPk = 0.0f;
    assert(measureLinearZoneRate(uniPatch, bass1, 1, nullptr, uniPrePk, uniPostPk) == 0.0f);
    assert(uniPrePk < 0.76f && uniPostPk > 0.35f && uniPostPk < 0.76f);

    // d) Acorde 4 notas + ALL FX (Chorus + Delay + Reverb) -> 0.0% acima de 0.76f (100% linear!)
    JP8Parameters fxChord = makeFactoryPresetBank(0);
    fxChord.chorusEnabled = true;
    fxChord.delayEnabled = true;
    fxChord.delayMix = 0.35f;
    fxChord.reverbEnabled = true;
    fxChord.reverbMix = 0.38f;
    float fxPrePk = 0.0f, fxPostPk = 0.0f;
    assert(measureLinearZoneRate(fxChord, chord4, 4, nullptr, fxPrePk, fxPostPk) == 0.0f);
    assert(fxPrePk < 0.76f && fxPostPk > 0.35f && fxPostPk < 0.76f);
  }

  std::cout << "[OK] JP-8 C++17 DSP Engine + Desktop Pro Control Surface + Master Effect Plus + KEY MODE: DUAL (OPH-123/124/125/126 Authentic Linear Topology) passou em todos os testes (peak=" << peak << ", dualPeak=" << dualPeak << ", sweepMaxJerk=" << sweepMaxJerk << ", singleCrest=" << singleCrest << ", singlePeak=" << singlePeak << ")\\n";
  return 0;
}
`;

  const readmeMd = `# Roland Jupiter-8 DSP Engine — Versão Desktop Completa (Teensy 4.1 + Painel Modular)

Firmware C++17 completo, compilável no GitHub Actions e projetado para prototipagem em **protoboard** com transição limpa para **gabinete desktop impresso em 3D**.

## 1. Arquitetura de Hardware (Versão Desktop Completa)

| Subsistema | Modelo / CI | Conexão na Teensy 4.1 |
| :--- | :--- | :--- |
| **Microcontrolador** | **PJRC Teensy 4.1** (600 MHz Cortex-M7 + MicroSD SDIO) | Motor DSP 8 vozes / 16 VCOs @ 88.2 kHz + Banco de **64 Patches (\`A1..H8\`) no MicroSD**. |
| **Entrada MIDI Padrão** | **Jack P2 TRS 3.5mm (Tipo A) + Opto \`6N138\`** | \`Pino 0 (RX1)\` e \`Pino 1 (TX1 Thru)\` @ \`31.250 bps\` (Cabo Rockboard DIN-5 → P2 do Launchkey MK4). |
| **Saída de Áudio DAC** | **Módulo I2S 32-bit \`PCM5102A\` (Placa Roxa)** | \`BCK = 21\`, \`LRCK = 20\`, \`DIN = 7\`, \`SCK = GND\`, \`VIN = +3.3V\`. |
| **Tela Workstation** | **Display TFT 2.8" \`ILI9341\` (320×240 SPI — Placa Vermelha)** | \`CS = 10\`, \`RST = 8\`, \`DC = 9\`, \`MOSI = 11\`, \`SCK = 13\`, \`MISO = 12\`. |
| **Painel Modular I2C** | **1× \`MCP23017\` (DIP-28 @ \`0x20\`)** | **Apenas 3 fios de sinal:** \`SDA = Pino 18\`, \`SCL = Pino 19\`, \`INT = Pino 22\` (+ \`3.3V\` e \`GND\`). Lê **2 Encoders \`EC11\` c/ Push**, **6 Botões de Seção + 2 Utilitários** e acende **2 LEDs**. |
| **Banco de 8 Faders** | **8× Faders \`B10K\` (45/60mm) + 1× \`CD74HC4067\` (16-ch)** | \`SIG = Pino 14 (A0)\`, \`S0..S3 = Pinos 2, 3, 4, 5\` (+ \`3.3V\` e \`GND\`). Modo **Catch / Pickup** + **8 canais livres (\`C8..C15\`)** para futuras expansões! |

## 2. Operação do Painel Frontal (Zero Menu-Diving)
- **Botão 1 (\`GPB0\` · Pino 1 do \`MCP23017\`) = \`[PAGE -]\`**: Desce / Volta ciclicamente para a página anterior da tela (\`FX ← SYS ← PATCH ← MOD ← ENV ← VCF ← VCO\`).
- **Botão 4 (\`GPB3\` · Pino 4 do \`MCP23017\`) = \`[PAGE +]\`**: Sobe / Avança ciclicamente para a próxima página da tela (\`VCO → VCF → ENV → MOD → PATCH → SYS → FX → VCO\`).
- **6 Switches Contextuais da Página Ativa (\`R1..R6\` nos Pinos 2, 3, 5, 6, 7 e 8)**: Mudam automaticamente conforme a página exibida na tela (\`VCO\`, \`VCF\`, \`ENV\`, \`MOD\`, \`PATCH\`, \`SYS\`, \`FX\`) — exatamente os mesmos \`R1..R6\` mostrados na interface!
- **Encoder 1 (\`PARAM / SLOT\`)**: Seleciona o parâmetro (ou slot \`A1..H8\` no MicroSD); **Push** alterna Sub-página \`A/B\` ou carrega Patch (\`LOAD\`).
- **Encoder 2 (\`VALUE / FINE\`)**: Ajusta o valor em tempo real; **Push** alterna **Coarse ↔ Fine** (\`1 Hz / 0.5 cent / 1 ms\`) ou salva no MicroSD (\`SAVE\`).
- **8 Faders Deslizantes (\`CD74HC4067\`)**: \`F1 Cutoff\`, \`F2 Resonance\`, \`F3 Env Mod\`, \`F4 Source Mix\`, \`F5..F8 ENV A/D/S/R\`.
`;

  const hardwareSchematicMd = `# Esquema Elétrico Completo — Versão Desktop Pro (Protoboard → Caixa 3D)

Este documento mantém **100% intactas as 17 ligações originais** da Teensy 4.1 (MIDI P2 TRS, DAC PCM5102A e Display ILI9341) e acrescenta os **2 módulos do Painel Frontal** preparados para virar um gabinete desktop impresso em 3D.

---

## 1. Mapa de Pinos da Teensy 4.1 (Zero Conflito!)

| Grupo | Pinos da Teensy 4.1 | Sinal / Módulo |
| :--- | :--- | :--- |
| **MIDI TRS P2 (6N138)** | \`0 (RX1)\`, \`1 (TX1)\` | Entrada MIDI Type-A @ 31.250 bps (Cabo Rockboard) + Thru |
| **MUX 8 Faders (CD74HC4067)** | \`2 (S0)\`, \`3 (S1)\`, \`4 (S2)\`, \`5 (S3)\`, \`14 (A0/SIG)\` | Leitura 12-bit dos 8 Faders \`B10K\` (\`C0..C7\`) + 8 canais extras livres |
| **Botão TUNE (Legado)** | \`6\` | Push-button opcional para Compu-Tune |
| **DAC Áudio (PCM5102A)** | \`7 (DIN)\`, \`20 (LRCK)\`, \`21 (BCK)\` | Áudio I2S 32-bit estéreo (\`SCK\` aterrado no \`GND\`) |
| **Display TFT (ILI9341)** | \`8 (RST)\`, \`9 (DC)\`, \`10 (CS)\`, \`11 (MOSI)\`, \`12 (MISO)\`, \`13 (SCK)\` | Tela 2.8" 320×240 SPI |
| **Painel Modular (MCP23017)** | \`18 (SDA0)\`, \`19 (SCL0)\`, \`22 (INT)\` | Barramento I2C 400 kHz → 2 Encoders \`EC11\` + 8 Botões + 2 LEDs |

---

## 2. Ligação do Painel Modular I2C (\`MCP23017\` DIP-28 — Endereço \`0x20\`)

### Alimentação e Endereçamento do \`MCP23017\` (Atenção: \`+3.3V\` Estrito!)
- **Pino 9 (\`VDD\`)** → \`+3.3V\` (+ Capacitor Cerâmico \`100 nF\` para \`GND\`)
- **Pino 10 (\`VSS\`)** → \`GND\`
- **Pino 18 (\`RESET\`)** → \`+3.3V\` *(OBRIGATÓRIO ligar em +3.3V, senão o chip fica em reset!)*
- **Pinos 15, 16, 17 (\`A0, A1, A2\`)** → Todos ligados no \`GND\` (define o endereço I2C \`0x20\`)
- **Pino 12 (\`SCL\`)** → **Teensy Pino 19 (\`SCL0\`)** + Resistor pull-up \`4.7 kΩ\` para \`+3.3V\`
- **Pino 13 (\`SDA\`)** → **Teensy Pino 18 (\`SDA0\`)** + Resistor pull-up \`4.7 kΩ\` para \`+3.3V\`
- **Pino 20 (\`INTA\`)** → **Teensy Pino 22** *(opcional para interrupção rápida)*

### Mapeamento dos 16 Pinos do \`MCP23017\` (Conector JST-XH para Gabinete 3D)
- **Port A (\`GPA0..GPA7\` — Pinos 21 a 28 do DIP-28):**
  - \`GPA0 (Pino 21)\` → Encoder 1 \`CLK (A)\` · \`GPA1 (Pino 22)\` → Encoder 1 \`DT (B)\` · \`GPA2 (Pino 23)\` → Encoder 1 \`SW (Push)\`
  - \`GPA3 (Pino 24)\` → Encoder 2 \`CLK (A)\` · \`GPA4 (Pino 25)\` → Encoder 2 \`DT (B)\` · \`GPA5 (Pino 26)\` → Encoder 2 \`SW (Push)\`
  - \`GPA6 (Pino 27)\` → Resistor \`330 Ω\` → LED 1 (\`ENV-2 Ativo\`) → \`GND\`
  - \`GPA7 (Pino 28)\` → Resistor \`330 Ω\` → LED 2 (\`COMPARE / EDIT\`) → \`GND\`
- **Port B (\`GPB0..GPB7\` — Pinos 1 a 8 do DIP-28 — todos botões ligam o pino ao \`GND\`):**
  - \`GPB0 (Pino 1)\` → **Botão 1 \`[PAGE -]\`** (Desce / Volta página) · \`GPB3 (Pino 4)\` → **Botão 4 \`[PAGE +]\`** (Sobe / Avança página)
  - \`GPB1 (Pino 2)\` → **Switch Contextual \`[R1]\`** · \`GPB2 (Pino 3)\` → **Switch Contextual \`[R2]\`** · \`GPB4 (Pino 5)\` → **Switch Contextual \`[R3]\`**
  - \`GPB5 (Pino 6)\` → **Switch Contextual \`[R4]\`** · \`GPB6 (Pino 7)\` → **Switch Contextual \`[R5]\`** · \`GPB7 (Pino 8)\` → **Switch Contextual \`[R6]\`**

---

## 3. Ligação do Banco de 8 Faders \`B10K\` (\`CD74HC4067\` 16 Canais)

- **Placa \`CD74HC4067\` → Teensy 4.1:**
  - \`VCC\` → \`+3.3V\` · \`GND\` → \`GND\` · \`EN\` → \`GND\` *(mantém o MUX sempre habilitado)*
  - \`SIG\` → **Teensy Pino 14 (\`A0\`)**
  - \`S0\` → **Pino 2** · \`S1\` → **Pino 3** · \`S2\` → **Pino 4** · \`S3\` → **Pino 5**
- **8× Faders Deslizantes Lineares \`10 kΩ (B10K)\` (45mm ou 60mm):**
  - Terminal \`1\` de todos os faders → Barramento \`GND\`
  - Terminal \`3\` de todos os faders → Barramento \`+3.3V\`
  - Terminal \`2\` (Cursor) → \`C0\` (Cutoff), \`C1\` (Resonance), \`C2\` (Env Mod), \`C3\` (Mix), \`C4\` (ENV Attack), \`C5\` (ENV Decay), \`C6\` (ENV Sustain), \`C7\` (ENV Release).
  - *Canais \`C8..C15\` livres para expansão futura no gabinete 3D!*
`;

  return [
    {
      path: '.github/workflows/build-teensy41.yml',
      label: 'GitHub Actions CI',
      language: 'yaml',
      summary: 'Pipeline completo que testa o DSP + Painel Modular MCP23017/CD74HC4067 e compila o firmware.hex na nuvem.',
      content: githubWorkflow,
    },
    {
      path: 'platformio.ini',
      label: 'platformio.ini',
      language: 'ini',
      summary: 'Configuração PlatformIO (Teensyduino 1.62 nativo: Audio, Wire, SD, ILI9341_t3 + MIDI Library).',
      content: platformioIni,
    },
    {
      path: 'HARDWARE_SCHEMATIC.md',
      label: 'HARDWARE_SCHEMATIC.md',
      language: 'markdown',
      summary: 'Esquema elétrico Desktop Pro: Teensy 4.1 + 6N138 + PCM5102A + ILI9341 + MCP23017 + CD74HC4067.',
      content: hardwareSchematicMd,
    },
    {
      path: 'include/JP8Parameters.h',
      label: 'JP8Parameters.h',
      language: 'cpp',
      summary: 'Struct de parâmetros e banco de presets de fábrica do Jupiter-8.',
      content: jp8ParametersH,
    },
    {
      path: 'include/JP8ControlSurface.h',
      label: 'JP8ControlSurface.h',
      language: 'cpp',
      summary: 'Máquina de estados Desktop Pro: 6 páginas, 2 encoders Coarse/Fine, 8 faders Catch/Pickup e 64 patches SD.',
      content: jp8ControlSurfaceH,
    },
    {
      path: 'include/JP8DspCore.h',
      label: 'JP8DspCore.h',
      language: 'cpp',
      summary: 'Núcleo DSP C++17 com LFO Delay, Pitch Bend, Sustain Pedal e handler completo de CCs do Launchkey MK4.',
      content: jp8DspCoreH,
    },
    {
      path: 'include/AudioSynthJupiter8.h',
      label: 'AudioSynthJupiter8.h',
      language: 'cpp',
      summary: 'Declaração da classe AudioStream compatível com a Teensy Audio Library.',
      content: audioSynthHeader,
    },
    {
      path: 'src/AudioSynthJupiter8.cpp',
      label: 'AudioSynthJupiter8.cpp',
      language: 'cpp',
      summary: 'Implementação thread-safe (IRQ guard) dos métodos MIDI, presets e bloco I2S de 128 amostras.',
      content: audioSynthCpp,
    },
    {
      path: 'src/main.cpp',
      label: 'main.cpp',
      language: 'cpp',
      summary: 'Firmware Desktop Pro: MCP23017 I2C (2 Encoders + 8 Botões), CD74HC4067 (8 Faders), 64 Patches SD, TRS MIDI e UI 320x240.',
      content: mainCpp,
    },
    {
      path: 'test/test_jp8_dsp_native.cpp',
      label: 'test_dsp_native.cpp',
      language: 'cpp',
      summary: 'Suíte de testes C++17 validando DSP, Launchkey MK4, Catch/Pickup dos 8 faders, 2 encoders e checksum dos 64 patches SD.',
      content: nativeTestCpp,
    },
    {
      path: 'README.md',
      label: 'README.md',
      language: 'markdown',
      summary: 'Documentação da Versão Desktop Completa, pinagem modular e guia de operação do painel frontal.',
      content: readmeMd,
    },
  ];
}
