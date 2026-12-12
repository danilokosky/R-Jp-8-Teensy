import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUTTON_SUBBOARD_ORIGIN_ON_MAIN,
  BUTTON_SUBBOARD_SPEC,
  BUTTON_SUBBOARD_TRACES,
  CUSTOM_PCB_BOM,
  CUSTOM_PCB_COMPONENTS,
  CUSTOM_PCB_JUMPERS,
  CUSTOM_PCB_SPEC,
  CUSTOM_PCB_TRACES,
  CUSTOM_PCB_VIAS,
  TACTILE_BUTTON_SPECS,
  buildButtonSubboardPads,
  buildCustomPcbPads,
  generateButtonSubboardKicadPcbFile,
  generateButtonSubboardTonerSvg1to1,
  generateCombinedA4TonerSvg1to1,
  generateCustomPcbSvg1to1,
  generateKicadPcbFile,
  generateTonerTransferSvg1to1,
  validateButtonSubboardDrc,
  validateCustomPcbDrc,
} from './jp8CustomPcbEngine.ts';

describe('JP-8 Single-Sided Toner-Transfer PCB Engine (Rev 8.2 — Modular Dual-Board Stack)', () => {
  it('passes strict single-sided DRC on the 180x150mm Mainboard with zero crossings, zero collisions, zero F.Cu, and zero vias', () => {
    const drc = validateCustomPcbDrc();

    assert.equal(
      drc.sameLayerCrossings.length,
      0,
      `Found Mainboard B.Cu trace crossings: ${JSON.stringify(drc.sameLayerCrossings)}`
    );
    assert.equal(
      drc.foreignPadCollisions.length,
      0,
      `Found Mainboard foreign-pad clearance collisions: ${JSON.stringify(drc.foreignPadCollisions)}`
    );
    assert.equal(
      drc.outOfBoundsItems.length,
      0,
      `Found Mainboard out-of-bounds items: ${JSON.stringify(drc.outOfBoundsItems)}`
    );
    assert.equal(
      drc.duplicatePadCoords.length,
      0,
      `Found Mainboard duplicate pad coordinates: ${JSON.stringify(drc.duplicatePadCoords)}`
    );
    assert.equal(drc.topTracesCount, 0, 'Mainboard must have 0 F.Cu copper traces');
    assert.equal(drc.totalVias, 0, 'Mainboard DIY PCB must have 0 plated vias');
    assert.equal(CUSTOM_PCB_SPEC.layers, 1);
    assert.equal(drc.totalJumpers, CUSTOM_PCB_JUMPERS.length);
    assert.ok(drc.totalJumpers >= 8 && drc.totalJumpers <= 15);
    assert.equal(drc.passed, true);

    for (const tr of CUSTOM_PCB_TRACES) {
      assert.equal(tr.layer, 'B.Cu', `Mainboard trace ${tr.id} must be on B.Cu only`);
      assert.ok(tr.widthMm >= 0.55, `Mainboard trace ${tr.id} width ${tr.widthMm}mm is too thin for toner transfer`);
    }
  });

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
      assert.ok(tr.widthMm >= 0.6, `Subboard trace ${tr.id} width ${tr.widthMm}mm is too thin for toner transfer`);
    }
    for (const p of subPads) {
      assert.ok(p.padDiameterMm >= 1.9, `Subboard pad ${p.id} diameter ${p.padDiameterMm}mm is too small for manual drilling`);
    }
  });

  it('aligns dual 1x5 bilateral headers (J_BTN_L/R on Mainboard <-> P_BTN_L/R on Daughterboard) 1-to-1 in coordinates and electrical nets', () => {
    const mainPads = buildCustomPcbPads();
    const subPads = buildButtonSubboardPads();

    // Mainboard must NOT carry soldered SW1..SW8 pads anymore — only J_BTN_L & J_BTN_R female sockets
    assert.equal(mainPads.filter((p) => p.refDes.startsWith('SW')).length, 0);

    const jBtnL = mainPads.filter((p) => p.refDes === 'J_BTN_L');
    const jBtnR = mainPads.filter((p) => p.refDes === 'J_BTN_R');
    const pBtnL = subPads.filter((p) => p.refDes === 'P_BTN_L');
    const pBtnR = subPads.filter((p) => p.refDes === 'P_BTN_R');

    assert.equal(jBtnL.length, 5);
    assert.equal(jBtnR.length, 5);
    assert.equal(pBtnL.length, 5);
    assert.equal(pBtnR.length, 5);

    // Every single pin 1..5 on BOTH left & right headers must mate to exact (xMm, yMm) & exact netId!
    for (const side of [
      { main: jBtnL, sub: pBtnL, name: 'LEFT' },
      { main: jBtnR, sub: pBtnR, name: 'RIGHT' },
    ]) {
      for (let i = 0; i < 5; i++) {
        const mp = side.main[i];
        const sp = side.sub[i];
        assert.equal(mp.pinNumber, sp.pinNumber, `${side.name} pin number mismatch`);
        assert.equal(mp.netId, sp.netId, `${side.name} pin ${mp.pinNumber} net mismatch: ${mp.netId} vs ${sp.netId}`);
        const matedX = Number((BUTTON_SUBBOARD_ORIGIN_ON_MAIN.xMm + sp.xMm).toFixed(2));
        const matedY = Number((BUTTON_SUBBOARD_ORIGIN_ON_MAIN.yMm + sp.yMm).toFixed(2));
        assert.equal(matedX, mp.xMm, `${side.name} pin ${mp.pinNumber} X mating mismatch (${matedX} vs ${mp.xMm})`);
        assert.equal(matedY, mp.yMm, `${side.name} pin ${mp.pinNumber} Y mating mismatch (${matedY} vs ${mp.yMm})`);
      }
    }

    // Daughterboard carries all 8 switches (4 pads each = 32 switch pads + 10 header pads = 42 pads)
    assert.equal(subPads.filter((p) => p.refDes.startsWith('SW')).length, 32);
    assert.equal(subPads.length, 42);
  });

  it('centers the 2.8" Red TFT (U5) dead center on the PCB with upright right-edge J2 (1=VCC bottom -> 14=T_IRQ top)', () => {
    const u5 = CUSTOM_PCB_COMPONENTS.find((c) => c.refDes === 'U5');
    assert.ok(u5, 'U5 TFT component must exist');

    const tftCenterX = u5.xMm + u5.widthMm / 2;
    const tftCenterY = u5.yMm + u5.heightMm / 2;
    assert.equal(tftCenterX, CUSTOM_PCB_SPEC.widthMm / 2, 'TFT X center must match exact board X center');
    assert.equal(tftCenterY, CUSTOM_PCB_SPEC.heightMm / 2, 'TFT Y center must match exact board Y center');

    const pads = buildCustomPcbPads();
    const j2Pads = pads.filter((p) => p.refDes === 'U5' && !p.pinNumber.startsWith('SD'));
    const j4Pads = pads.filter((p) => p.refDes === 'U5' && p.pinNumber.startsWith('SD'));

    assert.equal(j2Pads.length, 14, 'U5 must have 1x14 main female header (J2)');
    assert.equal(j4Pads.length, 4, 'U5 must have 1x4 SD support header (J4)');

    assert.ok(j2Pads.every((p) => p.xMm > tftCenterX + 35), 'J2 must be on the RIGHT edge of U5');
    assert.ok(j4Pads.every((p) => p.xMm < tftCenterX - 35), 'J4 must be on the LEFT edge of U5');

    const pin1 = j2Pads.find((p) => p.pinNumber === '1');
    const pin8 = j2Pads.find((p) => p.pinNumber === '8');
    const pin14 = j2Pads.find((p) => p.pinNumber === '14');
    assert.ok(pin1 && pin8 && pin14);
    assert.equal(pin1.pinName, 'VCC');
    assert.equal(pin1.shape, 'rect');
    assert.equal(pin8.pinName, 'LED');
    assert.equal(pin14.pinName, 'T_IRQ');
    assert.ok(pin1.yMm > pin8.yMm && pin8.yMm > pin14.yMm, 'J2 pin order must run BOTTOM (1:VCC) to TOP (14:T_IRQ)');
  });

  it('keeps upright layout: Teensy above TFT, Audio P2 + MIDI P2 aligned on top rear edge, MCP23017 under TFT, and modular buttons at bottom', () => {
    const pads = buildCustomPcbPads();
    const u5 = CUSTOM_PCB_COMPONENTS.find((c) => c.refDes === 'U5')!;
    const u2Pads = pads.filter((p) => p.refDes === 'U2');
    const r9Pads = pads.filter((p) => p.refDes === 'R9');
    const r10Pads = pads.filter((p) => p.refDes === 'R10');
    const c5Pads = pads.filter((p) => p.refDes === 'C5');

    assert.equal(u2Pads.length, 28, 'MCP23017-E/SP must have 28 DIP pads');
    for (const p of [...u2Pads, ...r9Pads, ...r10Pads, ...c5Pads]) {
      assert.ok(
        p.xMm > u5.xMm + 4 && p.xMm < u5.xMm + u5.widthMm - 4 && p.yMm > u5.yMm + 2 && p.yMm < u5.yMm + u5.heightMm - 2,
        `Under-TFT pad ${p.id} (${p.xMm},${p.yMm}) must sit cleanly underneath U5 TFT footprint`
      );
    }

    for (const p of pads) {
      assert.ok(p.padDiameterMm >= 1.9, `Pad ${p.id} diameter ${p.padDiameterMm}mm is too small for manual drilling`);
    }

    const mcpPin1 = u2Pads.find((p) => p.pinNumber === '1')!;
    const mcpPin14 = u2Pads.find((p) => p.pinNumber === '14')!;
    const mcpPin20 = u2Pads.find((p) => p.pinNumber === '20')!;
    assert.ok(mcpPin1.xMm < mcpPin14.xMm);
    assert.ok(mcpPin1.yMm > mcpPin20.yMm);

    assert.equal(TACTILE_BUTTON_SPECS.length, 8);
    assert.ok(TACTILE_BUTTON_SPECS.every((b) => b.cy > u5.yMm + u5.heightMm));
    assert.deepEqual(
      TACTILE_BUTTON_SPECS.slice(0, 4).map((b) => b.capColor),
      ['BLUE', 'GREEN', 'RED', 'YELLOW']
    );

    const teensy32 = pads.find((p) => p.id === 'U1_32')!;
    const teensy0 = pads.find((p) => p.id === 'U1_0')!;
    const teensyVin = pads.find((p) => p.id === 'U1_VIN')!;
    assert.ok(teensy32.yMm < u5.yMm);
    assert.ok(teensy0.xMm < teensy32.xMm && teensyVin.xMm < teensy32.xMm);

    const u3Comp = CUSTOM_PCB_COMPONENTS.find((c) => c.refDes === 'U3')!;
    const jMidiComp = CUSTOM_PCB_COMPONENTS.find((c) => c.refDes === 'J_MIDI')!;
    assert.equal(jMidiComp.yMm, u3Comp.yMm, 'J_MIDI and U3 Audio DAC must align on the exact same top rear edge');
    assert.ok(jMidiComp.yMm <= 5.0 && u3Comp.yMm <= 5.0, 'Both Audio P2 and MIDI P2 must sit along the top rear face');

    const jMidiPads = pads.filter((p) => p.refDes === 'J_MIDI');
    assert.equal(jMidiPads.length, 3);
    assert.ok(jMidiPads.every((p) => p.yMm === 11.5), 'J_MIDI pads must form a horizontal row facing the top rear edge');

    const dacSck = pads.find((p) => p.id === 'U3_SCK')!;
    const dacVin = pads.find((p) => p.id === 'U3_VIN')!;
    const dacLout = pads.find((p) => p.id === 'U3_LOUT')!;
    const dacAgnd2 = pads.find((p) => p.id === 'U3_AGND2')!;
    const dacRout = pads.find((p) => p.id === 'U3_ROUT')!;
    const dacAgnd = pads.find((p) => p.id === 'U3_AGND')!;
    const dacA3v3 = pads.find((p) => p.id === 'U3_A3V3')!;
    const dacFmt = pads.find((p) => p.id === 'U3_FMT')!;
    const dacXsmt = pads.find((p) => p.id === 'U3_XSMT')!;
    const dacDemp = pads.find((p) => p.id === 'U3_DEMP')!;
    const dacFlt = pads.find((p) => p.id === 'U3_FLT')!;

    assert.ok(dacVin.yMm < u5.yMm);
    assert.equal(dacSck.xMm, dacVin.xMm);
    assert.ok(dacVin.yMm < dacSck.yMm);

    // Exact physical 1x9 bottom row order (Left near P2 jack -> Right near SCK) on exact 2.54mm perfboard grid:
    // 1 pitch (2.54mm) below SCK (y = 21.00 -> 23.54mm) and 1 empty hole left of the 1x6 column (128.00 - 2*2.54 = 122.92mm)
    // L(9), G(8), R(7), G(6), 5(A3V3), 4(FMT), 3(XSMT), 2(DEMP), 1(FLT)
    assert.equal(dacFlt.yMm, Number((dacSck.yMm + 2.54).toFixed(2)), 'DAC 1x9 row must sit exactly 1 pitch (2.54mm) below SCK');
    assert.equal(
      dacFlt.xMm,
      Number((dacSck.xMm - 2 * 2.54).toFixed(2)),
      'DAC Pin 1 (FLT) must sit 2 pitches (5.08mm — 1 empty hole) left of the 1x6 column'
    );
    const botRow = [dacLout, dacAgnd2, dacRout, dacAgnd, dacA3v3, dacFmt, dacXsmt, dacDemp, dacFlt];
    for (let i = 0; i < botRow.length - 1; i++) {
      assert.equal(botRow[i].yMm, 23.54);
      assert.equal(
        Number((botRow[i + 1].xMm - botRow[i].xMm).toFixed(2)),
        2.54,
        `DAC bottom pin spacing between ${botRow[i].id} and ${botRow[i + 1].id} must be exact 2.54mm`
      );
      assert.ok(
        botRow[i].xMm < botRow[i + 1].xMm,
        `DAC bottom pin ${botRow[i].id} (${botRow[i].xMm}) must sit to the left of ${botRow[i + 1].id} (${botRow[i + 1].xMm})`
      );
    }

    // Pin 3 (XSMT) tied directly to Pin 5 (A3V3) on B.Cu
    assert.equal(dacXsmt.netId, 'DAC_XSMT_3V3');
    assert.equal(dacA3v3.netId, 'DAC_XSMT_3V3');
    const xsmtTrace = CUSTOM_PCB_TRACES.find((t) => t.id === 'TR_DAC_XSMT_B')!;
    assert.equal(xsmtTrace.points[0].xMm, dacA3v3.xMm);
    assert.equal(xsmtTrace.points[xsmtTrace.points.length - 1].xMm, dacXsmt.xMm);

    // Pins 1 (FLT), 2 (DEMP), and 4 (FMT) tied directly to G (AGND / GND) on B.Cu
    assert.equal(dacFlt.netId, 'GND');
    assert.equal(dacDemp.netId, 'GND');
    assert.equal(dacFmt.netId, 'GND');
    assert.equal(dacAgnd.netId, 'GND');
    for (const [traceId, pad] of [
      ['TR_GND_DAC_STUB_FLT', dacFlt],
      ['TR_GND_DAC_STUB_DEMP', dacDemp],
      ['TR_GND_DAC_STUB_FMT', dacFmt],
      ['TR_GND_DAC_STUB_AGND', dacAgnd],
      ['TR_GND_DAC_STUB_AGND2', dacAgnd2],
    ] as const) {
      const tr = CUSTOM_PCB_TRACES.find((t) => t.id === traceId)!;
      assert.ok(tr, `Missing DAC GND stub ${traceId}`);
      assert.equal(tr.points[0].xMm, pad.xMm, `${traceId} must start at ${pad.id} X`);
      assert.equal(tr.points[0].yMm, pad.yMm, `${traceId} must start at ${pad.id} Y`);
    }
  });

  it('generates print-ready 1:1 B&W photoliths (Mainboard, Button Daughterboard, Combined A4) and single-sided KiCad files', () => {
    const tonerSvg = generateTonerTransferSvg1to1();
    assert.ok(tonerSvg.includes('FOTOLITO 1:1 TRANSFERÊNCIA TÉRMICA'));
    assert.ok(tonerSvg.includes('100.0 mm (CONFERIR COM RÉGUA!)'));
    assert.ok(tonerSvg.includes('id="B_Cu_Copper_Traces"'));
    assert.ok(tonerSvg.includes('stroke="#000000"'));
    assert.ok(!tonerSvg.includes('F_Cu_Traces'));

    const subTonerSvg = generateButtonSubboardTonerSvg1to1();
    assert.ok(subTonerSvg.includes('PLACA FILHA BOTÕES (76×38mm'));
    assert.ok(subTonerSvg.includes('50.0 mm (RÉGUA)'));
    assert.ok(subTonerSvg.includes('stroke="#000000"'));

    const combinedA4 = generateCombinedA4TonerSvg1to1();
    assert.ok(combinedA4.includes('id="Mainboard_180x150"'));
    assert.ok(combinedA4.includes('id="ButtonSubboard_76x38"'));
    assert.ok(combinedA4.includes('100.0 mm (CONFERIR COM RÉGUA!)'));

    const kicadMain = generateKicadPcbFile();
    assert.ok(kicadMain.startsWith('(kicad_pcb (version 20221018)'));
    assert.ok(kicadMain.includes('(gr_rect (start 0 0) (end 180 150)'));
    assert.ok(kicadMain.includes('(layer "B.Cu")'));
    assert.ok(!kicadMain.includes('(layer "F.Cu")'));

    const kicadSub = generateButtonSubboardKicadPcbFile();
    assert.ok(kicadSub.startsWith('(kicad_pcb (version 20221018)'));
    assert.ok(kicadSub.includes('(gr_rect (start 0 0) (end 76 38)'));
    assert.ok(kicadSub.includes('(layer "B.Cu")'));
    assert.ok(!kicadSub.includes('(layer "F.Cu")'));

    const assemblySvg = generateCustomPcbSvg1to1('CLASSIC_GREEN');
    assert.ok(assemblySvg.includes('id="Top_Wire_Jumpers"'));
    assert.ok(assemblySvg.includes('J_BTN_L'));

    assert.equal(CUSTOM_PCB_VIAS.length, 0);
    assert.ok(CUSTOM_PCB_BOM.length >= 10);
  });

  it('maintains 100% pinout parity with Teensy 4.1 C++ firmware (TFT RST=8/DC=9/CS=10, MIDI TRS Type-A, I2C 18/19/22, and GPB0..GPB7 buttons)', () => {
    const pads = buildCustomPcbPads();
    const byId = (id: string) => {
      const p = pads.find((pad) => pad.id === id);
      assert.ok(p, `Missing pad ${id}`);
      return p;
    };

    // 1. TFT ILI9341 exact match with firmware (TFT_RST=8, TFT_DC=9, TFT_CS=10, MOSI=11, MISO=12, SCK=13)
    assert.equal(byId('U1_8').netId, 'TFT_RST');
    assert.equal(byId('U5_J2_4').netId, 'TFT_RST');
    assert.equal(byId('U1_9').netId, 'TFT_DC');
    assert.equal(byId('U5_J2_5').netId, 'TFT_DC');
    assert.equal(byId('U1_10').netId, 'TFT_CS');
    assert.equal(byId('U5_J2_3').netId, 'TFT_CS');
    assert.equal(byId('U1_11').netId, 'TFT_MOSI');
    assert.equal(byId('U1_12').netId, 'TFT_MISO');
    assert.equal(byId('U1_13').netId, 'TFT_SCK');

    // 2. MIDI TRS Type-A exact match (RING -> R4 220Ω -> 6N138 Pin 2 ANODE; TIP -> 6N138 Pin 3 CATHODE; VO -> Teensy Pin 0)
    assert.equal(byId('J_MIDI_R').netId, 'MIDI_RING_RAW');
    assert.equal(byId('R4_1').netId, 'MIDI_RING_RAW');
    assert.equal(byId('R4_2').netId, 'MIDI_ANODE');
    assert.equal(byId('U4_2').netId, 'MIDI_ANODE');
    assert.equal(byId('J_MIDI_T').netId, 'MIDI_TIP');
    assert.equal(byId('U4_3').netId, 'MIDI_TIP');
    assert.equal(byId('U4_6').netId, 'MIDI_RX_TTL');
    assert.equal(byId('U1_0').netId, 'MIDI_RX_TTL');

    // 3. I2C MCP23017 (SDA=18, SCL=19, INTA=22) & I2S DAC (DIN=7, LCK=20, BCK=21)
    assert.equal(byId('U1_18').netId, 'I2C_SDA');
    assert.equal(byId('U2_13').netId, 'I2C_SDA');
    assert.equal(byId('U1_19').netId, 'I2C_SCL');
    assert.equal(byId('U2_12').netId, 'I2C_SCL');
    assert.equal(byId('U1_22').netId, 'MCP_INTA');
    assert.equal(byId('U2_20').netId, 'MCP_INTA');
    assert.equal(byId('U1_7').netId, 'I2S_DIN');
    assert.equal(byId('U1_20').netId, 'I2S_LCK');
    assert.equal(byId('U1_21').netId, 'I2S_BCK');

    // 4. All 8 Tactile Buttons match C++ firmware enum PanelButton (GPB0..GPB7) 1-to-1
    const expectedButtons: Record<string, { label: string; netId: string }> = {
      SW1: { label: 'PÁG+', netId: 'BTN_GPB0' },
      SW5: { label: 'PÁG-', netId: 'BTN_GPB1' },
      SW2: { label: 'ENV', netId: 'BTN_GPB2' },
      SW6: { label: 'MOD', netId: 'BTN_GPB3' },
      SW3: { label: 'PATCH', netId: 'BTN_GPB4' },
      SW7: { label: 'SYS', netId: 'BTN_GPB5' },
      SW4: { label: 'CMP', netId: 'BTN_GPB6' },
      SW8: { label: 'E1/2', netId: 'BTN_GPB7' },
    };
    for (const [refDes, exp] of Object.entries(expectedButtons)) {
      const sw = TACTILE_BUTTON_SPECS.find((b) => b.refDes === refDes);
      assert.ok(sw, `Missing button ${refDes}`);
      assert.equal(sw.labelPt, exp.label, `${refDes} label mismatch`);
      assert.equal(sw.netId, exp.netId, `${refDes} (${sw.labelPt}) must wire to ${exp.netId}`);
    }
  });
});

