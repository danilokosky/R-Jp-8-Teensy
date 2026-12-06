#pragma once
#include <Arduino.h>
#include <AudioStream.h>
#include "JP8Parameters.h"
#include "JP8DspCore.h"

/**
 * AudioSynthJupiter8 — Wrapper Teensy Audio Library (AudioStream @ 44.1kHz)
 * Conecta o motor DSP C++17 (Oversampling Polifásico 4x = 176400.0 Hz + Dither TPDF)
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
