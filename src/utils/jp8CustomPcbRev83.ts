/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Roland Jupiter-8 Teensy 4.1 — Modular PCB Engine (Rev 8.4 — 200.0 × 150.0 mm FR-4 · 8 Encoders EC11 + Pedais + USB-C BOB-15100)
 *
 * Baseline active Mainboard architecture (paired with the 76.0 × 38.0 mm Raised Button Daughterboard):
 * 1. 8× Universal Infinite Rotary Encoders (EC11 with push-switch, 5-pin + 2 grounded mounting tabs):
 *    - Left column (ENC1..ENC4 / K1..K4): x = 33.5 mm | Right column (ENC5..ENC8 / K5..K8): x = 166.5 mm
 *    - Vertically centered around y = 75.0 mm: y = 39.0, 63.0, 87.0, 111.0 mm (24.0 mm pitch)
 *    - 16 rotation quadrature signals (A/B) direct to Teensy 4.1 GPIOs + 8 push switches to MCP23017 GPA0..GPA7
 * 2. All External Ports Aligned on Top Rear Edge (y = 0 mm, P2 & USB-C protruding ~2.2–2.4 mm flush for enclosure):
 *    - J_MIDI (JST-XH 3P), J_USBC (Red 6-pin BOB-15100 USB-C), U3 GY-PCM5102A (32×17mm real KiCad footprint, Audio P2), J_EXP (JST-XH 3P), J_SUS (JST-XH 3P)
 * 3. Central 2.8" SPI TFT (100×75mm), U2 MCP23017 under TFT, U1 Teensy 4.1, and 76×38mm Raised Button Daughterboard.
 */

import {
  BUTTON_SUBBOARD_SPEC,
  BUTTON_SUBBOARD_TRACES,
  TACTILE_BUTTON_SPECS,
  buildButtonSubboardPads,
  maximizePhenolicCopperTraces,
  renderTonerBoardElementsSvg,
  runSingleSidedDrc,
  type CustomPcbBomItem,
  type CustomPcbComponent,
  type CustomPcbDrcReport,
  type CustomPcbJumper,
  type CustomPcbPad,
  type CustomPcbSpec,
  type CustomPcbTrace,
  type CustomPcbVia,
  type PcbNetGroup,
  type SolderMaskColor,
} from './jp8CustomPcbEngine.ts';
import {
  REV83_COPPER_LOGO_BRAND,
  REV83_COPPER_LOGO_SUBTITLE,
  buildRev83CopperLogo,
  renderRev83CopperLogoKicadLines,
  renderRev83CopperLogoSvg,
} from './jp8CopperLogo.ts';

export type PcbRevisionId = 'REV_8_3';

export interface EncoderPcbSpec {
  readonly refDes: string;
  readonly knobCode: string; // K1..K8
  readonly side: 'LEFT' | 'RIGHT';
  readonly cx: number;
  readonly cy: number;
  readonly netA: string;
  readonly netB: string;
  readonly netSw: string;
  readonly teensyPinA: string;
  readonly teensyPinB: string;
  readonly mcpPinSw: string; // GPA0..GPA7
  readonly labelPt: string;
}

export const REV83_SHIFT_X_MM = 10.0; // Expands Rev 8.3 to exact 200.0 x 150.0 mm (20 x 15 cm FR-4) centered at X = 100.0 mm
export const REV83_BUTTON_SUBBOARD_ORIGIN_ON_MAIN = { xMm: 62.0, yMm: 105.0 } as const;

const shiftRev83X = (x: number): number => Number((x + REV83_SHIFT_X_MM).toFixed(2));

export const REV83_PCB_SPEC: CustomPcbSpec = {
  name: 'JP-8 TEENSY 4.1 FACE SIMPLES (REV 8.4 · 20×15cm FR-4 · 8 ENCODERS + PEDAIS + USB-C 6P)',
  revision: 'REV 8.4 · 200×150 mm (20×15 cm) · 1 FACE (B.Cu) · 8× EC11 + EXP + SUS + USB-C BOB-15100',
  widthMm: 200.0,
  heightMm: 150.0,
  thicknessMm: 1.6,
  layers: 1,
  copperOz: 1.0,
  minTrackMm: 0.85,
  minClearanceMm: 0.4,
  mountingHoles: [
    { id: 'MH1', xMm: 6.0, yMm: 6.0, drillMm: 3.2, padMm: 6.0 },
    { id: 'MH2', xMm: 194.0, yMm: 6.0, drillMm: 3.2, padMm: 6.0 },
    { id: 'MH3', xMm: 6.0, yMm: 144.0, drillMm: 3.2, padMm: 6.0 },
    { id: 'MH4', xMm: 194.0, yMm: 144.0, drillMm: 3.2, padMm: 6.0 },
  ],
};

/**
 * 8× Universal EC11 Rotary Encoders with Push Switch (centered symmetrically around X = 100.0 mm on 200×150 mm FR-4):
 * - Left column (K1..K4): cx = 33.5 mm (23.5 mm from TFT left edge 57 mm, 33.5 mm from board edge 0 mm)
 * - Right column (K5..K8): cx = 166.5 mm (23.5 mm from TFT right edge 143 mm, 33.5 mm from board edge 200 mm)
 * - Vertically centered around y = 75.0 mm: y = 39.0, 63.0, 87.0, 111.0 mm (24.0 mm pitch)
 * - Rotated 90° facing inward so rotation pins (A/C/B) face Teensy and push pins (SW1/SW2) face the outer bus.
 */
const RAW_REV83_ENCODER_SPECS: ReadonlyArray<EncoderPcbSpec> = [
  // Left Column (x = 23.5 mm)
  {
    refDes: 'ENC1',
    knobCode: 'K1',
    side: 'LEFT',
    cx: 23.5,
    cy: 39.0,
    netA: 'ENC1_A',
    netB: 'ENC1_B',
    netSw: 'ENC1_SW',
    teensyPinA: '23',
    teensyPinB: '17',
    mcpPinSw: 'GPA3 (Pin 24)',
    labelPt: 'K1 · Param 1',
  },
  {
    refDes: 'ENC2',
    knobCode: 'K2',
    side: 'LEFT',
    cx: 23.5,
    cy: 63.0,
    netA: 'ENC2_A',
    netB: 'ENC2_B',
    netSw: 'ENC2_SW',
    teensyPinA: '16',
    teensyPinB: '2',
    mcpPinSw: 'GPA2 (Pin 23)',
    labelPt: 'K2 · Param 2',
  },
  {
    refDes: 'ENC3',
    knobCode: 'K3',
    side: 'LEFT',
    cx: 23.5,
    cy: 87.0,
    netA: 'ENC3_A',
    netB: 'ENC3_B',
    netSw: 'ENC3_SW',
    teensyPinA: '3',
    teensyPinB: '4',
    mcpPinSw: 'GPA1 (Pin 22)',
    labelPt: 'K3 · Param 3',
  },
  {
    refDes: 'ENC4',
    knobCode: 'K4',
    side: 'LEFT',
    cx: 23.5,
    cy: 111.0,
    netA: 'ENC4_A',
    netB: 'ENC4_B',
    netSw: 'ENC4_SW',
    teensyPinA: '5',
    teensyPinB: '6',
    mcpPinSw: 'GPA0 (Pin 21)',
    labelPt: 'K4 · Param 4',
  },
  // Right Column (x = 156.5 mm)
  {
    refDes: 'ENC5',
    knobCode: 'K5',
    side: 'RIGHT',
    cx: 156.5,
    cy: 39.0,
    netA: 'ENC5_A',
    netB: 'ENC5_B',
    netSw: 'ENC5_SW',
    teensyPinA: '34',
    teensyPinB: '35',
    mcpPinSw: 'GPA4 (Pin 25)',
    labelPt: 'K5 · Param 5',
  },
  {
    refDes: 'ENC6',
    knobCode: 'K6',
    side: 'RIGHT',
    cx: 156.5,
    cy: 63.0,
    netA: 'ENC6_A',
    netB: 'ENC6_B',
    netSw: 'ENC6_SW',
    teensyPinA: '36',
    teensyPinB: '37',
    mcpPinSw: 'GPA5 (Pin 26)',
    labelPt: 'K6 · Param 6',
  },
  {
    refDes: 'ENC7',
    knobCode: 'K7',
    side: 'RIGHT',
    cx: 156.5,
    cy: 87.0,
    netA: 'ENC7_A',
    netB: 'ENC7_B',
    netSw: 'ENC7_SW',
    teensyPinA: '29',
    teensyPinB: '30',
    mcpPinSw: 'GPA6 (Pin 27)',
    labelPt: 'K7 · Param 7',
  },
  {
    refDes: 'ENC8',
    knobCode: 'K8',
    side: 'RIGHT',
    cx: 156.5,
    cy: 111.0,
    netA: 'ENC8_A',
    netB: 'ENC8_B',
    netSw: 'ENC8_SW',
    teensyPinA: '31',
    teensyPinB: '32',
    mcpPinSw: 'GPA7 (Pin 28)',
    labelPt: 'K8 · Param 8',
  },
];

export const REV83_ENCODER_SPECS: ReadonlyArray<EncoderPcbSpec> = RAW_REV83_ENCODER_SPECS.map((enc) => ({
  ...enc,
  cx: shiftRev83X(enc.cx),
}));

/**
 * 23 Short Straight Top-Side Wire Jumpers (Pontes de Fio no Lado dos Componentes).
 * All 16 encoder rotation traces & all 8 encoder push traces run 100% flat in B.Cu with 0 signal jumpers!
 */
const RAW_REV83_JUMPERS: ReadonlyArray<CustomPcbJumper> = [
  { id: 'JMP1', netId: 'TFT_SCK', group: 'SPI_TFT', x1Mm: 127.0, y1Mm: 68.64, x2Mm: 127.0, y2Mm: 76.26, lengthMm: 7.62, labelPt: 'JMP1 (TFT SCK · 7.62mm)', crossesNotePt: 'Pula trilha TFT_MISO sob a tela TFT' },
  { id: 'JMP2', netId: 'TFT_DC', group: 'SPI_TFT', x1Mm: 117.0, y1Mm: 81.34, x2Mm: 122.08, y2Mm: 81.34, lengthMm: 5.08, labelPt: 'JMP2 (TFT DC · 5.08mm)', crossesNotePt: 'Pula trilha TFT_CS sob a tela TFT' },
  { id: 'JMP3', netId: 'TFT_RST', group: 'SPI_TFT', x1Mm: 114.5, y1Mm: 83.88, x2Mm: 122.12, y2Mm: 83.88, lengthMm: 7.62, labelPt: 'JMP3 (TFT RESET · 7.62mm)', crossesNotePt: 'Pula trilha TFT_CS sob a tela TFT' },
  { id: 'JMP4', netId: 'I2S_DIN', group: 'I2S_AUDIO', x1Mm: 125.6, y1Mm: 41.75, x2Mm: 130.68, y2Mm: 41.75, lengthMm: 5.08, labelPt: 'JMP4 (I2S DIN · 5.08mm)', crossesNotePt: 'Pula trilha TFT_SCK à direita da Teensy' },
  { id: 'JMP5', netId: 'I2S_DIN', group: 'I2S_AUDIO', x1Mm: 133.2, y1Mm: 41.75, x2Mm: 133.2, y2Mm: 24.42, lengthMm: 17.33, labelPt: 'JMP5 (I2S DIN · 17.33mm)', crossesNotePt: 'Pula feixe ENC5/6 + SUS_SW + I2S_LCK/BCK até o DAC' },
  { id: 'JMP6', netId: 'TFT_SCK', group: 'SPI_TFT', x1Mm: 128.0, y1Mm: 39.52, x2Mm: 128.0, y2Mm: 52.3, lengthMm: 12.78, labelPt: 'JMP6 (TFT SCK · 12.78mm)', crossesNotePt: 'Pula feixe ENC7/8 e +3.3V à direita da Teensy' },
  { id: 'JMP7', netId: 'VCC_3V3', group: 'POWER_3V3', x1Mm: 124.5, y1Mm: 50.0, x2Mm: 129.58, y2Mm: 50.0, lengthMm: 5.08, labelPt: 'JMP7 (+3.3V · 5.08mm)', crossesNotePt: 'Pula TFT_SCK levando +3.3V à tela, R7 e MCP23017' },
  { id: 'JMP8', netId: 'VIN_USB', group: 'EXPANSION_IO', x1Mm: 60.78, y1Mm: 21.8, x2Mm: 66.5, y2Mm: 21.8, lengthMm: 5.72, labelPt: 'JMP8 (USB-C VBUS +5V · 5.72mm)', crossesNotePt: 'Pula descida GND da USB-C levando +5V (VBUS) direto ao VIN da Teensy' },
  { id: 'JMP9', netId: 'GND', group: 'GND_PLANE', x1Mm: 126.5, y1Mm: 93.2, x2Mm: 126.5, y2Mm: 98.28, lengthMm: 5.08, labelPt: 'JMP9 (GND Tela · 5.08mm)', crossesNotePt: 'Pula barramento +3.3V conectando J2 GND ao retorno GND' },
  { id: 'JMP10', netId: 'GND', group: 'GND_PLANE', x1Mm: 96.34, y1Mm: 93.5, x2Mm: 96.34, y2Mm: 98.58, lengthMm: 5.08, labelPt: 'JMP10 (GND MCP · 5.08mm)', crossesNotePt: 'Pula barramento +3.3V levando VSS/C5 do MCP ao GND' },
  { id: 'JMP11', netId: 'GND', group: 'GND_PLANE', x1Mm: 96.34, y1Mm: 34.4, x2Mm: 96.34, y2Mm: 25.0, lengthMm: 9.4, labelPt: 'JMP11 (GND Teensy↔DAC · 9.40mm)', crossesNotePt: 'Pula I2S_BCK/LCK unindo GND_T2 à barra GND do DAC' },
  { id: 'JMP12', netId: 'I2C_SCL', group: 'I2C_PANEL', x1Mm: 107.0, y1Mm: 62.2, x2Mm: 112.08, y2Mm: 62.2, lengthMm: 5.08, labelPt: 'JMP12 (I2C SCL · 5.08mm)', crossesNotePt: 'Pula trilha I2C_SDA sob a tela TFT' },
  { id: 'JMP13', netId: 'MCP_INTA', group: 'I2C_PANEL', x1Mm: 57.0, y1Mm: 27.6, x2Mm: 68.5, y2Mm: 27.6, lengthMm: 11.5, labelPt: 'JMP13 (MCP INTA · 11.50mm)', crossesNotePt: 'Pula trilhas VIN_USB, GND e +3.3V acima da Teensy' },
  { id: 'JMP14', netId: 'MCP_INTA', group: 'I2C_PANEL', x1Mm: 50.8, y1Mm: 31.0, x2Mm: 50.8, y2Mm: 58.6, lengthMm: 27.6, labelPt: 'JMP14 (MCP INTA · 27.60mm)', crossesNotePt: 'Pula feixe completo ENC1..ENC4 + MIDI_RX à esquerda da Teensy' },
  { id: 'JMP15', netId: 'I2C_SCL', group: 'I2C_PANEL', x1Mm: 53.5, y1Mm: 35.15, x2Mm: 53.5, y2Mm: 58.6, lengthMm: 23.45, labelPt: 'JMP15 (I2C SCL · 23.45mm)', crossesNotePt: 'Pula ENC1_B, ENC2_A..ENC4_B + MIDI_RX à esquerda da Teensy' },
  { id: 'JMP16', netId: 'I2C_SDA', group: 'I2C_PANEL', x1Mm: 56.2, y1Mm: 37.15, x2Mm: 56.2, y2Mm: 58.6, lengthMm: 21.45, labelPt: 'JMP16 (I2C SDA · 21.45mm)', crossesNotePt: 'Pula ENC1_B, ENC2_A..ENC4_B + MIDI_RX à esquerda da Teensy' },
  { id: 'JMP17', netId: 'MIDI_RX_TTL', group: 'MIDI_OPT', x1Mm: 47.8, y1Mm: 33.0, x2Mm: 47.8, y2Mm: 45.2, lengthMm: 12.2, labelPt: 'JMP17 (MIDI RX · 12.20mm)', crossesNotePt: 'Pula ENC1_A, ENC1_B e ENC2_A levando MIDI RX ao Pino 0' },
  { id: 'JMP18', netId: 'EXP_ADC', group: 'EXPANSION_IO', x1Mm: 140.46, y1Mm: 37.55, x2Mm: 140.46, y2Mm: 26.8, lengthMm: 10.75, labelPt: 'JMP18 (Pedal Expressão A14 · 10.75mm)', crossesNotePt: 'Pula feixe ENC5/6 + SUS_SW levando A14 ao conector JST-XH J_EXP' },
  { id: 'JMP19', netId: 'GND', group: 'GND_PLANE', x1Mm: 126.5, y1Mm: 129.08, x2Mm: 126.5, y2Mm: 139.24, lengthMm: 10.16, labelPt: 'JMP19 (GND Botões Dir. · 10.16mm)', crossesNotePt: 'Pula feixe Push ENC5..ENC8 levando GND (J_BTN_R/J2/MCP) à espinha inferior' },
  { id: 'JMP20', netId: 'GND', group: 'GND_PLANE', x1Mm: 61.5, y1Mm: 129.08, x2Mm: 61.5, y2Mm: 139.24, lengthMm: 10.16, labelPt: 'JMP20 (GND Botões Esq. · 10.16mm)', crossesNotePt: 'Pula feixe Push ENC5..ENC8 levando GND de J_BTN_L à espinha inferior' },
  { id: 'JMP21', netId: 'VCC_3V3', group: 'POWER_3V3', x1Mm: 51.8, y1Mm: 2.5, x2Mm: 51.8, y2Mm: 7.8, lengthMm: 5.3, labelPt: 'JMP21 (+3.3V MIDI · 5.30mm)', crossesNotePt: 'Pula o anel GND superior levando +3.3V ao 6N138 e R5' },
  { id: 'JMP22', netId: 'VCC_3V3', group: 'POWER_3V3', x1Mm: 78.0, y1Mm: 2.5, x2Mm: 78.0, y2Mm: 7.8, lengthMm: 5.3, labelPt: 'JMP22 (+3.3V Topo DAC/MIDI/EXP · 5.30mm)', crossesNotePt: 'Pula o anel GND superior levando +3.3V da Teensy ao barramento traseiro' },
  { id: 'JMP23', netId: 'VCC_3V3', group: 'POWER_3V3', x1Mm: 143.0, y1Mm: 2.5, x2Mm: 143.0, y2Mm: 7.8, lengthMm: 5.3, labelPt: 'JMP23 (+3.3V J_EXP Ring · 5.30mm)', crossesNotePt: 'Pula o anel GND superior levando +3.3V ao Pino 2 (Ring) de J_EXP' },
];

export const REV83_JUMPERS: ReadonlyArray<CustomPcbJumper> = RAW_REV83_JUMPERS.map((jmp) => ({
  ...jmp,
  x1Mm: shiftRev83X(jmp.x1Mm),
  x2Mm: shiftRev83X(jmp.x2Mm),
}));

const RAW_REV83_PCB_COMPONENTS: ReadonlyArray<CustomPcbComponent> = [
  {
    refDes: 'U5',
    titlePt: 'Tela TFT 2.8" SPI ILI9341 (CENTRO EXATO · Header J2 à Direita)',
    partNumber: '2.8" TFT SPI 240x320 V1.2 (PCB Vermelha)',
    packageType: 'Barra Fêmea 1×14 (J2 Direita) + 1×4 (J4 Esquerda) · +8.5mm',
    mountingNotePt: 'Centralizada em (100,0 × 75,0 mm) na placa 20×15 cm entre as 2 colunas de encoders (K1..K4 à esq., K5..K8 à dir.)',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 47.0,
    yMm: 50.0,
    widthMm: 86.0,
    heightMm: 50.0,
    group: 'SPI_TFT',
    pinSummaryPt: 'J2 (Direita, BAIXO→CIMA): 1:VCC(base) · 2:GND · 3:CS(10) · 4:RST(8) · 5:DC(9) · 6:MOSI(11) · 7:SCK(13) · 8:LED(47Ω) · 9:MISO(12)',
    notesPt: 'Centralização exata na placa 200×150 mm com pinagem SPI 100% compatível com o firmware atual.',
  },
  {
    refDes: 'ENC_L',
    titlePt: 'Coluna Esquerda · 4× Encoders Rotativos EC11 (K1..K4)',
    partNumber: '4× Encoder Rotativo EC11 c/ Push-Button (5 Terminais)',
    packageType: 'Footprint Universal EC11 (5 Pinos + 2 Abas GND) · Centro X=33.5mm',
    mountingNotePt: 'Simétricos na placa 200×150mm em X=33.5mm (33.5mm da borda esq. e 23.5mm da tela TFT); Y=39, 63, 87, 111mm',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 14.0,
    yMm: 30.0,
    widthMm: 19.5,
    heightMm: 90.0,
    group: 'ENCODERS',
    pinSummaryPt: 'Rotação A/B → Teensy (K1:23/17 · K2:16/2 · K3:3/4 · K4:5/6) | Push SW → MCP23017 (K1:GPA3 · K2:GPA2 · K3:GPA1 · K4:GPA0)',
    notesPt: 'Rotação direta na Teensy 4.1 (zero atraso) e push-buttons aproveitando os pinos livres da MCP23017!',
  },
  {
    refDes: 'ENC_R',
    titlePt: 'Coluna Direita · 4× Encoders Rotativos EC11 (K5..K8)',
    partNumber: '4× Encoder Rotativo EC11 c/ Push-Button (5 Terminais)',
    packageType: 'Footprint Universal EC11 (5 Pinos + 2 Abas GND) · Centro X=166.5mm',
    mountingNotePt: '100% simétricos à esquerda: centro em X=166.5mm (23.5mm da tela e 33.5mm da borda dir.); Y=39, 63, 87, 111mm',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 146.5,
    yMm: 30.0,
    widthMm: 19.5,
    heightMm: 90.0,
    group: 'ENCODERS',
    pinSummaryPt: 'Rotação A/B → Teensy (K5:34/35 · K6:36/37 · K7:29/30 · K8:31/32) | Push SW → MCP23017 (K5:GPA4 · K6:GPA5 · K7:GPA6 · K8:GPA7)',
    notesPt: 'Abas laterais metálicas aterradas direto na espinha GND central (X=166.5mm) para blindagem e firmeza mecânica.',
  },
  {
    refDes: 'U2',
    titlePt: 'Controladora MCP23017-E/SP (EMBAIXO da Tela · 16/16 Pinos Aproveitados!)',
    partNumber: 'MCP23017-E/SP',
    packageType: 'Soquete DIP-28 Estreito 7.62 mm (Soldado por Baixo)',
    mountingNotePt: 'Montado sob a tela TFT: Port B (GPB0..7) lê os 8 botões frontais e Port A (GPA0..7) lê os 8 push-buttons dos encoders!',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 72.0,
    yMm: 74.9,
    widthMm: 36.0,
    heightMm: 10.6,
    group: 'I2C_PANEL',
    pinSummaryPt: 'Base GPB0..7(1..8) → 8 Botões | Topo GPA0..3(21..24) → Push K4..K1 · GPA4..7(25..28) → Push K5..K8 | INTA(20)=22 · SCL(12)=19 · SDA(13)=18',
    notesPt: 'Aproveitamento 100% dos 16 canais I/O da MCP23017 economizando 8 GPIOs preciosos da Teensy 4.1.',
  },
  {
    refDes: 'U1',
    titlePt: 'Teensy 4.1 (Horizontal Acima da Tela · 11 GPIOs Livres p/ Expansão!)',
    partNumber: 'PJRC TEENSY41 (ARM Cortex-M7 600 MHz)',
    packageType: '2× Barra Fêmea 1×24 Pinos (Pitch 2.54 mm · Altura 8.5 mm)',
    mountingNotePt: '16 pinos dedicados à rotação dos 8 encoders + A14 (Expressão) + Pino 33 (Sustain) — ainda sobram 11 GPIOs livres!',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 59.2,
    yMm: 29.76,
    widthMm: 61.5,
    heightMm: 18.24,
    group: 'POWER_3V3',
    pinSummaryPt: 'Encoders Esq: 23,17,16,2..6 | Encoders Dir: 34..37,29..32 | Exp: 38(A14) | Sus: 33 | LIVRES: 1(TX1),14,15,24..28,39..41',
    notesPt: 'USB-C traseiro liga direto em VIN, GND e nos pads P_USB_DM / P_USB_DP sem consumir nenhum pino GPIO.',
  },
  {
    refDes: 'J_USBC',
    titlePt: 'Porta USB-C Traseira 6 Pinos (SparkFun BOB-15100 · Alinhada com o P2!)',
    partNumber: 'Breakout USB-C 6 Pinos Vermelho (BOB-15100 · 22.1×14.0mm · Resistores 512 / 5.1kΩ Integrados)',
    packageType: 'Header 1×6 2.54mm (CC2, D+, D-, CC1, GND, VBUS) + Pads P_USB_DP / P_USB_DM',
    mountingNotePt: 'Borda rente a y=0mm (boca metálica projetada ~2.2mm para fora, alinhada na mesma linha traseira do P2 do DAC!)',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 53.54,
    yMm: 0.0,
    widthMm: 22.1,
    heightMm: 12.3,
    group: 'EXPANSION_IO',
    pinSummaryPt: 'Esq→Dir (boca Norte): 1:CC2(5.1kΩ onboard) · 2:D+(→P_USB_DP) · 3:D-(→P_USB_DM) · 4:CC1(5.1kΩ) · 5:GND · 6:VBUS(→VIN)',
    notesPt: 'Modelo vermelho 6 pinos (SparkFun BOB-15100) com 2 resistores 5.1kΩ (512) na própria placa — funciona em cabo USB-C→USB-C!',
  },
  {
    refDes: 'J_EXP',
    titlePt: 'Conector Pedal de Expressão — JST-XH 3 Vias (Passo 2.54 mm)',
    partNumber: 'JST-XH 3P Macho (B3B-XH-A / S3B-XH-A 90°) + Chicote p/ Jack P2/P10 Painel',
    packageType: 'JST-XH 1×3 Polarizado (Passo 2.54 mm · Furo 1.00 mm · Ilha 2.10 mm)',
    mountingNotePt: 'Alinhado na borda traseira (saída Norte) ao lado do DAC e do Sustain — zero fios soldados direto na placa!',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 138.0,
    yMm: 8.2,
    widthMm: 10.0,
    heightMm: 5.8,
    group: 'EXPANSION_IO',
    pinSummaryPt: '1:T(quadrado)=EXP_ADC → Teensy Pino 38 (A14) · 2:R=+3.3V · 3:S=GND (passo exato 2.54 mm)',
    notesPt: 'Aceita chicote JST-XH 3 vias crimpado indo até qualquer jack P2 ou P10 de painel (compatível também com KK-254 e Dupont).',
  },
  {
    refDes: 'J_SUS',
    titlePt: 'Conector Pedal Sustain — JST-XH 3 Vias (Passo 2.54 mm)',
    partNumber: 'JST-XH 3P Macho (B3B-XH-A / S3B-XH-A 90°) + Chicote p/ Jack P2/P10 Painel',
    packageType: 'JST-XH 1×3 Polarizado (Passo 2.54 mm · Furo 1.00 mm · Ilha 2.10 mm)',
    mountingNotePt: 'Alinhado na borda traseira (saída Norte) ao lado da Expressão — destaque rápido sem ferro de solda!',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 154.0,
    yMm: 8.2,
    widthMm: 10.0,
    heightMm: 5.8,
    group: 'EXPANSION_IO',
    pinSummaryPt: '1:T(quadrado)=SUS_SW → Teensy Pino 33 (INPUT_PULLUP) · 2:R=NC · 3:S=GND (passo exato 2.54 mm)',
    notesPt: 'Pluga o chicote JST-XH 3 vias do jack de painel Sustain (TS ou TRS); polaridade NA/NF detectada automaticamente no boot.',
  },
  {
    refDes: 'U3',
    titlePt: 'DAC I2S Estéreo GY-PCM5102A (PCB Roxa 32×17mm · P2 Projetado p/ Fora)',
    partNumber: 'GY-PCM5102A (TI PCM5102A 32-bit/384kHz · Footprint Real KiCad 32.0×17.0mm)',
    packageType: 'Barra Fêmea 1×6 (Dir. VIN..SCK) + 1×9 (Base ΔY=+0.64mm / ΔX=-6.35mm)',
    mountingNotePt: 'Puxado até a borda traseira (y=0.5mm) para o colar do P2 projetar ~2.4mm para fora, alinhado à boca USB-C!',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 98.0,
    yMm: 0.5,
    widthMm: 32.0,
    heightMm: 17.0,
    group: 'I2S_AUDIO',
    pinSummaryPt: 'Dir. 1×6: VIN(3.3V), GND, LCK(20), DIN(7), BCK(21), SCK(GND) | Base 1×9 (real): 3(XSMT)=5(A3V3) · 1,2,4=GND',
    notesPt: 'Footprint 100% fiel ao módulo roxo real (sub-grade +0.64mm / -6.35mm verificada no KiCad e na foto real).',
  },
  {
    refDes: 'J_MIDI',
    titlePt: 'Conector MIDI IN TRS Tipo-A — JST-XH 3 Vias (Passo 2.54 mm)',
    partNumber: 'JST-XH 3P Macho (B3B-XH-A / S3B-XH-A 90°) + Chicote p/ Jack P2/DIN-5 Painel',
    packageType: 'JST-XH 1×3 Polarizado (Passo 2.54 mm · Furo 1.00 mm · Ilha 2.10 mm)',
    mountingNotePt: 'Alinhado na traseira esquerda (corpo real JST-XH 10×5.8mm @ y=8.2..14.0mm) logo acima do 6N138 — destacável',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 34.0,
    yMm: 8.2,
    widthMm: 10.0,
    heightMm: 5.8,
    group: 'MIDI_OPT',
    pinSummaryPt: '1:S=GND · 2:R=DIN 4 (→R4 220Ω→6N138 Pin 2) · 3:T(quadrado)=DIN 5 (→6N138 Pin 3) · passo 2.54 mm',
    notesPt: 'Liga o chicote JST-XH 3 vias ao jack P2 TRS de painel (ou DIN-5) na traseira do gabinete sem soldar fio direto na placa.',
  },
  {
    refDes: 'U4',
    titlePt: 'Optoacoplador MIDI 6N138 (Logo abaixo de J_MIDI)',
    partNumber: '6N138 (High-Speed Darlington Optocoupler)',
    packageType: 'Soquete DIP-8 Horizontal 7.62 mm (Chanfro à Direita)',
    mountingNotePt: 'Reposicionado logo abaixo de J_MIDI em (34.4..44.8, y=17.6..28.0) com folga total acima de K1',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 34.4,
    yMm: 17.6,
    widthMm: 10.4,
    heightMm: 10.4,
    group: 'MIDI_OPT',
    pinSummaryPt: 'Topo: 4:NC, 3:TIP, 2:ANODE(220Ω), 1:NC | Base: 5:GND, 6:VO(Teensy 0 + R5 470Ω), 7:VB(R6 4.7kΩ), 8:+3.3V',
    notesPt: 'Isolamento galvânico completo da entrada MIDI longe dos encoders e do DAC.',
  },
  {
    refDes: 'SW_BANK',
    titlePt: 'Placa Filha dos 8 Botões (76×38 mm · Suspensa +8.5 mm)',
    partNumber: '2× Barra Fêmea 1×5 (Mãe) + 2× Barra Macho 1×5 (Filha) + 8× Tátil 12×12mm',
    packageType: 'Encaixe Bilateral Fêmea/Macho (+8.5mm · 0 Jumpers na Filha!)',
    mountingNotePt: 'Placa filha modular 76×38mm (0 jumpers) com encaixe direto em J_BTN_L e J_BTN_R no mesmo plano da TFT',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 52.0,
    yMm: 105.0,
    widthMm: 76.0,
    heightMm: 38.0,
    group: 'BUTTONS',
    pinSummaryPt: 'J_BTN_L (1→5): GPB0..3, GND | J_BTN_R (1→5): GPB7..4, GND',
    notesPt: 'Placa filha dedicada de 8 botões táteis 12×12mm encaixada bilateralmente sobre a placa mãe.',
  },
];

export const REV83_PCB_COMPONENTS: ReadonlyArray<CustomPcbComponent> = RAW_REV83_PCB_COMPONENTS.map((comp) => ({
  ...comp,
  xMm: shiftRev83X(comp.xMm),
}));

// --- Pad Coordinate Builder for Rev 8.3 (Single-Sided Toner-Transfer DIY Pads in mm) ---
export function buildRev83PcbPads(): CustomPcbPad[] {
  const pads: CustomPcbPad[] = [];

  // 1. U1: Teensy 4.1 (2x24 Female Headers, Rev 8.3 expanded nets)
  const tX0 = 60.78;
  const tYTop = 31.26;
  const tYBot = 46.5;

  const teensyTopPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: 'VIN', name: 'VIN_5V', net: 'VIN_USB', grp: 'EXPANSION_IO' },
    { num: 'GND_T1', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: '3V3_T', name: '+3.3V', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '23', name: 'ENC1_A', net: 'ENC1_A', grp: 'ENCODERS' },
    { num: '22', name: 'MCP_INTA', net: 'MCP_INTA', grp: 'I2C_PANEL' },
    { num: '21', name: 'I2S_BCLK', net: 'I2S_BCK', grp: 'I2S_AUDIO' },
    { num: '20', name: 'I2S_LRCLK', net: 'I2S_LCK', grp: 'I2S_AUDIO' },
    { num: '19', name: 'I2C_SCL', net: 'I2C_SCL', grp: 'I2C_PANEL' },
    { num: '18', name: 'I2C_SDA', net: 'I2C_SDA', grp: 'I2C_PANEL' },
    { num: '17', name: 'ENC1_B', net: 'ENC1_B', grp: 'ENCODERS' },
    { num: '16', name: 'ENC2_A', net: 'ENC2_A', grp: 'ENCODERS' },
    { num: '15', name: 'A1_FREE', net: 'NC_15', grp: 'GND_PLANE' },
    { num: '14', name: 'A0_FREE', net: 'NC_14', grp: 'GND_PLANE' },
    { num: '13', name: 'SPI_SCK', net: 'TFT_SCK', grp: 'SPI_TFT' },
    { num: 'GND_T2', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: '41', name: 'A17_FREE', net: 'NC_41', grp: 'GND_PLANE' },
    { num: '40', name: 'A16_FREE', net: 'NC_40', grp: 'GND_PLANE' },
    { num: '39', name: 'A15_FREE', net: 'NC_39', grp: 'GND_PLANE' },
    { num: '38', name: 'EXP_A14', net: 'EXP_ADC', grp: 'EXPANSION_IO' },
    { num: '37', name: 'ENC6_B', net: 'ENC6_B', grp: 'ENCODERS' },
    { num: '36', name: 'ENC6_A', net: 'ENC6_A', grp: 'ENCODERS' },
    { num: '35', name: 'ENC5_B', net: 'ENC5_B', grp: 'ENCODERS' },
    { num: '34', name: 'ENC5_A', net: 'ENC5_A', grp: 'ENCODERS' },
    { num: '33', name: 'SUS_SW', net: 'SUS_SW', grp: 'EXPANSION_IO' },
  ];

  const teensyBotPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: 'GND_B', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: '0', name: 'RX1_MIDI', net: 'MIDI_RX_TTL', grp: 'MIDI_OPT' },
    { num: '1', name: 'TX1_FREE', net: 'NC_1', grp: 'GND_PLANE' },
    { num: '2', name: 'ENC2_B', net: 'ENC2_B', grp: 'ENCODERS' },
    { num: '3', name: 'ENC3_A', net: 'ENC3_A', grp: 'ENCODERS' },
    { num: '4', name: 'ENC3_B', net: 'ENC3_B', grp: 'ENCODERS' },
    { num: '5', name: 'ENC4_A', net: 'ENC4_A', grp: 'ENCODERS' },
    { num: '6', name: 'ENC4_B', net: 'ENC4_B', grp: 'ENCODERS' },
    { num: '7', name: 'I2S_OUT1A', net: 'I2S_DIN', grp: 'I2S_AUDIO' },
    { num: '8', name: 'TFT_RST', net: 'TFT_RST', grp: 'SPI_TFT' },
    { num: '9', name: 'TFT_DC', net: 'TFT_DC', grp: 'SPI_TFT' },
    { num: '10', name: 'TFT_CS', net: 'TFT_CS', grp: 'SPI_TFT' },
    { num: '11', name: 'SPI_MOSI', net: 'TFT_MOSI', grp: 'SPI_TFT' },
    { num: '12', name: 'SPI_MISO', net: 'TFT_MISO', grp: 'SPI_TFT' },
    { num: '3V3_B', name: '+3.3V', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '24', name: 'A10_FREE', net: 'NC_24', grp: 'GND_PLANE' },
    { num: '25', name: 'A11_FREE', net: 'NC_25', grp: 'GND_PLANE' },
    { num: '26', name: 'A12_FREE', net: 'NC_26', grp: 'GND_PLANE' },
    { num: '27', name: 'A13_FREE', net: 'NC_27', grp: 'GND_PLANE' },
    { num: '28', name: 'D28_FREE', net: 'NC_28', grp: 'GND_PLANE' },
    { num: '29', name: 'ENC7_A', net: 'ENC7_A', grp: 'ENCODERS' },
    { num: '30', name: 'ENC7_B', net: 'ENC7_B', grp: 'ENCODERS' },
    { num: '31', name: 'ENC8_A', net: 'ENC8_A', grp: 'ENCODERS' },
    { num: '32', name: 'ENC8_B', net: 'ENC8_B', grp: 'ENCODERS' },
  ];

  teensyTopPins.forEach((p, idx) => {
    pads.push({
      id: `U1_${p.num}`,
      refDes: 'U1',
      pinNumber: p.num,
      pinName: p.name,
      xMm: Number((tX0 + idx * 2.54).toFixed(2)),
      yMm: tYTop,
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: p.num === 'VIN' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  teensyBotPins.forEach((p, idx) => {
    pads.push({
      id: `U1_${p.num}`,
      refDes: 'U1',
      pinNumber: p.num,
      pinName: p.name,
      xMm: Number((tX0 + idx * 2.54).toFixed(2)),
      yMm: tYBot,
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: p.num === 'GND_B' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 2. U5: Red 2.8" SPI TFT ILI9341 — DEAD CENTER (90.0, 75.0)
  const j2Pins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '1', name: 'VCC', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '2', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: '3', name: 'CS', net: 'TFT_CS', grp: 'SPI_TFT' },
    { num: '4', name: 'RESET', net: 'TFT_RST', grp: 'SPI_TFT' },
    { num: '5', name: 'DC', net: 'TFT_DC', grp: 'SPI_TFT' },
    { num: '6', name: 'SDI(MOSI)', net: 'TFT_MOSI', grp: 'SPI_TFT' },
    { num: '7', name: 'SCK', net: 'TFT_SCK', grp: 'SPI_TFT' },
    { num: '8', name: 'LED', net: 'TFT_LED_A', grp: 'SPI_TFT' },
    { num: '9', name: 'SDO(MISO)', net: 'TFT_MISO', grp: 'SPI_TFT' },
    { num: '10', name: 'T_CLK', net: 'NC_TCLK', grp: 'SPI_TFT' },
    { num: '11', name: 'T_CS', net: 'NC_TCS', grp: 'SPI_TFT' },
    { num: '12', name: 'T_DIN', net: 'NC_TDIN', grp: 'SPI_TFT' },
    { num: '13', name: 'T_DO', net: 'NC_TDO', grp: 'SPI_TFT' },
    { num: '14', name: 'T_IRQ', net: 'NC_TIRQ', grp: 'SPI_TFT' },
  ];

  j2Pins.forEach((p, idx) => {
    pads.push({
      id: `U5_J2_${p.num}`,
      refDes: 'U5',
      pinNumber: p.num,
      pinName: p.name,
      xMm: 130.5,
      yMm: Number((91.5 - idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: idx === 0 ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  ['SD_CLK', 'SD_MISO', 'SD_MOSI', 'SD_CS'].forEach((name, idx) => {
    pads.push({
      id: `U5_J4_${idx + 1}`,
      refDes: 'U5',
      pinNumber: `SD${idx + 1}`,
      pinName: name,
      xMm: 49.5,
      yMm: Number((71.18 + idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: idx === 3 ? 'rect' : 'circle',
      netId: `NC_${name}`,
      group: 'SPI_TFT',
    });
  });

  // 3. U2: MCP23017-E/SP under TFT — ALL 16 I/O PINS USED (GPB0..7 = 8 Buttons, GPA0..7 = 8 Encoder Push Buttons!)
  const mcpBotLeftToRight: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '1', name: 'GPB0', net: 'BTN_GPB0', grp: 'BUTTONS' },
    { num: '2', name: 'GPB1', net: 'BTN_GPB1', grp: 'BUTTONS' },
    { num: '3', name: 'GPB2', net: 'BTN_GPB2', grp: 'BUTTONS' },
    { num: '4', name: 'GPB3', net: 'BTN_GPB3', grp: 'BUTTONS' },
    { num: '5', name: 'GPB4', net: 'BTN_GPB4', grp: 'BUTTONS' },
    { num: '6', name: 'GPB5', net: 'BTN_GPB5', grp: 'BUTTONS' },
    { num: '7', name: 'GPB6', net: 'BTN_GPB6', grp: 'BUTTONS' },
    { num: '8', name: 'GPB7', net: 'BTN_GPB7', grp: 'BUTTONS' },
    { num: '9', name: 'VDD', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '10', name: 'VSS', net: 'GND', grp: 'GND_PLANE' },
    { num: '11', name: 'NC', net: 'NC_MCP11', grp: 'GND_PLANE' },
    { num: '12', name: 'SCL', net: 'I2C_SCL', grp: 'I2C_PANEL' },
    { num: '13', name: 'SDA', net: 'I2C_SDA', grp: 'I2C_PANEL' },
    { num: '14', name: 'NC', net: 'NC_MCP14', grp: 'GND_PLANE' },
  ];

  // Exact monotonic planar mapping: GPA0..GPA3 = K4..K1 Push, GPA4..GPA7 = K5..K8 Push (0 crossings!)
  const mcpTopRightToLeft: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '15', name: 'A0', net: 'GND', grp: 'GND_PLANE' },
    { num: '16', name: 'A1', net: 'GND', grp: 'GND_PLANE' },
    { num: '17', name: 'A2', net: 'GND', grp: 'GND_PLANE' },
    { num: '18', name: 'RESET', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '19', name: 'INTB', net: 'NC_INTB', grp: 'I2C_PANEL' },
    { num: '20', name: 'INTA', net: 'MCP_INTA', grp: 'I2C_PANEL' },
    { num: '21', name: 'GPA0(K4)', net: 'ENC4_SW', grp: 'ENCODERS' },
    { num: '22', name: 'GPA1(K3)', net: 'ENC3_SW', grp: 'ENCODERS' },
    { num: '23', name: 'GPA2(K2)', net: 'ENC2_SW', grp: 'ENCODERS' },
    { num: '24', name: 'GPA3(K1)', net: 'ENC1_SW', grp: 'ENCODERS' },
    { num: '25', name: 'GPA4(K5)', net: 'ENC5_SW', grp: 'ENCODERS' },
    { num: '26', name: 'GPA5(K6)', net: 'ENC6_SW', grp: 'ENCODERS' },
    { num: '27', name: 'GPA6(K7)', net: 'ENC7_SW', grp: 'ENCODERS' },
    { num: '28', name: 'GPA7(K8)', net: 'ENC8_SW', grp: 'ENCODERS' },
  ];

  mcpBotLeftToRight.forEach((p, idx) => {
    pads.push({
      id: `U2_${p.num}`,
      refDes: 'U2',
      pinNumber: p.num,
      pinName: p.name,
      xMm: Number((73.48 + idx * 2.54).toFixed(2)),
      yMm: 84.0,
      drillMm: 0.85,
      padDiameterMm: 1.9,
      shape: p.num === '1' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  mcpTopRightToLeft.forEach((p, idx) => {
    pads.push({
      id: `U2_${p.num}`,
      refDes: 'U2',
      pinNumber: p.num,
      pinName: p.name,
      xMm: Number((106.5 - idx * 2.54).toFixed(2)),
      yMm: 76.38,
      drillMm: 0.85,
      padDiameterMm: 1.9,
      shape: 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 4. J_BTN_L & J_BTN_R (unchanged — 100% compatible with 76x38mm Button Daughterboard!)
  [
    { num: '1', name: 'GPB0(SW1 PÁG-)', net: 'BTN_GPB0', grp: 'BUTTONS' as PcbNetGroup },
    { num: '2', name: 'GPB1(SW5 R1)', net: 'BTN_GPB1', grp: 'BUTTONS' as PcbNetGroup },
    { num: '3', name: 'GPB2(SW2 R2)', net: 'BTN_GPB2', grp: 'BUTTONS' as PcbNetGroup },
    { num: '4', name: 'GPB3(SW6 PÁG+)', net: 'BTN_GPB3', grp: 'BUTTONS' as PcbNetGroup },
    { num: '5', name: 'GND', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
  ].forEach((p, idx) => {
    pads.push({
      id: `J_BTN_L_${p.num}`,
      refDes: 'J_BTN_L',
      pinNumber: p.num,
      pinName: p.name,
      xMm: 58.0,
      yMm: Number((118.92 + idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: idx === 0 ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  [
    { num: '1', name: 'GPB7(SW8 R6)', net: 'BTN_GPB7', grp: 'BUTTONS' as PcbNetGroup },
    { num: '2', name: 'GPB6(SW4 R5)', net: 'BTN_GPB6', grp: 'BUTTONS' as PcbNetGroup },
    { num: '3', name: 'GPB5(SW7 R4)', net: 'BTN_GPB5', grp: 'BUTTONS' as PcbNetGroup },
    { num: '4', name: 'GPB4(SW3 R3)', net: 'BTN_GPB4', grp: 'BUTTONS' as PcbNetGroup },
    { num: '5', name: 'GND', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
  ].forEach((p, idx) => {
    pads.push({
      id: `J_BTN_R_${p.num}`,
      refDes: 'J_BTN_R',
      pinNumber: p.num,
      pinName: p.name,
      xMm: 122.0,
      yMm: Number((118.92 + idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: idx === 0 ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 5. U3: Purple GY-PCM5102A DAC (Rev 8.4 — Flush Rear Edge y = 0.5 mm, P2 barrel protrudes ~2.4 mm north;
  //    exact real KiCad GY-PCM5102 footprint: 1x9 row at SCK + 0.64 mm (y = 15.84) & 1:FLT at SCK - 6.35 mm (x = 121.65)!)
  [
    { num: 'VIN', name: 'VIN(3.3V)', net: 'VCC_3V3', grp: 'POWER_3V3' as PcbNetGroup },
    { num: 'GND', name: 'GND', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: 'LCK', name: 'LCK', net: 'I2S_LCK', grp: 'I2S_AUDIO' as PcbNetGroup },
    { num: 'DIN', name: 'DIN', net: 'I2S_DIN', grp: 'I2S_AUDIO' as PcbNetGroup },
    { num: 'BCK', name: 'BCK', net: 'I2S_BCK', grp: 'I2S_AUDIO' as PcbNetGroup },
    { num: 'SCK', name: 'SCK(GND)', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
  ].forEach((p, idx) => {
    pads.push({
      id: `U3_${p.num}`,
      refDes: 'U3',
      pinNumber: p.num,
      pinName: p.name,
      xMm: 128.0,
      yMm: Number((2.5 + idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: p.num === 'VIN' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  [
    { num: 'LOUT', name: 'L (LINE_L)', net: 'DAC_LOUT', grp: 'I2S_AUDIO' as PcbNetGroup },
    { num: 'AGND2', name: 'G (AGND)', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: 'ROUT', name: 'R (LINE_R)', net: 'DAC_ROUT', grp: 'I2S_AUDIO' as PcbNetGroup },
    { num: 'AGND', name: 'G (Pin 6 GND)', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: 'A3V3', name: '5:A3V3 (+3.3V)', net: 'DAC_XSMT_3V3', grp: 'POWER_3V3' as PcbNetGroup },
    { num: 'FMT', name: '4:FMT (→G)', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: 'XSMT', name: '3:XSMT (→5)', net: 'DAC_XSMT_3V3', grp: 'POWER_3V3' as PcbNetGroup },
    { num: 'DEMP', name: '2:DEMP (→G)', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: 'FLT', name: '1:FLT (→G)', net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
  ].forEach((p, idx) => {
    pads.push({
      id: `U3_${p.num}`,
      refDes: 'U3',
      pinNumber: p.num,
      pinName: p.name,
      xMm: Number((101.33 + idx * 2.54).toFixed(2)),
      yMm: 15.84,
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: p.num === 'A3V3' || p.num === 'FLT' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 6. U4: 6N138 MIDI Optocoupler (shifted cleanly right above K1 -> x = 35.8..43.42, y = 19.0 / 26.62)
  [
    { num: '1', name: 'NC', x: 43.42, y: 19.0, net: 'NC_OPTO1', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: '2', name: 'ANODE', x: 40.88, y: 19.0, net: 'MIDI_ANODE', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: '3', name: 'CATHODE', x: 38.34, y: 19.0, net: 'MIDI_TIP', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: '4', name: 'NC', x: 35.8, y: 19.0, net: 'NC_OPTO4', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: '5', name: 'GND', x: 35.8, y: 26.62, net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: '6', name: 'VO_RX', x: 38.34, y: 26.62, net: 'MIDI_RX_TTL', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: '7', name: 'VB', x: 40.88, y: 26.62, net: 'MIDI_VB', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: '8', name: 'VCC', x: 43.42, y: 26.62, net: 'VCC_3V3', grp: 'POWER_3V3' as PcbNetGroup },
  ].forEach((p) => {
    pads.push({
      id: `U4_${p.num}`,
      refDes: 'U4',
      pinNumber: p.num,
      pinName: p.name,
      xMm: p.x,
      yMm: p.y,
      drillMm: 0.85,
      padDiameterMm: 1.9,
      shape: p.num === '1' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 7. J_MIDI: Polarized JST-XH 3-Pin Male Header (2.54mm pitch, 1.00mm drill, 2.10mm pad -> rear P2/DIN-5 cable harness)
  [
    { num: 'S', name: '1:SLEEVE(GND)', x: 36.46, y: 11.5, net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: 'R', name: '2:RING(DIN4)', x: 39.0, y: 11.5, net: 'MIDI_RING_RAW', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: 'T', name: '3:TIP(DIN5)', x: 41.54, y: 11.5, net: 'MIDI_TIP', grp: 'MIDI_OPT' as PcbNetGroup },
  ].forEach((p) => {
    pads.push({
      id: `J_MIDI_${p.num}`,
      refDes: 'J_MIDI',
      pinNumber: p.num,
      pinName: p.name,
      xMm: p.x,
      yMm: p.y,
      drillMm: 1.0,
      padDiameterMm: 2.1,
      shape: p.num === 'T' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 8. J_USBC: Red 6-Pin SparkFun BOB-15100 USB-C Breakout (22.1×14.0mm, onboard 5.1kΩ CC1/CC2)
  //    Top-down orientation with USB-C mouth pointing NORTH (protruding ~2.2mm past y=0, flush with DAC P2!):
  //    Left -> Right: 1:CC2 · 2:D+ · 3:D- · 4:CC1 · 5:GND · 6:VBUS
  [
    { num: '1', name: 'CC2(5.1kΩ)', x: 58.24, y: 10.5, net: 'NC_USBC_CC2', grp: 'EXPANSION_IO' as PcbNetGroup },
    { num: '2', name: 'USB_DP(D+)', x: 60.78, y: 10.5, net: 'USB_DP', grp: 'EXPANSION_IO' as PcbNetGroup },
    { num: '3', name: 'USB_DM(D-)', x: 63.32, y: 10.5, net: 'USB_DM', grp: 'EXPANSION_IO' as PcbNetGroup },
    { num: '4', name: 'CC1(5.1kΩ)', x: 65.86, y: 10.5, net: 'NC_USBC_CC1', grp: 'EXPANSION_IO' as PcbNetGroup },
    { num: '5', name: 'GND', x: 68.4, y: 10.5, net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: '6', name: 'VBUS_5V', x: 70.94, y: 10.5, net: 'VIN_USB', grp: 'EXPANSION_IO' as PcbNetGroup },
  ].forEach((p) => {
    pads.push({
      id: `J_USBC_${p.num}`,
      refDes: 'J_USBC',
      pinNumber: p.num,
      pinName: p.name,
      xMm: p.x,
      yMm: p.y,
      drillMm: 0.95,
      padDiameterMm: 2.0,
      shape: p.num === '6' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  [
    { id: 'P_USB_DP', num: 'DP', name: 'TEENSY_D+', x: 60.78, y: 15.8, net: 'USB_DP' },
    { id: 'P_USB_DM', num: 'DM', name: 'TEENSY_D-', x: 63.32, y: 15.8, net: 'USB_DM' },
  ].forEach((p) => {
    pads.push({
      id: p.id,
      refDes: 'P_USB',
      pinNumber: p.num,
      pinName: p.name,
      xMm: p.x,
      yMm: p.y,
      drillMm: 0.9,
      padDiameterMm: 2.0,
      shape: p.num === 'DM' ? 'rect' : 'circle',
      netId: p.net,
      group: 'EXPANSION_IO',
    });
  });

  // 9. J_EXP: Rear Expression Pedal JST-XH 3-Pin Male Header (2.54mm pitch, 1.00mm drill, 2.10mm pad -> panel TRS jack)
  [
    { num: 'T', name: '1:TIP(EXP_A14)', x: 140.46, y: 11.5, net: 'EXP_ADC', grp: 'EXPANSION_IO' as PcbNetGroup },
    { num: 'R', name: '2:RING(+3.3V)', x: 143.0, y: 11.5, net: 'VCC_3V3', grp: 'POWER_3V3' as PcbNetGroup },
    { num: 'S', name: '3:SLEEVE(GND)', x: 145.54, y: 11.5, net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
  ].forEach((p) => {
    pads.push({
      id: `J_EXP_${p.num}`,
      refDes: 'J_EXP',
      pinNumber: p.num,
      pinName: p.name,
      xMm: p.x,
      yMm: p.y,
      drillMm: 1.0,
      padDiameterMm: 2.1,
      shape: p.num === 'T' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 10. J_SUS: Rear Sustain Pedal JST-XH 3-Pin Male Header (2.54mm pitch, 1.00mm drill, 2.10mm pad -> panel TS/TRS jack)
  [
    { num: 'T', name: '1:TIP(SUS_D33)', x: 156.46, y: 11.5, net: 'SUS_SW', grp: 'EXPANSION_IO' as PcbNetGroup },
    { num: 'R', name: '2:RING(NC)', x: 159.0, y: 11.5, net: 'NC_SUS_R', grp: 'EXPANSION_IO' as PcbNetGroup },
    { num: 'S', name: '3:SLEEVE(GND)', x: 161.54, y: 11.5, net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
  ].forEach((p) => {
    pads.push({
      id: `J_SUS_${p.num}`,
      refDes: 'J_SUS',
      pinNumber: p.num,
      pinName: p.name,
      xMm: p.x,
      yMm: p.y,
      drillMm: 1.0,
      padDiameterMm: 2.1,
      shape: p.num === 'T' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 11. ENC1..ENC8: 8× Universal EC11 Rotary Encoders (5-pin + 2 grounded mounting tabs, rotated 90° facing inward!)
  RAW_REV83_ENCODER_SPECS.forEach((enc) => {
    const rotX = enc.side === 'LEFT' ? Number((enc.cx + 7.5).toFixed(2)) : Number((enc.cx - 7.5).toFixed(2));
    const swX = enc.side === 'LEFT' ? Number((enc.cx - 7.0).toFixed(2)) : Number((enc.cx + 7.0).toFixed(2));

    pads.push(
      {
        id: `${enc.refDes}_A`,
        refDes: enc.refDes,
        pinNumber: 'A',
        pinName: `${enc.knobCode}_A(T${enc.teensyPinA})`,
        xMm: rotX,
        yMm: Number((enc.cy - 2.5).toFixed(2)),
        drillMm: 0.95,
        padDiameterMm: 1.85,
        shape: 'rect',
        netId: enc.netA,
        group: 'ENCODERS',
      },
      {
        id: `${enc.refDes}_C`,
        refDes: enc.refDes,
        pinNumber: 'C',
        pinName: 'GND',
        xMm: rotX,
        yMm: enc.cy,
        drillMm: 0.95,
        padDiameterMm: 1.85,
        shape: 'circle',
        netId: 'GND',
        group: 'GND_PLANE',
      },
      {
        id: `${enc.refDes}_B`,
        refDes: enc.refDes,
        pinNumber: 'B',
        pinName: `${enc.knobCode}_B(T${enc.teensyPinB})`,
        xMm: rotX,
        yMm: Number((enc.cy + 2.5).toFixed(2)),
        drillMm: 0.95,
        padDiameterMm: 1.85,
        shape: 'circle',
        netId: enc.netB,
        group: 'ENCODERS',
      },
      {
        id: `${enc.refDes}_SW1`,
        refDes: enc.refDes,
        pinNumber: 'SW1',
        pinName: 'SW_GND',
        xMm: swX,
        yMm: Number((enc.cy - 2.5).toFixed(2)),
        drillMm: 0.95,
        padDiameterMm: 1.85,
        shape: 'circle',
        netId: 'GND',
        group: 'GND_PLANE',
      },
      {
        id: `${enc.refDes}_SW2`,
        refDes: enc.refDes,
        pinNumber: 'SW2',
        pinName: `${enc.knobCode}_PUSH(${enc.mcpPinSw})`,
        xMm: swX,
        yMm: Number((enc.cy + 2.5).toFixed(2)),
        drillMm: 0.95,
        padDiameterMm: 1.85,
        shape: 'rect',
        netId: enc.netSw,
        group: 'ENCODERS',
      },
      {
        id: `${enc.refDes}_TAB_T`,
        refDes: enc.refDes,
        pinNumber: 'MT1',
        pinName: 'TAB_GND',
        xMm: enc.cx,
        yMm: Number((enc.cy - 6.2).toFixed(2)),
        drillMm: 2.0,
        padDiameterMm: 2.9,
        shape: 'circle',
        netId: 'GND',
        group: 'GND_PLANE',
      },
      {
        id: `${enc.refDes}_TAB_B`,
        refDes: enc.refDes,
        pinNumber: 'MT2',
        pinName: 'TAB_GND',
        xMm: enc.cx,
        yMm: Number((enc.cy + 6.2).toFixed(2)),
        drillMm: 2.0,
        padDiameterMm: 2.9,
        shape: 'circle',
        netId: 'GND',
        group: 'GND_PLANE',
      }
    );
  });

  // 12. Essential Passives (R9/R10 4.7kΩ + C5 100nF under TFT; R7 47Ω vertical beside J2; R4/R5/R6/D1 by U4)
  const passives: Array<{
    ref: string;
    p1: { x: number; y: number; net: string; grp: PcbNetGroup };
    p2: { x: number; y: number; net: string; grp: PcbNetGroup };
  }> = [
    { ref: 'R9', p1: { x: 101.42, y: 96.0, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 101.42, y: 88.38, net: 'I2C_SCL', grp: 'I2C_PANEL' } },
    { ref: 'R10', p1: { x: 103.96, y: 96.0, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 103.96, y: 88.38, net: 'I2C_SDA', grp: 'I2C_PANEL' } },
    { ref: 'C5', p1: { x: 93.8, y: 93.5, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 98.88, y: 93.5, net: 'GND', grp: 'GND_PLANE' } },
    // R7: 47Ω TFT Backlight LED resistor tucked right at x=133.2 so +3.3V passes cleanly at x=135.2!
    { ref: 'R7', p1: { x: 133.2, y: 81.34, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 133.2, y: 73.72, net: 'TFT_LED_A', grp: 'SPI_TFT' } },
    { ref: 'R4', p1: { x: 48.0, y: 11.5, net: 'MIDI_RING_RAW', grp: 'MIDI_OPT' }, p2: { x: 48.0, y: 19.12, net: 'MIDI_ANODE', grp: 'MIDI_OPT' } },
    { ref: 'D1', p1: { x: 38.34, y: 15.2, net: 'MIDI_TIP', grp: 'MIDI_OPT' }, p2: { x: 45.96, y: 15.2, net: 'MIDI_ANODE', grp: 'MIDI_OPT' } },
    { ref: 'R6', p1: { x: 33.26, y: 30.2, net: 'GND', grp: 'GND_PLANE' }, p2: { x: 40.88, y: 30.2, net: 'MIDI_VB', grp: 'MIDI_OPT' } },
    { ref: 'R5', p1: { x: 47.8, y: 30.42, net: 'MIDI_RX_TTL', grp: 'MIDI_OPT' }, p2: { x: 47.8, y: 22.8, net: 'VCC_3V3', grp: 'POWER_3V3' } },
  ];

  passives.forEach((c) => {
    pads.push({
      id: `${c.ref}_1`,
      refDes: c.ref,
      pinNumber: '1',
      pinName: c.p1.net,
      xMm: c.p1.x,
      yMm: c.p1.y,
      drillMm: 0.85,
      padDiameterMm: 1.9,
      shape: 'rect',
      netId: c.p1.net,
      group: c.p1.grp,
    });
    pads.push({
      id: `${c.ref}_2`,
      refDes: c.ref,
      pinNumber: '2',
      pinName: c.p2.net,
      xMm: c.p2.x,
      yMm: c.p2.y,
      drillMm: 0.85,
      padDiameterMm: 1.9,
      shape: 'circle',
      netId: c.p2.net,
      group: c.p2.grp,
    });
  });

  // 13. JMP1..JMP22: Dedicated DIY Through-Hole Pads for Top-Side Wire Jumpers
  RAW_REV83_JUMPERS.forEach((jmp) => {
    pads.push({
      id: `${jmp.id}_A`,
      refDes: jmp.id,
      pinNumber: 'A',
      pinName: `${jmp.id}(${jmp.netId})`,
      xMm: jmp.x1Mm,
      yMm: jmp.y1Mm,
      drillMm: 0.95,
      padDiameterMm: 2.0,
      shape: 'rect',
      netId: jmp.netId,
      group: jmp.group,
    });
    pads.push({
      id: `${jmp.id}_B`,
      refDes: jmp.id,
      pinNumber: 'B',
      pinName: `${jmp.id}(${jmp.netId})`,
      xMm: jmp.x2Mm,
      yMm: jmp.y2Mm,
      drillMm: 0.95,
      padDiameterMm: 2.0,
      shape: 'circle',
      netId: jmp.netId,
      group: jmp.group,
    });
  });

  // Phenolic / ferric-chloride heavy-duty pad reinforcement:
  // 2.54mm DIP/header pads -> 2.00mm (0.54mm pad-to-pad clearance); EC11 2.50mm pads -> 1.95mm (0.55mm clearance);
  // JST-XH/jacks -> 2.10mm; EC11 mounting tabs -> 3.20mm.
  return pads.map((p) => {
    let reinforcedDia = p.padDiameterMm;
    if (p.padDiameterMm >= 2.8) {
      reinforcedDia = 3.2;
    } else if (p.padDiameterMm >= 2.1) {
      reinforcedDia = 2.1;
    } else if (p.padDiameterMm >= 1.9) {
      reinforcedDia = 2.0;
    } else {
      reinforcedDia = 1.95;
    }
    return {
      ...p,
      padDiameterMm: reinforcedDia,
      xMm: shiftRev83X(p.xMm),
    };
  });
}

export const REV83_PCB_VIAS: ReadonlyArray<CustomPcbVia> = [];

// --- 100% Single-Sided (B.Cu ONLY) Copper Traces for Rev 8.3 (0 Crossings, 0 Foreign-Pad Collisions!) ---
const RAW_REV83_PCB_TRACES: ReadonlyArray<CustomPcbTrace> = [
  // =========================================================================
  // 1. DUAL 1x5 FEMALE HEADERS FOR RAISED BUTTON DAUGHTERBOARD (J_BTN_L & J_BTN_R — 0 JUMPERS!)
  // =========================================================================
  {
    id: 'R83_TR_BTN_GPB0',
    netId: 'BTN_GPB0',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB0 (Pin 1) → J_BTN_L Pin 1 (SW1 PÁG-)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 1 do MCP23017 direto para J_BTN_L.',
    points: [
      { xMm: 73.48, yMm: 84.0 },
      { xMm: 73.48, yMm: 118.92 },
      { xMm: 58.0, yMm: 118.92 },
    ],
  },
  {
    id: 'R83_TR_BTN_GPB1',
    netId: 'BTN_GPB1',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB1 (Pin 2) → J_BTN_L Pin 2 (SW5 R1)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 2 do MCP23017 direto para J_BTN_L.',
    points: [
      { xMm: 76.02, yMm: 84.0 },
      { xMm: 76.02, yMm: 121.46 },
      { xMm: 58.0, yMm: 121.46 },
    ],
  },
  {
    id: 'R83_TR_BTN_GPB2',
    netId: 'BTN_GPB2',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB2 (Pin 3) → J_BTN_L Pin 3 (SW2 R2)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 3 do MCP23017 direto para J_BTN_L.',
    points: [
      { xMm: 78.56, yMm: 84.0 },
      { xMm: 78.56, yMm: 124.0 },
      { xMm: 58.0, yMm: 124.0 },
    ],
  },
  {
    id: 'R83_TR_BTN_GPB3',
    netId: 'BTN_GPB3',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB3 (Pin 4) → J_BTN_L Pin 4 (SW6 PÁG+)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 4 do MCP23017 direto para J_BTN_L.',
    points: [
      { xMm: 81.1, yMm: 84.0 },
      { xMm: 81.1, yMm: 126.54 },
      { xMm: 58.0, yMm: 126.54 },
    ],
  },
  {
    id: 'R83_TR_BTN_GPB4',
    netId: 'BTN_GPB4',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB4 (Pin 5) → J_BTN_R Pin 4 (SW3 R3)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 5 do MCP23017 direto para J_BTN_R.',
    points: [
      { xMm: 83.64, yMm: 84.0 },
      { xMm: 83.64, yMm: 126.54 },
      { xMm: 122.0, yMm: 126.54 },
    ],
  },
  {
    id: 'R83_TR_BTN_GPB5',
    netId: 'BTN_GPB5',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB5 (Pin 6) → J_BTN_R Pin 3 (SW7 R4)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 6 do MCP23017 direto para J_BTN_R.',
    points: [
      { xMm: 86.18, yMm: 84.0 },
      { xMm: 86.18, yMm: 124.0 },
      { xMm: 122.0, yMm: 124.0 },
    ],
  },
  {
    id: 'R83_TR_BTN_GPB6',
    netId: 'BTN_GPB6',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB6 (Pin 7) → J_BTN_R Pin 2 (SW4 R5)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 7 do MCP23017 direto para J_BTN_R.',
    points: [
      { xMm: 88.72, yMm: 84.0 },
      { xMm: 88.72, yMm: 121.46 },
      { xMm: 122.0, yMm: 121.46 },
    ],
  },
  {
    id: 'R83_TR_BTN_GPB7',
    netId: 'BTN_GPB7',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB7 (Pin 8) → J_BTN_R Pin 1 (SW8 R6)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 8 do MCP23017 direto para J_BTN_R.',
    points: [
      { xMm: 91.26, yMm: 84.0 },
      { xMm: 91.26, yMm: 118.92 },
      { xMm: 122.0, yMm: 118.92 },
    ],
  },

  // =========================================================================
  // 2. DISPLAY SPI 2.8" ILI9341 (Teensy -> Right-Edge J2 1x14)
  // =========================================================================
  {
    id: 'R83_TR_SPI_MISO',
    netId: 'TFT_MISO',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SDO/MISO (Teensy 12 → J2 Pin 9)',
    descriptionPt: 'Leitura SPI MISO do display direto para Teensy Pino 12 em B.Cu.',
    points: [
      { xMm: 93.8, yMm: 46.5 },
      { xMm: 93.8, yMm: 52.0 },
      { xMm: 124.5, yMm: 52.0 },
      { xMm: 124.5, yMm: 71.18 },
      { xMm: 130.5, yMm: 71.18 },
    ],
  },
  {
    id: 'R83_TR_SPI_MOSI',
    netId: 'TFT_MOSI',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SDI/MOSI (Teensy 11 → J2 Pin 6)',
    descriptionPt: 'Dados SPI MOSI direto para J2 Pino 6 em B.Cu.',
    points: [
      { xMm: 91.26, yMm: 46.5 },
      { xMm: 91.26, yMm: 53.6 },
      { xMm: 122.0, yMm: 53.6 },
      { xMm: 122.0, yMm: 78.8 },
      { xMm: 130.5, yMm: 78.8 },
    ],
  },
  {
    id: 'R83_TR_SPI_CS',
    netId: 'TFT_CS',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT CS (Teensy 10 → J2 Pin 3)',
    descriptionPt: 'Chip Select SPI direto para J2 Pino 3 em B.Cu.',
    points: [
      { xMm: 88.72, yMm: 46.5 },
      { xMm: 88.72, yMm: 55.2 },
      { xMm: 119.5, yMm: 55.2 },
      { xMm: 119.5, yMm: 86.42 },
      { xMm: 130.5, yMm: 86.42 },
    ],
  },
  {
    id: 'R83_TR_SPI_DC_1',
    netId: 'TFT_DC',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT DC (Teensy 9 → JMP2_A)',
    descriptionPt: 'Data/Command saindo da Teensy Pino 9 até JMP2.',
    points: [
      { xMm: 86.18, yMm: 46.5 },
      { xMm: 86.18, yMm: 56.8 },
      { xMm: 117.0, yMm: 56.8 },
      { xMm: 117.0, yMm: 81.34 },
    ],
  },
  {
    id: 'R83_TR_SPI_DC_2',
    netId: 'TFT_DC',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT DC (JMP2_B → J2 Pin 5)',
    descriptionPt: 'Chegada de TFT DC após JMP2 direto no J2 Pino 5.',
    points: [
      { xMm: 122.08, yMm: 81.34 },
      { xMm: 130.5, yMm: 81.34 },
    ],
  },
  {
    id: 'R83_TR_SPI_RST_1',
    netId: 'TFT_RST',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT RESET (Teensy 8 → JMP3_A)',
    descriptionPt: 'Sinal RESET saindo da Teensy Pino 8 até JMP3.',
    points: [
      { xMm: 83.64, yMm: 46.5 },
      { xMm: 83.64, yMm: 58.4 },
      { xMm: 114.5, yMm: 58.4 },
      { xMm: 114.5, yMm: 83.88 },
    ],
  },
  {
    id: 'R83_TR_SPI_RST_2',
    netId: 'TFT_RST',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT RESET (JMP3_B → J2 Pin 4)',
    descriptionPt: 'Chegada de TFT RESET após JMP3 direto no J2 Pino 4.',
    points: [
      { xMm: 122.12, yMm: 83.88 },
      { xMm: 130.5, yMm: 83.88 },
    ],
  },
  {
    id: 'R83_TR_SPI_SCK_1',
    netId: 'TFT_SCK',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SCK (Teensy 13 → JMP6_A)',
    descriptionPt: 'Clock SPI saindo pelo corredor interno da Teensy até JMP6.',
    points: [
      { xMm: 93.8, yMm: 31.26 },
      { xMm: 93.8, yMm: 39.52 },
      { xMm: 128.0, yMm: 39.52 },
    ],
  },
  {
    id: 'R83_TR_SPI_SCK_2',
    netId: 'TFT_SCK',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SCK (JMP6_B → JMP1_A)',
    descriptionPt: 'Descida de TFT SCK após JMP6 até JMP1 sob a tela.',
    points: [
      { xMm: 128.0, yMm: 52.3 },
      { xMm: 128.0, yMm: 54.5 },
      { xMm: 127.0, yMm: 54.5 },
      { xMm: 127.0, yMm: 68.64 },
    ],
  },
  {
    id: 'R83_TR_SPI_SCK_3',
    netId: 'TFT_SCK',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SCK (JMP1_B → J2 Pin 7)',
    descriptionPt: 'Chegada do Clock SPI após JMP1 direto no J2 Pino 7.',
    points: [
      { xMm: 127.0, yMm: 76.26 },
      { xMm: 130.5, yMm: 76.26 },
    ],
  },
  {
    id: 'R83_TR_SPI_LED',
    netId: 'TFT_LED_A',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.65,
    labelPt: 'TFT Backlight LED (R7 47Ω → J2 Pin 8)',
    descriptionPt: 'Alimentação limitada por R7 (47Ω) direto para J2 Pino 8.',
    points: [
      { xMm: 133.2, yMm: 73.72 },
      { xMm: 130.5, yMm: 73.72 },
    ],
  },

  // =========================================================================
  // 3. I2C PANEL BUS & MCP23017 INTA (Teensy 18/19/22 -> U2 MCP23017)
  // =========================================================================
  {
    id: 'R83_TR_I2C_SCL_1',
    netId: 'I2C_SCL',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SCL (Teensy 19 → JMP15_A)',
    descriptionPt: 'Clock I2C saindo da Teensy Pino 19 até o jumper vertical JMP15.',
    points: [
      { xMm: 78.56, yMm: 31.26 },
      { xMm: 78.56, yMm: 35.15 },
      { xMm: 53.5, yMm: 35.15 },
    ],
  },
  {
    id: 'R83_TR_I2C_SCL_2',
    netId: 'I2C_SCL',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SCL (JMP15_B → JMP12_A)',
    descriptionPt: 'Continuação de I2C SCL após pular os encoders esquerdos até JMP12.',
    points: [
      { xMm: 53.5, yMm: 58.6 },
      { xMm: 53.5, yMm: 62.2 },
      { xMm: 107.0, yMm: 62.2 },
    ],
  },
  {
    id: 'R83_TR_I2C_SCL_3',
    netId: 'I2C_SCL',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SCL (JMP12_B → MCP Pin 12 + R9)',
    descriptionPt: 'Chegada de I2C SCL após JMP12 passando sob R10 até R9 e Pino 12 do MCP23017.',
    points: [
      { xMm: 112.08, yMm: 62.2 },
      { xMm: 112.08, yMm: 91.5 },
      { xMm: 101.42, yMm: 91.5 },
      { xMm: 101.42, yMm: 88.38 },
      { xMm: 101.42, yMm: 84.0 },
    ],
  },
  {
    id: 'R83_TR_I2C_SDA_1',
    netId: 'I2C_SDA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SDA (Teensy 18 → JMP16_A)',
    descriptionPt: 'Dados I2C saindo da Teensy Pino 18 até o jumper vertical JMP16.',
    points: [
      { xMm: 81.1, yMm: 31.26 },
      { xMm: 81.1, yMm: 37.15 },
      { xMm: 56.2, yMm: 37.15 },
    ],
  },
  {
    id: 'R83_TR_I2C_SDA_2',
    netId: 'I2C_SDA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SDA (JMP16_B → MCP Pin 13 + R10)',
    descriptionPt: 'Chegada de I2C SDA após JMP16 direto ao Pino 13 do MCP23017 e pull-up R10.',
    points: [
      { xMm: 56.2, yMm: 58.6 },
      { xMm: 56.2, yMm: 60.15 },
      { xMm: 109.5, yMm: 60.15 },
      { xMm: 109.5, yMm: 86.2 },
      { xMm: 103.96, yMm: 86.2 },
    ],
  },
  {
    id: 'R83_TR_I2C_SDA_STUB',
    netId: 'I2C_SDA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SDA (MCP Pin 13 ↔ R10)',
    descriptionPt: 'Ligação curta entre Pino 13 (SDA) do MCP23017 e R10.',
    points: [
      { xMm: 103.96, yMm: 84.0 },
      { xMm: 103.96, yMm: 88.38 },
    ],
  },
  {
    id: 'R83_TR_MCP_INTA_1',
    netId: 'MCP_INTA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP INTA (Teensy 22 → JMP13_B)',
    descriptionPt: 'Saída da interrupção MCP_INTA (Pino 22) até JMP13.',
    points: [
      { xMm: 70.94, yMm: 31.26 },
      { xMm: 70.94, yMm: 27.6 },
      { xMm: 68.5, yMm: 27.6 },
    ],
  },
  {
    id: 'R83_TR_MCP_INTA_2',
    netId: 'MCP_INTA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP INTA (JMP13_A → JMP14_A)',
    descriptionPt: 'Continuação de MCP_INTA após pular USB-C/+3.3V até o jumper vertical JMP14.',
    points: [
      { xMm: 57.0, yMm: 27.6 },
      { xMm: 50.8, yMm: 27.6 },
      { xMm: 50.8, yMm: 31.0 },
    ],
  },
  {
    id: 'R83_TR_MCP_INTA_3',
    netId: 'MCP_INTA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP INTA (JMP14_B → MCP Pin 20)',
    descriptionPt: 'Chegada de MCP_INTA após JMP14 direto no Pino 20 do MCP23017.',
    points: [
      { xMm: 50.8, yMm: 58.6 },
      { xMm: 50.8, yMm: 63.75 },
      { xMm: 93.8, yMm: 63.75 },
      { xMm: 93.8, yMm: 76.38 },
    ],
  },

  // =========================================================================
  // 4. DIGITAL AUDIO I2S (Teensy -> Purple GY-PCM5102A DAC · Real KiCad Rev 8.4)
  // =========================================================================
  {
    id: 'R83_TR_I2S_BCK',
    netId: 'I2S_BCK',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S BCLK (Teensy 21 → DAC BCK)',
    descriptionPt: 'Bit Clock I2S da Teensy Pino 21 direto ao header direito 1×6 do DAC.',
    points: [
      { xMm: 73.48, yMm: 31.26 },
      { xMm: 73.48, yMm: 27.7 },
      { xMm: 131.0, yMm: 27.7 },
      { xMm: 131.0, yMm: 12.66 },
      { xMm: 128.0, yMm: 12.66 },
    ],
  },
  {
    id: 'R83_TR_I2S_LCK',
    netId: 'I2S_LCK',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S LRCLK (Teensy 20 → DAC LCK)',
    descriptionPt: 'Word Select I2S da Teensy Pino 20 direto ao header direito 1×6 do DAC.',
    points: [
      { xMm: 76.02, yMm: 31.26 },
      { xMm: 76.02, yMm: 29.15 },
      { xMm: 135.8, yMm: 29.15 },
      { xMm: 135.8, yMm: 7.58 },
      { xMm: 128.0, yMm: 7.58 },
    ],
  },
  {
    id: 'R83_TR_I2S_DIN_1',
    netId: 'I2S_DIN',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S DATA (Teensy 7 → JMP4_A)',
    descriptionPt: 'Dados PCM I2S saindo da Teensy Pino 7 pelo vão interno até JMP4.',
    points: [
      { xMm: 81.1, yMm: 46.5 },
      { xMm: 81.1, yMm: 42.1 },
      { xMm: 109.0, yMm: 42.1 },
      { xMm: 109.0, yMm: 40.81 },
      { xMm: 124.95, yMm: 40.81 },
      { xMm: 124.95, yMm: 41.75 },
      { xMm: 125.6, yMm: 41.75 },
    ],
  },
  {
    id: 'R83_TR_I2S_DIN_2',
    netId: 'I2S_DIN',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S DATA (JMP4_B → JMP5_A)',
    descriptionPt: 'Trecho intermediário de I2S DATA ligando JMP4 a JMP5.',
    points: [
      { xMm: 130.68, yMm: 41.75 },
      { xMm: 133.2, yMm: 41.75 },
    ],
  },
  {
    id: 'R83_TR_I2S_DIN_3',
    netId: 'I2S_DIN',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S DATA (JMP5_B → DAC DIN)',
    descriptionPt: 'Chegada dos dados PCM I2S ao pino DIN do DAC GY-PCM5102A.',
    points: [
      { xMm: 133.2, yMm: 24.42 },
      { xMm: 133.2, yMm: 10.12 },
      { xMm: 128.0, yMm: 10.12 },
    ],
  },
  {
    id: 'R83_TR_DAC_XSMT',
    netId: 'DAC_XSMT_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Unmute: Pino 3 (XSMT) ↔ Pino 5 (A3V3)',
    descriptionPt: 'Ponte direta em B.Cu ligando XSMT ao A3V3 do DAC (sub-grade real y=15.84mm).',
    points: [
      { xMm: 111.49, yMm: 15.84 },
      { xMm: 111.49, yMm: 12.5 },
      { xMm: 116.57, yMm: 12.5 },
      { xMm: 116.57, yMm: 15.84 },
    ],
  },

  // =========================================================================
  // 5. MIDI TRS INPUT + 6N138 OPTOCOUPLER (Rear Edge Left -> Teensy Pin 0)
  // =========================================================================
  {
    id: 'R83_TR_MIDI_RING',
    netId: 'MIDI_RING_RAW',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'MIDI TRS Tipo-A Ring → R4 (220Ω)',
    descriptionPt: 'Ring (DIN Pin 4) indo para o resistor limitador R4 (220Ω).',
    points: [
      { xMm: 39.0, yMm: 11.5 },
      { xMm: 39.0, yMm: 8.3 },
      { xMm: 48.0, yMm: 8.3 },
      { xMm: 48.0, yMm: 11.5 },
    ],
  },
  {
    id: 'R83_TR_MIDI_ANODE',
    netId: 'MIDI_ANODE',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'R4 (220Ω) → 6N138 Pin 2 (Anodo) + D1',
    descriptionPt: 'Saída de R4 ligada ao anodo do 6N138 e ao diodo de proteção D1.',
    points: [
      { xMm: 48.0, yMm: 19.12 },
      { xMm: 45.96, yMm: 19.12 },
      { xMm: 45.96, yMm: 15.2 },
    ],
  },
  {
    id: 'R83_TR_MIDI_ANODE_U4',
    netId: 'MIDI_ANODE',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'D1 (1N4148) → 6N138 Pin 2 (Anodo)',
    descriptionPt: 'Ligação do diodo D1 ao Pino 2 do 6N138.',
    points: [
      { xMm: 45.96, yMm: 17.1 },
      { xMm: 40.88, yMm: 17.1 },
      { xMm: 40.88, yMm: 19.0 },
    ],
  },
  {
    id: 'R83_TR_MIDI_TIP',
    netId: 'MIDI_TIP',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'MIDI TRS Tipo-A Tip → D1 + 6N138 Pin 3 (Catodo)',
    descriptionPt: 'Tip (DIN Pin 5) direto ao diodo D1 e catodo (Pino 3) do 6N138.',
    points: [
      { xMm: 41.54, yMm: 11.5 },
      { xMm: 41.54, yMm: 13.7 },
      { xMm: 38.34, yMm: 13.7 },
      { xMm: 38.34, yMm: 15.2 },
      { xMm: 38.34, yMm: 19.0 },
    ],
  },
  {
    id: 'R83_TR_MIDI_VB',
    netId: 'MIDI_VB',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: '6N138 Pin 7 (VB) → R6 (4.7kΩ)',
    descriptionPt: 'Resistor de descarga da base (4.7kΩ) direto abaixo do Pino 7 do 6N138.',
    points: [
      { xMm: 40.88, yMm: 26.62 },
      { xMm: 40.88, yMm: 30.2 },
    ],
  },
  {
    id: 'R83_TR_MIDI_RX_1',
    netId: 'MIDI_RX_TTL',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MIDI RX (6N138 Pin 6 → JMP17_A → R5)',
    descriptionPt: 'Saída isolada do 6N138 descendo livre sob R6 até JMP17_A e o resistor pull-up R5 (470Ω) com folga total do soquete.',
    points: [
      { xMm: 38.34, yMm: 26.62 },
      { xMm: 38.34, yMm: 33.0 },
      { xMm: 47.8, yMm: 33.0 },
      { xMm: 47.8, yMm: 30.42 },
    ],
  },
  {
    id: 'R83_TR_MIDI_RX_2',
    netId: 'MIDI_RX_TTL',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MIDI RX (JMP17_B → Teensy Pin 0)',
    descriptionPt: 'Chegada limpa de MIDI RX1 após JMP17 passando sob os jumpers I2C direto ao Pino 0 da Teensy.',
    points: [
      { xMm: 47.8, yMm: 45.2 },
      { xMm: 47.8, yMm: 48.4 },
      { xMm: 63.32, yMm: 48.4 },
      { xMm: 63.32, yMm: 46.5 },
    ],
  },

  // =========================================================================
  // 6. REAR EXPANSION PORTS: USB-C 6P (BOB-15100) + EXPRESSION PEDAL (A14) + SUSTAIN PEDAL (D33)
  // =========================================================================
  {
    id: 'R83_TR_USBC_VBUS_1',
    netId: 'VIN_USB',
    group: 'EXPANSION_IO',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'USB-C VBUS +5V (J_USBC.6 → JMP8_B)',
    descriptionPt: 'Alimentação reforçada +5V da porta USB-C 6 pinos (BOB-15100) até JMP8.',
    points: [
      { xMm: 70.94, yMm: 10.5 },
      { xMm: 70.94, yMm: 21.8 },
      { xMm: 66.5, yMm: 21.8 },
    ],
  },
  {
    id: 'R83_TR_USBC_VBUS_2',
    netId: 'VIN_USB',
    group: 'EXPANSION_IO',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'USB-C VBUS +5V (JMP8_A → Teensy VIN)',
    descriptionPt: 'Chegada reforçada +5V após JMP8 direto ao pino VIN da Teensy 4.1.',
    points: [
      { xMm: 60.78, yMm: 21.8 },
      { xMm: 60.78, yMm: 31.26 },
    ],
  },
  {
    id: 'R83_TR_USBC_DP',
    netId: 'USB_DP',
    group: 'EXPANSION_IO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'USB-C D+ (J_USBC.2 → Pad P_USB_DP)',
    descriptionPt: 'Par diferencial USB D+ reto até o pad dedicado de solda próximo à Teensy.',
    points: [
      { xMm: 60.78, yMm: 10.5 },
      { xMm: 60.78, yMm: 15.8 },
    ],
  },
  {
    id: 'R83_TR_USBC_DM',
    netId: 'USB_DM',
    group: 'EXPANSION_IO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'USB-C D- (J_USBC.3 → Pad P_USB_DM)',
    descriptionPt: 'Par diferencial USB D- casado em comprimento até o pad dedicado próximo à Teensy.',
    points: [
      { xMm: 63.32, yMm: 10.5 },
      { xMm: 63.32, yMm: 15.8 },
    ],
  },
  {
    id: 'R83_TR_SUS_SW',
    netId: 'SUS_SW',
    group: 'EXPANSION_IO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'Pedal Sustain (Teensy Pino 33 → J_SUS Tip · 0 Jumpers!)',
    descriptionPt: 'Trilha direta sem jumpers da Teensy Pino 33 (INPUT_PULLUP) até a ponta do jack traseiro J_SUS.',
    points: [
      { xMm: 119.2, yMm: 31.26 },
      { xMm: 119.2, yMm: 30.45 },
      { xMm: 152.5, yMm: 30.45 },
      { xMm: 152.5, yMm: 15.0 },
      { xMm: 156.46, yMm: 15.0 },
      { xMm: 156.46, yMm: 11.5 },
    ],
  },
  {
    id: 'R83_TR_EXP_ADC_1',
    netId: 'EXP_ADC',
    group: 'EXPANSION_IO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'Pedal Expressão (Teensy Pino 38 / A14 → JMP18_A)',
    descriptionPt: 'Entrada analógica 12-bit (A14) saindo da Teensy até o jumper JMP18.',
    points: [
      { xMm: 106.5, yMm: 31.26 },
      { xMm: 106.5, yMm: 38.24 },
      { xMm: 126.17, yMm: 38.24 },
      { xMm: 126.17, yMm: 37.55 },
      { xMm: 140.46, yMm: 37.55 },
    ],
  },
  {
    id: 'R83_TR_EXP_ADC_2',
    netId: 'EXP_ADC',
    group: 'EXPANSION_IO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'Pedal Expressão (JMP18_B → J_EXP Pino 1 Tip)',
    descriptionPt: 'Chegada limpa do sinal de Expressão após JMP18 direto ao Pino 1 (Tip) do conector JST-XH J_EXP.',
    points: [
      { xMm: 140.46, yMm: 26.8 },
      { xMm: 140.46, yMm: 11.5 },
    ],
  },

  // =========================================================================
  // 7. LEFT 4 ENCODERS ROTATION (ENC1..ENC4 A/B -> Teensy 23,17,16,2,3,4,5,6 — 0 JUMPERS!)
  // =========================================================================
  {
    id: 'R83_TR_ENC1_A',
    netId: 'ENC1_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K1 Rotação A (ENC1_A → Teensy 23 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K1 passando sob JMP14/JMP17 direto ao Pino 23 da Teensy 4.1.',
    points: [
      { xMm: 31.0, yMm: 36.5 },
      { xMm: 51.6, yMm: 36.5 },
      { xMm: 51.6, yMm: 33.15 },
      { xMm: 68.4, yMm: 33.15 },
      { xMm: 68.4, yMm: 31.26 },
    ],
  },
  {
    id: 'R83_TR_ENC1_B',
    netId: 'ENC1_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K1 Rotação B (ENC1_B → Teensy 17 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K1 passando pelo corredor interno da Teensy direto ao Pino 17.',
    points: [
      { xMm: 31.0, yMm: 41.5 },
      { xMm: 58.0, yMm: 41.5 },
      { xMm: 58.0, yMm: 38.7 },
      { xMm: 83.64, yMm: 38.7 },
      { xMm: 83.64, yMm: 31.26 },
    ],
  },
  {
    id: 'R83_TR_ENC2_A',
    netId: 'ENC2_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K2 Rotação A (ENC2_A → Teensy 16 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K2 subindo pelo corredor esquerdo direto ao Pino 16 da Teensy.',
    points: [
      { xMm: 31.0, yMm: 60.5 },
      { xMm: 33.4, yMm: 60.5 },
      { xMm: 33.4, yMm: 43.2 },
      { xMm: 59.5, yMm: 43.2 },
      { xMm: 59.5, yMm: 40.2 },
      { xMm: 86.18, yMm: 40.2 },
      { xMm: 86.18, yMm: 31.26 },
    ],
  },
  // Exact monotonic planar fan-in: ENC2_B(35.1) -> y=49.8 -> Pin 2(68.40) ... ENC4_B(41.9) -> y=56.2 -> Pin 6(78.56)
  {
    id: 'R83_TR_ENC2_B',
    netId: 'ENC2_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K2 Rotação B (ENC2_B → Teensy 2 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K2 direto ao Pino 2 da Teensy (passando sob JMP14..16).',
    points: [
      { xMm: 31.0, yMm: 65.5 },
      { xMm: 35.1, yMm: 65.5 },
      { xMm: 35.1, yMm: 49.8 },
      { xMm: 68.4, yMm: 49.8 },
      { xMm: 68.4, yMm: 46.5 },
    ],
  },
  {
    id: 'R83_TR_ENC3_A',
    netId: 'ENC3_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K3 Rotação A (ENC3_A → Teensy 3 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K3 direto ao Pino 3 da Teensy.',
    points: [
      { xMm: 31.0, yMm: 84.5 },
      { xMm: 36.8, yMm: 84.5 },
      { xMm: 36.8, yMm: 51.4 },
      { xMm: 70.94, yMm: 51.4 },
      { xMm: 70.94, yMm: 46.5 },
    ],
  },
  {
    id: 'R83_TR_ENC3_B',
    netId: 'ENC3_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K3 Rotação B (ENC3_B → Teensy 4 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K3 direto ao Pino 4 da Teensy.',
    points: [
      { xMm: 31.0, yMm: 89.5 },
      { xMm: 38.5, yMm: 89.5 },
      { xMm: 38.5, yMm: 53.0 },
      { xMm: 73.48, yMm: 53.0 },
      { xMm: 73.48, yMm: 46.5 },
    ],
  },
  {
    id: 'R83_TR_ENC4_A',
    netId: 'ENC4_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K4 Rotação A (ENC4_A → Teensy 5 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K4 direto ao Pino 5 da Teensy.',
    points: [
      { xMm: 31.0, yMm: 108.5 },
      { xMm: 40.2, yMm: 108.5 },
      { xMm: 40.2, yMm: 54.6 },
      { xMm: 76.02, yMm: 54.6 },
      { xMm: 76.02, yMm: 46.5 },
    ],
  },
  {
    id: 'R83_TR_ENC4_B',
    netId: 'ENC4_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K4 Rotação B (ENC4_B → Teensy 6 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K4 direto ao Pino 6 da Teensy.',
    points: [
      { xMm: 31.0, yMm: 113.5 },
      { xMm: 41.9, yMm: 113.5 },
      { xMm: 41.9, yMm: 56.2 },
      { xMm: 78.56, yMm: 56.2 },
      { xMm: 78.56, yMm: 46.5 },
    ],
  },

  // =========================================================================
  // 8. RIGHT 4 ENCODERS ROTATION (ENC5..ENC8 A/B -> Teensy 34..37, 29..32 — 0 JUMPERS!)
  // =========================================================================
  {
    id: 'R83_TR_ENC5_A',
    netId: 'ENC5_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K5 Rotação A (ENC5_A → Teensy 34 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K5 direto ao Pino 34 da Teensy 4.1.',
    points: [
      { xMm: 116.66, yMm: 31.26 },
      { xMm: 116.66, yMm: 33.1 },
      { xMm: 121.05, yMm: 33.1 },
      { xMm: 121.05, yMm: 31.75 },
      { xMm: 147.4, yMm: 31.75 },
      { xMm: 147.4, yMm: 36.5 },
      { xMm: 149.0, yMm: 36.5 },
    ],
  },
  {
    id: 'R83_TR_ENC5_B',
    netId: 'ENC5_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K5 Rotação B (ENC5_B → Teensy 35 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K5 direto ao Pino 35 da Teensy 4.1.',
    points: [
      { xMm: 114.12, yMm: 31.26 },
      { xMm: 114.12, yMm: 34.38 },
      { xMm: 122.33, yMm: 34.38 },
      { xMm: 122.33, yMm: 33.05 },
      { xMm: 145.9, yMm: 33.05 },
      { xMm: 145.9, yMm: 41.5 },
      { xMm: 149.0, yMm: 41.5 },
    ],
  },
  {
    id: 'R83_TR_ENC6_A',
    netId: 'ENC6_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K6 Rotação A (ENC6_A → Teensy 36 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K6 direto ao Pino 36 da Teensy 4.1.',
    points: [
      { xMm: 111.58, yMm: 31.26 },
      { xMm: 111.58, yMm: 35.67 },
      { xMm: 123.61, yMm: 35.67 },
      { xMm: 123.61, yMm: 34.35 },
      { xMm: 144.4, yMm: 34.35 },
      { xMm: 144.4, yMm: 60.5 },
      { xMm: 149.0, yMm: 60.5 },
    ],
  },
  {
    id: 'R83_TR_ENC6_B',
    netId: 'ENC6_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K6 Rotação B (ENC6_B → Teensy 37 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K6 direto ao Pino 37 da Teensy 4.1.',
    points: [
      { xMm: 109.04, yMm: 31.26 },
      { xMm: 109.04, yMm: 36.95 },
      { xMm: 124.89, yMm: 36.95 },
      { xMm: 124.89, yMm: 35.65 },
      { xMm: 142.9, yMm: 35.65 },
      { xMm: 142.9, yMm: 65.5 },
      { xMm: 149.0, yMm: 65.5 },
    ],
  },
  {
    id: 'R83_TR_ENC7_A',
    netId: 'ENC7_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K7 Rotação A (ENC7_A → Teensy 29 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K7 direto ao Pino 29 da Teensy 4.1.',
    points: [
      { xMm: 111.58, yMm: 46.5 },
      { xMm: 111.58, yMm: 42.1 },
      { xMm: 123.65, yMm: 42.1 },
      { xMm: 123.65, yMm: 43.65 },
      { xMm: 141.4, yMm: 43.65 },
      { xMm: 141.4, yMm: 84.5 },
      { xMm: 149.0, yMm: 84.5 },
    ],
  },
  {
    id: 'R83_TR_ENC7_B',
    netId: 'ENC7_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K7 Rotação B (ENC7_B → Teensy 30 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K7 direto ao Pino 30 da Teensy 4.1.',
    points: [
      { xMm: 114.12, yMm: 46.5 },
      { xMm: 114.12, yMm: 43.38 },
      { xMm: 122.35, yMm: 43.38 },
      { xMm: 122.35, yMm: 44.95 },
      { xMm: 139.9, yMm: 44.95 },
      { xMm: 139.9, yMm: 89.5 },
      { xMm: 149.0, yMm: 89.5 },
    ],
  },
  {
    id: 'R83_TR_ENC8_A',
    netId: 'ENC8_A',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K8 Rotação A (ENC8_A → Teensy 31 · 0 Jumpers)',
    descriptionPt: 'Fase A do encoder K8 direto ao Pino 31 da Teensy 4.1.',
    points: [
      { xMm: 116.66, yMm: 46.5 },
      { xMm: 116.66, yMm: 44.66 },
      { xMm: 121.05, yMm: 44.66 },
      { xMm: 121.05, yMm: 46.25 },
      { xMm: 138.4, yMm: 46.25 },
      { xMm: 138.4, yMm: 108.5 },
      { xMm: 149.0, yMm: 108.5 },
    ],
  },
  {
    id: 'R83_TR_ENC8_B',
    netId: 'ENC8_B',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K8 Rotação B (ENC8_B → Teensy 32 · 0 Jumpers)',
    descriptionPt: 'Fase B do encoder K8 saindo reto da extremidade direita da Teensy direto ao K8.',
    points: [
      { xMm: 119.2, yMm: 46.5 },
      { xMm: 119.2, yMm: 47.55 },
      { xMm: 137.05, yMm: 47.55 },
      { xMm: 137.05, yMm: 113.5 },
      { xMm: 149.0, yMm: 113.5 },
    ],
  },

  // =========================================================================
  // 9. ALL 8 ENCODER PUSH BUTTONS -> U2 MCP23017 PORT A (GPA0..GPA7, Pinos 21..28 — 0 SIGNAL JUMPERS!)
  // Monotonic planar order: 0:ENC4_SW->GPA0, 1:ENC3_SW->GPA1, 2:ENC2_SW->GPA2, 3:ENC1_SW->GPA3,
  //                         4:ENC5_SW->GPA4, 5:ENC6_SW->GPA5, 6:ENC7_SW->GPA6, 7:ENC8_SW->GPA7
  // =========================================================================
  {
    id: 'R83_TR_ENC4_SW',
    netId: 'ENC4_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K4 Push (ENC4_SW2 → MCP GPA0 Pin 21 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K4 direto ao Pino 21 (GPA0) do MCP23017.',
    points: [
      { xMm: 16.5, yMm: 113.5 },
      { xMm: 12.2, yMm: 113.5 },
      { xMm: 12.2, yMm: 121.0 },
      { xMm: 43.6, yMm: 121.0 },
      { xMm: 43.6, yMm: 101.6 },
      { xMm: 52.5, yMm: 101.6 },
      { xMm: 52.5, yMm: 65.25 },
      { xMm: 91.26, yMm: 65.25 },
      { xMm: 91.26, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_ENC3_SW',
    netId: 'ENC3_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K3 Push (ENC3_SW2 → MCP GPA1 Pin 22 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K3 direto ao Pino 22 (GPA1) do MCP23017.',
    points: [
      { xMm: 16.5, yMm: 89.5 },
      { xMm: 9.8, yMm: 89.5 },
      { xMm: 9.8, yMm: 123.0 },
      { xMm: 45.3, yMm: 123.0 },
      { xMm: 45.3, yMm: 103.6 },
      { xMm: 54.4, yMm: 103.6 },
      { xMm: 54.4, yMm: 66.75 },
      { xMm: 88.72, yMm: 66.75 },
      { xMm: 88.72, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_ENC2_SW',
    netId: 'ENC2_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K2 Push (ENC2_SW2 → MCP GPA2 Pin 23 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K2 direto ao Pino 23 (GPA2) do MCP23017.',
    points: [
      { xMm: 16.5, yMm: 65.5 },
      { xMm: 7.4, yMm: 65.5 },
      { xMm: 7.4, yMm: 125.0 },
      { xMm: 47.0, yMm: 125.0 },
      { xMm: 47.0, yMm: 105.6 },
      { xMm: 56.3, yMm: 105.6 },
      { xMm: 56.3, yMm: 68.25 },
      { xMm: 86.18, yMm: 68.25 },
      { xMm: 86.18, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_ENC1_SW',
    netId: 'ENC1_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K1 Push (ENC1_SW2 → MCP GPA3 Pin 24 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K1 descendo pela borda esquerda direto ao Pino 24 (GPA3) do MCP23017.',
    points: [
      { xMm: 16.5, yMm: 41.5 },
      { xMm: 5.0, yMm: 41.5 },
      { xMm: 5.0, yMm: 127.0 },
      { xMm: 48.7, yMm: 127.0 },
      { xMm: 48.7, yMm: 107.6 },
      { xMm: 58.2, yMm: 107.6 },
      { xMm: 58.2, yMm: 69.75 },
      { xMm: 83.64, yMm: 69.75 },
      { xMm: 83.64, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_ENC5_SW',
    netId: 'ENC5_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K5 Push (ENC5_SW2 → MCP GPA4 Pin 25 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K5 contornando por baixo de J_BTN_L/R direto ao Pino 25 (GPA4) do MCP23017.',
    points: [
      { xMm: 163.5, yMm: 41.5 },
      { xMm: 174.4, yMm: 41.5 },
      { xMm: 174.4, yMm: 136.6 },
      { xMm: 50.4, yMm: 136.6 },
      { xMm: 50.4, yMm: 109.6 },
      { xMm: 60.1, yMm: 109.6 },
      { xMm: 60.1, yMm: 71.25 },
      { xMm: 81.1, yMm: 71.25 },
      { xMm: 81.1, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_ENC6_SW',
    netId: 'ENC6_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K6 Push (ENC6_SW2 → MCP GPA5 Pin 26 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K6 direto ao Pino 26 (GPA5) do MCP23017.',
    points: [
      { xMm: 163.5, yMm: 65.5 },
      { xMm: 172.0, yMm: 65.5 },
      { xMm: 172.0, yMm: 134.9 },
      { xMm: 52.1, yMm: 134.9 },
      { xMm: 52.1, yMm: 111.6 },
      { xMm: 62.0, yMm: 111.6 },
      { xMm: 62.0, yMm: 72.75 },
      { xMm: 78.56, yMm: 72.75 },
      { xMm: 78.56, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_ENC7_SW',
    netId: 'ENC7_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K7 Push (ENC7_SW2 → MCP GPA6 Pin 27 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K7 direto ao Pino 27 (GPA6) do MCP23017.',
    points: [
      { xMm: 163.5, yMm: 89.5 },
      { xMm: 169.6, yMm: 89.5 },
      { xMm: 169.6, yMm: 133.2 },
      { xMm: 53.8, yMm: 133.2 },
      { xMm: 53.8, yMm: 113.6 },
      { xMm: 63.9, yMm: 113.6 },
      { xMm: 63.9, yMm: 74.25 },
      { xMm: 76.02, yMm: 74.25 },
      { xMm: 76.02, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_ENC8_SW',
    netId: 'ENC8_SW',
    group: 'ENCODERS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'K8 Push (ENC8_SW2 → MCP GPA7 Pin 28 · 0 Jumpers)',
    descriptionPt: 'Botão push do encoder K8 direto ao Pino 28 (GPA7) do MCP23017.',
    points: [
      { xMm: 163.5, yMm: 113.5 },
      { xMm: 167.2, yMm: 113.5 },
      { xMm: 167.2, yMm: 131.5 },
      { xMm: 55.5, yMm: 131.5 },
      { xMm: 55.5, yMm: 115.6 },
      { xMm: 65.8, yMm: 115.6 },
      { xMm: 65.8, yMm: 76.38 },
      { xMm: 73.48, yMm: 76.38 },
    ],
  },

  // =========================================================================
  // 10. POWER +3.3V DISTRIBUTION RAIL (Thick 0.80 mm B.Cu)
  // =========================================================================
  {
    id: 'R83_TR_3V3_MAIN_1',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V (Teensy 3V3_B → JMP7_A)',
    descriptionPt: 'Saída principal +3.3V da Teensy até JMP7.',
    points: [
      { xMm: 96.34, yMm: 46.5 },
      { xMm: 96.34, yMm: 50.0 },
      { xMm: 124.5, yMm: 50.0 },
    ],
  },
  {
    id: 'R83_TR_3V3_TFT_MCP',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V (JMP7_B → R7 + J2.1 + R9/R10 + C5 + MCP VDD/RESET)',
    descriptionPt: 'Tronco +3.3V (0.80mm) descendo em x=135.2mm (livre de R7_2) para alimentar LED, tela, pull-ups I2C e MCP23017.',
    points: [
      { xMm: 129.58, yMm: 50.0 },
      { xMm: 135.4, yMm: 50.0 },
      { xMm: 135.4, yMm: 81.34 },
      { xMm: 135.4, yMm: 91.5 },
      { xMm: 135.4, yMm: 96.0 },
      { xMm: 103.96, yMm: 96.0 },
      { xMm: 101.42, yMm: 96.0 },
      { xMm: 93.8, yMm: 96.0 },
      { xMm: 93.8, yMm: 93.5 },
      { xMm: 93.8, yMm: 84.0 },
      { xMm: 93.8, yMm: 79.0 },
      { xMm: 98.88, yMm: 79.0 },
      { xMm: 98.88, yMm: 76.38 },
    ],
  },
  {
    id: 'R83_TR_3V3_R7_STUB',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.75,
    labelPt: '+3.3V → R7 (47Ω Backlight LED)',
    descriptionPt: 'Derivação curta +3.3V para o terminal 1 de R7 (47Ω).',
    points: [
      { xMm: 135.4, yMm: 81.34 },
      { xMm: 133.2, yMm: 81.34 },
    ],
  },
  {
    id: 'R83_TR_3V3_J2_STUB',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V → J2 Pin 1 (TFT VCC)',
    descriptionPt: 'Derivação direta +3.3V para o Pino 1 (VCC) da tela TFT.',
    points: [
      { xMm: 135.4, yMm: 91.5 },
      { xMm: 130.5, yMm: 91.5 },
    ],
  },
  {
    id: 'R83_TR_3V3_DAC_1',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V Traseiro (Teensy 3V3_T → JMP22_B)',
    descriptionPt: 'Alimentação dedicada saindo do pino 3V3 superior da Teensy passando sob JMP13 até JMP22.',
    points: [
      { xMm: 65.86, yMm: 31.26 },
      { xMm: 65.86, yMm: 24.8 },
      { xMm: 78.0, yMm: 24.8 },
      { xMm: 78.0, yMm: 7.8 },
    ],
  },
  {
    id: 'R83_TR_3V3_TOP_BUS',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V Traseiro (JMP21_A ↔ JMP22_A ↔ DAC VIN ↔ JMP23_A)',
    descriptionPt: 'Barramento superior +3.3V em y=2.50mm ligando direto ao DAC VIN, MIDI (JMP21) e J_EXP Ring (JMP23).',
    points: [
      { xMm: 51.8, yMm: 2.5 },
      { xMm: 78.0, yMm: 2.5 },
      { xMm: 128.0, yMm: 2.5 },
      { xMm: 143.0, yMm: 2.5 },
    ],
  },
  {
    id: 'R83_TR_3V3_MIDI',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V MIDI (JMP21_B → R5 470Ω + 6N138 Pin 8)',
    descriptionPt: 'Chegada +3.3V após JMP21 alimentando R5 (470Ω) e o Pino 8 do 6N138.',
    points: [
      { xMm: 51.8, yMm: 7.8 },
      { xMm: 51.8, yMm: 22.8 },
      { xMm: 47.8, yMm: 22.8 },
      { xMm: 47.8, yMm: 26.62 },
      { xMm: 43.42, yMm: 26.62 },
    ],
  },
  {
    id: 'R83_TR_3V3_JEXP',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V Expressão (JMP23_B → J_EXP Pin 2 Ring)',
    descriptionPt: 'Chegada +3.3V após JMP23 direto ao Pino 2 (Ring) do conector JST-XH J_EXP.',
    points: [
      { xMm: 143.0, yMm: 7.8 },
      { xMm: 143.0, yMm: 11.5 },
    ],
  },

  // =========================================================================
  // 11. COMPLETE SINGLE-SIDED GND BACKBONE (Thick 0.85 mm B.Cu — 100% Connected!)
  // =========================================================================
  {
    id: 'R83_TR_GND_LEFT_ENC_SPINE',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Espinha GND Encoders Esquerdos (K1..K4 + J_MIDI + 6N138)',
    descriptionPt: 'Trilha larga GND (0.85mm) passando pelo centro de K1..K4, aterrando todas as abas metálicas, pinos C e SW1.',
    points: [
      { xMm: 23.5, yMm: 117.2 },
      { xMm: 23.5, yMm: 11.5 },
      { xMm: 36.46, yMm: 11.5 },
    ],
  },
  ...REV83_ENCODER_SPECS.filter((e) => e.side === 'LEFT').flatMap((enc) => [
    {
      id: `R83_TR_GND_${enc.refDes}_C`,
      netId: 'GND',
      group: 'GND_PLANE' as PcbNetGroup,
      layer: 'B.Cu' as const,
      widthMm: 0.65,
      labelPt: `GND ${enc.knobCode} Pino C`,
      descriptionPt: `Aterramento do pino comum C do encoder ${enc.knobCode}.`,
      points: [
        { xMm: 23.5, yMm: enc.cy },
        { xMm: 31.0, yMm: enc.cy },
      ],
    },
    {
      id: `R83_TR_GND_${enc.refDes}_SW1`,
      netId: 'GND',
      group: 'GND_PLANE' as PcbNetGroup,
      layer: 'B.Cu' as const,
      widthMm: 0.65,
      labelPt: `GND ${enc.knobCode} Push SW1`,
      descriptionPt: `Aterramento do terminal SW1 do push-button de ${enc.knobCode}.`,
      points: [
        { xMm: 16.5, yMm: Number((enc.cy - 2.5).toFixed(2)) },
        { xMm: 23.5, yMm: Number((enc.cy - 2.5).toFixed(2)) },
      ],
    },
  ]),
  {
    id: 'R83_TR_GND_U4_R6',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND 6N138 Pin 5 + R6 → Espinha Esquerda',
    descriptionPt: 'Aterramento do Pino 5 do 6N138 e de R6 (4.7kΩ) direto na espinha GND esquerda.',
    points: [
      { xMm: 23.5, yMm: 26.62 },
      { xMm: 35.8, yMm: 26.62 },
      { xMm: 35.8, yMm: 30.2 },
      { xMm: 33.26, yMm: 30.2 },
    ],
  },
  // Clean Top Perimeter GND Rail (y = 5.04 mm) uniting Left Spine, J_USBC GND, U3_GND DIRECTLY, J_EXP, J_SUS & Right Spine!
  {
    id: 'R83_TR_GND_TOP_PERIMETER',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Anel GND Perimetral Superior (K1..K4 ↔ USB-C ↔ DAC GND ↔ Pedais ↔ K5..K8)',
    descriptionPt: 'Trilha perimetral superior GND em y=5.04mm passando direto por U3_GND e unindo todas as portas traseiras sem jumpers.',
    points: [
      { xMm: 23.5, yMm: 11.5 },
      { xMm: 23.5, yMm: 5.04 },
      { xMm: 161.54, yMm: 5.04 },
      { xMm: 161.54, yMm: 11.5 },
    ],
  },
  {
    id: 'R83_TR_GND_USBC_TO_TEENSY',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'GND Traseiro → J_USBC.5 (GND) → Teensy GND_T1',
    descriptionPt: 'Descida GND ligando o anel superior ao pino 5 (GND) da USB-C BOB-15100 e ao GND_T1 da Teensy.',
    points: [
      { xMm: 68.4, yMm: 5.04 },
      { xMm: 68.4, yMm: 10.5 },
      { xMm: 68.4, yMm: 19.0 },
      { xMm: 63.32, yMm: 19.0 },
      { xMm: 63.32, yMm: 31.26 },
    ],
  },
  {
    id: 'R83_TR_GND_JEXP_STUB',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND Pedal Expressão (J_EXP Sleeve → Anel Superior)',
    descriptionPt: 'Aterramento curto do Sleeve do jack J_EXP direto no anel superior GND.',
    points: [
      { xMm: 145.54, yMm: 5.04 },
      { xMm: 145.54, yMm: 11.5 },
    ],
  },

  // Right Encoder Center Spine (x = 156.5 mm)
  {
    id: 'R83_TR_GND_RIGHT_ENC_SPINE',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Espinha GND Encoders Direitos (K5..K8 + J_SUS)',
    descriptionPt: 'Trilha larga GND (0.85mm) passando pelo centro de K5..K8, aterrando abas metálicas, pinos C, SW1 e J_SUS.',
    points: [
      { xMm: 156.5, yMm: 117.2 },
      { xMm: 156.5, yMm: 22.0 },
      { xMm: 161.54, yMm: 22.0 },
      { xMm: 161.54, yMm: 11.5 },
    ],
  },
  ...REV83_ENCODER_SPECS.filter((e) => e.side === 'RIGHT').flatMap((enc) => [
    {
      id: `R83_TR_GND_${enc.refDes}_C`,
      netId: 'GND',
      group: 'GND_PLANE' as PcbNetGroup,
      layer: 'B.Cu' as const,
      widthMm: 0.65,
      labelPt: `GND ${enc.knobCode} Pino C`,
      descriptionPt: `Aterramento do pino comum C do encoder ${enc.knobCode}.`,
      points: [
        { xMm: 149.0, yMm: enc.cy },
        { xMm: 156.5, yMm: enc.cy },
      ],
    },
    {
      id: `R83_TR_GND_${enc.refDes}_SW1`,
      netId: 'GND',
      group: 'GND_PLANE' as PcbNetGroup,
      layer: 'B.Cu' as const,
      widthMm: 0.65,
      labelPt: `GND ${enc.knobCode} Push SW1`,
      descriptionPt: `Aterramento do terminal SW1 do push-button de ${enc.knobCode}.`,
      points: [
        { xMm: 156.5, yMm: Number((enc.cy - 2.5).toFixed(2)) },
        { xMm: 163.5, yMm: Number((enc.cy - 2.5).toFixed(2)) },
      ],
    },
  ]),

  // Bottom Perimeter GND Spine (y = 139.24 mm) -> Right Outer Edge (x = 178.5 mm, shifted 188.5 mm) -> J_SUS Sleeve
  {
    id: 'R83_TR_GND_BOTTOM_PERIMETER',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Espinha GND Inferior + Borda Direita (JMP20 ↔ JMP19 ↔ J_SUS)',
    descriptionPt: 'Fecha o anel GND inferior (y=139.24mm) subindo pela borda externa direita (x=188.5mm) até o anel superior.',
    points: [
      { xMm: 61.5, yMm: 139.24 },
      { xMm: 126.5, yMm: 139.24 },
      { xMm: 178.5, yMm: 139.24 },
      { xMm: 178.5, yMm: 11.5 },
      { xMm: 161.54, yMm: 11.5 },
    ],
  },
  {
    id: 'R83_TR_GND_JBTNL_STUB',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'GND J_BTN_L Pin 5 → JMP20_A',
    descriptionPt: 'Liga o terra da barra fêmea esquerda dos botões ao jumper JMP20.',
    points: [
      { xMm: 58.0, yMm: 129.08 },
      { xMm: 61.5, yMm: 129.08 },
    ],
  },
  {
    id: 'R83_TR_GND_JBTNR_COLLECTOR',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Coletor GND Central (MCP JMP10_B + TFT JMP9_B + J_BTN_R.5 → JMP19_A)',
    descriptionPt: 'Reúne os terras do MCP23017, da tela TFT e da barra direita dos botões no jumper único JMP19.',
    points: [
      { xMm: 96.34, yMm: 98.58 },
      { xMm: 126.5, yMm: 98.58 },
      { xMm: 126.5, yMm: 98.28 },
      { xMm: 126.5, yMm: 129.08 },
      { xMm: 122.0, yMm: 129.08 },
    ],
  },
  {
    id: 'R83_TR_GND_J2_STUB',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND TFT (J2 Pin 2 → JMP9_A)',
    descriptionPt: 'Aterramento do Pino 2 (GND) da tela TFT seguindo até o jumper JMP9.',
    points: [
      { xMm: 130.5, yMm: 88.96 },
      { xMm: 126.5, yMm: 88.96 },
      { xMm: 126.5, yMm: 93.2 },
    ],
  },
  {
    id: 'R83_TR_GND_MCP_CORE',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.65,
    labelPt: 'GND MCP23017 (A0/A1/A2 + VSS + C5 → JMP10_A)',
    descriptionPt: 'Aterra endereço I2C 0x20 (A0..A2), Pino 10 (VSS) e capacitor C5 ligando ao jumper JMP10.',
    points: [
      { xMm: 106.5, yMm: 76.38 },
      { xMm: 101.42, yMm: 76.38 },
      { xMm: 101.42, yMm: 81.8 },
      { xMm: 96.34, yMm: 81.8 },
      { xMm: 96.34, yMm: 84.0 },
      { xMm: 96.34, yMm: 93.5 },
      { xMm: 98.88, yMm: 93.5 },
    ],
  },
  // DAC GND Bar & Straps (1, 2, 4 -> G + SCK + GND) + Teensy GND_T2 via JMP11 (Rev 8.4 real KiCad coordinates)
  {
    id: 'R83_TR_GND_DAC_BAR',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.7,
    labelPt: 'GND DAC: Pinos 1(FLT), 2(DEMP), 4(FMT) ↔ G (AGND/GND/SCK)',
    descriptionPt: 'Barra GND na placa ligando anel superior, FLT/DEMP/FMT, AGND e SCK do DAC GY-PCM5102A.',
    points: [
      { xMm: 98.5, yMm: 5.04 },
      { xMm: 98.5, yMm: 18.8 },
      { xMm: 128.0, yMm: 18.8 },
      { xMm: 128.0, yMm: 15.2 },
    ],
  },
  {
    id: 'R83_TR_GND_DAC_STUB_AGND2',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC G (Pin 8 AGND) → Barra GND',
    descriptionPt: 'Ligação curta do pino G (entre L e R) à barra GND do DAC.',
    points: [
      { xMm: 103.87, yMm: 15.84 },
      { xMm: 103.87, yMm: 18.8 },
    ],
  },
  {
    id: 'R83_TR_GND_DAC_STUB_AGND',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC G (Pin 6 AGND) → Barra GND',
    descriptionPt: 'Pino G principal do DAC unido à barra GND.',
    points: [
      { xMm: 108.95, yMm: 15.84 },
      { xMm: 108.95, yMm: 18.8 },
    ],
  },
  {
    id: 'R83_TR_GND_DAC_STUB_FMT',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Pino 4 (FMT) → G (GND)',
    descriptionPt: 'Fixa o formato padrão I2S do PCM5102A.',
    points: [
      { xMm: 114.03, yMm: 15.84 },
      { xMm: 114.03, yMm: 18.8 },
    ],
  },
  {
    id: 'R83_TR_GND_DAC_STUB_DEMP',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Pino 2 (DEMP) → G (GND)',
    descriptionPt: 'Desabilita de-emphasis do PCM5102A.',
    points: [
      { xMm: 119.11, yMm: 15.84 },
      { xMm: 119.11, yMm: 18.8 },
    ],
  },
  {
    id: 'R83_TR_GND_DAC_STUB_FLT',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Pino 1 (FLT) → G (GND)',
    descriptionPt: 'Seleciona filtro de latência normal do PCM5102A.',
    points: [
      { xMm: 121.65, yMm: 15.84 },
      { xMm: 121.65, yMm: 18.8 },
    ],
  },
  {
    id: 'R83_TR_GND_TEENSY_T2',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND Teensy (GND_T2 → JMP11_A)',
    descriptionPt: 'Terra principal da Teensy ligado ao jumper JMP11 até a barra GND do DAC.',
    points: [
      { xMm: 96.34, yMm: 31.26 },
      { xMm: 96.34, yMm: 34.4 },
    ],
  },
  {
    id: 'R83_TR_GND_JMP11_TO_DAC',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND JMP11_B → Barra GND DAC',
    descriptionPt: 'Chegada de JMP11 na barra GND do DAC.',
    points: [
      { xMm: 96.34, yMm: 25.0 },
      { xMm: 96.34, yMm: 18.8 },
      { xMm: 98.5, yMm: 18.8 },
    ],
  },
];

// Heavy-duty phenolic / ferric-chloride toner-transfer copper width engine:
// Starts from validated base widths (0.85 mm min on the 10-track Teensy interior) and symmetrically maximizes
// every single trace in 0.05 mm steps up to 1.80 mm (signals), 2.20 mm (+3.3V/+5V power), and 2.80 mm (GND spines),
// strictly respecting >= 0.45 mm edge-to-edge clearance on all widened corridors (>= 0.40 mm everywhere),
// >= 0.65 mm to M3 mounting holes, >= 1.20 mm to board edges, and >= 2.05 mm to the KOSKY B.Cu copper logo.
const REV83_BASE_PHENOLIC_TRACES: ReadonlyArray<CustomPcbTrace> = RAW_REV83_PCB_TRACES.map((tr) => ({
  ...tr,
  widthMm: 0.85,
  points: tr.points.map((pt) => ({
    xMm: shiftRev83X(pt.xMm),
    yMm: pt.yMm,
  })),
}));

export const REV83_PCB_TRACES: ReadonlyArray<CustomPcbTrace> = maximizePhenolicCopperTraces({
  spec: REV83_PCB_SPEC,
  pads: buildRev83PcbPads(),
  traces: REV83_BASE_PHENOLIC_TRACES,
  maxSignalWidthMm: 1.8,
  maxPowerWidthMm: 2.2,
  maxGndWidthMm: 2.8,
  minTraceClearanceMm: 0.45,
  minPadClearanceMm: 0.45,
  minHoleClearanceMm: 0.65,
  minEdgeClearanceMm: 1.2,
  stepMm: 0.05,
  keepoutStrokes: buildRev83CopperLogo({ mirroredX: true }).strokes,
  minKeepoutClearanceMm: 2.05,
});

// --- Complete Bill of Materials (BOM — Rev 8.4) ---
export const REV83_PCB_BOM: ReadonlyArray<CustomPcbBomItem> = [
  { item: 1, refDes: 'PCB_MAIN', qty: 1, value: 'Placa Mãe Fenolite/FR-4 Face Simples 200×150mm (20×15 cm · Rev 8.4)', footprint: '1-Layer B.Cu (Trilhas 0.85–2.80mm)', purposePt: 'Corrosão em percloreto de ferro / transferência térmica máxima (média ≥1.55mm · folga ≥0.40mm · 0 vias)' },
  { item: 2, refDes: 'PCB_BTN', qty: 1, value: 'Placa Filha dos Botões Face Simples 76×38mm (Rev 8.4)', footprint: '1-Layer B.Cu (Trilhas 1.60–2.80mm · 0 JMP)', purposePt: 'Placa filha modular elevada +8.5mm com trilhas super-grossas para fenolite/percloreto' },
  { item: 3, refDes: 'ENC1..ENC8', qty: 8, value: 'Encoder Rotativo EC11 c/ Push-Button (5 Terminais)', footprint: 'Universal EC11 (5 pinos + 2 abas)', purposePt: '8 knobs infinitos (4 esq. + 4 dir.): rotação na Teensy + push na MCP23017' },
  { item: 4, refDes: 'KNOB1..8', qty: 8, value: 'Capas/Knobs 15mm p/ Eixo Estriado 6mm ou Parafuso', footprint: 'Ø15mm (Passo 24mm)', purposePt: 'Acabamento limpo no painel frontal' },
  { item: 5, refDes: 'J_USBC', qty: 1, value: 'Módulo Breakout USB-C 6 Pinos Vermelho (SparkFun BOB-15100 · 5.1kΩ onboard)', footprint: '1×6 2.54mm (22.1×14.0mm · Borda Traseira)', purposePt: 'USB-C externo alinhado ao P2 do DAC (CC2, D+, D-, CC1, GND, VBUS · funciona em cabo C-C!)' },
  { item: 6, refDes: 'J_EXP, J_SUS', qty: 2, value: '2× Conector JST-XH 3 Vias (2.54mm) c/ Cabo + Jacks P2/P10 Painel', footprint: 'JST-XH 1×3 (2.54mm · Ø1.0mm)', purposePt: 'Chicotes destacáveis traseiros p/ Pedal Expressão (A14) e Sustain (Pino 33)' },
  { item: 7, refDes: 'J_MIDI, U4', qty: 2, value: 'Conector JST-XH 3 Vias (2.54mm) + Optoacoplador 6N138 (DIP-8)', footprint: 'JST-XH 1×3 + DIP-8 (Traseira)', purposePt: 'Chicote destacável p/ Jack MIDI P2/DIN-5 de painel com isolamento galvânico' },
  { item: 8, refDes: 'U1', qty: 1, value: 'Teensy 4.1 + 2× Barra Fêmea 1×24 (8.5mm)', footprint: '2×24 Female Header 2.54mm', purposePt: 'DSP 600 MHz + leitura direta dos 8 encoders + 11 GPIOs livres p/ futuro' },
  { item: 9, refDes: 'U5', qty: 1, value: 'Tela 2.8" SPI TFT ILI9341 + Barras Fêmea 1×14 e 1×4', footprint: 'J2(Dir.) + J4(Esq.) · Centro', purposePt: 'Display centralizado (100×75mm) entre as duas colunas de encoders' },
  { item: 10, refDes: 'U2', qty: 1, value: 'MCP23017-E/SP + Soquete DIP-28 Estreito (16/16 I/Os usados)', footprint: 'DIP-28 Narrow 7.62mm (Sob TFT)', purposePt: 'GPB0..7 lê os 8 botões frontais e GPA0..7 lê os 8 push-buttons dos encoders' },
  { item: 11, refDes: 'U3', qty: 1, value: 'Módulo DAC GY-PCM5102A + Barras Fêmea 1×6 e 1×9', footprint: 'Roxo Real 32×17mm (P2 p/ fora)', purposePt: 'Saída de áudio estéreo I2S 32-bit com colar P2 projetado ~2.4mm na traseira' },
  { item: 12, refDes: 'J_BTN, SW1..8', qty: 12, value: '2× Barra Fêmea 1×5 + 2× Macho 1×5 + 8× Tátil 12×12mm c/ Capas', footprint: 'Pitch 2.54mm + THT 12×12mm', purposePt: 'Conjunto modular elevado dos 8 botões coloridos' },
  { item: 13, refDes: 'JMP1..JMP23', qty: 23, value: 'Fio Rígido 22–24 AWG (23 pontes retas no lado dos componentes)', footprint: 'Top-Side Wire Jumpers', purposePt: '23 pontes simples substituindo a 2ª face (0 jumpers nos sinais dos encoders!)' },
  { item: 14, refDes: 'R4..R10, D1, C5', qty: 8, value: '3×4.7kΩ, 220Ω, 470Ω, 47Ω, 1N4148, Cerâmico 100nF', footprint: 'Axial 7.62mm + Radial 5.08mm', purposePt: 'Pull-ups I2C, proteção MIDI, backlight LED e desacoplamento do MCP23017' },
];

export function validateRev83PcbDrc(): CustomPcbDrcReport {
  return runSingleSidedDrc(
    REV83_PCB_SPEC,
    buildRev83PcbPads(),
    REV83_PCB_TRACES,
    REV83_JUMPERS.length,
    REV83_PCB_VIAS.length
  );
}

// --- KiCad 7/8 Single-Sided (.kicad_pcb) Exporter for Rev 8.4 ---
export function generateRev83KicadPcbFile(): string {
  const pads = buildRev83PcbPads();
  const netNames = Array.from(new Set(['', ...pads.map((p) => p.netId), ...REV83_PCB_TRACES.map((t) => t.netId)]));
  const netIndex = new Map<string, number>();
  netNames.forEach((n, idx) => netIndex.set(n, idx));

  const lines: string[] = [];
  lines.push('(kicad_pcb (version 20221018) (generator jp8_teensy41_toner_transfer_rev8_4)');
  lines.push('  (general (thickness 1.6))');
  lines.push('  (paper "A4")');
  lines.push('  (layers');
  lines.push('    (31 "B.Cu" signal)');
  lines.push('    (37 "F.SilkS" user "F.Silkscreen")');
  lines.push('    (44 "Edge.Cuts" user)');
  lines.push('    (49 "F.Fab" user)');
  lines.push('  )');

  netNames.forEach((n, idx) => {
    lines.push(`  (net ${idx} "${n}")`);
  });

  lines.push('  (gr_rect (start 0 0) (end 200 150) (layer "Edge.Cuts") (width 0.15))');

  REV83_PCB_SPEC.mountingHoles.forEach((mh) => {
    lines.push(
      `  (footprint "MountingHole:MountingHole_3.2mm_M3" (layer "B.Cu") (at ${mh.xMm} ${mh.yMm}) (pad "" thru_hole circle (at 0 0) (size ${mh.padMm} ${mh.padMm}) (drill ${mh.drillMm}) (layers "*.Cu" "*.Mask")))`
    );
  });

  const byRef = new Map<string, CustomPcbPad[]>();
  pads.forEach((p) => {
    const arr = byRef.get(p.refDes) ?? [];
    arr.push(p);
    byRef.set(p.refDes, arr);
  });

  byRef.forEach((refPads, refDes) => {
    const origin = refPads[0];
    lines.push(`  (footprint "JP8_SingleSided_Rev84:${refDes}" (layer "B.Cu") (at ${origin.xMm} ${origin.yMm})`);
    lines.push(`    (fp_text reference "${refDes}" (at 0 -2.5) (layer "F.SilkS") (effects (font (size 1.2 1.2) (thickness 0.15))))`);
    refPads.forEach((p) => {
      const dx = Number((p.xMm - origin.xMm).toFixed(2));
      const dy = Number((p.yMm - origin.yMm).toFixed(2));
      const nIdx = netIndex.get(p.netId) ?? 0;
      lines.push(
        `    (pad "${p.pinNumber}" thru_hole ${p.shape} (at ${dx} ${dy}) (size ${p.padDiameterMm} ${p.padDiameterMm}) (drill ${p.drillMm}) (layers "*.Cu" "*.Mask") (net ${nIdx} "${p.netId}"))`
      );
    });
    lines.push('  )');
  });

  REV83_JUMPERS.forEach((jmp) => {
    lines.push(
      `  (gr_line (start ${jmp.x1Mm} ${jmp.y1Mm}) (end ${jmp.x2Mm} ${jmp.y2Mm}) (layer "F.SilkS") (width 0.4))`
    );
  });

  REV83_PCB_TRACES.forEach((tr) => {
    const nIdx = netIndex.get(tr.netId) ?? 0;
    for (let i = 0; i < tr.points.length - 1; i++) {
      const p1 = tr.points[i];
      const p2 = tr.points[i + 1];
      lines.push(
        `  (segment (start ${p1.xMm} ${p1.yMm}) (end ${p2.xMm} ${p2.yMm}) (width ${tr.widthMm}) (layer "B.Cu") (net ${nIdx}))`
      );
    }
  });

  // Heavy etch-safe copper logo (KOSKY cartouche + JP-8 Synth - Rev 8.4) on B.Cu (mirrored) & F.SilkS (normal)
  lines.push(...renderRev83CopperLogoKicadLines('B.Cu'));
  lines.push(...renderRev83CopperLogoKicadLines('F.SilkS'));

  lines.push(')');
  return lines.join('\n');
}

// --- 1:1 Print-Ready B&W Toner-Transfer Photolith SVG Exporter (Rev 8.4 Mainboard) ---
export function generateRev83TonerTransferSvg1to1(): string {
  const pads = buildRev83PcbPads();
  const margin = 12;
  const totalW = REV83_PCB_SPEC.widthMm + margin * 2;
  const totalH = REV83_PCB_SPEC.heightMm + margin * 2 + 12;

  const boardBody = renderTonerBoardElementsSvg(
    REV83_PCB_SPEC,
    pads,
    REV83_PCB_TRACES,
    '',
    100,
    146,
    2.1
  );
  const copperLogoSvg = renderRev83CopperLogoSvg({
    strokeColor: '#000000',
    mirroredX: true,
    groupId: 'B_Cu_Kosky_Cartouche',
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="${-margin} ${-margin} ${totalW} ${totalH}">
  <!-- JP-8 Teensy 4.1 Single-Sided Toner-Transfer Photolith (Rev 8.4 — 200x150mm / 20x15cm FR-4) -->
  <rect x="${-margin}" y="${-margin}" width="${totalW}" height="${totalH}" fill="#FFFFFF" />

  <g font-family="monospace" fill="#000000">
    <text x="0" y="-6.5" font-size="2.8" font-weight="bold">FOTOLITO 1:1 FENOLITE/PERCLORETO (PLACA MÃE REV 8.4 · B.Cu · 200×150mm · TRILHAS 0.85–2.80mm)</text>
    <text x="0" y="-2.5" font-size="2.0">IMPRIMIR EM 100% · FOLGA ≥0.40mm · CARTUCHO KOSKY / JP-8 Synth - Rev 8.4 ESPELHADO P/ SAIR LEGÍVEL NO COBRE</text>
  </g>

${boardBody}
${copperLogoSvg}

  <g transform="translate(0, 154)" font-family="monospace" font-size="2.3" fill="#000000">
    <line x1="0" y1="3" x2="100" y2="3" stroke="#000000" stroke-width="0.45" />
    <line x1="0" y1="0.5" x2="0" y2="5.5" stroke="#000000" stroke-width="0.45" />
    <line x1="50" y1="1.2" x2="50" y2="4.8" stroke="#000000" stroke-width="0.35" />
    <line x1="100" y1="0.5" x2="100" y2="5.5" stroke="#000000" stroke-width="0.45" />
    <text x="0" y="8.5">0 mm</text>
    <text x="50" y="8.5" text-anchor="middle">50.0 mm</text>
    <text x="100" y="8.5" text-anchor="middle">100.0 mm (CONFERIR COM RÉGUA!)</text>
  </g>
</svg>`;
}

// --- 1:1 Print-Ready COMBINED A4 Toner-Transfer Photolith SVG (Rev 8.4 Mainboard 200x150mm + Button Daughterboard) ---
export function generateRev83CombinedA4TonerSvg1to1(): string {
  const mainPads = buildRev83PcbPads();
  const subPads = buildButtonSubboardPads();
  const sheetW = 210;
  const sheetH = 228;
  const mainOffsetX = 5;
  const mainOffsetY = 14;
  const subOffsetX = 67;
  const subOffsetY = 176;

  const mainBody = renderTonerBoardElementsSvg(
    REV83_PCB_SPEC,
    mainPads,
    REV83_PCB_TRACES,
    '',
    100,
    146,
    2.1
  );
  const copperLogoSvg = renderRev83CopperLogoSvg({
    strokeColor: '#000000',
    mirroredX: true,
    groupId: 'B_Cu_Kosky_Cartouche',
  });

  const subBody = renderTonerBoardElementsSvg(
    BUTTON_SUBBOARD_SPEC,
    subPads,
    BUTTON_SUBBOARD_TRACES,
    'JP-8 BOTÕES',
    36.4,
    36.2,
    1.45
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}mm" height="${sheetH}mm" viewBox="0 0 ${sheetW} ${sheetH}">
  <!-- JP-8 REV 8.4 COMBINED A4 TONER-TRANSFER PHOTOLITH (200x150mm / 20x15cm FR-4) -->
  <rect x="0" y="0" width="${sheetW}" height="${sheetH}" fill="#FFFFFF" />

  <g font-family="monospace" fill="#000000">
    <text x="5" y="7.2" font-size="2.7" font-weight="bold">FOTOLITO A4 1:1 REV 8.4 FENOLITE (200×150mm · TRILHAS 0.85–2.80mm) + FILHA (1.60–2.80mm)</text>
    <text x="5" y="11.2" font-size="1.95">IMPRIMIR EM 100% EM FOLHA A4 · FOLGA ≥0.40mm · CARTUCHO KOSKY ESPELHADO NO PAPEL = LEGÍVEL NO COBRE!</text>
  </g>

  <g id="Mainboard_Rev84_200x150" transform="translate(${mainOffsetX}, ${mainOffsetY})">
${mainBody}
${copperLogoSvg}
  </g>

  <text x="${subOffsetX}" y="${subOffsetY - 3.0}" font-family="monospace" font-size="2.2" font-weight="bold" fill="#000000">PLACA FILHA 8 BOTÕES (76×38mm · 0 JUMPERS · REV 8.4)</text>
  <g id="ButtonSubboard_76x38" transform="translate(${subOffsetX}, ${subOffsetY})">
${subBody}
  </g>

  <g transform="translate(5, 218)" font-family="monospace" font-size="2.2" fill="#000000">
    <line x1="0" y1="2.5" x2="100" y2="2.5" stroke="#000000" stroke-width="0.45" />
    <line x1="0" y1="0.3" x2="0" y2="4.8" stroke="#000000" stroke-width="0.45" />
    <line x1="50" y1="1.0" x2="50" y2="4.0" stroke="#000000" stroke-width="0.35" />
    <line x1="100" y1="0.3" x2="100" y2="4.8" stroke="#000000" stroke-width="0.45" />
    <text x="0" y="7.6">0 mm</text>
    <text x="50" y="7.6" text-anchor="middle">50.0 mm</text>
    <text x="100" y="7.6" text-anchor="middle">100.0 mm (CONFERIR COM RÉGUA!)</text>
  </g>
</svg>`;
}

// --- 1:1 Component-Side Assembly & 23-Jumper Map SVG Exporter for Rev 8.4 ---
export function generateRev83PcbSvg1to1(mask: SolderMaskColor): string {
  if (mask === 'TONER_BW') {
    return generateRev83TonerTransferSvg1to1();
  }
  const pads = buildRev83PcbPads();
  const bg =
    mask === 'RAW_COPPER'
      ? '#4A2511'
      : mask === 'CLASSIC_GREEN'
        ? '#0E4829'
        : '#11151C';
  const traceColor = mask === 'RAW_COPPER' ? '#F59E0B' : '#38BDF8';

  const bCu = REV83_PCB_TRACES.map(
    (t) =>
      `    <polyline points="${t.points.map((p) => `${p.xMm},${p.yMm}`).join(' ')}" fill="none" stroke="${traceColor}" stroke-width="${t.widthMm}" stroke-linecap="round" stroke-linejoin="round" />`
  ).join('\n');

  const jumpersSvg = REV83_JUMPERS.map(
    (j) =>
      `    <line x1="${j.x1Mm}" y1="${j.y1Mm}" x2="${j.x2Mm}" y2="${j.y2Mm}" stroke="#F97316" stroke-width="0.7" stroke-linecap="round" />\n    <text x="${((j.x1Mm + j.x2Mm) / 2).toFixed(2)}" y="${((j.y1Mm + j.y2Mm) / 2 - 1.1).toFixed(2)}" text-anchor="middle" font-family="monospace" font-size="1.4" font-weight="bold" fill="#FDE047">${j.id}</text>`
  ).join('\n');

  const encSilk = REV83_ENCODER_SPECS.map(
    (e) =>
      `    <rect x="${(e.cx - 6).toFixed(1)}" y="${(e.cy - 6).toFixed(1)}" width="12" height="12" rx="1.2" fill="none" stroke="#2DD4BF" stroke-width="0.35" />\n    <circle cx="${e.cx}" cy="${e.cy}" r="4.2" fill="none" stroke="#2DD4BF" stroke-width="0.3" />\n    <text x="${e.cx}" y="${(e.cy + 0.8).toFixed(1)}" text-anchor="middle" font-size="2.0" font-weight="bold" fill="#CCFBF1">${e.knobCode}</text>`
  ).join('\n');

  const padsSvg = pads
    .map((p) => {
      const shape =
        p.shape === 'rect'
          ? `<rect x="${(p.xMm - p.padDiameterMm / 2).toFixed(2)}" y="${(p.yMm - p.padDiameterMm / 2).toFixed(2)}" width="${p.padDiameterMm}" height="${p.padDiameterMm}" rx="0.2" fill="#EAB308" />`
          : `<circle cx="${p.xMm}" cy="${p.yMm}" r="${(p.padDiameterMm / 2).toFixed(2)}" fill="#EAB308" />`;
      return `    ${shape}\n    <circle cx="${p.xMm}" cy="${p.yMm}" r="${(p.drillMm / 2).toFixed(2)}" fill="#090D14" />`;
    })
    .join('\n');

  const badgeSvg = renderRev83CopperLogoSvg({
    strokeColor: '#FDE047',
    mirroredX: false,
    groupId: 'Kosky_Cartouche_Badge',
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="150mm" viewBox="0 0 200 150">
  <rect x="0" y="0" width="200" height="150" rx="2.5" fill="${bg}" stroke="#E2E8F0" stroke-width="0.5" />
  <g id="B_Cu_Traces">
${bCu}
  </g>
  <g id="Top_Wire_Jumpers">
${jumpersSvg}
  </g>
  <g id="Pads">
${padsSvg}
  </g>
${badgeSvg}
  <g id="Silkscreen" fill="#F8FAFC" font-family="monospace" font-size="2.0">
${encSilk}
    <text x="49" y="7.5" text-anchor="middle">J_MIDI XH ▲</text>
    <text x="74.6" y="6.8" text-anchor="middle">J_USBC 6P BOB-15100 ▲</text>
    <text x="124" y="9.5" text-anchor="middle">U3 DAC P2 ▲</text>
    <text x="153" y="7.5" text-anchor="middle">J_EXP XH ▲</text>
    <text x="169" y="7.5" text-anchor="middle">J_SUS XH ▲</text>
    <text x="100" y="38.5" text-anchor="middle">U1 TEENSY 4.1 (11 GPIOs LIVRES)</text>
    <text x="100" y="53.5" text-anchor="middle">U5 TFT 2.8" CENTRO (100×75)</text>
    <text x="100" y="80.5" text-anchor="middle">U2 MCP23017 (GPB:BOTÕES · GPA:PUSH K1..K8)</text>
  </g>
</svg>`;
}

export {
  TACTILE_BUTTON_SPECS,
  REV83_COPPER_LOGO_BRAND,
  REV83_COPPER_LOGO_SUBTITLE,
  buildRev83CopperLogo,
};
