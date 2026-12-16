/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Roland Jupiter-8 Teensy 4.1 — Single-Sided Toner-Transfer PCB Engine (Rev 8.0 — Face Simples)
 *
 * Designed specifically for DIY artisanal fabrication via Thermal Toner Transfer (Transferência Térmica)
 * + Ferric Chloride (Percloreto de Ferro) etching on a SINGLE-SIDED (1-Layer B.Cu) FR4 / Fenolite board:
 *
 * - Board Size: 180.0 x 150.0 mm, 1-Layer Single-Sided (B.Cu ONLY — 0 F.Cu traces, 0 plated vias!)
 * - Toner-Transfer Safe Geometry:
 *   - Signal tracks: 0.55 mm (22 mil) — robust against ferric chloride undercutting
 *   - Power (+3.3V) & GND tracks: 0.80–0.85 mm (32–34 mil)
 *   - Beefy DIY hand-drillable pads: 1.90–2.30 mm diameter with crisp center drill guides
 *   - 12 short, orthogonal Top-Side Wire Jumpers (JMP1..JMP12) avoiding ALL female header housings
 * - Exact Upright Bench Layout (Right-Side-Up):
 *   - TOP REAR FACE (y = 0): J_MIDI 3.5mm TRS (top-left, P2 UP) + U3 GY-PCM5102A DAC (top-right, P2 UP) on the SAME rear edge!
 *   - UPPER: U4 6N138 + R4/R5/R6/D1 (top-left below J_MIDI), U1 Teensy 4.1 (USB LEFT, SD RIGHT) above TFT
 *   - EXACT DEAD CENTER (90.0 x 75.0 mm): U5 Red 2.8" SPI TFT raised +8.5mm on female headers
 *     - J2 1x14 on RIGHT edge (BOTTOM 1:VCC square -> TOP 14:T_IRQ), J4 1x4 on LEFT edge
 *     - U2 MCP23017-E/SP + R9/R10 (4.7kΩ) + C5 (100nF) directly UNDERNEATH U5 TFT (notch LEFT, Pin 1 bottom-left)
 *   - BOTTOM CENTER (Modular +8.5mm Raised Button Daughterboard — SAME height as TFT!):
 *     - Mainboard provides TWO vertical 1x5 female headers (J_BTN_L at x=58.0, J_BTN_R at x=122.0, +8.5mm)
 *     - Separate 76.0 x 38.0 mm Single-Sided (B.Cu ONLY, 0 jumpers!) Button Daughterboard carries SW1..SW8
 *       (Azul, Verde, Vermelho, Amarelo) + dual 1x5 male pin headers (P_BTN_L & P_BTN_R) for rock-solid press rigidity!
 *
 * Zero B.Cu trace crossings and zero foreign-pad collisions on BOTH boards verified mathematically by DRC.
 */

export type PcbLayer = 'F.Cu' | 'B.Cu';

export type SolderMaskColor = 'TONER_BW' | 'RAW_COPPER' | 'CLASSIC_GREEN' | 'MATTE_BLACK';

export type PcbNetGroup =
  | 'I2S_AUDIO'
  | 'I2C_PANEL'
  | 'SPI_TFT'
  | 'MIDI_OPT'
  | 'BUTTONS'
  | 'ENCODERS'
  | 'EXPANSION_IO'
  | 'POWER_3V3'
  | 'GND_PLANE';

export interface CustomPcbSpec {
  readonly name: string;
  readonly revision: string;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly thicknessMm: number;
  readonly layers: 1;
  readonly copperOz: number;
  readonly minTrackMm: number;
  readonly minClearanceMm: number;
  readonly mountingHoles: ReadonlyArray<{ id: string; xMm: number; yMm: number; drillMm: number; padMm: number }>;
}

export interface CustomPcbPad {
  readonly id: string;
  readonly refDes: string;
  readonly pinNumber: string;
  readonly pinName: string;
  readonly xMm: number;
  readonly yMm: number;
  readonly drillMm: number;
  readonly padDiameterMm: number;
  readonly shape: 'circle' | 'rect';
  readonly netId: string;
  readonly group: PcbNetGroup;
}

export interface CustomPcbVia {
  readonly id: string;
  readonly xMm: number;
  readonly yMm: number;
  readonly drillMm: number;
  readonly diameterMm: number;
  readonly netId: string;
  readonly group: PcbNetGroup;
}

export interface CustomPcbJumper {
  readonly id: string;
  readonly netId: string;
  readonly group: PcbNetGroup;
  readonly x1Mm: number;
  readonly y1Mm: number;
  readonly x2Mm: number;
  readonly y2Mm: number;
  readonly lengthMm: number;
  readonly labelPt: string;
  readonly crossesNotePt: string;
}

export interface CustomPcbTrace {
  readonly id: string;
  readonly netId: string;
  readonly group: PcbNetGroup;
  readonly layer: PcbLayer;
  readonly widthMm: number;
  readonly labelPt: string;
  readonly descriptionPt: string;
  readonly points: ReadonlyArray<{ xMm: number; yMm: number }>;
}

export interface CustomPcbComponent {
  readonly refDes: string;
  readonly titlePt: string;
  readonly partNumber: string;
  readonly packageType: string;
  readonly mountingNotePt: string;
  readonly elevationLayer: 'BOARD_SURFACE' | 'ELEVATED_FEMALE_HEADER';
  readonly xMm: number;
  readonly yMm: number;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly group: PcbNetGroup;
  readonly pinSummaryPt: string;
  readonly notesPt: string;
}

export interface CustomPcbBomItem {
  readonly item: number;
  readonly refDes: string;
  readonly qty: number;
  readonly value: string;
  readonly footprint: string;
  readonly purposePt: string;
}

export interface CustomPcbDrcReport {
  readonly passed: boolean;
  readonly sameLayerCrossings: ReadonlyArray<{
    layer: PcbLayer;
    traceA: string;
    traceB: string;
    xMm: number;
    yMm: number;
  }>;
  readonly foreignPadCollisions: ReadonlyArray<{
    traceId: string;
    padId: string;
    distanceMm: number;
    minRequiredMm: number;
  }>;
  readonly outOfBoundsItems: ReadonlyArray<string>;
  readonly duplicatePadCoords: ReadonlyArray<string>;
  readonly totalPads: number;
  readonly totalVias: number;
  readonly totalJumpers: number;
  readonly totalTraces: number;
  readonly topTracesCount: number;
  readonly bottomTracesCount: number;
  readonly uniqueNetsCount: number;
}

export const CUSTOM_PCB_SPEC: CustomPcbSpec = {
  name: 'JP-8 TEENSY 4.1 FACE SIMPLES (TRANSFERÊNCIA TÉRMICA)',
  revision: 'REV 8.2 · 1 FACE (B.Cu) · PLACA MÃE + PLACA FILHA BOTÕES (+8.5mm)',
  widthMm: 180.0,
  heightMm: 150.0,
  thicknessMm: 1.6,
  layers: 1,
  copperOz: 1.0,
  minTrackMm: 0.55,
  minClearanceMm: 0.4,
  mountingHoles: [
    { id: 'MH1', xMm: 6.0, yMm: 6.0, drillMm: 3.2, padMm: 6.0 },
    { id: 'MH2', xMm: 174.0, yMm: 6.0, drillMm: 3.2, padMm: 6.0 },
    { id: 'MH3', xMm: 6.0, yMm: 144.0, drillMm: 3.2, padMm: 6.0 },
    { id: 'MH4', xMm: 174.0, yMm: 144.0, drillMm: 3.2, padMm: 6.0 },
  ],
};

export const NET_GROUP_META: Record<
  PcbNetGroup,
  { labelPt: string; colorHex: string; traceWidthMm: number; badgeClass: string }
> = {
  I2S_AUDIO: {
    labelPt: 'Áudio Digital I2S',
    colorHex: '#38BDF8',
    traceWidthMm: 0.55,
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  I2C_PANEL: {
    labelPt: 'Barramento I2C',
    colorHex: '#FBBF24',
    traceWidthMm: 0.55,
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  SPI_TFT: {
    labelPt: 'Display SPI 2.8" ILI9341',
    colorHex: '#F472B6',
    traceWidthMm: 0.55,
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-500/40',
  },
  BUTTONS: {
    labelPt: '8 Botões 12×12mm',
    colorHex: '#34D399',
    traceWidthMm: 0.55,
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  ENCODERS: {
    labelPt: '8 Encoders EC11 (Rotação + Push)',
    colorHex: '#2DD4BF',
    traceWidthMm: 0.55,
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
  },
  EXPANSION_IO: {
    labelPt: 'USB-C + Pedais (Exp/Sus)',
    colorHex: '#FB923C',
    traceWidthMm: 0.55,
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  },
  MIDI_OPT: {
    labelPt: 'MIDI TRS + 6N138',
    colorHex: '#A78BFA',
    traceWidthMm: 0.55,
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  },
  POWER_3V3: {
    labelPt: 'Alimentação +3.3V',
    colorHex: '#FB7185',
    traceWidthMm: 0.8,
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  },
  GND_PLANE: {
    labelPt: 'Malha GND (B.Cu)',
    colorHex: '#94A3B8',
    traceWidthMm: 0.85,
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
  },
};

export interface TactileButtonSpec {
  readonly refDes: string;
  readonly cx: number; // Mainboard X coordinate (when daughterboard is plugged into J_BTN_L / J_BTN_R)
  readonly cy: number; // Mainboard Y coordinate
  readonly subCx: number; // Local Button Daughterboard X coordinate (0..76 mm)
  readonly subCy: number; // Local Button Daughterboard Y coordinate (0..38 mm)
  readonly sigOnRight: boolean; // False for left cols (SW1/2/5/6), True for mirrored right cols (SW3/4/7/8)
  readonly capColor: 'BLUE' | 'GREEN' | 'RED' | 'YELLOW';
  readonly capHex: string;
  readonly capBorderHex: string;
  readonly labelPt: string;
  readonly mcpPin: string;
  readonly headerPin: string;
  readonly netId: string;
}

export const BUTTON_SUBBOARD_ORIGIN_ON_MAIN = {
  xMm: 52.0,
  yMm: 105.0,
} as const;

export const BUTTON_SUBBOARD_SPEC: CustomPcbSpec = {
  name: 'PLACA FILHA DOS 8 BOTÕES (ELEVADA +8.5mm NA ALTURA DA TELA)',
  revision: 'REV 8.2 · 1 FACE (B.Cu) · 0 JUMPERS · PINOS MACHO NOS 2 LADOS',
  widthMm: 76.0,
  heightMm: 38.0,
  thicknessMm: 1.6,
  layers: 1,
  copperOz: 1.0,
  minTrackMm: 0.6,
  minClearanceMm: 0.45,
  mountingHoles: [],
};

/**
 * 8 Large 12x12mm Colored Tactile Switches (2x4 Grid) mounted on the separate 76x38mm Button Daughterboard,
 * plugged into J_BTN_L (1x5 female) & J_BTN_R (1x5 female) at +8.5mm so buttons sit flush with the raised TFT!
 * Left-to-right upright color order: Azul, Verde, Vermelho, Amarelo.
 * Zero jumpers on BOTH the Mainboard and the Button Daughterboard!
 */
export const TACTILE_BUTTON_SPECS: ReadonlyArray<TactileButtonSpec> = [
  // Exact 1-to-1 mapping with C++ firmware enum PanelButton (GPB0..GPB7 on MCP23017 Port B)!
  // Upper row (subCy = 11.0 mm -> mainboard y = 116.0 mm)
  { refDes: 'SW1', cx: 69.0, cy: 116.0, subCx: 17.0, subCy: 11.0, sigOnRight: false, capColor: 'BLUE', capHex: '#2563EB', capBorderHex: '#93C5FD', labelPt: 'PÁG-', mcpPin: 'GPB0 (Pin 1)', headerPin: 'P_BTN_L.1', netId: 'BTN_GPB0' },
  { refDes: 'SW2', cx: 83.0, cy: 116.0, subCx: 31.0, subCy: 11.0, sigOnRight: false, capColor: 'GREEN', capHex: '#16A34A', capBorderHex: '#86EFAC', labelPt: 'R2', mcpPin: 'GPB2 (Pin 3)', headerPin: 'P_BTN_L.3', netId: 'BTN_GPB2' },
  { refDes: 'SW3', cx: 97.0, cy: 116.0, subCx: 45.0, subCy: 11.0, sigOnRight: true, capColor: 'RED', capHex: '#DC2626', capBorderHex: '#FCA5A5', labelPt: 'R3', mcpPin: 'GPB4 (Pin 5)', headerPin: 'P_BTN_R.4', netId: 'BTN_GPB4' },
  { refDes: 'SW4', cx: 111.0, cy: 116.0, subCx: 59.0, subCy: 11.0, sigOnRight: true, capColor: 'YELLOW', capHex: '#EAB308', capBorderHex: '#FEF08A', labelPt: 'R5', mcpPin: 'GPB6 (Pin 7)', headerPin: 'P_BTN_R.2', netId: 'BTN_GPB6' },
  // Lower row (subCy = 27.0 mm -> mainboard y = 132.0 mm)
  { refDes: 'SW5', cx: 69.0, cy: 132.0, subCx: 17.0, subCy: 27.0, sigOnRight: false, capColor: 'BLUE', capHex: '#2563EB', capBorderHex: '#93C5FD', labelPt: 'R1', mcpPin: 'GPB1 (Pin 2)', headerPin: 'P_BTN_L.2', netId: 'BTN_GPB1' },
  { refDes: 'SW6', cx: 83.0, cy: 132.0, subCx: 31.0, subCy: 27.0, sigOnRight: false, capColor: 'GREEN', capHex: '#16A34A', capBorderHex: '#86EFAC', labelPt: 'PÁG+', mcpPin: 'GPB3 (Pin 4)', headerPin: 'P_BTN_L.4', netId: 'BTN_GPB3' },
  { refDes: 'SW7', cx: 97.0, cy: 132.0, subCx: 45.0, subCy: 27.0, sigOnRight: true, capColor: 'RED', capHex: '#DC2626', capBorderHex: '#FCA5A5', labelPt: 'R4', mcpPin: 'GPB5 (Pin 6)', headerPin: 'P_BTN_R.3', netId: 'BTN_GPB5' },
  { refDes: 'SW8', cx: 111.0, cy: 132.0, subCx: 59.0, subCy: 27.0, sigOnRight: true, capColor: 'YELLOW', capHex: '#EAB308', capBorderHex: '#FEF08A', labelPt: 'R6', mcpPin: 'GPB7 (Pin 8)', headerPin: 'P_BTN_R.1', netId: 'BTN_GPB7' },
];

/**
 * 12 Short Straight Top-Side Wire Jumpers (Pontes de Fio no Lado dos Componentes).
 * Every jumper avoids female header sockets and sits cleanly flat (or under the +8.5mm raised TFT).
 */
export const CUSTOM_PCB_JUMPERS: ReadonlyArray<CustomPcbJumper> = [
  { id: 'JMP1', netId: 'TFT_SCK', group: 'SPI_TFT', x1Mm: 127.0, y1Mm: 68.64, x2Mm: 127.0, y2Mm: 76.26, lengthMm: 7.62, labelPt: 'Jumper JMP1 (TFT SCK · 7.62mm)', crossesNotePt: 'Pula trilha TFT_MISO sob a tela TFT' },
  { id: 'JMP2', netId: 'TFT_DC', group: 'SPI_TFT', x1Mm: 117.0, y1Mm: 81.34, x2Mm: 122.08, y2Mm: 81.34, lengthMm: 5.08, labelPt: 'Jumper JMP2 (TFT DC · Pino 9 · 5.08mm)', crossesNotePt: 'Pula trilha TFT_CS sob a tela TFT' },
  { id: 'JMP3', netId: 'TFT_RST', group: 'SPI_TFT', x1Mm: 114.5, y1Mm: 83.88, x2Mm: 122.12, y2Mm: 83.88, lengthMm: 7.62, labelPt: 'Jumper JMP3 (TFT RESET · Pino 8 · 7.62mm)', crossesNotePt: 'Pula trilha TFT_CS sob a tela TFT' },
  { id: 'JMP4', netId: 'I2S_DIN', group: 'I2S_AUDIO', x1Mm: 124.5, y1Mm: 42.5, x2Mm: 129.58, y2Mm: 42.5, lengthMm: 5.08, labelPt: 'Jumper JMP4 (I2S DIN · 5.08mm)', crossesNotePt: 'Pula trilha TFT_SCK à direita da Teensy' },
  { id: 'JMP5', netId: 'I2S_DIN', group: 'I2S_AUDIO', x1Mm: 134.0, y1Mm: 32.0, x2Mm: 134.0, y2Mm: 26.92, lengthMm: 5.08, labelPt: 'Jumper JMP5 (I2S DIN · 5.08mm)', crossesNotePt: 'Pula trilha I2S_LCK abaixo do DAC' },
  { id: 'JMP6', netId: 'MIDI_RX_TTL', group: 'MIDI_OPT', x1Mm: 41.5, y1Mm: 57.5, x2Mm: 59.28, y2Mm: 57.5, lengthMm: 17.78, labelPt: 'Jumper JMP6 (MIDI RX · 17.78mm)', crossesNotePt: 'Pula barramento I2C (INTA, SCL, SDA) à esquerda' },
  { id: 'JMP7', netId: 'VCC_3V3', group: 'POWER_3V3', x1Mm: 124.5, y1Mm: 50.0, x2Mm: 129.58, y2Mm: 50.0, lengthMm: 5.08, labelPt: 'Jumper JMP7 (+3.3V · 5.08mm)', crossesNotePt: 'Pula trilha TFT_SCK levando +3.3V à tela e MCP23017' },
  { id: 'JMP8', netId: 'VCC_3V3', group: 'POWER_3V3', x1Mm: 65.86, y1Mm: 27.5, x2Mm: 65.86, y2Mm: 22.42, lengthMm: 5.08, labelPt: 'Jumper JMP8 (+3.3V DAC/MIDI · 5.08mm)', crossesNotePt: 'Pula trilha MCP_INTA alimentando DAC e 6N138 (+3.3V)' },
  { id: 'JMP9', netId: 'GND', group: 'GND_PLANE', x1Mm: 138.5, y1Mm: 88.96, x2Mm: 146.12, y2Mm: 88.96, lengthMm: 7.62, labelPt: 'Jumper JMP9 (GND Tela · 7.62mm)', crossesNotePt: 'Pula barramento +3.3V conectando J2 GND à malha GND' },
  { id: 'JMP10', netId: 'GND', group: 'GND_PLANE', x1Mm: 96.34, y1Mm: 73.0, x2Mm: 91.26, y2Mm: 73.0, lengthMm: 5.08, labelPt: 'Jumper JMP10 (GND MCP · 5.08mm)', crossesNotePt: 'Pula trilha MCP_INTA fechando o GND do MCP23017' },
  { id: 'JMP11', netId: 'GND', group: 'GND_PLANE', x1Mm: 125.46, y1Mm: 33.12, x2Mm: 125.46, y2Mm: 25.5, lengthMm: 7.62, labelPt: 'Jumper JMP11 (GND Teensy↔DAC · 7.62mm)', crossesNotePt: 'Pula I2S_BCK/LCK ligando GND da Teensy ao GND do DAC' },
  { id: 'JMP12', netId: 'I2C_SCL', group: 'I2C_PANEL', x1Mm: 107.0, y1Mm: 67.5, x2Mm: 112.08, y2Mm: 67.5, lengthMm: 5.08, labelPt: 'Jumper JMP12 (I2C SCL · 5.08mm)', crossesNotePt: 'Pula trilha I2C_SDA sob a tela TFT levando SCL até R9 e Pino 12' },
];

export const CUSTOM_PCB_COMPONENTS: ReadonlyArray<CustomPcbComponent> = [
  {
    refDes: 'U5',
    titlePt: 'Tela TFT 2.8" SPI ILI9341 (CENTRO EXATO · Header J2 à Direita)',
    partNumber: '2.8" TFT SPI 240x320 V1.2 (PCB Vermelha)',
    packageType: 'Barra Fêmea 1×14 (J2 Direita) + 1×4 (J4 Esquerda) · +8.5mm',
    mountingNotePt: 'Centralizada em (90,0 × 75,0 mm) sobre barras fêmea, cobrindo o MCP23017-E/SP e 4 jumpers curtos',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 47.0,
    yMm: 50.0,
    widthMm: 86.0,
    heightMm: 50.0,
    group: 'SPI_TFT',
    pinSummaryPt: 'J2 (Direita, BAIXO→CIMA): 1:VCC(base, quadrado) · 2:GND · 3:CS(10) · 4:RST(8) · 5:DC(9) · 6:MOSI(11) · 7:SCK(13) · 8:LED(47Ω) · 9:MISO(12) · 10..14:Touch(topo)',
    notesPt: '100% soldada pelo lado cobreado inferior (face simples). Ilhas reforçadas de 1.90 mm para furação manual com broca 0.9–1.0 mm sem soltar cobre.',
  },
  {
    refDes: 'U2',
    titlePt: 'Controladora MCP23017-E/SP (EMBAIXO da Tela TFT · Face Simples)',
    partNumber: 'MCP23017-E/SP',
    packageType: 'Soquete DIP-28 Estreito 7.62 mm (Soldado por Baixo)',
    mountingNotePt: 'Montado rente à placa diretamente sob a tela elevada (vão livre de 8.5 mm)',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 72.0,
    yMm: 74.9,
    widthMm: 36.0,
    heightMm: 10.6,
    group: 'I2C_PANEL',
    pinSummaryPt: 'Chanfro à esquerda (Pino 1 inf.-esq.): Base GPB0..7(1..8) → 8 botões (0 jumpers!) · VDD(9)=3.3V · VSS(10)=GND · SCL(12)=19 · SDA(13)=18 · Topo A0..A2(15..17)=GND · RESET(18)=3.3V · INTA(20)=22',
    notesPt: 'Roteamento planar otimizado: todos os 8 botões chegam direto em GPB0..GPB7 sem nenhum jumper, e SCL passa livremente por baixo do corpo axial de R10.',
  },
  {
    refDes: 'U1',
    titlePt: 'Teensy 4.1 (Horizontal Acima da Tela · USB Esq. · SD Dir.)',
    partNumber: 'PJRC TEENSY41 (ARM Cortex-M7 600 MHz)',
    packageType: '2× Barra Fêmea 1×24 Pinos (Pitch 2.54 mm · Altura 8.5 mm)',
    mountingNotePt: 'Encaixada em barras fêmea logo acima da tela TFT — nenhum jumper cruza sobre as barras',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 59.2,
    yMm: 29.76,
    widthMm: 61.5,
    heightMm: 18.24,
    group: 'POWER_3V3',
    pinSummaryPt: 'Topo (USB→SD): VIN · GND · 3V3 · 23 · 22(INTA) · 21(BCLK) · 20(LRCK) · 19(SCL) · 18(SDA) · 17..14 · 13(SCK) · GND · 41..33 | Base: GND · 0(MIDI) · 1..6 · 7(DIN) · 8(RST) · 9(DC) · 10(CS) · 11(MOSI) · 12(MISO) · 3V3 · 24..32',
    notesPt: 'Nenhuma trilha passa espremida entre pinos vizinhos de 2.54 mm: todas saem com folga real >= 0.40 mm para transferência térmica limpa sem curtos.',
  },
  {
    refDes: 'U3',
    titlePt: 'DAC I2S Estéreo GY-PCM5102A (PCB Roxa · Canto Sup. Direito)',
    partNumber: 'GY-PCM5102A (TI PCM5102A 32-bit/384kHz)',
    packageType: 'Barra Fêmea 1×6 (Dir.) + 1×9 (Base) · Altura 8.5 mm',
    mountingNotePt: 'Encaixado em barras fêmea no canto superior direito com P2 3.5 mm apontando para CIMA (Norte)',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 98.5,
    yMm: 3.5,
    widthMm: 31.5,
    heightMm: 21.8,
    group: 'I2S_AUDIO',
    pinSummaryPt: 'Dir. 1×6 (Cima→Baixo): VIN(3.3V), GND, LCK(20), DIN(7), BCK(21), SCK(GND) | Base 1×9 (grade 2.54mm: +1 furo abaixo de SCK, 1 furo vazio à esq. da coluna): L, G, R, G(6), 5:A3V3, 4:FMT(G), 3:XSMT(↔5), 2:DEMP(G), 1:FLT(G)',
    notesPt: 'Grade exata 2.54mm de placa universal: a fileira inferior 1×9 fica 1 furo abaixo do SCK (y=23.54mm) e o Pino 1 (FLT) inicia após 1 furo vazio à esquerda da coluna (x=122.92mm). Pino 3(XSMT)=5(A3V3) e 1,2,4=G em B.Cu.',
  },
  {
    refDes: 'SW_BANK',
    titlePt: 'Placa Filha dos 8 Botões (76×38 mm · Elevada +8.5mm na Altura da Tela!)',
    partNumber: '2× Barra Fêmea 1×5 (Mãe) + 2× Barra Macho 1×5 (Filha) + 8× Tátil 12×12mm',
    packageType: 'Encaixe Bilateral Fêmea/Macho (+8.5mm · 0 Jumpers em Ambas as Placas!)',
    mountingNotePt: 'Sustentada nos dois lados (J_BTN_L à esq. e J_BTN_R à dir.) para firmeza total ao pressionar, nivelada com a tela TFT',
    elevationLayer: 'ELEVATED_FEMALE_HEADER',
    xMm: 52.0,
    yMm: 105.0,
    widthMm: 76.0,
    heightMm: 38.0,
    group: 'BUTTONS',
    pinSummaryPt: 'J_BTN_L (Esq. 1→5): GPB0, GPB1, GPB2, GPB3, GND | J_BTN_R (Dir. 1→5): GPB7, GPB6, GPB5, GPB4, GND',
    notesPt: 'Troque para a aba "Placa Filha 8 Botões (76×38mm)" acima para inspecionar e baixar o fotolito 1:1 B&W dela separadamente ou junto na folha A4!',
  },
  {
    refDes: 'U4',
    titlePt: 'Optoacoplador MIDI 6N138 (Face Traseira Esq. sob J_MIDI)',
    partNumber: '6N138 (Vishay / Lite-On High-Speed Darlington)',
    packageType: 'Soquete DIP-8 Horizontal 7.62 mm (Chanfro à Direita)',
    mountingNotePt: 'Montado logo abaixo do jack P2 MIDI na traseira esquerda com R4, R5, R6 e D1 — isolado do DAC de áudio',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 26.9,
    yMm: 24.6,
    widthMm: 10.4,
    heightMm: 10.4,
    group: 'MIDI_OPT',
    pinSummaryPt: 'Topo (Esq.→Dir.): 4:NC, 3:TIP(Catodo), 2:ANODE(RING via 220Ω), 1:NC | Base: 5:GND, 6:VO(Teensy Pin 0 + 470Ω), 7:VB(4.7kΩ), 8:+3.3V',
    notesPt: 'A saída VO (Pino 6) desce livremente por baixo do corpo axial de R6 (4.7kΩ) até R5 e o jumper JMP6 — caminho ultra-curto até o Pino 0 da Teensy.',
  },
  {
    refDes: 'J_MIDI',
    titlePt: 'Entrada MIDI P2 TRS 3.5 mm (MESMA Face Traseira do Áudio P2)',
    partNumber: 'PJ-320A / SJ1-3523N (3.5 mm TRS Fêmea Tipo-A)',
    packageType: 'Through-Hole Face Traseira (Topo · Ilhas 2.30 mm)',
    mountingNotePt: 'Alinhado na mesma borda traseira (y = 0, apontando para CIMA/Norte) junto com o P2 de Áudio do DAC',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 27.0,
    yMm: 3.5,
    widthMm: 10.0,
    heightMm: 10.0,
    group: 'MIDI_OPT',
    pinSummaryPt: 'Padrão TRS Tipo-A (Esq.→Dir.): Sleeve=GND · Ring(Centro)=DIN Pin 4 Source (→ R4 220Ω → 6N138 Pin 2 Anodo) · Tip(Dir., quadrado)=DIN Pin 5 Sink (→ 6N138 Pin 3 Catodo)',
    notesPt: '100% compatível com o padrão oficial MIDI TRS Tipo-A (Novation Launchkey MK4 / Rockboard). Tanto Áudio P2 quanto MIDI P2 ficam alinhados no painel traseiro.',
  },
  {
    refDes: 'JUMPERS',
    titlePt: '12 Pontes de Fio / Jumpers no Lado dos Componentes (JMP1..JMP12)',
    partNumber: 'Fio rígido 22–24 AWG (ou sobras de terminais de resistor)',
    packageType: '12× Pontes Retas 5.08 / 7.62 / 17.78 mm (Lado Superior)',
    mountingNotePt: 'Solde estes 12 fios retos ANTES de encaixar a tela TFT e a Teensy — nunca bloqueiam as barras fêmea',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 41.5,
    yMm: 22.4,
    widthMm: 104.6,
    heightMm: 66.6,
    group: 'POWER_3V3',
    pinSummaryPt: '3× SPI (JMP1..3) · 2× I2S (JMP4..5) · 1× MIDI (JMP6) · 2× +3.3V (JMP7..8) · 3× GND (JMP9..11) · 1× I2C (JMP12)',
    notesPt: 'Com o MIDI movido para a traseira esquerda, o antigo jumper do GND do DAC foi eliminado — apenas 12 pontes simples em toda a placa!',
  },
  {
    refDes: 'PASSIVES',
    titlePt: 'Passivos Obrigatórios (R9/R10 4.7kΩ + C5 Sob Tela · R7 · MIDI)',
    partNumber: 'R4(220Ω), R5(470Ω), R6(4.7kΩ), R7(47Ω), R9/R10(4.7kΩ), D1(1N4148), C5(100nF)',
    packageType: 'Through-Hole Axial 7.62 mm + Cerâmico 5.08 mm (Ilhas 1.90 mm)',
    mountingNotePt: 'R9/R10 e C5 ficam sob a tela abaixo do MCP23017; R7 ao lado do J2; R4/R5/R6/D1 junto ao 6N138',
    elevationLayer: 'BOARD_SURFACE',
    xMm: 92.0,
    yMm: 86.5,
    widthMm: 13.5,
    heightMm: 11.0,
    group: 'I2C_PANEL',
    pinSummaryPt: 'R9/R10=4.7kΩ pull-up I2C · C5=100nF horizontal (VDD↔VSS) · R7=47Ω Backlight LED · R4/R5/R6/D1=MIDI',
    notesPt: 'C5 (100nF) foi alinhado horizontalmente em (93.80↔98.88, y=93.5) para ligar direto entre VDD e VSS do MCP23017 sem cruzar o barramento +3.3V.',
  },
];

// --- Pad Coordinate Builder (Single-Sided Toner-Transfer DIY Pads in mm) ---
export function buildCustomPcbPads(): CustomPcbPad[] {
  const pads: CustomPcbPad[] = [];

  // 1. U1: Teensy 4.1 (2x24 Female Headers, pitch 2.54mm, Micro-USB LEFT, microSD RIGHT)
  const tX0 = 60.78;
  const tYTop = 31.26;
  const tYBot = 46.5;

  const teensyTopPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: 'VIN', name: 'VIN_5V', net: 'VIN_USB', grp: 'POWER_3V3' },
    { num: 'GND_T1', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: '3V3_T', name: '+3.3V', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '23', name: 'MCLK', net: 'NC_23', grp: 'GND_PLANE' },
    { num: '22', name: 'MCP_INTA', net: 'MCP_INTA', grp: 'I2C_PANEL' },
    { num: '21', name: 'I2S_BCLK', net: 'I2S_BCK', grp: 'I2S_AUDIO' },
    { num: '20', name: 'I2S_LRCLK', net: 'I2S_LCK', grp: 'I2S_AUDIO' },
    { num: '19', name: 'I2C_SCL', net: 'I2C_SCL', grp: 'I2C_PANEL' },
    { num: '18', name: 'I2C_SDA', net: 'I2C_SDA', grp: 'I2C_PANEL' },
    { num: '17', name: 'A3', net: 'NC_17', grp: 'GND_PLANE' },
    { num: '16', name: 'A2', net: 'NC_16', grp: 'GND_PLANE' },
    { num: '15', name: 'A1', net: 'NC_15', grp: 'GND_PLANE' },
    { num: '14', name: 'A0', net: 'NC_14', grp: 'GND_PLANE' },
    { num: '13', name: 'SPI_SCK', net: 'TFT_SCK', grp: 'SPI_TFT' },
    { num: 'GND_T2', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: '41', name: 'D41', net: 'NC_41', grp: 'GND_PLANE' },
    { num: '40', name: 'D40', net: 'NC_40', grp: 'GND_PLANE' },
    { num: '39', name: 'D39', net: 'NC_39', grp: 'GND_PLANE' },
    { num: '38', name: 'D38', net: 'NC_38', grp: 'GND_PLANE' },
    { num: '37', name: 'D37', net: 'NC_37', grp: 'GND_PLANE' },
    { num: '36', name: 'D36', net: 'NC_36', grp: 'GND_PLANE' },
    { num: '35', name: 'D35', net: 'NC_35', grp: 'GND_PLANE' },
    { num: '34', name: 'D34', net: 'NC_34', grp: 'GND_PLANE' },
    { num: '33', name: 'D33', net: 'NC_33', grp: 'GND_PLANE' },
  ];

  const teensyBotPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: 'GND_B', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: '0', name: 'RX1_MIDI', net: 'MIDI_RX_TTL', grp: 'MIDI_OPT' },
    { num: '1', name: 'TX1', net: 'NC_1', grp: 'GND_PLANE' },
    { num: '2', name: 'D2', net: 'NC_2', grp: 'GND_PLANE' },
    { num: '3', name: 'D3', net: 'NC_3', grp: 'GND_PLANE' },
    { num: '4', name: 'D4', net: 'NC_4', grp: 'GND_PLANE' },
    { num: '5', name: 'D5', net: 'NC_5', grp: 'GND_PLANE' },
    { num: '6', name: 'D6', net: 'NC_6', grp: 'GND_PLANE' },
    { num: '7', name: 'I2S_OUT1A', net: 'I2S_DIN', grp: 'I2S_AUDIO' },
    { num: '8', name: 'TFT_RST', net: 'TFT_RST', grp: 'SPI_TFT' },
    { num: '9', name: 'TFT_DC', net: 'TFT_DC', grp: 'SPI_TFT' },
    { num: '10', name: 'TFT_CS', net: 'TFT_CS', grp: 'SPI_TFT' },
    { num: '11', name: 'SPI_MOSI', net: 'TFT_MOSI', grp: 'SPI_TFT' },
    { num: '12', name: 'SPI_MISO', net: 'TFT_MISO', grp: 'SPI_TFT' },
    { num: '3V3_B', name: '+3.3V', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '24', name: 'D24', net: 'NC_24', grp: 'GND_PLANE' },
    { num: '25', name: 'D25', net: 'NC_25', grp: 'GND_PLANE' },
    { num: '26', name: 'D26', net: 'NC_26', grp: 'GND_PLANE' },
    { num: '27', name: 'D27', net: 'NC_27', grp: 'GND_PLANE' },
    { num: '28', name: 'D28', net: 'NC_28', grp: 'GND_PLANE' },
    { num: '29', name: 'D29', net: 'NC_29', grp: 'GND_PLANE' },
    { num: '30', name: 'D30', net: 'NC_30', grp: 'GND_PLANE' },
    { num: '31', name: 'D31', net: 'NC_31', grp: 'GND_PLANE' },
    { num: '32', name: 'D32', net: 'NC_32', grp: 'GND_PLANE' },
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
  // J2 1x14 Vertical Female Header on RIGHT EDGE (x = 130.5 mm), BOTTOM 1:VCC -> TOP 14:T_IRQ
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

  // J4 1x4 Vertical Female SD/Support Header on LEFT EDGE of TFT (x = 49.5 mm)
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

  // 3. U2: MCP23017-E/SP (DIP-28 Narrow 7.62mm) DIRECTLY UNDERNEATH U5 TFT!
  // Notch LEFT, Pin 1 (GPB0) BOTTOM-LEFT (73.48, 84.0) -> Pin 14 (106.50, 84.0)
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

  const mcpTopRightToLeft: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '15', name: 'A0', net: 'GND', grp: 'GND_PLANE' },
    { num: '16', name: 'A1', net: 'GND', grp: 'GND_PLANE' },
    { num: '17', name: 'A2', net: 'GND', grp: 'GND_PLANE' },
    { num: '18', name: 'RESET', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: '19', name: 'INTB', net: 'NC_INTB', grp: 'I2C_PANEL' },
    { num: '20', name: 'INTA', net: 'MCP_INTA', grp: 'I2C_PANEL' },
    { num: '21', name: 'GPA0', net: 'NC_GPA0', grp: 'I2C_PANEL' },
    { num: '22', name: 'GPA1', net: 'NC_GPA1', grp: 'I2C_PANEL' },
    { num: '23', name: 'GPA2', net: 'NC_GPA2', grp: 'I2C_PANEL' },
    { num: '24', name: 'GPA3', net: 'NC_GPA3', grp: 'I2C_PANEL' },
    { num: '25', name: 'GPA4', net: 'NC_GPA4', grp: 'I2C_PANEL' },
    { num: '26', name: 'GPA5', net: 'NC_GPA5', grp: 'I2C_PANEL' },
    { num: '27', name: 'GPA6', net: 'NC_GPA6', grp: 'I2C_PANEL' },
    { num: '28', name: 'GPA7', net: 'NC_GPA7', grp: 'I2C_PANEL' },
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

  // 4. J_BTN_L & J_BTN_R: Dual 1x5 Vertical Female Headers (+8.5mm) supporting the Raised Button Daughterboard!
  const leftBtnHeaderPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '1', name: 'GPB0(SW1 PÁG-)', net: 'BTN_GPB0', grp: 'BUTTONS' },
    { num: '2', name: 'GPB1(SW5 R1)', net: 'BTN_GPB1', grp: 'BUTTONS' },
    { num: '3', name: 'GPB2(SW2 R2)', net: 'BTN_GPB2', grp: 'BUTTONS' },
    { num: '4', name: 'GPB3(SW6 PÁG+)', net: 'BTN_GPB3', grp: 'BUTTONS' },
    { num: '5', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
  ];

  leftBtnHeaderPins.forEach((p, idx) => {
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

  const rightBtnHeaderPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '1', name: 'GPB7(SW8 R6)', net: 'BTN_GPB7', grp: 'BUTTONS' },
    { num: '2', name: 'GPB6(SW4 R5)', net: 'BTN_GPB6', grp: 'BUTTONS' },
    { num: '3', name: 'GPB5(SW7 R4)', net: 'BTN_GPB5', grp: 'BUTTONS' },
    { num: '4', name: 'GPB4(SW3 R3)', net: 'BTN_GPB4', grp: 'BUTTONS' },
    { num: '5', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
  ];

  rightBtnHeaderPins.forEach((p, idx) => {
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

  // 5. U3: Purple GY-PCM5102A DAC (Top-Right, P2 jack top-left pointing NORTH/UP)
  const dacRightPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: 'VIN', name: 'VIN(3.3V)', net: 'VCC_3V3', grp: 'POWER_3V3' },
    { num: 'GND', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
    { num: 'LCK', name: 'LCK', net: 'I2S_LCK', grp: 'I2S_AUDIO' },
    { num: 'DIN', name: 'DIN', net: 'I2S_DIN', grp: 'I2S_AUDIO' },
    { num: 'BCK', name: 'BCK', net: 'I2S_BCK', grp: 'I2S_AUDIO' },
    { num: 'SCK', name: 'SCK(GND)', net: 'GND', grp: 'GND_PLANE' },
  ];

  dacRightPins.forEach((p, idx) => {
    pads.push({
      id: `U3_${p.num}`,
      refDes: 'U3',
      pinNumber: p.num,
      pinName: p.name,
      xMm: 128.0,
      yMm: Number((8.3 + idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: p.num === 'VIN' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // Exact physical 1x9 bottom header of purple GY-PCM5102A (TOP-DOWN view, P2 jack top-left pointing UP, 1x6 header on RIGHT):
  // Left-to-Right silkscreen: L(9), G(8), R(7), G(6), 5(A3V3), 4(FMT), 3(XSMT), 2(DEMP), 1(FLT)
  const dacBotPins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: 'LOUT', name: 'L (LINE_L)', net: 'DAC_LOUT', grp: 'I2S_AUDIO' },
    { num: 'AGND2', name: 'G (AGND)', net: 'GND', grp: 'GND_PLANE' },
    { num: 'ROUT', name: 'R (LINE_R)', net: 'DAC_ROUT', grp: 'I2S_AUDIO' },
    { num: 'AGND', name: 'G (Pin 6 GND)', net: 'GND', grp: 'GND_PLANE' },
    { num: 'A3V3', name: '5:A3V3 (+3.3V)', net: 'DAC_XSMT_3V3', grp: 'POWER_3V3' },
    { num: 'FMT', name: '4:FMT (→G)', net: 'GND', grp: 'GND_PLANE' },
    { num: 'XSMT', name: '3:XSMT (→5)', net: 'DAC_XSMT_3V3', grp: 'POWER_3V3' },
    { num: 'DEMP', name: '2:DEMP (→G)', net: 'GND', grp: 'GND_PLANE' },
    { num: 'FLT', name: '1:FLT (→G)', net: 'GND', grp: 'GND_PLANE' },
  ];

  // Exact 2.54mm universal perfboard grid alignment relative to the 1x6 right column (x = 128.00, SCK y = 21.00):
  // - Vertical: 1 pitch (2.54 mm) BELOW SCK -> y = 21.00 + 2.54 = 23.54 mm
  // - Horizontal: 1 empty hole (x = 125.46) between column 128.00 and Pin 1 (FLT) -> Pin 1 at 128.00 - 2*2.54 = 122.92 mm
  //   Left-to-Right (idx 0..8): L(102.60), G(105.14), R(107.68), G(110.22), 5(112.76), 4(115.30), 3(117.84), 2(120.38), 1(122.92)
  dacBotPins.forEach((p, idx) => {
    pads.push({
      id: `U3_${p.num}`,
      refDes: 'U3',
      pinNumber: p.num,
      pinName: p.name,
      xMm: Number((102.6 + idx * 2.54).toFixed(2)),
      yMm: 23.54,
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: p.num === 'A3V3' || p.num === 'FLT' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 6. U4: 6N138 MIDI Optocoupler (Horizontal DIP-8, Notch RIGHT, Top-Left below J_MIDI)
  const optoPins: Array<{ num: string; name: string; x: number; y: number; net: string; grp: PcbNetGroup }> = [
    { num: '1', name: 'NC', x: 35.92, y: 26.0, net: 'NC_OPTO1', grp: 'MIDI_OPT' },
    { num: '2', name: 'ANODE', x: 33.38, y: 26.0, net: 'MIDI_ANODE', grp: 'MIDI_OPT' },
    { num: '3', name: 'CATHODE', x: 30.84, y: 26.0, net: 'MIDI_TIP', grp: 'MIDI_OPT' },
    { num: '4', name: 'NC', x: 28.3, y: 26.0, net: 'NC_OPTO4', grp: 'MIDI_OPT' },
    { num: '5', name: 'GND', x: 28.3, y: 33.62, net: 'GND', grp: 'GND_PLANE' },
    { num: '6', name: 'VO_RX', x: 30.84, y: 33.62, net: 'MIDI_RX_TTL', grp: 'MIDI_OPT' },
    { num: '7', name: 'VB', x: 33.38, y: 33.62, net: 'MIDI_VB', grp: 'MIDI_OPT' },
    { num: '8', name: 'VCC', x: 35.92, y: 33.62, net: 'VCC_3V3', grp: 'POWER_3V3' },
  ];

  optoPins.forEach((p) => {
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

  // 7. J_MIDI: 3.5mm Stereo TRS Type-A Input Jack (TOP REAR EDGE, aligned with U3 Audio P2, pointing NORTH/UP)
  // Official MIDI TRS Type-A (Launchkey MK4 / Rockboard): RING (Pin 4 Source) -> R4 220Ω -> 6N138 Pin 2 ANODE; TIP (Pin 5 Sink) -> 6N138 Pin 3 CATHODE
  [
    { num: 'S', name: 'SLEEVE', x: 29.0, y: 11.5, net: 'GND', grp: 'GND_PLANE' as PcbNetGroup },
    { num: 'R', name: 'RING_P4', x: 32.0, y: 11.5, net: 'MIDI_RING_RAW', grp: 'MIDI_OPT' as PcbNetGroup },
    { num: 'T', name: 'TIP_P5', x: 35.0, y: 11.5, net: 'MIDI_TIP', grp: 'MIDI_OPT' as PcbNetGroup },
  ].forEach((p) => {
    pads.push({
      id: `J_MIDI_${p.num}`,
      refDes: 'J_MIDI',
      pinNumber: p.num,
      pinName: p.name,
      xMm: p.x,
      yMm: p.y,
      drillMm: 1.15,
      padDiameterMm: 2.3,
      shape: p.num === 'T' ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 8. Essential Passives (R9/R10 4.7kΩ + C5 100nF under TFT; R7 47Ω by J2; R4/R5/R6/D1 by Top-Left 6N138)
  const passives: Array<{
    ref: string;
    p1: { x: number; y: number; net: string; grp: PcbNetGroup };
    p2: { x: number; y: number; net: string; grp: PcbNetGroup };
  }> = [
    // R9 & R10: 4.7kΩ I2C Pull-Ups directly below MCP23017 Pins 12 (SCL) & 13 (SDA) under TFT
    { ref: 'R9', p1: { x: 101.42, y: 96.0, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 101.42, y: 88.38, net: 'I2C_SCL', grp: 'I2C_PANEL' } },
    { ref: 'R10', p1: { x: 103.96, y: 96.0, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 103.96, y: 88.38, net: 'I2C_SDA', grp: 'I2C_PANEL' } },
    // C5: 100nF Horizontal Ceramic Decoupling Capacitor (5.08mm pitch, VDD <-> VSS under TFT)
    { ref: 'C5', p1: { x: 93.8, y: 93.5, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 98.88, y: 93.5, net: 'GND', grp: 'GND_PLANE' } },
    // R7: 47Ω TFT Backlight LED limiting resistor right beside J2 Pin 8 (LED)
    { ref: 'R7', p1: { x: 142.0, y: 73.72, net: 'VCC_3V3', grp: 'POWER_3V3' }, p2: { x: 134.38, y: 73.72, net: 'TFT_LED_A', grp: 'SPI_TFT' } },
    // R4: 220Ω MIDI current limiting resistor (TRS Type-A: RING Pin 4 -> R4 -> 6N138 Pin 2 ANODE)
    { ref: 'R4', p1: { x: 41.0, y: 14.5, net: 'MIDI_RING_RAW', grp: 'MIDI_OPT' }, p2: { x: 41.0, y: 22.12, net: 'MIDI_ANODE', grp: 'MIDI_OPT' } },
    // D1: 1N4148 Reverse-polarity protection diode across U4 Pins 2-3 (Anode on MIDI_TIP/Pin3, Cathode on MIDI_ANODE/Pin2)
    { ref: 'D1', p1: { x: 30.84, y: 18.3, net: 'MIDI_TIP', grp: 'MIDI_OPT' }, p2: { x: 38.46, y: 18.3, net: 'MIDI_ANODE', grp: 'MIDI_OPT' } },
    // R6: 4.7kΩ Base-emitter bleed resistor on 6N138 Pin 7 VB to GND (MIDI_RX passes safely beneath its 7.62mm body!)
    { ref: 'R6', p1: { x: 25.76, y: 39.5, net: 'GND', grp: 'GND_PLANE' }, p2: { x: 33.38, y: 39.5, net: 'MIDI_VB', grp: 'MIDI_OPT' } },
    // R5: 470Ω Pull-up on 6N138 Pin 6 VO to +3.3V (below R6)
    { ref: 'R5', p1: { x: 30.84, y: 45.5, net: 'MIDI_RX_TTL', grp: 'MIDI_OPT' }, p2: { x: 38.46, y: 45.5, net: 'VCC_3V3', grp: 'POWER_3V3' } },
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

  // 9. JMP1..JMP12: Dedicated DIY Through-Hole Pads for Top-Side Wire Jumpers (2.10mm diameter)
  CUSTOM_PCB_JUMPERS.forEach((jmp) => {
    pads.push({
      id: `${jmp.id}_A`,
      refDes: jmp.id,
      pinNumber: 'A',
      pinName: `${jmp.id}(${jmp.netId})`,
      xMm: jmp.x1Mm,
      yMm: jmp.y1Mm,
      drillMm: 0.95,
      padDiameterMm: 2.1,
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
      padDiameterMm: 2.1,
      shape: 'circle',
      netId: jmp.netId,
      group: jmp.group,
    });
  });

  return pads;
}

// --- ZERO Plated Vias (100% Single-Sided Toner-Transfer PCB!) ---
export const CUSTOM_PCB_VIAS: ReadonlyArray<CustomPcbVia> = [];

// --- 100% Single-Sided (B.Cu ONLY) Copper Traces — Thick 0.55–0.85 mm, Zero Crossings ---
export const CUSTOM_PCB_TRACES: ReadonlyArray<CustomPcbTrace> = [
  // =========================================================================
  // 1. DUAL 1x5 FEMALE HEADERS FOR RAISED BUTTON DAUGHTERBOARD (J_BTN_L & J_BTN_R — 0 JUMPERS!)
  // =========================================================================
  {
    id: 'TR_BTN_GPB0_B',
    netId: 'BTN_GPB0',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB0 (Pin 1) → J_BTN_L Pin 1 (SW1 PÁG-)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 1 do MCP23017 direto para a barra fêmea esquerda J_BTN_L (0 jumpers).',
    points: [
      { xMm: 73.48, yMm: 84.0 },
      { xMm: 73.48, yMm: 118.92 },
      { xMm: 58.0, yMm: 118.92 },
    ],
  },
  {
    id: 'TR_BTN_GPB1_B',
    netId: 'BTN_GPB1',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB1 (Pin 2) → J_BTN_L Pin 2 (SW5 R1)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 2 do MCP23017 direto para a barra fêmea esquerda J_BTN_L (0 jumpers).',
    points: [
      { xMm: 76.02, yMm: 84.0 },
      { xMm: 76.02, yMm: 121.46 },
      { xMm: 58.0, yMm: 121.46 },
    ],
  },
  {
    id: 'TR_BTN_GPB2_B',
    netId: 'BTN_GPB2',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB2 (Pin 3) → J_BTN_L Pin 3 (SW2 R2)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 3 do MCP23017 direto para a barra fêmea esquerda J_BTN_L (0 jumpers).',
    points: [
      { xMm: 78.56, yMm: 84.0 },
      { xMm: 78.56, yMm: 124.0 },
      { xMm: 58.0, yMm: 124.0 },
    ],
  },
  {
    id: 'TR_BTN_GPB3_B',
    netId: 'BTN_GPB3',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB3 (Pin 4) → J_BTN_L Pin 4 (SW6 PÁG+)',
    descriptionPt: 'Trilha limpa em B.Cu do pino 4 do MCP23017 direto para a barra fêmea esquerda J_BTN_L (0 jumpers).',
    points: [
      { xMm: 81.1, yMm: 84.0 },
      { xMm: 81.1, yMm: 126.54 },
      { xMm: 58.0, yMm: 126.54 },
    ],
  },
  {
    id: 'TR_BTN_GPB4_B',
    netId: 'BTN_GPB4',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB4 (Pin 5) → J_BTN_R Pin 4 (SW3 R3)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 5 do MCP23017 direto para a barra fêmea direita J_BTN_R (0 jumpers).',
    points: [
      { xMm: 83.64, yMm: 84.0 },
      { xMm: 83.64, yMm: 126.54 },
      { xMm: 122.0, yMm: 126.54 },
    ],
  },
  {
    id: 'TR_BTN_GPB5_B',
    netId: 'BTN_GPB5',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB5 (Pin 6) → J_BTN_R Pin 3 (SW7 R4)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 6 do MCP23017 direto para a barra fêmea direita J_BTN_R (0 jumpers).',
    points: [
      { xMm: 86.18, yMm: 84.0 },
      { xMm: 86.18, yMm: 124.0 },
      { xMm: 122.0, yMm: 124.0 },
    ],
  },
  {
    id: 'TR_BTN_GPB6_B',
    netId: 'BTN_GPB6',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB6 (Pin 7) → J_BTN_R Pin 2 (SW4 R5)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 7 do MCP23017 direto para a barra fêmea direita J_BTN_R (0 jumpers).',
    points: [
      { xMm: 88.72, yMm: 84.0 },
      { xMm: 88.72, yMm: 121.46 },
      { xMm: 122.0, yMm: 121.46 },
    ],
  },
  {
    id: 'TR_BTN_GPB7_B',
    netId: 'BTN_GPB7',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP GPB7 (Pin 8) → J_BTN_R Pin 1 (SW8 R6)',
    descriptionPt: 'Trilha simétrica em B.Cu do pino 8 do MCP23017 direto para a barra fêmea direita J_BTN_R (0 jumpers).',
    points: [
      { xMm: 91.26, yMm: 84.0 },
      { xMm: 91.26, yMm: 118.92 },
      { xMm: 122.0, yMm: 118.92 },
    ],
  },

  // =========================================================================
  // 2. DISPLAY SPI 2.8" ILI9341 (Teensy -> Right-Edge J2 1x14, 1:VCC Bottom)
  // =========================================================================
  {
    id: 'TR_SPI_MISO_B',
    netId: 'TFT_MISO',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SDO/MISO (Teensy 12 → J2 Pin 9)',
    descriptionPt: 'Leitura SPI MISO do display (J2 Pino 9) direto para Teensy Pino 12 em B.Cu (0 jumpers).',
    points: [
      { xMm: 93.8, yMm: 46.5 },
      { xMm: 93.8, yMm: 52.5 },
      { xMm: 124.5, yMm: 52.5 },
      { xMm: 124.5, yMm: 71.18 },
      { xMm: 130.5, yMm: 71.18 },
    ],
  },
  {
    id: 'TR_SPI_MOSI_B',
    netId: 'TFT_MOSI',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SDI/MOSI (Teensy 11 → J2 Pin 6)',
    descriptionPt: 'Barramento de dados SPI MOSI (Teensy Pino 11) direto ao J2 Pino 6 em B.Cu (0 jumpers).',
    points: [
      { xMm: 91.26, yMm: 46.5 },
      { xMm: 91.26, yMm: 55.0 },
      { xMm: 122.0, yMm: 55.0 },
      { xMm: 122.0, yMm: 78.8 },
      { xMm: 130.5, yMm: 78.8 },
    ],
  },
  {
    id: 'TR_SPI_CS_B',
    netId: 'TFT_CS',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT CS (Teensy 10 → J2 Pin 3)',
    descriptionPt: 'Chip Select SPI (Teensy Pino 10) direto ao J2 Pino 3 em B.Cu (0 jumpers).',
    points: [
      { xMm: 88.72, yMm: 46.5 },
      { xMm: 88.72, yMm: 57.5 },
      { xMm: 119.5, yMm: 57.5 },
      { xMm: 119.5, yMm: 86.42 },
      { xMm: 130.5, yMm: 86.42 },
    ],
  },
  {
    id: 'TR_SPI_DC_B1',
    netId: 'TFT_DC',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT DC (Teensy 9 → JMP2_A)',
    descriptionPt: 'Sinal Data/Command saindo da Teensy Pino 9 (padrão firmware) até o jumper JMP2 (5.08mm sob a tela).',
    points: [
      { xMm: 86.18, yMm: 46.5 },
      { xMm: 86.18, yMm: 60.0 },
      { xMm: 117.0, yMm: 60.0 },
      { xMm: 117.0, yMm: 81.34 },
    ],
  },
  {
    id: 'TR_SPI_DC_B2',
    netId: 'TFT_DC',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT DC (JMP2_B → J2 Pin 5)',
    descriptionPt: 'Chegada do sinal DC após pular TFT_CS pelo jumper JMP2 direto ao J2 Pino 5.',
    points: [
      { xMm: 122.08, yMm: 81.34 },
      { xMm: 130.5, yMm: 81.34 },
    ],
  },
  {
    id: 'TR_SPI_RST_B1',
    netId: 'TFT_RST',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT RESET (Teensy 8 → JMP3_A)',
    descriptionPt: 'Sinal RESET saindo da Teensy Pino 8 (padrão firmware) até o jumper JMP3 (7.62mm sob a tela).',
    points: [
      { xMm: 83.64, yMm: 46.5 },
      { xMm: 83.64, yMm: 62.5 },
      { xMm: 114.5, yMm: 62.5 },
      { xMm: 114.5, yMm: 83.88 },
    ],
  },
  {
    id: 'TR_SPI_RST_B2',
    netId: 'TFT_RST',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT RESET (JMP3_B → J2 Pin 4)',
    descriptionPt: 'Chegada do sinal RESET após pular TFT_CS pelo jumper JMP3 direto ao J2 Pino 4.',
    points: [
      { xMm: 122.12, yMm: 83.88 },
      { xMm: 130.5, yMm: 83.88 },
    ],
  },
  {
    id: 'TR_SPI_SCK_B1',
    netId: 'TFT_SCK',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SCK (Teensy 13 → JMP1_A)',
    descriptionPt: 'Clock SPI saindo por dentro da Teensy (folga 15mm) até o jumper JMP1 (7.62mm sob a tela).',
    points: [
      { xMm: 93.8, yMm: 31.26 },
      { xMm: 93.8, yMm: 38.0 },
      { xMm: 127.0, yMm: 38.0 },
      { xMm: 127.0, yMm: 68.64 },
    ],
  },
  {
    id: 'TR_SPI_SCK_B2',
    netId: 'TFT_SCK',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'TFT SCK (JMP1_B → J2 Pin 7)',
    descriptionPt: 'Chegada do Clock SPI após pular MISO pelo jumper JMP1 direto ao J2 Pino 7.',
    points: [
      { xMm: 127.0, yMm: 76.26 },
      { xMm: 130.5, yMm: 76.26 },
    ],
  },
  {
    id: 'TR_SPI_LED_B',
    netId: 'TFT_LED_A',
    group: 'SPI_TFT',
    layer: 'B.Cu',
    widthMm: 0.65,
    labelPt: 'TFT Backlight LED (R7 47Ω → J2 Pin 8)',
    descriptionPt: 'Alimentação limitada por R7 (47Ω) direto para o backlight LED da tela no J2 Pino 8.',
    points: [
      { xMm: 134.38, yMm: 73.72 },
      { xMm: 130.5, yMm: 73.72 },
    ],
  },

  // =========================================================================
  // 3. I2C PANEL BUS & INTA (Teensy 18/19/22 -> MCP23017 — 1 short jumper JMP12!)
  // =========================================================================
  {
    id: 'TR_I2C_SCL_B1',
    netId: 'I2C_SCL',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SCL (Teensy 19 → JMP12_A)',
    descriptionPt: 'Clock I2C contornando a Teensy à esquerda abaixo de SPI até o jumper JMP12 (5.08mm sob a tela).',
    points: [
      { xMm: 78.56, yMm: 31.26 },
      { xMm: 78.56, yMm: 37.5 },
      { xMm: 53.5, yMm: 37.5 },
      { xMm: 53.5, yMm: 67.5 },
      { xMm: 107.0, yMm: 67.5 },
    ],
  },
  {
    id: 'TR_I2C_SCL_B2',
    netId: 'I2C_SCL',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SCL (JMP12_B → MCP Pin 12 + R9 4.7kΩ)',
    descriptionPt: 'Chegada de SCL após pular SDA pelo jumper JMP12, passando livre sob o corpo axial de R10 até R9 e Pino 12.',
    points: [
      { xMm: 112.08, yMm: 67.5 },
      { xMm: 112.08, yMm: 91.5 },
      { xMm: 101.42, yMm: 91.5 },
      { xMm: 101.42, yMm: 88.38 },
      { xMm: 101.42, yMm: 84.0 },
    ],
  },
  {
    id: 'TR_I2C_SDA_B',
    netId: 'I2C_SDA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SDA (Teensy 18 → MCP Pin 13 + R10 4.7kΩ)',
    descriptionPt: 'Dados I2C acompanhando SCL sem cruzamento direto até o Pino 13 do MCP23017 e pull-up R10.',
    points: [
      { xMm: 81.1, yMm: 31.26 },
      { xMm: 81.1, yMm: 40.0 },
      { xMm: 56.0, yMm: 40.0 },
      { xMm: 56.0, yMm: 65.0 },
      { xMm: 109.5, yMm: 65.0 },
      { xMm: 109.5, yMm: 86.2 },
      { xMm: 103.96, yMm: 86.2 },
    ],
  },
  {
    id: 'TR_I2C_SDA_STUB_B',
    netId: 'I2C_SDA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2C SDA (MCP Pin 13 ↔ R10 4.7kΩ)',
    descriptionPt: 'Ligação curta em B.Cu entre Pino 13 (SDA) do MCP23017 e o resistor pull-up R10.',
    points: [
      { xMm: 103.96, yMm: 84.0 },
      { xMm: 103.96, yMm: 88.38 },
    ],
  },
  {
    id: 'TR_MCP_INTA_B',
    netId: 'MCP_INTA',
    group: 'I2C_PANEL',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MCP23017 INTA (Pin 20 → Teensy 22)',
    descriptionPt: 'Interrupção de hardware dos botões contornando à esquerda até o Pino 22 da Teensy sem cruzamentos.',
    points: [
      { xMm: 70.94, yMm: 31.26 },
      { xMm: 70.94, yMm: 24.5 },
      { xMm: 48.0, yMm: 24.5 },
      { xMm: 48.0, yMm: 69.3 },
      { xMm: 93.8, yMm: 69.3 },
      { xMm: 93.8, yMm: 76.38 },
    ],
  },

  // =========================================================================
  // 4. DIGITAL AUDIO I2S (Teensy -> Purple GY-PCM5102A DAC)
  // =========================================================================
  {
    id: 'TR_I2S_BCK_B',
    netId: 'I2S_BCK',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S BCLK (Teensy 21 → DAC BCK)',
    descriptionPt: 'Bit Clock I2S da Teensy Pino 21 direto ao header direito 1×6 do DAC em B.Cu (0 jumpers).',
    points: [
      { xMm: 73.48, yMm: 31.26 },
      { xMm: 73.48, yMm: 27.5 },
      { xMm: 131.5, yMm: 27.5 },
      { xMm: 131.5, yMm: 18.46 },
      { xMm: 128.0, yMm: 18.46 },
    ],
  },
  {
    id: 'TR_I2S_LCK_B',
    netId: 'I2S_LCK',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S LRCLK (Teensy 20 → DAC LCK)',
    descriptionPt: 'Word Select I2S (44.1 kHz) da Teensy Pino 20 direto ao header direito 1×6 do DAC em B.Cu.',
    points: [
      { xMm: 76.02, yMm: 31.26 },
      { xMm: 76.02, yMm: 29.3 },
      { xMm: 136.5, yMm: 29.3 },
      { xMm: 136.5, yMm: 13.38 },
      { xMm: 128.0, yMm: 13.38 },
    ],
  },
  {
    id: 'TR_I2S_DIN_B1',
    netId: 'I2S_DIN',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S DATA (Teensy 7 → JMP4_A)',
    descriptionPt: 'Dados PCM I2S saindo da Teensy Pino 7 por dentro do vão livre até o jumper JMP4.',
    points: [
      { xMm: 81.1, yMm: 46.5 },
      { xMm: 81.1, yMm: 42.5 },
      { xMm: 124.5, yMm: 42.5 },
    ],
  },
  {
    id: 'TR_I2S_DIN_B2',
    netId: 'I2S_DIN',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S DATA (JMP4_B → JMP5_A)',
    descriptionPt: 'Trecho intermediário de I2S DATA ligando o jumper JMP4 ao jumper JMP5 abaixo do DAC.',
    points: [
      { xMm: 129.58, yMm: 42.5 },
      { xMm: 134.0, yMm: 42.5 },
      { xMm: 134.0, yMm: 32.0 },
    ],
  },
  {
    id: 'TR_I2S_DIN_B3',
    netId: 'I2S_DIN',
    group: 'I2S_AUDIO',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'I2S DATA (JMP5_B → DAC DIN)',
    descriptionPt: 'Chegada dos dados PCM I2S ao pino DIN do DAC GY-PCM5102A em B.Cu.',
    points: [
      { xMm: 134.0, yMm: 26.92 },
      { xMm: 134.0, yMm: 15.92 },
      { xMm: 128.0, yMm: 15.92 },
    ],
  },
  {
    id: 'TR_DAC_XSMT_B',
    netId: 'DAC_XSMT_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Unmute: Pino 3 (XSMT) ↔ Pino 5 (A3V3)',
    descriptionPt: 'Ponte direta em B.Cu na própria placa ligando o Pino 3 (XSMT) ao Pino 5 (A3V3 +3.3V), contornando o Pino 4 (FMT) por cima.',
    points: [
      { xMm: 112.76, yMm: 23.54 },
      { xMm: 112.76, yMm: 20.5 },
      { xMm: 117.84, yMm: 20.5 },
      { xMm: 117.84, yMm: 23.54 },
    ],
  },

  // =========================================================================
  // 5. MIDI TRS INPUT + 6N138 OPTOCOUPLER (TOP REAR EDGE Left -> Teensy Pin 0)
  // =========================================================================
  {
    id: 'TR_MIDI_RING_B',
    netId: 'MIDI_RING_RAW',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'MIDI TRS Tipo-A Ring (DIN Pin 4) → R4 (220Ω)',
    descriptionPt: 'Padrão oficial MIDI TRS Tipo-A: Ring (Anel, DIN Pino 4 Source) contorna por cima até o resistor limitador R4 (220Ω).',
    points: [
      { xMm: 32.0, yMm: 11.5 },
      { xMm: 32.0, yMm: 8.0 },
      { xMm: 41.0, yMm: 8.0 },
      { xMm: 41.0, yMm: 14.5 },
    ],
  },
  {
    id: 'TR_MIDI_ANODE_B',
    netId: 'MIDI_ANODE',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'R4 (220Ω) → 6N138 Pin 2 (Anodo) + D1 (1N4148)',
    descriptionPt: 'Anodo do LED interno do 6N138 alimentado pelo Ring via R4 (220Ω) e protegido pelo diodo D1.',
    points: [
      { xMm: 41.0, yMm: 22.12 },
      { xMm: 33.38, yMm: 22.12 },
      { xMm: 33.38, yMm: 26.0 },
    ],
  },
  {
    id: 'TR_MIDI_ANODE_D1_B',
    netId: 'MIDI_ANODE',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'D1 (1N4148) → Trilha MIDI Anode',
    descriptionPt: 'Derivação curta do catodo do diodo de proteção D1 até o anodo (Pino 2) do 6N138.',
    points: [
      { xMm: 38.46, yMm: 18.3 },
      { xMm: 38.46, yMm: 22.12 },
    ],
  },
  {
    id: 'TR_MIDI_TIP_B',
    netId: 'MIDI_TIP',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'MIDI TRS Tipo-A Tip (DIN Pin 5) → D1 + 6N138 Pin 3 (Catodo)',
    descriptionPt: 'Padrão oficial MIDI TRS Tipo-A: Tip (Ponta, DIN Pino 5 Sink) liga direto ao diodo D1 e ao catodo (Pino 3) do 6N138.',
    points: [
      { xMm: 35.0, yMm: 11.5 },
      { xMm: 35.0, yMm: 15.0 },
      { xMm: 30.84, yMm: 15.0 },
      { xMm: 30.84, yMm: 18.3 },
      { xMm: 30.84, yMm: 26.0 },
    ],
  },
  {
    id: 'TR_MIDI_VB_B',
    netId: 'MIDI_VB',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: '6N138 Pin 7 (VB) → R6 (4.7kΩ)',
    descriptionPt: 'Resistor de descarga da base (4.7kΩ) direto abaixo do Pino 7 do 6N138.',
    points: [
      { xMm: 33.38, yMm: 33.62 },
      { xMm: 33.38, yMm: 39.5 },
    ],
  },
  {
    id: 'TR_MIDI_RX_B1',
    netId: 'MIDI_RX_TTL',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MIDI RX (6N138 Pin 6 + R5 → JMP6_A)',
    descriptionPt: 'Saída isolada do 6N138 descendo livre sob o corpo axial de R6 até R5 e o jumper JMP6.',
    points: [
      { xMm: 30.84, yMm: 33.62 },
      { xMm: 30.84, yMm: 45.5 },
      { xMm: 30.84, yMm: 57.5 },
      { xMm: 41.5, yMm: 57.5 },
    ],
  },
  {
    id: 'TR_MIDI_RX_B2',
    netId: 'MIDI_RX_TTL',
    group: 'MIDI_OPT',
    layer: 'B.Cu',
    widthMm: 0.55,
    labelPt: 'MIDI RX (JMP6_B → Teensy Pin 0)',
    descriptionPt: 'Chegada do sinal MIDI RX1 após pular o barramento I2C pelo jumper JMP6 direto ao Pino 0 da Teensy.',
    points: [
      { xMm: 59.28, yMm: 57.5 },
      { xMm: 63.32, yMm: 57.5 },
      { xMm: 63.32, yMm: 46.5 },
    ],
  },

  // =========================================================================
  // 6. POWER +3.3V DISTRIBUTION RAIL (Thick 0.80 mm B.Cu)
  // =========================================================================
  {
    id: 'TR_3V3_MAIN_B1',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V (Teensy 3V3_B → JMP7_A)',
    descriptionPt: 'Saída principal +3.3V da Teensy (0.80mm) levando energia até o jumper JMP7.',
    points: [
      { xMm: 96.34, yMm: 46.5 },
      { xMm: 96.34, yMm: 50.0 },
      { xMm: 124.5, yMm: 50.0 },
    ],
  },
  {
    id: 'TR_3V3_TFT_MCP_B',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V (JMP7_B → R7 + J2 Pin 1 + R9/R10 + C5 + MCP VDD/RESET)',
    descriptionPt: 'Tronco reforçado +3.3V (0.80mm) alimentando LED da tela, J2 Pino 1 (VCC), pull-ups I2C e MCP23017.',
    points: [
      { xMm: 129.58, yMm: 50.0 },
      { xMm: 142.0, yMm: 50.0 },
      { xMm: 142.0, yMm: 73.72 },
      { xMm: 142.0, yMm: 91.5 },
      { xMm: 142.0, yMm: 96.0 },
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
    id: 'TR_3V3_J2_STUB_B',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V → J2 Pin 1 (TFT VCC)',
    descriptionPt: 'Derivação direta +3.3V para o Pino 1 (VCC, pad quadrado) da barra fêmea da tela TFT.',
    points: [
      { xMm: 142.0, yMm: 91.5 },
      { xMm: 130.5, yMm: 91.5 },
    ],
  },
  {
    id: 'TR_3V3_DAC_B1',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V DAC/MIDI (Teensy 3V3_T → JMP8_A)',
    descriptionPt: 'Alimentação dedicada saindo do pino 3V3 superior da Teensy até o jumper JMP8.',
    points: [
      { xMm: 65.86, yMm: 31.26 },
      { xMm: 65.86, yMm: 27.5 },
    ],
  },
  {
    id: 'TR_3V3_DAC_B2',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V DAC (JMP8_B → DAC VIN)',
    descriptionPt: 'Chegada limpa de +3.3V (0.80mm) direto ao pino VIN do DAC GY-PCM5102A.',
    points: [
      { xMm: 65.86, yMm: 22.42 },
      { xMm: 65.86, yMm: 8.3 },
      { xMm: 128.0, yMm: 8.3 },
    ],
  },
  {
    id: 'TR_3V3_MIDI_B',
    netId: 'VCC_3V3',
    group: 'POWER_3V3',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: '+3.3V MIDI (Barra Superior → R5 470Ω + 6N138 Pin 8)',
    descriptionPt: 'Derivação direta +3.3V (0.80mm) alimentando o pull-up R5 (470Ω) e o Pino 8 do optoacoplador 6N138.',
    points: [
      { xMm: 65.86, yMm: 8.3 },
      { xMm: 44.5, yMm: 8.3 },
      { xMm: 44.5, yMm: 45.5 },
      { xMm: 38.46, yMm: 45.5 },
      { xMm: 38.46, yMm: 33.62 },
      { xMm: 35.92, yMm: 33.62 },
    ],
  },

  // =========================================================================
  // 7. COMPLETE SINGLE-SIDED GND BACKBONE (Thick 0.85 mm B.Cu — 100% Connected!)
  // =========================================================================
  {
    id: 'TR_GND_JBTNL_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'GND Barra Fêmea Esquerda (J_BTN_L Pin 5)',
    descriptionPt: 'Aterramento esquerdo da placa filha dos botões direto na malha GND.',
    points: [
      { xMm: 54.0, yMm: 129.08 },
      { xMm: 58.0, yMm: 129.08 },
    ],
  },
  {
    id: 'TR_GND_JBTNR_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'GND Barra Fêmea Direita (J_BTN_R Pin 5)',
    descriptionPt: 'Aterramento direito da placa filha dos botões fechando o retorno bilateral na malha GND.',
    points: [
      { xMm: 122.0, yMm: 129.08 },
      { xMm: 122.0, yMm: 138.5 },
    ],
  },
  {
    id: 'TR_GND_SPINE_OUTER_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Malha Principal GND (MCP ← Botões → Tela → DAC Direto)',
    descriptionPt: 'Espinha dorsal GND (0.85mm) contornando a placa em B.Cu para aterrar botões, tela, MCP e DAC direto sem jumper.',
    points: [
      { xMm: 91.26, yMm: 73.0 },
      { xMm: 54.0, yMm: 73.0 },
      { xMm: 54.0, yMm: 138.5 },
      { xMm: 148.0, yMm: 138.5 },
      { xMm: 148.0, yMm: 88.96 },
      { xMm: 148.0, yMm: 10.84 },
      { xMm: 128.0, yMm: 10.84 },
    ],
  },
  {
    id: 'TR_GND_MIDI_RAIL_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Malha GND Esquerda (Botões → R6 + 6N138 Pin 5 + J_MIDI Sleeve)',
    descriptionPt: 'Trilha dedicada de terra (0.85mm) pela borda esquerda aterrando R6, 6N138 Pino 5 e Sleeve do jack P2 MIDI.',
    points: [
      { xMm: 54.0, yMm: 138.5 },
      { xMm: 22.0, yMm: 138.5 },
      { xMm: 22.0, yMm: 11.5 },
      { xMm: 29.0, yMm: 11.5 },
    ],
  },
  {
    id: 'TR_GND_U4_STUB_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND 6N138 Pin 5',
    descriptionPt: 'Ligação curta de aterramento do Pino 5 do optoacoplador 6N138 à malha GND esquerda.',
    points: [
      { xMm: 22.0, yMm: 33.62 },
      { xMm: 28.3, yMm: 33.62 },
    ],
  },
  {
    id: 'TR_GND_R6_STUB_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND R6 (4.7kΩ Base 6N138)',
    descriptionPt: 'Aterramento direto do resistor R6 (4.7kΩ) na malha GND esquerda.',
    points: [
      { xMm: 22.0, yMm: 39.5 },
      { xMm: 25.76, yMm: 39.5 },
    ],
  },
  {
    id: 'TR_GND_J2_B1',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND TFT (J2 Pin 2 → JMP9_A)',
    descriptionPt: 'Aterramento do Pino 2 (GND) da tela TFT seguindo até o jumper JMP9.',
    points: [
      { xMm: 130.5, yMm: 88.96 },
      { xMm: 138.5, yMm: 88.96 },
    ],
  },
  {
    id: 'TR_GND_J2_B2',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND TFT (JMP9_B → Malha GND)',
    descriptionPt: 'Chegada do GND da tela após pular o barramento +3.3V pelo jumper JMP9.',
    points: [
      { xMm: 146.12, yMm: 88.96 },
      { xMm: 148.0, yMm: 88.96 },
    ],
  },
  {
    id: 'TR_GND_MCP_CORE_B',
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
  {
    id: 'TR_GND_MCP_JMP10_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.65,
    labelPt: 'GND MCP23017 (A2 → JMP10_A)',
    descriptionPt: 'Saída de GND dos pinos A0..A2 do MCP23017 até o jumper JMP10 sob a tela.',
    points: [
      { xMm: 101.42, yMm: 76.38 },
      { xMm: 101.42, yMm: 73.0 },
      { xMm: 96.34, yMm: 73.0 },
    ],
  },
  {
    id: 'TR_GND_DAC_BAR_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.7,
    labelPt: 'GND DAC: Pinos 1(FLT), 2(DEMP), 4(FMT) ↔ G (AGND/GND/SCK)',
    descriptionPt: 'Barra GND na própria placa ligando os Pinos 1(FLT), 2(DEMP) e 4(FMT) ao G (AGND) e GND/SCK do DAC GY-PCM5102A em B.Cu.',
    points: [
      { xMm: 128.0, yMm: 10.84 },
      { xMm: 99.8, yMm: 10.84 },
      { xMm: 99.8, yMm: 25.5 },
      { xMm: 128.0, yMm: 25.5 },
      { xMm: 128.0, yMm: 21.0 },
    ],
  },
  {
    id: 'TR_GND_DAC_STUB_AGND2',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC G (Pin 8 AGND) → Barra GND',
    descriptionPt: 'Ligação curta do pino G (entre L e R) à barra GND do DAC.',
    points: [
      { xMm: 105.14, yMm: 23.54 },
      { xMm: 105.14, yMm: 25.5 },
    ],
  },
  {
    id: 'TR_GND_DAC_STUB_AGND',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC G (Pin 6 AGND) → Barra GND',
    descriptionPt: 'Pino G principal do DAC (ao lado do Pino 5 A3V3) unido à barra GND da placa.',
    points: [
      { xMm: 110.22, yMm: 23.54 },
      { xMm: 110.22, yMm: 25.5 },
    ],
  },
  {
    id: 'TR_GND_DAC_STUB_FMT',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Pino 4 (FMT) → G (GND)',
    descriptionPt: 'Liga o Pino 4 (FMT) direto no G (GND) na própria placa para fixar o formato padrão I2S.',
    points: [
      { xMm: 115.3, yMm: 23.54 },
      { xMm: 115.3, yMm: 25.5 },
    ],
  },
  {
    id: 'TR_GND_DAC_STUB_DEMP',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Pino 2 (DEMP) → G (GND)',
    descriptionPt: 'Liga o Pino 2 (DEMP) direto no G (GND) na própria placa para desabilitar de-emphasis.',
    points: [
      { xMm: 120.38, yMm: 23.54 },
      { xMm: 120.38, yMm: 25.5 },
    ],
  },
  {
    id: 'TR_GND_DAC_STUB_FLT',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'DAC Pino 1 (FLT) → G (GND) / JMP11_B',
    descriptionPt: 'Liga o Pino 1 (FLT) direto no G (GND) na própria placa e ao jumper JMP11 vindo da Teensy.',
    points: [
      { xMm: 122.92, yMm: 23.54 },
      { xMm: 122.92, yMm: 25.5 },
    ],
  },
  {
    id: 'TR_GND_TEENSY_B',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND Teensy (GND_T2 → JMP11_A)',
    descriptionPt: 'Saída de terra principal da Teensy (0.80mm) levando ao jumper JMP11 para o DAC e toda a malha GND.',
    points: [
      { xMm: 96.34, yMm: 31.26 },
      { xMm: 96.34, yMm: 34.5 },
      { xMm: 125.46, yMm: 34.5 },
      { xMm: 125.46, yMm: 33.12 },
    ],
  },
];

// --- Complete Bill of Materials (BOM — Single-Sided Toner Transfer) ---
export const CUSTOM_PCB_BOM: ReadonlyArray<CustomPcbBomItem> = [
  { item: 1, refDes: 'PCB_MAIN', qty: 1, value: 'Placa Mãe Fenolite/FR4 Face Simples 180×150mm', footprint: '1-Layer B.Cu (1.6mm, 1oz)', purposePt: 'Corrosão artesanal via transferência térmica + percloreto de ferro (0 vias)' },
  { item: 2, refDes: 'PCB_BTN', qty: 1, value: 'Placa Filha dos Botões Face Simples 76×38mm', footprint: '1-Layer B.Cu (0 jumpers!)', purposePt: 'Placa separada dos 8 botões elevada +8.5mm para alinhar com a altura da tela TFT' },
  { item: 3, refDes: 'J_BTN / P_BTN', qty: 4, value: '2× Barra Fêmea 1×5 (8.5mm) + 2× Barra Macho 1×5', footprint: 'Pitch 2.54mm (Esq. + Dir.)', purposePt: 'Apoio bilateral rígido (esquerdo e direito) que suspende a placa filha na altura da tela' },
  { item: 4, refDes: 'U1', qty: 1, value: 'Teensy 4.1 + 2× Barra Fêmea 1×24 (8.5mm)', footprint: '2×24 Female Header 2.54mm', purposePt: 'Processador DSP 600 MHz encaixado sobre barras fêmea acima da tela' },
  { item: 5, refDes: 'U5', qty: 1, value: 'Tela 2.8" SPI TFT ILI9341 + Barras Fêmea 1×14 e 1×4', footprint: 'J2(Dir. 1:VCC Base) + J4(Esq.)', purposePt: 'Display centralizado (90×75mm) elevado sobre o MCP23017-E/SP' },
  { item: 6, refDes: 'U2', qty: 1, value: 'MCP23017-E/SP + Soquete DIP-28 Estreito', footprint: 'DIP-28 Narrow 7.62mm', purposePt: 'Expansor I2C (0x20) montado rente à placa EMBAIXO da tela TFT' },
  { item: 7, refDes: 'U3', qty: 1, value: 'Módulo DAC GY-PCM5102A + Barras Fêmea 1×6 e 1×9', footprint: 'Roxo 31×21mm (+8.5mm)', purposePt: 'Saída de áudio estéreo I2S 32-bit na face traseira (P2 para cima)' },
  { item: 8, refDes: 'SW1..SW8', qty: 8, value: 'Chave Tátil 12×12×7.3mm + Capas (2×Az, 2×Vd, 2×Vm, 2×Am)', footprint: 'THT 12×12mm na Placa Filha', purposePt: '8 botões na placa filha elevada, ligados direto via P_BTN_L/R sem jumpers' },
  { item: 9, refDes: 'JMP1..JMP12', qty: 12, value: 'Fio Rígido 22–24 AWG (Pontes de 5.08 / 7.62 / 17.78mm)', footprint: 'Top-Side Wire Jumpers', purposePt: '12 pontes retas na placa mãe substituindo a segunda face (0 na placa dos botões)' },
  { item: 10, refDes: 'U4, J_MIDI', qty: 2, value: '6N138 (DIP-8) + Jack P2 Estéreo 3.5mm TRS (Tipo-A)', footprint: 'DIP-8 + PJ-320A (Face Traseira)', purposePt: 'Entrada MIDI P2 alinhada na mesma face traseira do Áudio P2' },
  { item: 11, refDes: 'R4..R10, D1, C5', qty: 8, value: '3×4.7kΩ, 220Ω, 470Ω, 47Ω, 1N4148, Cerâmico 100nF', footprint: 'Axial 7.62mm + Radial 5.08mm', purposePt: 'Pull-ups I2C (R9/R10), proteção MIDI (R4/R5/R6/D1), LED TFT (R7) e C5' },
];

// =========================================================================
// SEPARATE RAISED BUTTON DAUGHTERBOARD (76.0 x 38.0 mm — 1-Face B.Cu, 0 Jumpers!)
// =========================================================================
export function buildButtonSubboardPads(): CustomPcbPad[] {
  const pads: CustomPcbPad[] = [];

  // 1. P_BTN_L: Left 1x5 Male Pin Header (x = 6.0 mm, mates 1:1 with Mainboard J_BTN_L!)
  const leftMalePins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '1', name: 'GPB0(SW1 PÁG-)', net: 'BTN_GPB0', grp: 'BUTTONS' },
    { num: '2', name: 'GPB1(SW5 R1)', net: 'BTN_GPB1', grp: 'BUTTONS' },
    { num: '3', name: 'GPB2(SW2 R2)', net: 'BTN_GPB2', grp: 'BUTTONS' },
    { num: '4', name: 'GPB3(SW6 PÁG+)', net: 'BTN_GPB3', grp: 'BUTTONS' },
    { num: '5', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
  ];

  leftMalePins.forEach((p, idx) => {
    pads.push({
      id: `P_BTN_L_${p.num}`,
      refDes: 'P_BTN_L',
      pinNumber: p.num,
      pinName: p.name,
      xMm: 6.0,
      yMm: Number((13.92 + idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: idx === 0 ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 2. P_BTN_R: Right 1x5 Male Pin Header (x = 70.0 mm, mates 1:1 with Mainboard J_BTN_R!)
  const rightMalePins: Array<{ num: string; name: string; net: string; grp: PcbNetGroup }> = [
    { num: '1', name: 'GPB7(SW8 R6)', net: 'BTN_GPB7', grp: 'BUTTONS' },
    { num: '2', name: 'GPB6(SW4 R5)', net: 'BTN_GPB6', grp: 'BUTTONS' },
    { num: '3', name: 'GPB5(SW7 R4)', net: 'BTN_GPB5', grp: 'BUTTONS' },
    { num: '4', name: 'GPB4(SW3 R3)', net: 'BTN_GPB4', grp: 'BUTTONS' },
    { num: '5', name: 'GND', net: 'GND', grp: 'GND_PLANE' },
  ];

  rightMalePins.forEach((p, idx) => {
    pads.push({
      id: `P_BTN_R_${p.num}`,
      refDes: 'P_BTN_R',
      pinNumber: p.num,
      pinName: p.name,
      xMm: 70.0,
      yMm: Number((13.92 + idx * 2.54).toFixed(2)),
      drillMm: 0.9,
      padDiameterMm: 1.9,
      shape: idx === 0 ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 3. SW1..SW8: 8x 12x12mm Colored Tactile Switches (Mirrored left/right halves for 0-jumper planar routing!)
  TACTILE_BUTTON_SPECS.forEach((sw) => {
    const sigX = Number((sw.sigOnRight ? sw.subCx + 3.25 : sw.subCx - 3.25).toFixed(2));
    const gndX = Number((sw.sigOnRight ? sw.subCx - 3.25 : sw.subCx + 3.25).toFixed(2));
    pads.push({
      id: `SUB_${sw.refDes}_SIG1`,
      refDes: sw.refDes,
      pinNumber: '1',
      pinName: sw.labelPt,
      xMm: sigX,
      yMm: Number((sw.subCy - 2.5).toFixed(2)),
      drillMm: 1.1,
      padDiameterMm: 2.3,
      shape: 'rect',
      netId: sw.netId,
      group: 'BUTTONS',
    });
    pads.push({
      id: `SUB_${sw.refDes}_SIG2`,
      refDes: sw.refDes,
      pinNumber: '2',
      pinName: sw.labelPt,
      xMm: sigX,
      yMm: Number((sw.subCy + 2.5).toFixed(2)),
      drillMm: 1.1,
      padDiameterMm: 2.3,
      shape: 'circle',
      netId: sw.netId,
      group: 'BUTTONS',
    });
    pads.push({
      id: `SUB_${sw.refDes}_GND1`,
      refDes: sw.refDes,
      pinNumber: '3',
      pinName: 'GND',
      xMm: gndX,
      yMm: Number((sw.subCy - 2.5).toFixed(2)),
      drillMm: 1.1,
      padDiameterMm: 2.3,
      shape: 'circle',
      netId: 'GND',
      group: 'GND_PLANE',
    });
    pads.push({
      id: `SUB_${sw.refDes}_GND2`,
      refDes: sw.refDes,
      pinNumber: '4',
      pinName: 'GND',
      xMm: gndX,
      yMm: Number((sw.subCy + 2.5).toFixed(2)),
      drillMm: 1.1,
      padDiameterMm: 2.3,
      shape: 'circle',
      netId: 'GND',
      group: 'GND_PLANE',
    });
  });

  return pads;
}

export const BUTTON_SUBBOARD_TRACES: ReadonlyArray<CustomPcbTrace> = [
  // Left Half (SW1/SW5/SW2/SW6 -> P_BTN_L) — Exact Firmware PanelButton Order (GPB0..GPB3), 0 Jumpers!
  {
    id: 'SUB_TR_SW1_GPB0',
    netId: 'BTN_GPB0',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW1 (PÁG- · Azul Sup.) → P_BTN_L Pin 1 (GPB0)',
    descriptionPt: 'Ligação curta direta em B.Cu de SW1 (BTN_PAGE_MINUS) ao pino 1 da barra macho esquerda.',
    points: [
      { xMm: 13.75, yMm: 13.5 },
      { xMm: 10.5, yMm: 13.5 },
      { xMm: 10.5, yMm: 13.92 },
      { xMm: 6.0, yMm: 13.92 },
    ],
  },
  {
    id: 'SUB_TR_SW5_GPB1',
    netId: 'BTN_GPB1',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW5 (R1 Contextual · Azul Inf.) → P_BTN_L Pin 2 (GPB1)',
    descriptionPt: 'Ligação direta em B.Cu de SW5 (Switch Contextual R1) ao pino 2 da barra macho esquerda.',
    points: [
      { xMm: 13.75, yMm: 24.5 },
      { xMm: 13.75, yMm: 16.46 },
      { xMm: 6.0, yMm: 16.46 },
    ],
  },
  {
    id: 'SUB_TR_SW2_GPB2',
    netId: 'BTN_GPB2',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW2 (R2 Contextual · Verde Sup.) → P_BTN_L Pin 3 (GPB2)',
    descriptionPt: 'Desce pelo corredor entre colunas 1 e 2 e contorna por baixo de SW5 direto ao pino 3 de P_BTN_L.',
    points: [
      { xMm: 27.75, yMm: 13.5 },
      { xMm: 24.0, yMm: 13.5 },
      { xMm: 24.0, yMm: 33.2 },
      { xMm: 10.5, yMm: 33.2 },
      { xMm: 10.5, yMm: 19.0 },
      { xMm: 6.0, yMm: 19.0 },
    ],
  },
  {
    id: 'SUB_TR_SW6_GPB3',
    netId: 'BTN_GPB3',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW6 (PÁG+ · Verde Inf.) → P_BTN_L Pin 4 (GPB3)',
    descriptionPt: 'Contorna por baixo de SW5 em face simples B.Cu direto ao pino 4 da barra macho esquerda.',
    points: [
      { xMm: 27.75, yMm: 29.5 },
      { xMm: 27.75, yMm: 35.6 },
      { xMm: 8.4, yMm: 35.6 },
      { xMm: 8.4, yMm: 21.54 },
      { xMm: 6.0, yMm: 21.54 },
    ],
  },
  // Right Half (SW8/SW4/SW7/SW3 -> P_BTN_R) — Exact Firmware PanelButton Order (GPB7..GPB4), 0 Jumpers!
  {
    id: 'SUB_TR_SW8_GPB7',
    netId: 'BTN_GPB7',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW8 (R6 Contextual · Amarelo Inf.) → P_BTN_R Pin 1 (GPB7)',
    descriptionPt: 'Sobe pelo vão livre central (6.5mm) de SW4 e entra pelo topo no pino 1 de P_BTN_R sem cruzamentos.',
    points: [
      { xMm: 62.25, yMm: 24.5 },
      { xMm: 59.0, yMm: 24.5 },
      { xMm: 59.0, yMm: 5.5 },
      { xMm: 70.0, yMm: 5.5 },
      { xMm: 70.0, yMm: 13.92 },
    ],
  },
  {
    id: 'SUB_TR_SW4_GPB6',
    netId: 'BTN_GPB6',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW4 (R5 Contextual · Amarelo Sup.) → P_BTN_R Pin 2 (GPB6)',
    descriptionPt: 'Ligação curta direta em B.Cu de SW4 (Switch Contextual R5) ao pino 2 da barra macho direita.',
    points: [
      { xMm: 62.25, yMm: 13.5 },
      { xMm: 62.25, yMm: 16.46 },
      { xMm: 70.0, yMm: 16.46 },
    ],
  },
  {
    id: 'SUB_TR_SW7_GPB5',
    netId: 'BTN_GPB5',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW7 (R4 Contextual · Vermelho Inf.) → P_BTN_R Pin 3 (GPB5)',
    descriptionPt: 'Contorna por baixo de SW8 em face simples B.Cu direto ao pino 3 da barra macho direita.',
    points: [
      { xMm: 48.25, yMm: 29.5 },
      { xMm: 48.25, yMm: 33.2 },
      { xMm: 65.5, yMm: 33.2 },
      { xMm: 65.5, yMm: 19.0 },
      { xMm: 70.0, yMm: 19.0 },
    ],
  },
  {
    id: 'SUB_TR_SW3_GPB4',
    netId: 'BTN_GPB4',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.6,
    labelPt: 'SW3 (R3 Contextual · Vermelho Sup.) → P_BTN_R Pin 4 (GPB4)',
    descriptionPt: 'Desce pelo vão central livre (6.5mm) de SW7 e contorna por baixo de SW8 direto ao pino 4 de P_BTN_R sem cruzamentos.',
    points: [
      { xMm: 48.25, yMm: 13.5 },
      { xMm: 45.0, yMm: 13.5 },
      { xMm: 45.0, yMm: 35.6 },
      { xMm: 67.6, yMm: 35.6 },
      { xMm: 67.6, yMm: 21.54 },
      { xMm: 70.0, yMm: 21.54 },
    ],
  },
  // Bilateral Top-Perimeter GND Bus (unites P_BTN_L.5, all 8 switches, and P_BTN_R.5 with 0 jumpers!)
  {
    id: 'SUB_TR_GND_BUS',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'Barramento GND Perimetral Superior (P_BTN_L.5 ↔ P_BTN_R.5)',
    descriptionPt: 'Trilha larga GND (0.85mm) contornando o topo da placa filha e unindo ambos os pinos terra laterais.',
    points: [
      { xMm: 6.0, yMm: 24.08 },
      { xMm: 2.5, yMm: 24.08 },
      { xMm: 2.5, yMm: 2.4 },
      { xMm: 73.5, yMm: 2.4 },
      { xMm: 73.5, yMm: 24.08 },
      { xMm: 70.0, yMm: 24.08 },
    ],
  },
  {
    id: 'SUB_TR_GND_COL1',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND Coluna 1 (SW1 + SW5)',
    descriptionPt: 'Aterramento vertical da coluna Azul (SW1/SW5) descendo da barra GND superior.',
    points: [
      { xMm: 20.25, yMm: 2.4 },
      { xMm: 20.25, yMm: 29.5 },
    ],
  },
  {
    id: 'SUB_TR_GND_COL2',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND Coluna 2 (SW2 + SW6)',
    descriptionPt: 'Aterramento vertical da coluna Verde (SW2/SW6) descendo da barra GND superior.',
    points: [
      { xMm: 34.25, yMm: 2.4 },
      { xMm: 34.25, yMm: 29.5 },
    ],
  },
  {
    id: 'SUB_TR_GND_COL3',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND Coluna 3 (SW3 + SW7)',
    descriptionPt: 'Aterramento vertical da coluna Vermelha (SW3/SW7) descendo da barra GND superior.',
    points: [
      { xMm: 41.75, yMm: 2.4 },
      { xMm: 41.75, yMm: 29.5 },
    ],
  },
  {
    id: 'SUB_TR_GND_COL4',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.8,
    labelPt: 'GND Coluna 4 (SW4 + SW8)',
    descriptionPt: 'Aterramento vertical da coluna Amarela (SW4/SW8) descendo da barra GND superior.',
    points: [
      { xMm: 55.75, yMm: 2.4 },
      { xMm: 55.75, yMm: 29.5 },
    ],
  },
];

// --- Mathematical DRC Engine (Single-Sided Crossings + Foreign Pad Clearance Check!) ---
interface Point2D {
  xMm: number;
  yMm: number;
}

function segmentsProperlyIntersect(a1: Point2D, a2: Point2D, b1: Point2D, b2: Point2D): Point2D | null {
  const eps = 1e-4;
  if (
    (Math.hypot(a1.xMm - b1.xMm, a1.yMm - b1.yMm) < eps) ||
    (Math.hypot(a1.xMm - b2.xMm, a1.yMm - b2.yMm) < eps) ||
    (Math.hypot(a2.xMm - b1.xMm, a2.yMm - b1.yMm) < eps) ||
    (Math.hypot(a2.xMm - b2.xMm, a2.yMm - b2.yMm) < eps)
  ) {
    return null;
  }

  const d1x = a2.xMm - a1.xMm;
  const d1y = a2.yMm - a1.yMm;
  const d2x = b2.xMm - b1.xMm;
  const d2y = b2.yMm - b1.yMm;
  const denom = d1x * d2y - d1y * d2x;

  if (Math.abs(denom) < 1e-6) {
    return null;
  }

  const t = ((b1.xMm - a1.xMm) * d2y - (b1.yMm - a1.yMm) * d2x) / denom;
  const u = ((b1.xMm - a1.xMm) * d1y - (b1.yMm - a1.yMm) * d1x) / denom;

  if (t > eps && t < 1 - eps && u > eps && u < 1 - eps) {
    return {
      xMm: Number((a1.xMm + t * d1x).toFixed(2)),
      yMm: Number((a1.yMm + t * d1y).toFixed(2)),
    };
  }
  return null;
}

function pointToSegmentDistance(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.xMm - a.xMm;
  const dy = b.yMm - a.yMm;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) {
    return Math.hypot(p.xMm - a.xMm, p.yMm - a.yMm);
  }
  const t = Math.max(0, Math.min(1, ((p.xMm - a.xMm) * dx + (p.yMm - a.yMm) * dy) / lenSq));
  const projX = a.xMm + t * dx;
  const projY = a.yMm + t * dy;
  return Math.hypot(p.xMm - projX, p.yMm - projY);
}

export function runSingleSidedDrc(
  spec: { widthMm: number; heightMm: number },
  pads: readonly CustomPcbPad[],
  traces: readonly CustomPcbTrace[],
  jumpersCount: number,
  viasCount: number
): CustomPcbDrcReport {
  const sameLayerCrossings: Array<{ layer: PcbLayer; traceA: string; traceB: string; xMm: number; yMm: number }> = [];
  const foreignPadCollisions: Array<{ traceId: string; padId: string; distanceMm: number; minRequiredMm: number }> = [];
  const outOfBoundsItems: string[] = [];
  const duplicatePadCoords: string[] = [];

  // 1. Check duplicate pad coordinates & board bounds
  const coordMap = new Map<string, string>();
  for (const p of pads) {
    if (p.xMm < 2 || p.xMm > spec.widthMm - 2 || p.yMm < 2 || p.yMm > spec.heightMm - 2) {
      outOfBoundsItems.push(`Pad ${p.id} (${p.xMm}, ${p.yMm})`);
    }
    const key = `${p.xMm.toFixed(2)},${p.yMm.toFixed(2)}`;
    if (coordMap.has(key)) {
      duplicatePadCoords.push(`${p.id} overlaps ${coordMap.get(key)} at (${key})`);
    } else {
      coordMap.set(key, p.id);
    }
  }

  // 2. Check traces within bounds, zero same-layer crossings, and foreign-pad clearance
  for (let i = 0; i < traces.length; i++) {
    const trA = traces[i];
    for (const pt of trA.points) {
      if (pt.xMm < 1.5 || pt.xMm > spec.widthMm - 1.5 || pt.yMm < 1.5 || pt.yMm > spec.heightMm - 1.5) {
        outOfBoundsItems.push(`Trace ${trA.id} point (${pt.xMm}, ${pt.yMm})`);
      }
    }

    // Foreign pad collision check (toner transfer requires >= 0.30 mm edge-to-edge clearance to foreign pads)
    for (let s = 0; s < trA.points.length - 1; s++) {
      const a1 = trA.points[s];
      const a2 = trA.points[s + 1];
      for (const pad of pads) {
        if (pad.netId === trA.netId) continue;
        const dist = pointToSegmentDistance(pad, a1, a2);
        const minReq = pad.padDiameterMm / 2 + trA.widthMm / 2 + 0.3;
        if (dist < minReq) {
          foreignPadCollisions.push({
            traceId: trA.id,
            padId: pad.id,
            distanceMm: Number(dist.toFixed(2)),
            minRequiredMm: Number(minReq.toFixed(2)),
          });
        }
      }
    }

    for (let j = i + 1; j < traces.length; j++) {
      const trB = traces[j];
      if (trA.layer !== trB.layer || trA.netId === trB.netId) continue;

      for (let sa = 0; sa < trA.points.length - 1; sa++) {
        for (let sb = 0; sb < trB.points.length - 1; sb++) {
          const hit = segmentsProperlyIntersect(
            trA.points[sa],
            trA.points[sa + 1],
            trB.points[sb],
            trB.points[sb + 1]
          );
          if (hit) {
            sameLayerCrossings.push({
              layer: trA.layer,
              traceA: trA.id,
              traceB: trB.id,
              xMm: hit.xMm,
              yMm: hit.yMm,
            });
          }
        }
      }
    }
  }

  const topTracesCount = traces.filter((t) => t.layer === 'F.Cu').length;
  const bottomTracesCount = traces.filter((t) => t.layer === 'B.Cu').length;
  const uniqueNets = new Set(traces.map((t) => t.netId));

  return {
    passed:
      sameLayerCrossings.length === 0 &&
      foreignPadCollisions.length === 0 &&
      outOfBoundsItems.length === 0 &&
      duplicatePadCoords.length === 0 &&
      topTracesCount === 0 &&
      viasCount === 0,
    sameLayerCrossings,
    foreignPadCollisions,
    outOfBoundsItems,
    duplicatePadCoords,
    totalPads: pads.length,
    totalVias: viasCount,
    totalJumpers: jumpersCount,
    totalTraces: traces.length,
    topTracesCount,
    bottomTracesCount,
    uniqueNetsCount: uniqueNets.size,
  };
}

export function validateCustomPcbDrc(): CustomPcbDrcReport {
  return runSingleSidedDrc(
    CUSTOM_PCB_SPEC,
    buildCustomPcbPads(),
    CUSTOM_PCB_TRACES,
    CUSTOM_PCB_JUMPERS.length,
    CUSTOM_PCB_VIAS.length
  );
}

export function validateButtonSubboardDrc(): CustomPcbDrcReport {
  return runSingleSidedDrc(
    BUTTON_SUBBOARD_SPEC,
    buildButtonSubboardPads(),
    BUTTON_SUBBOARD_TRACES,
    0,
    0
  );
}

// --- KiCad 7/8 Single-Sided (.kicad_pcb) Exporter (Mainboard 180x150 mm) ---
export function generateKicadPcbFile(): string {
  const pads = buildCustomPcbPads();
  const netNames = Array.from(new Set(['', ...pads.map((p) => p.netId), ...CUSTOM_PCB_TRACES.map((t) => t.netId)]));
  const netIndex = new Map<string, number>();
  netNames.forEach((n, idx) => netIndex.set(n, idx));

  const lines: string[] = [];
  lines.push('(kicad_pcb (version 20221018) (generator jp8_teensy41_toner_transfer_rev8_2)');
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

  // Board outline (180.0 x 150.0 mm)
  lines.push('  (gr_rect (start 0 0) (end 180 150) (layer "Edge.Cuts") (width 0.15))');

  // Mounting holes
  CUSTOM_PCB_SPEC.mountingHoles.forEach((mh) => {
    lines.push(
      `  (footprint "MountingHole:MountingHole_3.2mm_M3" (layer "B.Cu") (at ${mh.xMm} ${mh.yMm}) (pad "" thru_hole circle (at 0 0) (size ${mh.padMm} ${mh.padMm}) (drill ${mh.drillMm}) (layers "*.Cu" "*.Mask")))`
    );
  });

  // Group pads by refDes into footprints
  const byRef = new Map<string, CustomPcbPad[]>();
  pads.forEach((p) => {
    const arr = byRef.get(p.refDes) ?? [];
    arr.push(p);
    byRef.set(p.refDes, arr);
  });

  byRef.forEach((refPads, refDes) => {
    const origin = refPads[0];
    lines.push(`  (footprint "JP8_SingleSided:${refDes}" (layer "B.Cu") (at ${origin.xMm} ${origin.yMm})`);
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

  // Top-side wire jumpers rendered on F.SilkS & F.Fab for clear assembly reference
  CUSTOM_PCB_JUMPERS.forEach((jmp) => {
    lines.push(
      `  (gr_line (start ${jmp.x1Mm} ${jmp.y1Mm}) (end ${jmp.x2Mm} ${jmp.y2Mm}) (layer "F.SilkS") (width 0.4))`
    );
  });

  // Single-sided B.Cu copper traces
  CUSTOM_PCB_TRACES.forEach((tr) => {
    const nIdx = netIndex.get(tr.netId) ?? 0;
    for (let i = 0; i < tr.points.length - 1; i++) {
      const p1 = tr.points[i];
      const p2 = tr.points[i + 1];
      lines.push(
        `  (segment (start ${p1.xMm} ${p1.yMm}) (end ${p2.xMm} ${p2.yMm}) (width ${tr.widthMm}) (layer "B.Cu") (net ${nIdx}))`
      );
    }
  });

  lines.push(')');
  return lines.join('\n');
}

// --- KiCad 7/8 Single-Sided (.kicad_pcb) Exporter (Raised Button Daughterboard 76x38 mm) ---
export function generateButtonSubboardKicadPcbFile(): string {
  const pads = buildButtonSubboardPads();
  const netNames = Array.from(
    new Set(['', ...pads.map((p) => p.netId), ...BUTTON_SUBBOARD_TRACES.map((t) => t.netId)])
  );
  const netIndex = new Map<string, number>();
  netNames.forEach((n, idx) => netIndex.set(n, idx));

  const lines: string[] = [];
  lines.push('(kicad_pcb (version 20221018) (generator jp8_button_daughterboard_rev8_2)');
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

  // Daughterboard outline (76.0 x 38.0 mm)
  lines.push(
    `  (gr_rect (start 0 0) (end ${BUTTON_SUBBOARD_SPEC.widthMm} ${BUTTON_SUBBOARD_SPEC.heightMm}) (layer "Edge.Cuts") (width 0.15))`
  );

  const byRef = new Map<string, CustomPcbPad[]>();
  pads.forEach((p) => {
    const arr = byRef.get(p.refDes) ?? [];
    arr.push(p);
    byRef.set(p.refDes, arr);
  });

  byRef.forEach((refPads, refDes) => {
    const origin = refPads[0];
    lines.push(`  (footprint "JP8_ButtonSubboard:${refDes}" (layer "B.Cu") (at ${origin.xMm} ${origin.yMm})`);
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

  BUTTON_SUBBOARD_TRACES.forEach((tr) => {
    const nIdx = netIndex.get(tr.netId) ?? 0;
    for (let i = 0; i < tr.points.length - 1; i++) {
      const p1 = tr.points[i];
      const p2 = tr.points[i + 1];
      lines.push(
        `  (segment (start ${p1.xMm} ${p1.yMm}) (end ${p2.xMm} ${p2.yMm}) (width ${tr.widthMm}) (layer "B.Cu") (net ${nIdx}))`
      );
    }
  });

  lines.push(')');
  return lines.join('\n');
}

export function renderTonerBoardElementsSvg(
  spec: { widthMm: number; heightMm: number; mountingHoles: ReadonlyArray<{ xMm: number; yMm: number; drillMm: number; padMm: number }> },
  pads: readonly CustomPcbPad[],
  traces: readonly CustomPcbTrace[],
  signatureText: string,
  sigX: number,
  sigY: number,
  sigFontSize = 2.2
): string {
  const traceSvg = traces
    .map(
      (t) =>
        `    <polyline points="${t.points.map((p) => `${p.xMm},${p.yMm}`).join(' ')}" fill="none" stroke="#000000" stroke-width="${t.widthMm}" stroke-linecap="round" stroke-linejoin="round" />`
    )
    .join('\n');

  const padsSvg = pads
    .map((p) => {
      const outer =
        p.shape === 'rect'
          ? `<rect x="${(p.xMm - p.padDiameterMm / 2).toFixed(2)}" y="${(p.yMm - p.padDiameterMm / 2).toFixed(2)}" width="${p.padDiameterMm}" height="${p.padDiameterMm}" rx="0.2" fill="#000000" />`
          : `<circle cx="${p.xMm}" cy="${p.yMm}" r="${(p.padDiameterMm / 2).toFixed(2)}" fill="#000000" />`;
      return `    ${outer}\n    <circle cx="${p.xMm}" cy="${p.yMm}" r="0.325" fill="#FFFFFF" />`;
    })
    .join('\n');

  const holesSvg = spec.mountingHoles
    .map(
      (mh) =>
        `    <circle cx="${mh.xMm}" cy="${mh.yMm}" r="${(mh.padMm / 2).toFixed(2)}" fill="#000000" />\n    <circle cx="${mh.xMm}" cy="${mh.yMm}" r="${(mh.drillMm / 2).toFixed(2)}" fill="#FFFFFF" />`
    )
    .join('\n');

  const sigSvg = signatureText.trim()
    ? `  <text x="${sigX}" y="${sigY}" text-anchor="middle" font-family="monospace" font-size="${sigFontSize}" font-weight="bold" fill="#000000">${signatureText}</text>`
    : '';

  return `  <rect x="0" y="0" width="${spec.widthMm}" height="${spec.heightMm}" fill="#FFFFFF" stroke="#000000" stroke-width="0.35" />
  <g id="B_Cu_Copper_Traces">
${traceSvg}
  </g>
  <g id="DIY_Drill_Pads">
${padsSvg}
  </g>
${holesSvg ? `  <g id="Mounting_Holes">\n${holesSvg}\n  </g>\n` : ''}${sigSvg}`;
}

// --- 1:1 Print-Ready Black & White Toner-Transfer Photolith SVG Exporter (Mainboard 180x150 mm) ---
export function generateTonerTransferSvg1to1(): string {
  const pads = buildCustomPcbPads();
  const margin = 12;
  const totalW = CUSTOM_PCB_SPEC.widthMm + margin * 2;
  const totalH = CUSTOM_PCB_SPEC.heightMm + margin * 2 + 12;

  const boardBody = renderTonerBoardElementsSvg(
    CUSTOM_PCB_SPEC,
    pads,
    CUSTOM_PCB_TRACES,
    'JP-8 REV 8.2 · MÃE 1 FACE',
    148,
    146,
    2.2
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="${-margin} ${-margin} ${totalW} ${totalH}">
  <!-- JP-8 Teensy 4.1 Single-Sided Toner-Transfer Photolith (Rev 8.2 — Mainboard) -->
  <!-- IMPRIMIR EM ESCALA REAL 100% (SEM AJUSTAR À PÁGINA) EM PAPEL COUCHÊ / FOTOGRÁFICO A LASER -->
  <rect x="${-margin}" y="${-margin}" width="${totalW}" height="${totalH}" fill="#FFFFFF" />

  <g font-family="monospace" fill="#000000">
    <text x="0" y="-6.5" font-size="3.0" font-weight="bold">FOTOLITO 1:1 TRANSFERÊNCIA TÉRMICA (PLACA MÃE · B.Cu · 180×150mm)</text>
    <text x="0" y="-2.5" font-size="2.2">IMPRIMIR EM 100% · SE VOCÊ LÊ ESTE TEXTO NORMAL NO PAPEL, ESTÁ CERTO PARA PASSAR NO COBRE!</text>
  </g>

${boardBody}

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

// --- 1:1 Print-Ready Black & White Toner-Transfer Photolith SVG Exporter (Button Daughterboard 76x38 mm) ---
export function generateButtonSubboardTonerSvg1to1(): string {
  const pads = buildButtonSubboardPads();
  const margin = 10;
  const totalW = BUTTON_SUBBOARD_SPEC.widthMm + margin * 2;
  const totalH = BUTTON_SUBBOARD_SPEC.heightMm + margin * 2 + 12;

  const boardBody = renderTonerBoardElementsSvg(
    BUTTON_SUBBOARD_SPEC,
    pads,
    BUTTON_SUBBOARD_TRACES,
    'JP-8 BOTÕES · 0 JMP',
    36.4,
    37.2,
    1.4
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="${-margin} ${-margin} ${totalW} ${totalH}">
  <!-- JP-8 Raised Button Daughterboard Single-Sided Toner-Transfer Photolith (Rev 8.2 — 76x38 mm) -->
  <!-- IMPRIMIR EM ESCALA REAL 100% (SEM AJUSTAR À PÁGINA) EM PAPEL COUCHÊ / FOTOGRÁFICO A LASER -->
  <rect x="${-margin}" y="${-margin}" width="${totalW}" height="${totalH}" fill="#FFFFFF" />

  <g font-family="monospace" fill="#000000">
    <text x="0" y="-5.8" font-size="2.2" font-weight="bold">FOTOLITO 1:1 PLACA FILHA BOTÕES (76×38mm · 1 FACE · 0 JUMPERS)</text>
    <text x="0" y="-2.2" font-size="1.65">IMPRIMIR EM 100% · PINOS MACHO P_BTN_L E P_BTN_R SOLDADOS PELO LADO DO COBRE!</text>
  </g>

${boardBody}

  <g transform="translate(0, 42)" font-family="monospace" font-size="2.0" fill="#000000">
    <line x1="0" y1="2.5" x2="50" y2="2.5" stroke="#000000" stroke-width="0.45" />
    <line x1="0" y1="0.5" x2="0" y2="4.5" stroke="#000000" stroke-width="0.45" />
    <line x1="25" y1="1.1" x2="25" y2="3.9" stroke="#000000" stroke-width="0.35" />
    <line x1="50" y1="0.5" x2="50" y2="4.5" stroke="#000000" stroke-width="0.45" />
    <text x="0" y="7.4">0 mm</text>
    <text x="25" y="7.4" text-anchor="middle">25.0 mm</text>
    <text x="50" y="7.4" text-anchor="middle">50.0 mm (RÉGUA)</text>
  </g>
</svg>`;
}

// --- 1:1 Print-Ready COMBINED A4 Toner-Transfer Photolith (Mainboard 180x150 + Daughterboard 76x38 on ONE A4 sheet!) ---
export function generateCombinedA4TonerSvg1to1(): string {
  const mainPads = buildCustomPcbPads();
  const subPads = buildButtonSubboardPads();
  const sheetW = 204;
  const sheetH = 228;
  const mainOffsetX = 12;
  const mainOffsetY = 14;
  const subOffsetX = 64; // Centered visually below 180mm mainboard (12 + (180-76)/2 = 64)
  const subOffsetY = 176; // 14 + 150 + 12mm cut gap

  const mainBody = renderTonerBoardElementsSvg(
    CUSTOM_PCB_SPEC,
    mainPads,
    CUSTOM_PCB_TRACES,
    'JP-8 REV 8.2 · MÃE 1 FACE',
    148,
    146,
    2.2
  );

  const subBody = renderTonerBoardElementsSvg(
    BUTTON_SUBBOARD_SPEC,
    subPads,
    BUTTON_SUBBOARD_TRACES,
    'JP-8 BOTÕES · 0 JMP',
    36.4,
    37.2,
    1.4
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}mm" height="${sheetH}mm" viewBox="0 0 ${sheetW} ${sheetH}">
  <!-- JP-8 REV 8.2 COMBINED A4 TONER-TRANSFER PHOTOLITH (MAINBOARD 180x150 + BUTTON DAUGHTERBOARD 76x38) -->
  <!-- IMPRIMIR EM FOLHA A4 ESCALA REAL 100% (SEM REDIMENSIONAR) EM PAPEL COUCHÊ / FOTOGRÁFICO A LASER -->
  <rect x="0" y="0" width="${sheetW}" height="${sheetH}" fill="#FFFFFF" />

  <g font-family="monospace" fill="#000000">
    <text x="12" y="7.2" font-size="3.0" font-weight="bold">FOTOLITO A4 1:1 — PLACA MÃE (180×150mm) + PLACA FILHA BOTÕES (76×38mm)</text>
    <text x="12" y="11.2" font-size="2.2">IMPRIMIR EM 100% EM FOLHA A4 · TEXTO LEGÍVEL NO PAPEL = ESPELHAMENTO CORRETO NO COBRE!</text>
  </g>

  <g id="Mainboard_180x150" transform="translate(${mainOffsetX}, ${mainOffsetY})">
${mainBody}
  </g>

  <text x="${subOffsetX}" y="${subOffsetY - 3.0}" font-family="monospace" font-size="2.2" font-weight="bold" fill="#000000">PLACA FILHA 8 BOTÕES (76×38mm · 0 JUMPERS · ENCAIXE DUPLO 2×(1×5) MACHO)</text>
  <g id="ButtonSubboard_76x38" transform="translate(${subOffsetX}, ${subOffsetY})">
${subBody}
  </g>

  <g transform="translate(12, 218)" font-family="monospace" font-size="2.2" fill="#000000">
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

// --- 1:1 Component-Side Assembly & 12-Jumper Map SVG Exporter ---
export function generateCustomPcbSvg1to1(mask: SolderMaskColor): string {
  if (mask === 'TONER_BW') {
    return generateTonerTransferSvg1to1();
  }
  const pads = buildCustomPcbPads();
  const bg =
    mask === 'RAW_COPPER'
      ? '#4A2511'
      : mask === 'CLASSIC_GREEN'
        ? '#0E4829'
        : '#11151C';
  const traceColor = mask === 'RAW_COPPER' ? '#F59E0B' : '#38BDF8';

  const bCu = CUSTOM_PCB_TRACES.map(
    (t) =>
      `    <polyline points="${t.points.map((p) => `${p.xMm},${p.yMm}`).join(' ')}" fill="none" stroke="${traceColor}" stroke-width="${t.widthMm}" stroke-linecap="round" stroke-linejoin="round" />`
  ).join('\n');

  const jumpersSvg = CUSTOM_PCB_JUMPERS.map(
    (j) =>
      `    <line x1="${j.x1Mm}" y1="${j.y1Mm}" x2="${j.x2Mm}" y2="${j.y2Mm}" stroke="#F97316" stroke-width="0.7" stroke-linecap="round" />\n    <text x="${((j.x1Mm + j.x2Mm) / 2).toFixed(2)}" y="${((j.y1Mm + j.y2Mm) / 2 - 1.1).toFixed(2)}" text-anchor="middle" font-family="monospace" font-size="1.5" font-weight="bold" fill="#FDE047">${j.id}</text>`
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

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="180mm" height="150mm" viewBox="0 0 180 150">
  <rect x="0" y="0" width="180" height="150" rx="2.5" fill="${bg}" stroke="#E2E8F0" stroke-width="0.5" />
  <g id="B_Cu_Traces">
${bCu}
  </g>
  <g id="Top_Wire_Jumpers">
${jumpersSvg}
  </g>
  <g id="Pads">
${padsSvg}
  </g>
  <g id="Silkscreen" fill="#F8FAFC" font-family="monospace" font-size="2.2">
    <text x="32" y="10.0" text-anchor="middle">J_MIDI P2 ▲</text>
    <text x="90" y="38.5" text-anchor="middle">U1 TEENSY 4.1 (USB ESQ · SD DIR)</text>
    <text x="115" y="13.5" text-anchor="middle">U3 GY-PCM5102A P2 ▲</text>
    <text x="90" y="53.5" text-anchor="middle">U5 TFT 2.8" CENTRO (90×75 · J2 DIR 1:VCC BASE)</text>
    <text x="90" y="80.5" text-anchor="middle">U2 MCP23017-E/SP (SOB A TELA)</text>
    <text x="90" y="124.5" text-anchor="middle">J_BTN_L (1×5 FÊMEA) ◄─ PLACA FILHA BOTÕES (+8.5mm) ─► J_BTN_R</text>
    <text x="90" y="145.5" text-anchor="middle">JP-8 TEENSY 4.1 · REV 8.2 · FACE SIMPLES (12 JUMPERS)</text>
  </g>
</svg>`;
}
