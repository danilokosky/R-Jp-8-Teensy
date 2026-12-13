# Roland Jupiter-8 DSP Engine — Versão Desktop Completa (Teensy 4.1 + Painel Modular)

Firmware C++17 completo, compilável no GitHub Actions e projetado para prototipagem em **protoboard** com transição limpa para **gabinete desktop impresso em 3D**.

## 1. Arquitetura de Hardware (Versão Desktop Completa)

| Subsistema | Modelo / CI | Conexão na Teensy 4.1 |
| :--- | :--- | :--- |
| **Microcontrolador** | **PJRC Teensy 4.1** (600 MHz Cortex-M7 + MicroSD SDIO) | Motor DSP 8 vozes / 16 VCOs @ 88.2 kHz + Banco de **64 Patches (`A1..H8`) no MicroSD**. |
| **Entrada MIDI Padrão** | **Jack P2 TRS 3.5mm (Tipo A) + Opto `6N138`** | `Pino 0 (RX1)` e `Pino 1 (TX1 Thru)` @ `31.250 bps` (Cabo Rockboard DIN-5 → P2 do Launchkey MK4). |
| **Saída de Áudio DAC** | **Módulo I2S 32-bit `PCM5102A` (Placa Roxa)** | `BCK = 21`, `LRCK = 20`, `DIN = 7`, `SCK = GND`, `VIN = +3.3V`. |
| **Tela Workstation** | **Display TFT 2.8" `ILI9341` (320×240 SPI — Placa Vermelha)** | `CS = 10`, `RST = 8`, `DC = 9`, `MOSI = 11`, `SCK = 13`, `MISO = 12`. |
| **Painel Modular I2C** | **1× `MCP23017` (DIP-28 @ `0x20`)** | **Apenas 3 fios de sinal:** `SDA = Pino 18`, `SCL = Pino 19`, `INT = Pino 22` (+ `3.3V` e `GND`). Lê **2 Encoders `EC11` c/ Push**, **6 Botões de Seção + 2 Utilitários** e acende **2 LEDs**. |
| **Banco de 8 Faders** | **8× Faders `B10K` (45/60mm) + 1× `CD74HC4067` (16-ch)** | `SIG = Pino 14 (A0)`, `S0..S3 = Pinos 2, 3, 4, 5` (+ `3.3V` e `GND`). Modo **Catch / Pickup** + **8 canais livres (`C8..C15`)** para futuras expansões! |

## 2. Operação do Painel Frontal (Zero Menu-Diving)
- **Botão 1 (`GPB0` · Pino 1 do `MCP23017`) = `[PAGE -]`**: Desce / Volta ciclicamente para a página anterior da tela (`FX ← SYS ← PATCH ← MOD ← ENV ← VCF ← VCO`).
- **Botão 4 (`GPB3` · Pino 4 do `MCP23017`) = `[PAGE +]`**: Sobe / Avança ciclicamente para a próxima página da tela (`VCO → VCF → ENV → MOD → PATCH → SYS → FX → VCO`).
- **Botões de Seção (`GPB1, GPB2, GPB4, GPB5` · Pinos 2, 3, 5, 6)**: Atalhos diretos `[ENV]`, `[MOD]`, `[PATCH]`, `[SYS]`.
- **2 Botões Utilitários (`GPB6..GPB7`)**: `[COMPARE]` (compara timbre editado vs salvo no SD) e `[ENV 1/2]` (alterna os Faders 5–8 entre ENV-1 e ENV-2 com 1 toque).
- **Encoder 1 (`PARAM / SLOT`)**: Seleciona o parâmetro (ou slot `A1..H8` no MicroSD); **Push** alterna Sub-página `A/B` ou carrega Patch (`LOAD`).
- **Encoder 2 (`VALUE / FINE`)**: Ajusta o valor em tempo real; **Push** alterna **Coarse ↔ Fine** (`1 Hz / 0.5 cent / 1 ms`) ou salva no MicroSD (`SAVE`).
- **8 Faders Deslizantes (`CD74HC4067`)**: `F1 Cutoff`, `F2 Resonance`, `F3 Env Mod`, `F4 Source Mix`, `F5..F8 ENV A/D/S/R`.
