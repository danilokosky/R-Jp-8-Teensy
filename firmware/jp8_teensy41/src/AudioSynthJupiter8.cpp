#include "AudioSynthJupiter8.h"
#include <algorithm>
#include <cmath>

void AudioSynthJupiter8::noteOn(uint8_t midiNote, uint8_t velocity127) {
  __disable_irq();
  engine_.noteOn(midiNote, static_cast<float>(velocity127) / 127.0f);
  __enable_irq();
}

void AudioSynthJupiter8::noteOff(uint8_t midiNote) {
  __disable_irq();
  engine_.noteOff(midiNote);
  __enable_irq();
}

void AudioSynthJupiter8::allNotesOff() {
  __disable_irq();
  engine_.allNotesOff();
  __enable_irq();
}

void AudioSynthJupiter8::runCompuTune() {
  __disable_irq();
  engine_.runCompuTune();
  __enable_irq();
}

void AudioSynthJupiter8::setPitchBend(float normMinus1To1) {
  __disable_irq();
  engine_.setPitchBend(normMinus1To1);
  __enable_irq();
}

void AudioSynthJupiter8::applyLaunchkeyCC(uint8_t cc, uint8_t val) {
  __disable_irq();
  engine_.applyLaunchkeyMidiCC(cc, val);
  __enable_irq();
}

void AudioSynthJupiter8::loadPresetSlot(uint8_t slot) {
  __disable_irq();
  engine_.setParameters(makeFactoryPresetBank(slot));
  __enable_irq();
}

void AudioSynthJupiter8::setParameters(const JP8Parameters& p) {
  __disable_irq();
  engine_.setParameters(p);
  __enable_irq();
}

void AudioSynthJupiter8::setLowerParameters(const JP8Parameters& p) {
  __disable_irq();
  engine_.setLowerParameters(p);
  __enable_irq();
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

void AudioSynthJupiter8::update(void) {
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
