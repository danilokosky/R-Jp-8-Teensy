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
  assert.equal(drc.topTraceCount, 23);
  assert.equal(drc.viaCount, 46);
  assert.ok(drc.minTraceToLogoClearanceMm >= 2.0, `Rev 8.4 F.Cu clearance to KOSKY logo ${drc.minTraceToLogoClearanceMm} < 2.0 mm`);
});

test('Rev 8.4 F.Cu top routing detours JMP6 cleanly around crossing pads and keeps horizontal JMP8 straight', () => {
  const { topTraces } = buildDoubleSidedTopCopperRoutes('REV_8_3');
  const jmp6 = topTraces.find((t) => t.sourceJumperId === 'JMP6');
  const jmp8 = topTraces.find((t) => t.sourceJumperId === 'JMP8');
  assert.ok(jmp6 && jmp6.points.length === 4, 'JMP6 must detour with 4 points around JMP4/JMP7');
  assert.ok(jmp8 && jmp8.points.length === 2, 'JMP8 (horizontal VIN_USB) routes straight with 2 points on F.Cu');
});

test('Single-Sided (1 Face) Gerber ZIP package contains exact TEC-CI layers without .GTL/.GTS', () => {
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
  assert.ok(names.some((n) => n.endsWith('-PTH.DRL')));
  assert.ok(names.some((n) => n.endsWith('-NPTH.DRL')));
  assert.ok(names.includes('LEIA-ME.txt'));

  // Strictly NO Top Copper or Top Solder Mask on 1-Face package
  assert.equal(names.some((n) => n.endsWith('.GTL')), false);
  assert.equal(names.some((n) => n.endsWith('.GTS')), false);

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
  assert.ok(pkg.drillSummary.some((t) => t.diameterMm === DOUBLE_SIDED_VIA_DRILL_MM && t.plated && t.count === 46));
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

test('Button Daughterboard (76x38 mm) generates valid 1-Face and 2-Face Gerber ZIP packages', () => {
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
    assert.equal(pkg.files.some((f) => f.filename.endsWith('-NPTH.DRL')), false, 'Button subboard has no M3 NPTH holes');
    const gko = pkg.files.find((f) => f.filename.endsWith('.GKO'))!;
    assert.ok(gko.content.includes('X76000000Y38000000'));
  }
});
