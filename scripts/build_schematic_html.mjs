import fs from 'node:fs';

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Versão Desktop Completa)</title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #1e293b;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 9.5pt;
    line-height: 1.42;
  }
  .page {
    width: 210mm;
    height: 297mm;
    padding: 15mm 15mm 14mm 15mm;
    position: relative;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
    background: #ffffff;
  }
  .page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .kicker {
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #475569;
    text-transform: uppercase;
    margin-bottom: 2px;
  }
  h1 {
    font-size: 20pt;
    font-weight: 800;
    color: #0f294a;
    margin: 0 0 6px 0;
    line-height: 1.15;
  }
  .subtitle {
    font-size: 9.2pt;
    color: #334155;
    margin: 0 0 10px 0;
  }
  .header-rule {
    height: 2px;
    background: #16325b;
    margin: 0 0 14px 0;
  }
  h2 {
    font-size: 12.5pt;
    font-weight: 800;
    color: #0f294a;
    margin: 10px 0 6px 0;
  }
  h3 {
    font-size: 10pt;
    font-weight: 700;
    color: #16325b;
    margin: 10px 0 5px 0;
  }
  p {
    margin: 0 0 7px 0;
  }
  code {
    font-family: "JetBrains Mono", "Fira Code", Consolas, monospace;
    font-size: 8.2pt;
    background: #f1f5f9;
    padding: 0.5px 3.5px;
    border-radius: 3px;
    color: #0f172a;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 5px 0 10px 0;
    font-size: 8.3pt;
  }
  th {
    background: #16325b;
    color: #ffffff;
    font-weight: 700;
    text-align: left;
    padding: 4.5px 6.5px;
    border: 1px solid #16325b;
  }
  td {
    padding: 3.8px 6.5px;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }
  tbody tr:nth-child(even) {
    background: #f8fafc;
  }
  .chk {
    text-align: center;
    width: 34px;
  }
  td.chk {
    font-size: 10.5pt;
    color: #334155;
  }
  .col-ref {
    width: 52px;
    font-weight: 700;
  }
  td.col-ref {
    color: #0f294a;
  }
  .col-qty {
    width: 38px;
    text-align: center;
    font-weight: 600;
  }
  .legend-box {
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    overflow: hidden;
    margin: 6px 0 12px 0;
  }
  .legend-head {
    background: #16325b;
    color: #ffffff;
    font-size: 8.2pt;
    font-weight: 700;
    padding: 4px 8px;
  }
  .legend-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    background: #f8fafc;
  }
  .legend-item {
    padding: 5px 6px;
    border-right: 1px solid #e2e8f0;
    font-size: 7.5pt;
    line-height: 1.25;
  }
  .legend-item:last-child {
    border-right: none;
  }
  .swatch {
    display: inline-block;
    width: 14px;
    height: 3.5px;
    vertical-align: middle;
    margin-right: 3px;
    border-radius: 1px;
  }
  .diagram-card {
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    background: #ffffff;
    padding: 8px 10px 7px 10px;
    margin: 6px 0 11px 0;
  }
  .diagram-card svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .caption {
    font-size: 8pt;
    color: #334155;
    margin-top: 6px;
    line-height: 1.35;
  }
  .alert-box {
    border: 1.5px solid #dc2626;
    border-left: 5px solid #dc2626;
    background: #fef2f2;
    border-radius: 4px;
    padding: 9px 12px;
    margin: 10px 0;
  }
  .alert-title {
    color: #991b1b;
    font-weight: 800;
    font-size: 9.2pt;
    margin-bottom: 5px;
  }
  .alert-box ul {
    margin: 0;
    padding-left: 16px;
    font-size: 8.3pt;
    color: #1e293b;
  }
  .alert-box li {
    margin-bottom: 4px;
  }
  .info-box {
    border: 1px solid #0d9488;
    border-left: 4px solid #0d9488;
    background: #f0fdfa;
    border-radius: 4px;
    padding: 7px 10px;
    margin: 8px 0;
    font-size: 8.2pt;
  }
  .checklist {
    margin: 5px 0 0 0;
    padding-left: 18px;
    font-size: 8.4pt;
  }
  .checklist li {
    margin-bottom: 5.5px;
  }
  .footer {
    position: absolute;
    left: 15mm;
    right: 15mm;
    bottom: 8mm;
    border-top: 1px solid #cbd5e1;
    padding-top: 4px;
    display: flex;
    justify-content: space-between;
    font-size: 7.6pt;
    color: #64748b;
  }
</style>
</head>
<body>

<!-- ======================================================================= -->
<!-- PÁGINA 1: CAPA TÉCNICA + BOM (MÓDULOS PRINCIPAIS + MIDI TRS)            -->
<!-- ======================================================================= -->
<div class="page">
  <div class="kicker">ESQUEMA ELÉTRICO &amp; GUIA DE MONTAGEM EM BANCADA · REV 3.1 (MB-102 VALIDADA · DESKTOP COMPLETO)</div>
  <h1>Roland Jupiter-8 no Teensy 4.1</h1>
  <p class="subtitle">
    Representação esquemática gráfica completa, lista de materiais (BOM), balanço de corrente +3.3V, tabela ponto-a-ponto (Netlist) e layout físico em 2 protoboards de 830 pontos — projetado para prototipagem modular hoje e transferência limpa para caixa impressa em 3D.
  </p>
  <div class="header-rule"></div>

  <h2>1. Lista de Materiais Completa (Bill of Materials)</h2>
  <p>
    Utilize as tabelas abaixo como lista de compras e conferência na bancada. Todos os 12 pinos já validados anteriormente (MIDI TRS, DAC PCM5102A e Display ILI9341) foram mantidos intactos, adicionando o <strong>Painel Modular I2C (MCP23017)</strong> e o <strong>Banco de 8 Slide Faders (CD74HC4067)</strong>.
  </p>

  <h3>1.1 Módulos Principais (Placa-Mãe &amp; Armazenamento)</h3>
  <table>
    <thead>
      <tr>
        <th class="col-ref">Item</th>
        <th style="width: 115px;">Categoria</th>
        <th>Especificação do Módulo</th>
        <th class="col-qty">Qtd.</th>
        <th class="chk">Check</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-ref">M1</td>
        <td><strong>Microcontrolador</strong></td>
        <td><code>PJRC Teensy 4.1</code> (ARM Cortex-M7 @ 600 MHz, FPU 64-bit) + Barras de pinos 2.54mm.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">M2</td>
        <td><strong>DAC Estéreo I2S</strong></td>
        <td>Módulo <code>GY-PCM5102A</code> 32-bit / 112 dB SNR (Placa Roxa com saída P2 estéreo integrada).</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">M3</td>
        <td><strong>Display Colorido</strong></td>
        <td>Display LCD TFT 2.8&quot; <code>ILI9341</code> 240×320 SPI (Placa Vermelha de 14 pinos).</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">M4</td>
        <td><strong>Cabo MIDI TRS</strong></td>
        <td>Cabo MIDI P2 TRS (3.5mm) para DIN-5 Tipo A (TMA) <code>Rockboard 60cm</code>.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">M5</td>
        <td><strong>Banco 64 Patches</strong></td>
        <td>Cartão <code>MicroSD</code> (2GB a 32GB, formatado em FAT32) para o slot SDIO nativo da Teensy 4.1.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
    </tbody>
  </table>

  <h3>1.2 Componentes Passivos — Entrada MIDI TRS 3.5mm (Isolamento Óptico)</h3>
  <table>
    <thead>
      <tr>
        <th class="col-ref">Ref.</th>
        <th style="width: 145px;">Componente / Valor</th>
        <th>Função no Circuito</th>
        <th class="col-qty">Qtd.</th>
        <th class="chk">Check</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-ref">J1</td>
        <td><strong>Jack P2 Fêmea 3.5mm</strong></td>
        <td>Estéreo TRS para placa/painel (ex: <code>PJ-307</code> ou <code>PJ-320A</code>); recebe o cabo Rockboard Tipo A.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">IC1</td>
        <td><strong>Optoacoplador 6N138</strong></td>
        <td>Encapsulamento DIP-8 + soquete 8 pinos; provê isolamento galvânico óptico da entrada MIDI.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">D1</td>
        <td><strong>Diodo de sinal 1N4148</strong></td>
        <td>Proteção contra inversão de polaridade em antiparalelo com o LED interno do <code>6N138</code>.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">R1</td>
        <td><strong>Resistor 220 Ω (1/4W)</strong></td>
        <td>Limita a corrente do loop MIDI entre o terminal <code>RING</code> (Pino 4 DIN) e o Pino 2 do <code>6N138</code>.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">R2</td>
        <td><strong>Resistor 470 Ω (1/4W)</strong></td>
        <td>Pull-up da saída Pino 6 (<code>Vo</code>) do <code>6N138</code> para o barramento <code>+3.3V</code> da Teensy 4.1.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">R3</td>
        <td><strong>Resistor 4.7 kΩ (1/4W)</strong></td>
        <td>Polarização de base do fotodarlington (Pino 7 do <code>6N138</code> para o <code>GND</code>) p/ bordas rápidas.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">C1</td>
        <td><strong>Capacitor Cerâmico 100 nF</strong></td>
        <td>Desacoplamento de alimentação entre Pino 8 (<code>+3.3V</code>) e Pino 5 (<code>GND</code>) do <code>6N138</code>.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
    </tbody>
  </table>

  <div class="info-box">
    <strong>Montagem em 2 Etapas (Auto-Detecção Completa):</strong> O firmware detecta automaticamente na inicialização se o expansor <code>MCP23017</code> (I2C <code>0x20</code>) e o multiplexador <code>CD74HC4067</code> (impedância no <code>Pino 14 / A0</code>) estão conectados. Você pode montar e testar primeiro a <strong>Etapa 1</strong> (Passos 01–17: MIDI P2 + USB + DAC + Tela) com zero ruído de pino flutuante, e depois plugar a <strong>Etapa 2</strong> (Protoboard 2 com Encoders, Botões e 8 Faders) sem alterar uma única linha de código.
  </div>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo)</span>
    <span>Página 1 de 8</span>
  </div>
</div>

<!-- ======================================================================= -->
<!-- PÁGINA 2: BOM (PAINEL MODULAR I2C + 8 FADERS) + ORÇAMENTO DE ENERGIA    -->
<!-- ======================================================================= -->
<div class="page">
  <h3>1.3 Painel Modular I2C — MCP23017 (2 Encoders EC11 + 8 Botões + 2 LEDs)</h3>
  <table>
    <thead>
      <tr>
        <th class="col-ref">Ref.</th>
        <th style="width: 155px;">Componente / Valor</th>
        <th>Função no Circuito</th>
        <th class="col-qty">Qtd.</th>
        <th class="chk">Check</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-ref">IC2</td>
        <td><strong>Expansor MCP23017</strong></td>
        <td>CI I2C 16-bit I/O (<code>DIP-28</code> + soquete 28 pinos), endereço <code>0x20</code> (A0/A1/A2 no GND).</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">ENC1–2</td>
        <td><strong>Encoder Rotativo EC11</strong></td>
        <td>Com chave push-button integrada (20 detent/volta): <code>ENC1=PARAM/SLOT</code>, <code>ENC2=VALUE/FINE</code>.</td>
        <td class="col-qty">2×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">SW1–8</td>
        <td><strong>Chave Táctil Momentânea</strong></td>
        <td>6 botões diretos de seção (<code>VCO, VCF, ENV, MOD, PATCH, SYS</code>) + <code>COMPARE</code> + <code>ENV 1/2</code>.</td>
        <td class="col-qty">8×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">R4, R5</td>
        <td><strong>Resistor 4.7 kΩ (1/4W)</strong></td>
        <td>Pull-ups obrigatórios do barramento I2C (<code>SDA=Pino 18</code> e <code>SCL=Pino 19</code> para <code>+3.3V</code>).</td>
        <td class="col-qty">2×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">LED1–2</td>
        <td><strong>LEDs 3mm/5mm + 330 Ω</strong></td>
        <td><code>LED1</code> Âmbar (ENV-2 Ativo em <code>GPA6</code>) e <code>LED2</code> Vermelho (Compare em <code>GPA7</code>) c/ <code>R6, R7 (330 Ω)</code>.</td>
        <td class="col-qty">2×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">C2</td>
        <td><strong>Capacitor Cerâmico 100 nF</strong></td>
        <td>Desacoplamento rente aos pinos <code>9 (VDD)</code> e <code>10 (VSS)</code> do <code>MCP23017</code>.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">CN1</td>
        <td><strong>Chicote JST-XH 5 Pinos</strong></td>
        <td>Conector removível Placa-Mãe ↔ Tampa 3D (<code>+3.3V, GND, SDA, SCL, INT</code>).</td>
        <td class="col-qty">1 cj.</td>
        <td class="chk">☐</td>
      </tr>
    </tbody>
  </table>

  <h3>1.4 Banco de 8 Slide Faders B10K — Mux Analógico CD74HC4067 (16 Canais)</h3>
  <table>
    <thead>
      <tr>
        <th class="col-ref">Ref.</th>
        <th style="width: 155px;">Componente / Valor</th>
        <th>Função no Circuito</th>
        <th class="col-qty">Qtd.</th>
        <th class="chk">Check</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="col-ref">IC3</td>
        <td><strong>Módulo CD74HC4067</strong></td>
        <td>Multiplexador analógico 16:1 (canais <code>C0..C7</code> para os 8 faders; <code>C8..C15</code> livres p/ expansão).</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">F1–F8</td>
        <td><strong>Slide Fader Linear B10K</strong></td>
        <td>Potenciômetros deslizantes 10 kΩ lineares (45mm ou 60mm) — estilo Roland Jupiter-8.</td>
        <td class="col-qty">8×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">C3</td>
        <td><strong>Capacitor Cerâmico 100 nF</strong></td>
        <td>Desacoplamento entre <code>VCC (+3.3V)</code> e <code>GND</code> do módulo <code>CD74HC4067</code>.</td>
        <td class="col-qty">1×</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">CN2</td>
        <td><strong>Chicote JST-XH 7 Pinos</strong></td>
        <td>Conector removível Placa-Mãe ↔ Bloco de Faders 3D (<code>+3.3V, GND, SIG, S0, S1, S2, S3</code>).</td>
        <td class="col-qty">1 cj.</td>
        <td class="chk">☐</td>
      </tr>
      <tr>
        <td class="col-ref">PB1–2</td>
        <td><strong>Protoboard 830 Pontos</strong></td>
        <td>2 protoboards 2.54mm (Base + Painel Modular) + kits de jumpers M-M e M-F.</td>
        <td class="col-qty">2×</td>
        <td class="chk">☐</td>
      </tr>
    </tbody>
  </table>

  <h3>1.5 Balanço de Corrente no Barramento +3.3V (Regulador Interno Teensy 4.1)</h3>
  <p>
    A alimentação entra pela porta <strong>Micro-USB 5V</strong> da Teensy 4.1 (fonte 5V / 1A ou porta USB). Seu regulador interno fornece até <strong>250 mA em +3.3V</strong> para periféricos externos. O consumo total da Versão Desktop Completa permanece seguro com margem confortável:
  </p>
  <table>
    <thead>
      <tr>
        <th>Subsistema Alimentado em +3.3V</th>
        <th style="width: 115px;">Corrente Típica</th>
        <th>Observação de Engenharia</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Display TFT 2.8&quot; <code>ILI9341</code> (Lógica + Backlight LED)</td>
        <td><strong>~95 mA</strong></td>
        <td>Maior consumidor; caso deseje reduzir para ~65 mA, coloque 22 Ω em série no Pino 8 (LED).</td>
      </tr>
      <tr>
        <td>Módulo DAC I2S <code>GY-PCM5102A</code></td>
        <td><strong>~30 mA</strong></td>
        <td>Alimentado no pino <code>VIN</code> com +3.3V limpo e <code>SCK</code> aterrado no GND.</td>
      </tr>
      <tr>
        <td>Optoacoplador <code>6N138</code> + Pull-up 470 Ω</td>
        <td><strong>~8 mA</strong></td>
        <td>Corrente de pico apenas quando há tráfego MIDI ativo na entrada TRS.</td>
      </tr>
      <tr>
        <td>Painel I2C <code>MCP23017</code> + 2 LEDs (330 Ω)</td>
        <td><strong>~14 mA</strong></td>
        <td>~2 mA no CI + ~6 mA por LED aceso (3.3V − 1.8V / 330 Ω ≈ 4.5 mA).</td>
      </tr>
      <tr>
        <td>Mux <code>CD74HC4067</code> + 8× Faders <code>B10K</code> em paralelo</td>
        <td><strong>~4 mA</strong></td>
        <td>8× 10 kΩ em paralelo = 1.25 kΩ → 3.3V / 1.25 kΩ = 2.64 mA (praticamente desprezível!).</td>
      </tr>
      <tr>
        <td>Cartão <code>MicroSD</code> (pico durante Save/Load de patch)</td>
        <td><strong>~35 mA</strong></td>
        <td>Consumo instantâneo de alguns milissegundos apenas ao gravar/ler slots <code>A1..H8</code>.</td>
      </tr>
      <tr>
        <td><strong>TOTAL ESTIMADO NO BARRAMENTO +3.3V</strong></td>
        <td><strong>~186 mA</strong></td>
        <td><strong>SEGURO</strong> (abaixo do limite de 250 mA do pino <code>3.3V</code> da Teensy 4.1 — margem de ~64 mA).</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo)</span>
    <span>Página 2 de 8</span>
  </div>
</div>

<!-- ======================================================================= -->
<!-- PÁGINA 3: ESQUEMÁTICOS GRÁFICOS — BLOCOS 1 (MIDI) E 2 (DAC PCM5102A)    -->
<!-- ======================================================================= -->
<div class="page">
  <h2>2. Representação Esquemática Gráfica (Visão de Bancada)</h2>
  <p>
    Os cinco diagramas a seguir detalham cada subsistema conectado à Teensy 4.1. As cores das trilhas seguem a mesma convenção em todo o guia para conferência visual rápida na protoboard e nos chicotes da caixa 3D.
  </p>

  <div class="legend-box">
    <div class="legend-head">Legenda de Convenção das Trilhas nos Diagramas</div>
    <div class="legend-grid">
      <div class="legend-item"><span class="swatch" style="background:#dc2626;"></span><strong>+3.3V</strong><br/>Alimentação</div>
      <div class="legend-item"><span class="swatch" style="background:#0f172a;"></span><strong>GND</strong><br/>Terra Comum</div>
      <div class="legend-item"><span class="swatch" style="background:#0f766e;"></span><strong>Loop MIDI</strong><br/>Isolado Óptico</div>
      <div class="legend-item"><span class="swatch" style="background:#2563eb;"></span><strong>Digital</strong><br/>UART/I2S/SPI</div>
      <div class="legend-item"><span class="swatch" style="background:#d97706;"></span><strong>I2C / MUX</strong><br/>Painel &amp; Faders</div>
      <div class="legend-item"><span class="swatch" style="background:#94a3b8;"></span><strong>NC</strong><br/>Desconectado</div>
    </div>
  </div>

  <h3>2.1 Bloco 1 — Entrada MIDI P2 TRS 3.5mm (Cabo Rockboard Tipo A + Optoacoplador 6N138)</h3>
  <div class="diagram-card">
    <svg viewBox="0 0 740 245" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
      <!-- Vertical isolation split -->
      <line x1="365" y1="10" x2="365" y2="236" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="5,4"/>
      <text x="180" y="20" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f766e">Lado MIDI Isolado (Loop de Corrente)</text>
      <text x="555" y="20" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">Lado Lógico +3.3V (NUNCA 5V!)</text>

      <!-- Launchkey Box -->
      <rect x="14" y="34" width="128" height="36" rx="4" fill="#f8fafc" stroke="#1e293b" stroke-width="1.3"/>
      <text x="78" y="49" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">Launchkey MK4</text>
      <text x="78" y="62" text-anchor="middle" font-size="8.5" fill="#475569">MIDI OUT DIN-5</text>

      <!-- Arrow Cabo Tipo A -->
      <line x1="78" y1="70" x2="78" y2="92" stroke="#0f766e" stroke-width="2"/>
      <polygon points="78,94 74,86 82,86" fill="#0f766e"/>
      <text x="86" y="85" font-size="8.5" font-weight="700" fill="#0f766e">Cabo Tipo A</text>

      <!-- J1 Jack P2 Box -->
      <rect x="14" y="95" width="128" height="122" rx="4" fill="#ffffff" stroke="#0f766e" stroke-width="1.4"/>
      <rect x="14" y="95" width="128" height="22" rx="3" fill="#0f766e"/>
      <text x="78" y="109" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">J1 · Jack P2 TRS</text>
      <text x="134" y="138" text-anchor="end" font-size="9.5" font-weight="700" fill="#0f172a">RING (P4)</text>
      <text x="134" y="176" text-anchor="end" font-size="9.5" font-weight="700" fill="#0f172a">TIP (P5)</text>
      <text x="134" y="206" text-anchor="end" font-size="9" fill="#64748b">SLEEVE</text>

      <!-- RING -> R1 220 Ohm -> Pin 2 -->
      <line x1="142" y1="134" x2="164" y2="134" stroke="#0f766e" stroke-width="2"/>
      <rect x="164" y="125" width="52" height="18" rx="2" fill="#f8fafc" stroke="#0f766e" stroke-width="1.4"/>
      <text x="190" y="119" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0f172a">R1 · 220 Ω</text>
      <line x1="216" y1="134" x2="316" y2="134" stroke="#0f766e" stroke-width="2"/>

      <!-- TIP -> Pin 3 -->
      <line x1="142" y1="173" x2="316" y2="173" stroke="#0f766e" stroke-width="2"/>

      <!-- D1 1N4148 Protection Diode (K on Pin 2 top, A on Pin 3 bottom) -->
      <line x1="248" y1="134" x2="248" y2="147" stroke="#0f766e" stroke-width="1.6"/>
      <line x1="239" y1="147" x2="257" y2="147" stroke="#0f766e" stroke-width="2"/>
      <polygon points="248,147 239,163 257,163" fill="#ffffff" stroke="#0f766e" stroke-width="1.6"/>
      <line x1="248" y1="163" x2="248" y2="173" stroke="#0f766e" stroke-width="1.6"/>
      <circle cx="248" cy="134" r="2.8" fill="#0f766e"/>
      <circle cx="248" cy="173" r="2.8" fill="#0f766e"/>
      <text x="234" y="149" text-anchor="end" font-size="8.5" font-weight="700" fill="#0f172a">K</text>
      <text x="234" y="166" text-anchor="end" font-size="8.5" font-weight="700" fill="#0f172a">A</text>
      <text x="262" y="153" font-size="9" font-weight="700" fill="#0f172a">D1</text>
      <text x="262" y="164" font-size="8.5" fill="#334155">1N4148</text>

      <!-- SLEEVE NC -->
      <line x1="142" y1="202" x2="172" y2="202" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,3"/>
      <text x="176" y="206" font-size="9.5" font-weight="700" fill="#dc2626">✕</text>
      <text x="190" y="206" font-size="9" fill="#64748b">NC (Sem terra / Isolado)</text>

      <!-- IC1 6N138 DIP-8 -->
      <rect x="316" y="54" width="112" height="162" rx="4" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>
      <text x="372" y="46" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">IC1 · 6N138 (DIP-8)</text>
      <!-- Internal LED -->
      <line x1="316" y1="134" x2="346" y2="134" stroke="#0f766e" stroke-width="1.6"/>
      <line x1="346" y1="134" x2="346" y2="146" stroke="#0f766e" stroke-width="1.6"/>
      <polygon points="346,160 338,146 354,146" fill="#ffffff" stroke="#0f766e" stroke-width="1.5"/>
      <line x1="338" y1="160" x2="354" y2="160" stroke="#0f766e" stroke-width="1.6"/>
      <line x1="346" y1="160" x2="346" y2="173" stroke="#0f766e" stroke-width="1.6"/>
      <line x1="316" y1="173" x2="346" y2="173" stroke="#0f766e" stroke-width="1.6"/>
      <text x="323" y="128" font-size="9" font-weight="700" fill="#0f766e">2</text>
      <text x="323" y="185" font-size="9" font-weight="700" fill="#0f766e">3</text>
      <!-- Light arrows -->
      <line x1="358" y1="147" x2="374" y2="143" stroke="#0284c7" stroke-width="1.3"/>
      <polygon points="376,142 369,141 371,146" fill="#0284c7"/>
      <line x1="358" y1="156" x2="374" y2="152" stroke="#0284c7" stroke-width="1.3"/>
      <polygon points="376,151 369,150 371,155" fill="#0284c7"/>
      <!-- Internal Photodarlington -->
      <line x1="384" y1="138" x2="384" y2="166" stroke="#0f172a" stroke-width="2"/>
      <line x1="384" y1="145" x2="401" y2="134" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="384" y1="159" x2="401" y2="170" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="401" y1="170" x2="401" y2="200" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="401" y1="200" x2="428" y2="200" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="401" y1="134" x2="428" y2="134" stroke="#2563eb" stroke-width="1.6"/>
      <line x1="384" y1="162" x2="428" y2="162" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="401" y1="76" x2="428" y2="76" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="401" y1="76" x2="401" y2="134" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="3,2"/>
      <text x="415" y="71" font-size="9" font-weight="700" fill="#dc2626">8</text>
      <text x="415" y="128" font-size="9" font-weight="700" fill="#2563eb">6</text>
      <text x="415" y="157" font-size="9" font-weight="700" fill="#0f172a">7</text>
      <text x="415" y="195" font-size="9" font-weight="700" fill="#0f172a">5</text>

      <!-- +3.3V Rail to Teensy -->
      <line x1="428" y1="76" x2="608" y2="76" stroke="#dc2626" stroke-width="2"/>
      <!-- C1 100nF -->
      <circle cx="468" cy="76" r="2.8" fill="#dc2626"/>
      <line x1="468" y1="76" x2="468" y2="95" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="458" y1="95" x2="478" y2="95" stroke="#0f172a" stroke-width="2"/>
      <line x1="458" y1="101" x2="478" y2="101" stroke="#0f172a" stroke-width="2"/>
      <line x1="468" y1="101" x2="468" y2="114" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="460" y1="114" x2="476" y2="114" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="463" y1="118" x2="473" y2="118" stroke="#0f172a" stroke-width="1.3"/>
      <text x="482" y="96" font-size="8.8" font-weight="700" fill="#0f172a">C1</text>
      <text x="482" y="108" font-size="8.2" fill="#334155">100 nF</text>

      <!-- R2 470 Ohm Pull-up from +3.3V to Pin 6 -->
      <circle cx="546" cy="76" r="2.8" fill="#dc2626"/>
      <line x1="546" y1="76" x2="546" y2="87" stroke="#dc2626" stroke-width="1.8"/>
      <rect x="538" y="87" width="16" height="34" rx="2" fill="#ffffff" stroke="#dc2626" stroke-width="1.5"/>
      <line x1="546" y1="121" x2="546" y2="134" stroke="#2563eb" stroke-width="1.8"/>
      <circle cx="546" cy="134" r="2.8" fill="#2563eb"/>
      <text x="560" y="102" font-size="8.8" font-weight="700" fill="#dc2626">R2</text>
      <text x="560" y="114" font-size="8.5" fill="#dc2626">470 Ω</text>

      <!-- Pin 6 (Vo) -> Teensy Pin 0 RX1 -->
      <line x1="428" y1="134" x2="608" y2="134" stroke="#2563eb" stroke-width="2.2"/>

      <!-- Pin 7 (Vb) -> R3 4.7k -> GND -->
      <line x1="428" y1="162" x2="462" y2="162" stroke="#0f172a" stroke-width="1.6"/>
      <rect x="462" y="154" width="54" height="16" rx="2" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/>
      <text x="489" y="149" text-anchor="middle" font-size="8.8" font-weight="700" fill="#0f172a">R3 · 4.7 kΩ</text>
      <line x1="516" y1="162" x2="554" y2="162" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="554" y1="162" x2="554" y2="200" stroke="#0f172a" stroke-width="1.6"/>
      <circle cx="554" cy="200" r="2.8" fill="#0f172a"/>

      <!-- Pin 5 GND -> Teensy GND -->
      <line x1="428" y1="200" x2="608" y2="200" stroke="#0f172a" stroke-width="2"/>
      <!-- GND Symbol -->
      <line x1="454" y1="200" x2="454" y2="210" stroke="#0f172a" stroke-width="1.5"/>
      <line x1="444" y1="210" x2="464" y2="210" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="448" y1="214" x2="460" y2="214" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="451" y1="218" x2="457" y2="218" stroke="#0f172a" stroke-width="1.2"/>

      <!-- Teensy 4.1 Box -->
      <rect x="608" y="42" width="118" height="174" rx="5" fill="#ffffff" stroke="#16325b" stroke-width="1.8"/>
      <rect x="608" y="42" width="118" height="24" rx="4" fill="#16325b"/>
      <text x="667" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#ffffff">Teensy 4.1</text>
      <text x="617" y="80" font-size="9.5" font-weight="700" fill="#dc2626">+3.3V</text>
      <text x="617" y="138" font-size="9.5" font-weight="700" fill="#2563eb">Pino 0 (RX1)</text>
      <text x="617" y="151" font-size="8.2" fill="#475569">UART Serial1</text>
      <text x="617" y="204" font-size="9.5" font-weight="700" fill="#0f172a">GND</text>
    </svg>
    <div class="caption">
      <strong>Figura 1:</strong> Circuito de entrada MIDI IN com isolamento óptico via <code>6N138</code>. O terminal <code>SLEEVE</code> permanece desconectado (NC) para eliminar loop de terra, e todo o lado lógico opera estritamente em <strong>+3.3V</strong>.
    </div>
  </div>

  <h3>2.2 Bloco 2 — Saída de Áudio Digital I2S 32-bit (Placa Roxa GY-PCM5102A)</h3>
  <div class="diagram-card">
    <svg viewBox="0 0 740 198" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
      <!-- Teensy 4.1 Left -->
      <rect x="16" y="14" width="196" height="172" rx="5" fill="#ffffff" stroke="#16325b" stroke-width="1.8"/>
      <rect x="16" y="14" width="196" height="25" rx="4" fill="#16325b"/>
      <text x="114" y="30" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">Teensy 4.1 (I2S1)</text>
      <text x="202" y="61" text-anchor="end" font-size="9.5" font-weight="700" fill="#0f172a">Pino 21 (BCLK1)</text>
      <text x="202" y="87" text-anchor="end" font-size="9.5" font-weight="700" fill="#0f172a">Pino 20 (LRCLK1)</text>
      <text x="202" y="113" text-anchor="end" font-size="9.5" font-weight="700" fill="#0f172a">Pino 7 (OUT1A)</text>
      <text x="202" y="139" text-anchor="end" font-size="9.5" font-weight="700" fill="#dc2626">Pino 3.3V</text>
      <text x="202" y="165" text-anchor="end" font-size="9.5" font-weight="700" fill="#0f172a">Pino GND</text>

      <!-- Connecting Lines -->
      <line x1="212" y1="57" x2="412" y2="57" stroke="#2563eb" stroke-width="2"/>
      <polygon points="414,57 406,53 406,61" fill="#2563eb"/>
      <text x="312" y="52" text-anchor="middle" font-size="8.8" fill="#2563eb">Bit Clock I2S (2.82 MHz)</text>

      <line x1="212" y1="83" x2="412" y2="83" stroke="#2563eb" stroke-width="2"/>
      <polygon points="414,83 406,79 406,87" fill="#2563eb"/>
      <text x="312" y="78" text-anchor="middle" font-size="8.8" fill="#2563eb">Word Clock (44.1 kHz)</text>

      <line x1="212" y1="109" x2="412" y2="109" stroke="#2563eb" stroke-width="2"/>
      <polygon points="414,109 406,105 406,113" fill="#2563eb"/>
      <text x="312" y="104" text-anchor="middle" font-size="8.8" fill="#2563eb">Áudio Digital 32-bit Estéreo</text>

      <line x1="212" y1="135" x2="414" y2="135" stroke="#dc2626" stroke-width="2"/>
      <text x="312" y="130" text-anchor="middle" font-size="8.8" font-weight="700" fill="#dc2626">Alimentação +3.3V Limpa</text>

      <line x1="212" y1="161" x2="414" y2="161" stroke="#0f172a" stroke-width="2"/>
      <circle cx="378" cy="161" r="3" fill="#0f172a"/>
      <polyline points="378,161 378,180 414,180" fill="none" stroke="#0f172a" stroke-width="2"/>
      <text x="304" y="177" text-anchor="middle" font-size="8.6" font-weight="700" fill="#0f172a">SCK no GND (Ativa PLL Interno)</text>

      <!-- DAC GY-PCM5102A Box -->
      <rect x="414" y="14" width="192" height="172" rx="5" fill="#ffffff" stroke="#6d28d9" stroke-width="1.8"/>
      <rect x="414" y="14" width="192" height="25" rx="4" fill="#6d28d9"/>
      <text x="510" y="30" text-anchor="middle" font-size="10.2" font-weight="700" fill="#ffffff">DAC GY-PCM5102A (Roxa)</text>
      <text x="424" y="61" font-size="9.5" font-weight="700" fill="#0f172a">BCK (Bit Clock)</text>
      <text x="424" y="87" font-size="9.5" font-weight="700" fill="#0f172a">LRCK (Word Clk)</text>
      <text x="424" y="113" font-size="9.5" font-weight="700" fill="#0f172a">DIN (Audio Data)</text>
      <text x="424" y="139" font-size="9.5" font-weight="700" fill="#dc2626">VIN (+3.3V)</text>
      <text x="424" y="165" font-size="9.5" font-weight="700" fill="#0f172a">GND (Terra)</text>
      <text x="424" y="182" font-size="9" font-weight="700" fill="#0f172a">SCK (Sys. Clock → GND)</text>

      <!-- Output Jack -->
      <line x1="606" y1="88" x2="634" y2="88" stroke="#6d28d9" stroke-width="2"/>
      <polygon points="636,88 628,84 628,92" fill="#6d28d9"/>
      <line x1="606" y1="112" x2="634" y2="112" stroke="#6d28d9" stroke-width="2"/>
      <polygon points="636,112 628,108 628,116" fill="#6d28d9"/>
      <rect x="636" y="64" width="90" height="72" rx="5" fill="#faf5ff" stroke="#6d28d9" stroke-width="1.4"/>
      <text x="681" y="86" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5b21b6">Saída P2</text>
      <text x="681" y="101" text-anchor="middle" font-size="8.8" fill="#4c1d95">Estéreo</text>
      <text x="681" y="115" text-anchor="middle" font-size="8.5" fill="#4c1d95">2.1V RMS</text>
      <text x="681" y="129" text-anchor="middle" font-size="7.8" fill="#64748b">Line / Fone</text>
    </svg>
    <div class="caption">
      <strong>Figura 2:</strong> Ligação I2S 32-bit ao módulo <code>GY-PCM5102A</code>. Aterre <code>SCK</code> junto ao <code>GND</code> e confira os 4 pads de solda na placa roxa: <code>H1L (FLT)=GND</code>, <code>H2L (DEMP)=GND</code>, <code>H3L (XSMT)=3.3V</code> (Soft Mute OFF) e <code>H4L (FMT)=GND</code> (I2S padrão).
    </div>
  </div>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo)</span>
    <span>Página 3 de 8</span>
  </div>
</div>

<!-- ======================================================================= -->
<!-- PÁGINA 4: ESQUEMÁTICOS GRÁFICOS — BLOCOS 3 (TFT) E 4 (MCP23017 I2C)     -->
<!-- ======================================================================= -->
<div class="page">
  <h3>2.3 Bloco 3 — Display Colorido TFT 2.8&quot; ILI9341 240×320 SPI (Placa Vermelha)</h3>
  <div class="diagram-card">
    <svg viewBox="0 0 740 228" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
      <!-- Teensy 4.1 SPI0 -->
      <rect x="16" y="10" width="198" height="208" rx="5" fill="#ffffff" stroke="#16325b" stroke-width="1.8"/>
      <rect x="16" y="10" width="198" height="24" rx="4" fill="#16325b"/>
      <text x="115" y="26" text-anchor="middle" font-size="10.2" font-weight="700" fill="#ffffff">Teensy 4.1 (SPI0)</text>

      <text x="204" y="51" text-anchor="end" font-size="9.2" font-weight="700" fill="#dc2626">Pino 3.3V</text>
      <text x="204" y="71" text-anchor="end" font-size="9.2" font-weight="700" fill="#0f172a">Pino GND</text>
      <text x="204" y="91" text-anchor="end" font-size="9.2" font-weight="700" fill="#0f172a">Pino 10 (CS)</text>
      <text x="204" y="111" text-anchor="end" font-size="9.2" font-weight="700" fill="#0f172a">Pino 8 (RST)</text>
      <text x="204" y="131" text-anchor="end" font-size="9.2" font-weight="700" fill="#0f172a">Pino 9 (DC)</text>
      <text x="204" y="151" text-anchor="end" font-size="9.2" font-weight="700" fill="#0f172a">Pino 11 (MOSI)</text>
      <text x="204" y="171" text-anchor="end" font-size="9.2" font-weight="700" fill="#0f172a">Pino 13 (SCK)</text>
      <text x="204" y="205" text-anchor="end" font-size="9.2" font-weight="700" fill="#0f172a">Pino 12 (MISO)</text>

      <!-- Wires -->
      <line x1="214" y1="47" x2="474" y2="47" stroke="#dc2626" stroke-width="2"/>
      <line x1="214" y1="67" x2="474" y2="67" stroke="#0f172a" stroke-width="2"/>
      <line x1="214" y1="87" x2="472" y2="87" stroke="#2563eb" stroke-width="1.8"/>
      <polygon points="474,87 466,83 466,91" fill="#2563eb"/>
      <rect x="304" y="79" width="80" height="14" fill="#ffffff"/>
      <text x="344" y="90" text-anchor="middle" font-size="8.4" fill="#475569">Chip Select</text>

      <line x1="214" y1="107" x2="472" y2="107" stroke="#2563eb" stroke-width="1.8"/>
      <polygon points="474,107 466,103 466,111" fill="#2563eb"/>
      <rect x="304" y="99" width="80" height="14" fill="#ffffff"/>
      <text x="344" y="110" text-anchor="middle" font-size="8.4" fill="#475569">Reset Físico</text>

      <line x1="214" y1="127" x2="472" y2="127" stroke="#2563eb" stroke-width="1.8"/>
      <polygon points="474,127 466,123 466,131" fill="#2563eb"/>
      <rect x="304" y="119" width="80" height="14" fill="#ffffff"/>
      <text x="344" y="130" text-anchor="middle" font-size="8.4" fill="#475569">Data / Cmd</text>

      <line x1="214" y1="147" x2="472" y2="147" stroke="#2563eb" stroke-width="1.8"/>
      <polygon points="474,147 466,143 466,151" fill="#2563eb"/>
      <rect x="304" y="139" width="80" height="14" fill="#ffffff"/>
      <text x="344" y="150" text-anchor="middle" font-size="8.4" fill="#2563eb">SPI0 MOSI →</text>

      <line x1="214" y1="167" x2="472" y2="167" stroke="#2563eb" stroke-width="1.8"/>
      <polygon points="474,167 466,163 466,171" fill="#2563eb"/>
      <rect x="304" y="159" width="80" height="14" fill="#ffffff"/>
      <text x="344" y="170" text-anchor="middle" font-size="8.4" fill="#2563eb">SPI0 Clock →</text>

      <!-- LED Backlight +3.3V -->
      <line x1="398" y1="184" x2="398" y2="192" stroke="#dc2626" stroke-width="2"/>
      <line x1="398" y1="188" x2="474" y2="188" stroke="#dc2626" stroke-width="2"/>
      <text x="392" y="191" text-anchor="end" font-size="8.6" font-weight="700" fill="#dc2626">+3.3V (Barramento)</text>

      <!-- MISO return -->
      <line x1="216" y1="201" x2="474" y2="201" stroke="#2563eb" stroke-width="1.6"/>
      <polygon points="214,201 222,197 222,205" fill="#2563eb"/>
      <rect x="304" y="193" width="80" height="14" fill="#ffffff"/>
      <text x="344" y="204" text-anchor="middle" font-size="8.4" fill="#2563eb">← SPI0 MISO</text>

      <!-- TFT Display Box -->
      <rect x="474" y="10" width="250" height="208" rx="5" fill="#ffffff" stroke="#b91c1c" stroke-width="1.8"/>
      <rect x="474" y="10" width="250" height="24" rx="4" fill="#b91c1c"/>
      <text x="599" y="26" text-anchor="middle" font-size="10.2" font-weight="700" fill="#ffffff">TFT 2.8&quot; ILI9341 (Placa Verm.)</text>

      <text x="484" y="51" font-size="9.2" font-weight="700" fill="#dc2626">Pino 1: VCC (+3.3V)</text>
      <text x="484" y="71" font-size="9.2" font-weight="700" fill="#0f172a">Pino 2: GND</text>
      <text x="484" y="91" font-size="9.2" font-weight="700" fill="#0f172a">Pino 3: CS</text>
      <text x="484" y="111" font-size="9.2" font-weight="700" fill="#0f172a">Pino 4: RESET</text>
      <text x="484" y="131" font-size="9.2" font-weight="700" fill="#0f172a">Pino 5: DC / RS</text>
      <text x="484" y="151" font-size="9.2" font-weight="700" fill="#0f172a">Pino 6: SDI (MOSI)</text>
      <text x="484" y="171" font-size="9.2" font-weight="700" fill="#0f172a">Pino 7: SCK (SPI Clock)</text>
      <text x="484" y="191" font-size="9.2" font-weight="700" fill="#dc2626">Pino 8: LED (Backlight +3.3V)</text>
      <text x="484" y="206" font-size="9.2" font-weight="700" fill="#0f172a">Pino 9: SDO (MISO)</text>
      <rect x="484" y="209" width="230" height="6" fill="none"/>
      <text x="646" y="206" font-size="7.8" fill="#64748b">P10–14: NC</text>
    </svg>
    <div class="caption">
      <strong>Figura 3:</strong> Conexão SPI0 do Display TFT 2.8&quot; <code>ILI9341</code> nos pinos 1 a 9. Pinos 10 a 14 (<code>T_CLK..T_IRQ</code> do Touch) ficam desconectados; toda a navegação ocorre pelos botões diretos e encoders do Painel Modular.
    </div>
  </div>

  <h3>2.4 Bloco 4 — Painel Modular I2C (MCP23017 @ 0x20: 2× Encoders EC11 + 8 Botões + 2 LEDs)</h3>
  <div class="diagram-card">
    <svg viewBox="0 0 740 315" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
      <!-- Teensy 4.1 I2C Left -->
      <rect x="10" y="26" width="128" height="184" rx="5" fill="#ffffff" stroke="#16325b" stroke-width="1.8"/>
      <rect x="10" y="26" width="128" height="24" rx="4" fill="#16325b"/>
      <text x="74" y="42" text-anchor="middle" font-size="9.8" font-weight="700" fill="#ffffff">Teensy 4.1 (I2C)</text>
      <text x="129" y="72" text-anchor="end" font-size="9" font-weight="700" fill="#dc2626">Pino 3.3V</text>
      <text x="129" y="102" text-anchor="end" font-size="9" font-weight="700" fill="#d97706">Pino 18 (SDA0)</text>
      <text x="129" y="132" text-anchor="end" font-size="9" font-weight="700" fill="#d97706">Pino 19 (SCL0)</text>
      <text x="129" y="162" text-anchor="end" font-size="9" font-weight="700" fill="#2563eb">Pino 22 (INT)</text>
      <text x="129" y="192" text-anchor="end" font-size="9" font-weight="700" fill="#0f172a">Pino GND</text>

      <!-- Modular Connector CN1 JST-XH 5P -->
      <rect x="160" y="54" width="46" height="150" rx="4" fill="#f0fdfa" stroke="#0d9488" stroke-width="1.5" stroke-dasharray="4,2"/>
      <text x="183" y="45" text-anchor="middle" font-size="8.2" font-weight="700" fill="#0f766e">CN1: JST-XH</text>
      <text x="183" y="216" text-anchor="middle" font-size="8" font-weight="700" fill="#0f766e">5 Pinos</text>
      <text x="183" y="72" text-anchor="middle" font-size="8" font-weight="700" fill="#dc2626">1:3V3</text>
      <text x="183" y="102" text-anchor="middle" font-size="8" font-weight="700" fill="#d97706">2:SDA</text>
      <text x="183" y="132" text-anchor="middle" font-size="8" font-weight="700" fill="#d97706">3:SCL</text>
      <text x="183" y="162" text-anchor="middle" font-size="8" font-weight="700" fill="#2563eb">4:INT</text>
      <text x="183" y="192" text-anchor="middle" font-size="8" font-weight="700" fill="#0f172a">5:GND</text>

      <!-- Wires Teensy -> CN1 -> MCP23017 -->
      <line x1="138" y1="68" x2="160" y2="68" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="206" y1="68" x2="294" y2="68" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="138" y1="98" x2="160" y2="98" stroke="#d97706" stroke-width="1.8"/>
      <line x1="206" y1="98" x2="294" y2="98" stroke="#d97706" stroke-width="1.8"/>
      <line x1="138" y1="128" x2="160" y2="128" stroke="#d97706" stroke-width="1.8"/>
      <line x1="206" y1="128" x2="294" y2="128" stroke="#d97706" stroke-width="1.8"/>
      <line x1="138" y1="158" x2="160" y2="158" stroke="#2563eb" stroke-width="1.6"/>
      <line x1="206" y1="158" x2="294" y2="158" stroke="#2563eb" stroke-width="1.6"/>
      <line x1="138" y1="188" x2="160" y2="188" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="206" y1="188" x2="294" y2="188" stroke="#0f172a" stroke-width="1.8"/>

      <!-- Pull-up Resistors R4 & R5 (4.7k) -->
      <circle cx="232" cy="68" r="2.5" fill="#dc2626"/>
      <line x1="232" y1="68" x2="232" y2="75" stroke="#dc2626" stroke-width="1.3"/>
      <rect x="226" y="75" width="12" height="17" rx="1.5" fill="#fff7ed" stroke="#d97706" stroke-width="1.2"/>
      <line x1="232" y1="92" x2="232" y2="98" stroke="#d97706" stroke-width="1.3"/>
      <circle cx="232" cy="98" r="2.5" fill="#d97706"/>
      <text x="223" y="86" text-anchor="end" font-size="7.5" font-weight="700" fill="#b45309">4.7k</text>

      <circle cx="264" cy="68" r="2.5" fill="#dc2626"/>
      <line x1="264" y1="68" x2="264" y2="105" stroke="#dc2626" stroke-width="1.3"/>
      <rect x="258" y="105" width="12" height="17" rx="1.5" fill="#fff7ed" stroke="#d97706" stroke-width="1.2"/>
      <line x1="264" y1="122" x2="264" y2="128" stroke="#d97706" stroke-width="1.3"/>
      <circle cx="264" cy="128" r="2.5" fill="#d97706"/>
      <text x="255" y="117" text-anchor="end" font-size="7.5" font-weight="700" fill="#b45309">4.7k</text>

      <!-- Critical RESET -> +3.3V and A0..A2 -> GND -->
      <circle cx="272" cy="68" r="2.5" fill="#dc2626"/>
      <polyline points="272,68 272,226 284,226" fill="none" stroke="#dc2626" stroke-width="1.6"/>
      <circle cx="248" cy="188" r="2.5" fill="#0f172a"/>
      <polyline points="248,188 248,256 284,256" fill="none" stroke="#0f172a" stroke-width="1.6"/>
      <text x="242" y="272" text-anchor="end" font-size="7.8" fill="#475569">C2: 100nF (P9–P10)</text>

      <!-- IC2 MCP23017 DIP-28 Center -->
      <rect x="284" y="22" width="174" height="256" rx="5" fill="#ffffff" stroke="#0f766e" stroke-width="1.8"/>
      <rect x="284" y="22" width="174" height="26" rx="4" fill="#0f766e"/>
      <text x="371" y="38" text-anchor="middle" font-size="9.8" font-weight="700" fill="#ffffff">IC2: MCP23017 (0x20)</text>
      <text x="292" y="72" font-size="8.2" font-weight="700" fill="#dc2626">P9: VDD (+3.3V)</text>
      <text x="292" y="102" font-size="8.2" font-weight="700" fill="#d97706">P13: SDA</text>
      <text x="292" y="132" font-size="8.2" font-weight="700" fill="#d97706">P12: SCL</text>
      <text x="292" y="162" font-size="8.2" font-weight="700" fill="#2563eb">P20: INTA</text>
      <text x="292" y="192" font-size="8.2" font-weight="700" fill="#0f172a">P10: VSS (GND)</text>
      <text x="292" y="230" font-size="8.2" font-weight="700" fill="#dc2626">P18: RESET→+3.3V!</text>
      <text x="292" y="260" font-size="8.2" font-weight="700" fill="#0f172a">P15–17: A0..A2→GND</text>

      <!-- Right Port Labels inside MCP23017 -->
      <text x="452" y="76" text-anchor="end" font-size="8" font-weight="700" fill="#0f766e">GPA0..2 (P21–23)</text>
      <text x="452" y="114" text-anchor="end" font-size="8" font-weight="700" fill="#0f766e">GPA3..5 (P24–26)</text>
      <text x="452" y="152" text-anchor="end" font-size="8" font-weight="700" fill="#b45309">GPA6..7 (P27–28)</text>
      <text x="452" y="206" text-anchor="end" font-size="8" font-weight="700" fill="#16325b">GPB0..7 (P1–P8)</text>

      <!-- Arrows to Right Panels -->
      <line x1="458" y1="73" x2="482" y2="73" stroke="#0f766e" stroke-width="2"/>
      <line x1="458" y1="111" x2="482" y2="111" stroke="#0f766e" stroke-width="2"/>
      <line x1="458" y1="149" x2="482" y2="149" stroke="#d97706" stroke-width="2"/>
      <line x1="458" y1="203" x2="482" y2="203" stroke="#16325b" stroke-width="2"/>

      <!-- Port A Controls (Top Right) -->
      <rect x="482" y="42" width="248" height="126" rx="5" fill="#f8fafc" stroke="#0f766e" stroke-width="1.4"/>
      <text x="492" y="59" font-size="8.4" font-weight="700" fill="#0f766e">PORTA A — 2× ENCODERS EC11 &amp; 2× LEDs:</text>
      <text x="492" y="77" font-size="8.1" fill="#0f172a"><tspan font-weight="700">ENC1 (PARAM):</tspan> A=GPA0 · B=GPA1 · SW=GPA2</text>
      <text x="492" y="92" font-size="7.6" fill="#475569">Pino central (C) e 1 perna do push → GND</text>
      <text x="492" y="111" font-size="8.1" fill="#0f172a"><tspan font-weight="700">ENC2 (VALUE):</tspan> A=GPA3 · B=GPA4 · SW=GPA5</text>
      <text x="492" y="126" font-size="7.6" fill="#475569">Pino central (C) e 1 perna do push → GND</text>
      <text x="492" y="146" font-size="8.1" fill="#b45309"><tspan font-weight="700">LED1 (ENV-2):</tspan> GPA6 → [330 Ω] → Ânodo → GND</text>
      <text x="492" y="160" font-size="8.1" fill="#dc2626"><tspan font-weight="700">LED2 (CMP):</tspan> GPA7 → [330 Ω] → Ânodo → GND</text>

      <!-- Port B Buttons (Bottom Right) -->
      <rect x="482" y="178" width="248" height="100" rx="5" fill="#f8fafc" stroke="#16325b" stroke-width="1.4"/>
      <text x="492" y="195" font-size="8.4" font-weight="700" fill="#16325b">PORTA B — 6 SEÇÕES + 2 UTILIDADES:</text>
      <text x="492" y="214" font-size="8.3" font-weight="700" fill="#0f172a">P1(B0):[VCO]   P2(B1):[VCF]   P3(B2):[ENV]</text>
      <text x="492" y="232" font-size="8.3" font-weight="700" fill="#0f172a">P4(B3):[MOD]   P5(B4):[PATCH] P6(B5):[SYS]</text>
      <text x="492" y="250" font-size="8.3" font-weight="700" fill="#b45309">P7(B6):[COMPARE]      P8(B7):[ENV 1/2]</text>
      <text x="492" y="268" font-size="7.6" fill="#475569">Outro terminal dos 8 botões → GND (Pull-up interno)</text>
    </svg>
    <div class="caption">
      <strong>Figura 4:</strong> Painel Modular I2C completo via <code>MCP23017</code> (<code>0x20</code>). O firmware usa driver nativo <code>&lt;Wire.h&gt;</code> com pull-ups internos de 100 kΩ nos 14 pinos de entrada — apenas os 2 pull-ups I2C de <code>4.7 kΩ</code> (em SDA/SCL) e os 2 resistores de <code>330 Ω</code> dos LEDs são externos.
    </div>
  </div>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo)</span>
    <span>Página 4 de 8</span>
  </div>
</div>

<!-- ======================================================================= -->
<!-- PÁGINA 5: BLOCO 5 (8 FADERS CD74HC4067) + PONTOS CRÍTICOS DE SEGURANÇA  -->
<!-- ======================================================================= -->
<div class="page">
  <h3>2.5 Bloco 5 — Banco de 8 Slide Faders B10K via Mux Analógico CD74HC4067 (16 Canais)</h3>
  <div class="diagram-card">
    <svg viewBox="0 0 740 315" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
      <!-- Teensy 4.1 MUX Left -->
      <rect x="10" y="22" width="128" height="238" rx="5" fill="#ffffff" stroke="#16325b" stroke-width="1.8"/>
      <rect x="10" y="22" width="128" height="24" rx="4" fill="#16325b"/>
      <text x="74" y="38" text-anchor="middle" font-size="9.6" font-weight="700" fill="#ffffff">Teensy 4.1 (ADC/IO)</text>

      <text x="129" y="68" text-anchor="end" font-size="9" font-weight="700" fill="#dc2626">Pino 3.3V</text>
      <text x="129" y="96" text-anchor="end" font-size="9" font-weight="700" fill="#0f172a">Pino GND</text>
      <text x="129" y="128" text-anchor="end" font-size="9" font-weight="700" fill="#d97706">Pino 14 (A0 ADC)</text>
      <text x="129" y="160" text-anchor="end" font-size="9" font-weight="700" fill="#2563eb">Pino 2 (S0)</text>
      <text x="129" y="186" text-anchor="end" font-size="9" font-weight="700" fill="#2563eb">Pino 3 (S1)</text>
      <text x="129" y="212" text-anchor="end" font-size="9" font-weight="700" fill="#2563eb">Pino 4 (S2)</text>
      <text x="129" y="238" text-anchor="end" font-size="9" font-weight="700" fill="#2563eb">Pino 5 (S3)</text>

      <!-- CN2 JST-XH 7P -->
      <rect x="158" y="48" width="48" height="206" rx="4" fill="#fff7ed" stroke="#ea580c" stroke-width="1.5" stroke-dasharray="4,2"/>
      <text x="182" y="39" text-anchor="middle" font-size="8.2" font-weight="700" fill="#c2410c">CN2: JST-XH</text>
      <text x="182" y="266" text-anchor="middle" font-size="8" font-weight="700" fill="#c2410c">7 Pinos</text>
      <text x="182" y="68" text-anchor="middle" font-size="7.8" font-weight="700" fill="#dc2626">1:3V3</text>
      <text x="182" y="96" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">2:GND</text>
      <text x="182" y="128" text-anchor="middle" font-size="7.8" font-weight="700" fill="#d97706">3:SIG</text>
      <text x="182" y="160" text-anchor="middle" font-size="7.8" font-weight="700" fill="#2563eb">4:S0</text>
      <text x="182" y="186" text-anchor="middle" font-size="7.8" font-weight="700" fill="#2563eb">5:S1</text>
      <text x="182" y="212" text-anchor="middle" font-size="7.8" font-weight="700" fill="#2563eb">6:S2</text>
      <text x="182" y="238" text-anchor="middle" font-size="7.8" font-weight="700" fill="#2563eb">7:S3</text>

      <!-- Lines -->
      <line x1="138" y1="64" x2="158" y2="64" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="206" y1="64" x2="254" y2="64" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="138" y1="92" x2="158" y2="92" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="206" y1="92" x2="254" y2="92" stroke="#0f172a" stroke-width="1.8"/>
      <!-- EN -> GND bridge -->
      <circle cx="234" cy="92" r="2.5" fill="#0f172a"/>
      <polyline points="234,92 234,264 254,264" fill="none" stroke="#0f172a" stroke-width="1.8"/>

      <line x1="138" y1="124" x2="158" y2="124" stroke="#d97706" stroke-width="2"/>
      <line x1="206" y1="124" x2="254" y2="124" stroke="#d97706" stroke-width="2"/>
      <line x1="138" y1="156" x2="158" y2="156" stroke="#2563eb" stroke-width="1.8"/>
      <line x1="206" y1="156" x2="254" y2="156" stroke="#2563eb" stroke-width="1.8"/>
      <line x1="138" y1="182" x2="158" y2="182" stroke="#2563eb" stroke-width="1.8"/>
      <line x1="206" y1="182" x2="254" y2="182" stroke="#2563eb" stroke-width="1.8"/>
      <line x1="138" y1="208" x2="158" y2="208" stroke="#2563eb" stroke-width="1.8"/>
      <line x1="206" y1="208" x2="254" y2="208" stroke="#2563eb" stroke-width="1.8"/>
      <line x1="138" y1="234" x2="158" y2="234" stroke="#2563eb" stroke-width="1.8"/>
      <line x1="206" y1="234" x2="254" y2="234" stroke="#2563eb" stroke-width="1.8"/>

      <!-- IC3 CD74HC4067 Module -->
      <rect x="254" y="22" width="154" height="264" rx="5" fill="#ffffff" stroke="#ea580c" stroke-width="1.8"/>
      <rect x="254" y="22" width="154" height="26" rx="4" fill="#c2410c"/>
      <text x="331" y="38" text-anchor="middle" font-size="9.6" font-weight="700" fill="#ffffff">IC3: CD74HC4067 (16CH)</text>
      <text x="262" y="68" font-size="8.8" font-weight="700" fill="#dc2626">VCC (+3.3V c/ C3 100nF)</text>
      <text x="262" y="96" font-size="8.8" font-weight="700" fill="#0f172a">GND (Terra)</text>
      <text x="262" y="128" font-size="8.8" font-weight="700" fill="#d97706">SIG (Saída Analógica)</text>
      <text x="262" y="160" font-size="8.8" font-weight="700" fill="#2563eb">S0 (Bit 0)</text>
      <text x="262" y="186" font-size="8.8" font-weight="700" fill="#2563eb">S1 (Bit 1)</text>
      <text x="262" y="212" font-size="8.8" font-weight="700" fill="#2563eb">S2 (Bit 2)</text>
      <text x="262" y="238" font-size="8.8" font-weight="700" fill="#2563eb">S3 (Bit 3)</text>
      <text x="262" y="268" font-size="8.8" font-weight="700" fill="#dc2626">EN → GND (OBRIGATÓRIO!)</text>

      <!-- Channels C0..C7 out to Faders -->
      <line x1="408" y1="138" x2="436" y2="138" stroke="#d97706" stroke-width="2.2"/>
      <polygon points="438,138 430,134 430,142" fill="#d97706"/>

      <!-- 8 Slide Faders Bank Box -->
      <rect x="438" y="22" width="292" height="264" rx="5" fill="#f8fafc" stroke="#ea580c" stroke-width="1.5"/>
      <rect x="438" y="22" width="292" height="24" rx="4" fill="#fff7ed"/>
      <text x="584" y="38" text-anchor="middle" font-size="9.2" font-weight="700" fill="#9a3412">8× SLIDE FADERS LINEARES B10K (MODO CATCH/PICKUP)</text>

      <!-- Top +3.3V bus across all 8 faders -->
      <line x1="458" y1="62" x2="710" y2="62" stroke="#dc2626" stroke-width="2"/>
      <text x="458" y="56" font-size="8" font-weight="700" fill="#dc2626">Terminal 3 (Topo de todos os 8 Faders) → +3.3V</text>

      <!-- Bottom GND bus across all 8 faders -->
      <line x1="458" y1="186" x2="710" y2="186" stroke="#0f172a" stroke-width="2"/>
      <text x="458" y="200" font-size="8" font-weight="700" fill="#0f172a">Terminal 1 (Base de todos os 8 Faders) → GND</text>

      <!-- 8 Fader graphics -->
      ${[
        { ch: 'C0', fn: 'CUT', y: 112 },
        { ch: 'C1', fn: 'RES', y: 132 },
        { ch: 'C2', fn: 'ENV', y: 100 },
        { ch: 'C3', fn: 'MIX', y: 120 },
        { ch: 'C4', fn: 'ATK', y: 138 },
        { ch: 'C5', fn: 'DEC', y: 124 },
        { ch: 'C6', fn: 'SUS', y: 106 },
        { ch: 'C7', fn: 'REL', y: 136 },
      ].map((f, idx) => {
        const x = 468 + idx * 33;
        return `
          <line x1="${x}" y1="62" x2="${x}" y2="186" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
          <rect x="${x - 8}" y="${f.y}" width="16" height="10" rx="2" fill="#f59e0b" stroke="#78350f" stroke-width="1"/>
          <text x="${x}" y="79" text-anchor="middle" font-size="7.5" font-weight="700" fill="#c2410c">${f.ch}</text>
          <text x="${x}" y="176" text-anchor="middle" font-size="7.5" font-weight="700" fill="#0f172a">${f.fn}</text>
        `;
      }).join('')}

      <!-- Wiper & Expansion Note -->
      <rect x="452" y="210" width="264" height="64" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
      <text x="462" y="226" font-size="8.2" font-weight="700" fill="#0f172a">● Terminal 2 (Wiper Central) de F1..F8 → Canais C0..C7</text>
      <text x="462" y="241" font-size="8" fill="#0f766e">● F5..F8 (ATK/DEC/SUS/REL) alternam ENV-1 ↔ ENV-2</text>
      <text x="462" y="255" font-size="8" fill="#475569">● Canais C8..C15 do CD74HC4067 ficam 100% LIVRES</text>
      <text x="462" y="268" font-size="7.6" fill="#64748b">  para expansão futura (LFO, HPF, X-Mod) sem mudar a placa!</text>
    </svg>
    <div class="caption">
      <strong>Figura 5:</strong> Leitura multiplexada em 12 bits (<code>0..4095</code>) dos 8 faders <code>B10K</code> pelo <code>CD74HC4067</code> usando apenas 1 entrada analógica (<code>Pino 14 / A0</code>) e 4 pinos de seleção (<code>Pinos 2..5</code>).
    </div>
  </div>

  <div class="alert-box">
    <div class="alert-title">Pontos Críticos de Segurança Elétrica na Montagem (Leia Antes de Ligar o USB!)</div>
    <ul>
      <li><strong>Regra Absoluta de +3.3V:</strong> A Teensy 4.1 <strong>NÃO</strong> é tolerante a 5V em nenhum pino digital ou analógico. Alimente <code>6N138</code>, <code>PCM5102A</code>, <code>ILI9341</code>, <code>MCP23017</code>, <code>CD74HC4067</code> e o topo dos 8 faders exclusivamente no barramento <strong>+3.3V</strong>. Nunca ligue o pino <code>VIN (5V)</code> ao barramento positivo!</li>
      <li><strong>MCP23017 Pino 18 (RESET) &amp; A0..A2:</strong> O pino <code>18 (RESET)</code> do <code>MCP23017</code> <strong>DEVE</strong> ser ligado ao <code>+3.3V</code> (se ficar solto ou em GND, o chip não responde no I2C). Os pinos <code>15, 16, 17 (A0, A1, A2)</code> devem ir ao <code>GND</code> para fixar o endereço <code>0x20</code>.</li>
      <li><strong>CD74HC4067 Pino EN (Enable):</strong> O pino <code>EN</code> é ativo em nível baixo e <strong>DEVE</strong> ser aterrado no <code>GND</code>; se ficar solto, todas as leituras dos 8 faders ficam zeradas/flutuantes.</li>
      <li><strong>Pull-Ups I2C Obrigatórios:</strong> Coloque dois resistores de <code>4.7 kΩ</code> — um de <code>SDA (Pino 18)</code> para <code>+3.3V</code> e outro de <code>SCL (Pino 19)</code> para <code>+3.3V</code> — para comunicação limpa a 400 kHz no cabo modular <code>JST-XH</code>.</li>
      <li><strong>Isolamento MIDI &amp; Diodo 1N4148:</strong> Mantenha o <code>SLEEVE</code> do Jack P2 MIDI desconectado (NC) e confira o <code>1N4148</code> com a faixa (Cátodo) no Pino 2 e Ânodo no Pino 3 do <code>6N138</code>.</li>
      <li><strong>PLL Interno do DAC PCM5102A:</strong> Aterre o pino <code>SCK</code> da placa roxa no <code>GND</code> (sem isso o DAC fica mudo).</li>
    </ul>
  </div>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo)</span>
    <span>Página 5 de 8</span>
  </div>
</div>

<!-- ======================================================================= -->
<!-- PÁGINA 6: NETLIST COMPLETA DE CONFERÊNCIA (PASSOS 01 A 17)              -->
<!-- ======================================================================= -->
<div class="page">
  <h2>3. Tabela Ponto-a-Ponto de Fiação (Netlist Completa de Conferência)</h2>
  <p>
    Siga a sequência numerada abaixo na bancada, marcando cada ligação após conferência visual ou teste de continuidade com multímetro. Os <strong>Passos 01 a 17</strong> montam a Placa-Mãe (Protoboard 1); os <strong>Passos 18 a 28</strong> (Página 7) adicionam o Painel Modular I2C e os 8 Faders (Protoboard 2).
  </p>

  <table>
    <thead>
      <tr>
        <th style="width: 38px;">Passo</th>
        <th style="width: 148px;">Origem (Módulo / Pino)</th>
        <th style="width: 175px;">Destino (Módulo / Pino)</th>
        <th>Função do Sinal</th>
        <th class="chk">OK</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>01</strong></td><td>Teensy 4.1 → <strong>Pino 3.3V</strong></td><td>Barramento Positivo (<strong>+3.3V</strong>)</td><td>Alimentação lógica 3.3V (NÃO usar 5V / VIN!)</td><td class="chk">☐</td></tr>
      <tr><td><strong>02</strong></td><td>Teensy 4.1 → <strong>Pino GND</strong></td><td>Barramento Negativo (<strong>GND</strong>)</td><td>Referência comum de terra (Estrela)</td><td class="chk">☐</td></tr>
      <tr><td><strong>03</strong></td><td>Jack P2 MIDI → <strong>Ring (Anel)</strong></td><td>Resistor <strong>220 Ω</strong> → Pino 2 do <code>6N138</code></td><td>Entrada de corrente MIDI (DIN Pino 4 Type-A)</td><td class="chk">☐</td></tr>
      <tr><td><strong>04</strong></td><td>Jack P2 MIDI → <strong>Tip (Ponta)</strong></td><td>Direto no <strong>Pino 3</strong> do <code>6N138</code></td><td>Retorno de dados MIDI (DIN Pino 5 Type-A)</td><td class="chk">☐</td></tr>
      <tr><td><strong>05</strong></td><td>Diodo <strong>1N4148</strong> (Proteção)</td><td><strong>Ânodo</strong> no Pino 3 / <strong>Cátodo</strong> (faixa) no Pino 2</td><td>Protege o LED interno contra inversão</td><td class="chk">☐</td></tr>
      <tr><td><strong>06</strong></td><td><code>6N138</code> → <strong>Pino 8 (VCC)</strong></td><td>Barramento <strong>+3.3V</strong> (+ Cap <code>100 nF</code> p/ GND)</td><td>Alimentação da saída do optoacoplador</td><td class="chk">☐</td></tr>
      <tr><td><strong>07</strong></td><td><code>6N138</code> → <strong>Pino 5 (GND)</strong></td><td>Barramento <strong>GND</strong></td><td>Terra do estágio de saída do <code>6N138</code></td><td class="chk">☐</td></tr>
      <tr><td><strong>08</strong></td><td><code>6N138</code> → <strong>Pino 7 (Vb)</strong></td><td>Resistor <strong>4.7 kΩ</strong> → Barramento <strong>GND</strong></td><td>Acelera borda de subida @ 31.250 bps</td><td class="chk">☐</td></tr>
      <tr><td><strong>09</strong></td><td><code>6N138</code> → <strong>Pino 6 (Vo)</strong></td><td>Teensy → <strong>Pino 0 (RX1)</strong> + <code>470 Ω</code> p/ +3.3V</td><td>Dados MIDI recebidos na UART <code>Serial1</code></td><td class="chk">☐</td></tr>
      <tr><td><strong>10</strong></td><td>Teensy → <strong>Pino 21 (BCLK1)</strong></td><td>DAC PCM5102A → <strong>Pino BCK</strong></td><td>Bit Clock I2S (2.8224 MHz)</td><td class="chk">☐</td></tr>
      <tr><td><strong>11</strong></td><td>Teensy → <strong>Pino 20 (LRCLK1)</strong></td><td>DAC PCM5102A → <strong>Pino LRCK</strong></td><td>Word Select Left/Right (44.1 kHz)</td><td class="chk">☐</td></tr>
      <tr><td><strong>12</strong></td><td>Teensy → <strong>Pino 7 (OUT1A)</strong></td><td>DAC PCM5102A → <strong>Pino DIN</strong></td><td>Áudio Digital Estéreo 32-bit</td><td class="chk">☐</td></tr>
      <tr><td><strong>13</strong></td><td>DAC → <strong>VIN / GND / SCK</strong></td><td><strong>VIN→+3.3V · GND→GND · SCK→GND</strong></td><td>Energia do DAC e ativação do PLL interno</td><td class="chk">☐</td></tr>
      <tr><td><strong>14</strong></td><td>Teensy → <strong>Pino 10 (CS)</strong></td><td>Display ILI9341 → <strong>Pino 3 (CS)</strong></td><td>Chip Select SPI0 da tela</td><td class="chk">☐</td></tr>
      <tr><td><strong>15</strong></td><td>Teensy → <strong>Pino 8 (RST)</strong></td><td>Display ILI9341 → <strong>Pino 4 (RESET)</strong></td><td>Reset de hardware da tela</td><td class="chk">☐</td></tr>
      <tr><td><strong>16</strong></td><td>Teensy → <strong>Pino 9 (DC)</strong></td><td>Display ILI9341 → <strong>Pino 5 (DC/RS)</strong></td><td>Comutação Data/Command da tela</td><td class="chk">☐</td></tr>
      <tr><td><strong>17</strong></td><td>Teensy → <strong>Pinos 11, 13, 12</strong></td><td>ILI9341 → <strong>SDI=11, SCK=13, SDO=12</strong></td><td>Barramento SPI0 (P1 VCC e P8 LED → +3.3V; P2 → GND)</td><td class="chk">☐</td></tr>
    </tbody>
  </table>

  <div class="info-box">
    <strong>Ponto de Teste Intermediário (Recomendado!):</strong> Ao concluir o <strong>Passo 17</strong>, você já pode ligar a Teensy 4.1 no USB, gravar o firmware e testar som no DAC + tela ILI9341 + teclado Launchkey MK4 via MIDI antes mesmo de ligar a Protoboard 2!
  </div>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo)</span>
    <span>Página 6 de 8</span>
  </div>
</div>

<!-- ======================================================================= -->
<!-- PÁGINA 7: NETLIST (PASSOS 18–28) + PROTOBOARD 1 (PLACA-MÃE 830 PTS)     -->
<!-- ======================================================================= -->
<div class="page">
  <h3>3.1 Continuação da Netlist — Painel Modular I2C &amp; Banco de 8 Faders (Passos 18 a 28)</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 38px;">Passo</th>
        <th style="width: 148px;">Origem (Módulo / Pino)</th>
        <th style="width: 175px;">Destino (Módulo / Pino)</th>
        <th>Função do Sinal</th>
        <th class="chk">OK</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>18</strong></td><td>Teensy → <strong>Pinos 18, 19</strong></td><td><code>MCP23017</code> → <strong>P13(SDA), P12(SCL)</strong></td><td>Barramento I2C 400kHz via Chicote <code>JST-XH 5P</code></td><td class="chk">☐</td></tr>
      <tr><td><strong>19</strong></td><td>Resistores <strong>R4, R5 (4.7 kΩ)</strong></td><td><strong>SDA → +3.3V</strong> e <strong>SCL → +3.3V</strong></td><td>Pull-ups obrigatórios do barramento I2C</td><td class="chk">☐</td></tr>
      <tr><td><strong>20</strong></td><td>Teensy → <strong>Pino 22 (INT)</strong></td><td><code>MCP23017</code> → <strong>Pino 20 (INTA)</strong></td><td>Sinalização rápida de evento dos encoders</td><td class="chk">☐</td></tr>
      <tr><td><strong>21</strong></td><td><code>MCP23017</code> → <strong>Energia/Addr</strong></td><td><strong>P9(VDD) &amp; P18(RESET)→+3.3V</strong> | <strong>P10,15,16,17→GND</strong></td><td>Liga o CI no endereço <code>0x20</code> (+ Cap <code>C2 100nF</code>)</td><td class="chk">☐</td></tr>
      <tr><td><strong>22</strong></td><td><code>MCP23017</code> → <strong>P21–26 (GPA0..5)</strong></td><td><strong>ENC1</strong> (A=P21, B=P22, SW=P23) · <strong>ENC2</strong> (P24..26)</td><td>2× Encoders EC11 (comuns ligados ao GND)</td><td class="chk">☐</td></tr>
      <tr><td><strong>23</strong></td><td><code>MCP23017</code> → <strong>P27–28 (GPA6..7)</strong></td><td><strong>R6(330Ω)→LED1(ENV2)</strong> · <strong>R7(330Ω)→LED2(CMP)</strong></td><td>LEDs de status do painel frontal (Cátodos→GND)</td><td class="chk">☐</td></tr>
      <tr><td><strong>24</strong></td><td><code>MCP23017</code> → <strong>P1–P8 (GPB0..7)</strong></td><td><strong>8× Botões</strong> (VCO,VCF,ENV,MOD,PATCH,SYS,CMP,ENV1/2)</td><td>Acesso direto às 6 seções (outro pino → GND)</td><td class="chk">☐</td></tr>
      <tr><td><strong>25</strong></td><td>Teensy → <strong>Pino 14 (A0)</strong></td><td><code>CD74HC4067</code> → <strong>Pino SIG</strong></td><td>Leitura analógica 12-bit via Chicote <code>JST-XH 7P</code></td><td class="chk">☐</td></tr>
      <tr><td><strong>26</strong></td><td>Teensy → <strong>Pinos 2, 3, 4, 5</strong></td><td><code>CD74HC4067</code> → <strong>S0=2, S1=3, S2=4, S3=5</strong></td><td>Seleção binária dos 16 canais do mux</td><td class="chk">☐</td></tr>
      <tr><td><strong>27</strong></td><td><code>CD74HC4067</code> → <strong>Energia/EN</strong></td><td><strong>VCC→+3.3V</strong> (+ <code>C3 100nF</code>) | <strong>GND &amp; EN → GND</strong></td><td>Habilita o mux analógico (EN ativo em baixo!)</td><td class="chk">☐</td></tr>
      <tr><td><strong>28</strong></td><td><strong>8× Faders B10K</strong> (F1..F8)</td><td><strong>Pino 1→GND · Pino 3→+3.3V · Pino 2→C0..C7</strong></td><td>CUT, RES, ENV, MIX, ATK, DEC, SUS, REL (+ MicroSD)</td><td class="chk">☐</td></tr>
    </tbody>
  </table>

  <h2>4. Layout Físico de Ligação em 2 Protoboards (830 Pontos)</h2>
  <p>
    Divida o protótipo em <strong>duas protoboards de 830 pontos</strong> espelhando exatamente como o sintetizador ficará na caixa impressa em 3D: a <strong>Protoboard 1 (Placa-Mãe)</strong> concentra a Teensy 4.1 e as conexões traseiras (USB, MIDI, Áudio P2), enquanto a <strong>Protoboard 2 (Painel Frontal)</strong> abriga o MCP23017, encoders, botões e faders.
  </p>

  <div class="diagram-card">
    <svg viewBox="0 0 740 250" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
      <!-- Zone Labels -->
      <text x="112" y="13" text-anchor="middle" font-size="8.4" font-weight="700" fill="#0f766e">ZONA A · MIDI (Cols 2–13)</text>
      <text x="355" y="13" text-anchor="middle" font-size="8.4" font-weight="700" fill="#16325b">ZONA B · TEENSY 4.1 (Cols 20–43 · Col 1 à Esq.)</text>
      <text x="612" y="13" text-anchor="middle" font-size="8.4" font-weight="700" fill="#6d28d9">ZONA C · DAC (Cols 48–53)</text>

      <!-- Protoboard 1 Frame -->
      <rect x="14" y="18" width="712" height="150" rx="6" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
      <!-- Top rails (MB-102 real: + outer, - inner next to row j) -->
      <line x1="22" y1="27" x2="718" y2="27" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="22" y1="35" x2="718" y2="35" stroke="#1e293b" stroke-width="1.8"/>
      <text x="24" y="25" font-size="7" font-weight="700" fill="#dc2626">+3V3 (Verm.)</text>
      <text x="24" y="43" font-size="7" font-weight="700" fill="#0f172a">GND (Azul)</text>
      <!-- Row orientation badges on right margin -->
      <text x="716" y="54" text-anchor="end" font-size="7.2" font-weight="700" fill="#16325b">Fil. j–i–h–g–f (Cima)</text>
      <text x="716" y="140" text-anchor="end" font-size="7.2" font-weight="700" fill="#16325b">Fil. e–d–c–b–a (Baixo)</text>

      <!-- Bottom rails (MB-102 real: + inner next to row a, - outer) -->
      <line x1="22" y1="152" x2="718" y2="152" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="22" y1="160" x2="718" y2="160" stroke="#1e293b" stroke-width="1.8"/>
      <text x="24" y="150" font-size="7" font-weight="700" fill="#dc2626">+3V3 (Verm.)</text>
      <text x="24" y="166" font-size="7" font-weight="700" fill="#0f172a">GND (Azul)</text>

      <!-- Center channel -->
      <rect x="22" y="88" width="696" height="9" fill="#e2e8f0"/>
      <text x="30" y="95" font-size="7.2" fill="#64748b">Canal Central (f ↑ | ↓ e)</text>

      <!-- ZONA A: Jack P2 + 6N138 (Cols 10..13, Fil. f top / Fil. e bottom) -->
      <rect x="30" y="102" width="54" height="36" rx="3" fill="#ecfdf5" stroke="#0f766e" stroke-width="1.2"/>
      <text x="57" y="116" text-anchor="middle" font-size="8" font-weight="700" fill="#0f766e">J1 P2</text>
      <text x="57" y="126" text-anchor="middle" font-size="7" fill="#334155">R / T</text>
      <text x="57" y="135" text-anchor="middle" font-size="6.8" fill="#64748b">SLV:NC</text>

      <rect x="116" y="72" width="76" height="40" rx="3" fill="#1e293b" stroke="#0f172a" stroke-width="1.2"/>
      <text x="154" y="95" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffffff">6N138</text>
      <text x="122" y="82" font-size="6.8" fill="#fde047">f: 8  7  6  5</text>
      <text x="122" y="108" font-size="6.8" fill="#6ee7b7">e: 1  2  3  4</text>
      <text x="114" y="64" font-size="7" font-weight="700" fill="#b45309">C1 100n  4k7  470</text>
      <rect x="92" y="114" width="22" height="10" rx="1.5" fill="#d1fae5" stroke="#0f766e"/>
      <text x="103" y="122" text-anchor="middle" font-size="6.8" font-weight="700" fill="#065f46">220</text>
      <text x="132" y="127" font-size="7" font-weight="700" fill="#0f766e">D1 1N4148 (Col 11–12)</text>

      <!-- ZONA B: TEENSY 4.1 (Cols 20..43 · Top Row g / Bottom Row c) -->
      <rect x="220" y="60" width="266" height="66" rx="4" fill="#0f294a" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="210" y="80" width="12" height="24" rx="2" fill="#94a3b8" stroke="#334155"/>
      <text x="353" y="91" text-anchor="middle" font-size="9.4" font-weight="700" fill="#ffffff">PJRC TEENSY 4.1 (Cols 20–43)</text>
      <text x="353" y="102" text-anchor="middle" font-size="7.1" fill="#93c5fd">Cima = Fileira g (h,i,j livres) · Baixo = Fileira c (a,b livres)</text>
      <!-- Top Pins (Row g) -->
      <text x="225" y="72" font-size="7.2" font-weight="700" fill="#fca5a5">5V</text>
      <text x="242" y="72" font-size="7.2" fill="#e2e8f0">G</text>
      <text x="254" y="72" font-size="7.2" font-weight="700" fill="#fca5a5">3V</text>
      <text x="272" y="72" font-size="7.2" font-weight="700" fill="#5eead4">22</text>
      <text x="288" y="72" font-size="7.2" font-weight="700" fill="#93c5fd">21</text>
      <text x="304" y="72" font-size="7.2" font-weight="700" fill="#93c5fd">20</text>
      <text x="320" y="72" font-size="7.2" font-weight="700" fill="#fde047">19</text>
      <text x="336" y="72" font-size="7.2" font-weight="700" fill="#fde047">18</text>
      <text x="354" y="72" font-size="7" fill="#64748b">···</text>
      <text x="371" y="72" font-size="7.2" font-weight="700" fill="#fdba74">14</text>
      <text x="390" y="72" font-size="7.2" font-weight="700" fill="#93c5fd">13</text>
      <text x="408" y="72" font-size="7" fill="#64748b">G ··· 33</text>

      <!-- Bottom Pins (Row c) -->
      <text x="226" y="119" font-size="7.2" fill="#e2e8f0">G</text>
      <text x="240" y="119" font-size="7.2" font-weight="700" fill="#6ee7b7">0</text>
      <text x="252" y="119" font-size="7.2" fill="#cbd5e1">1</text>
      <text x="264" y="119" font-size="7.2" font-weight="700" fill="#fdba74">2  3  4  5</text>
      <text x="313" y="119" font-size="7.2" fill="#cbd5e1">6</text>
      <text x="326" y="119" font-size="7.2" font-weight="700" fill="#93c5fd">7</text>
      <text x="339" y="119" font-size="7.2" font-weight="700" fill="#fda4af">8</text>
      <text x="352" y="119" font-size="7.2" font-weight="700" fill="#fda4af">9</text>
      <text x="364" y="119" font-size="7.2" font-weight="700" fill="#fda4af">10</text>
      <text x="379" y="119" font-size="7.2" font-weight="700" fill="#fda4af">11</text>
      <text x="394" y="119" font-size="7.2" font-weight="700" fill="#fda4af">12</text>
      <text x="411" y="119" font-size="7.2" font-weight="700" fill="#fca5a5">3V</text>

      <!-- ZONA C: DAC GY-PCM5102A (Cols 48..53, Fileira f) -->
      <rect x="530" y="62" width="142" height="58" rx="4" fill="#faf5ff" stroke="#6d28d9" stroke-width="1.5"/>
      <text x="601" y="112" text-anchor="middle" font-size="8.2" font-weight="700" fill="#5b21b6">DAC PCM5102A (Fil. f)</text>
      <text x="540" y="78" font-size="7.2" font-weight="700" fill="#0f172a">SCK</text>
      <text x="564" y="92" font-size="7.2" font-weight="700" fill="#2563eb">BCK</text>
      <text x="587" y="78" font-size="7.2" font-weight="700" fill="#2563eb">DIN</text>
      <text x="609" y="92" font-size="7.2" font-weight="700" fill="#2563eb">LRCK</text>
      <text x="634" y="78" font-size="7.2" font-weight="700" fill="#0f172a">GND</text>
      <text x="654" y="92" font-size="7.2" font-weight="700" fill="#dc2626">VIN</text>

      <!-- Outgoing Modular Harness Badges + TFT Display below -->
      <rect x="20" y="180" width="212" height="56" rx="4" fill="#f0fdfa" stroke="#0d9488" stroke-width="1.4"/>
      <text x="126" y="196" text-anchor="middle" font-size="8.3" font-weight="700" fill="#0f766e">SAÍDA CN1 (JST-XH 5P) → PROTOBOARD 2</text>
      <text x="126" y="211" text-anchor="middle" font-size="7.8" fill="#0f172a">Pinos 18(SDA), 19(SCL), 22(INT), +3.3V, GND</text>
      <text x="126" y="224" text-anchor="middle" font-size="7.3" fill="#475569">(Cols 28, 27, 24 na Fileira g — furos h/i/j!)</text>

      <rect x="248" y="180" width="224" height="56" rx="4" fill="#fef2f2" stroke="#b91c1c" stroke-width="1.4"/>
      <text x="360" y="196" text-anchor="middle" font-size="8.3" font-weight="700" fill="#991b1b">ZONA D · DISPLAY TFT 2.8&quot; ILI9341</text>
      <text x="360" y="211" text-anchor="middle" font-size="7.8" fill="#0f172a">CS=10(C31c), RST=8(C29c), DC=9(C30c),</text>
      <text x="360" y="224" text-anchor="middle" font-size="7.4" fill="#475569">SDI=11(C32c), SDO=12(C33c), SCK=13(C33g!)</text>

      <rect x="488" y="180" width="238" height="56" rx="4" fill="#fff7ed" stroke="#ea580c" stroke-width="1.4"/>
      <text x="607" y="196" text-anchor="middle" font-size="8.3" font-weight="700" fill="#9a3412">SAÍDA CN2 (JST-XH 7P) → PROTOBOARD 2</text>
      <text x="607" y="211" text-anchor="middle" font-size="7.8" fill="#0f172a">Pino 14(A0/SIG), Pinos 2..5(S0..S3), +3.3V, GND</text>
      <text x="607" y="224" text-anchor="middle" font-size="7.3" fill="#475569">(Pin 14 Col 32 Fil. g [h/i/j]; Pinos 2..5 Cols 23–26 Fil. c)</text>
    </svg>
    <div class="caption">
      <strong>Figura 6 (CORRIGIDA p/ MB-102 Real):</strong> Com a Coluna 1 à esquerda, as fileiras <code>j–i–h–g–f</code> ficam <strong>acima</strong> do canal central e <code>e–d–c–b–a</code> ficam <strong>abaixo</strong>. Assim, a Teensy 4.1 (Cols 20–43) encaixa na <strong>Fileira g</strong> em cima (<code>5V, G, 3V, 22, 21, 20, 19, 18, 14, 13</code> com <code>h/i/j</code> livres) e na <strong>Fileira c</strong> embaixo (<code>G, 0..12, 3V</code> com <code>a/b</code> livres).
    </div>
  </div>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo · Rev 3.1)</span>
    <span>Página 7 de 8</span>
  </div>
</div>

<!-- ======================================================================= -->
<!-- PÁGINA 8: PROTOBOARD 2 (PAINEL MODULAR) + COORDENADAS + CHECKLIST FINAL -->
<!-- ======================================================================= -->
<div class="page">
  <h3>4.1 Layout Físico na Protoboard 2 — Painel Modular Frontal (830 Pontos)</h3>
  <div class="diagram-card">
    <svg viewBox="0 0 740 198" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
      <text x="200" y="13" text-anchor="middle" font-size="8.6" font-weight="700" fill="#0f766e">ZONA E · PAINEL I2C MCP23017 (Cols 8–32)</text>
      <text x="556" y="13" text-anchor="middle" font-size="8.6" font-weight="700" fill="#c2410c">ZONA F · MUX CD74HC4067 + 8 FADERS B10K (Cols 40–60)</text>

      <!-- Protoboard 2 Frame -->
      <rect x="14" y="18" width="712" height="166" rx="6" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
      <line x1="22" y1="27" x2="718" y2="27" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="22" y1="35" x2="718" y2="35" stroke="#1e293b" stroke-width="1.8"/>
      <text x="24" y="25" font-size="7" font-weight="700" fill="#dc2626">+3V3 (via CN1/CN2)</text>
      <text x="24" y="43" font-size="7" font-weight="700" fill="#0f172a">GND Comum</text>

      <line x1="22" y1="168" x2="718" y2="168" stroke="#dc2626" stroke-width="1.8"/>
      <line x1="22" y1="176" x2="718" y2="176" stroke="#1e293b" stroke-width="1.8"/>
      <rect x="22" y="92" width="696" height="9" fill="#e2e8f0"/>

      <!-- IC2 MCP23017 DIP-28 (Notch Left, Fil. f: 28..15 Top, Fil. e: 1..14 Bottom) -->
      <rect x="34" y="72" width="238" height="50" rx="4" fill="#134e4a" stroke="#0f172a" stroke-width="1.4"/>
      <path d="M 34 91 A 6 6 0 0 1 34 103" fill="#f8fafc"/>
      <text x="155" y="100" text-anchor="middle" font-size="8.6" font-weight="700" fill="#ffffff">IC2: MCP23017 (DIP-28 · Chanfro à Esq.)</text>
      <text x="40" y="83" font-size="6.2" fill="#fde047">f: 28(A7)···21(A0) 20(INT) 18(RST→3V3) 17..15→GND</text>
      <text x="40" y="116" font-size="6.5" fill="#99f6e4">e: 1(B0) ··· 8(B7)  9(VDD) 10(GND)  12(SCL)  13(SDA)</text>

      <!-- Pull-ups + Encoders + Buttons callout -->
      <rect x="34" y="46" width="238" height="20" rx="3" fill="#ffffff" stroke="#0f766e"/>
      <text x="153" y="59" text-anchor="middle" font-size="7.4" font-weight="700" fill="#0f766e">Fil. g–j: 2× EC11 (P21–26) + 2× LED 330Ω (P27–28)</text>
      <rect x="34" y="128" width="238" height="30" rx="3" fill="#ffffff" stroke="#16325b"/>
      <text x="153" y="141" text-anchor="middle" font-size="7.4" font-weight="700" fill="#16325b">Fil. a–d: 8× Botões Tácteis em P1–P8 (outro lado → GND)</text>
      <text x="153" y="153" text-anchor="middle" font-size="7" fill="#b45309">R4/R5 (4.7kΩ) em P12/P13 → +3.3V · C2 (100nF) P9–P10</text>

      <!-- CN1 Badge -->
      <rect x="282" y="76" width="84" height="42" rx="4" fill="#f0fdfa" stroke="#0d9488" stroke-width="1.3"/>
      <text x="324" y="92" text-anchor="middle" font-size="7.6" font-weight="700" fill="#0f766e">CN1 (5P)</text>
      <text x="324" y="104" text-anchor="middle" font-size="7" fill="#334155">Vem da PB1</text>
      <text x="324" y="113" text-anchor="middle" font-size="6.8" fill="#0f766e">3V3,G,SDA,SCL,INT</text>

      <!-- IC3 CD74HC4067 Module -->
      <rect x="394" y="64" width="136" height="66" rx="4" fill="#7c2d12" stroke="#0f172a" stroke-width="1.4"/>
      <text x="462" y="84" text-anchor="middle" font-size="8.6" font-weight="700" fill="#ffffff">IC3: CD74HC4067</text>
      <text x="462" y="98" text-anchor="middle" font-size="7.2" fill="#fed7aa">SIG→14 · S0..3→2..5</text>
      <text x="462" y="110" text-anchor="middle" font-size="7.2" font-weight="700" fill="#fde047">EN → GND! · C3 100nF</text>
      <text x="462" y="122" text-anchor="middle" font-size="7" fill="#fdba74">C0..C7 → F1..F8</text>

      <!-- 8 Faders External Bank -->
      <rect x="546" y="48" width="166" height="110" rx="4" fill="#fff7ed" stroke="#ea580c" stroke-width="1.4"/>
      <text x="629" y="63" text-anchor="middle" font-size="8" font-weight="700" fill="#9a3412">8× SLIDE FADERS B10K</text>
      <text x="629" y="76" text-anchor="middle" font-size="7.3" fill="#0f172a">F1(C0): CUTOFF · F2(C1): RESO</text>
      <text x="629" y="89" text-anchor="middle" font-size="7.3" fill="#0f172a">F3(C2): ENV MOD · F4(C3): MIX</text>
      <text x="629" y="102" text-anchor="middle" font-size="7.3" fill="#0f172a">F5(C4): ATTACK · F6(C5): DECAY</text>
      <text x="629" y="115" text-anchor="middle" font-size="7.3" fill="#0f172a">F7(C6): SUSTAIN · F8(C7): REL</text>
      <text x="629" y="132" text-anchor="middle" font-size="7" font-weight="700" fill="#dc2626">P3→+3.3V · P1→GND · P2→C0..C7</text>
      <text x="629" y="146" text-anchor="middle" font-size="6.9" fill="#0f766e">CN2 (JST-XH 7P) liga IC3 à PB1</text>
    </svg>
    <div class="caption">
      <strong>Figura 7 (MB-102 Real):</strong> Protoboard 2 — Painel Modular Frontal (Col 1 à esquerda: <code>j–f</code> em cima, <code>e–a</code> embaixo). Ao migrar para a caixa 3D, parafuse faders, encoders, botões e tela na tampa e reconecte <code>CN1 (5P)</code> e <code>CN2 (7P)</code>.
    </div>
  </div>

  <h3>4.2 Mapa Resumido de Coordenadas Exatas (Sua Protoboard MB-102 · Col 1 à Esquerda)</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 68px;">Zona</th>
        <th style="width: 126px;">Módulo / CI</th>
        <th style="width: 112px;">Posição Real</th>
        <th>Orientação Física Exata (Fileiras j–f Cima · e–a Baixo)</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>PB1 · A</strong></td><td><code>6N138</code> + Jack P2</td><td>Cols 2–13 · Fil. <strong>f/e</strong></td><td>Chanfro à esquerda: <strong>Fil. f</strong> (cima) = <code>8–7–6–5</code> (Cols 10–13); <strong>Fil. e</strong> (baixo) = <code>1–2–3–4</code>. <code>D1</code> faixa na Col 11.</td></tr>
      <tr><td><strong>PB1 · B</strong></td><td><strong>PJRC Teensy 4.1</strong></td><td>Cols 20–43 · Fil. <strong>g/c</strong></td><td>USB à esquerda. <strong>Fil. g</strong> (<code>h,i,j</code> livres): <code>5V</code>=Col 20 (LIVRE!), <code>3V</code>=Col 22, <code>22/21/20/19/18</code>=Cols 24–28, <code>14(A0)</code>=Col 32, <strong><code>13(SCK)</code>=Col 33</strong>. <strong>Fil. c</strong> (<code>a,b</code> livres): <code>G</code>=Col 20, <code>0(RX1)</code>=Col 21, <code>2..5</code>=Cols 23–26, <code>7</code>=Col 28, <code>8..12</code>=Cols 29–33, <code>3V</code>=Col 34.</td></tr>
      <tr><td><strong>PB1 · C</strong></td><td><code>GY-PCM5102A</code></td><td>Cols 48–53 · Fil. <strong>f</strong></td><td>Furos <code>g–j</code> livres p/ jumpers: <code>SCK→GND</code>, <code>BCK→21(C25g)</code>, <code>DIN→7(C28c)</code>, <code>LRCK→20(C26g)</code>, <code>GND→GND</code>, <code>VIN→+3.3V</code>.</td></tr>
      <tr><td><strong>PB2 · E</strong></td><td><code>MCP23017</code> DIP-28</td><td>Cols 8–21 · Fil. <strong>f/e</strong></td><td>Chanfro à esquerda: <strong>Fil. f</strong> (cima) = <code>P28..P15</code>; <strong>Fil. e</strong> (baixo) = <code>P1..P14</code>. <strong>Pino 18 (RESET) → +3.3V!</strong></td></tr>
      <tr><td><strong>PB2 · F</strong></td><td><code>CD74HC4067</code></td><td>Cols 40–51 · Fil. <strong>g/c</strong></td><td><strong>Pino EN → GND!</strong> <code>C0..C7</code> recebem os wipers centrais dos 8 Faders <code>B10K</code>.</td></tr>
    </tbody>
  </table>

  <h3>4.3 Conferência Rápida na Bancada Antes de Ligar o USB (Multímetro)</h3>
  <ol class="checklist">
    <li><strong>Barras de Pinos Soldadas &amp; Continuidade:</strong> Nunca ligue a Teensy 4.1 na protoboard apenas encostada sem solda nos pinos (risco de mau contato). Com o USB <strong>desconectado</strong>, confirme que os barramentos <code>+3.3V</code> (vermelho) e <code>GND</code> (azul) são contínuos de ponta a ponta e que <strong>NÃO há curto</strong> entre eles.</li>
    <li><strong>Isolamento do Pino 5V (VIN):</strong> Verifique se o pino <code>5V</code> (<strong>Col 20, Fileira g</strong> — furos <code>h/i/j</code>) da Teensy 4.1 está completamente livre — nenhum componente pode receber 5V!</li>
    <li><strong>Contagem DIP-8 (6N138) &amp; DIP-28 (MCP23017):</strong> Com os chanfros à esquerda, confira <code>6N138</code> (Fil. <code>f</code>: P8=+3.3V, P7=4.7kΩ, P6=RX1+470Ω, P5=GND) e na Etapa 2 o <code>MCP23017</code> (P9 e P18 em +3.3V; P10, P15–17 em GND; pull-ups 4.7 kΩ em P12/P13).</li>
    <li><strong>Display SCK &amp; PLL do DAC:</strong> Confirme continuidade de <code>PCM5102A SCK → GND</code> e confira o fio <code>P7 (SCK)</code> do Display ILI9341 na <strong>Col 33, Fileira g (furos h/i/j = Pino 13)</strong> — e NÃO na Fileira c (que é o Pino 12 / MISO!).</li>
    <li><strong>Teste Progressivo (Etapa 1 → Etapa 2):</strong> Plugue o USB 5V, grave o <code>firmware.hex</code> e valide som no DAC + tela ILI9341 + teclado MIDI (Etapa 1). Depois conecte a Protoboard 2 e confira <code>MCP23017 0x20 OK</code> e <code>CD74HC4067</code> na página <code>[SYS]</code>.</li>
  </ol>

  <div class="footer">
    <span>Esquema Elétrico e Guia de Montagem — Roland Jupiter-8 no Teensy 4.1 (Desktop Completo · Rev 3.1)</span>
    <span>Página 8 de 8</span>
  </div>
</div>

</body>
</html>`;

fs.writeFileSync('/tmp/jp8_schematic_desktop.html', html, 'utf8');
console.log('Wrote /tmp/jp8_schematic_desktop.html (' + html.length + ' bytes)');
