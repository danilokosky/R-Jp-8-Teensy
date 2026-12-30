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
      const expectedW = tr.netId === 'GND' ? 1.3 : 0.9;
      assert.equal(
        tr.widthMm,
        expectedW,
        `Subboard trace ${tr.id} width ${tr.widthMm}mm must match architectural class (${expectedW}mm)`
      );
    }
    for (const p of subPads) {
      assert.ok(p.padDiameterMm >= 2.0, `Subboard pad ${p.id} diameter ${p.padDiameterMm}mm is too small`);
    }
    // 8 switches × 8 pads (coaxial 12×12mm @ 5.0×12.5mm + 6×6mm @ 5.0×6.5mm) + 10 header pads = 74 pads
    assert.equal(subPads.filter((p) => p.refDes.startsWith('SW')).length, 64);
    assert.equal(subPads.length, 74);

    // Verify zero dead-shorts: across every switch, 5.00mm X-axis separates SIG from GND (mirrored on right columns
    // via sigOnRight so GND faces the center bus), while 12.50mm (12×12) & 6.50mm (6×6) Y-axes pair same-net pins!
    for (const sw of TACTILE_BUTTON_SPECS) {
      const swPads = subPads.filter((p) => p.refDes === sw.refDes);
      assert.equal(swPads.length, 8, `${sw.refDes} must expose 8 dual-footprint pads`);
      const sigX = sw.sigOnRight ? sw.subCx + 2.5 : sw.subCx - 2.5;
      const gndX = sw.sigOnRight ? sw.subCx - 2.5 : sw.subCx + 2.5;
      const sigPads = swPads.filter((p) => Math.abs(p.xMm - sigX) < 0.05);
      const gndPads = swPads.filter((p) => Math.abs(p.xMm - gndX) < 0.05);
      assert.equal(sigPads.length, 4, `${sw.refDes} must have 4 SIG pads (2× 12x12 + 2× 6x6)`);
      assert.equal(gndPads.length, 4, `${sw.refDes} must have 4 GND pads (2× 12x12 + 2× 6x6)`);
      for (const p of sigPads) {
        assert.equal(p.netId, sw.netId, `${p.id} must be ${sw.netId}`);
        assert.equal(p.drillMm, 1.15);
      }
      for (const p of gndPads) {
        assert.equal(p.netId, 'GND', `${p.id} must be GND`);
        assert.equal(p.drillMm, 1.15);
      }
      // Verify 12.50mm outer & 6.50mm inner Y-spans
      const sigYs = sigPads.map((p) => p.yMm).sort((a, b) => a - b);
      assert.equal(Number((sigYs[3] - sigYs[0]).toFixed(2)), 12.5, `${sw.refDes} 12×12 span must be 12.50mm`);
      assert.equal(Number((sigYs[2] - sigYs[1]).toFixed(2)), 6.5, `${sw.refDes} 6×6 span must be 6.50mm`);
    }

    // Verify 100% copper connectivity on all 9 subboard nets (BTN_GPB0..7 + GND)
    const ptSeg = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      if (l2 === 0) return Math.hypot(px - ax, py - ay);
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    };
    const parent = new Map<string, string>();
    const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!));
    const union = (a: string, b: string) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent.set(ra, rb);
    };
    for (const p of subPads) parent.set(p.id, p.id);
    for (const tr of BUTTON_SUBBOARD_TRACES) parent.set(`TR::${tr.id}`, `TR::${tr.id}`);
    for (const p of subPads) {
      for (const tr of BUTTON_SUBBOARD_TRACES) {
        if (tr.netId !== p.netId) continue;
        for (let i = 0; i < tr.points.length - 1; i++) {
          if (ptSeg(p.xMm, p.yMm, tr.points[i].xMm, tr.points[i].yMm, tr.points[i + 1].xMm, tr.points[i + 1].yMm) <= 0.15) {
            union(p.id, `TR::${tr.id}`);
          }
        }
      }
    }
    for (let i = 0; i < BUTTON_SUBBOARD_TRACES.length; i++) {
      for (let j = i + 1; j < BUTTON_SUBBOARD_TRACES.length; j++) {
        const ti = BUTTON_SUBBOARD_TRACES[i];
        const tj = BUTTON_SUBBOARD_TRACES[j];
        if (ti.netId !== tj.netId) continue;
        let touches = false;
        for (const pt of ti.points) {
          for (let k = 0; k < tj.points.length - 1; k++) {
            if (ptSeg(pt.xMm, pt.yMm, tj.points[k].xMm, tj.points[k].yMm, tj.points[k + 1].xMm, tj.points[k + 1].yMm) <= 0.15) {
              touches = true;
            }
          }
        }
        for (const pt of tj.points) {
          for (let k = 0; k < ti.points.length - 1; k++) {
            if (ptSeg(pt.xMm, pt.yMm, ti.points[k].xMm, ti.points[k].yMm, ti.points[k + 1].xMm, ti.points[k + 1].yMm) <= 0.15) {
              touches = true;
            }
          }
        }
        if (touches) union(`TR::${ti.id}`, `TR::${tj.id}`);
      }
    }
    const nets = new Set(subPads.map((p) => p.netId));
    assert.equal(nets.size, 9);
    for (const netId of nets) {
      const roots = new Set(subPads.filter((p) => p.netId === netId).map((p) => find(p.id)));
      assert.equal(roots.size, 1, `Button Daughterboard net ${netId} has ${roots.size} disconnected islands`);
    }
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
