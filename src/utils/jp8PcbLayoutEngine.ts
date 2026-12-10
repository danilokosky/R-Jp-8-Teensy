/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Motor de Layout Físico 1:1 Validado por DRC (Revisão v4.0 — Placa Universal Verde 57×74 Furos · Roteamento Monolítico Rígido Moldado em Cabo CAT6 Azul 24 AWG · Zero Chicotes)
 * Dimensões Reais da Placa Universal: 150.0 mm × 200.0 mm · Passo 2.54 mm (57 Colunas [A..Z, A..Z, A..E] × 74 Linhas [001..074])
 *
 * Arquitetura Física Monolítica (Sem Chicotes — Todos os Componentes Encaixados na Própria Placa 57×74):
 * 1. ZONA SUPERIOR TRASEIRA (Linhas 001..012 — Conectores P2 Apontando para o Norte / Traseira do Dispositivo):
 *    - DAC Roxo GY-PCM5102A (32.0×17.0 mm = 12.6×6.7 furos) nas Colunas 8.4..21.0 (Linhas 001.5..008.2), com bocal P2 3.5mm
 *      LINE OUT na Coluna 10.5 (Linha 001.5) apontando para o NORTE.
 *    - Inclui todos os aterramentos definitivos do DAC na placa: SCK (C21-L007) → GND_AUDIO, GND (C21-L003) → Estrela GND_AUDIO (C18-L016),
 *      barra auxiliar inferior (Linha 008): Furo 1 FLT (C11-L008), Furo 2 DEMP (C12-L008), Furo 4 FMT (C14-L008) e Furo 6 AGND (C16-L008)
 *      aterrados no GND_AUDIO (elimina ruído de rádio/estática) + Furo 3 XSMT (C13-L008) unido ao Furo 5 A3V3 (C15-L008, +3.3V) para destravar o Soft-Mute!
 *    - Jack P2 3.5mm TRS MIDI IN Tipo-A (Launchkey MK4) na Linha 002 (Colunas 38..40), apontando para o NORTE alinhado com o P2 do DAC,
 *      alimentando o optoacoplador rápido 6N138 (Colunas 39..42, Linhas 009..012) com R_220Ω, R_4.7kΩ (Pino 7→GND_DIG) e Pull-up R_470Ω (+3.3V→Pino 6 VO→Teensy Pino 0 RX1).
 * 2. ZONA SUPERIOR-CENTRAL (Linhas 016..022 — Teensy 4.1 Disposta na Horizontal):
 *    - Teensy 4.1 (2×24 pinos = 24 colunas × 7 linhas, 61.0×17.8 mm) na horizontal nas Colunas 17..40, Fileira Superior = Linha 016 e Fileira Inferior = Linha 022.
 * 3. ZONA INFERIOR-CENTRAL (Linhas 034..054 — Tela TFT 2.8" ILI9341 Disposta na Horizontal / Paisagem, Sem Chicotes):
 *    - Tela TFT 2.8" SPI ILI9341 (86.0×50.0 mm = 33.8×19.7 furos) disposta na HORIZONTAL (parte mais longa na horizontal, Colunas 12.0..45.8, Linhas 034.0..053.7),
 *      plugada diretamente no soquete fêmea on-board J_TFT_EDGE (Linha 034, Colunas 25..34) logo abaixo da Teensy 4.1, com resistores de amortecimento
 *      R_SCK (47Ω) e R_MOSI (33Ω) para 16 MHz Turbo (30-45 FPS) e pino SDO/MISO isolado (NC).
 * 4. ROTEAMENTO SIMULANDO PLACA IMPRESSA COM CONDUTORES RÍGIDOS DOBRÁVEIS 24 AWG DE CABO DE REDE CAT6 AZUL:
 *    - Fios sólidos de cobre 24 AWG (0.51 mm) extraídos de cabo Ethernet CAT6 Azul dobrados a 90° rente à superfície da placa universal 57×74.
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

export type Cat6WireColorId =
  | 'CAT6_BLUE_SOLID'
  | 'CAT6_WHITE_BLUE'
  | 'CAT6_ORANGE_SOLID'
  | 'CAT6_WHITE_ORANGE'
  | 'CAT6_GREEN_SOLID'
  | 'CAT6_WHITE_GREEN'
  | 'CAT6_BROWN_SOLID'
  | 'CAT6_WHITE_BROWN'
  | 'CAT6_BARE_COPPER_24AWG';

export interface Cat6WireSpec {
  colorId: Cat6WireColorId;
  pairNumber: 1 | 2 | 3 | 4 | 0;
  labelPt: string;
  jacketHex: string;
  stripeHex?: string;
  awgGauge: string;
  usageRole: string;
}

export const CAT6_WIRE_PALETTE: Record<Cat6WireColorId, Cat6WireSpec> = {
  CAT6_BLUE_SOLID: {
    colorId: 'CAT6_BLUE_SOLID',
    pairNumber: 1,
    labelPt: 'Par 1 CAT6 — Azul Sólido (24 AWG Rígido)',
    jacketHex: '#2563eb',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Clocks de Alta Frequência (I2S BCK Pino 21 → DAC BCK & SPI SCK Pino 13 → 47Ω → TFT SCK)',
  },
  CAT6_WHITE_BLUE: {
    colorId: 'CAT6_WHITE_BLUE',
    pairNumber: 1,
    labelPt: 'Par 1 CAT6 — Branco/Azul (24 AWG Rígido)',
    jacketHex: '#e2e8f0',
    stripeHex: '#2563eb',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Aterramentos Dedicados em Estrela (GND_AUDIO Star → DAC GND/SCK/FMT/FLT/DEMP & GND_TFT Star → Tela TFT)',
  },
  CAT6_ORANGE_SOLID: {
    colorId: 'CAT6_ORANGE_SOLID',
    pairNumber: 2,
    labelPt: 'Par 2 CAT6 — Laranja Sólido (24 AWG Rígido)',
    jacketHex: '#ea580c',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Alimentação +3.3V Filtrada (+3.3V_AUDIO → DAC VIN & XSMT H3L Unmute, +3.3V_TFT → Tela VCC/LED, +3.3V_DIG → 6N138)',
  },
  CAT6_WHITE_ORANGE: {
    colorId: 'CAT6_WHITE_ORANGE',
    pairNumber: 2,
    labelPt: 'Par 2 CAT6 — Branco/Laranja (24 AWG Rígido)',
    jacketHex: '#fff7ed',
    stripeHex: '#ea580c',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Dados Seriais Rápidos (I2S DIN Pino 7 → 33Ω → DAC DIN & SPI MOSI Pino 11 → 33Ω → TFT SDI)',
  },
  CAT6_GREEN_SOLID: {
    colorId: 'CAT6_GREEN_SOLID',
    pairNumber: 3,
    labelPt: 'Par 3 CAT6 — Verde Sólido (24 AWG Rígido)',
    jacketHex: '#16a34a',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Word Clock I2S (Pino 20 LCK → 47Ω → DAC LCK) & Comandos Blindados TFT (CS Pino 10, DC Pino 9, RST Pino 8)',
  },
  CAT6_WHITE_GREEN: {
    colorId: 'CAT6_WHITE_GREEN',
    pairNumber: 3,
    labelPt: 'Par 3 CAT6 — Branco/Verde (24 AWG Rígido)',
    jacketHex: '#f0fdf4',
    stripeHex: '#16a34a',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Expansão Painel Etapa 2 (Barramento I2C SCL0/SDA0/INTA & Multiplexador Faders S0..S3/A0)',
  },
  CAT6_BROWN_SOLID: {
    colorId: 'CAT6_BROWN_SOLID',
    pairNumber: 4,
    labelPt: 'Par 4 CAT6 — Marrom Sólido (24 AWG Rígido)',
    jacketHex: '#92400e',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Sinal MIDI TRS P2 (Anel RING → 220Ω → 6N138 Pino 2 Anodo & Saída 6N138 Pino 6 VO + Pull-up 470Ω → Teensy Pino 0 RX1)',
  },
  CAT6_WHITE_BROWN: {
    colorId: 'CAT6_WHITE_BROWN',
    pairNumber: 4,
    labelPt: 'Par 4 CAT6 — Branco/Marrom (24 AWG Rígido)',
    jacketHex: '#fafaf9',
    stripeHex: '#92400e',
    awgGauge: '24 AWG (0.51mm Cobre Rígido)',
    usageRole: 'Retorno Óptico MIDI (Ponta TIP P2 → 6N138 Pino 3 Catodo & Estrela GND_DIG → 6N138 Pino 5 / R_4.7kΩ)',
  },
  CAT6_BARE_COPPER_24AWG: {
    colorId: 'CAT6_BARE_COPPER_24AWG',
    pairNumber: 0,
    labelPt: 'Cobre Rígido Nu 24 AWG (Desencapado do CAT6 Azul)',
    jacketHex: '#f59e0b',
    awgGauge: '24 AWG Nu Estanhado (0.51mm)',
    usageRole: 'Pontes Curtas de Aterramento no Verso (SCK↔GND, FLT/DEMP/FMT↔AGND e Guardas GND)',
  },
};

export interface PcbPad {
  id: string;
  componentId: string;
  pinLabel: string;
  netId: string;
  col: number; // 1..57 (passo 2.54 mm)
  row: number; // 1..74 (001..074, passo 2.54 mm)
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
  cat6ColorId?: Cat6WireColorId;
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
  cat6ColorId?: Cat6WireColorId;
  cutLengthMm?: number;
  instructions: string;
}

export interface PcbPassiveComponentSpec {
  id: string;
  designator: string;
  valueLabel: string;
  fullTitle: string;
  kind: 'RESISTOR_1_4W' | 'CAPACITOR_DECOUPLING';
  orientation: 'VERTICAL' | 'HORIZONTAL';
  col1: number;
  row1: number;
  pin1Role: string;
  col2: number;
  row2: number;
  pin2Role: string;
  holeSpanCount: number;
  colorBandsHex: [string, string, string, string];
  colorBandsPt: string;
  domain: SignalDomain;
  calloutOffsetMm: { dx: number; dy: number };
  purpose: string;
}

export const PCB_PASSIVE_COMPONENTS: PcbPassiveComponentSpec[] = [
  {
    id: 'PAS_R_BCK',
    designator: 'R_BCK',
    valueLabel: '47 Ω',
    fullTitle: 'R_BCK (47 Ω) — Amortecedor Bit Clock I2S (Vertical · Coluna 21)',
    kind: 'RESISTOR_1_4W',
    orientation: 'VERTICAL',
    col1: 21,
    row1: 13,
    pin1Role: 'Perna Inferior (Entrada): C21-L013 ← vem do Pino 21 BCK (C22-L016)',
    col2: 21,
    row2: 10,
    pin2Role: 'Perna Superior (Saída): C21-L010 → sobe p/ DAC BCK (C21-L006)',
    holeSpanCount: 3,
    colorBandsHex: ['#facc15', '#a855f7', '#18181b', '#eab308'],
    colorBandsPt: 'Amarelo · Violeta · Preto · Ouro (47 Ω 5%)',
    domain: 'I2S_AUDIO',
    calloutOffsetMm: { dx: -5.2, dy: -0.4 },
    purpose: 'Elimina overshoot e ringing de RF no Bit Clock I2S (2.82 MHz) antes de entrar no DAC GY-PCM5102A.',
  },
  {
    id: 'PAS_R_LCK',
    designator: 'R_LCK',
    valueLabel: '47 Ω',
    fullTitle: 'R_LCK (47 Ω) — Amortecedor Word Clock I2S (Vertical · Coluna 23)',
    kind: 'RESISTOR_1_4W',
    orientation: 'VERTICAL',
    col1: 23,
    row1: 13,
    pin1Role: 'Perna Inferior (Entrada): C23-L013 ← sobe reto do Pino 20 LCK (C23-L016)',
    col2: 23,
    row2: 10,
    pin2Role: 'Perna Superior (Saída): C23-L010 → sobe reto na Col 23 p/ DAC LCK (C21-L004)',
    holeSpanCount: 3,
    colorBandsHex: ['#facc15', '#a855f7', '#18181b', '#eab308'],
    colorBandsPt: 'Amarelo · Violeta · Preto · Ouro (47 Ω 5%)',
    domain: 'I2S_AUDIO',
    calloutOffsetMm: { dx: 5.4, dy: -0.4 },
    purpose: 'Amortece as bordas do Word Clock I2S (44.1 kHz) em linha reta na Coluna 23 (separado de R_BCK pela Coluna 22 livre).',
  },
  {
    id: 'PAS_R_DIN',
    designator: 'R_DIN',
    valueLabel: '33 Ω',
    fullTitle: 'R_DIN (33 Ω) — Amortecedor Dados I2S DIN (Horizontal · Linha 005)',
    kind: 'RESISTOR_1_4W',
    orientation: 'HORIZONTAL',
    col1: 25,
    row1: 5,
    pin1Role: 'Perna Direita (Entrada): C25-L005 ← vem do Pino 7 DIN (C25-L022)',
    col2: 22,
    row2: 5,
    pin2Role: 'Perna Esquerda (Saída): C22-L005 → entra direto no DAC DIN (C21-L005)',
    holeSpanCount: 3,
    colorBandsHex: ['#f97316', '#f97316', '#18181b', '#eab308'],
    colorBandsPt: 'Laranja · Laranja · Preto · Ouro (33 Ω 5%)',
    domain: 'I2S_AUDIO',
    calloutOffsetMm: { dx: 5.8, dy: 0 },
    purpose: 'Amortece o fluxo serial PCM de 32-bit e faz a ponte física superior na Linha 005 sobre a trilha LCK da Coluna 23.',
  },
  {
    id: 'PAS_R_VDD',
    designator: 'R_VDD',
    valueLabel: '10 Ω',
    fullTitle: 'R_VDD (10 Ω) — Filtro RC de Desacoplamento +3.3V_AUDIO → +3.3V_DIG (Horizontal · Linha 002)',
    kind: 'RESISTOR_1_4W',
    orientation: 'HORIZONTAL',
    col1: 23,
    row1: 2,
    pin1Role: 'Perna Esquerda (Entrada): C23-L002 ← +3.3V_AUDIO do DAC VIN (C21-L002)',
    col2: 26,
    row2: 2,
    pin2Role: 'Perna Direita (Saída): C26-L002 → +3.3V_DIG p/ J_I2C e Optoacoplador 6N138',
    holeSpanCount: 3,
    colorBandsHex: ['#92400e', '#18181b', '#18181b', '#eab308'],
    colorBandsPt: 'Marrom · Preto · Preto · Ouro (10 Ω 5%)',
    domain: 'VCC_AUDIO_3V3',
    calloutOffsetMm: { dx: 0, dy: 2.2 },
    purpose: 'Isola o barramento +3.3V analógico do DAC contra picos de corrente digital do barramento I2C e do 6N138.',
  },
  {
    id: 'PAS_C_DAC',
    designator: 'C_DAC',
    valueLabel: '10µF+100nF',
    fullTitle: 'C_DAC (10µF // 100nF) — Filtro Estrela Analógica do DAC (Horizontal · Linha 012)',
    kind: 'CAPACITOR_DECOUPLING',
    orientation: 'HORIZONTAL',
    col1: 17,
    row1: 12,
    pin1Role: 'Perna Esquerda (+): C17-L012 (+3.3V_AUDIO / XSMT)',
    col2: 18,
    row2: 12,
    pin2Role: 'Perna Direita (-): C18-L012 (Estrela GND_AUDIO)',
    holeSpanCount: 1,
    colorBandsHex: ['#0284c7', '#38bdf8', '#0284c7', '#e2e8f0'],
    colorBandsPt: 'Capacitor Radial Passo 2.54mm (1 Furo)',
    domain: 'VCC_AUDIO_3V3',
    calloutOffsetMm: { dx: -5.2, dy: 0 },
    purpose: 'Reserva local de energia limpa e filtro de alta frequência na entrada da estrela GND_AUDIO do DAC.',
  },
  {
    id: 'PAS_R_MOSI',
    designator: 'R_MOSI',
    valueLabel: '33 Ω',
    fullTitle: 'R_MOSI (33 Ω) — Amortecedor Dados SPI MOSI da Tela TFT (Vertical · Coluna 30)',
    kind: 'RESISTOR_1_4W',
    orientation: 'VERTICAL',
    col1: 30,
    row1: 25,
    pin1Role: 'Perna Superior (Entrada): C30-L025 ← vem do Pino 11 MOSI (C29-L022)',
    col2: 30,
    row2: 28,
    pin2Role: 'Perna Inferior (Saída): C30-L028 → desce reto na Col 30 p/ TFT SDI (C30-L034)',
    holeSpanCount: 3,
    colorBandsHex: ['#f97316', '#f97316', '#18181b', '#eab308'],
    colorBandsPt: 'Laranja · Laranja · Preto · Ouro (33 Ω 5%)',
    domain: 'SPI_TFT',
    calloutOffsetMm: { dx: -5.4, dy: 0 },
    purpose: 'Amortece as transições de 16 MHz da linha de dados SPI SDI/MOSI em descida reta para o soquete da tela horizontal.',
  },
  {
    id: 'PAS_R_SCK',
    designator: 'R_SCK',
    valueLabel: '47 Ω',
    fullTitle: 'R_SCK (47 Ω) — Amortecedor Clock SPI 16 MHz da Tela TFT (Horizontal · Linha 026)',
    kind: 'RESISTOR_1_4W',
    orientation: 'HORIZONTAL',
    col1: 35,
    row1: 26,
    pin1Role: 'Perna Direita (Entrada): C35-L026 ← vem do Pino 13 SCK (C30-L016)',
    col2: 32,
    row2: 26,
    pin2Role: 'Perna Esquerda (Saída): C32-L026 → desce reto na Col 32 p/ TFT SCK (C32-L034)',
    holeSpanCount: 3,
    colorBandsHex: ['#facc15', '#a855f7', '#18181b', '#eab308'],
    colorBandsPt: 'Amarelo · Violeta · Preto · Ouro (47 Ω 5%)',
    domain: 'SPI_TFT',
    calloutOffsetMm: { dx: 5.6, dy: 0 },
    purpose: 'Elimina reflexões de onda e emissão EMI do clock SPI de 16 MHz e salta por cima do barramento +3.3V_TFT na Coluna 34.',
  },
  {
    id: 'PAS_C_TFT',
    designator: 'C_TFT',
    valueLabel: '47µF+100nF',
    fullTitle: 'C_TFT (47µF // 100nF) — Desacoplamento Exclusivo da Tela TFT (Horizontal · Linha 030)',
    kind: 'CAPACITOR_DECOUPLING',
    orientation: 'HORIZONTAL',
    col1: 33,
    row1: 30,
    pin1Role: 'Perna Esquerda (-): C33-L030 (Estrela GND_TFT)',
    col2: 34,
    row2: 30,
    pin2Role: 'Perna Direita (+): C34-L030 (+3.3V_TFT Exclusivo)',
    holeSpanCount: 1,
    colorBandsHex: ['#059669', '#34d399', '#059669', '#e2e8f0'],
    colorBandsPt: 'Capacitor Radial Passo 2.54mm (1 Furo)',
    domain: 'VCC_TFT_3V3',
    calloutOffsetMm: { dx: 5.4, dy: 0 },
    purpose: 'Absorve os surtos de corrente de 16 MHz do controlador ILI9341 e do backlight LED junto ao soquete da tela.',
  },
  {
    id: 'PAS_R_MIDI220',
    designator: 'R_220Ω',
    valueLabel: '220 Ω',
    fullTitle: 'R_MIDI_220 (220 Ω) — Limitador de Corrente Entrada MIDI TRS (Vertical · Coluna 38)',
    kind: 'RESISTOR_1_4W',
    orientation: 'VERTICAL',
    col1: 38,
    row1: 4,
    pin1Role: 'Perna Superior (Entrada): C38-L004 ← desce reto do P2 TRS RING (C38-L002)',
    col2: 38,
    row2: 7,
    pin2Role: 'Perna Inferior (Saída): C38-L007 → desce p/ 6N138 Pino 2 Anodo (C39-L010)',
    holeSpanCount: 3,
    colorBandsHex: ['#ef4444', '#ef4444', '#92400e', '#eab308'],
    colorBandsPt: 'Vermelho · Vermelho · Marrom · Ouro (220 Ω 5%)',
    domain: 'MIDI_OPT',
    calloutOffsetMm: { dx: -4.8, dy: 0 },
    purpose: 'Limita a corrente de loop óptico MIDI padrão (5 mA) no LED infravermelho interno do optoacoplador 6N138.',
  },
  {
    id: 'PAS_R_MIDI470',
    designator: 'R_470Ω',
    valueLabel: '470 Ω',
    fullTitle: 'R_MIDI_470 (470 Ω) — Pull-Up Rápido 3.3V Saída MIDI RX1 (Horizontal · Linha 006)',
    kind: 'RESISTOR_1_4W',
    orientation: 'HORIZONTAL',
    col1: 42,
    row1: 6,
    pin1Role: 'Perna Esquerda (+3.3V): C42-L006 ← barramento +3.3V_DIG',
    col2: 44,
    row2: 6,
    pin2Role: 'Perna Direita (VO RX1): C44-L006 → 6N138 Pino 6 (C42-L011) e Teensy Pino 0 (C18-L022)',
    holeSpanCount: 2,
    colorBandsHex: ['#facc15', '#a855f7', '#92400e', '#eab308'],
    colorBandsPt: 'Amarelo · Violeta · Marrom · Ouro (470 Ω 5%)',
    domain: 'MIDI_OPT',
    calloutOffsetMm: { dx: 0, dy: -2.2 },
    purpose: 'Garante subida rápida (< 200 ns) em 31.250 bps na saída coletor-aberto (Pino 6 VO) do 6N138 para o Pino 0 (RX1).',
  },
  {
    id: 'PAS_R_MIDI4K7',
    designator: 'R_4.7kΩ',
    valueLabel: '4.7 kΩ',
    fullTitle: 'R_MIDI_4K7 (4.7 kΩ) — Descarga de Base Pino 7 VE do 6N138 (Vertical · Coluna 43)',
    kind: 'RESISTOR_1_4W',
    orientation: 'VERTICAL',
    col1: 43,
    row1: 10,
    pin1Role: 'Perna Superior (Base VE): C43-L010 ← vem do 6N138 Pino 7 (C42-L010)',
    col2: 43,
    row2: 13,
    pin2Role: 'Perna Inferior (GND_DIG): C43-L013 → liga ao GND_DIG (C42-L012)',
    holeSpanCount: 3,
    colorBandsHex: ['#facc15', '#a855f7', '#ef4444', '#eab308'],
    colorBandsPt: 'Amarelo · Violeta · Vermelho · Ouro (4.7 kΩ 5%)',
    domain: 'MIDI_OPT',
    calloutOffsetMm: { dx: 5.0, dy: 0 },
    purpose: 'Descarrega a capacitância de base do fotodarlington do 6N138 (Pino 7 → GND_DIG), evitando notas MIDI presas.',
  },
];

export interface PcbBoardSpec {
  widthMm: number;
  heightMm: number;
  pitchMm: number;
  cols: number;
  rows: number;
  originOffsetXMm: number;
  originOffsetYMm: number;
  boardPhotoPath: string;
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
  widthMm: 150.0,
  heightMm: 200.0,
  pitchMm: 2.54,
  cols: 57,
  rows: 74,
  originOffsetXMm: 3.88,
  originOffsetYMm: 7.29,
  boardPhotoPath: '/assets/aistudio/20261207_200843_90e45f31.jpg',
  authorCartouche: {
    authorName: 'Danilo Kosky',
    projectTitle: 'JP-8 HARDWARE SYNTH · TEENSY 4.1 (57×74 CAT6)',
    revision: 'REV 4.0 · 57×74 MONOLÍTICA CAT6',
    xMm: 102.0,
    yMm: 168.0,
    widthMm: 41.0,
    heightMm: 15.0,
  },
};

/**
 * Converte coordenada de grade (Coluna 1..57, Linha 1..74 — aceita frações de canal entre furos) para mm
 */
export function gridToMm(col: number, row: number): { xMm: number; yMm: number } {
  const xMm = Number((JP8_PCB_SPEC.originOffsetXMm + (col - 1) * JP8_PCB_SPEC.pitchMm).toFixed(2));
  const yMm = Number((JP8_PCB_SPEC.originOffsetYMm + (row - 1) * JP8_PCB_SPEC.pitchMm).toFixed(2));
  return { xMm, yMm };
}

/**
 * Converte número da coluna (1..57) para a letra impressa na serigrafia da placa verde 57×74 (A..Z, A..Z, A..E)
 */
export function colToSilkscreenLetter(col: number): string {
  const c = Math.max(1, Math.min(57, Math.round(col)));
  const zeroBased = (c - 1) % 26;
  return String.fromCharCode(65 + zeroBased);
}

/**
 * Converte número da linha (1..74) para o código de 3 dígitos impresso na borda direita da placa verde (001..074)
 */
export function rowToSilkscreenNumber(row: number): string {
  return String(Math.max(1, Math.min(74, Math.round(row)))).padStart(3, '0');
}

/**
 * Mantém compatibilidade com código legado que converte índice em letra alfabética
 */
export function rowToPerfboardLetter(row: number): string {
  const r = Math.round(row);
  if (r <= 26) {
    return String.fromCharCode(64 + r);
  }
  if (r <= 52) {
    return 'A' + String.fromCharCode(64 + (r - 26));
  }
  return 'B' + String.fromCharCode(64 + (r - 52));
}

/**
 * Formata coordenada exata na matriz 57×74: ex. "C18-L016" (Coluna 18 / Linha 016)
 */
export function formatGridCoord(col: number, row: number): string {
  const c = Math.round(col);
  const r = Math.round(row);
  return `C${String(c).padStart(2, '0')}-L${String(r).padStart(3, '0')}`;
}

/**
 * Calcula o comprimento físico de corte (em mm) de um cabo rígido CAT6 24 AWG dobrado a 90° ao longo dos pontos da grade
 * (inclui +8.0 mm para as duas pontas verticais de 4.0 mm que atravessam os furos para soldagem no verso)
 */
export function calculateCat6WireCutLengthMm(pointsGrid: Array<{ col: number; row: number }>): number {
  let pathMm = 0;
  for (let i = 0; i < pointsGrid.length - 1; i++) {
    const p1 = gridToMm(pointsGrid[i].col, pointsGrid[i].row);
    const p2 = gridToMm(pointsGrid[i + 1].col, pointsGrid[i + 1].row);
    pathMm += Math.hypot(p2.xMm - p1.xMm, p2.yMm - p1.yMm);
  }
  return Number((pathMm + 8.0).toFixed(1));
}

/**
 * Componentes Físicos da Placa 57×74 Furos — 100% Monolítica Sem Chicotes:
 * - Topo (Linhas 001..012): DAC GY-PCM5102A + P2 TRS MIDI IN + 6N138 (ambos P2 apontando para o NORTE / atrás do dispositivo)
 * - Meio-Superior (Linhas 016..022): Teensy 4.1 na HORIZONTAL (Colunas 17..40)
 * - Meio-Inferior (Linhas 034..054): Tela TFT 2.8" ILI9341 na HORIZONTAL (Colunas 12..45.8, plugada direto na placa sem chicotes)
 */
export const PCB_COMPONENTS: PcbComponentFootprint[] = [
  {
    id: 'U1_TEENSY41',
    title: 'U1: Teensy 4.1 na Horizontal (Dock Duplo Fêmea 2×24 Pinos · 61.0×17.8 mm)',
    subtitle: 'Posicionada Mais Acima na Horizontal (Linhas 016 e 022 · Colunas 17..40)',
    packageType: 'DIP-48-WIDE HORIZONTAL (24 colunas × 7 linhas / 61.0×17.8 mm)',
    colStart: 17,
    rowStart: 16,
    colEnd: 40,
    rowEnd: 22,
    bodyColStart: 17,
    bodyRowStart: 16,
    bodyColEnd: 40,
    bodyRowEnd: 22,
    domain: 'I2S_AUDIO',
    mountingStyle: 'FEMALE_DOCK_DIRECT',
    assemblyNotes:
      'Soldar 2 barras de soquete fêmea de 24 pinos na horizontal: Fileira Superior na Linha 016 (Colunas 17 a 40) e Fileira Inferior na Linha 022 (Colunas 17 a 40). Conector Micro-USB voltado para a esquerda (Coluna 17). Pinos I2S (20, 21) ficam na Linha 016 apontando direto para o DAC acima; Pinos SPI TFT (8, 9, 10, 11, 13) apontam direto para a Tela TFT horizontal abaixo!',
  },
  {
    id: 'J_DAC_PCM5102A',
    title: 'J_DAC: Módulo DAC Roxo GY-PCM5102A no Topo Traseiro (Escala 1:1 · 32.0×17.0 mm + Aterramentos Completos)',
    subtitle: 'Dock Vertical 6 Pinos (Coluna 21 · Linhas 002..007) + Barra Inferior 6 Pinos Aterramentos/XSMT (Linha 008 · Colunas 11..16) + P2 LINE OUT na Face Norte',
    packageType: 'GY-PCM5102A-1:1 (32.0mm × 17.0mm / 12.6×6.7 furos)',
    colStart: 11,
    rowStart: 2,
    colEnd: 21,
    rowEnd: 8,
    bodyColStart: 8.4,
    bodyRowStart: 1.5,
    bodyColEnd: 21.0,
    bodyRowEnd: 8.2,
    p2JackNozzle: {
      colCenter: 10.5,
      rowEdge: 1.5,
      direction: 'NORTH',
      label: 'P2 LINE OUT (TRASEIRA / NORTE)',
    },
    domain: 'I2S_AUDIO',
    mountingStyle: 'FEMALE_DOCK_DIRECT',
    assemblyNotes:
      'Posicionado no topo superior-esquerdo com o conector P2 LINE OUT apontando para trás (Face Norte, Linha 001.5). Dock principal de 6 pinos na Coluna 21: L002=VIN(+3.3V), L003=GND_AUDIO, L004=LCK(Pino 20 via 47Ω), L005=DIN(Pino 7 via 33Ω), L006=BCK(Pino 21 via 47Ω), L007=SCK(aterrado direto no GND_AUDIO p/ PLL interna!). Barra auxiliar na Linha 008 (Colunas 11..16): aterra FLT(C11), DEMP(C12), FMT(C14) e AGND(C16) no GND_AUDIO e liga XSMT(C13) ao A3V3(C15, +3.3V) para destravar o Soft-Mute.',
  },
  {
    id: 'J_MIDI_EDGE',
    title: 'J_MIDI: Conector P2 3.5mm TRS MIDI IN no Topo Traseiro (Face Norte — Alinhado com o P2 do DAC)',
    subtitle: 'Jack P2 TRS Tipo-A (Launchkey MK4) na Borda Superior-Direita (Linha 002 · Colunas 38..40)',
    packageType: 'TRS-P2-3.5MM-NORTH (3 Pinos + Corpo Jack P2 na Face Norte)',
    colStart: 38,
    rowStart: 2,
    colEnd: 40,
    rowEnd: 2,
    bodyColStart: 37.5,
    bodyRowStart: 1.5,
    bodyColEnd: 40.5,
    bodyRowEnd: 5.0,
    p2JackNozzle: {
      colCenter: 39.0,
      rowEdge: 1.5,
      direction: 'NORTH',
      label: 'P2 TRS MIDI IN (TRASEIRA / NORTE)',
    },
    domain: 'MIDI_OPT',
    mountingStyle: 'FEMALE_DOCK_EDGE',
    assemblyNotes:
      'Posicionado no topo superior-direito (Linha 002, Colunas 38..40) com o bocal P2 apontando para a Face Norte (atrás do dispositivo), alinhado com o P2 do DAC: C38-L002=RING (Anel → R_220Ω → 6N138 Pino 2), C39-L002=TIP (Ponta → 6N138 Pino 3), C40-L002=SLEEVE (Malha isolada / NC).',
  },
  {
    id: 'U2_6N138',
    title: 'U2: Soquete DIP-8 Optoacoplador Rápido MIDI 6N138 (Saída Pino 6 → Teensy Pino 0 RX1)',
    subtitle: 'Isolador Óptico MIDI logo abaixo do Jack P2 TRS (Linhas 009..012 · Colunas 39 e 42)',
    packageType: 'DIP-8 (7.62mm / 3 furos de largura)',
    colStart: 39,
    rowStart: 9,
    colEnd: 42,
    rowEnd: 12,
    bodyColStart: 39,
    bodyRowStart: 9,
    bodyColEnd: 42,
    bodyRowEnd: 12,
    domain: 'MIDI_OPT',
    mountingStyle: 'DIP_SOCKET',
    assemblyNotes:
      'Pino 2 (C39-L010) recebe RING via R_220Ω; Pino 3 (C39-L011) recebe TIP pelo canal interno (Col 40.5); Pino 5 (C42-L012) vai ao GND_DIG; Pino 6 VO (C42-L011) recebe Pull-up R_470Ω (+3.3V) e segue via cabo rígido CAT6 Marrom até o Pino 0 (RX1 em C18-L022) da Teensy; Pino 7 VE (C42-L010) liga ao GND_DIG via R_4.7kΩ; Pino 8 (C42-L009) recebe +3.3V_DIG.',
  },
  {
    id: 'J_TFT_EDGE',
    title: 'J_TFT_DIRECT: Tela TFT 2.8" SPI ILI9341 na Horizontal (86.0×50.0 mm · Encaixe Direto Sem Chicotes!)',
    subtitle: 'Soquete Fêmea On-Board 1×10 Pinos (Linha 034 · Colunas 25..34) + Corpo Horizontal da Tela (Colunas 12..45.8 · Linhas 034..053.7)',
    packageType: 'ILI9341-2.8-HORIZONTAL-DIRECT (86.0mm × 50.0mm / 33.8×19.7 furos)',
    colStart: 25,
    rowStart: 34,
    colEnd: 34,
    rowEnd: 34,
    bodyColStart: 12.0,
    bodyRowStart: 34.0,
    bodyColEnd: 45.8,
    bodyRowEnd: 53.7,
    domain: 'SPI_TFT',
    mountingStyle: 'FEMALE_DOCK_DIRECT',
    assemblyNotes:
      'Disposta na HORIZONTAL (parte longa de 86.0 mm nas Colunas 12 a 45.8, altura de 50.0 mm nas Linhas 034 a 053.7) logo abaixo da Teensy 4.1, plugada diretamente no soquete fêmea soldado na Linha 034 (Colunas 25..34) SEM NECESSIDADE DE CHICOTES! Descida reta via cabos rígidos CAT6 moldados: C25=SDO(NC Isolado), C26=RST(Pino 8), C27=DC(Pino 9), C28=CS(Pino 10), C29=GND_SHLD1, C30=MOSI(Pino 11 via 33Ω), C31=GND_SHLD2, C32=SCK(Pino 13 via 47Ω), C33=GND_TFT, C34=+3.3V_TFT(VCC+LED).',
  },
  {
    id: 'J_I2C_EDGE',
    title: 'J_I2C: Dock Fêmea Painel MCP23017 (4 Pinos · Topo Central)',
    subtitle: 'Soquete Fêmea 1×4 Pinos na Borda Superior-Central (Linha 002 · Colunas 30..33)',
    packageType: 'HDR-1x4-FEMALE-DIRECT',
    colStart: 30,
    rowStart: 2,
    colEnd: 33,
    rowEnd: 2,
    bodyColStart: 29.5,
    bodyRowStart: 1.5,
    bodyColEnd: 33.5,
    bodyRowEnd: 2.6,
    domain: 'STAGE2_CTRL',
    mountingStyle: 'FEMALE_DOCK_EDGE',
    assemblyNotes:
      'Posicionado no topo central entre o DAC e o MIDI: C30-L002=INTA(Pino 22), C31-L002=SCL0(Pino 19), C32-L002=SDA0(Pino 18), C33-L002=+3.3V_DIG.',
  },
  {
    id: 'J_MUX_EDGE',
    title: 'J_MUX: Dock Fêmea 8 Faders CD74HC4067 (6 Pinos · Abaixo da Tela TFT)',
    subtitle: 'Soquete Fêmea 1×6 Pinos na Linha 058 (Colunas 17..22)',
    packageType: 'HDR-1x6-FEMALE-DIRECT',
    colStart: 17,
    rowStart: 58,
    colEnd: 22,
    rowEnd: 58,
    bodyColStart: 16.5,
    bodyRowStart: 57.3,
    bodyColEnd: 22.5,
    bodyRowEnd: 58.7,
    domain: 'STAGE2_CTRL',
    mountingStyle: 'FEMALE_DOCK_EDGE',
    assemblyNotes:
      'Posicionado na Linha 058 (abaixo da borda inferior da Tela TFT horizontal): C17-L058=GND_DIG, C18-L058=S0(Pino 2), C19-L058=S1(Pino 3), C20-L058=S2(Pino 4), C21-L058=S3(Pino 5), C22-L058=SIG_A0(Pino 14).',
  },
  {
    id: 'PASSIVES_SI',
    title: 'Resistores de Amortecimento (47Ω/33Ω/10Ω), Rede MIDI (220Ω/470Ω/4.7kΩ) & Capacitores Star-Ground',
    subtitle: 'R_BCK(47Ω) · R_LCK(47Ω) · R_DIN(33Ω) · R_VDD(10Ω) · R_SCK(47Ω) · R_MOSI(33Ω) · R_MIDI(220Ω/470Ω/4.7kΩ) · C_DAC · C_TFT',
    packageType: 'AXIAL-THT / RADIAL-2.54MM',
    colStart: 17,
    rowStart: 2,
    colEnd: 44,
    rowEnd: 30,
    domain: 'SPI_TFT',
    mountingStyle: 'PASSIVE_THT',
    assemblyNotes:
      'Componentes passivos soldados diretamente nos furos entre os módulos com orientação clara (vertical ou horizontal): C_DAC em C17..C18-L012, R_BCK (47Ω vertical na Col 21: C21-L013→L010), R_LCK (47Ω vertical na Col 23: C23-L013→L010), R_DIN (33Ω horizontal na Linha 005: C25→C22-L005), R_VDD_DIG (10Ω horizontal na Linha 002: C23→C26-L002), R_MOSI (33Ω vertical na Col 30: C30-L025→L028), R_SCK (47Ω horizontal na Linha 026: C35→C32-L026), C_TFT em C33..C34-L030, R_220Ω (vertical na Col 38: C38-L004→L007), R_470Ω (horizontal na Linha 006: C42→C44-L006) e R_4.7kΩ (vertical na Col 43: C43-L010→L013).',
  },
];

/**
 * Constrói todos os Pads (Ilhas de Solda THT) da Placa 57×74 com coordenadas milimétricas exatas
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
  // 1. TEENSY 4.1 HORIZONTAL — FILEIRA SUPERIOR (Linha 016, Colunas 17 a 40)
  // =========================================================================
  const teensyTopPins: Array<{ col: number; label: string; net: string; domain: SignalDomain; square?: boolean }> = [
    { col: 17, label: 'VIN_5V', net: 'NET_VIN_5V', domain: 'VCC_AUDIO_3V3', square: true },
    { col: 18, label: 'GND_AUDIO_STAR', net: 'NET_GND_AUDIO', domain: 'GND_AUDIO' },
    { col: 19, label: '3V3_AUDIO_OUT', net: 'NET_AVCC', domain: 'VCC_AUDIO_3V3' },
    { col: 20, label: 'PIN23_MCLK1', net: 'NET_NC_23', domain: 'I2S_AUDIO' },
    { col: 21, label: 'PIN22_INTA', net: 'NET_I2C_INTA', domain: 'STAGE2_CTRL' },
    { col: 22, label: 'PIN21_BCLK1', net: 'NET_BCK_RAW', domain: 'I2S_AUDIO' },
    { col: 23, label: 'PIN20_LRCLK1', net: 'NET_LCK_RAW', domain: 'I2S_AUDIO' },
    { col: 24, label: 'PIN19_SCL0', net: 'NET_I2C_SCL', domain: 'STAGE2_CTRL' },
    { col: 25, label: 'PIN18_SDA0', net: 'NET_I2C_SDA', domain: 'STAGE2_CTRL' },
    { col: 26, label: 'PIN17_XSMT_3V3', net: 'NET_NC_17', domain: 'VCC_AUDIO_3V3' },
    { col: 27, label: 'PIN16_FMT_GND', net: 'NET_NC_16', domain: 'GND_AUDIO' },
    { col: 28, label: 'PIN15_A1', net: 'NET_NC_15', domain: 'STAGE2_CTRL' },
    { col: 29, label: 'PIN14_A0', net: 'NET_MUX_SIG', domain: 'STAGE2_CTRL' },
    { col: 30, label: 'PIN13_SCK', net: 'NET_SCK_RAW', domain: 'SPI_TFT' },
    { col: 31, label: 'GND_TFT_STAR', net: 'NET_GND_TFT', domain: 'GND_TFT' },
    { col: 32, label: 'PIN41_A17', net: 'NET_NC_41', domain: 'STAGE2_CTRL' },
    { col: 33, label: 'PIN40_A16', net: 'NET_NC_40', domain: 'STAGE2_CTRL' },
    { col: 34, label: 'PIN39_A15', net: 'NET_NC_39', domain: 'STAGE2_CTRL' },
    { col: 35, label: 'PIN38_A14', net: 'NET_NC_38', domain: 'STAGE2_CTRL' },
    { col: 36, label: 'PIN37_PWM', net: 'NET_NC_37', domain: 'STAGE2_CTRL' },
    { col: 37, label: 'PIN36_PWM', net: 'NET_NC_36', domain: 'STAGE2_CTRL' },
    { col: 38, label: 'PIN35_TX8', net: 'NET_NC_35', domain: 'STAGE2_CTRL' },
    { col: 39, label: 'PIN34_RX8', net: 'NET_NC_34', domain: 'STAGE2_CTRL' },
    { col: 40, label: 'PIN33_MCLK2', net: 'NET_NC_33', domain: 'STAGE2_CTRL' },
  ];

  for (const p of teensyTopPins) {
    addPad(`PAD_T41_TOP_${p.col}`, 'U1_TEENSY41', p.label, p.net, p.col, 16, p.domain, {
      isSquare: p.square,
    });
  }

  // =========================================================================
  // 2. TEENSY 4.1 HORIZONTAL — FILEIRA INFERIOR (Linha 022, Colunas 17 a 40)
  // =========================================================================
  const teensyBottomPins: Array<{ col: number; label: string; net: string; domain: SignalDomain; square?: boolean }> = [
    { col: 17, label: 'GND_DIG_STAR', net: 'NET_GND_DIG', domain: 'GND_DIG', square: true },
    { col: 18, label: 'PIN0_RX1_MIDI', net: 'NET_MIDI_RX1', domain: 'MIDI_OPT' },
    { col: 19, label: 'PIN1_TX1', net: 'NET_NC_1', domain: 'MIDI_OPT' },
    { col: 20, label: 'PIN2_MUX_S0', net: 'NET_MUX_S0', domain: 'STAGE2_CTRL' },
    { col: 21, label: 'PIN3_MUX_S1', net: 'NET_MUX_S1', domain: 'STAGE2_CTRL' },
    { col: 22, label: 'PIN4_MUX_S2', net: 'NET_MUX_S2', domain: 'STAGE2_CTRL' },
    { col: 23, label: 'PIN5_MUX_S3', net: 'NET_MUX_S3', domain: 'STAGE2_CTRL' },
    { col: 24, label: 'PIN6_OUT1D', net: 'NET_NC_6', domain: 'I2S_AUDIO' },
    { col: 25, label: 'PIN7_DIN_I2S', net: 'NET_DIN_RAW', domain: 'I2S_AUDIO' },
    { col: 26, label: 'PIN8_TFT_RST', net: 'NET_TFT_RST', domain: 'SPI_TFT' },
    { col: 27, label: 'PIN9_TFT_DC', net: 'NET_TFT_DC', domain: 'SPI_TFT' },
    { col: 28, label: 'PIN10_TFT_CS', net: 'NET_TFT_CS', domain: 'SPI_TFT' },
    { col: 29, label: 'PIN11_MOSI', net: 'NET_MOSI_RAW', domain: 'SPI_TFT' },
    { col: 30, label: 'PIN12_MISO_NC', net: 'NET_MISO_NC', domain: 'SPI_TFT' },
    { col: 31, label: '3V3_TFT_OUT', net: 'NET_TVCC', domain: 'VCC_TFT_3V3' },
    { col: 32, label: 'PIN24_A10', net: 'NET_NC_24', domain: 'STAGE2_CTRL' },
    { col: 33, label: 'PIN25_A11', net: 'NET_NC_25', domain: 'STAGE2_CTRL' },
    { col: 34, label: 'PIN26_A12', net: 'NET_NC_26', domain: 'STAGE2_CTRL' },
    { col: 35, label: 'PIN27_A13', net: 'NET_NC_27', domain: 'STAGE2_CTRL' },
    { col: 36, label: 'PIN28_RX7', net: 'NET_NC_28', domain: 'STAGE2_CTRL' },
    { col: 37, label: 'PIN29_TX7', net: 'NET_NC_29', domain: 'STAGE2_CTRL' },
    { col: 38, label: 'PIN30_CRX3', net: 'NET_NC_30', domain: 'STAGE2_CTRL' },
    { col: 39, label: 'PIN31_CTX3', net: 'NET_NC_31', domain: 'STAGE2_CTRL' },
    { col: 40, label: 'PIN32_OUT1B', net: 'NET_NC_32', domain: 'STAGE2_CTRL' },
  ];

  for (const p of teensyBottomPins) {
    addPad(`PAD_T41_BOT_${p.col}`, 'U1_TEENSY41', p.label, p.net, p.col, 22, p.domain, {
      isSquare: p.square,
    });
  }

  // =========================================================================
  // 3. DOCK VERTICAL 6 PINOS + BARRA AUXILIAR 6 PINOS DO DAC GY-PCM5102A
  //    (Coluna 21, Linhas 002..007 + Linha 008, Colunas 11..16)
  // =========================================================================
  addPad('PAD_DAC_1_VIN', 'J_DAC_PCM5102A', 'DAC_VIN_3V3', 'NET_AVCC', 21, 2, 'VCC_AUDIO_3V3', {
    isSquare: true,
    outerDiameterMm: 2.0,
    notes: 'Pino 1 (C21-L002): VIN (+3.3V_AUDIO filtrado por C_DAC)',
  });
  addPad('PAD_DAC_2_GND', 'J_DAC_PCM5102A', 'DAC_GND_AUD', 'NET_GND_AUDIO', 21, 3, 'GND_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 2 (C21-L003): GND_AUDIO dedicado em estrela do pino C18-L016 da Teensy',
  });
  addPad('PAD_DAC_3_LCK', 'J_DAC_PCM5102A', 'DAC_LCK_20', 'NET_LCK_DAMP', 21, 4, 'I2S_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 3 (C21-L004): LRCK / Word Clock amortecido por R_LCK 47Ω (C23-L013→L010→C21-L004)',
  });
  addPad('PAD_DAC_4_DIN', 'J_DAC_PCM5102A', 'DAC_DIN_7', 'NET_DIN_DAMP', 21, 5, 'I2S_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 4 (C21-L005): DIN Dados I2S (vem do Pino 7 via R_DIN 33Ω entre C25-L005 e C22-L005)',
  });
  addPad('PAD_DAC_5_BCK', 'J_DAC_PCM5102A', 'DAC_BCK_DAMP', 'NET_BCK_DAMP', 21, 6, 'I2S_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 5 (C21-L006): BCK Bit Clock amortecido por R_BCK 47Ω (C22-L013→L010→C21-L006)',
  });
  addPad('PAD_DAC_6_SCK', 'J_DAC_PCM5102A', 'DAC_SCK_GND', 'NET_GND_AUDIO', 21, 7, 'GND_AUDIO', {
    outerDiameterMm: 2.0,
    notes: 'Pino 6 (C21-L007): SCK aterrado direto no GND_AUDIO (C21-L003→Col 19.8→C21-L007) para ativar a PLL interna 3-wire',
  });

  // Barra Auxiliar Inferior da Placa Roxa GY-PCM5102A (Linha 008, Colunas 11..16: FLT, DEMP, XSMT, FMT, A3V3, AGND)
  addPad('PAD_DAC_AUX1_FLT', 'J_DAC_PCM5102A', 'DAC_H1L_FLT_GND', 'NET_GND_AUDIO', 11, 8, 'GND_AUDIO', {
    notes: 'Furo 1 Inferior DAC (C11-L008): FLT (H1L) aterrado no GND_AUDIO (Filtro Normal Latency)',
  });
  addPad('PAD_DAC_AUX2_DEMP', 'J_DAC_PCM5102A', 'DAC_H2L_DEMP_GND', 'NET_GND_AUDIO', 12, 8, 'GND_AUDIO', {
    notes: 'Furo 2 Inferior DAC (C12-L008): DEMP (H2L) aterrado no GND_AUDIO (De-Emphasis OFF)',
  });
  addPad('PAD_DAC_AUX3_XSMT', 'J_DAC_PCM5102A', 'DAC_H3L_XSMT_3V3', 'NET_AVCC', 13, 8, 'VCC_AUDIO_3V3', {
    notes: 'Furo 3 Inferior DAC (C13-L008): XSMT (H3L) ligado em +3.3V (A3V3 C15-L008) — DESTRAVA O SOFT-MUTE!',
  });
  addPad('PAD_DAC_AUX4_FMT', 'J_DAC_PCM5102A', 'DAC_H4L_FMT_GND', 'NET_GND_AUDIO', 14, 8, 'GND_AUDIO', {
    notes: 'Furo 4 Inferior DAC (C14-L008): FMT (H4L) aterrado no GND_AUDIO — TRAVA I2S E ELIMINA RUÍDO DE RÁDIO!',
  });
  addPad('PAD_DAC_AUX5_A3V3', 'J_DAC_PCM5102A', 'DAC_AUX_A3V3', 'NET_AVCC', 15, 8, 'VCC_AUDIO_3V3', {
    notes: 'Furo 5 Inferior DAC (C15-L008): A3V3 (+3.30V) unido ao Furo 3 (XSMT)',
  });
  addPad('PAD_DAC_AUX6_AGND', 'J_DAC_PCM5102A', 'DAC_AUX_AGND', 'NET_GND_AUDIO', 16, 8, 'GND_AUDIO', {
    notes: 'Furo 6 Inferior DAC (C16-L008): AGND unido aos Furos 1, 2 e 4 e à Estrela GND_AUDIO',
  });

  // Capacitor C_DAC (10µF // 100nF): C17-L012 (+3.3V_AUDIO) e C18-L012 (GND_AUDIO)
  addPad('PAD_CDAC_POS', 'PASSIVES_SI', 'C_DAC_POS', 'NET_AVCC', 17, 12, 'VCC_AUDIO_3V3');
  addPad('PAD_CDAC_NEG', 'PASSIVES_SI', 'C_DAC_NEG', 'NET_GND_AUDIO', 18, 12, 'GND_AUDIO');

  // Resistor R_BCK (47 Ω vertical na Coluna 21, separado de R_LCK pela Coluna 22 livre!): C21-L013 -> C21-L010
  addPad('PAD_RBCK_IN', 'PASSIVES_SI', 'R_BCK_47R_IN', 'NET_BCK_RAW', 21, 13, 'I2S_AUDIO');
  addPad('PAD_RBCK_OUT', 'PASSIVES_SI', 'R_BCK_47R_OUT', 'NET_BCK_DAMP', 21, 10, 'I2S_AUDIO');

  // Resistor R_LCK (47 Ω vertical na Coluna 23): C23-L013 -> C23-L010
  addPad('PAD_RLCK_IN', 'PASSIVES_SI', 'R_LCK_47R_IN', 'NET_LCK_RAW', 23, 13, 'I2S_AUDIO');
  addPad('PAD_RLCK_OUT', 'PASSIVES_SI', 'R_LCK_47R_OUT', 'NET_LCK_DAMP', 23, 10, 'I2S_AUDIO');

  // Resistor R_DIN (33 Ω horizontal na Linha 005): C25-L005 -> C22-L005 (salta sobre a Coluna 23!)
  addPad('PAD_RDIN_IN', 'PASSIVES_SI', 'R_DIN_33R_IN', 'NET_DIN_RAW', 25, 5, 'I2S_AUDIO');
  addPad('PAD_RDIN_OUT', 'PASSIVES_SI', 'R_DIN_33R_OUT', 'NET_DIN_DAMP', 22, 5, 'I2S_AUDIO');

  // Resistor R_VDD_DIG (10 Ω desacoplamento +3.3V_AUDIO → +3.3V_DIG): C23-L002 -> C26-L002 (salta sobre a Coluna 25!)
  addPad('PAD_RVDD_IN', 'PASSIVES_SI', 'R_VDD_10R_IN', 'NET_AVCC', 23, 2, 'VCC_AUDIO_3V3');
  addPad('PAD_RVDD_OUT', 'PASSIVES_SI', 'R_VDD_10R_OUT', 'NET_DVCC', 26, 2, 'VCC_AUDIO_3V3');

  // =========================================================================
  // 4. SOQUETE DIRETO ON-BOARD DA TELA TFT 2.8" ILI9341 HORIZONTAL
  //    (Linha 034, Colunas 25..34 — Zero Chicotes!)
  // =========================================================================
  addPad('PAD_TFT_1_NC', 'J_TFT_EDGE', '1_SDO_MISO_NC', 'NET_TFT_SDO_NC', 25, 34, 'SPI_TFT', {
    isSquare: true,
    outerDiameterMm: 2.0,
    notes: 'Pino 1 (C25-L034): SDO/MISO Isolado (Não conectar fio! Evita contenção tri-state)',
  });
  addPad('PAD_TFT_2_RST', 'J_TFT_EDGE', '2_TFT_RESET', 'NET_TFT_RST', 26, 34, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 2 (C26-L034): RESET desce reto na Coluna 26 (do Pino 8 C26-L022)',
  });
  addPad('PAD_TFT_3_DC', 'J_TFT_EDGE', '3_TFT_DC', 'NET_TFT_DC', 27, 34, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 3 (C27-L034): DC desce reto na Coluna 27 (do Pino 9 C27-L022)',
  });
  addPad('PAD_TFT_4_CS', 'J_TFT_EDGE', '4_TFT_CS', 'NET_TFT_CS', 28, 34, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 4 (C28-L034): CS desce reto na Coluna 28 (do Pino 10 C28-L022)',
  });
  addPad('PAD_TFT_5_GSH1', 'J_TFT_EDGE', '5_GND_SHIELD1', 'NET_GND_TFT', 29, 34, 'GND_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 5 (C29-L034): Blindagem GND_TFT entre CS/DC e MOSI',
  });
  addPad('PAD_TFT_6_MOSI', 'J_TFT_EDGE', '6_SPI_SDI_MOSI', 'NET_MOSI_DAMP', 30, 34, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 6 (C30-L034): SDI/MOSI amortecido por 33Ω (cercado por GND em C29 e C31)',
  });
  addPad('PAD_TFT_7_GSH2', 'J_TFT_EDGE', '7_GND_SHIELD2', 'NET_GND_TFT', 31, 34, 'GND_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 7 (C31-L034): Blindagem GND_TFT entre MOSI e SCK',
  });
  addPad('PAD_TFT_8_SCK', 'J_TFT_EDGE', '8_SPI_SCK_47R', 'NET_SCK_DAMP', 32, 34, 'SPI_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 8 (C32-L034): SCK Clock 16 MHz amortecido por 47Ω (cercado por GND em C31 e C33)',
  });
  addPad('PAD_TFT_9_GND', 'J_TFT_EDGE', '9_TFT_GND', 'NET_GND_TFT', 33, 34, 'GND_TFT', {
    outerDiameterMm: 2.0,
    notes: 'Pino 9 (C33-L034): GND_TFT principal da Tela Horizontal',
  });
  addPad('PAD_TFT_10_VCC', 'J_TFT_EDGE', '10_TFT_3V3', 'NET_TVCC', 34, 34, 'VCC_TFT_3V3', {
    outerDiameterMm: 2.0,
    notes: 'Pino 10 (C34-L034): +3.3V_TFT + LED Backlight filtrado por C_TFT',
  });

  // Resistor R_MOSI (33 Ω vertical na Coluna 30): C30-L025 -> C30-L028
  addPad('PAD_RMOSI_IN', 'PASSIVES_SI', 'R_MOSI_33R_IN', 'NET_MOSI_RAW', 30, 25, 'SPI_TFT');
  addPad('PAD_RMOSI_OUT', 'PASSIVES_SI', 'R_MOSI_33R_OUT', 'NET_MOSI_DAMP', 30, 28, 'SPI_TFT');

  // Resistor R_SCK (47 Ω horizontal na Linha 026): C35-L026 -> C32-L026 — salta sobre +3.3V_TFT na Coluna 34
  addPad('PAD_RSCK_IN', 'PASSIVES_SI', 'R_SCK_47R_IN', 'NET_SCK_RAW', 35, 26, 'SPI_TFT');
  addPad('PAD_RSCK_OUT', 'PASSIVES_SI', 'R_SCK_47R_OUT', 'NET_SCK_DAMP', 32, 26, 'SPI_TFT');

  // Capacitor C_TFT (47µF // 100nF): C33-L030 (GND_TFT) e C34-L030 (+3.3V_TFT)
  addPad('PAD_CTFT_NEG', 'PASSIVES_SI', 'C_TFT_NEG', 'NET_GND_TFT', 33, 30, 'GND_TFT');
  addPad('PAD_CTFT_POS', 'PASSIVES_SI', 'C_TFT_POS', 'NET_TVCC', 34, 30, 'VCC_TFT_3V3');

  // =========================================================================
  // 5. CIRCUITO MIDI TRS TIPO-A COM JACK P2 NA FACE NORTE (C38..C40-L002) + 6N138 (C39..C42-L009..L012)
  // =========================================================================
  addPad('PAD_MIDI_1_RING', 'J_MIDI_EDGE', 'TRS_RING_IN', 'NET_MIDI_RING_RAW', 38, 2, 'MIDI_OPT', {
    isSquare: true,
    outerDiameterMm: 2.0,
    notes: 'C38-L002 (Face Norte): Anel P2 TRS → R_MIDI_220 (C38-L004..L007) → 6N138 Pino 2 (C39-L010)',
  });
  addPad('PAD_MIDI_2_TIP', 'J_MIDI_EDGE', 'TRS_TIP_SINK', 'NET_MIDI_TIP', 39, 2, 'MIDI_OPT', {
    outerDiameterMm: 2.0,
    notes: 'C39-L002 (Face Norte): Ponta P2 TRS → 6N138 Pino 3 (C39-L011)',
  });
  addPad('PAD_MIDI_3_SLEEVE', 'J_MIDI_EDGE', 'TRS_SLEEVE_NC', 'NET_MIDI_SLEEVE_NC', 40, 2, 'MIDI_OPT', {
    outerDiameterMm: 2.0,
    notes: 'C40-L002 (Face Norte): Malha P2 TRS Isolada (Loop de corrente óptico puro)',
  });

  // Resistor R_MIDI_220 (220 Ω): C38-L004 -> C38-L007
  addPad('PAD_RMIDI220_IN', 'PASSIVES_SI', 'R_220R_IN', 'NET_MIDI_RING_RAW', 38, 4, 'MIDI_OPT');
  addPad('PAD_RMIDI220_OUT', 'PASSIVES_SI', 'R_220R_OUT', 'NET_MIDI_ANODE', 38, 7, 'MIDI_OPT');

  // Optoacoplador U2 6N138 (Colunas 39 e 42, Linhas 009..012)
  addPad('PAD_6N138_1', 'U2_6N138', '6N138_1_NC', 'NET_6N_NC1', 39, 9, 'MIDI_OPT', { isSquare: true });
  addPad('PAD_6N138_2', 'U2_6N138', '6N138_2_ANODE', 'NET_MIDI_ANODE', 39, 10, 'MIDI_OPT');
  addPad('PAD_6N138_3', 'U2_6N138', '6N138_3_CATH', 'NET_MIDI_TIP', 39, 11, 'MIDI_OPT');
  addPad('PAD_6N138_4', 'U2_6N138', '6N138_4_NC', 'NET_6N_NC4', 39, 12, 'MIDI_OPT');
  addPad('PAD_6N138_5', 'U2_6N138', '6N138_5_GND', 'NET_GND_DIG', 42, 12, 'GND_DIG');
  addPad('PAD_6N138_6', 'U2_6N138', '6N138_6_VO', 'NET_MIDI_RX1', 42, 11, 'MIDI_OPT');
  addPad('PAD_6N138_7', 'U2_6N138', '6N138_7_VE', 'NET_6N_VE', 42, 10, 'MIDI_OPT');
  addPad('PAD_6N138_8', 'U2_6N138', '6N138_8_VCC', 'NET_DVCC', 42, 9, 'VCC_AUDIO_3V3');

  // Resistor R_MIDI_470 (470 Ω pull-up): C42-L006 (+3.3V_DIG) -> C44-L006 (VO)
  addPad('PAD_RMIDI470_VCC', 'PASSIVES_SI', 'R_470R_VCC', 'NET_DVCC', 42, 6, 'VCC_AUDIO_3V3');
  addPad('PAD_RMIDI470_VO', 'PASSIVES_SI', 'R_470R_VO', 'NET_MIDI_RX1', 44, 6, 'MIDI_OPT');

  // Resistor R_MIDI_4K7 (4.7 kΩ): C43-L010 (Pino 7 VE) -> C43-L013 (GND_DIG)
  addPad('PAD_RMIDI4K7_A', 'PASSIVES_SI', 'R_4K7_VE', 'NET_6N_VE', 43, 10, 'MIDI_OPT');
  addPad('PAD_RMIDI4K7_B', 'PASSIVES_SI', 'R_4K7_GND', 'NET_GND_DIG', 43, 13, 'GND_DIG');

  // =========================================================================
  // 6. DOCKS DE EXPANSÃO ETAPA 2: J_I2C (C30..C33-L002) & J_MUX (C17..C22-L058)
  // =========================================================================
  addPad('PAD_I2C_1_INTA', 'J_I2C_EDGE', 'I2C_INTA_22', 'NET_I2C_INTA', 30, 2, 'STAGE2_CTRL', { isSquare: true });
  addPad('PAD_I2C_2_SCL', 'J_I2C_EDGE', 'I2C_SCL_19', 'NET_I2C_SCL', 31, 2, 'STAGE2_CTRL');
  addPad('PAD_I2C_3_SDA', 'J_I2C_EDGE', 'I2C_SDA_18', 'NET_I2C_SDA', 32, 2, 'STAGE2_CTRL');
  addPad('PAD_I2C_4_3V3', 'J_I2C_EDGE', 'I2C_3V3', 'NET_DVCC', 33, 2, 'VCC_AUDIO_3V3');

  addPad('PAD_MUX_1_GND', 'J_MUX_EDGE', 'MUX_GND_DIG', 'NET_GND_DIG', 17, 58, 'GND_DIG', { isSquare: true });
  addPad('PAD_MUX_2_S0', 'J_MUX_EDGE', 'MUX_S0_PIN2', 'NET_MUX_S0', 18, 58, 'STAGE2_CTRL');
  addPad('PAD_MUX_3_S1', 'J_MUX_EDGE', 'MUX_S1_PIN3', 'NET_MUX_S1', 19, 58, 'STAGE2_CTRL');
  addPad('PAD_MUX_4_S2', 'J_MUX_EDGE', 'MUX_S2_PIN4', 'NET_MUX_S2', 20, 58, 'STAGE2_CTRL');
  addPad('PAD_MUX_5_S3', 'J_MUX_EDGE', 'MUX_S3_PIN5', 'NET_MUX_S3', 21, 58, 'STAGE2_CTRL');
  addPad('PAD_MUX_6_SIG', 'J_MUX_EDGE', 'MUX_SIG_A0', 'NET_MUX_SIG', 22, 58, 'STAGE2_CTRL');

  return pads;
}

/**
 * Trilhas / Condutores Rígidos Moldados CAT6 24 AWG 100% Planares (Revisão v4.0 — 57×74 Furos · Zero Cruzamentos · Zero Colisões)
 */
export const PCB_TRACES: PcbTrace[] = [
  // =========================================================================
  // 1. ZONA DE ÁUDIO DAC GY-PCM5102A (TOPO TRASEIRO — C21-L002..L007 + BARRA AUXILIAR L008)
  // =========================================================================
  {
    id: 'TR_AVCC_3V3',
    netId: 'NET_AVCC',
    netName: '+3.3V_AUDIO & XSMT Unmute (C19-L016 → Corredor 17.5 → C_DAC+ C17-L012 → XSMT/A3V3 C13/C15-L008 → DAC_VIN C21-L002 → R_VDD_IN C23-L002)',
    domain: 'VCC_AUDIO_3V3',
    widthMm: 1.15,
    cat6ColorId: 'CAT6_ORANGE_SOLID',
    pointsGrid: [
      { col: 19, row: 16 },   // Teensy Top 3.3V (C19-L016)
      { col: 19, row: 17.5 }, // Contorna C18-L016 e C17-L016 pelo corredor interno da Teensy
      { col: 9.5, row: 17.5 },
      { col: 9.5, row: 12 },
      { col: 17, row: 12 },   // C_DAC+ (C17-L012)
      { col: 9.5, row: 12 },
      { col: 9.5, row: 9.5 },
      { col: 13, row: 9.5 },
      { col: 13, row: 8 },    // Furo 3 XSMT (C13-L008 — Destrava o Soft-Mute com +3.30V!)
      { col: 13, row: 9.5 },
      { col: 15, row: 9.5 },
      { col: 15, row: 8 },    // Furo 5 A3V3 (C15-L008)
      { col: 15, row: 9.5 },
      { col: 9.5, row: 9.5 },
      { col: 9.5, row: 2 },
      { col: 21, row: 2 },    // DAC_VIN (C21-L002 — Pino 1 no topo do dock vertical!)
      { col: 23, row: 2 },    // R_VDD_IN (C23-L002 — entrada do resistor de desacoplamento 10Ω)
    ],
    description:
      'Cabo rígido CAT6 Laranja Sólido 24 AWG: alimenta C_DAC+ (C17-L012), polariza o pino XSMT (C13-L008) + A3V3 (C15-L008) em +3.30V (destravando o Soft-Mute) e alimenta DAC_VIN (C21-L002) e R_VDD_IN (C23-L002).',
  },
  {
    id: 'TR_DVCC_NORTH_BUS',
    netId: 'NET_DVCC',
    netName: '+3.3V_DIG (Saída R_VDD_OUT C26-L002 → Faixa Norte → J_I2C C33-L002 → R_MIDI_470 C42-L006 → 6N138 Pino 8 C42-L009)',
    domain: 'VCC_AUDIO_3V3',
    widthMm: 1.0,
    cat6ColorId: 'CAT6_ORANGE_SOLID',
    pointsGrid: [
      { col: 26, row: 2 },    // R_VDD_OUT (C26-L002 — o resistor de 10Ω salta sobre a Coluna 25!)
      { col: 26, row: 1.15 },
      { col: 33, row: 1.15 },
      { col: 33, row: 2 },    // J_I2C_3V3 (C33-L002)
      { col: 33, row: 1.15 },
      { col: 42, row: 1.15 },
      { col: 42, row: 6 },    // R_MIDI_470_VCC (C42-L006)
      { col: 42, row: 9 },    // 6N138 Pino 8 VCC (C42-L009)
    ],
    description:
      'Cabo rígido CAT6 Laranja Sólido 24 AWG: ramal digital +3.3V desacoplado por R_VDD_DIG (10Ω), alimentando J_I2C (C33-L002), o pull-up R_MIDI_470 (C42-L006) e o Pino 8 do 6N138 (C42-L009).',
  },
  {
    id: 'TR_GND_AUDIO_STAR',
    netId: 'NET_GND_AUDIO',
    netName: 'Estrela GND_AUDIO + Aterramentos Completos do DAC (C18-L016 → C_DAC- C18-L012 → FLT/DEMP/FMT/AGND L008 → DAC_GND C21-L003 → DAC_SCK C21-L007)',
    domain: 'GND_AUDIO',
    widthMm: 1.2,
    isGuardTrack: true,
    cat6ColorId: 'CAT6_WHITE_BLUE',
    pointsGrid: [
      { col: 18, row: 16 },   // Teensy Top-Left GND (C18-L016)
      { col: 18, row: 12 },   // C_DAC- (C18-L012)
      { col: 18, row: 6.8 },  // Sobe pela Coluna 18 até a faixa de aterramento Linha 6.8
      { col: 16, row: 6.8 },
      { col: 16, row: 8 },    // Furo 6 AGND (C16-L008)
      { col: 16, row: 6.8 },
      { col: 14, row: 6.8 },
      { col: 14, row: 8 },    // Furo 4 FMT (C14-L008 — Aterrado em 0V para travar formato I2S!)
      { col: 14, row: 6.8 },
      { col: 12, row: 6.8 },
      { col: 12, row: 8 },    // Furo 2 DEMP (C12-L008 — Aterrado em 0V)
      { col: 12, row: 6.8 },
      { col: 11, row: 6.8 },
      { col: 11, row: 8 },    // Furo 1 FLT (C11-L008 — Aterrado em 0V)
      { col: 11, row: 6.8 },
      { col: 18, row: 6.8 },
      { col: 18, row: 3 },
      { col: 19.8, row: 3 },
      { col: 21, row: 3 },    // DAC_GND (C21-L003 — Pino 2 do dock vertical)
      { col: 19.8, row: 3 },
      { col: 19.8, row: 7 },
      { col: 21, row: 7 },    // DAC_SCK (C21-L007 — Pino 6 SCK aterrado direto no GND_AUDIO!)
    ],
    description:
      'Cabo rígido CAT6 Branco/Azul 24 AWG + Barramento Cobre Nu: une a estrela GND_AUDIO (C18-L016) ao capacitor C_DAC- (C18-L012), aterra os 4 pinos de configuração inferior do DAC (FLT, DEMP, FMT e AGND na Linha 008), alimenta DAC_GND (C21-L003) e aterra DAC_SCK (C21-L007) para ativar a PLL interna!',
  },
  {
    id: 'TR_I2S_BCK_IN',
    netId: 'NET_BCK_RAW',
    netName: 'I2S_BCK_RAW (Teensy Pino 21 C22-L016 → Entrada R_BCK 47Ω Vertical em C21-L013)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_BLUE_SOLID',
    pointsGrid: [
      { col: 22, row: 16 },   // Teensy Pino 21 (C22-L016)
      { col: 22, row: 13.8 },
      { col: 21, row: 13.8 },
      { col: 21, row: 13 },   // R_BCK_IN (C21-L013)
    ],
    description: 'Ponte curta em fio rígido CAT6 Azul Sólido do Pino 21 (BCLK1 em C22-L016) até a perna inferior de R_BCK (47Ω em C21-L013).',
  },
  {
    id: 'TR_I2S_BCK_OUT',
    netId: 'NET_BCK_DAMP',
    netName: 'I2S_BCK_DAMPED (Saída R_BCK 47Ω em C21-L010 → Sobe Col 22 até Linha 006 → Dock DAC BCK em C21-L006)',
    domain: 'I2S_AUDIO',
    widthMm: 1.0,
    cat6ColorId: 'CAT6_BLUE_SOLID',
    pointsGrid: [
      { col: 21, row: 10 }, // R_BCK_OUT (C21-L010)
      { col: 22, row: 10 },
      { col: 22, row: 6 },  // Sobe reto na Coluna 22 até a Linha 006
      { col: 21, row: 6 },  // DAC_BCK (C21-L006)
    ],
    description: 'Cabo rígido CAT6 Azul Sólido 24 AWG: clock BCK amortecido saindo da perna superior de R_BCK (C21-L010) e subindo pela Coluna 22 até C21-L006 (DAC_BCK).',
  },
  {
    id: 'TR_I2S_LCK_IN',
    netId: 'NET_LCK_RAW',
    netName: 'I2S_LCK_RAW (Teensy Pino 20 C23-L016 → Entrada R_LCK 47Ω em C23-L013)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_GREEN_SOLID',
    pointsGrid: [
      { col: 23, row: 16 }, // Teensy Pino 20 (C23-L016)
      { col: 23, row: 13 }, // R_LCK_IN (C23-L013)
    ],
    description: 'Ponte vertical curta de 3 furos em fio rígido CAT6 Verde Sólido do Pino 20 (LRCLK1) até R_LCK (47Ω).',
  },
  {
    id: 'TR_I2S_LCK_OUT',
    netId: 'NET_LCK_DAMP',
    netName: 'I2S_LCK_DAMPED (Saída R_LCK 47Ω em C23-L010 → Sobe Col 23 sob R_DIN → Linha 004 → Dock DAC LCK em C21-L004)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_GREEN_SOLID',
    pointsGrid: [
      { col: 23, row: 10 }, // R_LCK_OUT (C23-L010)
      { col: 23, row: 4 },  // Sobe reto na Coluna 23 (passando sob a ponte do resistor R_DIN entre C25-L005 e C22-L005!)
      { col: 21, row: 4 },  // DAC_LCK (C21-L004)
    ],
    description: 'Cabo rígido CAT6 Verde Sólido 24 AWG: Word Clock LCK subindo reto na Coluna 23 até a Linha 004 e dobrando 90° à esquerda em C21-L004 (DAC_LCK).',
  },
  {
    id: 'TR_I2S_DIN_IN',
    netId: 'NET_DIN_RAW',
    netName: 'I2S_DIN_RAW (Teensy Pino 7 C25-L022 → Corredor Interno L019 → Col 8.2 → Faixa Norte L001.15 → Entrada R_DIN 33Ω em C25-L005)',
    domain: 'I2S_AUDIO',
    widthMm: 1.0,
    cat6ColorId: 'CAT6_WHITE_ORANGE',
    pointsGrid: [
      { col: 25, row: 22 },   // Teensy Pino 7 (C25-L022)
      { col: 25, row: 19.0 }, // Sobe para o corredor interno da Teensy
      { col: 8.2, row: 19.0 },
      { col: 8.2, row: 1.15 },
      { col: 25, row: 1.15 }, // Segue pela faixa norte e desce na Coluna 25 (sob R_VDD_DIG entre C23-L002 e C26-L002!)
      { col: 25, row: 5 },    // R_DIN_IN (C25-L005)
    ],
    description:
      'Cabo rígido CAT6 Branco/Laranja 24 AWG moldado a 90°: sai do Pino 7 (C25-L022) pelo corredor interno esquerdo (Col 8.2), contorna pelo topo norte e desce na Coluna 25 até R_DIN_IN (C25-L005).',
  },
  {
    id: 'TR_I2S_DIN_OUT',
    netId: 'NET_DIN_DAMP',
    netName: 'I2S_DIN_DAMPED (Saída R_DIN 33Ω em C22-L005 → Pino DIN do Dock DAC em C21-L005)',
    domain: 'I2S_AUDIO',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_WHITE_ORANGE',
    pointsGrid: [
      { col: 22, row: 5 }, // R_DIN_OUT (C22-L005)
      { col: 21, row: 5 }, // DAC_DIN (C21-L005)
    ],
    description:
      'Saída amortecida do resistor R_DIN (33Ω em C22-L005) entrando direto no pino DIN (C21-L005) do Dock Fêmea do DAC.',
  },

  // =========================================================================
  // 2. ZONA DA TELA TFT 2.8" ILI9341 HORIZONTAL (ENCAIXE DIRETO NA LINHA 034 — ZERO CHICOTES!)
  // =========================================================================
  {
    id: 'TR_TFT_RST',
    netId: 'NET_TFT_RST',
    netName: 'TFT_RESET (Pino 8 C26-L022 → Desce Reto Vertical na Coluna 26 → Dock TFT Direto Pino 2 C26-L034)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_GREEN_SOLID',
    pointsGrid: [
      { col: 26, row: 22 },
      { col: 26, row: 34 },
    ],
    description: 'Cabo rígido CAT6 Verde Sólido 24 AWG: linha 100% reta vertical na Coluna 26 do Pino 8 (RESET) direto ao soquete da tela horizontal (C26-L034).',
  },
  {
    id: 'TR_TFT_DC',
    netId: 'NET_TFT_DC',
    netName: 'TFT_DC (Pino 9 C27-L022 → Desce Reto Vertical na Coluna 27 → Dock TFT Direto Pino 3 C27-L034)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_GREEN_SOLID',
    pointsGrid: [
      { col: 27, row: 22 },
      { col: 27, row: 34 },
    ],
    description: 'Cabo rígido CAT6 Verde Sólido 24 AWG: linha 100% reta vertical na Coluna 27 do Pino 9 (DC) direto ao soquete da tela horizontal (C27-L034).',
  },
  {
    id: 'TR_TFT_CS',
    netId: 'NET_TFT_CS',
    netName: 'TFT_CS (Pino 10 C28-L022 → Desce Reto Vertical na Coluna 28 → Dock TFT Direto Pino 4 C28-L034)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_GREEN_SOLID',
    pointsGrid: [
      { col: 28, row: 22 },
      { col: 28, row: 34 },
    ],
    description: 'Cabo rígido CAT6 Verde Sólido 24 AWG: linha 100% reta vertical na Coluna 28 do Pino 10 (CS) direto ao soquete da tela horizontal (C28-L034).',
  },
  {
    id: 'TR_SPI_MOSI_IN',
    netId: 'NET_MOSI_RAW',
    netName: 'SPI_MOSI_RAW (Pino 11 C29-L022 → Entrada Resistor R_MOSI 33Ω em C30-L025)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_WHITE_ORANGE',
    pointsGrid: [
      { col: 29, row: 22 },
      { col: 29, row: 24 },
      { col: 30, row: 25 },
    ],
    description: 'Cabo rígido CAT6 Branco/Laranja 24 AWG: desce do Pino 11 (MOSI) para a entrada do resistor amortecedor de 33Ω em C30-L025.',
  },
  {
    id: 'TR_SPI_MOSI_OUT',
    netId: 'NET_MOSI_DAMP',
    netName: 'SPI_MOSI_DAMPED (Saída 33Ω C30-L028 → Desce Reto → Dock TFT Direto Pino 6 C30-L034)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_WHITE_ORANGE',
    pointsGrid: [
      { col: 30, row: 28 },
      { col: 30, row: 34 },
    ],
    description: 'Saída amortecida do MOSI descendo reto na Coluna 30 até C30-L034, blindada entre os pinos GND C29 e C31.',
  },
  {
    id: 'TR_TVCC_3V3',
    netId: 'NET_TVCC',
    netName: '+3.3V_TFT (Pino 3.3V Inferior C31-L022 → C_TFT+ C34-L030 → Dock TFT Direto Pino 10 C34-L034)',
    domain: 'VCC_TFT_3V3',
    widthMm: 1.2,
    cat6ColorId: 'CAT6_ORANGE_SOLID',
    pointsGrid: [
      { col: 31, row: 22 },
      { col: 31, row: 23.6 },
      { col: 34, row: 23.6 },
      { col: 34, row: 30 },
      { col: 34, row: 34 },
    ],
    description:
      'Cabo rígido CAT6 Laranja Sólido 24 AWG: segundo pino 3.3V da Teensy (C31-L022) alimentando exclusivamente a tela TFT horizontal pela Coluna 34 (passando sob o resistor R_SCK 47Ω entre C35-L026 e C32-L026).',
  },
  {
    id: 'TR_SPI_SCK_IN',
    netId: 'NET_SCK_RAW',
    netName: 'SPI_SCK_RAW (Pino 13 C30-L016 → Corredor Direito Col 41.2 → Entrada R_SCK 47Ω em C35-L026)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_BLUE_SOLID',
    pointsGrid: [
      { col: 30, row: 16 },   // Teensy Pino 13 SCK (C30-L016)
      { col: 30, row: 19.0 }, // Faixa intermediária do corredor interno direito da Teensy
      { col: 41.2, row: 19.0 },
      { col: 41.2, row: 24.0 },
      { col: 35, row: 24.0 },
      { col: 35, row: 26 },   // R_SCK_IN (C35-L026 — o resistor de 47Ω salta sobre a Coluna 34 até C32-L026!)
    ],
    description:
      'Cabo rígido CAT6 Azul Sólido 24 AWG: Clock SPI SCK 16 MHz (Pino 13) saindo pelo corredor central direito até a entrada do resistor R_SCK (47Ω em C35-L026).',
  },
  {
    id: 'TR_SPI_SCK_OUT',
    netId: 'NET_SCK_DAMP',
    netName: 'SPI_SCK_DAMPED (Saída 47Ω C32-L026 → Desce Reto Vertical → Dock TFT Direto Pino 8 C32-L034)',
    domain: 'SPI_TFT',
    widthMm: 1.05,
    cat6ColorId: 'CAT6_BLUE_SOLID',
    pointsGrid: [
      { col: 32, row: 26 },
      { col: 32, row: 34 },
    ],
    description: 'Saída amortecida do SCK (C32-L026) descendo reto pela Coluna 32 até C32-L034, flanqueada por GND_TFT em C31 e C33.',
  },
  {
    id: 'TR_GND_TFT_STAR',
    netId: 'NET_GND_TFT',
    netName: 'Estrela GND_TFT Dedicada (C31-L016 → Corredor Blindado Col 42.2 → Col 36.2 → Pinos Guarda C33, C31 e C29-L034)',
    domain: 'GND_TFT',
    widthMm: 1.15,
    isGuardTrack: true,
    cat6ColorId: 'CAT6_WHITE_BLUE',
    pointsGrid: [
      { col: 31, row: 16 },   // Teensy Top-Mid GND (C31-L016, ao lado do Pino 13 SCK!)
      { col: 31, row: 18.0 }, // Acompanha o SCK em par blindado pelo corredor direito
      { col: 42.2, row: 18.0 },
      { col: 42.2, row: 25.0 },
      { col: 36.2, row: 25.0 },
      { col: 36.2, row: 35.2 },
      { col: 33, row: 35.2 },
      { col: 33, row: 34 },   // J_TFT_EDGE Pino 9 (C33-L034 — GND_TFT Principal)
      { col: 33, row: 30 },   // C_TFT- (C33-L030)
      { col: 33, row: 35.2 },
      { col: 31, row: 35.2 },
      { col: 31, row: 34 },   // J_TFT_EDGE Pino 7 (C31-L034 — Blindagem entre SCK e MOSI)
      { col: 31, row: 35.2 },
      { col: 29, row: 35.2 },
      { col: 29, row: 34 },   // J_TFT_EDGE Pino 5 (C29-L034 — Blindagem entre MOSI e CS)
    ],
    description:
      'Cabo rígido CAT6 Branco/Azul 24 AWG: terra exclusivo da Tela TFT (pino C31-L016), acompanha o SCK como blindagem, desce pela Coluna 36.2 e alimenta C_TFT- (C33-L030) e os 3 pinos GND do soquete da tela horizontal (C33, C31 e C29-L034).',
  },

  // =========================================================================
  // 3. ZONA MIDI TRS P2 NA FACE NORTE (C38..C40-L002) + OPTOACOPLADOR 6N138 (C39..C42-L009..L012)
  // =========================================================================
  {
    id: 'TR_MIDI_RING_IN',
    netId: 'NET_MIDI_RING_RAW',
    netName: 'MIDI_RING (Jack P2 Face Norte C38-L002 → Desce Reto → R_220R_IN em C38-L004)',
    domain: 'MIDI_OPT',
    widthMm: 1.0,
    cat6ColorId: 'CAT6_BROWN_SOLID',
    pointsGrid: [
      { col: 38, row: 2 }, // J_MIDI_EDGE RING na Face Norte (C38-L002)
      { col: 38, row: 4 }, // R_220R_IN (C38-L004)
    ],
    description: 'Cabo rígido CAT6 Marrom Sólido 24 AWG: saída direta do pino RING (C38-L002 na Face Norte) para o resistor limitador de 220Ω (C38-L004).',
  },
  {
    id: 'TR_MIDI_ANODE',
    netId: 'NET_MIDI_ANODE',
    netName: 'MIDI_ANODE (Saída R_220R C38-L007 → Desce Col 38 → Entra Horizontal no 6N138 Pino 2 C39-L010)',
    domain: 'MIDI_OPT',
    widthMm: 1.0,
    cat6ColorId: 'CAT6_BROWN_SOLID',
    pointsGrid: [
      { col: 38, row: 7 },  // R_220R_OUT (C38-L007)
      { col: 38, row: 10 }, // Desce pela Coluna 38 (por fora do Pino 1 C39-L009!)
      { col: 39, row: 10 }, // 6N138 Pino 2 Anodo (C39-L010)
    ],
    description: 'Saída do resistor de 220Ω descendo pela Coluna 38 e entrando a 90° no Pino 2 (C39-L010) do 6N138.',
  },
  {
    id: 'TR_MIDI_TIP',
    netId: 'NET_MIDI_TIP',
    netName: 'MIDI_TIP (Jack P2 Face Norte C39-L002 → Canal Central Col 40.5 → 6N138 Pino 3 C39-L011)',
    domain: 'MIDI_OPT',
    widthMm: 1.0,
    cat6ColorId: 'CAT6_WHITE_BROWN',
    pointsGrid: [
      { col: 39, row: 2 },    // J_MIDI_EDGE TIP na Face Norte (C39-L002)
      { col: 39, row: 7.5 },
      { col: 40.5, row: 7.5 }, // Entra pelo canal interno livre entre as colunas 39 e 42 do DIP-8!
      { col: 40.5, row: 11 },
      { col: 39, row: 11 },   // 6N138 Pino 3 Catodo (C39-L011)
    ],
    description: 'Cabo rígido CAT6 Branco/Marrom 24 AWG: pino TIP (C39-L002) descendo pelo canal central do soquete DIP-8 (Col 40.5) direto até o Pino 3 (C39-L011).',
  },
  {
    id: 'TR_MIDI_VE',
    netId: 'NET_6N_VE',
    netName: '6N138_VE (6N138 Pino 7 C42-L010 → Sai Horizontal p/ Direita → R_4K7_A em C43-L010)',
    domain: 'MIDI_OPT',
    widthMm: 0.95,
    cat6ColorId: 'CAT6_BARE_COPPER_24AWG',
    pointsGrid: [
      { col: 42, row: 10 }, // 6N138 Pino 7 (C42-L010)
      { col: 43, row: 10 }, // R_4K7_A (C43-L010)
    ],
    description: 'Ponte curta do Pino 7 (Base VE) do 6N138 ao resistor de 4.7kΩ em C43-L010.',
  },
  {
    id: 'TR_MIDI_RX1',
    netId: 'NET_MIDI_RX1',
    netName: 'MIDI_RX1_VO (R_470R_VO C44-L006 → 6N138 Pino 6 C42-L011 → Corredor Direito Col 48.5 → Linha 062.5 → Corredor Esq. Col 5.5 → Teensy Pino 0 RX1 C18-L022)',
    domain: 'MIDI_OPT',
    widthMm: 0.95,
    cat6ColorId: 'CAT6_BROWN_SOLID',
    pointsGrid: [
      { col: 44, row: 6 },     // R_470R_VO (C44-L006)
      { col: 44.2, row: 6 },
      { col: 44.2, row: 11 },
      { col: 42, row: 11 },    // 6N138 Pino 6 VO (C42-L011 — passa sob R_MIDI_4K7 entre L010 e L013!)
      { col: 48.5, row: 11 },
      { col: 48.5, row: 62.5 }, // Desce pela direita da Tela TFT Horizontal (que termina na Col 45.8!)
      { col: 5.5, row: 62.5 },  // Contorna por baixo do J_MUX até o corredor externo esquerdo (Coluna 5.5, fora da Tela TFT!)
      { col: 5.5, row: 20.4 },  // Sobe pela esquerda da Tela TFT (sem cruzar a tela!) até o corredor da Teensy
      { col: 18, row: 20.4 },
      { col: 18, row: 22 },     // Teensy Pino 0 RX1 (C18-L022)
    ],
    description:
      'Cabo rígido CAT6 Marrom Sólido 24 AWG moldado a 90°: une o pull-up R_470Ω (C44-L006) ao Pino 6 VO do 6N138 (C42-L011), desce pela Coluna 48.5 (à direita da Tela TFT), contorna na Linha 062.5 e sobe pela Coluna 5.5 (à esquerda da Tela TFT, sem passar por cima da tela!) até o Pino 0 (RX1 em C18-L022) da Teensy.',
  },

  // =========================================================================
  // 4. TERRA DIGITAL (GND_DIG) E CONECTORES DE EXPANSÃO (J_I2C & J_MUX)
  // =========================================================================
  {
    id: 'TR_GND_DIG_STAR',
    netId: 'NET_GND_DIG',
    netName: 'Estrela GND_DIG (Teensy C17-L022 → Corredor Esq. Col 6.5 fora da Tela TFT → J_MUX C17-L058 → Linha 061 → Col 47 → 6N138 Pino 5 C42-L012)',
    domain: 'GND_DIG',
    widthMm: 1.0,
    cat6ColorId: 'CAT6_WHITE_BROWN',
    pointsGrid: [
      { col: 17, row: 22 },   // Teensy Bottom-Left GND (C17-L022)
      { col: 17, row: 24.0 },
      { col: 6.5, row: 24.0 }, // Contorna pela esquerda da Tela TFT Horizontal (que começa na Col 12.0!)
      { col: 6.5, row: 58.0 },
      { col: 17, row: 58 },   // J_MUX GND (C17-L058)
      { col: 17, row: 61.0 },
      { col: 47, row: 61.0 }, // Segue na Linha 061.0 e sobe pela Coluna 47 (dentro do laço de TR_MIDI_RX1 na Col 48.5!)
      { col: 47, row: 13 },
      { col: 43, row: 13 },   // R_4K7_GND (C43-L013)
      { col: 42, row: 13 },
      { col: 42, row: 12 },   // 6N138 Pino 5 GND (C42-L012)
    ],
    description:
      'Cabo rígido CAT6 Branco/Marrom 24 AWG: estrela digital (C17-L022) contornando pela Coluna 6.5 (à esquerda da Tela TFT, deixando o visor 100% livre!) até J_MUX (C17-L058) e subindo pela Coluna 47 até o Pino 5 do 6N138 (C42-L012) e R_4.7kΩ (C43-L013).',
  },
  {
    id: 'TR_I2C_INTA',
    netId: 'NET_I2C_INTA',
    netName: 'I2C_INTA (Pino 22 C21-L016 → Contorna Col 20 → Linha 11.2 sob R_BCK/R_LCK → Col 30 → J_I2C C30-L002)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 21, row: 16 },   // Teensy Pino 22 (C21-L016)
      { col: 21, row: 14.9 },
      { col: 20, row: 14.9 },
      { col: 20, row: 11.2 }, // Passa na Linha 11.2 entre os furos L013 e L010 dos resistores verticais R_BCK e R_LCK!
      { col: 30, row: 11.2 },
      { col: 30, row: 2 },    // J_I2C Pino 1 (C30-L002 — INTA)
    ],
    description: 'Cabo rígido CAT6 Branco/Verde 24 AWG: Pino 22 (INTA) subindo até J_I2C (C30-L002).',
  },
  {
    id: 'TR_I2C_SCL',
    netId: 'NET_I2C_SCL',
    netName: 'I2C_SCL0 (Pino 19 C24-L016 → Linha 12.0 → Col 31 → J_I2C C31-L002)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 24, row: 16 },   // Teensy Pino 19 (C24-L016)
      { col: 24, row: 12.0 },
      { col: 31, row: 12.0 },
      { col: 31, row: 2 },    // J_I2C Pino 2 (C31-L002 — SCL0)
    ],
    description: 'Cabo rígido CAT6 Branco/Verde 24 AWG: Clock I2C (Pino 19 SCL0) subindo direto para C31-L002.',
  },
  {
    id: 'TR_I2C_SDA',
    netId: 'NET_I2C_SDA',
    netName: 'I2C_SDA0 (Pino 18 C25-L016 → Linha 12.8 → Col 32 → J_I2C C32-L002)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 25, row: 16 },   // Teensy Pino 18 (C25-L016)
      { col: 25, row: 12.8 },
      { col: 32, row: 12.8 },
      { col: 32, row: 2 },    // J_I2C Pino 3 (C32-L002 — SDA0)
    ],
    description: 'Cabo rígido CAT6 Branco/Verde 24 AWG: Dados I2C (Pino 18 SDA0) subindo direto para C32-L002.',
  },
  {
    id: 'TR_MUX_S0',
    netId: 'NET_MUX_S0',
    netName: 'MUX_S0 (Pino 2 C20-L022 → Corredor Esq. Col 7.5 fora da Tela TFT → Dock Faders C18-L058)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 20, row: 22 },
      { col: 20, row: 25.0 },
      { col: 7.5, row: 25.0 },
      { col: 7.5, row: 56.8 },
      { col: 18, row: 56.8 },
      { col: 18, row: 58 },
    ],
    description: 'Seleção S0 (Pino 2) contornando pela Coluna 7.5 (fora da Tela TFT) até C18-L058.',
  },
  {
    id: 'TR_MUX_S1',
    netId: 'NET_MUX_S1',
    netName: 'MUX_S1 (Pino 3 C21-L022 → Corredor Esq. Col 8.5 fora da Tela TFT → Dock Faders C19-L058)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 21, row: 22 },
      { col: 21, row: 26.0 },
      { col: 8.5, row: 26.0 },
      { col: 8.5, row: 56.0 },
      { col: 19, row: 56.0 },
      { col: 19, row: 58 },
    ],
    description: 'Seleção S1 (Pino 3) contornando pela Coluna 8.5 (fora da Tela TFT) até C19-L058.',
  },
  {
    id: 'TR_MUX_S2',
    netId: 'NET_MUX_S2',
    netName: 'MUX_S2 (Pino 4 C22-L022 → Corredor Esq. Col 9.5 fora da Tela TFT → Dock Faders C20-L058)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 22, row: 22 },
      { col: 22, row: 27.0 },
      { col: 9.5, row: 27.0 },
      { col: 9.5, row: 55.2 },
      { col: 20, row: 55.2 },
      { col: 20, row: 58 },
    ],
    description: 'Seleção S2 (Pino 4) contornando pela Coluna 9.5 (fora da Tela TFT) até C20-L058.',
  },
  {
    id: 'TR_MUX_S3',
    netId: 'NET_MUX_S3',
    netName: 'MUX_S3 (Pino 5 C23-L022 → Corredor Esq. Col 10.5 fora da Tela TFT → Dock Faders C21-L058)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 23, row: 22 },
      { col: 23, row: 28.0 },
      { col: 10.5, row: 28.0 },
      { col: 10.5, row: 54.4 },
      { col: 21, row: 54.4 },
      { col: 21, row: 58 },
    ],
    description: 'Seleção S3 (Pino 5) contornando pela Coluna 10.5 (fora da Tela TFT) até C21-L058.',
  },
  {
    id: 'TR_MUX_SIG',
    netId: 'NET_MUX_SIG',
    netName: 'MUX_SIG_A0 (Pino 14 C29-L016 → Sobe Linha 14.5 → Contorno Col 46.0 → Linha 059.5 → Dock Faders C22-L058)',
    domain: 'STAGE2_CTRL',
    widthMm: 0.9,
    cat6ColorId: 'CAT6_WHITE_GREEN',
    pointsGrid: [
      { col: 29, row: 16 },   // Teensy Pino 14 A0 (C29-L016)
      { col: 29, row: 14.5 }, // Sobe para a Linha 14.5 (acima da fileira superior da Teensy!)
      { col: 46.0, row: 14.5 },
      { col: 46.0, row: 59.5 }, // Desce pela Coluna 46.0 (dentro do laço do GND_DIG na Col 47!)
      { col: 22, row: 59.5 },
      { col: 22, row: 58 },   // J_MUX Pino 6 (C22-L058)
    ],
    description: 'Sinal analógico dos faders (Pino 14 / A0) contornando pela Coluna 46.0 até C22-L058 com zero cruzamentos.',
  },
];

// ===========================================================================
// VERIFICADOR MATEMÁTICO DRC (DESIGN RULE CHECK — GEOMETRIA COMPUTACIONAL)
// Garante matematicamente na placa de 57×74 furos:
// 1. ZERO cruzamentos entre quaisquer segmentos de trilha/cabo CAT6 de redes diferentes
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

  // 2. Verifica se alguma trilha encosta em qualquer pad (ilha) de outra rede ou furo M3 nos 4 cantos da placa 150×200mm
  const mountingHoles = [
    { id: 'MOUNT_TL', xMm: 4.0, yMm: 4.0, rMm: 1.8 },
    { id: 'MOUNT_TR', xMm: 146.0, yMm: 4.0, rMm: 1.8 },
    { id: 'MOUNT_BL', xMm: 4.0, yMm: 196.0, rMm: 1.8 },
    { id: 'MOUNT_BR', xMm: 146.0, yMm: 196.0, rMm: 1.8 },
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
 * Pontes Moldadas com Cabos Rígidos Dobráveis CAT6 Azul 24 AWG para a Placa Universal Verde 57×74 Furos
 */
export const PERFBOARD_SOLDER_BRIDGES: PerfboardSolderBridge[] = [
  {
    id: 'CAT6-01',
    netName: 'Barramento +3.3V_AUDIO & Unmute XSMT (H3L) do DAC via Cabo Rígido CAT6 Laranja Sólido 24 AWG',
    domain: 'VCC_AUDIO_3V3',
    fromCoord: 'C19-L016 (Teensy 3.3V Sup. Esq.)',
    toCoord: 'C13-L008 (DAC XSMT) + C15-L008 (A3V3) + C21-L002 (DAC VIN) + Ponte 10Ω (C23→C26-L002)',
    pathCoords: [
      'C19-L016',
      'C19-L017→C09-L017',
      'C09-L012→C17-L012 (C_DAC+)',
      'C09-L009→C13-L008 (XSMT Unmute) + C15-L008 (A3V3)',
      'C09-L002→C21-L002 (DAC VIN)→C23-L002 (R_VDD 10Ω)',
      'C26-L002→C33-L002 (J_I2C)→C42-L006 (R_470Ω)→C42-L009 (6N138 Pino 8)',
    ],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    cat6ColorId: 'CAT6_ORANGE_SOLID',
    cutLengthMm: 112.5,
    instructions:
      'Extraia o fio rígido Laranja Sólido (24 AWG) do cabo CAT6 Azul. Dobre a 90° com alicate de bico saindo de C19-L016 pela Coluna 09, passe pelo positivo C_DAC+ (C17-L012), polarize os furos XSMT (C13-L008) e A3V3 (C15-L008) em +3.30V (destravando o Soft-Mute do DAC!) e suba até C21-L002 (DAC VIN) e C23-L002 (R_VDD 10Ω).',
  },
  {
    id: 'CAT6-02',
    netName: 'Estrela GND_AUDIO + Todos os Aterramentos do DAC (GND, SCK, FLT, DEMP, FMT e AGND) via CAT6 Branco/Azul',
    domain: 'GND_AUDIO',
    fromCoord: 'C18-L016 (Teensy GND Sup. Esq.)',
    toCoord: 'C21-L003 (DAC GND) + C21-L007 (DAC SCK) + Linha 008: C11(FLT), C12(DEMP), C14(FMT), C16(AGND)',
    pathCoords: [
      'C18-L016 (Estrela GND_AUDIO)',
      'C18-L012 (C_DAC-)',
      'C18-L007→C16-L008(AGND) + C14-L008(FMT) + C12-L008(DEMP) + C11-L008(FLT)',
      'C18-L003→C21-L003 (DAC GND)',
      'C20-L003→C20-L007→C21-L007 (DAC SCK Aterrado p/ PLL!)',
    ],
    wireType: 'SOLDA_TRILHA_ESTANHADA',
    cat6ColorId: 'CAT6_WHITE_BLUE',
    cutLengthMm: 88.0,
    instructions:
      'Use o fio rígido Branco/Azul (24 AWG) + ponte de cobre rígido nu 24 AWG: suba reto de C18-L016 por C_DAC- (C18-L012), aterre os furos inferiores C11 (FLT), C12 (DEMP), C14 (FMT — elimina 100% o ruído de rádio!) e C16 (AGND), conecte C21-L003 (DAC GND) e feche a ponte até C21-L007 (DAC SCK) para ativar a PLL interna do PCM5102A.',
  },
  {
    id: 'CAT6-03',
    netName: 'Word Clock I2S LCK Amortecido (Resistor R_LCK 47Ω entre C23-L013 e C23-L010 → C21-L004) via CAT6 Verde Sólido',
    domain: 'I2S_AUDIO',
    fromCoord: 'C23-L016 (Teensy Pino 20 LCK)',
    toCoord: 'C21-L004 (Dock DAC Pino 3 LCK)',
    pathCoords: [
      'C23-L016→C23-L013 (Entrada R_LCK 47Ω)',
      'C23-L010 (Saída R_LCK 47Ω)→C23-L004',
      'C21-L004 (Dobra 90° à esquerda na Linha 004 até DAC LCK)',
    ],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    cat6ColorId: 'CAT6_GREEN_SOLID',
    cutLengthMm: 38.5,
    instructions:
      'Suba 3 furos de C23-L016 até C23-L013, solde o resistor R_LCK (47Ω) verticalmente na Coluna 23 até C23-L010, e molde um fio rígido CAT6 Verde Sólido subindo reto na Coluna 23 até C23-L004 e dobrando 90° à esquerda até C21-L004 (DAC LCK).',
  },
  {
    id: 'CAT6-04',
    netName: 'Bit Clock I2S BCK Amortecido (Resistor Vertical R_BCK 47Ω na Coluna 21 entre C21-L013 e C21-L010 → C21-L006) via CAT6 Azul Sólido',
    domain: 'I2S_AUDIO',
    fromCoord: 'C22-L016 (Teensy Pino 21 BCK)',
    toCoord: 'C21-L006 (Dock DAC Pino 5 BCK)',
    pathCoords: [
      'C22-L016→C21-L013 (Entrada R_BCK 47Ω Vertical na Col 21)',
      'C21-L010 (Saída R_BCK 47Ω)→C22-L010→C22-L006',
      'C21-L006 (Entra à esquerda na Linha 006 até DAC BCK)',
    ],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    cat6ColorId: 'CAT6_BLUE_SOLID',
    cutLengthMm: 33.5,
    instructions:
      'Ligue C22-L016 a C21-L013, solde o resistor R_BCK (47Ω) verticalmente na Coluna 21 até C21-L010 (com a Coluna 22 livre entre R_BCK e R_LCK!), e molde um fio rígido CAT6 Azul Sólido subindo pela Coluna 22 até C22-L006 entrando em C21-L006 (DAC BCK).',
  },
  {
    id: 'CAT6-05',
    netName: 'Dados I2S DIN com Ponte Horizontal R_DIN (33Ω entre C25-L005 e C22-L005 → C21-L005) via CAT6 Branco/Laranja',
    domain: 'I2S_AUDIO',
    fromCoord: 'C25-L022 (Teensy Pino 7 DIN)',
    toCoord: 'C21-L005 (Dock DAC Pino 4 DIN)',
    pathCoords: [
      'C25-L022→C25-L019→C08-L019 (Corredor Esq.)',
      'C08-L001→C25-L001→C25-L005 (Entrada R_DIN 33Ω)',
      'C22-L005 (Saída R_DIN 33Ω saltando Col 23)→C21-L005 (DAC DIN)',
    ],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    cat6ColorId: 'CAT6_WHITE_ORANGE',
    cutLengthMm: 146.0,
    instructions:
      'Molde um fio rígido CAT6 Branco/Laranja 24 AWG saindo do Pino 7 (C25-L022) pelo corredor interno esquerdo (Coluna 08), subindo até a Linha 001 e descendo na Coluna 25 até C25-L005. Solde o resistor R_DIN (33Ω) horizontalmente de C25-L005 para C22-L005 (saltando por cima da trilha LCK na Coluna 23!) e una C22-L005 a C21-L005 (DAC DIN).',
  },
  {
    id: 'CAT6-06',
    netName: 'Entrada MIDI TRS P2 no Topo Traseiro (C38/C39-L002) → Optoacoplador 6N138 (C39-L010/L011) via Par Marrom CAT6',
    domain: 'MIDI_OPT',
    fromCoord: 'C38-L002 (RING) & C39-L002 (TIP) na Face Norte',
    toCoord: 'C39-L010 (6N138 Pino 2 Anodo) & C39-L011 (6N138 Pino 3 Catodo)',
    pathCoords: [
      'C38-L002→C38-L004 (R_220Ω Vertical)→C38-L007→C38-L010→C39-L010 (Pino 2 Anodo)',
      'C39-L002→C39-L007→C40-L007→C40-L011→C39-L011 (Pino 3 Catodo pelo canal interno)',
    ],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    cat6ColorId: 'CAT6_BROWN_SOLID',
    cutLengthMm: 36.0,
    instructions:
      'Com o conector P2 TRS MIDI na parte superior traseira (C38..C40-L002): ligue RING (C38-L002) via resistor vertical de 220Ω na Coluna 38 (C38-L004..L007) e fio rígido CAT6 Marrom Sólido até o Pino 2 do 6N138 (C39-L010). Ligue TIP (C39-L002) via fio rígido CAT6 Branco/Marrom pelo canal central (Coluna 40) até o Pino 3 do 6N138 (C39-L011).',
  },
  {
    id: 'CAT6-07',
    netName: 'Saída MIDI Isolada 6N138 Pino 6 VO (C42-L011 + Pull-up 470Ω) → Teensy Pino 0 RX1 (C18-L022) via CAT6 Marrom Sólido',
    domain: 'MIDI_OPT',
    fromCoord: 'C42-L011 (6N138 Pino 6 VO) + C44-L006 (Pull-up R_470Ω)',
    toCoord: 'C18-L022 (Teensy Pino 0 RX1 MIDI IN)',
    pathCoords: [
      'C44-L006 (R_470Ω Horizontal)→C44-L011→C42-L011 (6N138 Pino 6 VO)',
      'C42-L011→C48-L011→C48-L062 (Borda Direita fora da Tela TFT Horizontal)',
      'C48-L062→C05-L062→C05-L020→C18-L020→C18-L022 (Teensy Pino 0 RX1 sem cruzar a Tela TFT!)',
    ],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    cat6ColorId: 'CAT6_BROWN_SOLID',
    cutLengthMm: 298.0,
    instructions:
      'Molde um condutor rígido CAT6 Marrom Sólido 24 AWG com dobras de 90°: una o pull-up R_470Ω (C44-L006) ao Pino 6 do 6N138 (C42-L011), desça pela Coluna 48 (à direita da Tela TFT horizontal), contorne pela Linha 062 e suba pela Coluna 05 (à esquerda da Tela TFT horizontal, sem passar sobre o visor!) até entrar no Pino 0 (RX1 em C18-L022) da Teensy.',
  },
  {
    id: 'CAT6-08',
    netName: 'Descida Reta Sem Chicotes para a Tela TFT Horizontal: RST (Col 26), DC (Col 27) e CS (Col 28) via CAT6 Verde Sólido',
    domain: 'SPI_TFT',
    fromCoord: 'C26-L022 (Pino 8 RST), C27-L022 (Pino 9 DC), C28-L022 (Pino 10 CS)',
    toCoord: 'C26-L034 (RST), C27-L034 (DC), C28-L034 (CS) no Soquete Direto da Tela Horizontal',
    pathCoords: [
      'C26-L022→C26-L034 (Coluna 26 Reta · 30.5 mm)',
      'C27-L022→C27-L034 (Coluna 27 Reta · 30.5 mm)',
      'C28-L022→C28-L034 (Coluna 28 Reta · 30.5 mm)',
    ],
    wireType: 'SOLDA_TRILHA_ESTANHADA',
    cat6ColorId: 'CAT6_GREEN_SOLID',
    cutLengthMm: 38.5,
    instructions:
      'Corte 3 segmentos retos de 38.5 mm do fio rígido CAT6 Verde Sólido 24 AWG e solde paralelamente nas Colunas 26, 27 e 28 ligando diretamente os pinos 8, 9 e 10 da Teensy (Linha 022) ao soquete on-board da Tela TFT Horizontal (Linha 034) com zero chicotes e zero cruzamentos!',
  },
  {
    id: 'CAT6-09',
    netName: 'Dados SPI MOSI Amortecido com Resistor 33Ω (C29-L022 → C30-L025..L028 → C30-L034) via CAT6 Branco/Laranja',
    domain: 'SPI_TFT',
    fromCoord: 'C29-L022 (Teensy Pino 11 MOSI)',
    toCoord: 'C30-L034 (Pino 6 SDI do Soquete Direto da Tela Horizontal)',
    pathCoords: [
      'C29-L022→C30-L025 (Entrada R_MOSI 33Ω)',
      'C30-L028 (Saída R_MOSI 33Ω)→C30-L034 (Soquete Direto TFT SDI)',
    ],
    wireType: 'COMPONENTE_RESISTOR_TOPO',
    cat6ColorId: 'CAT6_WHITE_ORANGE',
    cutLengthMm: 33.0,
    instructions:
      'Ligue C29-L022 (Pino 11) a C30-L025, solde o resistor R_MOSI (33Ω) verticalmente entre C30-L025 e C30-L028, e siga reto com fio rígido CAT6 Branco/Laranja até C30-L034 (flanqueado por terras de blindagem em C29-L034 e C31-L034).',
  },
  {
    id: 'CAT6-10',
    netName: 'Clock SPI SCK 16 MHz c/ R_SCK 47Ω (C30-L016 → C35..C32-L026 → C32-L034) & +3.3V_TFT (C31-L022 → C34-L034) + Estrela GND_TFT',
    domain: 'SPI_TFT',
    fromCoord: 'C30-L016 (Pino 13 SCK), C31-L016 (GND_TFT) & C31-L022 (+3.3V_TFT)',
    toCoord: 'C32-L034 (SCK), C33/C31/C29-L034 (GND_TFT) & C34-L034 (+3.3V_TFT)',
    pathCoords: [
      'SCK (CAT6 Azul): C30-L016→C41-L019→C35-L026 (R_SCK 47Ω)→C32-L026→C32-L034',
      '+3.3V_TFT (CAT6 Laranja): C31-L022→C34-L024→C34-L030 (C_TFT+)→C34-L034',
      'GND_TFT (CAT6 Branco/Azul): C31-L016→C42-L018→C36-L025→C36-L035→C33/C31/C29-L034',
    ],
    wireType: 'TRILHA_GUARDA_GND',
    cat6ColorId: 'CAT6_BLUE_SOLID',
    cutLengthMm: 94.0,
    instructions:
      'Traga o Pino 13 (SCK) com fio rígido CAT6 Azul Sólido acompanhado lado a lado pelo fio Branco/Azul (GND_TFT de C31-L016) até C35-L026. Solde o resistor R_SCK (47Ω) de C35-L026 para C32-L026 (saltando sobre o barramento +3.3V_TFT na Coluna 34!) e desça reto na Coluna 32 até C32-L034.',
  },
];

/**
 * Tabela de Pinagem do Soquete On-Board Direto da Tela TFT Horizontal (J_TFT_EDGE · Linha 034 · Colunas 25..34)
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
    dockCoord: 'C25-L034',
    signalName: 'NC (SDO/MISO Isolado)',
    tftPinName: 'Pino 9 (SDO) NÃO CONECTAR!',
    cableGrouping: 'Isolado no Soquete (Sem Fio)',
    antiInterferenceRole: 'Elimina 100% a contenção tri-state e o retorno de ruído na linha MISO',
  },
  {
    dockPinNumber: 2,
    dockCoord: 'C26-L034',
    signalName: 'TFT_RESET (Direto Pino 8)',
    tftPinName: 'Pino 4 (RESET)',
    cableGrouping: 'CAT6 Verde Sólido 24 AWG (Reta Col 26)',
    antiInterferenceRole: 'Desce reto vertical na Coluna 26 (C26-L022→C26-L034) sem chicote e sem cruzamento',
  },
  {
    dockPinNumber: 3,
    dockCoord: 'C27-L034',
    signalName: 'TFT_DC (Direto Pino 9)',
    tftPinName: 'Pino 5 (DC / RS)',
    cableGrouping: 'CAT6 Verde Sólido 24 AWG (Reta Col 27)',
    antiInterferenceRole: 'Desce reto vertical na Coluna 27 (C27-L022→C27-L034) c/ blindagem 1.5 MHz no firmware',
  },
  {
    dockPinNumber: 4,
    dockCoord: 'C28-L034',
    signalName: 'TFT_CS (Direto Pino 10)',
    tftPinName: 'Pino 3 (CS)',
    cableGrouping: 'CAT6 Verde Sólido 24 AWG (Reta Col 28)',
    antiInterferenceRole: 'Desce reto vertical na Coluna 28 (C28-L022→C28-L034) sem chicote e sem cruzamento',
  },
  {
    dockPinNumber: 5,
    dockCoord: 'C29-L034',
    signalName: 'GND_TFT (Blindagem #1)',
    tftPinName: 'Barreira GND entre CS/DC e MOSI',
    cableGrouping: 'CAT6 Branco/Azul 24 AWG (Guarda GND)',
    antiInterferenceRole: 'Impede que o sinal MOSI (16 MHz) induza pulsos falsos nos pinos CS e DC',
  },
  {
    dockPinNumber: 6,
    dockCoord: 'C30-L034',
    signalName: 'SPI_SDI / MOSI (c/ 33Ω)',
    tftPinName: 'Pino 6 (SDI / MOSI)',
    cableGrouping: 'CAT6 Branco/Laranja 24 AWG + R_MOSI 33Ω',
    antiInterferenceRole: 'Amortecido por resistor de 33Ω (C30-L025..L028) e flanqueado por GND em C29 e C31',
  },
  {
    dockPinNumber: 7,
    dockCoord: 'C31-L034',
    signalName: 'GND_TFT (Blindagem #2)',
    tftPinName: 'Barreira GND entre MOSI e SCK',
    cableGrouping: 'CAT6 Branco/Azul 24 AWG (Guarda GND)',
    antiInterferenceRole: 'Isola 100% o clock SCK de 16 MHz da linha de dados MOSI na própria placa',
  },
  {
    dockPinNumber: 8,
    dockCoord: 'C32-L034',
    signalName: 'SPI_SCK 16 MHz (c/ 47Ω)',
    tftPinName: 'Pino 7 (SCK Clock)',
    cableGrouping: 'CAT6 Azul Sólido 24 AWG + R_SCK 47Ω',
    antiInterferenceRole: 'Amortecido por resistor de 47Ω (C35..C32-L026) e flanqueado por GND em C31 e C33',
  },
  {
    dockPinNumber: 9,
    dockCoord: 'C33-L034',
    signalName: 'GND_TFT (Terra Principal Tela)',
    tftPinName: 'Pino 2 (GND da Tela)',
    cableGrouping: 'CAT6 Branco/Azul 24 AWG (Estrela C31-L016)',
    antiInterferenceRole: 'Retorno dedicado ao pino GND C31-L016 da Teensy (100% separado do GND_AUDIO do DAC!)',
  },
  {
    dockPinNumber: 10,
    dockCoord: 'C34-L034',
    signalName: '+3.3V_TFT (Filtrado 47µF+100nF)',
    tftPinName: 'Pino 1 (VCC) + Pino 8 (LED)',
    cableGrouping: 'CAT6 Laranja Sólido 24 AWG (De C31-L022)',
    antiInterferenceRole: 'Alimentado pelo pino 3.3V inferior (C31-L022) com filtro C_TFT exclusivo em C34-L030',
  },
];

/**
 * Renderiza o Cartucho Oficial de Autoria ("Danilo Kosky") em SVG para ambas as faces da placa 57×74
 */
function renderDaniloKoskyCartoucheSvg(layerLabel: string): string {
  const c = JP8_PCB_SPEC.authorCartouche;
  const cx = (c.xMm + c.widthMm / 2).toFixed(2);
  return [
    `    <!-- Cartucho Oficial de Engenharia e Autoria: Danilo Kosky -->`,
    `    <rect x="${c.xMm}" y="${c.yMm}" width="${c.widthMm}" height="${c.heightMm}" rx="0.8" fill="#FFFFFF" stroke="#000000" stroke-width="0.55" />`,
    `    <rect x="${(c.xMm + 0.8).toFixed(2)}" y="${(c.yMm + 0.8).toFixed(2)}" width="${(c.widthMm - 1.6).toFixed(2)}" height="${(c.heightMm - 1.6).toFixed(2)}" rx="0.4" fill="none" stroke="#000000" stroke-width="0.28" />`,
    `    <line x1="${(c.xMm + 0.8).toFixed(2)}" y1="${(c.yMm + 4.0).toFixed(2)}" x2="${(c.xMm + c.widthMm - 0.8).toFixed(2)}" y2="${(c.yMm + 4.0).toFixed(2)}" stroke="#000000" stroke-width="0.25" />`,
    `    <line x1="${(c.xMm + 0.8).toFixed(2)}" y1="${(c.yMm + 11.2).toFixed(2)}" x2="${(c.xMm + c.widthMm - 0.8).toFixed(2)}" y2="${(c.yMm + 11.2).toFixed(2)}" stroke="#000000" stroke-width="0.25" />`,
    `    <text x="${cx}" y="${(c.yMm + 3.0).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.4" fill="#000000">${c.projectTitle}</text>`,
    `    <text x="${cx}" y="${(c.yMm + 8.8).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="3.6" letter-spacing="0.2" fill="#000000">${c.authorName}</text>`,
    `    <text x="${cx}" y="${(c.yMm + 13.3).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.3" fill="#000000">${c.revision} · ${layerLabel}</text>`,
  ].join('\n');
}

/**
 * FACE 1 (LADO DO COBRE / TRILHAS RÍGIDAS CAT6 1:1 — 150.0mm × 200.0mm · 57×74 Furos)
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

  const cartoucheSvg = renderDaniloKoskyCartoucheSvg('COPPER / CAT6');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}">
  <title>JP-8 Teensy 4.1 57x74 Monolithic CAT6 PCB Mask 1:1 DRC-Verified — Danilo Kosky (${mirrored ? 'MIRRORED FOR TONER TRANSFER' : 'NORMAL VIEW'})</title>
  <rect x="0" y="0" width="${widthMm}" height="${heightMm}" fill="#FFFFFF" />
  <rect x="0.5" y="0.5" width="${(widthMm - 1.0).toFixed(1)}" height="${(heightMm - 1.0).toFixed(1)}" fill="none" stroke="#000000" stroke-width="0.5" />
  <circle cx="4.0" cy="4.0" r="1.8" fill="#000000" />
  <circle cx="4.0" cy="4.0" r="1.0" fill="#FFFFFF" />
  <circle cx="${(widthMm - 4.0).toFixed(1)}" cy="4.0" r="1.8" fill="#000000" />
  <circle cx="${(widthMm - 4.0).toFixed(1)}" cy="4.0" r="1.0" fill="#FFFFFF" />
  <circle cx="4.0" cy="${(heightMm - 4.0).toFixed(1)}" r="1.8" fill="#000000" />
  <circle cx="4.0" cy="${(heightMm - 4.0).toFixed(1)}" r="1.0" fill="#FFFFFF" />
  <circle cx="${(widthMm - 4.0).toFixed(1)}" cy="${(heightMm - 4.0).toFixed(1)}" r="1.8" fill="#000000" />
  <circle cx="${(widthMm - 4.0).toFixed(1)}" cy="${(heightMm - 4.0).toFixed(1)}" r="1.0" fill="#FFFFFF" />

  ${transformOpen}
${traceElements}
${padElements}
    <rect x="12.0" y="172.0" width="10" height="2.6" fill="#FFFFFF" stroke="#000000" stroke-width="0.3" />
    <text x="17.0" y="173.8" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.4" fill="#000000">10.0 mm</text>
${cartoucheSvg}
  </g>
</svg>`;
}

/**
 * FACE 2 (LADO DOS COMPONENTES / TOP SILKSCREEN & GABARITO DE DOBRA CAT6 1:1 — 150.0mm × 200.0mm · 57×74 Furos)
 */
export function generateTopSilkscreenSvg1to1(mirroredForIronTransfer: boolean): string {
  const pads = buildPcbPads();
  const { widthMm, heightMm } = JP8_PCB_SPEC;

  const transformOpen = mirroredForIronTransfer
    ? `<g transform="translate(${widthMm}, 0) scale(-1, 1)">`
    : `<g>`;

  const drillGuides = pads
    .map((p) => {
      if (p.isSquare) {
        return `    <rect x="${(p.xMm - 0.65).toFixed(2)}" y="${(p.yMm - 0.65).toFixed(2)}" width="1.3" height="1.3" fill="none" stroke="#000000" stroke-width="0.22" />`;
      }
      return `    <circle cx="${p.xMm}" cy="${p.yMm}" r="0.55" fill="none" stroke="#000000" stroke-width="0.2" />`;
    })
    .join('\n');

  // 1. Contorno Escala Real 1:1 do DAC GY-PCM5102A (32.0 mm × 17.0 mm): Col 8.4..21.0, Row 1.5..8.2
  const dacTopLeft = gridToMm(8.4, 1.5);
  const dacBotRight = gridToMm(21.0, 8.2);
  const dacW = (dacBotRight.xMm - dacTopLeft.xMm).toFixed(2);
  const dacH = (dacBotRight.yMm - dacTopLeft.yMm).toFixed(2);
  const dacP2Center = gridToMm(10.5, 1.5);
  const dacDockX = gridToMm(21, 2).xMm;

  // 2. Contorno do Jack P2 TRS MIDI IN na Face Norte (Col 37.5..40.5, Row 1.5..5.0)
  const midiTopLeft = gridToMm(37.5, 1.5);
  const midiBotRight = gridToMm(40.5, 5.0);
  const midiW = (midiBotRight.xMm - midiTopLeft.xMm).toFixed(2);
  const midiH = (midiBotRight.yMm - midiTopLeft.yMm).toFixed(2);
  const midiP2Center = gridToMm(39.0, 1.5);

  // 3. Contorno da Teensy 4.1 Horizontal (Col 16.6..40.4, Row 15.5..22.5)
  const teensyTL = gridToMm(16.6, 15.5);
  const teensyBR = gridToMm(40.4, 22.5);

  // 4. Contorno do Optoacoplador 6N138 (Col 38.6..42.4, Row 8.6..12.4)
  const optoTL = gridToMm(38.6, 8.6);
  const optoBR = gridToMm(42.4, 12.4);

  // 5. Contorno em Escala Real 1:1 da Tela TFT 2.8" ILI9341 Horizontal (86.0 mm × 50.0 mm): Col 12.0..45.8, Row 34.0..53.7
  const tftBodyTL = gridToMm(12.0, 34.0);
  const tftBodyBR = gridToMm(45.8, 53.7);
  const tftDockTL = gridToMm(24.5, 33.4);
  const tftDockBR = gridToMm(34.5, 34.6);

  // 6. Contornos de J_MUX (Col 16.5..22.5, Row 57.4..58.6) e J_I2C (Col 29.5..33.5, Row 1.4..2.6)
  const muxDockTL = gridToMm(16.5, 57.4);
  const muxDockBR = gridToMm(22.5, 58.6);
  const i2cDockTL = gridToMm(29.5, 1.4);
  const i2cDockBR = gridToMm(33.5, 2.6);

  const passivesSvg = PCB_PASSIVE_COMPONENTS.map((pas) => {
    const p1 = gridToMm(pas.col1, pas.row1);
    const p2 = gridToMm(pas.col2, pas.row2);
    const mx = (p1.xMm + p2.xMm) / 2;
    const my = (p1.yMm + p2.yMm) / 2;
    const isVert = pas.orientation === 'VERTICAL';
    const bodyW = isVert ? 1.7 : pas.kind === 'CAPACITOR_DECOUPLING' ? 2.2 : 4.2;
    const bodyH = isVert ? 4.2 : pas.kind === 'CAPACITOR_DECOUPLING' ? 1.6 : 1.7;
    const calloutX = Number((mx + pas.calloutOffsetMm.dx).toFixed(2));
    const calloutY = Number((my + pas.calloutOffsetMm.dy).toFixed(2));
    const labelText = `${pas.designator} ${pas.valueLabel}`;
    return [
      `    <!-- ${pas.fullTitle} -->`,
      `    <line x1="${p1.xMm}" y1="${p1.yMm}" x2="${p2.xMm}" y2="${p2.yMm}" stroke="#000000" stroke-width="0.55" />`,
      `    <circle cx="${p1.xMm}" cy="${p1.yMm}" r="0.85" fill="none" stroke="#000000" stroke-width="0.32" />`,
      `    <circle cx="${p2.xMm}" cy="${p2.yMm}" r="0.85" fill="none" stroke="#000000" stroke-width="0.32" />`,
      `    <rect x="${(mx - bodyW / 2).toFixed(2)}" y="${(my - bodyH / 2).toFixed(2)}" width="${bodyW.toFixed(2)}" height="${bodyH.toFixed(2)}" rx="0.55" fill="#FFFFFF" stroke="#000000" stroke-width="0.42" />`,
      `    <line x1="${mx.toFixed(2)}" y1="${my.toFixed(2)}" x2="${calloutX}" y2="${calloutY}" stroke="#000000" stroke-width="0.24" stroke-dasharray="0.6,0.4" />`,
      `    <rect x="${(calloutX - 3.3).toFixed(2)}" y="${(calloutY - 1.05).toFixed(2)}" width="6.6" height="2.1" rx="0.35" fill="#FFFFFF" stroke="#000000" stroke-width="0.28" />`,
      `    <text x="${calloutX}" y="${(calloutY + 0.4).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.0" fill="#000000">${labelText}</text>`,
    ].join('\n');
  }).join('\n');

  const cartoucheSvg = renderDaniloKoskyCartoucheSvg('TOP SILK 57×74');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}">
  <title>JP-8 Teensy 4.1 57x74 Top Component Silkscreen 1:1 — Danilo Kosky (${mirroredForIronTransfer ? 'MIRRORED FOR IRON TRANSFER ON TOP SIDE' : 'NORMAL TOP COMPONENT VIEW'})</title>
  <rect x="0" y="0" width="${widthMm}" height="${heightMm}" fill="#FFFFFF" />
  <rect x="0.5" y="0.5" width="${(widthMm - 1.0).toFixed(1)}" height="${(heightMm - 1.0).toFixed(1)}" fill="none" stroke="#000000" stroke-width="0.5" />
  <circle cx="4.0" cy="4.0" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />
  <circle cx="${(widthMm - 4.0).toFixed(1)}" cy="4.0" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />
  <circle cx="4.0" cy="${(heightMm - 4.0).toFixed(1)}" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />
  <circle cx="${(widthMm - 4.0).toFixed(1)}" cy="${(heightMm - 4.0).toFixed(1)}" r="1.8" fill="none" stroke="#000000" stroke-width="0.4" />

  ${transformOpen}
${drillGuides}

    <!-- 1. Contorno Escala Real 1:1 do Módulo DAC GY-PCM5102A (32.0 mm × 17.0 mm) + Bocal P2 na Face Norte -->
    <rect x="${dacTopLeft.xMm}" y="${dacTopLeft.yMm}" width="${dacW}" height="${dacH}" rx="0.8" fill="none" stroke="#000000" stroke-width="0.55" />
    <rect x="${(dacDockX - 1.1).toFixed(2)}" y="${(dacTopLeft.yMm + 0.5).toFixed(2)}" width="2.2" height="${(Number(dacH) - 1.0).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.38" />
    <rect x="${(dacP2Center.xMm - 3.1).toFixed(2)}" y="${(dacTopLeft.yMm + 0.2).toFixed(2)}" width="6.2" height="5.8" fill="none" stroke="#000000" stroke-width="0.38" />
    <rect x="${(dacP2Center.xMm - 2.0).toFixed(2)}" y="0.5" width="4.0" height="${(dacTopLeft.yMm - 0.5).toFixed(2)}" fill="#000000" />
    <text x="${(dacTopLeft.xMm + Number(dacW) / 2 - 1.2).toFixed(2)}" y="${(dacTopLeft.yMm + 8.6).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="1.95" fill="#000000">GY-PCM5102A DAC (1:1)</text>
    <text x="${(dacTopLeft.xMm + Number(dacW) / 2 - 1.2).toFixed(2)}" y="${(dacTopLeft.yMm + 11.0).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.35" fill="#000000">32.0mm × 17.0mm (1.26×0.67in)</text>
    <text x="${(dacTopLeft.xMm + Number(dacW) / 2 - 1.2).toFixed(2)}" y="${(dacTopLeft.yMm + 13.8).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="800" font-size="1.3" fill="#000000">▲ P2 LINE OUT (TRASEIRA)</text>

    <!-- 2. Contorno do Jack P2 TRS MIDI IN Alinhado na Mesma Face Norte (C38..C40-L002) -->
    <rect x="${midiTopLeft.xMm}" y="${midiTopLeft.yMm}" width="${midiW}" height="${midiH}" rx="0.6" fill="none" stroke="#000000" stroke-width="0.45" />
    <rect x="${(midiP2Center.xMm - 2.0).toFixed(2)}" y="0.5" width="4.0" height="${(midiTopLeft.yMm - 0.5).toFixed(2)}" fill="#000000" />
    <text x="${midiP2Center.xMm}" y="${(midiTopLeft.yMm + 5.8).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="800" font-size="1.35" fill="#000000">▲ P2 TRS MIDI IN</text>

    <!-- 3. Contorno Escala Real 1:1 da Teensy 4.1 Horizontal (C17..C40, L016..L022 · 61.0 mm × 17.8 mm) -->
    <rect x="${teensyTL.xMm}" y="${teensyTL.yMm}" width="${(teensyBR.xMm - teensyTL.xMm).toFixed(2)}" height="${(teensyBR.yMm - teensyTL.yMm).toFixed(2)}" rx="0.8" fill="none" stroke="#000000" stroke-width="0.55" />
    <text x="${((teensyTL.xMm + teensyBR.xMm) / 2).toFixed(2)}" y="${((teensyTL.yMm + teensyBR.yMm) / 2 - 0.4).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="2.3" fill="#000000">PJRC TEENSY 4.1 HORIZONTAL (C17..C40 · L016/L022)</text>
    <text x="${((teensyTL.xMm + teensyBR.xMm) / 2).toFixed(2)}" y="${((teensyTL.yMm + teensyBR.yMm) / 2 + 2.0).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.35" fill="#000000">◄ USB (COL 17) · ROTEAMENTO RÍGIDO MOLDADO CAT6 AZUL 24 AWG</text>

    <!-- 4. Contorno do Optoacoplador 6N138 (DIP-8 · C39..C42-L009..L012) -->
    <rect x="${optoTL.xMm}" y="${optoTL.yMm}" width="${(optoBR.xMm - optoTL.xMm).toFixed(2)}" height="${(optoBR.yMm - optoTL.yMm).toFixed(2)}" rx="0.4" fill="none" stroke="#000000" stroke-width="0.45" />
    <text x="${((optoTL.xMm + optoBR.xMm) / 2).toFixed(2)}" y="${((optoTL.yMm + optoBR.yMm) / 2 + 0.5).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="800" font-size="1.6" fill="#000000">6N138</text>

    <!-- 5. Contorno Escala Real 1:1 da Tela TFT 2.8" ILI9341 Horizontal (86.0mm × 50.0mm · Sem Chicotes!) -->
    <rect x="${tftBodyTL.xMm}" y="${tftBodyTL.yMm}" width="${(tftBodyBR.xMm - tftBodyTL.xMm).toFixed(2)}" height="${(tftBodyBR.yMm - tftBodyTL.yMm).toFixed(2)}" rx="1.2" fill="none" stroke="#000000" stroke-width="0.6" stroke-dasharray="2.5,1.2" />
    <rect x="${tftDockTL.xMm}" y="${tftDockTL.yMm}" width="${(tftDockBR.xMm - tftDockTL.xMm).toFixed(2)}" height="${(tftDockBR.yMm - tftDockTL.yMm).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.55" />
    <text x="${((tftBodyTL.xMm + tftBodyBR.xMm) / 2).toFixed(2)}" y="${((tftBodyTL.yMm + tftBodyBR.yMm) / 2).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="2.6" fill="#000000">TELA TFT 2.8" SPI ILI9341 HORIZONTAL (86.0 × 50.0 mm)</text>
    <text x="${((tftBodyTL.xMm + tftBodyBR.xMm) / 2).toFixed(2)}" y="${((tftBodyTL.yMm + tftBodyBR.yMm) / 2 + 3.2).toFixed(2)}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="1.5" fill="#000000">ENCAIXADA DIRETO NO SOQUETE J_TFT (LINHA 034 · COL 25..34) · ZERO CHICOTES!</text>

    <!-- 6. Contornos de J_MUX (C17..C22-L058) e J_I2C (C30..C33-L002) -->
    <rect x="${muxDockTL.xMm}" y="${muxDockTL.yMm}" width="${(muxDockBR.xMm - muxDockTL.xMm).toFixed(2)}" height="${(muxDockBR.yMm - muxDockTL.yMm).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.45" />
    <rect x="${i2cDockTL.xMm}" y="${i2cDockTL.yMm}" width="${(i2cDockBR.xMm - i2cDockTL.xMm).toFixed(2)}" height="${(i2cDockBR.yMm - i2cDockTL.yMm).toFixed(2)}" fill="none" stroke="#000000" stroke-width="0.45" />

    <!-- 7. Resistores e Capacitores THT -->
${passivesSvg}

    <!-- 8. Cartucho Oficial Danilo Kosky na Face dos Componentes -->
${cartoucheSvg}
  </g>
</svg>`;
}
