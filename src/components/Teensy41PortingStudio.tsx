import React, { useState } from 'react';
import {
  JP8Patch,
  OversamplingFactor,
  calculateTeensy41DspBudget,
} from '../utils/jp8DspMath';
import {
  generateTeensy41ProjectFiles,
  FirmwareFileItem,
  LAUNCHKEY_MK4_MAPPINGS,
} from '../utils/jp8TeensyFirmwareGen';
import { buildZipArchive } from '../utils/zipBuilder';
import {
  Cpu,
  Download,
  Copy,
  Check,
  HardDrive,
  GitBranch,
  FolderCode,
  Monitor,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Save,
  RotateCcw,
} from 'lucide-react';
import { HardwareAssemblySchematic } from './HardwareAssemblySchematic';
import { JP8PcbFabricationStudio } from './JP8PcbFabricationStudio';

interface Teensy41PortingStudioProps {
  patch: JP8Patch;
}

type DesktopPage = 'VCO' | 'VCF' | 'ENV' | 'MOD' | 'PATCH' | 'SYS';

const PAGE_PARAMETERS: Record<DesktopPage, string[]> = {
  VCO: ['VCO1 RANGE', 'VCO1 WAVE', 'X-MOD', 'VCO2 SYNC', 'VCO2 FINE', 'SOURCE MIX'],
  VCF: ['IR3109 CUTOFF', 'RESONANCE', 'SLOPE -12/-24', 'ENV MOD', 'HPF CUTOFF', 'KEY FOLLOW'],
  ENV: ['ATTACK (ms)', 'DECAY (ms)', 'SUSTAIN (%)', 'RELEASE (ms)'],
  MOD: ['LFO RATE (Hz)', 'LFO DELAY', 'KEY MODE', 'GLIDE / PORTA', 'UNISON DETUNE'],
  PATCH: ['SD SLOT (A1..H8)', 'LOAD FROM SD', 'SAVE TO SD', 'INIT PATCH'],
  SYS: ['COMPU-TUNE', 'FADER PICKUP', 'PANEL I2C 0x20', 'MIDI CHANNEL'],
};

const SLOT_LABELS = Array.from({ length: 64 }, (_, i) => {
  const bank = String.fromCharCode(65 + Math.floor(i / 8));
  const num = (i % 8) + 1;
  return `${bank}${num}`;
});

export const Teensy41PortingStudio: React.FC<Teensy41PortingStudioProps> = ({
  patch,
}) => {
  const [targetVoices, setTargetVoices] = useState<number>(8);
  const [oversampling, setOversampling] = useState<OversamplingFactor>(2);
  const [enableZdfFilter, setEnableZdfFilter] = useState<boolean>(true);
  const [enableBbdChorus, setEnableBbdChorus] = useState<boolean>(true);
  const [selectedFilePath, setSelectedFilePath] = useState<string>('include/JP8ControlSurface.h');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Interactive Desktop Pro ILI9341 Workstation Simulator State
  const [activePage, setActivePage] = useState<DesktopPage>('VCF');
  const [paramIdx, setParamIdx] = useState<number>(0);
  const [fineMode, setFineMode] = useState<boolean>(false);
  const [compareActive, setCompareActive] = useState<boolean>(false);
  const [activeEnvBank, setActiveEnvBank] = useState<1 | 2>(2);
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [simOffset, setSimOffset] = useState<number>(0);
  const [sdStatusMsg, setSdStatusMsg] = useState<string>('MicroSD SDIO: 64 Slots Prontos');

  const budget = calculateTeensy41DspBudget(
    targetVoices,
    oversampling,
    enableZdfFilter,
    enableBbdChorus
  );

  const projectFiles = generateTeensy41ProjectFiles(
    patch,
    targetVoices,
    oversampling,
    enableZdfFilter,
    enableBbdChorus
  );

  const activeFile: FirmwareFileItem =
    projectFiles.find((f) => f.path === selectedFilePath) || projectFiles[0];

  const handleCopyActiveFile = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDownloadFullProjectZip = () => {
    const zipBytes = buildZipArchive(
      projectFiles.map((f) => ({
        path: f.path,
        content: f.content,
      }))
    );
    const copyBuffer = new Uint8Array(zipBytes.length);
    copyBuffer.set(zipBytes);
    const blob = new Blob([copyBuffer.buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jp8-teensy41-${patch.id}-desktop-pro.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const pageParams = PAGE_PARAMETERS[activePage];
  const safeParamIdx = paramIdx % pageParams.length;
  const activeParamLabel = pageParams[safeParamIdx];

  const DESKTOP_PAGES: DesktopPage[] = ['VCO', 'VCF', 'ENV', 'MOD', 'PATCH', 'SYS'];

  const handleSelectPage = (page: DesktopPage) => {
    setActivePage(page);
    setParamIdx(0);
  };

  const handleStepPage = (delta: number) => {
    const curIdx = DESKTOP_PAGES.indexOf(activePage);
    const nextIdx = ((curIdx + delta) % DESKTOP_PAGES.length + DESKTOP_PAGES.length) % DESKTOP_PAGES.length;
    setActivePage(DESKTOP_PAGES[nextIdx]);
    setParamIdx(0);
  };

  const handleEnc1Step = (delta: number) => {
    if (activePage === 'PATCH') {
      setSelectedSlot((prev) => (prev + delta + 64) % 64);
    } else {
      setParamIdx((prev) => (prev + delta + pageParams.length) % pageParams.length);
    }
  };

  const handleEnc2Step = (delta: number) => {
    const step = fineMode ? delta * 1 : delta * 5;
    setSimOffset((prev) => Math.max(-40, Math.min(40, prev + step)));
  };

  // Compute simulated cutoff & ADSR for visual feedback inside the 320x240 TFT screen
  const displayCutoff = Math.max(
    120,
    Math.min(18000, Math.round(patch.vcfCutoffHz + simOffset * 45))
  );
  const cutoffNorm = Math.min(1, Math.max(0.08, Math.log10(displayCutoff / 80) / 2.35));
  const resPeakY = Math.max(8, 36 - patch.vcfResonance * 2.8);
  const kneeX = Math.round(28 + cutoffNorm * 175);

  const envA = activeEnvBank === 1 ? patch.env1AttackMs : patch.env2AttackMs;
  const envD = activeEnvBank === 1 ? patch.env1DecayMs : patch.env2DecayMs;
  const envS = activeEnvBank === 1 ? patch.env1Sustain : patch.env2Sustain;
  const envR = activeEnvBank === 1 ? patch.env1ReleaseMs : patch.env2ReleaseMs;

  const atkX = Math.min(82, 16 + Math.round((envA / 2500) * 65));
  const decX = Math.min(155, atkX + 18 + Math.round((envD / 3000) * 58));
  const susY = Math.round(62 - envS * 48);
  const relX = Math.min(254, 188 + Math.round((envR / 3500) * 62));

  return (
    <section id="teensy-porting" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <p className="text-xs font-mono text-emerald-400">
            Versão Desktop Completa · Teensy 4.1 + Painel Modular I2C (MCP23017) + 8 Faders (CD74HC4067) + 64 Patches MicroSD
          </p>
          <h2 className="text-2xl font-bold text-slate-100 mt-1">
            03. Hardware Desktop Completo, Painel Modular &amp; Firmware C++17
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Arquitetura modular pensada para montar hoje na{' '}
            <strong className="text-slate-200">protoboard</strong> e transferir limpa para sua{' '}
            <strong className="text-slate-200">caixa impressa em 3D</strong>: 8 faders físicos{' '}
            <code className="text-amber-300">B10K</code> (com Modo Catch/Pickup), 2 encoders{' '}
            <code className="text-teal-300">EC11</code> (PARAM + VALUE/FINE), 6 botões diretos de seção e banco de 64 patches no{' '}
            <code className="text-cyan-300">MicroSD nativo</code> — mantendo 100% intactos os pinos do MIDI TRS, PCM5102A e ILI9341.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyActiveFile}
            className="px-3.5 py-2 text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Arquivo Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-cyan-400" />
                <span>Copiar {activeFile.label}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadFullProjectZip}
            data-testid="download-teensy-zip"
            className="px-4 py-2 text-xs font-mono font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar Projeto Completo (.zip)</span>
          </button>
        </div>
      </div>

      {/* Hardware Architecture Matrix (6 Modular Blocks — 3x2 Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* 1. MCU Board + MicroSD */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-amber-400 font-bold">01. PLACA-MÃE &amp; BANCO SD</span>
            <span className="text-slate-400">600 MHz Cortex-M7</span>
          </div>
          <h3 className="text-base font-bold text-slate-100">
            PJRC Teensy 4.1 + MicroSD 64 Patches
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Roda o motor DSP de 8 vozes a 88.2 kHz (2× oversampling) e grava/carrega o banco{' '}
            <strong className="text-amber-300">A1..H8 (64 patches binários c/ checksum)</strong> direto no slot MicroSD SDIO nativo sem ocupar nenhum pino extra.
          </p>
          <div className="pt-1 text-xs font-mono text-slate-400">
            FPU 64-bit · SD.begin(BUILTIN_SDCARD) · 3.3V Estabilizado
          </div>
        </div>

        {/* 2. Audio Output DAC */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-cyan-400 font-bold">02. SAÍDA DE ÁUDIO ESTÉREO</span>
            <span className="text-slate-400">112 dB SNR · 32-Bit</span>
          </div>
          <h3 className="text-base font-bold text-slate-100">
            DAC I2S PCM5102A (Placa Roxa)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Gera clock interno pelo PLL quando <strong className="text-cyan-300">SCK é aterrado no GND</strong>, entregando{' '}
            <strong className="text-cyan-300">2.1V RMS Line-Out</strong> estéreo com panorâmica Upper/Lower no jack P2 traseiro da caixa 3D.
          </p>
          <div className="pt-1 text-xs font-mono text-cyan-300">
            BCLK=21 · LRCLK=20 · DIN=7 · SCK=GND
          </div>
        </div>

        {/* 3. Display Screen */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-400 font-bold">03. DISPLAY WORKSTATION PRO</span>
            <span className="text-slate-400">320×240 SPI</span>
          </div>
          <h3 className="text-base font-bold text-slate-100">
            TFT 2.8&quot; ILI9341 (Interface 6 Páginas)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Exibe curva em tempo real do filtro <strong className="text-emerald-300">IR3109</strong>, gráfico poligonal{' '}
            <strong className="text-emerald-300">ADSR</strong>, grade <strong className="text-emerald-300">8×8 de Patches</strong>, osciloscópio e rodapé dos 2 Encoders sem precisar de tela touch.
          </p>
          <div className="pt-1 text-xs font-mono text-emerald-300">
            CS=10 · DC=9 · RST=8 · MOSI=11 · SCK=13
          </div>
        </div>

        {/* 4. TRS MIDI Standard Interface */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-amber-400 font-bold">04. ENTRADA MIDI TRS (P2)</span>
            <span className="text-cyan-300">Type-A · 31.250 bps</span>
          </div>
          <h3 className="text-base font-bold text-slate-100">
            TRS 3.5mm + Optoacoplador 6N138
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Compatível com o cabo <strong className="text-amber-300">Rockboard DIN-5 → P2 Tipo A</strong> ligado ao Launchkey MK4, com isolamento óptico total e suporte simultâneo a todos os CCs + Pitch/Mod/Sustain.
          </p>
          <div className="pt-1 text-xs font-mono text-amber-300">
            Ring→220Ω→6N138 · RX1=0 · TX1=1
          </div>
        </div>

        {/* 5. NEW Modular I2C Control Panel */}
        <div className="bg-slate-900 border border-teal-500/40 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-teal-400 font-bold">05. PAINEL MODULAR I2C</span>
            <span className="text-teal-300">JST-XH 5 Pinos</span>
          </div>
          <h3 className="text-base font-bold text-slate-100">
            MCP23017: 2 Encoders EC11 + 8 Botões
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Conecta <strong className="text-teal-300">ENC1 (PARAM/SLOT)</strong>, <strong className="text-teal-300">ENC2 (VALUE/FINE)</strong>, 6 botões diretos de seção (<code className="text-slate-100">VCO..SYS</code>), <code className="text-slate-100">COMPARE</code>, <code className="text-slate-100">ENV 1/2</code> e 2 LEDs por apenas 2 fios I2C (driver nativo <code className="text-teal-200">&lt;Wire.h&gt;</code>, zero lib externa!).
          </p>
          <div className="pt-1 text-xs font-mono text-teal-300">
            SDA=18 · SCL=19 · INT=22 · Addr 0x20
          </div>
        </div>

        {/* 6. NEW 8 Slide Faders via CD74HC4067 */}
        <div className="bg-slate-900 border border-orange-500/40 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-orange-400 font-bold">06. BANCO DE 8 FADERS B10K</span>
            <span className="text-orange-300">JST-XH 7 Pinos</span>
          </div>
          <h3 className="text-base font-bold text-slate-100">
            Mux Analógico CD74HC4067 (16CH)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Escaneia 8 faders físicos (<strong className="text-orange-300">CUT, RES, ENV, MIX, A, D, S, R</strong>) em 12 bits com histerese e <strong className="text-orange-300">Modo Catch/Pickup</strong> (nunca dá salto de volume/filtro ao carregar um patch). Canais <code className="text-slate-100">C8..C15</code> livres para expansão.
          </p>
          <div className="pt-1 text-xs font-mono text-orange-300">
            SIG=14 (A0) · S0..S3=2,3,4,5 · EN=GND
          </div>
        </div>
      </div>

      {/* Complete 1:1 Fenolite/FR4 Homemade PCB Mask + Universal Perfboard Layout Studio */}
      <JP8PcbFabricationStudio />

      {/* Complete Interactive Wiring Schematic & Point-to-Point Netlist */}
      <HardwareAssemblySchematic />

      {/* Launchkey MK4 Mapping + Interactive Desktop Pro 320x240 ILI9341 Workstation Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 Cols: Launchkey MK4 MIDI Mapping Table */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              Controle Híbrido: Painel Físico + Launchkey MK4 (TRS MIDI)
            </h3>
            <span className="text-xs font-mono text-cyan-400">
              Serial1 (RX1=Pino 0)
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Os 8 faders do painel frontal, os 2 encoders <code className="text-teal-300">EC11</code> e o teclado/knobs do{' '}
            <strong className="text-slate-200">Launchkey MK4</strong> atuam simultaneamente no mesmo motor DSP — sempre que você move um fader ou recebe um MIDI CC, o display atualiza em tempo real.
          </p>

          <div className="overflow-x-auto max-h-[380px]">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">Controle Launchkey MK4</th>
                  <th className="py-2 px-2">MIDI</th>
                  <th className="py-2 px-3">Parâmetro Jupiter-8</th>
                  <th className="py-2 pl-2">Faixa / Circuito</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300 tabular-nums">
                {LAUNCHKEY_MK4_MAPPINGS.map((m, idx) => (
                  <tr key={idx} className="hover:bg-slate-950/60">
                    <td className="py-2 pr-3 text-amber-400 font-semibold whitespace-nowrap">
                      {m.hardwareControl}
                    </td>
                    <td className="py-2 px-2 text-cyan-300 whitespace-nowrap">
                      {m.midiMessage}
                    </td>
                    <td className="py-2 px-3 text-slate-100">
                      {m.jp8Parameter}
                    </td>
                    <td className="py-2 pl-2 text-slate-400">
                      {m.rangeDescription}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 6 Cols: Interactive Desktop Pro 2.8" ILI9341 320x240 TFT Workstation Preview */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Monitor className="w-4 h-4 text-emerald-400" />
              Simulador Interativo da Tela 2.8&quot; ILI9341 (Workstation Pro)
            </h3>
            <span className="text-xs font-mono text-teal-300">
              JP8ControlSurface.h
            </span>
          </div>

          {/* 320x240 Simulated Hardware TFT Screen */}
          <div
            data-testid="desktop-tft-preview"
            className="bg-[#04060A] border-2 border-slate-700 rounded-lg p-3 font-mono text-xs space-y-2.5 shadow-inner"
          >
            {/* Header Bar */}
            <div className="bg-slate-900 border-b border-amber-500 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-red-500 font-bold text-sm">
                  {SLOT_LABELS[selectedSlot]}
                </span>
                <span className="text-amber-400 font-bold text-[11px] truncate">
                  {patch.name}
                  {simOffset !== 0 ? '*' : ''}
                </span>
                {compareActive && (
                  <span className="px-1.5 py-0.5 text-[9px] bg-red-600 text-white rounded font-bold">
                    CMP
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10px] shrink-0 tabular-nums">
                <span className="text-emerald-400">SD</span>
                <span className="text-cyan-300">CPU {budget.cpuLoadPercentAt44k1}%</span>
              </div>
            </div>

            {/* 6 Direct Section Tabs (Mirroring GPB0..GPB5) */}
            <div className="grid grid-cols-6 gap-1">
              {(['VCO', 'VCF', 'ENV', 'MOD', 'PATCH', 'SYS'] as DesktopPage[]).map(
                (pg) => (
                  <button
                    key={pg}
                    type="button"
                    data-testid={`sim-tab-${pg}`}
                    onClick={() => handleSelectPage(pg)}
                    className={`py-1 text-center rounded text-[10px] font-bold border transition-colors ${
                      activePage === pg
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {pg}
                  </button>
                )
              )}
            </div>

            {/* Contextual Center Visualization Area */}
            <div className="bg-slate-950/90 border border-slate-800 rounded p-2.5 min-h-[142px] flex flex-col justify-between">
              {activePage === 'VCF' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-cyan-300">
                    <span className="font-bold">IR3109 4-POLE OTA FILTER</span>
                    <span>
                      SLOPE -{patch.vcfSlope}dB/oct · HPF {patch.hpfCutoffHz}Hz
                    </span>
                  </div>
                  <svg viewBox="0 0 268 72" className="w-full h-[68px] bg-[#060a12] rounded border border-slate-800/80">
                    <line x1="0" y1="62" x2="268" y2="62" stroke="#1e293b" strokeWidth="1" />
                    <path
                      d={`M 8 34 L ${Math.max(24, kneeX - 18)} 34 Q ${kneeX} ${resPeakY} ${Math.min(258, kneeX + 16)} 46 L ${Math.min(264, kneeX + (patch.vcfSlope === 24 ? 34 : 56))} 66`}
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="2.2"
                    />
                    <circle cx={kneeX} cy={resPeakY + 4} r="3" fill="#f59e0b" />
                  </svg>
                  <div className="flex justify-between text-[10px] text-slate-300 tabular-nums">
                    <span className="text-amber-300">CUT: {displayCutoff} Hz</span>
                    <span>RES: {patch.vcfResonance.toFixed(1)}</span>
                    <span>ENV MOD: {patch.vcfEnvMod.toFixed(1)}</span>
                  </div>
                </div>
              )}

              {activePage === 'VCO' && (
                <div className="space-y-2 text-[11px] tabular-nums">
                  <div className="flex items-center justify-between text-amber-400 font-bold text-[10px]">
                    <span>DUAL VCO-1 &amp; VCO-2 CORE (POLYBLEP)</span>
                    <span>SYNC: {patch.vco2Sync ? 'HARD ON' : 'OFF'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-900/80 border border-slate-800 rounded p-2 space-y-1">
                      <div className="text-cyan-300 font-bold">VCO-1</div>
                      <div className="text-slate-300">WAVE: {patch.vco1Wave}</div>
                      <div className="text-amber-300">X-MOD: {patch.vco1CrossMod.toFixed(1)}</div>
                    </div>
                    <div className="bg-slate-900/80 border border-slate-800 rounded p-2 space-y-1">
                      <div className="text-cyan-300 font-bold">VCO-2</div>
                      <div className="text-slate-300">WAVE: {patch.vco2Wave}</div>
                      <div className="text-emerald-300">
                        DETUNE: {patch.vco2Fine > 0 ? `+${patch.vco2Fine}` : patch.vco2Fine}c
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>SOURCE MIX (F4): VCO1 {100 - patch.sourceMix * 10}% / VCO2 {patch.sourceMix * 10}%</span>
                  </div>
                </div>
              )}

              {activePage === 'ENV' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-emerald-400">
                      {activeEnvBank === 1 ? 'ENV-1 (VCF / PITCH)' : 'ENV-2 (VCA AMPLIFIER)'}
                    </span>
                    <span className="text-amber-300">FADERS F5..F8 ATIVOS</span>
                  </div>
                  <svg viewBox="0 0 268 72" className="w-full h-[68px] bg-[#060a12] rounded border border-slate-800/80">
                    <polygon
                      points={`12,64 ${atkX},12 ${decX},${susY} 188,${susY} ${relX},64`}
                      fill="rgba(16, 185, 129, 0.16)"
                      stroke="#34d399"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="flex justify-between text-[10px] text-emerald-300 tabular-nums">
                    <span>A:{(envA / 1000).toFixed(2)}s</span>
                    <span>D:{(envD / 1000).toFixed(2)}s</span>
                    <span>S:{Math.round(envS * 100)}%</span>
                    <span>R:{(envR / 1000).toFixed(2)}s</span>
                  </div>
                </div>
              )}

              {activePage === 'MOD' && (
                <div className="space-y-2 text-[11px] tabular-nums">
                  <div className="text-amber-400 font-bold text-[10px]">
                    MODULAÇÃO LFO &amp; ALOCADOR DE VOZES (A..H)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-900/80 border border-slate-800 rounded p-2 space-y-1">
                      <div className="text-cyan-300">LFO RATE: {patch.lfoRateHz.toFixed(1)} Hz</div>
                      <div className="text-slate-300">WAVE: {patch.lfoWave}</div>
                    </div>
                    <div className="bg-slate-900/80 border border-slate-800 rounded p-2 space-y-1">
                      <div className="text-amber-300">MODE: {patch.keyAssignMode}</div>
                      <div className="text-emerald-300">VOICES: {targetVoices} MAX</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Bender + Mod Wheel do Launchkey MK4 integrados via MIDI TRS RX1.
                  </div>
                </div>
              )}

              {activePage === 'PATCH' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-amber-400 font-bold">
                      MICROSD 64-PATCH BANK ({SLOT_LABELS[selectedSlot]})
                    </span>
                    <span className="text-emerald-400 truncate">{sdStatusMsg}</span>
                  </div>
                  <div className="grid grid-cols-8 gap-0.5">
                    {SLOT_LABELS.slice(0, 16).map((label, idx) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          setSelectedSlot(idx);
                          setSdStatusMsg(`Slot ${label} selecionado`);
                        }}
                        className={`py-0.5 text-[9px] rounded border ${
                          selectedSlot === idx
                            ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSdStatusMsg(`CARREGADO /JP8_PATCHES/SLOT_${selectedSlot}.JP8`)
                      }
                      className="px-2 py-0.5 text-[10px] bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> LOAD {SLOT_LABELS[selectedSlot]}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSimOffset(0);
                        setSdStatusMsg(`SALVO EM ${SLOT_LABELS[selectedSlot]} (FNV-1a OK)`);
                      }}
                      className="px-2 py-0.5 text-[10px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded flex items-center gap-1"
                    >
                      <Save className="w-3 h-3" /> SAVE {SLOT_LABELS[selectedSlot]}
                    </button>
                  </div>
                </div>
              )}

              {activePage === 'SYS' && (
                <div className="space-y-1.5 text-[10px] tabular-nums">
                  <div className="text-amber-400 font-bold">
                    DIAGNÓSTICO HARDWARE TEENSY 4.1 DESKTOP PRO
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-slate-300">
                    <div>● MCP23017 I2C: <span className="text-emerald-400">0x20 OK</span></div>
                    <div>● CD74HC4067: <span className="text-emerald-400">8CH 12-BIT</span></div>
                    <div>● CATCH/PICKUP: <span className="text-cyan-300">ATIVO</span></div>
                    <div>● MIDI TRS RX1: <span className="text-amber-300">31.250 BPS</span></div>
                  </div>
                  <div className="text-slate-400">
                    Pressione ENC2 para disparar o auto-alinhamento COMPU-TUNE das 8 vozes.
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Dual-Encoder Dock + 8 Voice LEDs */}
            <div className="grid grid-cols-2 gap-2 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10px]">
              <div>
                <span className="text-teal-400 font-bold">ENC1 PARAM: </span>
                <span className="text-slate-100">{activeParamLabel}</span>
              </div>
              <div className="text-right">
                <span className="text-orange-400 font-bold">
                  ENC2 {fineMode ? '[FINE]' : '[COARSE]'}:{' '}
                </span>
                <span className="text-amber-300 tabular-nums">
                  {simOffset >= 0 ? `+${simOffset}` : simOffset}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-8 gap-1">
              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((v, i) => (
                <div
                  key={v}
                  className={`py-0.5 text-center rounded text-[10px] font-bold border ${
                    i < 4
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-900 text-slate-500 border-slate-800'
                  }`}
                >
                  {v}
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Virtual Front-Panel Hardware Controls (BTN1/BTN2 Page Selector + Encoders + Utility Buttons) */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-amber-400 font-bold">MCP23017 PÁGINAS:</span>
              <button
                type="button"
                data-testid="sim-btn2-page-minus"
                onClick={() => handleStepPage(-1)}
                title="Botão 2 (GPB1 · Pino 2 do MCP23017): Desce / Volta Página (-)"
                className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 border border-amber-500/60 rounded text-amber-300 font-bold text-[10px]"
              >
                BTN2: PÁG - (GPB1)
              </button>
              <button
                type="button"
                data-testid="sim-btn1-page-plus"
                onClick={() => handleStepPage(1)}
                title="Botão 1 (GPB0 · Pino 1 do MCP23017): Sobe / Avança Página (+)"
                className="px-2 py-0.5 bg-amber-500 hover:bg-amber-400 border border-amber-300 rounded text-slate-950 font-bold text-[10px]"
              >
                BTN1: PÁG + (GPB0)
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-teal-400 font-bold">ENC1:</span>
              <button
                type="button"
                onClick={() => handleEnc1Step(-1)}
                aria-label="Encoder 1 Anterior"
                className="p-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-slate-200"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleEnc1Step(1)}
                aria-label="Encoder 1 Próximo"
                className="p-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-slate-200"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-orange-400 font-bold">ENC2:</span>
              <button
                type="button"
                onClick={() => handleEnc2Step(-1)}
                className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-slate-200"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => setFineMode((f) => !f)}
                className={`px-2 py-0.5 border rounded text-[10px] ${
                  fineMode
                    ? 'bg-orange-500 text-slate-950 border-orange-400 font-bold'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                FINE
              </button>
              <button
                type="button"
                onClick={() => handleEnc2Step(1)}
                className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-slate-200"
              >
                +
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="sim-btn-compare"
                onClick={() => setCompareActive((c) => !c)}
                className={`px-2 py-0.5 border rounded text-[10px] font-bold ${
                  compareActive
                    ? 'bg-red-600 text-white border-red-400'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                COMPARE
              </button>
              <button
                type="button"
                data-testid="sim-btn-envtoggle"
                onClick={() => {
                  setActiveEnvBank((b) => (b === 1 ? 2 : 1));
                  setActivePage('ENV');
                }}
                className={`px-2 py-0.5 border rounded text-[10px] font-bold ${
                  activeEnvBank === 2
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-emerald-500 text-slate-950 border-emerald-400'
                }`}
              >
                ENV-{activeEnvBank}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* GitHub Cloud Compilation Workflow Architecture Strip */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <GitBranch className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-sm font-semibold text-slate-100">
              Pipeline GitHub Actions Pronto para Compilar seu .HEX na Nuvem
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Zero Dependências Quebradas: Driver MCP23017 Nativo (&lt;Wire.h&gt;) + Teensyduino 1.62
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs font-mono text-amber-400 font-semibold">
              01. Exportar &amp; Subir
            </div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Baixe o pacote <code className="text-slate-100">.zip</code> acima contendo os{' '}
              <strong className="text-slate-100">{projectFiles.length} arquivos</strong> (incl.{' '}
              <code className="text-teal-300">JP8ControlSurface.h</code>) e faça{' '}
              <code className="text-cyan-300">git push</code>.
            </p>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs font-mono text-cyan-400 font-semibold">
              02. Teste DSP &amp; Painel (CI)
            </div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              O Job 1 executa <code className="text-cyan-300">g++ -std=c++17 -Werror</code> validando o DSP, a decodificação Gray-Code dos 2 encoders, o Catch/Pickup dos 8 faders e o checksum dos 64 patches SD.
            </p>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs font-mono text-emerald-400 font-semibold">
              03. Build PlatformIO (.hex)
            </div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              O Job 2 roda <code className="text-emerald-300">pio run -e teensy41</code> usando as libs embutidas do Teensyduino 1.62 (<code className="text-slate-100">Audio, Wire, SD, ILI9341_t3</code>) e gera <code className="text-slate-100">firmware.hex</code>.
            </p>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs font-mono text-slate-200 font-semibold">
              04. Gravar &amp; Montar
            </div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              O firmware detecta automaticamente se o <code className="text-teal-300">MCP23017</code> está conectado — você pode testar áudio e MIDI na protoboard antes mesmo de soldar os faders!
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Cortex-M7 Cycle Budget & Complete Source Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 5 Cols: DSP Engine Configuration, Cycle Budget & Pinout */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                Parâmetros de Compilação (platformio.ini)
              </h3>
              <span className="text-xs font-mono text-emerald-400">
                ● {budget.canRunAt600MHz ? 'Real-Time Nominal' : '▲ Sobrecarga'}
              </span>
            </div>

            {/* Polyphony Voices Slider */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-300 mb-1.5">
                <label htmlFor="teensy-voices">JP8_MAX_VOICES (POLIFONIA)</label>
                <span className="text-amber-400 tabular-nums">
                  {targetVoices} Vozes ({targetVoices * 2} VCOs)
                </span>
              </div>
              <input
                id="teensy-voices"
                type="range"
                min={4}
                max={16}
                step={2}
                value={targetVoices}
                onChange={(e) => setTargetVoices(parseInt(e.target.value, 10))}
                className="w-full jp8-slider"
              />
              <div className="flex justify-between text-xs font-mono text-slate-500 mt-1">
                <span>4 Vozes (JP-4)</span>
                <span>8 Vozes (JP-8 Original)</span>
                <span>16 Vozes (Dual)</span>
              </div>
            </div>

            {/* Internal Oversampling Selector */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-300 mb-1.5">
                <span>JP8_OVERSAMPLE (DSP INTERNO)</span>
                <span className="text-cyan-400 tabular-nums">
                  {oversampling}x ({(44.1 * oversampling).toFixed(1)} kHz)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1 rounded-lg border border-slate-800">
                {([1, 2, 4] as OversamplingFactor[]).map((os) => (
                  <button
                    key={os}
                    type="button"
                    onClick={() => setOversampling(os)}
                    className={`py-1.5 text-xs font-mono rounded transition-colors ${
                      oversampling === os
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {os}x ({(44.1 * os).toFixed(1)} kHz)
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEnableZdfFilter(!enableZdfFilter)}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  enableZdfFilter
                    ? 'bg-slate-950 border-amber-500/70 text-slate-100'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-xs font-mono font-bold text-amber-400">
                  JP8_USE_ZDF={enableZdfFilter ? '1' : '0'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {enableZdfFilter ? 'IR3109 4-Stage Tanh ZDF' : 'Chamberlin Linear SVF'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setEnableBbdChorus(!enableBbdChorus)}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  enableBbdChorus
                    ? 'bg-slate-950 border-cyan-500/70 text-slate-100'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-xs font-mono font-bold text-cyan-400">
                  JP8_STEREO_PAN={enableBbdChorus ? '1' : '0'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {enableBbdChorus ? 'Panning Upper/Lower A..H' : 'Saída Mono (Panel B)'}
                </div>
              </button>
            </div>

            {/* Resource Telemetry Cards */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5">
                <div className="text-xs tracking-wider uppercase text-slate-400 font-mono">
                  CARGA DE CPU (600 MHZ)
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold text-slate-100 tabular-nums">
                    {budget.cpuLoadPercentAt44k1}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">
                    % @ 44.1 kHz
                  </span>
                </div>
                <div className="text-xs font-mono text-emerald-400 mt-1 tabular-nums">
                  {budget.totalCyclesPerSample} / 13605 ciclos
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5">
                <div className="text-xs tracking-wider uppercase text-slate-400 font-mono">
                  USO DE RAM1 (DTCM 512KB)
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold text-slate-100 tabular-nums">
                    {(budget.sramBytesUsed / 1024).toFixed(1)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">
                    KB ({budget.sramPercentOfDTCM}%)
                  </span>
                </div>
                <div className="text-xs font-mono text-cyan-400 mt-1 tabular-nums">
                  Zero Wait-State TCM
                </div>
              </div>
            </div>
          </div>

          {/* Hardware BOM & Teensy 4.1 Complete Pinout Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-cyan-400" />
                Pinagem Consolidada Teensy 4.1 (Desktop Pro)
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-2">Módulo</th>
                    <th className="py-2 px-2">Função</th>
                    <th className="py-2 pl-2">Pinos Teensy 4.1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-slate-300 tabular-nums">
                  <tr>
                    <td className="py-2 pr-2 text-amber-400 font-semibold">TRS MIDI (6N138)</td>
                    <td className="py-2 px-2">Type-A IN / THRU</td>
                    <td className="py-2 pl-2 text-cyan-300">Pino 0 (RX1), Pino 1 (TX1)</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 text-amber-400">DAC PCM5102A</td>
                    <td className="py-2 px-2">I2S Estéreo (SCK=GND)</td>
                    <td className="py-2 pl-2 text-cyan-300">BCLK=21, LRCLK=20, DIN=7</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 text-amber-400">Tela ILI9341</td>
                    <td className="py-2 px-2">TFT 320×240 SPI0</td>
                    <td className="py-2 pl-2 text-cyan-300">CS=10, DC=9, RST=8, 11/12/13</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 text-teal-400 font-semibold">Painel MCP23017</td>
                    <td className="py-2 px-2">2× EC11 + 8 Botões + 2 LEDs</td>
                    <td className="py-2 pl-2 text-teal-300">SDA=18, SCL=19, INT=22 (0x20)</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 text-orange-400 font-semibold">Mux CD74HC4067</td>
                    <td className="py-2 px-2">8× Faders B10K (C0..C7)</td>
                    <td className="py-2 pl-2 text-orange-300">SIG=14(A0), S0..S3=2,3,4,5</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 text-emerald-400">MicroSD Nativo</td>
                    <td className="py-2 px-2">64 Patches (A1..H8)</td>
                    <td className="py-2 pl-2 text-emerald-300">Slot SDIO Integrado (0 pinos)</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 text-slate-400">Botão TUNE</td>
                    <td className="py-2 px-2">Compu-Tune Legado (Opc.)</td>
                    <td className="py-2 pl-2 text-slate-300">Pino 6 (INPUT_PULLUP)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Complete Compilable Repository File Explorer */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <FolderCode className="w-4 h-4 text-amber-400" />
              Explorador de Arquivos do Firmware ({projectFiles.length} arquivos)
            </h3>
            <span className="text-xs font-mono text-slate-400">
              Preset embutido: &quot;{patch.name}&quot;
            </span>
          </div>

          {/* File Selector Tabs */}
          <div
            role="tablist"
            aria-label="Arquivos do Projeto PlatformIO Teensy 4.1"
            className="flex flex-wrap gap-1.5"
          >
            {projectFiles.map((file) => {
              const isSelected = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => setSelectedFilePath(file.path)}
                  className={`px-2.5 py-1.5 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-slate-100'
                  }`}
                >
                  {file.label}
                </button>
              );
            })}
          </div>

          {/* Active File Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs">
            <span className="font-mono text-cyan-300">{activeFile.path}</span>
            <span className="text-slate-400">{activeFile.summary}</span>
          </div>

          {/* Active File Source Code */}
          <pre
            data-testid="teensy-cpp-code"
            className="flex-1 bg-[#05070B] border border-slate-800 rounded-lg p-4 text-xs font-mono text-emerald-300 overflow-auto max-h-[540px] leading-relaxed"
          >
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </section>
  );
};
