import React, { useEffect, useRef, useState } from 'react';
import {
  JP8Patch,
  AudioCalibrationMode,
  computeIr3109MagnitudeDb,
  synthesizeSingleCyclePreview,
  computeGainStagingComparison,
  synthesizeOriginalVsCompensatedComparison,
} from '../utils/jp8DspMath';
import { jp8AudioEngine, AudioTelemetrySnapshot } from '../utils/jp8AudioEngine';

interface JP8SignalVisualizerProps {
  patch: JP8Patch;
  activeNotes: number[];
}

export const JP8SignalVisualizer: React.FC<JP8SignalVisualizerProps> = ({
  patch,
  activeNotes,
}) => {
  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [calibrationMode, setCalibrationMode] = useState<AudioCalibrationMode>(
    () => jp8AudioEngine.getCalibrationMode()
  );
  const [telemetry, setTelemetry] = useState<AudioTelemetrySnapshot>(() =>
    jp8AudioEngine.getAudioTelemetrySnapshot()
  );

  const handleSelectMode = (mode: AudioCalibrationMode) => {
    setCalibrationMode(mode);
    jp8AudioEngine.setCalibrationMode(mode);
    jp8AudioEngine.updatePatch(patch);
    setTelemetry(jp8AudioEngine.getAudioTelemetrySnapshot());
  };

  useEffect(() => {
    let animId = 0;
    let lastTelemetryMs = 0;
    const liveBuffer = new Float32Array(512);

    const renderScope = () => {
      const canvas = scopeCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const width = canvas.width;
          const height = canvas.height;

          ctx.fillStyle = '#07090E';
          ctx.fillRect(0, 0, width, height);

          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 1;
          for (let x = 0; x <= width; x += width / 8) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
          }
          for (let y = 0; y <= height; y += height / 4) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
          }

          const hasLive =
            activeNotes.length > 0 && jp8AudioEngine.getAnalyserTimeDomainData(liveBuffer);
          let samples: number[] | Float32Array;

          if (hasLive) {
            let maxAbs = 0;
            for (let i = 0; i < liveBuffer.length; i++) {
              if (Math.abs(liveBuffer[i]) > maxAbs) maxAbs = Math.abs(liveBuffer[i]);
            }
            samples = maxAbs > 0.005 ? liveBuffer : synthesizeSingleCyclePreview(patch, 256);
          } else {
            samples = synthesizeSingleCyclePreview(patch, 256);
          }

          ctx.strokeStyle = activeNotes.length > 0 ? '#06B6D4' : '#F59E0B';
          ctx.lineWidth = 2;
          ctx.beginPath();

          const len = samples.length;
          for (let i = 0; i < len; i++) {
            const x = (i / (len - 1)) * width;
            const y = height * 0.5 - samples[i] * (height * 0.38);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Render Original Service Notes vs. Current DSP Output Overlay
      const compCanvas = compCanvasRef.current;
      if (compCanvas) {
        const cctx = compCanvas.getContext('2d');
        if (cctx) {
          const w = compCanvas.width;
          const h = compCanvas.height;

          cctx.fillStyle = '#07090E';
          cctx.fillRect(0, 0, w, h);

          // Center 0 line & grid
          cctx.strokeStyle = '#1E293B';
          cctx.lineWidth = 1;
          cctx.beginPath();
          cctx.moveTo(0, h * 0.5);
          cctx.lineTo(w, h * 0.5);
          cctx.stroke();

          // -0.50 dBFS (0.944) Console C-infinity ceiling lines
          const scaleY = h * 0.36;
          const ceilYTop = h * 0.5 - 0.944 * scaleY;
          const ceilYBot = h * 0.5 + 0.944 * scaleY;
          cctx.save();
          cctx.setLineDash([4, 4]);
          cctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
          cctx.beginPath();
          cctx.moveTo(0, ceilYTop);
          cctx.lineTo(w, ceilYTop);
          cctx.moveTo(0, ceilYBot);
          cctx.lineTo(w, ceilYBot);
          cctx.stroke();
          cctx.restore();

          const { originalRef, currentDsp } = synthesizeOriginalVsCompensatedComparison(
            patch,
            calibrationMode,
            256
          );

          let activeTrace: number[] | Float32Array = currentDsp;
          if (activeNotes.length > 0 && jp8AudioEngine.getAnalyserTimeDomainData(liveBuffer)) {
            let maxAbs = 0;
            for (let i = 0; i < liveBuffer.length; i++) {
              if (Math.abs(liveBuffer[i]) > maxAbs) maxAbs = Math.abs(liveBuffer[i]);
            }
            if (maxAbs > 0.005) {
              activeTrace = liveBuffer;
            }
          }

          const nowMs = performance.now();
          if (activeNotes.length > 0 && nowMs - lastTelemetryMs >= 100) {
            lastTelemetryMs = nowMs;
            setTelemetry(jp8AudioEngine.getAudioTelemetrySnapshot());
          }

          // 1) Original Roland Service Notes Reference (Amber dashed)
          cctx.save();
          cctx.setLineDash([5, 3]);
          cctx.strokeStyle = '#F59E0B';
          cctx.lineWidth = 1.8;
          cctx.beginPath();
          for (let i = 0; i < originalRef.length; i++) {
            const x = (i / (originalRef.length - 1)) * w;
            const y = h * 0.5 - originalRef[i] * scaleY;
            if (i === 0) cctx.moveTo(x, y);
            else cctx.lineTo(x, y);
          }
          cctx.stroke();
          cctx.restore();

          // 2) Current DSP Output (Cyan solid)
          cctx.strokeStyle = '#06B6D4';
          cctx.lineWidth = 2;
          cctx.beginPath();
          for (let i = 0; i < activeTrace.length; i++) {
            const x = (i / (activeTrace.length - 1)) * w;
            const y = h * 0.5 - activeTrace[i] * scaleY;
            if (i === 0) cctx.moveTo(x, y);
            else cctx.lineTo(x, y);
          }
          cctx.stroke();

          cctx.fillStyle = '#FB7185';
          cctx.font = '10px "JetBrains Mono", monospace';
          cctx.fillText('TETO CONSOLE C-INF -0.50 dBFS (0.944)', 8, ceilYTop - 4);
        }
      }

      if (activeNotes.length > 0) {
        animId = requestAnimationFrame(renderScope);
      }
    };

    renderScope();
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [patch, activeNotes, calibrationMode]);

  const auditVoices = Math.max(1, activeNotes.length || 1);
  const gainAudit = computeGainStagingComparison(patch, calibrationMode, auditVoices);
  const isLivePlaying = activeNotes.length > 0 && telemetry.rmsDb > -55;

  const simWave = synthesizeOriginalVsCompensatedComparison(patch, calibrationMode, 256);
  let simPeak = 0;
  let simSq = 0;
  for (let i = 0; i < simWave.currentDsp.length; i++) {
    const v = simWave.currentDsp[i];
    const av = Math.abs(v);
    if (av > simPeak) simPeak = av;
    simSq += v * v;
  }
  const simRms = Math.sqrt(simSq / Math.max(1, simWave.currentDsp.length));
  const simPrePeakDb = 20 * Math.log10(Math.max(1e-4, simPeak));
  const simPostPeakDb = Math.min(-0.5, simPrePeakDb);
  const simCrestDb = Math.max(3.0, simPostPeakDb - 20 * Math.log10(Math.max(1e-4, simRms)));
  const simLimiterGrDb = Math.max(0, simPrePeakDb - simPostPeakDb);

  // Generate SVG Bode Plot points for HPF + IR3109 VCF (20 Hz to 20 kHz log scale)
  const bodePoints: string[] = [];
  const bodeFillPoints: string[] = ['0,115'];
  const numFreqPoints = 72;
  for (let i = 0; i <= numFreqPoints; i++) {
    const norm = i / numFreqPoints;
    const freq = 20 * Math.pow(1000, norm); // 20 Hz to 20,000 Hz
    const db = computeIr3109MagnitudeDb(
      freq,
      patch.hpfCutoffHz,
      patch.vcfCutoffHz,
      patch.vcfResonance,
      patch.vcfSlope
    );
    const x = (norm * 320).toFixed(1);
    const clampedDb = Math.max(-36, Math.min(18, db));
    const y = (110 - ((clampedDb + 36) / 54) * 96).toFixed(1);
    bodePoints.push(`${x},${y}`);
    bodeFillPoints.push(`${x},${y}`);
  }
  bodeFillPoints.push('320,115');

  const toBarPct = (db: number) => Math.max(6, Math.min(100, ((db + 18) / 22) * 100));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Time-Domain Oscilloscope (TP-4 / TP-6) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-200">
                Osciloscópio de Voz (TP-4 VCO / TP-6 VCF Out)
              </h3>
              <p className="text-xs text-slate-400">
                {activeNotes.length > 0
                  ? 'Monitoramento em Tempo Real (10V p-p eq.)'
                  : 'Simulação de Ciclo Único — Firmware Teensy 4.1 (VCO-1 + VCO-2 + X-MOD + IR3109)'}
              </p>
            </div>
            <div className="text-right font-mono text-xs text-amber-400 tabular-nums">
              <span>MIX {100 - patch.sourceMix * 10}%/{patch.sourceMix * 10}%</span>
              <span className="mx-1.5 text-slate-600">·</span>
              <span>X-MOD {patch.vco1CrossMod.toFixed(1)}</span>
            </div>
          </div>
          <canvas
            ref={scopeCanvasRef}
            width={420}
            height={120}
            data-testid="jp8-oscilloscope-canvas"
            className="w-full h-[120px] rounded border border-slate-800 bg-[#07090E]"
          />
        </div>

        {/* Frequency-Domain IR3109 Filter Bode Response */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-200">
                Resposta em Frequência: HPF + Roland IR3109 OTA
              </h3>
              <p className="text-xs text-slate-400">
                HPF 6dB ({patch.hpfCutoffHz} Hz) + VCF -{patch.vcfSlope}dB/oct ({patch.vcfCutoffHz} Hz)
              </p>
            </div>
            <div className="text-right font-mono text-xs text-cyan-400 tabular-nums">
              <span>Q/RES {patch.vcfResonance.toFixed(1)}</span>
              <span className="mx-1.5 text-slate-600">·</span>
              <span>k={gainAudit.ir3109KRes.toFixed(2)}</span>
              <span className="mx-1.5 text-slate-600">·</span>
              <span>-{patch.vcfSlope} dB/oct</span>
            </div>
          </div>

          <svg
            viewBox="0 0 320 120"
            className="w-full h-[120px] rounded border border-slate-800 bg-[#07090E]"
            aria-label="Curva de resposta em frequência do filtro IR3109"
          >
            <line x1="0" y1="46" x2="320" y2="46" stroke="#1E293B" strokeDasharray="3 3" />
            <line x1="0" y1="78" x2="320" y2="78" stroke="#1E293B" />
            <line x1="74" y1="0" x2="74" y2="120" stroke="#1E293B" />
            <line x1="181" y1="0" x2="181" y2="120" stroke="#1E293B" />
            <line x1="288" y1="0" x2="288" y2="120" stroke="#1E293B" />

            <polygon points={bodeFillPoints.join(' ')} fill="rgba(6, 182, 212, 0.14)" />
            <polyline
              fill="none"
              stroke="#06B6D4"
              strokeWidth="2"
              points={bodePoints.join(' ')}
            />

            <text x="6" y="14" fill="#64748B" fontSize="8" fontFamily="JetBrains Mono">
              +12dB ({gainAudit.selfOscillationActive ? 'AUTO-OSC ATIVA' : 'BA662 Auto-Osc'})
            </text>
            <text x="6" y="43" fill="#64748B" fontSize="8" fontFamily="JetBrains Mono">
              0dB
            </text>
            <text x="76" y="114" fill="#64748B" fontSize="8" fontFamily="JetBrains Mono">
              100Hz
            </text>
            <text x="183" y="114" fill="#64748B" fontSize="8" fontFamily="JetBrains Mono">
              1kHz
            </text>
            <text x="275" y="114" fill="#64748B" fontSize="8" fontFamily="JetBrains Mono">
              10kHz
            </text>
          </svg>
        </div>
      </div>

      {/* NEW: Original Roland Service Notes vs. Compensated DSP Output Comparison */}
      <div
        data-testid="jp8-gain-comparison-panel"
        className="bg-slate-900/95 border border-cyan-500/30 rounded-lg p-4 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-100">
              Radiografia da Saída de Áudio: Original Roland (Service Notes OPH-124/126) vs. Firmware Teensy 4.1
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{gainAudit.diagnosisHeadline}</p>
          </div>

          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectMode('balanced')}
              data-testid="btn-cal-balanced"
              className={`px-3 py-1.5 text-xs font-mono font-semibold rounded transition-colors ${
                calibrationMode === 'balanced'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Teensy Balanceado (8V Protegido)
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('pure')}
              data-testid="btn-cal-pure"
              className={`px-3 py-1.5 text-xs font-mono font-semibold rounded transition-colors ${
                calibrationMode === 'pure'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Service Notes Puro (OPH-126 Hot)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left: Overlaid Waveform + Live Peak/RMS/Crest Readouts */}
          <div className="xl:col-span-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-3">
                <span className="text-amber-400">--- Original OPH-124/126 (±15V)</span>
                <span className="text-cyan-400">─── Firmware Teensy 4.1</span>
              </div>
              <span className="text-slate-400">
                {isLivePlaying ? `AO VIVO (${activeNotes.length}V)` : 'FIRMWARE (1V)'}
              </span>
            </div>

            <canvas
              ref={compCanvasRef}
              width={440}
              height={145}
              data-testid="jp8-comparison-canvas"
              className="w-full h-[145px] rounded border border-slate-800 bg-[#07090E]"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
              <div className="bg-slate-950 border border-slate-800 rounded p-2">
                <div className="text-[10px] text-slate-400">RMS SAÍDA</div>
                <div className="text-sm font-bold text-cyan-400">
                  {isLivePlaying
                    ? `${telemetry.rmsDb.toFixed(1)} dBFS`
                    : `${gainAudit.singleVoiceCurrentRmsDb.toFixed(1)} dBFS`}
                </div>
                <div className="text-[10px] text-amber-400/90">
                  Orig: {gainAudit.singleVoiceOriginalRmsDb.toFixed(1)} dB
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded p-2">
                <div className="text-[10px] text-slate-400">PICO SAÍDA</div>
                <div className="text-sm font-bold text-slate-100">
                  {isLivePlaying
                    ? `${telemetry.postPeakDb.toFixed(1)} dBFS`
                    : `${simPostPeakDb.toFixed(1)} dBFS`}
                </div>
                <div className="text-[10px] text-slate-500">
                  Pré-Lim:{' '}
                  {isLivePlaying
                    ? `${telemetry.prePeakDb.toFixed(1)} dB`
                    : `${simPrePeakDb.toFixed(1)} dB`}
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded p-2">
                <div className="text-[10px] text-slate-400">CREST FACTOR</div>
                <div className="text-sm font-bold text-emerald-400">
                  {isLivePlaying
                    ? `${telemetry.crestDb.toFixed(1)} dB`
                    : `${simCrestDb.toFixed(1)} dB`}
                </div>
                <div className="text-[10px] text-slate-500">Dinâmica livre</div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded p-2">
                <div className="text-[10px] text-slate-400">REDUÇÃO LIMITER</div>
                <div className="text-sm font-bold text-rose-400">
                  {isLivePlaying
                    ? `${telemetry.limiterReductionDb.toFixed(1)} dB`
                    : `${simLimiterGrDb.toFixed(1)} dB`}
                </div>
                <div className="text-[10px] text-slate-500">
                  8V Bus: {gainAudit.chord8CurrentRmsDb.toFixed(1)} dBFS
                </div>
              </div>
            </div>
          </div>

          {/* Right: Stage-by-Stage Gain Waterfall (Original Roland vs DSP) */}
          <div className="xl:col-span-7 space-y-2">
            <div className="grid grid-cols-12 text-[10px] font-mono text-slate-400 px-2 pb-1 border-b border-slate-800">
              <div className="col-span-4">ESTÁGIO DO SINAL</div>
              <div className="col-span-3 text-amber-400">ORIGINAL ROLAND</div>
              <div className="col-span-3 text-cyan-400">FIRMWARE TEENSY 4.1</div>
              <div className="col-span-2 text-right">DIFERENÇA</div>
            </div>

            {gainAudit.stages.map((st) => (
              <div
                key={st.id}
                className="bg-slate-950/90 border border-slate-800/90 rounded p-2 space-y-1"
              >
                <div className="grid grid-cols-12 items-center gap-2 font-mono text-xs tabular-nums">
                  <div className="col-span-12 sm:col-span-4">
                    <div className="font-semibold text-slate-200">{st.stageLabel}</div>
                    <div className="text-[10px] text-slate-500">{st.serviceNotesRef}</div>
                  </div>

                  <div className="col-span-5 sm:col-span-3 space-y-0.5">
                    <div className="flex justify-between text-[11px] text-amber-400">
                      <span>{st.originalGainDb > 0 ? `+${st.originalGainDb}` : st.originalGainDb} dB</span>
                    </div>
                    <div className="h-1.5 bg-slate-900 rounded overflow-hidden">
                      <div
                        className="h-full bg-amber-500/80"
                        style={{ width: `${toBarPct(st.originalGainDb)}%` }}
                      />
                    </div>
                  </div>

                  <div className="col-span-5 sm:col-span-3 space-y-0.5">
                    <div className="flex justify-between text-[11px] text-cyan-400">
                      <span>{st.currentDspGainDb > 0 ? `+${st.currentDspGainDb}` : st.currentDspGainDb} dB</span>
                    </div>
                    <div className="h-1.5 bg-slate-900 rounded overflow-hidden">
                      <div
                        className="h-full bg-cyan-500"
                        style={{ width: `${toBarPct(st.currentDspGainDb)}%` }}
                      />
                    </div>
                  </div>

                  <div
                    className={`col-span-2 text-right font-bold text-xs ${
                      st.deltaDb >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {st.deltaDb > 0 ? `+${st.deltaDb}` : st.deltaDb} dB
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{st.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
