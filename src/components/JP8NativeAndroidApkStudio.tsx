import React, { useMemo, useState } from 'react';
import {
  DEFAULT_NATIVE_ANDROID_CONFIG,
  generateNativeAndroidProjectFiles,
} from '../utils/jp8NativeAndroidGen';
import { buildZipArchive } from '../utils/zipBuilder';
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  FileCode,
  GitBranch,
  Layers,
  ShieldCheck,
  Smartphone,
  Terminal,
  Usb,
} from 'lucide-react';

export const JP8NativeAndroidApkStudio: React.FC = () => {
  const projectFiles = useMemo(
    () => generateNativeAndroidProjectFiles(DEFAULT_NATIVE_ANDROID_CONFIG),
    []
  );
  const [selectedPath, setSelectedPath] = useState<string>(
    '.github/workflows/build-android-apk.yml'
  );
  const [copied, setCopied] = useState<boolean>(false);

  const selectedFile = useMemo(
    () => projectFiles.find((f) => f.path === selectedPath) || projectFiles[0],
    [projectFiles, selectedPath]
  );

  const handleDownloadNativeAndroidZip = () => {
    const zipBytes = buildZipArchive(
      projectFiles.map((f) => ({
        path: f.path,
        content: f.content,
      }))
    );
    const copyBuffer = new Uint8Array(zipBytes.length);
    copyBuffer.set(zipBytes);
    const blob = new Blob([copyBuffer.buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jp8-teensy41-native-android-kotlin-github-actions.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored in restricted frames
    }
  };

  return (
    <div
      data-testid="native-android-apk-studio"
      className="bg-slate-950 border-2 border-emerald-500/40 rounded-xl p-4 sm:p-5 space-y-5"
    >
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% ANDROID NATIVO (KOTLIN + JETPACK COMPOSE · ZERO WEBVIEW)
            </span>
            <span className="px-2.5 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded font-bold flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" />
              GITHUB ACTIONS CI/CD → APK PRONTO PARA INSTALAR
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-100">
            Projeto Android Nativo (Kotlin / Compose) &amp; Compilador Automático de APK no GitHub Actions
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-4xl leading-relaxed">
            Código-fonte completo em <strong className="text-emerald-300">Kotlin + Jetpack Compose</strong>{' '}
            (gerado na pasta <code className="text-amber-300">android/jp8_usb_workstation/</code> e no workflow{' '}
            <code className="text-cyan-300">.github/workflows/build-android-apk.yml</code>) sem usar Web App ou WebView.
            Utiliza diretamente as APIs nativas do sistema Android:{' '}
            <code className="text-cyan-300">AudioRecord.setPreferredDevice()</code> para capturar a saída USB 44.1 kHz da Teensy 4.1,{' '}
            <code className="text-amber-300">android.media.midi.MidiManager</code> para rotear a controladora USB MIDI em thread de hardware (&lt; 1 ms), e{' '}
            <code className="text-emerald-300">androidx.compose.foundation.Canvas</code> para desenhar a tela 320×240 ILI9341.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadNativeAndroidZip}
            data-testid="btn-download-native-android-zip"
            className="px-4 py-2.5 text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors flex items-center gap-2 shadow-lg"
          >
            <Download className="w-4 h-4" />
            <span>Baixar Projeto Android Nativo + GitHub Actions (.zip)</span>
          </button>
        </div>
      </div>

      {/* 4 Native Android Architecture Pillars + GitHub Actions Pipeline Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 space-y-1">
          <div className="text-emerald-400 font-bold flex items-center gap-1.5">
            <Usb className="w-3.5 h-3.5" />
            1. USB HOST OTG NATIVO
          </div>
          <div className="text-slate-200 font-semibold">VID 0x16C0 / PID 0x048A</div>
          <p className="text-[11px] text-slate-400 font-sans leading-snug">
            Filtro <code className="text-emerald-300">usb_device_filter.xml</code> abre o app automaticamente ao plugar o cabo USB-C OTG na Teensy 4.1.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 space-y-1">
          <div className="text-cyan-400 font-bold flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5" />
            2. AUDIORECORD USB 44.1 kHz
          </div>
          <div className="text-slate-200 font-semibold">AudioSource.UNPROCESSED</div>
          <p className="text-[11px] text-slate-400 font-sans leading-snug">
            Captura PCM 16-Bit estéreo puro da <code className="text-cyan-300">AudioOutputUSB</code> da Teensy e monitora via <code className="text-cyan-300">AudioTrack</code> Low-Latency.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 space-y-1">
          <div className="text-amber-400 font-bold flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            3. COMPOSE CANVAS 320×240
          </div>
          <div className="text-slate-200 font-semibold">Ili9341NativeCanvas.kt</div>
          <p className="text-[11px] text-slate-400 font-sans leading-snug">
            Renderização GPU nativa das 6 páginas (<code className="text-amber-300">VCO..SYS</code>), curva Bode IR3109 e 64 patches com gestos multi-touch.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 space-y-1">
          <div className="text-emerald-400 font-bold flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" />
            4. GITHUB ACTIONS APK CI
          </div>
          <div className="text-slate-200 font-semibold">JDK 17 + SDK 34 + Gradle 8.7</div>
          <p className="text-[11px] text-slate-400 font-sans leading-snug">
            Roda <code className="text-emerald-300">gradle testDebugUnitTest assembleDebug</code> na nuvem do GitHub e publica o <code className="text-emerald-300">.apk</code> em Artifacts.
          </p>
        </div>
      </div>

      {/* GitHub Actions Step-by-Step Pipeline Verification Strip */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2 text-slate-200">
          <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Pipeline configurada em <strong className="text-emerald-300">.github/workflows/build-android-apk.yml</strong>:
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2 py-0.5 bg-slate-950 border border-slate-700 rounded text-slate-300 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            1. setup-java@v4 (JDK 17)
          </span>
          <span className="px-2 py-0.5 bg-slate-950 border border-slate-700 rounded text-slate-300 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            2. sdkmanager nativo (API 34 · sem setup-android@v3)
          </span>
          <span className="px-2 py-0.5 bg-slate-950 border border-slate-700 rounded text-slate-300 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            3. gradle testDebugUnitTest
          </span>
          <span className="px-2 py-0.5 bg-emerald-500/20 border border-emerald-500/40 rounded text-emerald-300 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            4. upload-artifact (.apk instalável)
          </span>
        </div>
      </div>

      {/* Interactive Native Kotlin / Gradle / Workflow File Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left 4 Cols: File Tree */}
        <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 space-y-1 max-h-[420px] overflow-y-auto">
          <div className="text-[11px] font-mono font-bold text-slate-400 px-2 py-1 flex items-center justify-between">
            <span>ARQUIVOS DO PROJETO NATIVO ({projectFiles.length})</span>
            <span className="text-emerald-400">Kotlin / Gradle</span>
          </div>
          {projectFiles.map((file) => {
            const isSelected = file.path === selectedFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                data-testid={`native-file-tab-${file.title}`}
                className={`w-full text-left px-2.5 py-2 rounded-md font-mono text-xs transition-colors flex items-start gap-2 ${
                  isSelected
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/80 border border-transparent'
                }`}
              >
                <FileCode className="w-3.5 h-3.5 shrink-0 mt-0.5 text-cyan-400" />
                <div className="min-w-0 flex-1">
                  <div className="truncate">{file.title}</div>
                  <div className="text-[10px] text-slate-500 truncate">{file.path}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right 8 Cols: Source Code Viewer */}
        <div className="lg:col-span-8 bg-slate-900/95 border border-slate-800 rounded-lg overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800">
            <div className="min-w-0">
              <div className="text-xs font-mono font-bold text-emerald-300 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5" />
                <span className="truncate">{selectedFile.path}</span>
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {selectedFile.description}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="px-2.5 py-1 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 flex items-center gap-1.5 shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Código</span>
                </>
              )}
            </button>
          </div>

          <pre
            data-testid="native-android-code-viewer"
            className="p-3.5 text-[11px] font-mono text-slate-200 overflow-x-auto max-h-[360px] overflow-y-auto leading-relaxed bg-[#05070C]"
          >
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
