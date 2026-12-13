import React, { useState } from 'react';
import { Cpu, Zap, CheckCircle2, Layers, Cable, Wrench, Box, FileDown, ExternalLink } from 'lucide-react';

export interface NetlistConnection {
  id: string;
  subsystem:
    | 'MIDI_TRS'
    | 'AUDIO_DAC'
    | 'TFT_DISPLAY'
    | 'PANEL_I2C'
    | 'FADER_MUX'
    | 'POWER_CTRL';
  fromComponent: string;
  fromPin: string;
  toComponent: string;
  toPin: string;
  wireColor: string;
  notes: string;
}

export const HARDWARE_NETLIST: NetlistConnection[] = [
  // 1. Alimentação Geral (Barramento 3.3V e GND)
  {
    id: 'PWR-1',
    subsystem: 'POWER_CTRL',
    fromComponent: 'Teensy 4.1 (USB 5V)',
    fromPin: 'Pino 3.3V (Regulador 250mA Max)',
    toComponent: 'Barramento +3.3V Comum',
    toPin: 'PCM5102A, ILI9341, 6N138, MCP23017, CD74HC4067 e 8 Faders',
    wireColor: 'Vermelho',
    notes:
      'Consumo total estimado ~186 mA (seguro dentro dos 250 mA do Teensy 4.1). NUNCA aplicar 5V em nenhum pino da Teensy, do MCP23017 ou dos Faders!',
  },
  {
    id: 'PWR-2',
    subsystem: 'POWER_CTRL',
    fromComponent: 'Teensy 4.1',
    fromPin: 'Pino GND',
    toComponent: 'Barramento GND Comum (Estrela)',
    toPin: 'Linha Negativa (GND)',
    wireColor: 'Preto',
    notes:
      'Terra comum entre Teensy 4.1, PCM5102A (incl. SCK), ILI9341, 6N138 Pino 5, MCP23017 (VSS + A0..A2), CD74HC4067 (GND + EN) e 8 Faders B10K',
  },

  // 2. Circuito MIDI IN TRS 3.5mm (P2 Fêmea -> Optoacoplador 6N138 -> Teensy Pino 0 RX1)
  {
    id: 'MIDI-1',
    subsystem: 'MIDI_TRS',
    fromComponent: 'Jack P2 Fêmea (3.5mm TRS MIDI IN)',
    fromPin: 'Ring (Anel do Meio = DIN Pino 4 Source)',
    toComponent: 'Optoacoplador 6N138',
    toPin: 'Pino 2 (Ânodo LED) via Resistor 220 Ω',
    wireColor: 'Amarelo',
    notes:
      'Padrão Rockboard TRS Tipo-A: corrente de loop MIDI passa pelo resistor de 220 Ω',
  },
  {
    id: 'MIDI-2',
    subsystem: 'MIDI_TRS',
    fromComponent: 'Jack P2 Fêmea (3.5mm TRS MIDI IN)',
    fromPin: 'Tip (Ponta = DIN Pino 5 Sink)',
    toComponent: 'Optoacoplador 6N138',
    toPin: 'Pino 3 (Cátodo LED)',
    wireColor: 'Laranja',
    notes:
      'Ligar também o diodo 1N4148 entre Pino 3 (Ânodo) e Pino 2 (Cátodo) para proteção reversa',
  },
  {
    id: 'MIDI-3',
    subsystem: 'MIDI_TRS',
    fromComponent: 'Jack P2 Fêmea (3.5mm TRS MIDI IN)',
    fromPin: 'Sleeve (Base/Corpo = DIN Pino 2 Shield)',
    toComponent: 'NC (Desconectado / Flutuante)',
    toPin: 'Sem conexão com o GND na entrada MIDI IN',
    wireColor: 'Nenhum',
    notes:
      'Regra oficial MIDI Association: manter o Sleeve desconectado na entrada garante isolamento óptico 100% sem ground loop',
  },
  {
    id: 'MIDI-4',
    subsystem: 'MIDI_TRS',
    fromComponent: 'Optoacoplador 6N138',
    fromPin: 'Pino 6 (Vo - Saída Coletor Aberto)',
    toComponent: 'Teensy 4.1',
    toPin: 'Pino 0 (RX1) + Pull-up 470 Ω p/ +3.3V',
    wireColor: 'Verde',
    notes:
      'Sinal serial MIDI @ 31.250 bps em nível lógico seguro de 3.3V para a Teensy 4.1',
  },
  {
    id: 'MIDI-5',
    subsystem: 'MIDI_TRS',
    fromComponent: 'Optoacoplador 6N138',
    fromPin: 'Pino 7 (Vb) / Pino 8 (VCC) / Pino 5 (GND)',
    toComponent: 'Barramento Teensy 4.1',
    toPin: 'Pino 7 → 4.7kΩ → GND | Pino 8 → +3.3V (c/ 100nF) | Pino 5 → GND',
    wireColor: 'Azul / Preto',
    notes:
      'O resistor de 4.7 kΩ do Pino 7 para o GND acelera o tempo de subida do fotodarlington 6N138',
  },

  // 3. Módulo DAC Estéreo 32-Bit PCM5102A (Placa Roxa GY-PCM5102)
  {
    id: 'DAC-1',
    subsystem: 'AUDIO_DAC',
    fromComponent: 'Teensy 4.1 (I2S1)',
    fromPin: 'Pino 21 (BCLK1)',
    toComponent: 'DAC PCM5102A (Placa Roxa)',
    toPin: 'Pino BCK (Bit Clock)',
    wireColor: 'Ciano',
    notes:
      'Clock de bits I2S (2.8224 MHz) — também alimenta o PLL interno do PCM5102A',
  },
  {
    id: 'DAC-2',
    subsystem: 'AUDIO_DAC',
    fromComponent: 'Teensy 4.1 (I2S1)',
    fromPin: 'Pino 20 (LRCLK1)',
    toComponent: 'DAC PCM5102A (Placa Roxa)',
    toPin: 'Pino LRCK (Word Select 44.1 kHz)',
    wireColor: 'Azul',
    notes: 'Seleciona canal Esquerdo/Direito a 44.100 Hz',
  },
  {
    id: 'DAC-3',
    subsystem: 'AUDIO_DAC',
    fromComponent: 'Teensy 4.1 (I2S1)',
    fromPin: 'Pino 7 (OUT1A)',
    toComponent: 'DAC PCM5102A (Placa Roxa)',
    toPin: 'Pino DIN (Data In)',
    wireColor: 'Branco',
    notes: 'Fluxo de áudio digital estéreo do motor DSP Roland Jupiter-8',
  },
  {
    id: 'DAC-4',
    subsystem: 'AUDIO_DAC',
    fromComponent: 'Barramento Alimentação',
    fromPin: 'GND e +3.3V',
    toComponent: 'DAC PCM5102A (Placa Roxa)',
    toPin: 'SCK → GND | GND → GND | VIN → +3.3V',
    wireColor: 'Preto / Vermelho',
    notes:
      'CRÍTICO: O pino SCK do módulo roxo DEVE ser ligado ao GND para ativar a geração automática de Master Clock interno!',
  },

  // 4. Display LCD TFT 2.8" ILI9341 240x320 SPI (Placa Vermelha)
  {
    id: 'TFT-1',
    subsystem: 'TFT_DISPLAY',
    fromComponent: 'Teensy 4.1 (SPI0)',
    fromPin: 'Pino 10 (CS)',
    toComponent: 'Display TFT 2.8" ILI9341 (Placa Vermelha)',
    toPin: 'Pino 3: CS (Chip Select)',
    wireColor: 'Roxo',
    notes: 'Seleção SPI do controlador gráfico ILI9341',
  },
  {
    id: 'TFT-2',
    subsystem: 'TFT_DISPLAY',
    fromComponent: 'Teensy 4.1',
    fromPin: 'Pino 8 (RST)',
    toComponent: 'Display TFT 2.8" ILI9341 (Placa Vermelha)',
    toPin: 'Pino 4: RESET',
    wireColor: 'Cinza',
    notes: 'Reset de hardware da tela na inicialização',
  },
  {
    id: 'TFT-3',
    subsystem: 'TFT_DISPLAY',
    fromComponent: 'Teensy 4.1',
    fromPin: 'Pino 9 (DC)',
    toComponent: 'Display TFT 2.8" ILI9341 (Placa Vermelha)',
    toPin: 'Pino 5: DC / RS (Data / Command)',
    wireColor: 'Amarelo',
    notes: 'Comutação rápida Comando/Pixel da biblioteca ILI9341_t3',
  },
  {
    id: 'TFT-4',
    subsystem: 'TFT_DISPLAY',
    fromComponent: 'Teensy 4.1 (SPI0)',
    fromPin: 'Pino 11 (MOSI) e Pino 13 (SCK)',
    toComponent: 'Display TFT 2.8" ILI9341 (Placa Vermelha)',
    toPin: 'Pino 6: SDI(MOSI) ← Pino 11 | Pino 7: SCK ← Pino 13',
    wireColor: 'Verde / Azul',
    notes:
      'Barramento SPI de alta velocidade (renderiza curvas IR3109/ADSR, Grade 64 Patches e Osciloscópio)',
  },
  {
    id: 'TFT-5',
    subsystem: 'TFT_DISPLAY',
    fromComponent: 'Barramento +3.3V / GND / Pino 12',
    fromPin: '+3.3V, GND e Pino 12 (MISO)',
    toComponent: 'Display TFT 2.8" ILI9341 (Placa Vermelha)',
    toPin: 'Pino 1 (VCC) → +3.3V | Pino 2 (GND) → GND | Pino 8 (LED) → +3.3V | Pino 9 (SDO) → Pino 12',
    wireColor: 'Vermelho / Preto',
    notes: 'Os pinos 10 a 14 da tela (Touch T_CLK..T_IRQ) ficam desconectados',
  },

  // 5. Painel Modular I2C — MCP23017 (2 Encoders EC11 + 6 Botões Seção + 2 Botões Utilidade + 2 LEDs)
  {
    id: 'PAN-1',
    subsystem: 'PANEL_I2C',
    fromComponent: 'Teensy 4.1 (I2C Wire0)',
    fromPin: 'Pino 18 (SDA0) e Pino 19 (SCL0)',
    toComponent: 'Expansor MCP23017 (DIP-28 @ 0x20)',
    toPin: 'Pino 13 (SDA) ← 18 | Pino 12 (SCL) ← 19 (+ Pull-ups 4.7 kΩ p/ +3.3V)',
    wireColor: 'Verde / Amarelo',
    notes:
      'Cabo modular JST-XH 5 pinos (+3.3V, GND, SDA, SCL, INT) entre a Placa-Mãe e o Painel Frontal 3D @ 400 kHz Fast I2C',
  },
  {
    id: 'PAN-2',
    subsystem: 'PANEL_I2C',
    fromComponent: 'Barramento +3.3V / GND / Pino 22',
    fromPin: '+3.3V, GND e Pino 22 (INT)',
    toComponent: 'Expansor MCP23017 (DIP-28 @ 0x20)',
    toPin: 'Pino 9 (VDD) & Pino 18 (RESET) → +3.3V | Pinos 10,15,16,17 (VSS,A0..A2) → GND | Pino 20 (INTA) → 22',
    wireColor: 'Vermelho / Preto / Roxo',
    notes:
      'CRÍTICO: Pino 18 (RESET) DEVE estar ligado em +3.3V ou o chip fica travado! Capacitor 100nF entre Pino 9 e Pino 10',
  },
  {
    id: 'PAN-3',
    subsystem: 'PANEL_I2C',
    fromComponent: 'MCP23017 Porta A (GPA0..GPA7)',
    fromPin: 'GPA0..GPA5 (Pull-Up Interno) + GPA6..GPA7 (Saídas LED)',
    toComponent: '2× Encoders EC11 + 2× LEDs de Status',
    toPin: 'GPA0..2=ENC1 (PARAM/PUSH) | GPA3..5=ENC2 (VALUE/FINE) | GPA6=LED ENV2 | GPA7=LED COMPARE (330 Ω)',
    wireColor: 'Ciano / Laranja',
    notes:
      'Comum (pino central + 1 perna do push) dos dois EC11 vai direto ao GND. Decodificação Gray-Code limpa no firmware',
  },
  {
    id: 'PAN-4',
    subsystem: 'PANEL_I2C',
    fromComponent: 'MCP23017 Porta B (GPB0..GPB7)',
    fromPin: 'GPB0..GPB7 (Pull-Up Interno 100kΩ)',
    toComponent: '6 Botões Diretos de Seção + 2 Botões Utilidade',
    toPin: 'B0:VCO | B1:VCF | B2:ENV | B3:MOD | B4:PATCH | B5:SYS | B6:COMPARE | B7:ENV 1/2 (outro terminal → GND)',
    wireColor: 'Branco / Cinza',
    notes:
      'Acesso instantâneo em 1 clique a cada seção do Jupiter-8 + Compare A/B e troca direta ENV-1 ↔ ENV-2',
  },

  // 6. Banco de 8 Faders Deslizantes B10K via Mux Analógico CD74HC4067
  {
    id: 'FAD-1',
    subsystem: 'FADER_MUX',
    fromComponent: 'Teensy 4.1 (ADC1)',
    fromPin: 'Pino 14 (A0 - Entrada Analógica 12-bit)',
    toComponent: 'Mux Analógico CD74HC4067 (16 Canais)',
    toPin: 'Pino SIG (Saída Comum Analógica)',
    wireColor: 'Laranja',
    notes:
      'Leitura 12-bit (0..4095) com filtragem EMA + histerese + Modo Catch/Pickup (sem saltos ao trocar de patch)',
  },
  {
    id: 'FAD-2',
    subsystem: 'FADER_MUX',
    fromComponent: 'Teensy 4.1 (Seleção Binária)',
    fromPin: 'Pinos 2, 3, 4 e 5',
    toComponent: 'Mux Analógico CD74HC4067 (16 Canais)',
    toPin: 'S0 ← Pino 2 | S1 ← Pino 3 | S2 ← Pino 4 | S3 ← Pino 5',
    wireColor: 'Azul / Verde / Amarelo / Roxo',
    notes:
      'Cabo modular JST-XH 7 pinos (+3.3V, GND, SIG, S0..S3) ligando o bloco de faders à Placa-Mãe',
  },
  {
    id: 'FAD-3',
    subsystem: 'FADER_MUX',
    fromComponent: 'Barramento +3.3V e GND',
    fromPin: '+3.3V e GND',
    toComponent: 'Mux Analógico CD74HC4067',
    toPin: 'VCC → +3.3V (c/ 100nF) | GND → GND | EN (Enable) → GND',
    wireColor: 'Vermelho / Preto',
    notes:
      'CRÍTICO: O pino EN do CD74HC4067 é ativo em nível baixo (DEVE estar ligado ao GND para habilitar leitura)',
  },
  {
    id: 'FAD-4',
    subsystem: 'FADER_MUX',
    fromComponent: '8× Slide Faders Lineares B10K (45mm/60mm)',
    fromPin: 'Pino 1→GND | Pino 3→+3.3V | Pino 2 (Wiper) → C0..C7',
    toComponent: 'Mux Analógico CD74HC4067 (Canais C0..C7)',
    toPin: 'C0:CUTOFF · C1:RESO · C2:ENV MOD · C3:VCO MIX · C4:ATK · C5:DEC · C6:SUS · C7:REL',
    wireColor: 'Arco-Íris',
    notes:
      'Canais C8..C15 do CD74HC4067 permanecem 100% livres para futuras expansões (ex: LFO, HPF, X-Mod) sem mudar a placa-mãe!',
  },

  // 7. Botão Físico COMPU-TUNE Legado (Opcional)
  {
    id: 'BTN-1',
    subsystem: 'POWER_CTRL',
    fromComponent: 'Chave Táctil Momentânea (Opcional)',
    fromPin: 'Terminal 1 e Terminal 2',
    toComponent: 'Teensy 4.1',
    toPin: 'Terminal 1 → Pino 6 | Terminal 2 → GND',
    wireColor: 'Branco',
    notes:
      'Opcional: também acessível pela página [SYS] no Painel Modular ou pelo Pad RGB 8 do Launchkey MK4',
  },
];

export const HardwareAssemblySchematic: React.FC = () => {
  const [filterSubsystem, setFilterSubsystem] = useState<string>('ALL');

  const filteredNetlist =
    filterSubsystem === 'ALL'
      ? HARDWARE_NETLIST
      : HARDWARE_NETLIST.filter((item) => item.subsystem === filterSubsystem);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
            <Zap className="w-3.5 h-3.5" />
            <span>
              ESQUEMA ELÉTRICO DE BANCADA · VERSÃO DESKTOP COMPLETA (PROTOBOARD → CAIXA 3D)
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-100 mt-1">
            Diagrama Unifilar 6 Blocos: Teensy 4.1 + TRS MIDI + PCM5102A + ILI9341 + Painel I2C (MCP23017) + 8 Faders (CD74HC4067)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Zero conflito de pinos com o seu esquema validado anterior: todos os 12 pinos originais foram preservados e os novos controles entram de forma modular pelos barramentos{' '}
            <code className="text-cyan-300">I2C (Pinos 18/19/22)</code> e{' '}
            <code className="text-amber-300">MUX Analógico (Pino 14/A0 + Pinos 2..5)</code>.
          </p>
        </div>

        {/* PDF Manual Actions + Subsystem Filter Buttons */}
        <div className="flex flex-col items-start lg:items-end gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/assets/aistudio/Esquema_Eletrico_e_Guia_de_Montagem_JP8_Teensy41_Desktop_Completo.pdf"
              download="Esquema_Eletrico_e_Guia_de_Montagem_JP8_Teensy41_Desktop_Completo.pdf"
              data-testid="download-schematic-pdf"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold rounded bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors shadow-sm"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Baixar Esquema Completo (PDF A4 · 8 Págs)</span>
            </a>
            <a
              href="/assets/aistudio/Esquema_Eletrico_e_Guia_de_Montagem_JP8_Teensy41_Desktop_Completo.pdf"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-schematic-pdf"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-semibold rounded bg-slate-950 text-slate-200 border border-slate-700 hover:border-amber-500/70 hover:text-amber-300 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir PDF</span>
            </a>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: `Completo (${HARDWARE_NETLIST.length})` },
              { id: 'MIDI_TRS', label: '1. MIDI TRS (6N138)' },
              { id: 'AUDIO_DAC', label: '2. DAC (PCM5102A)' },
              { id: 'TFT_DISPLAY', label: '3. Tela (ILI9341)' },
              { id: 'PANEL_I2C', label: '4. Painel I2C (MCP23017)' },
              { id: 'FADER_MUX', label: '5. 8 Faders (CD74HC4067)' },
              { id: 'POWER_CTRL', label: '6. Energia 3.3V' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`netlist-filter-${tab.id}`}
                onClick={() => setFilterSubsystem(tab.id)}
                className={`px-2.5 py-1.5 text-xs font-mono rounded border transition-colors ${
                  filterSubsystem === tab.id
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive High-Precision Engineering SVG Schematic (6 Hardware Blocks) */}
      <div className="bg-[#050811] border border-slate-800 rounded-lg p-3 overflow-x-auto">
        <svg
          viewBox="0 0 1120 900"
          className="w-full min-w-[940px] h-auto font-mono"
          role="img"
          aria-label="Esquema elétrico da Versão Desktop Completa do Roland Jupiter-8 no Teensy 4.1 com MCP23017 e CD74HC4067"
        >
          <defs>
            <pattern id="schemGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#0f172a"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          {/* Background Engineering Blueprint Grid */}
          <rect width="1120" height="900" fill="url(#schemGrid)" />

          {/* Title Block Top Bar */}
          <rect x="16" y="14" width="1088" height="34" rx="4" fill="#0f172a" stroke="#1e293b" />
          <text x="28" y="35" fill="#fbbf24" fontSize="12" fontWeight="bold">
            SCHEMATIC: ROLAND JP-8 TEENSY 4.1 DESKTOP PRO (REV 3.0 — MODULAR PANEL MCP23017 + 8 FADERS CD74HC4067)
          </text>
          <text x="802" y="35" fill="#38bdf8" fontSize="11">
            3.3V STRICT | I2C 400kHz | MUX 12-BIT | SDIO
          </text>

          {/* ============================================================== */}
          {/* BLOCK 1 (TOP LEFT): MIDI IN TRS 3.5mm + 6N138 OPTOCOUPLER */}
          {/* ============================================================== */}
          <rect x="20" y="64" width="380" height="266" rx="6" fill="#090d16" stroke="#f59e0b" strokeWidth="1.5" />
          <rect x="20" y="64" width="380" height="26" rx="4" fill="#451a03" />
          <text x="32" y="81" fill="#fbbf24" fontSize="11" fontWeight="bold">
            1. ENTRADA MIDI P2 TRS TIPO-A (ISOLADO 6N138)
          </text>

          {/* TRS 3.5mm Female Jack Box */}
          <rect x="34" y="104" width="122" height="122" rx="4" fill="#0f172a" stroke="#475569" />
          <text x="44" y="122" fill="#f8fafc" fontSize="10" fontWeight="bold">
            JACK P2 FÊMEA 3.5mm
          </text>
          <text x="44" y="135" fill="#94a3b8" fontSize="9">
            (Cabo Rockboard TMA)
          </text>

          <circle cx="146" cy="158" r="4" fill="#facc15" />
          <text x="44" y="161" fill="#fde047" fontSize="10" fontWeight="bold">
            RING (Anel/Pino 4)
          </text>

          <circle cx="146" cy="190" r="4" fill="#fb923c" />
          <text x="44" y="193" fill="#fdba74" fontSize="10" fontWeight="bold">
            TIP (Ponta/Pino 5)
          </text>

          <circle cx="146" cy="215" r="4" fill="#64748b" />
          <text x="44" y="218" fill="#94a3b8" fontSize="9">
            SLEEVE (Flutuante/NC)
          </text>

          {/* 220 Ohm Resistor on Ring line */}
          <line x1="150" y1="158" x2="176" y2="158" stroke="#facc15" strokeWidth="2" />
          <rect x="176" y="150" width="44" height="16" rx="2" fill="#1e293b" stroke="#facc15" />
          <text x="184" y="162" fill="#fef08a" fontSize="9" fontWeight="bold">
            220 Ω
          </text>
          <line x1="220" y1="158" x2="255" y2="158" stroke="#facc15" strokeWidth="2" />

          {/* Tip wire to Pin 3 */}
          <line x1="150" y1="190" x2="255" y2="190" stroke="#fb923c" strokeWidth="2" />

          {/* 1N4148 Protection Diode */}
          <line x1="236" y1="158" x2="236" y2="190" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3,2" />
          <text x="160" y="209" fill="#cbd5e1" fontSize="8.5">
            1N4148 (K↑ A↓)
          </text>

          {/* 6N138 DIP-8 Chip */}
          <rect x="255" y="114" width="128" height="154" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
          <text x="275" y="132" fill="#38bdf8" fontSize="11" fontWeight="bold">
            IC1: 6N138
          </text>
          <text x="266" y="145" fill="#94a3b8" fontSize="9">
            Optoacoplador DIP-8
          </text>
          <text x="262" y="161" fill="#fde047" fontSize="9">
            2:ANODE
          </text>
          <text x="262" y="193" fill="#fdba74" fontSize="9">
            3:CATHODE
          </text>
          <text x="262" y="238" fill="#94a3b8" fontSize="9">
            5:GND ──► GND
          </text>
          <text x="262" y="256" fill="#94a3b8" fontSize="9">
            7:Vb ──[4.7kΩ]─► GND
          </text>
          <text x="318" y="161" fill="#f87171" fontSize="9">
            8:VCC (+3.3V)
          </text>
          <text x="322" y="203" fill="#4ade80" fontSize="10" fontWeight="bold">
            6:Vo (OUT)
          </text>
          <circle cx="383" cy="199" r="4" fill="#4ade80" />

          <rect x="34" y="282" width="350" height="36" rx="4" fill="#0f172a" stroke="#334155" />
          <text x="44" y="298" fill="#4ade80" fontSize="10" fontWeight="bold">
            ● PULL-UP: 470 Ω entre Pino 6 (Vo) e +3.3V (NÃO 5V!)
          </text>
          <text x="44" y="311" fill="#94a3b8" fontSize="9">
            ● DESACOPLAMENTO: 100nF entre Pino 8 (+3.3V) e Pino 5 (GND)
          </text>

          {/* ============================================================== */}
          {/* BLOCK 2 (MID LEFT): ALIMENTAÇÃO 3.3V & CHICOTE MODULAR 3D */}
          {/* ============================================================== */}
          <rect x="20" y="346" width="380" height="248" rx="6" fill="#090d16" stroke="#334155" strokeWidth="1.5" />
          <rect x="20" y="346" width="380" height="26" rx="4" fill="#1e293b" />
          <text x="32" y="363" fill="#e2e8f0" fontSize="11" fontWeight="bold">
            2. ALIMENTAÇÃO (+3.3V / GND) &amp; MODULARIDADE 3D
          </text>

          <text x="34" y="394" fill="#f87171" fontSize="10" fontWeight="bold">
            BARRAMENTO +3.3V (Pino 3V3 Teensy — ~186mA / 250mA Max):
          </text>
          <text x="44" y="411" fill="#cbd5e1" fontSize="9.5">
            ├─► 6N138 Pino 8 + Pull-up 470Ω | DAC PCM5102A (VIN)
          </text>
          <text x="44" y="427" fill="#cbd5e1" fontSize="9.5">
            ├─► Tela ILI9341 (VCC + LED) | MCP23017 (VDD + RESET)
          </text>
          <text x="44" y="443" fill="#cbd5e1" fontSize="9.5">
            └─► CD74HC4067 (VCC) + Terminal 3 dos 8 Faders B10K
          </text>

          <text x="34" y="470" fill="#38bdf8" fontSize="10" fontWeight="bold">
            BARRAMENTO GND ESTRELA (Pinos GND Teensy 4.1):
          </text>
          <text x="44" y="487" fill="#cbd5e1" fontSize="9.5">
            ├─► 6N138 (5 + 7 via 4.7kΩ) | DAC (GND + SCK) | TFT (GND)
          </text>
          <text x="44" y="503" fill="#cbd5e1" fontSize="9.5">
            ├─► MCP23017 (VSS + A0,A1,A2) + Comum Encoders/Botões
          </text>
          <text x="44" y="519" fill="#cbd5e1" fontSize="9.5">
            └─► CD74HC4067 (GND + EN) + Terminal 1 dos 8 Faders B10K
          </text>

          <rect x="34" y="534" width="352" height="46" rx="4" fill="#0f172a" stroke="#10b981" strokeDasharray="4,2" />
          <text x="44" y="551" fill="#34d399" fontSize="10" fontWeight="bold">
            ARQUITETURA PARA CAIXA 3D (2 CHICOTES REMOVÍVEIS):
          </text>
          <text x="44" y="567" fill="#cbd5e1" fontSize="9">
            J1: JST-XH 5P (Painel I2C) | J2: JST-XH 7P (Banco 8 Faders)
          </text>

          {/* ============================================================== */}
          {/* CENTER MODULE: PJRC TEENSY 4.1 (CORTEX-M7 @ 600 MHz + MicroSD) */}
          {/* ============================================================== */}
          <rect x="440" y="64" width="245" height="530" rx="8" fill="#062e22" stroke="#10b981" strokeWidth="2" />
          <rect x="440" y="64" width="245" height="32" rx="6" fill="#064e3b" />
          <text x="458" y="84" fill="#6ee7b7" fontSize="12" fontWeight="bold">
            PJRC TEENSY 4.1 (600 MHz)
          </text>

          {/* Micro-USB Top Indicator */}
          <rect x="520" y="102" width="84" height="18" rx="2" fill="#334155" stroke="#94a3b8" />
          <text x="530" y="114" fill="#f8fafc" fontSize="9">
            USB 5V PWR
          </text>

          {/* Left side pins of Teensy 4.1 */}
          <circle cx="440" cy="150" r="5" fill="#ef4444" />
          <text x="452" y="154" fill="#fca5a5" fontSize="10" fontWeight="bold">
            GND (Terra)
          </text>

          <circle cx="440" cy="199" r="5" fill="#4ade80" />
          <text x="452" y="203" fill="#4ade80" fontSize="10.5" fontWeight="bold">
            Pin 0 (RX1 MIDI)
          </text>

          <circle cx="440" cy="232" r="5" fill="#38bdf8" />
          <text x="452" y="236" fill="#93c5fd" fontSize="9.5">
            Pin 1 (TX1 THRU)
          </text>

          {/* New I2C Modular Panel Pins (Left Bottom) */}
          <circle cx="440" cy="378" r="5" fill="#2dd4bf" />
          <text x="452" y="382" fill="#5eead4" fontSize="10" fontWeight="bold">
            Pin 18 (SDA0)
          </text>

          <circle cx="440" cy="408" r="5" fill="#facc15" />
          <text x="452" y="412" fill="#fef08a" fontSize="10" fontWeight="bold">
            Pin 19 (SCL0)
          </text>

          <circle cx="440" cy="438" r="5" fill="#c084fc" />
          <text x="452" y="442" fill="#e9d5ff" fontSize="10" fontWeight="bold">
            Pin 22 (INT)
          </text>

          {/* New CD74HC4067 MUX Pins (Left Very Bottom) */}
          <circle cx="440" cy="482" r="5" fill="#fb923c" />
          <text x="452" y="486" fill="#fdba74" fontSize="10" fontWeight="bold">
            Pin 14 (A0 SIG)
          </text>

          <circle cx="440" cy="512" r="5" fill="#38bdf8" />
          <text x="452" y="516" fill="#7dd3fc" fontSize="10" fontWeight="bold">
            Pins 2,3,4,5 (S0..3)
          </text>

          <circle cx="440" cy="542" r="5" fill="#94a3b8" />
          <text x="452" y="546" fill="#cbd5e1" fontSize="9.5">
            Pin 6 (TUNE Opc.)
          </text>

          {/* Right side pins of Teensy 4.1 (Audio DAC + SPI Display) */}
          <circle cx="685" cy="132" r="5" fill="#ef4444" />
          <text x="565" y="136" fill="#fca5a5" fontSize="10" fontWeight="bold">
            3.3V OUT (250mA)
          </text>

          <circle cx="685" cy="176" r="5" fill="#22d3ee" />
          <text x="556" y="180" fill="#67e8f9" fontSize="10.5" fontWeight="bold">
            Pin 21 (BCLK1)
          </text>

          <circle cx="685" cy="211" r="5" fill="#38bdf8" />
          <text x="550" y="215" fill="#7dd3fc" fontSize="10.5" fontWeight="bold">
            Pin 20 (LRCLK1)
          </text>

          <circle cx="685" cy="246" r="5" fill="#f8fafc" />
          <text x="562" y="250" fill="#f8fafc" fontSize="10.5" fontWeight="bold">
            Pin 7 (OUT1A)
          </text>

          {/* SPI0 Pins to ILI9341 Display */}
          <circle cx="685" cy="352" r="5" fill="#c084fc" />
          <text x="566" y="356" fill="#d8b4fe" fontSize="10.5" fontWeight="bold">
            Pin 10 (TFT CS)
          </text>

          <circle cx="685" cy="386" r="5" fill="#94a3b8" />
          <text x="560" y="390" fill="#cbd5e1" fontSize="10.5" fontWeight="bold">
            Pin 8 (TFT RST)
          </text>

          <circle cx="685" cy="420" r="5" fill="#facc15" />
          <text x="566" y="424" fill="#fef08a" fontSize="10.5" fontWeight="bold">
            Pin 9 (TFT DC)
          </text>

          <circle cx="685" cy="454" r="5" fill="#4ade80" />
          <text x="556" y="458" fill="#86efac" fontSize="10.5" fontWeight="bold">
            Pin 11 (MOSI)
          </text>

          <circle cx="685" cy="488" r="5" fill="#38bdf8" />
          <text x="562" y="492" fill="#7dd3fc" fontSize="10.5" fontWeight="bold">
            Pin 13 (SCK)
          </text>

          <circle cx="685" cy="522" r="5" fill="#64748b" />
          <text x="560" y="526" fill="#94a3b8" fontSize="9.5">
            Pin 12 (MISO)
          </text>

          {/* Cortex-M7 Center Chip Graphic */}
          <rect x="498" y="264" width="128" height="66" rx="4" fill="#0f172a" stroke="#10b981" />
          <text x="512" y="286" fill="#ecfdf5" fontSize="11" fontWeight="bold">
            NXP i.MX RT1062
          </text>
          <text x="514" y="302" fill="#34d399" fontSize="9">
            ARM Cortex-M7 600MHz
          </text>
          <text x="514" y="317" fill="#6ee7b7" fontSize="9">
            JP-8 DSP 88.2kHz
          </text>

          {/* Native MicroSD Slot Indicator at Bottom of Teensy 4.1 */}
          <rect x="488" y="558" width="148" height="26" rx="3" fill="#0f172a" stroke="#fbbf24" />
          <text x="498" y="575" fill="#fde047" fontSize="9.5" fontWeight="bold">
            MicroSD SDIO: 64 Patches
          </text>

          {/* Wire from 6N138 Pin 6 to Teensy Pin 0 (RX1) */}
          <line x1="387" y1="199" x2="435" y2="199" stroke="#4ade80" strokeWidth="2.5" />

          {/* ============================================================== */}
          {/* BLOCK 3 (TOP RIGHT): DAC ESTÉREO PCM5102A (PLACA ROXA) */}
          {/* ============================================================== */}
          <rect x="745" y="64" width="355" height="232" rx="6" fill="#1e0b2e" stroke="#a855f7" strokeWidth="1.5" />
          <rect x="745" y="64" width="355" height="26" rx="4" fill="#3b0764" />
          <text x="758" y="81" fill="#e9d5ff" fontSize="11" fontWeight="bold">
            3. DAC I2S 32-BIT PCM5102A (PLACA ROXA)
          </text>

          <circle cx="745" cy="112" r="4" fill="#ef4444" />
          <text x="758" y="116" fill="#fca5a5" fontSize="10" fontWeight="bold">
            VIN ◄── +3.3V | GND ◄── GND
          </text>

          <circle cx="745" cy="142" r="4" fill="#fbbf24" />
          <text x="758" y="146" fill="#fde047" fontSize="10" fontWeight="bold">
            SCK ◄── LIGAR DIRETO NO GND (PLL Interno)
          </text>

          <circle cx="745" cy="176" r="4" fill="#22d3ee" />
          <text x="758" y="180" fill="#67e8f9" fontSize="11" fontWeight="bold">
            BCK (Bit Clock) ◄── Pino 21
          </text>

          <circle cx="745" cy="211" r="4" fill="#38bdf8" />
          <text x="758" y="215" fill="#7dd3fc" fontSize="11" fontWeight="bold">
            LRCK (Word Clock) ◄── Pino 20
          </text>

          <circle cx="745" cy="246" r="4" fill="#f8fafc" />
          <text x="758" y="250" fill="#f8fafc" fontSize="11" fontWeight="bold">
            DIN (Audio Data) ◄── Pino 7
          </text>

          {/* I2S Wires */}
          <line x1="690" y1="176" x2="741" y2="176" stroke="#22d3ee" strokeWidth="2.5" />
          <line x1="690" y1="211" x2="741" y2="211" stroke="#38bdf8" strokeWidth="2.5" />
          <line x1="690" y1="246" x2="741" y2="246" stroke="#f8fafc" strokeWidth="2.5" />

          <rect x="760" y="262" width="324" height="24" rx="4" fill="#090d16" stroke="#a855f7" />
          <text x="772" y="278" fill="#d8b4fe" fontSize="10" fontWeight="bold">
            SAÍDA P2 ESTÉREO 2.1V RMS ──► Monitores / Mixer / Fone
          </text>

          {/* ============================================================== */}
          {/* BLOCK 4 (MID RIGHT): DISPLAY LCD TFT 2.8" ILI9341 */}
          {/* ============================================================== */}
          <rect x="745" y="312" width="355" height="282" rx="6" fill="#2a0a10" stroke="#f43f5e" strokeWidth="1.5" />
          <rect x="745" y="312" width="355" height="26" rx="4" fill="#881337" />
          <text x="758" y="329" fill="#fecdd3" fontSize="11" fontWeight="bold">
            4. DISPLAY TFT 2.8&quot; ILI9341 240×320 SPI
          </text>

          <circle cx="745" cy="352" r="4" fill="#c084fc" />
          <text x="758" y="356" fill="#e9d5ff" fontSize="11" fontWeight="bold">
            Pino 3: CS (Chip Select) ◄── Pino 10
          </text>
          <circle cx="745" cy="386" r="4" fill="#94a3b8" />
          <text x="758" y="390" fill="#e2e8f0" fontSize="11" fontWeight="bold">
            Pino 4: RESET ◄── Pino 8
          </text>
          <circle cx="745" cy="420" r="4" fill="#facc15" />
          <text x="758" y="424" fill="#fef08a" fontSize="11" fontWeight="bold">
            Pino 5: DC / RS ◄── Pino 9
          </text>
          <circle cx="745" cy="454" r="4" fill="#4ade80" />
          <text x="758" y="458" fill="#86efac" fontSize="11" fontWeight="bold">
            Pino 6: SDI (MOSI) ◄── Pino 11
          </text>
          <circle cx="745" cy="488" r="4" fill="#38bdf8" />
          <text x="758" y="492" fill="#7dd3fc" fontSize="11" fontWeight="bold">
            Pino 7: SCK (Clock) ◄── Pino 13
          </text>
          <circle cx="745" cy="522" r="4" fill="#64748b" />
          <text x="758" y="526" fill="#cbd5e1" fontSize="10">
            Pino 9: SDO (MISO) ◄── Pino 12
          </text>

          {/* SPI Wires */}
          <line x1="690" y1="352" x2="741" y2="352" stroke="#c084fc" strokeWidth="2.5" />
          <line x1="690" y1="386" x2="741" y2="386" stroke="#94a3b8" strokeWidth="2.5" />
          <line x1="690" y1="420" x2="741" y2="420" stroke="#facc15" strokeWidth="2.5" />
          <line x1="690" y1="454" x2="741" y2="454" stroke="#4ade80" strokeWidth="2.5" />
          <line x1="690" y1="488" x2="741" y2="488" stroke="#38bdf8" strokeWidth="2.5" />
          <line x1="690" y1="522" x2="741" y2="522" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4,2" />

          <rect x="760" y="544" width="324" height="38" rx="4" fill="#090d16" stroke="#f43f5e" />
          <text x="770" y="560" fill="#fda4af" fontSize="10" fontWeight="bold">
            Pino 1 (VCC) ──► +3.3V | Pino 2 (GND) ──► GND
          </text>
          <text x="770" y="575" fill="#cbd5e1" fontSize="9">
            Pino 8 (LED) ──► +3.3V | Pinos 10..14 (Touch) = NC
          </text>

          {/* ============================================================== */}
          {/* ROUTING TRACES DOWN TO MODULAR PANEL (BLOCK 5) & FADER BANK (BLOCK 6) */}
          {/* ============================================================== */}
          {/* I2C Bus from Teensy Pins 18, 19, 22 down to Block 5 */}
          <polyline
            points="435,378 418,378 418,620 290,620 290,642"
            fill="none"
            stroke="#2dd4bf"
            strokeWidth="2.2"
          />
          <polyline
            points="435,408 424,408 424,626 306,626 306,642"
            fill="none"
            stroke="#facc15"
            strokeWidth="2.2"
          />
          <polyline
            points="435,438 430,438 430,632 322,632 322,642"
            fill="none"
            stroke="#c084fc"
            strokeWidth="1.8"
            strokeDasharray="4,2"
          />

          {/* MUX Bus from Teensy Pins 14(A0) and 2..5 down to Block 6 */}
          <polyline
            points="435,482 412,482 412,612 690,612 690,642"
            fill="none"
            stroke="#fb923c"
            strokeWidth="2.4"
          />
          <polyline
            points="435,512 406,512 406,618 710,618 710,642"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.4"
          />

          {/* ============================================================== */}
          {/* BLOCK 5 (BOTTOM LEFT): PAINEL MODULAR I2C — MCP23017 (0x20) */}
          {/* ============================================================== */}
          <rect x="20" y="642" width="530" height="242" rx="6" fill="#071a1c" stroke="#14b8a6" strokeWidth="1.8" />
          <rect x="20" y="642" width="530" height="26" rx="4" fill="#134e4a" />
          <text x="32" y="659" fill="#99f6e4" fontSize="10.5" fontWeight="bold">
            5. PAINEL I2C: MCP23017 (0x20) · 2× EC11 + 8 BOTÕES + 2 LEDs
          </text>
          <rect x="444" y="646" width="98" height="18" rx="3" fill="#0f172a" stroke="#2dd4bf" />
          <text x="453" y="658" fill="#5eead4" fontSize="9" fontWeight="bold">
            J1: JST-XH 5P
          </text>

          {/* IC2: MCP23017 DIP-28 */}
          <rect x="34" y="682" width="176" height="186" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.5" />
          <text x="50" y="700" fill="#5eead4" fontSize="11" fontWeight="bold">
            IC2: MCP23017 (DIP-28)
          </text>
          <text x="50" y="714" fill="#94a3b8" fontSize="9">
            Addr 0x20 (A0,A1,A2 → GND)
          </text>
          <text x="44" y="734" fill="#2dd4bf" fontSize="9.5" fontWeight="bold">
            13:SDA ◄── Pin 18 (4.7kΩ↑)
          </text>
          <text x="44" y="751" fill="#fde047" fontSize="9.5" fontWeight="bold">
            12:SCL ◄── Pin 19 (4.7kΩ↑)
          </text>
          <text x="44" y="768" fill="#e9d5ff" fontSize="9.5">
            20:INTA ──► Pin 22 (IRQ)
          </text>
          <text x="44" y="790" fill="#f87171" fontSize="9.5" fontWeight="bold">
            9:VDD &amp; 18:RESET → +3.3V
          </text>
          <text x="44" y="807" fill="#94a3b8" fontSize="9.5">
            10:VSS &amp; 15..17 → GND
          </text>
          <text x="44" y="828" fill="#34d399" fontSize="9">
            GPA0..5: 2× EC11 (Pull-Up)
          </text>
          <text x="44" y="844" fill="#fbbf24" fontSize="9">
            GPA6..7: LEDs (330 Ω)
          </text>
          <text x="44" y="860" fill="#7dd3fc" fontSize="9">
            GPB0..7: 8× Botões → GND
          </text>

          {/* Port A: 2x Rotary Encoders EC11 + 2 LEDs */}
          <rect x="226" y="682" width="310" height="88" rx="4" fill="#0f172a" stroke="#334155" />
          <text x="236" y="698" fill="#34d399" fontSize="10" fontWeight="bold">
            PORTA A (GPA0..7) — CONTROLES ROTATIVOS &amp; LEDs:
          </text>
          <text x="236" y="716" fill="#e2e8f0" fontSize="9.5">
            ● ENC 1 (PARAM / SLOT): A=GPA0 · B=GPA1 · PUSH=GPA2
          </text>
          <text x="236" y="733" fill="#e2e8f0" fontSize="9.5">
            ● ENC 2 (VALUE / FINE): A=GPA3 · B=GPA4 · PUSH=GPA5
          </text>
          <text x="236" y="752" fill="#fbbf24" fontSize="9">
            ● LEDs (330Ω): GPA6→ENV-2 | GPA7→COMPARE
          </text>
          <line x1="210" y1="724" x2="226" y2="724" stroke="#34d399" strokeWidth="2" />

          {/* Port B: 6 Section Buttons + 2 Utility Buttons */}
          <rect x="226" y="782" width="310" height="86" rx="4" fill="#0f172a" stroke="#334155" />
          <text x="236" y="799" fill="#38bdf8" fontSize="9.5" fontWeight="bold">
            PORTA B (GPB0..7) — PÁGINAS + 6 SWITCHES CONTEXTUAIS:
          </text>
          <text x="236" y="818" fill="#fef08a" fontSize="9.5" fontWeight="bold">
            B0:[PÁG-]  B1:[R1]    B2:[R2]    B3:[PÁG+]
          </text>
          <text x="236" y="836" fill="#fef08a" fontSize="9.5" fontWeight="bold">
            B4:[R3]    B5:[R4]    B6:[R5]    B7:[R6]
          </text>
          <text x="236" y="855" fill="#94a3b8" fontSize="9">
            (Todos os botões fecham para o GND · Pull-up interno MCP23017)
          </text>
          <line x1="210" y1="825" x2="226" y2="825" stroke="#38bdf8" strokeWidth="2" />

          {/* ============================================================== */}
          {/* BLOCK 6 (BOTTOM RIGHT): BANCO DE 8 FADERS B10K VIA CD74HC4067 */}
          {/* ============================================================== */}
          <rect x="570" y="642" width="530" height="242" rx="6" fill="#1c1107" stroke="#f97316" strokeWidth="1.8" />
          <rect x="570" y="642" width="530" height="26" rx="4" fill="#7c2d12" />
          <text x="582" y="659" fill="#fed7aa" fontSize="11" fontWeight="bold">
            6. BANCO DE 8 SLIDE FADERS B10K: MUX ANALÓGICO CD74HC4067
          </text>
          <rect x="988" y="646" width="102" height="18" rx="3" fill="#0f172a" stroke="#fb923c" />
          <text x="997" y="658" fill="#fdba74" fontSize="9" fontWeight="bold">
            J2: JST-XH 7P
          </text>

          {/* IC3: CD74HC4067 Breakout */}
          <rect x="584" y="682" width="180" height="186" rx="4" fill="#0f172a" stroke="#fb923c" strokeWidth="1.5" />
          <text x="596" y="700" fill="#fdba74" fontSize="11" fontWeight="bold">
            IC3: CD74HC4067 (16CH)
          </text>
          <text x="596" y="714" fill="#94a3b8" fontSize="9">
            Módulo Breakout 16 Canais
          </text>
          <text x="594" y="736" fill="#fb923c" fontSize="10" fontWeight="bold">
            SIG ──► Pin 14 (A0 ADC)
          </text>
          <text x="594" y="756" fill="#7dd3fc" fontSize="10" fontWeight="bold">
            S0..S3 ◄── Pins 2, 3, 4, 5
          </text>
          <text x="594" y="778" fill="#f87171" fontSize="9.5" fontWeight="bold">
            VCC → +3.3V (c/ 100nF)
          </text>
          <text x="594" y="796" fill="#fef08a" fontSize="9.5" fontWeight="bold">
            EN (Enable) → GND (CRÍTICO!)
          </text>
          <text x="594" y="814" fill="#94a3b8" fontSize="9.5">
            GND → GND Comum
          </text>
          <text x="594" y="838" fill="#34d399" fontSize="9">
            C0..C7: 8× Faders Ativos
          </text>
          <text x="594" y="855" fill="#94a3b8" fontSize="9">
            C8..C15: 8 Canais LIVRES
          </text>

          {/* 8 Slide Faders Visual Bank */}
          <rect x="780" y="682" width="306" height="186" rx="4" fill="#0f172a" stroke="#334155" />
          <text x="790" y="699" fill="#fbbf24" fontSize="9.5" fontWeight="bold">
            8× FADERS B10K LINEARES (CATCH / PICKUP)
          </text>
          {[
            { ch: 'C0', label: 'CUT', x: 794, pos: 758 },
            { ch: 'C1', label: 'RES', x: 830, pos: 774 },
            { ch: 'C2', label: 'ENV', x: 866, pos: 748 },
            { ch: 'C3', label: 'MIX', x: 902, pos: 764 },
            { ch: 'C4', label: 'ATK', x: 938, pos: 792 },
            { ch: 'C5', label: 'DEC', x: 974, pos: 766 },
            { ch: 'C6', label: 'SUS', x: 1010, pos: 752 },
            { ch: 'C7', label: 'REL', x: 1046, pos: 778 },
          ].map((f) => (
            <g key={f.ch}>
              <text x={f.x + 2} y="717" fill="#94a3b8" fontSize="8.5">
                {f.ch}
              </text>
              <line x1={f.x + 11} y1="724" x2={f.x + 11} y2="812" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
              <rect x={f.x + 3} y={f.pos} width="16" height="10" rx="1.5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="0.8" />
              <text x={f.x + 1} y="828" fill="#e2e8f0" fontSize="8.5" fontWeight="bold">
                {f.label}
              </text>
            </g>
          ))}
          <text x="790" y="847" fill="#cbd5e1" fontSize="8.5">
            Pin 1→GND | Pin 3→+3.3V | Pin 2(Wiper)→C0..C7
          </text>
          <text x="790" y="861" fill="#34d399" fontSize="8.2">
            C4..C7 editam ENV-1 ou ENV-2 via botão [ENV 1/2]
          </text>
          <line x1="764" y1="768" x2="780" y2="768" stroke="#fb923c" strokeWidth="2" />
        </svg>
      </div>

      {/* 3-Card BOM & Protoboard -> 3D Enclosure Engineering Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400 font-bold">
            <Cpu className="w-4 h-4" />
            <span>LISTA DE PEÇAS: MIDI TRS + PAINEL I2C</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 font-mono">
            <li>• MIDI: 1× Jack P2 TRS, 1× <strong className="text-amber-300">6N138</strong>, 1× 1N4148, 220Ω, 470Ω, 4.7kΩ, 100nF</li>
            <li>• Painel I2C: 1× <strong className="text-teal-300">MCP23017</strong> (DIP-28 + Soquete 28P)</li>
            <li>• 2× Encoders Rotativos <strong className="text-teal-300">EC11 com Push-Button</strong></li>
            <li>• 8× Chaves Tácteis (6×6mm ou 12×12mm c/ capa JP-8)</li>
            <li>• 2× Resistores <strong className="text-cyan-300">4.7 kΩ</strong> (Pull-up SDA/SCL p/ 3.3V)</li>
            <li>• 2× LEDs 3mm/5mm (Âmbar + Vermelho) + 2× <strong className="text-cyan-300">330 Ω</strong> + 100nF</li>
          </ul>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 font-bold">
            <Layers className="w-4 h-4" />
            <span>LISTA DE PEÇAS: 8 FADERS + PCM5102A</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 font-mono">
            <li>• 1× Módulo Mux Analógico <strong className="text-orange-300">CD74HC4067</strong> (16 canais)</li>
            <li>• 8× Potenciômetros Deslizantes <strong className="text-orange-300">B10K Linear</strong> (45mm ou 60mm)</li>
            <li>• 1× Capacitor Cerâmico <strong className="text-cyan-300">100 nF</strong> (VCC/GND do CD74HC4067)</li>
            <li>• 1× Cartão <strong className="text-amber-300">MicroSD</strong> (FAT32) no slot nativo da Teensy 4.1 (64 Patches)</li>
            <li>• DAC <code className="text-cyan-300">PCM5102A</code>: <strong className="text-emerald-400">SCK→GND</strong>, H1L/H2L/H4L→GND, H3L→3.3V</li>
          </ul>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
            <Box className="w-4 h-4" />
            <span>PROTOBOARD → CAIXA IMPRESSA EM 3D</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
            <li className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-100">Separação em 2 Módulos:</strong> Monte a Teensy 4.1 + 6N138 + PCM5102A na base (saídas traseiras) e os Faders + Encoders + Botões + Tela na tampa 3D, ligados por apenas 2 chicotes <code className="text-teal-300">JST-XH 5P</code> e <code className="text-orange-300">7P</code>.
              </span>
            </li>
            <li className="flex items-start gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-100">2 Erros Clássicos a Evitar:</strong> Sempre ligue <code className="text-amber-300">MCP23017 RESET → +3.3V</code> e <code className="text-amber-300">CD74HC4067 EN → GND</code>.
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Step-by-Step Point-to-Point Netlist Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Cable className="w-3.5 h-3.5 text-amber-400" />
            Tabela Ponto-a-Ponto de Fiação (Netlist Completa — {filteredNetlist.length} Conexões)
          </h4>
          <span className="text-xs font-mono text-slate-400">
            Sincronizada com HARDWARE_SCHEMATIC.md dentro do .ZIP
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Origem (Componente &amp; Pino)</th>
                <th className="py-2.5 px-3">Destino (Componente &amp; Pino)</th>
                <th className="py-2.5 px-3">Cor Sugerida</th>
                <th className="py-2.5 px-3">Observação Técnica</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              {filteredNetlist.map((net) => (
                <tr key={net.id} className="hover:bg-slate-950/60">
                  <td className="py-2 px-3 text-amber-400 font-bold whitespace-nowrap">
                    {net.id}
                  </td>
                  <td className="py-2 px-3">
                    <div className="text-slate-100 font-semibold">{net.fromComponent}</div>
                    <div className="text-cyan-300">{net.fromPin}</div>
                  </td>
                  <td className="py-2 px-3">
                    <div className="text-slate-100 font-semibold">{net.toComponent}</div>
                    <div className="text-emerald-300">{net.toPin}</div>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap text-slate-300">
                    {net.wireColor}
                  </td>
                  <td className="py-2 px-3 text-slate-400 leading-relaxed">
                    {net.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
