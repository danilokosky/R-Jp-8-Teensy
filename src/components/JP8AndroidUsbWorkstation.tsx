import React, { useCallback, useEffect, useRef, useState } from 'react';
import { JP8Patch } from '../utils/jp8DspMath';
import { JP8_FACTORY_PATCHES } from '../utils/jp8SchematicData';
import { jp8AudioEngine } from '../utils/jp8AudioEngine';
import {
  applyEncoder2ValueStep,
  applyMidiControlChangeToState,
  createInitialWorkstationUiState,
  decodeTeensySysExTelemetry,
  encodeWorkstationRemoteCC,
  formatActiveParamValue,
  formatSlotCode,
  getActiveParamLabel,
  getParamCountForPage,
  hitTestIli9341Touch,
  isExternalMidiControllerDevice,
  isTeensy41UsbDevice,
  JP8_PAGES_ORDER,
  JP8WorkstationPage,
  JP8WorkstationUiState,
  RoutedMidiEventLog,
  WorkstationRemoteCommand,
} from '../utils/jp8UsbBridgeProtocol';
import { JP8NativeAndroidApkStudio } from './JP8NativeAndroidApkStudio';
import {
  Activity,
  Cable,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Headphones,
  Layers,
  Monitor,
  Music,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Usb,
  Volume2,
  Waves,
} from 'lucide-react';

interface JP8AndroidUsbWorkstationProps {
  patch: JP8Patch;
  onChangePatch: (next: JP8Patch) => void;
}

interface UsbAudioDeviceOption {
  deviceId: string;
  label: string;
  isTeensy: boolean;
}

interface UsbMidiPortOption {
  id: string;
  name: string;
  manufacturer: string;
  isTeensy: boolean;
  isExternalController: boolean;
}

const KEYBOARD_NOTES: { midi: number; label: string; isBlack: boolean }[] = [
  { midi: 48, label: 'C3', isBlack: false },
  { midi: 49, label: 'C#3', isBlack: true },
  { midi: 50, label: 'D3', isBlack: false },
  { midi: 51, label: 'D#3', isBlack: true },
  { midi: 52, label: 'E3', isBlack: false },
  { midi: 53, label: 'F3', isBlack: false },
  { midi: 54, label: 'F#3', isBlack: true },
  { midi: 55, label: 'G3', isBlack: false },
  { midi: 56, label: 'G#3', isBlack: true },
  { midi: 57, label: 'A3', isBlack: false },
  { midi: 58, label: 'A#3', isBlack: true },
  { midi: 59, label: 'B3', isBlack: false },
  { midi: 60, label: 'C4', isBlack: false },
];

export const JP8AndroidUsbWorkstation: React.FC<JP8AndroidUsbWorkstationProps> = ({
  patch,
  onChangePatch,
}) => {
  const [uiState, setUiState] = useState<JP8WorkstationUiState>(() =>
    createInitialWorkstationUiState()
  );
  const [connectionMode, setConnectionMode] = useState<'USB_HARDWARE' | 'LOOPBACK_DSP'>(
    'LOOPBACK_DSP'
  );
  const [usbStatusText, setUsbStatusText] = useState<string>(
    'Modo Loopback DSP + Emulador USB Composto (Teensy 4.1 44.1kHz + MIDI Ativo)'
  );

  // Discovered USB Audio & USB MIDI Devices (Android OTG / WebAudio / WebMIDI)
  const [audioInputs, setAudioInputs] = useState<UsbAudioDeviceOption[]>([
    {
      deviceId: 'virtual-teensy41-usb-audio',
      label: 'Teensy 4.1 USB Audio Interface (44.1 kHz Estéreo PCM 16-Bit)',
      isTeensy: true,
    },
  ]);
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<string>(
    'virtual-teensy41-usb-audio'
  );
  const [midiInputs, setMidiInputs] = useState<UsbMidiPortOption[]>([
    {
      id: 'virtual-launchkey-mk4',
      name: 'Novation Launchkey MK4 49 USB MIDI',
      manufacturer: 'Focusrite-Novation',
      isTeensy: false,
      isExternalController: true,
    },
    {
      id: 'virtual-teensy-midi-in',
      name: 'Teensy MIDI/Audio (16C0:048A) Telemetry IN',
      manufacturer: 'PJRC Teensy 4.1',
      isTeensy: true,
      isExternalController: false,
    },
  ]);
  const [midiOutputs, setMidiOutputs] = useState<UsbMidiPortOption[]>([
    {
      id: 'virtual-teensy-midi-out',
      name: 'Teensy MIDI/Audio (16C0:048A) Synth OUT',
      manufacturer: 'PJRC Teensy 4.1',
      isTeensy: true,
      isExternalController: false,
    },
  ]);
  const [selectedControllerInId, setSelectedControllerInId] = useState<string>(
    'virtual-launchkey-mk4'
  );
  const [selectedTeensyOutId, setSelectedTeensyOutId] = useState<string>(
    'virtual-teensy-midi-out'
  );
  const [midiThruEnabled, setMidiThruEnabled] = useState<boolean>(true);
  const [midiChannelFilter, setMidiChannelFilter] = useState<number>(0); // 0 = OMNI

  // DAW USB Digital Audio Output Monitor State
  const [usbAudioMonitorActive, setUsbAudioMonitorActive] = useState<boolean>(false);
  const [usbMonitorGain, setUsbMonitorGain] = useState<number>(0.85);
  const [vuLeftDb, setVuLeftDb] = useState<number>(-48);
  const [vuRightDb, setVuRightDb] = useState<number>(-48);
  const [peakHoldDb, setPeakHoldDb] = useState<number>(-48);
  const [heldNotes, setHeldNotes] = useState<number[]>([]);
  const [routedLogs, setRoutedLogs] = useState<RoutedMidiEventLog[]>([
    {
      id: 'init-1',
      timestampMs: Date.now(),
      sourceName: 'App Android USB Host',
      targetName: 'Teensy 4.1 (USB_MIDI_AUDIO_SERIAL)',
      rawBytes: [0xb0, 117, 127],
      kind: 'CC',
      channel: 1,
      summary: 'CC 117 -> 127 (Sync Inicial)',
      jp8Mapping: 'Handshake Telemetria SysEx 320x240 + Áudio USB 44.1kHz',
    },
  ]);

  // Refs for Canvas & WebMIDI / WebAudio
  const iliCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dawScopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midiAccessRef = useRef<MIDIAccess | null>(null);
  const usbAudioStreamRef = useRef<MediaStream | null>(null);
  const usbAudioCtxRef = useRef<AudioContext | null>(null);
  const usbAnalyserRef = useRef<AnalyserNode | null>(null);
  const isPointerDraggingCanvasRef = useRef<boolean>(false);
  const scopePhaseRef = useRef<number>(0);
  const patchRef = useRef<JP8Patch>(patch);
  const uiStateRef = useRef<JP8WorkstationUiState>(uiState);

  useEffect(() => {
    patchRef.current = patch;
    jp8AudioEngine.updatePatch(patch);
  }, [patch]);

  useEffect(() => {
    uiStateRef.current = uiState;
  }, [uiState]);

  const appendMidiLog = useCallback(
    (entry: Omit<RoutedMidiEventLog, 'id' | 'timestampMs'>) => {
      setRoutedLogs((prev) => [
        {
          ...entry,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestampMs: Date.now(),
        },
        ...prev.slice(0, 19),
      ]);
    },
    []
  );

  // Send raw MIDI bytes to physical Teensy 4.1 USB MIDI output if connected
  const sendRawBytesToTeensyUsb = useCallback(
    (bytes: number[]) => {
      const access = midiAccessRef.current;
      if (!access) return;
      const outPort = access.outputs.get(selectedTeensyOutId);
      if (outPort) {
        try {
          outPort.send(bytes);
        } catch {
          // Ignore transient WebMIDI port error
        }
      }
    },
    [selectedTeensyOutId]
  );

  // Dispatch a workstation graphical remote command from Android App -> Teensy 4.1
  const dispatchWorkstationCommand = useCallback(
    (cmd: WorkstationRemoteCommand, sourceLabel: string = 'Tela Gráfica Android 1:1') => {
      const rawCC = encodeWorkstationRemoteCC(cmd, 1);
      sendRawBytesToTeensyUsb(rawCC);

      const { patch: nextPatch, ui: nextUi, description } = applyMidiControlChangeToState(
        rawCC[1],
        rawCC[2],
        patchRef.current,
        uiStateRef.current
      );
      patchRef.current = nextPatch;
      uiStateRef.current = nextUi;
      onChangePatch(nextPatch);
      setUiState(nextUi);

      appendMidiLog({
        sourceName: sourceLabel,
        targetName: 'Teensy 4.1 USB MIDI',
        rawBytes: rawCC,
        kind: 'CC',
        channel: 1,
        summary: `0x${rawCC[0].toString(16).toUpperCase()} CC ${rawCC[1]} = ${rawCC[2]}`,
        jp8Mapping: description,
        autoSwitchedPage: nextUi.page,
      });
    },
    [appendMidiLog, onChangePatch, sendRawBytesToTeensyUsb]
  );

  // Scan real USB Audio & WebMIDI devices on Android OTG / Desktop
  const handleScanUsbDevices = useCallback(async () => {
    let foundRealTeensy = false;

    // 1. Enumerate USB Audio Input Interfaces (Teensy 4.1 USB_MIDI_AUDIO_SERIAL)
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const audioInList: UsbAudioDeviceOption[] = devices
          .filter((d) => d.kind === 'audioinput')
          .map((d, idx) => {
            const label =
              d.label || `Interface de Áudio USB #${idx + 1} (${d.deviceId.slice(0, 6)})`;
            const isTeensy = isTeensy41UsbDevice(label);
            if (isTeensy) foundRealTeensy = true;
            return {
              deviceId: d.deviceId,
              label,
              isTeensy,
            };
          });

        const mergedAudio: UsbAudioDeviceOption[] = [
          {
            deviceId: 'virtual-teensy41-usb-audio',
            label: 'Teensy 4.1 USB Audio Interface (44.1 kHz Estéreo PCM · Loopback DSP)',
            isTeensy: true,
          },
          ...audioInList.filter((d) => d.deviceId !== 'virtual-teensy41-usb-audio'),
        ];
        setAudioInputs(mergedAudio);

        const realTeensyAudio = audioInList.find((d) => d.isTeensy);
        if (realTeensyAudio) {
          setSelectedAudioDeviceId(realTeensyAudio.deviceId);
        }
      } catch {
        // Fallback to virtual USB Audio device
      }
    }

    // 2. Request WebMIDI Access (with SysEx support for 320x240 telemetry sync)
    if (navigator.requestMIDIAccess) {
      try {
        const access = await navigator.requestMIDIAccess({ sysex: true });
        midiAccessRef.current = access;

        const inPorts: UsbMidiPortOption[] = [];
        access.inputs.forEach((port) => {
          const name = port.name || 'USB MIDI Input';
          const isTeensy = isTeensy41UsbDevice(name);
          if (isTeensy) foundRealTeensy = true;
          inPorts.push({
            id: port.id,
            name,
            manufacturer: port.manufacturer || 'USB Host OTG',
            isTeensy,
            isExternalController: isExternalMidiControllerDevice(name),
          });
        });

        const outPorts: UsbMidiPortOption[] = [];
        access.outputs.forEach((port) => {
          const name = port.name || 'USB MIDI Output';
          const isTeensy = isTeensy41UsbDevice(name);
          if (isTeensy) foundRealTeensy = true;
          outPorts.push({
            id: port.id,
            name,
            manufacturer: port.manufacturer || 'USB Host OTG',
            isTeensy,
            isExternalController: isExternalMidiControllerDevice(name),
          });
        });

        if (inPorts.length > 0) {
          setMidiInputs([
            ...inPorts,
            {
              id: 'virtual-launchkey-mk4',
              name: 'Novation Launchkey MK4 49 (Virtual OTG Controller)',
              manufacturer: 'Focusrite-Novation',
              isTeensy: false,
              isExternalController: true,
            },
          ]);
          const extCtrl = inPorts.find((p) => p.isExternalController);
          if (extCtrl) setSelectedControllerInId(extCtrl.id);
        }

        if (outPorts.length > 0) {
          setMidiOutputs([
            ...outPorts,
            {
              id: 'virtual-teensy-midi-out',
              name: 'Teensy MIDI/Audio (16C0:048A) Loopback Synth',
              manufacturer: 'PJRC Teensy 4.1',
              isTeensy: true,
              isExternalController: false,
            },
          ]);
          const teensyOut = outPorts.find((p) => p.isTeensy) || outPorts[0];
          if (teensyOut) setSelectedTeensyOutId(teensyOut.id);
        }
      } catch {
        // WebMIDI not permitted or unavailable in container; Loopback remains active
      }
    }

    if (foundRealTeensy) {
      setConnectionMode('USB_HARDWARE');
      setUsbStatusText(
        'Teensy 4.1 Físico Detectado via USB OTG (Audio 44.1 kHz Estéreo + USB MIDI Ativos!)'
      );
    } else {
      setConnectionMode('LOOPBACK_DSP');
      setUsbStatusText(
        'Barramento USB Verificado · Operando com Motor DSP Loopback 44.1 kHz + Roteador MIDI Ativo'
      );
    }
  }, []);

  // Attach WebMIDI Input Listeners (External USB Controller -> Teensy 4.1 & Teensy SysEx Telemetry -> Android UI)
  useEffect(() => {
    const access = midiAccessRef.current;
    if (!access) return;

    const handleMidiMessage = (portName: string, isFromTeensy: boolean) => (ev: MIDIMessageEvent) => {
      if (!ev.data || ev.data.length === 0) return;
      const bytes = Array.from(ev.data);

      // 1. Check if this is a 20-byte Teensy 4.1 SysEx Telemetry Packet (0xF0 0x7D 'J' 'P' '8' 0x01 ... 0xF7)
      if (bytes[0] === 0xf0) {
        const telemetry = decodeTeensySysExTelemetry(bytes);
        if (telemetry) {
          setUiState((prev) => ({
            ...prev,
            page: telemetry.page,
            selectedParamIdx: telemetry.selectedParamIdx,
            currentSlot: telemetry.currentSlot,
            fineMode: telemetry.fineMode,
            editingEnv2: telemetry.editingEnv2,
            compareActive: telemetry.compareActive,
            sdReady: telemetry.sdReady,
            activeVoiceMask: telemetry.activeVoiceMask,
            lastMidiNote: telemetry.lastMidiNote,
            cpuLoadPercent: telemetry.cpuLoadPercent,
            statusBanner: 'TEENSY 4.1 SYSEX SYNC OK',
          }));
        }
        return;
      }

      // 2. If message comes from External USB MIDI Controller (e.g. Launchkey MK4), route via USB MIDI Thru to Teensy 4.1!
      if (!isFromTeensy && midiThruEnabled) {
        const status = bytes[0];
        const cmdNibble = status & 0xf0;
        const channel = (status & 0x0f) + 1;
        if (midiChannelFilter !== 0 && channel !== midiChannelFilter && channel !== 10) {
          return;
        }

        // Forward raw bytes immediately to Teensy 4.1 USB MIDI Output
        sendRawBytesToTeensyUsb(bytes);

        if (cmdNibble === 0x90 && bytes[2] > 0) {
          const note = bytes[1];
          const vel = bytes[2];
          if (usbAudioMonitorActive) {
            jp8AudioEngine.noteOn(note, patchRef.current);
          }
          setUiState((prev) => ({
            ...prev,
            lastMidiNote: note,
            activeVoiceMask: ((prev.activeVoiceMask << 1) | 1) & 0xff || 0x01,
            routedPacketCount: prev.routedPacketCount + 1,
            statusBanner: `USB NOTE ${note} VEL ${vel}`,
          }));
          appendMidiLog({
            sourceName: portName,
            targetName: 'Teensy 4.1 USB MIDI',
            rawBytes: bytes,
            kind: 'NOTE_ON',
            channel,
            summary: `Note On ${note} (Vel ${vel})`,
            jp8Mapping: `Disparo Polifônico 8 Vozes (Ch ${channel})`,
          });
        } else if (cmdNibble === 0x80 || (cmdNibble === 0x90 && bytes[2] === 0)) {
          const note = bytes[1];
          jp8AudioEngine.noteOff(note, patchRef.current);
          setUiState((prev) => ({
            ...prev,
            routedPacketCount: prev.routedPacketCount + 1,
          }));
          appendMidiLog({
            sourceName: portName,
            targetName: 'Teensy 4.1 USB MIDI',
            rawBytes: bytes,
            kind: 'NOTE_OFF',
            channel,
            summary: `Note Off ${note}`,
            jp8Mapping: `Release Envelope IR3R01`,
          });
        } else if (cmdNibble === 0xb0) {
          const cc = bytes[1];
          const val = bytes[2];
          const { patch: nextPatch, ui: nextUi, description } =
            applyMidiControlChangeToState(cc, val, patchRef.current, uiStateRef.current);
          patchRef.current = nextPatch;
          uiStateRef.current = nextUi;
          onChangePatch(nextPatch);
          setUiState(nextUi);
          appendMidiLog({
            sourceName: portName,
            targetName: 'Teensy 4.1 USB MIDI',
            rawBytes: bytes,
            kind: 'CC',
            channel,
            summary: `CC ${cc} = ${val}`,
            jp8Mapping: description,
            autoSwitchedPage: nextUi.page,
          });
        }
      }
    };

    access.inputs.forEach((port) => {
      const name = port.name || 'USB MIDI In';
      const isTeensy = isTeensy41UsbDevice(name);
      if (isTeensy || port.id === selectedControllerInId) {
        port.onmidimessage = handleMidiMessage(name, isTeensy);
      } else {
        port.onmidimessage = null;
      }
    });

    return () => {
      access.inputs.forEach((port) => {
        port.onmidimessage = null;
      });
    };
  }, [
    appendMidiLog,
    midiChannelFilter,
    midiThruEnabled,
    onChangePatch,
    selectedControllerInId,
    sendRawBytesToTeensyUsb,
    usbAudioMonitorActive,
  ]);

  // Toggle DAW USB Digital Audio Output Monitoring (44.1 kHz Stereo PCM)
  const handleToggleUsbAudioMonitor = async () => {
    if (usbAudioMonitorActive) {
      setUsbAudioMonitorActive(false);
      jp8AudioEngine.stopAll();
      setHeldNotes([]);
      if (usbAudioStreamRef.current) {
        usbAudioStreamRef.current.getTracks().forEach((t) => t.stop());
        usbAudioStreamRef.current = null;
      }
      if (usbAudioCtxRef.current) {
        await usbAudioCtxRef.current.close().catch(() => {});
        usbAudioCtxRef.current = null;
      }
      setVuLeftDb(-48);
      setVuRightDb(-48);
      return;
    }

    // Start built-in DSP engine & optionally capture physical Teensy 4.1 USB Audio Interface
    await jp8AudioEngine.resume();
    if (
      selectedAudioDeviceId !== 'virtual-teensy41-usb-audio' &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: { exact: selectedAudioDeviceId },
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 2,
            sampleRate: 44100,
          },
        });
        const ctx = new AudioContext({ sampleRate: 44100 });
        const src = ctx.createMediaStreamSource(stream);
        const gain = ctx.createGain();
        gain.gain.value = usbMonitorGain;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(gain);
        gain.connect(analyser);
        analyser.connect(ctx.destination);

        usbAudioStreamRef.current = stream;
        usbAudioCtxRef.current = ctx;
        usbAnalyserRef.current = analyser;
      } catch {
        // Fallback cleanly to internal DSP loopback analyzer
      }
    }

    setUsbAudioMonitorActive(true);
    setUiState((prev) => ({
      ...prev,
      statusBanner: 'DAW USB AUDIO 44.1KHZ MONITOR ON',
    }));
  };

  // Trigger Note On / Off from Virtual Android Keyboard or Controller Test Bench
  const triggerUsbNoteOn = useCallback(
    (midiNote: number, velocity: number = 118, sourceLabel: string = 'App Android Touch Keys') => {
      const raw = [0x90, midiNote & 0x7f, velocity & 0x7f];
      sendRawBytesToTeensyUsb(raw);
      jp8AudioEngine.noteOn(midiNote, patchRef.current);

      setHeldNotes((prev) => (prev.includes(midiNote) ? prev : [...prev, midiNote]));
      setUiState((prev) => {
        const bit = 1 << (midiNote % 8);
        return {
          ...prev,
          lastMidiNote: midiNote,
          activeVoiceMask: prev.activeVoiceMask | bit,
          routedPacketCount: prev.routedPacketCount + 1,
          statusBanner: `MIDI NOTE ${midiNote} VEL ${velocity}`,
        };
      });

      appendMidiLog({
        sourceName: sourceLabel,
        targetName: 'Teensy 4.1 USB MIDI',
        rawBytes: raw,
        kind: 'NOTE_ON',
        channel: 1,
        summary: `Note On ${midiNote} (Vel ${velocity})`,
        jp8Mapping: `Voz #${(midiNote % 8) + 1} Acionada via USB`,
      });
    },
    [appendMidiLog, sendRawBytesToTeensyUsb]
  );

  const triggerUsbNoteOff = useCallback(
    (midiNote: number, sourceLabel: string = 'App Android Touch Keys') => {
      const raw = [0x80, midiNote & 0x7f, 0];
      sendRawBytesToTeensyUsb(raw);
      jp8AudioEngine.noteOff(midiNote, patchRef.current);

      setHeldNotes((prev) => prev.filter((n) => n !== midiNote));
      setUiState((prev) => {
        const bit = 1 << (midiNote % 8);
        const nextMask = prev.activeVoiceMask & ~bit;
        return {
          ...prev,
          activeVoiceMask: nextMask,
          routedPacketCount: prev.routedPacketCount + 1,
        };
      });

      appendMidiLog({
        sourceName: sourceLabel,
        targetName: 'Teensy 4.1 USB MIDI',
        rawBytes: raw,
        kind: 'NOTE_OFF',
        channel: 1,
        summary: `Note Off ${midiNote}`,
        jp8Mapping: `Release Voz #${(midiNote % 8) + 1}`,
      });
    },
    [appendMidiLog, sendRawBytesToTeensyUsb]
  );

  // Trigger a polyphonic Roland Jupiter-8 Brass Chord test over USB
  const handleTriggerDemoChord = async () => {
    await jp8AudioEngine.resume();
    if (!usbAudioMonitorActive) {
      setUsbAudioMonitorActive(true);
    }
    const chord = [48, 55, 60, 64, 67]; // C Major 9 Brass
    chord.forEach((n, idx) => {
      triggerUsbNoteOn(n, 120 - idx * 3, 'Roteador USB Launchkey MK4');
    });
    window.setTimeout(() => {
      chord.forEach((n) => triggerUsbNoteOff(n, 'Roteador USB Launchkey MK4'));
    }, 1100);
  };

  // Interactive Pointer/Touch Handler on the 320x240 ILI9341 Canvas
  const handleCanvasPointerInteraction = useCallback(
    (clientX: number, clientY: number, isClickStart: boolean) => {
      const canvas = iliCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x320 = Math.round(((clientX - rect.left) / rect.width) * 320);
      const y240 = Math.round(((clientY - rect.top) / rect.height) * 240);
      const hit = hitTestIli9341Touch(x320, y240, uiStateRef.current.page);
      if (!hit) return;

      if (hit.kind === 'TAB' && isClickStart) {
        dispatchWorkstationCommand({ type: 'SELECT_PAGE', page: hit.page });
      } else if (hit.kind === 'VCF_FADER') {
        if (hit.faderRole === 'HPF') {
          const rawCC = [0xb0, 27, Math.round(hit.norm0To1 * 127)];
          sendRawBytesToTeensyUsb(rawCC);
          const res = applyMidiControlChangeToState(
            27,
            rawCC[2],
            patchRef.current,
            uiStateRef.current
          );
          onChangePatch(res.patch);
          setUiState(res.ui);
        } else {
          const fIdx = hit.faderRole === 'CUT' ? 0 : hit.faderRole === 'RES' ? 1 : 2;
          dispatchWorkstationCommand({
            type: 'MOVE_FADER',
            faderIndex: fIdx,
            norm0To1: hit.norm0To1,
            editingEnv2: uiStateRef.current.editingEnv2,
          });
        }
      } else if (hit.kind === 'ENV_FADER') {
        const fIdx =
          hit.faderRole === 'ATK'
            ? 4
            : hit.faderRole === 'DEC'
              ? 5
              : hit.faderRole === 'SUS'
                ? 6
                : 7;
        dispatchWorkstationCommand({
          type: 'MOVE_FADER',
          faderIndex: fIdx,
          norm0To1: hit.norm0To1,
          editingEnv2: uiStateRef.current.editingEnv2,
        });
      } else if (hit.kind === 'VCO_SOURCE_MIX') {
        dispatchWorkstationCommand({
          type: 'MOVE_FADER',
          faderIndex: 3,
          norm0To1: hit.norm0To1,
          editingEnv2: uiStateRef.current.editingEnv2,
        });
      } else if (hit.kind === 'MOD_FADER') {
        const cc = hit.faderRole === 'LFO' ? 28 : hit.faderRole === 'DLY' ? 1 : 5;
        const val7 = Math.round(hit.norm0To1 * 127);
        sendRawBytesToTeensyUsb([0xb0, cc, val7]);
        const res = applyMidiControlChangeToState(
          cc,
          val7,
          patchRef.current,
          uiStateRef.current
        );
        onChangePatch(res.patch);
        setUiState(res.ui);
      } else if (hit.kind === 'PATCH_SLOT' && isClickStart) {
        const baseBankSlot = Math.floor(uiStateRef.current.currentSlot / 16) * 16;
        dispatchWorkstationCommand({
          type: 'LOAD_SLOT',
          slot: baseBankSlot + hit.slotIndex,
        });
      } else if (hit.kind === 'ENC1_CARD' && isClickStart) {
        dispatchWorkstationCommand({ type: 'TURN_ENC1', delta: 1 });
      } else if (hit.kind === 'ENC2_CARD' && isClickStart) {
        dispatchWorkstationCommand({ type: 'PRESS_ENC2' });
      } else if (hit.kind === 'VCO1_CARD' && isClickStart) {
        const waves = ['triangle', 'sawtooth', 'pulse', 'square', 'noise'];
        const nextIdx = (waves.indexOf(patchRef.current.vco1Wave) + 1) % 5;
        dispatchWorkstationCommand({ type: 'SET_VCO1_WAVE', waveIndex: nextIdx });
      } else if (hit.kind === 'VCO2_CARD' && isClickStart) {
        const waves = ['triangle', 'sawtooth', 'pulse', 'square', 'noise'];
        const nextIdx = (waves.indexOf(patchRef.current.vco2Wave) + 1) % 5;
        dispatchWorkstationCommand({ type: 'SET_VCO2_WAVE', waveIndex: nextIdx });
      } else if (hit.kind === 'COMPU_TUNE_VOICE' && isClickStart) {
        dispatchWorkstationCommand({ type: 'RUN_COMPU_TUNE' });
      }
    },
    [dispatchWorkstationCommand, onChangePatch, sendRawBytesToTeensyUsb]
  );

  // Render 1:1 Pixel-Accurate 320x240 ILI9341 Framebuffer + DAW USB Audio Scope & FFT at 30 FPS
  useEffect(() => {
    let animId = 0;
    const timeBuf = new Float32Array(256);
    const freqBuf = new Uint8Array(128);

    const drawRolandFaderOnCanvas = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      norm0To1: number,
      label: string,
      fillCol: string
    ) => {
      const clamped = Math.max(0, Math.min(1, norm0To1));
      ctx.fillStyle = '#080808';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#303030';
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.fillStyle = '#181C18';
      ctx.fillRect(x + Math.floor(w / 2), y + 3, 1, h - 6);

      ctx.fillStyle = '#888C88';
      for (let tick = 1; tick <= 4; tick++) {
        const ty = y + Math.floor((h * tick) / 5);
        ctx.fillRect(x + 2, ty, 3, 1);
        ctx.fillRect(x + w - 5, ty, 3, 1);
      }

      const innerH = h - 8;
      const barH = Math.round(clamped * innerH);
      const capY = y + 4 + (innerH - barH);
      if (barH > 0) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(x + 4, capY, w - 8, barH);
      }

      const ky = Math.max(y + 2, Math.min(y + h - 7, capY - 3));
      ctx.fillStyle = '#FF6400';
      ctx.fillRect(x + 1, ky, w - 2, 6);
      ctx.fillStyle = '#FFFCE8';
      ctx.fillRect(x + 2, ky + 2, w - 4, 1);

      ctx.fillStyle = '#FFFCE8';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.fillText(label, x + Math.max(0, Math.floor((w - label.length * 5) / 2)), y + h + 9);
    };

    const drawWaveIconOnCanvas = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      wave: string,
      col: string
    ) => {
      ctx.fillStyle = '#080808';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#303030';
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      const midY = y + h / 2;
      const topY = y + 5;
      const botY = y + h - 5;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();

      if (wave === 'sawtooth') {
        ctx.moveTo(x + 4, botY);
        ctx.lineTo(x + w / 2, topY);
        ctx.lineTo(x + w / 2, botY);
        ctx.lineTo(x + w - 4, topY);
        ctx.lineTo(x + w - 4, botY);
      } else if (wave === 'square' || wave === 'pulse') {
        const split = wave === 'pulse' ? x + w / 3 : x + w / 2;
        ctx.moveTo(x + 4, topY);
        ctx.lineTo(split, topY);
        ctx.lineTo(split, botY);
        ctx.lineTo(x + w - 4, botY);
      } else if (wave === 'triangle') {
        ctx.moveTo(x + 4, midY);
        ctx.lineTo(x + w / 4, topY);
        ctx.lineTo(x + (3 * w) / 4, botY);
        ctx.lineTo(x + w - 4, midY);
      } else {
        for (let i = 4; i < w - 4; i += 3) {
          const hBar = ((i * 37) % (h - 10)) + 3;
          ctx.moveTo(x + i, midY - hBar / 2);
          ctx.lineTo(x + i, midY + hBar / 2);
        }
      }
      ctx.stroke();
    };

    const renderFrame = () => {
      scopePhaseRef.current = (scopePhaseRef.current + 1) % 256;
      const p = patchRef.current;
      const ui = uiStateRef.current;

      // 1. Sample Real Audio from USB Audio / DSP Engine
      const activeAnalyser = usbAnalyserRef.current || jp8AudioEngine.getAnalyser();
      let rmsSum = 0;
      let peakAbs = 0;
      if (activeAnalyser && (usbAudioMonitorActive || heldNotes.length > 0)) {
        activeAnalyser.getFloatTimeDomainData(timeBuf);
        activeAnalyser.getByteFrequencyData(freqBuf);
        for (let i = 0; i < timeBuf.length; i++) {
          const s = timeBuf[i];
          rmsSum += s * s;
          if (Math.abs(s) > peakAbs) peakAbs = Math.abs(s);
        }
      } else {
        // Deterministic Jupiter-8 waveform synthesis preview when idle or monitoring
        const fNorm = Math.max(0.015, Math.min(0.18, p.vcfCutoffHz / 22050));
        const activeSignal = usbAudioMonitorActive || heldNotes.length > 0 ? 0.55 : 0.18;
        for (let i = 0; i < timeBuf.length; i++) {
          const ph = (i + scopePhaseRef.current * 2) * fNorm;
          const saw = 2 * (ph - Math.floor(ph + 0.5));
          const sub = Math.sin(ph * Math.PI * 2) * (1 + p.vcfResonance * 0.08);
          const s = (saw * 0.6 + sub * 0.4) * activeSignal;
          timeBuf[i] = s;
          rmsSum += s * s;
          if (Math.abs(s) > peakAbs) peakAbs = Math.abs(s);
        }
        for (let b = 0; b < freqBuf.length; b++) {
          const binRatio = b / freqBuf.length;
          const cutRatio = Math.min(0.95, Math.log2(Math.max(30, p.vcfCutoffHz) / 30) / 9.3);
          const resBump =
            Math.exp(-Math.pow((binRatio - cutRatio) / 0.08, 2)) * p.vcfResonance * 14;
          const rolloff =
            binRatio <= cutRatio
              ? 165 - binRatio * 45
              : Math.max(8, 165 - (binRatio - cutRatio) * (p.vcfSlope === 24 ? 360 : 210));
          freqBuf[b] = Math.max(
            4,
            Math.min(255, Math.round((rolloff + resBump) * (activeSignal / 0.55)))
          );
        }
      }

      const rms = Math.sqrt(rmsSum / timeBuf.length);
      const dbL = Math.max(-48, Math.min(0, Math.round(20 * Math.log10(Math.max(0.004, rms * 1.35)))));
      const dbR = Math.max(-48, Math.min(0, Math.round(20 * Math.log10(Math.max(0.004, rms * 1.28)))));
      const dbPeak = Math.max(-48, Math.min(0, Math.round(20 * Math.log10(Math.max(0.004, peakAbs)))));
      setVuLeftDb(dbL);
      setVuRightDb(dbR);
      setPeakHoldDb((prev) => Math.max(dbPeak, prev - 0.5));

      // 2. Render 320x240 ILI9341 Framebuffer Replica (drawJupiterDashboard 1:1)
      const canvas = iliCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#080808';
          ctx.fillRect(0, 0, 320, 240);

          // HEADER BAR (y = 0..27)
          ctx.fillStyle = '#101418';
          ctx.fillRect(0, 0, 320, 27);
          ctx.fillStyle = '#FF6400';
          ctx.fillRect(0, 0, 320, 2);
          ctx.fillRect(0, 27, 320, 1);

          // Red 7-Segment LED Slot Box (A1..H8)
          const slotCode = formatSlotCode(ui.currentSlot);
          ctx.fillStyle = '#240000';
          ctx.fillRect(4, 4, 32, 20);
          ctx.strokeStyle = '#FF0000';
          ctx.lineWidth = 1;
          ctx.strokeRect(4.5, 4.5, 31, 19);
          ctx.fillStyle = '#FF2020';
          ctx.font = 'bold 14px "JetBrains Mono", monospace';
          ctx.fillText(slotCode, 9, 19);

          // Patch Name + Telemetry line
          ctx.fillStyle = '#FFFCE8';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.fillText(
            `${p.name}${ui.compareActive ? ' [CMP]' : ''}`.slice(0, 22),
            40,
            13
          );
          ctx.fillStyle = '#00FFFF';
          ctx.font = '8px "JetBrains Mono", monospace';
          ctx.fillText(
            `NOTE:${ui.lastMidiNote} USB:${ui.routedPacketCount % 1000} CPU:${Math.round(ui.cpuLoadPercent)}%`,
            40,
            23
          );

          // 8 Voice LEDs (1..8)
          for (let v = 0; v < 8; v++) {
            const lit = (ui.activeVoiceMask & (1 << v)) !== 0;
            const vx = 222 + v * 12;
            ctx.fillStyle = lit ? '#FF6400' : '#080808';
            ctx.fillRect(vx, 5, 10, 17);
            ctx.strokeStyle = lit ? '#FFFCE8' : '#303030';
            ctx.strokeRect(vx + 0.5, 5.5, 9, 16);
            ctx.fillStyle = lit ? '#000000' : '#888C88';
            ctx.font = 'bold 8px "JetBrains Mono", monospace';
            ctx.fillText(String(v + 1), vx + 2, 16);
          }

          // 6 SECTION TABS BAR (y = 29..46)
          for (let t = 0; t < 6; t++) {
            const pgName = JP8_PAGES_ORDER[t];
            const active = ui.page === pgName;
            const x = 3 + t * 53;
            ctx.fillStyle = active ? '#FF6400' : '#101418';
            ctx.fillRect(x, 30, 50, 16);
            ctx.strokeStyle = active ? '#FFFCE8' : '#303030';
            ctx.strokeRect(x + 0.5, 30.5, 49, 15);
            ctx.fillStyle = active ? '#000000' : '#FFFCE8';
            ctx.font = 'bold 9px "JetBrains Mono", monospace';
            const textW = pgName.length * 5.5;
            ctx.fillText(pgName, x + (50 - textW) / 2, 41);
          }

          // CENTER CONTEXTUAL VIEWPORT (y = 48..175)
          ctx.fillStyle = '#101418';
          ctx.fillRect(3, 48, 314, 127);
          ctx.strokeStyle = '#303030';
          ctx.strokeRect(3.5, 48.5, 313, 126);

          if (ui.page === 'VCF') {
            const gx = 8,
              gy = 62,
              gw = 204,
              gh = 96;
            ctx.fillStyle = '#080C10';
            ctx.fillRect(gx, gy, gw, gh);
            ctx.strokeStyle = '#303030';
            ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

            ctx.fillStyle = '#181C18';
            for (let i = 1; i <= 3; i++) {
              ctx.fillRect(gx + Math.floor((gw * i) / 4), gy + 1, 1, gh - 2);
              ctx.fillRect(gx + 1, gy + Math.floor((gh * i) / 4), gw - 2, 1);
            }

            ctx.fillStyle = '#FF6400';
            ctx.font = 'bold 8px "JetBrains Mono", monospace';
            ctx.fillText(
              `IR3109 -${p.vcfSlope}dB | CUT:${Math.round(p.vcfCutoffHz)}Hz | RES:${p.vcfResonance.toFixed(1)}`,
              8,
              58
            );

            const cutNorm = Math.max(
              0.06,
              Math.min(0.92, Math.log2(Math.max(30, p.vcfCutoffHz) / 30) / 9.3)
            );
            const hpfNorm = Math.max(
              0,
              Math.min(0.35, Math.log2(Math.max(20, p.hpfCutoffHz) / 20) / 6.5)
            );
            const hpfX = gx + 8 + Math.round(hpfNorm * 48);
            const kneeX = Math.max(
              hpfX + 14,
              Math.min(gx + gw - 24, gx + 22 + Math.round(cutNorm * (gw - 52)))
            );
            const passY = gy + 44;
            const peakY = Math.max(gy + 6, Math.min(passY, passY - Math.round(p.vcfResonance * 3.4)));
            const rollX = Math.min(gx + gw - 4, kneeX + (p.vcfSlope === 24 ? 26 : 46));
            const botY = gy + gh - 3;

            // Shaded VCF fill
            ctx.fillStyle = 'rgba(0, 110, 180, 0.35)';
            ctx.beginPath();
            ctx.moveTo(gx + 3, botY);
            ctx.lineTo(hpfX, passY);
            ctx.lineTo(Math.max(hpfX + 4, kneeX - 14), passY);
            ctx.lineTo(kneeX, peakY);
            ctx.lineTo(rollX, botY);
            ctx.closePath();
            ctx.fill();

            // VCF Bode stroke
            ctx.strokeStyle = '#00FFFF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(gx + 3, botY);
            ctx.lineTo(hpfX, passY);
            ctx.lineTo(Math.max(hpfX + 4, kneeX - 14), passY);
            ctx.stroke();

            ctx.strokeStyle = '#FF6400';
            ctx.beginPath();
            ctx.moveTo(Math.max(hpfX + 4, kneeX - 14), passY);
            ctx.lineTo(kneeX, peakY);
            ctx.lineTo(rollX, botY);
            ctx.stroke();

            ctx.fillStyle = '#FFFCE8';
            ctx.fillRect(kneeX - 2, peakY - 2, 5, 5);

            // Real-Time Stereo USB Audio Oscilloscope Overlay
            const scopeMidY = gy + gh - 22;
            ctx.strokeStyle = '#00FF40';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let sx = 0; sx < gw - 8; sx += 2) {
              const sIdx = ( sx * 2 ) & 0xff;
              const sample = timeBuf[sIdx] || 0;
              const sy = Math.max(gy + 8, Math.min(gy + gh - 4, scopeMidY - Math.round(sample * 24)));
              if (sx === 0) ctx.moveTo(gx + 4 + sx, sy);
              else ctx.lineTo(gx + 4 + sx, sy);
            }
            ctx.stroke();

            drawRolandFaderOnCanvas(ctx, 218, 60, 20, 96, hpfNorm, 'HPF', '#00FFFF');
            drawRolandFaderOnCanvas(ctx, 242, 60, 20, 96, cutNorm, 'CUT', '#FF6400');
            drawRolandFaderOnCanvas(ctx, 266, 60, 20, 96, p.vcfResonance * 0.1, 'RES', '#FFAC00');
            drawRolandFaderOnCanvas(ctx, 290, 60, 20, 96, p.vcfEnvMod * 0.1, 'MOD', '#00FF40');

            ctx.fillStyle = '#00FF40';
            ctx.font = '8px "JetBrains Mono", monospace';
            ctx.fillText(ui.statusBanner.slice(0, 34), 8, 170);
          } else if (ui.page === 'ENV') {
            const att = (ui.editingEnv2 ? p.env2AttackMs : p.env1AttackMs) / 1000;
            const dec = (ui.editingEnv2 ? p.env2DecayMs : p.env1DecayMs) / 1000;
            const sus = ui.editingEnv2 ? p.env2Sustain : p.env1Sustain;
            const rel = (ui.editingEnv2 ? p.env2ReleaseMs : p.env1ReleaseMs) / 1000;

            ctx.fillStyle = '#00FF40';
            ctx.font = 'bold 8px "JetBrains Mono", monospace';
            ctx.fillText(
              `${ui.editingEnv2 ? 'ENV-2 (VCA)' : 'ENV-1 (VCF)'} | A:${att.toFixed(2)}s D:${dec.toFixed(2)}s S:${Math.round(sus * 100)}% R:${rel.toFixed(2)}s`,
              8,
              58
            );

            const gx = 8,
              gy = 62,
              gw = 204,
              gh = 96;
            ctx.fillStyle = '#080C10';
            ctx.fillRect(gx, gy, gw, gh);
            ctx.strokeStyle = '#303030';
            ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

            const botY = gy + gh - 4;
            const topY = gy + 8;
            const aNorm = Math.max(0.04, Math.min(1, att / 1.8));
            const dNorm = Math.max(0.05, Math.min(1, dec / 2.5));
            const sNorm = Math.max(0, Math.min(1, sus));
            const rNorm = Math.max(0.05, Math.min(1, rel / 3.0));

            const x0 = gx + 6;
            const xA = x0 + 10 + Math.round(aNorm * 42);
            const xD = xA + 12 + Math.round(dNorm * 46);
            const xS = xD + 36;
            const xR = Math.min(gx + gw - 6, xS + 12 + Math.round(rNorm * 46));
            const yS = botY - Math.round(sNorm * (botY - topY));

            ctx.fillStyle = 'rgba(0, 140, 64, 0.35)';
            ctx.beginPath();
            ctx.moveTo(x0, botY);
            ctx.lineTo(xA, topY);
            ctx.lineTo(xD, yS);
            ctx.lineTo(xS, yS);
            ctx.lineTo(xR, botY);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#00FF40';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x0, botY);
            ctx.lineTo(xA, topY);
            ctx.lineTo(xD, yS);
            ctx.lineTo(xS, yS);
            ctx.lineTo(xR, botY);
            ctx.stroke();

            ctx.fillStyle = '#FFFCE8';
            ctx.fillRect(xA - 2, topY - 2, 5, 5);
            ctx.fillRect(xD - 2, yS - 2, 5, 5);
            ctx.fillRect(xS - 2, yS - 2, 5, 5);

            drawRolandFaderOnCanvas(ctx, 218, 60, 20, 96, aNorm, 'ATK', '#00FF40');
            drawRolandFaderOnCanvas(ctx, 242, 60, 20, 96, dNorm, 'DEC', '#00FFFF');
            drawRolandFaderOnCanvas(ctx, 266, 60, 20, 96, sNorm, 'SUS', '#FF6400');
            drawRolandFaderOnCanvas(ctx, 290, 60, 20, 96, rNorm, 'REL', '#FFAC00');

            ctx.fillStyle = '#FFAC00';
            ctx.font = '8px "JetBrains Mono", monospace';
            ctx.fillText(`IR3R01 ENVELOPE | ${ui.statusBanner}`.slice(0, 34), 8, 170);
          } else if (ui.page === 'VCO') {
            // Card VCO-1
            ctx.fillStyle = '#080C10';
            ctx.fillRect(8, 54, 148, 92);
            ctx.strokeStyle = '#FF6400';
            ctx.strokeRect(8.5, 54.5, 147, 91);
            ctx.fillStyle = '#FF6400';
            ctx.fillRect(8, 54, 148, 14);
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 8px "JetBrains Mono", monospace';
            ctx.fillText(`VCO-1 MASTER (${p.vco1Range}')`, 14, 64);

            drawWaveIconOnCanvas(ctx, 14, 73, 52, 34, p.vco1Wave, '#00FFFF');
            ctx.fillStyle = '#FFFCE8';
            ctx.fillText(`WAVE:${p.vco1Wave.toUpperCase().slice(0, 5)}`, 72, 82);
            ctx.fillStyle = '#FFAC00';
            ctx.fillText(`PW:  ${Math.round(p.vco1Pw * 100)}%`, 72, 94);
            ctx.fillStyle = '#00FFFF';
            ctx.fillText(`XMOD:${p.vco1CrossMod.toFixed(1)}`, 72, 106);

            ctx.fillStyle = '#080808';
            ctx.fillRect(14, 114, 136, 8);
            ctx.fillStyle = '#FF6400';
            ctx.fillRect(15, 115, Math.round(Math.min(1, p.vco1CrossMod * 0.1) * 134), 6);
            ctx.fillStyle = '#888C88';
            ctx.fillText(`PWM DEPTH: ${p.vco1PwmDepth.toFixed(1)}`, 14, 134);

            // Card VCO-2
            ctx.fillStyle = '#080C10';
            ctx.fillRect(164, 54, 148, 92);
            ctx.strokeStyle = '#00FFFF';
            ctx.strokeRect(164.5, 54.5, 147, 91);
            ctx.fillStyle = '#00FFFF';
            ctx.fillRect(164, 54, 148, 14);
            ctx.fillStyle = '#000000';
            ctx.fillText(`VCO-2 MOD (${p.vco2Sync ? 'SYNC ON' : 'FREE'})`, 170, 64);

            drawWaveIconOnCanvas(ctx, 170, 73, 52, 34, p.vco2Wave, '#FF6400');
            ctx.fillStyle = '#FFFCE8';
            ctx.fillText(`WAVE:${p.vco2Wave.toUpperCase().slice(0, 5)}`, 228, 82);
            ctx.fillStyle = '#00FF40';
            ctx.fillText(`DET:${p.vco2Fine >= 0 ? '+' : ''}${Math.round(p.vco2Fine)}c`, 228, 94);
            ctx.fillStyle = '#FFAC00';
            ctx.fillText(`RANGE:${p.vco2Range}'`, 228, 106);

            // Source Mix Bar
            const mixNorm = Math.max(0, Math.min(1, p.sourceMix / 10));
            ctx.fillStyle = '#FFFCE8';
            ctx.fillText(`VCO1 ${Math.round((1 - mixNorm) * 100)}%`, 8, 160);
            ctx.fillStyle = '#080808';
            ctx.fillRect(88, 152, 144, 10);
            ctx.strokeStyle = '#303030';
            ctx.strokeRect(88.5, 152.5, 143, 9);
            const mixPos = 90 + Math.round(mixNorm * 132);
            ctx.fillStyle = '#FF6400';
            ctx.fillRect(mixPos - 4, 153, 8, 8);
            ctx.fillStyle = '#FFFCE8';
            ctx.fillText(`VCO2 ${Math.round(mixNorm * 100)}%`, 238, 160);
          } else if (ui.page === 'MOD') {
            ctx.fillStyle = '#080C10';
            ctx.fillRect(8, 54, 198, 104);
            ctx.strokeStyle = '#303030';
            ctx.strokeRect(8.5, 54.5, 197, 103);
            ctx.fillStyle = '#FFAC00';
            ctx.font = 'bold 8px "JetBrains Mono", monospace';
            ctx.fillText(
              `LFO RATE: ${p.lfoRateHz.toFixed(1)}Hz | DLY:${(p.lfoDelayMs / 1000).toFixed(2)}s`,
              14,
              66
            );

            ctx.strokeStyle = '#00FFFF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            const midY = 104;
            for (let x = 0; x < 180; x += 3) {
              const ph = x / 45 + scopePhaseRef.current * 0.03;
              const tri = 1 - 4 * Math.abs(ph - Math.floor(ph) - 0.5);
              const y = midY - Math.round(tri * 22);
              if (x === 0) ctx.moveTo(14 + x, y);
              else ctx.lineTo(14 + x, y);
            }
            ctx.stroke();

            ctx.fillStyle = '#FFFCE8';
            ctx.fillText(
              `KEY MODE: ${p.keyAssignMode} | DETUNE:${Math.round(p.unisonDetuneCents)}c`,
              14,
              146
            );

            drawRolandFaderOnCanvas(
              ctx,
              218,
              60,
              26,
              96,
              Math.min(1, p.lfoRateHz / 25),
              'LFO',
              '#00FFFF'
            );
            drawRolandFaderOnCanvas(
              ctx,
              250,
              60,
              26,
              96,
              Math.min(1, p.lfoDelayMs / 2500),
              'DLY',
              '#FF6400'
            );
            drawRolandFaderOnCanvas(
              ctx,
              282,
              60,
              26,
              96,
              Math.min(1, p.portamentoMs / 1500),
              'GLD',
              '#00FF40'
            );
          } else if (ui.page === 'PATCH') {
            ctx.fillStyle = '#FFAC00';
            ctx.font = 'bold 8px "JetBrains Mono", monospace';
            ctx.fillText(`64-PATCH MICROSD MATRIX | ACTIVE: ${slotCode}`, 8, 59);

            const baseBankSlot = Math.floor(ui.currentSlot / 16) * 16;
            for (let r = 0; r < 2; r++) {
              for (let c = 0; c < 8; c++) {
                const idx = baseBankSlot + r * 8 + c;
                const sel = idx === ui.currentSlot;
                const bx = 8 + c * 38;
                const by = 66 + r * 36;
                const code = formatSlotCode(idx);
                ctx.fillStyle = sel ? '#FF6400' : '#080C10';
                ctx.fillRect(bx, by, 35, 30);
                ctx.strokeStyle = sel ? '#FFFCE8' : '#303030';
                ctx.strokeRect(bx + 0.5, by + 0.5, 34, 29);
                ctx.fillStyle = sel ? '#000000' : '#FFFCE8';
                ctx.font = 'bold 9px "JetBrains Mono", monospace';
                ctx.fillText(code, bx + 11, by + 18);
              }
            }

            ctx.fillStyle = '#00FF40';
            ctx.font = '8px "JetBrains Mono", monospace';
            ctx.fillText(`PATCH: ${p.name}`.slice(0, 34), 8, 152);
            ctx.fillStyle = '#00FFFF';
            ctx.fillText(`STATUS: ${ui.statusBanner}`.slice(0, 34), 8, 165);
          } else {
            // SYS: Compu-Tune 14-Bit Calibration (8 Voices V1..V8)
            ctx.fillStyle = '#FFAC00';
            ctx.font = 'bold 8px "JetBrains Mono", monospace';
            ctx.fillText('COMPU-TUNE 14-BIT DAC ITS80141 (8 VOICES)', 8, 59);

            for (let v = 0; v < 8; v++) {
              const bx = 10 + v * 38;
              const by = 66;
              ctx.fillStyle = '#080C10';
              ctx.fillRect(bx, by, 34, 72);
              ctx.strokeStyle = '#303030';
              ctx.strokeRect(bx + 0.5, by + 0.5, 33, 71);
              ctx.fillStyle = '#181C18';
              ctx.fillRect(bx + 2, by + 36, 30, 1);

              const drift = ui.compuTuneDriftCents[v] || 0;
              const barY = by + 34 + Math.round(drift * 20);
              ctx.fillStyle = '#00FF40';
              ctx.fillRect(bx + 5, barY, 24, 5);

              ctx.fillStyle = '#FFFCE8';
              ctx.fillText(`V${v + 1}`, bx + 11, by + 15);
              ctx.fillStyle = '#00FFFF';
              ctx.fillText(`${drift >= 0 ? '+' : ''}${drift.toFixed(1)}c`, bx + 4, by + 63);
            }

            ctx.fillStyle = '#00FF40';
            ctx.font = '8px "JetBrains Mono", monospace';
            ctx.fillText(
              `DSP CPU: ${ui.cpuLoadPercent.toFixed(1)}% | USB AUDIO 44.1KHZ PCM OK`,
              8,
              152
            );
            ctx.fillStyle = '#FFFCE8';
            ctx.fillText(`USB MIDI THRU + OTG | ${ui.statusBanner}`.slice(0, 36), 8, 165);
          }

          // 4. BOTTOM DUAL-ENCODER CONTEXTUAL DOCK (y = 177..239)
          // Left Card: ENC 1 (PARAM)
          ctx.fillStyle = '#101418';
          ctx.fillRect(3, 178, 155, 59);
          ctx.strokeStyle = '#FF6400';
          ctx.strokeRect(3.5, 178.5, 154, 58);
          ctx.fillStyle = '#FF6400';
          ctx.fillRect(3, 178, 155, 13);
          ctx.fillStyle = '#000000';
          ctx.font = 'bold 8px "JetBrains Mono", monospace';
          const paramCount = getParamCountForPage(ui.page);
          ctx.fillText(
            `ENC 1 - PARAM (${(ui.selectedParamIdx % paramCount) + 1}/${paramCount})`,
            8,
            188
          );

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 13px "JetBrains Mono", monospace';
          ctx.fillText(
            getActiveParamLabel(ui.page, ui.selectedParamIdx).slice(0, 13),
            8,
            210
          );

          ctx.fillStyle = '#888C88';
          ctx.font = '8px "JetBrains Mono", monospace';
          ctx.fillText('USB AUDIO + MIDI OTG READY', 8, 231);

          // Right Card: ENC 2 (VALUE)
          ctx.fillStyle = '#101418';
          ctx.fillRect(162, 178, 155, 59);
          ctx.strokeStyle = '#00FFFF';
          ctx.strokeRect(162.5, 178.5, 154, 58);
          ctx.fillStyle = '#00FFFF';
          ctx.fillRect(162, 178, 155, 13);
          ctx.fillStyle = '#000000';
          ctx.font = 'bold 8px "JetBrains Mono", monospace';
          ctx.fillText(
            ui.fineMode ? 'ENC 2 - VALUE [FINE]' : 'ENC 2 - VALUE [COARSE]',
            168,
            188
          );

          ctx.fillStyle = '#FFFCE8';
          ctx.font = 'bold 13px "JetBrains Mono", monospace';
          ctx.fillText(formatActiveParamValue(p, ui).slice(0, 12), 168, 210);

          const barNorm = Math.max(
            0.08,
            Math.min(1, Math.log2(Math.max(30, p.vcfCutoffHz) / 30) / 9.3)
          );
          ctx.fillStyle = '#080808';
          ctx.fillRect(168, 223, 142, 8);
          ctx.strokeStyle = '#303030';
          ctx.strokeRect(168.5, 223.5, 141, 7);
          ctx.fillStyle = '#FF6400';
          ctx.fillRect(170, 225, Math.round(barNorm * 138), 4);
        }
      }

      // 3. Render DAW USB Digital Audio Spectrum + Stereo Oscilloscope Monitor
      const scopeCanvas = dawScopeCanvasRef.current;
      if (scopeCanvas) {
        const sctx = scopeCanvas.getContext('2d');
        if (sctx) {
          const sw = scopeCanvas.width;
          const sh = scopeCanvas.height;
          sctx.fillStyle = '#050811';
          sctx.fillRect(0, 0, sw, sh);

          // Grid
          sctx.strokeStyle = '#141d2f';
          sctx.lineWidth = 1;
          for (let gx = 1; gx < 8; gx++) {
            sctx.beginPath();
            sctx.moveTo((sw * gx) / 8, 0);
            sctx.lineTo((sw * gx) / 8, sh);
            sctx.stroke();
          }
          for (let gy = 1; gy < 4; gy++) {
            sctx.beginPath();
            sctx.moveTo(0, (sh * gy) / 4);
            sctx.lineTo(sw, (sh * gy) / 4);
            sctx.stroke();
          }

          // FFT Bars (64 bins)
          const numBins = 64;
          const barW = sw / numBins;
          for (let b = 0; b < numBins; b++) {
            const mag = (freqBuf[b] || 0) / 255;
            const bh = Math.round(mag * (sh - 18));
            sctx.fillStyle =
              b < 16
                ? 'rgba(245, 158, 11, 0.38)'
                : b < 40
                  ? 'rgba(34, 211, 238, 0.38)'
                  : 'rgba(16, 185, 129, 0.38)';
            sctx.fillRect(b * barW + 1, sh - bh, Math.max(2, barW - 2), bh);
          }

          // Time-Domain Stereo Waveform
          sctx.strokeStyle = '#22d3ee';
          sctx.lineWidth = 2;
          sctx.beginPath();
          for (let i = 0; i < timeBuf.length; i++) {
            const x = (i / (timeBuf.length - 1)) * sw;
            const y = sh / 2 - timeBuf[i] * (sh * 0.42);
            if (i === 0) sctx.moveTo(x, y);
            else sctx.lineTo(x, y);
          }
          sctx.stroke();
        }
      }

      animId = window.requestAnimationFrame(renderFrame);
    };

    animId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(animId);
  }, [heldNotes.length, usbAudioMonitorActive]);

  // Compute current 8 fader normalized values (0..1) for the Android Touch Fader Bank
  const faderValues = [
    {
      idx: 0,
      code: 'F1',
      label: 'CUTOFF',
      valueText: `${Math.round(patch.vcfCutoffHz)} Hz`,
      norm: Math.max(0, Math.min(1, Math.log2(Math.max(30, patch.vcfCutoffHz) / 30) / 9.2)),
      color: 'accent-amber-500',
    },
    {
      idx: 1,
      code: 'F2',
      label: 'RESON',
      valueText: patch.vcfResonance.toFixed(1),
      norm: Math.max(0, Math.min(1, patch.vcfResonance / 10)),
      color: 'accent-cyan-400',
    },
    {
      idx: 2,
      code: 'F3',
      label: 'ENV MOD',
      valueText: patch.vcfEnvMod.toFixed(1),
      norm: Math.max(0, Math.min(1, patch.vcfEnvMod / 10)),
      color: 'accent-emerald-400',
    },
    {
      idx: 3,
      code: 'F4',
      label: 'SRC MIX',
      valueText: `${Math.round(patch.sourceMix * 10)}%`,
      norm: Math.max(0, Math.min(1, patch.sourceMix / 10)),
      color: 'accent-orange-400',
    },
    {
      idx: 4,
      code: 'F5',
      label: uiState.editingEnv2 ? 'E2 ATK' : 'E1 ATK',
      valueText: `${Math.round(uiState.editingEnv2 ? patch.env2AttackMs : patch.env1AttackMs)}ms`,
      norm: Math.max(
        0,
        Math.min(1, (uiState.editingEnv2 ? patch.env2AttackMs : patch.env1AttackMs) / 1800)
      ),
      color: 'accent-emerald-400',
    },
    {
      idx: 5,
      code: 'F6',
      label: uiState.editingEnv2 ? 'E2 DEC' : 'E1 DEC',
      valueText: `${Math.round(uiState.editingEnv2 ? patch.env2DecayMs : patch.env1DecayMs)}ms`,
      norm: Math.max(
        0,
        Math.min(1, (uiState.editingEnv2 ? patch.env2DecayMs : patch.env1DecayMs) / 2500)
      ),
      color: 'accent-cyan-400',
    },
    {
      idx: 6,
      code: 'F7',
      label: uiState.editingEnv2 ? 'E2 SUS' : 'E1 SUS',
      valueText: `${Math.round((uiState.editingEnv2 ? patch.env2Sustain : patch.env1Sustain) * 100)}%`,
      norm: Math.max(
        0,
        Math.min(1, uiState.editingEnv2 ? patch.env2Sustain : patch.env1Sustain)
      ),
      color: 'accent-amber-500',
    },
    {
      idx: 7,
      code: 'F8',
      label: uiState.editingEnv2 ? 'E2 REL' : 'E1 REL',
      valueText: `${Math.round(uiState.editingEnv2 ? patch.env2ReleaseMs : patch.env1ReleaseMs)}ms`,
      norm: Math.max(
        0,
        Math.min(1, (uiState.editingEnv2 ? patch.env2ReleaseMs : patch.env1ReleaseMs) / 3000)
      ),
      color: 'accent-orange-400',
    },
  ];

  const vuLPercent = Math.round(((vuLeftDb + 48) / 48) * 100);
  const vuRPercent = Math.round(((vuRightDb + 48) / 48) * 100);

  return (
    <section
      id="android-usb-app"
      data-testid="android-usb-workstation"
      className="bg-slate-900/95 border-2 border-cyan-500/40 rounded-xl p-5 sm:p-6 space-y-6 shadow-2xl"
    >
      {/* Top Banner: Android USB Host App + DAW Audio Interface + USB MIDI Matrix */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded font-bold flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              APP ANDROID USB OTG · ZERO INTERFERÊNCIA ANALÓGICA
            </span>
            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded font-bold flex items-center gap-1.5">
              <Usb className="w-3.5 h-3.5" />
              USB_MIDI_AUDIO_SERIAL (44.1 kHz PCM + MIDI)
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
            App Android: Interface de Áudio USB (DAW), Tela Gráfica 1:1 &amp; Roteador MIDI USB
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-4xl leading-relaxed">
            Transforma a <strong className="text-amber-300">Teensy 4.1</strong> em uma{' '}
            <strong className="text-cyan-300">Interface de Áudio USB Class-Compliant (44.1 kHz Estéreo)</strong>{' '}
            detectada nativamente por qualquer DAW e pelo seu celular/tablet Android via cabo OTG — eliminando 100% dos ruídos de cabos analógicos. Controle toda a interface gráfica{' '}
            <strong className="text-emerald-300">320×240 ILI9341</strong> pelo toque no Android e roteie sua controladora{' '}
            <strong className="text-amber-300">Launchkey MK4 via USB</strong> direto para a Teensy!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleScanUsbDevices}
            data-testid="btn-scan-usb-devices"
            className="px-3.5 py-2 text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Detectar Teensy 4.1 &amp; Controladora USB</span>
          </button>

          <button
            type="button"
            onClick={handleToggleUsbAudioMonitor}
            data-testid="btn-toggle-usb-audio-monitor"
            className={`px-4 py-2 text-xs font-mono font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
              usbAudioMonitorActive
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            <Headphones className="w-4 h-4" />
            <span>
              {usbAudioMonitorActive
                ? 'Monitor USB Audio 44.1kHz: ATIVO'
                : 'Ativar Monitor USB Audio (DAW)'}
            </span>
          </button>
        </div>
      </div>

      {/* USB Hardware & OTG Bus Connection Status Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950/90 border border-slate-800 rounded-lg p-3.5 text-xs font-mono">
        <div className="flex items-start gap-2.5">
          <Volume2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="select-usb-audio-interface"
              className="text-[11px] text-slate-400 block"
            >
              1. INTERFACE DE ÁUDIO USB DE SAÍDA (DAW INPUT)
            </label>
            <select
              id="select-usb-audio-interface"
              value={selectedAudioDeviceId}
              onChange={(e) => setSelectedAudioDeviceId(e.target.value)}
              className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-cyan-300 font-semibold"
            >
              {audioInputs.map((dev) => (
                <option key={dev.deviceId} value={dev.deviceId}>
                  {dev.isTeensy ? '★ ' : ''}
                  {dev.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <Cable className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="select-usb-midi-controller"
              className="text-[11px] text-slate-400 block"
            >
              2. CONTROLADORA USB MIDI (ROTEADA P/ TEENSY)
            </label>
            <select
              id="select-usb-midi-controller"
              value={selectedControllerInId}
              onChange={(e) => setSelectedControllerInId(e.target.value)}
              className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-semibold"
            >
              {midiInputs.map((port) => (
                <option key={port.id} value={port.id}>
                  {port.isExternalController ? '🎹 ' : '🔌 '}
                  {port.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <Cpu className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <label htmlFor="select-teensy-midi-out" className="text-[11px] text-slate-400 block">
              3. DESTINO TEENSY 4.1 (CONTROLE GRÁFICO + MIDI THRU)
            </label>
            <select
              id="select-teensy-midi-out"
              value={selectedTeensyOutId}
              onChange={(e) => setSelectedTeensyOutId(e.target.value)}
              className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-emerald-300 font-semibold"
            >
              {midiOutputs.map((port) => (
                <option key={port.id} value={port.id}>
                  {port.isTeensy ? '⚡ ' : ''}
                  {port.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main 12-Column Android Workstation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 7 COLS: 1:1 Interactive Graphical Replica of the Teensy 4.1 320x240 ILI9341 Display + Touch Hardware Deck */}
        <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-100">
                Saída Gráfica Espelhada 1:1 da Interface Teensy 4.1 (320×240 RGB565 Touch)
              </h3>
            </div>
            <span className="text-xs font-mono text-emerald-400">
              ● Toque nas Abas, Faders ou Slots direto na Tela!
            </span>
          </div>

          {/* 320x240 High-DPI Interactive Hardware Canvas */}
          <div className="relative mx-auto max-w-[640px] bg-[#04060A] p-2.5 sm:p-3 rounded-xl border-2 border-slate-700 shadow-2xl">
            <canvas
              ref={iliCanvasRef}
              width={320}
              height={240}
              data-testid="android-ili9341-canvas"
              onPointerDown={(e) => {
                isPointerDraggingCanvasRef.current = true;
                handleCanvasPointerInteraction(e.clientX, e.clientY, true);
              }}
              onPointerMove={(e) => {
                if (!isPointerDraggingCanvasRef.current) return;
                handleCanvasPointerInteraction(e.clientX, e.clientY, false);
              }}
              onPointerUp={() => {
                isPointerDraggingCanvasRef.current = false;
              }}
              onPointerLeave={() => {
                isPointerDraggingCanvasRef.current = false;
              }}
              className="w-full aspect-[4/3] rounded border border-slate-800 cursor-pointer touch-none select-none"
            />
          </div>

          {/* Direct Section Page Buttons + Utility Buttons (Mirroring MCP23017 Port B on Android) */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-6 gap-1.5">
              {JP8_PAGES_ORDER.map((pg) => (
                <button
                  key={pg}
                  type="button"
                  data-testid={`android-page-btn-${pg}`}
                  onClick={() => dispatchWorkstationCommand({ type: 'SELECT_PAGE', page: pg })}
                  className={`py-2 rounded-lg font-mono text-xs font-bold border transition-colors ${
                    uiState.page === pg
                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {pg}
                </button>
              ))}
            </div>

            {/* Dual Encoder Controls + Utility Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 text-xs font-mono">
              {/* ENC 1: PARAM / SLOT */}
              <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5">
                <span className="text-amber-400 font-bold">ENC 1 (PARAM):</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="ENC1 Anterior"
                    onClick={() => dispatchWorkstationCommand({ type: 'TURN_ENC1', delta: -1 })}
                    className="p-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-100"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatchWorkstationCommand({ type: 'PRESS_ENC1' })}
                    className="px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded font-bold text-[10px]"
                  >
                    PUSH
                  </button>
                  <button
                    type="button"
                    aria-label="ENC1 Próximo"
                    onClick={() => dispatchWorkstationCommand({ type: 'TURN_ENC1', delta: 1 })}
                    className="p-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-100"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* ENC 2: VALUE / FINE */}
              <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5">
                <span className="text-cyan-400 font-bold">ENC 2 (VALUE):</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="ENC2 Diminuir"
                    onClick={() => dispatchWorkstationCommand({ type: 'TURN_ENC2', delta: -1 })}
                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-100 font-bold"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatchWorkstationCommand({ type: 'PRESS_ENC2' })}
                    className={`px-2 py-0.5 rounded font-bold text-[10px] border ${
                      uiState.fineMode
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-900 text-cyan-300 border-cyan-500/40'
                    }`}
                  >
                    {uiState.fineMode ? 'FINE' : 'COARSE'}
                  </button>
                  <button
                    type="button"
                    aria-label="ENC2 Aumentar"
                    onClick={() => dispatchWorkstationCommand({ type: 'TURN_ENC2', delta: 1 })}
                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-100 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Utility Buttons: COMPARE, ENV 1/2, COMPU-TUNE */}
              <div className="flex items-center justify-between gap-1 bg-slate-950 border border-slate-800 rounded px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => dispatchWorkstationCommand({ type: 'TOGGLE_COMPARE' })}
                  className={`px-2 py-1 rounded text-[10px] font-bold border ${
                    uiState.compareActive
                      ? 'bg-red-600 text-white border-red-400'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  CMP
                </button>
                <button
                  type="button"
                  onClick={() => dispatchWorkstationCommand({ type: 'TOGGLE_ENV_BANK' })}
                  className="px-2 py-1 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                >
                  {uiState.editingEnv2 ? 'ENV-2' : 'ENV-1'}
                </button>
                <button
                  type="button"
                  data-testid="android-btn-computune"
                  onClick={() => dispatchWorkstationCommand({ type: 'RUN_COMPU_TUNE' })}
                  className="px-2 py-1 rounded text-[10px] font-bold bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  COMPU-TUNE
                </button>
              </div>
            </div>
          </div>

          {/* 8 Virtual Roland Jupiter-8 Faders (F1..F8 -> USB MIDI CC 21/22/23/61/53..60) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-amber-400 font-bold flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                BANCO DE 8 FADERS TOUCH ANDROID (F1..F8 → TEENSY 4.1 USB MIDI)
              </span>
              <span className="text-slate-400">
                Sincronizado com CD74HC4067 &amp; Launchkey MK4
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {faderValues.map((f) => (
                <div
                  key={f.code}
                  className="bg-slate-950 border border-slate-800 rounded-lg p-2 space-y-1 font-mono"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-amber-400 font-bold">
                      {f.code} · {f.label}
                    </span>
                    <span className="text-cyan-300 tabular-nums">{f.valueText}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(f.norm * 100)}
                    aria-label={`Fader ${f.code} ${f.label}`}
                    onChange={(e) =>
                      dispatchWorkstationCommand({
                        type: 'MOVE_FADER',
                        faderIndex: f.idx,
                        norm0To1: parseInt(e.target.value, 10) / 100,
                        editingEnv2: uiState.editingEnv2,
                      })
                    }
                    className={`w-full cursor-pointer ${f.color}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT 5 COLS: DAW USB Audio Output Monitor (FFT + Stereo Oscilloscope + VU Meters) & USB MIDI Matrix Router */}
        <div className="lg:col-span-5 space-y-5">
          {/* Card 1: DAW USB Digital Audio Interface Monitor (44.1 kHz Stereo PCM) */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Waves className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-slate-100">
                  Monitor DAW: Saída de Áudio USB da Teensy 4.1
                </h3>
              </div>
              <span className="text-[11px] font-mono text-emerald-400">
                44.1 kHz · 16-Bit PCM · Zero Ruído
              </span>
            </div>

            {/* Real-Time FFT Spectrum + Stereo USB Audio Waveform Canvas */}
            <canvas
              ref={dawScopeCanvasRef}
              width={420}
              height={132}
              data-testid="daw-usb-audio-canvas"
              className="w-full h-[132px] rounded-lg border border-slate-800 bg-[#050811]"
            />

            {/* Stereo L/R Digital dBFS VU Meters */}
            <div className="space-y-2 font-mono text-xs">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">USB OUT L (UPPER / CH 1)</span>
                  <span className="text-cyan-300 tabular-nums">{vuLeftDb} dBFS</span>
                </div>
                <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-amber-400 transition-all duration-75"
                    style={{ width: `${Math.max(4, vuLPercent)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">USB OUT R (LOWER / CH 2)</span>
                  <span className="text-cyan-300 tabular-nums">
                    {vuRightDb} dBFS (PEAK {Math.round(peakHoldDb)} dB)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-amber-400 transition-all duration-75"
                    style={{ width: `${Math.max(4, vuRPercent)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Validation Performance Actions */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleTriggerDemoChord}
                data-testid="btn-trigger-usb-chord"
                className="px-3 py-2 text-xs font-mono font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Tocar Acorde Brass via USB</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  dispatchWorkstationCommand({
                    type: 'SET_AUTO_SHOWCASE',
                    enabled: !uiState.autoShowcaseEnabled,
                  })
                }
                className={`px-3 py-2 text-xs font-mono font-bold rounded-lg border flex items-center justify-center gap-1.5 ${
                  uiState.autoShowcaseEnabled
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {uiState.autoShowcaseEnabled ? 'Auto-Showcase: ON' : 'Auto-Showcase: OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* Card 2: USB MIDI Matrix Router (External USB Controller -> Android OTG -> Teensy 4.1) */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-slate-100">
                  Roteador USB MIDI Matrix (Controladora → Teensy 4.1)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMidiThruEnabled((v) => !v)}
                className={`px-2.5 py-0.5 text-[10px] font-mono font-bold rounded border ${
                  midiThruEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-700'
                }`}
              >
                {midiThruEnabled ? 'USB THRU: ATIVO' : 'USB THRU: PAUSADO'}
              </button>
            </div>

            {/* Touch Keyboard to test USB MIDI Routing directly from Android screen */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>TECLADO TOUCH USB MIDI (C3..C4 → TEENSY 4.1)</span>
                <span className="text-amber-300 tabular-nums">
                  Pacotes Roteados: {uiState.routedPacketCount}
                </span>
              </div>
              <div className="grid grid-cols-13 gap-1">
                {KEYBOARD_NOTES.map((k) => {
                  const isHeld = heldNotes.includes(k.midi);
                  return (
                    <button
                      key={k.midi}
                      type="button"
                      onPointerDown={() => triggerUsbNoteOn(k.midi, 118)}
                      onPointerUp={() => triggerUsbNoteOff(k.midi)}
                      onPointerLeave={() => {
                        if (isHeld) triggerUsbNoteOff(k.midi);
                      }}
                      className={`py-3 rounded text-[9px] font-mono font-bold border transition-colors select-none ${
                        isHeld
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : k.isBlack
                            ? 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                            : 'bg-slate-200 text-slate-950 border-slate-300 hover:bg-white'
                      }`}
                    >
                      {k.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Routed USB MIDI Packet Log */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>INSPETOR DE PACOTES USB MIDI EM TEMPO REAL</span>
                <span className="text-cyan-400">{connectionMode}</span>
              </div>
              <div
                data-testid="usb-midi-packet-log"
                className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 max-h-[168px] overflow-y-auto space-y-1.5 font-mono text-[11px]"
              >
                {routedLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-2 border-b border-slate-800/70 pb-1 last:border-none last:pb-0"
                  >
                    <div className="min-w-0">
                      <span className="text-amber-400 font-bold">{log.summary}</span>{' '}
                      <span className="text-slate-400">({log.sourceName})</span>
                      <div className="text-cyan-300 text-[10px] truncate">{log.jp8Mapping}</div>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      [{log.rawBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ')}]
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Native Android (Kotlin + Jetpack Compose) & GitHub Actions APK Builder Studio */}
      <JP8NativeAndroidApkStudio />
    </section>
  );
};
