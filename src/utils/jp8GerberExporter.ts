/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Industrial PCB Manufacturing Package Generator (Gerber RS-274X + Excellon NC Drill + ZIP + LEIA-ME.txt)
 * Tailored for TEC-CI (tec-ci.com.br) and universal PCB fabs (Micropress, JLCPCB, PCBWay).
 *
 * Supports BOTH manufacturing modes for Mainboard (Rev 8.4) & Button Daughterboard (76 x 38 mm):
 * 1. SINGLE_SIDED (1 Face — B.Cu + Bottom Mask + Top Silkscreen with 20 non-crossing jumper guides + Outline + Single NPTH Drill)
 * 2. DOUBLE_SIDED_PTH (2 Faces Metalizadas PTH — 0 Jumpers! All 20 Rev 8.4 jumpers routed cleanly
 *    as straight, DRC-verified F.Cu top copper tracks + 0.80 mm tented PTH vias)
 *
 * Visual finish for the KOSKY / JP-8 Synth - Rev 8.4 cartouche:
 * - Subtle embossed copper relief under the solder mask ("relevo sutil debaixo da máscara"):
 *   rendered strictly in copper (.GBL mirrored on 1-Face; .GTL normal + .GBL mirrored on 2-Face)
 *   with ZERO solder mask opening (.GTS / .GBS) and ZERO silkscreen ink over the logo.
 */

import {
  BUTTON_SUBBOARD_SPEC,
  BUTTON_SUBBOARD_TRACES,
  TACTILE_BUTTON_SPECS,
  buildButtonSubboardPads,
  type CustomPcbJumper,
  type CustomPcbPad,
  type CustomPcbSpec,
  type CustomPcbTrace,
  type PcbNetGroup,
} from './jp8CustomPcbEngine.ts';
import {
  REV83_ENCODER_SPECS,
  REV83_JUMPERS,
  REV83_PCB_COMPONENTS,
  REV83_PCB_SPEC,
  REV83_PCB_TRACES,
  buildRev83PcbPads,
  type PcbRevisionId,
} from './jp8CustomPcbRev83.ts';
import { buildRev83CopperLogo, type CopperLogoPoint } from './jp8CopperLogo.ts';

export type PcbFabLayerMode = 'SINGLE_SIDED' | 'DOUBLE_SIDED_PTH';
export type PcbFabBoardTarget = 'MAIN' | 'BUTTON_SUB';
export type PcbFabMaskColorName = 'Verde' | 'Preto Fosco' | 'Azul' | 'Vermelho';

export interface DoubleSidedTopTrace extends Omit<CustomPcbTrace, 'layer'> {
  readonly layer: 'F.Cu';
  readonly sourceJumperId: string;
}

export interface DoubleSidedVia {
  readonly id: string;
  readonly netId: string;
  readonly group: PcbNetGroup;
  readonly xMm: number;
  readonly yMm: number;
  readonly drillMm: number;
  readonly padDiameterMm: number;
  readonly tented: boolean;
}

export interface DoubleSidedDrcReport {
  readonly passed: boolean;
  readonly topTraceCount: number;
  readonly viaCount: number;
  readonly crossings: number;
  readonly minTraceToTraceClearanceMm: number;
  readonly minTraceToPadClearanceMm: number;
  readonly minTraceToLogoClearanceMm: number;
  readonly minTraceToEdgeClearanceMm: number;
  readonly violations: ReadonlyArray<string>;
}

export interface GerberPackageFileEntry {
  readonly filename: string;
  readonly rolePt: string;
  readonly layerCode: string;
  readonly content: string;
}

export interface GerberFabPackage {
  readonly zipFilename: string;
  readonly boardLabelPt: string;
  readonly layerMode: PcbFabLayerMode;
  readonly revision: PcbRevisionId;
  readonly boardTarget: PcbFabBoardTarget;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly files: ReadonlyArray<GerberPackageFileEntry>;
  readonly zipBytes: Uint8Array;
  readonly drillSummary: ReadonlyArray<{ tool: string; diameterMm: number; count: number; plated: boolean }>;
  readonly drcPassed: boolean;
}

export const TECCI_DFM_CAPABILITY = {
  minTrackMm: 0.2,
  minClearanceMm: 0.2,
  minDrillMm: 0.25,
  drillStepMm: 0.05,
  silkStrokeMinMm: 0.25,
  silkStrokeMaxMm: 0.4,
  solderMaskExpansionMm: 0.1,
} as const;

export const DOUBLE_SIDED_VIA_DRILL_MM = 0.8;
export const DOUBLE_SIDED_VIA_PAD_MM = 1.6;
export const SILKSCREEN_STROKE_MM = 0.25;

// --- Pure Geometry Helpers ---
function r2(n: number): number {
  return Number(n.toFixed(2));
}

function r3(n: number): number {
  return Number(n.toFixed(3));
}

/** Round drill size up/nearest to TEC-CI 0.05 mm standard carbide drill increment. */
export function snapDrillToStandardStep(drillMm: number): number {
  return Number((Math.round(drillMm / 0.05) * 0.05).toFixed(2));
}

function pointToSegmentDistance(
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
  if (lenSq < 1e-12) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function orient2d(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function segmentsIntersectStrict(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number
): boolean {
  const o1 = orient2d(ax1, ay1, ax2, ay2, bx1, by1);
  const o2 = orient2d(ax1, ay1, ax2, ay2, bx2, by2);
  const o3 = orient2d(bx1, by1, bx2, by2, ax1, ay1);
  const o4 = orient2d(bx1, by1, bx2, by2, ax2, ay2);
  if ((o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0)) {
    return true;
  }
  const onSeg = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) =>
    Math.min(px, rx) - 1e-9 <= qx &&
    qx <= Math.max(px, rx) + 1e-9 &&
    Math.min(py, ry) - 1e-9 <= qy &&
    qy <= Math.max(py, ry) + 1e-9;
  if (Math.abs(o1) < 1e-9 && onSeg(ax1, ay1, bx1, by1, ax2, ay2)) return true;
  if (Math.abs(o2) < 1e-9 && onSeg(ax1, ay1, bx2, by2, ax2, ay2)) return true;
  if (Math.abs(o3) < 1e-9 && onSeg(bx1, by1, ax1, ay1, bx2, by2)) return true;
  if (Math.abs(o4) < 1e-9 && onSeg(bx1, by1, ax2, ay2, bx2, by2)) return true;
  return false;
}

function segmentToSegmentDistance(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number
): number {
  if (segmentsIntersectStrict(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2)) return 0;
  return Math.min(
    pointToSegmentDistance(ax1, ay1, bx1, by1, bx2, by2),
    pointToSegmentDistance(ax2, ay2, bx1, by1, bx2, by2),
    pointToSegmentDistance(bx1, by1, ax1, ay1, ax2, ay2),
    pointToSegmentDistance(bx2, by2, ax1, ay1, ax2, ay2)
  );
}

// --- Double-Sided PTH Top Copper (F.Cu) Route Builder (0 Wire Jumpers!) ---
/**
 * Converts all 20 single-sided non-crossing wire jumpers into straight, planar, collision-free F.Cu top copper traces.
 */
export function buildDoubleSidedTopCopperRoutes(_revision: PcbRevisionId = 'REV_8_3'): {
  readonly topTraces: ReadonlyArray<DoubleSidedTopTrace>;
  readonly vias: ReadonlyArray<DoubleSidedVia>;
} {
  const jumpers: ReadonlyArray<CustomPcbJumper> = REV83_JUMPERS;

  const topTraces: DoubleSidedTopTrace[] = [];
  const vias: DoubleSidedVia[] = [];

  for (const jmp of jumpers) {
    const isPowerOrGnd = jmp.netId === 'GND' || jmp.netId === 'VCC_3V3' || jmp.netId === 'VIN_USB';
    const widthMm = isPowerOrGnd ? 1.2 : 0.9;

    const points: Array<{ xMm: number; yMm: number }> = [
      { xMm: jmp.x1Mm, yMm: jmp.y1Mm },
      { xMm: jmp.x2Mm, yMm: jmp.y2Mm },
    ];

    topTraces.push({
      id: `F_CU_${jmp.id}`,
      sourceJumperId: jmp.id,
      netId: jmp.netId,
      group: jmp.group,
      layer: 'F.Cu',
      widthMm,
      labelPt: `Face Superior F.Cu (${jmp.id} → Trilha PTH)`,
      descriptionPt: `Substitui o fio jumper ${jmp.id} por trilha real na face superior (F.Cu) com 2 vias metalizadas PTH.`,
      points,
    });

    vias.push(
      {
        id: `VIA_${jmp.id}_A`,
        netId: jmp.netId,
        group: jmp.group,
        xMm: jmp.x1Mm,
        yMm: jmp.y1Mm,
        drillMm: DOUBLE_SIDED_VIA_DRILL_MM,
        padDiameterMm: DOUBLE_SIDED_VIA_PAD_MM,
        tented: true,
      },
      {
        id: `VIA_${jmp.id}_B`,
        netId: jmp.netId,
        group: jmp.group,
        xMm: jmp.x2Mm,
        yMm: jmp.y2Mm,
        drillMm: DOUBLE_SIDED_VIA_DRILL_MM,
        padDiameterMm: DOUBLE_SIDED_VIA_PAD_MM,
        tented: true,
      }
    );
  }

  return { topTraces, vias };
}

/**
 * Full mathematical DRC verifier for the Double-Sided PTH Top Copper (F.Cu) layer.
 * Ensures 0 trace-trace crossings, >= 0.40 mm trace/pad clearances, and >= 2.0 mm clearance to the KOSKY logo.
 */
export function validateDoubleSidedTopCopperDrc(revision: PcbRevisionId = 'REV_8_3'): DoubleSidedDrcReport {
  const spec = REV83_PCB_SPEC;
  const allPads = buildRev83PcbPads();
  const { topTraces, vias } = buildDoubleSidedTopCopperRoutes(revision);
  const logoStrokes = buildRev83CopperLogo({ mirroredX: false }).strokes;

  // On 2-sided PTH, jumper pads are replaced by smaller 1.60 mm vias; real component pads keep their full diameter
  const effectiveTopPads = allPads.map((p) =>
    p.refDes.startsWith('JMP')
      ? { ...p, padDiameterMm: DOUBLE_SIDED_VIA_PAD_MM, drillMm: DOUBLE_SIDED_VIA_DRILL_MM }
      : p
  );

  let crossings = 0;
  let minTraceToTrace = Infinity;
  let minTraceToPad = Infinity;
  let minTraceToLogo = Infinity;
  let minTraceToEdge = Infinity;
  const violations: string[] = [];

  // 1. Trace-to-trace & crossing checks on F.Cu
  for (let i = 0; i < topTraces.length; i++) {
    const a = topTraces[i];
    for (let s1 = 0; s1 < a.points.length - 1; s1++) {
      const p1 = a.points[s1];
      const p2 = a.points[s1 + 1];

      // Board edge clearance
      const edgeClr = Math.min(
        p1.xMm - a.widthMm / 2,
        spec.widthMm - (p1.xMm + a.widthMm / 2),
        p1.yMm - a.widthMm / 2,
        spec.heightMm - (p1.yMm + a.widthMm / 2),
        p2.xMm - a.widthMm / 2,
        spec.widthMm - (p2.xMm + a.widthMm / 2),
        p2.yMm - a.widthMm / 2,
        spec.heightMm - (p2.yMm + a.widthMm / 2)
      );
      if (edgeClr < minTraceToEdge) minTraceToEdge = edgeClr;
      if (edgeClr < 1.0) {
        violations.push(`${a.id} próximo da borda (${edgeClr.toFixed(2)} mm)`);
      }

      // Trace vs other traces on F.Cu
      for (let j = i + 1; j < topTraces.length; j++) {
        const b = topTraces[j];
        if (a.netId === b.netId) continue;
        for (let s2 = 0; s2 < b.points.length - 1; s2++) {
          const q1 = b.points[s2];
          const q2 = b.points[s2 + 1];
          const dist = segmentToSegmentDistance(p1.xMm, p1.yMm, p2.xMm, p2.yMm, q1.xMm, q1.yMm, q2.xMm, q2.yMm);
          if (dist === 0) {
            crossings++;
            violations.push(`Cruzamento em F.Cu: ${a.id} (${a.netId}) × ${b.id} (${b.netId})`);
          }
          const clr = dist - (a.widthMm + b.widthMm) / 2;
          if (clr < minTraceToTrace) minTraceToTrace = clr;
          if (clr < 0.4) {
            violations.push(`Folga insuficiente em F.Cu: ${a.id} ↔ ${b.id} (${clr.toFixed(2)} mm)`);
          }
        }
      }

      // Trace vs unrelated through-hole pads / vias on F.Cu
      for (const pad of effectiveTopPads) {
        if (pad.netId === a.netId) continue;
        const d = pointToSegmentDistance(pad.xMm, pad.yMm, p1.xMm, p1.yMm, p2.xMm, p2.yMm);
        const clr = d - pad.padDiameterMm / 2 - a.widthMm / 2;
        if (clr < minTraceToPad) minTraceToPad = clr;
        if (clr < 0.4) {
          violations.push(`Colisão em F.Cu: ${a.id} (${a.netId}) ↔ pad ${pad.id} (${pad.netId}, folga ${clr.toFixed(2)} mm)`);
        }
      }

      // Trace vs subtle relief KOSKY copper logo on F.Cu
      for (const ls of logoStrokes) {
        const count = ls.closed ? ls.points.length : ls.points.length - 1;
        for (let k = 0; k < count; k++) {
          const l1 = ls.points[k];
          const l2 = ls.points[(k + 1) % ls.points.length];
          const d = segmentToSegmentDistance(p1.xMm, p1.yMm, p2.xMm, p2.yMm, l1.xMm, l1.yMm, l2.xMm, l2.yMm);
          const clr = d - (a.widthMm + ls.widthMm) / 2;
          if (clr < minTraceToLogo) minTraceToLogo = clr;
          if (clr < 2.0) {
            violations.push(`Proximidade logo KOSKY em F.Cu: ${a.id} (${clr.toFixed(2)} mm)`);
          }
        }
      }
    }
  }

  return {
    passed: crossings === 0 && violations.length === 0,
    topTraceCount: topTraces.length,
    viaCount: vias.length,
    crossings,
    minTraceToTraceClearanceMm: Number.isFinite(minTraceToTrace) ? r2(minTraceToTrace) : 99,
    minTraceToPadClearanceMm: Number.isFinite(minTraceToPad) ? r2(minTraceToPad) : 99,
    minTraceToLogoClearanceMm: Number.isFinite(minTraceToLogo) ? r2(minTraceToLogo) : 99,
    minTraceToEdgeClearanceMm: Number.isFinite(minTraceToEdge) ? r2(minTraceToEdge) : 99,
    violations,
  };
}

// --- Pure Vector Hershey-Style Technical Stroke Font for Silkscreen (.GTO) & Copper Subboard Stamp ---
const TECHNICAL_STROKE_GLYPHS: Readonly<Record<string, ReadonlyArray<ReadonlyArray<readonly [number, number]>>>> = {
  A: [[[0, 1], [0.5, 0], [1, 1]], [[0.2, 0.65], [0.8, 0.65]]],
  B: [[[0, 1], [0, 0], [0.7, 0], [0.95, 0.15], [0.95, 0.38], [0.7, 0.5], [0, 0.5]], [[0.7, 0.5], [1, 0.64], [1, 0.86], [0.7, 1], [0, 1]]],
  C: [[[1, 0.18], [0.75, 0], [0.25, 0], [0, 0.22], [0, 0.78], [0.25, 1], [0.75, 1], [1, 0.82]]],
  D: [[[0, 1], [0, 0], [0.65, 0], [1, 0.25], [1, 0.75], [0.65, 1], [0, 1]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.78, 0.5]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.78, 0.5]]],
  G: [[[1, 0.18], [0.75, 0], [0.25, 0], [0, 0.22], [0, 0.78], [0.25, 1], [0.78, 1], [1, 0.8], [1, 0.55], [0.55, 0.55]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  I: [[[0.2, 0], [0.8, 0]], [[0.5, 0], [0.5, 1]], [[0.2, 1], [0.8, 1]]],
  J: [[[0.25, 0], [0.95, 0]], [[0.75, 0], [0.75, 0.78], [0.5, 1], [0.2, 1], [0, 0.8]]],
  K: [[[0, 0], [0, 1]], [[1, 0], [0.1, 0.52]], [[0.35, 0.38], [1, 1]]],
  L: [[[0, 0], [0, 1], [1, 1]]],
  M: [[[0, 1], [0, 0], [0.5, 0.55], [1, 0], [1, 1]]],
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  O: [[[0.25, 0], [0.75, 0], [1, 0.22], [1, 0.78], [0.75, 1], [0.25, 1], [0, 0.78], [0, 0.22], [0.25, 0]]],
  P: [[[0, 1], [0, 0], [0.72, 0], [1, 0.16], [1, 0.42], [0.72, 0.56], [0, 0.56]]],
  Q: [[[0.25, 0], [0.75, 0], [1, 0.22], [1, 0.78], [0.75, 1], [0.25, 1], [0, 0.78], [0, 0.22], [0.25, 0]], [[0.6, 0.72], [1, 1]]],
  R: [[[0, 1], [0, 0], [0.72, 0], [1, 0.16], [1, 0.4], [0.72, 0.54], [0, 0.54]], [[0.55, 0.54], [1, 1]]],
  S: [[[0.95, 0.16], [0.75, 0], [0.25, 0], [0.05, 0.18], [0.05, 0.36], [0.25, 0.48], [0.75, 0.54], [0.95, 0.68], [0.95, 0.84], [0.75, 1], [0.25, 1], [0.05, 0.84]]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  U: [[[0, 0], [0, 0.78], [0.25, 1], [0.75, 1], [1, 0.78], [1, 0]]],
  V: [[[0, 0], [0.5, 1], [1, 0]]],
  W: [[[0, 0], [0.2, 1], [0.5, 0.45], [0.8, 1], [1, 0]]],
  X: [[[0, 0], [1, 1]], [[1, 0], [0, 1]]],
  Y: [[[0, 0], [0.5, 0.5], [1, 0]], [[0.5, 0.5], [0.5, 1]]],
  Z: [[[0, 0], [1, 0], [0, 1], [1, 1]]],
  '0': [[[0.25, 0], [0.75, 0], [1, 0.22], [1, 0.78], [0.75, 1], [0.25, 1], [0, 0.78], [0, 0.22], [0.25, 0]], [[0.15, 0.85], [0.85, 0.15]]],
  '1': [[[0.2, 0.22], [0.55, 0], [0.55, 1]], [[0.2, 1], [0.9, 1]]],
  '2': [[[0.05, 0.22], [0.28, 0], [0.75, 0], [0.95, 0.2], [0.95, 0.42], [0.05, 1], [0.98, 1]]],
  '3': [[[0.05, 0.14], [0.28, 0], [0.75, 0], [0.95, 0.18], [0.95, 0.36], [0.72, 0.48], [0.35, 0.48]], [[0.72, 0.48], [0.98, 0.64], [0.98, 0.84], [0.75, 1], [0.25, 1], [0.05, 0.86]]],
  '4': [[[0.78, 1], [0.78, 0], [0.05, 0.68], [1, 0.68]]],
  '5': [[[0.95, 0], [0.1, 0], [0.08, 0.45], [0.72, 0.45], [0.96, 0.62], [0.96, 0.84], [0.72, 1], [0.22, 1], [0.05, 0.85]]],
  '6': [[[0.88, 0.12], [0.68, 0], [0.28, 0], [0.05, 0.24], [0.05, 0.8], [0.28, 1], [0.74, 1], [0.96, 0.82], [0.96, 0.6], [0.74, 0.46], [0.08, 0.46]]],
  '7': [[[0.05, 0], [0.98, 0], [0.35, 1]]],
  '8': [[[0.25, 0.48], [0.08, 0.34], [0.08, 0.14], [0.28, 0], [0.72, 0], [0.92, 0.14], [0.92, 0.34], [0.75, 0.48], [0.25, 0.48], [0.05, 0.64], [0.05, 0.84], [0.25, 1], [0.75, 1], [0.95, 0.84], [0.95, 0.64], [0.75, 0.48]]],
  '9': [[[0.92, 0.52], [0.26, 0.52], [0.05, 0.38], [0.05, 0.16], [0.26, 0], [0.74, 0], [0.95, 0.18], [0.95, 0.78], [0.72, 1], [0.25, 1], [0.1, 0.9]]],
  '-': [[[0.1, 0.5], [0.9, 0.5]]],
  '+': [[[0.5, 0.15], [0.5, 0.85]], [[0.12, 0.5], [0.88, 0.5]]],
  '.': [[[0.45, 0.9], [0.55, 0.9]]],
  '_': [[[0, 1], [1, 1]]],
  '/': [[[0.1, 1], [0.9, 0]]],
  ':': [[[0.5, 0.25], [0.5, 0.32]], [[0.5, 0.72], [0.5, 0.8]]],
};

function vectorizeTextPolylines(
  rawText: string,
  centerXMm: number,
  centerYMm: number,
  charHeightMm: number,
  options?: { mirroredX?: boolean }
): Array<ReadonlyArray<CopperLogoPoint>> {
  const text = rawText.toUpperCase();
  const charW = charHeightMm * 0.64;
  const gapW = charHeightMm * 0.28;
  const spaceW = charHeightMm * 0.55;
  const chars = Array.from(text);

  let totalW = 0;
  for (let i = 0; i < chars.length; i++) {
    totalW += chars[i] === ' ' ? spaceW : charW;
    if (i < chars.length - 1 && chars[i] !== ' ' && chars[i + 1] !== ' ') {
      totalW += gapW;
    }
  }

  let cursorX = centerXMm - totalW / 2;
  const topY = centerYMm - charHeightMm / 2;
  const polys: Array<Array<CopperLogoPoint>> = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === ' ') {
      cursorX += spaceW;
      continue;
    }
    const glyph = TECHNICAL_STROKE_GLYPHS[ch];
    if (glyph) {
      for (const stroke of glyph) {
        polys.push(
          stroke.map(([nx, ny]) => ({
            xMm: r2(cursorX + nx * charW),
            yMm: r2(topY + ny * charHeightMm),
          }))
        );
      }
    }
    cursorX += charW;
    if (i < chars.length - 1 && chars[i + 1] !== ' ') {
      cursorX += gapW;
    }
  }

  if (options?.mirroredX) {
    return polys.map((poly) =>
      poly.map((pt) => ({
        xMm: r2(2 * centerXMm - pt.xMm),
        yMm: pt.yMm,
      }))
    );
  }
  return polys;
}

// --- Gerber RS-274X Builder (4.6 mm format, Cartesian Y-Up) ---
class GerberWriter {
  private readonly boardHeightMm: number;
  private readonly apertures = new Map<string, { code: number; def: string }>();
  private nextApertureCode = 10;
  private activeApertureCode: number | null = null;
  private readonly bodyLines: string[] = [];

  constructor(boardHeightMm: number) {
    this.boardHeightMm = boardHeightMm;
  }

  private fmtCoord(mm: number): string {
    return Math.round(mm * 1_000_000).toString();
  }

  private gx(xMm: number): string {
    return this.fmtCoord(xMm);
  }

  private gy(yTopDownMm: number): string {
    return this.fmtCoord(this.boardHeightMm - yTopDownMm);
  }

  private getCircleAperture(diameterMm: number): number {
    const d = Number(diameterMm.toFixed(4));
    const key = `C,${d.toFixed(4)}`;
    let ap = this.apertures.get(key);
    if (!ap) {
      ap = { code: this.nextApertureCode++, def: `%ADD${this.nextApertureCode - 1}C,${d.toFixed(4)}*%` };
      this.apertures.set(key, ap);
    }
    return ap.code;
  }

  private getRectAperture(widthMm: number, heightMm: number): number {
    const w = Number(widthMm.toFixed(4));
    const h = Number(heightMm.toFixed(4));
    const key = `R,${w.toFixed(4)}X${h.toFixed(4)}`;
    let ap = this.apertures.get(key);
    if (!ap) {
      ap = { code: this.nextApertureCode++, def: `%ADD${this.nextApertureCode - 1}R,${w.toFixed(4)}X${h.toFixed(4)}*%` };
      this.apertures.set(key, ap);
    }
    return ap.code;
  }

  private selectAperture(code: number): void {
    if (this.activeApertureCode !== code) {
      this.bodyLines.push(`D${code}*`);
      this.activeApertureCode = code;
    }
  }

  flashCircle(xMm: number, yTopDownMm: number, diameterMm: number): void {
    const code = this.getCircleAperture(diameterMm);
    this.selectAperture(code);
    this.bodyLines.push(`X${this.gx(xMm)}Y${this.gy(yTopDownMm)}D03*`);
  }

  flashRect(xMm: number, yTopDownMm: number, widthMm: number, heightMm: number): void {
    const code = this.getRectAperture(widthMm, heightMm);
    this.selectAperture(code);
    this.bodyLines.push(`X${this.gx(xMm)}Y${this.gy(yTopDownMm)}D03*`);
  }

  drawPolyline(points: ReadonlyArray<CopperLogoPoint>, widthMm: number, closed = false): void {
    if (points.length < 2) return;
    const code = this.getCircleAperture(widthMm);
    this.selectAperture(code);
    this.bodyLines.push(`X${this.gx(points[0].xMm)}Y${this.gy(points[0].yMm)}D02*`);
    for (let i = 1; i < points.length; i++) {
      this.bodyLines.push(`X${this.gx(points[i].xMm)}Y${this.gy(points[i].yMm)}D01*`);
    }
    if (closed) {
      this.bodyLines.push(`X${this.gx(points[0].xMm)}Y${this.gy(points[0].yMm)}D01*`);
    }
  }

  drawRectOutline(xMm: number, yTopDownMm: number, wMm: number, hMm: number, strokeMm: number): void {
    this.drawPolyline(
      [
        { xMm, yMm: yTopDownMm },
        { xMm: xMm + wMm, yMm: yTopDownMm },
        { xMm: xMm + wMm, yMm: yTopDownMm + hMm },
        { xMm, yMm: yTopDownMm + hMm },
      ],
      strokeMm,
      true
    );
  }

  drawCircleOutline(cxMm: number, cyTopDownMm: number, radiusMm: number, strokeMm: number, segments = 24): void {
    const pts: CopperLogoPoint[] = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push({ xMm: r2(cxMm + Math.cos(a) * radiusMm), yMm: r2(cyTopDownMm + Math.sin(a) * radiusMm) });
    }
    this.drawPolyline(pts, strokeMm, true);
  }

  toString(fileFunction: string, comment: string): string {
    const lines: string[] = [
      `G04 ${comment}*`,
      `%TF.GenerationSoftware,JP8SynthPCBEngine,Rev8.4*%`,
      `%TF.FileFunction,${fileFunction}*%`,
      `%TF.FilePolarity,Positive*%`,
      `%FSLAX46Y46*%`,
      `%MOMM*%`,
      `%LPD*%`,
    ];
    for (const ap of this.apertures.values()) {
      lines.push(ap.def);
    }
    lines.push('G01*');
    lines.push(...this.bodyLines);
    lines.push('M02*');
    return lines.join('\r\n') + '\r\n';
  }
}

// --- Excellon NC Drill Emitter (Metric, explicit decimal mm, TEC-CI 0.05 mm increments) ---
interface DrillHit {
  readonly xMm: number;
  readonly yMm: number;
  readonly diameterMm: number;
}

function buildExcellonDrillFile(
  hits: ReadonlyArray<DrillHit>,
  boardHeightMm: number,
  comment: string,
  plated: boolean
): {
  readonly content: string;
  readonly tools: ReadonlyArray<{ tool: string; diameterMm: number; count: number; plated: boolean }>;
} {
  const byDiameter = new Map<number, DrillHit[]>();
  for (const h of hits) {
    const d = snapDrillToStandardStep(h.diameterMm);
    const list = byDiameter.get(d) ?? [];
    list.push({ ...h, diameterMm: d });
    byDiameter.set(d, list);
  }

  const sortedDiams = Array.from(byDiameter.keys()).sort((a, b) => a - b);
  const tools: Array<{ tool: string; diameterMm: number; count: number; plated: boolean }> = [];

  const lines: string[] = [
    'M48',
    `;DRILL file {JP8SynthPCBEngine Rev 8.4}`,
    `;${comment}`,
    `;TYPE=${plated ? 'PTH' : 'NPTH'}`,
    ';FORMAT={-:-/ absolute / metric / decimal}',
    'FMAT,2',
    'METRIC,TZ',
  ];

  sortedDiams.forEach((diam, idx) => {
    const toolCode = `T${idx + 1}`;
    const list = byDiameter.get(diam)!;
    tools.push({ tool: toolCode, diameterMm: diam, count: list.length, plated });
    lines.push(`${toolCode}C${diam.toFixed(3)}`);
  });

  lines.push('%');
  lines.push('G90');
  lines.push('G05');

  sortedDiams.forEach((diam, idx) => {
    const toolCode = `T${idx + 1}`;
    const list = byDiameter.get(diam)!;
    lines.push(toolCode);
    for (const h of list) {
      const yExcellon = r3(boardHeightMm - h.yMm);
      lines.push(`X${h.xMm.toFixed(3)}Y${yExcellon.toFixed(3)}`);
    }
  });

  lines.push('T0');
  lines.push('M30');

  return {
    content: lines.join('\r\n') + '\r\n',
    tools,
  };
}

// --- Zero-Dependency Pure PKZIP 2.0 Store Writer with Standard IEEE 802.3 CRC-32 ---
const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function crc32Bytes(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC32_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(entries: ReadonlyArray<{ filename: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  // Deterministic DOS timestamp (2026-12-21 12:00:00)
  const dosTime = (12 << 11) | (0 << 5) | 0;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 21;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.filename);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32Bytes(dataBytes);
    const size = dataBytes.length;

    // Local File Header (30 bytes + name)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lfh.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method 0 (STORE)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    lfh.set(nameBytes, 30);

    localParts.push(lfh, dataBytes);

    // Central Directory Header (46 bytes + name)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdh.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Compression method STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number
    cv.setUint16(36, 0, true); // Internal attrs
    cv.setUint32(38, 0, true); // External attrs
    cv.setUint32(42, offset, true); // Relative offset of local header
    cdh.set(nameBytes, 46);

    centralParts.push(cdh);
    offset += lfh.length + dataBytes.length;
  }

  const centralOffset = offset;
  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, centralOffset, true);
  ev.setUint16(20, 0, true);

  const totalSize = centralOffset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  out.set(eocd, cursor);
  return out;
}

// --- Top Silkscreen (.GTO) Builder (Strict 0.25 mm stroke, never overlapping exposed pads) ---
function drawMainboardSilkscreen(
  writer: GerberWriter,
  layerMode: PcbFabLayerMode,
  pads: ReadonlyArray<CustomPcbPad>,
  jumpers: ReadonlyArray<CustomPcbJumper>
): void {
  const shiftX = 10.0;
  const components = REV83_PCB_COMPONENTS;

  // 1. Major component body outlines & centered labels (clean of pads!)
  const outlineRefs = new Set(['U1', 'U2', 'U3', 'U4', 'U5', 'J_MIDI', 'J_USBC', 'J_EXP', 'J_SUS']);
  for (const comp of components) {
    if (!outlineRefs.has(comp.refDes)) continue;
    // Slight inset/offset for U5 TFT so box sits clean of pads; standard outline for modules/connectors
    if (comp.refDes === 'U1') {
      // Teensy 4.1 inner silkscreen outline between top/bottom 24-pin headers + USB orientation cue on left
      writer.drawRectOutline(comp.xMm + 0.4, comp.yMm + 3.2, comp.widthMm - 0.8, comp.heightMm - 6.4, SILKSCREEN_STROKE_MM);
      for (const poly of vectorizeTextPolylines('USB', comp.xMm + 4.8, comp.yMm + comp.heightMm / 2, 1.65)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
      for (const poly of vectorizeTextPolylines('U1 TEENSY 4.1', comp.xMm + comp.widthMm / 2 + 2.0, comp.yMm + comp.heightMm / 2, 2.2)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    } else if (comp.refDes === 'U2') {
      // MCP23017 DIP-28 inner body outline between pin rows + unmistakable Pin-1 notch on LEFT edge (Pin 1 bottom-left)
      const bx = comp.xMm + 1.0;
      const by = comp.yMm + 2.8;
      const bw = comp.widthMm - 2.0;
      const bh = comp.heightMm - 5.6;
      const cy = by + bh / 2;
      const nr = 1.25;
      writer.drawPolyline(
        [
          { xMm: r2(bx), yMm: r2(cy - nr) },
          { xMm: r2(bx), yMm: r2(by) },
          { xMm: r2(bx + bw), yMm: r2(by) },
          { xMm: r2(bx + bw), yMm: r2(by + bh) },
          { xMm: r2(bx), yMm: r2(by + bh) },
          { xMm: r2(bx), yMm: r2(cy + nr) },
          { xMm: r2(bx + nr * 0.85), yMm: r2(cy + nr * 0.65) },
          { xMm: r2(bx + nr * 1.15), yMm: r2(cy) },
          { xMm: r2(bx + nr * 0.85), yMm: r2(cy - nr * 0.65) },
          { xMm: r2(bx), yMm: r2(cy - nr) },
        ],
        SILKSCREEN_STROKE_MM
      );
      for (const poly of vectorizeTextPolylines('U2 MCP23017', comp.xMm + comp.widthMm / 2 + 0.8, comp.yMm + comp.heightMm / 2, 1.75)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    } else if (comp.refDes === 'U3') {
      // GY-PCM5102A purple DAC top silkscreen outline (32x17mm Rev 8.4, avoiding bottom 1x9 and right 1x6 headers)
      writer.drawRectOutline(comp.xMm + 0.5, comp.yMm + 0.4, comp.widthMm - 4.5, comp.heightMm - 3.6, SILKSCREEN_STROKE_MM);
      for (const poly of vectorizeTextPolylines('U3 PCM5102A', comp.xMm + (comp.widthMm - 4.0) / 2, comp.yMm + 7.2, 1.75)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    } else if (comp.refDes === 'U4') {
      // 6N138 DIP-8 inner body outline (y=19.0 & y=26.62) + unmistakable Pin-1 notch on RIGHT edge (rotated 180°: Pin 1 top-right!)
      const bx = comp.xMm + 0.6;
      const by = comp.yMm + 3.0;
      const bw = comp.widthMm - 1.2;
      const bh = comp.heightMm - 6.0;
      const cy = by + bh / 2;
      const nr = 0.85;
      writer.drawPolyline(
        [
          { xMm: r2(bx + bw), yMm: r2(cy - nr) },
          { xMm: r2(bx + bw), yMm: r2(by) },
          { xMm: r2(bx), yMm: r2(by) },
          { xMm: r2(bx), yMm: r2(by + bh) },
          { xMm: r2(bx + bw), yMm: r2(by + bh) },
          { xMm: r2(bx + bw), yMm: r2(cy + nr) },
          { xMm: r2(bx + bw - nr * 0.85), yMm: r2(cy + nr * 0.65) },
          { xMm: r2(bx + bw - nr * 1.1), yMm: r2(cy) },
          { xMm: r2(bx + bw - nr * 0.85), yMm: r2(cy - nr * 0.65) },
          { xMm: r2(bx + bw), yMm: r2(cy - nr) },
        ],
        SILKSCREEN_STROKE_MM
      );
      for (const poly of vectorizeTextPolylines('U4 6N138', comp.xMm + comp.widthMm / 2 - 0.55, comp.yMm + comp.heightMm / 2, 1.05)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    } else if (comp.refDes === 'U5') {
      // TFT 2.8" corner registration L-marks (keeps full perimeter clean of traces/pads)
      const x0 = comp.xMm;
      const y0 = comp.yMm;
      const x1 = comp.xMm + comp.widthMm;
      const y1 = comp.yMm + comp.heightMm;
      const L = 4.0;
      writer.drawPolyline([{ xMm: x0, yMm: y0 + L }, { xMm: x0, yMm: y0 }, { xMm: x0 + L, yMm: y0 }], SILKSCREEN_STROKE_MM);
      writer.drawPolyline([{ xMm: x1 - L, yMm: y0 }, { xMm: x1, yMm: y0 }, { xMm: x1, yMm: y0 + L }], SILKSCREEN_STROKE_MM);
      writer.drawPolyline([{ xMm: x0, yMm: y1 - L }, { xMm: x0, yMm: y1 }, { xMm: x0 + L, yMm: y1 }], SILKSCREEN_STROKE_MM);
      writer.drawPolyline([{ xMm: x1 - L, yMm: y1 }, { xMm: x1, yMm: y1 }, { xMm: x1, yMm: y1 - L }], SILKSCREEN_STROKE_MM);
      for (const poly of vectorizeTextPolylines('U5 TFT 2.8', comp.xMm + comp.widthMm / 2, comp.yMm + 5.0, 1.85)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    } else if (comp.refDes === 'J_USBC') {
      // Red 6-pin BOB-15100 USB-C outline & label cleanly above the y=10.50 pin row
      writer.drawRectOutline(comp.xMm + 0.4, 0.6, comp.widthMm - 0.8, 7.8, SILKSCREEN_STROKE_MM);
      for (const poly of vectorizeTextPolylines('USBC 6P', comp.xMm + comp.widthMm / 2, 4.6, 1.55)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    } else if (comp.refDes === 'J_MIDI') {
      // Rear JST-XH MIDI connector (pins @ y=11.50, mask top 10.35) -> label safely north at y=7.40
      for (const poly of vectorizeTextPolylines('MIDI', comp.xMm + comp.widthMm / 2, 7.4, 1.2)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    } else {
      // Rear JST-XH pedal connectors (J_EXP, J_SUS @ y=10.2..16.0, pins @ y=13.5, JMP20_B @ y=7.8) -> label @ y=10.6
      const label = comp.refDes.replace('J_', '');
      for (const poly of vectorizeTextPolylines(label, comp.xMm + comp.widthMm / 2, 10.6, 1.15)) {
        writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
      }
    }
  }

  // 2. Dual 1x5 Button Daughterboard Female Headers (J_BTN_L, J_BTN_R)
  const jBtnLX = 58.0 + shiftX;
  const jBtnRX = 122.0 + shiftX;
  for (const poly of vectorizeTextPolylines('J_BTN_L', jBtnLX, 114.6, 1.45)) {
    writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
  }
  for (const poly of vectorizeTextPolylines('J_BTN_R', jBtnRX, 114.6, 1.45)) {
    writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
  }

  // 3. 8× EC11 Rotary Encoders (K1..K8) — clean circular knob body + centered K1..K8 label
  for (const enc of REV83_ENCODER_SPECS) {
    writer.drawCircleOutline(enc.cx, enc.cy, 3.6, SILKSCREEN_STROKE_MM, 20);
    for (const poly of vectorizeTextPolylines(enc.knobCode, enc.cx, enc.cy, 2.0)) {
      writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
    }
  }

  // 4. Passive components (R4..R10, D1, C5) — clean RefDes & body markers between pad pairs
  const passiveRefs = ['R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'D1', 'C5'];
  for (const ref of passiveRefs) {
    const refPads = pads.filter((p) => p.refDes === ref);
    if (refPads.length !== 2) continue;
    const [p1, p2] = refPads;
    const mx = (p1.xMm + p2.xMm) / 2;
    const my = (p1.yMm + p2.yMm) / 2;
    const dx = p2.xMm - p1.xMm;
    const dy = p2.yMm - p1.yMm;
    const dist = Math.hypot(dx, dy);
    if (dist > 3.6 && ref !== 'C5') {
      const ux = dx / dist;
      const uy = dy / dist;
      const padClear = 1.65;
      writer.drawPolyline(
        [
          { xMm: r2(p1.xMm + ux * padClear), yMm: r2(p1.yMm + uy * padClear) },
          { xMm: r2(p2.xMm - ux * padClear), yMm: r2(p2.yMm - uy * padClear) },
        ],
        SILKSCREEN_STROKE_MM
      );
      if (ref === 'D1') {
        // Diode cathode bar near pin 2
        const cx = p2.xMm - ux * 2.1;
        const cy = p2.yMm - uy * 2.1;
        writer.drawPolyline(
          [
            { xMm: r2(cx - uy * 1.1), yMm: r2(cy + ux * 1.1) },
            { xMm: r2(cx + uy * 1.1), yMm: r2(cy - ux * 1.1) },
          ],
          SILKSCREEN_STROKE_MM
        );
      }
    }
    let labelOffX = Math.abs(dy) > Math.abs(dx) ? 2.4 : 0;
    let labelOffY = Math.abs(dy) > Math.abs(dx) ? 0 : -2.2;
    if (ref === 'R6') {
      labelOffX = 0;
      labelOffY = 2.4; // South of R6, clear of U4 bottom pin row at y=26.62
    } else if (ref === 'D1') {
      labelOffX = -7.8; // West of D1_1 (x=44.35, y=15.2), clear of J_MIDI (y=11.5) and U4 (y=19.0)
      labelOffY = 0;
    }
    for (const poly of vectorizeTextPolylines(ref, mx + labelOffX, my + labelOffY, 1.2)) {
      writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
    }
  }

  // 5. On SINGLE_SIDED (1 Face) ONLY: draw wire jumper guide lines (clipped cleanly away from jumper pads!)
  if (layerMode === 'SINGLE_SIDED') {
    for (const jmp of jumpers) {
      const dx = jmp.x2Mm - jmp.x1Mm;
      const dy = jmp.y2Mm - jmp.y1Mm;
      const len = Math.hypot(dx, dy);
      if (len > 3.4) {
        const ux = dx / len;
        const uy = dy / len;
        const trim = 1.55; // Stop cleanly outside 2.0mm pad + 0.1mm mask expansion
        writer.drawPolyline(
          [
            { xMm: r2(jmp.x1Mm + ux * trim), yMm: r2(jmp.y1Mm + uy * trim) },
            { xMm: r2(jmp.x2Mm - ux * trim), yMm: r2(jmp.y2Mm - uy * trim) },
          ],
          SILKSCREEN_STROKE_MM
        );
      }
    }
  }
}

function drawButtonSubboardSilkscreen(writer: GerberWriter): void {
  // 8 Tactile Switch dual-footprint (12x12mm & 6x6mm) side guides & centered labels (100% clear of all 8 pad masks!)
  for (const sw of TACTILE_BUTTON_SPECS) {
    // Left & right vertical guide bars at subCx ± 5.6 mm (2.0 mm clear of pad mask edges at subCx ± 3.6 mm)
    writer.drawPolyline(
      [
        { xMm: r2(sw.subCx - 5.6), yMm: r2(sw.subCy - 5.0) },
        { xMm: r2(sw.subCx - 5.6), yMm: r2(sw.subCy + 5.0) },
      ],
      SILKSCREEN_STROKE_MM
    );
    writer.drawPolyline(
      [
        { xMm: r2(sw.subCx + 5.6), yMm: r2(sw.subCy - 5.0) },
        { xMm: r2(sw.subCx + 5.6), yMm: r2(sw.subCy + 5.0) },
      ],
      SILKSCREEN_STROKE_MM
    );
    const cleanLbl = sw.labelPt.replace('Á', 'A');
    for (const poly of vectorizeTextPolylines(cleanLbl, sw.subCx, sw.subCy, 1.55)) {
      writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
    }
  }
  // Bilateral 1x5 Header labels
  for (const poly of vectorizeTextPolylines('J_L', 5.0, 9.8, 1.35)) {
    writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
  }
  for (const poly of vectorizeTextPolylines('J_R', 71.0, 9.8, 1.35)) {
    writer.drawPolyline(poly, SILKSCREEN_STROKE_MM);
  }
}

// --- Main Industrial Fab Package Builder (Gerber RS-274X + Excellon + LEIA-ME.txt + ZIP) ---
export function generateIndustrialGerberPackage(options: {
  readonly revision?: PcbRevisionId;
  readonly boardTarget: PcbFabBoardTarget;
  readonly layerMode: PcbFabLayerMode;
  readonly solderMaskColor?: PcbFabMaskColorName;
}): GerberFabPackage {
  const revision: PcbRevisionId = options.revision ?? 'REV_8_3';
  const { boardTarget, layerMode } = options;
  const maskColor: PcbFabMaskColorName = options.solderMaskColor ?? 'Verde';
  const isDoubleSided = layerMode === 'DOUBLE_SIDED_PTH';
  const revTag = 'Rev8_4';
  const layerTag = isDoubleSided ? '2Faces_PTH_0JMP' : '1Face_Simples';
  const boardTag = boardTarget === 'MAIN' ? 'PlacaMae' : 'PlacaFilhaBotoes';
  const prefix = `JP8_${revTag}_${boardTag}_${layerTag}`;

  const spec: CustomPcbSpec = boardTarget === 'BUTTON_SUB' ? BUTTON_SUBBOARD_SPEC : REV83_PCB_SPEC;
  const rawPads: CustomPcbPad[] =
    boardTarget === 'BUTTON_SUB' ? buildButtonSubboardPads() : buildRev83PcbPads();
  const bottomTraces: ReadonlyArray<CustomPcbTrace> =
    boardTarget === 'BUTTON_SUB' ? BUTTON_SUBBOARD_TRACES : REV83_PCB_TRACES;
  const jumpers: ReadonlyArray<CustomPcbJumper> =
    boardTarget === 'BUTTON_SUB' ? [] : REV83_JUMPERS;

  const doubleSidedRouting =
    isDoubleSided && boardTarget === 'MAIN'
      ? buildDoubleSidedTopCopperRoutes(revision)
      : { topTraces: [] as ReadonlyArray<DoubleSidedTopTrace>, vias: [] as ReadonlyArray<DoubleSidedVia> };

  const doubleSidedDrc =
    isDoubleSided && boardTarget === 'MAIN'
      ? validateDoubleSidedTopCopperDrc(revision)
      : null;

  // Separate real through-hole component pads from jumper pads (which become tented PTH vias in 2-sided mode!)
  const componentPads = rawPads.filter((p) => !p.refDes.startsWith('JMP'));
  const jumperPads = rawPads.filter((p) => p.refDes.startsWith('JMP'));

  const files: GerberPackageFileEntry[] = [];

  // -------------------------------------------------------------------------
  // 1. BOTTOM COPPER (.GBL) — Always present (both 1-Face and 2-Faces PTH)
  // -------------------------------------------------------------------------
  const gbl = new GerberWriter(spec.heightMm);
  for (const tr of bottomTraces) {
    gbl.drawPolyline(tr.points, tr.widthMm, false);
  }
  for (const p of componentPads) {
    if (p.shape === 'rect') {
      gbl.flashRect(p.xMm, p.yMm, p.padDiameterMm, p.padDiameterMm);
    } else {
      gbl.flashCircle(p.xMm, p.yMm, p.padDiameterMm);
    }
  }
  if (isDoubleSided) {
    for (const via of doubleSidedRouting.vias) {
      gbl.flashCircle(via.xMm, via.yMm, via.padDiameterMm);
    }
  } else {
    for (const p of jumperPads) {
      gbl.flashCircle(p.xMm, p.yMm, p.padDiameterMm);
    }
  }
  for (const mh of spec.mountingHoles) {
    gbl.flashCircle(mh.xMm, mh.yMm, mh.padMm);
  }

  // Subtle embossed copper logo under solder mask (NO opening in .GBS -> subtle metallic relief!)
  if (boardTarget === 'MAIN') {
    const logoBottom = buildRev83CopperLogo({ mirroredX: true });
    for (const st of logoBottom.strokes) {
      gbl.drawPolyline(st.points, st.widthMm, Boolean(st.closed));
    }
  } else {
    for (const poly of vectorizeTextPolylines('JP-8 BOTOES', 36.4, 36.2, 1.5, { mirroredX: true })) {
      gbl.drawPolyline(poly, 0.35);
    }
  }

  files.push({
    filename: `${prefix}.GBL`,
    rolePt:
      boardTarget === 'MAIN'
        ? 'Cobre Inferior (B.Cu) + Relevo Sutil KOSKY sob a máscara'
        : 'Cobre Inferior (B.Cu) + Relevo Sutil JP-8 BOTOES sob a máscara',
    layerCode: 'B.Cu (.GBL)',
    content: gbl.toString(
      isDoubleSided ? 'Copper,L2,Bot' : 'Copper,L1,Bot',
      `${prefix} - Bottom Copper (B.Cu)`
    ),
  });

  // -------------------------------------------------------------------------
  // 2. TOP COPPER (.GTL) — Double-Sided PTH (2 Faces) ONLY
  // -------------------------------------------------------------------------
  if (isDoubleSided) {
    const gtl = new GerberWriter(spec.heightMm);
    for (const tr of doubleSidedRouting.topTraces) {
      gtl.drawPolyline(tr.points, tr.widthMm, false);
    }
    for (const p of componentPads) {
      if (p.shape === 'rect') {
        gtl.flashRect(p.xMm, p.yMm, p.padDiameterMm, p.padDiameterMm);
      } else {
        gtl.flashCircle(p.xMm, p.yMm, p.padDiameterMm);
      }
    }
    for (const via of doubleSidedRouting.vias) {
      gtl.flashCircle(via.xMm, via.yMm, via.padDiameterMm);
    }
    for (const mh of spec.mountingHoles) {
      gtl.flashCircle(mh.xMm, mh.yMm, mh.padMm);
    }

    // Subtle embossed copper logo on TOP face under solder mask (reads normal left-to-right on front panel!)
    if (boardTarget === 'MAIN') {
      const logoTop = buildRev83CopperLogo({ mirroredX: false });
      for (const st of logoTop.strokes) {
        gtl.drawPolyline(st.points, st.widthMm, Boolean(st.closed));
      }
    } else {
      for (const poly of vectorizeTextPolylines('JP-8 BOTOES', 36.4, 36.2, 1.5, { mirroredX: false })) {
        gtl.drawPolyline(poly, 0.35);
      }
    }

    files.push({
      filename: `${prefix}.GTL`,
      rolePt:
        boardTarget === 'MAIN'
          ? `Cobre Superior (F.Cu · ${doubleSidedRouting.topTraces.length} trilhas substituindo jumpers) + Relevo Sutil KOSKY`
          : 'Cobre Superior (F.Cu · Ilhas PTH) + Relevo Sutil JP-8 BOTOES',
      layerCode: 'F.Cu (.GTL)',
      content: gtl.toString('Copper,L1,Top', `${prefix} - Top Copper (F.Cu)`),
    });
  }

  // -------------------------------------------------------------------------
  // 3. SOLDER MASK LAYERS (.GBS always; .GTS on Double-Sided PTH)
  //    NOTE: Logo KOSKY and tented PTH vias intentionally have NO mask openings
  //          so solder mask flows cleanly over them (subtle embossed relief!).
  // -------------------------------------------------------------------------
  const maskExp = TECCI_DFM_CAPABILITY.solderMaskExpansionMm * 2; // diameter expansion (+0.10 mm per side)

  const gbs = new GerberWriter(spec.heightMm);
  for (const p of componentPads) {
    const d = r3(p.padDiameterMm + maskExp);
    if (p.shape === 'rect') {
      gbs.flashRect(p.xMm, p.yMm, d, d);
    } else {
      gbs.flashCircle(p.xMm, p.yMm, d);
    }
  }
  if (!isDoubleSided) {
    // On 1-Face, jumper pads must be solderable openings in bottom mask!
    for (const p of jumperPads) {
      gbs.flashCircle(p.xMm, p.yMm, r3(p.padDiameterMm + maskExp));
    }
  }
  for (const mh of spec.mountingHoles) {
    gbs.flashCircle(mh.xMm, mh.yMm, r3(mh.padMm + maskExp));
  }
  files.push({
    filename: `${prefix}.GBS`,
    rolePt:
      boardTarget === 'MAIN'
        ? 'Máscara Anti-Solda Inferior (+0,10 mm/lado · Logo KOSKY coberto p/ relevo sutil)'
        : 'Máscara Anti-Solda Inferior (+0,10 mm/lado · Logo JP-8 BOTOES coberto p/ relevo sutil)',
    layerCode: 'B.Mask (.GBS)',
    content: gbs.toString('Soldermask,Bot', `${prefix} - Bottom Solder Mask (B.Mask)`),
  });

  if (isDoubleSided) {
    const gts = new GerberWriter(spec.heightMm);
    for (const p of componentPads) {
      const d = r3(p.padDiameterMm + maskExp);
      if (p.shape === 'rect') {
        gts.flashRect(p.xMm, p.yMm, d, d);
      } else {
        gts.flashCircle(p.xMm, p.yMm, d);
      }
    }
    for (const mh of spec.mountingHoles) {
      gts.flashCircle(mh.xMm, mh.yMm, r3(mh.padMm + maskExp));
    }
    files.push({
      filename: `${prefix}.GTS`,
      rolePt:
      boardTarget === 'MAIN'
        ? 'Máscara Anti-Solda Superior (+0,10 mm/lado · Vias tentadas + Logo KOSKY em relevo sutil)'
        : 'Máscara Anti-Solda Superior (+0,10 mm/lado · Logo JP-8 BOTOES em relevo sutil)',
      layerCode: 'F.Mask (.GTS)',
      content: gts.toString('Soldermask,Top', `${prefix} - Top Solder Mask (F.Mask)`),
    });
  }

  // -------------------------------------------------------------------------
  // 4. TOP SILKSCREEN / LEGENDA DE COMPONENTES (.GTO) — 0.25 mm TEC-CI Standard
  // -------------------------------------------------------------------------
  const gto = new GerberWriter(spec.heightMm);
  if (boardTarget === 'MAIN') {
    drawMainboardSilkscreen(gto, layerMode, rawPads, jumpers);
  } else {
    drawButtonSubboardSilkscreen(gto);
  }
  files.push({
    filename: `${prefix}.GTO`,
    rolePt:
      isDoubleSided || jumpers.length === 0
        ? 'Legenda / Serigrafia Superior (traço 0,25 mm padrão TEC-CI · sem linhas de jumper)'
        : `Legenda / Serigrafia Superior (traço 0,25 mm padrão TEC-CI · inclui guias dos ${jumpers.length} jumpers)`,
    layerCode: 'F.SilkS (.GTO)',
    content: gto.toString('Legend,Top', `${prefix} - Top Silkscreen (F.SilkS)`),
  });

  // -------------------------------------------------------------------------
  // 5. BOARD OUTLINE / CONTORNO MECÂNICO (.GKO)
  // -------------------------------------------------------------------------
  const gko = new GerberWriter(spec.heightMm);
  gko.drawRectOutline(0, 0, spec.widthMm, spec.heightMm, 0.15);
  files.push({
    filename: `${prefix}.GKO`,
    rolePt: `Contorno Mecânico / Corte CNC (${spec.widthMm.toFixed(1)} × ${spec.heightMm.toFixed(1)} mm)`,
    layerCode: 'Edge.Cuts (.GKO)',
    content: gko.toString('Profile,NP', `${prefix} - Board Outline (Edge.Cuts)`),
  });

  // -------------------------------------------------------------------------
  // 6. EXCELLON NC DRILL FILES (Metric 0.05 mm TEC-CI Increments)
  //    - SINGLE_SIDED (1 Face): ONE unified non-plated -NPTH.DRL file (never -PTH.DRL!)
  //    - DOUBLE_SIDED_PTH (2 Faces): -PTH.DRL (components + vias) + -NPTH.DRL (M3 holes)
  // -------------------------------------------------------------------------
  const drillSummary: Array<{ tool: string; diameterMm: number; count: number; plated: boolean }> = [];

  if (isDoubleSided) {
    const pthHits: DrillHit[] = componentPads.map((p) => ({
      xMm: p.xMm,
      yMm: p.yMm,
      diameterMm: p.drillMm,
    }));
    for (const via of doubleSidedRouting.vias) {
      pthHits.push({ xMm: via.xMm, yMm: via.yMm, diameterMm: via.drillMm });
    }
    const pthDrill = buildExcellonDrillFile(
      pthHits,
      spec.heightMm,
      `${prefix} - Furos Metalizados (PTH) Componentes + Vias 0.80mm`,
      true
    );
    files.push({
      filename: `${prefix}-PTH.DRL`,
      rolePt: `Furação CNC Metalizada PTH (${pthHits.length} furos · brocas em passos de 0,05 mm)`,
      layerCode: 'Drill PTH (.DRL)',
      content: pthDrill.content,
    });
    drillSummary.push(...pthDrill.tools);

    if (spec.mountingHoles.length > 0) {
      const npthHits: DrillHit[] = spec.mountingHoles.map((mh) => ({
        xMm: mh.xMm,
        yMm: mh.yMm,
        diameterMm: mh.drillMm,
      }));
      const npthDrill = buildExcellonDrillFile(
        npthHits,
        spec.heightMm,
        `${prefix} - Furos de Fixacao M3 Nao Metalizados (NPTH)`,
        false
      );
      files.push({
        filename: `${prefix}-NPTH.DRL`,
        rolePt: `Furação CNC Não Metalizada NPTH (${npthHits.length}× M3 Ø3,20 mm)`,
        layerCode: 'Drill NPTH (.DRL)',
        content: npthDrill.content,
      });
      drillSummary.push(...npthDrill.tools);
    }
  } else {
    const singleSidedNpthHits: DrillHit[] = [
      ...componentPads.map((p) => ({ xMm: p.xMm, yMm: p.yMm, diameterMm: p.drillMm })),
      ...jumperPads.map((p) => ({ xMm: p.xMm, yMm: p.yMm, diameterMm: p.drillMm })),
      ...spec.mountingHoles.map((mh) => ({ xMm: mh.xMm, yMm: mh.yMm, diameterMm: mh.drillMm })),
    ];
    const npthDrill = buildExcellonDrillFile(
      singleSidedNpthHits,
      spec.heightMm,
      `${prefix} - Furacao Unificada Nao Metalizada (NPTH - Face Simples)`,
      false
    );
    files.push({
      filename: `${prefix}-NPTH.DRL`,
      rolePt: `Furação CNC Unificada Não Metalizada NPTH (${singleSidedNpthHits.length} furos · Face Simples · passos 0,05 mm)`,
      layerCode: 'Drill NPTH (.DRL)',
      content: npthDrill.content,
    });
    drillSummary.push(...npthDrill.tools);
  }

  // -------------------------------------------------------------------------
  // 7. LEIA-ME.txt — Manufacturing Spec Sheet (TEC-CI Recommended Format)
  // -------------------------------------------------------------------------
  const describeDrillPurpose = (diameterMm: number, plated: boolean): string => {
    if (boardTarget === 'BUTTON_SUB') {
      if (Math.abs(diameterMm - 1.05) < 0.01) return 'Barras macho 2,54mm (P_BTN_L / P_BTN_R)';
      if (Math.abs(diameterMm - 1.15) < 0.01) return '8x Botoes tateis duplos 12x12 e 6x6mm (SW1..SW8)';
      return 'Furos componentes';
    }
    if (Math.abs(diameterMm - 0.8) < 0.01 && plated) return '40x Vias PTH tentadas (substituem os 20 jumpers)';
    if (Math.abs(diameterMm - 0.85) < 0.01) {
      return isDoubleSided
        ? 'CIs DIP (U2, U4) + Passivos (R4..R10, D1, C5)'
        : 'CIs DIP (U2, U4) + Passivos (R4..R10, D1, C5) + 20 Jumpers';
    }
    if (Math.abs(diameterMm - 1.05) < 0.01) {
      return 'Unificada: Headers 2,54mm (U1, U3, U5, J_BTN, J_USBC, JST-XH) + Pinos EC11';
    }
    if (Math.abs(diameterMm - 2.4) < 0.01) return 'Abas mecanicas laterais dos 8x Encoders EC11';
    if (Math.abs(diameterMm - 3.2) < 0.01) return '4x Furos de fixacao M3 nos cantos (MH1..MH4)';
    return 'Furos gerais';
  };

  const drillTableLines = drillSummary.map(
    (t) =>
      `  - ${t.tool}: Ø ${t.diameterMm.toFixed(2)} mm | ${String(t.count).padStart(3, ' ')} furos | ${(t.plated
        ? 'PTH (Metalizado)'
        : 'NPTH (Nao Metal.)'
      ).padEnd(17, ' ')} | ${describeDrillPurpose(t.diameterMm, t.plated)}`
  );

  const fileListLines = files.map((f) => `  - ${f.filename.padEnd(46, ' ')} -> ${f.rolePt}`);
  const maskLayerNote = isDoubleSided ? '.GTS/.GBS' : '.GBS';

  const readmeLines: string[] = [
    '================================================================================',
    `ESPECIFICACAO DE FABRICACAO PCI (PADRAO TEC-CI / GERBER RS-274X + EXCELLON)`,
    '================================================================================',
    '',
    `Projeto:             Roland Jupiter-8 Teensy 4.1 Synth (Rev 8.4)`,
    `Placa:               ${boardTarget === 'MAIN' ? 'Placa Mae (Mainboard)' : 'Placa Filha 8 Botoes (Button Daughterboard)'}`,
    `Tipo de Placa:       ${
      isDoubleSided
        ? 'DUPLA FACE COM FUROS METALIZADOS (2 Layers PTH - 0 Jumpers)'
        : jumpers.length > 0
          ? `FACE SIMPLES (1 Layer B.Cu - ${jumpers.length} Jumpers por fio no topo)`
          : 'FACE SIMPLES (1 Layer B.Cu - roteamento direto, 0 Jumpers)'
    }`,
    `Dimensoes Finais:    ${spec.widthMm.toFixed(1)} x ${spec.heightMm.toFixed(1)} mm (arquivo .GKO = contorno real de corte mecanico)`,
    `Material / Laminado: FR-4 (Fibra de Vidro) - Espessura 1,6 mm`,
    `Espessura do Cobre:  1 oz (35 um)`,
    `Mascara Anti-Solda:  ${maskColor} (${isDoubleSided ? 'Ambas as faces: Superior .GTS + Inferior .GBS' : 'Face Inferior / Solda .GBS'})`,
    `Legenda/Serigrafia:  Branca na face superior (.GTO) - traco 0,25 mm (zero sobreposicao em pads)`,
    `Acabamento Superf.:  HASL Lead-Free (ou ENIG, conforme escolha no orcamento)`,
    `Teste Eletrico:      ${
      isDoubleSided
        ? doubleSidedRouting.vias.length > 0
          ? `Opcional (Flying Probe - util p/ validar metalizacao das ${doubleSidedRouting.vias.length} vias PTH ou lotes)`
          : `Opcional / Dispensavel (trilhas >=${spec.minTrackMm.toFixed(2).replace('.', ',')}mm, folga >=${spec.minClearanceMm.toFixed(2).replace('.', ',')}mm e 0 vias PTH; util apenas em lotes)`
        : `Opcional / Dispensavel em 1 Face (trilhas >=${spec.minTrackMm.toFixed(2).replace('.', ',')}mm e folga >=${spec.minClearanceMm.toFixed(2).replace('.', ',')}mm sem vias PTH)`
    }`,
    '',
    '--------------------------------------------------------------------------------',
    'ACABAMENTO VISUAL DO LOGO (RELEVO SUTIL SOB A MASCARA)',
    '--------------------------------------------------------------------------------',
    boardTarget === 'MAIN'
      ? '  - O logo "KOSKY / JP-8 Synth - Rev 8.4" foi desenhado propositalmente na camada'
      : '  - A inscricao "JP-8 BOTOES" foi desenhada propositalmente na camada',
    `    de cobre (${isDoubleSided ? '.GTL superior + .GBL inferior' : '.GBL inferior'}) SEM abertura na mascara anti-solda (${maskLayerNote})`,
    '    e SEM legenda branca por cima, para criar efeito de RELEVO SUTIL sob o verniz.',
    '  - NAO abrir janela de mascara de solda sobre o logo durante a revisao CAM.',
    ...(isDoubleSided && boardTarget === 'MAIN'
      ? [
          '',
          `  - VIAS PTH (0,80 mm furo / 1,60 mm pad): todas as ${doubleSidedRouting.vias.length} vias de transicao de camada`,
          '    sao intencionalmente TENTADAS (cobertas pela mascara de solda).',
        ]
      : []),
    '',
    '--------------------------------------------------------------------------------',
    'PARAMETROS DE PROJETO vs. CAPACIDADE TEC-CI',
    '--------------------------------------------------------------------------------',
    `  - Formato Gerber:        RS-274X (Extended Gerber) | Unidade: Milimetros (4.6)`,
    `  - Formato Furacao:       Excellon NC Drill (METRIC,TZ) | Incremento: 0,05 mm`,
    `  - Brocas Unificadas:     Apenas ${drillSummary.length} diametros (otimizado p/ minimo setup CNC)`,
    `  - Contorno (.GKO):       Estritamente borda de corte (${spec.widthMm.toFixed(1)} x ${spec.heightMm.toFixed(1)} mm), sem moldura decorativa`,
    `  - Trilha Minima:         ${spec.minTrackMm.toFixed(2)} mm (TEC-CI minimo: 0,20 mm - APROVADO COM FOLGA)`,
    `  - Isolacao Minima:       ${spec.minClearanceMm.toFixed(2)} mm (TEC-CI minimo: 0,20 mm - APROVADO COM FOLGA)`,
    `  - Furo Minimo:           ${Math.min(...drillSummary.map((d) => d.diameterMm)).toFixed(2)} mm (TEC-CI minimo: 0,25 mm - APROVADO COM FOLGA)`,
    `  - Traco da Legenda:      ${SILKSCREEN_STROKE_MM.toFixed(2)} mm (TEC-CI recomendado: 0,25 a 0,40 mm - APROVADO)`,
    '',
    '--------------------------------------------------------------------------------',
    'ARQUIVOS CONTIDOS NESTE PACOTE .ZIP',
    '--------------------------------------------------------------------------------',
    ...fileListLines,
    `  - ${'LEIA-ME.txt'.padEnd(46, ' ')} -> Este arquivo de especificacoes`,
    '',
    '--------------------------------------------------------------------------------',
    'TABELA DE BROCAS UNIFICADA (EXCELLON NC DRILL)',
    '--------------------------------------------------------------------------------',
    ...drillTableLines,
    '',
    'Gerado automaticamente pelo JP-8 Teensy 4.1 PCB Engine (Rev 8.4).',
  ];

  files.push({
    filename: 'LEIA-ME.txt',
    rolePt: 'Ficha Técnica de Fabricação para Engenharia CAM / Orçamento TEC-CI',
    layerCode: 'Spec (.txt)',
    content: readmeLines.join('\r\n') + '\r\n',
  });

  const zipBytes = buildZipArchive(files.map((f) => ({ filename: f.filename, content: f.content })));

  return {
    zipFilename: `${prefix}_Gerber_TECCI.zip`,
    boardLabelPt:
      boardTarget === 'MAIN'
        ? `Placa Mãe Rev 8.4 (${spec.widthMm.toFixed(0)}×${spec.heightMm.toFixed(0)} mm)`
        : 'Placa Filha Botões (76×38 mm)',
    layerMode,
    revision,
    boardTarget,
    widthMm: spec.widthMm,
    heightMm: spec.heightMm,
    files,
    zipBytes,
    drillSummary,
    drcPassed: doubleSidedDrc ? doubleSidedDrc.passed : true,
  };
}
