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
  revision: 'REV 8.4 · 1 FACE (B.Cu) · 0 JUMPERS · DUAL FOOTPRINT 12×12mm & 6×6mm',
  widthMm: 76.0,
  heightMm: 38.0,
  thicknessMm: 1.6,
  layers: 1,
  copperOz: 1.0,
  minTrackMm: 0.9,
  minClearanceMm: 0.5,
  mountingHoles: [],
};

/**
 * 8 Large 12x12mm (or 6x6mm) Colored Tactile Switches (2x4 Grid) mounted on the separate 76x38mm Button Daughterboard,
 * plugged into J_BTN_L (1x5 female) & J_BTN_R (1x5 female) at +8.5mm so buttons sit flush with the raised TFT!
 * Left-to-right upright color order: Azul, Verde, Vermelho, Amarelo.
 *
 * CRITICAL SWITCH ORIENTATION (100% verified for 12x12x7.3mm & 6x6mm 4-pin tactile switches):
 * - Horizontal X span = 5.00 mm (subCx ± 2.50 mm) is the OPEN SWITCH CONTACT (SIG on one side, GND on the other).
 * - Vertical Y span = 12.50 mm (subCy ± 6.25 mm for 12x12mm / universal perfboard 5x2 grid) AND
 *   6.50 mm (subCy ± 3.25 mm for 6x6mm) are the INTERNALLY SHORTED lead-frame sides!
 * Zero jumpers on the Button Daughterboard!
 */
export const TACTILE_BUTTON_SPECS: ReadonlyArray<TactileButtonSpec> = [
  // Exact 1-to-1 mapping with C++ firmware enum PanelButton (GPB0..GPB7 on MCP23017 Port B)!
  // Upper row (subCy = 11.45 mm -> mainboard y = 116.45 mm)
  { refDes: 'SW1', cx: 69.0, cy: 116.45, subCx: 17.0, subCy: 11.45, sigOnRight: false, capColor: 'BLUE', capHex: '#2563EB', capBorderHex: '#93C5FD', labelPt: 'PÁG-', mcpPin: 'GPB0 (Pin 1)', headerPin: 'P_BTN_L.1', netId: 'BTN_GPB0' },
  { refDes: 'SW2', cx: 83.0, cy: 116.45, subCx: 31.0, subCy: 11.45, sigOnRight: false, capColor: 'GREEN', capHex: '#16A34A', capBorderHex: '#86EFAC', labelPt: 'R2', mcpPin: 'GPB2 (Pin 3)', headerPin: 'P_BTN_L.3', netId: 'BTN_GPB2' },
  { refDes: 'SW3', cx: 97.0, cy: 116.45, subCx: 45.0, subCy: 11.45, sigOnRight: true, capColor: 'RED', capHex: '#DC2626', capBorderHex: '#FCA5A5', labelPt: 'R3', mcpPin: 'GPB4 (Pin 5)', headerPin: 'P_BTN_R.4', netId: 'BTN_GPB4' },
  { refDes: 'SW4', cx: 111.0, cy: 116.45, subCx: 59.0, subCy: 11.45, sigOnRight: true, capColor: 'YELLOW', capHex: '#EAB308', capBorderHex: '#FEF08A', labelPt: 'R5', mcpPin: 'GPB6 (Pin 7)', headerPin: 'P_BTN_R.2', netId: 'BTN_GPB6' },
  // Lower row (subCy = 26.55 mm -> mainboard y = 131.55 mm; 15.10 mm vertical pitch clears 12.50 mm switch legs with >= 0.60 mm!)
  { refDes: 'SW5', cx: 69.0, cy: 131.55, subCx: 17.0, subCy: 26.55, sigOnRight: false, capColor: 'BLUE', capHex: '#2563EB', capBorderHex: '#93C5FD', labelPt: 'R1', mcpPin: 'GPB1 (Pin 2)', headerPin: 'P_BTN_L.2', netId: 'BTN_GPB1' },
  { refDes: 'SW6', cx: 83.0, cy: 131.55, subCx: 31.0, subCy: 26.55, sigOnRight: false, capColor: 'GREEN', capHex: '#16A34A', capBorderHex: '#86EFAC', labelPt: 'PÁG+', mcpPin: 'GPB3 (Pin 4)', headerPin: 'P_BTN_L.4', netId: 'BTN_GPB3' },
  { refDes: 'SW7', cx: 97.0, cy: 131.55, subCx: 45.0, subCy: 26.55, sigOnRight: true, capColor: 'RED', capHex: '#DC2626', capBorderHex: '#FCA5A5', labelPt: 'R4', mcpPin: 'GPB5 (Pin 6)', headerPin: 'P_BTN_R.3', netId: 'BTN_GPB5' },
  { refDes: 'SW8', cx: 111.0, cy: 131.55, subCx: 59.0, subCy: 26.55, sigOnRight: true, capColor: 'YELLOW', capHex: '#EAB308', capBorderHex: '#FEF08A', labelPt: 'R6', mcpPin: 'GPB7 (Pin 8)', headerPin: 'P_BTN_R.1', netId: 'BTN_GPB7' },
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
      drillMm: 1.05,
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
      drillMm: 1.05,
      padDiameterMm: 2.0,
      shape: idx === 0 ? 'rect' : 'circle',
      netId: p.net,
      group: p.grp,
    });
  });

  // 3. SW1..SW8: 8x Universal Dual-Footprint Tactile Switches (fits BOTH 12x12mm @ 5.0x12.5mm AND 6x6mm @ 5.0x6.5mm!)
  //    X = subCx ± 2.50 mm (5.00 mm OPEN switch contact: SIG column vs GND column — NEVER dead-shorts!)
  //    Y = subCy ± 6.25 mm (12.50 mm outer pads for 12x12x7.3mm) + subCy ± 3.25 mm (6.50 mm inner pads for 6x6mm)
  TACTILE_BUTTON_SPECS.forEach((sw) => {
    const sigX = Number((sw.sigOnRight ? sw.subCx + 2.5 : sw.subCx - 2.5).toFixed(2));
    const gndX = Number((sw.sigOnRight ? sw.subCx - 2.5 : sw.subCx + 2.5).toFixed(2));

    // Outer 12x12mm (5.0 x 12.5 mm) pins (1..4) + Inner 6x6mm (5.0 x 6.5 mm) coaxial pins (1B..4B)
    const switchPins: Array<{
      idSuffix: string;
      pinNumber: string;
      pinName: string;
      xMm: number;
      yMm: number;
      shape: 'rect' | 'circle';
      netId: string;
      group: PcbNetGroup;
    }> = [
      { idSuffix: 'SIG1', pinNumber: '1', pinName: `${sw.labelPt} (12×12)`, xMm: sigX, yMm: Number((sw.subCy - 6.25).toFixed(2)), shape: 'rect', netId: sw.netId, group: 'BUTTONS' },
      { idSuffix: 'SIG2', pinNumber: '2', pinName: `${sw.labelPt} (12×12)`, xMm: sigX, yMm: Number((sw.subCy + 6.25).toFixed(2)), shape: 'circle', netId: sw.netId, group: 'BUTTONS' },
      { idSuffix: 'GND1', pinNumber: '3', pinName: 'GND (12×12)', xMm: gndX, yMm: Number((sw.subCy - 6.25).toFixed(2)), shape: 'circle', netId: 'GND', group: 'GND_PLANE' },
      { idSuffix: 'GND2', pinNumber: '4', pinName: 'GND (12×12)', xMm: gndX, yMm: Number((sw.subCy + 6.25).toFixed(2)), shape: 'circle', netId: 'GND', group: 'GND_PLANE' },
      { idSuffix: 'SIG1_6MM', pinNumber: '1B', pinName: `${sw.labelPt} (6×6)`, xMm: sigX, yMm: Number((sw.subCy - 3.25).toFixed(2)), shape: 'circle', netId: sw.netId, group: 'BUTTONS' },
      { idSuffix: 'SIG2_6MM', pinNumber: '2B', pinName: `${sw.labelPt} (6×6)`, xMm: sigX, yMm: Number((sw.subCy + 3.25).toFixed(2)), shape: 'circle', netId: sw.netId, group: 'BUTTONS' },
      { idSuffix: 'GND1_6MM', pinNumber: '3B', pinName: 'GND (6×6)', xMm: gndX, yMm: Number((sw.subCy - 3.25).toFixed(2)), shape: 'circle', netId: 'GND', group: 'GND_PLANE' },
      { idSuffix: 'GND2_6MM', pinNumber: '4B', pinName: 'GND (6×6)', xMm: gndX, yMm: Number((sw.subCy + 3.25).toFixed(2)), shape: 'circle', netId: 'GND', group: 'GND_PLANE' },
    ];

    for (const sp of switchPins) {
      pads.push({
        id: `SUB_${sw.refDes}_${sp.idSuffix}`,
        refDes: sw.refDes,
        pinNumber: sp.pinNumber,
        pinName: sp.pinName,
        xMm: sp.xMm,
        yMm: sp.yMm,
        drillMm: 1.15,
        padDiameterMm: 2.0,
        shape: sp.shape,
        netId: sp.netId,
        group: sp.group,
      });
    }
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
    widthMm: 0.85,
    labelPt: 'SW1 (PÁG- · Azul Sup.) → P_BTN_L Pin 1 (GPB0)',
    descriptionPt: 'Ligação curta direta em B.Cu unindo todos os pads SIG (12×12 e 6×6) de SW1 ao pino 1 da barra macho esquerda.',
    points: [
      { xMm: 14.5, yMm: 5.2 },
      { xMm: 14.5, yMm: 13.92 },
      { xMm: 6.0, yMm: 13.92 },
    ],
  },
  {
    id: 'SUB_TR_SW1_BAR',
    netId: 'BTN_GPB0',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW1 Ponte Interna SIG (12×12 + 6×6)',
    descriptionPt: 'Une os pinos SIG inferior e superior de SW1 na mesma coluna (compatível 12×12mm e 6×6mm).',
    points: [
      { xMm: 14.5, yMm: 13.92 },
      { xMm: 14.5, yMm: 17.7 },
    ],
  },
  {
    id: 'SUB_TR_SW5_GPB1',
    netId: 'BTN_GPB1',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW5 (R1 Contextual · Azul Inf.) → P_BTN_L Pin 2 (GPB1)',
    descriptionPt: 'Ligação direta em B.Cu unindo todos os pads SIG de SW5 ao pino 2 da barra macho esquerda.',
    points: [
      { xMm: 14.5, yMm: 32.8 },
      { xMm: 14.5, yMm: 20.3 },
      { xMm: 11.85, yMm: 20.3 },
      { xMm: 11.85, yMm: 16.46 },
      { xMm: 6.0, yMm: 16.46 },
    ],
  },
  {
    id: 'SUB_TR_SW2_GPB2',
    netId: 'BTN_GPB2',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW2 (R2 Contextual · Verde Sup.) → P_BTN_L Pin 3 (GPB2)',
    descriptionPt: 'Desce pelo amplo corredor (9mm) entre colunas 1 e 2 e contorna por baixo de SW5 direto ao pino 3 de P_BTN_L.',
    points: [
      { xMm: 28.5, yMm: 5.2 },
      { xMm: 28.5, yMm: 17.7 },
      { xMm: 24.0, yMm: 17.7 },
      { xMm: 24.0, yMm: 34.75 },
      { xMm: 10.0, yMm: 34.75 },
      { xMm: 10.0, yMm: 19.0 },
      { xMm: 6.0, yMm: 19.0 },
    ],
  },
  {
    id: 'SUB_TR_SW6_GPB3',
    netId: 'BTN_GPB3',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW6 (PÁG+ · Verde Inf.) → P_BTN_L Pin 4 (GPB3)',
    descriptionPt: 'Contorna por baixo de SW5 em face simples B.Cu direto ao pino 4 da barra macho esquerda.',
    points: [
      { xMm: 28.5, yMm: 20.3 },
      { xMm: 28.5, yMm: 32.8 },
      { xMm: 28.5, yMm: 36.45 },
      { xMm: 8.15, yMm: 36.45 },
      { xMm: 8.15, yMm: 21.54 },
      { xMm: 6.0, yMm: 21.54 },
    ],
  },
  // Right Half (SW8/SW4/SW7/SW3 -> P_BTN_R) — Exact Firmware PanelButton Order (GPB7..GPB4), 0 Jumpers!
  {
    id: 'SUB_TR_SW8_GPB7',
    netId: 'BTN_GPB7',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW8 (R6 Contextual · Amarelo Inf.) → P_BTN_R Pin 1 (GPB7)',
    descriptionPt: 'Sobe pelo vão livre central (5.0mm) de SW4 e entra pelo topo no pino 1 de P_BTN_R sem cruzamentos.',
    points: [
      { xMm: 61.5, yMm: 32.8 },
      { xMm: 61.5, yMm: 20.3 },
      { xMm: 59.0, yMm: 20.3 },
      { xMm: 59.0, yMm: 3.25 },
      { xMm: 70.0, yMm: 3.25 },
      { xMm: 70.0, yMm: 13.92 },
    ],
  },
  {
    id: 'SUB_TR_SW4_GPB6',
    netId: 'BTN_GPB6',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW4 (R5 Contextual · Amarelo Sup.) → P_BTN_R Pin 2 (GPB6)',
    descriptionPt: 'Ligação curta direta em B.Cu unindo todos os pads SIG de SW4 ao pino 2 da barra macho direita.',
    points: [
      { xMm: 61.5, yMm: 5.2 },
      { xMm: 61.5, yMm: 16.46 },
      { xMm: 70.0, yMm: 16.46 },
    ],
  },
  {
    id: 'SUB_TR_SW4_BAR',
    netId: 'BTN_GPB6',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW4 Ponte Interna SIG (12×12 + 6×6)',
    descriptionPt: 'Une o pino SIG inferior de SW4 na mesma coluna (compatível 12×12mm e 6×6mm).',
    points: [
      { xMm: 61.5, yMm: 16.46 },
      { xMm: 61.5, yMm: 17.7 },
    ],
  },
  {
    id: 'SUB_TR_SW7_GPB5',
    netId: 'BTN_GPB5',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW7 (R4 Contextual · Vermelho Inf.) → P_BTN_R Pin 3 (GPB5)',
    descriptionPt: 'Contorna por baixo de SW8 em face simples B.Cu direto ao pino 3 da barra macho direita.',
    points: [
      { xMm: 47.5, yMm: 20.3 },
      { xMm: 47.5, yMm: 32.8 },
      { xMm: 47.5, yMm: 34.75 },
      { xMm: 66.0, yMm: 34.75 },
      { xMm: 66.0, yMm: 19.0 },
      { xMm: 70.0, yMm: 19.0 },
    ],
  },
  {
    id: 'SUB_TR_SW3_GPB4',
    netId: 'BTN_GPB4',
    group: 'BUTTONS',
    layer: 'B.Cu',
    widthMm: 0.85,
    labelPt: 'SW3 (R3 Contextual · Vermelho Sup.) → P_BTN_R Pin 4 (GPB4)',
    descriptionPt: 'Desce pelo vão central livre (5.0mm) de SW7 e contorna por baixo de SW8 direto ao pino 4 de P_BTN_R sem cruzamentos.',
    points: [
      { xMm: 47.5, yMm: 5.2 },
      { xMm: 47.5, yMm: 17.7 },
      { xMm: 45.0, yMm: 17.7 },
      { xMm: 45.0, yMm: 36.45 },
      { xMm: 67.85, yMm: 36.45 },
      { xMm: 67.85, yMm: 21.54 },
      { xMm: 70.0, yMm: 21.54 },
    ],
  },
  // Bilateral Top-Perimeter GND Bus (unites P_BTN_L.5, all 8 switches, and P_BTN_R.5 with 0 jumpers!)
  {
    id: 'SUB_TR_GND_BUS',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 0.95,
    labelPt: 'Barramento GND Perimetral Superior (P_BTN_L.5 ↔ P_BTN_R.5)',
    descriptionPt: 'Trilha larga GND contornando o topo da placa filha e unindo ambos os pinos terra laterais.',
    points: [
      { xMm: 6.0, yMm: 24.08 },
      { xMm: 2.2, yMm: 24.08 },
      { xMm: 2.2, yMm: 1.55 },
      { xMm: 73.8, yMm: 1.55 },
      { xMm: 73.8, yMm: 24.08 },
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
    descriptionPt: 'Aterramento vertical da coluna Azul (SW1/SW5 — pads 12×12 e 6×6) descendo da barra GND superior.',
    points: [
      { xMm: 19.5, yMm: 1.55 },
      { xMm: 19.5, yMm: 32.8 },
    ],
  },
  {
    id: 'SUB_TR_GND_COL2',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 1.25,
    labelPt: 'GND Coluna 2 (SW2 + SW6)',
    descriptionPt: 'Aterramento vertical da coluna Verde (SW2/SW6 — pads 12×12 e 6×6) descendo da barra GND superior.',
    points: [
      { xMm: 33.5, yMm: 1.55 },
      { xMm: 33.5, yMm: 32.8 },
    ],
  },
  {
    id: 'SUB_TR_GND_COL3',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 1.25,
    labelPt: 'GND Coluna 3 (SW3 + SW7)',
    descriptionPt: 'Aterramento vertical da coluna Vermelha (SW3/SW7 — pads 12×12 e 6×6) descendo da barra GND superior.',
    points: [
      { xMm: 42.5, yMm: 1.55 },
      { xMm: 42.5, yMm: 32.8 },
    ],
  },
  {
    id: 'SUB_TR_GND_COL4',
    netId: 'GND',
    group: 'GND_PLANE',
    layer: 'B.Cu',
    widthMm: 1.25,
    labelPt: 'GND Coluna 4 (SW4 + SW8)',
    descriptionPt: 'Aterramento vertical da coluna Amarela (SW4/SW8 — pads 12×12 e 6×6) descendo da barra GND superior.',
    points: [
      { xMm: 56.5, yMm: 1.55 },
      { xMm: 56.5, yMm: 32.8 },
    ],
  },
];

// Architectural 2-class base widths for Button Daughterboard:
// - All 8 button signal traces: strictly uniform 0.85 mm (1:1 symmetry with 0.85 mm negative channel in 1.70 mm pitch!)
// - All 5 GND rails (perimeter + 4 vertical columns): strictly uniform 1.10 mm
const RAW_BUTTON_SUBBOARD_TRACES_BASE: ReadonlyArray<CustomPcbTrace> = RAW_BUTTON_SUBBOARD_TRACES;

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
  readonly getTraceMaxWidthMm?: (trace: CustomPcbTrace) => number;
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
    getTraceMaxWidthMm,
  } = opts;

  const n = traces.length;
  const widths = traces.map((t) => t.widthMm);
  const caps = traces.map((t) => {
    if (getTraceMaxWidthMm) {
      return getTraceMaxWidthMm(t);
    }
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

export interface ArchitecturalTraceWidthOptions {
  readonly traces: ReadonlyArray<CustomPcbTrace>;
  readonly signalWidthMm: number;
  readonly denseSignalWidthMm?: number;
  readonly powerWidthMm: number;
  readonly gndWidthMm: number;
  readonly getTraceClass?: (trace: CustomPcbTrace) => 'SIGNAL' | 'DENSE_SIGNAL' | 'POWER' | 'GND';
}

/**
 * Assigns coherent, transfer-safe and factory-safe architectural copper trace widths by electrical
 * class, with a single deliberate exception class for ultra-dense IC pin corridors.
 */
export function applyArchitecturalTraceWidths(opts: ArchitecturalTraceWidthOptions): CustomPcbTrace[] {
  const { traces, signalWidthMm, denseSignalWidthMm = signalWidthMm, powerWidthMm, gndWidthMm, getTraceClass } = opts;
  return traces.map((tr) => {
    let cls: 'SIGNAL' | 'DENSE_SIGNAL' | 'POWER' | 'GND';
    if (getTraceClass) {
      cls = getTraceClass(tr);
    } else if (tr.netId === 'GND' || tr.group === 'GND_PLANE') {
      cls = 'GND';
    } else if (
      tr.netId === 'VCC_3V3' ||
      tr.netId === 'VIN_USB' ||
      tr.netId === 'DAC_XSMT_3V3' ||
      tr.group === 'POWER_3V3'
    ) {
      cls = 'POWER';
    } else {
      cls = 'SIGNAL';
    }

    const widthMm =
      cls === 'GND'
        ? gndWidthMm
        : cls === 'POWER'
          ? powerWidthMm
          : cls === 'DENSE_SIGNAL'
            ? denseSignalWidthMm
            : signalWidthMm;
    return {
      ...tr,
      widthMm: Number(widthMm.toFixed(2)),
    };
  });
}

export interface ConcentricMiterOptions {
  readonly spec: Pick<CustomPcbSpec, 'widthMm' | 'heightMm' | 'mountingHoles'>;
  readonly pads: ReadonlyArray<CustomPcbPad>;
  readonly traces: ReadonlyArray<CustomPcbTrace>;
  readonly baseBusChamferMm?: number;
  readonly standaloneChamferMm?: number;
  readonly longArmChamferMm?: number;
  readonly minChamferMm?: number;
  readonly padStraightExitMarginMm?: number;
  readonly minStraightBetweenBendsMm?: number;
  readonly maxJogStepMm?: number;
  readonly minTraceClearanceMm?: number;
  readonly minPadClearanceMm?: number;
  readonly minHoleClearanceMm?: number;
  readonly minEdgeClearanceMm?: number;
  readonly keepoutStrokes?: ReadonlyArray<CopperKeepoutStroke>;
  readonly minKeepoutClearanceMm?: number;
}

interface CornerCandidate {
  readonly id: number;
  readonly ti: number;
  readonly vi: number;
  readonly layer: PcbLayer;
  readonly netId: string;
  readonly xMm: number;
  readonly yMm: number;
  readonly sx: 1 | -1; // Inward corner bisector X
  readonly sy: 1 | -1; // Inward corner bisector Y
  readonly diagK: number; // sx * x + sy * y (larger = more inward)
  readonly u1x: number; // Unit vector along incoming arm from corner toward prev
  readonly u1y: number;
  readonly u2x: number; // Unit vector along outgoing arm from corner toward next
  readonly u2y: number;
  readonly len1: number;
  readonly len2: number;
  readonly hMin: number;
  readonly hMax: number;
  readonly vMin: number;
  readonly vMax: number;
  maxArmBudget: number;
}

interface JogCandidate {
  readonly id: number;
  readonly ti: number;
  readonly vi: number; // B = pts[vi], C = pts[vi+1]
  readonly layer: PcbLayer;
  readonly netId: string;
  readonly isHorizontalMain: boolean; // True if AB and CD are horizontal and BC is vertical
  readonly mainDir: 1 | -1; // Direction of AB and CD (+1 or -1 along main axis)
  readonly stepDir: 1 | -1; // Direction of BC (+1 or -1 along perp axis)
  readonly stepLen: number; // |BC|
  readonly bX: number;
  readonly bY: number;
  readonly cX: number;
  readonly cY: number;
  readonly midX: number;
  readonly midY: number;
  readonly maxS1: number; // Max pull-back along BA (keeping pad straight exit)
  readonly maxS2: number; // Max push-forward along CD (keeping pad straight exit)
  readonly directPadCap1: number; // Full arm len1 if A is a pad (fallback for tight direct pad-to-pad jog)
  readonly directPadCap2: number; // Full arm len2 if D is a pad
  readonly aIsPad: boolean;
  readonly dIsPad: boolean;
}

/**
 * Remove duplicate and collinear intermediate points without deleting pad endpoints.
 */
function simplifyPolylinePoints(pts: ReadonlyArray<Point2D>, pads: ReadonlyArray<CustomPcbPad>): Point2D[] {
  if (pts.length <= 2) return pts.map((p) => ({ xMm: p.xMm, yMm: p.yMm }));

  // 1. Deduplicate near-identical consecutive points
  const dedup: Point2D[] = [{ xMm: pts[0].xMm, yMm: pts[0].yMm }];
  for (let i = 1; i < pts.length; i++) {
    const prev = dedup[dedup.length - 1];
    if (Math.hypot(pts[i].xMm - prev.xMm, pts[i].yMm - prev.yMm) > 1e-3) {
      dedup.push({ xMm: pts[i].xMm, yMm: pts[i].yMm });
    }
  }
  if (dedup.length <= 2) return dedup;

  // 2. Collapse strictly collinear interior vertices unless a pad sits right on that vertex
  const out: Point2D[] = [dedup[0]];
  for (let i = 1; i < dedup.length - 1; i++) {
    const prev = out[out.length - 1];
    const curr = dedup[i];
    const next = dedup[i + 1];
    const dx1 = curr.xMm - prev.xMm;
    const dy1 = curr.yMm - prev.yMm;
    const dx2 = next.xMm - curr.xMm;
    const dy2 = next.yMm - curr.yMm;
    const l1 = Math.hypot(dx1, dy1);
    const l2 = Math.hypot(dx2, dy2);
    const cross = Math.abs(dx1 * dy2 - dy1 * dx2);
    const dot = dx1 * dx2 + dy1 * dy2;
    const isCollinear = l1 > 1e-4 && l2 > 1e-4 && cross / (l1 * l2) < 1e-3 && dot > 0;
    const onPad = pads.some((p) => Math.hypot(p.xMm - curr.xMm, p.yMm - curr.yMm) < 0.25);
    if (!isCollinear || onPad) {
      out.push(curr);
    }
  }
  out.push(dedup[dedup.length - 1]);
  return out;
}

/**
 * Stage 1 — Human-Grade Unbroken 45-Degree Z-Jog / S-Bend Collapse Engine.
 *
 * Detects opposite-handed orthogonal Z-jogs (A -> B -> C -> D where B->C is a short or bus-offset step)
 * and collapses each safe jog into ONE SINGLE UNBROKEN 45° DIAGONAL P1 -> P2 with s1 + s2 === |BC|,
 * completely eliminating truncated "45° -> tiny wart -> 45°" stutters while respecting pad straight-exit
 * clearances and solving parallel jogging buses atomically.
 */
export function collapseCleanFortyFiveJogs(opts: ConcentricMiterOptions): CustomPcbTrace[] {
  const {
    spec,
    pads,
    traces,
    padStraightExitMarginMm = 0.35,
    maxJogStepMm = 11.0,
    minTraceClearanceMm = 0.5,
    minPadClearanceMm = 0.45,
    minHoleClearanceMm = 0.75,
    minEdgeClearanceMm = 1.0,
    keepoutStrokes = [],
    minKeepoutClearanceMm = 2.02,
  } = opts;

  const r2 = (v: number) => Number(v.toFixed(2));
  const findPadAt = (pt: Point2D): CustomPcbPad | undefined =>
    pads.find((p) => Math.hypot(p.xMm - pt.xMm, p.yMm - pt.yMm) < 0.3);

  const touchesOtherSameNet = (ti: number, netId: string, pt: Point2D): boolean => {
    for (let oi = 0; oi < traces.length; oi++) {
      if (oi === ti || traces[oi].netId !== netId) continue;
      const oPts = traces[oi].points;
      for (let s = 0; s < oPts.length - 1; s++) {
        if (pointToSegmentDistance(pt, oPts[s], oPts[s + 1]) < 0.35) {
          return true;
        }
      }
    }
    return false;
  };

  // Working mutable copy of trace polylines (simplified first so collinear split points don't hide jogs)
  const workingPolys: Point2D[][] = traces.map((tr) => simplifyPolylinePoints(tr.points, pads));

  // Helper to check clearance of a set of proposed trace polylines against ALL obstacles & other traces
  const validateJogPolys = (
    proposed: Map<number, Point2D[]>,
    affectedSegments: Array<{ ti: number; segs: Array<[Point2D, Point2D]> }>
  ): boolean => {
    for (const { ti, segs } of affectedSegments) {
      const tr = traces[ti];
      const halfW = tr.widthMm / 2;

      for (const [pA, pB] of segs) {
        // 1. Board edges
        for (const pt of [pA, pB]) {
          const edgeDist = Math.min(pt.xMm, spec.widthMm - pt.xMm, pt.yMm, spec.heightMm - pt.yMm) - halfW;
          if (edgeDist < minEdgeClearanceMm - 1e-6) return false;
        }

        // 2. Foreign pads
        for (const pad of pads) {
          if (pad.netId === tr.netId) continue;
          const clr = pointToSegmentDistance(pad, pA, pB) - halfW - pad.padDiameterMm / 2;
          if (clr < minPadClearanceMm - 1e-6) return false;
        }

        // 3. Mounting holes
        for (const mh of spec.mountingHoles) {
          const clr = pointToSegmentDistance(mh, pA, pB) - halfW - mh.padMm / 2;
          if (clr < minHoleClearanceMm - 1e-6) return false;
        }

        // 4. Keepout strokes (KOSKY copper logo)
        for (const st of keepoutStrokes) {
          const count = st.closed ? st.points.length : st.points.length - 1;
          for (let k = 0; k < count; k++) {
            const c = st.points[k];
            const e = st.points[(k + 1) % st.points.length];
            const clr = segmentToSegmentDistance(pA, pB, c, e) - halfW - st.widthMm / 2;
            if (clr < minKeepoutClearanceMm - 1e-6) return false;
          }
        }

        // 5. Foreign same-layer traces
        for (let oi = 0; oi < traces.length; oi++) {
          if (oi === ti || traces[oi].layer !== tr.layer || traces[oi].netId === tr.netId) continue;
          const oPts = proposed.get(oi) ?? workingPolys[oi];
          const oHalfW = traces[oi].widthMm / 2;
          for (let s = 0; s < oPts.length - 1; s++) {
            const clr = segmentToSegmentDistance(pA, pB, oPts[s], oPts[s + 1]) - halfW - oHalfW;
            if (clr < minTraceClearanceMm - 1e-6) return false;
          }
        }
      }
    }
    return true;
  };

  // Run up to 2 passes (handles traces like I2S_DIN_1 that have 2 sequential Z-jogs!)
  for (let pass = 0; pass < 2; pass++) {
    const jogs: JogCandidate[] = [];

    for (let ti = 0; ti < traces.length; ti++) {
      const tr = traces[ti];
      const pts = workingPolys[ti];
      if (pts.length < 4) continue;

      for (let vi = 1; vi <= pts.length - 3; vi++) {
        const A = pts[vi - 1];
        const B = pts[vi];
        const C = pts[vi + 1];
        const D = pts[vi + 2];

        const dx1 = B.xMm - A.xMm;
        const dy1 = B.yMm - A.yMm;
        const dx2 = C.xMm - B.xMm;
        const dy2 = C.yMm - B.yMm;
        const dx3 = D.xMm - C.xMm;
        const dy3 = D.yMm - C.yMm;

        const len1 = Math.hypot(dx1, dy1);
        const len2 = Math.hypot(dx2, dy2);
        const len3 = Math.hypot(dx3, dy3);

        if (len2 < 0.35 || len2 > maxJogStepMm) continue;

        const isH1 = Math.abs(dy1) < 1e-3 && len1 >= 0.4;
        const isV1 = Math.abs(dx1) < 1e-3 && len1 >= 0.4;
        const isH2 = Math.abs(dy2) < 1e-3;
        const isV2 = Math.abs(dx2) < 1e-3;
        const isH3 = Math.abs(dy3) < 1e-3 && len3 >= 0.4;
        const isV3 = Math.abs(dx3) < 1e-3 && len3 >= 0.4;

        let isHorizontalMain = false;
        let mainDir: 1 | -1 = 1;
        let stepDir: 1 | -1 = 1;

        if (isH1 && isV2 && isH3 && Math.sign(dx1) === Math.sign(dx3)) {
          isHorizontalMain = true;
          mainDir = dx1 > 0 ? 1 : -1;
          stepDir = dy2 > 0 ? 1 : -1;
        } else if (isV1 && isH2 && isV3 && Math.sign(dy1) === Math.sign(dy3)) {
          isHorizontalMain = false;
          mainDir = dy1 > 0 ? 1 : -1;
          stepDir = dx2 > 0 ? 1 : -1;
        } else {
          continue;
        }

        // Never move vertices sitting on pads or same-net T-junctions
        if (findPadAt(B) || findPadAt(C)) continue;
        if (touchesOtherSameNet(ti, tr.netId, B) || touchesOtherSameNet(ti, tr.netId, C)) continue;

        // Compute straight-exit safe budgets along BA (len1) and CD (len3)
        const padA = findPadAt(A);
        const padD = findPadAt(D);
        const aIsInteriorBend = vi - 1 > 0;
        const dIsInteriorBend = vi + 2 < pts.length - 1;

        const reserve1 = padA
          ? padA.padDiameterMm / 2 + padStraightExitMarginMm
          : aIsInteriorBend
            ? Math.min(2.2, len1 * 0.45)
            : 0.4;
        const reserve2 = padD
          ? padD.padDiameterMm / 2 + padStraightExitMarginMm
          : dIsInteriorBend
            ? Math.min(2.2, len3 * 0.45)
            : 0.4;

        const maxS1 = Math.max(0, len1 - reserve1);
        const maxS2 = Math.max(0, len3 - reserve2);

        // Allow direct pad-to-pad 45° escape ONLY when both A and D are pads very close together (like MIDI_TIP)
        const directPadCap1 = padA ? len1 : maxS1;
        const directPadCap2 = padD ? len3 : maxS2;
        const canFitNormal = maxS1 + maxS2 >= len2 - 1e-4;
        const canFitDirectPad =
          !canFitNormal && Boolean(padA && padD) && directPadCap1 + directPadCap2 >= len2 - 1e-4;

        if (!canFitNormal && !canFitDirectPad) continue;

        jogs.push({
          id: jogs.length,
          ti,
          vi,
          layer: tr.layer,
          netId: tr.netId,
          isHorizontalMain,
          mainDir,
          stepDir,
          stepLen: len2,
          bX: B.xMm,
          bY: B.yMm,
          cX: C.xMm,
          cY: C.yMm,
          midX: (B.xMm + C.xMm) / 2,
          midY: (B.yMm + C.yMm) / 2,
          maxS1: canFitNormal ? maxS1 : directPadCap1,
          maxS2: canFitNormal ? maxS2 : directPadCap2,
          directPadCap1,
          directPadCap2,
          aIsPad: Boolean(padA),
          dIsPad: Boolean(padD),
        });
      }
    }

    if (jogs.length === 0) break;

    // Group adjacent parallel Z-jogs of the same orientation/direction into atomic families
    const adj: number[][] = Array.from({ length: jogs.length }, () => []);
    for (let i = 0; i < jogs.length; i++) {
      const a = jogs[i];
      for (let j = i + 1; j < jogs.length; j++) {
        const b = jogs[j];
        if (
          a.ti === b.ti ||
          a.layer !== b.layer ||
          a.isHorizontalMain !== b.isHorizontalMain ||
          a.mainDir !== b.mainDir ||
          a.stepDir !== b.stepDir
        ) {
          continue;
        }
        const dist = Math.hypot(a.midX - b.midX, a.midY - b.midY);
        if (dist <= 4.5 && Math.abs(a.stepLen - b.stepLen) <= 2.2) {
          adj[i].push(j);
          adj[j].push(i);
        }
      }
    }

    const visited = new Uint8Array(jogs.length);
    const families: JogCandidate[][] = [];
    for (let i = 0; i < jogs.length; i++) {
      if (visited[i]) continue;
      const q = [i];
      visited[i] = 1;
      const fam: JogCandidate[] = [];
      while (q.length > 0) {
        const cur = q.shift()!;
        fam.push(jogs[cur]);
        for (const nb of adj[cur]) {
          if (!visited[nb]) {
            visited[nb] = 1;
            q.push(nb);
          }
        }
      }
      families.push(fam);
    }

    // Solve largest parallel jog families first so buses collapse cleanly in lockstep
    families.sort((a, b) => b.length - a.length);

    let collapsedAny = false;
    const touchedTraceInPass = new Set<number>();

    // Candidate slide ratios r = s1 / stepLen: centered 0.50 first, then sweeping symmetrically to 0.0 and 1.0
    const candidateRatios: number[] = [0.5];
    for (let step = 1; step <= 20; step++) {
      const delta = step * 0.025;
      if (0.5 - delta >= -1e-6) candidateRatios.push(Math.max(0, Number((0.5 - delta).toFixed(3))));
      if (0.5 + delta <= 1 + 1e-6) candidateRatios.push(Math.min(1, Number((0.5 + delta).toFixed(3))));
    }

    const buildCollapsedPoly = (
      jog: JogCandidate,
      s1: number
    ): { poly: Point2D[]; diagSeg: [Point2D, Point2D] } => {
      const s2 = jog.stepLen - s1;
      const pts = workingPolys[jog.ti];
      const p1: Point2D = jog.isHorizontalMain
        ? { xMm: r2(jog.bX - jog.mainDir * s1), yMm: r2(jog.bY) }
        : { xMm: r2(jog.bX), yMm: r2(jog.bY - jog.mainDir * s1) };
      const p2: Point2D = jog.isHorizontalMain
        ? { xMm: r2(jog.cX + jog.mainDir * s2), yMm: r2(jog.cY) }
        : { xMm: r2(jog.cX), yMm: r2(jog.cY + jog.mainDir * s2) };

      const rawPoly: Point2D[] = [
        ...pts.slice(0, jog.vi),
        p1,
        p2,
        ...pts.slice(jog.vi + 2),
      ];
      return { poly: simplifyPolylinePoints(rawPoly, pads), diagSeg: [p1, p2] };
    };

    for (const fam of families) {
      // Skip if any trace in this family was already modified in this pass (pass 2 will catch second jog on same trace)
      if (fam.some((j) => touchedTraceInPass.has(j.ti))) continue;

      let familySolved = false;
      for (const ratio of candidateRatios) {
        const proposed = new Map<number, Point2D[]>();
        const affectedSegs: Array<{ ti: number; segs: Array<[Point2D, Point2D]> }> = [];
        let fitsBudgets = true;

        for (const jog of fam) {
          const s1 = Number((jog.stepLen * ratio).toFixed(3));
          const s2 = Number((jog.stepLen - s1).toFixed(3));
          if (s1 > jog.maxS1 + 1e-4 || s2 > jog.maxS2 + 1e-4) {
            fitsBudgets = false;
            break;
          }
          const { poly, diagSeg } = buildCollapsedPoly(jog, s1);
          proposed.set(jog.ti, poly);
          affectedSegs.push({ ti: jog.ti, segs: [diagSeg] });
        }

        if (!fitsBudgets) continue;
        if (validateJogPolys(proposed, affectedSegs)) {
          for (const [ti, poly] of proposed) {
            workingPolys[ti] = poly;
            touchedTraceInPass.add(ti);
          }
          collapsedAny = true;
          familySolved = true;
          break;
        }
      }

      // If uniform ratio didn't fit an asymmetric family, try per-member clamped ratio around best center
      if (!familySolved && fam.length > 1) {
        for (const ratio of candidateRatios) {
          const proposed = new Map<number, Point2D[]>();
          const affectedSegs: Array<{ ti: number; segs: Array<[Point2D, Point2D]> }> = [];
          let ok = true;
          for (const jog of fam) {
            const minS1 = Math.max(0, jog.stepLen - jog.maxS2);
            const maxS1 = Math.min(jog.stepLen, jog.maxS1);
            if (minS1 > maxS1 + 1e-4) {
              ok = false;
              break;
            }
            const targetS1 = jog.stepLen * ratio;
            const s1 = Number(Math.max(minS1, Math.min(maxS1, targetS1)).toFixed(3));
            const { poly, diagSeg } = buildCollapsedPoly(jog, s1);
            proposed.set(jog.ti, poly);
            affectedSegs.push({ ti: jog.ti, segs: [diagSeg] });
          }
          if (!ok) continue;
          if (validateJogPolys(proposed, affectedSegs)) {
            for (const [ti, poly] of proposed) {
              workingPolys[ti] = poly;
              touchedTraceInPass.add(ti);
            }
            collapsedAny = true;
            break;
          }
        }
      }
    }

    if (!collapsedAny) break;
  }

  return traces.map((tr, ti) => ({
    ...tr,
    points: workingPolys[ti],
  }));
}

/**
 * Context-aware human-grade 2-stage 45-degree PCB miter engine:
 *
 * - Stage 1 (`collapseCleanFortyFiveJogs`): Collapses opposite-handed Z-jogs / S-bends (including
 *   sub-millimeter jogs and wide parallel bus shifts) into ONE SINGLE UNBROKEN 45° diagonal,
 *   eliminating ALL "45° -> tiny wart -> 45°" truncated stutters.
 * - Stage 2 (Concentric 90° Miterer): Enforces strict straight pad exits (`>= padRadius + 0.35 mm`),
 *   prevents truncated double-bends (`>= 1.80 mm` straight span between bends), and links parallel
 *   nested bends + enclosing perimeter rails (`<= 6.5 mm` with obstacle check) into exact concentric
 *   families using `c_outer = c_inner + (1 - sqrt(2)/2) * (K_inner - K_outer)`.
 */
export function applyLaserCutConcentricMiters(opts: ConcentricMiterOptions): CustomPcbTrace[] {
  const {
    spec,
    pads,
    baseBusChamferMm = 1.2,
    standaloneChamferMm = 1.4,
    longArmChamferMm = 2.2,
    minChamferMm = 0.45,
    padStraightExitMarginMm = 0.35,
    minStraightBetweenBendsMm = 1.8,
    minTraceClearanceMm = 0.5,
    minPadClearanceMm = 0.45,
    minHoleClearanceMm = 0.75,
    minEdgeClearanceMm = 1.0,
    keepoutStrokes = [],
    minKeepoutClearanceMm = 2.02,
  } = opts;

  // Stage 1: Collapse all clean opposite-handed Z-jogs into single unbroken 45° diagonals first!
  const traces = collapseCleanFortyFiveJogs({
    ...opts,
    padStraightExitMarginMm,
    minTraceClearanceMm,
    minPadClearanceMm,
    minHoleClearanceMm,
    minEdgeClearanceMm,
    keepoutStrokes,
    minKeepoutClearanceMm,
  });

  const r2 = (v: number) => Number(v.toFixed(2));
  const floor05 = (v: number) => Math.floor(v / 0.05 + 1e-9) * 0.05;
  const round05 = (v: number) => Math.round(v / 0.05) * 0.05;
  const CONCENTRIC_FACTOR = 1 - Math.SQRT2 / 2; // ≈ 0.2928932

  const findPadAt = (pt: Point2D): CustomPcbPad | undefined =>
    pads.find((p) => Math.hypot(p.xMm - pt.xMm, p.yMm - pt.yMm) < 0.3);

  // 1. Collect all eligible orthogonal 90° interior bend vertices
  const candidates: CornerCandidate[] = [];
  const candByTraceVert = new Map<string, CornerCandidate>();

  for (let ti = 0; ti < traces.length; ti++) {
    const tr = traces[ti];
    const pts = tr.points;
    if (pts.length < 3) continue;

    for (let vi = 1; vi < pts.length - 1; vi++) {
      const prev = pts[vi - 1];
      const curr = pts[vi];
      const next = pts[vi + 1];

      const dx1 = curr.xMm - prev.xMm;
      const dy1 = curr.yMm - prev.yMm;
      const dx2 = next.xMm - curr.xMm;
      const dy2 = next.yMm - curr.yMm;
      const len1 = Math.hypot(dx1, dy1);
      const len2 = Math.hypot(dx2, dy2);

      const isH1 = Math.abs(dy1) < 1e-3 && len1 >= 0.85;
      const isV1 = Math.abs(dx1) < 1e-3 && len1 >= 0.85;
      const isH2 = Math.abs(dy2) < 1e-3 && len2 >= 0.85;
      const isV2 = Math.abs(dx2) < 1e-3 && len2 >= 0.85;
      if (!((isH1 && isV2) || (isV1 && isH2))) continue;

      // Never chamfer a vertex sitting on any pad
      if (findPadAt(curr)) continue;

      // Never chamfer a vertex touched by any same-net trace (preserves T-junctions)
      let touchesSameNet = false;
      for (let oi = 0; oi < traces.length; oi++) {
        if (oi === ti || traces[oi].netId !== tr.netId) continue;
        const oPts = traces[oi].points;
        for (let s = 0; s < oPts.length - 1; s++) {
          if (pointToSegmentDistance(curr, oPts[s], oPts[s + 1]) < 0.35) {
            touchesSameNet = true;
            break;
          }
        }
        if (touchesSameNet) break;
      }
      if (touchesSameNet) continue;

      const u1x = -dx1 / len1;
      const u1y = -dy1 / len1;
      const u2x = dx2 / len2;
      const u2y = dy2 / len2;
      const sx = (Math.round(u1x + u2x) >= 0 ? 1 : -1) as 1 | -1;
      const sy = (Math.round(u1y + u2y) >= 0 ? 1 : -1) as 1 | -1;

      const hMin = isH1 ? Math.min(prev.xMm, curr.xMm) : Math.min(curr.xMm, next.xMm);
      const hMax = isH1 ? Math.max(prev.xMm, curr.xMm) : Math.max(curr.xMm, next.xMm);
      const vMin = isV1 ? Math.min(prev.yMm, curr.yMm) : Math.min(curr.yMm, next.yMm);
      const vMax = isV1 ? Math.max(prev.yMm, curr.yMm) : Math.max(curr.yMm, next.yMm);

      const cand: CornerCandidate = {
        id: candidates.length,
        ti,
        vi,
        layer: tr.layer,
        netId: tr.netId,
        xMm: curr.xMm,
        yMm: curr.yMm,
        sx,
        sy,
        diagK: sx * curr.xMm + sy * curr.yMm,
        u1x,
        u1y,
        u2x,
        u2y,
        len1,
        len2,
        hMin,
        hMax,
        vMin,
        vMax,
        maxArmBudget: 0,
      };
      candidates.push(cand);
      candByTraceVert.set(`${ti}:${vi}`, cand);
    }
  }

  // 2. Context-aware per-corner arm budgets:
  //    - Strict pad straight-exit clearance (>= padRadius + padStraightExitMarginMm) so bends NEVER cut pad rims!
  //    - Strict anti-truncation between adjacent bends (leaves >= minStraightBetweenBendsMm straight span!)
  const isDiagonalSegment = (a: Point2D, b: Point2D): boolean =>
    Math.abs(b.xMm - a.xMm) > 0.05 && Math.abs(b.yMm - a.yMm) > 0.05;

  for (const c of candidates) {
    const pts = traces[c.ti].points;
    const prevPt = pts[c.vi - 1];
    const nextPt = pts[c.vi + 1];
    const prevPad = findPadAt(prevPt);
    const nextPad = findPadAt(nextPt);
    const prevIsBend = candByTraceVert.has(`${c.ti}:${c.vi - 1}`);
    const nextIsBend = candByTraceVert.has(`${c.ti}:${c.vi + 1}`);
    const prevIsDiag = c.vi - 2 >= 0 && isDiagonalSegment(pts[c.vi - 2], prevPt);
    const nextIsDiag = c.vi + 2 < pts.length && isDiagonalSegment(nextPt, pts[c.vi + 2]);

    const computeArmBudget = (
      len: number,
      endPad: CustomPcbPad | undefined,
      otherIsBend: boolean,
      otherIsDiag: boolean
    ): number => {
      if (endPad) {
        return Math.max(0, len - (endPad.padDiameterMm / 2 + padStraightExitMarginMm));
      }
      if (otherIsBend) {
        // Guarantee a crisp, deliberate straight span between two 45° bends (zero truncated warts!)
        return Math.max(0, Math.min(len * 0.34, (len - minStraightBetweenBendsMm) / 2));
      }
      if (otherIsDiag) {
        // Leave a clean straight run between an existing 45° Z-jog diagonal and this 90° bend
        return Math.max(0, len - minStraightBetweenBendsMm);
      }
      return Math.max(0, len - 0.6);
    };

    const budget1 = computeArmBudget(c.len1, prevPad, prevIsBend, prevIsDiag);
    const budget2 = computeArmBudget(c.len2, nextPad, nextIsBend, nextIsDiag);
    c.maxArmBudget = floor05(Math.min(budget1, budget2));
  }

  // 3. Cluster concentric parallel corners into families via connected components
  //    Extended up to 6.5 mm when no foreign pad sits between the corners (links outer GND perimeter rail!).
  const adj: number[][] = Array.from({ length: candidates.length }, () => []);
  for (let i = 0; i < candidates.length; i++) {
    const a = candidates[i];
    for (let j = i + 1; j < candidates.length; j++) {
      const b = candidates[j];
      if (a.ti === b.ti || a.layer !== b.layer || a.sx !== b.sx || a.sy !== b.sy) continue;

      const dxAB = (a.xMm - b.xMm) * a.sx;
      const dyAB = (a.yMm - b.yMm) * a.sy;
      let dx: number;
      let dy: number;
      if (dxAB > 0 && dyAB > 0) {
        dx = dxAB;
        dy = dyAB;
      } else if (dxAB < 0 && dyAB < 0) {
        dx = -dxAB;
        dy = -dyAB;
      } else {
        continue;
      }

      if (dx < 0.45 || dx > 6.5 || dy < 0.45 || dy > 6.5) continue;
      if (Math.abs(dx - dy) > 2.6) continue;

      // For wider outer perimeter links (> 3.8 mm), verify no pads sit in the corner box between a and b
      if (dx > 3.8 || dy > 3.8) {
        const minX = Math.min(a.xMm, b.xMm) - 0.5;
        const maxX = Math.max(a.xMm, b.xMm) + 0.5;
        const minY = Math.min(a.yMm, b.yMm) - 0.5;
        const maxY = Math.max(a.yMm, b.yMm) + 0.5;
        const padInBetween = pads.some(
          (p) => p.xMm >= minX && p.xMm <= maxX && p.yMm >= minY && p.yMm <= maxY
        );
        if (padInBetween) continue;
      }

      const hOverlap = Math.min(a.hMax, b.hMax) - Math.max(a.hMin, b.hMin);
      const vOverlap = Math.min(a.vMax, b.vMax) - Math.max(a.vMin, b.vMin);
      if (hOverlap < 1.2 || vOverlap < 1.2) continue;

      adj[i].push(j);
      adj[j].push(i);
    }
  }

  const visited = new Uint8Array(candidates.length);
  const families: CornerCandidate[][] = [];
  for (let i = 0; i < candidates.length; i++) {
    if (visited[i]) continue;
    const queue = [i];
    visited[i] = 1;
    const fam: CornerCandidate[] = [];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      fam.push(candidates[cur]);
      for (const nb of adj[cur]) {
        if (!visited[nb]) {
          visited[nb] = 1;
          queue.push(nb);
        }
      }
    }
    // Sort innermost (largest diagK) to outermost (smallest diagK)
    fam.sort((a, b) => b.diagK - a.diagK);
    families.push(fam);
  }

  // Solve multi-trace concentric buses first, then standalone bends
  families.sort((a, b) => b.length - a.length);

  const chosenChamfer = new Float64Array(candidates.length);
  const candsByTrace: CornerCandidate[][] = Array.from({ length: traces.length }, () => []);
  for (const c of candidates) candsByTrace[c.ti].push(c);

  const buildTracePoints = (ti: number, overrides?: Map<number, number>): Point2D[] => {
    const tr = traces[ti];
    const pts = tr.points;
    if (candsByTrace[ti].length === 0) {
      return pts.map((p) => ({ xMm: p.xMm, yMm: p.yMm }));
    }
    const out: Point2D[] = [{ xMm: pts[0].xMm, yMm: pts[0].yMm }];
    for (let vi = 1; vi < pts.length - 1; vi++) {
      const cand = candByTraceVert.get(`${ti}:${vi}`);
      const d = cand ? (overrides?.has(cand.id) ? overrides.get(cand.id)! : chosenChamfer[cand.id]) : 0;
      if (cand && d >= minChamferMm - 1e-6) {
        const pA: Point2D = {
          xMm: r2(cand.xMm + cand.u1x * d),
          yMm: r2(cand.yMm + cand.u1y * d),
        };
        const pB: Point2D = {
          xMm: r2(cand.xMm + cand.u2x * d),
          yMm: r2(cand.yMm + cand.u2y * d),
        };
        const last = out[out.length - 1];
        if (Math.hypot(pA.xMm - last.xMm, pA.yMm - last.yMm) > 1e-3) out.push(pA);
        if (Math.hypot(pB.xMm - pA.xMm, pB.yMm - pA.yMm) > 1e-3) out.push(pB);
      } else {
        out.push({ xMm: pts[vi].xMm, yMm: pts[vi].yMm });
      }
    }
    const tail = pts[pts.length - 1];
    const last = out[out.length - 1];
    if (Math.hypot(tail.xMm - last.xMm, tail.yMm - last.yMm) > 1e-3) {
      out.push({ xMm: tail.xMm, yMm: tail.yMm });
    }
    return simplifyPolylinePoints(out, pads);
  };

  const validateProposal = (fam: CornerCandidate[], overrides: Map<number, number>): boolean => {
    const affectedTraces = new Set<number>();
    const proposedPolys = new Map<number, Point2D[]>();
    const proposedSegs: Array<{ cand: CornerCandidate; pA: Point2D; pB: Point2D; halfW: number }> = [];

    for (const cand of fam) {
      const d = overrides.get(cand.id) ?? 0;
      if (d < minChamferMm - 1e-6) continue;
      affectedTraces.add(cand.ti);
      const pA: Point2D = { xMm: r2(cand.xMm + cand.u1x * d), yMm: r2(cand.yMm + cand.u1y * d) };
      const pB: Point2D = { xMm: r2(cand.xMm + cand.u2x * d), yMm: r2(cand.yMm + cand.u2y * d) };
      proposedSegs.push({ cand, pA, pB, halfW: traces[cand.ti].widthMm / 2 });
    }

    for (const ti of affectedTraces) {
      proposedPolys.set(ti, buildTracePoints(ti, overrides));
    }

    for (const { cand, pA, pB, halfW } of proposedSegs) {
      for (const pt of [pA, pB]) {
        const edgeDist = Math.min(pt.xMm, spec.widthMm - pt.xMm, pt.yMm, spec.heightMm - pt.yMm) - halfW;
        if (edgeDist < minEdgeClearanceMm - 1e-6) return false;
      }

      for (const pad of pads) {
        if (pad.netId === cand.netId) continue;
        const clr = pointToSegmentDistance(pad, pA, pB) - halfW - pad.padDiameterMm / 2;
        if (clr < minPadClearanceMm - 1e-6) return false;
      }

      for (const mh of spec.mountingHoles) {
        const clr = pointToSegmentDistance(mh, pA, pB) - halfW - mh.padMm / 2;
        if (clr < minHoleClearanceMm - 1e-6) return false;
      }

      for (const st of keepoutStrokes) {
        const count = st.closed ? st.points.length : st.points.length - 1;
        for (let k = 0; k < count; k++) {
          const c = st.points[k];
          const e = st.points[(k + 1) % st.points.length];
          const clr = segmentToSegmentDistance(pA, pB, c, e) - halfW - st.widthMm / 2;
          if (clr < minKeepoutClearanceMm - 1e-6) return false;
        }
      }

      for (let oi = 0; oi < traces.length; oi++) {
        if (oi === cand.ti || traces[oi].layer !== cand.layer || traces[oi].netId === cand.netId) continue;
        const oPts = proposedPolys.get(oi) ?? buildTracePoints(oi);
        const oHalfW = traces[oi].widthMm / 2;
        for (let s = 0; s < oPts.length - 1; s++) {
          const clr = segmentToSegmentDistance(pA, pB, oPts[s], oPts[s + 1]) - halfW - oHalfW;
          if (clr < minTraceClearanceMm - 1e-6) return false;
        }
      }
    }

    return true;
  };

  // 4. Solve each concentric corner family atomically
  for (const fam of families) {
    if (fam.length === 1) {
      const c = fam[0];
      if (c.maxArmBudget < minChamferMm) continue;
      const target = c.len1 >= 8 && c.len2 >= 8 ? longArmChamferMm : standaloneChamferMm;
      const startD = floor05(Math.min(target, c.maxArmBudget));
      for (let d = startD; d >= minChamferMm - 1e-6; d = Number((d - 0.05).toFixed(2))) {
        const overrides = new Map<number, number>([[c.id, d]]);
        if (validateProposal(fam, overrides)) {
          chosenChamfer[c.id] = d;
          break;
        }
      }
      continue;
    }

    const k0 = fam[0].diagK;
    let solved = false;

    // Pass 1: Strict exact concentricity for all members with zero clamping
    const maxExactC0 = Math.min(
      baseBusChamferMm,
      ...fam.map((m) => m.maxArmBudget - CONCENTRIC_FACTOR * (k0 - m.diagK))
    );
    const startExact = floor05(maxExactC0);
    if (startExact >= minChamferMm - 1e-6) {
      for (let c0 = startExact; c0 >= minChamferMm - 1e-6; c0 = Number((c0 - 0.05).toFixed(2))) {
        const overrides = new Map<number, number>();
        let validSizes = true;
        for (const m of fam) {
          const dm = Number(round05(c0 + CONCENTRIC_FACTOR * (k0 - m.diagK)).toFixed(2));
          if (dm < minChamferMm - 1e-6 || dm > m.maxArmBudget + 1e-6) {
            validSizes = false;
            break;
          }
          overrides.set(m.id, dm);
        }
        if (!validSizes) continue;
        if (validateProposal(fam, overrides)) {
          for (const [id, d] of overrides) chosenChamfer[id] = d;
          solved = true;
          break;
        }
      }
    }

    // Pass 2: If one member has a short pad-exit arm, keep strict concentricity for the outer members
    // and safely clamp or skip only the restricted inner stub without truncating its pad exit.
    if (!solved) {
      const startCapped = floor05(Math.min(baseBusChamferMm, Math.max(minChamferMm, fam[0].maxArmBudget)));
      for (let c0 = startCapped; c0 >= minChamferMm - 1e-6; c0 = Number((c0 - 0.05).toFixed(2))) {
        const overrides = new Map<number, number>();
        let anyActive = false;
        for (const m of fam) {
          const ideal = round05(c0 + CONCENTRIC_FACTOR * (k0 - m.diagK));
          const dm = Number(Math.min(ideal, m.maxArmBudget).toFixed(2));
          if (dm >= minChamferMm - 1e-6) {
            overrides.set(m.id, dm);
            anyActive = true;
          }
        }
        if (!anyActive) continue;
        if (validateProposal(fam, overrides)) {
          for (const [id, d] of overrides) chosenChamfer[id] = d;
          solved = true;
          break;
        }
      }
    }
  }

  // 5. Build final mitered traces
  return traces.map((tr, ti) => ({
    ...tr,
    points: buildTracePoints(ti),
  }));
}

/**
 * Legacy alias preserved for backwards compatibility; delegates to the concentric miter engine.
 */
export function chamferSafeNinetyDegreeCorners(opts: {
  readonly spec: Pick<CustomPcbSpec, 'widthMm' | 'heightMm' | 'mountingHoles'>;
  readonly pads: ReadonlyArray<CustomPcbPad>;
  readonly traces: ReadonlyArray<CustomPcbTrace>;
  readonly maxChamferMm?: number;
  readonly minClearanceMm?: number;
  readonly keepoutStrokes?: ReadonlyArray<CopperKeepoutStroke>;
  readonly minKeepoutClearanceMm?: number;
}): CustomPcbTrace[] {
  return applyLaserCutConcentricMiters({
    spec: opts.spec,
    pads: opts.pads,
    traces: opts.traces,
    baseBusChamferMm: opts.maxChamferMm ?? 1.2,
    standaloneChamferMm: opts.maxChamferMm ?? 1.4,
    longArmChamferMm: Math.max(opts.maxChamferMm ?? 1.4, 2.0),
    minTraceClearanceMm: opts.minClearanceMm ?? 0.5,
    minPadClearanceMm: opts.minClearanceMm ?? 0.45,
    keepoutStrokes: opts.keepoutStrokes,
    minKeepoutClearanceMm: opts.minKeepoutClearanceMm,
  });
}

const BUTTON_SUBBOARD_PADS_CACHED = buildButtonSubboardPads();

export const BUTTON_SUBBOARD_TRACES: ReadonlyArray<CustomPcbTrace> = applyLaserCutConcentricMiters({
  spec: BUTTON_SUBBOARD_SPEC,
  pads: BUTTON_SUBBOARD_PADS_CACHED,
  traces: applyArchitecturalTraceWidths({
    traces: RAW_BUTTON_SUBBOARD_TRACES_BASE,
    signalWidthMm: 0.9,
    powerWidthMm: 1.2,
    gndWidthMm: 1.3,
  }),
  baseBusChamferMm: 1.5,
  standaloneChamferMm: 1.5,
  longArmChamferMm: 2.2,
  minChamferMm: 0.5,
  padStraightExitMarginMm: 0.35,
  minStraightBetweenBendsMm: 1.8,
  minTraceClearanceMm: 0.58,
  minPadClearanceMm: 0.48,
  minHoleClearanceMm: 0.7,
  minEdgeClearanceMm: 0.85,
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
    ? `  <text x="${sigX}" y="${sigY}" transform="translate(${sigX}, ${sigY}) scale(-1, 1) translate(${-sigX}, ${-sigY})" text-anchor="middle" font-family="monospace" font-size="${sigFontSize}" font-weight="bold" fill="#000000">${signatureText}</text>`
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

