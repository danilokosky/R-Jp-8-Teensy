// ============================================================================
// test_jp8_dsp_native.cpp — Testes Unitários Nativos C++17 do Motor DSP JP-8
// Valida DSP, Presets, Mapeamento Launchkey MK4 e Painel Modular Desktop Pro!
// ============================================================================
#include <cassert>
#include <cmath>
#include <iostream>
#include "JP8DspCore.h"
#include "JP8ControlSurface.h"

int main() {
  // 1. Verificar saturação Padé OTA do IR3109 e PolyBLEP
  assert(std::fabs(jp8::fastOtaTanh(0.0f)) < 1e-6f);
  assert(jp8::fastOtaTanh(5.0f) == 1.0f);
  assert(jp8::fastOtaTanh(-5.0f) == -1.0f);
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

  // 4. Testar Pedal de Sustain (CC 64) + Pitch Bend + Mod Wheel
  engine.setPitchBend(0.5f);
  engine.applyLaunchkeyMidiCC(1, 90);   // Mod Wheel
  engine.applyLaunchkeyMidiCC(64, 127); // Sustain Pedal Down

  engine.noteOn(60, 0.9f);
  engine.noteOff(60); // Deve continuar soando por causa do pedal de sustain!
  assert(engine.activeVoiceCount() == 1);

  float peak = 0.0f;
  for (int i = 0; i < 4410; ++i) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
    assert(std::isfinite(l) && std::isfinite(r));
    assert(l >= -1.05f && l <= 1.05f);
    peak = std::max(peak, std::fabs(l));
  }
  assert(peak > 0.05f);

  // Soltar pedal de sustain e verificar liberação das vozes
  engine.applyLaunchkeyMidiCC(64, 0);
  engine.allNotesOff();
  for (int i = 0; i < 44100 * 6; ++i) {
    float l = 0.0f, r = 0.0f;
    engine.processSampleStereo(l, r);
  }
  assert(engine.activeVoiceCount() == 0);

  // 5. Testar Superfície de Controle Profissional Desktop (MCP23017 + 2 Encoders + 8 Faders CD74HC4067)
  jp8::JP8ControlSurface surface;
  assert(jp8::decodeQuadratureStep(0, 2) == 1);
  assert(jp8::decodeQuadratureStep(0, 1) == -1);

  // Navegação direta para VCO e edição de VCO-2 Fine Detune em modo Fine
  surface.pressButton(jp8::PanelButton::BTN_VCO);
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

  std::cout << "[OK] JP-8 C++17 DSP Engine + Desktop Pro Control Surface (MCP23017 + CD74HC4067 + 64-SD) passou em todos os testes (peak=" << peak << ")\n";
  return 0;
}
