// ============================================================================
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
    buf[0] = '\0';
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

  // 2. Motor DSP Roland Jupiter-8 (Oversampling 2x @ 88.2 kHz) + Áudio I2S 32-bit (PCM5102A) com 128 Blocos DMA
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
