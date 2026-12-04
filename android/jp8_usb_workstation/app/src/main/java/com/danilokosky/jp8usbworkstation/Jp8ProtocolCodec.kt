package com.danilokosky.jp8usbworkstation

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

    const val TEENSY_VENDOR_ID = 5824 // 0x16C0
    const val TEENSY_PRODUCT_ID_AUDIO_MIDI = 1162 // 0x048A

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
            return "TAB:${Jp8Page.fromIndex(tabIdx).name}"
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
                    "VCF_FADER:${roles[faderIdx]}"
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
                    "ENV_FADER:${roles[faderIdx]}"
                } else null
            }
            Jp8Page.PATCH -> {
                if (x in 10f..310f && y in 72f..182f) {
                    val col = ((x - 10f) / 37.5f).toInt().coerceIn(0, 7)
                    val row = ((y - 72f) / 13.5f).toInt().coerceIn(0, 7)
                    "PATCH_SLOT:${row * 8 + col}"
                } else null
            }
            Jp8Page.SYS -> "COMPU_TUNE"
            Jp8Page.MOD -> "MOD_AREA"
        }
    }
}
