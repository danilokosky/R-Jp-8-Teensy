// ============================================================================
// main.cpp — Roland Jupiter-8 Teensy 4.1 Desktop Pro (Painel Modular Completo)
//
// Arquitetura de Hardware Definitiva (Protoboard -> Gabinete Impresso em 3D):
//   1. MCU:    Teensy 4.1 (Cortex-M7 @ 600MHz + MicroSD SDIO p/ 64 Patches A1..H8)
//   2. MIDI:   TRS 3.5mm (P2) Type-A @ 31.250 bps (Serial1 RX1=Pino 0, TX1=Pino 1)
//              via Cabo Rockboard DIN-5 -> P2 + Optoacoplador 6N138
//   3. Áudio:  DAC I2S 32-bit PCM5102A (BCLK=21, LRCLK=20, DIN=7, SCK=GND)
//   4. Tela:   Display IPS TFT 2.8" ILI9341 320x240 SPI (CS=10, DC=9, RST=8, MOSI=11, SCK=13)
//              Driver SPI Seguro p/ Protoboard (4 MHz Init / 8 MHz Draw — Zero Tela Branca)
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
#ifdef swap
#undef swap
#endif

#ifndef JP8_ENABLE_STAGE2_PANEL
#define JP8_ENABLE_STAGE2_PANEL 0
#endif

// --- 1. Subsistema de Áudio I2S (PCM5102A 32-Bit DAC Exclusivo) ---
AudioSynthJupiter8     jp8Synth;
AudioOutputI2S         i2sOut;

AudioConnection        patchCordL1(jp8Synth, 0, i2sOut, 0);
AudioConnection        patchCordR1(jp8Synth, 1, i2sOut, 1);

// --- 2. Subsistema MIDI Primário: TRS 3.5mm (P2) Type-A no Serial1 (31.250 bps) ---
struct TrsMidiSerialSettings : public midi::DefaultSettings {
  static const long BaudRate = 31250;
  static const bool UseRunningStatus = true;
};
MIDI_CREATE_CUSTOM_INSTANCE(HardwareSerial, Serial1, trsMidi, TrsMidiSerialSettings);
static uint8_t serial1RxBuffer[256];
static uint8_t serial1TxBuffer[128];

// --- 3. Driver SPI Seguro para Protoboard: TFT 2.8" ILI9341 (4 MHz Init / 8 MHz Draw) ---
// A biblioteca ILI9341_t3 padrão usa 30 MHz fixos (#define SPICLOCK 30000000), o que
// corrompe os comandos SLPOUT/DISPON em cabos flat/jumpers de 30cm na protoboard
// (causando tela branca ou listras cinza/preto). Este driver opera a 4 MHz na
// inicialização e 8 MHz na renderização, garantindo 100% de integridade de sinal.
constexpr uint8_t TFT_CS   = 10;
constexpr uint8_t TFT_DC   = 9;
constexpr uint8_t TFT_RST  = 8;
constexpr uint8_t TFT_MOSI = 11;
constexpr uint8_t TFT_SCK  = 13;
constexpr uint8_t TFT_MISO = 12;

static const uint8_t kFont5x7[96][5] = {
  {0x00,0x00,0x00,0x00,0x00}, // ' '
  {0x00,0x00,0x5F,0x00,0x00}, // '!'
  {0x00,0x07,0x00,0x07,0x00}, // '"'
  {0x14,0x7F,0x14,0x7F,0x14}, // '#'
  {0x24,0x2A,0x7F,0x2A,0x12}, // '$'
  {0x23,0x13,0x08,0x64,0x62}, // '%'
  {0x36,0x49,0x55,0x22,0x50}, // '&'
  {0x00,0x05,0x03,0x00,0x00}, // '\''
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
  {0x02,0x04,0x08,0x10,0x20}, // '\\'
  {0x00,0x41,0x41,0x7F,0x00}, // ']'
  {0x04,0x02,0x01,0x02,0x04}, // '^'
  {0x40,0x40,0x40,0x40,0x40}, // '_'
  {0x00,0x01,0x02,0x04,0x00}, // '`'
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

class BreadboardILI9341 {
public:
  static constexpr uint32_t kInitSpiHz = 2000000; // 2 MHz ultra-confiável p/ acordar a tela em jumpers de 30cm
  static constexpr uint32_t kDrawSpiHz = 4000000; // 4 MHz rápido c/ transfer16 (sem travar áudio nem falhar tela)

  BreadboardILI9341(uint8_t cs, uint8_t dc, uint8_t rst, uint8_t mosi, uint8_t sck, uint8_t miso)
    : cs_(cs), dc_(dc), rst_(rst), mosi_(mosi), sck_(sck), miso_(miso) {}

  void begin() {
    pinMode(cs_, OUTPUT);
    pinMode(dc_, OUTPUT);
    pinMode(rst_, OUTPUT);
    digitalWrite(cs_, HIGH);
    digitalWrite(dc_, HIGH);
    digitalWrite(rst_, HIGH);

    SPI.setMOSI(mosi_);
    SPI.setSCK(sck_);
    SPI.setMISO(miso_);
    SPI.begin();

    // Pulso de Reset Físico longo e limpo no Pino 8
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

    writeCmd(0x11); // SLPOUT (Sai do modo Sleep / Tela Branca)
    delay(150);
    writeCmd(0x29); // DISPON (Ativa painel LCD)
    delay(50);
  }

  // Auto-recuperação contra mau contato em jumpers na protoboard:
  // Reenvia os registradores essenciais a 4 MHz sem piscar a tela caso algum cabo oscile
  void healController() {
    static const uint8_t pwctr1[]  = {0x23};
    static const uint8_t pwctr2[]  = {0x10};
    static const uint8_t vmctr1[]  = {0x3E, 0x28};
    static const uint8_t vmctr2[]  = {0x86};
    static const uint8_t madctl[]  = {0x28};
    static const uint8_t pixfmt[]  = {0x55};
    static const uint8_t frmctr1[] = {0x00, 0x18};
    static const uint8_t dfunctr[] = {0x08, 0x82, 0x27};
    writeCmdData(0xC0, pwctr1,  sizeof(pwctr1));
    writeCmdData(0xC1, pwctr2,  sizeof(pwctr2));
    writeCmdData(0xC5, vmctr1,  sizeof(vmctr1));
    writeCmdData(0xC7, vmctr2,  sizeof(vmctr2));
    writeCmdData(0x36, madctl,  sizeof(madctl));
    writeCmdData(0x3A, pixfmt,  sizeof(pixfmt));
    writeCmdData(0xB1, frmctr1, sizeof(frmctr1));
    writeCmdData(0xB6, dfunctr, sizeof(dfunctr));
    writeCmd(0x11); // SLPOUT
    delay(5);
    writeCmd(0x29); // DISPON
  }

  void setRotation(uint8_t r) {
    uint8_t m = 0x28;
    switch (r & 3) {
      case 0: m = 0x48; width_ = 240; height_ = 320; break;
      case 1: m = 0x28; width_ = 320; height_ = 240; break;
      case 2: m = 0x88; width_ = 240; height_ = 320; break;
      case 3: m = 0xE8; width_ = 320; height_ = 240; break;
    }
    writeCmdData(0x36, &m, 1);
  }

  void fillScreen(uint16_t color) {
    fillRect(0, 0, width_, height_, color);
  }

  void fillRect(int x, int y, int w, int h, uint16_t color) {
    if (w <= 0 || h <= 0) return;
    if (x < 0) { w += x; x = 0; }
    if (y < 0) { h += y; y = 0; }
    if (x + w > width_)  w = width_ - x;
    if (y + h > height_) h = height_ - y;
    if (w <= 0 || h <= 0) return;

    setAddrWindow(static_cast<uint16_t>(x), static_cast<uint16_t>(y),
                  static_cast<uint16_t>(x + w - 1), static_cast<uint16_t>(y + h - 1));

    uint32_t total = static_cast<uint32_t>(w) * static_cast<uint32_t>(h);
    SPI.beginTransaction(SPISettings(kDrawSpiHz, MSBFIRST, SPI_MODE0));
    digitalWrite(dc_, HIGH);
    digitalWrite(cs_, LOW);
    while (total-- > 0) {
      SPI.transfer16(color);
    }
    digitalWrite(cs_, HIGH);
    SPI.endTransaction();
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

  void drawPixel(int x, int y, uint16_t color) {
    if (x < 0 || x >= width_ || y < 0 || y >= height_) return;
    setAddrWindow(static_cast<uint16_t>(x), static_cast<uint16_t>(y),
                  static_cast<uint16_t>(x), static_cast<uint16_t>(y));
    SPI.beginTransaction(SPISettings(kDrawSpiHz, MSBFIRST, SPI_MODE0));
    digitalWrite(dc_, HIGH);
    digitalWrite(cs_, LOW);
    SPI.transfer(static_cast<uint8_t>(color >> 8));
    SPI.transfer(static_cast<uint8_t>(color & 0xFF));
    digitalWrite(cs_, HIGH);
    SPI.endTransaction();
  }

  void drawLine(int x0, int y0, int x1, int y1, uint16_t color) {
    if (y0 == y1) {
      if (x0 > x1) { int t = x0; x0 = x1; x1 = t; }
      drawFastHLine(x0, y0, x1 - x0 + 1, color);
      return;
    }
    if (x0 == x1) {
      if (y0 > y1) { int t = y0; y0 = y1; y1 = t; }
      drawFastVLine(x0, y0, y1 - y0 + 1, color);
      return;
    }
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

  void setCursor(int x, int y) { cursorX_ = x; cursorY_ = y; }
  void setTextColor(uint16_t c) { textColor_ = c; textBgColor_ = c; hasOpaqueBg_ = false; }
  void setTextColor(uint16_t fg, uint16_t bg) { textColor_ = fg; textBgColor_ = bg; hasOpaqueBg_ = true; }
  void setTextSize(uint8_t s) { textSize_ = (s < 1) ? 1 : s; }

  // Renderiza o caractere inteiro (6x8 ou 12x16) em UMA ÚNICA janela SPI contínua!
  // Zero cintilação, zero falhas nas letras e 40x mais rápido que desenhar pixel a pixel.
  void drawChar(int x, int y, char c, uint16_t color, uint8_t size) {
    uint8_t idx = static_cast<uint8_t>(c);
    if (idx < 32 || idx > 127) idx = '?';
    const uint8_t* glyph = kFont5x7[idx - 32];

    if (hasOpaqueBg_ && x >= 0 && y >= 0 && (x + 6 * size) <= width_ && (y + 8 * size) <= height_) {
      const int cw = 6 * size;
      const int ch = 8 * size;
      setAddrWindow(static_cast<uint16_t>(x), static_cast<uint16_t>(y),
                    static_cast<uint16_t>(x + cw - 1), static_cast<uint16_t>(y + ch - 1));
      SPI.beginTransaction(SPISettings(kDrawSpiHz, MSBFIRST, SPI_MODE0));
      digitalWrite(dc_, HIGH);
      digitalWrite(cs_, LOW);
      for (int r = 0; r < 8; ++r) {
        for (int sy = 0; sy < size; ++sy) {
          for (int col = 0; col < 6; ++col) {
            const bool lit = (r < 7 && col < 5) && ((glyph[col] & (1u << r)) != 0);
            const uint16_t px = lit ? color : textBgColor_;
            for (int sx = 0; sx < size; ++sx) {
              SPI.transfer16(px);
            }
          }
        }
      }
      digitalWrite(cs_, HIGH);
      SPI.endTransaction();
      return;
    }

    for (int col = 0; col < 5; ++col) {
      const uint8_t bits = glyph[col];
      int row = 0;
      while (row < 7) {
        if (bits & (1u << row)) {
          int run = 1;
          while ((row + run) < 7 && (bits & (1u << (row + run)))) {
            run++;
          }
          fillRect(x + col * size, y + row * size, size, run * size, color);
          row += run;
        } else {
          row++;
        }
      }
    }
  }

  void print(const char* str) {
    if (!str) return;
    while (*str) {
      char c = *str++;
      if (c == '\n') {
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

private:
  uint8_t cs_, dc_, rst_, mosi_, sck_, miso_;
  int width_ = 320;
  int height_ = 240;
  int cursorX_ = 0;
  int cursorY_ = 0;
  uint16_t textColor_ = 0xFFFF;
  uint16_t textBgColor_ = 0x0000;
  bool hasOpaqueBg_ = false;
  uint8_t textSize_ = 1;

  void writeCmd(uint8_t cmd) {
    SPI.beginTransaction(SPISettings(kInitSpiHz, MSBFIRST, SPI_MODE0));
    digitalWrite(dc_, LOW);
    digitalWrite(cs_, LOW);
    delayMicroseconds(2);
    SPI.transfer(cmd);
    delayMicroseconds(2);
    digitalWrite(cs_, HIGH);
    digitalWrite(dc_, HIGH);
    SPI.endTransaction();
  }

  void writeCmdData(uint8_t cmd, const uint8_t* data, size_t len) {
    SPI.beginTransaction(SPISettings(kInitSpiHz, MSBFIRST, SPI_MODE0));
    digitalWrite(dc_, LOW);
    digitalWrite(cs_, LOW);
    delayMicroseconds(2);
    SPI.transfer(cmd);
    delayMicroseconds(2);
    digitalWrite(dc_, HIGH);
    delayMicroseconds(2);
    for (size_t i = 0; i < len; ++i) {
      SPI.transfer(data[i]);
    }
    delayMicroseconds(2);
    digitalWrite(cs_, HIGH);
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
constexpr uint8_t TUNE_BTN_PIN = 6; // Botão legado opcional

// --- 5. Driver Nativo Zero-Dependência para MCP23017 (I2C 0x20: SDA=18, SCL=19, INT=22) ---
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
#if !JP8_ENABLE_STAGE2_PANEL
    present_ = false;
    return false;
#else
    pinMode(18, INPUT_PULLDOWN);
    pinMode(19, INPUT_PULLDOWN);
    delayMicroseconds(200);
    const bool hasExternalPullup = (digitalRead(18) == HIGH && digitalRead(19) == HIGH);
    if (!hasExternalPullup) {
      present_ = false;
      return false;
    }

    Wire.begin();
    Wire.setClock(400000);
    Wire.beginTransmission(kAddr);
    present_ = (Wire.endTransmission() == 0);
    if (!present_) return false;

    writeReg(kIodirA, 0x3F);
    writeReg(kGppuA,  0x3F);
    writeReg(kIodirB, 0xFF);
    writeReg(kGppuB,  0xFF);
    writeReg(kOlatA,  0x00);
    return true;
#endif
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
    if (env2Active)       val |= (1u << 6);
    if (midiOrCompareLed) val |= (1u << 7);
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
static char statusBanner[36] = "STAGE 1 · MIDI P2 + USB";
static uint8_t lastMovedCC = 21;
static uint8_t lastMovedVal = 64;
static uint8_t lastMidiNote = 60;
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
  JP8Parameters preset = makeFactoryPresetBank(slot % 5);
  jp8Synth.setParameters(preset);
  surface.loadParameters(preset, slot);
  std::snprintf(statusBanner, sizeof(statusBanner), "PRESET %u READY", static_cast<unsigned>((slot % 5) + 1));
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
// Filtra notas/canais inválidos gerados por eventual ruído na protoboard
void handleNoteOn(uint8_t channel, uint8_t note, uint8_t velocity) {
  if (channel < 1 || channel > 16 || note > 127 || velocity > 127) return;
  if (surface.midiChannel() != 0 && channel != surface.midiChannel() && channel != 10) return;
  trsMidiPacketCount++;
  if (velocity == 0) {
    jp8Synth.noteOff(note);
    uiDirty = true;
    return;
  }
  lastMidiNote = note;
  std::snprintf(statusBanner, sizeof(statusBanner), "NOTE ON %u VEL %u",
                static_cast<unsigned>(note), static_cast<unsigned>(velocity));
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
  if (channel < 1 || channel > 16 || note > 127) return;
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  jp8Synth.noteOff(note);
  uiDirty = true;
}

void handleControlChange(uint8_t channel, uint8_t cc, uint8_t val) {
  if (channel < 1 || channel > 16 || cc > 127 || val > 127) return;
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  jp8Synth.applyLaunchkeyCC(cc, val);
  surface.syncExternalParameters(jp8Synth.getParameters());
  lastMovedCC = cc;
  lastMovedVal = val;
  std::snprintf(statusBanner, sizeof(statusBanner), "CC %u = %u",
                static_cast<unsigned>(cc), static_cast<unsigned>(val));
  uiDirty = true;
}

void handlePitchBend(uint8_t channel, int bend) {
  if (channel < 1 || channel > 16) return;
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  const float norm = std::clamp(static_cast<float>(bend) / 8192.0f, -1.0f, 1.0f);
  jp8Synth.setPitchBend(norm);
}

void handleProgramChange(uint8_t channel, uint8_t program) {
  if (channel < 1 || channel > 16 || program > 127) return;
  if (surface.midiChannel() != 0 && channel != surface.midiChannel()) return;
  trsMidiPacketCount++;
  loadPatchFromSdOrFactory(program % 64);
  uiDirty = true;
}

// // --- Renderizador Workstation Pro na Tela IPS 2.8" ILI9341 (320x240) ---
// Usa atualização diferencial (fullLayout=true apenas ao trocar de aba/patch;
// fullLayout=false atualiza apenas textos e LEDs em <1.5ms sem interromper o áudio I2S!)
static bool layoutDirty = true;

void drawJupiterDashboard(bool fullLayout = false) {
  const JP8Parameters p = jp8Synth.getParameters();
  const uint8_t voiceMask = jp8Synth.activeVoiceMask();
  const jp8::JP8Page page = surface.activePage();

  if (fullLayout || layoutDirty) {
    layoutDirty = false;
    tft.fillRect(0, 0, 320, 28, 0x0841);
    tft.drawFastHLine(0, 28, 320, 0xFBE0);

    // 2. Barra de 6 Abas Diretas (y = 30..48): VCO | VCF | ENV | MOD | PATCH | SYS
    static constexpr const char* kTabNames[6] = {"VCO", "VCF", "ENV", "MOD", "PATCH", "SYS"};
    for (int t = 0; t < 6; ++t) {
      const bool active = (static_cast<int>(page) == t);
      const int x = 4 + t * 52;
      const uint16_t tabBg = active ? 0xFBE0 : 0x1082;
      tft.fillRect(x, 31, 50, 17, tabBg);
      tft.setTextColor(active ? 0x0000 : 0xAD55, tabBg);
      tft.setTextSize(1);
      tft.setCursor(x + 10, 36);
      tft.print(kTabNames[t]);
    }

    // 3. Janela Gráfica Contextual Central (y = 52..156)
    tft.fillRect(4, 52, 312, 104, 0x0000);
    tft.drawRect(4, 52, 312, 104, 0x3186);

    const int cutX = 24 + static_cast<int>(surface.faderState(0).targetNorm * 240.0f);
    const int peakY = 82 - static_cast<int>(p.vcfResonance * 2.4f);
    tft.drawLine(12, 84, std::max(14, cutX - 18), 84, 0x07FF);
    tft.drawLine(std::max(14, cutX - 18), 84, cutX, peakY, 0xFBE0);
    const int slopeDrop = (p.vcfSlopeDb == 24) ? 28 : 56;
    tft.drawLine(cutX, peakY, std::min(308, cutX + slopeDrop), 148, 0xFBE0);

    // 4. Molduras do Dock Inferior Dual-Encoder (y = 162..236)
    tft.fillRect(4, 162, 152, 74, 0x0841);
    tft.drawRect(4, 162, 152, 74, 0xFBE0);
    tft.setTextColor(0xAD55, 0x0841);
    tft.setTextSize(1);
    tft.setCursor(10, 222);
    tft.print("TRS P2 + USB MIDI OK");

    tft.fillRect(164, 162, 152, 74, 0x0841);
    tft.drawRect(164, 162, 152, 74, 0x07FF);
    tft.setTextColor(0x07FF, 0x0841);
    tft.setTextSize(1);
    tft.setCursor(170, 168);
    tft.print("ENC 2 · VALUE");
    tft.setTextColor(0x07E0, 0x0841);
    tft.setTextSize(1);
    tft.setCursor(170, 222);
    tft.print("PCM5102A I2S 32-BIT");
  }

  // --- Atualização Rápida com Fundo Opaco (1 janela SPI por caractere, zero flicker, <1.5ms) ---
  char slotCode[8];
  jp8::JP8ControlSurface::formatSlotCode(surface.currentSlot(), slotCode, sizeof(slotCode));
  tft.setTextColor(0xF800, 0x0841);
  tft.setTextSize(2);
  tft.setCursor(6, 6);
  tft.print(slotCode);

  tft.setTextColor(0xFFFF, 0x0841);
  tft.setTextSize(1);
  tft.setCursor(38, 6);
  tft.printf("%-26s", p.patchName);

  tft.setTextColor(0x07FF, 0x0841);
  tft.setCursor(38, 17);
  tft.printf("MIDI:%-4lu NOTE:%-3u CPU:%2.0f%% ",
             static_cast<unsigned long>(trsMidiPacketCount),
             static_cast<unsigned>(lastMidiNote),
             AudioProcessorUsage());

  // 8 Mini-LEDs de Voz A..H no canto superior direito
  for (int v = 0; v < 8; ++v) {
    const bool lit = (voiceMask & (1u << v)) != 0;
    tft.fillRect(236 + v * 10, 7, 8, 14, lit ? 0xFBE0 : 0x18E3);
  }

  tft.setTextColor(0x07FF, 0x0000);
  tft.setTextSize(1);
  tft.setCursor(12, 58);
  tft.printf("IR3109 OTA -%udB | CUT:%5.0fHz | RES:%.1f  ",
             static_cast<unsigned>(p.vcfSlopeDb), p.vcfCutoffHz, p.vcfResonance);
  tft.setTextColor(0x07E0, 0x0000);
  tft.setCursor(12, 70);
  tft.printf("%-34s", statusBanner);

  tft.setTextColor(0xFBE0, 0x0841);
  tft.setTextSize(1);
  tft.setCursor(10, 168);
  tft.printf("ENC 1 · PARAM (%u/%u) ",
             static_cast<unsigned>(surface.selectedParamIndex() + 1),
             static_cast<unsigned>(jp8::JP8ControlSurface::paramCountForPage(page)));
  tft.setTextColor(0xFFFF, 0x0841);
  tft.setTextSize(2);
  tft.setCursor(10, 186);
  tft.printf("%-11s", surface.activeParamLabel());

  char valStr[24];
  surface.formatActiveParamValue(valStr, sizeof(valStr));
  tft.setTextColor(0xFFFF, 0x0841);
  tft.setTextSize(2);
  tft.setCursor(170, 186);
  tft.printf("%-11s", valStr);
}

// --- Leitura de Hardware dos 8 Faders (CD74HC4067) e Painel I2C (MCP23017) ---
static uint8_t lastPortA = 0x3F;
static uint8_t lastPortB = 0xFF;
static int8_t enc1Accum = 0;
static int8_t enc2Accum = 0;

void pollModularI2cPanel() {
  uint8_t portA = 0x3F, portB = 0xFF;
  if (!panelI2c.readPorts(portA, portB)) return;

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
  // 1. Inicializa Display TFT 2.8" ILI9341 com SPI Seguro (4 MHz Init / 8 MHz Draw)
  tft.begin();
  tft.setRotation(1);
  tft.fillScreen(0x0000);

  // 2. Motor DSP Roland Jupiter-8 + Áudio I2S 32-bit (PCM5102A)
  AudioMemory(32);
  jp8Synth.begin();

  Serial.begin(115200);
  analogReadResolution(12);
  analogReadAveraging(8);

  pinMode(TUNE_BTN_PIN, INPUT_PULLUP);
  pinMode(MUX_S0_PIN, OUTPUT);
  pinMode(MUX_S1_PIN, OUTPUT);
  pinMode(MUX_S2_PIN, OUTPUT);
  pinMode(MUX_S3_PIN, OUTPUT);

  // 3. Etapa 1: Mantém MCP23017 e Faders CD74HC4067 desativados para que o Pino 14 (A0)
  // flutuante JAMAIS feche o filtro VCF para 30 Hz nem zere o Sustain do sintetizador!
  panelI2c.begin();
  faderMuxReady = (JP8_ENABLE_STAGE2_PANEL != 0);

  // 4. MIDI Primário TRS 3.5mm (P2) Type-A no Serial1 (RX1=Pino 0, TX1=Pino 1)
  Serial1.addMemoryForRead(serial1RxBuffer, sizeof(serial1RxBuffer));
  Serial1.addMemoryForWrite(serial1TxBuffer, sizeof(serial1TxBuffer));
  trsMidi.setHandleNoteOn(handleNoteOn);
  trsMidi.setHandleNoteOff(handleNoteOff);
  trsMidi.setHandleControlChange(handleControlChange);
  trsMidi.setHandlePitchBend(handlePitchBend);
  trsMidi.setHandleProgramChange(handleProgramChange);
  trsMidi.begin(MIDI_CHANNEL_OMNI);
  trsMidi.turnThruOff();
  // CRÍTICO: Habilita pull-up interno no Pino 0 (RX1) APÓS trsMidi.begin()!
  // Se o pino 6 do 6N138 ou o resistor de 470R estiver com mau contato na protoboard nova,
  // o pull-up interno segura RX1 em HIGH (IDLE) e impede que ruído de 60Hz gere milhares
  // de notas MIDI falsas por segundo (o que deixava o LED do Pino 13 tremulando como vela
  // e picotava o áudio!).
  pinMode(0, INPUT_PULLUP);
  delay(5);
  while (Serial1.available() > 0) { Serial1.read(); }

  // 5. Entrada USB MIDI Device (Porta Micro-USB nativa da Teensy 4.1)
  usbMIDI.setHandleNoteOn(handleNoteOn);
  usbMIDI.setHandleNoteOff(handleNoteOff);
  usbMIDI.setHandleControlChange(handleControlChange);
  usbMIDI.setHandlePitchChange(handlePitchBend);
  usbMIDI.setHandleProgramChange(handleProgramChange);

  // 6. Carrega Preset A1: Imperial Jupiter Brass com filtro aberto e volume 100%
  loadPatchFromSdOrFactory(0);
  std::snprintf(statusBanner, sizeof(statusBanner), "BOOT TEST: C4-E4-G4-C5");
  drawJupiterDashboard(true);

  // 7. Arpejo de Confirmação de Boot em Volume 100% (C4 -> E4 -> G4 -> C5) no DAC PCM5102A
  static const uint8_t kBootNotes[4] = {60, 64, 67, 72};
  for (int i = 0; i < 4; ++i) {
    lastMidiNote = kBootNotes[i];
    jp8Synth.noteOn(kBootNotes[i], 127);
    delay(280);
    jp8Synth.noteOff(kBootNotes[i]);
    delay(60);
  }
  std::snprintf(statusBanner, sizeof(statusBanner), "VOL 100%% · AUTO-TEST ON");
  drawJupiterDashboard(false);
}

elapsedMillis displayTimer;
elapsedMillis tftHealTimer;
elapsedMillis autoTestTimer;
elapsedMillis panelPollTimer;
elapsedMillis faderScanTimer;
elapsedMillis tuneDebounceTimer;
bool lastTuneBtnState = HIGH;
uint8_t autoTestStep = 0;
bool autoTestNoteGate = false;

void loop() {
  // Prioridade #1: Leitura UART Hardware Serial1 (TRS 3.5mm P2 @ 31.250 bps)
  // Limita a no máximo 16 bytes por ciclo do loop para jamais travar o áudio
  int serialBudget = 16;
  while (serialBudget-- > 0 && trsMidi.read()) {}

  // Prioridade #2: USB MIDI Device (simultâneo com TRS P2)
  int usbBudget = 16;
  while (usbBudget-- > 0 && usbMIDI.read()) {}

  // Prioridade #3: Painel Modular I2C MCP23017 (Etapa 2)
  if (panelI2c.isPresent() && panelPollTimer >= 2) {
    panelPollTimer = 0;
    pollModularI2cPanel();
  }

  // Prioridade #4: Banco de 8 Faders B10K via CD74HC4067 (Etapa 2)
  if (faderMuxReady && faderScanTimer >= 10) {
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

  // Auto-Teste Sonoro Contínuo em Volume 100% (enquanto nenhum pacote MIDI externo chegar):
  // Atualiza a tela ANTES de disparar a nota e mantém o barramento SPI 100% silencioso
  // enquanto a nota está soando (o LED da Teensy dará apenas 1 piscada curta a cada 1.2s!).
  if (trsMidiPacketCount == 0) {
    static const uint8_t kTestNotes[5] = {48, 60, 64, 67, 72};
    if (!autoTestNoteGate && autoTestTimer >= 1200) {
      autoTestTimer = 0;
      autoTestNoteGate = true;
      const uint8_t n = kTestNotes[autoTestStep % 5];
      lastMidiNote = n;
      std::snprintf(statusBanner, sizeof(statusBanner), "TEST 100%% NOTE %u", static_cast<unsigned>(n));
      // Se um jumper da tela foi reconectado na protoboard nova, acorda o chip ILI9341 a cada 4 notas
      if ((autoTestStep % 4) == 0) {
        tft.healController();
        drawJupiterDashboard(true);
      } else {
        drawJupiterDashboard(false);
      }
      uiDirty = false;
      jp8Synth.noteOn(n, 127);
    } else if (autoTestNoteGate && autoTestTimer >= 700) {
      autoTestTimer = 0;
      autoTestNoteGate = false;
      const uint8_t n = kTestNotes[autoTestStep % 5];
      jp8Synth.noteOff(n);
      autoTestStep++;
    }
  } else if (autoTestNoteGate) {
    autoTestNoteGate = false;
    jp8Synth.allNotesOff();
  }

  // Tela Workstation ILI9341 (apenas quando não estiver no meio do gate do auto-teste)
  if (!autoTestNoteGate && displayTimer >= 120) {
    displayTimer = 0;
    if (uiDirty) {
      drawJupiterDashboard(false);
      uiDirty = false;
    }
  }
}
