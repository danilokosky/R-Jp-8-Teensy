import fs from 'node:fs';
import path from 'node:path';
import {
  JP8_PCB_SPEC,
  PCB_COMPONENTS,
  PCB_TRACES,
  PERFBOARD_SOLDER_BRIDGES,
  TFT_EDGE_DOCK_CABLE_MAP,
  buildPcbPads,
  gridToMm,
  formatGridCoord,
  rowToPerfboardLetter,
  generateTonerTransferSvg1to1,
  generateTopSilkscreenSvg1to1,
  validatePcbDrc,
} from '../src/utils/jp8PcbLayoutEngine';

async function main() {
  const drc = validatePcbDrc();
  if (!drc.passed) {
    throw new Error(
      `DRC FAILED! Intersections: ${drc.traceIntersections.join('; ')} | Pads: ${drc.padCollisions.join('; ')} | Cartouche: ${drc.cartoucheCollisions.join('; ')}`
    );
  }

  const pads = buildPcbPads();
  const cartouche = JP8_PCB_SPEC.authorCartouche;
  const dacTopLeft = gridToMm(3.5, 1.5);
  const dacBotRight = gridToMm(16.1, 8.2);
  const dacNozzlePos = gridToMm(5.5, 1.5);
  const midiNozzlePos = gridToMm(32.0, 1.5);

  const copperMirroredSvg = generateTonerTransferSvg1to1(true);
  const copperNormalSvg = generateTonerTransferSvg1to1(false);
  const silkMirroredSvg = generateTopSilkscreenSvg1to1(true);
  const silkNormalSvg = generateTopSilkscreenSvg1to1(false);

  const domainColors: Record<string, string> = {
    GND_AUDIO: '#0891b2',
    GND_TFT: '#059669',
    GND_DIG: '#475569',
    VCC_AUDIO_3V3: '#e11d48',
    VCC_TFT_3V3: '#db2777',
    I2S_AUDIO: '#7c3aed',
    SPI_TFT: '#d97706',
    MIDI_OPT: '#ca8a04',
    STAGE2_CTRL: '#0284c7',
  };

  // Build Universal Perfboard SVG
  const perfboardSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 110 85" width="175mm" height="135mm">
      <rect x="0" y="0" width="100" height="75" rx="1.5" fill="#fdf6e3" stroke="#b45309" stroke-width="0.5" />
      ${Array.from({ length: JP8_PCB_SPEC.cols }, (_, idx) => {
        const col = idx + 1;
        const { xMm } = gridToMm(col, 1);
        return `
          <text x="${xMm}" y="1.7" fill="${col % 5 === 0 || col === 16 ? '#b45309' : '#64748b'}" font-family="monospace" font-size="1.15" font-weight="bold" text-anchor="middle">${col < 10 ? `0${col}` : col}</text>
          <text x="${xMm}" y="74.3" fill="${col % 5 === 0 || col === 16 ? '#b45309' : '#64748b'}" font-family="monospace" font-size="1.15" font-weight="bold" text-anchor="middle">${col < 10 ? `0${col}` : col}</text>
        `;
      }).join('')}
      ${Array.from({ length: JP8_PCB_SPEC.rows }, (_, idx) => {
        const row = idx + 1;
        const { yMm } = gridToMm(1, row);
        const letter = rowToPerfboardLetter(row);
        return `
          <text x="1.2" y="${yMm + 0.4}" fill="${row === 2 || row === 11 || row === 17 || row === 26 ? '#b45309' : '#64748b'}" font-family="monospace" font-size="1.15" font-weight="bold" text-anchor="middle">${letter}</text>
          <text x="98.8" y="${yMm + 0.4}" fill="${row === 2 || row === 11 || row === 17 || row === 26 ? '#b45309' : '#64748b'}" font-family="monospace" font-size="1.15" font-weight="bold" text-anchor="middle">${letter}</text>
        `;
      }).join('')}
      ${Array.from({ length: JP8_PCB_SPEC.rows }, (_, rIdx) =>
        Array.from({ length: JP8_PCB_SPEC.cols }, (__, cIdx) => {
          const { xMm, yMm } = gridToMm(cIdx + 1, rIdx + 1);
          return `<circle cx="${xMm}" cy="${yMm}" r="0.62" fill="none" stroke="#d97706" stroke-width="0.18" opacity="0.55" />`;
        }).join('')
      ).join('')}
      <!-- DAC 32x17mm Real Footprint -->
      <rect x="${dacTopLeft.xMm}" y="${dacTopLeft.yMm}" width="${(dacBotRight.xMm - dacTopLeft.xMm).toFixed(2)}" height="${(dacBotRight.yMm - dacTopLeft.yMm).toFixed(2)}" rx="0.8" fill="#f3e8ff" fill-opacity="0.45" stroke="#7c3aed" stroke-width="0.4" stroke-dasharray="1.2,0.6" />
      <rect x="${dacNozzlePos.xMm - 2.8}" y="${dacTopLeft.yMm - 2.0}" width="5.6" height="5.5" rx="0.4" fill="#1e293b" stroke="#7c3aed" stroke-width="0.35" />
      <text x="${(dacTopLeft.xMm + dacBotRight.xMm) / 2 - 1.2}" y="${dacTopLeft.yMm + 7.5}" fill="#5b21b6" font-family="monospace" font-size="1.65" font-weight="bold" text-anchor="middle">GY-PCM5102A REAL (32×17mm)</text>
      <text x="${(dacTopLeft.xMm + dacBotRight.xMm) / 2 - 1.2}" y="${dacTopLeft.yMm + 9.6}" fill="#6d28d9" font-family="monospace" font-size="1.3" text-anchor="middle">Dock Vertical B16..G16 · P2 Norte</text>
      <!-- MIDI North P2 Jack -->
      <rect x="${midiNozzlePos.xMm - 4.0}" y="${dacTopLeft.yMm}" width="8.0" height="8.5" rx="0.6" fill="#fef9c3" fill-opacity="0.55" stroke="#ca8a04" stroke-width="0.4" stroke-dasharray="1.1,0.6" />
      <rect x="${midiNozzlePos.xMm - 2.6}" y="${dacTopLeft.yMm - 2.0}" width="5.2" height="2.8" rx="0.4" fill="#1e293b" stroke="#ca8a04" stroke-width="0.35" />
      <!-- Cartouche Danilo Kosky -->
      <rect x="${cartouche.xMm}" y="${cartouche.yMm}" width="${cartouche.widthMm}" height="${cartouche.heightMm}" rx="0.7" fill="#fffbeb" stroke="#b45309" stroke-width="0.45" />
      <text x="${cartouche.xMm + cartouche.widthMm / 2}" y="${cartouche.yMm + 3.2}" fill="#92400e" font-family="monospace" font-size="1.25" font-weight="bold" text-anchor="middle">${cartouche.projectTitle}</text>
      <text x="${cartouche.xMm + cartouche.widthMm / 2}" y="${cartouche.yMm + 7.2}" fill="#0f172a" font-family="monospace" font-size="2.6" font-weight="bold" text-anchor="middle">${cartouche.authorName}</text>
      <text x="${cartouche.xMm + cartouche.widthMm / 2}" y="${cartouche.yMm + 9.8}" fill="#b45309" font-family="monospace" font-size="1.15" font-weight="bold" text-anchor="middle">${cartouche.revision}</text>
      <!-- Traces -->
      ${PCB_TRACES.map((tr) => {
        const pts = tr.pointsGrid
          .map((pt) => {
            const { xMm, yMm } = gridToMm(pt.col, pt.row);
            return `${xMm},${yMm}`;
          })
          .join(' ');
        return `<polyline points="${pts}" fill="none" stroke="${domainColors[tr.domain] || '#0f172a'}" stroke-width="${tr.widthMm}" stroke-linecap="round" stroke-linejoin="round" />`;
      }).join('')}
      <!-- Pads -->
      ${pads
        .map(
          (p) => `
        <circle cx="${p.xMm}" cy="${p.yMm}" r="0.92" fill="${domainColors[p.domain] || '#0f172a'}" stroke="#ffffff" stroke-width="0.15" />
        <circle cx="${p.xMm}" cy="${p.yMm}" r="0.35" fill="#ffffff" />
      `
        )
        .join('')}
    </svg>
  `;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Projeto PCI Fenolite 2 Faces 1:1 & Placa Universal — Roland Jupiter-8 Teensy 4.1 — Danilo Kosky</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 10pt;
    }
    .page {
      width: 190mm;
      min-height: 276mm;
      page-break-after: always;
      position: relative;
      padding: 2mm 0;
    }
    .page:last-child {
      page-break-after: auto;
    }
    .header-bar {
      border-bottom: 2.5px solid #059669;
      padding-bottom: 2.5mm;
      margin-bottom: 3.5mm;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .header-bar h1 {
      margin: 0;
      font-size: 12.5pt;
      color: #064e3b;
      letter-spacing: -0.2px;
    }
    .header-bar .badge {
      font-family: monospace;
      font-size: 8.5pt;
      font-weight: bold;
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #f59e0b;
      padding: 1mm 2.5mm;
      border-radius: 1.5mm;
    }
    .artwork-box {
      border: 1.5px dashed #64748b;
      border-radius: 2mm;
      padding: 4mm;
      margin-bottom: 5mm;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .artwork-title {
      width: 100%;
      font-family: monospace;
      font-size: 8.8pt;
      font-weight: bold;
      color: #0f172a;
      margin-bottom: 3mm;
      text-align: left;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.3pt;
      margin-top: 2mm;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 1.4mm 2mm;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      font-family: monospace;
      font-weight: bold;
      color: #1e293b;
    }
    .callout {
      background: #f8fafc;
      border-left: 3.5px solid #7c3aed;
      padding: 2.5mm 3.5mm;
      margin-bottom: 3.5mm;
      font-size: 8.8pt;
      line-height: 1.38;
    }
  </style>
</head>
<body>

  <!-- ======================================================================= -->
  <!-- PÁGINA 1: FACE 1 (COBRE INFERIOR 1:1 — ESPELHADA P/ FERRO + VISTA NORMAL)-->
  <!-- ======================================================================= -->
  <div class="page">
    <div class="header-bar">
      <h1>FACE 1 (LADO DO COBRE) — ESCALA REAL 1:1 (100.0 mm × 75.0 mm)</h1>
      <span class="badge">CARTUCHO: DANILO KOSKY · DRC: 0 CRUZAMENTOS</span>
    </div>
    <p style="font-size: 8.6pt; margin: 0 0 3.5mm 0; line-height: 1.35;">
      <strong>IMPORTANTE:</strong> Ao imprimir esta página, selecione <strong>Escala: 100% (Tamanho Real / Actual Size)</strong>. Meça com uma régua a barra de calibração de <code>10.0 mm</code> no canto superior direito antes de transferir com o ferro quente sobre o cobre. O cartucho <strong>Danilo Kosky</strong> está espelhado na máscara superior para sair com leitura correta no cobre corroído!
    </p>

    <div class="artwork-box">
      <div class="artwork-title">
        1A. FACE 1 — MÁSCARA DE COBRE ESPELHADA (MIRRORED) 1:1 — PRONTA PARA IMPRESSÃO A LASER E FERRO QUENTE NO COBRE
      </div>
      ${copperMirroredSvg}
    </div>

    <div class="artwork-box" style="margin-bottom: 0;">
      <div class="artwork-title">
        1B. FACE 1 — VISTA NORMAL DO COBRE 1:1 (LEITURA DIRETA / CONFERÊNCIA DE TRILHAS E FURAÇÃO 0.85mm)
      </div>
      ${copperNormalSvg}
    </div>
  </div>

  <!-- ======================================================================= -->
  <!-- PÁGINA 2: FACE 2 (SERIGRAFIA DOS COMPONENTES 1:1 — ESPELHADA + NORMAL)  -->
  <!-- ======================================================================= -->
  <div class="page">
    <div class="header-bar" style="border-bottom-color: #7c3aed;">
      <h1 style="color: #4c1d95;">FACE 2 (LADO DOS COMPONENTES / SERIGRAFIA) — ESCALA REAL 1:1</h1>
      <span class="badge">DAC 32×17mm + P2 NORTE + CARTUCHO DANILO KOSKY</span>
    </div>
    <p style="font-size: 8.6pt; margin: 0 0 3.5mm 0; line-height: 1.35;">
      <strong>COMO TRANSFERIR A FACE 2 PARA O OUTRO LADO DA PLACA:</strong> Após corroer o cobre da Face 1 e furar os 4 cantos M3, alinhe a máscara <strong>2A (Espelhada)</strong> abaixo no lado liso superior da placa usando os 4 furos contra a luz e aplique o ferro quente por 2 minutos. Todos os desenhos dos componentes, os dois jacks P2 na Face Norte e o cartucho <strong>Danilo Kosky</strong> ficarão gravados no topo da placa!
    </p>

    <div class="artwork-box">
      <div class="artwork-title">
        2A. FACE 2 — SERIGRAFIA ESPELHADA (MIRRORED) 1:1 — PRONTA PARA TRANSFERIR COM FERRO QUENTE NO LADO DOS COMPONENTES
      </div>
      ${silkMirroredSvg}
    </div>

    <div class="artwork-box" style="margin-bottom: 0;">
      <div class="artwork-title">
        2B. FACE 2 — MAPA NORMAL DE MONTAGEM DOS COMPONENTES 1:1 (VISTA SUPERIOR DE BANCADA)
      </div>
      ${silkNormalSvg}
    </div>
  </div>

  <!-- ======================================================================= -->
  <!-- PÁGINA 3: MAPA COLORIDO DA PLACA UNIVERSAL ILHADA (A..AB x 01..38)      -->
  <!-- ======================================================================= -->
  <div class="page">
    <div class="header-bar" style="border-bottom-color: #d97706;">
      <h1 style="color: #78350f;">PROJETO 02: PLACA DE CIRCUITO UNIVERSAL ILHADA 2.54 mm (38 × 28 FUROS)</h1>
      <span class="badge">DAC REAL 32×17mm + 2× P2 ALINHADOS NA FACE NORTE</span>
    </div>

    <div class="callout">
      <strong>Revisão v3.0 — Proporção Real 1:1 do GY-PCM5102A (32.0 mm × 17.0 mm) e Alinhamento dos Conectores P2 na Face Norte:</strong><br/>
      • <strong>Dock Fêmea Vertical do DAC (J_DAC em B16..G16):</strong> Com o jack P2 preto (<code>LINE OUT</code>) apontado para a Face Norte (Coluna 5.5), os 6 pinos do módulo roxo ficam alinhados verticalmente na Coluna 16: <code>B16=VIN (+3.3V)</code>, <code>C16=GND</code>, <code>D16=LCK (47Ω)</code>, <code>E16=DIN (33Ω)</code>, <code>F16=BCK (47Ω)</code> e <code>G16=SCK (GND)</code>.<br/>
      • <strong>Dock P2 TRS MIDI IN na Mesma Face Norte (J_MIDI_EDGE em B31..B33):</strong> O conector P2 TRS MIDI fica alinhado na mesma borda superior traseira (Face Norte, Coluna 32.0) que o P2 do DAC, alimentando o optoacoplador <code>6N138 (J32..M35)</code> logo abaixo.
    </div>

    <div style="display: flex; justify-content: center; margin: 2mm 0 4mm 0;">
      ${perfboardSvg}
    </div>

    <table>
      <thead>
        <tr>
          <th>Componente / Dock</th>
          <th>Coordenadas na Placa (Linha × Coluna)</th>
          <th>Dimensão / Encapsulamento Real</th>
          <th>Notas de Montagem &amp; Orientação</th>
        </tr>
      </thead>
      <tbody>
        ${PCB_COMPONENTS.map(
          (c) => `
          <tr>
            <td><strong>${c.title}</strong></td>
            <td style="font-family: monospace; font-weight: bold; color: #b45309;">${formatGridCoord(c.colStart, c.rowStart)} .. ${formatGridCoord(c.colEnd, c.rowEnd)}</td>
            <td style="font-family: monospace;">${c.packageType}</td>
            <td>${c.assemblyNotes}</td>
          </tr>
        `
        ).join('')}
      </tbody>
    </table>
  </div>

  <!-- ======================================================================= -->
  <!-- PÁGINA 4: ROTEIRO DE SOLDAGEM (PLACA UNIVERSAL) & CABO BLINDADO TFT     -->
  <!-- ======================================================================= -->
  <div class="page">
    <div class="header-bar">
      <h1>ROTEIRO DE LIGAÇÕES NA PLACA UNIVERSAL &amp; BLINDAGEM DO CABO DA TELA TFT</h1>
      <span class="badge">AUTORIA: DANILO KOSKY · REV 3.0</span>
    </div>

    <h3 style="font-size: 9.8pt; margin: 1mm 0 1.5mm 0; color: #064e3b;">
      1. AS 10 LIGAÇÕES PLANARES NA PLACA DE CIRCUITO UNIVERSAL (ZERO CRUZAMENTOS)
    </h3>
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Rede / Sinal</th>
          <th>Origem → Destino</th>
          <th>Caminho Exato nos Furos</th>
          <th>Instrução Passo a Passo</th>
        </tr>
      </thead>
      <tbody>
        ${PERFBOARD_SOLDER_BRIDGES.map(
          (b) => `
          <tr>
            <td style="font-family: monospace; font-weight: bold;">${b.id}</td>
            <td><strong>${b.netName}</strong></td>
            <td style="font-family: monospace;">${b.fromCoord} → ${b.toCoord}</td>
            <td style="font-family: monospace; font-size: 7.7pt;">${b.pathCoords.join(' → ')}</td>
            <td>${b.instructions}</td>
          </tr>
        `
        ).join('')}
      </tbody>
    </table>

    <h3 style="font-size: 9.8pt; margin: 4mm 0 1.5mm 0; color: #78350f;">
      2. PINAGEM DO DOCK DE BORDA DA TELA TFT (J_TFT_EDGE · Z12..Z21) COM PARES TRANÇADOS GND_TFT
    </h3>
    <table>
      <thead>
        <tr>
          <th>Pino Dock</th>
          <th>Furo</th>
          <th>Sinal na Placa</th>
          <th>Pino Tela TFT 2.8"</th>
          <th>Amortecimento / Filtro</th>
          <th>Regra Anti-Interferência no Cabo</th>
        </tr>
      </thead>
      <tbody>
        ${TFT_EDGE_DOCK_CABLE_MAP.map(
          (r) => `
          <tr>
            <td style="font-family: monospace; font-weight: bold;">Pino ${r.dockPinNumber}</td>
            <td style="font-family: monospace; font-weight: bold; color: #0891b2;">${r.dockCoord}</td>
            <td><strong>${r.signalName}</strong></td>
            <td style="font-family: monospace;">${r.tftPinName}</td>
            <td>${r.cableGrouping}</td>
            <td>${r.antiInterferenceRole}</td>
          </tr>
        `
        ).join('')}
      </tbody>
    </table>
  </div>

</body>
</html>`;

  const tmpHtmlPath = path.resolve('/tmp/jp8_pcb_v3_print.html');
  fs.writeFileSync(tmpHtmlPath, html, 'utf8');
  console.log(`Wrote HTML to: ${tmpHtmlPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
