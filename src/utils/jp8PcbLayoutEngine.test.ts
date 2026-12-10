import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAT6_WIRE_PALETTE,
  JP8_PCB_SPEC,
  PCB_COMPONENTS,
  PCB_PASSIVE_COMPONENTS,
  PCB_TRACES,
  PERFBOARD_SOLDER_BRIDGES,
  TFT_EDGE_DOCK_CABLE_MAP,
  buildPcbPads,
  calculateCat6WireCutLengthMm,
  colToSilkscreenLetter,
  gridToMm,
  generateTonerTransferSvg1to1,
  generateTopSilkscreenSvg1to1,
  rowToSilkscreenNumber,
  validatePcbDrc,
} from './jp8PcbLayoutEngine.js';

test('PCB spec matches the 57 x 74 holes green FR4 universal perfboard (2.54mm pitch, 15.24mm horizontal Teensy row span)', () => {
  assert.equal(JP8_PCB_SPEC.cols, 57);
  assert.equal(JP8_PCB_SPEC.rows, 74);
  assert.equal(JP8_PCB_SPEC.pitchMm, 2.54);
  assert.equal(colToSilkscreenLetter(1), 'A');
  assert.equal(colToSilkscreenLetter(26), 'Z');
  assert.equal(colToSilkscreenLetter(27), 'A');
  assert.equal(colToSilkscreenLetter(57), 'E');
  assert.equal(rowToSilkscreenNumber(1), '001');
  assert.equal(rowToSilkscreenNumber(74), '074');

  const p1 = gridToMm(17, 16);
  const p2 = gridToMm(18, 16);
  assert.equal(Number((p2.xMm - p1.xMm).toFixed(2)), 2.54);

  const rowTop = gridToMm(17, 16);
  const rowBot = gridToMm(17, 22);
  assert.equal(Number((rowBot.yMm - rowTop.yMm).toFixed(2)), 15.24);
});

test('buildPcbPads produces unique collision-free coordinates for all docks, DAC grounding bar, and passive pads inside 57x74 grid', () => {
  const pads = buildPcbPads();
  assert.ok(pads.length >= 88, `Expected at least 88 pads (including DAC auxiliary grounding/XSMT bar), got ${pads.length}`);

  const seenCoords = new Set<string>();
  for (const pad of pads) {
    const key = `${pad.col}:${pad.row}`;
    assert.equal(
      seenCoords.has(key),
      false,
      `Duplicate pad coordinate collision at col=${pad.col}, row=${pad.row} (${pad.id})`
    );
    seenCoords.add(key);
    assert.ok(pad.col >= 1 && pad.col <= 57, `Pad ${pad.id} col ${pad.col} out of 1..57 bounds`);
    assert.ok(pad.row >= 1 && pad.row <= 74, `Pad ${pad.id} row ${pad.row} out of 1..74 bounds`);
    assert.ok(pad.xMm > 0 && pad.xMm < JP8_PCB_SPEC.widthMm, `Pad ${pad.id} xMm out of board bounds`);
    assert.ok(pad.yMm > 0 && pad.yMm < JP8_PCB_SPEC.heightMm, `Pad ${pad.id} yMm out of board bounds`);
  }
});

test('Mathematical DRC on 57x74 CAT6 board: Zero trace intersections, zero foreign-pad collisions, and zero cartouche collisions', () => {
  const drc = validatePcbDrc();
  assert.deepEqual(
    drc.traceIntersections,
    [],
    `CAT6 / Copper trace intersections detected:\n${drc.traceIntersections.join('\n')}`
  );
  assert.deepEqual(
    drc.padCollisions,
    [],
    `Trace-to-pad collisions detected:\n${drc.padCollisions.join('\n')}`
  );
  assert.deepEqual(
    drc.cartoucheCollisions,
    [],
    `Trace-to-cartouche collisions detected:\n${drc.cartoucheCollisions.join('\n')}`
  );
  assert.equal(drc.passed, true);
});

test('Component zoning: DAC GY-PCM5102A + P2 TRS MIDI at top rear (North), Teensy 4.1 horizontal in upper-middle, and 2.8" TFT horizontal below Teensy without harnesses', () => {
  const dacComp = PCB_COMPONENTS.find((c) => c.id === 'J_DAC_PCM5102A');
  const midiComp = PCB_COMPONENTS.find((c) => c.id === 'J_MIDI_EDGE');
  const teensyComp = PCB_COMPONENTS.find((c) => c.id === 'U1_TEENSY41');
  const tftComp = PCB_COMPONENTS.find((c) => c.id === 'J_TFT_EDGE');
  assert.ok(dacComp && midiComp && teensyComp && tftComp);

  // 1. DAC 1:1 physical dimensions (32.0mm x 17.0mm) and North P2 alignment with TRS MIDI P2
  const dacTL = gridToMm(dacComp.bodyColStart!, dacComp.bodyRowStart!);
  const dacBR = gridToMm(dacComp.bodyColEnd!, dacComp.bodyRowEnd!);
  const dacWidthMm = Number((dacBR.xMm - dacTL.xMm).toFixed(1));
  const dacHeightMm = Number((dacBR.yMm - dacTL.yMm).toFixed(1));
  assert.equal(dacWidthMm, 32.0, `Expected 1:1 DAC width 32.0mm, got ${dacWidthMm}mm`);
  assert.equal(dacHeightMm, 17.0, `Expected 1:1 DAC height 17.0mm, got ${dacHeightMm}mm`);
  assert.equal(dacComp.p2JackNozzle?.direction, 'NORTH');
  assert.equal(midiComp.p2JackNozzle?.direction, 'NORTH');
  assert.equal(dacComp.p2JackNozzle?.rowEdge, midiComp.p2JackNozzle?.rowEdge);

  // 2. Teensy 4.1 horizontal orientation (long axis horizontal: 24 cols wide x 7 rows high, below DAC/MIDI and above TFT)
  const teensyColsSpan = teensyComp.colEnd - teensyComp.colStart + 1;
  const teensyRowsSpan = teensyComp.rowEnd - teensyComp.rowStart + 1;
  assert.equal(teensyColsSpan, 24);
  assert.equal(teensyRowsSpan, 7);
  assert.ok(teensyComp.rowStart > dacComp.rowEnd, 'Teensy must be placed below the top-edge DAC/P2 connectors');

  // 3. 2.8" ILI9341 TFT horizontal orientation (long axis horizontal: ~86mm x 50mm, directly docked on-board below Teensy)
  const tftTL = gridToMm(tftComp.bodyColStart!, tftComp.bodyRowStart!);
  const tftBR = gridToMm(tftComp.bodyColEnd!, tftComp.bodyRowEnd!);
  const tftWidthMm = Number((tftBR.xMm - tftTL.xMm).toFixed(1));
  const tftHeightMm = Number((tftBR.yMm - tftTL.yMm).toFixed(1));
  assert.ok(tftWidthMm > tftHeightMm, `TFT must be horizontal (width ${tftWidthMm}mm > height ${tftHeightMm}mm)`);
  assert.ok(Math.abs(tftWidthMm - 85.9) <= 0.5, `Expected ~86mm horizontal TFT width, got ${tftWidthMm}mm`);
  assert.ok(Math.abs(tftHeightMm - 50.0) <= 0.5, `Expected ~50mm horizontal TFT height, got ${tftHeightMm}mm`);
  assert.ok(tftComp.rowStart > teensyComp.rowEnd, 'TFT must be placed below the horizontal Teensy 4.1');
});

test('Complete DAC groundings (GND, SCK, FLT/H1L, DEMP/H2L, FMT/H4L, AGND), XSMT (+3.3V unmute), and 3 Star-Ground domains are verified', () => {
  const pads = buildPcbPads();

  const audioGndPads = pads.filter((p) => p.netId === 'NET_GND_AUDIO');
  const avccPads = pads.filter((p) => p.netId === 'NET_AVCC');
  const tftGndPads = pads.filter((p) => p.netId === 'NET_GND_TFT');
  const digGndPads = pads.filter((p) => p.netId === 'NET_GND_DIG');

  // DAC Star Ground & Complete Anti-RF Groundings
  assert.ok(audioGndPads.some((p) => p.col === 18 && p.row === 16)); // Teensy Star GND_AUDIO (C18-L016)
  assert.ok(audioGndPads.some((p) => p.col === 21 && p.row === 3));  // DAC Main GND (C21-L003)
  assert.ok(audioGndPads.some((p) => p.col === 21 && p.row === 7));  // DAC SCK grounded directly for 3-wire PLL (C21-L007)
  assert.ok(audioGndPads.some((p) => p.col === 11 && p.row === 8));  // DAC H1L / FLT grounded (C11-L008)
  assert.ok(audioGndPads.some((p) => p.col === 12 && p.row === 8));  // DAC H2L / DEMP grounded (C12-L008)
  assert.ok(audioGndPads.some((p) => p.col === 14 && p.row === 8));  // DAC H4L / FMT grounded for Philips I2S (C14-L008)
  assert.ok(audioGndPads.some((p) => p.col === 16 && p.row === 8));  // DAC AGND grounded (C16-L008)

  // DAC XSMT Soft-Mute Unmute tied to +3.3V (A3V3)
  assert.ok(avccPads.some((p) => p.col === 13 && p.row === 8));      // DAC H3L / XSMT tied to +3.3V (C13-L008)
  assert.ok(avccPads.some((p) => p.col === 15 && p.row === 8));      // DAC A3V3 (C15-L008)

  // TFT Star Ground & Shielding pins on Row 34
  assert.ok(tftGndPads.some((p) => p.col === 31 && p.row === 16));   // Teensy Star GND_TFT (C31-L016)
  assert.ok(tftGndPads.some((p) => p.col === 29 && p.row === 34));   // TFT Shield #1 (C29-L034)
  assert.ok(tftGndPads.some((p) => p.col === 31 && p.row === 34));   // TFT Shield #2 (C31-L034)
  assert.ok(tftGndPads.some((p) => p.col === 33 && p.row === 34));   // TFT Main GND (C33-L034)

  // Digital Star Ground for 6N138 MIDI optocoupler
  assert.ok(digGndPads.some((p) => p.col === 17 && p.row === 22));   // Teensy Star GND_DIG (C17-L022)
  assert.ok(digGndPads.some((p) => p.col === 42 && p.row === 12));   // 6N138 Pin 5 GND (C42-L012)
});

test('Passive components (9 resistors + 2 capacitors) have verified VERTICAL/HORIZONTAL axis alignment, matching solder pads, and zero traces crossing the TFT screen glass', () => {
  const pads = buildPcbPads();
  assert.equal(PCB_PASSIVE_COMPONENTS.length, 11);

  for (const pas of PCB_PASSIVE_COMPONENTS) {
    const pad1 = pads.find((p) => p.col === pas.col1 && p.row === pas.row1);
    const pad2 = pads.find((p) => p.col === pas.col2 && p.row === pas.row2);
    assert.ok(pad1, `Missing solder pad for ${pas.designator} pin 1 at C${pas.col1}-L${pas.row1}`);
    assert.ok(pad2, `Missing solder pad for ${pas.designator} pin 2 at C${pas.col2}-L${pas.row2}`);

    if (pas.orientation === 'VERTICAL') {
      assert.equal(pas.col1, pas.col2, `Vertical passive ${pas.designator} must share the same column`);
      assert.equal(Math.abs(pas.row2 - pas.row1), pas.holeSpanCount);
    } else {
      assert.equal(pas.row1, pas.row2, `Horizontal passive ${pas.designator} must share the same row`);
      assert.equal(Math.abs(pas.col2 - pas.col1), pas.holeSpanCount);
    }
  }

  // R_BCK (Col 21) and R_LCK (Col 23) must have at least 1 free column between them
  const rBck = PCB_PASSIVE_COMPONENTS.find((p) => p.id === 'PAS_R_BCK')!;
  const rLck = PCB_PASSIVE_COMPONENTS.find((p) => p.id === 'PAS_R_LCK')!;
  assert.ok(Math.abs(rLck.col1 - rBck.col1) >= 2, 'R_BCK and R_LCK should be separated by at least 2 columns');

  // Verify zero trace points invade the active TFT glass area (Cols 12.5..45.5, Rows 36.0..53.5)
  for (const tr of PCB_TRACES) {
    for (const pt of tr.pointsGrid) {
      const insideTftGlass = pt.col > 12.5 && pt.col < 45.5 && pt.row > 36.0 && pt.row < 53.5;
      assert.equal(
        insideTftGlass,
        false,
        `Trace ${tr.id} point (C${pt.col}-L${pt.row}) invades the 2.8" TFT glass display area`
      );
    }
  }
});

test('All PCB traces are mapped to solid-core 24 AWG CAT6 wire colors and printable 1:1 SVGs include the Danilo Kosky cartouche', () => {
  for (const tr of PCB_TRACES) {
    assert.ok(tr.cat6ColorId && CAT6_WIRE_PALETTE[tr.cat6ColorId], `Trace ${tr.id} missing valid cat6ColorId`);
    const cutMm = calculateCat6WireCutLengthMm(tr.pointsGrid);
    assert.ok(cutMm > 10, `Expected positive CAT6 wire cut length in mm for ${tr.id}, got ${cutMm}`);
  }
  assert.ok(PERFBOARD_SOLDER_BRIDGES.length >= 10);

  const copperMirrored = generateTonerTransferSvg1to1(true);
  const copperNormal = generateTonerTransferSvg1to1(false);
  const topSilkMirrored = generateTopSilkscreenSvg1to1(true);
  const topSilkNormal = generateTopSilkscreenSvg1to1(false);

  assert.ok(copperMirrored.includes('Danilo Kosky'));
  assert.ok(copperNormal.includes('Danilo Kosky'));
  assert.ok(topSilkMirrored.includes('Danilo Kosky'));
  assert.ok(topSilkNormal.includes('Danilo Kosky'));
  assert.ok(topSilkNormal.includes('32.0mm × 17.0mm'));
  assert.ok(topSilkNormal.includes('TELA TFT 2.8" SPI ILI9341 HORIZONTAL'));
  assert.equal(TFT_EDGE_DOCK_CABLE_MAP.length, 10);
});
