import React, { useMemo, useState } from 'react';
import {
  CAT6_WIRE_PALETTE,
  Cat6WireColorId,
  JP8_PCB_SPEC,
  PCB_COMPONENTS,
  PCB_PASSIVE_COMPONENTS,
  PCB_TRACES,
  PERFBOARD_SOLDER_BRIDGES,
  TFT_EDGE_DOCK_CABLE_MAP,
  PcbPad,
  PcbPassiveComponentSpec,
  SignalDomain,
  buildPcbPads,
  calculateCat6WireCutLengthMm,
  colToSilkscreenLetter,
  formatGridCoord,
  generateTonerTransferSvg1to1,
  generateTopSilkscreenSvg1to1,
  gridToMm,
  rowToSilkscreenNumber,
  validatePcbDrc,
} from '../utils/jp8PcbLayoutEngine';
import {
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  FlipHorizontal,
  Grid,
  Layers,
  Printer,
  Radio,
  Ruler,
  Scissors,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';

type BoardFabricationMode =
  | 'PERFBOARD_CAT6_TOP'
  | 'PERFBOARD_SOLDER_BOTTOM'
  | 'TONER_TRANSFER_COPPER'
  | 'TONER_TRANSFER_TOP_SILK';

const DOMAIN_COLORS: Record<
  SignalDomain,
  { stroke: string; fill: string; badge: string; label: string }
> = {
  GND_AUDIO: {
    stroke: '#38bdf8',
    fill: '#0284c7',
    badge: 'bg-sky-950/80 text-sky-300 border-sky-700/60',
    label: 'Estrela #1: GND_AUDIO + Aterramentos DAC (SCK, FLT, DEMP, FMT, AGND)',
  },
  GND_TFT: {
    stroke: '#34d399',
    fill: '#059669',
    badge: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60',
    label: 'Estrela #2: GND_TFT + Blindagem Coplanar 16 MHz (C29, C31, C33-L034)',
  },
  GND_DIG: {
    stroke: '#94a3b8',
    fill: '#475569',
    badge: 'bg-slate-900 text-slate-300 border-slate-700',
    label: 'Estrela #3: GND_DIG (6N138 Pino 5 / R_4.7kΩ / Faders)',
  },
  VCC_AUDIO_3V3: {
    stroke: '#fb7185',
    fill: '#e11d48',
    badge: 'bg-rose-950/80 text-rose-300 border-rose-700/60',
    label: '+3.3V_AUDIO (DAC VIN + XSMT H3L Unmute) & +3.3V_DIG (via 10Ω)',
  },
  VCC_TFT_3V3: {
    stroke: '#f43f5e',
    fill: '#be123c',
    badge: 'bg-pink-950/80 text-pink-300 border-pink-700/60',
    label: '+3.3V_TFT Exclusivo (Pino C31-L022 → C_TFT → C34-L034)',
  },
  I2S_AUDIO: {
    stroke: '#f59e0b',
    fill: '#d97706',
    badge: 'bg-amber-950/80 text-amber-300 border-amber-700/60',
    label: 'Barramento I2S1 DAC (BCK 47Ω · LCK 47Ω · DIN 33Ω)',
  },
  SPI_TFT: {
    stroke: '#a78bfa',
    fill: '#7c3aed',
    badge: 'bg-violet-950/80 text-violet-300 border-violet-700/60',
    label: 'Barramento SPI0 Tela Horizontal (SCK 47Ω · MOSI 33Ω · CS/DC/RST)',
  },
  MIDI_OPT: {
    stroke: '#fbbf24',
    fill: '#b45309',
    badge: 'bg-yellow-950/80 text-yellow-300 border-yellow-700/60',
    label: 'Circuito Óptico MIDI TRS P2 (Face Norte) + 6N138 → Pino 0 RX1',
  },
  STAGE2_CTRL: {
    stroke: '#2dd4bf',
    fill: '#0d9488',
    badge: 'bg-teal-950/80 text-teal-300 border-teal-700/60',
    label: 'Expansão Etapa 2 (I2C MCP23017 & MUX Faders)',
  },
};

export const JP8PcbFabricationStudio: React.FC = () => {
  const [fabMode, setFabMode] = useState<BoardFabricationMode>('PERFBOARD_CAT6_TOP');
  const [colorMode, setColorMode] = useState<'CAT6_JACKET' | 'SIGNAL_DOMAIN'>('CAT6_JACKET');
  const [activeDomainFilter, setActiveDomainFilter] = useState<SignalDomain | 'ALL'>('ALL');
  const [activeCat6Filter, setActiveCat6Filter] = useState<Cat6WireColorId | 'ALL'>('ALL');
  const [hoveredPad, setHoveredPad] = useState<PcbPad | null>(null);
  const [hoveredTraceId, setHoveredTraceId] = useState<string | null>(null);
  const [selectedPassiveId, setSelectedPassiveId] = useState<string | null>(null);
  const [mirrorCopperPrint, setMirrorCopperPrint] = useState<boolean>(true);
  const [mirrorTopSilkPrint, setMirrorTopSilkPrint] = useState<boolean>(true);
  const [showPhotoReference, setShowPhotoReference] = useState<boolean>(true);

  const pads = useMemo(() => buildPcbPads(), []);
  const drcReport = useMemo(() => validatePcbDrc(), []);

  const totalCat6WireLengthMm = useMemo(() => {
    return Number(
      PCB_TRACES.reduce((acc, tr) => acc + calculateCat6WireCutLengthMm(tr.pointsGrid), 0).toFixed(1)
    );
  }, []);

  const handleDownloadSvgFile = (svgContent: string, filename: string) => {
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint1to1Sheet = (face: 'COPPER' | 'TOP_SILK' | 'BOTH_FACES') => {
    const copperSvg = generateTonerTransferSvg1to1(mirrorCopperPrint);
    const topSilkSvg = generateTopSilkscreenSvg1to1(mirrorTopSilkPrint);

    const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Gabarito 1:1 Placa Universal 57x74 Furos (150x200mm) · CAT6 Rígido — Danilo Kosky</title>
  <style>
    @page { size: A4 portrait; margin: 6mm; }
    body {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      margin: 0;
      padding: 4mm;
      color: #000;
      background: #fff;
    }
    .header {
      border-bottom: 2px solid #000;
      padding-bottom: 3mm;
      margin-bottom: 4mm;
    }
    .header h1 { font-size: 13pt; margin: 0 0 1.5mm 0; }
    .header p { font-size: 8.5pt; margin: 0.8mm 0; }
    .sheet-grid {
      display: flex;
      flex-direction: column;
      gap: 6mm;
      align-items: center;
    }
    .board-box {
      border: 1px dashed #666;
      padding: 3mm;
      display: inline-block;
      page-break-inside: avoid;
    }
    .board-title {
      font-size: 9.5pt;
      font-weight: bold;
      margin-bottom: 2mm;
      text-transform: uppercase;
      border-bottom: 1px solid #000;
      padding-bottom: 1mm;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>PROJETO MONOLÍTICO 1:1 (150.0 × 200.0 mm · 57 × 74 FUROS · CABO RÍGIDO CAT6 AZUL) — DANILO KOSKY</h1>
    <p><strong>IMPORTANTE NA IMPRESSÃO:</strong> Configure a escala da impressora em <strong>100% (Tamanho Real / Escala 1:1)</strong>. Confira a barra de calibração de <strong>10.0 mm</strong>.</p>
    <p><strong>DISPOSIÇÃO SEM CHICOTES:</strong> Topo Traseiro = DAC GY-PCM5102A + P2 TRS MIDI IN (Face Norte) · Meio-Superior = Teensy 4.1 Horizontal (L016/L022) · Meio-Inferior = Tela TFT 2.8" Horizontal (L034..L054).</p>
  </div>
  <div class="sheet-grid">
    ${
      face === 'COPPER' || face === 'BOTH_FACES'
        ? `<div class="board-box">
             <div class="board-title">FACE 1: ROTEAMENTO RÍGIDO CAT6 24 AWG / TRILHAS DE COBRE (${
               mirrorCopperPrint ? 'ESPELHADO P/ VERSO / SOLDA' : 'VISTA DIRETA NORMAL'
             })</div>
             ${copperSvg}
           </div>`
        : ''
    }
    ${
      face === 'TOP_SILK' || face === 'BOTH_FACES'
        ? `<div class="board-box">
             <div class="board-title">FACE 2: POSICIONAMENTO DOS COMPONENTES &amp; DOBRAS CAT6 (${
               mirrorTopSilkPrint ? 'ESPELHADO P/ TRANSFERÊNCIA TÉRMICA' : 'MAPA DE MONTAGEM 1:1'
             })</div>
             ${topSilkSvg}
           </div>`
        : ''
    }
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 300); };</script>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JP8_Placa_57x74_CAT6_150x200mm_DaniloKosky_${face}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const isBottomSolderView = fabMode === 'PERFBOARD_SOLDER_BOTTOM' || fabMode === 'TONER_TRANSFER_COPPER';
  const isMonochromeView = fabMode === 'TONER_TRANSFER_COPPER' || fabMode === 'TONER_TRANSFER_TOP_SILK';

  return (
    <div
      id="pcb-57x74-cat6-studio"
      className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl"
    >
      {/* Top Engineering Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950/40 to-emerald-950/30 px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-widest bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              PLACA UNIVERSAL VERDE 57 × 74 FUROS (150×200mm · PASSO 2.54mm)
            </span>
            <span className="px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-widest bg-blue-500/20 text-blue-300 border border-blue-500/40 rounded font-bold">
              CABO RÍGIDO DOBRÁVEL CAT6 AZUL (24 AWG · ZERO CHICOTES!)
            </span>
            <span className="px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-widest bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded font-bold">
              TEENSY HORIZONTAL (ACIMA) + TELA TFT 2.8&quot; HORIZONTAL (ABAIXO) + DAC/P2 NO TOPO TRASEIRO
            </span>
          </div>
          <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            Simulador de Placa Impressa Monolítica 57×74 Furos — Condutores Rígidos Moldados CAT6 Azul (Sem Chicotes)
          </h3>
          <p className="text-xs text-slate-400 max-w-4xl">
            Projeto atualizado exatamente para a sua placa universal verde de <strong>57 colunas (`A..Z, A..Z, A..E`) × 74 linhas (`001..074`)</strong>:
            o <strong>DAC GY-PCM5102A</strong> (com todos os aterramentos <code className="text-sky-300">SCK/GND/FLT/DEMP/FMT</code> e unmute <code className="text-rose-300">XSMT→3.3V</code>)
            e o <strong>Jack P2 TRS MIDI IN (`6N138 → Pino 0 RX1`)</strong> ficam na <strong>parte superior traseira (Linhas 001..012)</strong>;
            a <strong>Teensy 4.1 fica mais acima na horizontal (Linhas 016 e 022, Colunas 17..40)</strong>; e a <strong>Tela TFT 2.8&quot; ILI9341 fica abaixo na horizontal (Linhas 034..054, Colunas 12..46)</strong>,
            tudo interligado por fios rígidos de cobre 24 AWG de cabo de rede <strong>CAT6 Azul</strong> dobrados a 90° rente à placa.
          </p>
        </div>

        {/* Print & Export Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              handleDownloadSvgFile(
                generateTonerTransferSvg1to1(mirrorCopperPrint),
                `JP8_57x74_CAT6_Face1_Cobre_${mirrorCopperPrint ? 'ESPELHADO' : 'NORMAL'}_DaniloKosky.svg`
              )
            }
            data-testid="download-copper-svg-btn"
            className="px-3 py-2 rounded-lg text-xs font-mono font-bold bg-amber-600 hover:bg-amber-500 text-slate-950 transition-all flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            SVG 1:1 Face 1 (Trilhas CAT6/Cobre)
          </button>

          <button
            onClick={() =>
              handleDownloadSvgFile(
                generateTopSilkscreenSvg1to1(mirrorTopSilkPrint),
                `JP8_57x74_CAT6_Face2_Componentes_${mirrorTopSilkPrint ? 'ESPELHADO' : 'NORMAL'}_DaniloKosky.svg`
              )
            }
            data-testid="download-top-silk-svg-btn"
            className="px-3 py-2 rounded-lg text-xs font-mono font-bold bg-cyan-600 hover:bg-cyan-500 text-slate-950 transition-all flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            SVG 1:1 Face 2 (Mapa 57×74)
          </button>

          <button
            onClick={() => handlePrint1to1Sheet('BOTH_FACES')}
            data-testid="print-both-faces-btn"
            className="px-3 py-2 rounded-lg text-xs font-mono font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir Gabarito 1:1 (57×74)
          </button>
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* Summary Cards: 4 Pillars of the 57x74 Monolithic CAT6 Architecture */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-slate-900/90 border border-blue-500/40 rounded-lg p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold">
                1. PLACA REAL 57 × 74 FUROS
              </span>
              <Grid className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xs font-bold text-white">
              Matriz Exata da Foto Anexada (`01..57` × `001..074`)
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              57 colunas horizontais (<code className="text-blue-300">A..Z, A..Z, A..E</code>) por 74 linhas verticais (
              <code className="text-blue-300">001..074</code>) com passo de 2.54 mm e blocos serigrafados de 5×5 furos.
              Comporta todos os módulos na mesma placa com <strong>zero chicotes externos</strong>.
            </p>
          </div>

          <div className="bg-slate-900/90 border border-purple-500/40 rounded-lg p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                2. TOPO TRASEIRO: DAC + P2 TRS
              </span>
              <Radio className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-xs font-bold text-white">
              Aterramentos Completos do DAC &amp; MIDI P2 (`Linhas 001..012`)
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              DAC <code className="text-purple-300">GY-PCM5102A</code> (<code className="text-sky-300">C21-L002..007</code>)
              com <code className="text-sky-300">SCK, GND, FLT, DEMP, FMT, AGND</code> aterrados na estrela{' '}
              <code className="text-sky-300">GND_AUDIO</code> + <code className="text-rose-300">XSMT→3.3V</code>. Ao lado,
              P2 TRS MIDI (<code className="text-amber-300">C38..40-L002</code>) + <code className="text-amber-300">6N138</code>{' '}
              → <code className="text-emerald-300">Pino 0 (RX1)</code>.
            </p>
          </div>

          <div className="bg-slate-900/90 border border-emerald-500/40 rounded-lg p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                3. TEENSY + TELA NA HORIZONTAL
              </span>
              <Cpu className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xs font-bold text-white">
              Teensy Mais Acima (`L016/L022`) e Tela Abaixo (`L034..054`)
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Teensy 4.1 na horizontal (<code className="text-emerald-300">Colunas 17..40, Linhas 016 e 022</code>) e
              Tela TFT 2.8&quot; ILI9341 também na horizontal (<code className="text-emerald-300">Colunas 12..46, Linhas 034..054</code>)
              plugada direto no soquete <code className="text-emerald-300">J_TFT (L034, C25..34)</code>!
            </p>
          </div>

          <div className="bg-slate-900/90 border border-amber-500/40 rounded-lg p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                4. CABO RÍGIDO CAT6 AZUL 24 AWG
              </span>
              <Scissors className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xs font-bold text-white">
              4 Pares Sólidos Moldados a 90° (`{totalCat6WireLengthMm} mm` Total)
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Basta desencapar ~30 cm de cabo de rede <strong>CAT6 Azul rígido (100% cobre sólido 24 AWG)</strong>: os 8
              fios coloridos rígidos dobram com alicate de bico formando trilhas ortogonais perfeitas sem cruzar!
            </p>
          </div>
        </div>

        {/* Mode Selector & CAT6 Color Legend Bar */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setFabMode('PERFBOARD_CAT6_TOP')}
                data-testid="mode-perfboard-top-btn"
                className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  fabMode === 'PERFBOARD_CAT6_TOP'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                1. Vista Superior 57×74 (Componentes + Fios Rígidos CAT6 Moldados)
              </button>

              <button
                onClick={() => setFabMode('PERFBOARD_SOLDER_BOTTOM')}
                data-testid="mode-perfboard-bottom-btn"
                className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  fabMode === 'PERFBOARD_SOLDER_BOTTOM'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                2. Vista Verso Ilhas (Solda + Trilhas Rígidas CAT6 24 AWG)
              </button>

              <button
                onClick={() => setFabMode('TONER_TRANSFER_COPPER')}
                data-testid="mode-toner-copper-btn"
                className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  fabMode === 'TONER_TRANSFER_COPPER'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                3. Gabarito P&amp;B 1:1 Face 1 (Trilhas)
              </button>

              <button
                onClick={() => setFabMode('TONER_TRANSFER_TOP_SILK')}
                data-testid="mode-toner-top-silk-btn"
                className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  fabMode === 'TONER_TRANSFER_TOP_SILK'
                    ? 'bg-cyan-500 text-slate-950 shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                4. Gabarito P&amp;B 1:1 Face 2 (Serigrafia)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  onClick={() => setColorMode('CAT6_JACKET')}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer ${
                    colorMode === 'CAT6_JACKET'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Cores Reais dos Pares CAT6
                </button>
                <button
                  onClick={() => setColorMode('SIGNAL_DOMAIN')}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer ${
                    colorMode === 'SIGNAL_DOMAIN'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Cores por Domínio Eletrônico
                </button>
              </div>

              <button
                onClick={() => setShowPhotoReference((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 cursor-pointer"
              >
                {showPhotoReference ? 'Ocultar Foto Real 57×74' : 'Mostrar Foto Real 57×74'}
              </button>
            </div>
          </div>

          {/* Interactive Filter Pills by CAT6 Wire Color or Signal Domain */}
          {colorMode === 'CAT6_JACKET' ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
              <span className="text-[10px] font-mono uppercase text-slate-400 mr-1">
                Filtrar Fio Rígido do Cabo CAT6 Azul:
              </span>
              <button
                onClick={() => setActiveCat6Filter('ALL')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer border ${
                  activeCat6Filter === 'ALL'
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                Todos os 8 Fios CAT6 ({PCB_TRACES.length} trilhas)
              </button>
              {Object.values(CAT6_WIRE_PALETTE).map((spec) => (
                <button
                  key={spec.colorId}
                  onClick={() =>
                    setActiveCat6Filter(activeCat6Filter === spec.colorId ? 'ALL' : spec.colorId)
                  }
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer border flex items-center gap-1.5 transition-all ${
                    activeCat6Filter === spec.colorId
                      ? 'bg-slate-800 text-white border-blue-400 ring-1 ring-blue-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full inline-block border border-white/40 shrink-0"
                    style={{
                      background: spec.stripeHex
                        ? `repeating-linear-gradient(45deg, ${spec.jacketHex}, ${spec.jacketHex} 3px, ${spec.stripeHex} 3px, ${spec.stripeHex} 6px)`
                        : spec.jacketHex,
                    }}
                  />
                  {spec.labelPt.replace('Par ', 'P').replace(' (24 AWG Rígido)', '')}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
              <span className="text-[10px] font-mono uppercase text-slate-400 mr-1">
                Filtrar Domínio Eletrônico:
              </span>
              <button
                onClick={() => setActiveDomainFilter('ALL')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer border ${
                  activeDomainFilter === 'ALL'
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                Todos ({PCB_TRACES.length} redes)
              </button>
              {(Object.keys(DOMAIN_COLORS) as SignalDomain[]).map((dom) => (
                <button
                  key={dom}
                  onClick={() => setActiveDomainFilter(activeDomainFilter === dom ? 'ALL' : dom)}
                  className={`px-2 py-1 rounded text-[10px] font-mono font-bold cursor-pointer border flex items-center gap-1.5 ${
                    activeDomainFilter === dom
                      ? 'bg-slate-800 text-white border-white'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: DOMAIN_COLORS[dom].stroke }}
                  />
                  {dom}
                </button>
              ))}
            </div>
          )}

          {/* Quick Interactive Locator Bar for All 9 Resistors & 2 Capacitors */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-800/80">
            <span className="text-[10px] font-mono uppercase text-amber-300 font-bold mr-1">
              Localizar Resistor / Capacitor na Placa (Orientação Real + 2 Furos):
            </span>
            <button
              onClick={() => setSelectedPassiveId(null)}
              className={`px-2 py-1 rounded text-[10px] font-mono font-bold cursor-pointer border ${
                selectedPassiveId === null
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              Mostrar Todos ({PCB_PASSIVE_COMPONENTS.length})
            </button>
            {PCB_PASSIVE_COMPONENTS.map((pas) => {
              const isSel = selectedPassiveId === pas.id;
              const coordSummary =
                pas.orientation === 'VERTICAL'
                  ? `VERT C${pas.col1}:L${String(pas.row1).padStart(2, '0')}→L${String(pas.row2).padStart(2, '0')}`
                  : `HORIZ L${String(pas.row1).padStart(2, '0')}:C${pas.col1}→C${pas.col2}`;
              return (
                <button
                  key={pas.id}
                  onClick={() => setSelectedPassiveId(isSel ? null : pas.id)}
                  onMouseEnter={() => setSelectedPassiveId(pas.id)}
                  data-testid={`locate-passive-${pas.id}`}
                  className={`px-2 py-1 rounded text-[10px] font-mono font-bold cursor-pointer border flex items-center gap-1.5 transition-all ${
                    isSel
                      ? 'bg-amber-500/25 text-amber-200 border-amber-400 ring-1 ring-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-amber-500/50'
                  }`}
                >
                  <span
                    className={`px-1 py-0.2 rounded text-[9px] font-extrabold ${
                      pas.orientation === 'VERTICAL'
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                        : 'bg-sky-500/25 text-sky-300 border border-sky-500/40'
                    }`}
                  >
                    {pas.orientation === 'VERTICAL' ? '↕ VERT' : '↔ HORIZ'}
                  </span>
                  <span className="text-white">{pas.designator}</span>
                  <span className="text-amber-300">({pas.valueLabel})</span>
                  <span className="text-slate-400 text-[9px] tabular-nums">[{coordSummary}]</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Interactive 57x74 Perfboard Canvas + Side Inspector / Real Photo Reference */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Interactive SVG Board Canvas (8 cols on XL) */}
          <div className="xl:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col items-center">
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-800 text-xs font-mono">
              <div className="flex items-center gap-2 text-emerald-300 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  PLACA VERDE 57 × 74 FUROS (150×200mm) · DRC:{' '}
                  {drcReport.passed ? '0 CRUZAMENTOS / 0 COLISÕES (100% PLANAR)' : 'ALERTA DRC'}
                </span>
              </div>
              <div className="text-slate-400 text-[11px]">
                Passe o mouse sobre qualquer furo (`C01..C57`, `L001..L074`) ou fio rígido CAT6 para ver coordenadas e corte em mm
              </div>
            </div>

            {/* Interactive SVG Viewport of the 150mm x 200mm (57x74 holes) Perfboard */}
            <div className="w-full overflow-x-auto flex justify-center bg-slate-950 p-3 rounded-lg border border-slate-800">
              <svg
                viewBox="0 0 150 200"
                className="w-full max-w-[660px] h-auto select-none rounded shadow-2xl"
                data-testid="pcb-57x74-interactive-svg"
              >
                <defs>
                  {/* Striped patterns for white/color CAT6 wires */}
                  <pattern id="cat6-white-blue" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="1.3" height="2.4" fill="#f8fafc" />
                    <rect x="1.3" width="1.1" height="2.4" fill="#2563eb" />
                  </pattern>
                  <pattern id="cat6-white-orange" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="1.3" height="2.4" fill="#fff7ed" />
                    <rect x="1.3" width="1.1" height="2.4" fill="#ea580c" />
                  </pattern>
                  <pattern id="cat6-white-green" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="1.3" height="2.4" fill="#f0fdf4" />
                    <rect x="1.3" width="1.1" height="2.4" fill="#16a34a" />
                  </pattern>
                  <pattern id="cat6-white-brown" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="1.3" height="2.4" fill="#fafaf9" />
                    <rect x="1.3" width="1.1" height="2.4" fill="#92400e" />
                  </pattern>
                </defs>

                {/* Board Substrate Background (Realistic Green FR4 Perfboard matching user's photo, or White in Toner mode) */}
                <rect
                  x="0"
                  y="0"
                  width="150"
                  height="200"
                  rx="2.5"
                  fill={isMonochromeView ? '#ffffff' : isBottomSolderView ? '#0c3b23' : '#115e38'}
                  stroke={isMonochromeView ? '#000000' : '#34d399'}
                  strokeWidth="0.7"
                />

                {/* 4 Corner M3 Mounting Holes (matching user's 57x74 green PCB photo) */}
                {[
                  { x: 4.0, y: 4.0 },
                  { x: 146.0, y: 4.0 },
                  { x: 4.0, y: 196.0 },
                  { x: 146.0, y: 196.0 },
                ].map((mh, idx) => (
                  <g key={idx}>
                    <circle
                      cx={mh.x}
                      cy={mh.y}
                      r="2.2"
                      fill={isMonochromeView ? '#000000' : '#eab308'}
                    />
                    <circle cx={mh.x} cy={mh.y} r="1.3" fill="#09090b" />
                  </g>
                ))}

                {/* Silkscreen 5x5 White Dashed Grid Lines (exact replica of the user's 57x74 board photo!) */}
                {!isMonochromeView && (
                  <g opacity="0.45">
                    {Array.from({ length: 11 }, (_, i) => (i + 1) * 5).map((col5) => {
                      const x = (gridToMm(col5, 1).xMm + gridToMm(col5 + 1, 1).xMm) / 2;
                      return (
                        <line
                          key={`vline-${col5}`}
                          x1={x}
                          y1="5.8"
                          x2={x}
                          y2="194.2"
                          stroke="#ecfdf5"
                          strokeWidth="0.22"
                          strokeDasharray="1.2,0.8"
                        />
                      );
                    })}
                    {Array.from({ length: 14 }, (_, i) => (i + 1) * 5).map((row5) => {
                      const y = (gridToMm(1, row5).yMm + gridToMm(1, row5 + 1).yMm) / 2;
                      return (
                        <line
                          key={`hline-${row5}`}
                          x1="2.5"
                          y1={y}
                          x2="147.5"
                          y2={y}
                          stroke="#ecfdf5"
                          strokeWidth="0.22"
                          strokeDasharray="1.2,0.8"
                        />
                      );
                    })}
                  </g>
                )}

                {/* Top & Bottom Column Letters (A..Z, A..Z, A..E for Cols 1..57) + Right Edge Row Numbers (001..074) */}
                {!isMonochromeView && (
                  <g>
                    {Array.from({ length: 57 }, (_, i) => i + 1).map((col) => {
                      const { xMm } = gridToMm(col, 1);
                      const letter = colToSilkscreenLetter(col);
                      return (
                        <g key={`col-lbl-${col}`}>
                          <text
                            x={xMm}
                            y="5.3"
                            textAnchor="middle"
                            fontSize="1.35"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill={col % 5 === 0 ? '#fde047' : '#d1fae5'}
                          >
                            {letter}
                          </text>
                          <text
                            x={xMm}
                            y="196.2"
                            textAnchor="middle"
                            fontSize="1.2"
                            fontFamily="monospace"
                            fill="#a7f3d0"
                          >
                            {String(col).padStart(2, '0')}
                          </text>
                        </g>
                      );
                    })}
                    {Array.from({ length: 74 }, (_, i) => i + 1).map((row) => {
                      const { yMm } = gridToMm(1, row);
                      return (
                        <text
                          key={`row-lbl-${row}`}
                          x="148.6"
                          y={yMm + 0.45}
                          textAnchor="end"
                          fontSize="1.25"
                          fontFamily="monospace"
                          fontWeight="bold"
                          fill={row % 5 === 0 ? '#fde047' : '#d1fae5'}
                        >
                          {rowToSilkscreenNumber(row)}
                        </text>
                      );
                    })}
                  </g>
                )}

                {/* Full 57 x 74 Perfboard Background Through-Holes (4,218 copper island pads!) */}
                {!isMonochromeView && (
                  <g opacity="0.42">
                    {Array.from({ length: 74 }, (_, rIdx) => rIdx + 1).map((row) =>
                      Array.from({ length: 57 }, (_, cIdx) => cIdx + 1).map((col) => {
                        const x = Number((JP8_PCB_SPEC.originOffsetXMm + (col - 1) * 2.54).toFixed(2));
                        const y = Number((JP8_PCB_SPEC.originOffsetYMm + (row - 1) * 2.54).toFixed(2));
                        return (
                          <g key={`hole-${col}-${row}`}>
                            <circle
                              cx={x}
                              cy={y}
                              r="0.78"
                              fill="none"
                              stroke={isBottomSolderView ? '#d97706' : '#94a3b8'}
                              strokeWidth="0.24"
                            />
                            <circle cx={x} cy={y} r="0.38" fill="#051b11" />
                          </g>
                        );
                      })
                    )}
                  </g>
                )}

                {/* Component Footprints & Physical Bodies (Top View & Bottom Ghost Outline) */}
                {fabMode !== 'TONER_TRANSFER_COPPER' && (
                  <g>
                    {/* 1. GY-PCM5102A Purple DAC Module at Top Rear (Cols 8.4..21.0, Rows 1.5..8.2, 32.0x17.0mm 1:1) */}
                    {(() => {
                      const tl = gridToMm(8.4, 1.5);
                      const br = gridToMm(21.0, 8.2);
                      const p2 = gridToMm(10.5, 1.5);
                      return (
                        <g opacity={isBottomSolderView ? 0.35 : 0.95}>
                          <rect
                            x={tl.xMm}
                            y={tl.yMm}
                            width={br.xMm - tl.xMm}
                            height={br.yMm - tl.yMm}
                            rx="1.2"
                            fill={isMonochromeView ? 'none' : '#4c1d95'}
                            stroke={isMonochromeView ? '#000000' : '#c084fc'}
                            strokeWidth="0.6"
                          />
                          {/* North-facing 3.5mm P2 Stereo Line-Out Jack */}
                          <rect
                            x={p2.xMm - 3.0}
                            y={tl.yMm + 0.2}
                            width="6.0"
                            height="5.5"
                            fill={isMonochromeView ? 'none' : '#18181b'}
                            stroke={isMonochromeView ? '#000000' : '#e4e4e7'}
                            strokeWidth="0.4"
                          />
                          <rect
                            x={p2.xMm - 2.0}
                            y="0.6"
                            width="4.0"
                            height={tl.yMm - 0.4}
                            fill={isMonochromeView ? '#000000' : '#38bdf8'}
                          />
                          <text
                            x={tl.xMm + (br.xMm - tl.xMm) / 2 - 1.5}
                            y={tl.yMm + 7.5}
                            textAnchor="middle"
                            fontSize="2.1"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill={isMonochromeView ? '#000000' : '#f3e8ff'}
                          >
                            DAC GY-PCM5102A
                          </text>
                          <text
                            x={tl.xMm + (br.xMm - tl.xMm) / 2 - 1.5}
                            y={tl.yMm + 9.8}
                            textAnchor="middle"
                            fontSize="1.35"
                            fontFamily="monospace"
                            fill={isMonochromeView ? '#000000' : '#fde047'}
                          >
                            ▲ P2 OUT (TRASEIRA)
                          </text>
                          <text
                            x={tl.xMm + (br.xMm - tl.xMm) / 2 - 1.5}
                            y={tl.yMm + 12.1}
                            textAnchor="middle"
                            fontSize="1.15"
                            fontFamily="monospace"
                            fill={isMonochromeView ? '#000000' : '#7dd3fc'}
                          >
                            SCK/FMT/FLT/DEMP=GND | XSMT=3.3V
                          </text>
                        </g>
                      );
                    })()}

                    {/* 2. P2 TRS MIDI IN Jack at Top Rear (Cols 37.5..40.5, Rows 1.5..5.0) + 6N138 Optocoupler */}
                    {(() => {
                      const tl = gridToMm(37.5, 1.5);
                      const br = gridToMm(40.5, 5.0);
                      const p2 = gridToMm(39.0, 1.5);
                      const optoTL = gridToMm(38.5, 8.5);
                      const optoBR = gridToMm(42.5, 12.5);
                      return (
                        <g opacity={isBottomSolderView ? 0.35 : 0.95}>
                          <rect
                            x={tl.xMm}
                            y={tl.yMm}
                            width={br.xMm - tl.xMm}
                            height={br.yMm - tl.yMm}
                            rx="0.8"
                            fill={isMonochromeView ? 'none' : '#1e293b'}
                            stroke={isMonochromeView ? '#000000' : '#fbbf24'}
                            strokeWidth="0.55"
                          />
                          <rect
                            x={p2.xMm - 2.0}
                            y="0.6"
                            width="4.0"
                            height={tl.yMm - 0.4}
                            fill={isMonochromeView ? '#000000' : '#f59e0b'}
                          />
                          <text
                            x={p2.xMm}
                            y={tl.yMm + 4.5}
                            textAnchor="middle"
                            fontSize="1.45"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill={isMonochromeView ? '#000000' : '#fde047'}
                          >
                            ▲ P2 TRS MIDI
                          </text>

                          {/* 6N138 DIP-8 Optocoupler */}
                          <rect
                            x={optoTL.xMm}
                            y={optoTL.yMm}
                            width={optoBR.xMm - optoTL.xMm}
                            height={optoBR.yMm - optoTL.yMm}
                            rx="0.6"
                            fill={isMonochromeView ? 'none' : '#18181b'}
                            stroke={isMonochromeView ? '#000000' : '#fbbf24'}
                            strokeWidth="0.5"
                          />
                          <text
                            x={(optoTL.xMm + optoBR.xMm) / 2}
                            y={(optoTL.yMm + optoBR.yMm) / 2 + 0.6}
                            textAnchor="middle"
                            fontSize="1.65"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill={isMonochromeView ? '#000000' : '#fde047'}
                          >
                            6N138
                          </text>
                        </g>
                      );
                    })()}

                    {/* 3. Teensy 4.1 HORIZONTAL in Upper-Middle Zone (Cols 17..40, Rows 16..22, 61.0x17.8mm) */}
                    {(() => {
                      const tl = gridToMm(16.5, 15.4);
                      const br = gridToMm(40.5, 22.6);
                      return (
                        <g opacity={isBottomSolderView ? 0.35 : 0.95}>
                          <rect
                            x={tl.xMm}
                            y={tl.yMm}
                            width={br.xMm - tl.xMm}
                            height={br.yMm - tl.yMm}
                            rx="1.2"
                            fill={isMonochromeView ? 'none' : '#064e3b'}
                            stroke={isMonochromeView ? '#000000' : '#34d399'}
                            strokeWidth="0.65"
                          />
                          {/* Micro-USB Connector on Left Edge (Col 17) */}
                          <rect
                            x={tl.xMm - 1.4}
                            y={tl.yMm + 5.0}
                            width="3.6"
                            height="8.0"
                            rx="0.4"
                            fill={isMonochromeView ? 'none' : '#94a3b8'}
                            stroke="#e2e8f0"
                            strokeWidth="0.35"
                          />
                          {/* i.MX RT1062 MCU Chip */}
                          <rect
                            x={(tl.xMm + br.xMm) / 2 - 5.5}
                            y={(tl.yMm + br.yMm) / 2 - 4.2}
                            width="11.0"
                            height="8.4"
                            rx="0.5"
                            fill={isMonochromeView ? 'none' : '#09090b'}
                            stroke="#475569"
                            strokeWidth="0.4"
                          />
                          <text
                            x={(tl.xMm + br.xMm) / 2}
                            y={(tl.yMm + br.yMm) / 2 - 0.4}
                            textAnchor="middle"
                            fontSize="2.35"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill={isMonochromeView ? '#000000' : '#ecfdf5'}
                          >
                            TEENSY 4.1 HORIZONTAL (C17..C40)
                          </text>
                          <text
                            x={(tl.xMm + br.xMm) / 2}
                            y={(tl.yMm + br.yMm) / 2 + 2.2}
                            textAnchor="middle"
                            fontSize="1.35"
                            fontFamily="monospace"
                            fill={isMonochromeView ? '#000000' : '#6ee7b7'}
                          >
                            LINHA 016 (TOPO I2S/GND) · LINHA 022 (BASE SPI TFT/MIDI RX1)
                          </text>
                        </g>
                      );
                    })()}

                    {/* 4. 2.8" ILI9341 SPI TFT Display HORIZONTAL in Lower-Middle Zone (Cols 12.0..45.8, Rows 34.0..53.7, 86.0x50.0mm) */}
                    {(() => {
                      const tl = gridToMm(12.0, 34.0);
                      const br = gridToMm(45.8, 53.7);
                      const dockTL = gridToMm(24.5, 33.2);
                      const dockBR = gridToMm(34.5, 34.8);
                      const screenX = tl.xMm + 7.5;
                      const screenY = tl.yMm + 4.2;
                      const screenW = br.xMm - tl.xMm - 15.0;
                      const screenH = br.yMm - tl.yMm - 7.0;
                      return (
                        <g opacity={isBottomSolderView ? 0.3 : 0.96}>
                          {/* Red ILI9341 Module PCB Body (86.0mm x 50.0mm Horizontal) */}
                          <rect
                            x={tl.xMm}
                            y={tl.yMm}
                            width={br.xMm - tl.xMm}
                            height={br.yMm - tl.yMm}
                            rx="1.6"
                            fill={isMonochromeView ? 'none' : '#7f1d1d'}
                            stroke={isMonochromeView ? '#000000' : '#f87171'}
                            strokeWidth="0.7"
                          />
                          {/* 4 Corner Mounting Holes of the 2.8" TFT Module */}
                          {[
                            { x: tl.xMm + 3.0, y: tl.yMm + 3.0 },
                            { x: br.xMm - 3.0, y: tl.yMm + 3.0 },
                            { x: tl.xMm + 3.0, y: br.yMm - 3.0 },
                            { x: br.xMm - 3.0, y: br.yMm - 3.0 },
                          ].map((c, idx) => (
                            <circle
                              key={idx}
                              cx={c.x}
                              cy={c.y}
                              r="1.3"
                              fill="#09090b"
                              stroke="#fca5a5"
                              strokeWidth="0.35"
                            />
                          ))}
                          {/* Active 2.8" 320x240 Landscape TFT Glass Screen */}
                          <rect
                            x={screenX}
                            y={screenY}
                            width={screenW}
                            height={screenH}
                            rx="1.0"
                            fill={isMonochromeView ? 'none' : '#090d16'}
                            stroke={isMonochromeView ? '#000000' : '#38bdf8'}
                            strokeWidth="0.55"
                          />
                          {!isMonochromeView && (
                            <g>
                              <rect
                                x={screenX + 2}
                                y={screenY + 2}
                                width={screenW - 4}
                                height="5.5"
                                rx="0.6"
                                fill="#1e293b"
                              />
                              <text
                                x={screenX + screenW / 2}
                                y={screenY + 5.7}
                                textAnchor="middle"
                                fontSize="2.2"
                                fontFamily="monospace"
                                fontWeight="bold"
                                fill="#38bdf8"
                              >
                                ROLAND JUPITER-8 · 320×240 TURBO 16 MHz (30-45 FPS)
                              </text>
                              <text
                                x={screenX + screenW / 2}
                                y={screenY + screenH / 2 - 1}
                                textAnchor="middle"
                                fontSize="2.7"
                                fontFamily="sans-serif"
                                fontWeight="bold"
                                fill="#f8fafc"
                              >
                                TELA TFT 2.8&quot; ILI9341 NA HORIZONTAL (86×50mm)
                              </text>
                              <text
                                x={screenX + screenW / 2}
                                y={screenY + screenH / 2 + 3.2}
                                textAnchor="middle"
                                fontSize="1.65"
                                fontFamily="monospace"
                                fontWeight="bold"
                                fill="#34d399"
                              >
                                PLUGADA DIRETO NA PLACA (LINHA 034 · C25..C34) · SEM CHICOTES!
                              </text>
                              <text
                                x={screenX + screenW / 2}
                                y={screenY + screenH / 2 + 6.8}
                                textAnchor="middle"
                                fontSize="1.4"
                                fontFamily="monospace"
                                fill="#fcd34d"
                              >
                                SCK c/ 47Ω · MOSI c/ 33Ω · SDO(MISO)=NC ISOLADO · STAR GND_TFT
                              </text>
                            </g>
                          )}
                          {/* Direct On-Board 10-Pin Female Socket Bar at Row 034 (Cols 25..34) */}
                          <rect
                            x={dockTL.xMm}
                            y={dockTL.yMm}
                            width={dockBR.xMm - dockTL.xMm}
                            height={dockBR.yMm - dockTL.yMm}
                            fill={isMonochromeView ? 'none' : '#09090b'}
                            stroke="#a78bfa"
                            strokeWidth="0.55"
                          />
                        </g>
                      );
                    })()}
                  </g>
                )}

                {/* Molded Rigid CAT6 24 AWG Solid-Core Wires / Copper Traces */}
                {fabMode !== 'TONER_TRANSFER_TOP_SILK' && (
                  <g>
                    {PCB_TRACES.map((tr) => {
                      const matchesDomain =
                        activeDomainFilter === 'ALL' || tr.domain === activeDomainFilter;
                      const matchesCat6 =
                        activeCat6Filter === 'ALL' || tr.cat6ColorId === activeCat6Filter;
                      const isVisible = matchesDomain && matchesCat6;
                      const isHovered = hoveredTraceId === tr.id;

                      const pts = tr.pointsGrid
                        .map((pt) => {
                          const { xMm, yMm } = gridToMm(pt.col, pt.row);
                          return `${xMm},${yMm}`;
                        })
                        .join(' ');

                      const cat6Spec = tr.cat6ColorId ? CAT6_WIRE_PALETTE[tr.cat6ColorId] : undefined;
                      let strokeColor = DOMAIN_COLORS[tr.domain].stroke;

                      if (isMonochromeView) {
                        strokeColor = '#000000';
                      } else if (colorMode === 'CAT6_JACKET' && cat6Spec) {
                        if (cat6Spec.colorId === 'CAT6_WHITE_BLUE') strokeColor = 'url(#cat6-white-blue)';
                        else if (cat6Spec.colorId === 'CAT6_WHITE_ORANGE') strokeColor = 'url(#cat6-white-orange)';
                        else if (cat6Spec.colorId === 'CAT6_WHITE_GREEN') strokeColor = 'url(#cat6-white-green)';
                        else if (cat6Spec.colorId === 'CAT6_WHITE_BROWN') strokeColor = 'url(#cat6-white-brown)';
                        else strokeColor = cat6Spec.jacketHex;
                      }

                      return (
                        <g
                          key={tr.id}
                          opacity={isVisible ? 1 : 0.12}
                          onMouseEnter={() => setHoveredTraceId(tr.id)}
                          onMouseLeave={() => setHoveredTraceId(null)}
                          className="cursor-pointer"
                        >
                          {/* Outer casing shadow for realistic 24 AWG CAT6 insulated solid wire */}
                          {!isMonochromeView && (
                            <polyline
                              points={pts}
                              fill="none"
                              stroke="#020617"
                              strokeWidth={isHovered ? tr.widthMm + 0.9 : tr.widthMm + 0.45}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}
                          <polyline
                            points={pts}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={isHovered ? tr.widthMm + 0.4 : tr.widthMm}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {/* 90-degree Pliers Bend Markers on Intermediate Vertices */}
                          {!isMonochromeView &&
                            tr.pointsGrid.slice(1, -1).map((bendPt, bIdx) => {
                              const { xMm, yMm } = gridToMm(bendPt.col, bendPt.row);
                              return (
                                <circle
                                  key={`${tr.id}-bend-${bIdx}`}
                                  cx={xMm}
                                  cy={yMm}
                                  r={isHovered ? 0.85 : 0.52}
                                  fill="#09090b"
                                  stroke="#38bdf8"
                                  strokeWidth="0.28"
                                />
                              );
                            })}
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* Active Component Pads (88 THT Solder Islands) */}
                <g>
                  {pads.map((p) => {
                    const isHovered = hoveredPad?.id === p.id;
                    const padColor = isMonochromeView ? '#000000' : DOMAIN_COLORS[p.domain].stroke;
                    const rOuter = p.outerDiameterMm / 2;
                    return (
                      <g
                        key={p.id}
                        onMouseEnter={() => setHoveredPad(p)}
                        onMouseLeave={() => setHoveredPad(null)}
                        className="cursor-pointer"
                      >
                        {p.isSquare ? (
                          <rect
                            x={p.xMm - rOuter}
                            y={p.yMm - rOuter}
                            width={p.outerDiameterMm}
                            height={p.outerDiameterMm}
                            fill={padColor}
                            stroke={isHovered ? '#ffffff' : '#09090b'}
                            strokeWidth={isHovered ? 0.45 : 0.2}
                          />
                        ) : (
                          <circle
                            cx={p.xMm}
                            cy={p.yMm}
                            r={isHovered ? rOuter + 0.35 : rOuter}
                            fill={padColor}
                            stroke={isHovered ? '#ffffff' : '#09090b'}
                            strokeWidth={isHovered ? 0.45 : 0.2}
                          />
                        )}
                        <circle
                          cx={p.xMm}
                          cy={p.yMm}
                          r={p.drillMm / 2}
                          fill={isMonochromeView ? '#ffffff' : '#09090b'}
                        />
                      </g>
                    );
                  })}
                </g>

                {/* Official Engineering Cartouche: Danilo Kosky */}
                {(() => {
                  const c = JP8_PCB_SPEC.authorCartouche;
                  return (
                    <g>
                      <rect
                        x={c.xMm}
                        y={c.yMm}
                        width={c.widthMm}
                        height={c.heightMm}
                        rx="0.8"
                        fill={isMonochromeView ? '#ffffff' : '#090d16'}
                        stroke={isMonochromeView ? '#000000' : '#f59e0b'}
                        strokeWidth="0.55"
                      />
                      <text
                        x={c.xMm + c.widthMm / 2}
                        y={c.yMm + 3.4}
                        textAnchor="middle"
                        fontSize="1.35"
                        fontFamily="monospace"
                        fontWeight="bold"
                        fill={isMonochromeView ? '#000000' : '#fcd34d'}
                      >
                        {c.projectTitle}
                      </text>
                      <text
                        x={c.xMm + c.widthMm / 2}
                        y={c.yMm + 9.2}
                        textAnchor="middle"
                        fontSize="3.5"
                        fontFamily="sans-serif"
                        fontWeight="900"
                        fill={isMonochromeView ? '#000000' : '#ffffff'}
                      >
                        {c.authorName}
                      </text>
                      <text
                        x={c.xMm + c.widthMm / 2}
                        y={c.yMm + 13.2}
                        textAnchor="middle"
                        fontSize="1.25"
                        fontFamily="monospace"
                        fontWeight="bold"
                        fill={isMonochromeView ? '#000000' : '#34d399'}
                      >
                        {c.revision}
                      </text>
                    </g>
                  );
                })()}

                {/* Top Silkscreen / Component Title Overlay Badges, Pin Micro-Labels & True-Axis Resistors */}
                {fabMode !== 'TONER_TRANSFER_COPPER' && (
                  <g>
                    {!isMonochromeView && !isBottomSolderView && (
                      <g pointerEvents="none">
                        {/* DAC Title Badge & Pin Micro-Labels */}
                        {(() => {
                          const tl = gridToMm(8.4, 1.5);
                          const br = gridToMm(21.0, 8.2);
                          const cx = tl.xMm + (br.xMm - tl.xMm) / 2 - 2.2;
                          return (
                            <g>
                              <rect
                                x={cx - 11.4}
                                y={tl.yMm + 5.0}
                                width="22.8"
                                height="5.8"
                                rx="0.7"
                                fill="#1e1035"
                                fillOpacity="0.93"
                                stroke="#c084fc"
                                strokeWidth="0.3"
                              />
                              <text
                                x={cx}
                                y={tl.yMm + 7.5}
                                textAnchor="middle"
                                fontSize="1.95"
                                fontFamily="monospace"
                                fontWeight="bold"
                                fill="#f3e8ff"
                              >
                                DAC GY-PCM5102A
                              </text>
                              <text
                                x={cx}
                                y={tl.yMm + 9.7}
                                textAnchor="middle"
                                fontSize="1.2"
                                fontFamily="monospace"
                                fontWeight="bold"
                                fill="#fde047"
                              >
                                ▲ P2 LINE OUT (TRASEIRA)
                              </text>
                              {/* DAC Vertical 6-Pin Dock Micro-Labels at Col 21 (L002..L007) */}
                              {[
                                { row: 2, lbl: 'VIN', color: '#fda4af' },
                                { row: 3, lbl: 'GND', color: '#7dd3fc' },
                                { row: 4, lbl: 'LCK', color: '#86efac' },
                                { row: 5, lbl: 'DIN', color: '#fdba74' },
                                { row: 6, lbl: 'BCK', color: '#93c5fd' },
                                { row: 7, lbl: 'SCK=0V', color: '#7dd3fc' },
                              ].map((pin) => {
                                const pt = gridToMm(21, pin.row);
                                return (
                                  <text
                                    key={`dac-pin-${pin.row}`}
                                    x={pt.xMm - 1.35}
                                    y={pt.yMm + 0.35}
                                    textAnchor="end"
                                    fontSize="0.95"
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                    fill={pin.color}
                                  >
                                    {pin.lbl}
                                  </text>
                                );
                              })}
                              {/* DAC Bottom Auxiliary 6-Pin Bar Micro-Labels at Row 008 (Cols 11..16) */}
                              {[
                                { col: 11, lbl: 'FLT' },
                                { col: 12, lbl: 'DEMP' },
                                { col: 13, lbl: 'XSMT' },
                                { col: 14, lbl: 'FMT' },
                                { col: 15, lbl: '3V3' },
                                { col: 16, lbl: 'AGND' },
                              ].map((aux) => {
                                const pt = gridToMm(aux.col, 8);
                                return (
                                  <text
                                    key={`dac-aux-${aux.col}`}
                                    x={pt.xMm}
                                    y={pt.yMm - 1.25}
                                    textAnchor="middle"
                                    fontSize="0.82"
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                    fill={aux.col === 13 || aux.col === 15 ? '#fda4af' : '#7dd3fc'}
                                  >
                                    {aux.lbl}
                                  </text>
                                );
                              })}
                            </g>
                          );
                        })()}

                        {/* Teensy 4.1 Horizontal Title Badge & Active Pin Micro-Labels */}
                        {(() => {
                          const tl = gridToMm(16.5, 15.4);
                          const br = gridToMm(40.5, 22.6);
                          const cx = (tl.xMm + br.xMm) / 2 + 2.5;
                          const cy = (tl.yMm + br.yMm) / 2;
                          return (
                            <g>
                              <rect
                                x={cx - 19.5}
                                y={cy - 2.7}
                                width="39.0"
                                height="5.4"
                                rx="0.7"
                                fill="#022c22"
                                fillOpacity="0.94"
                                stroke="#34d399"
                                strokeWidth="0.32"
                              />
                              <text
                                x={cx}
                                y={cy - 0.35}
                                textAnchor="middle"
                                fontSize="2.0"
                                fontFamily="monospace"
                                fontWeight="bold"
                                fill="#ecfdf5"
                              >
                                TEENSY 4.1 HORIZONTAL (C17..C40)
                              </text>
                              <text
                                x={cx}
                                y={cy + 1.75}
                                textAnchor="middle"
                                fontSize="1.15"
                                fontFamily="monospace"
                                fill="#6ee7b7"
                              >
                                L016 (TOPO I2S/GND) · L022 (BASE SPI TFT/P0 RX1)
                              </text>

                              {/* Teensy Top Row (L016) Active Pin Micro-Labels */}
                              {[
                                { col: 17, lbl: 'VIN' },
                                { col: 18, lbl: 'GND' },
                                { col: 19, lbl: '3V3' },
                                { col: 21, lbl: 'P22' },
                                { col: 22, lbl: '21:BCK' },
                                { col: 23, lbl: '20:LCK' },
                                { col: 24, lbl: '19:SCL' },
                                { col: 25, lbl: '18:SDA' },
                                { col: 29, lbl: '14:A0' },
                                { col: 30, lbl: '13:SCK' },
                                { col: 31, lbl: 'GND' },
                              ].map((tp) => {
                                const pt = gridToMm(tp.col, 16);
                                return (
                                  <text
                                    key={`t41-top-lbl-${tp.col}`}
                                    x={pt.xMm}
                                    y={pt.yMm + 1.75}
                                    textAnchor="middle"
                                    fontSize="0.82"
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                    fill="#a7f3d0"
                                  >
                                    {tp.lbl}
                                  </text>
                                );
                              })}

                              {/* Teensy Bottom Row (L022) Active Pin Micro-Labels */}
                              {[
                                { col: 17, lbl: 'GND' },
                                { col: 18, lbl: '0:RX1' },
                                { col: 20, lbl: '2:S0' },
                                { col: 21, lbl: '3:S1' },
                                { col: 22, lbl: '4:S2' },
                                { col: 23, lbl: '5:S3' },
                                { col: 25, lbl: '7:DIN' },
                                { col: 26, lbl: '8:RST' },
                                { col: 27, lbl: '9:DC' },
                                { col: 28, lbl: '10:CS' },
                                { col: 29, lbl: '11:MOSI' },
                                { col: 30, lbl: '12:NC' },
                                { col: 31, lbl: '3V3' },
                              ].map((bp) => {
                                const pt = gridToMm(bp.col, 22);
                                return (
                                  <text
                                    key={`t41-bot-lbl-${bp.col}`}
                                    x={pt.xMm}
                                    y={pt.yMm - 1.25}
                                    textAnchor="middle"
                                    fontSize="0.82"
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                    fill="#fde047"
                                  >
                                    {bp.lbl}
                                  </text>
                                );
                              })}
                            </g>
                          );
                        })()}

                        {/* Direct TFT Socket (Linha 034, Cols 25..34) Pin Micro-Labels */}
                        {[
                          { col: 25, lbl: '1:NC' },
                          { col: 26, lbl: '2:RST' },
                          { col: 27, lbl: '3:DC' },
                          { col: 28, lbl: '4:CS' },
                          { col: 29, lbl: '5:GND' },
                          { col: 30, lbl: '6:SDI' },
                          { col: 31, lbl: '7:GND' },
                          { col: 32, lbl: '8:SCK' },
                          { col: 33, lbl: '9:GND' },
                          { col: 34, lbl: '10:3V3' },
                        ].map((tp) => {
                          const pt = gridToMm(tp.col, 34);
                          return (
                            <text
                              key={`tft-pin-lbl-${tp.col}`}
                              x={pt.xMm}
                              y={pt.yMm + 2.25}
                              textAnchor="middle"
                              fontSize="0.85"
                              fontFamily="monospace"
                              fontWeight="bold"
                              fill="#e2e8f0"
                            >
                              {tp.lbl}
                            </text>
                          );
                        })}
                      </g>
                    )}

                    {/* True-Orientation Axial THT Resistors (Vertical vs Horizontal Cylinders + Color Bands + Exact Hole Leads) */}
                    {PCB_PASSIVE_COMPONENTS.map((pas) => {
                      const p1 = gridToMm(pas.col1, pas.row1);
                      const p2 = gridToMm(pas.col2, pas.row2);
                      const mx = (p1.xMm + p2.xMm) / 2;
                      const my = (p1.yMm + p2.yMm) / 2;
                      const isVert = pas.orientation === 'VERTICAL';
                      const isSelected = selectedPassiveId === pas.id;
                      const isDimmed = selectedPassiveId !== null && !isSelected;

                      // Realistic 1/4W Axial Resistor Body Dimensions oriented along the actual lead axis
                      const bodyW = isVert ? 1.85 : pas.kind === 'CAPACITOR_DECOUPLING' ? 2.3 : 4.5;
                      const bodyH = isVert ? 4.5 : pas.kind === 'CAPACITOR_DECOUPLING' ? 1.7 : 1.85;

                      const calloutX = mx + pas.calloutOffsetMm.dx;
                      const calloutY = my + pas.calloutOffsetMm.dy;
                      const coordShort = isVert
                        ? `C${pas.col1}:L${String(pas.row1).padStart(2, '0')}→L${String(pas.row2).padStart(2, '0')}`
                        : `L${String(pas.row1).padStart(2, '0')}:C${pas.col1}→C${pas.col2}`;

                      return (
                        <g
                          key={pas.id}
                          opacity={isDimmed ? 0.28 : 1}
                          onClick={() => setSelectedPassiveId(isSelected ? null : pas.id)}
                          onMouseEnter={() => setSelectedPassiveId(pas.id)}
                          className="cursor-pointer"
                        >
                          {/* Pulsing Highlight Rings on Exact Pin 1 and Pin 2 Holes when Selected */}
                          {isSelected && !isMonochromeView && (
                            <g>
                              <circle
                                cx={p1.xMm}
                                cy={p1.yMm}
                                r="1.9"
                                fill="none"
                                stroke="#fde047"
                                strokeWidth="0.5"
                                strokeDasharray="0.8,0.4"
                              />
                              <circle
                                cx={p2.xMm}
                                cy={p2.yMm}
                                r="1.9"
                                fill="none"
                                stroke="#fde047"
                                strokeWidth="0.5"
                                strokeDasharray="0.8,0.4"
                              />
                            </g>
                          )}

                          {/* Metallic Tinned Lead Wire from Hole 1 (col1, row1) through Body to Hole 2 (col2, row2) */}
                          <line
                            x1={p1.xMm}
                            y1={p1.yMm}
                            x2={p2.xMm}
                            y2={p2.yMm}
                            stroke={isMonochromeView ? '#000000' : '#020617'}
                            strokeWidth={isSelected ? '1.35' : '1.05'}
                            strokeLinecap="round"
                          />
                          <line
                            x1={p1.xMm}
                            y1={p1.yMm}
                            x2={p2.xMm}
                            y2={p2.yMm}
                            stroke={isMonochromeView ? '#000000' : isSelected ? '#fde047' : '#e2e8f0'}
                            strokeWidth={isSelected ? '0.8' : '0.6'}
                            strokeLinecap="round"
                          />

                          {/* Lead Entry Collar Rings on the Two Target Perfboard Holes */}
                          <circle
                            cx={p1.xMm}
                            cy={p1.yMm}
                            r={isSelected ? '1.25' : '1.05'}
                            fill="none"
                            stroke={isMonochromeView ? '#000000' : isSelected ? '#fde047' : '#fbbf24'}
                            strokeWidth={isSelected ? '0.42' : '0.3'}
                          />
                          <circle
                            cx={p2.xMm}
                            cy={p2.yMm}
                            r={isSelected ? '1.25' : '1.05'}
                            fill="none"
                            stroke={isMonochromeView ? '#000000' : isSelected ? '#fde047' : '#fbbf24'}
                            strokeWidth={isSelected ? '0.42' : '0.3'}
                          />

                          {/* Axial Cylindrical Resistor Body (Vertical capsule when VERTICAL, Horizontal capsule when HORIZONTAL) */}
                          <rect
                            x={mx - bodyW / 2}
                            y={my - bodyH / 2}
                            width={bodyW}
                            height={bodyH}
                            rx="0.65"
                            fill={
                              isMonochromeView
                                ? '#ffffff'
                                : pas.kind === 'CAPACITOR_DECOUPLING'
                                ? '#0284c7'
                                : '#d6b88c'
                            }
                            stroke={isMonochromeView ? '#000000' : isSelected ? '#fde047' : '#09090b'}
                            strokeWidth={isSelected ? '0.48' : '0.35'}
                          />

                          {/* 4 EIA Color Code Bands Oriented Across the Resistor Cylinder */}
                          {!isMonochromeView &&
                            pas.kind === 'RESISTOR_1_4W' &&
                            pas.colorBandsHex.map((bandColor, bIdx) => {
                              const offsetFrac = -0.33 + bIdx * 0.22;
                              if (isVert) {
                                const bandY = my + offsetFrac * bodyH - 0.19;
                                return (
                                  <rect
                                    key={`${pas.id}-band-${bIdx}`}
                                    x={mx - bodyW / 2 + 0.12}
                                    y={bandY}
                                    width={bodyW - 0.24}
                                    height="0.38"
                                    fill={bandColor}
                                  />
                                );
                              }
                              const bandX = mx + offsetFrac * bodyW - 0.19;
                              return (
                                <rect
                                  key={`${pas.id}-band-${bIdx}`}
                                  x={bandX}
                                  y={my - bodyH / 2 + 0.12}
                                  width="0.38"
                                  height={bodyH - 0.24}
                                  fill={bandColor}
                                />
                              );
                            })}

                          {/* Dashed Callout Leader Line + Crisp Two-Line Callout Badge (Designator/Value + Exact Hole Pair) */}
                          {!isBottomSolderView && (
                            <g>
                              <line
                                x1={mx}
                                y1={my}
                                x2={calloutX}
                                y2={calloutY}
                                stroke={isMonochromeView ? '#000000' : isSelected ? '#fde047' : '#fbbf24'}
                                strokeWidth={isSelected ? '0.38' : '0.26'}
                                strokeDasharray="0.6,0.4"
                              />
                              <rect
                                x={calloutX - 4.1}
                                y={calloutY - 1.45}
                                width="8.2"
                                height="2.9"
                                rx="0.5"
                                fill={isMonochromeView ? '#ffffff' : isSelected ? '#422006' : '#0f172a'}
                                fillOpacity="0.95"
                                stroke={isMonochromeView ? '#000000' : isSelected ? '#fde047' : '#fbbf24'}
                                strokeWidth={isSelected ? '0.45' : '0.3'}
                              />
                              <text
                                x={calloutX}
                                y={calloutY - 0.18}
                                textAnchor="middle"
                                fontSize="1.05"
                                fontFamily="monospace"
                                fontWeight="bold"
                                fill={isMonochromeView ? '#000000' : '#fef08a'}
                              >
                                {pas.designator} {pas.valueLabel}
                              </text>
                              <text
                                x={calloutX}
                                y={calloutY + 1.0}
                                textAnchor="middle"
                                fontSize="0.82"
                                fontFamily="monospace"
                                fontWeight="bold"
                                fill={isMonochromeView ? '#000000' : isVert ? '#6ee7b7' : '#7dd3fc'}
                              >
                                {coordShort}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* Right Column (4 cols on XL): Live Coordinate Inspector + Real User Photo 57x74 + Zoning Guide */}
          <div className="xl:col-span-4 space-y-4">
            {/* Live Pad / Resistor / CAT6 Trace Inspector */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                  <Ruler className="w-4 h-4" />
                  Inspetor de Furos (57×74), Resistores &amp; Dobras CAT6
                </h4>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  Passo 2.54 mm
                </span>
              </div>

              {selectedPassiveId ? (
                (() => {
                  const pas: PcbPassiveComponentSpec | undefined = PCB_PASSIVE_COMPONENTS.find(
                    (p) => p.id === selectedPassiveId
                  );
                  if (!pas) return null;
                  return (
                    <div className="bg-slate-950 border border-amber-400/60 rounded-lg p-3 space-y-2 text-xs font-mono">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-amber-300">{pas.fullTitle}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            pas.orientation === 'VERTICAL'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                          }`}
                        >
                          {pas.orientation === 'VERTICAL'
                            ? `↕ VERTICAL (${pas.holeSpanCount} furos)`
                            : `↔ HORIZONTAL (${pas.holeSpanCount} furos)`}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 bg-slate-900/90 p-2.5 rounded border border-slate-800 text-[11px]">
                        <div>
                          <span className="text-emerald-300 font-bold">
                            Furo 1 ({formatGridCoord(pas.col1, pas.row1)} · Letra{' '}
                            {colToSilkscreenLetter(pas.col1)}):
                          </span>{' '}
                          <span className="text-slate-200 font-sans">{pas.pin1Role}</span>
                        </div>
                        <div>
                          <span className="text-sky-300 font-bold">
                            Furo 2 ({formatGridCoord(pas.col2, pas.row2)} · Letra{' '}
                            {colToSilkscreenLetter(pas.col2)}):
                          </span>{' '}
                          <span className="text-slate-200 font-sans">{pas.pin2Role}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-amber-200">
                        <span>Anéis de Cor:</span>
                        <span className="flex items-center gap-1">
                          {pas.colorBandsHex.map((hex, i) => (
                            <span
                              key={i}
                              className="w-3 h-3 rounded-sm inline-block border border-white/40"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                        <span className="font-sans text-slate-300">{pas.colorBandsPt}</span>
                      </div>
                      <div className="text-slate-300 font-sans text-[11px] pt-1 border-t border-slate-800 leading-relaxed">
                        {pas.purpose}
                      </div>
                    </div>
                  );
                })()
              ) : hoveredPad ? (
                <div className="bg-slate-950 border border-blue-500/40 rounded-lg p-3 space-y-1.5 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{hoveredPad.pinLabel}</span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold tabular-nums">
                      {formatGridCoord(hoveredPad.col, hoveredPad.row)} (Letra{' '}
                      {colToSilkscreenLetter(hoveredPad.col)} · Linha{' '}
                      {rowToSilkscreenNumber(hoveredPad.row)})
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Rede: <span className="text-emerald-300">{hoveredPad.netId}</span> · Posição:{' '}
                    <span className="text-white tabular-nums">
                      X={hoveredPad.xMm}mm, Y={hoveredPad.yMm}mm
                    </span>
                  </div>
                  {hoveredPad.notes && (
                    <div className="text-amber-300 font-sans text-[11px] pt-1 border-t border-slate-800">
                      {hoveredPad.notes}
                    </div>
                  )}
                </div>
              ) : hoveredTraceId ? (
                (() => {
                  const tr = PCB_TRACES.find((t) => t.id === hoveredTraceId);
                  if (!tr) return null;
                  const cat6 = tr.cat6ColorId ? CAT6_WIRE_PALETTE[tr.cat6ColorId] : null;
                  const cutMm = calculateCat6WireCutLengthMm(tr.pointsGrid);
                  return (
                    <div className="bg-slate-950 border border-emerald-500/40 rounded-lg p-3 space-y-1.5 text-xs font-mono">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-emerald-300">{tr.id}</span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold tabular-nums">
                          Cortar: {cutMm} mm
                        </span>
                      </div>
                      <div className="text-white font-bold text-[11px]">{tr.netName}</div>
                      {cat6 && (
                        <div className="text-blue-300 text-[11px]">
                          Fio CAT6: <strong>{cat6.labelPt}</strong>
                        </div>
                      )}
                      <div className="text-slate-300 font-sans text-[11px] leading-relaxed">
                        {tr.description}
                      </div>
                      <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800 tabular-nums">
                        Dobras 90°:{' '}
                        {tr.pointsGrid
                          .map((pt) => `C${Math.round(pt.col)}-L${String(Math.round(pt.row)).padStart(3, '0')}`)
                          .join(' → ')}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-xs text-slate-400 leading-relaxed">
                  Passe o cursor sobre qualquer <strong>resistor</strong>, ilha ou trilha no mapa 57×74 ao lado (ou clique nos botões de localização acima) para ver exatamente em quais <strong>2 furos (`Coluna-Linha`)</strong> cada perna do componente é soldada.
                </div>
              )}
            </div>

            {/* Real User Photo of the 57 x 74 Holes Green Perfboard */}
            {showPhotoReference && (
              <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">
                    Sua Placa Real Anexada (57 × 74 Furos · FR4 Verde)
                  </h4>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                    ESCALA 1:1 CALIBRADA
                  </span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                  <img
                    src={JP8_PCB_SPEC.boardPhotoPath}
                    alt="Placa PCB Universal Verde 57 x 74 Furos"
                    className="w-full h-56 object-contain rounded"
                  />
                </div>
                <div className="text-[11px] text-slate-300 space-y-1 leading-relaxed">
                  <p>
                    <strong>Leitura de Coordenadas na Sua Placa:</strong>
                  </p>
                  <ul className="list-disc list-inside text-slate-400 space-y-0.5">
                    <li>
                      <strong>Topo/Base (`Colunas 01..57`):</strong> Letras <code className="text-emerald-300">A..Z</code>{' '}
                      (Col 01..26), segundo ciclo <code className="text-emerald-300">A..Z</code> (Col 27..52) e{' '}
                      <code className="text-emerald-300">A..E</code> (Col 53..57).
                    </li>
                    <li>
                      <strong>Borda Direita (`Linhas 001..074`):</strong> Números serigrafados de{' '}
                      <code className="text-amber-300">001</code> (Topo Traseiro onde ficam o DAC e o P2 MIDI) até{' '}
                      <code className="text-amber-300">074</code> (Base Frontal).
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {/* Quick Checklist of Critical Electronic Revisions on the 57x74 Board */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                Resumo das Últimas Revisões Eletrônicas Aplicadas na 57×74
              </h4>
              <div className="space-y-2 text-[11px] text-slate-300">
                <div className="p-2.5 rounded bg-slate-950 border border-sky-500/30">
                  <strong className="text-sky-300 font-mono block">
                    1. Aterramentos Completos do DAC Roxo + Unmute XSMT:
                  </strong>
                  Pino <code className="text-white">SCK (C21-L007)</code> aterrado direto no{' '}
                  <code className="text-white">GND_AUDIO (C21-L003)</code>; furos inferiores{' '}
                  <code className="text-white">1(FLT), 2(DEMP), 4(FMT) e 6(AGND)</code> na Linha 008 aterrados (elimina
                  ruído de rádio/estática); e furo <code className="text-rose-300">3(XSMT)</code> ligado em{' '}
                  <code className="text-rose-300">+3.3V (C15-L008 A3V3)</code>.
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-amber-500/30">
                  <strong className="text-amber-300 font-mono block">
                    2. Conexão P2 TRS MIDI na Teensy (`Pino 0 RX1`):
                  </strong>
                  Jack P2 TRS no topo traseiro (<code className="text-white">C38..40-L002</code>) →{' '}
                  <code className="text-white">R_220Ω</code> → <code className="text-white">6N138</code> (c/{' '}
                  <code className="text-white">R_4.7kΩ</code> no Pino 7 e pull-up <code className="text-white">470Ω</code>{' '}
                  para +3.3V no Pino 6) → fio rígido CAT6 Marrom Sólido direto ao{' '}
                  <code className="text-emerald-300">Pino 0 (RX1 em C18-L022)</code>.
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-emerald-500/30">
                  <strong className="text-emerald-300 font-mono block">
                    3. Tela TFT 2.8&quot; Horizontal Sem Chicotes (16 MHz Turbo):
                  </strong>
                  Encaixada direto na Linha 034 (<code className="text-white">C25..C34</code>) logo abaixo da Teensy
                  horizontal, com <code className="text-white">R_SCK 47Ω</code>, <code className="text-white">R_MOSI 33Ω</code>,
                  pino <code className="text-white">SDO/MISO isolado (NC)</code> e estrela{' '}
                  <code className="text-white">GND_TFT</code> dedicada.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated Table of All 9 Resistors & 2 Capacitors (Exact Orientation, Color Bands & Hole Coordinates) */}
        <div className="bg-slate-900 border border-amber-500/40 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                Guia de Montagem Exata dos 9 Resistores e 2 Capacitores na Placa 57×74 (Orientação Real Vertical vs Horizontal + 2 Furos de Solda)
              </h4>
              <p className="text-[11px] text-slate-400">
                Clique em qualquer linha da tabela abaixo para iluminar na placa exatamente os <strong>2 furos (`Perna 1` e `Perna 2`)</strong> onde o resistor ou capacitor entra:
              </p>
            </div>
            <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono text-xs font-bold">
              5 Resistores Verticais (↕) · 4 Resistores Horizontais (↔) · 2 Capacitores
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/90 text-slate-400 font-mono text-[10px] uppercase border-b border-slate-800">
                  <th className="py-2 px-3">Componente</th>
                  <th className="py-2 px-3">Orientação Física</th>
                  <th className="py-2 px-3">Furo Perna 1 (`Coluna-Linha`)</th>
                  <th className="py-2 px-3">Furo Perna 2 (`Coluna-Linha`)</th>
                  <th className="py-2 px-3">Código de Cores (1/4W)</th>
                  <th className="py-2 px-3">Função no Circuito</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono">
                {PCB_PASSIVE_COMPONENTS.map((pas) => {
                  const isSel = selectedPassiveId === pas.id;
                  return (
                    <tr
                      key={pas.id}
                      onClick={() => setSelectedPassiveId(isSel ? null : pas.id)}
                      onMouseEnter={() => setSelectedPassiveId(pas.id)}
                      className={`cursor-pointer transition-colors ${
                        isSel ? 'bg-amber-500/15' : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2 px-3 font-bold text-white whitespace-nowrap">
                        {pas.designator}{' '}
                        <span className="text-amber-300">({pas.valueLabel})</span>
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            pas.orientation === 'VERTICAL'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                          }`}
                        >
                          {pas.orientation === 'VERTICAL'
                            ? `↕ VERTICAL (Coluna ${pas.col1} · ${pas.holeSpanCount} furos)`
                            : `↔ HORIZONTAL (Linha ${String(pas.row1).padStart(3, '0')} · ${pas.holeSpanCount} furos)`}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-emerald-300 font-bold tabular-nums">
                        {formatGridCoord(pas.col1, pas.row1)} (Letra {colToSilkscreenLetter(pas.col1)})
                        <div className="text-[10px] text-slate-400 font-sans font-normal">
                          {pas.pin1Role}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-sky-300 font-bold tabular-nums">
                        {formatGridCoord(pas.col2, pas.row2)} (Letra {colToSilkscreenLetter(pas.col2)})
                        <div className="text-[10px] text-slate-400 font-sans font-normal">
                          {pas.pin2Role}
                        </div>
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="flex items-center gap-0.5">
                            {pas.colorBandsHex.map((hex, i) => (
                              <span
                                key={i}
                                className="w-2.5 h-3.5 rounded-xs inline-block border border-white/30"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                          <span className="text-slate-300 font-sans text-[11px]">{pas.colorBandsPt}</span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-slate-300 font-sans text-[11px] leading-relaxed">
                        {pas.purpose}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Step-by-Step CAT6 Solid-Core 24 AWG Wire Bending & Cutting Schedule */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-blue-300 flex items-center gap-2">
                <Scissors className="w-4 h-4 text-blue-400" />
                Tabela de Corte e Dobra a 90° — Cabos Rígidos Dobráveis CAT6 Azul (24 AWG · Simulação de Placa Impressa Sem Chicotes)
              </h4>
              <p className="text-[11px] text-slate-400">
                Cada linha abaixo representa um condutor sólido extraído do cabo de rede CAT6 Azul, moldado com alicate de bico rente aos furos da placa 57×74:
              </p>
            </div>
            <span className="px-2.5 py-1 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono text-xs font-bold tabular-nums">
              Total de Fio CAT6 Necessário: {totalCat6WireLengthMm} mm (~{(totalCat6WireLengthMm / 10).toFixed(1)} cm)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/90 text-slate-400 font-mono text-[10px] uppercase border-b border-slate-800">
                  <th className="py-2.5 px-3">ID</th>
                  <th className="py-2.5 px-3">Cor do Fio Rígido CAT6 (24 AWG)</th>
                  <th className="py-2.5 px-3">Sinal / Rede na Placa 57×74</th>
                  <th className="py-2.5 px-3">Coordenadas de Dobra 90° (`Coluna-Linha`)</th>
                  <th className="py-2.5 px-3">Corte (mm)</th>
                  <th className="py-2.5 px-3">Instruções de Moldagem &amp; Soldagem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono">
                {PERFBOARD_SOLDER_BRIDGES.map((bridge) => {
                  const cat6 = bridge.cat6ColorId ? CAT6_WIRE_PALETTE[bridge.cat6ColorId] : null;
                  return (
                    <tr key={bridge.id} className="hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-bold text-blue-300 whitespace-nowrap">{bridge.id}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {cat6 ? (
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full inline-block border border-white/40 shrink-0"
                              style={{
                                background: cat6.stripeHex
                                  ? `repeating-linear-gradient(45deg, ${cat6.jacketHex}, ${cat6.jacketHex} 3px, ${cat6.stripeHex} 3px, ${cat6.stripeHex} 6px)`
                                  : cat6.jacketHex,
                              }}
                            />
                            <span className="text-white font-bold text-[11px]">
                              {cat6.labelPt.replace(' (24 AWG Rígido)', '')}
                            </span>
                          </div>
                        ) : (
                          <span className="text-amber-300">Cobre Rígido 24 AWG</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-300 font-bold">{bridge.netName}</td>
                      <td className="py-2.5 px-3 text-slate-300 text-[11px] tabular-nums">
                        {bridge.pathCoords.join(' → ')}
                      </td>
                      <td className="py-2.5 px-3 text-amber-300 font-bold whitespace-nowrap tabular-nums">
                        {bridge.cutLengthMm ? `${bridge.cutLengthMm} mm` : '35.0 mm'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 font-sans text-[11px] leading-relaxed">
                        {bridge.instructions}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Direct On-Board TFT Horizontal Socket Pinout Table (Row 034, Cols 25..34) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">
                Pinagem do Soquete Direto On-Board da Tela TFT 2.8&quot; Horizontal (`Linha 034 · Colunas 25 a 34` — Sem Chicotes)
              </h4>
              <p className="text-[11px] text-slate-400">
                Alinhado paralelamente logo abaixo da fileira inferior da Teensy 4.1 (`Linha 022`) para descida reta via cabos rígidos CAT6:
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/90 text-slate-400 font-mono text-[10px] uppercase border-b border-slate-800">
                  <th className="py-2 px-3">Pino Soquete</th>
                  <th className="py-2 px-3">Furo na Placa 57×74</th>
                  <th className="py-2 px-3">Sinal da Teensy 4.1</th>
                  <th className="py-2 px-3">Pino na Tela TFT 2.8&quot; Horizontal</th>
                  <th className="py-2 px-3">Condutor Rígido CAT6 24 AWG</th>
                  <th className="py-2 px-3">Papel na Estabilidade 16 MHz (30-45 FPS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono">
                {TFT_EDGE_DOCK_CABLE_MAP.map((row) => (
                  <tr key={row.dockPinNumber} className="hover:bg-slate-800/40">
                    <td className="py-2 px-3 font-bold text-violet-300 tabular-nums">#{row.dockPinNumber}</td>
                    <td className="py-2 px-3 font-bold text-white tabular-nums">{row.dockCoord}</td>
                    <td className="py-2 px-3 text-emerald-300 font-bold">{row.signalName}</td>
                    <td className="py-2 px-3 text-amber-300">{row.tftPinName}</td>
                    <td className="py-2 px-3 text-blue-300">{row.cableGrouping}</td>
                    <td className="py-2 px-3 text-slate-300 font-sans text-[11px]">{row.antiInterferenceRole}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
