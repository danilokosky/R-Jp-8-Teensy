/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Roland Jupiter-8 Teensy 4.1 — Shared PCB Primitives, DRC Engine, Phenolic Trace Maximizer
 * & Raised 8-Button Daughterboard (76.0 × 38.0 mm — 1-Face B.Cu / 2-Face PTH, 0 Jumpers).
 *
 * Mainboard geometry & routing live in jp8CustomPcbRev83.ts (200.0 × 150.0 mm).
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
  revision: 'REV 8.4 · 1 FACE (B.Cu) · 0 JUMPERS · PINOS MACHO NOS 2 LADOS',
  widthMm: 76.0,
  heightMm: 38.0,
  thicknessMm: 1.6,
  layers: 1,
  copperOz: 1.0,
  minTrackMm: 1.6,
  minClearanceMm: 0.5,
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
      padDiameterMm: 2.0,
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
      padDiameterMm: 2.0,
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
      padDiameterMm: 2.6,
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
      padDiameterMm: 2.6,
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
      padDiameterMm: 2.6,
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
      padDiameterMm: 2.6,
      shape: 'circle',
      netId: 'GND',
      group: 'GND_PLANE',
    });
  });

  return pads;
}

const RAW_BUTTON_SUBBOARD_TRACES: ReadonlyArray<CustomPcbTrace> = [
  // Left Half (SW1/SW5/SW2/SW6 -> P_BTN_L) — Exact Firmware PanelButton Order (GPB0..GPB3), 0 Jumpers!
  {
    id: 'SUB_TR_SW1_GPB0',
    netId: 'BTN_GPB0',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 1.0,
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
    widthMm: 1.0,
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
    widthMm: 1.0,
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
    widthMm: 1.0,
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
    widthMm: 1.0,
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
    widthMm: 1.0,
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
    widthMm: 1.0,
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
    widthMm: 1.0,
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
    widthMm: 1.35,
    labelPt: 'Barramento GND Perimetral Superior (P_BTN_L.5 ↔ P_BTN_R.5)',
    descriptionPt: 'Trilha super-larga GND (2.05mm p/ fenolite/percloreto) contornando o topo da placa filha e unindo ambos os pinos terra laterais.',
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
    widthMm: 1.25,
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
    widthMm: 1.25,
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
    widthMm: 1.25,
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
    widthMm: 1.25,
    labelPt: 'GND Coluna 4 (SW4 + SW8)',
    descriptionPt: 'Aterramento vertical da coluna Amarela (SW4/SW8) descendo da barra GND superior.',
    points: [
      { xMm: 55.75, yMm: 2.4 },
      { xMm: 55.75, yMm: 29.5 },
    ],
  },
];

// --- Mathematical DRC Engine & Symmetric Phenolic Copper Width Maximizer ---
interface Point2D {
  xMm: number;
  yMm: number;
}

export interface CopperKeepoutStroke {
  readonly widthMm: number;
  readonly closed?: boolean;
  readonly points: ReadonlyArray<{ xMm: number; yMm: number }>;
}

export interface PhenolicWidthMaximizeOptions {
  readonly spec: Pick<CustomPcbSpec, 'widthMm' | 'heightMm' | 'mountingHoles'>;
  readonly pads: ReadonlyArray<CustomPcbPad>;
  readonly traces: ReadonlyArray<CustomPcbTrace>;
  readonly maxSignalWidthMm: number;
  readonly maxPowerWidthMm: number;
  readonly maxGndWidthMm: number;
  readonly minTraceClearanceMm: number;
  readonly minPadClearanceMm: number;
  readonly minHoleClearanceMm: number;
  readonly minEdgeClearanceMm: number;
  readonly stepMm?: number;
  readonly keepoutStrokes?: ReadonlyArray<CopperKeepoutStroke>;
  readonly minKeepoutClearanceMm?: number;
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

function segmentToSegmentDistance(a1: Point2D, a2: Point2D, b1: Point2D, b2: Point2D): number {
  if (segmentsProperlyIntersect(a1, a2, b1, b2)) return 0;
  return Math.min(
    pointToSegmentDistance(a1, b1, b2),
    pointToSegmentDistance(a2, b1, b2),
    pointToSegmentDistance(b1, a1, a2),
    pointToSegmentDistance(b2, a1, a2)
  );
}

/**
 * Deterministic symmetric round-robin copper trace width maximizer for phenolic / ferric-chloride DIY etching.
 * Grows every trace in small uniform increments (default 0.05mm) while strictly respecting edge-to-edge clearances
 * to foreign traces, foreign pads, mounting holes, board edges, and optional B.Cu copper logo strokes.
 */
export function maximizePhenolicCopperTraces(opts: PhenolicWidthMaximizeOptions): CustomPcbTrace[] {
  const {
    spec,
    pads,
    traces,
    maxSignalWidthMm,
    maxPowerWidthMm,
    maxGndWidthMm,
    minTraceClearanceMm,
    minPadClearanceMm,
    minHoleClearanceMm,
    minEdgeClearanceMm,
    stepMm = 0.05,
    keepoutStrokes = [],
    minKeepoutClearanceMm = 2.05,
  } = opts;

  const n = traces.length;
  const widths = traces.map((t) => t.widthMm);
  const caps = traces.map((t) => {
    if (t.netId === 'GND' || t.group === 'GND_PLANE') return maxGndWidthMm;
    if (
      t.netId === 'VCC_3V3' ||
      t.netId === 'VIN_USB' ||
      t.netId === 'DAC_XSMT_3V3' ||
      t.group === 'POWER_3V3'
    ) {
      return maxPowerWidthMm;
    }
    return maxSignalWidthMm;
  });

  // Precompute static upper bound for each trace against pads, mounting holes, board edges, and copper keepout strokes.
  const staticCaps = traces.map((tr, idx) => {
    let maxW = caps[idx];

    // 1. Board edge clearance
    for (const pt of tr.points) {
      const edgeDist = Math.min(
        pt.xMm,
        spec.widthMm - pt.xMm,
        pt.yMm,
        spec.heightMm - pt.yMm
      );
      const allowed = 2 * (edgeDist - minEdgeClearanceMm);
      if (allowed < maxW) maxW = allowed;
    }

    // 2. Foreign pads & mounting holes
    for (let s = 0; s < tr.points.length - 1; s++) {
      const a = tr.points[s];
      const b = tr.points[s + 1];

      for (const pad of pads) {
        if (pad.netId === tr.netId) continue;
        const dist = pointToSegmentDistance(pad, a, b);
        const allowed = 2 * (dist - pad.padDiameterMm / 2 - minPadClearanceMm);
        if (allowed < maxW) maxW = allowed;
      }

      for (const mh of spec.mountingHoles) {
        const dist = pointToSegmentDistance(mh, a, b);
        const allowed = 2 * (dist - mh.padMm / 2 - minHoleClearanceMm);
        if (allowed < maxW) maxW = allowed;
      }

      // 3. Optional B.Cu copper logo / keepout strokes
      for (const st of keepoutStrokes) {
        const halfSt = st.widthMm / 2;
        const count = st.closed ? st.points.length : st.points.length - 1;
        for (let k = 0; k < count; k++) {
          const c = st.points[k];
          const d = st.points[(k + 1) % st.points.length];
          const dist = segmentToSegmentDistance(a, b, c, d);
          const allowed = 2 * (dist - halfSt - minKeepoutClearanceMm);
          if (allowed < maxW) maxW = allowed;
        }
      }
    }

    // Never shrink below initial validated trace width
    return Math.max(tr.widthMm, Math.floor(maxW / stepMm + 1e-9) * stepMm);
  });

  // Precompute exact minimum center-to-center distance between every pair of different-net same-layer traces.
  const neighbors: Array<Array<{ otherIdx: number; minCenterDist: number }>> = Array.from(
    { length: n },
    () => []
  );
  const maxPossibleReach = Math.max(maxSignalWidthMm, maxPowerWidthMm, maxGndWidthMm) + minTraceClearanceMm + 0.5;

  for (let i = 0; i < n; i++) {
    const trA = traces[i];
    for (let j = i + 1; j < n; j++) {
      const trB = traces[j];
      if (trA.layer !== trB.layer || trA.netId === trB.netId) continue;

      let minDist = Infinity;
      for (let sa = 0; sa < trA.points.length - 1; sa++) {
        const a1 = trA.points[sa];
        const a2 = trA.points[sa + 1];
        for (let sb = 0; sb < trB.points.length - 1; sb++) {
          const d = segmentToSegmentDistance(a1, a2, trB.points[sb], trB.points[sb + 1]);
          if (d < minDist) minDist = d;
        }
      }

      if (minDist < maxPossibleReach) {
        neighbors[i].push({ otherIdx: j, minCenterDist: minDist });
        neighbors[j].push({ otherIdx: i, minCenterDist: minDist });
      }
    }
  }

  // Symmetric round-robin expansion (+stepMm per trace per pass) so parallel buses grow uniformly.
  let grew = true;
  while (grew) {
    grew = false;
    for (let i = 0; i < n; i++) {
      const nextW = Number((widths[i] + stepMm).toFixed(2));
      if (nextW > staticCaps[i] + 1e-6) continue;

      let ok = true;
      const list = neighbors[i];
      for (let k = 0; k < list.length; k++) {
        const nb = list[k];
        const edgeGap = nb.minCenterDist - nextW / 2 - widths[nb.otherIdx] / 2;
        if (edgeGap < minTraceClearanceMm - 1e-6) {
          ok = false;
          break;
        }
      }

      if (ok) {
        widths[i] = nextW;
        grew = true;
      }
    }
  }

  return traces.map((tr, idx) => ({
    ...tr,
    widthMm: Number(widths[idx].toFixed(2)),
  }));
}

export const BUTTON_SUBBOARD_TRACES: ReadonlyArray<CustomPcbTrace> = maximizePhenolicCopperTraces({
  spec: BUTTON_SUBBOARD_SPEC,
  pads: buildButtonSubboardPads(),
  traces: RAW_BUTTON_SUBBOARD_TRACES,
  maxSignalWidthMm: 2.0,
  maxPowerWidthMm: 2.2,
  maxGndWidthMm: 2.8,
  minTraceClearanceMm: 0.5,
  minPadClearanceMm: 0.5,
  minHoleClearanceMm: 0.65,
  minEdgeClearanceMm: 1.0,
  stepMm: 0.05,
});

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


export function validateButtonSubboardDrc(): CustomPcbDrcReport {
  return runSingleSidedDrc(
    BUTTON_SUBBOARD_SPEC,
    buildButtonSubboardPads(),
    BUTTON_SUBBOARD_TRACES,
    0,
    0
  );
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
  lines.push('(kicad_pcb (version 20221018) (generator jp8_button_daughterboard_rev8_3)');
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
    'JP-8 BOTÕES',
    36.4,
    36.2,
    1.45
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="${-margin} ${-margin} ${totalW} ${totalH}">
  <!-- JP-8 Raised Button Daughterboard Single-Sided Toner-Transfer Photolith (Rev 8.4 — 76x38 mm) -->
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

