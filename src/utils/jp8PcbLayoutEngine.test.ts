import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JP8_PCB_SPEC,
  PCB_COMPONENTS,
  PCB_TRACES,
  TFT_EDGE_DOCK_CABLE_MAP,
  buildPcbPads,
  gridToMm,
  generateTonerTransferSvg1to1,
  generateTopSilkscreenSvg1to1,
  validatePcbDrc,
} from './jp8PcbLayoutEngine.js';

test('PCB gridToMm enforces exact 2.54mm (100 mil) through-hole spacing and 15.24mm Teensy row width', () => {
  const p1 = gridToMm(4, 11);
  const p2 = gridToMm(5, 11);
  assert.equal(Number((p2.xMm - p1.xMm).toFixed(2)), 2.54);

  const rowTop = gridToMm(4, 11);
  const rowBot = gridToMm(4, 17);
  assert.equal(Number((rowBot.yMm - rowTop.yMm).toFixed(2)), 15.24);
});

test('buildPcbPads produces unique collision-free coordinates for all docks and passive pads', () => {
  const pads = buildPcbPads();
  assert.ok(pads.length >= 82, `Expected at least 82 pads, got ${pads.length}`);

  const seenCoords = new Set<string>();
  for (const pad of pads) {
    const key = `${pad.col}:${pad.row}`;
    assert.equal(
      seenCoords.has(key),
      false,
      `Duplicate pad coordinate collision at col=${pad.col}, row=${pad.row} (${pad.id})`
    );
    seenCoords.add(key);
    assert.ok(pad.xMm > 0 && pad.xMm < JP8_PCB_SPEC.widthMm, `Pad ${pad.id} xMm out of board bounds`);
    assert.ok(pad.yMm > 0 && pad.yMm < JP8_PCB_SPEC.heightMm, `Pad ${pad.id} yMm out of board bounds`);
  }
});

test('Mathematical DRC: Zero copper trace intersections, zero foreign-pad collisions, and zero cartouche collisions', () => {
  const drc = validatePcbDrc();
  assert.deepEqual(
    drc.traceIntersections,
    [],
    `Copper trace intersections detected:\n${drc.traceIntersections.join('\n')}`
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

test('GY-PCM5102A DAC has exact 1:1 physical dimensions (32.0mm x 17.0mm) and both P2 jacks (DAC + MIDI TRS) are aligned on the North face', () => {
  const dacComp = PCB_COMPONENTS.find((c) => c.id === 'J_DAC_PCM5102A');
  const midiComp = PCB_COMPONENTS.find((c) => c.id === 'J_MIDI_EDGE');
  assert.ok(dacComp && midiComp);

  const dacTL = gridToMm(dacComp.bodyColStart!, dacComp.bodyRowStart!);
  const dacBR = gridToMm(dacComp.bodyColEnd!, dacComp.bodyRowEnd!);
  const widthMm = Number((dacBR.xMm - dacTL.xMm).toFixed(1));
  const heightMm = Number((dacBR.yMm - dacTL.yMm).toFixed(1));
  assert.equal(widthMm, 32.0, `Expected 1:1 DAC width 32.0mm, got ${widthMm}mm`);
  assert.equal(heightMm, 17.0, `Expected 1:1 DAC height 17.0mm, got ${heightMm}mm`);

  assert.equal(dacComp.p2JackNozzle?.direction, 'NORTH');
  assert.equal(midiComp.p2JackNozzle?.direction, 'NORTH');
  assert.equal(dacComp.p2JackNozzle?.rowEdge, midiComp.p2JackNozzle?.rowEdge);
});

test('Three Star-Ground domains (GND_AUDIO, GND_TFT, GND_DIG) are strictly isolated on-board', () => {
  const pads = buildPcbPads();

  const audioGndPads = pads.filter((p) => p.netId === 'NET_GND_AUDIO');
  const tftGndPads = pads.filter((p) => p.netId === 'NET_GND_TFT');
  const digGndPads = pads.filter((p) => p.netId === 'NET_GND_DIG');

  assert.ok(audioGndPads.some((p) => p.col === 5 && p.row === 11)); // Teensy K05
  assert.ok(audioGndPads.some((p) => p.col === 16 && p.row === 3)); // DAC GND (C16)
  assert.ok(audioGndPads.some((p) => p.col === 16 && p.row === 7)); // DAC SCK grounded directly (G16)

  assert.ok(tftGndPads.some((p) => p.col === 18 && p.row === 11)); // Teensy K18
  assert.ok(tftGndPads.some((p) => p.col === 16 && p.row === 26)); // Shield #1 (Z16)
  assert.ok(tftGndPads.some((p) => p.col === 18 && p.row === 26)); // Shield #2 (Z18)
  assert.ok(tftGndPads.some((p) => p.col === 20 && p.row === 26)); // TFT Main GND (Z20)

  assert.ok(digGndPads.some((p) => p.col === 4 && p.row === 17));  // Teensy Q04

  for (const tr of PCB_TRACES) {
    if (tr.domain === 'GND_AUDIO') assert.equal(tr.netId, 'NET_GND_AUDIO');
    if (tr.domain === 'GND_TFT') assert.equal(tr.netId, 'NET_GND_TFT');
    if (tr.domain === 'GND_DIG') assert.equal(tr.netId, 'NET_GND_DIG');
  }
});

test('Both printable faces (Bottom Copper 1:1 and Top Component Silkscreen 1:1) include the Danilo Kosky cartouche', () => {
  const copperMirrored = generateTonerTransferSvg1to1(true);
  const copperNormal = generateTonerTransferSvg1to1(false);
  const topSilkMirrored = generateTopSilkscreenSvg1to1(true);
  const topSilkNormal = generateTopSilkscreenSvg1to1(false);

  assert.ok(copperMirrored.includes('Danilo Kosky'));
  assert.ok(copperNormal.includes('Danilo Kosky'));
  assert.ok(topSilkMirrored.includes('Danilo Kosky'));
  assert.ok(topSilkNormal.includes('Danilo Kosky'));
  assert.ok(topSilkNormal.includes('32.0mm × 17.0mm'));
  assert.ok(TFT_EDGE_DOCK_CABLE_MAP.length === 10);
});
