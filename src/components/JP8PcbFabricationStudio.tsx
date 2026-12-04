import React, { useState, useMemo } from 'react';
import {
  JP8_PCB_SPEC,
  PCB_COMPONENTS,
  PCB_TRACES,
  PERFBOARD_SOLDER_BRIDGES,
  TFT_EDGE_DOCK_CABLE_MAP,
  SignalDomain,
  buildPcbPads,
  gridToMm,
  formatGridCoord,
  rowToPerfboardLetter,
  generateTonerTransferSvg1to1,
  generateTopSilkscreenSvg1to1,
  validatePcbDrc,
} from '../utils/jp8PcbLayoutEngine';
import {
  Layers,
  Printer,
  Download,
  ShieldCheck,
  Grid,
  Cpu,
  Cable,
  CheckCircle2,
  FlipHorizontal,
  ExternalLink,
  Wrench,
  Stamp,
} from 'lucide-react';

type FabricationTab =
  | 'FENOLITE_XRAY'
  | 'TONER_MASK_1TO1'
  | 'TOP_SILKSCREEN_1TO1'
  | 'UNIVERSAL_PERFBOARD'
  | 'DOCK_PINOUT_GUIDE';

const DOMAIN_COLORS: Record<SignalDomain, { stroke: string; fill: string; badge: string; label: string }> = {
  GND_AUDIO: {
    stroke: '#22d3ee',
    fill: '#083344',
    badge: 'bg-cyan-950 text-cyan-300 border-cyan-700',
    label: 'GND_AUDIO (Estrela Exclusiva DAC · Pino K05)',
  },
  GND_TFT: {
    stroke: '#34d399',
    fill: '#064e3b',
    badge: 'bg-emerald-950 text-emerald-300 border-emerald-700',
    label: 'GND_TFT (Estrela Exclusiva Tela + Blindagem · Pino K18)',
  },
  GND_DIG: {
    stroke: '#94a3b8',
    fill: '#1e293b',
    badge: 'bg-slate-900 text-slate-300 border-slate-700',
    label: 'GND_DIG (Estrela MIDI 6N138 + Painel · Pino Q04)',
  },
  VCC_AUDIO_3V3: {
    stroke: '#f43f5e',
    fill: '#4c0519',
    badge: 'bg-rose-950 text-rose-300 border-rose-700',
    label: '+3.3V_AUDIO (Dedicado DAC B16 + R_VDD 10Ω · Pino K06)',
  },
  VCC_TFT_3V3: {
    stroke: '#fb7185',
    fill: '#881337',
    badge: 'bg-pink-950 text-pink-300 border-pink-700',
    label: '+3.3V_TFT (Dedicado Tela + LED · Pino Q18)',
  },
  I2S_AUDIO: {
    stroke: '#c084fc',
    fill: '#3b0764',
    badge: 'bg-purple-950 text-purple-300 border-purple-700',
    label: 'I2S Áudio (BCK 47Ω · LCK 47Ω · DIN 33Ω → Dock Vertical DAC B16..G16)',
  },
  SPI_TFT: {
    stroke: '#f59e0b',
    fill: '#451a03',
    badge: 'bg-amber-950 text-amber-300 border-amber-700',
    label: 'SPI Tela (SCK c/ 47Ω · MOSI c/ 33Ω · DC · CS · RST)',
  },
  MIDI_OPT: {
    stroke: '#facc15',
    fill: '#422006',
    badge: 'bg-yellow-950 text-yellow-300 border-yellow-700',
    label: 'MIDI TRS P2 Face Norte (B31..B33 → 6N138 → Pino 0 RX1)',
  },
  STAGE2_CTRL: {
    stroke: '#38bdf8',
    fill: '#0c4a6e',
    badge: 'bg-sky-950 text-sky-300 border-sky-700',
    label: 'Expansão Etapa 2 (I2C MCP23017 B23..B26 + Mux 8 Faders Z04..Z09)',
  },
};

export const JP8PcbFabricationStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<FabricationTab>('FENOLITE_XRAY');
  const [mirroredToner, setMirroredToner] = useState<boolean>(true);
  const [mirroredSilk, setMirroredSilk] = useState<boolean>(true);
  const [domainFilter, setDomainFilter] = useState<SignalDomain | 'ALL'>('ALL');
  const [selectedBridgeId, setSelectedBridgeId] = useState<string>('PERF-01');

  const pads = useMemo(() => buildPcbPads(), []);
  const drcReport = useMemo(() => validatePcbDrc(), []);

  const handleDownloadCopperSvg = (mirrored: boolean) => {
    const svgContent = generateTonerTransferSvg1to1(mirrored);
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = mirrored
      ? 'JP8_Teensy41_FACE1_COBRE_100x75mm_1para1_ESPELHADA_Ferro_Danilo_Kosky.svg'
      : 'JP8_Teensy41_FACE1_COBRE_100x75mm_1para1_NORMAL_Danilo_Kosky.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSilkscreenSvg = (mirrored: boolean) => {
    const svgContent = generateTopSilkscreenSvg1to1(mirrored);
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = mirrored
      ? 'JP8_Teensy41_FACE2_COMPONENTES_100x75mm_1para1_ESPELHADA_Ferro_Danilo_Kosky.svg'
      : 'JP8_Teensy41_FACE2_COMPONENTES_100x75mm_1para1_MAPA_MONTAGEM_Danilo_Kosky.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedBridge =
    PERFBOARD_SOLDER_BRIDGES.find((b) => b.id === selectedBridgeId) || PERFBOARD_SOLDER_BRIDGES[0];

  const cartouche = JP8_PCB_SPEC.authorCartouche;
  const dacTopLeft = gridToMm(3.5, 1.5);
  const dacBotRight = gridToMm(16.1, 8.2);
  const dacNozzlePos = gridToMm(5.5, 1.5);
  const midiNozzlePos = gridToMm(32.0, 1.5);

  return (
    <div
      id="pcb-fabrication-studio"
      data-testid="pcb-fabrication-studio"
      className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-6"
    >
      {/* Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>
              REV 3.0 · TOPOLOGIA PLANAR 1:1 (100.0 mm × 75.0 mm) · DAC REAL 32×17 mm · P2 ÁUDIO &amp; MIDI ALINHADOS NA FACE NORTE
            </span>
            <span
              data-testid="drc-status-badge"
              className={`px-2 py-0.5 rounded border font-bold ${
                drcReport.passed
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                  : 'bg-rose-950 text-rose-300 border-rose-500'
              }`}
            >
              {drcReport.passed
                ? `DRC 100% APROVADO: ${drcReport.traceIntersections.length} CRUZAMENTOS · ${drcReport.padCollisions.length} CURTOS · ${drcReport.cartoucheCollisions.length} COLISÕES CARTUCHO`
                : 'ERRO DRC'}
            </span>
            <span
              data-testid="cartouche-author-badge"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border bg-amber-950/80 text-amber-300 border-amber-500 font-bold"
            >
              <Stamp className="w-3.5 h-3.5" />
              <span>CARTUCHO NAS 2 FACES: {cartouche.authorName}</span>
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 mt-1">
            Projeto Completo 2 Faces (Cobre 1:1 + Serigrafia dos Componentes 1:1) &amp; Placa Universal Ilhada — Cartucho &ldquo;Danilo Kosky&rdquo;
          </h3>
          <p className="text-xs text-slate-300 mt-1 max-w-4xl leading-relaxed">
            Revisado com as medidas reais de <strong className="text-purple-300">32.0 mm × 17.0 mm (1.26&quot; × 0.67&quot;)</strong> do seu módulo roxo{' '}
            <strong className="text-purple-300">GY-PCM5102A</strong>: o dock fêmea vertical de 6 pinos fica à direita (<code className="text-cyan-300">B16..G16: VIN, GND, LCK, DIN, BCK, SCK</code>), o corpo de 32×17 mm estende-se para a esquerda (<code className="text-purple-300">Colunas 3.5..16.1</code>) com o jack{' '}
            <strong className="text-emerald-300">P2 3.5mm LINE OUT apontado para a Face Norte (Col 5.5)</strong>, perfeitamente alinhado na mesma face traseira que o{' '}
            <strong className="text-yellow-300">Dock P2 TRS MIDI IN (B31..B33, Col 32.0 na Face Norte)</strong>. Inclui as duas faces 1:1 para transferência térmica com cartucho assinado{' '}
            <strong className="text-amber-300">Danilo Kosky</strong>.
          </p>
        </div>

        {/* Download Actions (PDF 1:1 + SVG 1:1 Both Faces) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/assets/aistudio/Projeto_PCI_Fenolite_e_Placa_Universal_JP8_Teensy41.pdf"
            download="Projeto_PCI_Fenolite_e_Placa_Universal_JP8_Teensy41.pdf"
            data-testid="download-pcb-pdf"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Baixar PDF A4 1:1 (2 Faces + Universal)</span>
          </a>

          <a
            href="/assets/aistudio/Projeto_PCI_Fenolite_e_Placa_Universal_JP8_Teensy41.pdf"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="open-pcb-pdf"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-semibold rounded-lg bg-slate-950 text-slate-200 border border-slate-700 hover:border-emerald-500/70 hover:text-emerald-300 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Abrir PDF 1:1</span>
          </a>

          <button
            type="button"
            onClick={() => handleDownloadCopperSvg(true)}
            data-testid="download-toner-svg-mirrored"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG Face 1 (Cobre)</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadSilkscreenSvg(true)}
            data-testid="download-silkscreen-svg-mirrored"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-semibold rounded-lg bg-purple-500 text-slate-950 hover:bg-purple-400 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG Face 2 (Componentes)</span>
          </button>
        </div>
      </div>

      {/* 5 Main Mode Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
        <button
          type="button"
          data-testid="tab-fenolite-xray"
          onClick={() => setActiveTab('FENOLITE_XRAY')}
          className={`p-3 rounded-lg border text-left transition-all ${
            activeTab === 'FENOLITE_XRAY'
              ? 'bg-emerald-950/60 border-emerald-500 text-slate-100'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-400 font-bold">RAIO-X 1:1 · FENOLITE</span>
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-sm font-bold text-slate-100 mt-1">
            DAC 32×17mm + P2 Face Norte
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Proporção real 1:1 + Cartucho Danilo Kosky
          </div>
        </button>

        <button
          type="button"
          data-testid="tab-toner-mask"
          onClick={() => setActiveTab('TONER_MASK_1TO1')}
          className={`p-3 rounded-lg border text-left transition-all ${
            activeTab === 'TONER_MASK_1TO1'
              ? 'bg-amber-950/60 border-amber-500 text-slate-100'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-amber-400 font-bold">FACE 1 · COBRE 1:1</span>
            <Printer className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-sm font-bold text-slate-100 mt-1">
            Máscara de Cobre (Toner/Ferro)
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Lado da Solda c/ Cartucho Danilo Kosky
          </div>
        </button>

        <button
          type="button"
          data-testid="tab-top-silkscreen"
          onClick={() => setActiveTab('TOP_SILKSCREEN_1TO1')}
          className={`p-3 rounded-lg border text-left transition-all ${
            activeTab === 'TOP_SILKSCREEN_1TO1'
              ? 'bg-purple-950/60 border-purple-500 text-slate-100'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-purple-400 font-bold">FACE 2 · COMPONENTES 1:1</span>
            <Stamp className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-sm font-bold text-slate-100 mt-1">
            Serigrafia Lado Componentes
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Para transferir no topo da placa + Cartucho Danilo Kosky
          </div>
        </button>

        <button
          type="button"
          data-testid="tab-universal-perfboard"
          onClick={() => setActiveTab('UNIVERSAL_PERFBOARD')}
          className={`p-3 rounded-lg border text-left transition-all ${
            activeTab === 'UNIVERSAL_PERFBOARD'
              ? 'bg-cyan-950/60 border-cyan-500 text-slate-100'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-cyan-400 font-bold">PLACA UNIVERSAL 2.54mm</span>
            <Grid className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-sm font-bold text-slate-100 mt-1">
            Grade Ilhada A..AB × 01..38
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Mesma geometria c/ DAC B16..G16 e MIDI B31..B33
          </div>
        </button>

        <button
          type="button"
          data-testid="tab-dock-pinout"
          onClick={() => setActiveTab('DOCK_PINOUT_GUIDE')}
          className={`p-3 rounded-lg border text-left transition-all ${
            activeTab === 'DOCK_PINOUT_GUIDE'
              ? 'bg-rose-950/60 border-rose-500 text-slate-100'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-rose-400 font-bold">PINAGEM &amp; BLINDAGEM</span>
            <Cable className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-sm font-bold text-slate-100 mt-1">
            Guia DAC Vertical &amp; Cabo TFT
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Fotos reais do GY-PCM5102A + Tabela do cabo blindado
          </div>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: FENOLITE / FR4 COMPOSITE X-RAY VIEW (REAL 32x17mm DAC + P2)    */}
      {/* ===================================================================== */}
      {activeTab === 'FENOLITE_XRAY' && (
        <div className="space-y-4">
          {/* Domain Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg p-3">
            <span className="text-xs font-mono text-slate-300 font-semibold">
              FILTRAR CAMADA / DOMÍNIO DE SINAL:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'Todas as Trilhas (Completo)' },
                  { id: 'GND_AUDIO', label: '★ GND_AUDIO (DAC K05)' },
                  { id: 'GND_TFT', label: '★ GND_TFT (Tela K18)' },
                  { id: 'I2S_AUDIO', label: 'Áudio I2S (Dock Vertical B16..G16)' },
                  { id: 'SPI_TFT', label: 'Vídeo SPI (Dock Borda Z12..Z21)' },
                  { id: 'MIDI_OPT', label: 'MIDI TRS Face Norte (B31..B33)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDomainFilter(item.id)}
                  className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors ${
                    domainFilter === item.id
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive X-Ray SVG of the 100mm x 75mm Single-Sided Board */}
          <div className="bg-[#06100e] border border-emerald-900/60 rounded-lg p-3 overflow-x-auto">
            <svg
              viewBox="-4 -6 108 86"
              className="w-full min-w-[900px] h-auto font-mono"
              role="img"
              aria-label="Layout Raio-X Revisão 3.0 com DAC GY-PCM5102A em escala real 32x17mm, saídas P2 de Áudio e MIDI alinhadas na Face Norte e Cartucho Danilo Kosky"
            >
              <defs>
                <pattern id="pcbMmGrid" width="2.54" height="2.54" patternUnits="userSpaceOnUse" x="3.0" y="3.2">
                  <circle cx="0" cy="0" r="0.18" fill="#1e293b" />
                </pattern>
              </defs>

              {/* FR4 / Fenolite Substrate Base */}
              <rect
                x="0"
                y="0"
                width={JP8_PCB_SPEC.widthMm}
                height={JP8_PCB_SPEC.heightMm}
                rx="1.5"
                fill="#071712"
                stroke="#10b981"
                strokeWidth="0.45"
              />
              <rect
                x="0"
                y="0"
                width={JP8_PCB_SPEC.widthMm}
                height={JP8_PCB_SPEC.heightMm}
                fill="url(#pcbMmGrid)"
              />

              {/* North Panel P2 Alignment Callout Banner */}
              <text x="50" y="-3.2" fill="#6ee7b7" fontSize="1.95" textAnchor="middle" fontWeight="bold">
                ◄─── FACE NORTE TRASEIRA: SAÍDA P2 ÁUDIO DAC (Col 5.5) E ENTRADA P2 MIDI TRS (Col 32.0) ALINHADAS ───►
              </text>

              {/* 1. EXACT 1:1 GY-PCM5102A PURPLE DAC MODULE FOOTPRINT (32.0 mm x 17.0 mm) */}
              <rect
                x={dacTopLeft.xMm}
                y={dacTopLeft.yMm}
                width={Number((dacBotRight.xMm - dacTopLeft.xMm).toFixed(2))}
                height={Number((dacBotRight.yMm - dacTopLeft.yMm).toFixed(2))}
                rx="0.9"
                fill="#4c1d95"
                fillOpacity="0.34"
                stroke="#c084fc"
                strokeWidth="0.45"
                strokeDasharray="1.3,0.7"
              />
              {/* DAC North-Facing Black P2 3.5mm Stereo Jack Barrel */}
              <rect
                x={dacNozzlePos.xMm - 3.0}
                y={dacTopLeft.yMm - 2.3}
                width="6.0"
                height="6.2"
                rx="0.5"
                fill="#090d16"
                stroke="#e879f9"
                strokeWidth="0.4"
              />
              <text
                x={dacNozzlePos.xMm}
                y={dacTopLeft.yMm - 2.8}
                fill="#f0abfc"
                fontSize="1.45"
                textAnchor="middle"
                fontWeight="bold"
              >
                ▲ P2 LINE OUT (DAC) ▲
              </text>
              <text
                x={(dacTopLeft.xMm + dacBotRight.xMm) / 2 - 1.5}
                y={dacTopLeft.yMm + 6.4}
                fill="#f3e8ff"
                fontSize="1.8"
                textAnchor="middle"
                fontWeight="bold"
              >
                GY-PCM5102A REAL 1:1
              </text>
              <text
                x={(dacTopLeft.xMm + dacBotRight.xMm) / 2 - 1.5}
                y={dacTopLeft.yMm + 8.5}
                fill="#d8b4fe"
                fontSize="1.45"
                textAnchor="middle"
              >
                32.0 mm × 17.0 mm (1.26&quot; × 0.67&quot;)
              </text>
              <text
                x={(dacTopLeft.xMm + dacBotRight.xMm) / 2 - 1.5}
                y={dacTopLeft.yMm + 10.4}
                fill="#c084fc"
                fontSize="1.3"
                textAnchor="middle"
              >
                Dock Vertical 6P à Direita (B16..G16)
              </text>

              {/* 2. TRS MIDI IN NORTH-EDGE P2 JACK FOOTPRINT (B31..B33) */}
              <rect
                x={midiNozzlePos.xMm - 4.2}
                y={dacTopLeft.yMm}
                width="8.4"
                height="9.0"
                rx="0.7"
                fill="#422006"
                fillOpacity="0.4"
                stroke="#facc15"
                strokeWidth="0.4"
                strokeDasharray="1.1,0.6"
              />
              <rect
                x={midiNozzlePos.xMm - 2.8}
                y={dacTopLeft.yMm - 2.3}
                width="5.6"
                height="3.2"
                rx="0.45"
                fill="#090d16"
                stroke="#facc15"
                strokeWidth="0.4"
              />
              <text
                x={midiNozzlePos.xMm}
                y={dacTopLeft.yMm - 2.8}
                fill="#fef08a"
                fontSize="1.45"
                textAnchor="middle"
                fontWeight="bold"
              >
                ▲ P2 MIDI TRS IN (B31..B33) ▲
              </text>

              {/* 3. Teensy 4.1 Dual Female Dock Outline (Center) */}
              <rect
                x="9.2"
                y="26.8"
                width="62.2"
                height="18.8"
                rx="1"
                fill="#064e3b"
                fillOpacity="0.35"
                stroke="#10b981"
                strokeWidth="0.45"
              />
              <text x="40.3" y="35.6" fill="#ecfdf5" fontSize="2.2" textAnchor="middle" fontWeight="bold">
                U1: DOCK DUPLO FÊMEA TEENSY 4.1 (2×24 PINOS · 600 MHz)
              </text>
              <text x="40.3" y="38.1" fill="#6ee7b7" fontSize="1.5" textAnchor="middle">
                Linha K (Sup): VIN, GND_AUDIO(K05), 3V3_AUD(K06), 22..13(SCK), GND_TFT(K18), 41..33
              </text>
              <text x="40.3" y="40.2" fill="#6ee7b7" fontSize="1.5" textAnchor="middle">
                Linha Q (Inf): GND_DIG(Q04), 0(RX1)..7(DIN), 8(RST), 9(DC), 10(CS), 11(SDI), 12(NC), 3V3_TFT(Q18)
              </text>

              {/* 4. TFT Anti-Crosstalk Edge Female Dock Zone (Bottom Center) */}
              <rect
                x="28.0"
                y="50.5"
                width="26.5"
                height="19.0"
                rx="1"
                fill="#451a03"
                fillOpacity="0.3"
                stroke="#f59e0b"
                strokeWidth="0.35"
                strokeDasharray="1,0.8"
              />
              <text x="29.0" y="52.6" fill="#fde68a" fontSize="1.55" fontWeight="bold">
                ZONA TELA TFT (GND_TFT · K18)
              </text>
              <text x="29.0" y="54.4" fill="#fbbf24" fontSize="1.28">
                R_SCK(47Ω) + R_MOSI(33Ω) + Dock 10P
              </text>

              {/* 5. MIDI 6N138 Optocoupler Zone (Right — Below North MIDI P2 Jack) */}
              <rect
                x="78.8"
                y="24.2"
                width="13.5"
                height="11.5"
                rx="0.9"
                fill="#422006"
                fillOpacity="0.32"
                stroke="#facc15"
                strokeWidth="0.35"
              />
              <text x="85.5" y="29.5" fill="#fef08a" fontSize="1.55" textAnchor="middle" fontWeight="bold">
                U2: 6N138
              </text>
              <text x="85.5" y="31.3" fill="#fde047" fontSize="1.25" textAnchor="middle">
                J32..M35
              </text>

              {/* 6. AUTHOR CARTOUCHE "Danilo Kosky" (Bottom Right — Present on BOTH Faces) */}
              <g data-testid="xray-danilo-kosky-cartouche">
                <rect
                  x={cartouche.xMm}
                  y={cartouche.yMm}
                  width={cartouche.widthMm}
                  height={cartouche.heightMm}
                  rx="0.8"
                  fill="#1c1917"
                  stroke="#f59e0b"
                  strokeWidth="0.45"
                />
                <rect
                  x={cartouche.xMm + 0.8}
                  y={cartouche.yMm + 0.8}
                  width={cartouche.widthMm - 1.6}
                  height={cartouche.heightMm - 1.6}
                  rx="0.5"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="0.22"
                />
                <line
                  x1={cartouche.xMm + 0.8}
                  y1={cartouche.yMm + 3.6}
                  x2={cartouche.xMm + cartouche.widthMm - 0.8}
                  y2={cartouche.yMm + 3.6}
                  stroke="#fbbf24"
                  strokeWidth="0.22"
                />
                <text
                  x={cartouche.xMm + cartouche.widthMm / 2}
                  y={cartouche.yMm + 2.65}
                  fill="#fde68a"
                  fontSize="1.35"
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {cartouche.projectTitle}
                </text>
                <text
                  x={cartouche.xMm + cartouche.widthMm / 2}
                  y={cartouche.yMm + 7.2}
                  fill="#ffffff"
                  fontSize="2.75"
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {cartouche.authorName}
                </text>
                <text
                  x={cartouche.xMm + cartouche.widthMm / 2}
                  y={cartouche.yMm + 9.65}
                  fill="#fbbf24"
                  fontSize="1.2"
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {cartouche.revision} · FACE 1 &amp; FACE 2
                </text>
              </g>

              {/* Copper Traces */}
              {PCB_TRACES.map((tr) => {
                const isDimmed = domainFilter !== 'ALL' && tr.domain !== domainFilter;
                const style = DOMAIN_COLORS[tr.domain];
                const pointsAttr = tr.pointsGrid
                  .map((pt) => {
                    const { xMm, yMm } = gridToMm(pt.col, pt.row);
                    return `${xMm},${yMm}`;
                  })
                  .join(' ');
                return (
                  <g key={tr.id} opacity={isDimmed ? 0.14 : 0.95}>
                    <polyline
                      points={pointsAttr}
                      fill="none"
                      stroke={style.stroke}
                      strokeWidth={tr.widthMm}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}

              {/* Component Solder Pads (1.9-2.0mm outer ring / 0.85mm drill hole) */}
              {pads.map((p) => {
                const isDimmed = domainFilter !== 'ALL' && p.domain !== domainFilter;
                const style = DOMAIN_COLORS[p.domain];
                const rOuter = p.outerDiameterMm / 2;
                const rDrill = p.drillMm / 2;
                return (
                  <g key={p.id} opacity={isDimmed ? 0.2 : 1}>
                    {p.isSquare ? (
                      <rect
                        x={p.xMm - rOuter}
                        y={p.yMm - rOuter}
                        width={p.outerDiameterMm}
                        height={p.outerDiameterMm}
                        fill={style.stroke}
                        stroke="#020617"
                        strokeWidth="0.15"
                      />
                    ) : (
                      <circle
                        cx={p.xMm}
                        cy={p.yMm}
                        r={rOuter}
                        fill={style.stroke}
                        stroke="#020617"
                        strokeWidth="0.15"
                      />
                    )}
                    <circle cx={p.xMm} cy={p.yMm} r={rDrill} fill="#020617" />
                    <text
                      x={p.xMm + 0.3}
                      y={p.yMm - 1.25}
                      fill="#f8fafc"
                      fontSize="0.88"
                      textAnchor="start"
                      fontWeight="bold"
                      transform={`rotate(-55, ${p.xMm + 0.3}, ${p.yMm - 1.25})`}
                    >
                      {p.pinLabel}
                    </text>
                  </g>
                );
              })}

              {/* Edge Callout Labels */}
              <text x="62.5" y="4.2" fill="#7dd3fc" fontSize="1.5" textAnchor="middle" fontWeight="bold">
                ▲ J_I2C: PAINEL 4P (B23..B26) ▲
              </text>
              <text x="16.5" y="73.6" fill="#7dd3fc" fontSize="1.55" textAnchor="middle" fontWeight="bold">
                ▼ J_MUX: 8 FADERS 6P (Z04..Z09) ▼
              </text>
              <text x="43.5" y="73.6" fill="#fbbf24" fontSize="1.65" textAnchor="middle" fontWeight="bold">
                ▼ J_TFT_EDGE: DOCK BORDA 10P (Z12..Z21 · ZERO CRUZAMENTO) ▼
              </text>
            </svg>
          </div>

          {/* 3-Column Engineering Highlights of Revision v3.0 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950 border border-purple-800/60 rounded-lg p-4 space-y-1.5">
              <div className="text-xs font-mono text-purple-400 font-bold">
                1. PROPORÇÃO REAL 1:1 DO DAC GY-PCM5102A (32.0 × 17.0 mm)
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Conforme as fotos do seu anúncio (<code className="text-purple-300">32mm/1.26in × 17mm/0.67in</code>), quando o jack P2 preto (<code className="text-emerald-300">LINE OUT</code>) aponta para a <strong className="text-slate-100">Face Norte</strong>, a barra de 6 pinos fica na lateral direita (<code className="text-cyan-300">Coluna 16, Linhas B16..G16</code>) na ordem exata de cima para baixo:{' '}
                <code className="text-rose-300">B16=VIN</code>, <code className="text-cyan-300">C16=GND</code>, <code className="text-purple-300">D16=LCK</code>, <code className="text-purple-300">E16=DIN</code>, <code className="text-purple-300">F16=BCK</code> e <code className="text-cyan-300">G16=SCK (GND)</code>.
              </p>
            </div>

            <div className="bg-slate-950 border border-yellow-800/60 rounded-lg p-4 space-y-1.5">
              <div className="text-xs font-mono text-yellow-400 font-bold">
                2. P2 TRS MIDI IN ALINHADO NA MESMA FACE NORTE DO P2 DO DAC
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                O dock P2 TRS MIDI (<code className="text-yellow-300">J_MIDI_EDGE</code>) foi posicionado na <strong className="text-slate-100">Face Norte (<code className="text-yellow-300">B31..B33</code>)</strong> com o bocal de 3.5 mm apontado para o Norte (<code className="text-yellow-300">Col 32.0</code>), alinhado na mesma face traseira do gabinete que o jack P2 <code className="text-emerald-300">LINE OUT</code> do DAC (<code className="text-purple-300">Col 5.5</code>), com o optoacoplador <code className="text-yellow-300">6N138</code> logo abaixo (<code className="text-yellow-300">J32..M35</code>).
              </p>
            </div>

            <div className="bg-slate-950 border border-amber-800/60 rounded-lg p-4 space-y-1.5">
              <div className="text-xs font-mono text-amber-400 font-bold">
                3. DUAS FACES 1:1 IMPRIMÍVEIS + CARTUCHO &ldquo;Danilo Kosky&rdquo;
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Agora você conta com a <strong className="text-amber-300">Face 1 (Cobre Inferior 1:1)</strong> e a <strong className="text-purple-300">Face 2 (Lado dos Componentes / Serigrafia 1:1)</strong> prontas para transferência térmica com ferro quente em ambos os lados da placa, ambas gravadas com o cartucho de engenharia <strong className="text-slate-100">&ldquo;Danilo Kosky&rdquo;</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: FACE 1 — 1:1 TONER TRANSFER COPPER MASK                        */}
      {/* ===================================================================== */}
      {activeTab === 'TONER_MASK_1TO1' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-amber-700/60 rounded-lg p-3.5">
            <div className="space-y-0.5">
              <div className="text-xs font-mono text-amber-400 font-bold">
                FACE 1 — MÁSCARA DE COBRE 1:1 (LADO DA SOLDA) · CARTUCHO &ldquo;Danilo Kosky&rdquo; · DRC: 0 CRUZAMENTOS
              </div>
              <div className="text-xs text-slate-300">
                Use o modo <strong className="text-amber-300">ESPELHADO (MIRRORED)</strong> para imprimir a laser e transferir com ferro quente no lado cobreado: ao transferir para o cobre, todas as trilhas e a inscrição{' '}
                <strong className="text-slate-100">Danilo Kosky</strong> ficam na orientação de leitura correta!
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMirroredToner((prev) => !prev)}
                data-testid="toggle-mirror-mask"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-bold rounded-lg bg-slate-800 text-amber-300 border border-amber-500/50 hover:bg-slate-700 transition-colors"
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                <span>
                  Face 1 (Cobre): {mirroredToner ? 'ESPELHADA (Pronta p/ Ferro Quente)' : 'NORMAL (Leitura Direta)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadCopperSvg(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Face 1 Espelhada (SVG)</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadCopperSvg(false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-semibold rounded-lg bg-slate-900 text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Face 1 Normal (SVG)</span>
              </button>
            </div>
          </div>

          {/* Pure Black & White 1:1 Preview */}
          <div className="bg-white border-4 border-slate-700 rounded-lg p-6 flex flex-col items-center justify-center overflow-x-auto">
            <div className="text-xs font-mono text-slate-900 font-bold mb-3">
              FACE 1 (COBRE) 100.0 mm × 75.0 mm — {mirroredToner ? 'MODO ESPELHADO (TONER TRANSFER NO COBRE)' : 'MODO NORMAL'} · CARTUCHO DANILO KOSKY
            </div>
            <div
              data-testid="copper-face-svg-preview"
              className="flex items-center justify-center border border-slate-300 p-2 bg-white"
              dangerouslySetInnerHTML={{
                __html: generateTonerTransferSvg1to1(mirroredToner).replace(
                  'width="100mm" height="75mm"',
                  'width="660" height="495"'
                ),
              }}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: FACE 2 — 1:1 TOP COMPONENT SILKSCREEN MASK                     */}
      {/* ===================================================================== */}
      {activeTab === 'TOP_SILKSCREEN_1TO1' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-purple-700/60 rounded-lg p-3.5">
            <div className="space-y-0.5">
              <div className="text-xs font-mono text-purple-400 font-bold">
                FACE 2 — SERIGRAFIA DO LADO DOS COMPONENTES 1:1 (TOPO ISOLANTE DA PLACA) · CARTUCHO &ldquo;Danilo Kosky&rdquo;
              </div>
              <div className="text-xs text-slate-300">
                Esta face mostra a posição real 1:1 do <strong className="text-purple-300">DAC 32×17 mm</strong>, dos dois jacks <strong className="text-emerald-300">P2 na Face Norte</strong>, dos resistores, capacitores, docks fêmea e o cartucho{' '}
                <strong className="text-amber-300">Danilo Kosky</strong>. Imprima no modo{' '}
                <strong className="text-purple-300">ESPELHADO PARA FERRO QUENTE</strong> para transferir o toner diretamente sobre a face superior lisa (sem cobre) do fenolite/fibra de vidro após furar os 4 cantos guia!
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMirroredSilk((prev) => !prev)}
                data-testid="toggle-mirror-silkscreen"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-bold rounded-lg bg-slate-800 text-purple-300 border border-purple-500/50 hover:bg-slate-700 transition-colors"
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                <span>
                  Face 2 (Componentes):{' '}
                  {mirroredSilk ? 'ESPELHADA (Pronta p/ Ferro Quente no Topo)' : 'NORMAL (Mapa Visual de Montagem)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadSilkscreenSvg(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-bold rounded-lg bg-purple-500 text-slate-950 hover:bg-purple-400 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Face 2 Espelhada p/ Ferro (SVG)</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadSilkscreenSvg(false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-semibold rounded-lg bg-slate-900 text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Face 2 Normal (SVG)</span>
              </button>
            </div>
          </div>

          {/* Pure Black & White 1:1 Top Silkscreen Preview */}
          <div className="bg-white border-4 border-purple-800 rounded-lg p-6 flex flex-col items-center justify-center overflow-x-auto">
            <div className="text-xs font-mono text-slate-900 font-bold mb-3">
              FACE 2 (LADO DOS COMPONENTES / SERIGRAFIA) 100.0 mm × 75.0 mm —{' '}
              {mirroredSilk
                ? 'ESPELHADA P/ TRANSFERÊNCIA A FERRO QUENTE NO TOPO DA PLACA'
                : 'VISTA NORMAL DE MONTAGEM DOS COMPONENTES'}{' '}
              · CARTUCHO DANILO KOSKY
            </div>
            <div
              data-testid="silkscreen-face-svg-preview"
              className="flex items-center justify-center border border-slate-300 p-2 bg-white"
              dangerouslySetInnerHTML={{
                __html: generateTopSilkscreenSvg1to1(mirroredSilk).replace(
                  'width="100mm" height="75mm"',
                  'width="660" height="495"'
                ),
              }}
            />
          </div>

          {/* How to align Face 1 and Face 2 perfectly */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-purple-400 font-bold">1. FURE OS 4 CANTOS M3 APÓS A CORROSÃO</div>
              <p className="text-slate-300 mt-1 font-sans">
                Depois de transferir e corroer a <strong>Face 1 (Cobre)</strong>, fure os 4 furos de fixação M3 nos cantos da placa. Eles servem como gabarito ótico exato entre o lado do cobre e o lado dos componentes.
              </p>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-purple-400 font-bold">2. ALINHE A FACE 2 PELOS 4 FUROS CONTRA A LUZ</div>
              <p className="text-slate-300 mt-1 font-sans">
                Posicione a folha impressa da <strong>Face 2 (Espelhada)</strong> com o toner voltado para a face superior lisa (isolante) da placa, alinhando os 4 alvos dos cantos com os furos M3 contra uma lâmpada.
              </p>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-purple-400 font-bold">3. APLIQUE O FERRO QUENTE POR 2 MINUTOS</div>
              <p className="text-slate-300 mt-1 font-sans">
                Passe o ferro quente no lado superior e remova o papel em água morna: a placa ficará com serigrafia profissional mostrando cada componente, os dois jacks P2 na Face Norte e o cartucho <strong>Danilo Kosky</strong>!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: UNIVERSAL PERFBOARD (PLACA DE CIRCUITO UNIVERSAL ILHADA 2.54mm)*/}
      {/* ===================================================================== */}
      {activeTab === 'UNIVERSAL_PERFBOARD' && (
        <div className="space-y-4">
          <div className="bg-slate-950 border border-cyan-800/60 rounded-lg p-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-cyan-400 font-bold">
                  PROJETO 02: PLACA DE CIRCUITO UNIVERSAL ILHADA PADRÃO 2.54 mm (10 × 7.5 cm — 38 COLUNAS × 28 LINHAS)
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Usa exatamente a mesma disposição física 1:1: o dock vertical de 6 pinos do DAC vai em{' '}
                  <code className="text-purple-300">B16..G16</code> (com o corpo 32×17 mm estendendo-se até a Coluna 4 e o P2 apontado para a Face Norte), e o dock P2 TRS MIDI vai em{' '}
                  <code className="text-yellow-300">B31..B33</code> na mesma Face Norte!
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 shrink-0">
                100% Mesma Geometria Planar (0 Cruzamentos)
              </span>
            </div>
          </div>

          {/* Interactive Universal Perfboard Matrix SVG (Columns 01..38 x Rows A..AB) */}
          <div className="bg-[#1a1308] border-2 border-amber-700/70 rounded-lg p-3 overflow-x-auto">
            <svg
              viewBox="-6 -6 112 87"
              className="w-full min-w-[900px] h-auto font-mono"
              role="img"
              aria-label="Mapa de Furos Coordenados A..AB por 01..38 para Placa de Circuito Universal Ilhada 2.54mm"
            >
              {/* Classic Phenolic Universal Perfboard Amber/Brown Base */}
              <rect
                x="0"
                y="0"
                width={JP8_PCB_SPEC.widthMm}
                height={JP8_PCB_SPEC.heightMm}
                rx="1.5"
                fill="#291d0e"
                stroke="#d97706"
                strokeWidth="0.5"
              />

              {/* Column Number Headers (01..38) along Top & Bottom */}
              {Array.from({ length: JP8_PCB_SPEC.cols }, (_, idx) => {
                const col = idx + 1;
                const { xMm } = gridToMm(col, 1);
                return (
                  <g key={`col-hdr-${col}`}>
                    <text
                      x={xMm}
                      y="1.6"
                      fill={col % 5 === 0 || col === 16 ? '#fde047' : '#a1a1aa'}
                      fontSize="1.15"
                      textAnchor="middle"
                      fontWeight={col % 5 === 0 || col === 16 ? 'bold' : 'normal'}
                    >
                      {col < 10 ? `0${col}` : col}
                    </text>
                    <text
                      x={xMm}
                      y={JP8_PCB_SPEC.heightMm - 0.6}
                      fill={col % 5 === 0 || col === 16 ? '#fde047' : '#a1a1aa'}
                      fontSize="1.15"
                      textAnchor="middle"
                    >
                      {col < 10 ? `0${col}` : col}
                    </text>
                  </g>
                );
              })}

              {/* Row Letter Headers (A..AB) along Left & Right */}
              {Array.from({ length: JP8_PCB_SPEC.rows }, (_, idx) => {
                const row = idx + 1;
                const { yMm } = gridToMm(1, row);
                const letter = rowToPerfboardLetter(row);
                return (
                  <g key={`row-hdr-${row}`}>
                    <text
                      x="1.1"
                      y={yMm + 0.4}
                      fill={row === 2 || row === 11 || row === 17 || row === 26 ? '#fde047' : '#a1a1aa'}
                      fontSize="1.2"
                      textAnchor="middle"
                      fontWeight="bold"
                    >
                      {letter}
                    </text>
                    <text
                      x={JP8_PCB_SPEC.widthMm - 1.1}
                      y={yMm + 0.4}
                      fill={row === 2 || row === 11 || row === 17 || row === 26 ? '#fde047' : '#a1a1aa'}
                      fontSize="1.2"
                      textAnchor="middle"
                      fontWeight="bold"
                    >
                      {letter}
                    </text>
                  </g>
                );
              })}

              {/* All 38 x 28 = 1,064 Copper Island Rings of the Universal Perfboard */}
              {Array.from({ length: JP8_PCB_SPEC.rows }, (_, rIdx) =>
                Array.from({ length: JP8_PCB_SPEC.cols }, (__, cIdx) => {
                  const col = cIdx + 1;
                  const row = rIdx + 1;
                  const { xMm, yMm } = gridToMm(col, row);
                  return (
                    <g key={`hole-${col}-${row}`}>
                      <circle cx={xMm} cy={yMm} r="0.72" fill="none" stroke="#92400e" strokeWidth="0.22" />
                      <circle cx={xMm} cy={yMm} r="0.32" fill="#090603" />
                    </g>
                  );
                })
              )}

              {/* 1:1 DAC Outline on Perfboard */}
              <rect
                x={dacTopLeft.xMm}
                y={dacTopLeft.yMm}
                width={Number((dacBotRight.xMm - dacTopLeft.xMm).toFixed(2))}
                height={Number((dacBotRight.yMm - dacTopLeft.yMm).toFixed(2))}
                rx="0.8"
                fill="none"
                stroke="#c084fc"
                strokeWidth="0.45"
                strokeDasharray="1.2,0.7"
              />

              {/* Cartouche Danilo Kosky on Perfboard */}
              <rect
                x={cartouche.xMm}
                y={cartouche.yMm}
                width={cartouche.widthMm}
                height={cartouche.heightMm}
                rx="0.7"
                fill="#1c1308"
                stroke="#fbbf24"
                strokeWidth="0.4"
              />
              <text
                x={cartouche.xMm + cartouche.widthMm / 2}
                y={cartouche.yMm + 6.8}
                fill="#fef08a"
                fontSize="2.5"
                textAnchor="middle"
                fontWeight="bold"
              >
                {cartouche.authorName}
              </text>

              {/* Solder Bridges & Point-to-Point Perfboard Paths */}
              {PCB_TRACES.map((tr) => {
                const style = DOMAIN_COLORS[tr.domain];
                const pointsAttr = tr.pointsGrid
                  .map((pt) => {
                    const { xMm, yMm } = gridToMm(pt.col, pt.row);
                    return `${xMm},${yMm}`;
                  })
                  .join(' ');
                return (
                  <polyline
                    key={`perf-tr-${tr.id}`}
                    points={pointsAttr}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.9"
                  />
                );
              })}

              {/* Active Component Pins Highlighted */}
              {pads.map((p) => {
                const style = DOMAIN_COLORS[p.domain];
                return (
                  <g key={`perf-pad-${p.id}`}>
                    <circle
                      cx={p.xMm}
                      cy={p.yMm}
                      r="0.92"
                      fill={style.stroke}
                      stroke="#000000"
                      strokeWidth="0.15"
                    />
                    <circle cx={p.xMm} cy={p.yMm} r="0.34" fill="#000000" />
                    <text
                      x={p.xMm + 0.25}
                      y={p.yMm - 1.1}
                      fill="#ffffff"
                      fontSize="0.85"
                      textAnchor="start"
                      fontWeight="bold"
                      transform={`rotate(-55, ${p.xMm + 0.25}, ${p.yMm - 1.1})`}
                    >
                      {p.pinLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive 10 Guided Perfboard Solder Bridges Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-1.5">
              <div className="text-xs font-mono text-cyan-400 font-bold mb-2">
                ROTEIRO DE SOLDAGEM NA PLACA UNIVERSAL (10 LIGAÇÕES PLANARES):
              </div>
              {PERFBOARD_SOLDER_BRIDGES.map((bridge) => {
                const isSelected = bridge.id === selectedBridge.id;
                const domainStyle = DOMAIN_COLORS[bridge.domain];
                return (
                  <button
                    key={bridge.id}
                    type="button"
                    onClick={() => setSelectedBridgeId(bridge.id)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs font-mono transition-colors ${
                      isSelected
                        ? 'bg-slate-800 border-cyan-400 text-slate-100'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-400">{bridge.id}</span>
                      <span className={`px-1.5 py-0.5 text-[10px] rounded border ${domainStyle.badge}`}>
                        {bridge.wireType.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="font-sans font-semibold text-slate-100 mt-1">{bridge.netName}</div>
                    <div className="text-[11px] text-cyan-300 mt-0.5">
                      {bridge.fromCoord} ──► {bridge.toCoord}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-4">
              <div className="border-b border-slate-800 pb-3">
                <div className="text-xs font-mono text-amber-400 font-bold">
                  DETALHE DA PONTE SELECIONADA · {selectedBridge.id}
                </div>
                <h4 className="text-base font-bold text-slate-100 mt-0.5">{selectedBridge.netName}</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
                  <div className="text-slate-400">FURO DE ORIGEM:</div>
                  <div className="text-cyan-300 font-bold text-sm mt-0.5">{selectedBridge.fromCoord}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
                  <div className="text-slate-400">FURO DE DESTINO:</div>
                  <div className="text-emerald-300 font-bold text-sm mt-0.5">{selectedBridge.toCoord}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-mono text-slate-400">
                  SEQUÊNCIA EXATA DE FUROS NA GRADE (LINHA A..AB × COLUNA 01..38):
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedBridge.pathCoords.map((coord, i) => (
                    <React.Fragment key={coord}>
                      <span className="px-2 py-1 text-xs font-mono font-bold rounded bg-slate-900 text-amber-300 border border-slate-700">
                        {coord}
                      </span>
                      {i < selectedBridge.pathCoords.length - 1 && (
                        <span className="text-slate-500 font-mono">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900/90 border border-cyan-900/60 rounded-lg p-3.5 text-xs text-slate-200 leading-relaxed">
                <div className="font-mono text-cyan-400 font-bold mb-1">
                  INSTRUÇÃO DE BANCADA PASSO A PASSO:
                </div>
                {selectedBridge.instructions}
              </div>

              {/* Quick Component Coordinates Summary Table on the Universal Board */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-mono text-slate-300 font-bold">
                  POSIÇÃO DOS DOCKS FÊMEA NA PLACA UNIVERSAL (38×28 FUROS):
                </div>
                <div className="overflow-x-auto border border-slate-800 rounded">
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className="bg-slate-900 text-slate-400 border-b border-slate-800">
                        <th className="py-1.5 px-2.5">Componente / Dock</th>
                        <th className="py-1.5 px-2.5">Coordenadas dos Pinos</th>
                        <th className="py-1.5 px-2.5">Formato / Dimensão Real</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-slate-300">
                      {PCB_COMPONENTS.map((comp) => (
                        <tr key={comp.id}>
                          <td className="py-1.5 px-2.5 font-bold text-slate-100">{comp.title}</td>
                          <td className="py-1.5 px-2.5 text-amber-300">
                            {formatGridCoord(comp.colStart, comp.rowStart)} até{' '}
                            {formatGridCoord(comp.colEnd, comp.rowEnd)}
                          </td>
                          <td className="py-1.5 px-2.5 text-cyan-300">{comp.packageType}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: ANTI-INTERFERENCE DOCK PINOUT GUIDE (TFT EDGE & DAC DIRECT)    */}
      {/* ===================================================================== */}
      {activeTab === 'DOCK_PINOUT_GUIDE' && (
        <div className="space-y-5">
          {/* Top 2 Cards: Direct Vertical DAC Dock vs Edge TFT Dock */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-950 border border-purple-800/70 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-purple-400 font-bold">
                  DOCK 1: DAC GY-PCM5102A (32×17mm · DOCK VERTICAL B16..G16 + P2 NA FACE NORTE)
                </span>
                <Cpu className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Com o módulo roxo <strong className="text-purple-300">GY-PCM5102A (32.0 mm × 17.0 mm)</strong> montado com os componentes voltados para cima e o conector <strong className="text-emerald-300">P2 3.5mm LINE OUT apontado para a Face Norte</strong>, o header de 6 pinos fica verticalmente na borda direita (<code className="text-purple-300">Coluna 16, Linhas B16 a G16</code>):
              </p>
              <div className="overflow-x-auto border border-slate-800 rounded">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800">
                      <th className="py-1.5 px-2.5">Furo no Dock</th>
                      <th className="py-1.5 px-2.5">Pino GY-PCM5102A</th>
                      <th className="py-1.5 px-2.5">Ligação Planar na Placa (Zero Cabos)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-slate-200">
                    <tr>
                      <td className="py-1.5 px-2.5 text-amber-300 font-bold">B16 (Topo)</td>
                      <td className="py-1.5 px-2.5 text-rose-300 font-bold">VIN (+3.3V)</td>
                      <td className="py-1.5 px-2.5">Trilha direta do Pino 3.3V Superior (K06) + C_DAC (10µF // 100nF)</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 text-amber-300 font-bold">C16 (Pino 2)</td>
                      <td className="py-1.5 px-2.5 text-cyan-300 font-bold">GND (AGND)</td>
                      <td className="py-1.5 px-2.5">Trilha exclusiva do GND Superior-Esquerdo da Teensy (K05)</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 text-amber-300 font-bold">D16 (Pino 3)</td>
                      <td className="py-1.5 px-2.5 text-purple-300 font-bold">LCK (LRCLK1)</td>
                      <td className="py-1.5 px-2.5">Sobe de F10 via Resistor Amortecedor R_LCK (47 Ω) do Pino 20 (K10)</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 text-amber-300 font-bold">E16 (Pino 4)</td>
                      <td className="py-1.5 px-2.5 text-purple-300 font-bold">DIN (OUT1A)</td>
                      <td className="py-1.5 px-2.5">Entra de E17 via Resistor Amortecedor R_DIN (33 Ω) do Pino 7 (Q12)</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 text-amber-300 font-bold">F16 (Pino 5)</td>
                      <td className="py-1.5 px-2.5 text-purple-300 font-bold">BCK (BCLK1)</td>
                      <td className="py-1.5 px-2.5">Vem de F09 via Resistor Amortecedor R_BCK (47 Ω) do Pino 21 (K09)</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 text-amber-300 font-bold">G16 (Base)</td>
                      <td className="py-1.5 px-2.5 text-cyan-300 font-bold">SCK (System Clk)</td>
                      <td className="py-1.5 px-2.5">Aterrado a C16 pela Coluna 18.0 (ativa PLL interno de baixo jitter!)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-slate-950 border border-amber-800/70 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-amber-400 font-bold">
                  DOCK 2: TELA TFT 2.8&quot; ILI9341 (SAÍDA POR DOCK FÊMEA DE BORDA Z12..Z21)
                </span>
                <Wrench className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                O dock fêmea de 10 pinos na borda inferior (<code className="text-amber-300">Z12..Z21</code>) intercala{' '}
                <strong className="text-emerald-300">3 pinos GND_TFT dedicados (Z16, Z18 e Z20)</strong> entre os sinais de alta frequência (<code className="text-amber-300">CS</code>, <code className="text-amber-300">MOSI 33Ω</code> e <code className="text-amber-300">SCK 47Ω</code>), permitindo trançar cada fio de vídeo com seu próprio retorno de terra até o painel frontal:
              </p>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-300">Par Trançado 1 (Clock SPI):</strong> Trance o fio do{' '}
                    <code className="text-amber-300">Pino 8 (Z19: SCK_47Ω)</code> com o fio do{' '}
                    <code className="text-emerald-300">Pino 9 (Z20: GND_TFT)</code>.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-300">Par Trançado 2 (Dados MOSI):</strong> Trance o fio do{' '}
                    <code className="text-amber-300">Pino 6 (Z17: MOSI_33Ω)</code> com o fio do{' '}
                    <code className="text-emerald-300">Pino 7 (Z18: GND_SHIELD2)</code>.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-300">Par Trançado 3 (Comandos CS/DC/RST):</strong> Agrupe os fios dos{' '}
                    <code className="text-amber-300">Pinos 2, 3 e 4 (Z13..Z15)</code> junto ao fio guarda do{' '}
                    <code className="text-emerald-300">Pino 5 (Z16: GND_SHIELD1)</code>.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Complete 10-Pin Edge Dock Table for TFT 2.8" Cable */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="text-xs font-mono text-amber-400 font-bold">
              TABELA COMPLETA DO DOCK FÊMEA DE BORDA DA TELA TFT (J_TFT_EDGE · LINHA Z, COLUNAS 12 A 21):
            </div>
            <div className="overflow-x-auto border border-slate-800 rounded">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <th className="py-2 px-2.5">Pino Dock</th>
                    <th className="py-2 px-2.5">Furo Grade</th>
                    <th className="py-2 px-2.5">Sinal na Placa</th>
                    <th className="py-2 px-2.5">Pino na Tela TFT 2.8&quot;</th>
                    <th className="py-2 px-2.5">Filtro / Blindagem</th>
                    <th className="py-2 px-2.5">Regra do Cabo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-slate-200">
                  {TFT_EDGE_DOCK_CABLE_MAP.map((row) => (
                    <tr
                      key={row.dockPinNumber}
                      className={row.signalName.includes('GND') ? 'bg-emerald-950/25' : undefined}
                    >
                      <td className="py-1.5 px-2.5 font-bold text-amber-300">Pino {row.dockPinNumber}</td>
                      <td className="py-1.5 px-2.5 text-cyan-300 font-bold">{row.dockCoord}</td>
                      <td className="py-1.5 px-2.5 font-bold text-slate-100">{row.signalName}</td>
                      <td className="py-1.5 px-2.5 text-purple-300">{row.tftPinName}</td>
                      <td className="py-1.5 px-2.5 text-emerald-300">{row.cableGrouping}</td>
                      <td className="py-1.5 px-2.5 font-sans text-slate-300">{row.antiInterferenceRole}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
