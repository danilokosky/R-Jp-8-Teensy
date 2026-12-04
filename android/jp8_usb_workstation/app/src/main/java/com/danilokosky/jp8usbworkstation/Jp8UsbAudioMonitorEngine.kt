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
import kotlin.math.cos
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.sin
import kotlin.math.sqrt

data class UsbAudioDawTelemetry(
    val isCapturingUsbAudio: Boolean = false,
    val connectedAudioDeviceName: String = "Aguardando Teensy 4.1 USB Audio (44.1 kHz)",
    val isHardwareUsbDevice: Boolean = false,
    val sampleRateHz: Int = 44100,
    val leftDbfs: Float = -60f,
    val rightDbfs: Float = -60f,
    val peakDbfs: Float = -60f,
    val waveformSamples: FloatArray = FloatArray(128) { 0f },
    val spectrumBins: FloatArray = FloatArray(32) { 0f }
)

/**
 * Motor Nativo Android (AudioRecord + AudioTrack) que detecta a Teensy 4.1 como Interface de Áudio USB
 * Class-Compliant (44.1 kHz Estéreo 16-Bit PCM), monitora o áudio digital sem ruído analógico
 * e calcula FFT + Osciloscópio + Medidores VU dBFS em tempo real.
 */
class Jp8UsbAudioMonitorEngine(private val context: Context) {

    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val _telemetry = MutableStateFlow(UsbAudioDawTelemetry())
    val telemetry: StateFlow<UsbAudioDawTelemetry> = _telemetry

    private var captureJob: Job? = null
    private var audioRecord: AudioRecord? = null
    private var monitorTrack: AudioTrack? = null
    @Volatile var monitorPassthroughToSpeakers: Boolean = true

    /**
     * Procura na lista de entradas do Android o dispositivo USB Audio da Teensy 4.1
     */
    fun findTeensyUsbAudioInput(): AudioDeviceInfo? {
        val inputs = audioManager.getDevices(AudioManager.GET_DEVICES_INPUTS)
        // Prioridade 1: Dispositivo USB com nome Teensy / PJRC
        inputs.firstOrNull { dev ->
            (dev.type == AudioDeviceInfo.TYPE_USB_DEVICE ||
                dev.type == AudioDeviceInfo.TYPE_USB_HEADSET ||
                dev.type == AudioDeviceInfo.TYPE_USB_ACCESSORY) &&
                Jp8ProtocolCodec.isTeensy41Device(dev.productName?.toString().orEmpty())
        }?.let { return it }

        // Prioridade 2: Qualquer Interface de Áudio USB Class-Compliant conectada via OTG
        return inputs.firstOrNull { dev ->
            dev.type == AudioDeviceInfo.TYPE_USB_DEVICE ||
                dev.type == AudioDeviceInfo.TYPE_USB_HEADSET ||
                dev.type == AudioDeviceInfo.TYPE_USB_ACCESSORY
        }
    }

    @SuppressLint("MissingPermission")
    fun startUsbAudioMonitoring(scope: CoroutineScope, stateProvider: () -> Jp8WorkstationState) {
        stopUsbAudioMonitoring()

        val usbInput = findTeensyUsbAudioInput()
        val sampleRate = 44100
        val minBufBytes = max(
            AudioRecord.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_IN_STEREO,
                AudioFormat.ENCODING_PCM_16BIT
            ),
            4096
        )

        if (usbInput != null) {
            try {
                val rec = AudioRecord.Builder()
                    .setAudioSource(MediaRecorder.AudioSource.UNPROCESSED)
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_IN_STEREO)
                            .build()
                    )
                    .setBufferSizeInBytes(minBufBytes * 2)
                    .build()

                // Roteia explicitamente a captura para a porta USB da Teensy 4.1!
                rec.preferredDevice = usbInput
                rec.startRecording()
                audioRecord = rec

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
                    .setBufferSizeInBytes(minBufBytes)
                    .setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
                    .build()
                track.play()
                monitorTrack = track

                _telemetry.value = _telemetry.value.copy(
                    isCapturingUsbAudio = true,
                    connectedAudioDeviceName = "${usbInput.productName} (USB PCM 44.1 kHz Estéreo)",
                    isHardwareUsbDevice = true
                )
            } catch (_: Exception) {
                audioRecord = null
            }
        }

        // Loop de análise DSP em tempo real (captura USB física ou gerador de referência DSP local)
        captureJob = scope.launch(Dispatchers.Default) {
            val pcmBuffer = ShortArray(1024) // 512 frames estéreo (L, R)
            var synthPhase = 0.0
            var peakHoldDb = -60f

            while (isActive) {
                val rec = audioRecord
                val framesRead = if (rec != null && rec.recordingState == AudioRecord.RECORDSTATE_RECORDING) {
                    val readShorts = rec.read(pcmBuffer, 0, pcmBuffer.size)
                    if (readShorts > 0 && monitorPassthroughToSpeakers) {
                        monitorTrack?.write(pcmBuffer, 0, readShorts)
                    }
                    readShorts / 2
                } else {
                    // Modo Demonstração / Loopback DSP Nativo quando desconectado do cabo OTG
                    val st = stateProvider()
                    val freq = 440.0 * Math.pow(2.0, (st.lastMidiNote - 69) / 12.0)
                    val cutoffNorm = (st.vcfCutoffHz / 8000f).coerceIn(0.08f, 1.0f)
                    val dt = freq / sampleRate
                    for (i in 0 until 512) {
                        synthPhase = (synthPhase + dt) % 1.0
                        val saw = (2.0 * synthPhase - 1.0).toFloat()
                        val resRing = (sin(2.0 * PI * synthPhase * (2.0 + st.vcfResonance * 0.6)) * (st.vcfResonance * 0.08)).toFloat()
                        val sample = ((saw * cutoffNorm + resRing) * 0.35f).coerceIn(-0.95f, 0.95f)
                        val s16 = (sample * 32767f).toInt().toShort()
                        pcmBuffer[i * 2] = s16
                        pcmBuffer[i * 2 + 1] = s16
                    }
                    kotlinx.coroutines.delay(28)
                    512
                }

                if (framesRead > 0) {
                    var sumSqL = 0.0
                    var sumSqR = 0.0
                    var maxAbs = 0.0f
                    val waveOut = FloatArray(128)

                    for (i in 0 until framesRead) {
                        val l = pcmBuffer[i * 2] / 32768f
                        val r = pcmBuffer[i * 2 + 1] / 32768f
                        sumSqL += l * l
                        sumSqR += r * r
                        val m = max(kotlin.math.abs(l), kotlin.math.abs(r))
                        if (m > maxAbs) maxAbs = m
                        if (i < 128) {
                            waveOut[i] = (l + r) * 0.5f
                        }
                    }

                    val rmsL = sqrt(sumSqL / framesRead).toFloat()
                    val rmsR = sqrt(sumSqR / framesRead).toFloat()
                    val dbL = (20f * log10(max(rmsL, 0.0001f))).coerceIn(-60f, 0f)
                    val dbR = (20f * log10(max(rmsR, 0.0001f))).coerceIn(-60f, 0f)
                    val instPeak = (20f * log10(max(maxAbs, 0.0001f))).coerceIn(-60f, 0f)
                    peakHoldDb = max(instPeak, peakHoldDb - 0.4f)

                    // Calcula 32 bandas espectrais (DFT compacta para display DAW)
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
                        val mag = sqrt(re * re + im * im).toFloat() / 16f
                        bins[b] = mag.coerceIn(0.03f, 1.0f)
                    }

                    _telemetry.value = _telemetry.value.copy(
                        isCapturingUsbAudio = true,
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
