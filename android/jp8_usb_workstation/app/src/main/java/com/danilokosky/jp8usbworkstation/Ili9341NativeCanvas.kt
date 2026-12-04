package com.danilokosky.jp8usbworkstation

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
            "NOTE:${state.lastMidiNote} USB:${state.routedPacketsCount} CPU:${state.cpuLoadPercent}%",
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
            drawText320("${v + 1}", vx + 3f, 16f, 8.5f, if (active) 0xFF080C14.toInt() else 0xFF64748B.toInt())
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
                    "IR3109 -${state.vcfSlopeDb}dB | CUT:${state.vcfCutoffHz.toInt()}Hz | RES:${"%.1f".format(state.vcfResonance)}",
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
                drawText320("VCO-1 MASTER (${state.vco1RangeFoot}')", 12f, 65f, 9f, 0xFF080C14.toInt())
                drawText320("WAVE: ${state.vco1Wave.take(6)}", 68f, 90f, 9f, 0xFFF4F6FA.toInt())
                drawText320("PW:   ${(state.vco1Pw * 100).toInt()}%", 68f, 104f, 9f, 0xFFFFB300.toInt())
                drawText320("XMOD: ${"%.1f".format(state.vco1CrossMod)}", 68f, 118f, 9f, 0xFF00E5FF.toInt())

                // Card VCO-2 Modulator
                drawRoundRect(ColPanelBg, pt(164f, 54f), sz(150f, 106f), CornerRadius(4f * sx, 4f * sy))
                drawRect(ColJp8Cyan, pt(164f, 54f), sz(150f, 16f))
                drawText320("VCO-2 MOD (${if (state.hardSync) "SYNC" else "FREE"})", 170f, 65f, 9f, 0xFF080C14.toInt())
                drawText320("WAVE: ${state.vco2Wave.take(6)}", 224f, 90f, 9f, 0xFFF4F6FA.toInt())
                drawText320("DET:  ${"%+.1fc".format(state.vco2FineCents)}", 224f, 104f, 9f, 0xFF00E676.toInt())
                drawText320("RANGE:${state.vco2RangeFoot}'", 224f, 118f, 9f, 0xFFFFB300.toInt())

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
                    "LFO: ${state.lfoWave} @ ${"%.2f".format(state.lfoRateHz)}Hz | MODE: ${state.keyAssignMode}",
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
                    drawText320("V${v + 1}", vx + 6f, 174f, 8.5f, 0xFFF4F6FA.toInt())
                    drawText320("${"%+.1f".format(drift)}", vx + 1f, 94f, 7.5f, 0xFF00E676.toInt())
                }
            }
        }

        // 4. DOCK INFERIOR DUAL-ENCODER (y = 192..238)
        drawRoundRect(Color(0xFF1E1410), pt(6f, 192f), sz(150f, 44f), CornerRadius(4f * sx, 4f * sy))
        drawRect(ColJp8Orange, pt(6f, 192f), sz(150f, 13f))
        drawText320("ENC 1 - PARAM (${state.selectedParamIdx + 1}/8)", 12f, 202f, 8.5f, 0xFF080C14.toInt())
        drawText320("PAGE: ${state.page.title}", 12f, 224f, 11f, 0xFFF4F6FA.toInt())

        drawRoundRect(Color(0xFF0D1E26), pt(164f, 192f), sz(150f, 44f), CornerRadius(4f * sx, 4f * sy))
        drawRect(ColJp8Cyan, pt(164f, 192f), sz(150f, 13f))
        val modeTag = if (state.fineMode) "FINE" else "COARSE"
        drawText320("ENC 2 - VALUE [$modeTag]", 170f, 202f, 8.5f, 0xFF080C14.toInt())
        drawText320("${state.vcfCutoffHz.toInt()} Hz", 170f, 224f, 11f, 0xFF00E5FF.toInt())
    }
}
