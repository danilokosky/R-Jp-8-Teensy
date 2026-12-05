package com.danilokosky.jp8usbworkstation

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
                        text = "Saída de Som: ${audioTelemetry.outputSpeakerDeviceName}",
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
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodePageSelectCC(page), summary = "Page -> ${page.title}")
            },
            onFaderDragInCanvas = { faderIdx, norm ->
                val updated = applyFaderNorm(state, faderIdx, norm)
                onUpdateState(updated)
                midiEngine.sendToTeensy(
                    Jp8ProtocolCodec.encodeFaderMoveCC(faderIdx, norm, state.editingEnv2),
                    summary = "Fader F${faderIdx + 1} -> ${(norm * 100).roundToInt()}%"
                )
            },
            onSelectPatchSlot = { slot ->
                val code = Jp8ProtocolCodec.formatSlotCode(slot)
                onUpdateState(state.copy(currentSlot = slot, patchName = "$code: Jupiter-8 SD Patch"))
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodeLoadSlotCC(slot), summary = "Load Slot $code")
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
                midiEngine.sendToTeensy(Jp8ProtocolCodec.encodeEnc2PushCC(), summary = "ENC2 Mode -> ${if (nextFine) "FINE" else "COARSE"}")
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
                        midiEngine.sendToTeensy(Jp8ProtocolCodec.encodePageSelectCC(page), summary = "Page -> ${page.title}")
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
                Triple(0, "F1 · IR3109 CUTOFF (${state.vcfCutoffHz.toInt()} Hz)", cutNorm),
                Triple(1, "F2 · RESONANCE (${"%.1f".format(state.vcfResonance)})", (state.vcfResonance / 10f).coerceIn(0f, 1f)),
                Triple(2, "F3 · VCF ENV MOD (${"%.1f".format(state.vcfEnvMod)})", (state.vcfEnvMod / 10f).coerceIn(0f, 1f)),
                Triple(3, "F4 · SOURCE MIX (${(state.sourceMix * 10).toInt()}%)", (state.sourceMix / 10f).coerceIn(0f, 1f))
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
                                summary = "Fader F${idx + 1}"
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
                text = "OUT L: ${audioTelemetry.leftDbfs.roundToInt()} dBFS  |  OUT R: ${audioTelemetry.rightDbfs.roundToInt()} dBFS  |  PEAK: ${audioTelemetry.peakDbfs.roundToInt()} dBFS",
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
                text = "ROTEADOR USB MIDI MATRIX (PACOTES ROTEADOS: ${midiStatus.routedPackets})",
                color = Color(0xFFFFB300),
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold
            )
            midiStatus.recentLogs.take(4).forEach { log ->
                Text(
                    text = "${log.source} -> ${log.destination}: ${log.summary} ${log.hexBytes}",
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
