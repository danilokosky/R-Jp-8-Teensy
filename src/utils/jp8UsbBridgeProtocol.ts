import { JP8Patch, WaveformType } from './jp8DspMath';
import { JP8_FACTORY_PATCHES } from './jp8SchematicData';

export type JP8WorkstationPage = 'VCO' | 'VCF' | 'ENV' | 'MOD' | 'PATCH' | 'SYS';

export const JP8_PAGES_ORDER: JP8WorkstationPage[] = [
  'VCO',
  'VCF',
  'ENV',
  'MOD',
  'PATCH',
  'SYS',
];

export interface JP8WorkstationUiState {
  page: JP8WorkstationPage;
  selectedParamIdx: number;
  currentSlot: number; // 0..63 (A1..H8)
  fineMode: boolean;
  editingEnv2: boolean;
  compareActive: boolean;
  sdReady: boolean;
  autoShowcaseEnabled: boolean;
  activeVoiceMask: number; // 8-bit bitmask (bits 0..7 = voices 1..8)
  lastMidiNote: number;
  lastMovedCC: number;
  lastMovedVal: number;
  routedPacketCount: number;
  cpuLoadPercent: number;
  statusBanner: string;
  compuTuneDriftCents: number[]; // 8 voices V1..V8 residual drift
}

export type WorkstationRemoteCommand =
  | { type: 'SELECT_PAGE'; page: JP8WorkstationPage }
  | { type: 'SELECT_PARAM'; paramIndex: number }
  | { type: 'TURN_ENC1'; delta: number }
  | { type: 'TURN_ENC2'; delta: number }
  | { type: 'PRESS_ENC1' }
  | { type: 'PRESS_ENC2' }
  | { type: 'TOGGLE_COMPARE' }
  | { type: 'TOGGLE_ENV_BANK' }
  | { type: 'LOAD_SLOT'; slot: number }
  | { type: 'SAVE_SLOT'; slot: number }
  | { type: 'RUN_COMPU_TUNE' }
  | { type: 'SET_VCO1_WAVE'; waveIndex: number }
  | { type: 'SET_VCO2_WAVE'; waveIndex: number }
  | { type: 'SET_KEY_MODE'; modeIndex: number }
  | { type: 'SET_AUTO_SHOWCASE'; enabled: boolean }
  | { type: 'REQUEST_TELEMETRY_SYNC' }
  | { type: 'MOVE_FADER'; faderIndex: number; norm0To1: number; editingEnv2: boolean };

export interface DecodedTeensySysExTelemetry {
  page: JP8WorkstationPage;
  selectedParamIdx: number;
  currentSlot: number;
  fineMode: boolean;
  editingEnv2: boolean;
  compareActive: boolean;
  hardSync: boolean;
  vcfSlopeDb: 12 | 24;
  sdReady: boolean;
  activeVoiceMask: number;
  lastMidiNote: number;
  cpuLoadPercent: number;
  vcfCutoffHz: number;
  vcfResonance: number;
  vcfEnvMod: number;
  sourceMix: number; // 0..10
  vco1CrossMod: number; // 0..10
}

export interface RoutedMidiEventLog {
  id: string;
  timestampMs: number;
  sourceName: string;
  targetName: string;
  rawBytes: number[];
  kind: 'NOTE_ON' | 'NOTE_OFF' | 'CC' | 'PITCH_BEND' | 'PROGRAM_CHANGE' | 'SYSEX';
  channel: number;
  summary: string;
  jp8Mapping: string;
  autoSwitchedPage?: JP8WorkstationPage;
}

export type Ili9341TouchHit =
  | { kind: 'TAB'; page: JP8WorkstationPage; tabIndex: number }
  | { kind: 'VCF_FADER'; faderRole: 'HPF' | 'CUT' | 'RES' | 'MOD'; norm0To1: number }
  | { kind: 'ENV_FADER'; faderRole: 'ATK' | 'DEC' | 'SUS' | 'REL'; norm0To1: number }
  | { kind: 'MOD_FADER'; faderRole: 'LFO' | 'DLY' | 'GLD'; norm0To1: number }
  | { kind: 'VCO_SOURCE_MIX'; norm0To1: number }
  | { kind: 'VCO1_CARD' }
  | { kind: 'VCO2_CARD' }
  | { kind: 'PATCH_SLOT'; slotIndex: number }
  | { kind: 'ENC1_CARD' }
  | { kind: 'ENC2_CARD' }
  | { kind: 'COMPU_TUNE_VOICE'; voiceIndex: number };

const VCO1_WAVE_ORDER: WaveformType[] = [
  'triangle',
  'sawtooth',
  'pulse',
  'square',
];

const WAVE_ORDER: JP8Patch['vco2Wave'][] = [
  'triangle',
  'sawtooth',
  'pulse',
  'square',
  'noise',
];

const LFO_WAVE_ORDER: JP8Patch['lfoWave'][] = [
  'sine',
  'triangle',
  'sawtooth',
  'square',
  'random',
];

const KEY_MODE_ORDER: JP8Patch['keyAssignMode'][] = [
  'POLY1',
  'POLY2',
  'UNISON',
  'SOLO',
];

export function createInitialWorkstationUiState(): JP8WorkstationUiState {
  return {
    page: 'VCF',
    selectedParamIdx: 0,
    currentSlot: 0,
    fineMode: false,
    editingEnv2: true,
    compareActive: false,
    sdReady: true,
    autoShowcaseEnabled: false,
    activeVoiceMask: 0b00001111,
    lastMidiNote: 60,
    lastMovedCC: 21,
    lastMovedVal: 96,
    routedPacketCount: 0,
    cpuLoadPercent: 28.4,
    statusBanner: 'USB AUDIO 44.1KHZ + MIDI ONLINE',
    compuTuneDriftCents: [0.1, -0.1, 0.0, 0.1, -0.1, 0.1, 0.0, -0.1],
  };
}

export function formatSlotCode(slotIndex: number): string {
  const clamped = ((slotIndex % 64) + 64) % 64;
  const bank = String.fromCharCode(65 + Math.floor(clamped / 8));
  const num = (clamped % 8) + 1;
  return `${bank}${num}`;
}

/**
 * Identifies whether a USB Audio or USB MIDI device descriptor belongs to the Teensy 4.1
 */
export function isTeensy41UsbDevice(labelOrName: string): boolean {
  const norm = labelOrName.toLowerCase();
  return (
    norm.includes('teensy') ||
    norm.includes('16c0') ||
    norm.includes('048a') ||
    norm.includes('jp-8') ||
    norm.includes('jupiter-8')
  );
}

/**
 * Identifies whether a USB MIDI Input device is an external controller (e.g. Launchkey MK4)
 * that should be routed into the Teensy 4.1 via the Android USB Host Matrix.
 */
export function isExternalMidiControllerDevice(labelOrName: string): boolean {
  if (!labelOrName || isTeensy41UsbDevice(labelOrName)) return false;
  const norm = labelOrName.toLowerCase();
  if (norm.includes('midi through')) return false;
  return true;
}

/**
 * Encodes an Android App graphical UI action into a 3-byte USB MIDI Control Change message
 * matching the handleControlChange(cc 102..117 & Launchkey CCs) handler on the Teensy 4.1.
 */
export function encodeWorkstationRemoteCC(
  cmd: WorkstationRemoteCommand,
  midiChannel: number = 1
): [number, number, number] {
  const status = 0xb0 | ((Math.max(1, Math.min(16, midiChannel)) - 1) & 0x0f);
  const clamp7 = (v: number) => Math.max(0, Math.min(127, Math.round(v)));

  switch (cmd.type) {
    case 'SELECT_PAGE': {
      const idx = Math.max(0, JP8_PAGES_ORDER.indexOf(cmd.page));
      return [status, 102, clamp7(idx)];
    }
    case 'SELECT_PARAM':
      return [status, 103, clamp7(cmd.paramIndex)];
    case 'TURN_ENC1':
      return [status, 104, clamp7(64 + Math.max(-32, Math.min(32, cmd.delta)))];
    case 'TURN_ENC2':
      return [status, 105, clamp7(64 + Math.max(-32, Math.min(32, cmd.delta)))];
    case 'PRESS_ENC1':
      return [status, 106, 127];
    case 'PRESS_ENC2':
      return [status, 107, 127];
    case 'TOGGLE_COMPARE':
      return [status, 108, 127];
    case 'TOGGLE_ENV_BANK':
      return [status, 109, 127];
    case 'LOAD_SLOT':
      return [status, 110, clamp7(cmd.slot % 64)];
    case 'SAVE_SLOT':
      return [status, 111, clamp7(cmd.slot % 64)];
    case 'RUN_COMPU_TUNE':
      return [status, 112, 127];
    case 'SET_VCO1_WAVE':
      return [status, 113, clamp7(cmd.waveIndex % 5)];
    case 'SET_VCO2_WAVE':
      return [status, 114, clamp7(cmd.waveIndex % 5)];
    case 'SET_KEY_MODE':
      return [status, 115, clamp7(cmd.modeIndex % 4)];
    case 'SET_AUTO_SHOWCASE':
      return [status, 116, cmd.enabled ? 1 : 0];
    case 'REQUEST_TELEMETRY_SYNC':
      return [status, 117, 127];
    case 'MOVE_FADER': {
      const val7 = clamp7(cmd.norm0To1 * 127);
      // Faders F0..F7 map directly to Teensy Launchkey MK4 CCs:
      // 0: CUT (CC 21), 1: RES (CC 22), 2: ENV MOD (CC 23), 3: SOURCE MIX (CC 61)
      // 4..7: ENV-1 (CC 53..56) or ENV-2 (CC 57..60)
      const faderCCMap = cmd.editingEnv2
        ? [21, 22, 23, 61, 57, 58, 59, 60]
        : [21, 22, 23, 61, 53, 54, 55, 56];
      const cc = faderCCMap[Math.max(0, Math.min(7, cmd.faderIndex))];
      return [status, cc, val7];
    }
  }
}

/**
 * Encodes a 20-byte Teensy 4.1 USB MIDI SysEx telemetry frame:
 * [0xF0, 0x7D, 'J', 'P', '8', 0x01, page, paramIdx, slot, flags, vMaskLo, vMaskHi, note, cpu, cut7, res7, env7, mix7, xmod7, 0xF7]
 */
export function encodeTeensySysExTelemetry(
  ui: JP8WorkstationUiState,
  patch: JP8Patch
): Uint8Array {
  const pageIdx = Math.max(0, JP8_PAGES_ORDER.indexOf(ui.page));
  const cutNorm = Math.max(
    0,
    Math.min(1, Math.log2(Math.max(30, patch.vcfCutoffHz) / 30) / 9.3)
  );
  const cut7 = Math.round(cutNorm * 127) & 0x7f;
  const res7 = Math.round(Math.max(0, Math.min(10, patch.vcfResonance)) * 12.7) & 0x7f;
  const env7 = Math.round(Math.max(0, Math.min(10, patch.vcfEnvMod)) * 12.7) & 0x7f;
  const mix7 = Math.round(Math.max(0, Math.min(10, patch.sourceMix)) * 12.7) & 0x7f;
  const xmod7 = Math.round(Math.max(0, Math.min(10, patch.vco1CrossMod)) * 12.7) & 0x7f;
  const cpu7 = Math.round(Math.max(0, Math.min(127, ui.cpuLoadPercent))) & 0x7f;

  let flags7 = 0;
  if (ui.fineMode) flags7 |= 1 << 0;
  if (ui.editingEnv2) flags7 |= 1 << 1;
  if (ui.compareActive) flags7 |= 1 << 2;
  if (patch.vco2Sync) flags7 |= 1 << 3;
  if (patch.vcfSlope === 24) flags7 |= 1 << 4;
  if (ui.sdReady) flags7 |= 1 << 5;

  return new Uint8Array([
    0xf0,
    0x7d,
    0x4a, // 'J'
    0x50, // 'P'
    0x38, // '8'
    0x01,
    pageIdx & 0x7f,
    ui.selectedParamIdx & 0x7f,
    ui.currentSlot & 0x3f,
    flags7 & 0x7f,
    ui.activeVoiceMask & 0x0f,
    (ui.activeVoiceMask >> 4) & 0x0f,
    ui.lastMidiNote & 0x7f,
    cpu7,
    cut7,
    res7,
    env7,
    mix7,
    xmod7,
    0xf7,
  ]);
}

/**
 * Decodes a 20-byte Teensy 4.1 USB MIDI SysEx telemetry packet received by the Android App
 */
export function decodeTeensySysExTelemetry(
  bytes: ArrayLike<number>
): DecodedTeensySysExTelemetry | null {
  if (!bytes || bytes.length < 20) return null;
  if (
    bytes[0] !== 0xf0 ||
    bytes[1] !== 0x7d ||
    bytes[2] !== 0x4a ||
    bytes[3] !== 0x50 ||
    bytes[4] !== 0x38 ||
    bytes[5] !== 0x01 ||
    bytes[19] !== 0xf7
  ) {
    return null;
  }

  const pageIdx = bytes[6] % 6;
  const selectedParamIdx = bytes[7] & 0x7f;
  const currentSlot = bytes[8] & 0x3f;
  const flags7 = bytes[9] & 0x7f;
  const vMask = (bytes[10] & 0x0f) | ((bytes[11] & 0x0f) << 4);
  const lastMidiNote = bytes[12] & 0x7f;
  const cpuLoadPercent = bytes[13] & 0x7f;
  const cut7 = bytes[14] & 0x7f;
  const res7 = bytes[15] & 0x7f;
  const env7 = bytes[16] & 0x7f;
  const mix7 = bytes[17] & 0x7f;
  const xmod7 = bytes[18] & 0x7f;

  const vcfCutoffHz = Math.round(30 * Math.pow(2, (cut7 / 127) * 9.3));
  const vcfResonance = Number(((res7 / 127) * 10).toFixed(2));
  const vcfEnvMod = Number(((env7 / 127) * 10).toFixed(2));
  const sourceMix = Number(((mix7 / 127) * 10).toFixed(2));
  const vco1CrossMod = Number(((xmod7 / 127) * 10).toFixed(2));

  return {
    page: JP8_PAGES_ORDER[pageIdx],
    selectedParamIdx,
    currentSlot,
    fineMode: (flags7 & (1 << 0)) !== 0,
    editingEnv2: (flags7 & (1 << 1)) !== 0,
    compareActive: (flags7 & (1 << 2)) !== 0,
    hardSync: (flags7 & (1 << 3)) !== 0,
    vcfSlopeDb: (flags7 & (1 << 4)) !== 0 ? 24 : 12,
    sdReady: (flags7 & (1 << 5)) !== 0,
    activeVoiceMask: vMask,
    lastMidiNote,
    cpuLoadPercent,
    vcfCutoffHz,
    vcfResonance,
    vcfEnvMod,
    sourceMix,
    vco1CrossMod,
  };
}

/**
 * Applies a MIDI Control Change (both Launchkey MK4 CCs and Android Remote CCs 102..117)
 * to a JP8Patch + JP8WorkstationUiState, returning the updated pair.
 */
export function applyMidiControlChangeToState(
  cc: number,
  val: number,
  patch: JP8Patch,
  ui: JP8WorkstationUiState
): { patch: JP8Patch; ui: JP8WorkstationUiState; description: string } {
  const clampedVal = Math.max(0, Math.min(127, Math.round(val)));
  const norm = clampedVal / 127;
  const nextPatch: JP8Patch = { ...patch };
  const nextUi: JP8WorkstationUiState = {
    ...ui,
    lastMovedCC: cc,
    lastMovedVal: clampedVal,
    routedPacketCount: ui.routedPacketCount + 1,
  };
  let description = `CC ${cc} -> ${clampedVal}`;

  // Android App Remote Workstation CCs (102..117)
  if (cc >= 102 && cc <= 117) {
    switch (cc) {
      case 102: {
        const page = JP8_PAGES_ORDER[clampedVal % 6];
        nextUi.page = page;
        nextUi.selectedParamIdx = 0;
        description = `Página -> ${page}`;
        nextUi.statusBanner = `PAGE: ${page}`;
        break;
      }
      case 103: {
        const count = getParamCountForPage(nextUi.page);
        nextUi.selectedParamIdx = clampedVal % count;
        description = `ENC1 Param -> #${nextUi.selectedParamIdx + 1}`;
        break;
      }
      case 104: {
        const delta = clampedVal - 64;
        if (nextUi.page === 'PATCH') {
          nextUi.currentSlot = (nextUi.currentSlot + delta + 64) % 64;
          description = `Slot -> ${formatSlotCode(nextUi.currentSlot)}`;
        } else {
          const count = getParamCountForPage(nextUi.page);
          nextUi.selectedParamIdx = (nextUi.selectedParamIdx + delta + count) % count;
          description = `ENC1 -> ${getActiveParamLabel(nextUi.page, nextUi.selectedParamIdx)}`;
        }
        break;
      }
      case 105: {
        const delta = clampedVal - 64;
        const stepped = applyEncoder2ValueStep(nextPatch, nextUi, delta);
        Object.assign(nextPatch, stepped.patch);
        Object.assign(nextUi, stepped.ui);
        description = `ENC2 (${nextUi.fineMode ? 'FINE' : 'COARSE'}) ${delta > 0 ? '+' : ''}${delta}`;
        break;
      }
      case 106: {
        if (nextUi.page === 'PATCH') {
          const preset = JP8_FACTORY_PATCHES[nextUi.currentSlot % JP8_FACTORY_PATCHES.length];
          Object.assign(nextPatch, preset, {
            name: `${formatSlotCode(nextUi.currentSlot)}: ${preset.name}`,
          });
          nextUi.statusBanner = `SD SLOT ${formatSlotCode(nextUi.currentSlot)} LOADED`;
          description = `LOAD ${formatSlotCode(nextUi.currentSlot)}`;
        } else if (nextUi.page === 'SYS' && nextUi.selectedParamIdx === 0) {
          nextUi.compuTuneDriftCents = [0.0, 0.0, 0.1, 0.0, -0.1, 0.0, 0.0, 0.0];
          nextUi.statusBanner = 'COMPU-TUNE 14-BIT OK';
          description = 'COMPU-TUNE 14-BIT OK';
        } else if (nextUi.page === 'ENV') {
          nextUi.editingEnv2 = !nextUi.editingEnv2;
          description = `ENV -> ${nextUi.editingEnv2 ? 'ENV-2' : 'ENV-1'}`;
        } else {
          const count = getParamCountForPage(nextUi.page);
          if (count > 4) {
            nextUi.selectedParamIdx = nextUi.selectedParamIdx < 4 ? 4 : 0;
          }
          description = 'Sub-página A/B';
        }
        break;
      }
      case 107: {
        if (nextUi.page === 'PATCH') {
          nextUi.statusBanner = `SAVED TO SD [${formatSlotCode(nextUi.currentSlot)}]`;
          description = `SAVE ${formatSlotCode(nextUi.currentSlot)}`;
        } else {
          nextUi.fineMode = !nextUi.fineMode;
          description = `Modo ENC2 -> ${nextUi.fineMode ? 'FINE' : 'COARSE'}`;
        }
        break;
      }
      case 108:
        nextUi.compareActive = !nextUi.compareActive;
        nextUi.statusBanner = nextUi.compareActive ? 'COMPARE: ORIGINAL SD' : 'COMPARE: EDITED';
        description = `COMPARE ${nextUi.compareActive ? 'ON' : 'OFF'}`;
        break;
      case 109:
        nextUi.editingEnv2 = !nextUi.editingEnv2;
        nextUi.page = 'ENV';
        nextUi.statusBanner = nextUi.editingEnv2 ? 'FADERS -> ENV-2 (VCA)' : 'FADERS -> ENV-1 (VCF)';
        description = `Faders -> ${nextUi.editingEnv2 ? 'ENV-2' : 'ENV-1'}`;
        break;
      case 110: {
        nextUi.currentSlot = clampedVal % 64;
        const preset = JP8_FACTORY_PATCHES[nextUi.currentSlot % JP8_FACTORY_PATCHES.length];
        Object.assign(nextPatch, preset);
        nextUi.statusBanner = `SD SLOT ${formatSlotCode(nextUi.currentSlot)} LOADED`;
        description = `Slot ${formatSlotCode(nextUi.currentSlot)} Carregado`;
        break;
      }
      case 111: {
        nextUi.currentSlot = clampedVal % 64;
        nextUi.statusBanner = `SAVED TO SD [${formatSlotCode(nextUi.currentSlot)}]`;
        description = `Slot ${formatSlotCode(nextUi.currentSlot)} Salvo no SD`;
        break;
      }
      case 112:
        nextUi.compuTuneDriftCents = [0.0, 0.1, 0.0, -0.1, 0.0, 0.0, 0.1, 0.0];
        nextUi.page = 'SYS';
        nextUi.statusBanner = 'COMPU-TUNE 14-BIT OK';
        description = 'COMPU-TUNE 14-Bit Concluído';
        break;
      case 113:
        nextPatch.vco1Wave = VCO1_WAVE_ORDER[clampedVal % VCO1_WAVE_ORDER.length];
        nextUi.page = 'VCO';
        description = `VCO-1 Wave -> ${nextPatch.vco1Wave.toUpperCase()}`;
        break;
      case 114:
        nextPatch.vco2Wave = WAVE_ORDER[clampedVal % 5];
        nextUi.page = 'VCO';
        description = `VCO-2 Wave -> ${nextPatch.vco2Wave.toUpperCase()}`;
        break;
      case 115:
        nextPatch.keyAssignMode = KEY_MODE_ORDER[clampedVal % 4];
        nextUi.page = 'MOD';
        description = `Key Assign -> ${nextPatch.keyAssignMode}`;
        break;
      case 116:
        nextUi.autoShowcaseEnabled = clampedVal > 0;
        nextUi.statusBanner = nextUi.autoShowcaseEnabled ? 'AUTO-SHOWCASE DEMO ON' : 'MANUAL USB CONTROL';
        description = `Auto-Demo ${nextUi.autoShowcaseEnabled ? 'ON' : 'OFF'}`;
        break;
      case 117:
        description = 'Sync Telemetria USB SysEx';
        break;
    }
    return { patch: nextPatch, ui: nextUi, description };
  }

  // Standard Launchkey MK4 & Performance CCs
  switch (cc) {
    case 21:
    case 74: {
      nextPatch.vcfCutoffHz = Math.round(30 * Math.pow(2, norm * 9.2));
      nextUi.page = 'VCF';
      description = `IR3109 Cutoff -> ${nextPatch.vcfCutoffHz} Hz`;
      break;
    }
    case 22:
    case 71: {
      nextPatch.vcfResonance = Number((norm * 10).toFixed(2));
      nextUi.page = 'VCF';
      description = `IR3109 Resonance -> ${nextPatch.vcfResonance}`;
      break;
    }
    case 23: {
      nextPatch.vcfEnvMod = Number((norm * 10).toFixed(2));
      nextUi.page = 'VCF';
      description = `VCF Env Mod -> ${nextPatch.vcfEnvMod}`;
      break;
    }
    case 24: {
      nextPatch.vco1CrossMod = Number((norm * 10).toFixed(2));
      nextUi.page = 'VCO';
      description = `VCO Cross-Mod -> ${nextPatch.vco1CrossMod}`;
      break;
    }
    case 25: {
      nextPatch.vco2Fine = Math.round((norm - 0.5) * 100);
      nextUi.page = 'VCO';
      description = `VCO-2 Fine -> ${nextPatch.vco2Fine}c`;
      break;
    }
    case 26: {
      nextPatch.vco1Pw = Number((0.05 + norm * 0.9).toFixed(2));
      nextUi.page = 'VCO';
      description = `VCO-1 PW -> ${Math.round(nextPatch.vco1Pw * 100)}%`;
      break;
    }
    case 27: {
      nextPatch.hpfCutoffHz = Math.round(20 * Math.pow(2, norm * 6.2));
      nextUi.page = 'VCF';
      description = `HPF Cutoff -> ${nextPatch.hpfCutoffHz} Hz`;
      break;
    }
    case 28:
    case 1: {
      nextPatch.lfoRateHz = Number((0.1 + norm * 25).toFixed(2));
      nextUi.page = 'MOD';
      description = `LFO Rate -> ${nextPatch.lfoRateHz} Hz`;
      break;
    }
    case 5: {
      nextPatch.portamentoMs = Math.round(norm * 1500);
      nextUi.page = 'MOD';
      description = `Portamento -> ${nextPatch.portamentoMs} ms`;
      break;
    }
    case 61:
    case 7: {
      nextPatch.sourceMix = Number((norm * 10).toFixed(2));
      nextUi.page = 'VCO';
      description = `Source Mix -> ${Math.round(norm * 100)}% VCO-2`;
      break;
    }
    case 53:
      nextPatch.env1AttackMs = Math.max(1, Math.round(norm * 1800));
      nextUi.editingEnv2 = false;
      nextUi.page = 'ENV';
      description = `ENV-1 Attack -> ${nextPatch.env1AttackMs} ms`;
      break;
    case 54:
      nextPatch.env1DecayMs = Math.max(10, Math.round(norm * 2500));
      nextUi.editingEnv2 = false;
      nextUi.page = 'ENV';
      description = `ENV-1 Decay -> ${nextPatch.env1DecayMs} ms`;
      break;
    case 55:
      nextPatch.env1Sustain = Number(norm.toFixed(2));
      nextUi.editingEnv2 = false;
      nextUi.page = 'ENV';
      description = `ENV-1 Sustain -> ${Math.round(norm * 100)}%`;
      break;
    case 56:
      nextPatch.env1ReleaseMs = Math.max(10, Math.round(norm * 3000));
      nextUi.editingEnv2 = false;
      nextUi.page = 'ENV';
      description = `ENV-1 Release -> ${nextPatch.env1ReleaseMs} ms`;
      break;
    case 57:
    case 73:
      nextPatch.env2AttackMs = Math.max(1, Math.round(norm * 1800));
      nextUi.editingEnv2 = true;
      nextUi.page = 'ENV';
      description = `ENV-2 Attack -> ${nextPatch.env2AttackMs} ms`;
      break;
    case 58:
      nextPatch.env2DecayMs = Math.max(10, Math.round(norm * 2500));
      nextUi.editingEnv2 = true;
      nextUi.page = 'ENV';
      description = `ENV-2 Decay -> ${nextPatch.env2DecayMs} ms`;
      break;
    case 59:
      nextPatch.env2Sustain = Number(norm.toFixed(2));
      nextUi.editingEnv2 = true;
      nextUi.page = 'ENV';
      description = `ENV-2 Sustain -> ${Math.round(norm * 100)}%`;
      break;
    case 60:
    case 72:
      nextPatch.env2ReleaseMs = Math.max(10, Math.round(norm * 3000));
      nextUi.editingEnv2 = true;
      nextUi.page = 'ENV';
      description = `ENV-2 Release -> ${nextPatch.env2ReleaseMs} ms`;
      break;
    case 80:
      nextPatch.vco2Sync = clampedVal >= 64;
      nextUi.page = 'VCO';
      description = `Hard Sync -> ${nextPatch.vco2Sync ? 'ON' : 'OFF'}`;
      break;
    case 81:
      nextPatch.vcfSlope = clampedVal >= 64 ? 24 : 12;
      nextUi.page = 'VCF';
      description = `IR3109 Slope -> -${nextPatch.vcfSlope}dB`;
      break;
    case 82:
      nextUi.compuTuneDriftCents = [0.0, 0.1, 0.0, -0.1, 0.0, 0.0, 0.1, 0.0];
      nextUi.page = 'SYS';
      nextUi.statusBanner = 'COMPU-TUNE 14-BIT OK';
      description = 'COMPU-TUNE 14-Bit OK';
      break;
  }

  nextUi.statusBanner = description.toUpperCase().slice(0, 34);
  return { patch: nextPatch, ui: nextUi, description };
}

export function getParamCountForPage(page: JP8WorkstationPage): number {
  switch (page) {
    case 'VCO':
      return 8;
    case 'VCF':
      return 8;
    case 'ENV':
      return 6;
    case 'MOD':
      return 8;
    case 'PATCH':
      return 1;
    case 'SYS':
      return 4;
  }
}

export function getActiveParamLabel(page: JP8WorkstationPage, idx: number): string {
  const labels: Record<JP8WorkstationPage, string[]> = {
    VCO: [
      'VCO1 WAVE',
      'VCO1 RANGE',
      'VCO1 PW',
      'X-MOD DEPTH',
      'VCO2 WAVE',
      'VCO2 RANGE',
      'VCO2 FINE',
      'HARD SYNC',
    ],
    VCF: [
      'IR3109 CUTOFF',
      'RESONANCE',
      'VCF ENV MOD',
      'HPF CUTOFF',
      'VCF SLOPE',
      'ENV POLARITY',
      'VCF ENV SRC',
      'KEY FOLLOW',
    ],
    ENV: [
      'ENV ATTACK',
      'ENV DECAY',
      'ENV SUSTAIN',
      'ENV RELEASE',
      'ENV KEY FOL',
      'SOURCE MIX',
    ],
    MOD: [
      'LFO WAVE',
      'LFO RATE',
      'LFO DELAY',
      'VCF LFO MOD',
      'KEY ASSIGN',
      'UNISON DETUNE',
      'PORTAMENTO',
      'BEND RANGE',
    ],
    PATCH: ['PATCH SLOT'],
    SYS: ['COMPU-TUNE', 'FADER MODE', 'MIDI CHANNEL', 'MASTER VCA'],
  };
  const list = labels[page];
  return list[((idx % list.length) + list.length) % list.length];
}

export function formatActiveParamValue(
  patch: JP8Patch,
  ui: JP8WorkstationUiState
): string {
  const idx = ui.selectedParamIdx % getParamCountForPage(ui.page);
  switch (ui.page) {
    case 'VCO':
      switch (idx) {
        case 0:
          return patch.vco1Wave.toUpperCase().slice(0, 6);
        case 1:
          return `${patch.vco1Range}'`;
        case 2:
          return `${Math.round(patch.vco1Pw * 100)}%`;
        case 3:
          return patch.vco1CrossMod.toFixed(2);
        case 4:
          return patch.vco2Wave.toUpperCase().slice(0, 6);
        case 5:
          return `${patch.vco2Range}'`;
        case 6:
          return `${patch.vco2Fine >= 0 ? '+' : ''}${patch.vco2Fine.toFixed(1)}c`;
        case 7:
          return patch.vco2Sync ? 'ON' : 'OFF';
      }
      break;
    case 'VCF':
      switch (idx) {
        case 0:
          return `${Math.round(patch.vcfCutoffHz)} Hz`;
        case 1:
          return patch.vcfResonance.toFixed(2);
        case 2:
          return patch.vcfEnvMod.toFixed(2);
        case 3:
          return `${Math.round(patch.hpfCutoffHz)} Hz`;
        case 4:
          return `-${patch.vcfSlope} dB`;
        case 5:
          return patch.vcfEnvPolarity >= 0 ? 'NORM (+)' : 'INV (-)';
        case 6:
          return patch.vcfEnvSource;
        case 7:
          return `${Math.round(patch.vcfKeyFollow * 100)}%`;
      }
      break;
    case 'ENV': {
      const att = ui.editingEnv2 ? patch.env2AttackMs : patch.env1AttackMs;
      const dec = ui.editingEnv2 ? patch.env2DecayMs : patch.env1DecayMs;
      const sus = ui.editingEnv2 ? patch.env2Sustain : patch.env1Sustain;
      const rel = ui.editingEnv2 ? patch.env2ReleaseMs : patch.env1ReleaseMs;
      const kf = ui.editingEnv2 ? patch.env2KeyFollow : patch.env1KeyFollow;
      switch (idx) {
        case 0:
          return `${Math.round(att)} ms`;
        case 1:
          return `${Math.round(dec)} ms`;
        case 2:
          return `${Math.round(sus * 100)}%`;
        case 3:
          return `${Math.round(rel)} ms`;
        case 4:
          return kf ? 'ON' : 'OFF';
        case 5:
          return `${Math.round(patch.sourceMix * 10)}%`;
      }
      break;
    }
    case 'MOD':
      switch (idx) {
        case 0:
          return patch.lfoWave.toUpperCase().slice(0, 6);
        case 1:
          return `${patch.lfoRateHz.toFixed(2)} Hz`;
        case 2:
          return `${(patch.lfoDelayMs / 1000).toFixed(2)} s`;
        case 3:
          return patch.vcfLfoMod.toFixed(2);
        case 4:
          return patch.keyAssignMode;
        case 5:
          return `${patch.unisonDetuneCents.toFixed(1)}c`;
        case 6:
          return `${Math.round(patch.portamentoMs)} ms`;
        case 7:
          return '+/-2 ST';
      }
      break;
    case 'PATCH':
      return `SD [${formatSlotCode(ui.currentSlot)}]`;
    case 'SYS':
      switch (idx) {
        case 0:
          return 'PUSH ENC1';
        case 1:
          return 'CATCH';
        case 2:
          return 'OMNI';
        case 3:
          return `${Math.round(patch.vcaLevel * 10)}%`;
      }
      break;
  }
  return '--';
}

export function applyEncoder2ValueStep(
  patch: JP8Patch,
  ui: JP8WorkstationUiState,
  delta: number
): { patch: JP8Patch; ui: JP8WorkstationUiState } {
  const nextPatch: JP8Patch = { ...patch };
  const nextUi: JP8WorkstationUiState = { ...ui };
  const fineScale = ui.fineMode ? 0.2 : 1.0;
  const idx = ui.selectedParamIdx % getParamCountForPage(ui.page);
  const ranges: JP8Patch['vco1Range'][] = [16, 8, 4, 2];

  switch (ui.page) {
    case 'VCO':
      switch (idx) {
        case 0: {
          const cur = Math.max(0, VCO1_WAVE_ORDER.indexOf(nextPatch.vco1Wave));
          nextPatch.vco1Wave = VCO1_WAVE_ORDER[(cur + delta + VCO1_WAVE_ORDER.length) % VCO1_WAVE_ORDER.length];
          break;
        }
        case 1: {
          const cur = Math.max(0, ranges.indexOf(nextPatch.vco1Range));
          nextPatch.vco1Range = ranges[Math.max(0, Math.min(3, cur + delta))];
          break;
        }
        case 2:
          nextPatch.vco1Pw = Math.max(
            0.05,
            Math.min(0.95, Number((nextPatch.vco1Pw + delta * 0.03 * fineScale).toFixed(3)))
          );
          break;
        case 3:
          nextPatch.vco1CrossMod = Math.max(
            0,
            Math.min(10, Number((nextPatch.vco1CrossMod + delta * 0.4 * fineScale).toFixed(2)))
          );
          break;
        case 4: {
          const cur = Math.max(0, WAVE_ORDER.indexOf(nextPatch.vco2Wave));
          nextPatch.vco2Wave = WAVE_ORDER[(cur + delta + 5) % 5];
          break;
        }
        case 5: {
          const cur = Math.max(0, ranges.indexOf(nextPatch.vco2Range));
          nextPatch.vco2Range = ranges[Math.max(0, Math.min(3, cur + delta))];
          break;
        }
        case 6:
          nextPatch.vco2Fine = Math.max(
            -50,
            Math.min(50, Number((nextPatch.vco2Fine + delta * (ui.fineMode ? 0.5 : 2)).toFixed(1)))
          );
          break;
        case 7:
          nextPatch.vco2Sync = delta > 0;
          break;
      }
      break;

    case 'VCF':
      switch (idx) {
        case 0: {
          const step = ui.fineMode ? 10 : Math.max(20, nextPatch.vcfCutoffHz * 0.06);
          nextPatch.vcfCutoffHz = Math.max(
            25,
            Math.min(18000, Math.round(nextPatch.vcfCutoffHz + delta * step))
          );
          break;
        }
        case 1:
          nextPatch.vcfResonance = Math.max(
            0,
            Math.min(10, Number((nextPatch.vcfResonance + delta * 0.3 * fineScale).toFixed(2)))
          );
          break;
        case 2:
          nextPatch.vcfEnvMod = Math.max(
            0,
            Math.min(10, Number((nextPatch.vcfEnvMod + delta * 0.3 * fineScale).toFixed(2)))
          );
          break;
        case 3:
          nextPatch.hpfCutoffHz = Math.max(
            20,
            Math.min(1500, Math.round(nextPatch.hpfCutoffHz + delta * (ui.fineMode ? 5 : 35)))
          );
          break;
        case 4:
          nextPatch.vcfSlope = delta > 0 ? 24 : 12;
          break;
        case 5:
          nextPatch.vcfEnvPolarity = delta > 0 ? 1 : -1;
          break;
        case 6:
          nextPatch.vcfEnvSource = delta > 0 ? 'ENV2' : 'ENV1';
          break;
        case 7:
          nextPatch.vcfKeyFollow = Math.max(
            0,
            Math.min(1.2, Number((nextPatch.vcfKeyFollow + delta * 0.08 * fineScale).toFixed(2)))
          );
          break;
      }
      break;

    case 'ENV':
      if (ui.editingEnv2) {
        switch (idx) {
          case 0:
            nextPatch.env2AttackMs = Math.max(1, Math.min(3000, nextPatch.env2AttackMs + delta * 35 * fineScale));
            break;
          case 1:
            nextPatch.env2DecayMs = Math.max(10, Math.min(5000, nextPatch.env2DecayMs + delta * 50 * fineScale));
            break;
          case 2:
            nextPatch.env2Sustain = Math.max(0, Math.min(1, Number((nextPatch.env2Sustain + delta * 0.05 * fineScale).toFixed(2))));
            break;
          case 3:
            nextPatch.env2ReleaseMs = Math.max(10, Math.min(5000, nextPatch.env2ReleaseMs + delta * 50 * fineScale));
            break;
          case 4:
            nextPatch.env2KeyFollow = delta > 0;
            break;
          case 5:
            nextPatch.sourceMix = Math.max(0, Math.min(10, Number((nextPatch.sourceMix + delta * 0.5 * fineScale).toFixed(2))));
            break;
        }
      } else {
        switch (idx) {
          case 0:
            nextPatch.env1AttackMs = Math.max(1, Math.min(3000, nextPatch.env1AttackMs + delta * 35 * fineScale));
            break;
          case 1:
            nextPatch.env1DecayMs = Math.max(10, Math.min(5000, nextPatch.env1DecayMs + delta * 50 * fineScale));
            break;
          case 2:
            nextPatch.env1Sustain = Math.max(0, Math.min(1, Number((nextPatch.env1Sustain + delta * 0.05 * fineScale).toFixed(2))));
            break;
          case 3:
            nextPatch.env1ReleaseMs = Math.max(10, Math.min(5000, nextPatch.env1ReleaseMs + delta * 50 * fineScale));
            break;
          case 4:
            nextPatch.env1KeyFollow = delta > 0;
            break;
          case 5:
            nextPatch.sourceMix = Math.max(0, Math.min(10, Number((nextPatch.sourceMix + delta * 0.5 * fineScale).toFixed(2))));
            break;
        }
      }
      break;

    case 'MOD':
      switch (idx) {
        case 0: {
          const cur = Math.max(0, LFO_WAVE_ORDER.indexOf(nextPatch.lfoWave));
          nextPatch.lfoWave = LFO_WAVE_ORDER[(cur + delta + 5) % 5];
          break;
        }
        case 1:
          nextPatch.lfoRateHz = Math.max(0.05, Math.min(40, Number((nextPatch.lfoRateHz + delta * 0.5 * fineScale).toFixed(2))));
          break;
        case 2:
          nextPatch.lfoDelayMs = Math.max(0, Math.min(3000, Math.round(nextPatch.lfoDelayMs + delta * 100 * fineScale)));
          break;
        case 3:
          nextPatch.vcfLfoMod = Math.max(0, Math.min(10, Number((nextPatch.vcfLfoMod + delta * 0.3 * fineScale).toFixed(2))));
          break;
        case 4: {
          const cur = Math.max(0, KEY_MODE_ORDER.indexOf(nextPatch.keyAssignMode));
          nextPatch.keyAssignMode = KEY_MODE_ORDER[(cur + delta + 4) % 4];
          break;
        }
        case 5:
          nextPatch.unisonDetuneCents = Math.max(0, Math.min(50, Number((nextPatch.unisonDetuneCents + delta * 2 * fineScale).toFixed(1))));
          break;
        case 6:
          nextPatch.portamentoMs = Math.max(0, Math.min(1500, Math.round(nextPatch.portamentoMs + delta * 40 * fineScale)));
          break;
      }
      break;

    case 'PATCH':
      nextUi.currentSlot = (nextUi.currentSlot + delta * 8 + 64) % 64;
      break;

    case 'SYS':
      if (idx === 3) {
        nextPatch.vcaLevel = Math.max(0.5, Math.min(10, Number((nextPatch.vcaLevel + delta * 0.5 * fineScale).toFixed(2))));
      }
      break;
  }

  return { patch: nextPatch, ui: nextUi };
}

/**
 * Hit-tests a pointer/touch interaction in the 320x240 ILI9341 coordinate system
 * (matching drawJupiterDashboard in main.cpp pixel-for-pixel!).
 */
export function hitTestIli9341Touch(
  x320: number,
  y240: number,
  currentPage: JP8WorkstationPage
): Ili9341TouchHit | null {
  const x = Math.max(0, Math.min(319, x320));
  const y = Math.max(0, Math.min(239, y240));

  // 1. 6 Section Tabs Bar (y = 28..47)
  if (y >= 28 && y <= 47) {
    for (let t = 0; t < 6; t++) {
      const tx = 3 + t * 53;
      if (x >= tx && x <= tx + 50) {
        return { kind: 'TAB', page: JP8_PAGES_ORDER[t], tabIndex: t };
      }
    }
  }

  // 2. Bottom Dual-Encoder Cards (y = 177..239)
  if (y >= 177 && y <= 239) {
    if (x >= 3 && x <= 158) {
      return { kind: 'ENC1_CARD' };
    }
    if (x >= 162 && x <= 317) {
      return { kind: 'ENC2_CARD' };
    }
  }

  // 3. Center Contextual Viewport (y = 48..175)
  if (y >= 48 && y <= 175) {
    if (currentPage === 'VCF') {
      // 4 Vertical Faders on right side (x = 218, 242, 266, 290; w = 20, y = 60..156)
      const faderX = [218, 242, 266, 290];
      const roles: ('HPF' | 'CUT' | 'RES' | 'MOD')[] = ['HPF', 'CUT', 'RES', 'MOD'];
      for (let i = 0; i < 4; i++) {
        if (x >= faderX[i] - 2 && x <= faderX[i] + 22 && y >= 56 && y <= 162) {
          const norm = Math.max(0, Math.min(1, 1 - (y - 62) / 92));
          return { kind: 'VCF_FADER', faderRole: roles[i], norm0To1: Number(norm.toFixed(3)) };
        }
      }
    } else if (currentPage === 'ENV') {
      // 4 Vertical Faders on right side (ATK, DEC, SUS, REL)
      const faderX = [218, 242, 266, 290];
      const roles: ('ATK' | 'DEC' | 'SUS' | 'REL')[] = ['ATK', 'DEC', 'SUS', 'REL'];
      for (let i = 0; i < 4; i++) {
        if (x >= faderX[i] - 2 && x <= faderX[i] + 22 && y >= 56 && y <= 162) {
          const norm = Math.max(0, Math.min(1, 1 - (y - 62) / 92));
          return { kind: 'ENV_FADER', faderRole: roles[i], norm0To1: Number(norm.toFixed(3)) };
        }
      }
    } else if (currentPage === 'VCO') {
      // Source Mix horizontal slider (x = 88..232, y = 146..166)
      if (y >= 146 && y <= 168 && x >= 82 && x <= 238) {
        const norm = Math.max(0, Math.min(1, (x - 88) / 144));
        return { kind: 'VCO_SOURCE_MIX', norm0To1: Number(norm.toFixed(3)) };
      }
      if (y >= 54 && y <= 145) {
        if (x >= 8 && x <= 156) return { kind: 'VCO1_CARD' };
        if (x >= 164 && x <= 312) return { kind: 'VCO2_CARD' };
      }
    } else if (currentPage === 'MOD') {
      const faderX = [218, 250, 282];
      const roles: ('LFO' | 'DLY' | 'GLD')[] = ['LFO', 'DLY', 'GLD'];
      for (let i = 0; i < 3; i++) {
        if (x >= faderX[i] - 2 && x <= faderX[i] + 28 && y >= 56 && y <= 162) {
          const norm = Math.max(0, Math.min(1, 1 - (y - 62) / 92));
          return { kind: 'MOD_FADER', faderRole: roles[i], norm0To1: Number(norm.toFixed(3)) };
        }
      }
    } else if (currentPage === 'PATCH') {
      // 8x2 Patch Matrix (bx = 8 + c * 38, by = 66 + r * 36, w = 35, h = 30)
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 8; c++) {
          const bx = 8 + c * 38;
          const by = 66 + r * 36;
          if (x >= bx && x <= bx + 35 && y >= by && y <= by + 30) {
            return { kind: 'PATCH_SLOT', slotIndex: r * 8 + c };
          }
        }
      }
    } else if (currentPage === 'SYS') {
      // 8 Voice Compu-Tune columns (bx = 10 + v * 38, by = 66..138)
      for (let v = 0; v < 8; v++) {
        const bx = 10 + v * 38;
        if (x >= bx && x <= bx + 34 && y >= 66 && y <= 138) {
          return { kind: 'COMPU_TUNE_VOICE', voiceIndex: v };
        }
      }
    }
  }

  return null;
}
