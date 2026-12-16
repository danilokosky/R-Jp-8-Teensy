/**
 * Pure Vector ISO A4 (210 x 297 mm) Print-Ready 1:1 PDF Generator for JP-8 Rev 8.2 Single-Sided PCB.
 *
 * Zero external dependencies — writes a strict ISO 32000-1 (PDF 1.4) binary with:
 * - Exact millimeter-to-point scaling (1 mm = 72 / 25.4 = 2.8346456693 pt)
 * - Exact byte-accurate xref table
 * - Page 1: Pure Black & White 1:1 Toner-Transfer Photolith (Mainboard 180x150mm + Button Daughterboard 76x38mm + X/Y Calibration Rulers)
 * - Page 2: 1:1 Assembly, Pinout & 12-Jumper Workbench Map (same 1:1 scale so boards sit directly on the printed sheet)
 */

import {
  BUTTON_SUBBOARD_SPEC,
  BUTTON_SUBBOARD_TRACES,
  CUSTOM_PCB_JUMPERS,
  CUSTOM_PCB_SPEC,
  CUSTOM_PCB_TRACES,
  TACTILE_BUTTON_SPECS,
  buildButtonSubboardPads,
  buildCustomPcbPads,
  type CustomPcbPad,
  type CustomPcbTrace,
} from './jp8CustomPcbEngine.ts';
import {
  REV83_ENCODER_SPECS,
  REV83_JUMPERS,
  REV83_PCB_SPEC,
  REV83_PCB_TRACES,
  REV83_SHIFT_X_MM,
  buildRev83PcbPads,
} from './jp8CustomPcbRev83.ts';
import { buildRev83CopperLogo } from './jp8CopperLogo.ts';

export type PcbRevisionId = 'REV_8_3' | 'REV_8_2';

export const A4_WIDTH_MM = 210.0;
export const A4_HEIGHT_MM = 297.0;
export const MM_TO_PT = 72 / 25.4; // 2.834645669291339 pt/mm
const KAPPA = 0.5522847498; // Standard 4-segment cubic Bezier circle constant

function fmt(n: number): string {
  return Number(n.toFixed(3)).toString();
}

/** Convert top-down millimeter X coordinate on A4 page to PDF points. */
function px(xMm: number): string {
  return fmt(xMm * MM_TO_PT);
}

/** Convert top-down millimeter Y coordinate on A4 page (0 = top, 297 = bottom) to PDF points (0 = bottom, 841.89 = top). */
function py(yMm: number): string {
  return fmt((A4_HEIGHT_MM - yMm) * MM_TO_PT);
}

/** Convert millimeter dimension (width/height/radius/stroke) to PDF points. */
function pm(mm: number): string {
  return fmt(mm * MM_TO_PT);
}

/**
 * Encode Portuguese text safely into a PDF WinAnsiEncoding literal string.
 * Avoids multi-byte UTF-8 corruption in standard Type1 Courier fonts.
 */
function encodePdfWinAnsi(raw: string): string {
  const normalized = raw
    .replaceAll('—', '-')
    .replaceAll('–', '-')
    .replaceAll('↔', '<->')
    .replaceAll('→', '->')
    .replaceAll('←', '<-')
    .replaceAll('▲', '^')
    .replaceAll('◀', '<')
    .replaceAll('▶', '>')
    .replaceAll('Ω', ' Ohm');

  let out = '(';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += '\\' + normalized[i];
    } else if (code >= 0x20 && code <= 0x7e) {
      out += normalized[i];
    } else if (code >= 0xa0 && code <= 0xff) {
      out += '\\' + code.toString(8).padStart(3, '0');
    } else {
      out += '?';
    }
  }
  out += ')';
  return out;
}

/** Build a PDF subpath for a full circle centered at (cxMm, cyMm) with radius rMm. */
function pdfCirclePath(cxMm: number, cyMm: number, rMm: number): string {
  const cx = cxMm * MM_TO_PT;
  const cy = (A4_HEIGHT_MM - cyMm) * MM_TO_PT;
  const r = rMm * MM_TO_PT;
  const k = r * KAPPA;

  return [
    `${fmt(cx + r)} ${fmt(cy)} m`,
    `${fmt(cx + r)} ${fmt(cy + k)} ${fmt(cx + k)} ${fmt(cy + r)} ${fmt(cx)} ${fmt(cy + r)} c`,
    `${fmt(cx - k)} ${fmt(cy + r)} ${fmt(cx - r)} ${fmt(cy + k)} ${fmt(cx - r)} ${fmt(cy)} c`,
    `${fmt(cx - r)} ${fmt(cy - k)} ${fmt(cx - k)} ${fmt(cy - r)} ${fmt(cx)} ${fmt(cy - r)} c`,
    `${fmt(cx + k)} ${fmt(cy - r)} ${fmt(cx + r)} ${fmt(cy - k)} ${fmt(cx + r)} ${fmt(cy)} c`,
  ].join('\n');
}

/** Build a PDF filled or stroked rectangle using top-down millimeter coordinates. */
function pdfRectCmd(xMm: number, yMm: number, wMm: number, hMm: number, paintOp: 'f' | 'S' | 'B'): string {
  const x = xMm * MM_TO_PT;
  const yBottom = (A4_HEIGHT_MM - (yMm + hMm)) * MM_TO_PT;
  const w = wMm * MM_TO_PT;
  const h = hMm * MM_TO_PT;
  return `${fmt(x)} ${fmt(yBottom)} ${fmt(w)} ${fmt(h)} re ${paintOp}`;
}

/** Draw text at top-down (xMm, yMm baseline) with alignment using monospace Courier font metrics (0.6 * fontSize per glyph). */
function pdfTextCmd(
  text: string,
  xMm: number,
  yMm: number,
  fontSizeMm: number,
  opts?: { bold?: boolean; align?: 'left' | 'center' | 'right'; rgb?: [number, number, number] }
): string {
  const fontRef = opts?.bold ? '/F1' : '/F2';
  const align = opts?.align ?? 'left';
  const [r, g, b] = opts?.rgb ?? [0, 0, 0];
  const fontSizePt = fontSizeMm * MM_TO_PT;
  const estWidthMm = text.length * fontSizeMm * 0.6;
  const xAligned =
    align === 'center' ? xMm - estWidthMm / 2 : align === 'right' ? xMm - estWidthMm : xMm;

  return [
    `${fmt(r)} ${fmt(g)} ${fmt(b)} rg`,
    `BT ${fontRef} ${fmt(fontSizePt)} Tf ${px(xAligned)} ${py(yMm)} Td ${encodePdfWinAnsi(text)} Tj ET`,
  ].join('\n');
}

/** Render corner registration/cut crosshairs around a PCB outline. */
function renderCutMarks(x0: number, y0: number, w: number, h: number): string[] {
  const cmds: string[] = ['0 0 0 RG', `${pm(0.25)} w`, '0 J'];
  const tick = 3.2;
  const gap = 1.2;
  const corners = [
    { x: x0, y: y0, dx: -1, dy: -1 },
    { x: x0 + w, y: y0, dx: 1, dy: -1 },
    { x: x0, y: y0 + h, dx: -1, dy: 1 },
    { x: x0 + w, y: y0 + h, dx: 1, dy: 1 },
  ];
  for (const c of corners) {
    cmds.push(`${px(c.x + c.dx * gap)} ${py(c.y)} m ${px(c.x + c.dx * (gap + tick))} ${py(c.y)} l S`);
    cmds.push(`${px(c.x)} ${py(c.y + c.dy * gap)} m ${px(c.x)} ${py(c.y + c.dy * (gap + tick))} l S`);
  }
  return cmds;
}

/** Render a single-sided toner-transfer board (100% pure B&W vector copper + pads + white drill holes) at (offsetX, offsetY). */
function renderTonerBoardPdfOps(
  spec: {
    widthMm: number;
    heightMm: number;
    mountingHoles: ReadonlyArray<{ xMm: number; yMm: number; drillMm: number; padMm: number }>;
  },
  pads: readonly CustomPcbPad[],
  traces: readonly CustomPcbTrace[],
  offsetX: number,
  offsetY: number,
  signature: { text: string; xMm: number; yMm: number; fontSizeMm: number }
): string[] {
  const ops: string[] = [];

  // Board outline + cut registration ticks
  ops.push('0 0 0 RG', `${pm(0.35)} w`, pdfRectCmd(offsetX, offsetY, spec.widthMm, spec.heightMm, 'S'));
  ops.push(...renderCutMarks(offsetX, offsetY, spec.widthMm, spec.heightMm));

  // All B.Cu copper traces (100% black, round caps & joins)
  ops.push('0 0 0 RG', '1 J', '1 j');
  for (const tr of traces) {
    if (tr.points.length < 2) continue;
    ops.push(`${pm(tr.widthMm)} w`);
    const segs = tr.points.map((pt, idx) => `${px(offsetX + pt.xMm)} ${py(offsetY + pt.yMm)} ${idx === 0 ? 'm' : 'l'}`);
    ops.push(segs.join(' ') + ' S');
  }

  // Through-hole copper pads (100% black outer ring + crisp 0.65mm diameter white drill center!)
  for (const p of pads) {
    const cx = offsetX + p.xMm;
    const cy = offsetY + p.yMm;
    ops.push('0 0 0 rg');
    if (p.shape === 'rect') {
      ops.push(pdfRectCmd(cx - p.padDiameterMm / 2, cy - p.padDiameterMm / 2, p.padDiameterMm, p.padDiameterMm, 'f'));
    } else {
      ops.push(`${pdfCirclePath(cx, cy, p.padDiameterMm / 2)}\nf`);
    }
    // White drill center dot (0.325mm radius = 0.65mm dia for self-centering manual drilling)
    ops.push('1 1 1 rg', `${pdfCirclePath(cx, cy, 0.325)}\nf`);
  }

  // M3 Mounting holes (6.0mm black ring + 3.2mm white center)
  for (const mh of spec.mountingHoles) {
    const cx = offsetX + mh.xMm;
    const cy = offsetY + mh.yMm;
    ops.push('0 0 0 rg', `${pdfCirclePath(cx, cy, mh.padMm / 2)}\nf`);
    ops.push('1 1 1 rg', `${pdfCirclePath(cx, cy, mh.drillMm / 2)}\nf`);
  }

  // Copper-side signature (only when non-empty; Rev 8.3 uses the heavy vector KOSKY cartouche!)
  if (signature.text.trim().length > 0) {
    ops.push(
      pdfTextCmd(signature.text, offsetX + signature.xMm, offsetY + signature.yMm, signature.fontSizeMm, {
        bold: true,
        align: 'center',
      })
    );
  }

  return ops;
}

/** Render the etch-safe heavy copper KOSKY cartouche + JP-8 Synth - Rev 8.3 vector strokes in PDF points. */
function renderCopperLogoPdfOps(
  offsetX: number,
  offsetY: number,
  opts: { mirroredX: boolean; rgb: [number, number, number] }
): string[] {
  const logo = buildRev83CopperLogo({ mirroredX: opts.mirroredX });
  const [r, g, b] = opts.rgb;
  const ops: string[] = [`${fmt(r)} ${fmt(g)} ${fmt(b)} RG`, '1 J', '1 j'];

  for (const st of logo.strokes) {
    if (st.points.length < 2) continue;
    ops.push(`${pm(st.widthMm)} w`);
    const segs = st.points.map(
      (pt, idx) => `${px(offsetX + pt.xMm)} ${py(offsetY + pt.yMm)} ${idx === 0 ? 'm' : 'l'}`
    );
    ops.push(`${segs.join(' ')} ${st.closed ? 's' : 'S'}`);
  }
  return ops;
}

/** Build Page 1: Pure B&W 1:1 Toner-Transfer Photolith (Mainboard 180x150 + Button Daughterboard 76x38 + X/Y Rulers). */
function buildPage1TonerPhotolithStream(revision: PcbRevisionId = 'REV_8_2'): string {
  const isRev83 = revision === 'REV_8_3';
  const mainSpec = isRev83 ? REV83_PCB_SPEC : CUSTOM_PCB_SPEC;
  const mainPads = isRev83 ? buildRev83PcbPads() : buildCustomPcbPads();
  const mainTraces = isRev83 ? REV83_PCB_TRACES : CUSTOM_PCB_TRACES;
  const jumperCount = isRev83 ? REV83_JUMPERS.length : CUSTOM_PCB_JUMPERS.length;
  const revLabel = isRev83 ? 'REV 8.3' : 'REV 8.2';
  const subPads = buildButtonSubboardPads();

  // Centered horizontally on ISO A4 (210 x 297 mm): 5.0 mm margin for Rev 8.3 (200mm), 15.0 mm for Rev 8.2 (180mm)
  const mainX = (A4_WIDTH_MM - mainSpec.widthMm) / 2;
  const mainY = 25.0; // 25..175 mm
  const subX = 67.0; // (210 - 76) / 2 = 67.0 mm
  const subY = 194.0; // 194..232 mm
  const hdrX = isRev83 ? 5.0 : 15.0;

  const ops: string[] = [];

  // White page backdrop
  ops.push('1 1 1 rg', pdfRectCmd(0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, 'f'));

  // Top Header & Laser Printer Instructions
  ops.push(
    pdfTextCmd(
      `FOTOLITO A4 1:1 TRANSFERENCIA TERMICA - JP-8 TEENSY 4.1 (${revLabel} · 1 FACE B.Cu)`,
      hdrX,
      11.5,
      3.0,
      { bold: true }
    ),
    pdfTextCmd(
      'IMPRIMIR EM 100% (TAMANHO REAL / SEM AJUSTE) EM PAPEL COUCHE A LASER · TEXTO LEGIVEL = ESPELHAMENTO CORRETO!',
      hdrX,
      15.8,
      2.15
    ),
    pdfTextCmd(
      isRev83
        ? `PLACA MAE (200x150mm / 20x15cm · 8 ENCODERS EC11 + USB-C + PEDAIS · ${jumperCount} JMP) + FILHA (76x38mm · 0 JMP)`
        : `PLACA MAE (180.0 x 150.0 mm · ${jumperCount} JUMPERS) + PLACA FILHA 8 BOTOES (76.0 x 38.0 mm · 0 JUMPERS)`,
      hdrX,
      20.0,
      isRev83 ? 2.0 : 2.2,
      { bold: true }
    )
  );

  // 1. Mainboard (200 x 150 mm on Rev 8.3 / 180 x 150 mm on Rev 8.2)
  ops.push(
    ...renderTonerBoardPdfOps(mainSpec, mainPads, mainTraces, mainX, mainY, {
      text: isRev83 ? '' : `JP-8 ${revLabel} · MAE 1 FACE`,
      xMm: 148,
      yMm: 146,
      fontSizeMm: 2.2,
    })
  );
  if (isRev83) {
    // Heavy etch-safe KOSKY cartouche + JP-8 Synth - Rev 8.3 on B.Cu (mirrored for toner transfer -> reads normal on etched copper!)
    ops.push(...renderCopperLogoPdfOps(mainX, mainY, { mirroredX: true, rgb: [0, 0, 0] }));
  }

  // 2. Button Daughterboard (76 x 38 mm)
  ops.push(
    pdfTextCmd(
      'PLACA FILHA 8 BOTOES (76.0 x 38.0 mm · 0 JUMPERS · ENCAIXE BILATERAL 2x(1x5) MACHO)',
      105.0,
      subY - 6.8,
      2.3,
      { bold: true, align: 'center' }
    )
  );
  ops.push(
    ...renderTonerBoardPdfOps(BUTTON_SUBBOARD_SPEC, subPads, BUTTON_SUBBOARD_TRACES, subX, subY, {
      text: 'JP-8 BOTOES · 0 JMP',
      xMm: 36.4,
      yMm: 37.2,
      fontSizeMm: 1.4,
    })
  );

  // 3. Horizontal 100.0 mm Calibration Ruler (X-Axis check)
  const rX = 15.0;
  const rY = 250.0;
  ops.push('0 0 0 RG', `${pm(0.45)} w`, '0 J');
  ops.push(`${px(rX)} ${py(rY)} m ${px(rX + 100)} ${py(rY)} l S`);
  for (const tick of [
    { d: 0, h: 2.6 },
    { d: 25, h: 1.6 },
    { d: 50, h: 2.2 },
    { d: 75, h: 1.6 },
    { d: 100, h: 2.6 },
  ]) {
    ops.push(`${px(rX + tick.d)} ${py(rY - tick.h)} m ${px(rX + tick.d)} ${py(rY + tick.h)} l S`);
  }
  ops.push(
    pdfTextCmd('0 mm', rX, rY + 5.8, 2.2, { bold: true }),
    pdfTextCmd('50.0 mm', rX + 50, rY + 5.8, 2.2, { align: 'center' }),
    pdfTextCmd('100.0 mm (CONFERIR EIXO X COM REGUA!)', rX + 100, rY + 5.8, 2.2, { bold: true, align: 'center' })
  );

  // 4. Vertical 50.0 mm Calibration Ruler (Y-Axis check on right margin next to Daughterboard)
  const vyX = 186.0;
  const vyY = 194.0;
  ops.push('0 0 0 RG', `${pm(0.45)} w`, '0 J');
  ops.push(`${px(vyX)} ${py(vyY)} m ${px(vyX)} ${py(vyY + 50)} l S`);
  for (const d of [0, 25, 50]) {
    const hw = d === 25 ? 1.5 : 2.5;
    ops.push(`${px(vyX - hw)} ${py(vyY + d)} m ${px(vyX + hw)} ${py(vyY + d)} l S`);
  }
  ops.push(
    pdfTextCmd('0', vyX + 3.5, vyY + 0.8, 2.0),
    pdfTextCmd('25', vyX + 3.5, vyY + 25.8, 2.0),
    pdfTextCmd('50mm Y', vyX - 4.0, vyY + 54.5, 2.0, { bold: true })
  );

  // Page Footer
  ops.push(
    pdfTextCmd(
      `PAGINA 1/2: FOTOLITO 1:1 (COBRE B.Cu) · PAGINA 2/2: GUIA 1:1 DE MONTAGEM, ${jumperCount} JUMPERS E PINAGEM`,
      105.0,
      284.0,
      2.1,
      { align: 'center', rgb: [0.25, 0.25, 0.25] }
    )
  );

  return ops.join('\n');
}

/** Build Page 2: 1:1 Workbench Assembly, Complete Pinout & Jumper Guide (same 1:1 scale on A4). */
function buildPage2AssemblyGuideStream(revision: PcbRevisionId = 'REV_8_2'): string {
  const isRev83 = revision === 'REV_8_3';
  const mainSpec = isRev83 ? REV83_PCB_SPEC : CUSTOM_PCB_SPEC;
  const mainPads = isRev83 ? buildRev83PcbPads() : buildCustomPcbPads();
  const mainTraces = isRev83 ? REV83_PCB_TRACES : CUSTOM_PCB_TRACES;
  const jumpers = isRev83 ? REV83_JUMPERS : CUSTOM_PCB_JUMPERS;
  const revLabel = isRev83 ? 'REV 8.3' : 'REV 8.2';
  const subPads = buildButtonSubboardPads();

  const mainX = (A4_WIDTH_MM - mainSpec.widthMm) / 2; // 5.0mm for Rev 8.3 (200mm), 15.0mm for Rev 8.2 (180mm)
  const ox = mainX + (isRev83 ? REV83_SHIFT_X_MM : 0); // Aligned origin for static component silkscreen boxes
  const mainY = 23.0; // 23..173 mm
  const subX = 67.0;
  const subY = 184.0; // 184..222 mm
  const hdrX = isRev83 ? 5.0 : 15.0;

  const ops: string[] = [];

  // White page backdrop
  ops.push('1 1 1 rg', pdfRectCmd(0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, 'f'));

  // Header
  ops.push(
    pdfTextCmd(
      `GUIA DE MONTAGEM 1:1 (LADO DOS COMPONENTES) - ${jumpers.length} JUMPERS + PINAGEM DE TODOS OS MODULOS`,
      hdrX,
      11.0,
      2.85,
      { bold: true }
    ),
    pdfTextCmd(
      `MESMA ESCALA 1:1 DA PAGINA 1 (${mainSpec.widthMm.toFixed(0)}x${mainSpec.heightMm.toFixed(0)}mm) · LARANJA = ${jumpers.length} PONTES DE FIO · CINZA = TRILHAS B.Cu`,
      hdrX,
      15.5,
      2.05,
      { rgb: [0.3, 0.3, 0.3] }
    )
  );

  // --- MAINBOARD 1:1 ASSEMBLY MAP ---
  ops.push('0.15 0.15 0.15 RG', `${pm(0.4)} w`, pdfRectCmd(mainX, mainY, mainSpec.widthMm, mainSpec.heightMm, 'S'));

  // Light gray B.Cu traces for visual reference
  ops.push('0.78 0.78 0.78 RG', '1 J', '1 j');
  for (const tr of mainTraces) {
    if (tr.points.length < 2) continue;
    ops.push(`${pm(tr.widthMm)} w`);
    ops.push(tr.points.map((pt, i) => `${px(mainX + pt.xMm)} ${py(mainY + pt.yMm)} ${i === 0 ? 'm' : 'l'}`).join(' ') + ' S');
  }

  // Component Outlines on Mainboard
  // U5 TFT 2.8" dashed outline
  ops.push('0.75 0.15 0.15 RG', `${pm(0.35)} w`, '[3 2] 0 d', pdfRectCmd(ox + 47.0, mainY + 50.0, 86.0, 50.0, 'S'), '[] 0 d');
  ops.push(
    pdfTextCmd(
      isRev83 ? 'U5 TFT 2.8" CENTRO (100x75mm · J2 DIR · 1:VCC BASE)' : 'U5 TFT 2.8" CENTRO (90x75mm · J2 DIR · 1:VCC BASE)',
      ox + 90.0,
      mainY + 53.0,
      1.8,
      { bold: true, align: 'center', rgb: [0.7, 0.1, 0.1] }
    )
  );

  // U1 Teensy 4.1 outline
  ops.push('0.05 0.45 0.3 RG', `${pm(0.4)} w`, pdfRectCmd(ox + 59.2, mainY + 29.76, 61.5, 18.24, 'S'));
  ops.push(
    pdfTextCmd(
      isRev83 ? 'U1 · TEENSY 4.1 (16x ENC A/B + EXP A14 + SUS D33)' : 'U1 · TEENSY 4.1 (USB ESQ · SD DIR)',
      ox + 90.0,
      mainY + 39.2,
      isRev83 ? 1.65 : 2.0,
      { bold: true, align: 'center', rgb: [0.05, 0.35, 0.22] }
    )
  );

  // U1 Teensy 48 pin labels
  const tTop = ['VIN', 'G', '3V', '23', '22', '21', '20', '19', '18', '17', '16', '15', '14', '13', 'G', '41', '40', '39', '38', '37', '36', '35', '34', '33'];
  const tBot = ['G', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '3V', '24', '25', '26', '27', '28', '29', '30', '31', '32'];
  tTop.forEach((lbl, idx) => {
    ops.push(pdfTextCmd(lbl, ox + 60.78 + idx * 2.54, mainY + 34.1, lbl.length >= 3 ? 1.05 : 1.25, { bold: true, align: 'center' }));
  });
  tBot.forEach((lbl, idx) => {
    ops.push(pdfTextCmd(lbl, ox + 60.78 + idx * 2.54, mainY + 44.8, 1.25, { bold: true, align: 'center' }));
  });

  // U3 GY-PCM5102A outline + right 1x6 + bottom 1x9 pinout
  ops.push('0.4 0.15 0.65 RG', `${pm(0.4)} w`, pdfRectCmd(ox + 98.5, mainY + 3.5, 31.5, 21.8, 'S'));
  ops.push(pdfRectCmd(ox + 102.5, mainY + 0.3, 3.8, 3.2, 'S'));
  ops.push(
    pdfTextCmd('U3 GY-PCM5102A', ox + 114.6, mainY + 13.8, 1.65, { bold: true, align: 'center', rgb: [0.35, 0.1, 0.55] }),
    pdfTextCmd('^ AUDIO P2 · 3=5 · 1,2,4=G', ox + 114.6, mainY + 16.4, 1.25, { align: 'center', rgb: [0.35, 0.1, 0.55] })
  );
  ['VIN', 'GND', 'LCK', 'DIN', 'BCK', 'SCK'].forEach((lbl, idx) => {
    ops.push(pdfTextCmd(lbl, ox + 130.7, mainY + 8.3 + idx * 2.54 + 0.45, 1.25, { bold: true }));
  });
  ['L', 'G', 'R', 'G', '5', '4', '3', '2', '1'].forEach((lbl, idx) => {
    ops.push(pdfTextCmd(lbl, ox + 102.6 + idx * 2.54, mainY + 21.9, 1.2, { bold: true, align: 'center' }));
  });

  // U2 MCP23017-E/SP outline + 28 pin numbers
  ops.push('0.05 0.45 0.45 RG', `${pm(0.4)} w`, pdfRectCmd(ox + 72.0, mainY + 74.9, 36.0, 10.6, 'S'));
  ops.push(
    pdfTextCmd(
      isRev83 ? 'U2 · MCP23017 (GPB:BTN · GPA:ENC SW)' : 'U2 · MCP23017-E/SP (0x20)',
      ox + 90.0,
      mainY + 80.7,
      isRev83 ? 1.3 : 1.5,
      { bold: true, align: 'center', rgb: [0.05, 0.38, 0.38] }
    )
  );
  for (let i = 0; i < 14; i++) {
    ops.push(pdfTextCmd(String(28 - i), ox + 73.48 + i * 2.54, mainY + 78.7, 1.15, { align: 'center' }));
    ops.push(pdfTextCmd(String(i + 1), ox + 73.48 + i * 2.54, mainY + 82.8, 1.15, { align: 'center' }));
  }

  // U4 6N138 & J_MIDI (Rev 8.3 shifted +7mm right for K1..K4 wing clearance)
  const u4X = isRev83 ? 34.4 : 26.9;
  const u4Y = isRev83 ? 17.6 : 24.6;
  const u4PinX0 = isRev83 ? 35.8 : 28.3;
  ops.push('0.2 0.2 0.2 RG', `${pm(0.35)} w`, pdfRectCmd(ox + u4X, mainY + u4Y, 10.4, 10.4, 'S'));
  ops.push(pdfTextCmd('U4 6N138', ox + u4X + 5.2, mainY + u4Y + 5.8, 1.35, { bold: true, align: 'center' }));
  [4, 3, 2, 1].forEach((n, i) => {
    ops.push(pdfTextCmd(String(n), ox + u4PinX0 + i * 2.54, mainY + u4Y + 3.65, 1.15, { align: 'center' }));
  });
  [5, 6, 7, 8].forEach((n, i) => {
    ops.push(pdfTextCmd(String(n), ox + u4PinX0 + i * 2.54, mainY + u4Y + 7.75, 1.15, { align: 'center' }));
  });

  const jMidiX = isRev83 ? 34.0 : 27.0;
  ops.push('0.2 0.2 0.2 RG', `${pm(0.35)} w`, pdfRectCmd(ox + jMidiX, mainY + 3.5, 10.0, 10.0, 'S'));
  if (isRev83) {
    ops.push(pdfRectCmd(ox + jMidiX + 2.3, mainY + 3.5, 5.4, 1.2, 'S'));
    ops.push(
      pdfTextCmd('^ MIDI XH', ox + jMidiX + 5.0, mainY + 6.4, 1.25, { bold: true, align: 'center' }),
      pdfTextCmd('JST-XH 2.54', ox + jMidiX + 5.0, mainY + 8.0, 0.95, { align: 'center' }),
      pdfTextCmd('S', ox + 36.46, mainY + 9.95, 1.15, { bold: true, align: 'center' }),
      pdfTextCmd('R', ox + 39.0, mainY + 9.95, 1.15, { bold: true, align: 'center' }),
      pdfTextCmd('T', ox + 41.54, mainY + 9.95, 1.15, { bold: true, align: 'center' })
    );
  } else {
    ops.push(pdfRectCmd(ox + jMidiX + 3.0, mainY + 0.3, 4.0, 3.2, 'S'));
    ops.push(
      pdfTextCmd('^ MIDI P2', ox + jMidiX + 5.0, mainY + 6.4, 1.35, { bold: true, align: 'center' }),
      pdfTextCmd('S', ox + jMidiX + 2.0, mainY + 9.9, 1.25, { bold: true, align: 'center' }),
      pdfTextCmd('R', ox + jMidiX + 5.0, mainY + 9.9, 1.25, { bold: true, align: 'center' }),
      pdfTextCmd('T', ox + jMidiX + 8.0, mainY + 9.9, 1.25, { bold: true, align: 'center' })
    );
  }

  // Rev 8.3 ONLY: Rear USB-C, Rear EXP/SUS JST-XH 3P (2.54mm) & 8× EC11 Rotary Encoders!
  if (isRev83) {
    // J_USBC
    ops.push('0.8 0.35 0.0 RG', `${pm(0.4)} w`, pdfRectCmd(ox + 57.5, mainY + 3.5, 14.0, 10.5, 'S'));
    ops.push(pdfRectCmd(ox + 60.0, mainY + 0.3, 9.0, 3.2, 'S'));
    ops.push(
      pdfTextCmd('^ USB-C EXT', ox + 64.5, mainY + 6.4, 1.35, { bold: true, align: 'center', rgb: [0.75, 0.3, 0.0] }),
      pdfTextCmd('5V G D- D+', ox + 64.5, mainY + 9.8, 1.15, { bold: true, align: 'center' }),
      pdfTextCmd('D- D+ -> TEENSY', ox + 67.1, mainY + 20.5, 1.05, { bold: true, align: 'center', rgb: [0.75, 0.3, 0.0] })
    );

    // J_EXP JST-XH 3P (pitch 2.54mm)
    ops.push('0.8 0.35 0.0 RG', `${pm(0.35)} w`, pdfRectCmd(ox + 138.0, mainY + 3.5, 10.0, 10.0, 'S'));
    ops.push(pdfRectCmd(ox + 140.3, mainY + 3.5, 5.4, 1.2, 'S'));
    ops.push(
      pdfTextCmd('^ EXP XH', ox + 143.0, mainY + 6.4, 1.22, { bold: true, align: 'center', rgb: [0.75, 0.3, 0.0] }),
      pdfTextCmd('A14 2.54', ox + 143.0, mainY + 8.0, 0.92, { align: 'center' }),
      pdfTextCmd('T', ox + 140.46, mainY + 9.95, 1.15, { bold: true, align: 'center' }),
      pdfTextCmd('R', ox + 143.0, mainY + 9.95, 1.15, { bold: true, align: 'center' }),
      pdfTextCmd('S', ox + 145.54, mainY + 9.95, 1.15, { bold: true, align: 'center' })
    );

    // J_SUS JST-XH 3P (pitch 2.54mm)
    ops.push('0.8 0.35 0.0 RG', `${pm(0.35)} w`, pdfRectCmd(ox + 154.0, mainY + 3.5, 10.0, 10.0, 'S'));
    ops.push(pdfRectCmd(ox + 156.3, mainY + 3.5, 5.4, 1.2, 'S'));
    ops.push(
      pdfTextCmd('^ SUS XH', ox + 159.0, mainY + 6.4, 1.22, { bold: true, align: 'center', rgb: [0.75, 0.3, 0.0] }),
      pdfTextCmd('D33 2.54', ox + 159.0, mainY + 8.0, 0.92, { align: 'center' }),
      pdfTextCmd('T', ox + 156.46, mainY + 9.95, 1.15, { bold: true, align: 'center' }),
      pdfTextCmd('R', ox + 159.0, mainY + 9.95, 1.15, { bold: true, align: 'center' }),
      pdfTextCmd('S', ox + 161.54, mainY + 9.95, 1.15, { bold: true, align: 'center' })
    );

    // 8× EC11 Rotary Encoders (enc.cx already includes REV83_SHIFT_X_MM -> 33.5 / 166.5)
    for (const enc of REV83_ENCODER_SPECS) {
      const cx = mainX + enc.cx;
      const cy = mainY + enc.cy;
      ops.push('0.05 0.5 0.48 RG', `${pm(0.35)} w`, pdfRectCmd(cx - 6.0, cy - 6.0, 12.0, 12.0, 'S'));
      ops.push(`${pdfCirclePath(cx, cy, 3.0)}\nS`);
      ops.push(
        pdfTextCmd(enc.knobCode, cx, cy - 0.6, 1.8, { bold: true, align: 'center', rgb: [0.03, 0.42, 0.4] }),
        pdfTextCmd(`T${enc.teensyPinA}/${enc.teensyPinB}`, cx, cy + 1.8, 1.05, { bold: true, align: 'center' }),
        pdfTextCmd(enc.mcpPinSw.split(' ')[0], cx, cy + 4.3, 1.0, { align: 'center', rgb: [0.25, 0.25, 0.25] })
      );
    }

    // Component-side visual reference of the bold KOSKY cartouche + JP-8 Synth - Rev 8.3
    ops.push(...renderCopperLogoPdfOps(mainX, mainY, { mirroredX: false, rgb: [0.12, 0.12, 0.12] }));
  }

  // J2 1x14 & J4 1x4 TFT labels
  const j2Labels = ['1 VCC', '2 GND', '3 CS', '4 RST', '5 DC', '6 MOSI', '7 SCK', '8 LED(R7)', '9 MISO', '10 T_CLK', '11 T_CS', '12 T_DIN', '13 T_DO', '14 T_IRQ'];
  j2Labels.forEach((lbl, idx) => {
    const lx = isRev83 ? 132.8 : idx === 7 ? 143.8 : idx === 1 ? 133.2 : 133.6;
    const fSize = isRev83 ? 1.05 : idx === 1 ? 1.18 : 1.35;
    ops.push(pdfTextCmd(lbl, ox + lx, mainY + 91.5 - idx * 2.54 + 0.42, fSize, { bold: idx <= 8 }));
  });
  ['SD1 CLK', 'SD2 MISO', 'SD3 MOSI', 'SD4 CS'].forEach((lbl, idx) => {
    ops.push(pdfTextCmd(lbl, ox + 46.2, mainY + 71.18 + idx * 2.54 + 0.42, 1.15, { align: 'right' }));
  });

  // J_BTN_L & J_BTN_R socket outlines & labels + dashed Daughterboard footprint
  ops.push('0.05 0.5 0.3 RG', `${pm(0.35)} w`, '[3 2] 0 d', pdfRectCmd(ox + 52.0, mainY + 105.0, 76.0, 38.0, 'S'), '[] 0 d');
  ops.push(pdfTextCmd('ENCAIXE PLACA FILHA BOTOES (+8.5mm · J_BTN_L / J_BTN_R)', ox + 90.0, mainY + 103.6, 1.5, { bold: true, align: 'center', rgb: [0.05, 0.45, 0.25] }));
  ops.push(pdfTextCmd('J_BTN_L', ox + 58.0, mainY + 116.4, 1.25, { bold: true, align: 'center' }));
  ops.push(pdfTextCmd('J_BTN_R', ox + 122.0, mainY + 116.4, 1.25, { bold: true, align: 'center' }));
  ['1:B0', '2:B1', '3:B2', '4:B3', '5:G'].forEach((lbl, idx) => {
    ops.push(pdfTextCmd(lbl, ox + 56.1, mainY + 118.92 + idx * 2.54 + 0.4, 1.2, { bold: true, align: 'right' }));
  });
  ['1:B7', '2:B6', '3:B5', '4:B4', '5:G'].forEach((lbl, idx) => {
    ops.push(pdfTextCmd(lbl, ox + 123.9, mainY + 118.92 + idx * 2.54 + 0.4, 1.2, { bold: true, align: 'left' }));
  });

  // Pads on Mainboard (subtle outline circles)
  ops.push('0.35 0.35 0.35 RG', `${pm(0.22)} w`);
  for (const p of mainPads) {
    ops.push(`${pdfCirclePath(mainX + p.xMm, mainY + p.yMm, p.padDiameterMm / 2)}\nS`);
  }

  // HIGHLIGHT ALL TOP-SIDE WIRE JUMPERS IN VIVID ORANGE-RED!
  ops.push('0.85 0.24 0.0 RG', `${pm(0.95)} w`, '1 J');
  for (const jmp of jumpers) {
    const x1 = mainX + jmp.x1Mm;
    const y1 = mainY + jmp.y1Mm;
    const x2 = mainX + jmp.x2Mm;
    const y2 = mainY + jmp.y2Mm;
    ops.push(`${px(x1)} ${py(y1)} m ${px(x2)} ${py(y2)} l S`);
    ops.push('0.85 0.24 0.0 rg', `${pdfCirclePath(x1, y1, 0.85)}\nf`, `${pdfCirclePath(x2, y2, 0.85)}\nf`);

    const isVertical = Math.abs(x2 - x1) < 0.5;
    const shortId = jmp.id.replace('JMP', 'J');
    let labelX = (x1 + x2) / 2;
    let labelY = (y1 + y2) / 2 - 1.3;
    let align: 'left' | 'center' | 'right' = 'center';

    if (isVertical) {
      labelY = (y1 + y2) / 2 + 0.5;
      if (jmp.id === 'JMP1' || jmp.id === 'JMP14' || jmp.id === 'JMP17') {
        labelX = x1 - 1.6;
        align = 'right';
      } else {
        labelX = x1 + 1.6;
        align = 'left';
      }
    } else if (jmp.id === 'JMP3') {
      labelY = y1 + 2.4;
    }

    ops.push(
      pdfTextCmd(shortId, labelX, labelY, isRev83 ? 1.3 : 1.5, {
        bold: true,
        align,
        rgb: [0.8, 0.15, 0.0],
      })
    );
  }

  // --- BUTTON DAUGHTERBOARD 1:1 ASSEMBLY MAP ---
  ops.push(
    pdfTextCmd('PLACA FILHA 8 BOTOES (76x38mm · 0 JUMPERS · PINOS MACHO P_BTN_L E P_BTN_R)', 105.0, subY - 3.0, 2.0, {
      bold: true,
      align: 'center',
      rgb: [0.05, 0.45, 0.25],
    })
  );
  ops.push('0.05 0.45 0.25 RG', `${pm(0.4)} w`, pdfRectCmd(subX, subY, BUTTON_SUBBOARD_SPEC.widthMm, BUTTON_SUBBOARD_SPEC.heightMm, 'S'));
  ops.push('0.78 0.78 0.78 RG', '1 J', '1 j');
  for (const tr of BUTTON_SUBBOARD_TRACES) {
    ops.push(`${pm(tr.widthMm)} w`);
    ops.push(tr.points.map((pt, i) => `${px(subX + pt.xMm)} ${py(subY + pt.yMm)} ${i === 0 ? 'm' : 'l'}`).join(' ') + ' S');
  }
  ops.push('0.2 0.2 0.2 RG', `${pm(0.28)} w`);
  for (const sw of TACTILE_BUTTON_SPECS) {
    const cx = subX + sw.subCx;
    const cy = subY + sw.subCy;
    ops.push(pdfRectCmd(cx - 5.8, cy - 5.8, 11.6, 11.6, 'S'));
    ops.push(pdfTextCmd(sw.refDes, cx, cy - 1.0, 1.5, { bold: true, align: 'center' }));
    ops.push(pdfTextCmd(sw.labelPt, cx, cy + 1.8, 1.4, { align: 'center' }));
  }
  ops.push('0.35 0.35 0.35 RG', `${pm(0.22)} w`);
  for (const p of subPads) {
    ops.push(`${pdfCirclePath(subX + p.xMm, subY + p.yMm, p.padDiameterMm / 2)}\nS`);
  }

  // --- JUMPER CHECKLIST TABLE AT BOTTOM OF PAGE 2 ---
  const tblY = isRev83 ? 229.0 : 232.0;
  ops.push(
    pdfTextCmd(`CHECKLIST DOS ${jumpers.length} JUMPERS DE FIO RIGIDO (LADO DOS COMPONENTES DA PLACA MAE)`, 15.0, tblY, 2.25, {
      bold: true,
      rgb: [0.8, 0.18, 0.0],
    })
  );
  const perCol = Math.ceil(jumpers.length / 2);
  const rowStep = isRev83 ? 4.4 : 6.5;
  const rowFontSize = isRev83 ? 1.55 : 1.75;
  jumpers.forEach((jmp, idx) => {
    const col = idx < perCol ? 0 : 1;
    const row = idx % perCol;
    const x = 15.0 + col * 92.5;
    const y = tblY + 4.8 + row * rowStep;
    ops.push(
      pdfTextCmd(
        `[ ] ${jmp.id.padEnd(5, ' ')} ${jmp.lengthMm.toFixed(2).padStart(5, ' ')}mm  ${jmp.netId.padEnd(11, ' ')} (${jmp.x1Mm},${jmp.y1Mm} -> ${jmp.x2Mm},${jmp.y2Mm})`,
        x,
        y,
        rowFontSize,
        { bold: false, rgb: [0.1, 0.1, 0.1] }
      )
    );
  });

  // Footer
  ops.push(
    pdfTextCmd(
      `PAGINA 2/2: GUIA DE MONTAGEM 1:1 · JP-8 TEENSY 4.1 ${revLabel} · IMPRIMIR EM A4 100% PARA CONFERENCIA DE BANCADA`,
      105.0,
      284.0,
      2.1,
      { align: 'center', rgb: [0.25, 0.25, 0.25] }
    )
  );

  return ops.join('\n');
}

/**
 * Assemble a complete, byte-accurate ISO 32000-1 (PDF 1.4) binary document with 2 exact A4 pages:
 * - Page 1: 1:1 B&W Toner-Transfer Photolith (Mainboard + Button Daughterboard + X/Y Calibration Rulers)
 * - Page 2: 1:1 Workbench Assembly, Complete Pinout & Jumper Map
 */
export function generatePcbPrintReadyA4Pdf(revision: PcbRevisionId = 'REV_8_2'): Uint8Array {
  const encoder = new TextEncoder();
  const page1Stream = buildPage1TonerPhotolithStream(revision);
  const page2Stream = buildPage2AssemblyGuideStream(revision);
  const p1Len = encoder.encode(page1Stream).length;
  const p2Len = encoder.encode(page2Stream).length;

  const mediaBox = `[0 0 ${fmt(A4_WIDTH_MM * MM_TO_PT)} ${fmt(A4_HEIGHT_MM * MM_TO_PT)}]`;

  const objects: string[] = [
    // 1: Catalog
    '<< /Type /Catalog /Pages 2 0 R >>',
    // 2: Pages Tree
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    // 3: Page 1 (Toner Photolith 1:1)
    `<< /Type /Page /Parent 2 0 R /MediaBox ${mediaBox} /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 7 0 R >>`,
    // 4: Page 2 (Assembly & Jumper Guide 1:1)
    `<< /Type /Page /Parent 2 0 R /MediaBox ${mediaBox} /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 8 0 R >>`,
    // 5: Bold Monospace Font
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>',
    // 6: Regular Monospace Font
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>',
    // 7: Page 1 Vector Stream
    `<< /Length ${p1Len} >>\nstream\n${page1Stream}\nendstream`,
    // 8: Page 2 Vector Stream
    `<< /Length ${p2Len} >>\nstream\n${page2Stream}\nendstream`,
  ];

  const chunks: Uint8Array[] = [];
  let offset = 0;
  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    offset += bytes.length;
  };

  // PDF 1.4 Header + binary comment line
  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const offsets: number[] = [0]; // Object 0 is always free
  objects.forEach((body, idx) => {
    offsets.push(offset);
    pushStr(`${idx + 1} 0 obj\n${body}\nendobj\n`);
  });

  const xrefOffset = offset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  // Concatenate into single Uint8Array
  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const pdfBytes = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    pdfBytes.set(c, pos);
    pos += c.length;
  }
  return pdfBytes;
}
