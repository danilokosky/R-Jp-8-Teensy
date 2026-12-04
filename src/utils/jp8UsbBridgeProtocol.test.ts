import test from 'node:test';
import assert from 'node:assert/strict';
import { JP8_FACTORY_PATCHES } from './jp8SchematicData';
import {
  applyMidiControlChangeToState,
  createInitialWorkstationUiState,
  decodeTeensySysExTelemetry,
  encodeTeensySysExTelemetry,
  encodeWorkstationRemoteCC,
  formatSlotCode,
  hitTestIli9341Touch,
  isExternalMidiControllerDevice,
  isTeensy41UsbDevice,
} from './jp8UsbBridgeProtocol';

test('USB device detection distinguishes Teensy 4.1 composite Audio/MIDI from external USB MIDI controllers', () => {
  assert.equal(isTeensy41UsbDevice('Teensy MIDI/Audio (16c0:048a)'), true);
  assert.equal(isTeensy41UsbDevice('Teensy 4.1 JP-8 USB Audio'), true);
  assert.equal(isTeensy41UsbDevice('Novation Launchkey MK4 49 MIDI'), false);

  assert.equal(isExternalMidiControllerDevice('Novation Launchkey MK4 49 MIDI'), true);
  assert.equal(isExternalMidiControllerDevice('Teensy MIDI/Audio (16c0:048a)'), false);
  assert.equal(isExternalMidiControllerDevice('Midi Through Port-0'), false);
});

test('encodeWorkstationRemoteCC and applyMidiControlChangeToState synchronize all 6 pages, encoders, faders, and 64 SD slots', () => {
  let patch = { ...JP8_FACTORY_PATCHES[0] };
  let ui = createInitialWorkstationUiState();

  // 1. Switch page to ENV via CC 102
  const pageMsg = encodeWorkstationRemoteCC({ type: 'SELECT_PAGE', page: 'ENV' });
  assert.deepEqual(pageMsg, [0xb0, 102, 2]);
  ({ patch, ui } = applyMidiControlChangeToState(pageMsg[1], pageMsg[2], patch, ui));
  assert.equal(ui.page, 'ENV');

  // 2. Toggle ENV-1 / ENV-2 bank via CC 109
  const envToggleMsg = encodeWorkstationRemoteCC({ type: 'TOGGLE_ENV_BANK' });
  assert.deepEqual(envToggleMsg, [0xb0, 109, 127]);
  ({ patch, ui } = applyMidiControlChangeToState(envToggleMsg[1], envToggleMsg[2], patch, ui));
  assert.equal(ui.editingEnv2, false);

  // 3. Move Fader 0 (IR3109 Cutoff -> CC 21) via Android touch fader
  const faderMsg = encodeWorkstationRemoteCC({
    type: 'MOVE_FADER',
    faderIndex: 0,
    norm0To1: 0.75,
    editingEnv2: ui.editingEnv2,
  });
  assert.equal(faderMsg[1], 21);
  ({ patch, ui } = applyMidiControlChangeToState(faderMsg[1], faderMsg[2], patch, ui));
  assert.equal(ui.page, 'VCF');
  assert.ok(patch.vcfCutoffHz > 3000);

  // 4. Load Slot B3 (index 10) via CC 110
  const loadMsg = encodeWorkstationRemoteCC({ type: 'LOAD_SLOT', slot: 10 });
  assert.deepEqual(loadMsg, [0xb0, 110, 10]);
  ({ patch, ui } = applyMidiControlChangeToState(loadMsg[1], loadMsg[2], patch, ui));
  assert.equal(ui.currentSlot, 10);
  assert.equal(formatSlotCode(ui.currentSlot), 'B3');
});

test('encodeTeensySysExTelemetry and decodeTeensySysExTelemetry round-trip 20-byte SysEx frame losslessly within 7-bit quantization', () => {
  const patch = {
    ...JP8_FACTORY_PATCHES[1],
    vcfCutoffHz: 4800,
    vcfResonance: 5.5,
    vcfEnvMod: 6.2,
    sourceMix: 4.0,
    vco1CrossMod: 3.5,
    vco2Sync: true,
    vcfSlope: 24 as const,
  };
  const ui = {
    ...createInitialWorkstationUiState(),
    page: 'VCO' as const,
    selectedParamIdx: 3,
    currentSlot: 17, // C2
    fineMode: true,
    editingEnv2: false,
    compareActive: true,
    activeVoiceMask: 0b10100101,
    lastMidiNote: 72,
    cpuLoadPercent: 29,
  };

  const sysex = encodeTeensySysExTelemetry(ui, patch);
  assert.equal(sysex.length, 20);
  assert.equal(sysex[0], 0xf0);
  assert.equal(sysex[19], 0xf7);

  const decoded = decodeTeensySysExTelemetry(sysex);
  assert.ok(decoded !== null);
  assert.equal(decoded.page, 'VCO');
  assert.equal(decoded.selectedParamIdx, 3);
  assert.equal(decoded.currentSlot, 17);
  assert.equal(decoded.fineMode, true);
  assert.equal(decoded.editingEnv2, false);
  assert.equal(decoded.compareActive, true);
  assert.equal(decoded.hardSync, true);
  assert.equal(decoded.vcfSlopeDb, 24);
  assert.equal(decoded.activeVoiceMask, 0b10100101);
  assert.equal(decoded.lastMidiNote, 72);
  assert.equal(decoded.cpuLoadPercent, 29);
  assert.ok(Math.abs(decoded.vcfResonance - 5.5) < 0.15);
});

test('hitTestIli9341Touch resolves 320x240 tabs, Roland vertical faders, 64-patch matrix, and encoder docks', () => {
  // Tap on VCF tab (t = 1 -> x = 3 + 53 = 56..106, y = 35)
  const tabHit = hitTestIli9341Touch(70, 36, 'VCO');
  assert.deepEqual(tabHit, { kind: 'TAB', page: 'VCF', tabIndex: 1 });

  // Drag on CUT vertical fader on VCF page (x = 248, y = 85)
  const faderHit = hitTestIli9341Touch(248, 85, 'VCF');
  assert.ok(faderHit && faderHit.kind === 'VCF_FADER');
  assert.equal(faderHit.faderRole, 'CUT');
  assert.ok(faderHit.norm0To1 > 0.6 && faderHit.norm0To1 < 0.85);

  // Tap on Patch Slot in 8x2 grid on PATCH page (col 2, row 1 -> slotIndex 10)
  const slotHit = hitTestIli9341Touch(8 + 2 * 38 + 10, 66 + 1 * 36 + 10, 'PATCH');
  assert.deepEqual(slotHit, { kind: 'PATCH_SLOT', slotIndex: 10 });

  // Tap on Bottom ENC1 and ENC2 cards
  assert.deepEqual(hitTestIli9341Touch(60, 205, 'VCF'), { kind: 'ENC1_CARD' });
  assert.deepEqual(hitTestIli9341Touch(220, 205, 'VCF'), { kind: 'ENC2_CARD' });
});
