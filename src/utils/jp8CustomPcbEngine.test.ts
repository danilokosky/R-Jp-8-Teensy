import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUTTON_SUBBOARD_SPEC,
  BUTTON_SUBBOARD_TRACES,
  TACTILE_BUTTON_SPECS,
  buildButtonSubboardPads,
  generateButtonSubboardKicadPcbFile,
  generateButtonSubboardTonerSvg1to1,
  validateButtonSubboardDrc,
} from './jp8CustomPcbEngine.ts';

describe('JP-8 Raised 8-Button Daughterboard PCB Engine (76x38 mm · 0 Jumpers)', () => {
  it('passes strict single-sided DRC on the 76x38mm Raised Button Daughterboard with ZERO jumpers, ZERO vias, and ZERO crossings', () => {
    const subDrc = validateButtonSubboardDrc();
    const subPads = buildButtonSubboardPads();

    assert.equal(
      subDrc.sameLayerCrossings.length,
      0,
      `Found Button Daughterboard B.Cu crossings: ${JSON.stringify(subDrc.sameLayerCrossings)}`
    );
    assert.equal(
      subDrc.foreignPadCollisions.length,
      0,
      `Found Button Daughterboard foreign-pad collisions: ${JSON.stringify(subDrc.foreignPadCollisions)}`
    );
    assert.equal(
      subDrc.outOfBoundsItems.length,
      0,
      `Found Button Daughterboard out-of-bounds items: ${JSON.stringify(subDrc.outOfBoundsItems)}`
    );
    assert.equal(
      subDrc.duplicatePadCoords.length,
      0,
      `Found Button Daughterboard duplicate pad coords: ${JSON.stringify(subDrc.duplicatePadCoords)}`
    );
    assert.equal(subDrc.topTracesCount, 0);
    assert.equal(subDrc.totalVias, 0);
    assert.equal(subDrc.totalJumpers, 0, 'Button Daughterboard must require 0 wire jumpers');
    assert.equal(subDrc.passed, true);

    assert.equal(BUTTON_SUBBOARD_SPEC.widthMm, 76.0);
    assert.equal(BUTTON_SUBBOARD_SPEC.heightMm, 38.0);
    assert.equal(BUTTON_SUBBOARD_SPEC.layers, 1);

    for (const tr of BUTTON_SUBBOARD_TRACES) {
      assert.equal(tr.layer, 'B.Cu', `Subboard trace ${tr.id} must be B.Cu only`);
      assert.ok(tr.widthMm >= 0.6, `Subboard trace ${tr.id} width ${tr.widthMm}mm is too thin`);
    }
    for (const p of subPads) {
      assert.ok(p.padDiameterMm >= 1.9, `Subboard pad ${p.id} diameter ${p.padDiameterMm}mm is too small`);
    }
    assert.equal(subPads.filter((p) => p.refDes.startsWith('SW')).length, 32);
    assert.equal(subPads.length, 42);
  });

  it('generates print-ready 1:1 B&W photolith and KiCad file for the 76x38mm Button Daughterboard', () => {
    const subTonerSvg = generateButtonSubboardTonerSvg1to1();
    assert.ok(subTonerSvg.includes('PLACA FILHA BOTÕES (76×38mm'));
    assert.ok(subTonerSvg.includes('50.0 mm (RÉGUA)'));
    assert.ok(subTonerSvg.includes('stroke="#000000"'));

    const kicadSub = generateButtonSubboardKicadPcbFile();
    assert.ok(kicadSub.startsWith('(kicad_pcb (version 20221018)'));
    assert.ok(kicadSub.includes('(gr_rect (start 0 0) (end 76 38)'));
    assert.ok(kicadSub.includes('(layer "B.Cu")'));
    assert.ok(!kicadSub.includes('(layer "F.Cu")'));
  });

  it('maintains 100% 8-button GPB0..GPB7 parity with Teensy 4.1 C++ firmware enum PanelButton', () => {
    assert.equal(TACTILE_BUTTON_SPECS.length, 8);
    assert.deepEqual(
      TACTILE_BUTTON_SPECS.slice(0, 4).map((b) => b.capColor),
      ['BLUE', 'GREEN', 'RED', 'YELLOW']
    );

    const expectedButtons: Record<string, { label: string; netId: string }> = {
      SW1: { label: 'PÁG-', netId: 'BTN_GPB0' },
      SW5: { label: 'R1', netId: 'BTN_GPB1' },
      SW2: { label: 'R2', netId: 'BTN_GPB2' },
      SW6: { label: 'PÁG+', netId: 'BTN_GPB3' },
      SW3: { label: 'R3', netId: 'BTN_GPB4' },
      SW7: { label: 'R4', netId: 'BTN_GPB5' },
      SW4: { label: 'R5', netId: 'BTN_GPB6' },
      SW8: { label: 'R6', netId: 'BTN_GPB7' },
    };
    for (const [refDes, exp] of Object.entries(expectedButtons)) {
      const sw = TACTILE_BUTTON_SPECS.find((b) => b.refDes === refDes);
      assert.ok(sw, `Missing button ${refDes}`);
      assert.equal(sw.labelPt, exp.label, `${refDes} label mismatch`);
      assert.equal(sw.netId, exp.netId, `${refDes} (${sw.labelPt}) must wire to ${exp.netId}`);
    }
  });
});
