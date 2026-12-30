/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  BUTTON_SUBBOARD_ORIGIN_ON_MAIN,
  BUTTON_SUBBOARD_SPEC,
  BUTTON_SUBBOARD_TRACES,
  CustomPcbComponent,
  CustomPcbJumper,
  CustomPcbPad,
  CustomPcbTrace,
  NET_GROUP_META,
  PcbNetGroup,
  SolderMaskColor,
  TACTILE_BUTTON_SPECS,
  buildButtonSubboardPads,
  generateButtonSubboardKicadPcbFile,
  generateButtonSubboardTonerSvg1to1,
  validateButtonSubboardDrc,
} from '../utils/jp8CustomPcbEngine';
import {
  REV83_ENCODER_SPECS,
  REV83_JUMPERS,
  REV83_PCB_BOM,
  REV83_PCB_COMPONENTS,
  REV83_PCB_SPEC,
  REV83_PCB_TRACES,
  buildRev83PcbPads,
  generateRev83CombinedA4TonerSvg1to1,
  generateRev83KicadPcbFile,
  generateRev83PcbSvg1to1,
  generateRev83TonerTransferSvg1to1,
  validateRev83PcbDrc,
} from '../utils/jp8CustomPcbRev83';
import { buildRev83CopperLogo } from '../utils/jp8CopperLogo';
import { generatePcbPrintReadyA4Pdf } from '../utils/jp8PcbPdfExporter';
import {
  DOUBLE_SIDED_VIA_DRILL_MM,
  DOUBLE_SIDED_VIA_PAD_MM,
  SILKSCREEN_STROKE_MM,
  TECCI_DFM_CAPABILITY,
  buildDoubleSidedTopCopperRoutes,
  generateIndustrialGerberPackage,
  validateDoubleSidedTopCopperDrc,
  type PcbFabBoardTarget,
  type PcbFabLayerMode,
  type PcbFabMaskColorName,
} from '../utils/jp8GerberExporter';
import {
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  FileText,
  FlipHorizontal,
  Layers,
  Package,
  Printer,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

type ActiveBoard = 'MAIN' | 'BUTTON_SUB';
type PcbViewMode = 'REALISTIC_TOP' | 'TONER_PHOTOLITH' | 'BOTTOM_MIRROR';
type TftStackMode = 'XRAY' | 'MOUNTED' | 'REMOVED';
type SpecTab = 'JUMPERS' | 'BOM' | 'NETLIST' | 'TONER_GUIDE' | 'FAB_GERBER';

const SOLDER_MASK_STYLES: Record<
  Exclude<SolderMaskColor, 'TONER_BW'>,
  { label: string; boardFill: string; boardStroke: string; copperColor: string; swatch: string }
> = {
  CLASSIC_GREEN: {
    label: 'Verde FR4',
    boardFill: '#0E4829',
    boardStroke: '#34D399',
    copperColor: '#38BDF8',
    swatch: '#146C3C',
  },
  RAW_COPPER: {
    label: 'Fenolite / Cobre',
    boardFill: '#4A2B13',
    boardStroke: '#D97706',
    copperColor: '#F59E0B',
    swatch: '#92400E',
  },
  MATTE_BLACK: {
    label: 'Preto Fosco',
    boardFill: '#11151C',
    boardStroke: '#334155',
    copperColor: '#60A5FA',
    swatch: '#181C24',
  },
};

export const JP8CustomPcbDesigner: React.FC = () => {
  const [activeBoard, setActiveBoard] = useState<ActiveBoard>('MAIN');
  const [fabLayerMode, setFabLayerMode] = useState<PcbFabLayerMode>('SINGLE_SIDED');
  const [viewMode, setViewMode] = useState<PcbViewMode>('REALISTIC_TOP');
  const [tftStackMode, setTftStackMode] = useState<TftStackMode>('XRAY');
  const [solderMask, setSolderMask] = useState<Exclude<SolderMaskColor, 'TONER_BW'>>('CLASSIC_GREEN');
  const [showBottomCopper, setShowBottomCopper] = useState<boolean>(true);
  const [showTopCopper, setShowTopCopper] = useState<boolean>(true);
  const [showJumpers, setShowJumpers] = useState<boolean>(true);
  const [showSilkscreen, setShowSilkscreen] = useState<boolean>(true);
  const [activeGroup, setActiveGroup] = useState<PcbNetGroup | 'ALL'>('ALL');
  const [selectedComponentRef, setSelectedComponentRef] = useState<string>('ENC_L');
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [selectedJumperId, setSelectedJumperId] = useState<string | null>(null);
  const [hoveredPad, setHoveredPad] = useState<CustomPcbPad | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [activeSpecTab, setActiveSpecTab] = useState<SpecTab>('FAB_GERBER');

  const isDoubleSided = fabLayerMode === 'DOUBLE_SIDED_PTH';

  const rev83MainPads = useMemo(() => buildRev83PcbPads(), []);
  const rev83CopperLogoMirrored = useMemo(() => buildRev83CopperLogo({ mirroredX: true }), []);
  const rev83CopperLogoNormal = useMemo(() => buildRev83CopperLogo({ mirroredX: false }), []);
  const subPads = useMemo(() => buildButtonSubboardPads(), []);
  const rev83MainDrc = useMemo(() => validateRev83PcbDrc(), []);
  const subDrc = useMemo(() => validateButtonSubboardDrc(), []);
  const doubleSidedRouting = useMemo(() => buildDoubleSidedTopCopperRoutes(), []);
  const doubleSidedDrc = useMemo(() => validateDoubleSidedTopCopperDrc(), []);

  const mainSpec = REV83_PCB_SPEC;
  const mainPads = rev83MainPads;
  const mainTraces = REV83_PCB_TRACES;
  const mainJumpers = REV83_JUMPERS;
  const mainComponents = REV83_PCB_COMPONENTS;
  const mainBom = REV83_PCB_BOM;
  const mainDrc = rev83MainDrc;

  const isSubboard = activeBoard === 'BUTTON_SUB';
  const activeDrc = isSubboard ? subDrc : mainDrc;
  const activeTraces = isSubboard ? BUTTON_SUBBOARD_TRACES : mainTraces;
  const activeSpec = isSubboard ? BUTTON_SUBBOARD_SPEC : mainSpec;
  const bothDrcPassed = mainDrc.passed && subDrc.passed && (!isDoubleSided || doubleSidedDrc.passed);

  const fabMaskColorName: PcbFabMaskColorName =
    solderMask === 'MATTE_BLACK' ? 'Preto Fosco' : 'Verde';

  const activeGerberPackage = useMemo(
    () =>
      generateIndustrialGerberPackage({
        revision: 'REV_8_3',
        boardTarget: activeBoard,
        layerMode: fabLayerMode,
        solderMaskColor: fabMaskColorName,
      }),
    [activeBoard, fabLayerMode, fabMaskColorName]
  );

  const maskTheme = SOLDER_MASK_STYLES[solderMask];
  const isMirrored = viewMode === 'BOTTOM_MIRROR';
  const isTonerMode = viewMode === 'TONER_PHOTOLITH';

  const selectedComponent: CustomPcbComponent | null = useMemo(
    () => mainComponents.find((c) => c.refDes === selectedComponentRef) ?? mainComponents[0] ?? null,
    [mainComponents, selectedComponentRef]
  );

  const selectedTrace: CustomPcbTrace | null = useMemo(
    () => activeTraces.find((t) => t.id === selectedTraceId) ?? null,
    [activeTraces, selectedTraceId]
  );

  const selectedJumper: CustomPcbJumper | null = useMemo(
    () => (!isSubboard ? mainJumpers.find((j) => j.id === selectedJumperId) ?? null : null),
    [isSubboard, mainJumpers, selectedJumperId]
  );

  const activeNetId = hoveredPad?.netId ?? selectedJumper?.netId ?? selectedTrace?.netId ?? null;

  const triggerFileDownload = (content: string | Uint8Array, filename: string, mime: string) => {
    const blobPart: BlobPart = content instanceof Uint8Array ? new Uint8Array(content) : content;
    const blob = new Blob([blobPart], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFabLayerModeSwitch = (mode: PcbFabLayerMode) => {
    setFabLayerMode(mode);
    setSelectedJumperId(null);
    if (mode === 'DOUBLE_SIDED_PTH' && viewMode === 'TONER_PHOTOLITH') {
      setViewMode('REALISTIC_TOP');
    }
  };

  const handleExportGerberZip = (boardTarget: PcbFabBoardTarget, layerMode: PcbFabLayerMode) => {
    const pkg = generateIndustrialGerberPackage({
      revision: 'REV_8_3',
      boardTarget,
      layerMode,
      solderMaskColor: fabMaskColorName,
    });
    triggerFileDownload(pkg.zipBytes, pkg.zipFilename, 'application/zip');
  };

  const handleExportPrintReadyA4Pdf = () => {
    const pdfBytes = generatePcbPrintReadyA4Pdf();
    triggerFileDownload(
      pdfBytes,
      'JP8_Rev8_4_Fotolito_A4_1to1_ProntoParaImprimir.pdf',
      'application/pdf'
    );
  };

  const handleExportCombinedA4Toner = () => {
    const svg = generateRev83CombinedA4TonerSvg1to1();
    triggerFileDownload(
      svg,
      'JP8_Rev8_4_Fotolito_A4_1to1_PlacaMae_e_PlacaBotoes.svg',
      'image/svg+xml;charset=utf-8'
    );
  };

  const handleExportActiveTonerPhotolith = () => {
    if (isSubboard) {
      triggerFileDownload(
        generateButtonSubboardTonerSvg1to1(),
        'JP8_Rev8_4_Fotolito_1to1_PlacaFilhaBotoes_76x38mm.svg',
        'image/svg+xml;charset=utf-8'
      );
      return;
    }
    triggerFileDownload(
      generateRev83TonerTransferSvg1to1(),
      `JP8_Rev8_4_Fotolito_1to1_PlacaMae_${mainSpec.widthMm.toFixed(0)}x${mainSpec.heightMm.toFixed(0)}mm.svg`,
      'image/svg+xml;charset=utf-8'
    );
  };

  const handleExportKicad = () => {
    if (isSubboard) {
      triggerFileDownload(
        generateButtonSubboardKicadPcbFile(),
        'JP8_PlacaFilhaBotoes_76x38mm_1Face_Rev8_4.kicad_pcb',
        'text/plain;charset=utf-8'
      );
      return;
    }
    triggerFileDownload(
      generateRev83KicadPcbFile(),
      `JP8_PlacaMae_${mainSpec.widthMm.toFixed(0)}x${mainSpec.heightMm.toFixed(0)}mm_1Face_Rev8_4.kicad_pcb`,
      'text/plain;charset=utf-8'
    );
  };

  const handleExportAssemblySvg = () => {
    const svg = generateRev83PcbSvg1to1(solderMask);
    triggerFileDownload(
      svg,
      `JP8_Rev8_4_PlacaMae_GuiaMontagem_${mainJumpers.length}Jumpers_${mainSpec.widthMm.toFixed(0)}x${mainSpec.heightMm.toFixed(0)}mm_${solderMask}.svg`,
      'image/svg+xml;charset=utf-8'
    );
  };

  const handleBoardSwitch = (board: ActiveBoard) => {
    setActiveBoard(board);
    setSelectedTraceId(null);
    setSelectedJumperId(null);
    setHoveredPad(null);
    setActiveGroup('ALL');
    if (board === 'BUTTON_SUB') {
      setSelectedComponentRef('SW_BANK');
    }
  };

  const traceMatchesFilter = (tr: CustomPcbTrace) => {
    if (activeNetId) return tr.netId === activeNetId;
    if (activeGroup !== 'ALL') return tr.group === activeGroup;
    return true;
  };

  const jumperMatchesFilter = (jmp: CustomPcbJumper) => {
    if (activeNetId) return jmp.netId === activeNetId;
    if (activeGroup !== 'ALL') return jmp.group === activeGroup;
    return true;
  };

  const getTraceStroke = (tr: CustomPcbTrace) => {
    if (isTonerMode) return '#000000';
    if (activeNetId && tr.netId === activeNetId) return '#FDE047';
    if (activeGroup !== 'ALL' && tr.group === activeGroup) {
      return NET_GROUP_META[tr.group].colorHex;
    }
    if (tr.netId === 'VCC_3V3') return solderMask === 'RAW_COPPER' ? '#FB923C' : '#FB7185';
    if (tr.netId === 'GND') return solderMask === 'RAW_COPPER' ? '#D97706' : '#64748B';
    if (tr.group === 'ENCODERS') return solderMask === 'RAW_COPPER' ? '#FBBF24' : '#2DD4BF';
    if (tr.group === 'EXPANSION_IO') return '#FB923C';
    return maskTheme.copperColor;
  };

  const filteredTracesForTable = useMemo(() => {
    if (activeGroup === 'ALL') return activeTraces;
    return activeTraces.filter((t) => t.group === activeGroup);
  }, [activeTraces, activeGroup]);

  return (
    <section
      id="projeto-pci-2camadas"
      aria-labelledby="pcb-section-heading"
      className="bg-[#0B0E17] border border-slate-800 rounded-lg overflow-hidden"
    >
      {/* Clean Precision Header */}
      <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <span className="text-amber-400 font-semibold">{mainSpec.name}</span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-300 font-semibold">{mainSpec.revision}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Mãe {mainSpec.widthMm.toFixed(0)}×{mainSpec.heightMm.toFixed(0)} mm (20×15 cm FR-4) + Filha Botões 76×38 mm ({isDoubleSided ? '2 Faces PTH' : '1 Face'})
            </span>
            <span aria-hidden="true">·</span>
            <span className={bothDrcPassed ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
              {bothDrcPassed
                ? isDoubleSided
                  ? `DRC 2 Faces PTH Aprovado (0 cruzamentos · 0 jumpers · ${doubleSidedRouting.topTraces.length} trilhas F.Cu · ${doubleSidedRouting.vias.length} vias tentadas)`
                  : `DRC 2 Placas Aprovado (0 cruzamentos · 0 vias · ${mainJumpers.length} jumpers Mãe / 0 jumpers Botões)`
                : 'Alerta DRC'}
            </span>
          </div>
          <h2
            id="pcb-section-heading"
            className="text-lg sm:text-xl font-bold text-slate-100 tracking-tight"
          >
            {isDoubleSided
              ? 'PCI Industrial Dupla Face PTH Rev 8.4 — 0 Jumpers · 8 Encoders EC11 + USB-C 6P + Pedais'
              : 'PCI Modular Face Simples Rev 8.4 — 8 Encoders Rotativos EC11 + USB-C 6P + Pedais Traseiros'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-snug">
            <span className="text-teal-300 font-medium">8 encoders rotativos universais EC11 (K1..K4 à esq., K5..K8 à dir.)</span>{' '}
            com <span className="text-slate-100 font-medium">rotação A/B direto na Teensy 4.1</span> e{' '}
            <span className="text-amber-300 font-medium">os 8 push-buttons nos pinos livres GPA0..GPA7 da MCP23017</span>{' '}
            (sobram <code className="font-mono text-emerald-300">11 GPIOs</code> livres na Teensy!). Todas as portas alinhadas atrás:{' '}
            <span className="text-orange-300 font-medium">MIDI (JST-XH 3P) · USB-C 6P BOB-15100 · Áudio P2 Alinhado · Expressão (JST-XH 3P · A14) · Sustain (JST-XH 3P · D33)</span>.
          </p>
        </div>

        {/* Primary Factory Gerber .ZIP & DIY Toner-Transfer Export Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleExportGerberZip(activeBoard, fabLayerMode)}
            data-testid="btn-export-gerber-zip"
            title={`Baixa pacote industrial .ZIP padrão TEC-CI / JLCPCB (Gerber RS-274X + Excellon NC Drill + LEIA-ME.txt) da ${isSubboard ? 'Placa Filha Botões' : 'Placa Mãe'} em ${isDoubleSided ? '2 Faces PTH (0 jumpers)' : '1 Face Simples'} com logo KOSKY em relevo sutil sob a máscara`}
            className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" />
            Gerber .ZIP {isSubboard ? 'Filha' : 'Mãe'} ({isDoubleSided ? '2 Faces' : '1 Face'})
          </button>
          <button
            type="button"
            onClick={handleExportPrintReadyA4Pdf}
            data-testid="btn-export-a4-pdf"
            title={`Baixa PDF vetorial A4 1:1 da Rev 8.4 pronto para imprimir (Pág. 1: Fotolito B&W Mãe + Botões + Réguas X/Y · Pág. 2: Guia 1:1 de Montagem, Pinagem e ${mainJumpers.length} Jumpers)`}
            className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            PDF A4 1:1 (8.4)
          </button>
          <button
            type="button"
            onClick={handleExportCombinedA4Toner}
            data-testid="btn-export-a4-combined"
            className="px-3 py-2 text-xs font-medium text-amber-200 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Fotolito A4 SVG
          </button>
          <button
            type="button"
            onClick={handleExportActiveTonerPhotolith}
            data-testid="btn-export-toner-svg"
            className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {isSubboard ? 'Fotolito Botões SVG' : 'Fotolito Mãe SVG'}
          </button>
          {!isSubboard && (
            <button
              type="button"
              onClick={handleExportAssemblySvg}
              data-testid="btn-export-pcb-svg"
              className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Guia Jumpers SVG
            </button>
          )}
          <button
            type="button"
            onClick={handleExportKicad}
            data-testid="btn-export-kicad-pcb"
            className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isSubboard ? 'KiCad Botões' : 'KiCad Mãe'}
          </button>
        </div>
      </div>

      {/* Workspace Toolbar: Board Selector + Fab Mode + View Mode + Stack X-Ray + Finish + Zoom */}
      <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">

          {/* Board Switcher: Mainboard vs Raised Button Daughterboard */}
          <div
            role="group"
            aria-label="Selecionar placa do conjunto modular"
            className="flex items-center gap-1 p-1 bg-slate-900 border border-amber-500/40 rounded-lg"
          >
            <button
              type="button"
              data-testid="btn-board-main"
              onClick={() => handleBoardSwitch('MAIN')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeBoard === 'MAIN'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Placa Mãe ({mainSpec.widthMm.toFixed(0)}×{mainSpec.heightMm.toFixed(0)} mm)
            </button>
            <button
              type="button"
              data-testid="btn-board-sub"
              onClick={() => handleBoardSwitch('BUTTON_SUB')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeBoard === 'BUTTON_SUB'
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Placa Filha Botões (76×38 mm)
            </button>
          </div>

          {/* Fabrication Layer Mode Switcher: 1 Face (Simples) vs 2 Faces PTH (0 Jumpers) */}
          <div
            role="group"
            aria-label="Selecionar modelo de fabricação: 1 face ou 2 faces PTH"
            className="flex items-center gap-1 p-1 bg-slate-900 border border-emerald-500/40 rounded-lg"
          >
            <button
              type="button"
              data-testid="btn-fab-1face"
              onClick={() => handleFabLayerModeSwitch('SINGLE_SIDED')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !isDoubleSided
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              1 Face ({mainJumpers.length} JMP)
            </button>
            <button
              type="button"
              data-testid="btn-fab-2face"
              onClick={() => handleFabLayerModeSwitch('DOUBLE_SIDED_PTH')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                isDoubleSided
                  ? 'bg-rose-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              2 Faces PTH (0 JMP)
            </button>
          </div>

          {/* View Mode Segmented Control */}
          <div
            role="group"
            aria-label="Modo de visualização da placa"
            className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setViewMode('REALISTIC_TOP')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === 'REALISTIC_TOP'
                  ? 'bg-slate-100 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Vista Montada
            </button>
            <button
              type="button"
              data-testid="btn-view-toner"
              onClick={() => {
                setFabLayerMode('SINGLE_SIDED');
                setViewMode('TONER_PHOTOLITH');
              }}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === 'TONER_PHOTOLITH'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              Fotolito 1:1 B&amp;W
            </button>
            <button
              type="button"
              onClick={() => setViewMode('BOTTOM_MIRROR')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                viewMode === 'BOTTOM_MIRROR'
                  ? 'bg-slate-100 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              Solda (Espelhado)
            </button>
          </div>

          {/* Elevated Modules Stack Switch (TFT + Button Daughterboard) on Mainboard */}
          {!isSubboard && !isMirrored && !isTonerMode && (
            <div
              role="group"
              aria-label="Visibilidade da tela TFT e placa filha suspensa"
              className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setTftStackMode('XRAY')}
                className={`px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tftStackMode === 'XRAY'
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Raio-X (Ver Soquetes)
              </button>
              <button
                type="button"
                onClick={() => setTftStackMode('MOUNTED')}
                className={`px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tftStackMode === 'MOUNTED'
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Encaixados (+8.5mm)
              </button>
              <button
                type="button"
                onClick={() => setTftStackMode('REMOVED')}
                className={`px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tftStackMode === 'REMOVED'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Sem Módulos (Base)
              </button>
            </div>
          )}
        </div>

        {/* Board Finish Selector + Zoom Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {!isTonerMode && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-0.5">Placa:</span>
              {(Object.keys(SOLDER_MASK_STYLES) as Array<Exclude<SolderMaskColor, 'TONER_BW'>>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSolderMask(key)}
                  className={`px-2 py-1 text-xs rounded-md border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    solderMask === key
                      ? 'border-amber-400 bg-slate-800 text-slate-100 font-semibold'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm border border-white/30 inline-block"
                    style={{ backgroundColor: SOLDER_MASK_STYLES[key].swatch }}
                  />
                  {SOLDER_MASK_STYLES[key].label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 border-l border-slate-800 pl-2.5">
            <button
              type="button"
              aria-label="Diminuir zoom da placa"
              onClick={() => setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-300 w-10 text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              aria-label="Aumentar zoom da placa"
              onClick={() => setZoomLevel((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Resetar zoom e seleção"
              onClick={() => {
                setZoomLevel(1);
                setActiveGroup('ALL');
                setSelectedTraceId(null);
                setSelectedJumperId(null);
              }}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Layer Visibility & Signal Net Filter Row */}
      <div className="px-5 py-2 border-b border-slate-800 bg-[#080B12] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500 font-medium mr-1">Elementos:</span>
          <button
            type="button"
            aria-pressed={showBottomCopper}
            onClick={() => setShowBottomCopper((v) => !v)}
            className={`px-2.5 py-1 rounded border font-mono text-xs transition-colors cursor-pointer whitespace-nowrap ${
              showBottomCopper
                ? 'bg-sky-950/50 border-sky-500/60 text-sky-200'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            {isDoubleSided ? 'Cobre B.Cu (Inf.)' : 'Cobre B.Cu (1 Face)'}
          </button>
          {!isTonerMode && !isSubboard && isDoubleSided && (
            <button
              type="button"
              data-testid="btn-toggle-top-copper"
              aria-pressed={showTopCopper}
              onClick={() => setShowTopCopper((v) => !v)}
              className={`px-2.5 py-1 rounded border font-mono text-xs transition-colors cursor-pointer whitespace-nowrap ${
                showTopCopper
                  ? 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              Cobre F.Cu ({doubleSidedRouting.topTraces.length} trilhas · 0 JMP)
            </button>
          )}
          {!isTonerMode && !isSubboard && !isDoubleSided && (
            <button
              type="button"
              aria-pressed={showJumpers}
              onClick={() => setShowJumpers((v) => !v)}
              className={`px-2.5 py-1 rounded border font-mono text-xs transition-colors cursor-pointer whitespace-nowrap ${
                showJumpers
                  ? 'bg-orange-950/50 border-orange-500/60 text-orange-200'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              {mainJumpers.length} Jumpers (Topo)
            </button>
          )}
          {!isTonerMode && (
            <button
              type="button"
              aria-pressed={showSilkscreen}
              onClick={() => setShowSilkscreen((v) => !v)}
              className={`px-2.5 py-1 rounded border font-mono text-xs transition-colors cursor-pointer whitespace-nowrap ${
                showSilkscreen
                  ? 'bg-slate-800 border-slate-600 text-slate-200'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              Serigrafia
            </button>
          )}
        </div>

        {/* Signal Group Filters */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setActiveGroup('ALL');
              setSelectedTraceId(null);
              setSelectedJumperId(null);
            }}
            className={`px-2.5 py-1 rounded border transition-colors cursor-pointer whitespace-nowrap ${
              activeGroup === 'ALL'
                ? 'bg-slate-100 text-slate-950 border-slate-100 font-semibold'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            Todas ({activeTraces.length})
          </button>
          {(isSubboard
            ? (['BUTTONS', 'GND_PLANE'] as PcbNetGroup[])
            : ([
                'ENCODERS',
                'EXPANSION_IO',
                'I2S_AUDIO',
                'I2C_PANEL',
                'SPI_TFT',
                'BUTTONS',
                'MIDI_OPT',
                'POWER_3V3',
                'GND_PLANE',
              ] as PcbNetGroup[])
          ).map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => {
                setActiveGroup((prev) => (prev === grp ? 'ALL' : grp));
                setSelectedTraceId(null);
                setSelectedJumperId(null);
              }}
              className={`px-2.5 py-1 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                activeGroup === grp
                  ? 'bg-slate-800 text-white border-amber-400 font-semibold'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {NET_GROUP_META[grp].labelPt.split(' (')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Console: 8-Col Interactive PCB Viewport + 4-Col Engineering Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        {/* Left/Center PCB Canvas Stage */}
        <div className="xl:col-span-8 p-4 border-b xl:border-b-0 xl:border-r border-slate-800 bg-[#06080D] flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
            <span>
              {isSubboard
                ? isTonerMode
                  ? 'Fotolito 1:1 Placa Filha Botões (76×38 mm · 0 Jumpers) — Imprimir em 100% no papel couchê a laser'
                  : isMirrored
                    ? 'Lado Cobreado Espelhado (B.Cu) — Placa Filha Botões · Solde P_BTN_L e P_BTN_R neste lado'
                    : 'Placa Filha Suspensa dos 8 Botões (76×38 mm) — 2× (1×5) Pinos Macho nas laterais (+8.5mm igual à TFT)'
                : isTonerMode
                  ? 'Fotolito 1:1 B&W Placa Mãe Rev 8.4 (200×150 mm · 20×15 cm) · B.Cu — Imprimir em 100% no papel couchê a laser'
                  : isMirrored
                    ? 'Lado Cobreado Espelhado (B.Cu) — Vista exata de baixo para soldagem dos pinos'
                    : tftStackMode === 'REMOVED'
                      ? `Base da Placa Mãe Rev 8.4 — Mostra MCP23017 + ${isDoubleSided ? `${doubleSidedRouting.topTraces.length} Trilhas F.Cu (0 Jumpers)` : `${mainJumpers.length} Jumpers`} + Soquetes livres`
                      : tftStackMode === 'XRAY'
                        ? 'Rev 8.4 Raio-X — 8× Encoders EC11 (K1..K8), USB-C 6P BOB-15100 + DAC P2 Alinhados na Borda e MCP23017 16/16'
                        : 'Rev 8.4 Montada — 8× Encoders EC11, TFT, Teensy, DAC P2 & USB-C 6P Alinhados na Borda, Pedais e Botões (+8.5mm)'}
            </span>
            <span className="tabular-nums text-slate-300">
              {hoveredPad
                ? `${hoveredPad.refDes}.${hoveredPad.pinNumber} (${hoveredPad.pinName}) · Net: ${hoveredPad.netId} · Ø${hoveredPad.padDiameterMm}mm`
                : `${activeSpec.widthMm.toFixed(0)}.0 × ${activeSpec.heightMm.toFixed(0)}.0 mm · ${isDoubleSided ? '2 Faces PTH (F.Cu + B.Cu)' : '1 Face (B.Cu)'}`}
            </span>
          </div>

          <div
            className={`w-full overflow-auto rounded-lg border border-slate-800 p-3 flex items-center justify-center min-h-[440px] ${
              isTonerMode ? 'bg-white' : 'bg-[#05070B]'
            }`}
          >
            {isSubboard ? (
              /* ============================================================
               * DEDICATED RAISED BUTTON DAUGHTERBOARD SVG (76.0 x 38.0 mm)
               * ============================================================ */
              <svg
                viewBox={isTonerMode ? '-10 -12 96 63' : '-10 -9 96 56'}
                style={{
                  width: `${Math.round(zoomLevel * 100)}%`,
                  maxWidth: zoomLevel === 1 ? '740px' : 'none',
                }}
                className="h-auto select-none cursor-crosshair transition-transform duration-150"
                data-testid="button-subboard-pcb-svg"
                role="img"
                aria-label="Projeto da Placa Filha Suspensa dos 8 Botões 76 por 38 milímetros Face Simples sem jumpers com 2 barras de pinos macho 1x5 nas laterais esquerda e direita"
              >
                {/* Outer Dimensions or Toner Calibration Header */}
                {isTonerMode ? (
                  <g fontFamily="monospace" fill="#000000">
                    <text x="0" y="-6.2" fontSize="2.1" fontWeight="bold">
                      FOTOLITO 1:1 PLACA FILHA BOTÕES (76×38 mm · 1 FACE · 0 JUMPERS)
                    </text>
                    <text x="0" y="-2.5" fontSize="1.6">
                      IMPRIMIR EM 100% · ENCAIXA EM J_BTN_L E J_BTN_R DA PLACA MÃE (+8.5 mm)
                    </text>
                    <g transform="translate(0, 42)" fontSize="1.95">
                      <line x1="0" y1="2.4" x2="50" y2="2.4" stroke="#000000" strokeWidth="0.45" />
                      <line x1="0" y1="0.4" x2="0" y2="4.4" stroke="#000000" strokeWidth="0.45" />
                      <line x1="25" y1="1.0" x2="25" y2="3.8" stroke="#000000" strokeWidth="0.35" />
                      <line x1="50" y1="0.4" x2="50" y2="4.4" stroke="#000000" strokeWidth="0.45" />
                      <text x="0" y="7.2">0 mm</text>
                      <text x="25" y="7.2" textAnchor="middle">25.0 mm</text>
                      <text x="50" y="7.2" textAnchor="middle">50.0 mm (CONFERIR COM RÉGUA!)</text>
                    </g>
                  </g>
                ) : (
                  <g fontFamily="monospace" fontSize="2.0" fill="#64748b">
                    <line x1="0" y1="-4.0" x2="76" y2="-4.0" stroke="#334155" strokeWidth="0.28" />
                    <line x1="0" y1="-5.2" x2="0" y2="-2.8" stroke="#475569" strokeWidth="0.28" />
                    <line x1="76" y1="-5.2" x2="76" y2="-2.8" stroke="#475569" strokeWidth="0.28" />
                    <text x="38" y="-5.0" textAnchor="middle" fill="#94a3b8">
                      76.0 mm (Distância entre P_BTN_L e P_BTN_R = 64.0 mm)
                    </text>

                    <line x1="-4.0" y1="0" x2="-4.0" y2="38" stroke="#334155" strokeWidth="0.28" />
                    <line x1="-5.2" y1="0" x2="-2.8" y2="0" stroke="#475569" strokeWidth="0.28" />
                    <line x1="-5.2" y1="38" x2="-2.8" y2="38" stroke="#475569" strokeWidth="0.28" />
                    <text
                      x="-5.8"
                      y="19"
                      textAnchor="middle"
                      fill="#94a3b8"
                      transform="rotate(-90 -5.8 19)"
                    >
                      38.0 mm
                    </text>
                  </g>
                )}

                <g transform={isMirrored ? 'translate(76 0) scale(-1 1)' : undefined}>
                  {/* Daughterboard Substrate */}
                  <rect
                    x="0"
                    y="0"
                    width={BUTTON_SUBBOARD_SPEC.widthMm}
                    height={BUTTON_SUBBOARD_SPEC.heightMm}
                    rx={isTonerMode ? '0' : '1.8'}
                    fill={isTonerMode ? '#FFFFFF' : maskTheme.boardFill}
                    stroke={isTonerMode ? '#000000' : '#34D399'}
                    strokeWidth={isTonerMode ? '0.35' : '0.55'}
                  />

                  {/* Single-Sided B.Cu Traces on Daughterboard (0 Jumpers!) */}
                  {showBottomCopper && (
                    <g>
                      {BUTTON_SUBBOARD_TRACES.map((tr) => {
                        const highlighted = traceMatchesFilter(tr);
                        const isSel = selectedTraceId === tr.id;
                        return (
                          <polyline
                            key={tr.id}
                            points={tr.points.map((p) => `${p.xMm},${p.yMm}`).join(' ')}
                            fill="none"
                            stroke={isTonerMode ? '#000000' : isSel ? '#FDE047' : getTraceStroke(tr)}
                            strokeWidth={isTonerMode ? tr.widthMm : isSel ? tr.widthMm + 0.3 : tr.widthMm}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity={isTonerMode ? (highlighted ? 1 : 0.2) : highlighted ? 0.96 : 0.16}
                            className="cursor-pointer transition-opacity"
                            onClick={() => setSelectedTraceId(isSel ? null : tr.id)}
                          />
                        );
                      })}
                    </g>
                  )}

                  {/* Component-Side Graphics for Button Daughterboard */}
                  {!isMirrored && !isTonerMode && (
                    <g>
                      {/* Dual 1x5 Male Pin Header Housings (P_BTN_L left, P_BTN_R right — pins pointing DOWN) */}
                      <g fill="#0F172A" stroke="#F59E0B" strokeWidth="0.3">
                        <rect x="4.7" y="12.65" width="2.6" height="12.7" rx="0.3" />
                        <rect x="68.7" y="12.65" width="2.6" height="12.7" rx="0.3" />
                      </g>

                      {showSilkscreen && (
                        <g fontFamily="monospace" fontSize="1.35" fill="#FDE047">
                          <text x="6.0" y="11.2" textAnchor="middle" fontWeight="bold">
                            P_BTN_L
                          </text>
                          <text x="6.0" y="27.4" textAnchor="middle" fontSize="1.15" fill="#94A3B8">
                            1×5 MACHO ▼
                          </text>
                          <text x="70.0" y="11.2" textAnchor="middle" fontWeight="bold">
                            P_BTN_R
                          </text>
                          <text x="70.0" y="27.4" textAnchor="middle" fontSize="1.15" fill="#94A3B8">
                            1×5 MACHO ▼
                          </text>
                          {/* Pin 1..5 Legend */}
                          <text x="3.9" y="14.35" textAnchor="end" fontSize="1.05" fill="#E2E8F0">1:B0</text>
                          <text x="3.9" y="16.89" textAnchor="end" fontSize="1.05" fill="#E2E8F0">2:B1</text>
                          <text x="3.9" y="19.43" textAnchor="end" fontSize="1.05" fill="#E2E8F0">3:B2</text>
                          <text x="3.9" y="21.97" textAnchor="end" fontSize="1.05" fill="#E2E8F0">4:B3</text>
                          <text x="3.9" y="24.51" textAnchor="end" fontSize="1.05" fill="#94A3B8">5:GND</text>

                          <text x="72.1" y="14.35" textAnchor="start" fontSize="1.05" fill="#E2E8F0">1:B7</text>
                          <text x="72.1" y="16.89" textAnchor="start" fontSize="1.05" fill="#E2E8F0">2:B6</text>
                          <text x="72.1" y="19.43" textAnchor="start" fontSize="1.05" fill="#E2E8F0">3:B5</text>
                          <text x="72.1" y="21.97" textAnchor="start" fontSize="1.05" fill="#E2E8F0">4:B4</text>
                          <text x="72.1" y="24.51" textAnchor="start" fontSize="1.05" fill="#94A3B8">5:GND</text>
                        </g>
                      )}

                      {/* 8 Tactile Switches (12x12 mm colored square caps) */}
                      {TACTILE_BUTTON_SPECS.map((sw) => (
                        <g key={sw.refDes}>
                          <rect
                            x={sw.subCx - 6.0}
                            y={sw.subCy - 6.0}
                            width="12.0"
                            height="12.0"
                            rx="1.0"
                            fill="#0F172A"
                            fillOpacity="0.55"
                            stroke={sw.capBorderHex}
                            strokeWidth="0.38"
                          />
                          <rect
                            x={sw.subCx - 4.4}
                            y={sw.subCy - 4.4}
                            width="8.8"
                            height="8.8"
                            rx="0.85"
                            fill={sw.capHex}
                            fillOpacity="0.82"
                            stroke={sw.capBorderHex}
                            strokeWidth="0.32"
                          />
                          {showSilkscreen && (
                            <>
                              <text
                                x={sw.subCx}
                                y={sw.subCy + 0.35}
                                textAnchor="middle"
                                fontFamily="monospace"
                                fontSize="1.65"
                                fontWeight="bold"
                                fill={sw.capColor === 'YELLOW' ? '#0F172A' : '#F8FAFC'}
                              >
                                {sw.labelPt}
                              </text>
                              <text
                                x={sw.subCx}
                                y={sw.subCy + 2.35}
                                textAnchor="middle"
                                fontFamily="monospace"
                                fontSize="1.15"
                                fill={sw.capColor === 'YELLOW' ? '#1E293B' : '#E2E8F0'}
                              >
                                {sw.mcpPin.split(' ')[0]}
                              </text>
                            </>
                          )}
                        </g>
                      ))}
                    </g>
                  )}

                  {/* Daughterboard Pads (74 DIY Pads: 64 dual-footprint switch pads + 10 header pads) */}
                  <g>
                    {subPads.map((p) => {
                      const isNetActive = activeNetId === p.netId;
                      const isHovered = hoveredPad?.id === p.id;
                      const padColor = isTonerMode
                        ? '#000000'
                        : isHovered
                          ? '#FFFFFF'
                          : isNetActive
                            ? '#FDE047'
                            : p.netId === 'GND'
                              ? '#94A3B8'
                              : '#EAB308';
                      return (
                        <g
                          key={p.id}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredPad(p)}
                          onMouseLeave={() => setHoveredPad(null)}
                        >
                          {p.shape === 'rect' ? (
                            <rect
                              x={p.xMm - p.padDiameterMm / 2}
                              y={p.yMm - p.padDiameterMm / 2}
                              width={p.padDiameterMm}
                              height={p.padDiameterMm}
                              rx="0.2"
                              fill={padColor}
                              stroke={isTonerMode ? 'none' : '#090D14'}
                              strokeWidth="0.14"
                            />
                          ) : (
                            <circle
                              cx={p.xMm}
                              cy={p.yMm}
                              r={p.padDiameterMm / 2}
                              fill={padColor}
                              stroke={isTonerMode ? 'none' : '#090D14'}
                              strokeWidth="0.14"
                            />
                          )}
                          <circle
                            cx={p.xMm}
                            cy={p.yMm}
                            r={isTonerMode ? 0.325 : p.drillMm / 2}
                            fill={isTonerMode ? '#FFFFFF' : '#05070B'}
                          />
                        </g>
                      );
                    })}
                  </g>

                  {(showSilkscreen || isTonerMode) && (
                    <text
                      x={isTonerMode ? '36.4' : '38'}
                      y={isTonerMode ? '36.2' : '37.1'}
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize={isTonerMode ? '1.5' : '1.55'}
                      fontWeight="bold"
                      fill={
                        isTonerMode
                          ? '#000000'
                          : solderMask === 'CLASSIC_GREEN'
                            ? '#1E7A48'
                            : solderMask === 'MATTE_BLACK'
                              ? '#2A3346'
                              : '#D97706'
                      }
                      opacity={isTonerMode ? 1 : 0.85}
                    >
                      {isTonerMode ? 'JP-8 BOTÕES' : 'JP-8 BOTÕES · RELEVO COBRE SOB MÁSCARA'}
                    </text>
                  )}
                </g>
              </svg>
            ) : (
              /* ============================================================
               * MAINBOARD SVG (200x150mm Rev 8.4)
               * ============================================================ */
              <svg
                viewBox={
                  isTonerMode
                    ? `-10 -12 ${mainSpec.widthMm + 20} 176`
                    : `-10 -10.5 ${mainSpec.widthMm + 18} 168.5`
                }
                style={{
                  width: `${Math.round(zoomLevel * 100)}%`,
                  maxWidth: zoomLevel === 1 ? '780px' : 'none',
                }}
                className="h-auto select-none cursor-crosshair transition-transform duration-150"
                data-testid="custom-2layer-pcb-svg"
                role="img"
                aria-label={`Projeto da Placa Mãe Face Simples ${mainSpec.widthMm.toFixed(0)} por ${mainSpec.heightMm.toFixed(0)} milímetros com Tela TFT 2.8 centralizada, MCP23017 sob a tela e 2 barras fêmea J_BTN_L e J_BTN_R para a placa filha suspensa dos 8 botões`}
              >
                <defs>
                  <linearGradient id="tft-glass-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#09111f" />
                    <stop offset="100%" stopColor="#03050a" />
                  </linearGradient>
                </defs>

                {/* Outer Dimension Callouts or Toner-Transfer Print Verification Header */}
                {isTonerMode ? (
                  <g fontFamily="monospace" fill="#000000">
                    <text x="0" y="-6.8" fontSize="2.7" fontWeight="bold">
                      FOTOLITO 1:1 TRANSFERÊNCIA TÉRMICA (PLACA MÃE · B.Cu · {mainSpec.widthMm.toFixed(0)}×{mainSpec.heightMm.toFixed(0)} mm / 20×15 cm)
                    </text>
                    <text x="0" y="-2.8" fontSize="2.05">
                      IMPRIMIR EM 100% · SE VOCÊ LÊ NORMAL NO PAPEL, PODE PASSAR O FERRO NO COBRE!
                    </text>
                    <g transform="translate(0, 154)" fontSize="2.2">
                      <line x1="0" y1="2.8" x2="100" y2="2.8" stroke="#000000" strokeWidth="0.45" />
                      <line x1="0" y1="0.5" x2="0" y2="5.0" stroke="#000000" strokeWidth="0.45" />
                      <line x1="50" y1="1.2" x2="50" y2="4.4" stroke="#000000" strokeWidth="0.35" />
                      <line x1="100" y1="0.5" x2="100" y2="5.0" stroke="#000000" strokeWidth="0.45" />
                      <text x="0" y="7.8">0 mm</text>
                      <text x="50" y="7.8" textAnchor="middle">50.0 mm</text>
                      <text x="100" y="7.8" textAnchor="middle">100.0 mm (CONFERIR COM RÉGUA!)</text>
                    </g>
                  </g>
                ) : (
                  <g fontFamily="monospace" fontSize="2.4" fill="#64748b">
                    <line x1="0" y1="-5.6" x2={mainSpec.widthMm} y2="-5.6" stroke="#334155" strokeWidth="0.32" />
                    <line x1="0" y1="-6.9" x2="0" y2="-4.2" stroke="#475569" strokeWidth="0.32" />
                    <line x1={mainSpec.widthMm} y1="-6.9" x2={mainSpec.widthMm} y2="-4.2" stroke="#475569" strokeWidth="0.32" />
                    <text x={mainSpec.widthMm / 2} y="-6.6" textAnchor="middle" fill="#94a3b8">
                      {mainSpec.widthMm.toFixed(1)} mm (Placa Mãe 20×15 cm FR-4 · {isDoubleSided ? '2 Faces PTH' : '1 Face B.Cu'} · Centro X = {(mainSpec.widthMm / 2).toFixed(1)} mm)
                    </text>

                    <line x1="-4.2" y1="0" x2="-4.2" y2="150" stroke="#334155" strokeWidth="0.32" />
                    <line x1="-5.5" y1="0" x2="-2.9" y2="0" stroke="#475569" strokeWidth="0.32" />
                    <line x1="-5.5" y1="150" x2="-2.9" y2="150" stroke="#475569" strokeWidth="0.32" />
                    <text
                      x="-6.3"
                      y="75"
                      textAnchor="middle"
                      fill="#94a3b8"
                      transform="rotate(-90 -6.3 75)"
                    >
                      150.0 mm (Centro Y = 75.0 mm)
                    </text>
                  </g>
                )}

                {/* Board Content Group (horizontally mirrored ONLY in BOTTOM_MIRROR mode) */}
                <g transform={isMirrored ? `translate(${mainSpec.widthMm} 0) scale(-1 1)` : undefined}>
                  {/* PCB Substrate */}
                  <rect
                    x="0"
                    y="0"
                    width={mainSpec.widthMm}
                    height={mainSpec.heightMm}
                    rx={isTonerMode ? '0' : '2.6'}
                    fill={isTonerMode ? '#FFFFFF' : maskTheme.boardFill}
                    stroke={isTonerMode ? '#000000' : maskTheme.boardStroke}
                    strokeWidth={isTonerMode ? '0.4' : '0.65'}
                  />

                  {/* Subtle Center Axis Crosshairs confirming Dead-Center TFT */}
                  {!isTonerMode && (
                    <g opacity="0.22" stroke="#F8FAFC" strokeWidth="0.22" strokeDasharray="1.8,1.8">
                      <line x1={mainSpec.widthMm / 2} y1="2" x2={mainSpec.widthMm / 2} y2="148" />
                      <line x1="2" y1="75" x2={mainSpec.widthMm - 2} y2="75" />
                    </g>
                  )}

                  {/* 4x M3 Mounting Holes */}
                  {mainSpec.mountingHoles.map((mh) => (
                    <g key={mh.id}>
                      <circle
                        cx={mh.xMm}
                        cy={mh.yMm}
                        r={mh.padMm / 2}
                        fill={isTonerMode ? '#000000' : '#D4AF37'}
                        stroke={isTonerMode ? 'none' : '#92400E'}
                        strokeWidth="0.25"
                      />
                      <circle cx={mh.xMm} cy={mh.yMm} r={mh.drillMm / 2} fill={isTonerMode ? '#FFFFFF' : '#05070B'} />
                    </g>
                  ))}

                  {/* SINGLE-SIDED BOTTOM COPPER TRACES (100% B.Cu — Rev 8.3 Maximized 0.85 to 2.80 mm for phenolic etching) */}
                  {showBottomCopper && (
                    <g>
                      {mainTraces.map((tr) => {
                        const highlighted = traceMatchesFilter(tr);
                        const isSel = selectedTraceId === tr.id;
                        return (
                          <polyline
                            key={tr.id}
                            points={tr.points.map((p) => `${p.xMm},${p.yMm}`).join(' ')}
                            fill="none"
                            stroke={isTonerMode ? '#000000' : isSel ? '#FDE047' : getTraceStroke(tr)}
                            strokeWidth={isTonerMode ? tr.widthMm : isSel ? tr.widthMm + 0.35 : tr.widthMm}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity={isTonerMode ? (highlighted ? 1 : 0.2) : highlighted ? 0.94 : 0.14}
                            className="cursor-pointer transition-opacity"
                            onClick={() => {
                              setSelectedTraceId(isSel ? null : tr.id);
                              setSelectedJumperId(null);
                            }}
                          />
                        );
                      })}
                    </g>
                  )}

                  {/* COMPONENT-SIDE GRAPHICS (Hidden in B&W Toner Photolith and Bottom Mirror) */}
                  {!isMirrored && !isTonerMode && (
                    <g>
                      {/* Fixed-coordinate mainboard housings/passives/ports shifted +10mm on 200x150mm Rev 8.4 frame */}
                      <g transform="translate(10, 0)">
                      {/* Black 2.54mm Female Header Housings (+8.5mm Elevation for U5 TFT, U1 Teensy, U3 DAC, J_USBC 6P, and J_BTN_L/R!) */}
                      <g fill="#0F172A" stroke="#334155" strokeWidth="0.25">
                        <rect x="129.2" y="57.2" width="2.6" height="35.6" rx="0.3" />
                        <rect x="48.2" y="69.9" width="2.6" height="10.2" rx="0.3" />
                        <rect x="59.5" y="29.96" width="61.0" height="2.6" rx="0.3" />
                        <rect x="59.5" y="45.2" width="61.0" height="2.6" rx="0.3" />
                        {/* J_USBC 1x6 Header Housing (BOB-15100 @ y=10.50, x=58.24..70.94) */}
                        <rect x="56.97" y="9.2" width="15.24" height="2.6" rx="0.3" />
                        {/* U3 DAC 1x6 Right (y=2.50..15.20) + 1x9 Bottom (y=15.84, x=101.33..121.65) */}
                        <rect x="126.7" y="1.2" width="2.6" height="15.3" rx="0.3" />
                        <rect x="100.03" y="14.54" width="22.9" height="2.6" rx="0.3" />
                        {/* Dual 1x5 Female Headers J_BTN_L & J_BTN_R (+8.5mm, matching TFT elevation!) */}
                        <rect x="56.7" y="117.65" width="2.6" height="12.7" rx="0.3" stroke="#34D399" strokeWidth="0.35" />
                        <rect x="120.7" y="117.65" width="2.6" height="12.7" rx="0.3" stroke="#34D399" strokeWidth="0.35" />
                      </g>

                      {/* Silkscreen pinout labels for J_BTN_L and J_BTN_R (1x5 female sockets) */}
                      {showSilkscreen && tftStackMode !== 'MOUNTED' && (
                        <g fontFamily="monospace" fontSize="1.15" fontWeight="bold">
                          <text
                            x="58.0"
                            y="116.4"
                            textAnchor="middle"
                            fontSize="1.2"
                            fill="#6EE7B7"
                            style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                          >
                            J_BTN_L
                          </text>
                          {['1:B0', '2:B1', '3:B2', '4:B3', '5:G'].map((lbl, idx) => (
                            <text
                              key={`jbtnl-${lbl}`}
                              x="56.1"
                              y={Number((118.92 + idx * 2.54 + 0.4).toFixed(2))}
                              textAnchor="end"
                              fill={idx === 4 ? '#7DD3FC' : '#6EE7B7'}
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                            >
                              {lbl}
                            </text>
                          ))}
                          <text
                            x="122.0"
                            y="116.4"
                            textAnchor="middle"
                            fontSize="1.2"
                            fill="#6EE7B7"
                            style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                          >
                            J_BTN_R
                          </text>
                          {['1:B7', '2:B6', '3:B5', '4:B4', '5:G'].map((lbl, idx) => (
                            <text
                              key={`jbtnr-${lbl}`}
                              x="123.9"
                              y={Number((118.92 + idx * 2.54 + 0.4).toFixed(2))}
                              textAnchor="start"
                              fill={idx === 4 ? '#7DD3FC' : '#6EE7B7'}
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                            >
                              {lbl}
                            </text>
                          ))}
                        </g>
                      )}

                      {/* Exact J2 1x14 Right & J4 1x4 Left Female Socket Pinout (Visible in ALL stack modes!) */}
                      {showSilkscreen && (
                        <g fontFamily="monospace" fontSize="1.35">
                          {[
                            { x: 133.6, y: 91.92, txt: '1 VCC', active: true },
                            { x: 133.6, y: 89.38, txt: '2 GND', active: true },
                            { x: 133.6, y: 86.84, txt: '3 CS', active: true },
                            { x: 133.6, y: 84.3, txt: '4 RST', active: true },
                            { x: 133.6, y: 81.76, txt: '5 DC', active: true },
                            { x: 133.6, y: 79.22, txt: '6 MOSI', active: true },
                            { x: 133.6, y: 76.68, txt: '7 SCK', active: true },
                            { x: 143.8, y: 74.14, txt: '8 LED (R7)', active: true },
                            { x: 133.6, y: 71.6, txt: '9 MISO', active: true },
                            { x: 133.6, y: 69.06, txt: '10 T_CLK', active: false },
                            { x: 133.6, y: 66.52, txt: '11 T_CS', active: false },
                            { x: 133.6, y: 63.98, txt: '12 T_DIN', active: false },
                            { x: 133.6, y: 61.44, txt: '13 T_DO', active: false },
                            { x: 133.6, y: 58.9, txt: '14 T_IRQ', active: false },
                          ].map((lbl) => (
                            <text
                              key={lbl.txt}
                              x={lbl.x}
                              y={lbl.y}
                              textAnchor="start"
                              fontWeight={lbl.active ? 'bold' : 'normal'}
                              fill={lbl.active ? '#FDE047' : '#94A3B8'}
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                            >
                              {lbl.txt}
                            </text>
                          ))}
                          {['SD1 CLK', 'SD2 MISO', 'SD3 MOSI', 'SD4 CS'].map((txt, idx) => (
                            <text
                              key={txt}
                              x="46.2"
                              y={Number((71.18 + idx * 2.54 + 0.42).toFixed(2))}
                              textAnchor="end"
                              fontSize="1.25"
                              fill="#94A3B8"
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                            >
                              {txt}
                            </text>
                          ))}
                        </g>
                      )}

                      {/* U2: MCP23017-E/SP DIP-28 Socket (UNDERNEATH U5 TFT — Notch LEFT, Pin 1 BOTTOM-LEFT) */}
                      <g
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedComponentRef('U2');
                          setSelectedTraceId(null);
                          setSelectedJumperId(null);
                        }}
                      >
                        <rect
                          x="72.0"
                          y="74.9"
                          width="36.0"
                          height="10.6"
                          rx="0.6"
                          fill="#18181B"
                          stroke={selectedComponentRef === 'U2' ? '#F59E0B' : '#2DD4BF'}
                          strokeWidth={selectedComponentRef === 'U2' ? '0.7' : '0.45'}
                        />
                        <path
                          d="M 72.0 78.6 A 1.6 1.6 0 0 1 72.0 81.8"
                          fill="none"
                          stroke="#F8FAFC"
                          strokeWidth="0.45"
                        />
                        <circle cx="72.4" cy="82.4" r="0.45" fill="#FDE047" />
                        {showSilkscreen && (
                          <g fontFamily="monospace" textAnchor="middle">
                            {/* Top Row Pins 28 -> 15 (left to right) */}
                            {Array.from({ length: 14 }, (_, idx) => {
                              const pinNum = 28 - idx;
                              const isEncPush = pinNum >= 21 && pinNum <= 28;
                              const isUsed = isEncPush || (pinNum >= 15 && pinNum <= 18) || pinNum === 20;
                              return (
                                <text
                                  key={`u2-top-${pinNum}`}
                                  x={Number((73.48 + idx * 2.54).toFixed(2))}
                                  y="78.7"
                                  fontSize="1.12"
                                  fontWeight={isUsed ? 'bold' : 'normal'}
                                  fill={isEncPush ? '#2DD4BF' : isUsed ? '#FDE047' : '#94A3B8'}
                                >
                                  {pinNum}
                                </text>
                              );
                            })}
                            <text x="90.0" y="80.65" fontSize="1.3" fontWeight="bold" fill="#F8FAFC">
                              U2 · MCP23017 (GPA:ENC · GPB:BTN)
                            </text>
                            {/* Bottom Row Pins 1 -> 14 (left to right) */}
                            {Array.from({ length: 14 }, (_, idx) => {
                              const pinNum = idx + 1;
                              const isUsed = (pinNum >= 1 && pinNum <= 10) || pinNum === 12 || pinNum === 13;
                              return (
                                <text
                                  key={`u2-bot-${pinNum}`}
                                  x={Number((73.48 + idx * 2.54).toFixed(2))}
                                  y="82.75"
                                  fontSize="1.12"
                                  fontWeight={isUsed ? 'bold' : 'normal'}
                                  fill={isUsed ? '#5EEAD4' : '#94A3B8'}
                                >
                                  {pinNum}
                                </text>
                              );
                            })}
                          </g>
                        )}
                      </g>

                      {/* Passives (R9/R10 4.7kΩ + horizontal C5 under TFT, R7 47Ω, R4/R5/R6/D1 MIDI) */}
                      <g
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedComponentRef('PASSIVES');
                          setSelectedTraceId(null);
                          setSelectedJumperId(null);
                        }}
                      >
                        {[
                          { x: 100.52, y: 89.5, w: 1.8, h: 5.4, lbl: 'R9 4.7k' },
                          { x: 103.06, y: 89.5, w: 1.8, h: 5.4, lbl: 'R10 4.7k' },
                        ].map((res) => (
                          <g key={res.lbl}>
                            <rect
                              x={res.x}
                              y={res.y}
                              width={res.w}
                              height={res.h}
                              rx="0.35"
                              fill="#D6B88D"
                              stroke={selectedComponentRef === 'PASSIVES' ? '#F59E0B' : '#94A3B8'}
                              strokeWidth="0.28"
                            />
                            <rect x={res.x} y={res.y + 0.9} width={res.w} height="0.55" fill="#EAB308" />
                            <rect x={res.x} y={res.y + 1.9} width={res.w} height="0.55" fill="#9333EA" />
                            <rect x={res.x} y={res.y + 2.9} width={res.w} height="0.55" fill="#DC2626" />
                            <rect x={res.x} y={res.y + res.h - 1.0} width={res.w} height="0.45" fill="#CA8A04" />
                          </g>
                        ))}

                        <rect x="94.9" y="92.5" width="2.9" height="2.0" rx="0.35" fill="#D97706" stroke="#FDE047" strokeWidth="0.25" />

                        {[
                          { x: 132.4, y: 75.0, w: 1.6, h: 5.0, lbl: 'R7' },
                          { x: 47.2, y: 12.8, w: 1.6, h: 5.0, lbl: 'R4' },
                          { x: 47.0, y: 24.11, w: 1.6, h: 5.0, lbl: 'R5' },
                          { x: 34.57, y: 29.4, w: 5.0, h: 1.6, lbl: 'R6' },
                        ].map((res) => (
                          <rect
                            key={res.lbl}
                            x={res.x}
                            y={res.y}
                            width={res.w}
                            height={res.h}
                            rx="0.35"
                            fill="#C2A278"
                            stroke={selectedComponentRef === 'PASSIVES' ? '#F59E0B' : '#94A3B8'}
                            strokeWidth="0.28"
                          />
                        ))}

                        <rect
                          x="40.15"
                          y="14.4"
                          width="4.0"
                          height="1.6"
                          rx="0.3"
                          fill="#F97316"
                          stroke="#FDE047"
                          strokeWidth="0.25"
                        />
                      </g>

                      {/* U4: 6N138 Horizontal DIP-8 Optocoupler */}
                      {(() => {
                        const u4X = 34.4;
                        const u4Y = 17.6;
                        const u4PinX0 = 35.8;
                        return (
                          <g
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedComponentRef('U4');
                              setSelectedTraceId(null);
                              setSelectedJumperId(null);
                            }}
                          >
                            <rect
                              x={u4X}
                              y={u4Y}
                              width="10.4"
                              height="10.4"
                              rx="0.5"
                              fill="#18181B"
                              stroke={selectedComponentRef === 'U4' ? '#F59E0B' : '#E2E8F0'}
                              strokeWidth={selectedComponentRef === 'U4' ? '0.65' : '0.35'}
                            />
                            <path
                              d={`M ${u4X + 10.4} ${u4Y + 3.8} A 1.4 1.4 0 0 0 ${u4X + 10.4} ${u4Y + 6.6}`}
                              fill="none"
                              stroke="#F8FAFC"
                              strokeWidth="0.35"
                            />
                            {showSilkscreen && (
                              <g fontFamily="monospace" textAnchor="middle">
                                {[
                                  { x: u4PinX0, n: '4', used: false },
                                  { x: u4PinX0 + 2.54, n: '3', used: true },
                                  { x: u4PinX0 + 5.08, n: '2', used: true },
                                  { x: u4PinX0 + 7.62, n: '1', used: false },
                                ].map((p) => (
                                  <text
                                    key={`u4-t-${p.n}`}
                                    x={Number(p.x.toFixed(2))}
                                    y={Number((u4Y + 3.65).toFixed(2))}
                                    fontSize="1.12"
                                    fontWeight={p.used ? 'bold' : 'normal'}
                                    fill={p.used ? '#FDE047' : '#94A3B8'}
                                  >
                                    {p.n}
                                  </text>
                                ))}
                                <text
                                  x={Number((u4X + 5.2).toFixed(2))}
                                  y={Number((u4Y + 5.75).toFixed(2))}
                                  fontSize="1.35"
                                  fontWeight="bold"
                                  fill="#F8FAFC"
                                >
                                  U4·6N138
                                </text>
                                {[
                                  { x: u4PinX0, n: '5', used: true },
                                  { x: u4PinX0 + 2.54, n: '6', used: true },
                                  { x: u4PinX0 + 5.08, n: '7', used: true },
                                  { x: u4PinX0 + 7.62, n: '8', used: true },
                                ].map((p) => (
                                  <text
                                    key={`u4-b-${p.n}`}
                                    x={Number(p.x.toFixed(2))}
                                    y={Number((u4Y + 7.75).toFixed(2))}
                                    fontSize="1.12"
                                    fontWeight="bold"
                                    fill="#FDE047"
                                  >
                                    {p.n}
                                  </text>
                                ))}
                              </g>
                            )}
                          </g>
                        );
                      })()}

                      {/* J_MIDI: Real 10.0x5.8mm Polarized JST-XH 3-Pin (2.54mm) Male Wafer (y=8.2..14.0mm) */}
                      {(() => {
                        const jmX = 34.0;
                        return (
                          <g
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedComponentRef('J_MIDI');
                              setSelectedTraceId(null);
                              setSelectedJumperId(null);
                            }}
                          >
                            <rect
                              x={jmX}
                              y="8.2"
                              width="10.0"
                              height="5.8"
                              rx="0.5"
                              fill="#1E293B"
                              stroke={selectedComponentRef === 'J_MIDI' ? '#F59E0B' : '#F8FAFC'}
                              strokeWidth={selectedComponentRef === 'J_MIDI' ? '0.65' : '0.45'}
                            />
                            {/* Polarized JST-XH 3P Male Wafer Keying Slot (North) */}
                            <g>
                              <rect x={jmX + 2.3} y="8.2" width="5.4" height="0.95" fill="#F8FAFC" />
                              <rect x={jmX + 0.6} y="8.8" width="8.8" height="4.6" rx="0.25" fill="none" stroke="#FACC15" strokeWidth="0.2" strokeDasharray="0.9,0.5" />
                            </g>
                            {showSilkscreen && (
                              <g fontFamily="monospace" textAnchor="middle">
                                <text
                                  x={jmX + 5.0}
                                  y="7.4"
                                  fontSize="1.15"
                                  fontWeight="bold"
                                  fill="#FDE047"
                                  style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                                >
                                  ▲ MIDI XH
                                </text>
                                {[
                                  { x: 36.46, lbl: 'S', fill: '#7DD3FC' },
                                  { x: 39.0, lbl: 'R', fill: '#FDE047' },
                                  { x: 41.54, lbl: 'T', fill: '#FDE047' },
                                ].map((p) => (
                                  <text key={`jmidi-${p.lbl}`} x={p.x} y="10.25" fontSize="1.05" fontWeight="bold" fill={p.fill}>
                                    {p.lbl}
                                  </text>
                                ))}
                              </g>
                            )}
                          </g>
                        );
                      })()}

                      {/* REAR USB-C + EXPRESSION PEDAL (A14) + SUSTAIN PEDAL (D33) */}
                      <g>
                          {/* J_USBC: Red 6-Pin SparkFun BOB-15100 USB-C Breakout (53.54..75.64, y=0.0..12.3, USB-C shell protrudes to y=-2.2!) */}
                          <g
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedComponentRef('J_USBC');
                              setSelectedTraceId(null);
                              setSelectedJumperId(null);
                            }}
                          >
                            {/* Red BOB-15100 Breakout PCB Body (22.1 x 12.3 mm) */}
                            <rect
                              x="53.54"
                              y="0.0"
                              width="22.1"
                              height="12.3"
                              rx="0.8"
                              fill={tftStackMode === 'REMOVED' ? 'none' : '#991B1B'}
                              fillOpacity={tftStackMode === 'REMOVED' ? 0 : tftStackMode === 'XRAY' ? 0.42 : 0.92}
                              stroke={selectedComponentRef === 'J_USBC' ? '#F59E0B' : '#F87171'}
                              strokeWidth={selectedComponentRef === 'J_USBC' ? '0.7' : '0.45'}
                              strokeDasharray={tftStackMode === 'REMOVED' ? '1.6,0.9' : undefined}
                            />
                            {tftStackMode !== 'REMOVED' && (
                              <>
                                {/* Dual M3 Mounting Ears on BOB-15100 PCB */}
                                <circle cx="56.4" cy="3.0" r="1.45" fill="#05070B" stroke="#E2E8F0" strokeWidth="0.35" />
                                <circle cx="72.78" cy="3.0" r="1.45" fill="#05070B" stroke="#E2E8F0" strokeWidth="0.35" />
                                {/* Onboard 5.1kΩ ("512") CC1/CC2 Pull-Down SMD Resistors */}
                                <rect x="55.3" y="6.0" width="1.9" height="3.0" rx="0.2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="0.22" />
                                <rect x="72.0" y="6.0" width="1.9" height="3.0" rx="0.2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="0.22" />
                                {/* Metallic USB-C Receptacle Shell protruding 2.2 mm NORTH past y = 0 mm (flush with DAC P2!) */}
                                <rect x="60.09" y="-2.2" width="9.0" height="7.4" rx="0.8" fill="#CBD5E1" stroke="#475569" strokeWidth="0.3" />
                                <rect x="61.59" y="-1.3" width="6.0" height="1.2" rx="0.4" fill="#0F172A" />
                              </>
                            )}
                            {/* Dedicated D+ / D- Wire Pad Callout Box (x=60.78 / 63.32, y=15.80) */}
                            <rect
                              x="59.05"
                              y="14.2"
                              width="5.95"
                              height="3.2"
                              rx="0.4"
                              fill="#0F172A"
                              fillOpacity="0.6"
                              stroke="#FB923C"
                              strokeWidth="0.25"
                              strokeDasharray="0.9,0.6"
                            />
                            {showSilkscreen && (
                              <g fontFamily="monospace" textAnchor="middle">
                                <text
                                  x="64.59"
                                  y="2.6"
                                  fontSize="1.25"
                                  fontWeight="bold"
                                  fill="#0F172A"
                                >
                                  ▲ USB-C
                                </text>
                                <text
                                  x="64.59"
                                  y="4.3"
                                  fontSize="0.88"
                                  fontWeight="bold"
                                  fill="#1E293B"
                                >
                                  6P 5.1kΩ
                                </text>
                                {[
                                  { x: 58.24, lbl: 'C2', fill: '#CBD5E1' },
                                  { x: 60.78, lbl: 'D+', fill: '#FDE047' },
                                  { x: 63.32, lbl: 'D-', fill: '#FDE047' },
                                  { x: 65.86, lbl: 'C1', fill: '#CBD5E1' },
                                  { x: 68.4, lbl: 'G', fill: '#7DD3FC' },
                                  { x: 70.94, lbl: '5V', fill: '#FCA5A5' },
                                ].map((p) => (
                                  <text
                                    key={`usbc-${p.lbl}`}
                                    x={p.x}
                                    y="8.45"
                                    fontSize="1.05"
                                    fontWeight="bold"
                                    fill={p.fill}
                                    style={{ paintOrder: 'stroke', stroke: '#450A0A', strokeWidth: '0.35px' }}
                                  >
                                    {p.lbl}
                                  </text>
                                ))}
                                <text
                                  x="62.05"
                                  y="18.95"
                                  fontSize="0.95"
                                  fontWeight="bold"
                                  fill="#FDBA74"
                                  style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                                >
                                  D+ D- TEENSY
                                </text>
                              </g>
                            )}
                          </g>

                          {/* J_EXP: Real 10.0x5.8mm Polarized JST-XH 3-Pin Wafer (138.0..148.0, y=10.2..16.0 — 1.40mm clear of JMP20!) */}
                          <g
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedComponentRef('J_EXP');
                              setSelectedTraceId(null);
                              setSelectedJumperId(null);
                            }}
                          >
                            <rect
                              x="138.0"
                              y="10.2"
                              width="10.0"
                              height="5.8"
                              rx="0.5"
                              fill="#1E293B"
                              stroke={selectedComponentRef === 'J_EXP' ? '#F59E0B' : '#F8FAFC'}
                              strokeWidth={selectedComponentRef === 'J_EXP' ? '0.65' : '0.45'}
                            />
                            <rect x="140.3" y="10.2" width="5.4" height="0.95" fill="#F8FAFC" />
                            <rect x="138.6" y="10.8" width="8.8" height="4.6" rx="0.25" fill="none" stroke="#FB923C" strokeWidth="0.2" strokeDasharray="0.9,0.5" />
                            {showSilkscreen && (
                              <g fontFamily="monospace" textAnchor="middle">
                                <text
                                  x="143.0"
                                  y="17.8"
                                  fontSize="1.05"
                                  fontWeight="bold"
                                  fill="#FDBA74"
                                  style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                                >
                                  EXP XH · A14
                                </text>
                                {[
                                  { x: 140.46, lbl: 'T', fill: '#FDBA74' },
                                  { x: 143.0, lbl: 'R', fill: '#FB7185' },
                                  { x: 145.54, lbl: 'S', fill: '#7DD3FC' },
                                ].map((p) => (
                                  <text key={`jexp-${p.lbl}`} x={p.x} y="12.25" fontSize="1.05" fontWeight="bold" fill={p.fill}>
                                    {p.lbl}
                                  </text>
                                ))}
                              </g>
                            )}
                          </g>

                          {/* J_SUS: Real 10.0x5.8mm Polarized JST-XH 3-Pin Wafer (154.0..164.0, y=10.2..16.0) */}
                          <g
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedComponentRef('J_SUS');
                              setSelectedTraceId(null);
                              setSelectedJumperId(null);
                            }}
                          >
                            <rect
                              x="154.0"
                              y="10.2"
                              width="10.0"
                              height="5.8"
                              rx="0.5"
                              fill="#1E293B"
                              stroke={selectedComponentRef === 'J_SUS' ? '#F59E0B' : '#F8FAFC'}
                              strokeWidth={selectedComponentRef === 'J_SUS' ? '0.65' : '0.45'}
                            />
                            <rect x="156.3" y="10.2" width="5.4" height="0.95" fill="#F8FAFC" />
                            <rect x="154.6" y="10.8" width="8.8" height="4.6" rx="0.25" fill="none" stroke="#FB923C" strokeWidth="0.2" strokeDasharray="0.9,0.5" />
                            {showSilkscreen && (
                              <g fontFamily="monospace" textAnchor="middle">
                                <text
                                  x="159.0"
                                  y="17.8"
                                  fontSize="1.05"
                                  fontWeight="bold"
                                  fill="#FDBA74"
                                  style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                                >
                                  SUS XH · D33
                                </text>
                                {[
                                  { x: 156.46, lbl: 'T', fill: '#FDBA74' },
                                  { x: 159.0, lbl: 'R', fill: '#64748B' },
                                  { x: 161.54, lbl: 'S', fill: '#7DD3FC' },
                                ].map((p) => (
                                  <text key={`jsus-${p.lbl}`} x={p.x} y="12.25" fontSize="1.05" fontWeight="bold" fill={p.fill}>
                                    {p.lbl}
                                  </text>
                                ))}
                              </g>
                            )}
                          </g>
                      </g>
                      </g>

                      {/* 8× Universal Infinite Rotary Encoders EC11 (enc.cx already positioned at 33.5 / 166.5 on 200x150mm) */}
                      <g>
                          {REV83_ENCODER_SPECS.map((enc) => {
                            const wingRef = enc.side === 'LEFT' ? 'ENC_L' : 'ENC_R';
                            const isWingSel = selectedComponentRef === wingRef;
                            return (
                              <g
                                key={enc.refDes}
                                className="cursor-pointer"
                                onClick={() => {
                                  setSelectedComponentRef(wingRef);
                                  setSelectedTraceId(null);
                                  setSelectedJumperId(null);
                                }}
                              >
                                {/* EC11 12x12mm Metal Body Outline */}
                                <rect
                                  x={enc.cx - 6.0}
                                  y={enc.cy - 6.0}
                                  width="12.0"
                                  height="12.0"
                                  rx="1.0"
                                  fill={tftStackMode === 'REMOVED' ? 'none' : '#1E293B'}
                                  fillOpacity={tftStackMode === 'REMOVED' ? 0 : tftStackMode === 'XRAY' ? 0.52 : 0.9}
                                  stroke={isWingSel ? '#F59E0B' : '#2DD4BF'}
                                  strokeWidth={isWingSel ? '0.65' : '0.4'}
                                  strokeDasharray={tftStackMode === 'REMOVED' ? '1.4,0.8' : undefined}
                                />
                                {/* Rotary Knob Cap Silhouette (Anodized Jupiter-8 Style) */}
                                <circle
                                  cx={enc.cx}
                                  cy={enc.cy}
                                  r={tftStackMode === 'MOUNTED' ? 5.2 : 4.2}
                                  fill={tftStackMode === 'REMOVED' ? 'none' : '#0F172A'}
                                  fillOpacity={tftStackMode === 'REMOVED' ? 0 : tftStackMode === 'XRAY' ? 0.65 : 0.96}
                                  stroke={isWingSel ? '#F59E0B' : '#94A3B8'}
                                  strokeWidth="0.35"
                                />
                                {tftStackMode !== 'REMOVED' && (
                                  <line
                                    x1={enc.cx}
                                    y1={enc.cy - 1.4}
                                    x2={enc.cx}
                                    y2={enc.cy - (tftStackMode === 'MOUNTED' ? 4.6 : 3.7)}
                                    stroke="#F59E0B"
                                    strokeWidth="0.55"
                                    strokeLinecap="round"
                                  />
                                )}
                                {showSilkscreen && (
                                  <g fontFamily="monospace" textAnchor="middle">
                                    <text
                                      x={enc.cx}
                                      y={enc.cy + 1.05}
                                      fontSize="2.1"
                                      fontWeight="bold"
                                      fill="#F8FAFC"
                                      style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.5px' }}
                                    >
                                      {enc.knobCode}
                                    </text>
                                    <text
                                      x={enc.cx}
                                      y={enc.cy + 9.6}
                                      fontSize="1.1"
                                      fontWeight="bold"
                                      fill="#5EEAD4"
                                      style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                                    >
                                      T{enc.teensyPinA}/{enc.teensyPinB} · {enc.mcpPinSw.split(' ')[0]}
                                    </text>
                                  </g>
                                )}
                              </g>
                            );
                          })}
                      </g>

                      {/* TOP-SIDE LAYER: 1-Face Wire Jumpers OR 2-Face PTH Top Copper (F.Cu) Traces */}
                      {!isDoubleSided && showJumpers && (
                        <g data-testid="single-sided-jumpers-layer">
                          {mainJumpers.filter((jmp) => {
                            if (tftStackMode === 'MOUNTED') {
                              const midX = (jmp.x1Mm + jmp.x2Mm) / 2;
                              const midY = (jmp.y1Mm + jmp.y2Mm) / 2;
                              const sx = 10.0;
                              const underTftGlass = midX > 52.5 + sx && midX < 127.5 + sx && midY > 50.5 && midY < 99.5;
                              if (underTftGlass) return false;
                            }
                            return true;
                          }).map((jmp) => {
                            const highlighted = jumperMatchesFilter(jmp);
                            const isSel = selectedJumperId === jmp.id;
                            const midX = (jmp.x1Mm + jmp.x2Mm) / 2;
                            const midY = (jmp.y1Mm + jmp.y2Mm) / 2;
                            return (
                              <g
                                key={jmp.id}
                                className="cursor-pointer"
                                opacity={highlighted ? 1 : 0.18}
                                onClick={() => {
                                  setSelectedJumperId(isSel ? null : jmp.id);
                                  setSelectedTraceId(null);
                                }}
                              >
                                <line
                                  x1={jmp.x1Mm}
                                  y1={jmp.y1Mm}
                                  x2={jmp.x2Mm}
                                  y2={jmp.y2Mm}
                                  stroke="#090D14"
                                  strokeWidth={isSel ? '1.6' : '1.25'}
                                  strokeLinecap="round"
                                />
                                <line
                                  x1={jmp.x1Mm}
                                  y1={jmp.y1Mm}
                                  x2={jmp.x2Mm}
                                  y2={jmp.y2Mm}
                                  stroke={isSel ? '#FDE047' : '#F97316'}
                                  strokeWidth={isSel ? '1.05' : '0.78'}
                                  strokeLinecap="round"
                                />
                                {showSilkscreen && (
                                  <text
                                    x={midX}
                                    y={midY - 1.05}
                                    textAnchor="middle"
                                    fontFamily="monospace"
                                    fontSize="1.35"
                                    fontWeight="bold"
                                    fill={isSel ? '#FDE047' : '#FDBA74'}
                                    style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                                  >
                                    {jmp.id.replace('JMP', 'J')}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </g>
                      )}

                      {isDoubleSided && showTopCopper && (
                        <g data-testid="double-sided-fcu-layer">
                          {doubleSidedRouting.topTraces.map((tr) => {
                            const isSel = selectedJumperId === tr.sourceJumperId;
                            const highlighted =
                              activeNetId
                                ? tr.netId === activeNetId
                                : activeGroup === 'ALL' || tr.group === activeGroup;
                            return (
                              <polyline
                                key={tr.id}
                                points={tr.points.map((pt) => `${pt.xMm},${pt.yMm}`).join(' ')}
                                fill="none"
                                stroke={isSel ? '#FDE047' : '#FB7185'}
                                strokeWidth={isSel ? tr.widthMm + 0.35 : tr.widthMm}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                opacity={highlighted ? 0.94 : 0.16}
                                className="cursor-pointer transition-opacity"
                                onClick={() => {
                                  setSelectedJumperId(isSel ? null : tr.sourceJumperId);
                                  setSelectedTraceId(null);
                                }}
                              >
                                <title>{`${tr.labelPt} (${tr.netId} · ${tr.widthMm.toFixed(2)} mm F.Cu)`}</title>
                              </polyline>
                            );
                          })}
                        </g>
                      )}

                      {/* ELEVATED LAYER (+8.5mm): U1 Teensy 4.1, U3 DAC, U5 Red TFT, AND SW_BANK Modular Daughterboard */}
                      <g transform="translate(10, 0)">
                      {/* U1: Teensy 4.1 (2x24 Female Headers — ALL 48 Pin Names & Numbers Labeled!) */}
                      <g
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedComponentRef('U1');
                          setSelectedTraceId(null);
                          setSelectedJumperId(null);
                        }}
                      >
                        <rect
                          x="59.2"
                          y="29.76"
                          width="61.5"
                          height="18.24"
                          rx="1.0"
                          fill={tftStackMode === 'REMOVED' ? 'none' : '#064E3B'}
                          fillOpacity={tftStackMode === 'REMOVED' ? 0 : tftStackMode === 'XRAY' ? 0.56 : 0.9}
                          stroke={selectedComponentRef === 'U1' ? '#F59E0B' : '#34D399'}
                          strokeWidth={selectedComponentRef === 'U1' ? '0.65' : '0.38'}
                          strokeDasharray={tftStackMode === 'REMOVED' ? '1.8,1.0' : undefined}
                        />
                        {tftStackMode !== 'REMOVED' && (
                          <g opacity={tftStackMode === 'XRAY' ? 0.65 : 0.95}>
                            <rect x="57.9" y="35.1" width="4.5" height="7.5" rx="0.4" fill="#E2E8F0" stroke="#475569" strokeWidth="0.3" />
                            <rect x="85.4" y="34.9" width="9.2" height="7.9" rx="0.4" fill="#0F172A" stroke="#475569" strokeWidth="0.3" />
                            <rect x="111.0" y="34.9" width="9.2" height="7.9" rx="0.4" fill="#CBD5E1" stroke="#475569" strokeWidth="0.3" />
                          </g>
                        )}
                        {showSilkscreen && (
                          <g fontFamily="monospace" textAnchor="middle">
                            {/* Top 24 Teensy 4.1 Pins (left -> right): VIN, G, 3V, 23..13, G, 41..33 */}
                            {[
                              { l: 'VIN', a: true, enc: false, exp: false },
                              { l: 'G', a: true, enc: false, exp: false },
                              { l: '3V', a: true, enc: false, exp: false },
                              { l: '23', a: false, enc: true, exp: false },
                              { l: '22', a: true, enc: false, exp: false },
                              { l: '21', a: true, enc: false, exp: false },
                              { l: '20', a: true, enc: false, exp: false },
                              { l: '19', a: true, enc: false, exp: false },
                              { l: '18', a: true, enc: false, exp: false },
                              { l: '17', a: false, enc: true, exp: false },
                              { l: '16', a: false, enc: true, exp: false },
                              { l: '15', a: false, enc: false, exp: false },
                              { l: '14', a: false, enc: false, exp: false },
                              { l: '13', a: true, enc: false, exp: false },
                              { l: 'G', a: true, enc: false, exp: false },
                              { l: '41', a: false, enc: false, exp: false },
                              { l: '40', a: false, enc: false, exp: false },
                              { l: '39', a: false, enc: false, exp: false },
                              { l: '38', a: false, enc: false, exp: true },
                              { l: '37', a: false, enc: true, exp: false },
                              { l: '36', a: false, enc: true, exp: false },
                              { l: '35', a: false, enc: true, exp: false },
                              { l: '34', a: false, enc: true, exp: false },
                              { l: '33', a: false, enc: false, exp: true },
                            ].map((pin, idx) => {
                              const activeNow = pin.a || pin.enc || pin.exp;
                              const fillNow = pin.exp
                                ? '#FDBA74'
                                : pin.enc
                                  ? '#5EEAD4'
                                  : pin.a
                                    ? '#FDE047'
                                    : '#A7F3D0';
                              return (
                                <text
                                  key={`u1-top-${idx}`}
                                  x={Number((60.78 + idx * 2.54).toFixed(2))}
                                  y="34.05"
                                  fontSize={pin.l.length >= 3 ? '1.05' : '1.22'}
                                  fontWeight={activeNow ? 'bold' : 'normal'}
                                  fill={fillNow}
                                  style={{ paintOrder: 'stroke', stroke: '#042F2E', strokeWidth: '0.4px' }}
                                >
                                  {pin.l}
                                </text>
                              );
                            })}

                            <text
                              x="90.0"
                              y="38.5"
                              fontSize="1.9"
                              fontWeight="bold"
                              fill="#F8FAFC"
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                            >
                              U1 · TEENSY 4.1
                            </text>
                            <text
                              x="90.0"
                              y="41.1"
                              fontSize="1.2"
                              fill="#A7F3D0"
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                            >
                              USB-C ▲ · 16 ENC + EXP + SUS · 11 LIVRES · ▶ SD
                            </text>

                            {/* Bottom 24 Teensy 4.1 Pins (left -> right): G, 0..12, 3V, 24..32 */}
                            {[
                              { l: 'G', a: true, enc: false },
                              { l: '0', a: true, enc: false },
                              { l: '1', a: false, enc: false },
                              { l: '2', a: false, enc: true },
                              { l: '3', a: false, enc: true },
                              { l: '4', a: false, enc: true },
                              { l: '5', a: false, enc: true },
                              { l: '6', a: false, enc: true },
                              { l: '7', a: true, enc: false },
                              { l: '8', a: true, enc: false },
                              { l: '9', a: true, enc: false },
                              { l: '10', a: true, enc: false },
                              { l: '11', a: true, enc: false },
                              { l: '12', a: true, enc: false },
                              { l: '3V', a: true, enc: false },
                              { l: '24', a: false, enc: false },
                              { l: '25', a: false, enc: false },
                              { l: '26', a: false, enc: false },
                              { l: '27', a: false, enc: false },
                              { l: '28', a: false, enc: false },
                              { l: '29', a: false, enc: true },
                              { l: '30', a: false, enc: true },
                              { l: '31', a: false, enc: true },
                              { l: '32', a: false, enc: true },
                            ].map((pin, idx) => {
                              const activeNow = pin.a || pin.enc;
                              const fillNow = pin.enc ? '#5EEAD4' : pin.a ? '#FDE047' : '#A7F3D0';
                              return (
                                <text
                                  key={`u1-bot-${idx}`}
                                  x={Number((60.78 + idx * 2.54).toFixed(2))}
                                  y="44.85"
                                  fontSize="1.22"
                                  fontWeight={activeNow ? 'bold' : 'normal'}
                                  fill={fillNow}
                                  style={{ paintOrder: 'stroke', stroke: '#042F2E', strokeWidth: '0.4px' }}
                                >
                                  {pin.l}
                                </text>
                              );
                            })}
                          </g>
                        )}
                      </g>

                      {/* U3: Purple DAC GY-PCM5102A (Real 32x17mm KiCad Footprint @ y=0.5, P2 Barrel Protruding -2.4mm NORTH!) */}
                      <g
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedComponentRef('U3');
                          setSelectedTraceId(null);
                          setSelectedJumperId(null);
                        }}
                      >
                        <rect
                          x="98.0"
                          y="0.5"
                          width="32.0"
                          height="17.0"
                          rx="1.0"
                          fill={tftStackMode === 'REMOVED' ? 'none' : '#4C1D95'}
                          fillOpacity={tftStackMode === 'REMOVED' ? 0 : tftStackMode === 'XRAY' ? 0.36 : 0.92}
                          stroke={selectedComponentRef === 'U3' ? '#F59E0B' : '#C084FC'}
                          strokeWidth={selectedComponentRef === 'U3' ? '0.65' : '0.4'}
                          strokeDasharray={tftStackMode === 'REMOVED' ? '1.8,1.0' : undefined}
                        />
                        {tftStackMode !== 'REMOVED' && (
                          <>
                            <rect x="100.8" y="0.5" width="6.4" height="8.5" fill="#0F172A" fillOpacity={tftStackMode === 'XRAY' ? 0.65 : 1} stroke="#CBD5E1" strokeWidth="0.3" />
                            {/* Cylindrical 3.5mm P2 Barrel protruding 2.4 mm NORTH past y = 0 mm (flush with USB-C shell!) */}
                            <rect x="102.1" y="-2.4" width="3.8" height="2.9" rx="0.35" fill="#CBD5E1" stroke="#475569" strokeWidth="0.25" />
                          </>
                        )}
                        {showSilkscreen && (
                          <g fontFamily="monospace">
                            <text
                              x="116.8"
                              y="6.2"
                              textAnchor="middle"
                              fontSize="1.45"
                              fontWeight="bold"
                              fill="#F5F3FF"
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.4px' }}
                            >
                              U3 · GY-PCM5102A
                            </text>
                            <text
                              x="116.8"
                              y="8.3"
                              textAnchor="middle"
                              fontSize="1.05"
                              fill="#E9D5FF"
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.35px' }}
                            >
                              ▲ P2 (-2.4mm) · SCK=G
                            </text>
                            <text
                              x="116.8"
                              y="10.4"
                              textAnchor="middle"
                              fontSize="1.08"
                              fontWeight="bold"
                              fill="#FDE047"
                              style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.35px' }}
                            >
                              3(XSMT)=5 · 1,2,4=G
                            </text>
                            {/* Exact physical 1x6 right header pinout (y = 2.50..15.20): VIN, GND, LCK, DIN, BCK, SCK */}
                            {[
                              { lbl: 'VIN', fill: '#FB7185' },
                              { lbl: 'GND', fill: '#7DD3FC' },
                              { lbl: 'LCK', fill: '#FDE047' },
                              { lbl: 'DIN', fill: '#FDE047' },
                              { lbl: 'BCK', fill: '#FDE047' },
                              { lbl: 'SCK', fill: '#7DD3FC' },
                            ].map((pin, idx) => (
                              <text
                                key={`u3-r-${pin.lbl}`}
                                x="130.7"
                                y={Number((2.5 + idx * 2.54 + 0.42).toFixed(2))}
                                textAnchor="start"
                                fontSize="1.18"
                                fontWeight="bold"
                                fill={pin.fill}
                                style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                              >
                                {pin.lbl}
                              </text>
                            ))}
                            {/* Exact real KiCad 1x9 bottom pinout (y = 15.84 = SCK + 0.64; 1:FLT at x = 121.65 = SCK - 6.35): L G R G 5 4 3 2 1 */}
                            {['L', 'G', 'R', 'G', '5', '4', '3', '2', '1'].map((lbl, idx) => (
                              <text
                                key={`${lbl}-${idx}`}
                                x={Number((101.33 + idx * 2.54).toFixed(2))}
                                y="14.1"
                                textAnchor="middle"
                                fontSize="1.1"
                                fontWeight="bold"
                                fill={lbl === '5' || lbl === '3' ? '#FDE047' : lbl === 'G' || lbl === '4' || lbl === '2' || lbl === '1' ? '#7DD3FC' : '#CBD5E1'}
                                style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.35px' }}
                              >
                                {lbl}
                              </text>
                            ))}
                          </g>
                        )}
                      </g>

                      {/* U5: Red 2.8" SPI TFT ILI9341 — DEAD CENTER (90, 75mm), J2 1x14 RIGHT */}
                      <g
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedComponentRef('U5');
                          setSelectedTraceId(null);
                          setSelectedJumperId(null);
                        }}
                      >
                        <rect
                          x="47.0"
                          y="50.0"
                          width="86.0"
                          height="50.0"
                          rx="1.5"
                          fill={tftStackMode === 'REMOVED' ? 'none' : '#B91C1C'}
                          fillOpacity={tftStackMode === 'REMOVED' ? 0 : tftStackMode === 'XRAY' ? 0.24 : 0.94}
                          stroke={selectedComponentRef === 'U5' ? '#F59E0B' : '#F87171'}
                          strokeWidth={selectedComponentRef === 'U5' ? '0.75' : '0.45'}
                          strokeDasharray={tftStackMode !== 'MOUNTED' ? '2.0,1.0' : undefined}
                        />
                        {tftStackMode !== 'REMOVED' && (
                          <g fill="#05070B" stroke="#E2E8F0" strokeWidth="0.4" opacity={tftStackMode === 'XRAY' ? 0.45 : 0.95}>
                            <circle cx="50.5" cy="53.5" r="1.4" />
                            <circle cx="129.5" cy="53.5" r="1.4" />
                            <circle cx="50.5" cy="96.5" r="1.4" />
                            <circle cx="129.5" cy="96.5" r="1.4" />
                          </g>
                        )}
                        {tftStackMode !== 'REMOVED' && (
                          <g opacity={tftStackMode === 'XRAY' ? 0.3 : 0.98}>
                            <rect x="123.6" y="61.0" width="3.8" height="28.0" rx="0.3" fill="#92400E" opacity="0.85" />
                            <rect x="55.5" y="52.2" width="68.0" height="45.6" rx="0.7" fill="#F1F5F9" />
                            <rect x="57.2" y="53.8" width="64.6" height="42.4" rx="0.5" fill="url(#tft-glass-grad)" />
                            {tftStackMode === 'MOUNTED' && (
                              <>
                                <text x="60.0" y="58.6" fontFamily="monospace" fontSize="2.0" fontWeight="bold" fill="#F59E0B">
                                  JUPITER-8 · A1: IMPERIAL BRASS
                                </text>
                                <text x="119.2" y="58.6" textAnchor="end" fontFamily="monospace" fontSize="1.5" fill="#34D399">
                                  MCP:20 OK
                                </text>
                                <polyline
                                  points="60,75 64.5,68 69.5,81 74.5,65 79.5,82 84.5,67 89.5,79 94.5,70 99.5,83 104.5,66 109.5,80 114.5,69 119,75"
                                  fill="none"
                                  stroke="#38BDF8"
                                  strokeWidth="0.7"
                                  opacity="0.92"
                                />
                                <text x="89.5" y="93.2" textAnchor="middle" fontFamily="monospace" fontSize="1.45" fill="#94A3B8">
                                  U5 · TFT 2.8&quot; CENTRALIZADA · +8.5mm
                                </text>
                              </>
                            )}
                          </g>
                        )}
                        {showSilkscreen && tftStackMode !== 'MOUNTED' && (
                          <text
                            x="90.0"
                            y="52.7"
                            textAnchor="middle"
                            fontFamily="monospace"
                            fontSize="1.55"
                            fontWeight="bold"
                            fill="#FCA5A5"
                            style={{ paintOrder: 'stroke', stroke: '#090D14', strokeWidth: '0.5px' }}
                          >
                            U5 · TELA TFT 2.8&quot; NO CENTRO EXATO (100×75mm · J2 DIR. · 1:VCC BASE)
                          </text>
                        )}
                      </g>

                      {/* SW_BANK: RAISED MODULAR BUTTON DAUGHTERBOARD (76x38 mm @ +8.5mm flush with TFT!) */}
                      <g
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedComponentRef('SW_BANK');
                          setSelectedTraceId(null);
                          setSelectedJumperId(null);
                        }}
                      >
                        <rect
                          x={BUTTON_SUBBOARD_ORIGIN_ON_MAIN.xMm}
                          y={BUTTON_SUBBOARD_ORIGIN_ON_MAIN.yMm}
                          width={BUTTON_SUBBOARD_SPEC.widthMm}
                          height={BUTTON_SUBBOARD_SPEC.heightMm}
                          rx="1.6"
                          fill={tftStackMode === 'REMOVED' ? 'none' : '#065F46'}
                          fillOpacity={tftStackMode === 'REMOVED' ? 0 : tftStackMode === 'XRAY' ? 0.24 : 0.94}
                          stroke={selectedComponentRef === 'SW_BANK' ? '#F59E0B' : '#34D399'}
                          strokeWidth={selectedComponentRef === 'SW_BANK' ? '0.75' : '0.45'}
                          strokeDasharray={tftStackMode !== 'MOUNTED' ? '2.0,1.0' : undefined}
                        />
                        {tftStackMode !== 'REMOVED' && (
                          <g opacity={tftStackMode === 'XRAY' ? 0.42 : 0.98}>
                            {TACTILE_BUTTON_SPECS.map((sw) => (
                              <g key={sw.refDes}>
                                <rect
                                  x={sw.cx - 5.8}
                                  y={sw.cy - 5.8}
                                  width="11.6"
                                  height="11.6"
                                  rx="1.0"
                                  fill="#0F172A"
                                  stroke={sw.capBorderHex}
                                  strokeWidth="0.35"
                                />
                                <rect
                                  x={sw.cx - 4.5}
                                  y={sw.cy - 4.5}
                                  width="9.0"
                                  height="9.0"
                                  rx="0.85"
                                  fill={sw.capHex}
                                  stroke={sw.capBorderHex}
                                  strokeWidth="0.32"
                                />
                                {showSilkscreen && (
                                  <text
                                    x={sw.cx}
                                    y={sw.cy + 0.7}
                                    textAnchor="middle"
                                    fontFamily="monospace"
                                    fontSize="1.65"
                                    fontWeight="bold"
                                    fill={sw.capColor === 'YELLOW' ? '#0F172A' : '#F8FAFC'}
                                  >
                                    {sw.labelPt}
                                  </text>
                                )}
                              </g>
                            ))}
                          </g>
                        )}
                        {showSilkscreen && (
                          <text
                            x="90.0"
                            y="107.6"
                            textAnchor="middle"
                            fontFamily="monospace"
                            fontSize="1.45"
                            fontWeight="bold"
                            fill="#6EE7B7"
                            style={{ paintOrder: 'stroke', stroke: '#05070B', strokeWidth: '0.45px' }}
                          >
                            {tftStackMode === 'REMOVED'
                              ? 'ENCAIXE PLACA FILHA BOTÕES (76×38mm · J_BTN_L + J_BTN_R)'
                              : 'PLACA FILHA BOTÕES (76×38mm · SUSPENSA +8.5mm EM J_BTN_L/R)'}
                          </text>
                        )}
                      </g>
                      </g>
                    </g>
                  )}

                  {/* ALL DIY HAND-DRILLABLE THROUGH-HOLE PADS ON MAINBOARD */}
                  <g>
                    {mainPads
                      .filter((p) => {
                        if (!isMirrored && !isTonerMode && tftStackMode === 'MOUNTED') {
                          const sx = 10.0;
                          const underTftGlass =
                            p.refDes !== 'U5' &&
                            p.xMm > 52.5 + sx &&
                            p.xMm < 127.5 + sx &&
                            p.yMm > 50.5 &&
                            p.yMm < 99.5;
                          if (underTftGlass) return false;
                          const underBtnSubboard = p.refDes === 'J_BTN_L' || p.refDes === 'J_BTN_R';
                          if (underBtnSubboard) return false;
                        }
                        return true;
                      })
                      .map((p) => {
                        const isJumperPad = p.refDes.startsWith('JMP');
                        const isTentedVia = isDoubleSided && isJumperPad;
                        const renderDiameter = isTentedVia ? DOUBLE_SIDED_VIA_PAD_MM : p.padDiameterMm;
                        const renderDrill = isTentedVia ? DOUBLE_SIDED_VIA_DRILL_MM : p.drillMm;
                        const isNetActive = activeNetId === p.netId;
                        const isHovered = hoveredPad?.id === p.id;
                        const padColor = isTonerMode
                          ? '#000000'
                          : isHovered
                            ? '#FFFFFF'
                            : isNetActive
                              ? '#FDE047'
                              : isTentedVia
                                ? solderMask === 'CLASSIC_GREEN'
                                  ? '#228752'
                                  : solderMask === 'MATTE_BLACK'
                                    ? '#334155'
                                    : '#B45309'
                                : isJumperPad
                                  ? '#FB923C'
                                  : p.refDes.startsWith('J_BTN')
                                    ? '#34D399'
                                    : p.refDes.startsWith('ENC')
                                      ? '#2DD4BF'
                                      : p.refDes === 'J_USBC' || p.refDes === 'P_USB' || p.refDes === 'J_EXP' || p.refDes === 'J_SUS'
                                        ? '#FB923C'
                                        : p.netId === 'VCC_3V3'
                                          ? '#FB7185'
                                          : p.netId === 'GND'
                                            ? '#94A3B8'
                                            : '#EAB308';
                        return (
                          <g
                            key={p.id}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredPad(p)}
                            onMouseLeave={() => setHoveredPad(null)}
                            onClick={() => {
                              if (p.refDes.startsWith('JMP')) {
                                setSelectedJumperId(p.refDes);
                                setSelectedTraceId(null);
                              } else if (p.refDes.startsWith('J_BTN')) {
                                setSelectedComponentRef('SW_BANK');
                                setSelectedTraceId(null);
                                setSelectedJumperId(null);
                              } else if (p.refDes === 'ENC1' || p.refDes === 'ENC2' || p.refDes === 'ENC3' || p.refDes === 'ENC4') {
                                setSelectedComponentRef('ENC_L');
                                setSelectedTraceId(null);
                                setSelectedJumperId(null);
                              } else if (p.refDes === 'ENC5' || p.refDes === 'ENC6' || p.refDes === 'ENC7' || p.refDes === 'ENC8') {
                                setSelectedComponentRef('ENC_R');
                                setSelectedTraceId(null);
                                setSelectedJumperId(null);
                              } else if (p.refDes === 'P_USB') {
                                setSelectedComponentRef('J_USBC');
                                setSelectedTraceId(null);
                                setSelectedJumperId(null);
                              } else if (p.refDes.startsWith('R') || p.refDes === 'C5' || p.refDes === 'D1') {
                                setSelectedComponentRef('PASSIVES');
                                setSelectedTraceId(null);
                                setSelectedJumperId(null);
                              } else {
                                setSelectedComponentRef(p.refDes);
                                setSelectedTraceId(null);
                                setSelectedJumperId(null);
                              }
                            }}
                          >
                            {p.shape === 'rect' ? (
                              <rect
                                x={p.xMm - renderDiameter / 2}
                                y={p.yMm - renderDiameter / 2}
                                width={renderDiameter}
                                height={renderDiameter}
                                rx="0.22"
                                fill={padColor}
                                stroke={isTonerMode ? 'none' : '#090D14'}
                                strokeWidth="0.15"
                              />
                            ) : (
                              <circle
                                cx={p.xMm}
                                cy={p.yMm}
                                r={renderDiameter / 2}
                                fill={padColor}
                                stroke={isTonerMode ? 'none' : isTentedVia ? '#0B2E1B' : '#090D14'}
                                strokeWidth="0.15"
                              />
                            )}
                            <circle
                              cx={p.xMm}
                              cy={p.yMm}
                              r={isTonerMode ? 0.325 : renderDrill / 2}
                              fill={isTonerMode ? '#FFFFFF' : isTentedVia ? maskTheme.boardFill : '#05070B'}
                            />
                          </g>
                        );
                      })}
                  </g>

                  {/* Rev 8.3 Subtle Embossed Copper Relief Cartouche ("KOSKY" + "JP-8 Synth - Rev 8.3") */}
                  {(isTonerMode || isMirrored || showSilkscreen || showBottomCopper || showTopCopper) && (() => {
                    const useMirroredCopper = isTonerMode || isMirrored;
                    const logo = useMirroredCopper ? rev83CopperLogoMirrored : rev83CopperLogoNormal;

                    // Subtle embossed copper-under-solder-mask palette (no bright silkscreen ink!)
                    const reliefPalette =
                      solderMask === 'CLASSIC_GREEN'
                        ? { shadow: '#072716', main: '#1C7846', highlight: '#4ADE80', opacity: 0.72 }
                        : solderMask === 'MATTE_BLACK'
                          ? { shadow: '#07090E', main: '#252F42', highlight: '#64748B', opacity: 0.78 }
                          : { shadow: '#2E1608', main: '#D97706', highlight: '#FDE68A', opacity: 0.9 };

                    const renderLogoStrokes = (stroke: string, dx = 0, dy = 0, strokeOpacity = 1) => (
                      <g transform={dx !== 0 || dy !== 0 ? `translate(${dx} ${dy})` : undefined} opacity={strokeOpacity}>
                        <rect
                          x={logo.cartouche.xMm}
                          y={logo.cartouche.yMm}
                          width={logo.cartouche.widthMm}
                          height={logo.cartouche.heightMm}
                          rx={logo.cartouche.rxMm}
                          ry={logo.cartouche.rxMm}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={logo.cartouche.strokeWidthMm}
                        />
                        {logo.strokes
                          .filter((st) => st.role !== 'CARTOUCHE')
                          .map((st) => (
                            <polyline
                              key={st.id}
                              points={st.points.map((pt) => `${pt.xMm},${pt.yMm}`).join(' ')}
                              fill="none"
                              stroke={stroke}
                              strokeWidth={st.widthMm}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          ))}
                      </g>
                    );

                    return (
                      <g
                        data-testid="rev83-kosky-copper-logo"
                        data-mirrored={useMirroredCopper ? 'true' : 'false'}
                        data-finish={isTonerMode ? 'TONER_BW' : 'COPPER_RELIEF_UNDER_MASK'}
                      >
                        <title>
                          {isTonerMode
                            ? 'KOSKY · JP-8 Synth - Rev 8.4 (Cobre grosso 0.62–1.10mm p/ corrosão em percloreto; espelhado no fotolito)'
                            : 'KOSKY · JP-8 Synth - Rev 8.4 (Relevo sutil de cobre sob a máscara anti-solda — sem abertura de máscara nem serigrafia)'}
                        </title>
                        {isTonerMode ? (
                          renderLogoStrokes('#000000', 0, 0, 1)
                        ) : (
                          <>
                            {renderLogoStrokes(reliefPalette.shadow, 0.22, 0.26, 0.7)}
                            {renderLogoStrokes(reliefPalette.highlight, -0.14, -0.14, 0.28)}
                            {renderLogoStrokes(reliefPalette.main, 0, 0, reliefPalette.opacity)}
                          </>
                        )}
                      </g>
                    );
                  })()}

                </g>
              </svg>
            )}
          </div>
        </div>

        {/* Right 4-Column Engineering Inspector Panel */}
        <aside className="xl:col-span-4 p-4 bg-[#0B0E17] flex flex-col gap-3.5">
          {/* Active Selection Card */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  {selectedJumper
                    ? 'Inspetor de Ponte (Jumper Topo)'
                    : selectedTrace
                      ? isSubboard
                        ? 'Inspetor de Trilha (Placa Filha)'
                        : 'Inspetor de Trilha B.Cu'
                      : 'Inspetor de Bloco & Empilhamento'}
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {selectedJumper
                  ? selectedJumper.id
                  : selectedTrace
                    ? 'B.Cu (1 Face)'
                    : selectedComponent?.refDes ?? 'PCB'}
              </span>
            </div>

            {selectedJumper ? (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-orange-300">{selectedJumper.labelPt}</div>
                <div className="font-mono text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                  <span>Net: {selectedJumper.netId}</span>
                  <span>Comprimento: {selectedJumper.lengthMm.toFixed(2)} mm</span>
                  <span>Lado: Topo (Fio)</span>
                </div>
                <p className="text-slate-400 leading-relaxed">{selectedJumper.crossesNotePt}</p>
              </div>
            ) : selectedTrace ? (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-amber-300">{selectedTrace.labelPt}</div>
                <div className="font-mono text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                  <span>Net: {selectedTrace.netId}</span>
                  <span>Camada: B.Cu (Única)</span>
                  <span>Largura: {selectedTrace.widthMm.toFixed(2)} mm</span>
                </div>
                <p className="text-slate-400 leading-relaxed">{selectedTrace.descriptionPt}</p>
              </div>
            ) : selectedComponent ? (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-slate-100">
                  {selectedComponent.refDes} — {selectedComponent.titlePt}
                </div>
                <div className="font-mono text-[11px] text-slate-400 flex flex-wrap gap-x-2">
                  <span className="text-amber-300">{selectedComponent.partNumber}</span>
                  <span>·</span>
                  <span>{selectedComponent.packageType}</span>
                </div>
                <div className="text-[11px] font-medium text-emerald-300">
                  {selectedComponent.mountingNotePt}
                </div>
                <div className="font-mono text-[11px] text-sky-300 leading-relaxed">
                  {selectedComponent.pinSummaryPt}
                </div>
                <p className="text-slate-400 leading-relaxed">{selectedComponent.notesPt}</p>
                {selectedComponent.refDes === 'SW_BANK' && (
                  <button
                    type="button"
                    onClick={() => handleBoardSwitch(isSubboard ? 'MAIN' : 'BUTTON_SUB')}
                    className="mt-1 w-full px-3 py-1.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    {isSubboard
                      ? `← Voltar para a Placa Mãe (${mainSpec.widthMm.toFixed(0)}×${mainSpec.heightMm.toFixed(0)} mm)`
                      : 'Abrir Projeto da Placa Filha Botões (76×38 mm) →'}
                  </button>
                )}
              </div>
            ) : null}
          </div>

          {/* Mechanical Stackup Cross-Section Callout (Raised TFT + Raised Button Daughterboard!) */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-2">
            <div className="text-xs font-semibold text-slate-200">
              Corte Lateral — Empilhamento Coplanar (+8.5 mm)
            </div>
            <div className="font-mono text-[11px] space-y-1">
              <div className="flex items-center justify-between px-2 py-1 rounded bg-emerald-950/50 border border-emerald-500/40 text-emerald-200">
                <span>U5 TFT + Placa Filha Botões + Teensy + DAC</span>
                <span>+8.5 mm</span>
              </div>
              <div className="flex items-center justify-between px-2 py-1 rounded bg-orange-950/40 border border-orange-500/40 text-orange-200">
                <span>
                  {isDoubleSided
                    ? 'U2 MCP (16/16) + 8× EC11 · 0 Jumpers (F.Cu PTH)'
                    : `U2 MCP (16/16) + 8× EC11 + ${mainJumpers.length} Jumpers`}
                </span>
                <span>0 – 8.5 mm</span>
              </div>
              <div className="flex items-center justify-between px-2 py-1 rounded bg-sky-950/50 border border-sky-500/40 text-sky-200">
                <span>
                  {isDoubleSided
                    ? 'Placa Mãe 2 Faces PTH (F.Cu + B.Cu · Rev 8.4)'
                    : 'Placa Mãe 1 Face B.Cu (Rev 8.4)'}
                </span>
                <span>1.6 mm</span>
              </div>
            </div>
          </div>

          {/* Quick Component Directory */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Blocos do Projeto ({mainComponents.length})
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
              {mainComponents.map((comp) => {
                const isSel = selectedComponentRef === comp.refDes && !selectedTrace && !selectedJumper;
                return (
                  <button
                    key={comp.refDes}
                    type="button"
                    onClick={() => {
                      setSelectedComponentRef(comp.refDes);
                      setSelectedTraceId(null);
                      setSelectedJumperId(null);
                    }}
                    className={`text-left px-2.5 py-1.5 rounded border text-xs transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-slate-800 border-amber-400 text-slate-100'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-mono font-semibold text-[11px] text-amber-300 truncate">
                      {comp.refDes} · {comp.partNumber.split(' ')[0]}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{comp.titlePt}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mathematical Single-Sided DRC Verification Summary (Active Board) */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-2 mt-auto">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {isSubboard
                  ? 'DRC Placa Filha Botões (76×38 mm)'
                  : `DRC Placa Mãe Rev 8.4 (${mainSpec.widthMm.toFixed(0)}×${mainSpec.heightMm.toFixed(0)} mm)`}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-mono tabular-nums">
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400">Cruzamentos / Curtos</div>
                <div className="text-emerald-400 font-semibold">
                  {activeDrc.sameLayerCrossings.length +
                    activeDrc.foreignPadCollisions.length +
                    (isDoubleSided && !isSubboard ? doubleSidedDrc.crossings + doubleSidedDrc.violations.length : 0)}{' '}
                  erros
                </div>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400">Jumpers / Vias</div>
                <div className="text-slate-100 font-semibold">
                  {isDoubleSided
                    ? isSubboard
                      ? '0 fios / PTH'
                      : `0 fios / ${doubleSidedRouting.vias.length} vias`
                    : `${activeDrc.totalJumpers} fios / 0 vias`}
                </div>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400">Trilhas (Min–Máx)</div>
                <div className="text-slate-100 font-semibold">
                  {isSubboard ? '0.90 / 1.30 mm' : '0.75–1.30 mm'}
                </div>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400">
                  Dimensões ({isDoubleSided ? '2 Faces PTH' : '1 Face'})
                </div>
                <div className="text-slate-100 font-semibold">
                  {activeSpec.widthMm.toFixed(0)} × {activeSpec.heightMm.toFixed(0)} mm
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Engineering Specifications Tabs (Fábrica TEC-CI Gerber / Jumpers / BOM / Netlist / Toner Guide) */}
      <div className="border-t border-slate-800 bg-[#090C14]">
        <div className="px-5 border-b border-slate-800 flex flex-wrap items-center gap-6 text-xs">
          <button
            type="button"
            data-testid="tab-fab-gerber"
            onClick={() => setActiveSpecTab('FAB_GERBER')}
            className={`py-3 font-semibold border-b-2 transition-colors cursor-pointer ${
              activeSpecTab === 'FAB_GERBER'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Fábrica / TEC-CI (Gerber .ZIP · 1 &amp; 2 Faces)
          </button>
          <button
            type="button"
            onClick={() => setActiveSpecTab('JUMPERS')}
            className={`py-3 font-semibold border-b-2 transition-colors cursor-pointer ${
              activeSpecTab === 'JUMPERS'
                ? 'border-amber-400 text-slate-100'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {isDoubleSided
              ? `Rotas F.Cu (${doubleSidedRouting.topTraces.length} trilhas · 0 Jumpers)`
              : `Mapa dos ${mainJumpers.length} Jumpers (Placa Mãe · Botões: 0)`}
          </button>
          <button
            type="button"
            onClick={() => setActiveSpecTab('BOM')}
            className={`py-3 font-semibold border-b-2 transition-colors cursor-pointer ${
              activeSpecTab === 'BOM'
                ? 'border-amber-400 text-slate-100'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Lista de Materiais (BOM · {mainBom.length} itens)
          </button>
          <button
            type="button"
            onClick={() => setActiveSpecTab('NETLIST')}
            className={`py-3 font-semibold border-b-2 transition-colors cursor-pointer ${
              activeSpecTab === 'NETLIST'
                ? 'border-amber-400 text-slate-100'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Trilhas B.Cu — {isSubboard ? 'Placa Filha' : 'Placa Mãe'} ({filteredTracesForTable.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSpecTab('TONER_GUIDE')}
            className={`py-3 font-semibold border-b-2 transition-colors cursor-pointer ${
              activeSpecTab === 'TONER_GUIDE'
                ? 'border-amber-400 text-slate-100'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Guia Transferência Térmica &amp; Montagem Empilhada
          </button>
        </div>

        <div className="p-5 overflow-x-auto">
          {activeSpecTab === 'FAB_GERBER' && (
            <div className="space-y-5 text-xs" data-testid="panel-fab-gerber">
              {/* 4 One-Click Factory .ZIP Packages (1 Face & 2 Faces PTH for Mainboard & Daughterboard) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {(
                  [
                    {
                      board: 'MAIN' as PcbFabBoardTarget,
                      mode: 'SINGLE_SIDED' as PcbFabLayerMode,
                      title: `Placa Mãe · 1 Face Simples`,
                      subtitle: `${mainSpec.widthMm.toFixed(0)}×${mainSpec.heightMm.toFixed(0)} mm · B.Cu + Máscara + Legenda + ${mainJumpers.length} Jumpers`,
                      badge: '1 FACE',
                      accent: 'border-emerald-500/40 hover:border-emerald-400',
                      btnBg: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950',
                      testId: 'btn-dl-gerber-main-1f',
                    },
                    {
                      board: 'MAIN' as PcbFabBoardTarget,
                      mode: 'DOUBLE_SIDED_PTH' as PcbFabLayerMode,
                      title: `Placa Mãe · 2 Faces PTH`,
                      subtitle: `${mainSpec.widthMm.toFixed(0)}×${mainSpec.heightMm.toFixed(0)} mm · F.Cu + B.Cu · 0 Jumpers · ${doubleSidedRouting.vias.length} vias tentadas`,
                      badge: '2 FACES · 0 JMP',
                      accent: 'border-rose-500/40 hover:border-rose-400',
                      btnBg: 'bg-rose-400 hover:bg-rose-300 text-slate-950',
                      testId: 'btn-dl-gerber-main-2f',
                    },
                    {
                      board: 'BUTTON_SUB' as PcbFabBoardTarget,
                      mode: 'SINGLE_SIDED' as PcbFabLayerMode,
                      title: 'Placa Filha Botões · 1 Face',
                      subtitle: '76×38 mm · B.Cu + Máscara + Legenda · 0 Jumpers',
                      badge: '1 FACE',
                      accent: 'border-slate-700 hover:border-emerald-400/60',
                      btnBg: 'bg-slate-200 hover:bg-white text-slate-950',
                      testId: 'btn-dl-gerber-sub-1f',
                    },
                    {
                      board: 'BUTTON_SUB' as PcbFabBoardTarget,
                      mode: 'DOUBLE_SIDED_PTH' as PcbFabLayerMode,
                      title: 'Placa Filha Botões · 2 Faces PTH',
                      subtitle: '76×38 mm · F.Cu + B.Cu PTH (solda dupla) · 0 Jumpers',
                      badge: '2 FACES PTH',
                      accent: 'border-slate-700 hover:border-rose-400/60',
                      btnBg: 'bg-slate-200 hover:bg-white text-slate-950',
                      testId: 'btn-dl-gerber-sub-2f',
                    },
                  ] as const
                ).map((card) => (
                  <div
                    key={card.testId}
                    className={`p-3.5 rounded-lg bg-slate-900/70 border ${card.accent} flex flex-col justify-between gap-3 transition-colors`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100">{card.title}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                          {card.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{card.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      data-testid={card.testId}
                      onClick={() => handleExportGerberZip(card.board, card.mode)}
                      className={`w-full px-3 py-1.5 rounded-md font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${card.btnBg}`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      Baixar .ZIP (TEC-CI)
                    </button>
                  </div>
                ))}
              </div>

              {/* Two-column DFM Compliance & Active ZIP Manifest */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-300">
                      Conformidade DFM — TEC-CI (tec-ci.com.br) &amp; Padrão Industrial
                    </span>
                    <span className="font-mono text-[11px] text-emerald-400">RS-274X · MM 4.6</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                    <div className="p-2 rounded bg-slate-950/70 border border-slate-800">
                      <div className="text-slate-400">Trilha Mínima</div>
                      <div className="text-emerald-300 font-semibold">
                        {activeSpec.minTrackMm.toFixed(2)} mm (TEC-CI ≥ {TECCI_DFM_CAPABILITY.minTrackMm.toFixed(2)})
                      </div>
                    </div>
                    <div className="p-2 rounded bg-slate-950/70 border border-slate-800">
                      <div className="text-slate-400">Isolação Mínima</div>
                      <div className="text-emerald-300 font-semibold">
                        {activeSpec.minClearanceMm.toFixed(2)} mm (TEC-CI ≥ {TECCI_DFM_CAPABILITY.minClearanceMm.toFixed(2)})
                      </div>
                    </div>
                    <div className="p-2 rounded bg-slate-950/70 border border-slate-800">
                      <div className="text-slate-400">Brocas Excellon (passo 0,05)</div>
                      <div className="text-emerald-300 font-semibold">
                        ≥ {Math.min(...activeGerberPackage.drillSummary.map((d) => d.diameterMm)).toFixed(2)} mm (TEC-CI ≥ {TECCI_DFM_CAPABILITY.minDrillMm.toFixed(2)})
                      </div>
                    </div>
                    <div className="p-2 rounded bg-slate-950/70 border border-slate-800">
                      <div className="text-slate-400">Serigrafia (.GTO)</div>
                      <div className="text-emerald-300 font-semibold">
                        {SILKSCREEN_STROKE_MM.toFixed(2)} mm (TEC-CI 0,25–0,40)
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <span className="text-amber-300 font-semibold">Acabamento Logo KOSKY (Relevo Sutil):</span>{' '}
                    gravado na camada de cobre ({isDoubleSided ? '.GTL + .GBL' : '.GBL'}) <strong className="text-slate-100">sem abertura na máscara anti-solda</strong>{' '}
                    e sem tinta branca por cima, criando relevo metálico sutil sob o verniz ({fabMaskColorName}). A instrução de não abrir janela sobre o logo vai explícita no{' '}
                    <code className="font-mono text-emerald-300">LEIA-ME.txt</code>.
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">
                      Conteúdo do .ZIP Ativo ({activeGerberPackage.boardLabelPt})
                    </span>
                    <span className="font-mono text-[11px] text-amber-300">
                      {activeGerberPackage.files.length} arquivos · {isDoubleSided ? '2 Faces PTH' : '1 Face'}
                    </span>
                  </div>
                  <div className="space-y-1 font-mono text-[11px]">
                    {activeGerberPackage.files.map((f) => (
                      <div
                        key={f.filename}
                        className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/70 last:border-b-0"
                      >
                        <span className="text-sky-300 truncate">{f.filename}</span>
                        <span className="text-slate-400 text-right shrink-0">{f.layerCode}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSpecTab === 'JUMPERS' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Jumper</th>
                  <th className="py-2 pr-3 font-medium">Sinal (Net)</th>
                  <th className="py-2 pr-3 font-medium">Comprimento</th>
                  <th className="py-2 pr-3 font-medium">Furos (X1,Y1 → X2,Y2)</th>
                  <th className="py-2 font-medium">O que ele pula na face B.Cu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {mainJumpers.map((jmp) => (
                  <tr
                    key={jmp.id}
                    onClick={() => {
                      if (isSubboard) setActiveBoard('MAIN');
                      setSelectedJumperId(jmp.id);
                      setSelectedTraceId(null);
                      if (viewMode === 'TONER_PHOTOLITH') setViewMode('REALISTIC_TOP');
                    }}
                    className={`cursor-pointer hover:bg-slate-900/60 ${
                      selectedJumperId === jmp.id ? 'bg-slate-800/80' : ''
                    }`}
                  >
                    <td className="py-2 pr-3 font-mono font-semibold text-orange-300">{jmp.id}</td>
                    <td className="py-2 pr-3 font-mono text-slate-100">{jmp.netId}</td>
                    <td className="py-2 pr-3 font-mono text-amber-300 tabular-nums">{jmp.lengthMm.toFixed(2)} mm</td>
                    <td className="py-2 pr-3 font-mono text-slate-400 tabular-nums">
                      ({jmp.x1Mm}, {jmp.y1Mm}) → ({jmp.x2Mm}, {jmp.y2Mm})
                    </td>
                    <td className="py-2 text-slate-300">{jmp.crossesNotePt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeSpecTab === 'BOM' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">Referência</th>
                  <th className="py-2 pr-3 font-medium">Qtd</th>
                  <th className="py-2 pr-3 font-medium">Componente / Valor</th>
                  <th className="py-2 pr-3 font-medium">Encapsulamento</th>
                  <th className="py-2 font-medium">Função no Conjunto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {mainBom.map((row) => (
                  <tr key={row.item} className="hover:bg-slate-900/50">
                    <td className="py-2 pr-3 font-mono text-slate-500 tabular-nums">{row.item}</td>
                    <td className="py-2 pr-3 font-mono font-semibold text-amber-300">{row.refDes}</td>
                    <td className="py-2 pr-3 font-mono text-slate-200 tabular-nums">{row.qty}×</td>
                    <td className="py-2 pr-3 text-slate-100 font-medium">{row.value}</td>
                    <td className="py-2 pr-3 font-mono text-slate-400">{row.footprint}</td>
                    <td className="py-2 text-slate-300">{row.purposePt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeSpecTab === 'NETLIST' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Face</th>
                  <th className="py-2 pr-3 font-medium">Net</th>
                  <th className="py-2 pr-3 font-medium">Largura</th>
                  <th className="py-2 pr-3 font-medium">Ligação</th>
                  <th className="py-2 font-medium">Função</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredTracesForTable.map((tr) => (
                  <tr
                    key={tr.id}
                    onClick={() => {
                      setSelectedTraceId(tr.id);
                      setSelectedJumperId(null);
                    }}
                    className={`cursor-pointer hover:bg-slate-900/60 ${
                      selectedTraceId === tr.id ? 'bg-slate-800/80' : ''
                    }`}
                  >
                    <td className="py-2 pr-3 font-mono text-sky-400">B.Cu</td>
                    <td className="py-2 pr-3 font-mono text-slate-100">{tr.netId}</td>
                    <td className="py-2 pr-3 font-mono text-slate-400 tabular-nums">
                      {tr.widthMm.toFixed(2)} mm
                    </td>
                    <td className="py-2 pr-3 text-slate-200 font-medium">{tr.labelPt}</td>
                    <td className="py-2 text-slate-400">{tr.descriptionPt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeSpecTab === 'TONER_GUIDE' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
                <div className="font-semibold text-amber-300">1. PDF A4 1:1 Pronto para Imprimir (ou SVG)</div>
                <p className="text-slate-300 leading-relaxed">
                  Clique em <span className="text-slate-100 font-medium">PDF A4 1:1 (8.4)</span> para baixar o pacote
                  vetorial de 2 páginas em escala exata (<code className="font-mono text-amber-300">Pág. 1</code>: Fotolito B&amp;W{' '}
                  <code className="font-mono text-amber-300">{mainSpec.widthMm.toFixed(0)}×{mainSpec.heightMm.toFixed(0)} mm</code> +{' '}
                  <code className="font-mono text-emerald-300">76×38 mm</code> + réguas X/Y;{' '}
                  <code className="font-mono text-sky-300">Pág. 2</code>: Guia 1:1 de montagem, pinagem e {mainJumpers.length} jumpers). Imprima a
                  laser em papel couchê 120g em <code className="font-mono text-amber-300">100% / Tamanho Real</code> e confira a
                  régua de <code className="font-mono text-slate-100">100.0 mm</code> antes de transferir no cobre!
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
                <div className="font-semibold text-emerald-300">
                  2. Encoders EC11 + USB-C 6P BOB-15100 (Alinhada com P2)
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Os <span className="text-teal-200 font-medium">8 encoders EC11</span> têm rotação (A/B) direto na Teensy e os 8 push-buttons nos pinos livres{' '}
                  <code className="font-mono text-amber-300">GPA0..GPA7</code> da MCP23017. A porta traseira{' '}
                  <code className="font-mono text-orange-300">J_USBC</code> usa a plaquinha vermelha 6 pinos padrão{' '}
                  <code className="font-mono text-orange-300">SparkFun BOB-15100</code> (com resistores <code className="font-mono text-slate-100">512</code> de 5,1 kΩ em CC1/CC2), rente ao P2 do DAC. Solde apenas 2 fios curtos de{' '}
                  <code className="font-mono text-orange-300">P_USB_DP / P_USB_DM</code> nos test-pads D+ e D- embaixo da Teensy 4.1 (VBUS +5V e GND já vêm pela placa!).
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
                <div className="font-semibold text-sky-300">3. Furação &amp; Ordem de Montagem</div>
                <p className="text-slate-300 leading-relaxed">
                  Fure com broca <code className="font-mono text-sky-300">0.9 mm</code> (CI, resistores, barras fêmea/macho),{' '}
                  <code className="font-mono text-sky-300">1.1 mm</code> (chaves, encoders EC11 e P2 traseiros),{' '}
                  <code className="font-mono text-teal-300">1.9 mm</code> (abas laterais dos EC11) e{' '}
                  <code className="font-mono text-sky-300">3.2 mm</code> (cantos M3). Na Placa Mãe solde os{' '}
                  <code className="font-mono text-orange-300">{mainJumpers.length} jumpers retos</code> primeiro, depois passivos, soquetes DIP e
                  barras fêmea (<code className="font-mono text-slate-100">+8.5 mm</code>). Encaixe TFT, Teensy, DAC e a Placa Filha dos Botões!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
