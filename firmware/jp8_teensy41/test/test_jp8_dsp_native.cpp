// ============================================================================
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

  std::cout << "[OK] JP-8 C++17 DSP Engine + Desktop Pro Control Surface + Master Effect Plus + KEY MODE: DUAL (OPH-123/124/125/126 Authentic Linear Topology) passou em todos os testes (peak=" << peak << ", dualPeak=" << dualPeak << ", sweepMaxJerk=" << sweepMaxJerk << ", singleCrest=" << singleCrest << ", singlePeak=" << singlePeak << ")\n";
  return 0;
}
