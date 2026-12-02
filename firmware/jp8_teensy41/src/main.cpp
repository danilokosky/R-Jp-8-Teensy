// ============================================================================
// main.cpp — Roland Jupiter-8 Teensy 4.1 Desktop Pro (Painel Modular Completo)
//
// Arquitetura de Hardware Definitiva (Protoboard -> Gabinete Impresso em 3D):
//   1. MCU:    Teensy 4.1 (Cortex-M7 @ 600MHz + MicroSD SDIO p/ 64 Patches A1..H8)
//   2. MIDI:   TRS 3.5mm (P2) Type-A @ 31.250 bps (Serial1 RX1=Pino 0, TX1=Pino 1)
//              via Cabo Rockboard DIN-5 -> P2 + Optoacoplador 6N138
//   3. Áudio:  DAC I2S 32-bit PCM5102A (BCLK=21, LRCLK=20, DIN=7, SCK=GND)
//   4. Tela:   Display IPS TFT 2.8" ILI9341 320x240 SPI (CS=10, DC=9, RST=8, MOSI=11, SCK=13)
//   5. Painel Modular I2C (1x MCP23017 @ 0x20 nos Pinos 18 SDA, 19 SCL, 22 INT):
//              - Port A: 2 Encoders EC11 c/ Push (ENC1=PARAM, ENC2=VALUE/FINE) + 2 LEDs
//              - Port B: 6 Botões de Seção (VCO, VCF, ENV, MOD, PATCH, SYS) + COMPARE + ENV1/2
//   6. Faders: 8 Faders Deslizantes B10K via CD74HC4067 (SIG=Pino 14/A0, S0..S3=Pinos 2..5)
// ============================================================================
#include <Arduino.h>
#include "AudioSynthJupiter8.h"
#include "JP8ControlSurface.h"
#include <Audio.h>
#include <MIDI.h>
#include <USBHost_t36.h>
#include <SPI.h>
#include <Wire.h>
#include <SD.h>
#include <ILI9341_t3.h>
#ifdef swap
#undef swap
#endif

// --- 1. Subsistema de Áudio I2S (PCM5102A 32-Bit DAC + USB Audio) ---
AudioSynthJupiter8     jp8Synth;
AudioOutputI2S         i2sOut;
AudioOutputUSB         usbOut;

AudioConnection        patchCordL1(jp8Synth, 0, i2sOut, 0);
AudioConnection        patchCordR1(jp8Synth, 1, i2sOut, 1);
AudioConnection        patchCordL2(jp8Synth, 0, usbOut, 0);
AudioConnection        patchCordR2(jp8Synth, 1, usbOut, 1);

// --- 2. Subsistema MIDI Primário: TRS 3.5mm (P2) Type-A no Serial1 (31.250 bps) ---
struct TrsMidiSerialSettings : public midi::DefaultSettings {
  static const long BaudRate = 31250;
  static const bool UseRunningStatus = true;
};
MIDI_CREATE_CUSTOM_INSTANCE(HardwareSerial, Serial1, trsMidi, TrsMidiSerialSettings);
static uint8_t serial1RxBuffer[256];
static uint8_t serial1TxBuffer[128];

// --- 3. Subsistema USB Host / USB Device (Entradas MIDI simultâneas) ---
USBHost                myusb;
USBHub                 hub1(myusb);
MIDIDevice_BigBuffer   launchkeyHostMidi(myusb);

// --- 4. Display Colorido TFT 2.8" ILI9341 (320x240 SPI) ---
constexpr uint8_t TFT_CS  = 10;
constexpr uint8_t TFT_DC  = 9;
constexpr uint8_t TFT_RST = 8;
ILI9341_t3 tft = ILI9341_t3(TFT_CS, TFT_DC, TFT_RST);

// --- 5. Banco de 8 Faders B10K via Multiplexador CD74HC4067 (16 Canais) ---
constexpr uint8_t MUX_S0_PIN  = 2;
constexpr uint8_t MUX_S1_PIN  = 3;
constexpr uint8_t MUX_S2_PIN  = 4;
constexpr uint8_t MUX_S3_PIN  = 5;
constexpr uint8_t MUX_SIG_PIN = A0; // Pino 14 da Teensy 4.1 (ADC 12-bit)
constexpr uint8_t TUNE_BTN_PIN = 6; // Botão legado opcional

// --- 6. Driver Nativo Zero-Dependência para MCP23017 (I2C 0x20: SDA=18, SCL=19, INT=22) ---
class Mcp23017PanelDriver {
public:
  static constexpr uint8_t kAddr   = 0x20;
  static constexpr uint8_t kIodirA = 0x00;
  static constexpr uint8_t kIodirB = 0x01;
  static constexpr uint8_t kGppuA  = 0x0C;
  static constexpr uint8_t kGppuB  = 0x0D;
  static constexpr uint8_t kGpioA  = 0x12;
  static constexpr uint8_t kGpioB  = 0x13;
  static constexpr uint8_t kOlatA  = 0x14;

  bool begin() {
    // Ativa pull-ups internos nos pinos 18 (SDA) e 19 (SCL) antes de verificar
    // evita travamento do barramento I2C quando o MCP23017 ainda não está espetado na protoboard
    pinMode(18, INPUT_PULLUP);
    pinMode(19, INPUT_PULLUP);
    delayMicroseconds(100);
    if (digitalRead(18) == LOW || digitalRead(19) == LOW) {
      present_ = false;
      return false;
    }
    Wire.begin();
    Wire.setClock(400000);
    Wire.beginTransmission(kAddr);
    present_ = (Wire.endTransmission() == 0);
    if (!present_) return false;

    // Port A: GPA0..GPA5 = Entradas (2 Encoders EC11 A/B/SW), GPA6..GPA7 = Saídas (2 LEDs)
    writeReg(kIodirA, 0x3F);
    writeReg(kGppuA,  0x3F);
    // Port B: GPB0..GPB7 = 8 Entradas c/ Pull-up interno (6 Botões Seção + COMPARE + ENV1/2)
    writeReg(kIodirB, 0xFF);
    writeReg(kGppuB,  0xFF);
    writeReg(kOlatA,  0x00);
    return true;
  }

  bool isPresent() const { return present_; }

  bool readPorts(uint8_t& portA, uint8_t& portB) {
    if (!present_) return false;
    Wire.beginTransmission(kAddr);
    Wire.write(kGpioA);
    if (Wire.endTransmission(false) != 0) return false;
    if (Wire.requestFrom(static_cast<int>(kAddr), 2) != 2) return false;
    portA = Wire.read();
    portB = Wire.read();
    return true;
  }

  void setStatusLeds(bool env2Active, bool midiOrCompareLed) {
    if (!present_) return;
    uint8_t val = 0;
    if (env2Active)       val |= (1u << 6); // GPA6: LED ENV-2 Ativo
    if (midiOrCompareLed) val |= (1u << 7); // GPA7: LED COMPARE / MIDI
    if (val != lastLedMask_) {
      lastLedMask_ = val;
      writeReg(kOlatA, val);
    }
  }

private:
  bool present_ = false;
  uint8_t lastLedMask_ = 0xFF;

  void writeReg(uint8_t reg, uint8_t val) {
    Wire.beginTransmission(kAddr);
    Wire.write(reg);
    Wire.write(val);
    Wire.endTransmission();
  }
};

// --- Estado Global do Painel & MicroSD ---
static jp8::JP8ControlSurface surface;
static Mcp23017PanelDriver panelI2c;
static bool sdReady = false;
static bool faderMuxReady = false;
static char activeSdNameBuf[24] = "A1: Imperial JP8";
static char statusBanner[36] = "READY · TRS MIDI + PANEL";
static uint8_t lastMovedCC = 21;
static uint8_t lastMovedVal = 64;
static uint32_t trsMidiPacketCount = 0;
static bool uiDirty = true;

// --- Persistência de 64 Patches (A1..H8) no Slot MicroSD Nativo da Teensy 4.1 ---
void getPatchFilePath(uint8_t slot, char* out, size_t len) {
  std::snprintf(out, len, "/JP8_PATCHES/SLOT_%02u.JP8", static_cast<unsigned>(slot % 64));
}

bool loadPatchFromSdOrFactory(uint8_t slot) {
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
          JP8Parameters p = rec.toParameters(activeSdNameBuf, sizeof(activeSdNameBuf));
          jp8Synth.setParameters(p);
          surface.loadParameters(p, slot);
          std::snprintf(statusBanner, sizeof(statusBanner), "LOADED SD SLOT %02u", static_cast<unsigned>(slot));
          return true;
        }
      }
    }
  }
  // Fallback para banco de fábrica embutido quando slot ainda está vazio
  JP8Parameters preset = makeFactoryPresetBank(slot % 5);
  jp8Synth.setParameters(preset);
  surface.loadParameters(preset, slot);
  std::snprintf(statusBanner, sizeof(statusBanner), "FACTORY PRESET %u", static_cast<unsigned>((slot % 5) + 1));
  return false;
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

// --- Callbacks Unificados de Performance (TRS 3.5mm MIDI + USB) ---
void handleNoteOn(uint8_t channel, uint8_t note, uint8_t velocity) {
  if (surface.midiChannel() != 0 && channel != surface.midiChannel() && channel != 10) return;
  trsMidiPacketCount++;
  if (velocity == 0) {
    jp8Synth.noteOff(note);
    uiDirty = true;
    return;
  }
  if (channel == 10 && note >= 36 && note <= 43) {
    const uint8_t padIndex = note - 36;
    if (padIndex < 5) {
      loadPatchFromSdOrFactory(padIndex);
    } else if (padIndex == 5) {
      JP8Parameters p = jp8Synth.getParameters();
      p.hardSync = !p.hardSync;
      jp8Synth.setParameters(p);
      surface.syncExternalParameters(p);
    } else if (padIndex == 6) {
      JP8Parameters p = jp8Synth.getParameters();
      p.vcfSlopeDb = (p.vcfSlopeDb == 24) ? 12 : 24;
      jp8Synth.setParameters(p);
      surface.syncExternalParameters(p);
    } else if (padIndex == 7) {
      executeSurfaceAction(jp8::SurfaceAction::RUN_COMPU_TUNE);
    }
    uiDirty = true;
    return;
  }
  jp8Synth.noteOn(note, velocity);
  uiDirty = true;
}

void handleNoteOff(uint8_t channel, uint8_t note, uint8_t velocity) {
  (void)velocity;
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  jp8Synth.noteOff(note);
  uiDirty = true;
}

void handleControlChange(uint8_t channel, uint8_t cc, uint8_t val) {
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  jp8Synth.applyLaunchkeyCC(cc, val);
  surface.syncExternalParameters(jp8Synth.getParameters());
  lastMovedCC = cc;
  lastMovedVal = val;
  uiDirty = true;
}

void handlePitchBend(uint8_t channel, int bend) {
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  // Todas as 3 pilhas MIDI (MIDI Library v5, USBHost_t36 e usbMIDI) entregam Pitch Bend com sinal (-8192..+8191, centro=0)
  const float norm = std::clamp(static_cast<float>(bend) / 8192.0f, -1.0f, 1.0f);
  jp8Synth.setPitchBend(norm);
}

void handleProgramChange(uint8_t channel, uint8_t program) {
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  loadPatchFromSdOrFactory(program % 64);
  uiDirty = true;
}

// --- Renderizador Workstation Pro na Tela IPS 2.8" ILI9341 (320x240) ---
void drawJupiterDashboard() {
  const JP8Parameters p = jp8Synth.getParameters();
  const uint8_t voiceMask = jp8Synth.activeVoiceMask();
  const jp8::JP8Page page = surface.activePage();

  // 1. Barra Superior (y = 0..28): Patch Slot A1..H8 + Nome + Status SD/TRS + Voices
  tft.fillRect(0, 0, 320, 28, 0x0841);
  tft.drawFastHLine(0, 28, 320, 0xFBE0);
  char slotCode[8];
  jp8::JP8ControlSurface::formatSlotCode(surface.currentSlot(), slotCode, sizeof(slotCode));
  tft.setTextColor(0xF800);
  tft.setTextSize(2);
  tft.setCursor(6, 6);
  tft.print(slotCode);

  tft.setTextColor(0xFFFF);
  tft.setTextSize(1);
  tft.setCursor(38, 6);
  tft.print(p.patchName);
  tft.setTextColor(surface.isCompareActive() ? 0xFFE0 : 0x07FF);
  tft.setCursor(38, 17);
  tft.printf("%s | %s | CPU:%.0f%%",
             surface.isCompareActive() ? "COMPARE" : (surface.isEditingEnv2() ? "FADERS:ENV2" : "FADERS:ENV1"),
             sdReady ? "SD:OK" : "SD:--",
             AudioProcessorUsage());

  // 8 Mini-LEDs de Voz A..H no canto superior direito
  for (int v = 0; v < 8; ++v) {
    const bool lit = (voiceMask & (1u << v)) != 0;
    tft.fillRect(236 + v * 10, 7, 8, 14, lit ? 0xFBE0 : 0x18E3);
  }

  // 2. Barra de 6 Abas Diretas (y = 30..48): VCO | VCF | ENV | MOD | PATCH | SYS
  static constexpr const char* kTabNames[6] = {"VCO", "VCF", "ENV", "MOD", "PATCH", "SYS"};
  for (int t = 0; t < 6; ++t) {
    const bool active = (static_cast<int>(page) == t);
    const int x = 4 + t * 52;
    tft.fillRect(x, 31, 50, 17, active ? 0xFBE0 : 0x1082);
    tft.setTextColor(active ? 0x0000 : 0xAD55);
    tft.setTextSize(1);
    tft.setCursor(x + 10, 36);
    tft.print(kTabNames[t]);
  }

  // 3. Janela Gráfica Contextual Central (y = 52..156)
  tft.fillRect(4, 52, 312, 104, 0x0000);
  tft.drawRect(4, 52, 312, 104, 0x3186);

  if (page == jp8::JP8Page::VCF) {
    // Curva de Resposta do Filtro IR3109 (-12 / -24 dB/oct)
    const int cutX = 24 + static_cast<int>(surface.faderState(0).targetNorm * 240.0f);
    const int peakY = 82 - static_cast<int>(p.vcfResonance * 2.4f);
    tft.drawLine(12, 84, std::max(14, cutX - 18), 84, 0x07FF);
    tft.drawLine(std::max(14, cutX - 18), 84, cutX, peakY, 0xFBE0);
    const int slopeDrop = (p.vcfSlopeDb == 24) ? 28 : 56;
    tft.drawLine(cutX, peakY, std::min(308, cutX + slopeDrop), 148, 0xFBE0);
    tft.setTextColor(0x07FF);
    tft.setCursor(12, 58);
    tft.printf("IR3109 OTA -%udB | CUT:%5.0fHz | RES:%.1f | HPF:%.0fHz",
               static_cast<unsigned>(p.vcfSlopeDb), p.vcfCutoffHz, p.vcfResonance, p.hpfCutoffHz);
  } else if (page == jp8::JP8Page::ENV) {
    // Polígono Real do Envelope ADSR + 4 Faders c/ indicador Catch/Ghost
    const float att = surface.isEditingEnv2() ? p.env2AttackSec  : p.env1AttackSec;
    const float dec = surface.isEditingEnv2() ? p.env2DecaySec   : p.env1DecaySec;
    const float sus = surface.isEditingEnv2() ? p.env2Sustain    : p.env1Sustain;
    const float rel = surface.isEditingEnv2() ? p.env2ReleaseSec : p.env1ReleaseSec;
    const int x0 = 14, yBase = 146, yTop = 74;
    const int xA = x0 + std::min(65, static_cast<int>(att * 28.0f) + 6);
    const int xD = xA + std::min(75, static_cast<int>(dec * 22.0f) + 8);
    const int yS = yBase - static_cast<int>(sus * static_cast<float>(yBase - yTop));
    const int xS = xD + 55;
    const int xR = std::min(304, xS + static_cast<int>(rel * 22.0f) + 8);
    tft.drawLine(x0, yBase, xA, yTop, 0x07E0);
    tft.drawLine(xA, yTop,  xD, yS,   0x07E0);
    tft.drawLine(xD, yS,    xS, yS,   0xFBE0);
    tft.drawLine(xS, yS,    xR, yBase,0x07FF);
    tft.setTextColor(0xFBE0);
    tft.setCursor(12, 58);
    tft.printf("%s ADSR · A:%.0fms D:%.0fms S:%.0f%% R:%.0fms",
               surface.isEditingEnv2() ? "ENV-2 (VCA)" : "ENV-1 (VCF)",
               att * 1000.0f, dec * 1000.0f, sus * 100.0f, rel * 1000.0f);
  } else if (page == jp8::JP8Page::PATCH) {
    // Matriz 8x8 de Memórias MicroSD (Bancos A..H x Slots 1..8)
    tft.setTextColor(0x07FF);
    tft.setCursor(10, 57);
    tft.print("64-PATCH SD BANK | ENC1 PUSH:LOAD | ENC2 PUSH:SAVE");
    for (int s = 0; s < 64; ++s) {
      const int bx = 12 + (s % 8) * 37;
      const int by = 71 + (s / 8) * 10;
      const bool sel = (s == surface.currentSlot());
      tft.fillRect(bx, by, 33, 8, sel ? 0xFBE0 : 0x1082);
    }
  } else {
    // Osciloscópio Real-Time (VCO / MOD / SYS)
    tft.setTextColor(0x07FF);
    tft.setCursor(10, 57);
    tft.printf("RX1:%lu | XMOD:%.1f | SYNC:%s | %s",
               static_cast<unsigned long>(trsMidiPacketCount),
               p.crossModDepth, p.hardSync ? "ON" : "OFF", statusBanner);
    int prevY = 112;
    for (int x = 0; x < 304; ++x) {
      const float s = jp8Synth.getScopeSample(static_cast<uint8_t>((x * 256) / 304));
      const int y = constrain(112 - static_cast<int>(s * 36.0f), 72, 152);
      if (x > 0) tft.drawLine(8 + x, prevY, 9 + x, y, 0x07E0);
      prevY = y;
    }
  }

  // 4. Dock Inferior Dual-Encoder Alinhado aos 2 Encoders EC11 Físicos (y = 162..236)
  // Caixa Esquerda: ENC 1 (PARAM / SLOT)
  tft.fillRect(4, 162, 152, 74, 0x0841);
  tft.drawRect(4, 162, 152, 74, 0xFBE0);
  tft.setTextColor(0xFBE0);
  tft.setTextSize(1);
  tft.setCursor(10, 168);
  tft.printf("ENC 1 · PARAM (%u/%u)",
             static_cast<unsigned>(surface.selectedParamIndex() + 1),
             static_cast<unsigned>(jp8::JP8ControlSurface::paramCountForPage(page)));
  tft.setTextColor(0xFFFF);
  tft.setTextSize(2);
  tft.setCursor(10, 186);
  tft.print(surface.activeParamLabel());
  tft.setTextColor(0xAD55);
  tft.setTextSize(1);
  tft.setCursor(10, 222);
  tft.print(page == jp8::JP8Page::PATCH ? "PUSH: LOAD SD" : "PUSH: SUB-PAG A/B");

  // Caixa Direita: ENC 2 (VALUE / FINE)
  char valStr[24];
  surface.formatActiveParamValue(valStr, sizeof(valStr));
  tft.fillRect(164, 162, 152, 74, 0x0841);
  tft.drawRect(164, 162, 152, 74, surface.isFineMode() ? 0x07E0 : 0x07FF);
  tft.setTextColor(surface.isFineMode() ? 0x07E0 : 0x07FF);
  tft.setTextSize(1);
  tft.setCursor(170, 168);
  tft.printf("ENC 2 · VALUE [%s]", surface.isFineMode() ? "FINE" : "COARSE");
  tft.setTextColor(0xFFFF);
  tft.setTextSize(2);
  tft.setCursor(170, 186);
  tft.print(valStr);
  tft.setTextColor(0xAD55);
  tft.setTextSize(1);
  tft.setCursor(170, 222);
  tft.print(page == jp8::JP8Page::PATCH ? "PUSH: SAVE TO SD" : "PUSH: COARSE/FINE");
}

// --- Leitura de Hardware dos 8 Faders (CD74HC4067) e Painel I2C (MCP23017) ---
static uint8_t lastPortA = 0x3F;
static uint8_t lastPortB = 0xFF;
static int8_t enc1Accum = 0;
static int8_t enc2Accum = 0;

void pollModularI2cPanel() {
  uint8_t portA = 0x3F, portB = 0xFF;
  if (!panelI2c.readPorts(portA, portB)) return;

  // Encoder 1 (GPA0=CLK, GPA1=DT, GPA2=SW)
  enc1Accum += jp8::decodeQuadratureStep(lastPortA & 0x03u, portA & 0x03u);
  if (enc1Accum >= 4 || enc1Accum <= -4) {
    surface.turnParamEncoder(enc1Accum > 0 ? 1 : -1);
    enc1Accum = 0;
    uiDirty = true;
  }
  if ((lastPortA & (1u << 2)) && !(portA & (1u << 2))) {
    executeSurfaceAction(surface.pressParamEncoder());
    uiDirty = true;
  }

  // Encoder 2 (GPA3=CLK, GPA4=DT, GPA5=SW)
  enc2Accum += jp8::decodeQuadratureStep((lastPortA >> 3) & 0x03u, (portA >> 3) & 0x03u);
  if (enc2Accum >= 4 || enc2Accum <= -4) {
    if (surface.turnValueEncoder(enc2Accum > 0 ? 1 : -1)) {
      jp8Synth.setParameters(surface.parameters());
    }
    enc2Accum = 0;
    uiDirty = true;
  }
  if ((lastPortA & (1u << 5)) && !(portA & (1u << 5))) {
    executeSurfaceAction(surface.pressValueEncoder());
    uiDirty = true;
  }

  // 8 Botões no Port B (GPB0..GPB7 — Ativo em LOW c/ Pull-up interno)
  const uint8_t pressedMask = static_cast<uint8_t>(lastPortB & (~portB));
  for (uint8_t b = 0; b < 8; ++b) {
    if (pressedMask & (1u << b)) {
      executeSurfaceAction(surface.pressButton(static_cast<jp8::PanelButton>(b)));
      jp8Synth.setParameters(surface.parameters());
      uiDirty = true;
    }
  }

  panelI2c.setStatusLeds(surface.isEditingEnv2(), surface.isCompareActive());
  lastPortA = portA;
  lastPortB = portB;
}

bool detectFaderMuxCd74hc4067() {
  // Seleciona canal C0 e mede impedância no Pino 14 (A0) usando pull-up vs pull-down internos:
  // - Etapa 1 (sem faders/mux): pino flutuante oscila ~0..4095 (swing > 2000) -> desativa varredura ADC
  // - Etapa 2 (CD74HC4067 + B10K): impedância <= 2.6 kOhm trava a tensão (swing < 1200) -> ativa faders
  digitalWriteFast(MUX_S0_PIN, LOW);
  digitalWriteFast(MUX_S1_PIN, LOW);
  digitalWriteFast(MUX_S2_PIN, LOW);
  digitalWriteFast(MUX_S3_PIN, LOW);
  delayMicroseconds(50);

  pinMode(MUX_SIG_PIN, INPUT_PULLUP);
  delayMicroseconds(200);
  const int vHigh = analogRead(MUX_SIG_PIN);

  pinMode(MUX_SIG_PIN, INPUT_PULLDOWN);
  delayMicroseconds(200);
  const int vLow = analogRead(MUX_SIG_PIN);

  pinMode(MUX_SIG_PIN, INPUT);
  delayMicroseconds(50);

  return std::abs(vHigh - vLow) < 2000;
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
      uiDirty = true;
    }
  }
}

void setup() {
  // 1. Tela TFT 2.8" ILI9341 320x240 SPI (Inicializa PRIMEIRO para feedback visual imediato)
  tft.begin();
  tft.setRotation(1);
  tft.fillScreen(0x0000);

  AudioMemory(32);
  Serial.begin(115200);
  analogReadResolution(12);
  analogReadAveraging(8);

  pinMode(TUNE_BTN_PIN, INPUT_PULLUP);
  pinMode(MUX_S0_PIN, OUTPUT);
  pinMode(MUX_S1_PIN, OUTPUT);
  pinMode(MUX_S2_PIN, OUTPUT);
  pinMode(MUX_S3_PIN, OUTPUT);

  // 2. MicroSD Nativo da Teensy 4.1 (64 Patches A1..H8)
  sdReady = SD.begin(BUILTIN_SDCARD);

  // 3. Painel Modular I2C (MCP23017 @ 0x20 nos Pinos 18 SDA / 19 SCL)
  panelI2c.begin();

  // 4. Auto-detecção do Banco de 8 Faders (CD74HC4067 no Pino 14 / A0)
  //    Impede ruído de pino flutuante quando montado em Etapa 1 (apenas MIDI P2/USB + DAC + Tela)
  faderMuxReady = detectFaderMuxCd74hc4067();

  // 5. MIDI Primário TRS 3.5mm (P2) Type-A no Serial1 (RX1=Pino 0, TX1=Pino 1)
  Serial1.addMemoryForRead(serial1RxBuffer, sizeof(serial1RxBuffer));
  Serial1.addMemoryForWrite(serial1TxBuffer, sizeof(serial1TxBuffer));
  trsMidi.setHandleNoteOn(handleNoteOn);
  trsMidi.setHandleNoteOff(handleNoteOff);
  trsMidi.setHandleControlChange(handleControlChange);
  trsMidi.setHandlePitchBend(handlePitchBend);
  trsMidi.setHandleProgramChange(handleProgramChange);
  trsMidi.begin(MIDI_CHANNEL_OMNI);
  trsMidi.turnThruOn();

  // 6. Entradas Secundárias USB Host & USB Device
  myusb.begin();
  launchkeyHostMidi.setHandleNoteOn(handleNoteOn);
  launchkeyHostMidi.setHandleNoteOff(handleNoteOff);
  launchkeyHostMidi.setHandleControlChange(handleControlChange);
  launchkeyHostMidi.setHandlePitchChange(handlePitchBend);
  launchkeyHostMidi.setHandleProgramChange(handleProgramChange);

  usbMIDI.setHandleNoteOn(handleNoteOn);
  usbMIDI.setHandleNoteOff(handleNoteOff);
  usbMIDI.setHandleControlChange(handleControlChange);
  usbMIDI.setHandlePitchChange(handlePitchBend);
  usbMIDI.setHandleProgramChange(handleProgramChange);

  loadPatchFromSdOrFactory(0);
  if (!panelI2c.isPresent() && !faderMuxReady) {
    std::snprintf(statusBanner, sizeof(statusBanner), "STAGE 1 · MIDI P2 + USB");
  } else if (panelI2c.isPresent() && faderMuxReady) {
    std::snprintf(statusBanner, sizeof(statusBanner), "DESKTOP PRO · FULL PANEL");
  } else if (panelI2c.isPresent()) {
    std::snprintf(statusBanner, sizeof(statusBanner), "I2C PANEL OK · NO FADERS");
  } else {
    std::snprintf(statusBanner, sizeof(statusBanner), "8 FADERS OK · NO I2C");
  }
  drawJupiterDashboard();
}

elapsedMillis displayTimer;
elapsedMillis panelPollTimer;
elapsedMillis faderScanTimer;
elapsedMillis tuneDebounceTimer;
bool lastTuneBtnState = HIGH;

void loop() {
  // Prioridade #1: Leitura UART Hardware Serial1 (TRS 3.5mm P2 @ 31.250 bps)
  while (trsMidi.read()) {}

  // Prioridade #2: USB Host & USB Device (simultâneos)
  myusb.Task();
  while (launchkeyHostMidi.read()) {}
  while (usbMIDI.read()) {}

  // Prioridade #3: Painel Modular I2C MCP23017 (2 Encoders + 8 Botões @ 500 Hz)
  if (panelPollTimer >= 2) {
    panelPollTimer = 0;
    pollModularI2cPanel();
  }

  // Prioridade #4: Banco de 8 Faders B10K via CD74HC4067 (@ 100 Hz)
  if (faderScanTimer >= 10) {
    faderScanTimer = 0;
    scanFaderBankCd74hc4067();
  }

  // Botão físico COMPU-TUNE legado (Pino 6)
  const bool tuneBtn = digitalRead(TUNE_BTN_PIN);
  if (tuneBtn == LOW && lastTuneBtnState == HIGH && tuneDebounceTimer > 250) {
    tuneDebounceTimer = 0;
    executeSurfaceAction(jp8::SurfaceAction::RUN_COMPU_TUNE);
  }
  lastTuneBtnState = tuneBtn;

  // Tela Workstation ILI9341 a ~25 FPS
  if (displayTimer >= 40) {
    displayTimer = 0;
    if (uiDirty || jp8Synth.activeVoices() > 0) {
      drawJupiterDashboard();
      uiDirty = false;
    }
  }
}
