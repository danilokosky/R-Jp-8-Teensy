# Roland Jupiter-8 Teensy 4.1 — App Android 100% Nativo (Kotlin + Jetpack Compose)

Este projeto é um **aplicativo Android 100% nativo em Kotlin e Jetpack Compose** (sem WebView e sem Web App), projetado especificamente para:

1. **Detectar a Teensy 4.1 (`VID 0x16C0 / PID 0x048A` — `USB_MIDI_AUDIO_SERIAL`)** automaticamente via cabo USB-C OTG (`AndroidManifest.xml` + `res/xml/usb_device_filter.xml`).
2. **Monitorar a Interface de Áudio USB Estéreo 44.1 kHz (DAW Input)** diretamente da saída digital `AudioOutputUSB` da Teensy 4.1 usando `AudioRecord` + `AudioTrack` de baixa latência, exibindo analisador de espectro FFT de 32 bandas, osciloscópio estéreo e medidores VU em dBFS sem nenhum ruído analógico.
3. **Renderizar a Réplica Gráfica Nativa 1:1 da Tela `320×240 ILI9341` (`Ili9341NativeCanvas.kt`)** usando `androidx.compose.foundation.Canvas` nativo com suporte a toque nas 6 abas (`VCO | VCF | ENV | MOD | PATCH | SYS`), curva Bode do filtro `IR3109`, polígono ADSR `IR3R01`, matriz de 64 patches `A1..H8`, analisador `COMPU-TUNE 14-Bit` e dock `ENC 1 / ENC 2`.
4. **Roteador USB MIDI Matrix em Thread de Hardware (`Jp8UsbMidiRouterEngine.kt`)**: detecta sua controladora USB MIDI externa (ex: **Novation Launchkey MK4**) conectada ao hub USB-C OTG do celular/tablet e roteia todas as notas e CCs diretamente para a Teensy 4.1 com latência inferior a 1 ms.

---

## Como Compilar o APK Automaticamente no GitHub Actions

1. Suba este repositório para o GitHub (ou extraia o pacote `.zip` em um novo repositório GitHub).
2. O workflow `.github/workflows/build-android-apk.yml` será executado automaticamente no GitHub Actions (`ubuntu-latest` com JDK 17 + Android SDK 34 + Gradle 8.7).
3. Ele executará os testes unitários Kotlin (`gradle testDebugUnitTest`) e compilará o APK nativo instalável (`gradle assembleDebug assembleRelease`).
4. Na aba **Actions** do seu GitHub, clique no build concluído e baixe o artifact **`JP8-Teensy41-Native-Android-APK`** contendo o arquivo **`JP8-Teensy41-Workstation-Native-Android-debug.apk`** pronto para instalar no seu celular/tablet Android!
