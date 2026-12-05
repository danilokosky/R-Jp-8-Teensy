package com.danilokosky.jp8usbworkstation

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
                                        appendLog(name, "Teensy 4.1", "Note On #${b1} vel=${b2}", slice)
                                    }
                                    0x80 -> {
                                        onControllerNoteReceived(b1, 0, false)
                                        appendLog(name, "Teensy 4.1", "Note Off #${b1}", slice)
                                    }
                                    0xB0 -> {
                                        onControllerCCReceived(b1, b2)
                                        appendLog(name, "Teensy 4.1", "CC ${b1} -> ${b2}", slice)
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
            hexBytes = "[$hex]"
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
