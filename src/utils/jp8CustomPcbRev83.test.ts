import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  REV83_BUTTON_SUBBOARD_ORIGIN_ON_MAIN,
  REV83_ENCODER_SPECS,
  REV83_JUMPERS,
  REV83_PCB_BOM,
  REV83_PCB_COMPONENTS,
  REV83_PCB_SPEC,
  REV83_PCB_TRACES,
  REV83_PCB_VIAS,
  buildRev83CopperLogo,
  buildRev83PcbPads,
  generateRev83CombinedA4TonerSvg1to1,
  generateRev83KicadPcbFile,
  generateRev83PcbSvg1to1,
  generateRev83TonerTransferSvg1to1,
  validateRev83PcbDrc,
} from './jp8CustomPcbRev83.ts';
import {
  BUTTON_SUBBOARD_TRACES,
  buildButtonSubboardPads,
} from './jp8CustomPcbEngine.ts';

function pointToSegDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

describe('JP-8 Single-Sided Toner-Transfer PCB Engine (Rev 8.4 — 8x EC11 + 6P BOB-15100 USB-C + Real 32x17mm DAC)', () => {
  it('passes strict single-sided DRC with zero crossings, zero collisions, zero F.Cu, and zero vias', () => {
    const drc = validateRev83PcbDrc();

    assert.equal(
      drc.sameLayerCrossings.length,
      0,
      `Found Rev 8.4 B.Cu trace crossings: ${JSON.stringify(drc.sameLayerCrossings)}`
    );
    assert.equal(
      drc.foreignPadCollisions.length,
      0,
      `Found Rev 8.4 foreign-pad clearance collisions: ${JSON.stringify(drc.foreignPadCollisions)}`
    );
    assert.equal(
      drc.outOfBoundsItems.length,
      0,
      `Found Rev 8.4 out-of-bounds items: ${JSON.stringify(drc.outOfBoundsItems)}`
    );
    assert.equal(
      drc.duplicatePadCoords.length,
      0,
      `Found Rev 8.4 duplicate pad coordinates: ${JSON.stringify(drc.duplicatePadCoords)}`
    );
    assert.equal(drc.topTracesCount, 0, 'Rev 8.4 Mainboard must have 0 F.Cu copper traces');
    assert.equal(drc.totalVias, 0, 'Rev 8.4 DIY PCB must have 0 plated vias');
    assert.equal(REV83_PCB_SPEC.layers, 1);
    assert.equal(REV83_PCB_SPEC.widthMm, 200.0);
    assert.equal(REV83_PCB_SPEC.heightMm, 150.0);
    assert.equal(REV83_PCB_VIAS.length, 0);
    assert.equal(drc.totalJumpers, REV83_JUMPERS.length);
    assert.equal(drc.totalJumpers, 20);
    assert.equal(drc.passed, true);

    // Verify ZERO wire-over-wire jumper crossings & ZERO jumpers crushed under Teensy headers or J_EXP/J_SUS wafers!
    const ccw = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
      (cy - ay) * (bx - ax) - (by - ay) * (cx - ax);
    for (let i = 0; i < REV83_JUMPERS.length; i++) {
      const a = REV83_JUMPERS[i];
      for (let j = i + 1; j < REV83_JUMPERS.length; j++) {
        const b = REV83_JUMPERS[j];
        const d1 = ccw(a.x1Mm, a.y1Mm, a.x2Mm, a.y2Mm, b.x1Mm, b.y1Mm);
        const d2 = ccw(a.x1Mm, a.y1Mm, a.x2Mm, a.y2Mm, b.x2Mm, b.y2Mm);
        const d3 = ccw(b.x1Mm, b.y1Mm, b.x2Mm, b.y2Mm, a.x1Mm, a.y1Mm);
        const d4 = ccw(b.x1Mm, b.y1Mm, b.x2Mm, b.y2Mm, a.x2Mm, a.y2Mm);
        const crosses =
          ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
        assert.equal(crosses, false, `Jumper ${a.id} crosses ${b.id} on top side`);
      }
      // Verify no jumper pad falls inside Teensy 4.1 footprint (69.2..130.7, y=29.76..48.0)
      for (const [x, y] of [
        [a.x1Mm, a.y1Mm],
        [a.x2Mm, a.y2Mm],
      ]) {
        const underTeensy = x >= 69.2 && x <= 130.7 && y >= 29.76 && y <= 48.0;
        assert.equal(underTeensy, false, `Jumper ${a.id} pad (${x}, ${y}) is crushed under Teensy 4.1 header!`);
      }
    }

    for (const tr of REV83_PCB_TRACES) {
      assert.equal(tr.layer, 'B.Cu', `Rev 8.4 trace ${tr.id} must be on B.Cu only`);
      assert.ok(tr.widthMm >= 0.75, `Rev 8.4 trace ${tr.id} width ${tr.widthMm}mm is below 0.75mm architectural minimum`);
    }

    const pads = buildRev83PcbPads();
    for (const p of pads) {
      assert.ok(p.padDiameterMm >= 1.95, `Rev 8.3 pad ${p.id} diameter ${p.padDiameterMm}mm is below 1.95mm phenolic drilling minimum`);
    }
  });

  it('enforces bold coherent widths (0.90/0.75/1.20/1.30mm main, 0.90/1.30mm subboard), zero truncated stutters, clean pad exits, and concentric 45° miters', () => {
    const segSegDist = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      x3: number,
      y3: number,
      x4: number,
      y4: number
    ): number => {
      const ccw = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
        (cy - ay) * (bx - ax) - (by - ay) * (cx - ax);
      const d1 = ccw(x1, y1, x2, y2, x3, y3);
      const d2 = ccw(x1, y1, x2, y2, x4, y4);
      const d3 = ccw(x3, y3, x4, y4, x1, y1);
      const d4 = ccw(x3, y3, x4, y4, x2, y2);
      if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
        return 0;
      }
      return Math.min(
        pointToSegDist(x1, y1, x3, y3, x4, y4),
        pointToSegDist(x2, y2, x3, y3, x4, y4),
        pointToSegDist(x3, y3, x1, y1, x2, y2),
        pointToSegDist(x4, y4, x1, y1, x2, y2)
      );
    };

    const verifyBoardClearance = (
      boardName: string,
      pads: ReturnType<typeof buildRev83PcbPads>,
      traces: typeof REV83_PCB_TRACES,
      minTraceMm: number,
      minPowerMm: number,
      minPadMm: number,
      minTraceToTraceMm: number,
      minTraceToPadMm: number,
      minPadToPadMm: number
    ) => {
      for (const tr of traces) {
        assert.ok(tr.widthMm >= minTraceMm, `${boardName} trace ${tr.id} (${tr.widthMm}mm) < ${minTraceMm}mm`);
        if (tr.netId === 'GND' || tr.netId === 'VCC_3V3' || tr.netId === 'VIN_USB') {
          assert.ok(tr.widthMm >= minPowerMm, `${boardName} power/GND trace ${tr.id} (${tr.widthMm}mm) < ${minPowerMm}mm`);
        }
      }
      for (const p of pads) {
        assert.ok(p.padDiameterMm >= minPadMm, `${boardName} pad ${p.id} (${p.padDiameterMm}mm) < ${minPadMm}mm`);
      }

      let worstTT = Infinity;
      let worstTP = Infinity;
      let worstPP = Infinity;

      for (let i = 0; i < traces.length; i++) {
        const a = traces[i];
        for (let j = i + 1; j < traces.length; j++) {
          const b = traces[j];
          if (a.netId === b.netId) continue;
          for (let si = 0; si < a.points.length - 1; si++) {
            const p1 = a.points[si];
            const p2 = a.points[si + 1];
            for (let sj = 0; sj < b.points.length - 1; sj++) {
              const p3 = b.points[sj];
              const p4 = b.points[sj + 1];
              const gap =
                segSegDist(p1.xMm, p1.yMm, p2.xMm, p2.yMm, p3.xMm, p3.yMm, p4.xMm, p4.yMm) -
                a.widthMm / 2 -
                b.widthMm / 2;
              if (gap < worstTT) worstTT = gap;
              assert.ok(
                gap >= minTraceToTraceMm - 1e-6,
                `${boardName} trace-to-trace clearance ${a.id} <-> ${b.id} is ${gap.toFixed(3)}mm (< ${minTraceToTraceMm}mm)`
              );
            }
          }
        }
        for (const p of pads) {
          if (p.netId === a.netId) continue;
          for (let si = 0; si < a.points.length - 1; si++) {
            const p1 = a.points[si];
            const p2 = a.points[si + 1];
            const gap =
              pointToSegDist(p.xMm, p.yMm, p1.xMm, p1.yMm, p2.xMm, p2.yMm) -
              a.widthMm / 2 -
              p.padDiameterMm / 2;
            if (gap < worstTP) worstTP = gap;
            assert.ok(
              gap >= minTraceToPadMm - 1e-6,
              `${boardName} trace-to-pad clearance ${a.id} <-> ${p.id} is ${gap.toFixed(3)}mm (< ${minTraceToPadMm}mm)`
            );
          }
        }
      }

      for (let i = 0; i < pads.length; i++) {
        for (let j = i + 1; j < pads.length; j++) {
          const a = pads[i];
          const b = pads[j];
          if (a.netId === b.netId) continue;
          const gap = Math.hypot(a.xMm - b.xMm, a.yMm - b.yMm) - a.padDiameterMm / 2 - b.padDiameterMm / 2;
          if (gap < worstPP) worstPP = gap;
          assert.ok(
            gap >= minPadToPadMm - 1e-6,
            `${boardName} pad-to-pad clearance ${a.id} <-> ${b.id} is ${gap.toFixed(3)}mm (< ${minPadToPadMm}mm)`
          );
        }
      }

      assert.ok(worstTT >= minTraceToTraceMm - 1e-6);
      assert.ok(worstTP >= minTraceToPadMm - 1e-6);
      assert.ok(worstPP >= minPadToPadMm - 1e-6);
    };

    verifyBoardClearance('Rev 8.4 Mainboard', buildRev83PcbPads(), REV83_PCB_TRACES, 0.75, 1.2, 1.95, 0.5, 0.45, 0.44);
    verifyBoardClearance('Button Daughterboard', buildButtonSubboardPads(), BUTTON_SUBBOARD_TRACES, 0.9, 1.3, 2.0, 0.6, 0.49, 0.5);

    // Verify clean architectural width classes (dense corridor 0.75, standard signal 0.90, power 1.20, GND 1.30)
    const mainWidths = [...new Set(REV83_PCB_TRACES.map((t) => t.widthMm))].sort((a, b) => a - b);
    assert.deepEqual(mainWidths, [0.75, 0.9, 1.2, 1.3], `Mainboard must use coherent classes [0.75, 0.9, 1.2, 1.3], got ${mainWidths}`);
    const subWidths = [...new Set(BUTTON_SUBBOARD_TRACES.map((t) => t.widthMm))].sort((a, b) => a - b);
    assert.deepEqual(subWidths, [0.9, 1.3], `Daughterboard must use ONLY 2 bold classes [0.9, 1.3], got ${subWidths}`);

    // Verify ZERO truncated jog stutters (< 1.80mm orthogonal shelf sandwiched between two 45° diagonals)
    // and ZERO crooked pad exits (orthogonal stem < padRadius + 0.30mm before turning 45°) on BOTH boards!
    const verifyCleanMiters = (
      boardName: string,
      pads: ReturnType<typeof buildRev83PcbPads>,
      traces: typeof REV83_PCB_TRACES,
      directDiagPadExceptions: ReadonlySet<string> = new Set()
    ) => {
      const isOrtho = (dx: number, dy: number) => Math.abs(dx) < 0.02 || Math.abs(dy) < 0.02;
      const isDiag = (dx: number, dy: number) => Math.abs(dx) > 0.05 && Math.abs(dy) > 0.05;
      const stutters: string[] = [];
      const crookedExits: string[] = [];

      for (const tr of traces) {
        const segs = [];
        for (let i = 0; i < tr.points.length - 1; i++) {
          const a = tr.points[i];
          const b = tr.points[i + 1];
          const dx = b.xMm - a.xMm;
          const dy = b.yMm - a.yMm;
          const len = Math.hypot(dx, dy);
          if (len > 1e-4) segs.push({ a, b, dx, dy, len });
        }
        for (let i = 1; i < segs.length - 1; i++) {
          const prev = segs[i - 1];
          const cur = segs[i];
          const next = segs[i + 1];
          if (isDiag(prev.dx, prev.dy) && isOrtho(cur.dx, cur.dy) && isDiag(next.dx, next.dy) && cur.len < 1.8 - 1e-3) {
            stutters.push(`${tr.id} seg#${i} len=${cur.len.toFixed(2)}mm`);
          }
        }
        if (segs.length >= 2 && !directDiagPadExceptions.has(tr.id)) {
          for (const [endSeg, adjSeg, endPt] of [
            [segs[0], segs[1], segs[0].a],
            [segs[segs.length - 1], segs[segs.length - 2], segs[segs.length - 1].b],
          ] as const) {
            if (isOrtho(endSeg.dx, endSeg.dy) && isDiag(adjSeg.dx, adjSeg.dy)) {
              const pad = pads.find((p) => Math.hypot(p.xMm - endPt.xMm, p.yMm - endPt.yMm) < 0.15);
              if (pad && endSeg.len < pad.padDiameterMm / 2 + 0.3 - 1e-3) {
                crookedExits.push(`${tr.id} @ ${pad.id} stem=${endSeg.len.toFixed(2)}mm (< ${(pad.padDiameterMm / 2 + 0.3).toFixed(2)}mm)`);
              }
            }
          }
        }
      }
      assert.equal(stutters.length, 0, `${boardName} has truncated miter stutters: ${stutters.join('; ')}`);
      assert.equal(crookedExits.length, 0, `${boardName} has crooked pad exits: ${crookedExits.join('; ')}`);
    };

    verifyCleanMiters('Rev 8.4 Mainboard', buildRev83PcbPads(), REV83_PCB_TRACES, new Set(['R83_TR_MIDI_TIP']));
    verifyCleanMiters('Button Daughterboard', buildButtonSubboardPads(), BUTTON_SUBBOARD_TRACES);

    // Verify concentric 45° miter progression on nested parallel buses (outer bevel strictly larger than inner bevel!)
    const getDiagLegInRegion = (
      traces: typeof REV83_PCB_TRACES,
      id: string,
      predicate: (x: number, y: number) => boolean
    ) => {
      const tr = traces.find((t) => t.id === id);
      assert.ok(tr, `Missing trace ${id}`);
      let maxLeg = 0;
      for (let i = 0; i < tr.points.length - 1; i++) {
        const a = tr.points[i];
        const b = tr.points[i + 1];
        const dx = Math.abs(b.xMm - a.xMm);
        const dy = Math.abs(b.yMm - a.yMm);
        const mx = (a.xMm + b.xMm) / 2;
        const my = (a.yMm + b.yMm) / 2;
        if (dx > 0.1 && dy > 0.1 && Math.abs(dx - dy) < 0.05 && predicate(mx, my)) {
          if (dx > maxLeg) maxLeg = dx;
        }
      }
      return maxLeg;
    };

    const br = (x: number, y: number) => x > 170 && y > 125;
    assert.ok(
      getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_GND_BOTTOM_PERIMETER', br) >
        getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_ENC5_SW', br) &&
        getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_ENC5_SW', br) >
          getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_ENC6_SW', br) &&
        getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_ENC6_SW', br) >
          getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_ENC7_SW', br) &&
        getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_ENC7_SW', br) >
          getDiagLegInRegion(REV83_PCB_TRACES, 'R83_TR_ENC8_SW', br),
      'Outer GND perimeter rail & ENC5_SW..ENC8_SW bottom-right bus must form one concentric 45° miter family'
    );
    assert.ok(
      getDiagLegInRegion(BUTTON_SUBBOARD_TRACES, 'SUB_TR_SW6_GPB3', () => true) > 2.0 &&
        getDiagLegInRegion(BUTTON_SUBBOARD_TRACES, 'SUB_TR_SW3_GPB4', () => true) > 2.0,
      'Daughterboard outer parallel button turns (SW6 & SW3) must sweep with bold concentric 45° miters (> 2.0 mm)'
    );
  });

  it('achieves 100% copper-touching net connectivity across all active nets (including T-junctions and jumper bridges)', () => {
    const pads = buildRev83PcbPads();
    const activePads = pads.filter((p) => !p.netId.startsWith('NC_'));

    // Union-Find over all active pads
    const parent = new Map<string, string>();
    const find = (x: string): string => {
      let cur = x;
      while (parent.get(cur) !== cur) {
        cur = parent.get(cur)!;
      }
      return cur;
    };
    const union = (a: string, b: string) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent.set(ra, rb);
    };

    for (const p of activePads) {
      parent.set(p.id, p.id);
    }

    // Internal module bridges: Teensy GND pins & 3V3 pins are internally tied on the Teensy 4.1 PCB
    union('U1_GND_T1', 'U1_GND_T2');
    union('U1_GND_T1', 'U1_GND_B');
    union('U1_3V3_T', 'U1_3V3_B');

    // Top-side wire jumper bridges: JMPn_A <-> JMPn_B
    for (const jmp of REV83_JUMPERS) {
      union(`${jmp.id}_A`, `${jmp.id}_B`);
    }

    // Group traces by net
    const tracesByNet = new Map<string, typeof REV83_PCB_TRACES[number][]>();
    for (const tr of REV83_PCB_TRACES) {
      const list = tracesByNet.get(tr.netId) ?? [];
      list.push(tr);
      tracesByNet.set(tr.netId, list);
    }

    // Group active pads by net
    const padsByNet = new Map<string, typeof activePads>();
    for (const p of activePads) {
      const list = padsByNet.get(p.netId) ?? [];
      list.push(p);
      padsByNet.set(p.netId, list);
    }

    // For each net, connect pads that touch any trace segment, and connect traces that share/T-touch copper
    for (const [netId, netPads] of padsByNet.entries()) {
      const netTraces = tracesByNet.get(netId) ?? [];
      const traceNodes = netTraces.map((t) => `TRACE::${t.id}`);
      for (const tn of traceNodes) parent.set(tn, tn);

      // Pad <-> Trace touching (endpoint or interior of any segment within 0.15 mm)
      for (const p of netPads) {
        for (const tr of netTraces) {
          let touches = false;
          for (let i = 0; i < tr.points.length - 1; i++) {
            const a = tr.points[i];
            const b = tr.points[i + 1];
            if (pointToSegDist(p.xMm, p.yMm, a.xMm, a.yMm, b.xMm, b.yMm) <= 0.15) {
              touches = true;
              break;
            }
          }
          if (touches) union(p.id, `TRACE::${tr.id}`);
        }
      }

      // Trace <-> Trace T-junction or shared vertex touching within 0.15 mm
      for (let i = 0; i < netTraces.length; i++) {
        for (let j = i + 1; j < netTraces.length; j++) {
          const ti = netTraces[i];
          const tj = netTraces[j];
          let touches = false;
          for (const pt of ti.points) {
            for (let k = 0; k < tj.points.length - 1; k++) {
              if (pointToSegDist(pt.xMm, pt.yMm, tj.points[k].xMm, tj.points[k].yMm, tj.points[k + 1].xMm, tj.points[k + 1].yMm) <= 0.15) {
                touches = true;
                break;
              }
            }
            if (touches) break;
          }
          if (!touches) {
            for (const pt of tj.points) {
              for (let k = 0; k < ti.points.length - 1; k++) {
                if (pointToSegDist(pt.xMm, pt.yMm, ti.points[k].xMm, ti.points[k].yMm, ti.points[k + 1].xMm, ti.points[k + 1].yMm) <= 0.15) {
                  touches = true;
                  break;
                }
              }
              if (touches) break;
            }
          }
          if (touches) union(`TRACE::${ti.id}`, `TRACE::${tj.id}`);
        }
      }
    }

    // Verify every single active net with >= 2 pads is 100% connected into 1 single electrical component
    const disconnected: string[] = [];
    for (const [netId, netPads] of padsByNet.entries()) {
      if (netPads.length < 2) continue;
      const roots = new Set(netPads.map((p) => find(p.id)));
      if (roots.size > 1) {
        disconnected.push(`${netId} (${roots.size} islands across ${netPads.length} pads)`);
      }
    }

    assert.equal(
      disconnected.length,
      0,
      `Found disconnected nets in Rev 8.3: ${disconnected.join('; ')}`
    );
    assert.ok(padsByNet.size >= 55, `Expected at least 55 active nets, got ${padsByNet.size}`);
  });

  it('places 8x EC11 rotary encoders symmetrically around TFT with hybrid wiring (rotation -> Teensy, push -> MCP23017 GPA0..GPA7) and leaves >= 11 Teensy GPIOs free', () => {
    assert.equal(REV83_ENCODER_SPECS.length, 8);

    const leftEncs = REV83_ENCODER_SPECS.filter((e) => e.side === 'LEFT');
    const rightEncs = REV83_ENCODER_SPECS.filter((e) => e.side === 'RIGHT');
    assert.equal(leftEncs.length, 4);
    assert.equal(rightEncs.length, 4);

    // Exact horizontal & vertical symmetry around 200x150mm board center (100.0, 75.0)
    for (const e of leftEncs) assert.equal(e.cx, 33.5);
    for (const e of rightEncs) assert.equal(e.cx, 166.5);
    assert.equal((33.5 + 166.5) / 2, REV83_PCB_SPEC.widthMm / 2);

    const expectedYs = [39.0, 63.0, 87.0, 111.0];
    assert.deepEqual(leftEncs.map((e) => e.cy), expectedYs);
    assert.deepEqual(rightEncs.map((e) => e.cy), expectedYs);
    const meanY = expectedYs.reduce((s, v) => s + v, 0) / expectedYs.length;
    assert.equal(meanY, REV83_PCB_SPEC.heightMm / 2);

    const pads = buildRev83PcbPads();
    const byId = (id: string) => {
      const p = pads.find((pad) => pad.id === id);
      assert.ok(p, `Missing Rev 8.3 pad ${id}`);
      return p;
    };

    // All 16 rotation A/B nets connect to 16 distinct Teensy 4.1 GPIOs
    const usedTeensyRotPins = new Set<string>();
    const usedMcpPushPins = new Set<string>();

    for (const enc of REV83_ENCODER_SPECS) {
      const padA = byId(`${enc.refDes}_A`);
      const padB = byId(`${enc.refDes}_B`);
      const padC = byId(`${enc.refDes}_C`);
      const padSw1 = byId(`${enc.refDes}_SW1`);
      const padSw2 = byId(`${enc.refDes}_SW2`);
      const padTabT = byId(`${enc.refDes}_TAB_T`);
      const padTabB = byId(`${enc.refDes}_TAB_B`);

      for (const pinPad of [padA, padB, padC, padSw1, padSw2]) {
        assert.equal(pinPad.drillMm, 1.05, `${pinPad.id} must use 1.05mm drill for flat EC11 pins`);
        assert.equal(pinPad.padDiameterMm, 1.95, `${pinPad.id} must use 1.95mm pad`);
      }
      for (const tabPad of [padTabT, padTabB]) {
        assert.equal(tabPad.drillMm, 2.4, `${tabPad.id} must use 2.40mm drill for bent snap-in EC11 tabs`);
        assert.equal(tabPad.padDiameterMm, 3.8, `${tabPad.id} must use 3.80mm pad (0.70mm annular ring)`);
      }

      assert.equal(padC.netId, 'GND');
      assert.equal(padSw1.netId, 'GND');

      const teensyA = byId(`U1_${enc.teensyPinA}`);
      const teensyB = byId(`U1_${enc.teensyPinB}`);
      assert.equal(teensyA.netId, padA.netId, `${enc.refDes} A must wire to Teensy Pin ${enc.teensyPinA}`);
      assert.equal(teensyB.netId, padB.netId, `${enc.refDes} B must wire to Teensy Pin ${enc.teensyPinB}`);
      usedTeensyRotPins.add(enc.teensyPinA);
      usedTeensyRotPins.add(enc.teensyPinB);

      const pinMatch = enc.mcpPinSw.match(/Pin (\d+)/);
      assert.ok(pinMatch, `Expected mcpPinSw to declare Pin number, got ${enc.mcpPinSw}`);
      const mcpPinNum = Number(pinMatch[1]);
      const mcpPush = byId(`U2_${mcpPinNum}`);
      assert.equal(mcpPush.netId, padSw2.netId, `${enc.refDes} SW2 must wire to U2 MCP23017 Pin ${mcpPinNum} (${enc.mcpPinSw})`);
      assert.ok(mcpPinNum >= 21 && mcpPinNum <= 28, `${enc.refDes} push must use free GPA0..GPA7 (pins 21..28)`);
      usedMcpPushPins.add(enc.mcpPinSw);
    }

    assert.equal(usedTeensyRotPins.size, 16, 'Must allocate 16 distinct Teensy GPIOs for encoder rotation');
    assert.equal(usedMcpPushPins.size, 8, 'Must allocate all 8 free MCP23017 GPA0..GPA7 pins for encoder push buttons');

    // Zero wire jumpers should be spent on encoder signals
    const encJumpers = REV83_JUMPERS.filter((j) => j.netId.startsWith('ENC'));
    assert.equal(encJumpers.length, 0, 'Encoder signals should route directly on B.Cu without wire jumpers');

    // At least 11 numeric Teensy GPIOs remain completely free for future expansion
    const freeTeensyGpioPads = pads.filter(
      (p) => p.refDes === 'U1' && /^\d+$/.test(p.pinNumber) && p.netId.startsWith('NC_')
    );
    assert.ok(
      freeTeensyGpioPads.length >= 11,
      `Expected >= 11 free Teensy 4.1 GPIOs remaining, found ${freeTeensyGpioPads.length}`
    );
  });

  it('aligns all 5 rear ports (J_MIDI, 6-pin BOB-15100 J_USBC, real 32x17mm U3 DAC, J_EXP, J_SUS) on the top rear edge and wires USB-C + pedals cleanly', () => {
    const byComp = (ref: string) => {
      const comp = REV83_PCB_COMPONENTS.find((c) => c.refDes === ref);
      assert.ok(comp, `Missing rear component ${ref}`);
      return comp;
    };

    // Protruding rear-edge connectors sit flush near y = 0 mm so barrels/shells clear the enclosure wall
    assert.equal(byComp('J_USBC').yMm, 0.0, 'J_USBC (6P BOB-15100) must sit at yMm === 0.0');
    assert.equal(byComp('U3').yMm, 0.5, 'U3 (32x17mm GY-PCM5102A) must sit at yMm === 0.5 so P2 barrel protrudes ~2.4mm');
    // Internal JST-XH 3-pin cable wafers: J_MIDI @ y=8.2, J_EXP & J_SUS @ y=10.2 (1.40mm air gap below JMP20_B @ y=7.8!)
    assert.equal(byComp('J_MIDI').yMm, 8.2, 'Rear JST-XH J_MIDI must sit at yMm === 8.2');
    assert.equal(byComp('J_MIDI').heightMm, 5.8, 'Rear JST-XH J_MIDI must have real 5.8mm depth');
    for (const ref of ['J_EXP', 'J_SUS'] as const) {
      assert.equal(byComp(ref).yMm, 10.2, `Rear JST-XH header ${ref} must sit at yMm === 10.2 (clear of JMP20_B)`);
      assert.equal(byComp(ref).heightMm, 5.8, `Rear JST-XH header ${ref} must have real 5.8mm depth`);
    }
    const jmp20 = REV83_JUMPERS.find((j) => j.id === 'JMP20');
    assert.ok(jmp20, 'Missing JMP20');
    assert.ok(
      byComp('J_EXP').yMm - (jmp20.y2Mm + 1.0) >= 1.3,
      `J_EXP wafer (${byComp('J_EXP').yMm}mm) must clear JMP20_B pad bottom (${jmp20.y2Mm + 1.0}mm) by >= 1.3mm`
    );

    const pads = buildRev83PcbPads();
    const byId = (id: string) => {
      const p = pads.find((pad) => pad.id === id);
      assert.ok(p, `Missing Rev 8.4 pad ${id}`);
      return p;
    };

    // Real KiCad 32x17mm GY-PCM5102A footprint checks (1x6 vertical right + 1x9 bottom horizontal)
    assert.equal(byId('U3_VIN').yMm, 2.5);
    assert.equal(byId('U3_GND').yMm, 5.04);
    assert.equal(Number((byId('U3_FLT').yMm - byId('U3_SCK').yMm).toFixed(2)), 0.64);
    assert.equal(Number((byId('U3_SCK').xMm - byId('U3_FLT').xMm).toFixed(2)), 6.35);

    // Rear USB-C Red 6-pin SparkFun BOB-15100 (left -> right: CC2, D+, D-, CC1, GND, VBUS @ 2.54mm pitch)
    assert.equal(byId('J_USBC_1').netId, 'NC_USBC_CC2');
    assert.equal(byId('J_USBC_2').netId, 'USB_DP');
    assert.equal(byId('P_USB_DP').netId, 'USB_DP');
    assert.equal(byId('J_USBC_3').netId, 'USB_DM');
    assert.equal(byId('P_USB_DM').netId, 'USB_DM');
    assert.equal(byId('J_USBC_4').netId, 'NC_USBC_CC1');
    assert.equal(byId('J_USBC_5').netId, 'GND');
    assert.equal(byId('J_USBC_6').netId, 'VIN_USB');
    assert.equal(byId('U1_VIN').netId, 'VIN_USB');
    for (let i = 1; i <= 5; i++) {
      const a = byId(`J_USBC_${i}`);
      const b = byId(`J_USBC_${i + 1}`);
      assert.equal(Number((b.xMm - a.xMm).toFixed(2)), 2.54, `J_USBC_${i}..${i + 1} pitch must be 2.54 mm`);
      assert.equal(a.yMm, 10.5);
    }

    // Rear Expression Pedal (JST-XH 3P 2.54mm -> panel jack) -> Tip to Teensy Pin 38 (A14), Ring to VCC_3V3, Sleeve to GND
    assert.equal(byId('J_EXP_T').netId, 'EXP_ADC');
    assert.equal(byId('U1_38').netId, 'EXP_ADC');
    assert.equal(byId('J_EXP_R').netId, 'VCC_3V3');
    assert.equal(byId('J_EXP_S').netId, 'GND');

    // Rear Sustain Pedal (JST-XH 3P 2.54mm -> panel jack) -> Tip to Teensy Pin 33, Sleeve to GND
    assert.equal(byId('J_SUS_T').netId, 'SUS_SW');
    assert.equal(byId('U1_33').netId, 'SUS_SW');
    assert.equal(byId('J_SUS_S').netId, 'GND');

    // Exact JST-XH 3-pin 2.54mm pitch, 1.00mm drill, 2.10mm copper pad on J_MIDI, J_EXP, J_SUS
    for (const [ref, orderedIds] of [
      ['J_MIDI', ['J_MIDI_S', 'J_MIDI_R', 'J_MIDI_T']],
      ['J_EXP', ['J_EXP_T', 'J_EXP_R', 'J_EXP_S']],
      ['J_SUS', ['J_SUS_T', 'J_SUS_R', 'J_SUS_S']],
    ] as const) {
      const p0 = byId(orderedIds[0]);
      const p1 = byId(orderedIds[1]);
      const p2 = byId(orderedIds[2]);
      assert.equal(Number((p1.xMm - p0.xMm).toFixed(2)), 2.54, `${ref} pin 1-2 pitch must be 2.54 mm`);
      assert.equal(Number((p2.xMm - p1.xMm).toFixed(2)), 2.54, `${ref} pin 2-3 pitch must be 2.54 mm`);
      for (const p of [p0, p1, p2]) {
        assert.equal(p.drillMm, 1.05, `${p.id} drill must be unified 1.05 mm for 2.54mm JST-XH/header pin`);
        assert.equal(p.padDiameterMm, 2.1, `${p.id} pad diameter must be 2.1 mm`);
      }
    }

    // Mechanical clearance: R5 (470R) sits cleanly clear of U4 (6N138) DIP-8 right edge (>= 2.5mm center gap)
    const u4 = REV83_PCB_COMPONENTS.find((c) => c.refDes === 'U4');
    assert.ok(u4, 'Missing U4 6N138 component');
    const u4RightEdge = u4.xMm + u4.widthMm;
    assert.ok(
      byId('R5_1').xMm - u4RightEdge >= 2.5 && byId('R5_2').xMm - u4RightEdge >= 2.5,
      `R5 pads must sit >= 2.5mm right of U4 DIP-8 edge (${u4RightEdge}mm)`
    );

    // Mating compatibility with the existing 76x38mm Raised Button Daughterboard is preserved 1-to-1
    const subPads = buildButtonSubboardPads();
    for (const [mainRef, subRef] of [
      ['J_BTN_L', 'P_BTN_L'],
      ['J_BTN_R', 'P_BTN_R'],
    ] as const) {
      const mp = pads.filter((p) => p.refDes === mainRef);
      const sp = subPads.filter((p) => p.refDes === subRef);
      assert.equal(mp.length, 5);
      for (let i = 0; i < 5; i++) {
        assert.equal(mp[i].netId, sp[i].netId);
        assert.equal(mp[i].xMm, Number((REV83_BUTTON_SUBBOARD_ORIGIN_ON_MAIN.xMm + sp[i].xMm).toFixed(2)));
        assert.equal(mp[i].yMm, Number((REV83_BUTTON_SUBBOARD_ORIGIN_ON_MAIN.yMm + sp[i].yMm).toFixed(2)));
      }
    }
  });

  it('generates print-ready 1:1 B&W photoliths, Combined A4 SVG, Assembly SVG, and single-sided KiCad file for Rev 8.4', () => {
    const tonerSvg = generateRev83TonerTransferSvg1to1();
    assert.ok(tonerSvg.includes('REV 8.4'));
    assert.ok(tonerSvg.includes('200×150mm'));
    assert.ok(tonerSvg.includes('100.0 mm (CONFERIR COM RÉGUA!)'));
    assert.ok(tonerSvg.includes('id="B_Cu_Copper_Traces"'));
    assert.ok(tonerSvg.includes('stroke="#000000"'));
    assert.ok(tonerSvg.includes('id="B_Cu_Kosky_Cartouche"'));
    assert.ok(tonerSvg.includes('data-brand="KOSKY"'));
    assert.ok(tonerSvg.includes('data-subtitle="JP-8 Synth - Rev 8.4"'));
    assert.ok(tonerSvg.includes('data-mirrored="true"'));
    assert.ok(!tonerSvg.includes('F_Cu_Traces'));

    const combinedA4 = generateRev83CombinedA4TonerSvg1to1();
    assert.ok(combinedA4.includes('id="Mainboard_Rev84_200x150"'));
    assert.ok(combinedA4.includes('id="ButtonSubboard_76x38"'));
    assert.ok(combinedA4.includes('id="B_Cu_Kosky_Cartouche"'));
    assert.ok(combinedA4.includes('REV 8.4'));

    const kicadMain = generateRev83KicadPcbFile();
    assert.ok(kicadMain.startsWith('(kicad_pcb (version 20221018)'));
    assert.ok(kicadMain.includes('(gr_rect (start 0 0) (end 200 150)'));
    assert.ok(kicadMain.includes('(layer "B.Cu")'));
    assert.ok(kicadMain.includes('(width 1.3)'));
    assert.ok(kicadMain.includes('(width 0.9)'));
    assert.ok(!kicadMain.includes('(layer "F.Cu")'));
    assert.ok(kicadMain.includes('rev8_4'));

    const assemblySvg = generateRev83PcbSvg1to1('CLASSIC_GREEN');
    assert.ok(assemblySvg.includes('id="Top_Wire_Jumpers"'));
    assert.ok(assemblySvg.includes('id="Kosky_Cartouche_Badge"'));
    assert.ok(assemblySvg.includes('data-mirrored="false"'));
    assert.ok(assemblySvg.includes('>K1<'));
    assert.ok(assemblySvg.includes('>K8<'));
    assert.ok(assemblySvg.includes('J_USBC'));
    assert.ok(assemblySvg.includes('J_EXP'));
    assert.ok(assemblySvg.includes('J_SUS'));

    assert.ok(REV83_PCB_BOM.length >= 12);
    assert.ok(REV83_PCB_BOM.some((b) => b.value.includes('EC11')));
    assert.ok(REV83_PCB_BOM.some((b) => b.refDes.includes('J_USBC') && b.value.includes('BOB-15100')));
    assert.ok(REV83_PCB_BOM.some((b) => b.refDes.includes('J_EXP')));
  });

  it('places heavy etch-safe KOSKY rounded cartouche + JP-8 Synth - Rev 8.4 on B.Cu with >= 2.0mm clearance from all copper', () => {
    const logoNormal = buildRev83CopperLogo({ mirroredX: false });
    const logoMirrored = buildRev83CopperLogo({ mirroredX: true });

    assert.equal(logoMirrored.brandText, 'KOSKY');
    assert.equal(logoMirrored.subtitleText, 'JP-8 Synth - Rev 8.4');
    assert.ok(logoMirrored.cartouche.rxMm >= 1.5, 'Cartouche must have lightly rounded corners');
    assert.ok(logoMirrored.cartouche.strokeWidthMm >= 1.0, 'Cartouche copper border must be >= 1.0mm to survive etching');
    assert.ok(logoMirrored.minStrokeWidthMm >= 0.6, 'All copper glyph strokes must be >= 0.60mm to survive ferric chloride etching');

    // Horizontal mirroring reflects X cleanly around centerXMm while keeping identical bounding box
    assert.deepEqual(logoMirrored.boundsMm, logoNormal.boundsMm);
    assert.ok(logoMirrored.boundsMm.minX >= 5.0 && logoMirrored.boundsMm.maxX <= REV83_PCB_SPEC.widthMm - 5.0);
    assert.ok(logoMirrored.boundsMm.minY >= 5.0 && logoMirrored.boundsMm.maxY <= REV83_PCB_SPEC.heightMm - 2.5);

    // Verify >= 2.0mm clearance from every single pad, mounting hole, and B.Cu trace on Rev 8.3
    const pads = buildRev83PcbPads();
    let minClearanceMm = Infinity;

    for (const st of logoMirrored.strokes) {
      const half = st.widthMm / 2;
      const count = st.closed ? st.points.length : st.points.length - 1;
      for (let i = 0; i < count; i++) {
        const a = st.points[i];
        const b = st.points[(i + 1) % st.points.length];

        for (const p of pads) {
          const d = pointToSegDist(p.xMm, p.yMm, a.xMm, a.yMm, b.xMm, b.yMm) - p.padDiameterMm / 2 - half;
          if (d < minClearanceMm) minClearanceMm = d;
        }
        for (const mh of REV83_PCB_SPEC.mountingHoles) {
          const d = pointToSegDist(mh.xMm, mh.yMm, a.xMm, a.yMm, b.xMm, b.yMm) - mh.padMm / 2 - half;
          if (d < minClearanceMm) minClearanceMm = d;
        }
        for (const tr of REV83_PCB_TRACES) {
          for (let k = 0; k < tr.points.length - 1; k++) {
            const c = tr.points[k];
            const dPt = tr.points[k + 1];
            const segDist = Math.min(
              pointToSegDist(a.xMm, a.yMm, c.xMm, c.yMm, dPt.xMm, dPt.yMm),
              pointToSegDist(b.xMm, b.yMm, c.xMm, c.yMm, dPt.xMm, dPt.yMm),
              pointToSegDist(c.xMm, c.yMm, a.xMm, a.yMm, b.xMm, b.yMm),
              pointToSegDist(dPt.xMm, dPt.yMm, a.xMm, a.yMm, b.xMm, b.yMm)
            );
            const d = segDist - tr.widthMm / 2 - half;
            if (d < minClearanceMm) minClearanceMm = d;
          }
        }
      }
    }

    assert.ok(
      minClearanceMm >= 2.0,
      `Expected >= 2.0mm clearance between KOSKY copper cartouche and all Rev 8.3 copper, got ${minClearanceMm.toFixed(2)}mm`
    );
  });
});
