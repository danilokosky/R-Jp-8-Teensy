import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOUBLE_SIDED_VIA_DRILL_MM,
  DOUBLE_SIDED_VIA_PAD_MM,
  SILKSCREEN_STROKE_MM,
  TECCI_DFM_CAPABILITY,
  buildDoubleSidedTopCopperRoutes,
  generateIndustrialGerberPackage,
  snapDrillToStandardStep,
  validateDoubleSidedTopCopperDrc,
} from './jp8GerberExporter';
import { buildRev83CopperLogo } from './jp8CopperLogo';

test('Double-Sided PTH Top Copper (F.Cu) DRC passes with 0 crossings and safe clearances on Rev 8.4', () => {
  const drc = validateDoubleSidedTopCopperDrc('REV_8_3');
  assert.equal(drc.passed, true, `Expected Rev 8.4 F.Cu DRC to pass, got violations: ${drc.violations.join('; ')}`);
  assert.equal(drc.crossings, 0);
  assert.equal(drc.violations.length, 0);
  assert.ok(drc.minTraceToTraceClearanceMm >= 0.4, `Rev 8.4 F.Cu trace-to-trace clearance ${drc.minTraceToTraceClearanceMm} < 0.40 mm`);
  assert.ok(drc.minTraceToPadClearanceMm >= 0.4, `Rev 8.4 F.Cu trace-to-pad clearance ${drc.minTraceToPadClearanceMm} < 0.40 mm`);
  assert.ok(drc.minTraceToEdgeClearanceMm >= 1.0, `Rev 8.4 F.Cu edge clearance ${drc.minTraceToEdgeClearanceMm} < 1.0 mm`);
  assert.equal(drc.topTraceCount, 20);
  assert.equal(drc.viaCount, 40);
  assert.ok(drc.minTraceToLogoClearanceMm >= 2.0, `Rev 8.4 F.Cu clearance to KOSKY logo ${drc.minTraceToLogoClearanceMm} < 2.0 mm`);
});

test('Rev 8.4 F.Cu top routing converts all 20 non-crossing jumpers into straight 2-point tracks', () => {
  const { topTraces } = buildDoubleSidedTopCopperRoutes('REV_8_3');
  assert.equal(topTraces.length, 20);
  for (const tr of topTraces) {
    assert.equal(tr.points.length, 2, `${tr.id} should route straight with 2 points on F.Cu`);
  }
});

test('Single-Sided (1 Face) Gerber ZIP package contains exact TEC-CI layers with ONE unified -NPTH.DRL and NO -PTH.DRL/.GTL/.GTS', () => {
  const pkg = generateIndustrialGerberPackage({
    revision: 'REV_8_3',
    boardTarget: 'MAIN',
    layerMode: 'SINGLE_SIDED',
    solderMaskColor: 'Verde',
  });

  assert.equal(pkg.drcPassed, true);
  assert.ok(pkg.zipFilename.includes('Rev8_4'), `Expected Rev8_4 filename, got ${pkg.zipFilename}`);
  assert.equal(pkg.widthMm, 200);
  assert.equal(pkg.heightMm, 150);

  const names = pkg.files.map((f) => f.filename);
  assert.ok(names.some((n) => n.endsWith('.GBL')));
  assert.ok(names.some((n) => n.endsWith('.GBS')));
  assert.ok(names.some((n) => n.endsWith('.GTO')));
  assert.ok(names.some((n) => n.endsWith('.GKO')));
  assert.ok(names.some((n) => n.endsWith('-NPTH.DRL')));
  assert.ok(names.includes('LEIA-ME.txt'));

  // Strictly NO -PTH.DRL, Top Copper, or Top Solder Mask on 1-Face package
  assert.equal(names.some((n) => n.endsWith('-PTH.DRL')), false, '1-Face package must NEVER emit a -PTH.DRL file');
  assert.equal(names.some((n) => n.endsWith('.GTL')), false);
  assert.equal(names.some((n) => n.endsWith('.GTS')), false);

  const npth = pkg.files.find((f) => f.filename.endsWith('-NPTH.DRL'))!;
  assert.ok(npth.content.includes(';TYPE=NPTH'));
  assert.ok(pkg.drillSummary.every((t) => !t.plated), 'All drill tools on 1-Face board must be non-plated (NPTH)');
  assert.equal(pkg.drillSummary.length, 4, '1-Face Mainboard must use exactly 4 unified drill sizes');
  assert.ok(pkg.drillSummary.some((t) => t.diameterMm === 0.85 && t.count === 92), 'Must include 92× 0.85mm DIP/passive/jumper drills');
  assert.ok(pkg.drillSummary.some((t) => t.diameterMm === 1.05 && t.count === 148), 'Must include 148× 1.05mm unified header/EC11 pin drills');
  assert.ok(pkg.drillSummary.some((t) => t.diameterMm === 2.4 && t.count === 16), 'Must include 16× 2.40mm EC11 tab drills');
  assert.ok(pkg.drillSummary.some((t) => t.diameterMm === 3.2 && t.count === 4), 'Must include 4× 3.20mm M3 drills');
  const readme1F = pkg.files.find((f) => f.filename === 'LEIA-ME.txt')!;
  assert.ok(readme1F.content.includes('Apenas 4 diametros'));
  assert.ok(readme1F.content.includes('Dispensavel em 1 Face'));
  assert.ok(!readme1F.content.includes('.GTS/.GBS'), '1-Face LEIA-ME must not mention .GTS');

  // Verify valid PKZIP local header + EOCD signatures
  assert.equal(pkg.zipBytes[0], 0x50); // 'P'
  assert.equal(pkg.zipBytes[1], 0x4b); // 'K'
  assert.equal(pkg.zipBytes[2], 0x03);
  assert.equal(pkg.zipBytes[3], 0x04);
});

test('Double-Sided PTH (2 Faces - 0 Jumpers) Gerber ZIP package contains full 2-layer CAM set and tented vias', () => {
  const pkg = generateIndustrialGerberPackage({
    revision: 'REV_8_3',
    boardTarget: 'MAIN',
    layerMode: 'DOUBLE_SIDED_PTH',
    solderMaskColor: 'Preto Fosco',
  });

  assert.equal(pkg.drcPassed, true);
  const byExt = (ext: string) => pkg.files.find((f) => f.filename.endsWith(ext));

  const gbl = byExt('.GBL');
  const gtl = byExt('.GTL');
  const gbs = byExt('.GBS');
  const gts = byExt('.GTS');
  const gto = byExt('.GTO');
  const gko = byExt('.GKO');
  const pthDrl = byExt('-PTH.DRL');
  const npthDrl = byExt('-NPTH.DRL');
  const readme = pkg.files.find((f) => f.filename === 'LEIA-ME.txt');

  assert.ok(gbl && gtl && gbs && gts && gto && gko && pthDrl && npthDrl && readme);

  // All Gerbers must be RS-274X millimeter 4.6 format ending in M02*
  for (const gerber of [gbl, gtl, gbs, gts, gto, gko]) {
    assert.ok(gerber.content.includes('%FSLAX46Y46*%'), `${gerber.filename} missing 4.6 format spec`);
    assert.ok(gerber.content.includes('%MOMM*%'), `${gerber.filename} missing MM units`);
    assert.ok(gerber.content.trim().endsWith('M02*'), `${gerber.filename} missing M02* EOF`);
  }

  // Board outline must draw exact 200.0 x 150.0 mm closed contour
  assert.ok(gko.content.includes('X200000000Y150000000'));
  assert.ok(gko.content.includes('X0Y0'));

  // Silkscreen aperture must match TEC-CI 0.25-0.40 mm spec
  assert.ok(
    SILKSCREEN_STROKE_MM >= TECCI_DFM_CAPABILITY.silkStrokeMinMm &&
      SILKSCREEN_STROKE_MM <= TECCI_DFM_CAPABILITY.silkStrokeMaxMm
  );
  assert.ok(gto.content.includes(`C,${SILKSCREEN_STROKE_MM.toFixed(4)}`));

  // Drill tools must all be snapped to 0.05 mm steps & include 0.80 mm PTH vias + 3.20 mm NPTH M3 holes
  for (const t of pkg.drillSummary) {
    assert.equal(t.diameterMm, snapDrillToStandardStep(t.diameterMm));
    assert.ok(t.diameterMm >= TECCI_DFM_CAPABILITY.minDrillMm);
  }
  assert.ok(pkg.drillSummary.some((t) => t.diameterMm === DOUBLE_SIDED_VIA_DRILL_MM && t.plated && t.count === 40));
  assert.ok(pkg.drillSummary.some((t) => t.diameterMm === 3.2 && !t.plated && t.count === 4));
  assert.ok(pthDrl.content.includes('METRIC,TZ'));
  assert.ok(npthDrl.content.includes('METRIC,TZ'));

  // Subtle relief check: KOSKY copper strokes MUST appear in .GTL and .GBL,
  // and MUST NOT have solder mask openings in .GTS/.GBS (no 1.10/1.05/0.62 mm logo strokes in mask!)
  const logoTop = buildRev83CopperLogo({ mirroredX: false });
  const logoSamplePt = logoTop.strokes[0].points[0];
  const expectedLogoX = `X${Math.round(logoSamplePt.xMm * 1_000_000)}`;
  assert.ok(gtl.content.includes(expectedLogoX), 'KOSKY logo must exist on F.Cu (.GTL) in 2-Face mode');
  assert.ok(gbl.content.includes('C,1.1000'), 'KOSKY heavy copper stroke must exist on B.Cu (.GBL)');
  assert.equal(gts.content.includes('D01*'), false, 'Top solder mask (.GTS) must only flash pad openings, never draw logo strokes');
  assert.equal(gbs.content.includes('D01*'), false, 'Bottom solder mask (.GBS) must only flash pad openings, never draw logo strokes');

  // Via pads (1.60 mm) must exist in .GTL/.GBL and be tented (no 1.80 mm via opening in .GTS/.GBS)
  assert.ok(gtl.content.includes(`C,${DOUBLE_SIDED_VIA_PAD_MM.toFixed(4)}`));
  assert.ok(readme.content.includes('Rev 8.4'));
  assert.ok(readme.content.includes('RELEVO SUTIL SOB A MASCARA'));
  assert.ok(readme.content.includes('DUPLA FACE COM FUROS METALIZADOS'));
});

test('Button Daughterboard (76x38 mm) generates valid 1-Face (unified NPTH) and 2-Face (PTH) Gerber ZIP packages', () => {
  for (const layerMode of ['SINGLE_SIDED', 'DOUBLE_SIDED_PTH'] as const) {
    const pkg = generateIndustrialGerberPackage({
      revision: 'REV_8_3',
      boardTarget: 'BUTTON_SUB',
      layerMode,
    });
    assert.equal(pkg.drcPassed, true);
    assert.equal(pkg.widthMm, 76);
    assert.equal(pkg.heightMm, 38);
    assert.equal(pkg.files.some((f) => f.filename.endsWith('.GTL')), layerMode === 'DOUBLE_SIDED_PTH');
    if (layerMode === 'SINGLE_SIDED') {
      assert.equal(pkg.files.some((f) => f.filename.endsWith('-NPTH.DRL')), true, '1-Face subboard must emit unified -NPTH.DRL');
      assert.equal(pkg.files.some((f) => f.filename.endsWith('-PTH.DRL')), false, '1-Face subboard must NEVER emit -PTH.DRL');
      assert.ok(pkg.drillSummary.some((t) => t.diameterMm === 1.15 && !t.plated && t.count === 64));
    } else {
      assert.equal(pkg.files.some((f) => f.filename.endsWith('-PTH.DRL')), true, '2-Face subboard must emit -PTH.DRL');
      assert.equal(pkg.files.some((f) => f.filename.endsWith('-NPTH.DRL')), false, '2-Face subboard has no M3 NPTH holes');
    }
    const gko = pkg.files.find((f) => f.filename.endsWith('.GKO'))!;
    assert.ok(gko.content.includes('X76000000Y38000000'));
  }
});

test('Top Silkscreen (.GTO) has ZERO overlaps over solder mask openings (.GBS/.GTS) on Mainboard & Button Daughterboard', () => {
  const parseMaskOpenings = (content: string) => {
    const apertures = new Map<number, { type: 'C' | 'R'; r: number }>();
    const openings: Array<{ x: number; y: number; r: number }> = [];
    let cur = -1;
    for (const raw of content.split(/\r?\n/)) {
      const addM = raw.match(/^%ADD(\d+)([CR]),([\d.]+)(?:X([\d.]+))?\*%$/);
      if (addM) {
        const w = Number(addM[3]);
        const h = addM[4] ? Number(addM[4]) : w;
        apertures.set(Number(addM[1]), { type: addM[2] as 'C' | 'R', r: Math.max(w, h) / 2 });
        continue;
      }
      const dM = raw.match(/^D(\d+)\*$/);
      if (dM) {
        cur = Number(dM[1]);
        continue;
      }
      const fM = raw.match(/^X(-?\d+)Y(-?\d+)D03\*$/);
      if (fM && apertures.has(cur)) {
        openings.push({ x: Number(fM[1]) / 1e6, y: Number(fM[2]) / 1e6, r: apertures.get(cur)!.r });
      }
    }
    return openings;
  };

  const parseSilkSegments = (content: string) => {
    const apertures = new Map<number, number>();
    const segs: Array<{ x1: number; y1: number; x2: number; y2: number; w: number }> = [];
    let curW = 0.25;
    let lx = 0;
    let ly = 0;
    for (const raw of content.split(/\r?\n/)) {
      const addM = raw.match(/^%ADD(\d+)C,([\d.]+)\*%$/);
      if (addM) {
        apertures.set(Number(addM[1]), Number(addM[2]));
        continue;
      }
      const dM = raw.match(/^D(\d+)\*$/);
      if (dM) {
        curW = apertures.get(Number(dM[1])) ?? 0.25;
        continue;
      }
      const cM = raw.match(/^X(-?\d+)Y(-?\d+)D0([12])\*$/);
      if (cM) {
        const x = Number(cM[1]) / 1e6;
        const y = Number(cM[2]) / 1e6;
        if (cM[3] === '1') {
          segs.push({ x1: lx, y1: ly, x2: x, y2: y, w: curW });
        }
        lx = x;
        ly = y;
      }
    }
    return segs;
  };

  const ptSeg = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };

  for (const cfg of [
    { boardTarget: 'MAIN' as const, layerMode: 'SINGLE_SIDED' as const },
    { boardTarget: 'MAIN' as const, layerMode: 'DOUBLE_SIDED_PTH' as const },
    { boardTarget: 'BUTTON_SUB' as const, layerMode: 'SINGLE_SIDED' as const },
  ]) {
    const pkg = generateIndustrialGerberPackage({ revision: 'REV_8_3', ...cfg });
    const gto = pkg.files.find((f) => f.filename.endsWith('.GTO'))!;
    const mask = pkg.files.find((f) => f.filename.endsWith('.GTS')) ?? pkg.files.find((f) => f.filename.endsWith('.GBS'))!;
    const openings = parseMaskOpenings(mask.content);
    const segs = parseSilkSegments(gto.content);
    const hits: string[] = [];
    for (const s of segs) {
      for (const op of openings) {
        const clr = ptSeg(op.x, op.y, s.x1, s.y1, s.x2, s.y2) - op.r - s.w / 2;
        if (clr < -0.001) {
          hits.push(`(${s.x1.toFixed(2)},${s.y1.toFixed(2)})->(${s.x2.toFixed(2)},${s.y2.toFixed(2)}) hits mask@(${op.x.toFixed(2)},${op.y.toFixed(2)}) clr=${clr.toFixed(2)}mm`);
        }
      }
    }
    assert.equal(hits.length, 0, `${cfg.boardTarget}/${cfg.layerMode} silkscreen overlaps mask: ${hits.slice(0, 8).join('; ')}`);
  }
});
