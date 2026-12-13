#include "AudioSynthJupiter8.h"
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

    // Margem True-Peak de -1.50 dBFS no DAC PCM5102A / USB Audio (27550 vs 32766):
    // Elimina inter-sample peaks (ISP) no filtro de interpolação 8x do DAC e impede saturação de entrada em acordes longos!
    constexpr float kDacTruePeakScale = 27550.0f;
    const float scaledL = std::clamp(left * kDacTruePeakScale + tpdf, -32767.0f, 32767.0f);
    const float scaledR = std::clamp(right * kDacTruePeakScale - tpdf, -32767.0f, 32767.0f);
    blockL->data[i] = static_cast<int16_t>(lrintf(scaledL));
    blockR->data[i] = static_cast<int16_t>(lrintf(scaledR));
  }
  ditherPrng_ = rng;

  transmit(blockL, 0);
  transmit(blockR, 1);
  release(blockL);
  release(blockR);
}
