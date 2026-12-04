/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Motor de Layout Físico 1:1 Validado por DRC (Revisão v3.0 — Escala Real 32×17mm do DAC GY-PCM5102A + P2 Alinhados na Face Norte + Dupla Face 1:1 + Cartucho Danilo Kosky)
 * Dimensões Reais da Placa: 100.0 mm × 75.0 mm · Passo 2.54 mm (38 Colunas × 28 Linhas A..AB)
 *
 * Geometria Física 1:1 Verificada pelas Fotos Reais do Módulo GY-PCM5102A (32.0 mm × 17.0 mm = 12.6 × 6.7 furos):
 * 1. Com os componentes do DAC voltados para CIMA (Top View) e o conector P2 3.5mm (LINE OUT) apontando para o NORTE (Borda Superior Traseira):
 *    - O Dock Fêmea Vertical de 6 pinos (J_DAC) fica na borda direita do módulo DAC na Coluna 16, Linhas B a G (B16..G16),
 *      na ordem exata de cima para baixo: B16=VIN, C16=GND, D16=LCK, E16=DIN, F16=BCK, G16=SCK.
 *    - O corpo físico de 32.0 mm × 17.0 mm (12.6 × 6.7 furos) da placa roxa estende-se para a ESQUERDA da Coluna 16 até a Coluna 3.5 (Linhas 1.5 a 8.2).
 *    - O bocal cilíndrico preto P2 3.5mm (LINE OUT) do DAC fica posicionado no canto superior-esquerdo (Coluna 5.5, Linha 1.5) apontando para o NORTE!
 * 2. Alinhamento na Mesma Face Norte (Painel Traseiro) do Conector P2 TRS MIDI IN (J_MIDI_EDGE em B31..B33):
 *    - O conector P2 3.5mm TRS MIDI IN fica na mesma Face Norte (Linha B, Colunas 31..33), apontando para o NORTE ao lado do P2 do DAC.
 * 3. Duas Faces Impressas 1:1 (Face Cobre + Face Componentes/Serigrafia) com Cartucho "Danilo Kosky" nas Duas Faces.
 */

export type SignalDomain =
  | 'GND_AUDIO'
  | 'GND_TFT'
  | 'GND_DIG'
  | 'VCC_AUDIO_3V3'
  | 'VCC_TFT_3V3'
  | 'I2S_AUDIO'
  | 'SPI_TFT'
  | 'MIDI_OPT'
  | 'STAGE2_CTRL';

export interface PcbPad {
  id: string;
  componentId: string;
  pinLabel: string;
  netId: string;
  col: number; // 1..38 (passo 2.54 mm)
  row: number; // 1..28 (A..AB, passo 2.54 mm)
  xMm: number;
  yMm: number;
  drillMm: number;
  outerDiameterMm: number;
  domain: SignalDomain;
  isSquare?: boolean;
  notes?: string;
}

export interface PcbTrace {
  id: string;
  netId: string;
  netName: string;
  domain: SignalDomain;
  widthMm: number;
  pointsGrid: Array<{ col: number; row: number }>;
  isGuardTrack?: boolean;
  isTopWireJumper?: boolean;
  description: string;
}

export interface PcbComponentFootprint {
  id: string;
  title: string;
  subtitle: string;
  packageType: string;
  colStart: number;
  rowStart: number;
  colEnd: number;
  rowEnd: number;
  /** Limites reais do corpo físico do módulo/conector em unidades de grade (p/ escala 1:1 exata) */
  bodyColStart?: number;
  bodyRowStart?: number;
  bodyColEnd?: number;
  bodyRowEnd?: number;
  /** Posição e direção do bocal P2 3.5mm quando aplicável */
  p2JackNozzle?: {
    colCenter: number;
    rowEdge: number;
    direction: 'NORTH' | 'SOUTH' | 'EAST' | 'WEST';
    label: string;
  };
  domain: SignalDomain;
  mountingStyle: 'FEMALE_DOCK_DIRECT' | 'FEMALE_DOCK_EDGE' | 'DIP_SOCKET' | 'PASSIVE_THT';
  assemblyNotes: string;
}

export interface PerfboardSolderBridge {
  id: string;
  netName: string;
  domain: SignalDomain;
  fromCoord: string;
  toCoord: string;
  pathCoords: string[];
  wireType: 'SOLDA_TRILHA_ESTANHADA' | 'COMPONENTE_RESISTOR_TOPO' | 'TRILHA_GUARDA_GND';
  instructions: string;
}

export interface PcbBoardSpec {
  widthMm: number;
  heightMm: number;
  pitchMm: number;
  cols: number;
  rows: number;
  originOffsetXMm: number;
  originOffsetYMm: number;
  authorCartouche: {
    authorName: string;
    projectTitle: string;
    revision: string;
    xMm: number;
    yMm: number;
    widthMm: number;
    heightMm: number;
  };
}

export const JP8_PCB_SPEC: PcbBoardSpec = {
  widthMm: 100.0,
  heightMm: 75.0,
  pitchMm: 2.54,
  cols: 38,
  rows: 28,
  originOffsetXMm: 3.0,
  originOffsetYMm: 3.2,
  authorCartouche: {
    authorName: 'Danilo Kosky',
    projectTitle: 'JP-8 HARDWARE SYNTH · TEENSY 4.1',
    revision: 'REV 3.0 · 1:1 DRC',
    xMm: 63.0,
    yMm: 53.5,
    widthMm: 24.8,
    heightMm: 11.2,
  },
};

/**
 * Converte coordenada de grade (Coluna 1..38, Linha 1..28 — aceita frações de canal entre furos) para mm
 */
export function gridToMm(col: number, row: number): { xMm: number; yMm: number } {
  const xMm = Number((JP8_PCB_SPEC.originOffsetXMm + (col - 1) * JP8_PCB_SPEC.pitchMm).toFixed(2));
  const yMm = Number((JP8_PCB_SPEC.originOffsetYMm + (row - 1) * JP8_PCB_SPEC.pitchMm).toFixed(2));
  return { xMm, yMm };
}

/**
 * Converte número da linha (1..28) para letra padrão de Placa Universal Ilhada (A..AB)
 */
export function rowToPerfboardLetter(row: number): string {
  const r = Math.round(row);
  if (r <= 26) {
    return String.fromCharCode(64 + r);
  }
  return 'A' + String.fromCharCode(64 + (r - 26));
}

export function formatGridCoord(col: number, row: number): string {
  return `${rowToPerfboardLetter(row)}${String(Math.round(col)).padStart(2, '0')}`;
}

/**
 * Componentes Físicos da Placa com Proporções Reais 1:1 (DAC 32×17mm) e Conectores P2 Alinhados na Face Norte
 */
export const PCB_COMPONENTS: PcbComponentFootprint[] = [
  {
    id: 'U1_TEENSY41',
    title: 'U1: Dock Duplo Fêmea Teensy 4.1 (2×24 Pinos · 61.0×17.8 mm)',
    subtitle: 'Barras de Pinos Fêmea 2.54mm (Linhas K e Q · Colunas 04..27)',
    packageType: 'DIP-48-WIDE (15.24mm / 6 furos de largura)',
    colStart: 4,
    rowStart: 11,
    colEnd: 27,
    rowEnd: 17,
    bodyColStart: 4,
    bodyRowStart: 11,
    bodyColEnd: 27,
    bodyRowEnd: 17,
    domain: 'I2S_AUDIO',
    mountingStyle: 'FEMALE_DOCK_DIRECT',
    assemblyNotes:
      'Soldar 2 barras de soquete fêmea de 24 pinos nas linhas K (superior) e Q (inferior), Colunas 04 a 27. Conector Micro-USB voltado para a esquerda (Coluna 04).',
  },
  {
    id: 'J_DAC_PCM5102A',
    title: 'J_DAC: Módulo DAC GY-PCM5102A Escala Real 1:1 (32.0×17.0 mm / 1.26×0.67 in)',
    subtitle: 'Dock Fêmea Vertical 1×6 Pinos (Coluna 16 · Linhas B..G) + Corpo Real 32×17mm à Esquerda (Col 3.5..16.1 · Linhas B..H) com P2 LINE OUT na Face Norte',
    packageType: 'GY-PCM5102A-1:1 (32.0mm × 17.0mm / 12.6×6.7 furos)',
    colStart: 16,
    rowStart: 2,
    colEnd: 16,
    rowEnd: 7,
    bodyColStart: 3.5,
    bodyRowStart: 1.5,
    bodyColEnd: 16.1,
    bodyRowEnd: 8.2,
    p2JackNozzle: {
      colCenter: 5.5,
      rowEdge: 1.5,
      direction: 'NORTH',
      label: 'P2 LINE OUT (FACE NORTE)',
    },
    domain: 'I2S_AUDIO',
    mountingStyle: 'FEMALE_DOCK_DIRECT',
    assemblyNotes:
      'Soldar o Dock Fêmea de 6 pinos verticalmente na Coluna 16 (B16 a G16). Com os componentes voltados para CIMA, a placa roxa GY-PCM5102A (32.0×17.0 mm) estende-se para a esquerda sobre as Colunas 3.5 a 16.1 (Linhas B a H), posicionando o conector P2 3.5mm (LINE OUT) no topo-esquerdo (Col 5.5) apontando para a Face Norte! Ordem exata dos pinos: B16=VIN(+3.3V_AUDIO), C16=GND_AUDIO, D16=LCK(Pino 20 via R_LCK 47Ω), E16=DIN(Pino 7 via R_DIN 33Ω), F16=BCK(Pino 21 via R_BCK 47Ω), G16=SCK(unido ao GND_AUDIO).',
  },
  {
    id: 'J_MIDI_EDGE',
    title: 'J_MIDI: Dock P2 TRS MIDI IN (Face Norte — Alinhado com o P2 do DAC)',
    subtitle: 'Soquete Fêmea / Jack P2 3.5mm TRS Tipo-A na Borda Superior-Direita (Linha B · Colunas 31..33)',
    packageType: 'TRS-P2-3.5MM-NORTH (3 Pinos + Corpo Jack P2 na Face Norte)',
    colStart: 31,
    rowStart: 2,
    colEnd: 33,
    rowEnd: 2,
    bodyColStart: 30.5,
    bodyRowStart: 1.5,
    bodyColEnd: 33.5,
    bodyRowEnd: 5.0,
    p2JackNozzle: {
      colCenter: 32.0,
      rowEdge: 1.5,
      direction: 'NORTH',
      label: 'P2 TRS MIDI IN (FACE NORTE)',
    },
    domain: 'MIDI_OPT',
    mountingStyle: 'FEMALE_DOCK_EDGE',
    assemblyNotes:
      'Posicionado na Face Norte (Borda Superior Traseira, Linha B · Colunas 31..33), exatamente alinhado na mesma face que o P2 LINE OUT do DAC! B31=RING (Anel P2 → Resistor 220Ω → 6N138 Pino 2), B32=TIP (Ponta P2 → 6N138 Pino 3), B33=SLEEVE (Malha Isolada/NC).',
  },
  {
    id: 'U2_6N138',
    title: 'U2: Soquete DIP-8 Optoacoplador MIDI 6N138',
    subtitle: 'Isolador Óptico Rápido logo abaixo do Jack P2 MIDI (Linhas J..M · Colunas 32 e 35)',
    packageType: 'DIP-8 (7.62mm / 3 furos de largura)',
    colStart: 32,
    rowStart: 10,
    colEnd: 35,
    rowEnd: 13,
    bodyColStart: 32,
    bodyRowStart: 10,
    bodyColEnd: 35,
    bodyRowEnd: 13,
    domain: 'MIDI_OPT',
    mountingStyle: 'DIP_SOCKET',
    assemblyNotes:
      'Pino 2 (K32) recebe RING via R_220Ω pela esquerda (Col 31); Pino 3 (L32) recebe TIP pelo canal interno (Col 33.5); Pino 5 (M35) desce ao GND_DIG; Pino 6 (L35) sai pela direita (Col 37.2) para o Pino 0 (RX1); Pino 7 (K35) liga a R_4.7kΩ (K36..N36); Pino 8 (J35) sobe ao +3.3V.',
  },
  {
    id: 'J_TFT_EDGE',
    title: 'J_TFT_EDGE: Dock Fêmea de Borda p/ Tela TFT 2.8" ILI9341 (Face Sul)',
    subtitle: 'Soquete Fêmea 1×10 Pinos na Borda Inferior Frontal (Linha Z · Colunas 12..21)',
    packageType: 'HDR-1x10-FEMALE-EDGE (2.54mm)',
    colStart: 12,
    rowStart: 26,
    colEnd: 21,
    rowEnd: 26,
    bodyColStart: 11.5,
    bodyRowStart: 25.3,
    bodyColEnd: 21.5,
    bodyRowEnd: 26.7,
    domain: 'SPI_TFT',
    mountingStyle: 'FEMALE_DOCK_EDGE',
    assemblyNotes:
      'Alinhado na mesma ordem esquerda→direita da Teensy (Pinos 8, 9, 10, 11, 13, GND, 3.3V) para descida reta paralela com zero cruzamentos: [Z12:SDO_NC] [Z13:RST] [Z14:DC] [Z15:CS] [Z16:GND_SHLD1] [Z17:MOSI c/ 33Ω] [Z18:GND_SHLD2] [Z19:SCK c/ 47Ω] [Z20:GND_TFT] [Z21:+3.3V_TFT].',
  },
  {
    id: 'J_I2C_EDGE',
    title: 'J_I2C: Dock Fêmea Painel MCP23017 (4 Pinos · Face Norte)',
    subtitle: 'Soquete Fêmea 1×4 Pinos na Borda Superior-Central (Linha B · Colunas 23..26)',
    packageType: 'HDR-1x4-FEMALE-EDGE',
    colStart: 23,
    rowStart: 2,
    colEnd: 26,
    rowEnd: 2,
    bodyColStart: 22.5,
    bodyRowStart: 1.5,
    bodyColEnd: 26.5,
    bodyRowEnd: 2.6,
    domain: 'STAGE2_CTRL',
    mountingStyle: 'FEMALE_DOCK_EDGE',
    assemblyNotes:
      'Posicionado na borda superior entre o DAC e o MIDI: B23=INTA(Pino 22), B24=SCL0(Pino 19), B25=SDA0(Pino 18), B26=+3.3V_DIG.',
  },
  {
    id: 'J_MUX_EDGE',
    title: 'J_MUX: Dock Fêmea 8 Faders CD74HC4067 (6 Pinos · Face Sul)',
    subtitle: 'Soquete Fêmea 1×6 Pinos na Borda Inferior-Esquerda (Linha Z · Colunas 04..09)',
    packageType: 'HDR-1x6-FEMALE-EDGE',
    colStart: 4,
    rowStart: 26,
    colEnd: 9,
    rowEnd: 26,
    bodyColStart: 3.5,
    bodyRowStart: 25.3,
    bodyColEnd: 9.5,
    bodyRowEnd: 26.7,
    domain: 'STAGE2_CTRL',
    mountingStyle: 'FEMALE_DOCK_EDGE',
    assemblyNotes:
      'Descida reta vertical abaixo dos pinos GND e 2, 3, 4, 5 da Teensy: Z04=GND_DIG(reto de Q04), Z05=S0(Pino 2), Z06=S1(Pino 3), Z07=S2(Pino 4), Z08=S3(Pino 5), Z09=SIG_A0.',
  },
  {
    id: 'PASSIVES_SI',
    title: 'Resistores de Amortecimento (47Ω/33Ω/10Ω) & Capacitores Star-Ground',
    subtitle: 'R_BCK(47Ω) · R_LCK(47Ω) · R_DIN(33Ω) · R_VDD(10Ω) · R_SCK(47Ω) · R_MOSI(33Ω) · R_MIDI(220Ω/470Ω/4.7kΩ) · C_DAC · C_TFT',
    packageType: 'AXIAL-THT / RADIAL-2.54MM',
    colStart: 4,
    rowStart: 2,
    colEnd: 37,
    rowEnd: 23,
    domain: 'SPI_TFT',
    mountingStyle: 'PASSIVE_THT',
    assemblyNotes:
      'Resistores posicionados com folga mecânica: C_DAC em I04..I05, R_BCK (47Ω) em I09..F09, R_LCK (47Ω) em I10..F10, R_DIN (33Ω) à direita do dock do DAC em E19..E17 e R_VDD_DIG (10Ω) em B18..B20.',
  },
];

/**
 * Constrói todos os Pads (Ilhas de Solda THT) da Placa com coordenadas milimétricas exatas
 */
export function buildPcbPads(): PcbPad[] {
  const pads: PcbPad[] = [];

  const addPad = (
    id: string,
    componentId: string,
    pinLabel: string,
    netId: string,
    col: number,
    row: number,
    domain: SignalDomain,
    options?: { drillMm?: number; outerDiameterMm?: number; isSquare?: boolean; notes?: string }
  ) => {
    const { xMm, yMm } = gridToMm(col, row);
    pads.push({
      id,
      componentId,
      pinLabel,
      netId,
      col,
      row,
      xMm,
      yMm,
      drillMm: options?.drillMm ?? 0.9,
      outerDiameterMm: options?.outerDiameterMm ?? 1.9,
      domain,
      isSquare: options?.isSquare ?? false,
      notes: options?.notes,
    });
  };

  // =========================================================================
  // 1. TEENSY 4.1 — FILEIRA SUPERIOR (Linha 11 / Linha K, Colunas 04 a 27)
  // =========================================================================
  const teensyTopPins: Array<{ col: number; label: string; net: string; domain: SignalDomain; square?: boolean }> = [
    { col: 4, label: 'VIN_5V', net: 'NET_VIN_5V', domain: 'VCC_AUDIO_3V3', square: true },
    { col: 5, label: 'GND_AUDIO_STAR', net: 'NET_GND_AUDIO', domain: 'GND_AUDIO' },
    { col: 6, label: '3V3_AUDIO_OUT', net: 'NET_AVCC', domain: 'VCC_AUDIO_3V3' },
    { col: 7, label: 'PIN23_MCLK1', net: 'NET_NC_23', domain: 'I2S_AUDIO' },
    { col: 8, label: 'PIN22_INTA', net: 'NET_I2C_INTA', domain: 'STAGE2_CTRL' },
    { col: 9, label: 'PIN21_BCLK1', net: 'NET_BCK_RAW', domain: 'I2S_AUDIO' },
    { col: 10, label: 'PIN20_LRCLK1', net: 'NET_LCK_RAW', domain: 'I2S_AUDIO' },
    { col: 11, label: 'PIN19_SCL0', net: 'NET_I2C_SCL', domain: 'STAGE2_CTRL' },
    { col: 12, label: 'PIN18_SDA0', net: 'NET_I2C_SDA', domain: 'STAGE2_CTRL' },
    { col: 13, label: 'PIN17_A3', net: 'NET_NC_17', domain: 'STAGE2_CTRL' },
    { col: 14, label: 'PIN16_A2', net: 'NET_NC_16', domain: 'STAGE2_CTRL' },
    { col: 15, label: 'PIN15_A1', net: 'NET_NC_15', domain: 'STAGE2_CTRL' },
    { col: 16, label: 'PIN14_A0', net: 'NET_MUX_SIG', domain: 'STAGE2_CTRL' },
    { col: 17, label: 'PIN13_SCK', net: 'NET_SCK_RAW', domain: 'SPI_TFT' },
    { col: 18, label: 'GND_TFT_STAR', net: 'NET_GND_TFT', domain: 'GND_TFT' },
    { col: 19, label: 'PIN41_A17', net: 'NET_NC_41', domain: 'STAGE2_CTRL' },
    { col: 20, label: 'PIN40_A16', net: 'NET_NC_40', domain: 'STAGE2_CTRL' },
    { col: 21, label: 'PIN39_A15', net: 'NET_NC_39', domain: 'STAGE2_CTRL' },
    { col: 22, label: 'PIN38_A14', net: 'NET_NC_38', domain: 'STAGE2_CTRL' },
    { col: 23, label: 'PIN37_PWM', net: 'NET_NC_37', domain: 'STAGE2_CTRL' },
    { col: 24, label: 'PIN36_PWM', net: 'NET_NC_36', domain: 'STAGE2_CTRL' },
    { col: 25, label: 'PIN35_TX8', net: 'NET_NC_35', domain: 'STAGE2_CTRL' },
    { col: 26, label: 'PIN34_RX8', net: 'NET_NC_34', domain: 'STAGE2_CTRL' },
    { col: 27, label: 'PIN33_MCLK2', net: 'NET_NC_33', domain: 'STAGE2_CTRL' },
  ];

  for (const p of teensyTopPins) {
    addPad(`PAD_T41_TOP_${p.col}`, 'U1_TEENSY41', p.label, p.net, p.col, 11, p.domain, {
      isSquare: p.square,
    });
  }

  // =========================================================================
  // 2. TEENSY 4.1 — FILEIRA INFERIOR (Linha 17 / Linha Q, Colunas 04 a 27)
  // =========================================================================
  const teensyBottomPins: Array<{ col: number; label: string; net: string; domain: SignalDomain; square?: boolean }> = [
    { col: 4, label: 'GND_DIG_STAR', net: 'NET_GND_DIG', domain: 'GND_DIG', square: true },
    { col: 5, label: 'PIN0_RX1_MIDI', net: 'NET_MIDI_RX1', domain: 'MIDI_OPT' },
    { col: 6, label: 'PIN1_TX1', net: 'NET_NC_1', domain: 'MIDI_OPT' },
    { col: 7, label: 'PIN2_MUX_S0', net: 'NET_MUX_S0', domain: 'STAGE2_CTRL' },
    { col: 8, label: 'PIN3_MUX_S1', net: 'NET_MUX_S1', domain: 'STAGE2_CTRL' },
    { col: 9, label: 'PIN4_MUX_S2', net: 'NET_MUX_S2', domain: 'STAGE2_CTRL' },
    { col: 10, label: 'PIN5_MUX_S3', net: 'NET_MUX_S3', domain: 'STAGE2_CTRL' },
    { col: 11, label: 'PIN6_OUT1D', net: 'NET_NC_6', domain: 'I2S_AUDIO' },
    { col: 12, label: 'PIN7_DIN_I2S', net: 'NET_DIN_RAW', domain: 'I2S_AUDIO' },
    { col: 13, label: 'PIN8_TFT_RST', net: 'NET_TFT_RST', domain: 'SPI_TFT' },
    { col: 14, label: 'PIN9_TFT_DC', net: 'NET_TFT_DC', domain: 'SPI_TFT' },
    { col: 15, label: 'PIN10_TFT_CS', net: 'NET_TFT_CS', domain: 'SPI_TFT' },
    { col: 16, label: 'PIN11_MOSI', net: 'NET_MOSI_RAW', domain: 'SPI_TFT' },
    { col: 17, label: 'PIN12_MISO_NC', net: 'NET_MISO_NC', domain: 'SPI_TFT' },
    { col: 18, label: '3V3_TFT_OUT', net: 'NET_TVCC', domain: 'VCC_TFT_3V3' },
    { col: 19, label: 'PIN24_A10', net: 'NET_NC_24', domain: 'STAGE2_CTRL' },
    { col: 20, label: 'PIN25_A11', net: 'NET_NC_25', domain: 'STAGE2_CTRL' },
    { col: 21, label: 'PIN26_A12', net: 'NET_NC_26', domain: 'STAGE2_CTRL' },
    { col: 22, label: 'PIN27_A13', net: 'NET_NC_27', domain: 'STAGE2_CTRL' },
    { col: 23, label: 'PIN28_RX7', net: 'NET_NC_28', domain: 'STAGE2_CTRL' },
    { col: 24, label: 'PIN29_TX7', net: 'NET_NC_29', domain: 'STAGE2_CTRL' },
    { col: 25, label: 'PIN30_CRX3', net: 'NET_NC_30', domain: 'STAGE2_CTRL' },
    { col: 26, label: 'PIN31_CTX3', net: 'NET_NC_31', domain: 'STAGE2_CTRL' },
    { col: 27, label: 'PIN32_OUT1B', net: 'NET_NC_32', domain: 'STAGE2_CTRL' },
  ];

  for (const p of teensyBottomPins) {
    addPad(`PAD_T41_BOT_${p.col}`, 'U1_TEENSY41', p.label, p.net, p.col, 17, p.domain, {
      isSquare: p.square,
    });
  }

  // =========================================================================
  // 3. DOCK FÊMEA VERTICAL DO DAC GY-PCM5102A (Coluna 16, Linhas 2..7 / B16..G16)
  // =========================================================================
  addPad('PAD_DAC_1_VIN', 'J_DAC_PCM5102A', 'DAC_VIN_3V3', 'NET_AVCC', 16, 2, 'VCC_AUDIO_3V3', {
    isSquare: true,
    outerDiameterMm: 2.0,
    notes: 'Pino 1 (B16): VIN (+3.3V_AUDIO filtrado por C_DAC)',
  });
  addPad('PAD_DAC_2_GND', 'J_DAC_PCM5102A', 'DAC_GND_AUD', 'NET_GND_AUDIO', 16, 3, 'GND_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 2 (C16): GND_AUDIO dedicado do pino K05 da Teensy',
  });
  addPad('PAD_DAC_3_LCK', 'J_DAC_PCM5102A', 'DAC_LCK_20', 'NET_LCK_DAMP', 16, 4, 'I2S_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 3 (D16): LRCK / Word Clock amortecido por R_LCK 47Ω (I10→F10→D16)',
  });
  addPad('PAD_DAC_4_DIN', 'J_DAC_PCM5102A', 'DAC_DIN_7', 'NET_DIN_DAMP', 16, 5, 'I2S_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 4 (E16): DIN Dados I2S (vem pela direita via R_DIN 33Ω entre E19 e E17)',
  });
  addPad('PAD_DAC_5_BCK', 'J_DAC_PCM5102A', 'DAC_BCK_DAMP', 'NET_BCK_DAMP', 16, 6, 'I2S_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 5 (F16): BCK Bit Clock amortecido por R_BCK 47Ω (I09→F09→F16)',
  });
  addPad('PAD_DAC_6_SCK', 'J_DAC_PCM5102A', 'DAC_SCK_GND', 'NET_GND_AUDIO', 16, 7, 'GND_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 6 (G16): SCK aterrado direto no GND_AUDIO (C16→Col 18.0→G16) para ativar o PLL interno de 3 fios',
  });

  // Capacitor C_DAC (10µF // 100nF): I04 (Col 4, Row 9) e I05 (Col 5, Row 9)
  addPad('PAD_CDAC_POS', 'PASSIVES_SI', 'C_DAC_POS', 'NET_AVCC', 4, 9, 'VCC_AUDIO_3V3');
  addPad('PAD_CDAC_NEG', 'PASSIVES_SI', 'C_DAC_NEG', 'NET_GND_AUDIO', 5, 9, 'GND_AUDIO');

  // Resistor R_BCK (47 Ω vertical na Coluna 09): I09 (Col 9, Row 9) -> F09 (Col 9, Row 6)
  addPad('PAD_RBCK_IN', 'PASSIVES_SI', 'R_BCK_47R_IN', 'NET_BCK_RAW', 9, 9, 'I2S_AUDIO');
  addPad('PAD_RBCK_OUT', 'PASSIVES_SI', 'R_BCK_47R_OUT', 'NET_BCK_DAMP', 9, 6, 'I2S_AUDIO');

  // Resistor R_LCK (47 Ω vertical na Coluna 10): I10 (Col 10, Row 9) -> F10 (Col 10, Row 6)
  addPad('PAD_RLCK_IN', 'PASSIVES_SI', 'R_LCK_47R_IN', 'NET_LCK_RAW', 10, 9, 'I2S_AUDIO');
  addPad('PAD_RLCK_OUT', 'PASSIVES_SI', 'R_LCK_47R_OUT', 'NET_LCK_DAMP', 10, 6, 'I2S_AUDIO');

  // Resistor R_DIN (33 Ω horizontal na Linha 5): E19 (Col 19, Row 5) -> E17 (Col 17, Row 5)
  addPad('PAD_RDIN_IN', 'PASSIVES_SI', 'R_DIN_33R_IN', 'NET_DIN_RAW', 19, 5, 'I2S_AUDIO');
  addPad('PAD_RDIN_OUT', 'PASSIVES_SI', 'R_DIN_33R_OUT', 'NET_DIN_DAMP', 17, 5, 'I2S_AUDIO');

  // Resistor R_VDD_DIG (10 Ω desacoplamento +3.3V_AUDIO → +3.3V_DIG): B18 (Col 18, Row 2) -> B20 (Col 20, Row 2)
  addPad('PAD_RVDD_IN', 'PASSIVES_SI', 'R_VDD_10R_IN', 'NET_AVCC', 18, 2, 'VCC_AUDIO_3V3');
  addPad('PAD_RVDD_OUT', 'PASSIVES_SI', 'R_VDD_10R_OUT', 'NET_DVCC', 20, 2, 'VCC_AUDIO_3V3');

  // =========================================================================
  // 4. DOCK FÊMEA DE BORDA DA TELA TFT 2.8" ILI9341 (Linha 26 / Linha Z, Colunas 12..21)
  // =========================================================================
  addPad('PAD_TFT_1_NC', 'J_TFT_EDGE', '1_SDO_MISO_NC', 'NET_TFT_SDO_NC', 12, 26, 'SPI_TFT', {
    isSquare: true,
    outerDiameterMm: 2.0,
    notes: 'Pino 1 (Z12): SDO/MISO Isolado (Não conectar fio!)',
  });
  addPad('PAD_TFT_2_RST', 'J_TFT_EDGE', '2_TFT_RESET', 'NET_TFT_RST', 13, 26, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 2 (Z13): RESET direto da Coluna 13 (Pino 8 Q13)',
  });
  addPad('PAD_TFT_3_DC', 'J_TFT_EDGE', '3_TFT_DC', 'NET_TFT_DC', 14, 26, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 3 (Z14): DC direto da Coluna 14 (Pino 9 Q14)',
  });
  addPad('PAD_TFT_4_CS', 'J_TFT_EDGE', '4_TFT_CS', 'NET_TFT_CS', 15, 26, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 4 (Z15): CS direto da Coluna 15 (Pino 10 Q15)',
  });
  addPad('PAD_TFT_5_GSH1', 'J_TFT_EDGE', '5_GND_SHIELD1', 'NET_GND_TFT', 16, 26, 'GND_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 5 (Z16): Blindagem GND_TFT entre CS/DC e MOSI',
  });
  addPad('PAD_TFT_6_MOSI', 'J_TFT_EDGE', '6_SPI_SDI_MOSI', 'NET_MOSI_DAMP', 17, 26, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 6 (Z17): SDI/MOSI amortecido por 33Ω (cercado por GND em Z16 e Z18)',
  });
  addPad('PAD_TFT_7_GSH2', 'J_TFT_EDGE', '7_GND_SHIELD2', 'NET_GND_TFT', 18, 26, 'GND_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 7 (Z18): Blindagem GND_TFT entre MOSI e SCK',
  });
  addPad('PAD_TFT_8_SCK', 'J_TFT_EDGE', '8_SPI_SCK_47R', 'NET_SCK_DAMP', 19, 26, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 8 (Z19): SCK Clock amortecido por 47Ω (cercado por GND em Z18 e Z20)',
  });
  addPad('PAD_TFT_9_GND', 'J_TFT_EDGE', '9_TFT_GND', 'NET_GND_TFT', 20, 26, 'GND_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 9 (Z20): GND_TFT principal da Tela',
  });
  addPad('PAD_TFT_10_VCC', 'J_TFT_EDGE', '10_TFT_3V3', 'NET_TVCC', 21, 26, 'VCC_TFT_3V3', {
    outerDiameterMm: 2.0,
    notes: 'Pino 10 (Z21): +3.3V_TFT + LED Backlight filtrado por C_TFT',
  });

  // Resistor R_MOSI (33 Ω): T17 (Col 17, Row 20) -> W17 (Col 17, Row 23)
  addPad('PAD_RMOSI_IN', 'PASSIVES_SI', 'R_MOSI_33R_IN', 'NET_MOSI_RAW', 17, 20, 'SPI_TFT');
  addPad('PAD_RMOSI_OUT', 'PASSIVES_SI', 'R_MOSI_33R_OUT', 'NET_MOSI_DAMP', 17, 23, 'SPI_TFT');

  // Resistor R_SCK (47 Ω): T22 (Col 22, Row 20) -> T19 (Col 19, Row 20) — ponte sobre +3.3V_TFT na Coluna 21
  addPad('PAD_RSCK_IN', 'PASSIVES_SI', 'R_SCK_47R_IN', 'NET_SCK_RAW', 22, 20, 'SPI_TFT');
  addPad('PAD_RSCK_OUT', 'PASSIVES_SI', 'R_SCK_47R_OUT', 'NET_SCK_DAMP', 19, 20, 'SPI_TFT');

  // Capacitor C_TFT (47µF // 100nF): W20 (GND_TFT) e W21 (+3.3V_TFT)
  addPad('PAD_CTFT_NEG', 'PASSIVES_SI', 'C_TFT_NEG', 'NET_GND_TFT', 20, 23, 'GND_TFT');
  addPad('PAD_CTFT_POS', 'PASSIVES_SI', 'C_TFT_POS', 'NET_TVCC', 21, 23, 'VCC_TFT_3V3');

  // =========================================================================
  // 5. CIRCUITO MIDI TRS TIPO-A COM JACK P2 NA FACE NORTE (B31..B33) + 6N138 (J32..M35)
  // =========================================================================
  addPad('PAD_MIDI_1_RING', 'J_MIDI_EDGE', 'TRS_RING_IN', 'NET_MIDI_RING_RAW', 31, 2, 'MIDI_OPT', {
    isSquare: true,
    outerDiameterMm: 2.0,
    notes: 'B31 (Face Norte): Anel P2 TRS → R_MIDI_220 (D31..G31) → 6N138 Pino 2 (K32)',
  });
  addPad('PAD_MIDI_2_TIP', 'J_MIDI_EDGE', 'TRS_TIP_SINK', 'NET_MIDI_TIP', 32, 2, 'MIDI_OPT', {
    outerDiameterMm: 2.0,
    notes: 'B32 (Face Norte): Ponta P2 TRS → 6N138 Pino 3 (L32)',
  });
  addPad('PAD_MIDI_3_SLEEVE', 'J_MIDI_EDGE', 'TRS_SLEEVE_NC', 'NET_MIDI_SLEEVE_NC', 33, 2, 'MIDI_OPT', {
    outerDiameterMm: 2.0,
    notes: 'B33 (Face Norte): Malha P2 TRS Isolada (Loop de corrente óptico puro)',
  });

  // Resistor R_MIDI_220 (220 Ω): D31 (Col 31, Row 4) -> G31 (Col 31, Row 7)
  addPad('PAD_RMIDI220_IN', 'PASSIVES_SI', 'R_220R_IN', 'NET_MIDI_RING_RAW', 31, 4, 'MIDI_OPT');
  addPad('PAD_RMIDI220_OUT', 'PASSIVES_SI', 'R_220R_OUT', 'NET_MIDI_ANODE', 31, 7, 'MIDI_OPT');

  // Optoacoplador U2 6N138 (Colunas 32 e 35, Linhas 10..13 / J..M)
  addPad('PAD_6N138_1', 'U2_6N138', '6N138_1_NC', 'NET_6N_NC1', 32, 10, 'MIDI_OPT', { isSquare: true });
  addPad('PAD_6N138_2', 'U2_6N138', '6N138_2_ANODE', 'NET_MIDI_ANODE', 32, 11, 'MIDI_OPT');
  addPad('PAD_6N138_3', 'U2_6N138', '6N138_3_CATH', 'NET_MIDI_TIP', 32, 12, 'MIDI_OPT');
  addPad('PAD_6N138_4', 'U2_6N138', '6N138_4_NC', 'NET_6N_NC4', 32, 13, 'MIDI_OPT');
  addPad('PAD_6N138_5', 'U2_6N138', '6N138_5_GND', 'NET_GND_DIG', 35, 13, 'GND_DIG');
  addPad('PAD_6N138_6', 'U2_6N138', '6N138_6_VO', 'NET_MIDI_RX1', 35, 12, 'MIDI_OPT');
  addPad('PAD_6N138_7', 'U2_6N138', '6N138_7_VE', 'NET_6N_VE', 35, 11, 'MIDI_OPT');
  addPad('PAD_6N138_8', 'U2_6N138', '6N138_8_VCC', 'NET_DVCC', 35, 10, 'VCC_AUDIO_3V3');

  // Resistor R_MIDI_470 (470 Ω pull-up): G35 (Col 35, Row 7 = +3.3V_DIG) -> G37 (Col 37, Row 7 = VO)
  addPad('PAD_RMIDI470_VCC', 'PASSIVES_SI', 'R_470R_VCC', 'NET_DVCC', 35, 7, 'VCC_AUDIO_3V3');
  addPad('PAD_RMIDI470_VO', 'PASSIVES_SI', 'R_470R_VO', 'NET_MIDI_RX1', 37, 7, 'MIDI_OPT');

  // Resistor R_MIDI_4K7 (4.7 kΩ): K36 (Col 36, Row 11 = Pino 7 VE) -> N36 (Col 36, Row 14 = GND_DIG)
  addPad('PAD_RMIDI4K7_A', 'PASSIVES_SI', 'R_4K7_VE', 'NET_6N_VE', 36, 11, 'MIDI_OPT');
  addPad('PAD_RMIDI4K7_B', 'PASSIVES_SI', 'R_4K7_GND', 'NET_GND_DIG', 36, 14, 'GND_DIG');

  // =========================================================================
  // 6. DOCKS DE EXPANSÃO ETAPA 2: J_I2C (B23..B26) & J_MUX (Z04..Z09)
  // =========================================================================
  addPad('PAD_I2C_1_INTA', 'J_I2C_EDGE', 'I2C_INTA_22', 'NET_I2C_INTA', 23, 2, 'STAGE2_CTRL', { isSquare: true });
  addPad('PAD_I2C_2_SCL', 'J_I2C_EDGE', 'I2C_SCL_19', 'NET_I2C_SCL', 24, 2, 'STAGE2_CTRL');
  addPad('PAD_I2C_3_SDA', 'J_I2C_EDGE', 'I2C_SDA_18', 'NET_I2C_SDA', 25, 2, 'STAGE2_CTRL');
  addPad('PAD_I2C_4_3V3', 'J_I2C_EDGE', 'I2C_3V3', 'NET_DVCC', 26, 2, 'VCC_AUDIO_3V3');

  addPad('PAD_MUX_1_GND', 'J_MUX_EDGE', 'MUX_GND_DIG', 'NET_GND_DIG', 4, 26, 'GND_DIG', { isSquare: true });
  addPad('PAD_MUX_2_S0', 'J_MUX_EDGE', 'MUX_S0_PIN2', 'NET_MUX_S0', 5, 26, 'STAGE2_CTRL');
  addPad('PAD_MUX_3_S1', 'J_MUX_EDGE', 'MUX_S1_PIN3', 'NET_MUX_S1', 6, 26, 'STAGE2_CTRL');
  addPad('PAD_MUX_4_S2', 'J_MUX_EDGE', 'MUX_S2_PIN4', 'NET_MUX_S2', 7, 26, 'STAGE2_CTRL');
  addPad('PAD_MUX_5_S3', 'J_MUX_EDGE', 'MUX_S3_PIN5', 'NET_MUX_S3', 8, 26, 'STAGE2_CTRL');
  addPad('PAD_MUX_6_SIG', 'J_MUX_EDGE', 'MUX_SIG_A0', 'NET_MUX_SIG', 9, 26, 'STAGE2_CTRL');

  return pads;
}

/**
 * Trilhas de Cobre 100% Planares (Revisão v3.0 — Zero Cruzamentos · Zero Colisões)
 */
export const PCB_TRACES: PcbTrace[] = [
  // =========================================================================
  // 1. ZONA DE ÁUDIO DAC GY-PCM5102A (DOCK VERTICAL B16..G16 + CORPO 32×17mm À ESQUERDA)
  // =========================================================================
  {
    id: 'TR_AVCC_3V3',
    netId: 'NET_AVCC',
    netName: '+3.3V_AUDIO (K06 → Corredor 12.5 → C_DAC+ I04 → Col 2.8 → DAC_VIN B16 → R_VDD_IN B18)',
    domain: 'VCC_AUDIO_3V3',
    widthMm: 1.15,
    pointsGrid: [
      { col: 6, row: 11 },   // Teensy Top 3.3V (K06)
      { col: 6, row: 12.5 }, // Contorna K05 e K04 pelo corredor interno
      { col: 2.8, row: 12.5 },
      { col: 2.8, row: 9 },
      { col: 4, row: 9 },    // C_DAC+ (I04)
      { col: 2.8, row: 9 },
      { col: 2.8, row: 2 },
      { col: 16, row: 2 },   // DAC_VIN (B16 — Pino 1 no topo do dock vertical!)
      { col: 18, row: 2 },   // R_VDD_IN (B18 — entrada do resistor de desacoplamento 10Ω)
    ],
    description:
      'Alimentação +3.3V do DAC: contorna K05/K04 pela Coluna 2.8, passa por C_DAC+ (I04) e segue na Linha 2 até B16 (DAC_VIN) e B18 (R_VDD_IN).',
  },
  {
    id: 'TR_DVCC_NORTH_BUS',
    netId: 'NET_DVCC',
    netName: '+3.3V_DIG (Saída R_VDD_OUT B20 → Faixa Norte → J_I2C B26 → R_MIDI_470 G35 → 6N138 Pino 8 J35)',
    domain: 'VCC_AUDIO_3V3',
    widthMm: 1.0,
    pointsGrid: [
      { col: 20, row: 2 },    // R_VDD_OUT (B20 — o corpo do resistor de 10Ω salta sobre Col 19!)
      { col: 20, row: 1.15 },
      { col: 26, row: 1.15 },
      { col: 26, row: 2 },    // J_I2C_3V3 (B26 — Pino 4)
      { col: 26, row: 1.15 },
      { col: 35, row: 1.15 },
      { col: 35, row: 7 },    // R_MIDI_470_VCC (G35)
      { col: 35, row: 10 },   // 6N138 Pino 8 VCC (J35)
    ],
    description:
      'Ramal digital +3.3V desacoplado por R_VDD_DIG (10Ω entre B18 e B20), alimentando J_I2C (B26), R_MIDI_470 (G35) e o Pino 8 do 6N138 (J35).',
  },
  {
    id: 'TR_GND_AUDIO_STAR',
    netId: 'NET_GND_AUDIO',
    netName: 'GND_AUDIO Dedicado (K05 → C_DAC- I05 → Col 5.0 → DAC_GND C16 → Col 18.0 → DAC_SCK G16)',
    domain: 'GND_AUDIO',
    widthMm: 1.2,
    pointsGrid: [
      { col: 5, row: 11 },   // Teensy Top-Left GND (K05)
      { col: 5, row: 9 },    // C_DAC- (I05)
      { col: 5, row: 3 },
      { col: 16, row: 3 },   // DAC_GND (C16 — Pino 2 do dock vertical)
      { col: 18.0, row: 3 }, // Elo lateral pela Coluna 18.0 (sob o resistor R_DIN entre E19 e E17!)
      { col: 18.0, row: 7 },
      { col: 16, row: 7 },   // DAC_SCK (G16 — Pino 6 aterrado direto no GND_AUDIO!)
    ],
    isGuardTrack: true,
    description:
      'Terra exclusivo do DAC: sobe reto de K05 por C_DAC- (I05) até C16 (DAC_GND) e une-se pela Coluna 18.0 ao pino G16 (DAC_SCK) com zero cruzamentos.',
  },
  {
    id: 'TR_I2S_BCK_IN',
    netId: 'NET_BCK_RAW',
    netName: 'I2S_BCK_RAW (Teensy Pino 21 K09 → Entrada R_BCK 47Ω em I09)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    pointsGrid: [
      { col: 9, row: 11 }, // Teensy Pino 21 (K09)
      { col: 9, row: 9 },  // R_BCK_IN (I09)
    ],
    description: 'Saída vertical curta de 2 furos do Pino 21 (BCLK1) até a entrada do resistor R_BCK (47Ω em I09).',
  },
  {
    id: 'TR_I2S_BCK_OUT',
    netId: 'NET_BCK_DAMP',
    netName: 'I2S_BCK_DAMPED (Saída R_BCK 47Ω em F09 → Passa sob R_LCK na Linha 7.0 → Linha 6 → Dock DAC BCK em F16)',
    domain: 'I2S_AUDIO',
    widthMm: 1.0,
    pointsGrid: [
      { col: 9, row: 6 },     // R_BCK_OUT (F09)
      { col: 9, row: 7.0 },   // Desce para a Linha 7.0 (passando sob o corpo do resistor R_LCK entre I10 e F10!)
      { col: 11.2, row: 7.0 },
      { col: 11.2, row: 6 },
      { col: 16, row: 6 },    // DAC_BCK (F16)
    ],
    description: 'Clock BCK amortecido por 47Ω contornando F10 pela Linha 7.0 (sob o resistor R_LCK) e seguindo na Linha 6 até F16 (DAC_BCK).',
  },
  {
    id: 'TR_I2S_LCK_IN',
    netId: 'NET_LCK_RAW',
    netName: 'I2S_LCK_RAW (Teensy Pino 20 K10 → Entrada R_LCK 47Ω em I10)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    pointsGrid: [
      { col: 10, row: 11 }, // Teensy Pino 20 (K10)
      { col: 10, row: 9 },  // R_LCK_IN (I10)
    ],
    description: 'Saída vertical curta de 2 furos do Pino 20 (LRCLK1) até a entrada do resistor R_LCK (47Ω em I10).',
  },
  {
    id: 'TR_I2S_LCK_OUT',
    netId: 'NET_LCK_DAMP',
    netName: 'I2S_LCK_DAMPED (Saída R_LCK 47Ω em F10 → Sobe Col 10 → Linha 4 → Dock DAC LCK em D16)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    pointsGrid: [
      { col: 10, row: 6 }, // R_LCK_OUT (F10)
      { col: 10, row: 4 }, // Sobe reto até a Linha 4
      { col: 16, row: 4 }, // DAC_LCK (D16)
    ],
    description: 'Word Clock amortecido por 47Ω subindo reto de F10 até a Linha 4 e entrando em D16 (DAC_LCK).',
  },
  {
    id: 'TR_I2S_DIN_IN',
    netId: 'NET_DIN_RAW',
    netName: 'I2S_DIN_RAW (Teensy Pino 7 Q12 → Corredor Esquerdo Col 1.7 → Faixa Norte → Entrada R_DIN 33Ω em E19)',
    domain: 'I2S_AUDIO',
    widthMm: 1.0,
    pointsGrid: [
      { col: 12, row: 17 },   // Teensy Pino 7 (Q12)
      { col: 12, row: 14.0 }, // Corredor central esquerdo da Teensy
      { col: 1.7, row: 14.0 },
      { col: 1.7, row: 2.6 },
      { col: 2.6, row: 1.15 },
      { col: 19, row: 1.15 }, // Passa na Coluna 19 sob o resistor R_VDD_DIG (entre B18 e B20)!
      { col: 19, row: 5 },    // R_DIN_IN (E19 — o resistor de 33Ω salta sobre a Coluna 18.0 até E17!)
    ],
    description:
      'Sinal de dados I2S (Pino 7) saindo pela esquerda da Teensy (Col 1.7), seguindo pela faixa norte até a Coluna 19 (sob R_VDD_DIG) e descendo até E19.',
  },
  {
    id: 'TR_I2S_DIN_OUT',
    netId: 'NET_DIN_DAMP',
    netName: 'I2S_DIN_DAMPED (Saída R_DIN 33Ω em E17 → Pino DIN do Dock DAC em E16)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    pointsGrid: [
      { col: 17, row: 5 }, // R_DIN_OUT (E17)
      { col: 16, row: 5 }, // DAC_DIN (E16)
    ],
    description:
      'Saída amortecida do resistor R_DIN (33Ω em E17) entrando direto no pino DIN (E16) do Dock Fêmea do DAC.',
  },

  // =========================================================================
  // 2. ZONA DA TELA TFT 2.8" ILI9341 (FACE SUL — DESCIDA PARALELA RETA)
  // =========================================================================
  {
    id: 'TR_TFT_RST',
    netId: 'NET_TFT_RST',
    netName: 'TFT_RESET (Pino 8 Q13 → Desce Reto Vertical → Dock TFT Pino 2 Z13)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    pointsGrid: [
      { col: 13, row: 17 },
      { col: 13, row: 26 },
    ],
    description: 'Trilha 100% reta vertical na Coluna 13 do Pino 8 (RESET) até Z13.',
  },
  {
    id: 'TR_TFT_DC',
    netId: 'NET_TFT_DC',
    netName: 'TFT_DC (Pino 9 Q14 → Desce Reto Vertical → Dock TFT Pino 3 Z14)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    pointsGrid: [
      { col: 14, row: 17 },
      { col: 14, row: 26 },
    ],
    description: 'Trilha 100% reta vertical na Coluna 14 do Pino 9 (DC) até Z14.',
  },
  {
    id: 'TR_TFT_CS',
    netId: 'NET_TFT_CS',
    netName: 'TFT_CS (Pino 10 Q15 → Desce Reto Vertical → Dock TFT Pino 4 Z15)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    pointsGrid: [
      { col: 15, row: 17 },
      { col: 15, row: 26 },
    ],
    description: 'Trilha 100% reta vertical na Coluna 15 do Pino 10 (CS) até Z15.',
  },
  {
    id: 'TR_SPI_MOSI_IN',
    netId: 'NET_MOSI_RAW',
    netName: 'SPI_MOSI_RAW (Pino 11 Q16 → Entrada Resistor R_MOSI 33Ω em T17)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    pointsGrid: [
      { col: 16, row: 17 },
      { col: 16, row: 19 },
      { col: 17, row: 20 },
    ],
    description: 'Desce do Pino 11 (MOSI) para a entrada do resistor amortecedor de 33Ω em T17.',
  },
  {
    id: 'TR_SPI_MOSI_OUT',
    netId: 'NET_MOSI_DAMP',
    netName: 'SPI_MOSI_DAMPED (Saída 33Ω W17 → Desce Reto → Dock TFT Pino 6 Z17)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    pointsGrid: [
      { col: 17, row: 23 },
      { col: 17, row: 26 },
    ],
    description: 'Saída amortecida do MOSI descendo reto até Z17, blindada entre os pinos GND Z16 e Z18.',
  },
  {
    id: 'TR_TVCC_3V3',
    netId: 'NET_TVCC',
    netName: '+3.3V_TFT (Pino 3.3V Inferior Q18 → C_TFT+ W21 → Dock TFT Pino 10 Z21)',
    domain: 'VCC_TFT_3V3',
    widthMm: 1.2,
    pointsGrid: [
      { col: 18, row: 17 },
      { col: 18, row: 18.5 },
      { col: 21, row: 18.5 },
      { col: 21, row: 23 },
      { col: 21, row: 26 },
    ],
    description:
      'Segundo pino 3.3V da Teensy (Q18) alimentando exclusivamente a tela TFT pela Coluna 21 (sob a ponte física do resistor R_SCK 47Ω entre T22 e T19).',
  },
  {
    id: 'TR_SPI_SCK_IN',
    netId: 'NET_SCK_RAW',
    netName: 'SPI_SCK_RAW (Pino 13 K17 → Corredor Direito Col 28.0 → Entrada R_SCK 47Ω em T22)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    pointsGrid: [
      { col: 17, row: 11 },   // Teensy Pino 13 SCK (K17)
      { col: 17, row: 14.0 }, // Faixa intermediária concêntrica do corredor direito
      { col: 28.0, row: 14.0 },
      { col: 28.0, row: 18.5 },
      { col: 22, row: 18.5 },
      { col: 22, row: 20 },   // R_SCK_IN (T22 — o resistor de 47Ω salta por cima da Coluna 21 até T19!)
    ],
    description:
      'Clock SPI SCK (Pino 13) saindo pelo corredor central direito até a entrada do resistor R_SCK (47Ω em T22).',
  },
  {
    id: 'TR_SPI_SCK_OUT',
    netId: 'NET_SCK_DAMP',
    netName: 'SPI_SCK_DAMPED (Saída 47Ω T19 → Desce Reto Vertical → Dock TFT Pino 8 Z19)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    pointsGrid: [
      { col: 19, row: 20 },
      { col: 19, row: 26 },
    ],
    description: 'Saída amortecida do SCK (T19) descendo reto pela Coluna 19 até Z19, flanqueada por GND_TFT em Z18 e Z20.',
  },
  {
    id: 'TR_GND_TFT_STAR',
    netId: 'NET_GND_TFT',
    netName: 'GND_TFT Dedicado (K18 → Corredor Blindado Col 28.9 → Col 23.0 → Pinos Guarda Z20, Z18 e Z16)',
    domain: 'GND_TFT',
    widthMm: 1.15,
    pointsGrid: [
      { col: 18, row: 11 },   // Teensy Top-Mid GND (K18, colado ao Pino 13 SCK!)
      { col: 18, row: 13.0 }, // Faixa superior concêntrica do corredor direito
      { col: 28.9, row: 13.0 },
      { col: 28.9, row: 19.3 },
      { col: 23.0, row: 19.3 }, // Desce pela Coluna 23.0 (abaixo e à direita de T22=Col 22!)
      { col: 23.0, row: 26.85 },
      { col: 20, row: 26.85 },
      { col: 20, row: 26 },   // J_TFT_EDGE Pino 9 (Z20 — GND_TFT)
      { col: 20, row: 23 },   // C_TFT- (W20)
      { col: 20, row: 26.85 },
      { col: 18, row: 26.85 },
      { col: 18, row: 26 },   // J_TFT_EDGE Pino 7 (Z18 — Blindagem entre SCK e MOSI)
      { col: 18, row: 26.85 },
      { col: 16, row: 26.85 },
      { col: 16, row: 26 },   // J_TFT_EDGE Pino 5 (Z16 — Blindagem entre MOSI e CS)
    ],
    isGuardTrack: true,
    description:
      'Terra exclusivo da Tela TFT (pino K18): acompanha o SCK como blindagem, desce pela Coluna 23.0 e alimenta por baixo C_TFT- (W20) e os 3 pinos GND do dock da tela (Z20, Z18 e Z16).',
  },

  // =========================================================================
  // 3. ZONA MIDI TRS P2 NA FACE NORTE (B31..B33) + OPTOACOPLADOR 6N138 (J32..M35)
  // =========================================================================
  {
    id: 'TR_MIDI_RING_IN',
    netId: 'NET_MIDI_RING_RAW',
    netName: 'MIDI_RING (Jack P2 Face Norte B31 → Desce Reto → R_220R_IN em D31)',
    domain: 'MIDI_OPT',
    widthMm: 1.0,
    pointsGrid: [
      { col: 31, row: 2 }, // J_MIDI_EDGE RING na Face Norte (B31)
      { col: 31, row: 4 }, // R_220R_IN (D31)
    ],
    description: 'Saída direta do pino RING (B31 na Face Norte) para o resistor limitador de 220Ω (D31).',
  },
  {
    id: 'TR_MIDI_ANODE',
    netId: 'NET_MIDI_ANODE',
    netName: 'MIDI_ANODE (Saída R_220R G31 → Desce Col 31 → Entra Horizontal no 6N138 Pino 2 K32)',
    domain: 'MIDI_OPT',
    widthMm: 1.0,
    pointsGrid: [
      { col: 31, row: 7 },  // R_220R_OUT (G31)
      { col: 31, row: 11 }, // Desce pela Coluna 31 (por fora do Pino 1 J32!)
      { col: 32, row: 11 }, // 6N138 Pino 2 Anodo (K32)
    ],
    description: 'Saída do resistor de 220Ω descendo pela Coluna 31 e entrando horizontalmente no Pino 2 (K32) do 6N138.',
  },
  {
    id: 'TR_MIDI_TIP',
    netId: 'NET_MIDI_TIP',
    netName: 'MIDI_TIP (Jack P2 Face Norte B32 → Canal Central Col 33.5 → 6N138 Pino 3 L32)',
    domain: 'MIDI_OPT',
    widthMm: 1.0,
    pointsGrid: [
      { col: 32, row: 2 },    // J_MIDI_EDGE TIP na Face Norte (B32)
      { col: 32, row: 8.2 },
      { col: 33.5, row: 8.2 }, // Entra pelo canal interno livre entre as colunas 32 e 35 do DIP-8!
      { col: 33.5, row: 12 },
      { col: 32, row: 12 },   // 6N138 Pino 3 Catodo (L32)
    ],
    description: 'Pino TIP (B32 na Face Norte) descendo pelo canal central livre do soquete DIP-8 (Col 33.5) direto até o Pino 3 (L32) sem cruzar nenhuma trilha.',
  },
  {
    id: 'TR_MIDI_VE',
    netId: 'NET_6N_VE',
    netName: '6N138_VE (6N138 Pino 7 K35 → Sai Horizontal p/ Direita → R_4K7_A em K36)',
    domain: 'MIDI_OPT',
    widthMm: 0.95,
    pointsGrid: [
      { col: 35, row: 11 }, // 6N138 Pino 7 (K35)
      { col: 36, row: 11 }, // R_4K7_A (K36)
    ],
    description: 'Conexão horizontal curta do Pino 7 (Base) do 6N138 ao resistor de 4.7kΩ em K36.',
  },
  {
    id: 'TR_MIDI_RX1',
    netId: 'NET_MIDI_RX1',
    netName: 'MIDI_RX1_VO (R_470R_VO G37 → 6N138 Pino 6 L35 → Faixa Externa Sul → Teensy Pino 0 Q05)',
    domain: 'MIDI_OPT',
    widthMm: 0.9,
    pointsGrid: [
      { col: 37, row: 7 },     // R_470R_VO (G37)
      { col: 37.2, row: 7 },
      { col: 37.2, row: 12 },
      { col: 35, row: 12 },    // 6N138 Pino 6 VO (L35)
      { col: 37.2, row: 12 },
      { col: 37.2, row: 26.8 },
      { col: 35.8, row: 28.55 }, // Contorna o furo MOUNT_BR com ampla folga!
      { col: 3.4, row: 28.55 },  // Contorna o furo MOUNT_BL com ampla folga!
      { col: 2.6, row: 26.8 },
      { col: 2.6, row: 15.6 },   // Sobe por fora de Z04 e Q04 até o corredor interno!
      { col: 5, row: 15.6 },
      { col: 5, row: 17 },       // Teensy Pino 0 RX1 (Q05)
    ],
    description:
      'Sinal MIDI isolado (Pino 6 VO): une R_470Ω (G37) ao Pino 6 (L35), segue pela faixa externa sul (Linha 28.55) e entra por cima no Pino 0 (RX1 em Q05) da Teensy sem cruzar o GND_DIG.',
  },

  // =========================================================================
  // 4. TERRA DIGITAL (GND_DIG) E CONECTORES DE EXPANSÃO (J_I2C & J_MUX)
  // =========================================================================
  {
    id: 'TR_GND_DIG_STAR',
    netId: 'NET_GND_DIG',
    netName: 'GND_DIG (Teensy Q04 → J_MUX Z04 → Faixa Sul 27.95 → 6N138 Pino 5 M35 e R_4.7kΩ N36)',
    domain: 'GND_DIG',
    widthMm: 0.95,
    pointsGrid: [
      { col: 4, row: 17 },    // Teensy Bottom-Left GND (Q04)
      { col: 4, row: 26 },    // J_MUX GND (Z04)
      { col: 4, row: 27.95 },
      { col: 35, row: 27.95 }, // Segue reto pela Linha 27.95 (abaixo do Cartucho Danilo Kosky e acima de TR_MIDI_RX1!)
      { col: 35, row: 14 },
      { col: 36, row: 14 },   // R_4K7_GND (N36)
      { col: 35, row: 14 },
      { col: 35, row: 13 },   // 6N138 Pino 5 GND (M35)
    ],
    description:
      'Terra digital (Q04): desce reto ao dock dos faders (Z04) e segue na Linha 27.95 até o Pino 5 do 6N138 (M35) e R_4.7kΩ (N36) sem tocar em GND_AUDIO nem em GND_TFT.',
  },
  {
    id: 'TR_I2C_INTA',
    netId: 'NET_I2C_INTA',
    netName: 'I2C_INTA (Pino 22 K08 → Sobe Col 8 → Linha 7.8 sob R_BCK e R_LCK → Col 23 → J_I2C B23)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 8, row: 11 },  // Teensy Pino 22 (K08)
      { col: 8, row: 7.8 }, // Sobe reto na Coluna 8 até a Linha 7.8 (abaixo de Linha 7.0 e acima de Linha 8.5!)
      { col: 23, row: 7.8 },
      { col: 23, row: 2 },  // J_I2C Pino 1 (B23 — INTA)
    ],
    description: 'Pino 22 (INTA) subindo reto na Coluna 8 e passando na Linha 7.8 sob os resistores R_BCK e R_LCK direto até B23.',
  },
  {
    id: 'TR_I2C_SCL',
    netId: 'NET_I2C_SCL',
    netName: 'I2C_SCL0 (Pino 19 K11 → Linha 8.5 → Col 24 → J_I2C B24)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 11, row: 11 }, // Teensy Pino 19 (K11)
      { col: 11, row: 8.5 },
      { col: 24, row: 8.5 },
      { col: 24, row: 2 },  // J_I2C Pino 2 (B24 — SCL0)
    ],
    description: 'Clock I2C (Pino 19 SCL0) subindo pela Linha 8.5 direto para B24.',
  },
  {
    id: 'TR_I2C_SDA',
    netId: 'NET_I2C_SDA',
    netName: 'I2C_SDA0 (Pino 18 K12 → Linha 9.2 → Col 25 → J_I2C B25)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 12, row: 11 }, // Teensy Pino 18 (K12)
      { col: 12, row: 9.2 },
      { col: 25, row: 9.2 },
      { col: 25, row: 2 },  // J_I2C Pino 3 (B25 — SDA0)
    ],
    description: 'Dados I2C (Pino 18 SDA0) subindo pela Linha 9.2 direto para B25.',
  },
  {
    id: 'TR_MUX_S0',
    netId: 'NET_MUX_S0',
    netName: 'MUX_S0 (Pino 2 Q07 → Desce p/ Dock Faders Z05)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 7, row: 17 },
      { col: 7, row: 20.2 },
      { col: 5, row: 20.2 },
      { col: 5, row: 26 },
    ],
    description: 'Seleção S0 (Pino 2) descendo direto para Z05.',
  },
  {
    id: 'TR_MUX_S1',
    netId: 'NET_MUX_S1',
    netName: 'MUX_S1 (Pino 3 Q08 → Desce p/ Dock Faders Z06)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 8, row: 17 },
      { col: 8, row: 21.1 },
      { col: 6, row: 21.1 },
      { col: 6, row: 26 },
    ],
    description: 'Seleção S1 (Pino 3) descendo direto para Z06.',
  },
  {
    id: 'TR_MUX_S2',
    netId: 'NET_MUX_S2',
    netName: 'MUX_S2 (Pino 4 Q09 → Desce p/ Dock Faders Z07)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 9, row: 17 },
      { col: 9, row: 22.0 },
      { col: 7, row: 22.0 },
      { col: 7, row: 26 },
    ],
    description: 'Seleção S2 (Pino 4) descendo direto para Z07.',
  },
  {
    id: 'TR_MUX_S3',
    netId: 'NET_MUX_S3',
    netName: 'MUX_S3 (Pino 5 Q10 → Desce p/ Dock Faders Z08)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 10, row: 17 },
      { col: 10, row: 22.9 },
      { col: 8, row: 22.9 },
      { col: 8, row: 26 },
    ],
    description: 'Seleção S3 (Pino 5) descendo direto para Z08.',
  },
  {
    id: 'TR_MUX_SIG',
    netId: 'NET_MUX_SIG',
    netName: 'MUX_SIG_A0 (Pino 14 K16 → Sobe Linha 9.9 → Contorno Externo Col 29.8 → Col 24.0 → Linha 27.4 → Dock Faders Z09)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    pointsGrid: [
      { col: 16, row: 11 },   // Teensy Pino 14 A0 (K16)
      { col: 16, row: 9.9 },  // Sobe para a Linha 9.9 (acima da fileira superior da Teensy!)
      { col: 29.8, row: 9.9 },
      { col: 29.8, row: 20.1 }, // Contorna por fora de Col 28.9 (TR_GND_TFT_STAR)
      { col: 24.0, row: 20.1 }, // Desce pela Coluna 24.0 (entre Col 23.0 e o Cartucho Danilo Kosky!)
      { col: 24.0, row: 27.4 },
      { col: 9, row: 27.4 },
      { col: 9, row: 26 },    // J_MUX Pino 6 (Z09)
    ],
    description: 'Sinal analógico dos faders (Pino 14 / A0) subindo para a Linha 9.9 e contornando por fora pela Coluna 29.8 e Coluna 24.0 até Z09 com zero cruzamentos.',
  },
];

// ===========================================================================
// VERIFICADOR MATEMÁTICO DRC (DESIGN RULE CHECK — GEOMETRIA COMPUTACIONAL)
// Garante matematicamente:
// 1. ZERO cruzamentos entre quaisquer segmentos de trilha de redes diferentes
// 2. ZERO colisões de qualquer trilha com ilhas (pads) de outras redes
// 3. ZERO invasão da área do Cartucho de Autoria "Danilo Kosky"
// ===========================================================================

export interface DrcReport {
  passed: boolean;
  traceIntersections: string[];
  padCollisions: string[];
  cartoucheCollisions: string[];
}

function distPointToSegmentMm(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function orient(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function onSegment(ax: number, ay: number, bx: number, by: number, px: number, py: number): boolean {
  return (
    px >= Math.min(ax, bx) - 1e-6 &&
    px <= Math.max(ax, bx) + 1e-6 &&
    py >= Math.min(ay, by) - 1e-6 &&
    py <= Math.max(ay, by) + 1e-6
  );
}

function segmentsIntersectOrTouchMm(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  minClearanceMm: number
): boolean {
  const o1 = orient(ax, ay, bx, by, cx, cy);
  const o2 = orient(ax, ay, bx, by, dx, dy);
  const o3 = orient(cx, cy, dx, dy, ax, ay);
  const o4 = orient(cx, cy, dx, dy, bx, by);

  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) {
    return true;
  }
  if (Math.abs(o1) < 1e-6 && onSegment(ax, ay, bx, by, cx, cy)) return true;
  if (Math.abs(o2) < 1e-6 && onSegment(ax, ay, bx, by, dx, dy)) return true;
  if (Math.abs(o3) < 1e-6 && onSegment(cx, cy, dx, dy, ax, ay)) return true;
  if (Math.abs(o4) < 1e-6 && onSegment(cx, cy, dx, dy, bx, by)) return true;

  const d1 = distPointToSegmentMm(ax, ay, cx, cy, dx, dy);
  const d2 = distPointToSegmentMm(bx, by, cx, cy, dx, dy);
  const d3 = distPointToSegmentMm(cx, cy, ax, ay, bx, by);
  const d4 = distPointToSegmentMm(dx, dy, ax, ay, bx, by);
  return Math.min(d1, d2, d3, d4) < minClearanceMm;
}

export function validatePcbDrc(): DrcReport {
  const pads = buildPcbPads();
  const traceIntersections: string[] = [];
  const padCollisions: string[] = [];
  const cartoucheCollisions: string[] = [];

  interface SegmentMm {
    traceId: string;
    netId: string;
    widthMm: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }

  const segments: SegmentMm[] = [];
  for (const tr of PCB_TRACES) {
    if (tr.isTopWireJumper) continue;
    for (let i = 0; i < tr.pointsGrid.length - 1; i++) {
      const p1 = gridToMm(tr.pointsGrid[i].col, tr.pointsGrid[i].row);
      const p2 = gridToMm(tr.pointsGrid[i + 1].col, tr.pointsGrid[i + 1].row);
      segments.push({
        traceId: tr.id,
        netId: tr.netId,
        widthMm: tr.widthMm,
        x1: p1.xMm,
        y1: p1.yMm,
        x2: p2.xMm,
        y2: p2.yMm,
      });
    }
  }

  // 1. Verifica cruzamento ou proximidade excessiva entre todos os pares de segmentos de redes distintas
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      const s1 = segments[i];
      const s2 = segments[j];
      if (s1.netId === s2.netId) continue;

      const minCenterDistMm = (s1.widthMm + s2.widthMm) / 2 + 0.35;
      if (segmentsIntersectOrTouchMm(s1.x1, s1.y1, s1.x2, s1.y2, s2.x1, s2.y1, s2.x2, s2.y2, minCenterDistMm)) {
        traceIntersections.push(`${s1.traceId} (${s1.netId}) cruza/encosta em ${s2.traceId} (${s2.netId})`);
      }
    }
  }

  // 2. Verifica se alguma trilha encosta em qualquer pad (ilha) de outra rede ou furo M3
  const mountingHoles = [
    { id: 'MOUNT_TL', xMm: 3.0, yMm: 3.0, rMm: 1.8 },
    { id: 'MOUNT_TR', xMm: 97.0, yMm: 3.0, rMm: 1.8 },
    { id: 'MOUNT_BL', xMm: 3.0, yMm: 72.0, rMm: 1.8 },
    { id: 'MOUNT_BR', xMm: 97.0, yMm: 72.0, rMm: 1.8 },
  ];

  const cart = JP8_PCB_SPEC.authorCartouche;

  for (const seg of segments) {
    for (const pad of pads) {
      if (pad.netId === seg.netId) continue;
      const dist = distPointToSegmentMm(pad.xMm, pad.yMm, seg.x1, seg.y1, seg.x2, seg.y2);
      const minClearance = pad.outerDiameterMm / 2 + seg.widthMm / 2 + 0.22;
      if (dist < minClearance) {
        padCollisions.push(
          `${seg.traceId} (${seg.netId}) passa a ${dist.toFixed(2)}mm do pad ${pad.id} (${pad.pinLabel} @ Col ${pad.col}, Row ${pad.row})`
        );
      }
    }
    for (const hole of mountingHoles) {
      const dist = distPointToSegmentMm(hole.xMm, hole.yMm, seg.x1, seg.y1, seg.x2, seg.y2);
      if (dist < hole.rMm + seg.widthMm / 2 + 0.25) {
        padCollisions.push(`${seg.traceId} colide com furo de fixação ${hole.id}`);
      }
    }

    // 3. Verifica se algum segmento invade o Cartucho de Engenharia "Danilo Kosky"
    const segMinX = Math.min(seg.x1, seg.x2) - seg.widthMm / 2;
    const segMaxX = Math.max(seg.x1, seg.x2) + seg.widthMm / 2;
    const segMinY = Math.min(seg.y1, seg.y2) - seg.widthMm / 2;
    const segMaxY = Math.max(seg.y1, seg.y2) + seg.widthMm / 2;
    const overlapsCartouche =
      segMaxX > cart.xMm &&
      segMinX < cart.xMm + cart.widthMm &&
      segMaxY > cart.yMm &&
      segMinY < cart.yMm + cart.heightMm;
    if (overlapsCartouche) {
      cartoucheCollisions.push(`${seg.traceId} invade o cartucho de autoria Danilo Kosky`);
    }
  }

  return {
    passed: traceIntersections.length === 0 && padCollisions.length === 0 && cartoucheCollisions.length === 0,
    traceIntersections,
    padCollisions,
    cartoucheCollisions,
  };
}

/**
 * Pontes de Solda e Ligações Diretas para Placa de Circuito Universal Ilhada (Perfboard 2.54 mm)
 */
export const PERFBOARD_SOLDER_BRIDGES: PerfboardSolderBridge[] = [
  {
    id: 'PERF-01',
    netName: 'Alimentação Dedicada +3.3V_AUDIO (Contorno Coluna 03 → DAC VIN em B16 + Ponte 10Ω B18..B20)',
    domain: 'VCC_AUDIO_3V3',
    fromCoord: 'K06 (Teensy 3.3V Sup. Esq.)',
    toCoord: 'B16 (DAC VIN) + Ponte 10Ω (B18→B20) p/ B26 (J_I2C) e G35/J35 (6N138)',
    pathCoords: ['K06', 'L06→L03', 'I03→I04 (C_DAC+)', 'I03→B03→B16 (DAC VIN)→B18 (R_VDD 10Ω)', 'B20→A20→A26→B26', 'A26→A35→G35→J35'],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    instructions:
      'Contorne de K06 pela Coluna 03 passando pelo positivo C_DAC+ (I04), suba até a Linha B e siga até B16 (DAC VIN) e B18. Solde o resistor R_VDD_DIG (10Ω) de B18 para B20 e leve o +3.3V_DIG pela Linha A até B26 (J_I2C) e J35 (Pino 8 do 6N138).',
  },
  {
    id: 'PERF-02',
    netName: 'Estrela GND_AUDIO + Aterramento Direto do SCK do DAC (Borda Direita Col 18)',
    domain: 'GND_AUDIO',
    fromCoord: 'K05 (Teensy GND Sup. Esq.)',
    toCoord: 'C16 (DAC GND) + G16 (DAC SCK)',
    pathCoords: ['K05', 'I05 (C_DAC-)', 'C05→C16 (DAC GND)', 'C18→G18 (Sob R_DIN)', 'G16 (DAC SCK)'],
    wireType: 'SOLDA_TRILHA_ESTANHADA',
    instructions:
      'Suba reto de K05 por C_DAC- (I05) até a Linha C, siga até C16 (DAC GND), contorne pela Coluna 18 (passando sob o corpo do resistor R_DIN) e una a G16 (DAC SCK).',
  },
  {
    id: 'PERF-03',
    netName: 'Word Clock I2S LCK Amortecido (Resistor R_LCK 47Ω entre I10 e F10 → Linha D → D16)',
    domain: 'I2S_AUDIO',
    fromCoord: 'K10 (Teensy Pino 20 LCK)',
    toCoord: 'D16 (Dock DAC Pino 3 LCK)',
    pathCoords: ['K10→I10 (Entrada R_LCK 47Ω)', 'F10 (Saída R_LCK 47Ω)→D10', 'D16 (Vira à direita na Linha D até DAC LCK)'],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    instructions:
      'Suba 2 furos de K10 até I10, solde o resistor R_LCK (47Ω) verticalmente na Coluna 10 de I10 a F10, suba até D10 e vire 90° à direita na Linha D até D16 (DAC LCK).',
  },
  {
    id: 'PERF-04',
    netName: 'Clock I2S BCK Amortecido (Resistor R_BCK 47Ω entre I09 e F09 → Linha F → F16)',
    domain: 'I2S_AUDIO',
    fromCoord: 'K09 (Teensy Pino 21 BCK)',
    toCoord: 'F16 (Dock DAC Pino 5 BCK)',
    pathCoords: ['K09→I09 (Entrada R_BCK 47Ω)', 'F09 (Saída R_BCK 47Ω)', 'F16 (Segue reto na Linha F até DAC BCK)'],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    instructions:
      'Suba 2 furos de K09 até I09, solde o resistor R_BCK (47Ω) verticalmente na Coluna 09 de I09 a F09 e siga reto na Linha F até F16 (DAC BCK).',
  },
  {
    id: 'PERF-05',
    netName: 'Dados I2S DIN com Ponte de Resistor R_DIN (33Ω entre E19 e E17 → E16)',
    domain: 'I2S_AUDIO',
    fromCoord: 'Q12 (Teensy Pino 7 DIN)',
    toCoord: 'E16 (Dock DAC Pino 4 DIN)',
    pathCoords: ['Q12', 'N12→N02 (Corredor Esq.)', 'A03→A19 (Sob R_VDD_DIG)', 'E19 (Entrada R_DIN 33Ω)', 'E17 (Saída R_DIN 33Ω)→E16'],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    instructions:
      'Leve o Pino 7 (Q12) pela esquerda (Coluna 02) até a Linha A, siga até a Coluna 19 (passando sob R_VDD_DIG entre B18 e B20) e desça até E19. Solde o resistor R_DIN (33Ω) de E19 para E17 (saltando sobre a Coluna 18!) e una E17 a E16 (DAC DIN).',
  },
  {
    id: 'PERF-06',
    netName: 'MIDI TRS P2 na Face Norte (B31/B32) → 6N138 (K32/L32) Alinhado com P2 do DAC',
    domain: 'MIDI_OPT',
    fromCoord: 'B31 (RING) & B32 (TIP) na Face Norte',
    toCoord: 'K32 (6N138 Pino 2) & L32 (6N138 Pino 3)',
    pathCoords: ['B31→D31 (R_220Ω)→G31→K31→K32 (Pino 2)', 'B32→H32→H33→L33→L32 (Pino 3 pelo canal interno)'],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    instructions:
      'Com o jack P2 TRS MIDI na Face Norte (B31..B33, alinhado na mesma face traseira do P2 do DAC): desça B31 pelo resistor de 220Ω (D31..G31) pela Coluna 31 até K32 (Pino 2), e desça B32 pelo canal central do DIP-8 (Coluna 33) até L32 (Pino 3).',
  },
  {
    id: 'PERF-07',
    netName: 'Descida Reta Paralela da Tela TFT: RST (Col 13), DC (Col 14) e CS (Col 15)',
    domain: 'SPI_TFT',
    fromCoord: 'Q13 (RST), Q14 (DC), Q15 (CS)',
    toCoord: 'Z13 (RST), Z14 (DC), Z15 (CS)',
    pathCoords: ['Q13→Z13 (Coluna 13 Reta)', 'Q14→Z14 (Coluna 14 Reta)', 'Q15→Z15 (Coluna 15 Reta)'],
    wireType: 'SOLDA_TRILHA_ESTANHADA',
    instructions:
      'Desça 3 trilhas retas verticais paralelas nas Colunas 13, 14 e 15 ligando Q13→Z13, Q14→Z14 e Q15→Z15 com zero cruzamento.',
  },
  {
    id: 'PERF-08',
    netName: 'Dados SPI MOSI Amortecido com Resistor 33Ω (Q16 → T17..W17 → Z17)',
    domain: 'SPI_TFT',
    fromCoord: 'Q16 (Teensy Pino 11 MOSI)',
    toCoord: 'Z17 (Pino 6 Dock Borda TFT)',
    pathCoords: ['Q16', 'T17 (Entrada R_MOSI 33Ω)', 'W17 (Saída R_MOSI 33Ω)', 'Z17 (Dock TFT SDI)'],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    instructions:
      'Desça de Q16 (Pino 11) para T17, solde o resistor R_MOSI (33Ω) entre T17 e W17, e siga reto até Z17 (flanqueado por terras de blindagem em Z16 e Z18).',
  },
  {
    id: 'PERF-09',
    netName: 'Alimentação Exclusiva +3.3V_TFT (Q18 → Capacitor W21 → Z21) & Ponte R_SCK 47Ω (T22 → T19 → Z19)',
    domain: 'SPI_TFT',
    fromCoord: 'Q18 (3.3V) & K17 (Pino 13 SCK)',
    toCoord: 'Z21 (+3.3V_TFT) & Z19 (SCK_OUT)',
    pathCoords: ['Q18→R21→W21(C_TFT+)→Z21', 'K17→N17→N29→S22→T22(R_SCK 47Ω)→T19→Z19'],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    instructions:
      'Desça o +3.3V_TFT pela Coluna 21 até W21 e Z21. Traga o Pino 13 (SCK) pelo corredor central até T22 e solde o resistor R_SCK (47Ω) de T22 a T19 (saltando sobre a Coluna 21!) e desça reto pela Coluna 19 até Z19.',
  },
  {
    id: 'PERF-10',
    netName: 'Estrela GND_TFT Exclusiva + 3 Pinos de Blindagem (Z16, Z18 e Z20)',
    domain: 'GND_TFT',
    fromCoord: 'K18 (Teensy GND Sup. Central ao lado do Pino 13)',
    toCoord: 'Z20 (GND_TFT) + Z18 (Blindagem SCK/MOSI) + Z16 (Blindagem MOSI/CS)',
    pathCoords: ['K18', 'M18→M30 (Corredor Blindado)', 'S30→S23→AA23 (Coluna 23)', 'AA20→Z20+W20', 'AA18→Z18', 'AA16→Z16'],
    wireType: 'TRILHA_GUARDA_GND',
    instructions:
      'Puxe o terra exclusivo da tela de K18 paralelo ao SCK pelo corredor central, desça pela Coluna 23 (deixando o canto inferior direito livre) até a linha inferior AA e alimente por baixo Z20 (GND_TFT + W20), Z18 e Z16.',
  },
];

/**
 * Tabela de Pinagem do Dock de Borda (J_TFT_EDGE · Z12..Z21) ordenada sem cruzamentos
 */
export interface TftDockCableMapping {
  dockPinNumber: number;
  dockCoord: string;
  signalName: string;
  tftPinName: string;
  cableGrouping: string;
  antiInterferenceRole: string;
}

export const TFT_EDGE_DOCK_CABLE_MAP: TftDockCableMapping[] = [
  {
    dockPinNumber: 1,
    dockCoord: 'Z12',
    signalName: 'NC (SDO/MISO Isolado)',
    tftPinName: 'Pino 9 (SDO) NÃO CONECTAR!',
    cableGrouping: 'Isolado (Sem Fio)',
    antiInterferenceRole: 'Elimina definitivamente o retorno de ruído na linha MISO',
  },
  {
    dockPinNumber: 2,
    dockCoord: 'Z13',
    signalName: 'TFT_RESET (Direto Pino 8)',
    tftPinName: 'Pino 4 (RESET)',
    cableGrouping: 'Grupo Controle Estático',
    antiInterferenceRole: 'Desce reto da Coluna 13 (Q13→Z13) sem cruzar nenhuma trilha',
  },
  {
    dockPinNumber: 3,
    dockCoord: 'Z14',
    signalName: 'TFT_DC (Direto Pino 9)',
    tftPinName: 'Pino 5 (DC / RS)',
    cableGrouping: 'Grupo Controle Estático',
    antiInterferenceRole: 'Desce reto da Coluna 14 (Q14→Z14) sem cruzar nenhuma trilha',
  },
  {
    dockPinNumber: 4,
    dockCoord: 'Z15',
    signalName: 'TFT_CS (Direto Pino 10)',
    tftPinName: 'Pino 3 (CS)',
    cableGrouping: 'Grupo Controle Estático',
    antiInterferenceRole: 'Desce reto da Coluna 15 (Q15→Z15) sem cruzar nenhuma trilha',
  },
  {
    dockPinNumber: 5,
    dockCoord: 'Z16',
    signalName: 'GND_TFT (Blindagem #1)',
    tftPinName: 'Barreira GND entre CS/DC e MOSI',
    cableGrouping: 'Par Trançado Dados (MOSI + GND)',
    antiInterferenceRole: 'Impede que o sinal MOSI induza pulsos falsos nos pinos CS e DC',
  },
  {
    dockPinNumber: 6,
    dockCoord: 'Z17',
    signalName: 'SPI_SDI / MOSI (c/ 33Ω)',
    tftPinName: 'Pino 6 (SDI / MOSI)',
    cableGrouping: 'Par Trançado Dados (MOSI + GND)',
    antiInterferenceRole: 'Amortecido por resistor de 33Ω (T17..W17) e flanqueado por GND em Z16 e Z18',
  },
  {
    dockPinNumber: 7,
    dockCoord: 'Z18',
    signalName: 'GND_TFT (Blindagem #2)',
    tftPinName: 'Barreira GND entre MOSI e SCK',
    cableGrouping: 'Par Trançado Clock (SCK + GND)',
    antiInterferenceRole: 'Isola 100% o clock SCK da linha de dados MOSI (trançar Z18 com Z19 até a tela!)',
  },
  {
    dockPinNumber: 8,
    dockCoord: 'Z19',
    signalName: 'SPI_SCK (c/ 47Ω em série)',
    tftPinName: 'Pino 7 (SCK Clock)',
    cableGrouping: 'Par Trançado Clock (SCK + GND)',
    antiInterferenceRole: 'Amortecido por resistor de 47Ω (T22..T19) e flanqueado por GND em Z18 e Z20',
  },
  {
    dockPinNumber: 9,
    dockCoord: 'Z20',
    signalName: 'GND_TFT (Terra Principal Tela)',
    tftPinName: 'Pino 2 (GND da Tela)',
    cableGrouping: 'Par Energia Tela (+3.3V + GND)',
    antiInterferenceRole: 'Retorno dedicado ao pino GND K18 da Teensy (100% separado do GND_AUDIO do DAC!)',
  },
  {
    dockPinNumber: 10,
    dockCoord: 'Z21',
    signalName: '+3.3V_TFT (Filtrado 47µF+100nF)',
    tftPinName: 'Pino 1 (VCC) + Pino 8 (LED)',
    cableGrouping: 'Par Energia Tela (+3.3V + GND)',
    antiInterferenceRole: 'Alimentado pelo pino 3.3V inferior (Q18) com filtro C_TFT exclusivo em W21',
  },
];

/**
 * Renderiza o Cartucho Oficial de Autoria ("Danilo Kosky") em SVG para ambas as faces da placa
 */
function renderDaniloKoskyCartoucheSvg(layerLabel: string): string {
  const c = JP8_PCB_SPEC.authorCartouche;
  const cx = (c.xMm + c.widthMm / 2).toFixed(2);
  return [
    `    <!-- Cartucho Oficial de Engenharia e Autoria: Danilo Kosky -->`,
    `    <rect x="${c.xMm}" y="${c.yMm}" width="${c.widthMm}" height="${c.heightMm}" rx="0.8" fill="#FFFFFF" stroke="#000000" stroke-width="0.55" />`,
    `    <rect x="${(c.xMm + 0.7).toFixed(2)}" y="${(c.yMm + 0.7).toFixed(2)}" width="${(c.widthMm - 1.4).toFixed(2)}" height="${(c.heightMm - 1.4).toFixed(2)}" rx="0.4" fill="none" stroke="#000000" stroke-width="0.28" />`,
    `    <line x1="${(c.xMm + 0.7).toFixed(2)}" y1="${(c.yMm + 3.1).toFixed(2)}" x2="${(c.xMm + c.widthMm - 0.7).toFixed(2)}" y2="${(c.yMm + 3.1).toFixed(2)}" stroke="#000000" stroke-width="0.25" />`,
    `    <line x1="${(c.xMm + 0.7).toFixed(2)}" y1="${(c.yMm + 8.3).toFixed(2)}" x2="${(c.xMm + c.widthMm - 0.7).toFixed(2)}" y2="${(c.yMm + 8.3).toFixed(2)}" stroke="#000000" stroke-width="0.25" />`,
    `    <text x="${cx}" y="${(c.yMm + 2.35).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.2" fill="#000000">${c.projectTitle}</text>`,
    `    <text x="${cx}" y="${(c.yMm + 6.75).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="3.0" letter-spacing="0.2" fill="#000000">${c.authorName}</text>`,
    `    <text x="${cx}" y="${(c.yMm + 9.95).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">${c.revision} · ${layerLabel}</text>`,
  ].join('\n');
}

/**
 * FACE 1 (LADO DO COBRE / BOTTOM COPPER 1:1 — 100.0mm × 75.0mm)
 * Gera o arquivo SVG 1:1 Validado por DRC para Impressão a Laser e Transferência Térmica no Cobre.
 * Inclui o Cartucho "Danilo Kosky" dentro do grupo de transformação para que, ao transferir com o ferro quente,
 * o nome "Danilo Kosky" fique gravado na direção de leitura correta no cobre real!
 */
export function generateTonerTransferSvg1to1(mirrored: boolean): string {
  const pads = buildPcbPads();
  const { widthMm, heightMm } = JP8_PCB_SPEC;

  const transformOpen = mirrored
    ? `<g transform="translate(${widthMm}, 0) scale(-1, 1)">`
    : `<g>`;

  const traceElements = PCB_TRACES.map((tr) => {
    if (tr.isTopWireJumper) return '';
    const pts = tr.pointsGrid
      .map((pt) => {
        const { xMm, yMm } = gridToMm(pt.col, pt.row);
        return `${xMm},${yMm}`;
      })
      .join(' ');
    return `    <polyline points="${pts}" fill="none" stroke="#000000" stroke-width="${tr.widthMm}" stroke-linecap="round" stroke-linejoin="round" />`;
  })
    .filter(Boolean)
    .join('\n');

  const padElements = pads
    .map((p) => {
      const rOuter = (p.outerDiameterMm / 2).toFixed(2);
      const rDrill = (p.drillMm / 2).toFixed(2);
      if (p.isSquare) {
        const half = Number(rOuter);
        return [
          `    <rect x="${(p.xMm - half).toFixed(2)}" y="${(p.yMm - half).toFixed(2)}" width="${p.outerDiameterMm}" height="${p.outerDiameterMm}" fill="#000000" />`,
          `    <circle cx="${p.xMm}" cy="${p.yMm}" r="${rDrill}" fill="#FFFFFF" />`,
        ].join('\n');
      }
      return [
        `    <circle cx="${p.xMm}" cy="${p.yMm}" r="${rOuter}" fill="#000000" />`,
        `    <circle cx="${p.xMm}" cy="${p.yMm}" r="${rDrill}" fill="#FFFFFF" />`,
      ].join('\n');
    })
    .join('\n');

  const cartoucheSvg = renderDaniloKoskyCartoucheSvg('COPPER');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}">
  <title>JP-8 Teensy 4.1 PCB Copper Mask 1:1 DRC-Verified — Danilo Kosky (${mirrored ? 'MIRRORED FOR TONER TRANSFER' : 'NORMAL VIEW'})</title>
  <rect x="0" y="0" width="${widthMm}" height="${heightMm}" fill="#FFFFFF" />
  <rect x="0.4" y="0.4" width="${(widthMm - 0.8).toFixed(1)}" height="${(heightMm - 0.8).toFixed(1)}" fill="none" stroke="#000000" stroke-width="0.5" />
  <circle cx="3.0" cy="3.0" r="1.8" fill="#000000" />
  <circle cx="3.0" cy="3.0" r="1.0" fill="#FFFFFF" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="3.0" r="1.8" fill="#000000" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="3.0" r="1.0" fill="#FFFFFF" />
  <circle cx="3.0" cy="${(heightMm - 3.0).toFixed(1)}" r="1.8" fill="#000000" />
  <circle cx="3.0" cy="${(heightMm - 3.0).toFixed(1)}" r="1.0" fill="#FFFFFF" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="${(heightMm - 3.0).toFixed(1)}" r="1.8" fill="#000000" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="${(heightMm - 3.0).toFixed(1)}" r="1.0" fill="#FFFFFF" />

  ${transformOpen}
${traceElements}
${padElements}
    <rect x="23.0" y="34.5" width="10" height="2.4" fill="#FFFFFF" stroke="#000000" stroke-width="0.3" />
    <text x="28.0" y="36.2" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.35" fill="#000000">10.0 mm</text>
${cartoucheSvg}
  </g>
</svg>`;
}

/**
 * FACE 2 (LADO DOS COMPONENTES / TOP SILKSCREEN & COMPONENT PLACEMENT 1:1 — 100.0mm × 75.0mm)
 * Gera a máscara 1:1 do OUTRO LADO da placa (onde os componentes são instalados):
 * - Quando `mirroredForIronTransfer = true`: sai espelhada para impressão a laser e transferência com ferro quente
 *   no lado isolante (fenolite/fibra liso) da placa!
 * - Quando `mirroredForIronTransfer = false`: sai na leitura normal 1:1 como mapa de instalação dos componentes!
 * Exibe a proporção real 1:1 do DAC GY-PCM5102A (32.0×17.0mm), os dois conectores P2 (DAC LINE OUT e MIDI TRS IN)
 * alinhados na Face Norte, todos os resistores/capacitores e o Cartucho "Danilo Kosky".
 */
export function generateTopSilkscreenSvg1to1(mirroredForIronTransfer: boolean): string {
  const pads = buildPcbPads();
  const { widthMm, heightMm } = JP8_PCB_SPEC;

  const transformOpen = mirroredForIronTransfer
    ? `<g transform="translate(${widthMm}, 0) scale(-1, 1)">`
    : `<g>`;

  // Furos guia de 0.9mm para alinhamento perfeito contra a luz com a face do cobre
  const drillGuides = pads
    .map((p) => {
      if (p.isSquare) {
        return `    <rect x="${(p.xMm - 0.65).toFixed(2)}" y="${(p.yMm - 0.65).toFixed(2)}" width="1.3" height="1.3" fill="none" stroke="#000000" stroke-width="0.22" />`;
      }
      return `    <circle cx="${p.xMm}" cy="${p.yMm}" r="0.55" fill="none" stroke="#000000" stroke-width="0.2" />`;
    })
    .join('\n');

  // Contorno em escala real 1:1 do DAC GY-PCM5102A (32.0 mm × 17.0 mm): Col 3.5..16.1, Row 1.5..8.2
  const dacTopLeft = gridToMm(3.5, 1.5);
  const dacBotRight = gridToMm(16.1, 8.2);
  const dacW = (dacBotRight.xMm - dacTopLeft.xMm).toFixed(2); // 32.00 mm (Escala Real 1:1!)
  const dacH = (dacBotRight.yMm - dacTopLeft.yMm).toFixed(2); // 17.02 mm (Escala Real 1:1!)
  const dacP2Center = gridToMm(5.5, 1.5);
  const dacDockX = gridToMm(16, 2).xMm;

  const midiTopLeft = gridToMm(30.5, 1.5);
  const midiBotRight = gridToMm(33.5, 5.0);
  const midiW = (midiBotRight.xMm - midiTopLeft.xMm).toFixed(2);
  const midiH = (midiBotRight.yMm - midiTopLeft.yMm).toFixed(2);
  const midiP2Center = gridToMm(32.0, 1.5);

  const teensyTL = gridToMm(3.6, 10.5);
  const teensyBR = gridToMm(27.4, 17.5);

  const optoTL = gridToMm(31.6, 9.6);
  const optoBR = gridToMm(35.4, 13.4);

  const tftDockTL = gridToMm(11.5, 25.4);
  const tftDockBR = gridToMm(21.5, 26.6);

  const muxDockTL = gridToMm(3.5, 25.4);
  const muxDockBR = gridToMm(9.5, 26.6);

  const i2cDockTL = gridToMm(22.5, 1.4);
  const i2cDockBR = gridToMm(26.5, 2.6);

  // Desenho dos resistores e capacitores THT no lado dos componentes
  const passiveOutline = (
    c1: number,
    r1: number,
    c2: number,
    r2: number,
    label: string,
    yOffsetMm = 0
  ): string => {
    const p1 = gridToMm(c1, r1);
    const p2 = gridToMm(c2, r2);
    const mx = ((p1.xMm + p2.xMm) / 2).toFixed(2);
    const my = ((p1.yMm + p2.yMm) / 2 + yOffsetMm).toFixed(2);
    return [
      `    <line x1="${p1.xMm}" y1="${p1.yMm}" x2="${p2.xMm}" y2="${p2.yMm}" stroke="#000000" stroke-width="0.45" stroke-dasharray="0.8,0.5" />`,
      `    <rect x="${(Number(mx) - 2.3).toFixed(2)}" y="${(Number(my) - 1.05).toFixed(2)}" width="4.6" height="2.1" rx="0.4" fill="#FFFFFF" stroke="#000000" stroke-width="0.32" />`,
      `    <text x="${mx}" y="${(Number(my) + 0.42).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.1" fill="#000000">${label}</text>`,
    ].join('\n');
  };

  const passivesSvg = [
    passiveOutline(18, 2, 20, 2, '10Ω VDD'),
    passiveOutline(19, 5, 17, 5, 'R_DIN 33Ω'),
    passiveOutline(9, 9, 9, 6, '47Ω BCK', -1.25),
    passiveOutline(10, 9, 10, 6, '47Ω LCK', 1.25),
    passiveOutline(4, 9, 5, 9, 'C_DAC'),
    passiveOutline(17, 20, 17, 23, '33Ω MOSI'),
    passiveOutline(22, 20, 19, 20, 'R_SCK 47Ω'),
    passiveOutline(20, 23, 21, 23, 'C_TFT'),
    passiveOutline(31, 4, 31, 7, '220Ω'),
    passiveOutline(35, 7, 37, 7, '470Ω'),
    passiveOutline(36, 11, 36, 14, '4.7kΩ'),
  ].join('\n');

  const cartoucheSvg = renderDaniloKoskyCartoucheSvg('TOP SILK');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}">
  <title>JP-8 Teensy 4.1 Top Component Silkscreen 1:1 — Danilo Kosky (${mirroredForIronTransfer ? 'MIRRORED FOR IRON TRANSFER ON TOP SIDE' : 'NORMAL TOP COMPONENT VIEW'})</title>
  <rect x="0" y="0" width="${widthMm}" height="${heightMm}" fill="#FFFFFF" />
  <rect x="0.4" y="0.4" width="${(widthMm - 0.8).toFixed(1)}" height="${(heightMm - 0.8).toFixed(1)}" fill="none" stroke="#000000" stroke-width="0.5" />
  <circle cx="3.0" cy="3.0" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />
  <circle cx="3.0" cy="3.0" r="1.0" fill="none" stroke="#000000" stroke-width="0.25" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="3.0" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="3.0" r="1.0" fill="none" stroke="#000000" stroke-width="0.25" />
  <circle cx="3.0" cy="${(heightMm - 3.0).toFixed(1)}" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />
  <circle cx="3.0" cy="${(heightMm - 3.0).toFixed(1)}" r="1.0" fill="none" stroke="#000000" stroke-width="0.25" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="${(heightMm - 3.0).toFixed(1)}" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />
  <circle cx="${(widthMm - 3.0).toFixed(1)}" cy="${(heightMm - 3.0).toFixed(1)}" r="1.0" fill="none" stroke="#000000" stroke-width="0.25" />

  ${transformOpen}
${drillGuides}

    <!-- 1. Contorno Escala Real 1:1 do Módulo DAC GY-PCM5102A (32.0 mm × 17.0 mm) + Bocal P2 na Face Norte -->
    <rect x="${dacTopLeft.xMm}" y="${dacTopLeft.yMm}" width="${dacW}" height="${dacH}" rx="0.8" fill="none" stroke="#000000" stroke-width="0.55" />
    <!-- Dock Fêmea Vertical de 6 pinos na borda direita do DAC (Coluna 16 · B16..G16) -->
    <rect x="${(dacDockX - 1.1).toFixed(2)}" y="${(dacTopLeft.yMm + 0.5).toFixed(2)}" width="2.2" height="${(Number(dacH) - 1.0).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.38" />
    <!-- Bocal Cilíndrico do Jack P2 3.5mm (LINE OUT) do DAC no topo-esquerdo apontando para a Face Norte -->
    <rect x="${(dacP2Center.xMm - 3.1).toFixed(2)}" y="${(dacTopLeft.yMm + 0.2).toFixed(2)}" width="6.2" height="5.8" fill="none" stroke="#000000" stroke-width="0.38" />
    <rect x="${(dacP2Center.xMm - 2.0).toFixed(2)}" y="0.4" width="4.0" height="${(dacTopLeft.yMm - 0.2).toFixed(2)}" fill="#000000" />
    <text x="${(dacTopLeft.xMm + Number(dacW) / 2 - 1.2).toFixed(2)}" y="${(dacTopLeft.yMm + 8.6).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="1.95" fill="#000000">GY-PCM5102A DAC (1:1)</text>
    <text x="${(dacTopLeft.xMm + Number(dacW) / 2 - 1.2).toFixed(2)}" y="${(dacTopLeft.yMm + 11.0).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.35" fill="#000000">32.0mm × 17.0mm (1.26×0.67in)</text>
    <text x="${(dacTopLeft.xMm + Number(dacW) / 2 - 1.2).toFixed(2)}" y="${(dacTopLeft.yMm + 13.8).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="800" font-size="1.3" fill="#000000">▲ P2 LINE OUT (FACE NORTE)</text>
    <text x="${(dacDockX - 1.6).toFixed(2)}" y="${gridToMm(16, 2).yMm + 0.4}" text-anchor="end" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">VIN</text>
    <text x="${(dacDockX - 1.6).toFixed(2)}" y="${gridToMm(16, 3).yMm + 0.4}" text-anchor="end" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">GND</text>
    <text x="${(dacDockX - 1.6).toFixed(2)}" y="${gridToMm(16, 4).yMm + 0.4}" text-anchor="end" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">LCK</text>
    <text x="${(dacDockX - 1.6).toFixed(2)}" y="${gridToMm(16, 5).yMm + 0.4}" text-anchor="end" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">DIN</text>
    <text x="${(dacDockX - 1.6).toFixed(2)}" y="${gridToMm(16, 6).yMm + 0.4}" text-anchor="end" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">BCK</text>
    <text x="${(dacDockX - 1.6).toFixed(2)}" y="${gridToMm(16, 7).yMm + 0.4}" text-anchor="end" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">SCK</text>

    <!-- 2. Contorno do Jack / Dock P2 TRS MIDI IN Alinhado na Mesma Face Norte (B31..B33) -->
    <rect x="${midiTopLeft.xMm}" y="${midiTopLeft.yMm}" width="${midiW}" height="${midiH}" rx="0.6" fill="none" stroke="#000000" stroke-width="0.45" />
    <rect x="${(midiP2Center.xMm - 2.0).toFixed(2)}" y="0.4" width="4.0" height="${(midiTopLeft.yMm - 0.2).toFixed(2)}" fill="#000000" />
    <text x="${midiP2Center.xMm}" y="${(midiTopLeft.yMm + 5.8).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="800" font-size="1.35" fill="#000000">▲ P2 TRS MIDI IN</text>
    <text x="${midiP2Center.xMm}" y="${(midiTopLeft.yMm + 7.5).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.15" fill="#000000">(FACE NORTE · B31..B33)</text>

    <!-- 3. Contorno Escala Real 1:1 da Teensy 4.1 (K04..Q27 · 61.0 mm × 17.8 mm) -->
    <rect x="${teensyTL.xMm}" y="${teensyTL.yMm}" width="${(teensyBR.xMm - teensyTL.xMm).toFixed(2)}" height="${(teensyBR.yMm - teensyTL.yMm).toFixed(2)}" rx="0.8" fill="none" stroke="#000000" stroke-width="0.55" />
    <rect x="${(teensyTL.xMm - 1.2).toFixed(2)}" y="${(teensyTL.yMm + 4.8).toFixed(2)}" width="3.4" height="8.2" fill="none" stroke="#000000" stroke-width="0.4" />
    <text x="${((teensyTL.xMm + teensyBR.xMm) / 2).toFixed(2)}" y="${((teensyTL.yMm + teensyBR.yMm) / 2 - 0.4).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="2.3" fill="#000000">PJRC TEENSY 4.1 (2×24 FEMALE DOCK)</text>
    <text x="${((teensyTL.xMm + teensyBR.xMm) / 2).toFixed(2)}" y="${((teensyTL.yMm + teensyBR.yMm) / 2 + 2.0).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.35" fill="#000000">◄ USB (COL 04) · STAR-GROUND: K05(AUD) / K18(TFT) / Q04(DIG)</text>

    <!-- 4. Contorno do Optoacoplador 6N138 (DIP-8 · J32..M35) -->
    <rect x="${optoTL.xMm}" y="${optoTL.yMm}" width="${(optoBR.xMm - optoTL.xMm).toFixed(2)}" height="${(optoBR.yMm - optoTL.yMm).toFixed(2)}" rx="0.4" fill="none" stroke="#000000" stroke-width="0.45" />
    <text x="${((optoTL.xMm + optoBR.xMm) / 2).toFixed(2)}" y="${((optoTL.yMm + optoBR.yMm) / 2 + 0.5).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="800" font-size="1.6" fill="#000000">6N138</text>

    <!-- 5. Contorno do Dock de Borda da Tela TFT 2.8" ILI9341 (Z12..Z21 · Face Sul) -->
    <rect x="${tftDockTL.xMm}" y="${tftDockTL.yMm}" width="${(tftDockBR.xMm - tftDockTL.xMm).toFixed(2)}" height="${(tftDockBR.yMm - tftDockTL.yMm).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.5" />
    <text x="${((tftDockTL.xMm + tftDockBR.xMm) / 2).toFixed(2)}" y="${(tftDockTL.yMm - 0.9).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="800" font-size="1.3" fill="#000000">▼ J_TFT_EDGE (Z12..Z21 · TELA TFT 10P)</text>

    <!-- 6. Contornos de J_MUX (Z04..Z09) e J_I2C (B23..B26) -->
    <rect x="${muxDockTL.xMm}" y="${muxDockTL.yMm}" width="${(muxDockBR.xMm - muxDockTL.xMm).toFixed(2)}" height="${(muxDockBR.yMm - muxDockTL.yMm).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.45" />
    <text x="${((muxDockTL.xMm + muxDockBR.xMm) / 2).toFixed(2)}" y="${(muxDockTL.yMm - 0.9).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.2" fill="#000000">▼ J_MUX (Z04..Z09)</text>

    <rect x="${i2cDockTL.xMm}" y="${i2cDockTL.yMm}" width="${(i2cDockBR.xMm - i2cDockTL.xMm).toFixed(2)}" height="${(i2cDockBR.yMm - i2cDockTL.yMm).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.45" />
    <text x="${((i2cDockTL.xMm + i2cDockBR.xMm) / 2).toFixed(2)}" y="${(i2cDockBR.yMm + 1.8).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.2" fill="#000000">▲ J_I2C (B23..B26)</text>

    <!-- 7. Resistores e Capacitores THT -->
${passivesSvg}

    <!-- 8. Cartucho Oficial Danilo Kosky na Face dos Componentes -->
${cartoucheSvg}
  </g>
</svg>`;
}
