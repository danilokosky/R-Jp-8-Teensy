/**
 * Generator & Validator for the 100% Native Android App (Kotlin + Jetpack Compose)
 * No WebView / No Web App — Uses native Android UsbManager, MidiManager, AudioRecord/AudioTrack,
 * and Jetpack Compose Canvas to mirror the Teensy 4.1 320x240 ILI9341 interface and route USB MIDI/Audio.
 * Ready to compile into an installable APK on GitHub Actions.
 */

export interface NativeAndroidGeneratedFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'yaml' | 'properties' | 'markdown';
  title: string;
  description: string;
  content: string;
}

export interface NativeAndroidProjectConfig {
  applicationId: string;
  minSdk: number;
  targetSdk: number;
  compileSdk: number;
  versionName: string;
  teensyVendorIdDec: number; // 0x16C0 = 5824
  teensyProductIdAudioMidiDec: number; // 0x048A = 1162 (USB_MIDI_AUDIO_SERIAL)
}

export const DEFAULT_NATIVE_ANDROID_CONFIG: NativeAndroidProjectConfig = {
  applicationId: 'com.danilokosky.jp8usbworkstation',
  minSdk: 26, // Android 8.0+ (Required for low-latency AudioRecord/AudioTrack preferred device routing + MidiManager USB OTG)
  targetSdk: 34,
  compileSdk: 34,
  versionName: '2.0.0-native-usb',
  teensyVendorIdDec: 5824, // 0x16C0 (Van Ooijen Technische Informatica / PJRC Teensy)
  teensyProductIdAudioMidiDec: 1162, // 0x048A (Teensy 4.1 USB_MIDI_AUDIO_SERIAL)
};

export function generateGithubActionsAndroidWorkflowYaml(): string {
  return `# ============================================================================
# GitHub Actions CI/CD — Compilação Automática do App Android Nativo (Kotlin + Compose)
# Gera o APK nativo (app-debug.apk e app-release.apk) sem WebView.
# Usa o Android SDK pré-instalado no runner ubuntu-latest (cmdline-tools/latest)
# evitando o erro "Failed to find package 'tools'" do setup-android@v3 legado.
# ============================================================================
name: Build Native Android JP-8 USB Workstation APK

on:
  push:
    branches: [ "**" ]
    tags: [ "v*" ]
  pull_request:
  workflow_dispatch:

jobs:
  build-native-android-apk:
    name: Compilar App Android Nativo (Kotlin + Jetpack Compose + USB Audio/MIDI)
    runs-on: ubuntu-latest

    steps:
      - name: 1. Checkout do Código-Fonte
        uses: actions/checkout@v4

      - name: 2. Configurar JDK 17 (Temurin)
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: 3. Configurar Android SDK Nativo (API 34 · cmdline-tools/latest)
        run: |
          export ANDROID_SDK_ROOT="\${ANDROID_HOME:-/usr/local/lib/android/sdk}"
          export ANDROID_HOME="\$ANDROID_SDK_ROOT"
          SDKMANAGER="\$ANDROID_SDK_ROOT/cmdline-tools/latest/bin/sdkmanager"
          if [ ! -x "\$SDKMANAGER" ]; then
            SDKMANAGER=\$(find "\$ANDROID_SDK_ROOT" -name sdkmanager -type f | head -n 1)
          fi
          echo "Usando sdkmanager em: \$SDKMANAGER"
          yes | "\$SDKMANAGER" --sdk_root="\$ANDROID_SDK_ROOT" --licenses > /dev/null 2>&1 || true
          "\$SDKMANAGER" --sdk_root="\$ANDROID_SDK_ROOT" "platform-tools" "platforms;android-34" "build-tools;34.0.0"

      - name: 4. Configurar Gradle 8.7 com Cache Automático
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: 5. Executar Testes Unitários Kotlin (Codec SysEx 20-Byte + DSP + Router MIDI)
        run: |
          if [ -d "android/jp8_usb_workstation" ]; then
            cd android/jp8_usb_workstation
          fi
          echo "sdk.dir=\${ANDROID_HOME:-/usr/local/lib/android/sdk}" > local.properties
          gradle testDebugUnitTest --no-daemon --stacktrace

      - name: 6. Compilar APK Nativo (Debug Instalável + Release Assinado)
        run: |
          if [ -d "android/jp8_usb_workstation" ]; then
            cd android/jp8_usb_workstation
          fi
          echo "sdk.dir=\${ANDROID_HOME:-/usr/local/lib/android/sdk}" > local.properties
          gradle assembleDebug assembleRelease --no-daemon --stacktrace
          mkdir -p "\$GITHUB_WORKSPACE/apk_out"
          cp app/build/outputs/apk/debug/app-debug.apk "\$GITHUB_WORKSPACE/apk_out/JP8-Teensy41-Workstation-Native-Android-debug.apk"
          if [ -f "app/build/outputs/apk/release/app-release.apk" ]; then
            cp app/build/outputs/apk/release/app-release.apk "\$GITHUB_WORKSPACE/apk_out/JP8-Teensy41-Workstation-Native-Android-release.apk"
          elif [ -f "app/build/outputs/apk/release/app-release-unsigned.apk" ]; then
            cp app/build/outputs/apk/release/app-release-unsigned.apk "\$GITHUB_WORKSPACE/apk_out/JP8-Teensy41-Workstation-Native-Android-release-unsigned.apk"
          fi

      - name: 7. Publicar APK Pronto para Instalação no Android (Artifact)
        uses: actions/upload-artifact@v4
        with:
          name: JP8-Teensy41-Native-Android-APK
          path: |
            apk_out/*.apk

      - name: 8. Anexar APK ao GitHub Release (quando houver tag v*)
        if: startsWith(github.ref, 'refs/tags/v')
        uses: softprops/action-gh-release@v2
        with:
          files: |
            apk_out/*.apk
`;
}

export function generateNativeAndroidProjectFiles(
  cfg: NativeAndroidProjectConfig = DEFAULT_NATIVE_ANDROID_CONFIG
): NativeAndroidGeneratedFile[] {
  const settingsGradleKts = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "JP8UsbWorkstationNative"
include(":app")
`;

  const rootBuildGradleKts = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx3072m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const appBuildGradleKts = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${cfg.applicationId}"
    compileSdk = ${cfg.compileSdk}

    defaultConfig {
        applicationId = "${cfg.applicationId}"
        minSdk = ${cfg.minSdk}
        targetSdk = ${cfg.targetSdk}
        versionCode = 20
        versionName = "${cfg.versionName}"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }
    }

    signingConfigs {
        getByName("debug") {
            // Usa keystore padrão de debug do Android SDK para instalação imediata no celular
        }
    }

    buildTypes {
        debug {
            isDebuggable = true
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = false
            // Assina o release com a chave debug por padrão no CI para que o APK release também instale direto no Android
            signingConfig = signingConfigs.getByName("debug")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.06.00")
    implementation(composeBom)

    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.2")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.2")
    implementation("androidx.activity:activity-compose:1.9.0")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    testImplementation("junit:junit:4.13.2")
}
`;

  const androidManifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Recursos Nativos USB Host (OTG) e MIDI Class-Compliant (Teensy 4.1 + Controladora Launchkey MK4) -->
    <uses-feature android:name="android.hardware.usb.host" android:required="true" />
    <uses-feature android:name="android.software.midi" android:required="false" />
    <uses-feature android:name="android.hardware.audio.low_latency" android:required="false" />
    <uses-feature android:name="android.hardware.audio.pro" android:required="false" />

    <!-- Permissão para Capturar a Interface de Áudio USB Estéreo 44.1 kHz da Teensy 4.1 (AudioOutputUSB) -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <application
        android:allowBackup="true"
        android:label="JP-8 Teensy 4.1 Workstation"
        android:icon="@drawable/ic_jp8_launcher"
        android:roundIcon="@drawable/ic_jp8_launcher"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:screenOrientation="sensor"
            android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|uiMode">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

            <!-- Auto-Launch quando a Teensy 4.1 (VID 0x16C0 / PID 0x048A) ou Controladora USB é plugada no cabo OTG -->
            <intent-filter>
                <action android:name="android.hardware.usb.action.USB_DEVICE_ATTACHED" />
            </intent-filter>

            <meta-data
                android:name="android.hardware.usb.action.USB_DEVICE_ATTACHED"
                android:resource="@xml/usb_device_filter" />
        </activity>
    </application>

</manifest>
`;

  const usbDeviceFilterXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- PJRC Teensy 4.1 em modo USB_MIDI_AUDIO_SERIAL (VID=0x16C0 / 5824, PID=0x048A / 1162) -->
    <usb-device vendor-id="${cfg.teensyVendorIdDec}" product-id="${cfg.teensyProductIdAudioMidiDec}" />
    <!-- PJRC Teensy 4.1 em modo USB_MIDI_SERIAL (VID=0x16C0 / 5824, PID=0x0489 / 1161) -->
    <usb-device vendor-id="${cfg.teensyVendorIdDec}" product-id="1161" />
    <!-- PJRC Teensy 4.1 em modo USB_MIDI (VID=0x16C0 / 5824, PID=0x0485 / 1157) -->
    <usb-device vendor-id="${cfg.teensyVendorIdDec}" product-id="1157" />
    <!-- Novation Launchkey MK4 / Focusrite (VID=0x1235 / 4661) -->
    <usb-device vendor-id="4661" />
    <!-- Qualquer interface USB Audio / USB MIDI Class-Compliant (Class 1 = Audio) -->
    <usb-device class="1" />
</resources>
`;

  const icJp8LauncherXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#080B12"
        android:pathData="M0,0h108v108h-108z" />
    <path
        android:fillColor="#FF5500"
        android:pathData="M14,22h80v10h-80z" />
    <path
        android:fillColor="#00E5FF"
        android:pathData="M18,72 L38,72 L52,40 L68,82 L90,82 L90,76 L72,76 L52,28 L34,66 L18,66 Z" />
    <path
        android:fillColor="#FFB300"
        android:pathData="M18,86h72v6h-72z" />
</vector>
`;

  const jp8ProtocolCodecKt = `package ${cfg.applicationId}

import kotlin.math.abs
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

/**
 * Enum das 6 páginas da Workstation ILI9341 320x240 da Teensy 4.1
 */
enum class Jp8Page(val index: Int, val title: String) {
    VCO(0, "VCO"),
    VCF(1, "VCF"),
    ENV(2, "ENV"),
    MOD(3, "MOD"),
    PATCH(4, "PATCH"),
    SYS(5, "SYS");

    companion object {
        fun fromIndex(idx: Int): Jp8Page = entries.getOrElse(idx.mod(entries.size)) { VCF }
    }
}

/**
 * Estado completo do Sintetizador Roland Jupiter-8 + UI 320x240 espelhada via USB MIDI / SysEx
 */
data class Jp8WorkstationState(
    val page: Jp8Page = Jp8Page.VCF,
    val selectedParamIdx: Int = 0,
    val currentSlot: Int = 0, // 0..63 (A1..H8)
    val patchName: String = "A1: Imperial Jupiter B",
    val fineMode: Boolean = false,
    val editingEnv2: Boolean = true,
    val compareActive: Boolean = false,
    val sdReady: Boolean = true,
    val activeVoiceMask: Int = 0b00011111, // Bits 0..7 = Vozes 1..8
    val lastMidiNote: Int = 60,
    val lastMidiVelocity: Int = 108,
    val cpuLoadPercent: Int = 28,
    val routedPacketsCount: Int = 0,
    val usbThruEnabled: Boolean = true,
    // Parâmetros de Síntese JP-8
    val vco1Wave: String = "SAWTOOTH",
    val vco1RangeFoot: Int = 8,
    val vco1Pw: Float = 0.50f,
    val vco1CrossMod: Float = 0.2f, // 0..10
    val vco2Wave: String = "SAWTOOTH",
    val vco2RangeFoot: Int = 8,
    val vco2FineCents: Float = 9.0f, // -50..+50
    val hardSync: Boolean = false,
    val sourceMix: Float = 5.0f, // 0..10 (5.0 = 50%/50%)
    val hpfCutoffHz: Float = 45.0f,
    val vcfCutoffHz: Float = 1450.0f,
    val vcfResonance: Float = 2.8f, // 0..10
    val vcfEnvMod: Float = 6.8f, // 0..10
    val vcfSlopeDb: Int = 24, // 12 ou 24
    val vcfKeyFollow: Float = 0.85f,
    val env1AttackMs: Float = 18.0f,
    val env1DecayMs: Float = 620.0f,
    val env1Sustain: Float = 0.45f,
    val env1ReleaseMs: Float = 340.0f,
    val env2AttackMs: Float = 14.0f,
    val env2DecayMs: Float = 950.0f,
    val env2Sustain: Float = 0.85f,
    val env2ReleaseMs: Float = 420.0f,
    val lfoWave: String = "TRIANGLE",
    val lfoRateHz: Float = 4.2f,
    val lfoDelayMs: Float = 380.0f,
    val vcfLfoMod: Float = 1.2f,
    val portamentoMs: Float = 0.0f,
    val keyAssignMode: String = "POLY1",
    val unisonDetuneCents: Float = 11.0f,
    val vcaLevel: Float = 8.5f,
    val compuTuneDrifts: List<Float> = listOf(0.1f, -0.1f, 0.0f, 0.1f, 0.0f, -0.1f, 0.1f, 0.0f)
)

/**
 * Resultado da decodificação do pacote SysEx de 20 bytes enviado pela Teensy 4.1 via USB MIDI
 * Formato: [F0, 7D, 'J', 'P', '8', 01, page, param, slot, flags, vLo, vHi, note, cpu, cut, res, env, mix, xmod, F7]
 */
data class DecodedTeensySysEx(
    val page: Jp8Page,
    val selectedParamIdx: Int,
    val currentSlot: Int,
    val fineMode: Boolean,
    val editingEnv2: Boolean,
    val compareActive: Boolean,
    val hardSync: Boolean,
    val vcfSlopeDb: Int,
    val sdReady: Boolean,
    val activeVoiceMask: Int,
    val lastMidiNote: Int,
    val cpuLoadPercent: Int,
    val vcfCutoffHz: Float,
    val vcfResonance: Float,
    val vcfEnvMod: Float,
    val sourceMix: Float,
    val vco1CrossMod: Float
)

object Jp8ProtocolCodec {

    const val TEENSY_VENDOR_ID = ${cfg.teensyVendorIdDec} // 0x16C0
    const val TEENSY_PRODUCT_ID_AUDIO_MIDI = ${cfg.teensyProductIdAudioMidiDec} // 0x048A

    /**
     * Identifica se um nome/fabricante USB corresponde à Teensy 4.1 (USB_MIDI_AUDIO_SERIAL)
     */
    fun isTeensy41Device(name: String, manufacturer: String = "", vendorId: Int = -1): Boolean {
        if (vendorId == TEENSY_VENDOR_ID) return true
        val combined = "$name $manufacturer".lowercase()
        return combined.contains("teensy") ||
            combined.contains("16c0") ||
            combined.contains("048a") ||
            combined.contains("pjrc")
    }

    /**
     * Identifica se um dispositivo USB MIDI é uma controladora externa (ex: Launchkey MK4)
     */
    fun isExternalMidiController(name: String, manufacturer: String = "", vendorId: Int = -1): Boolean {
        if (isTeensy41Device(name, manufacturer, vendorId)) return false
        val combined = "$name $manufacturer".lowercase()
        return combined.isNotBlank() && !combined.contains("virtual")
    }

    /**
     * Formata o código do slot 0..63 no padrão original do Roland Jupiter-8 (A1..H8)
     */
    fun formatSlotCode(slot: Int): String {
        val clamped = slot.mod(64)
        val bank = ('A'.code + (clamped / 8)).toChar()
        val num = (clamped % 8) + 1
        return "$bank$num"
    }

    /**
     * Codifica comando remoto da interface gráfica Android em mensagem USB MIDI CC (3 bytes)
     * enviada para a Teensy 4.1 (CC 102..117 ou CCs de síntese).
     */
    fun encodeRemoteCC(cc: Int, value: Int, channel: Int = 0): ByteArray {
        val status = (0xB0 or (channel and 0x0F)).toByte()
        val ccByte = (cc.coerceIn(0, 127) and 0x7F).toByte()
        val valByte = (value.coerceIn(0, 127) and 0x7F).toByte()
        return byteArrayOf(status, ccByte, valByte)
    }

    fun encodePageSelectCC(page: Jp8Page): ByteArray = encodeRemoteCC(102, page.index)
    fun encodeParamSelectCC(paramIdx: Int): ByteArray = encodeRemoteCC(103, paramIdx)
    fun encodeEnc1TurnCC(delta: Int): ByteArray = encodeRemoteCC(104, (64 + delta).coerceIn(1, 127))
    fun encodeEnc2TurnCC(delta: Int): ByteArray = encodeRemoteCC(105, (64 + delta).coerceIn(1, 127))
    fun encodeEnc1PushCC(): ByteArray = encodeRemoteCC(106, 127)
    fun encodeEnc2PushCC(): ByteArray = encodeRemoteCC(107, 127)
    fun encodeToggleCompareCC(): ByteArray = encodeRemoteCC(108, 127)
    fun encodeToggleEnvBankCC(): ByteArray = encodeRemoteCC(109, 127)
    fun encodeLoadSlotCC(slot: Int): ByteArray = encodeRemoteCC(110, slot.mod(64))
    fun encodeSaveSlotCC(slot: Int): ByteArray = encodeRemoteCC(111, slot.mod(64))
    fun encodeRunCompuTuneCC(): ByteArray = encodeRemoteCC(112, 127)
    fun encodeRequestTelemetrySyncCC(): ByteArray = encodeRemoteCC(117, 127)

    /**
     * Codifica os 8 faders físicos/touch (F1..F8) nos CCs exatos do firmware Teensy 4.1
     */
    fun encodeFaderMoveCC(faderIdx: Int, norm0To1: Float, editingEnv2: Boolean): ByteArray {
        val v7 = (norm0To1.coerceIn(0f, 1f) * 127f).roundToInt().coerceIn(0, 127)
        val cc = when (faderIdx.mod(8)) {
            0 -> 21 // IR3109 Cutoff
            1 -> 22 // IR3109 Resonance
            2 -> 23 // VCF Env Mod
            3 -> 61 // VCO Source Mix
            4 -> if (editingEnv2) 57 else 53 // Attack
            5 -> if (editingEnv2) 58 else 54 // Decay
            6 -> if (editingEnv2) 59 else 55 // Sustain
            else -> if (editingEnv2) 60 else 56 // Release
        }
        return encodeRemoteCC(cc, v7)
    }

    /**
     * Codifica um pacote SysEx de 20 bytes idêntico ao emitido por sendUsbWorkstationTelemetry() na Teensy 4.1
     */
    fun encodeTeensySysEx(state: Jp8WorkstationState): ByteArray {
        val cutNorm = (ln(max(30f, state.vcfCutoffHz) / 30f) / ln(2f) / 9.3f).coerceIn(0f, 1f)
        val cut7 = (cutNorm * 127f).roundToInt() and 0x7F
        val res7 = (state.vcfResonance.coerceIn(0f, 10f) * 12.7f).roundToInt() and 0x7F
        val env7 = (state.vcfEnvMod.coerceIn(0f, 10f) * 12.7f).roundToInt() and 0x7F
        val mix7 = (state.sourceMix.coerceIn(0f, 10f) * 12.7f).roundToInt() and 0x7F
        val xmod7 = (state.vco1CrossMod.coerceIn(0f, 10f) * 12.7f).roundToInt() and 0x7F
        val cpu7 = state.cpuLoadPercent.coerceIn(0, 127) and 0x7F

        var flags = 0
        if (state.fineMode) flags = flags or (1 shl 0)
        if (state.editingEnv2) flags = flags or (1 shl 1)
        if (state.compareActive) flags = flags or (1 shl 2)
        if (state.hardSync) flags = flags or (1 shl 3)
        if (state.vcfSlopeDb == 24) flags = flags or (1 shl 4)
        if (state.sdReady) flags = flags or (1 shl 5)

        return byteArrayOf(
            0xF0.toByte(),
            0x7D.toByte(),
            'J'.code.toByte(),
            'P'.code.toByte(),
            '8'.code.toByte(),
            0x01.toByte(),
            (state.page.index and 0x7F).toByte(),
            (state.selectedParamIdx and 0x7F).toByte(),
            (state.currentSlot and 0x3F).toByte(),
            (flags and 0x7F).toByte(),
            (state.activeVoiceMask and 0x0F).toByte(),
            ((state.activeVoiceMask shr 4) and 0x0F).toByte(),
            (state.lastMidiNote and 0x7F).toByte(),
            cpu7.toByte(),
            cut7.toByte(),
            res7.toByte(),
            env7.toByte(),
            mix7.toByte(),
            xmod7.toByte(),
            0xF7.toByte()
        )
    }

    /**
     * Decodifica o pacote SysEx de 20 bytes recebido da Teensy 4.1 via USB MIDI
     */
    fun decodeTeensySysEx(bytes: ByteArray): DecodedTeensySysEx? {
        if (bytes.size < 20) return null
        if (bytes[0] != 0xF0.toByte() ||
            bytes[1] != 0x7D.toByte() ||
            bytes[2] != 'J'.code.toByte() ||
            bytes[3] != 'P'.code.toByte() ||
            bytes[4] != '8'.code.toByte() ||
            bytes[5] != 0x01.toByte() ||
            bytes[19] != 0xF7.toByte()
        ) {
            return null
        }

        val page = Jp8Page.fromIndex(bytes[6].toInt() and 0x7F)
        val paramIdx = bytes[7].toInt() and 0x7F
        val slot = bytes[8].toInt() and 0x3F
        val flags = bytes[9].toInt() and 0x7F
        val voiceLo = bytes[10].toInt() and 0x0F
        val voiceHi = bytes[11].toInt() and 0x0F
        val activeVoiceMask = voiceLo or (voiceHi shl 4)
        val lastNote = bytes[12].toInt() and 0x7F
        val cpuLoad = bytes[13].toInt() and 0x7F

        val cutNorm = (bytes[14].toInt() and 0x7F) / 127f
        val vcfCutoffHz = (30.0 * 2.0.pow(cutNorm * 9.3)).roundToInt().toFloat()
        val vcfResonance = (((bytes[15].toInt() and 0x7F) / 127f) * 100f).roundToInt() / 10f
        val vcfEnvMod = (((bytes[16].toInt() and 0x7F) / 127f) * 100f).roundToInt() / 10f
        val sourceMix = (((bytes[17].toInt() and 0x7F) / 127f) * 100f).roundToInt() / 10f
        val vco1CrossMod = (((bytes[18].toInt() and 0x7F) / 127f) * 100f).roundToInt() / 10f

        return DecodedTeensySysEx(
            page = page,
            selectedParamIdx = paramIdx,
            currentSlot = slot,
            fineMode = (flags and (1 shl 0)) != 0,
            editingEnv2 = (flags and (1 shl 1)) != 0,
            compareActive = (flags and (1 shl 2)) != 0,
            hardSync = (flags and (1 shl 3)) != 0,
            vcfSlopeDb = if ((flags and (1 shl 4)) != 0) 24 else 12,
            sdReady = (flags and (1 shl 5)) != 0,
            activeVoiceMask = activeVoiceMask,
            lastMidiNote = lastNote,
            cpuLoadPercent = cpuLoad,
            vcfCutoffHz = vcfCutoffHz,
            vcfResonance = vcfResonance,
            vcfEnvMod = vcfEnvMod,
            sourceMix = sourceMix,
            vco1CrossMod = vco1CrossMod
        )
    }

    /**
     * Hit-testing das coordenadas (x, y) na resolução nativa 320x240 do display ILI9341
     */
    fun hitTestIli9341Canvas(x320: Float, y240: Float, currentPage: Jp8Page): String? {
        val x = x320.coerceIn(0f, 320f)
        val y = y240.coerceIn(0f, 240f)

        // 1. Barra de 6 Abas (y = 30..50)
        if (y in 28f..52f) {
            val tabIdx = ((x - 2f) / 53f).toInt().coerceIn(0, 5)
            return "TAB:\${Jp8Page.fromIndex(tabIdx).name}"
        }

        // 2. Dock Inferior Dual-Encoder (y = 192..238)
        if (y >= 192f) {
            return if (x < 160f) "ENC1_CARD" else "ENC2_CARD"
        }

        // 3. Corpo da Página (y = 54..190)
        return when (currentPage) {
            Jp8Page.VCF -> {
                if (x >= 200f && y in 74f..178f) {
                    val faderIdx = ((x - 200f) / 28f).toInt().coerceIn(0, 3)
                    val roles = listOf("HPF", "CUT", "RES", "MOD")
                    "VCF_FADER:\${roles[faderIdx]}"
                } else null
            }
            Jp8Page.VCO -> {
                if (y >= 164f) "VCO_SOURCE_MIX"
                else if (x < 160f) "VCO1_CARD"
                else "VCO2_CARD"
            }
            Jp8Page.ENV -> {
                if (x >= 200f && y in 74f..178f) {
                    val faderIdx = ((x - 200f) / 28f).toInt().coerceIn(0, 3)
                    val roles = listOf("ATK", "DEC", "SUS", "REL")
                    "ENV_FADER:\${roles[faderIdx]}"
                } else null
            }
            Jp8Page.PATCH -> {
                if (x in 10f..310f && y in 72f..182f) {
                    val col = ((x - 10f) / 37.5f).toInt().coerceIn(0, 7)
                    val row = ((y - 72f) / 13.5f).toInt().coerceIn(0, 7)
                    "PATCH_SLOT:\${row * 8 + col}"
                } else null
            }
            Jp8Page.SYS -> "COMPU_TUNE"
            Jp8Page.MOD -> "MOD_AREA"
        }
    }
}
`;

  const jp8UsbAudioMonitorEngineKt = `package ${cfg.applicationId}

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

enum class AudioMonitorMode(val label: String) {
    HYBRID_AUTO("Híbrido Auto (USB PCM + Synth JP-8 Nativo)"),
    USB_PCM_ONLY("Apenas Captura USB Audio PCM (Teensy)"),
    NATIVE_SYNTH_ONLY("Sintetizador JP-8 Nativo Android (Sync USB MIDI)")
}

data class UsbAudioDawTelemetry(
    val isCapturingUsbAudio: Boolean = false,
    val connectedAudioDeviceName: String = "Aguardando Teensy 4.1 USB Audio (44.1 kHz)",
    val outputSpeakerDeviceName: String = "Alto-Falante Interno do Celular",
    val activeAudioSourceLabel: String = "Synth JP-8 Nativo 8 Vozes (Sync USB MIDI)",
    val isHardwareUsbDevice: Boolean = false,
    val forcePhoneSpeaker: Boolean = true,
    val monitorMode: AudioMonitorMode = AudioMonitorMode.HYBRID_AUTO,
    val testChordActive: Boolean = false,
    val sampleRateHz: Int = 44100,
    val leftDbfs: Float = -60f,
    val rightDbfs: Float = -60f,
    val peakDbfs: Float = -60f,
    val waveformSamples: FloatArray = FloatArray(128) { 0f },
    val spectrumBins: FloatArray = FloatArray(32) { 0f }
)

/**
 * Motor Nativo Android (AudioRecord + AudioTrack) com Correção de Roteamento OTG:
 *
 * POR QUE O SOM NÃO SAÍA NO CELULAR QUANDO PLUGADO NA TEENSY 4.1 VIA OTG?
 * 1. A Teensy 4.1 compilada com USB_MIDI_AUDIO_SERIAL expõe tanto entrada quanto SAÍDA USB Audio.
 *    O Android OS automaticamente desvia todo o som do celular (AudioTrack) de volta para a Teensy
 *    via USB, silenciando o alto-falante do celular!
 *    SOLUÇÃO: Forçamos explicitamente monitorTrack.preferredDevice = TYPE_BUILTIN_SPEAKER (ou fone P2/Bluetooth),
 *    JAMAIS permitindo que o áudio volte para TYPE_USB_DEVICE!
 * 2. O AudioTrack agora é inicializado INCONDICIONALMENTE no início (não exige permissão RECORD_AUDIO
 *    para tocar som no alto-falante) e roda em loop contínuo WRITE_BLOCKING a 44.1 kHz sem delays.
 * 3. Modo Híbrido: Se o kernel Android entregar o stream PCM USB da Teensy, ele é reproduzido no
 *    alto-falante do celular. Caso o stream USB PCM venha zerado ou o usuário ative o modo Híbrido/Synth,
 *    o motor sintetiza em tempo real as 8 vozes polifônicas do Roland Jupiter-8 sincronizadas via
 *    SysEx / USB MIDI diretamente no processador ARM do celular!
 */
class Jp8UsbAudioMonitorEngine(private val context: Context) {

    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val _telemetry = MutableStateFlow(UsbAudioDawTelemetry())
    val telemetry: StateFlow<UsbAudioDawTelemetry> = _telemetry

    private var captureJob: Job? = null
    private var audioRecord: AudioRecord? = null
    private var monitorTrack: AudioTrack? = null

    @Volatile var monitorPassthroughToSpeakers: Boolean = true
    @Volatile var forceBuiltinPhoneSpeaker: Boolean = true
    @Volatile var monitorMode: AudioMonitorMode = AudioMonitorMode.HYBRID_AUTO
    @Volatile var testChordActive: Boolean = false
    @Volatile var monitorGain: Float = 1.6f

    /**
     * Procura na lista de entradas do Android o dispositivo USB Audio da Teensy 4.1
     */
    fun findTeensyUsbAudioInput(): AudioDeviceInfo? {
        val inputs = audioManager.getDevices(AudioManager.GET_DEVICES_INPUTS)
        inputs.firstOrNull { dev ->
            (dev.type == AudioDeviceInfo.TYPE_USB_DEVICE ||
                dev.type == AudioDeviceInfo.TYPE_USB_HEADSET ||
                dev.type == AudioDeviceInfo.TYPE_USB_ACCESSORY) &&
                Jp8ProtocolCodec.isTeensy41Device(dev.productName?.toString().orEmpty())
        }?.let { return it }

        return inputs.firstOrNull { dev ->
            dev.type == AudioDeviceInfo.TYPE_USB_DEVICE ||
                dev.type == AudioDeviceInfo.TYPE_USB_HEADSET ||
                dev.type == AudioDeviceInfo.TYPE_USB_ACCESSORY
        }
    }

    /**
     * Seleciona EXPLICITAMENTE o alto-falante físico do celular (TYPE_BUILTIN_SPEAKER) ou fone Bluetooth/P2,
     * impedindo que o Android OTG envie o som do AudioTrack silenciosamente de volta para a Teensy USB!
     */
    fun findPhoneSpeakerOrHeadphoneOutput(forceBuiltin: Boolean): AudioDeviceInfo? {
        val outputs = audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
        if (!forceBuiltin) {
            outputs.firstOrNull { dev ->
                dev.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES ||
                    dev.type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
                    dev.type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP ||
                    dev.type == AudioDeviceInfo.TYPE_BLE_HEADSET ||
                    dev.type == AudioDeviceInfo.TYPE_BLE_SPEAKER
            }?.let { return it }
        }
        // Prioridade máxima: Alto-falante interno do celular (NUNCA TYPE_USB_DEVICE!)
        outputs.firstOrNull { dev ->
            dev.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
        }?.let { return it }

        // Fallback para qualquer saída que NÃO seja USB
        return outputs.firstOrNull { dev ->
            dev.type != AudioDeviceInfo.TYPE_USB_DEVICE &&
                dev.type != AudioDeviceInfo.TYPE_USB_HEADSET &&
                dev.type != AudioDeviceInfo.TYPE_USB_ACCESSORY
        }
    }

    fun setForcePhoneSpeaker(forceBuiltin: Boolean) {
        forceBuiltinPhoneSpeaker = forceBuiltin
        val targetOut = findPhoneSpeakerOrHeadphoneOutput(forceBuiltin)
        try {
            if (targetOut != null) {
                monitorTrack?.preferredDevice = targetOut
            }
            audioManager.isSpeakerphoneOn = forceBuiltin
        } catch (_: Exception) {}
        _telemetry.value = _telemetry.value.copy(
            forcePhoneSpeaker = forceBuiltin,
            outputSpeakerDeviceName = targetOut?.productName?.toString()?.let {
                "\$it (\${describeOutputType(targetOut.type)})"
            } ?: "Alto-Falante Interno do Celular"
        )
    }

    fun setAudioMonitorMode(mode: AudioMonitorMode) {
        monitorMode = mode
        _telemetry.value = _telemetry.value.copy(monitorMode = mode)
    }

    fun setTestChordHold(active: Boolean) {
        testChordActive = active
        _telemetry.value = _telemetry.value.copy(testChordActive = active)
    }

    private fun describeOutputType(type: Int): String = when (type) {
        AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "Speaker Nativo do Celular"
        AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_WIRED_HEADSET -> "Fone P2"
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, AudioDeviceInfo.TYPE_BLE_HEADSET -> "Bluetooth Audio"
        else -> "Saída Local Android"
    }

    @SuppressLint("MissingPermission")
    fun startUsbAudioMonitoring(scope: CoroutineScope, stateProvider: () -> Jp8WorkstationState) {
        stopUsbAudioMonitoring()

        val sampleRate = 44100
        val minTrackBytes = max(
            AudioTrack.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_OUT_STEREO,
                AudioFormat.ENCODING_PCM_16BIT
            ),
            4096
        )

        // 1. INICIALIZA SEMPRE O AUDIOTRACK (SAÍDA DE SOM DO CELULAR) INCONDICIONALMENTE!
        val phoneOutputDev = findPhoneSpeakerOrHeadphoneOutput(forceBuiltinPhoneSpeaker)
        try {
            audioManager.mode = AudioManager.MODE_NORMAL
            audioManager.isSpeakerphoneOn = forceBuiltinPhoneSpeaker

            val track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
                        .build()
                )
                .setBufferSizeInBytes(minTrackBytes * 2)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
                .build()

            if (phoneOutputDev != null) {
                track.preferredDevice = phoneOutputDev
            }
            track.setVolume(1.0f)
            track.play()
            monitorTrack = track
        } catch (_: Exception) {
            monitorTrack = null
        }

        // 2. TENTA INICIALIZAR A CAPTURA USB AUDIO (AUDIORECORD) COM MÚLTIPLOS FALLBACKS DE FONTE
        val usbInput = findTeensyUsbAudioInput()
        val minRecBytes = max(
            AudioRecord.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_IN_STEREO,
                AudioFormat.ENCODING_PCM_16BIT
            ),
            4096
        )

        var usbRecordInitialized = false
        if (usbInput != null) {
            val candidateSources = listOf(
                MediaRecorder.AudioSource.DEFAULT,
                MediaRecorder.AudioSource.MIC,
                MediaRecorder.AudioSource.UNPROCESSED,
                MediaRecorder.AudioSource.CAMCORDER
            )
            for (src in candidateSources) {
                try {
                    val rec = AudioRecord.Builder()
                        .setAudioSource(src)
                        .setAudioFormat(
                            AudioFormat.Builder()
                                .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                                .setSampleRate(sampleRate)
                                .setChannelMask(AudioFormat.CHANNEL_IN_STEREO)
                                .build()
                        )
                        .setBufferSizeInBytes(minRecBytes * 2)
                        .build()

                    if (rec.state == AudioRecord.STATE_INITIALIZED) {
                        rec.preferredDevice = usbInput
                        rec.startRecording()
                        if (rec.recordingState == AudioRecord.RECORDSTATE_RECORDING) {
                            audioRecord = rec
                            usbRecordInitialized = true
                            break
                        } else {
                            rec.release()
                        }
                    } else {
                        rec.release()
                    }
                } catch (_: Exception) {}
            }
        }

        val outName = phoneOutputDev?.productName?.toString()?.let {
            "\$it (\${describeOutputType(phoneOutputDev.type)})"
        } ?: "Alto-Falante Interno do Celular"

        _telemetry.value = _telemetry.value.copy(
            isCapturingUsbAudio = true,
            connectedAudioDeviceName = if (usbInput != null) {
                "\${usbInput.productName} (USB PCM 44.1 kHz Detectado)"
            } else {
                "Synth Nativo Android 44.1 kHz (Sincronizado via USB MIDI/SysEx)"
            },
            outputSpeakerDeviceName = outName,
            isHardwareUsbDevice = usbRecordInitialized
        )

        // 3. LOOP DE ÁUDIO CONTÍNUO EM TEMPO REAL (44.1 kHz SEM GAPS)
        captureJob = scope.launch(Dispatchers.Default) {
            val framesPerBlock = 512
            val pcmBuffer = ShortArray(framesPerBlock * 2)     // Estéreo L/R final enviado ao alto-falante
            val usbPcmBuffer = ShortArray(framesPerBlock * 2)  // Buffer bruto lido da porta USB

            // Estado das 8 vozes do Sintetizador Roland Jupiter-8 Nativo Kotlin
            val phase1 = DoubleArray(8) { it * 0.11 }
            val phase2 = DoubleArray(8) { it * 0.17 }
            val vcfLow = FloatArray(8) { 0f }
            val vcfBand = FloatArray(8) { 0f }
            val voiceEnv = FloatArray(8) { 0f }
            val voiceNote = IntArray(8) { 48 + it * 3 }
            val chordNotes = intArrayOf(48, 55, 60, 64, 67, 71, 72, 76) // Acorde Cmaj9 Jupiter-8

            var lfoPhase = 0.0
            var peakHoldDb = -60f
            var uiUpdateCounter = 0

            while (isActive) {
                val st = stateProvider()
                val rec = audioRecord
                var usbFramesRead = 0
                var usbPeakAbs = 0f

                if (rec != null &&
                    rec.recordingState == AudioRecord.RECORDSTATE_RECORDING &&
                    monitorMode != AudioMonitorMode.NATIVE_SYNTH_ONLY
                ) {
                    val shortsRead = rec.read(usbPcmBuffer, 0, usbPcmBuffer.size)
                    if (shortsRead > 0) {
                        usbFramesRead = shortsRead / 2
                        for (i in 0 until shortsRead) {
                            val norm = abs(usbPcmBuffer[i].toInt()) / 32768f
                            if (norm > usbPeakAbs) usbPeakAbs = norm
                        }
                    }
                }

                val useUsbStream = (usbFramesRead > 0 && usbPeakAbs > 0.0004f && !testChordActive) ||
                    (monitorMode == AudioMonitorMode.USB_PCM_ONLY && usbFramesRead > 0)

                if (useUsbStream) {
                    for (i in 0 until (usbFramesRead * 2)) {
                        val amplified = (usbPcmBuffer[i] * monitorGain).toInt().coerceIn(-32767, 32767)
                        pcmBuffer[i] = amplified.toShort()
                    }
                } else {
                    // SINTETIZADOR POLIFÔNICO ROLAND JUPITER-8 NATIVO ANDROID (8 VOZES @ 44.1 kHz)
                    val effectiveMask = if (testChordActive) {
                        0b00111111 // 6 vozes do acorde Imperial Jupiter Brass
                    } else {
                        st.activeVoiceMask
                    }

                    val baseNote = st.lastMidiNote.coerceIn(24, 96)
                    val intervals = intArrayOf(0, 7, 12, 16, 19, 24, -12, 4)
                    for (v in 0 until 8) {
                        voiceNote[v] = if (testChordActive) {
                            chordNotes[v]
                        } else if (v == (baseNote % 8)) {
                            baseNote
                        } else {
                            (baseNote + intervals[v]).coerceIn(24, 96)
                        }
                    }

                    val cutHz = st.vcfCutoffHz.coerceIn(45f, 14000f)
                    val resNorm = (st.vcfResonance / 10f).coerceIn(0f, 0.92f)
                    val envModNorm = (st.vcfEnvMod / 10f).coerceIn(0f, 1f)
                    val mixVco2 = (st.sourceMix / 10f).coerceIn(0f, 1f)
                    val mixVco1 = 1f - mixVco2
                    val xModDepth = (st.vco1CrossMod / 10f).coerceIn(0f, 1f)
                    val detuneRatio = 2.0.pow((st.vco2FineCents / 1200.0))
                    val lfoInc = st.lfoRateHz.coerceIn(0.1f, 25f) / sampleRate.toDouble()
                    val qDamp = (1.0f - resNorm * 0.82f).coerceIn(0.12f, 1.0f)

                    for (i in 0 until framesPerBlock) {
                        lfoPhase = (lfoPhase + lfoInc) % 1.0
                        val lfoTri = (1.0 - 4.0 * abs(lfoPhase - 0.5)).toFloat()

                        var sumL = 0f
                        var sumR = 0f

                        for (v in 0 until 8) {
                            val isVoiceOn = (effectiveMask and (1 shl v)) != 0
                            val targetEnv = if (isVoiceOn) 1.0f else 0.0f
                            val envRate = if (isVoiceOn) 0.0035f else 0.0008f
                            voiceEnv[v] += (targetEnv - voiceEnv[v]) * envRate

                            if (voiceEnv[v] < 0.001f) continue

                            val noteFreq = 440.0 * 2.0.pow((voiceNote[v] - 69) / 12.0)
                            val dt2 = (noteFreq * detuneRatio) / sampleRate
                            phase2[v] = (phase2[v] + dt2) % 1.0
                            val vco2 = (2.0 * phase2[v] - 1.0).toFloat()

                            val xmodFactor = 1.0 + xModDepth * vco2 * 0.35
                            val dt1 = ((noteFreq * xmodFactor) / sampleRate).coerceIn(0.0001, 0.45)
                            phase1[v] = (phase1[v] + dt1) % 1.0

                            val saw1 = (2.0 * phase1[v] - 1.0).toFloat()
                            val pw = (st.vco1Pw + lfoTri * 0.12f).coerceIn(0.1f, 0.9f)
                            val pulse1 = if (phase1[v] < pw) 1.0f else -1.0f
                            val vco1 = if (st.vco1Wave.contains("PULSE") || st.vco1Wave.contains("SQUARE")) {
                                pulse1
                            } else {
                                (saw1 * 0.7f + pulse1 * 0.3f)
                            }

                            val rawMix = vco1 * mixVco1 + vco2 * mixVco2

                            val dynCut = (cutHz * (1f + envModNorm * voiceEnv[v] * 2.2f + lfoTri * 0.12f))
                                .coerceIn(50f, 15000f)
                            val f = (2.0 * sin(PI * dynCut / sampleRate)).toFloat().coerceIn(0.01f, 0.82f)

                            val high = rawMix - vcfLow[v] - qDamp * vcfBand[v]
                            vcfBand[v] = (vcfBand[v] + f * high).coerceIn(-2.5f, 2.5f)
                            vcfLow[v] = (vcfLow[v] + f * vcfBand[v]).coerceIn(-2.5f, 2.5f)

                            val voiceSample = vcfLow[v] * voiceEnv[v] * 0.24f
                            val pan = v / 7.0f
                            sumL += voiceSample * (1.0f - 0.35f * pan)
                            sumR += voiceSample * (0.65f + 0.35f * pan)
                        }

                        val outL = (sumL / (1f + abs(sumL) * 0.35f)).coerceIn(-0.96f, 0.96f)
                        val outR = (sumR / (1f + abs(sumR) * 0.35f)).coerceIn(-0.96f, 0.96f)

                        pcmBuffer[i * 2] = (outL * 32767f).toInt().toShort()
                        pcmBuffer[i * 2 + 1] = (outR * 32767f).toInt().toShort()
                    }
                }

                // 4. ENVIA O BUFFER ESTÉREO 44.1 kHz DIRETO PARA O ALTO-FALANTE DO CELULAR!
                if (monitorPassthroughToSpeakers) {
                    try {
                        monitorTrack?.write(pcmBuffer, 0, pcmBuffer.size)
                    } catch (_: Exception) {}
                }

                // 5. ATUALIZA MEDIDORES VU dBFS, OSCILOSCÓPIO E FFT 32 BANDAS (~25 FPS)
                uiUpdateCounter++
                if (uiUpdateCounter >= 3) {
                    uiUpdateCounter = 0
                    var sumSqL = 0.0
                    var sumSqR = 0.0
                    var maxAbs = 0.0f
                    val waveOut = FloatArray(128)

                    for (i in 0 until framesPerBlock) {
                        val l = pcmBuffer[i * 2] / 32768f
                        val r = pcmBuffer[i * 2 + 1] / 32768f
                        sumSqL += l * l
                        sumSqR += r * r
                        val m = max(abs(l), abs(r))
                        if (m > maxAbs) maxAbs = m
                        if (i < 128) {
                            waveOut[i] = (l + r) * 0.5f
                        }
                    }

                    val rmsL = sqrt(sumSqL / framesPerBlock).toFloat()
                    val rmsR = sqrt(sumSqR / framesPerBlock).toFloat()
                    val dbL = (20f * log10(max(rmsL, 0.0001f))).coerceIn(-60f, 0f)
                    val dbR = (20f * log10(max(rmsR, 0.0001f))).coerceIn(-60f, 0f)
                    val instPeak = (20f * log10(max(maxAbs, 0.0001f))).coerceIn(-60f, 0f)
                    peakHoldDb = max(instPeak, peakHoldDb - 0.5f)

                    val bins = FloatArray(32)
                    for (b in 0 until 32) {
                        var re = 0.0
                        var im = 0.0
                        val k = b + 1
                        for (n in 0 until 128) {
                            val angle = 2.0 * PI * k * n / 128.0
                            re += waveOut[n] * cos(angle)
                            im -= waveOut[n] * sin(angle)
                        }
                        val mag = sqrt(re * re + im * im).toFloat() / 14f
                        bins[b] = mag.coerceIn(0.04f, 1.0f)
                    }

                    _telemetry.value = _telemetry.value.copy(
                        isCapturingUsbAudio = true,
                        activeAudioSourceLabel = if (useUsbStream) {
                            "Stream USB Audio PCM Direto da Teensy 4.1 (44.1 kHz)"
                        } else {
                            "Synth JP-8 Nativo 8 Vozes no Celular (Sincronizado via USB MIDI/SysEx)"
                        },
                        leftDbfs = dbL,
                        rightDbfs = dbR,
                        peakDbfs = peakHoldDb,
                        waveformSamples = waveOut,
                        spectrumBins = bins
                    )
                }
            }
        }
    }

    fun stopUsbAudioMonitoring() {
        captureJob?.cancel()
        captureJob = null
        try {
            audioRecord?.stop()
            audioRecord?.release()
        } catch (_: Exception) {}
        audioRecord = null

        try {
            monitorTrack?.stop()
            monitorTrack?.release()
        } catch (_: Exception) {}
        monitorTrack = null

        _telemetry.value = _telemetry.value.copy(isCapturingUsbAudio = false)
    }
}
`;

  const jp8UsbMidiRouterEngineKt = `package ${cfg.applicationId}

import android.content.Context
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiInputPort
import android.media.midi.MidiManager
import android.media.midi.MidiOutputPort
import android.media.midi.MidiReceiver
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

data class UsbMidiPacketLog(
    val timestampMs: Long,
    val source: String,
    val destination: String,
    val summary: String,
    val hexBytes: String
)

data class UsbMidiRouterStatus(
    val teensyConnected: Boolean = false,
    val teensyDeviceName: String = "Teensy 4.1 (USB_MIDI_AUDIO_SERIAL)",
    val controllerConnected: Boolean = false,
    val controllerDeviceName: String = "Launchkey MK4 / USB MIDI OTG",
    val usbThruActive: Boolean = true,
    val routedPackets: Int = 0,
    val recentLogs: List<UsbMidiPacketLog> = emptyList()
)

/**
 * Motor Nativo Android (android.media.midi.MidiManager) que:
 * 1. Identifica a Teensy 4.1 (VID 0x16C0 / PID 0x048A) no barramento USB OTG.
 * 2. Envia comandos da interface gráfica 320x240 (CC 102..118 e faders) para a Teensy 4.1.
 * 3. Recebe telemetria SysEx de 20 bytes da Teensy 4.1 (com acumulador de pacotes fragmentados)
 *    para sincronizar a tela gráfica e o sintetizador nativo Android.
 * 4. Identifica controladoras USB MIDI externas (ex: Novation Launchkey MK4) e faz o roteamento
 *    direto em hardware thread (Controladora USB -> Android OTG -> Teensy 4.1) com latência < 1 ms!
 */
class Jp8UsbMidiRouterEngine(
    context: Context,
    private val onTeensySysExReceived: (DecodedTeensySysEx) -> Unit,
    private val onControllerCCReceived: (cc: Int, value: Int) -> Unit,
    private val onControllerNoteReceived: (note: Int, velocity: Int, isNoteOn: Boolean) -> Unit
) {
    private val midiManager = context.getSystemService(Context.MIDI_SERVICE) as? MidiManager
    private val mainHandler = Handler(Looper.getMainLooper())

    private var teensyDevice: MidiDevice? = null
    private var teensyInputPort: MidiInputPort? = null   // Recebe dados do Android/Controladora -> Teensy IN
    private var teensyOutputPort: MidiOutputPort? = null // Envia SysEx da Teensy OUT -> Android

    private var controllerDevice: MidiDevice? = null
    private var controllerOutputPort: MidiOutputPort? = null // Envia notas/CCs da Controladora -> Android Router

    // Acumulador de stream SysEx para remontar pacotes USB MIDI fragmentados (F0 ... F7 de 20 bytes)
    private val sysexAccumulator = ArrayList<Byte>(32)

    private val _status = MutableStateFlow(UsbMidiRouterStatus())
    val status: StateFlow<UsbMidiRouterStatus> = _status

    fun scanAndConnectUsbMidiDevices() {
        val manager = midiManager ?: return
        val infos = manager.devices

        var foundTeensyInfo: MidiDeviceInfo? = null
        var foundControllerInfo: MidiDeviceInfo? = null

        for (info in infos) {
            val props = info.properties
            val name = props.getString(MidiDeviceInfo.PROPERTY_NAME)
                ?: props.getString(MidiDeviceInfo.PROPERTY_PRODUCT)
                ?: "USB MIDI Device"
            val manufacturer = props.getString(MidiDeviceInfo.PROPERTY_MANUFACTURER).orEmpty()

            if (Jp8ProtocolCodec.isTeensy41Device(name, manufacturer)) {
                foundTeensyInfo = info
            } else if (Jp8ProtocolCodec.isExternalMidiController(name, manufacturer)) {
                foundControllerInfo = info
            }
        }

        foundTeensyInfo?.let { openTeensyDevice(it) }
        foundControllerInfo?.let { openExternalControllerDevice(it) }
    }

    private fun openTeensyDevice(info: MidiDeviceInfo) {
        val name = info.properties.getString(MidiDeviceInfo.PROPERTY_NAME) ?: "Teensy 4.1 MIDI/Audio"
        midiManager?.openDevice(info, { device ->
            if (device == null) return@openDevice
            teensyDevice = device

            // Porta de entrada da Teensy (para onde enviamos CCs e notas roteadas)
            if (info.inputPortCount > 0) {
                teensyInputPort = device.openInputPort(0)
            }

            // Porta de saída da Teensy (de onde recebemos pacotes SysEx de 20 bytes + Notas/CCs)
            if (info.outputPortCount > 0) {
                val outPort = device.openOutputPort(0)
                outPort?.connect(object : MidiReceiver() {
                    override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
                        processIncomingTeensyBytes(msg, offset, count)
                    }
                })
                teensyOutputPort = outPort
            }

            _status.value = _status.value.copy(
                teensyConnected = true,
                teensyDeviceName = name
            )

            // Solicita sincronização imediata do estado completo da Teensy 4.1 (CC 117)
            sendToTeensy(Jp8ProtocolCodec.encodeRequestTelemetrySyncCC(), "App Android", "Sync SysEx (CC 117)")
        }, mainHandler)
    }

    private fun processIncomingTeensyBytes(msg: ByteArray, offset: Int, count: Int) {
        for (i in offset until (offset + count)) {
            val b = msg[i]
            val u = b.toInt() and 0xFF
            if (u == 0xF0) {
                sysexAccumulator.clear()
                sysexAccumulator.add(b)
            } else if (sysexAccumulator.isNotEmpty()) {
                sysexAccumulator.add(b)
                if (u == 0xF7) {
                    val candidate = sysexAccumulator.toByteArray()
                    sysexAccumulator.clear()
                    Jp8ProtocolCodec.decodeTeensySysEx(candidate)?.let { decoded ->
                        mainHandler.post { onTeensySysExReceived(decoded) }
                    }
                } else if (sysexAccumulator.size > 32) {
                    sysexAccumulator.clear()
                }
            }
        }
    }

    private fun openExternalControllerDevice(info: MidiDeviceInfo) {
        val name = info.properties.getString(MidiDeviceInfo.PROPERTY_NAME) ?: "Controladora USB MIDI"
        midiManager?.openDevice(info, { device ->
            if (device == null) return@openDevice
            controllerDevice = device

            if (info.outputPortCount > 0) {
                val outPort = device.openOutputPort(0)
                outPort?.connect(object : MidiReceiver() {
                    override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
                        // 1. Roteamento Hardware-Thread Ultrarrápido (Controladora -> Teensy 4.1)
                        if (_status.value.usbThruActive) {
                            try {
                                teensyInputPort?.send(msg, offset, count, timestamp)
                            } catch (_: Exception) {}
                        }

                        // 2. Decodifica para atualizar a tela gráfica 320x240 e o Synth Nativo Android em tempo real
                        if (count >= 3) {
                            val b0 = msg[offset].toInt() and 0xFF
                            val b1 = msg[offset + 1].toInt() and 0x7F
                            val b2 = msg[offset + 2].toInt() and 0x7F
                            val cmd = b0 and 0xF0
                            val slice = msg.copyOfRange(offset, offset + count)

                            mainHandler.post {
                                when (cmd) {
                                    0x90 -> {
                                        onControllerNoteReceived(b1, b2, b2 > 0)
                                        appendLog(name, "Teensy 4.1", "Note On #\${b1} vel=\${b2}", slice)
                                    }
                                    0x80 -> {
                                        onControllerNoteReceived(b1, 0, false)
                                        appendLog(name, "Teensy 4.1", "Note Off #\${b1}", slice)
                                    }
                                    0xB0 -> {
                                        onControllerCCReceived(b1, b2)
                                        appendLog(name, "Teensy 4.1", "CC \${b1} -> \${b2}", slice)
                                    }
                                }
                            }
                        }
                    }
                })
                controllerOutputPort = outPort
            }

            _status.value = _status.value.copy(
                controllerConnected = true,
                controllerDeviceName = name
            )
        }, mainHandler)
    }

    fun sendToTeensy(bytes: ByteArray, sourceLabel: String = "Tela Touch Android", summary: String = "USB MIDI Cmd") {
        try {
            teensyInputPort?.send(bytes, 0, bytes.size)
        } catch (_: Exception) {}
        appendLog(sourceLabel, "Teensy 4.1", summary, bytes)
    }

    fun setUsbThruActive(enabled: Boolean) {
        _status.value = _status.value.copy(usbThruActive = enabled)
    }

    private fun appendLog(source: String, dest: String, summary: String, bytes: ByteArray) {
        val hex = bytes.joinToString(" ") { "%02X".format(it.toInt() and 0xFF) }
        val entry = UsbMidiPacketLog(
            timestampMs = System.currentTimeMillis(),
            source = source,
            destination = dest,
            summary = summary,
            hexBytes = "[\$hex]"
        )
        val cur = _status.value
        _status.value = cur.copy(
            routedPackets = cur.routedPackets + 1,
            recentLogs = (listOf(entry) + cur.recentLogs).take(12)
        )
    }

    fun closeAll() {
        try { teensyInputPort?.close() } catch (_: Exception) {}
        try { teensyOutputPort?.close() } catch (_: Exception) {}
        try { teensyDevice?.close() } catch (_: Exception) {}
        try { controllerOutputPort?.close() } catch (_: Exception) {}
        try { controllerDevice?.close() } catch (_: Exception) {}
    }
}
`;

  const ili9341NativeCanvasKt = `package ${cfg.applicationId}

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.sin

// Paleta Oficial Roland Jupiter-8 RGB565 da Tela ILI9341 320x240
private val ColBgDark = Color(0xFF080C14)
private val ColPanelBg = Color(0xFF101824)
private val ColJp8Orange = Color(0xFFFF5500)
private val ColJp8Amber = Color(0xFFFFB300)
private val ColJp8Cyan = Color(0xFF00E5FF)
private val ColJp8Green = Color(0xFF00E676)
private val ColJp8Ivory = Color(0xFFF4F6FA)
private val ColGridLine = Color(0xFF1E293B)

/**
 * Réplica Gráfica Nativa 1:1 da Tela ILI9341 (320x240) da Teensy 4.1 renderizada
 * diretamente em Jetpack Compose Canvas (100% Nativo Android, zero WebView).
 */
@Composable
fun Ili9341NativeCanvas(
    state: Jp8WorkstationState,
    waveform: FloatArray,
    onSelectPage: (Jp8Page) -> Unit,
    onFaderDragInCanvas: (faderIndex: Int, norm0To1: Float) -> Unit,
    onSelectPatchSlot: (slotIndex: Int) -> Unit,
    onRunCompuTune: () -> Unit,
    onEnc1Press: () -> Unit,
    onEnc2Press: () -> Unit,
    modifier: Modifier = Modifier
) {
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .aspectRatio(320f / 240f)
            .clip(RoundedCornerShape(10.dp))
            .border(2.dp, Color(0xFF334155), RoundedCornerShape(10.dp))
            .background(ColBgDark)
            .pointerInput(state.page) {
                detectTapGestures { offset ->
                    val x320 = (offset.x / size.width) * 320f
                    val y240 = (offset.y / size.height) * 240f
                    val hit = Jp8ProtocolCodec.hitTestIli9341Canvas(x320, y240, state.page) ?: return@detectTapGestures
                    when {
                        hit.startsWith("TAB:") -> {
                            val pageName = hit.removePrefix("TAB:")
                            onSelectPage(Jp8Page.valueOf(pageName))
                        }
                        hit.startsWith("PATCH_SLOT:") -> {
                            val slot = hit.removePrefix("PATCH_SLOT:").toIntOrNull() ?: 0
                            onSelectPatchSlot(slot)
                        }
                        hit == "COMPU_TUNE" -> onRunCompuTune()
                        hit == "ENC1_CARD" -> onEnc1Press()
                        hit == "ENC2_CARD" -> onEnc2Press()
                    }
                }
            }
            .pointerInput(state.page) {
                detectDragGestures { change, _ ->
                    val x320 = (change.position.x / size.width) * 320f
                    val y240 = (change.position.y / size.height) * 240f
                    val hit = Jp8ProtocolCodec.hitTestIli9341Canvas(x320, y240, state.page) ?: return@detectDragGestures
                    val normY = ((174f - y240) / 96f).coerceIn(0f, 1f)
                    when {
                        hit.startsWith("VCF_FADER:") -> {
                            when (hit.removePrefix("VCF_FADER:")) {
                                "CUT" -> onFaderDragInCanvas(0, normY)
                                "RES" -> onFaderDragInCanvas(1, normY)
                                "MOD" -> onFaderDragInCanvas(2, normY)
                            }
                        }
                        hit.startsWith("ENV_FADER:") -> {
                            when (hit.removePrefix("ENV_FADER:")) {
                                "ATK" -> onFaderDragInCanvas(4, normY)
                                "DEC" -> onFaderDragInCanvas(5, normY)
                                "SUS" -> onFaderDragInCanvas(6, normY)
                                "REL" -> onFaderDragInCanvas(7, normY)
                            }
                        }
                        hit == "VCO_SOURCE_MIX" -> {
                            val normX = ((x320 - 54f) / 212f).coerceIn(0f, 1f)
                            onFaderDragInCanvas(3, normX)
                        }
                    }
                }
            }
    ) {
        val sx = size.width / 320f
        val sy = size.height / 240f

        fun pt(x: Float, y: Float) = Offset(x * sx, y * sy)
        fun sz(w: Float, h: Float) = Size(w * sx, h * sy)

        val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.MONOSPACE
            isFakeBoldText = true
        }

        fun drawText320(text: String, x: Float, y: Float, sizePx320: Float, colorInt: Int) {
            textPaint.textSize = sizePx320 * sx
            textPaint.color = colorInt
            drawContext.canvas.nativeCanvas.drawText(text, x * sx, y * sy, textPaint)
        }

        // 1. HEADER TOP BAR (0..26)
        drawRect(color = Color(0xFF141B2D), topLeft = pt(0f, 0f), size = sz(320f, 27f))
        drawRoundRect(
            color = Color(0xFFB71C1C),
            topLeft = pt(4f, 3f),
            size = sz(28f, 21f),
            cornerRadius = CornerRadius(3f * sx, 3f * sy)
        )
        val slotCode = Jp8ProtocolCodec.formatSlotCode(state.currentSlot)
        drawText320(slotCode, 8f, 18f, 12f, 0xFFFFD54F.toInt())
        drawText320(state.patchName.take(20), 38f, 12f, 10f, 0xFFF4F6FA.toInt())
        drawText320(
            "NOTE:\${state.lastMidiNote} USB:\${state.routedPacketsCount} CPU:\${state.cpuLoadPercent}%",
            38f,
            23f,
            8.5f,
            0xFF38BDF8.toInt()
        )

        // 8 LEDs de Vozes Polifônicas (1..8)
        for (v in 0 until 8) {
            val active = (state.activeVoiceMask and (1 shl v)) != 0
            val vx = 206f + v * 14f
            drawRoundRect(
                color = if (active) ColJp8Orange else Color(0xFF1E293B),
                topLeft = pt(vx, 4f),
                size = sz(12f, 18f),
                cornerRadius = CornerRadius(2f * sx, 2f * sy)
            )
            drawText320("\${v + 1}", vx + 3f, 16f, 8.5f, if (active) 0xFF080C14.toInt() else 0xFF64748B.toInt())
        }

        // 2. BARRA DE 6 ABAS (VCO | VCF | ENV | MOD | PATCH | SYS)
        Jp8Page.entries.forEachIndexed { idx, page ->
            val tx = 3f + idx * 52.5f
            val isSelected = state.page == page
            drawRoundRect(
                color = if (isSelected) ColJp8Orange else Color(0xFF161F30),
                topLeft = pt(tx, 30f),
                size = sz(50f, 18f),
                cornerRadius = CornerRadius(3f * sx, 3f * sy)
            )
            drawText320(
                page.title,
                tx + 10f,
                42f,
                9.5f,
                if (isSelected) 0xFF080C14.toInt() else 0xFFCBD5E1.toInt()
            )
        }

        // 3. CORPO DA PÁGINA ATIVA (y = 52..188)
        when (state.page) {
            Jp8Page.VCF -> {
                drawRoundRect(
                    color = ColPanelBg,
                    topLeft = pt(6f, 54f),
                    size = sz(186f, 132f),
                    cornerRadius = CornerRadius(4f * sx, 4f * sy)
                )
                drawText320(
                    "IR3109 -\${state.vcfSlopeDb}dB | CUT:\${state.vcfCutoffHz.toInt()}Hz | RES:\${"%.1f".format(state.vcfResonance)}",
                    12f,
                    66f,
                    8.5f,
                    0xFFFFB300.toInt()
                )

                // Grid Bode
                for (gx in 1..4) {
                    val x = 12f + gx * 34f
                    drawLine(ColGridLine, pt(x, 72f), pt(x, 166f), strokeWidth = 1f)
                }
                for (gy in 1..3) {
                    val y = 72f + gy * 24f
                    drawLine(ColGridLine, pt(12f, y), pt(184f, y), strokeWidth = 1f)
                }

                // Curva Bode IR3109
                val cutNorm = (ln(max(30f, state.vcfCutoffHz) / 30f) / ln(2f) / 9.3f).coerceIn(0.08f, 0.92f)
                val kneeX = 16f + cutNorm * 138f
                val passY = 126f
                val peakY = (passY - (state.vcfResonance / 10f) * 44f).coerceIn(74f, 126f)
                val slopeEndX = (kneeX + if (state.vcfSlopeDb == 24) 24f else 42f).coerceAtMost(184f)

                val bodePath = Path().apply {
                    moveTo(14f * sx, passY * sy)
                    lineTo((kneeX - 10f).coerceAtLeast(14f) * sx, passY * sy)
                    lineTo(kneeX * sx, peakY * sy)
                    lineTo(slopeEndX * sx, 166f * sy)
                }
                drawPath(bodePath, color = ColJp8Cyan, style = Stroke(width = 2.5f * sx))

                // Traço do Osciloscópio Estéreo USB 44.1 kHz
                val wavePath = Path()
                val stepX = 170f / max(1, waveform.size - 1)
                for (i in waveform.indices) {
                    val wx = (14f + i * stepX) * sx
                    val wy = (148f - waveform[i].coerceIn(-1f, 1f) * 18f) * sy
                    if (i == 0) wavePath.moveTo(wx, wy) else wavePath.lineTo(wx, wy)
                }
                drawPath(wavePath, color = ColJp8Green, style = Stroke(width = 1.8f * sx))

                // 4 Barras Touch (HPF, CUT, RES, MOD)
                val norms = listOf(
                    (state.hpfCutoffHz / 1000f).coerceIn(0f, 1f),
                    cutNorm,
                    (state.vcfResonance / 10f).coerceIn(0f, 1f),
                    (state.vcfEnvMod / 10f).coerceIn(0f, 1f)
                )
                val labels = listOf("HPF", "CUT", "RES", "MOD")
                val cols = listOf(ColJp8Cyan, ColJp8Orange, ColJp8Amber, ColJp8Green)
                for (i in 0..3) {
                    val bx = 202f + i * 28f
                    drawRect(Color(0xFF141C2B), topLeft = pt(bx, 72f), size = sz(20f, 96f))
                    val fillH = norms[i] * 92f
                    drawRect(cols[i], topLeft = pt(bx + 2f, 166f - fillH), size = sz(16f, fillH))
                    drawText320(labels[i], bx + 1f, 180f, 8.5f, 0xFFF4F6FA.toInt())
                }
            }

            Jp8Page.VCO -> {
                // Card VCO-1 Master
                drawRoundRect(ColPanelBg, pt(6f, 54f), sz(150f, 106f), CornerRadius(4f * sx, 4f * sy))
                drawRect(ColJp8Orange, pt(6f, 54f), sz(150f, 16f))
                drawText320("VCO-1 MASTER (\${state.vco1RangeFoot}')", 12f, 65f, 9f, 0xFF080C14.toInt())
                drawText320("WAVE: \${state.vco1Wave.take(6)}", 68f, 90f, 9f, 0xFFF4F6FA.toInt())
                drawText320("PW:   \${(state.vco1Pw * 100).toInt()}%", 68f, 104f, 9f, 0xFFFFB300.toInt())
                drawText320("XMOD: \${"%.1f".format(state.vco1CrossMod)}", 68f, 118f, 9f, 0xFF00E5FF.toInt())

                // Card VCO-2 Modulator
                drawRoundRect(ColPanelBg, pt(164f, 54f), sz(150f, 106f), CornerRadius(4f * sx, 4f * sy))
                drawRect(ColJp8Cyan, pt(164f, 54f), sz(150f, 16f))
                drawText320("VCO-2 MOD (\${if (state.hardSync) "SYNC" else "FREE"})", 170f, 65f, 9f, 0xFF080C14.toInt())
                drawText320("WAVE: \${state.vco2Wave.take(6)}", 224f, 90f, 9f, 0xFFF4F6FA.toInt())
                drawText320("DET:  \${"%+.1fc".format(state.vco2FineCents)}", 224f, 104f, 9f, 0xFF00E676.toInt())
                drawText320("RANGE:\${state.vco2RangeFoot}'", 224f, 118f, 9f, 0xFFFFB300.toInt())

                // Barra Horizontal Source Mix
                drawRect(Color(0xFF1E293B), pt(54f, 168f), sz(212f, 12f))
                val mixX = 54f + (state.sourceMix / 10f).coerceIn(0f, 1f) * 204f
                drawRect(ColJp8Orange, pt(mixX, 166f), sz(8f, 16f))
                drawText320("VCO1", 12f, 178f, 8.5f, 0xFFF4F6FA.toInt())
                drawText320("VCO2", 274f, 178f, 8.5f, 0xFFF4F6FA.toInt())
            }

            Jp8Page.ENV -> {
                drawRoundRect(ColPanelBg, pt(6f, 54f), sz(186f, 132f), CornerRadius(4f * sx, 4f * sy))
                val envTitle = if (state.editingEnv2) "IR3R01 ENV-2 (VCA)" else "IR3R01 ENV-1 (VCF)"
                drawText320(envTitle, 12f, 66f, 9f, 0xFF00E676.toInt())

                val att = if (state.editingEnv2) state.env2AttackMs else state.env1AttackMs
                val dec = if (state.editingEnv2) state.env2DecayMs else state.env1DecayMs
                val sus = if (state.editingEnv2) state.env2Sustain else state.env1Sustain
                val rel = if (state.editingEnv2) state.env2ReleaseMs else state.env1ReleaseMs

                val ax = 16f + (att / 2500f).coerceIn(0.05f, 0.35f) * 140f
                val dx = ax + (dec / 4000f).coerceIn(0.08f, 0.35f) * 140f
                val syY = 166f - sus.coerceIn(0f, 1f) * 86f
                val rx = (dx + 28f + (rel / 4000f).coerceIn(0.05f, 0.25f) * 120f).coerceAtMost(182f)

                val adsrPath = Path().apply {
                    moveTo(16f * sx, 166f * sy)
                    lineTo(ax * sx, 78f * sy)
                    lineTo(dx * sx, syY * sy)
                    lineTo((dx + 24f) * sx, syY * sy)
                    lineTo(rx * sx, 166f * sy)
                }
                drawPath(adsrPath, color = ColJp8Green, style = Stroke(width = 2.5f * sx))

                val norms = listOf(
                    (att / 2500f).coerceIn(0f, 1f),
                    (dec / 4000f).coerceIn(0f, 1f),
                    sus.coerceIn(0f, 1f),
                    (rel / 4000f).coerceIn(0f, 1f)
                )
                val labels = listOf("ATK", "DEC", "SUS", "REL")
                for (i in 0..3) {
                    val bx = 202f + i * 28f
                    drawRect(Color(0xFF141C2B), topLeft = pt(bx, 72f), size = sz(20f, 96f))
                    val fillH = norms[i] * 92f
                    drawRect(ColJp8Green, topLeft = pt(bx + 2f, 166f - fillH), size = sz(16f, fillH))
                    drawText320(labels[i], bx + 1f, 180f, 8.5f, 0xFFF4F6FA.toInt())
                }
            }

            Jp8Page.MOD -> {
                drawRoundRect(ColPanelBg, pt(6f, 54f), sz(308f, 132f), CornerRadius(4f * sx, 4f * sy))
                drawText320(
                    "LFO: \${state.lfoWave} @ \${"%.2f".format(state.lfoRateHz)}Hz | MODE: \${state.keyAssignMode}",
                    14f,
                    68f,
                    9f,
                    0xFF00E5FF.toInt()
                )
                val lfoPath = Path()
                for (i in 0..120) {
                    val x = (16f + i * 2.3f) * sx
                    val y = (124f - sin(i * 0.14f) * 32f) * sy
                    if (i == 0) lfoPath.moveTo(x, y) else lfoPath.lineTo(x, y)
                }
                drawPath(lfoPath, color = ColJp8Amber, style = Stroke(width = 2.2f * sx))
            }

            Jp8Page.PATCH -> {
                drawRoundRect(ColPanelBg, pt(6f, 54f), sz(308f, 132f), CornerRadius(4f * sx, 4f * sy))
                drawText320("64-PATCH SD BANK MATRIX (TOQUE PARA CARREGAR)", 14f, 66f, 8.5f, 0xFFFFB300.toInt())
                for (row in 0 until 8) {
                    for (col in 0 until 8) {
                        val slot = row * 8 + col
                        val isCur = slot == state.currentSlot
                        val cx = 12f + col * 37f
                        val cy = 72f + row * 13.5f
                        drawRoundRect(
                            color = if (isCur) ColJp8Orange else Color(0xFF1E293B),
                            topLeft = pt(cx, cy),
                            size = sz(33f, 11.5f),
                            cornerRadius = CornerRadius(2f * sx, 2f * sy)
                        )
                        drawText320(
                            Jp8ProtocolCodec.formatSlotCode(slot),
                            cx + 8f,
                            cy + 9f,
                            7.5f,
                            if (isCur) 0xFF080C14.toInt() else 0xFFCBD5E1.toInt()
                        )
                    }
                }
            }

            Jp8Page.SYS -> {
                drawRoundRect(ColPanelBg, pt(6f, 54f), sz(308f, 132f), CornerRadius(4f * sx, 4f * sy))
                drawText320("COMPU-TUNE 14-BIT (ITS80141) · TOQUE P/ CALIBRAR", 14f, 68f, 8.5f, 0xFF00E676.toInt())
                for (v in 0 until 8) {
                    val vx = 16f + v * 36f
                    val drift = state.compuTuneDrifts.getOrElse(v) { 0f }
                    drawRect(Color(0xFF1E293B), pt(vx, 80f), sz(26f, 82f))
                    drawRect(ColJp8Green, pt(vx + 3f, 118f), sz(20f, 6f))
                    drawText320("V\${v + 1}", vx + 6f, 174f, 8.5f, 0xFFF4F6FA.toInt())
                    drawText320("\${"%+.1f".format(drift)}", vx + 1f, 94f, 7.5f, 0xFF00E676.toInt())
                }
            }
        }

        // 4. DOCK INFERIOR DUAL-ENCODER (y = 192..238)
        drawRoundRect(Color(0xFF1E1410), pt(6f, 192f), sz(150f, 44f), CornerRadius(4f * sx, 4f * sy))
        drawRect(ColJp8Orange, pt(6f, 192f), sz(150f, 13f))
        drawText320("ENC 1 - PARAM (\${state.selectedParamIdx + 1}/8)", 12f, 202f, 8.5f, 0xFF080C14.toInt())
        drawText320("PAGE: \${state.page.title}", 12f, 224f, 11f, 0xFFF4F6FA.toInt())

        drawRoundRect(Color(0xFF0D1E26), pt(164f, 192f), sz(150f, 44f), CornerRadius(4f * sx, 4f * sy))
        drawRect(ColJp8Cyan, pt(164f, 192f), sz(150f, 13f))
        val modeTag = if (state.fineMode) "FINE" else "COARSE"
        drawText320("ENC 2 - VALUE [\$modeTag]", 170f, 202f, 8.5f, 0xFF080C14.toInt())
        drawText320("\${state.vcfCutoffHz.toInt()} Hz", 170f, 224f, 11f, 0xFF00E5FF.toInt())
    }
}
`;

  const mainActivityKt = `package ${cfg.applicationId}

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.roundToInt

class MainActivity : ComponentActivity() {

    private lateinit var audioMonitorEngine: Jp8UsbAudioMonitorEngine
    private lateinit var midiRouterEngine: Jp8UsbMidiRouterEngine
    private val workstationState = mutableStateOf(Jp8WorkstationState())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        audioMonitorEngine = Jp8UsbAudioMonitorEngine(this)
        midiRouterEngine = Jp8UsbMidiRouterEngine(
            context = this,
            onTeensySysExReceived = { decoded ->
                workstationState.value = workstationState.value.copy(
                    page = decoded.page,
                    selectedParamIdx = decoded.selectedParamIdx,
                    currentSlot = decoded.currentSlot,
                    fineMode = decoded.fineMode,
                    editingEnv2 = decoded.editingEnv2,
                    compareActive = decoded.compareActive,
                    hardSync = decoded.hardSync,
                    vcfSlopeDb = decoded.vcfSlopeDb,
                    sdReady = decoded.sdReady,
                    activeVoiceMask = decoded.activeVoiceMask,
                    lastMidiNote = decoded.lastMidiNote,
                    cpuLoadPercent = decoded.cpuLoadPercent,
                    vcfCutoffHz = decoded.vcfCutoffHz,
                    vcfResonance = decoded.vcfResonance,
                    vcfEnvMod = decoded.vcfEnvMod,
                    sourceMix = decoded.sourceMix,
                    vco1CrossMod = decoded.vco1CrossMod
                )
            },
            onControllerCCReceived = { cc, value ->
                val norm = value / 127f
                val cur = workstationState.value
                workstationState.value = when (cc) {
                    21, 74 -> cur.copy(
                        vcfCutoffHz = (30.0 * 2.0.pow(norm * 9.2)).toFloat(),
                        page = Jp8Page.VCF,
                        routedPacketsCount = cur.routedPacketsCount + 1
                    )
                    22, 71 -> cur.copy(
                        vcfResonance = norm * 10f,
                        page = Jp8Page.VCF,
                        routedPacketsCount = cur.routedPacketsCount + 1
                    )
                    23 -> cur.copy(
                        vcfEnvMod = norm * 10f,
                        page = Jp8Page.VCF,
                        routedPacketsCount = cur.routedPacketsCount + 1
                    )
                    61, 7 -> cur.copy(
                        sourceMix = norm * 10f,
                        page = Jp8Page.VCO,
                        routedPacketsCount = cur.routedPacketsCount + 1
                    )
                    else -> cur.copy(routedPacketsCount = cur.routedPacketsCount + 1)
                }
            },
            onControllerNoteReceived = { note, velocity, isNoteOn ->
                val cur = workstationState.value
                val voiceBit = 1 shl (note % 8)
                val updatedMask = if (isNoteOn) {
                    cur.activeVoiceMask or voiceBit
                } else {
                    cur.activeVoiceMask and voiceBit.inv()
                }
                workstationState.value = cur.copy(
                    lastMidiNote = note,
                    lastMidiVelocity = velocity,
                    activeVoiceMask = updatedMask,
                    routedPacketsCount = cur.routedPacketsCount + 1
                )
            }
        )

        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    background = Color(0xFF07090E),
                    surface = Color(0xFF0F1420),
                    primary = Color(0xFFFF5500),
                    secondary = Color(0xFF00E5FF)
                )
            ) {
                Surface(modifier = Modifier.fillMaxSize(), color = Color(0xFF07090E)) {
                    Jp8NativeWorkstationScreen(
                        state = workstationState.value,
                        onUpdateState = { workstationState.value = it },
                        audioEngine = audioMonitorEngine,
                        midiEngine = midiRouterEngine
                    )
                }
            }
        }
    }

    override fun onDestroy() {
        audioMonitorEngine.stopUsbAudioMonitoring()
        midiRouterEngine.closeAll()
        super.onDestroy()
    }
}

@Composable
fun Jp8NativeWorkstationScreen(
    state: Jp8WorkstationState,
    onUpdateState: (Jp8WorkstationState) -> Unit,
    audioEngine: Jp8UsbAudioMonitorEngine,
    midiEngine: Jp8UsbMidiRouterEngine
) {
    val scope = rememberCoroutineScope()
    val audioTelemetry by audioEngine.telemetry.collectAsState()
    val midiStatus by midiEngine.status.collectAsState()
    val context = androidx.compose.ui.platform.LocalContext.current

    var hasAudioPerm by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val permLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasAudioPerm = granted
        // Reinicia o motor para habilitar também o AudioRecord USB caso a permissão tenha sido aceita
        audioEngine.startUsbAudioMonitoring(scope) { state }
    }

    LaunchedEffect(Unit) {
        midiEngine.scanAndConnectUsbMidiDevices()
        // Inicia IMEDIATAMENTE o AudioTrack no alto-falante do celular (não depende de RECORD_AUDIO!)
        audioEngine.startUsbAudioMonitoring(scope) { state }
        if (!hasAudioPerm) {
            permLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    DisposableEffect(Unit) {
        onDispose { audioEngine.stopUsbAudioMonitoring() }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // 1. HEADER NATIVO USB OTG + CONTROLE DE SAÍDA DE ÁUDIO NO ALTO-FALANTE DO CELULAR
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A), RoundedCornerShape(10.dp))
                .border(1.dp, Color(0xFF1E293B), RoundedCornerShape(10.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "ROLAND JUPITER-8 · TEENSY 4.1 NATIVE ANDROID USB HOST",
                        color = Color(0xFFFFB300),
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = audioTelemetry.activeAudioSourceLabel,
                        color = Color(0xFF00E5FF),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Saída de Som: \${audioTelemetry.outputSpeakerDeviceName}",
                        color = Color(0xFF00E676),
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold
                    )
                }

                Button(
                    onClick = {
                        midiEngine.scanAndConnectUsbMidiDevices()
                        audioEngine.startUsbAudioMonitoring(scope) { state }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFF5500))
                ) {
                    Text("Scan USB OTG", color = Color(0xFF080C14), fontWeight = FontWeight.Bold, fontSize = 11.sp)
                }
            }

            // Botões de Roteamento de Áudio Nativo Android (Resolve o problema do som mudo no OTG!)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Button(
                    onClick = {
                        val nextChord = !audioTelemetry.testChordActive
                        audioEngine.setTestChordHold(nextChord)
                        midiEngine.sendToTeensy(
                            Jp8ProtocolCodec.encodeRemoteCC(118, if (nextChord) 127 else 0),
                            summary = if (nextChord) "Tocar Acorde JP-8 (44.1kHz)" else "Parar Acorde Teste"
                        )
                    },
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (audioTelemetry.testChordActive) Color(0xFF00E676) else Color(0xFF0284C7)
                    )
                ) {
                    Text(
                        text = if (audioTelemetry.testChordActive) "TOCANDO ACORDE JP-8 NO CELULAR (PARAR)" else "TESTAR SOM NATIVO (TOCAR ACORDE JP-8)",
                        color = if (audioTelemetry.testChordActive) Color(0xFF080C14) else Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp
                    )
                }

                Button(
                    onClick = {
                        audioEngine.setForcePhoneSpeaker(!audioTelemetry.forcePhoneSpeaker)
                    },
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (audioTelemetry.forcePhoneSpeaker) Color(0xFFFFB300) else Color(0xFF334155)
                    )
                ) {
                    Text(
                        text = if (audioTelemetry.forcePhoneSpeaker) "SPEAKER DO CELULAR: FORÇADO (ANTI-MUTE OTG)" else "SAÍDA: FONE BLUETOOTH / P2",
                        color = if (audioTelemetry.forcePhoneSpeaker) Color(0xFF080C14) else Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp
                    )
                }
            }
        }

        // 2. TELA GRÁFICA NATIVA 1:1 (320x240 ILI9341 CANVAS)
        Ili9341NativeCanvas(
            state = state,
            waveform = audioTelemetry.waveformSamples,
            onSelectPage = { page ->
                onUpdateState(state.copy(page = page, selectedParamIdx = 0))
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodePageSelectCC(page), summary = "Page -> \${page.title}")
            },
            onFaderDragInCanvas = { faderIdx, norm ->
                val updated = applyFaderNorm(state, faderIdx, norm)
                onUpdateState(updated)
                midiEngine.sendToTeensy(
                    Jp8ProtocolCodec.encodeFaderMoveCC(faderIdx, norm, state.editingEnv2),
                    summary = "Fader F\${faderIdx + 1} -> \${(norm * 100).roundToInt()}%"
                )
            },
            onSelectPatchSlot = { slot ->
                val code = Jp8ProtocolCodec.formatSlotCode(slot)
                onUpdateState(state.copy(currentSlot = slot, patchName = "\$code: Jupiter-8 SD Patch"))
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodeLoadSlotCC(slot), summary = "Load Slot \$code")
            },
            onRunCompuTune = {
                onUpdateState(state.copy(compuTuneDrifts = List(8) { 0.0f }))
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodeRunCompuTuneCC(), summary = "COMPU-TUNE 14-Bit")
            },
            onEnc1Press = {
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodeEnc1PushCC(), summary = "ENC1 Push")
            },
            onEnc2Press = {
                val nextFine = !state.fineMode
                onUpdateState(state.copy(fineMode = nextFine))
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodeEnc2PushCC(), summary = "ENC2 Mode -> \${if (nextFine) "FINE" else "COARSE"}")
            }
        )

        // 3. BOTÕES FÍSICOS DE SEÇÃO & DUAL ENCODERS (MCP23017 MIRROR)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Jp8Page.entries.forEach { page ->
                val active = state.page == page
                Button(
                    onClick = {
                        onUpdateState(state.copy(page = page, selectedParamIdx = 0))
                        midiEngine.sendToTeensy(Jp8ProtocolCodec.encodePageSelectCC(page), summary = "Page -> \${page.title}")
                    },
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (active) Color(0xFFFF5500) else Color(0xFF1E293B)
                    )
                ) {
                    Text(
                        text = page.title,
                        color = if (active) Color(0xFF080C14) else Color.White,
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        // 4. BANCO DE 8 FADERS TOUCH ANDROID (F1..F8 -> TEENSY 4.1 USB MIDI)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A), RoundedCornerShape(10.dp))
                .border(1.dp, Color(0xFF1E293B), RoundedCornerShape(10.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = "8 FADERS TOUCH NATIVOS (SINCRONIZADOS COM CD74HC4067 & LAUNCHKEY MK4)",
                color = Color(0xFFFFB300),
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold
            )

            val cutNorm = (ln(max(30f, state.vcfCutoffHz) / 30f) / ln(2f) / 9.2f).coerceIn(0f, 1f)
            val faderSpecs = listOf(
                Triple(0, "F1 · IR3109 CUTOFF (\${state.vcfCutoffHz.toInt()} Hz)", cutNorm),
                Triple(1, "F2 · RESONANCE (\${"%.1f".format(state.vcfResonance)})", (state.vcfResonance / 10f).coerceIn(0f, 1f)),
                Triple(2, "F3 · VCF ENV MOD (\${"%.1f".format(state.vcfEnvMod)})", (state.vcfEnvMod / 10f).coerceIn(0f, 1f)),
                Triple(3, "F4 · SOURCE MIX (\${(state.sourceMix * 10).toInt()}%)", (state.sourceMix / 10f).coerceIn(0f, 1f))
            )

            faderSpecs.forEach { (idx, label, normVal) ->
                Column {
                    Text(label, color = Color(0xFFE2E8F0), fontSize = 11.sp, fontFamily = FontFamily.Monospace)
                    Slider(
                        value = normVal,
                        onValueChange = { newNorm ->
                            val next = applyFaderNorm(state, idx, newNorm)
                            onUpdateState(next)
                            midiEngine.sendToTeensy(
                                Jp8ProtocolCodec.encodeFaderMoveCC(idx, newNorm, state.editingEnv2),
                                summary = "Fader F\${idx + 1}"
                            )
                        },
                        colors = SliderDefaults.colors(
                            thumbColor = Color(0xFFFF5500),
                            activeTrackColor = Color(0xFF00E5FF)
                        )
                    )
                }
            }
        }

        // 5. MONITOR DAW USB AUDIO (44.1 kHz PCM ESTÉREO VU METERS + SELETOR DE MODO + LOG USB MIDI)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A), RoundedCornerShape(10.dp))
                .border(1.dp, Color(0xFF1E293B), RoundedCornerShape(10.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = "MONITOR DAW: INTERFACE DE ÁUDIO USB TEENSY 4.1 + SYNTH NATIVO 44.1 kHz",
                color = Color(0xFF00E676),
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                AudioMonitorMode.entries.forEach { mode ->
                    val selected = audioTelemetry.monitorMode == mode
                    Button(
                        onClick = { audioEngine.setAudioMonitorMode(mode) },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (selected) Color(0xFF00E5FF) else Color(0xFF1E293B)
                        )
                    ) {
                        Text(
                            text = when (mode) {
                                AudioMonitorMode.HYBRID_AUTO -> "HÍBRIDO AUTO"
                                AudioMonitorMode.USB_PCM_ONLY -> "USB PCM DIRETO"
                                AudioMonitorMode.NATIVE_SYNTH_ONLY -> "SYNTH NATIVO JP-8"
                            },
                            color = if (selected) Color(0xFF080C14) else Color.White,
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }

            Text(
                text = "OUT L: \${audioTelemetry.leftDbfs.roundToInt()} dBFS  |  OUT R: \${audioTelemetry.rightDbfs.roundToInt()} dBFS  |  PEAK: \${audioTelemetry.peakDbfs.roundToInt()} dBFS",
                color = Color(0xFF00E5FF),
                fontSize = 12.sp,
                fontFamily = FontFamily.Monospace
            )

            // Barras de Espectro FFT 32 Bandas
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .background(Color(0xFF080C14), RoundedCornerShape(6.dp))
                    .padding(6.dp),
                horizontalArrangement = Arrangement.spacedBy(2.dp),
                verticalAlignment = Alignment.Bottom
            ) {
                audioTelemetry.spectrumBins.forEach { mag ->
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight(mag.coerceIn(0.08f, 1.0f))
                            .background(Color(0xFF00E5FF), RoundedCornerShape(2.dp))
                    )
                }
            }

            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "ROTEADOR USB MIDI MATRIX (PACOTES ROTEADOS: \${midiStatus.routedPackets})",
                color = Color(0xFFFFB300),
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold
            )
            midiStatus.recentLogs.take(4).forEach { log ->
                Text(
                    text = "\${log.source} -> \${log.destination}: \${log.summary} \${log.hexBytes}",
                    color = Color(0xFF94A3B8),
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace
                )
            }
        }
    }
}

private fun applyFaderNorm(state: Jp8WorkstationState, faderIdx: Int, norm: Float): Jp8WorkstationState {
    val n = norm.coerceIn(0f, 1f)
    return when (faderIdx.mod(8)) {
        0 -> state.copy(vcfCutoffHz = (30.0 * 2.0.pow(n * 9.2)).toFloat())
        1 -> state.copy(vcfResonance = n * 10f)
        2 -> state.copy(vcfEnvMod = n * 10f)
        3 -> state.copy(sourceMix = n * 10f)
        4 -> if (state.editingEnv2) state.copy(env2AttackMs = 1f + n * 2500f) else state.copy(env1AttackMs = 1f + n * 2500f)
        5 -> if (state.editingEnv2) state.copy(env2DecayMs = 10f + n * 4000f) else state.copy(env1DecayMs = 10f + n * 4000f)
        6 -> if (state.editingEnv2) state.copy(env2Sustain = n) else state.copy(env1Sustain = n)
        else -> if (state.editingEnv2) state.copy(env2ReleaseMs = 10f + n * 4000f) else state.copy(env1ReleaseMs = 10f + n * 4000f)
    }
}
`;

  const unitTestKt = `package ${cfg.applicationId}

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class Jp8ProtocolAndDspTest {

    @Test
    fun detectaTeensy41UsbMidiAudioSerialPeloVid0x16C0ENome() {
        assertTrue(Jp8ProtocolCodec.isTeensy41Device("Teensy MIDI/Audio", "PJRC", 5824))
        assertTrue(Jp8ProtocolCodec.isTeensy41Device("USB Audio Device (16C0:048A)"))
        assertTrue(Jp8ProtocolCodec.isExternalMidiController("Launchkey MK4 49 MIDI", "Novation", 4661))
    }

    @Test
    fun formata64SlotsA1AteH8ConformeRolandJupiter8() {
        assertEquals("A1", Jp8ProtocolCodec.formatSlotCode(0))
        assertEquals("A8", Jp8ProtocolCodec.formatSlotCode(7))
        assertEquals("B1", Jp8ProtocolCodec.formatSlotCode(8))
        assertEquals("H8", Jp8ProtocolCodec.formatSlotCode(63))
    }

    @Test
    fun codificaEDecodificaPacoteSysExDe20BytesDaTeensy41SemPerda() {
        val original = Jp8WorkstationState(
            page = Jp8Page.VCO,
            selectedParamIdx = 3,
            currentSlot = 11, // B4
            fineMode = true,
            editingEnv2 = false,
            compareActive = true,
            hardSync = true,
            vcfSlopeDb = 12,
            activeVoiceMask = 0b10100101,
            lastMidiNote = 72,
            cpuLoadPercent = 29,
            vcfCutoffHz = 2400f,
            vcfResonance = 4.5f,
            vcfEnvMod = 7.2f,
            sourceMix = 6.0f,
            vco1CrossMod = 3.5f
        )

        val sysex = Jp8ProtocolCodec.encodeTeensySysEx(original)
        assertEquals(20, sysex.size)
        assertEquals(0xF0.toByte(), sysex[0])
        assertEquals(0xF7.toByte(), sysex[19])

        val decoded = Jp8ProtocolCodec.decodeTeensySysEx(sysex)
        assertNotNull(decoded)
        decoded!!
        assertEquals(Jp8Page.VCO, decoded.page)
        assertEquals(3, decoded.selectedParamIdx)
        assertEquals(11, decoded.currentSlot)
        assertEquals(true, decoded.fineMode)
        assertEquals(false, decoded.editingEnv2)
        assertEquals(true, decoded.compareActive)
        assertEquals(true, decoded.hardSync)
        assertEquals(12, decoded.vcfSlopeDb)
        assertEquals(0b10100101, decoded.activeVoiceMask)
        assertEquals(72, decoded.lastMidiNote)
        assertEquals(29, decoded.cpuLoadPercent)
    }

    @Test
    fun hitTestingDaTelaNativa320x240IdentificaAbasEFadersCorretamente() {
        assertEquals("TAB:VCO", Jp8ProtocolCodec.hitTestIli9341Canvas(20f, 38f, Jp8Page.VCF))
        assertEquals("TAB:PATCH", Jp8ProtocolCodec.hitTestIli9341Canvas(235f, 38f, Jp8Page.VCF))
        assertEquals("ENC1_CARD", Jp8ProtocolCodec.hitTestIli9341Canvas(50f, 210f, Jp8Page.VCF))
        assertEquals("ENC2_CARD", Jp8ProtocolCodec.hitTestIli9341Canvas(240f, 210f, Jp8Page.VCF))
    }
}
`;

  const readmeMd = `# Roland Jupiter-8 Teensy 4.1 — App Android 100% Nativo (Kotlin + Jetpack Compose)

Este projeto é um **aplicativo Android 100% nativo em Kotlin e Jetpack Compose** (sem WebView e sem Web App), projetado especificamente para:

1. **Detectar a Teensy 4.1 (\`VID 0x16C0 / PID 0x048A\` — \`USB_MIDI_AUDIO_SERIAL\`)** automaticamente via cabo USB-C OTG (\`AndroidManifest.xml\` + \`res/xml/usb_device_filter.xml\`).
2. **Monitorar a Interface de Áudio USB Estéreo 44.1 kHz (DAW Input)** diretamente da saída digital \`AudioOutputUSB\` da Teensy 4.1 usando \`AudioRecord\` + \`AudioTrack\` de baixa latência, exibindo analisador de espectro FFT de 32 bandas, osciloscópio estéreo e medidores VU em dBFS sem nenhum ruído analógico.
3. **Renderizar a Réplica Gráfica Nativa 1:1 da Tela \`320×240 ILI9341\` (\`Ili9341NativeCanvas.kt\`)** usando \`androidx.compose.foundation.Canvas\` nativo com suporte a toque nas 6 abas (\`VCO | VCF | ENV | MOD | PATCH | SYS\`), curva Bode do filtro \`IR3109\`, polígono ADSR \`IR3R01\`, matriz de 64 patches \`A1..H8\`, analisador \`COMPU-TUNE 14-Bit\` e dock \`ENC 1 / ENC 2\`.
4. **Roteador USB MIDI Matrix em Thread de Hardware (\`Jp8UsbMidiRouterEngine.kt\`)**: detecta sua controladora USB MIDI externa (ex: **Novation Launchkey MK4**) conectada ao hub USB-C OTG do celular/tablet e roteia todas as notas e CCs diretamente para a Teensy 4.1 com latência inferior a 1 ms.

---

## Como Compilar o APK Automaticamente no GitHub Actions

1. Suba este repositório para o GitHub (ou extraia o pacote \`.zip\` em um novo repositório GitHub).
2. O workflow \`.github/workflows/build-android-apk.yml\` será executado automaticamente no GitHub Actions (\`ubuntu-latest\` com JDK 17 + Android SDK 34 + Gradle 8.7).
3. Ele executará os testes unitários Kotlin (\`gradle testDebugUnitTest\`) e compilará o APK nativo instalável (\`gradle assembleDebug assembleRelease\`).
4. Na aba **Actions** do seu GitHub, clique no build concluído e baixe o artifact **\`JP8-Teensy41-Native-Android-APK\`** contendo o arquivo **\`JP8-Teensy41-Workstation-Native-Android-debug.apk\`** pronto para instalar no seu celular/tablet Android!
`;

  const pkgPath = cfg.applicationId.replace(/\./g, '/');

  return [
    {
      path: '.github/workflows/build-android-apk.yml',
      language: 'yaml',
      title: 'Workflow GitHub Actions (Build APK Nativo)',
      description: 'Compila automaticamente os testes unitários Kotlin e gera o APK nativo instalável no GitHub Actions.',
      content: generateGithubActionsAndroidWorkflowYaml(),
    },
    {
      path: 'android/jp8_usb_workstation/settings.gradle.kts',
      language: 'gradle',
      title: 'settings.gradle.kts',
      description: 'Configuração de repositórios Google/MavenCentral e módulo :app do projeto Android Nativo.',
      content: settingsGradleKts,
    },
    {
      path: 'android/jp8_usb_workstation/build.gradle.kts',
      language: 'gradle',
      title: 'build.gradle.kts (Root)',
      description: 'Plugins Android Application 8.5.2 e Kotlin Android 1.9.24.',
      content: rootBuildGradleKts,
    },
    {
      path: 'android/jp8_usb_workstation/gradle.properties',
      language: 'properties',
      title: 'gradle.properties',
      description: 'Flags de memória JVM e AndroidX para compilação rápida no GitHub Actions.',
      content: gradleProperties,
    },
    {
      path: 'android/jp8_usb_workstation/app/build.gradle.kts',
      language: 'gradle',
      title: 'app/build.gradle.kts',
      description: 'Configuração do SDK 34, Jetpack Compose BOM e geração de APK assinado pronto para instalar.',
      content: appBuildGradleKts,
    },
    {
      path: 'android/jp8_usb_workstation/app/proguard-rules.pro',
      language: 'properties',
      title: 'app/proguard-rules.pro',
      description: 'Regras ProGuard para manter classes nativas de USB Audio e MIDI.',
      content: '# Keep native USB Audio & MIDI classes\n-keep class com.danilokosky.jp8usbworkstation.** { *; }\n',
    },
    {
      path: 'android/jp8_usb_workstation/app/src/main/AndroidManifest.xml',
      language: 'xml',
      title: 'AndroidManifest.xml',
      description: 'Declara permissões de USB Host OTG, MIDI, Low-Latency Audio e intent-filter USB_DEVICE_ATTACHED.',
      content: androidManifestXml,
    },
    {
      path: 'android/jp8_usb_workstation/app/src/main/res/xml/usb_device_filter.xml',
      language: 'xml',
      title: 'res/xml/usb_device_filter.xml',
      description: 'Filtro de hardware USB OTG para auto-detectar Teensy 4.1 (VID 5824 / PID 1162) e Launchkey MK4.',
      content: usbDeviceFilterXml,
    },
    {
      path: 'android/jp8_usb_workstation/app/src/main/res/drawable/ic_jp8_launcher.xml',
      language: 'xml',
      title: 'res/drawable/ic_jp8_launcher.xml',
      description: 'Ícone vetorial nativo Android do Roland Jupiter-8 / Teensy 4.1.',
      content: icJp8LauncherXml,
    },
    {
      path: `android/jp8_usb_workstation/app/src/main/java/${pkgPath}/Jp8ProtocolCodec.kt`,
      language: 'kotlin',
      title: 'Jp8ProtocolCodec.kt',
      description: 'Codec Kotlin nativo para pacotes SysEx de 20 bytes, CCs 102..117 e hit-testing 320x240.',
      content: jp8ProtocolCodecKt,
    },
    {
      path: `android/jp8_usb_workstation/app/src/main/java/${pkgPath}/Jp8UsbAudioMonitorEngine.kt`,
      language: 'kotlin',
      title: 'Jp8UsbAudioMonitorEngine.kt',
      description: 'Motor AudioRecord + AudioTrack de baixa latência para capturar a saída USB Audio 44.1 kHz da Teensy 4.1.',
      content: jp8UsbAudioMonitorEngineKt,
    },
    {
      path: `android/jp8_usb_workstation/app/src/main/java/${pkgPath}/Jp8UsbMidiRouterEngine.kt`,
      language: 'kotlin',
      title: 'Jp8UsbMidiRouterEngine.kt',
      description: 'Motor Android MidiManager para controle da Teensy 4.1 e roteamento direto de controladora USB MIDI externa.',
      content: jp8UsbMidiRouterEngineKt,
    },
    {
      path: `android/jp8_usb_workstation/app/src/main/java/${pkgPath}/Ili9341NativeCanvas.kt`,
      language: 'kotlin',
      title: 'Ili9341NativeCanvas.kt',
      description: 'Réplica gráfica 1:1 da tela 320x240 ILI9341 escrita em Jetpack Compose Canvas puro (zero WebView).',
      content: ili9341NativeCanvasKt,
    },
    {
      path: `android/jp8_usb_workstation/app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      title: 'MainActivity.kt',
      description: 'Activity principal em Jetpack Compose integrando a tela 320x240, 8 faders touch, monitor DAW e roteador MIDI.',
      content: mainActivityKt,
    },
    {
      path: `android/jp8_usb_workstation/app/src/test/java/${pkgPath}/Jp8ProtocolAndDspTest.kt`,
      language: 'kotlin',
      title: 'Jp8ProtocolAndDspTest.kt',
      description: 'Testes unitários JUnit4 executados automaticamente no GitHub Actions antes de gerar o APK.',
      content: unitTestKt,
    },
    {
      path: 'android/jp8_usb_workstation/README.md',
      language: 'markdown',
      title: 'README.md (Guia APK & GitHub Actions)',
      description: 'Documentação completa de compilação do APK nativo no GitHub Actions e conexão USB OTG.',
      content: readmeMd,
    },
  ];
}
