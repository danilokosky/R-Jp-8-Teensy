package com.danilokosky.jp8usbworkstation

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
