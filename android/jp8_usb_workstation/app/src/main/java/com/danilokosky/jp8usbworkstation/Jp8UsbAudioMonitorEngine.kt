package com.danilokosky.jp8usbworkstation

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
                "$it (${describeOutputType(targetOut.type)})"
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
            "$it (${describeOutputType(phoneOutputDev.type)})"
        } ?: "Alto-Falante Interno do Celular"

        _telemetry.value = _telemetry.value.copy(
            isCapturingUsbAudio = true,
            connectedAudioDeviceName = if (usbInput != null) {
                "${usbInput.productName} (USB PCM 44.1 kHz Detectado)"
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
