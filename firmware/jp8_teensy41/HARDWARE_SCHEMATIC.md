# Esquema Elétrico Completo — Versão Desktop Pro (Protoboard → Caixa 3D)

Este documento mantém **100% intactas as 17 ligações originais** da Teensy 4.1 (MIDI P2 TRS, DAC PCM5102A e Display ILI9341) e acrescenta os **2 módulos do Painel Frontal** preparados para virar um gabinete desktop impresso em 3D.

---

## 1. Mapa de Pinos da Teensy 4.1 (Zero Conflito!)

| Grupo | Pinos da Teensy 4.1 | Sinal / Módulo |
| :--- | :--- | :--- |
| **MIDI TRS P2 (6N138)** | `0 (RX1)`, `1 (TX1)` | Entrada MIDI Type-A @ 31.250 bps (Cabo Rockboard) + Thru |
| **MUX 8 Faders (CD74HC4067)** | `2 (S0)`, `3 (S1)`, `4 (S2)`, `5 (S3)`, `14 (A0/SIG)` | Leitura 12-bit dos 8 Faders `B10K` (`C0..C7`) + 8 canais extras livres |
| **Botão TUNE (Legado)** | `6` | Push-button opcional para Compu-Tune |
| **DAC Áudio (PCM5102A)** | `7 (DIN)`, `20 (LRCK)`, `21 (BCK)` | Áudio I2S 32-bit estéreo (`SCK` aterrado no `GND`) |
| **Display TFT (ILI9341)** | `8 (RST)`, `9 (DC)`, `10 (CS)`, `11 (MOSI)`, `12 (MISO)`, `13 (SCK)` | Tela 2.8" 320×240 SPI |
| **Painel Modular (MCP23017)** | `18 (SDA0)`, `19 (SCL0)`, `22 (INT)` | Barramento I2C 400 kHz → 2 Encoders `EC11` + 8 Botões + 2 LEDs |

---

## 2. Ligação do Painel Modular I2C (`MCP23017` DIP-28 — Endereço `0x20`)

### Alimentação e Endereçamento do `MCP23017` (Atenção: `+3.3V` Estrito!)
- **Pino 9 (`VDD`)** → `+3.3V` (+ Capacitor Cerâmico `100 nF` para `GND`)
- **Pino 10 (`VSS`)** → `GND`
- **Pino 18 (`RESET`)** → `+3.3V` *(OBRIGATÓRIO ligar em +3.3V, senão o chip fica em reset!)*
- **Pinos 15, 16, 17 (`A0, A1, A2`)** → Todos ligados no `GND` (define o endereço I2C `0x20`)
- **Pino 12 (`SCL`)** → **Teensy Pino 19 (`SCL0`)** + Resistor pull-up `4.7 kΩ` para `+3.3V`
- **Pino 13 (`SDA`)** → **Teensy Pino 18 (`SDA0`)** + Resistor pull-up `4.7 kΩ` para `+3.3V`
- **Pino 20 (`INTA`)** → **Teensy Pino 22** *(opcional para interrupção rápida)*

### Mapeamento dos 16 Pinos do `MCP23017` (Conector JST-XH para Gabinete 3D)
- **Port A (`GPA0..GPA7` — Pinos 21 a 28 do DIP-28):**
  - `GPA0 (Pino 21)` → Encoder 1 `CLK (A)` · `GPA1 (Pino 22)` → Encoder 1 `DT (B)` · `GPA2 (Pino 23)` → Encoder 1 `SW (Push)`
  - `GPA3 (Pino 24)` → Encoder 2 `CLK (A)` · `GPA4 (Pino 25)` → Encoder 2 `DT (B)` · `GPA5 (Pino 26)` → Encoder 2 `SW (Push)`
  - `GPA6 (Pino 27)` → Resistor `330 Ω` → LED 1 (`ENV-2 Ativo`) → `GND`
  - `GPA7 (Pino 28)` → Resistor `330 Ω` → LED 2 (`COMPARE / EDIT`) → `GND`
- **Port B (`GPB0..GPB7` — Pinos 1 a 8 do DIP-28 — todos botões ligam o pino ao `GND`):**
  - `GPB0 (Pino 1)` → **Botão 1 `[PAGE -]`** (Desce / Volta página) · `GPB3 (Pino 4)` → **Botão 4 `[PAGE +]`** (Sobe / Avança página)
  - `GPB1 (Pino 2)` → **Switch Contextual `[R1]`** · `GPB2 (Pino 3)` → **Switch Contextual `[R2]`** · `GPB4 (Pino 5)` → **Switch Contextual `[R3]`**
  - `GPB5 (Pino 6)` → **Switch Contextual `[R4]`** · `GPB6 (Pino 7)` → **Switch Contextual `[R5]`** · `GPB7 (Pino 8)` → **Switch Contextual `[R6]`**

---

## 3. Ligação do Banco de 8 Faders `B10K` (`CD74HC4067` 16 Canais)

- **Placa `CD74HC4067` → Teensy 4.1:**
  - `VCC` → `+3.3V` · `GND` → `GND` · `EN` → `GND` *(mantém o MUX sempre habilitado)*
  - `SIG` → **Teensy Pino 14 (`A0`)**
  - `S0` → **Pino 2** · `S1` → **Pino 3** · `S2` → **Pino 4** · `S3` → **Pino 5**
- **8× Faders Deslizantes Lineares `10 kΩ (B10K)` (45mm ou 60mm):**
  - Terminal `1` de todos os faders → Barramento `GND`
  - Terminal `3` de todos os faders → Barramento `+3.3V`
  - Terminal `2` (Cursor) → `C0` (Cutoff), `C1` (Resonance), `C2` (Env Mod), `C3` (Mix), `C4` (ENV Attack), `C5` (ENV Decay), `C6` (ENV Sustain), `C7` (ENV Release).
  - *Canais `C8..C15` livres para expansão futura no gabinete 3D!*
