import React, { useEffect, useState } from 'react';
import { Smartphone, X, Usb, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return;
    }
    setShowAndroidGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        data-testid="pwa-install-android-btn"
        className="px-3.5 py-2 text-xs font-mono font-semibold text-cyan-300 bg-cyan-500/15 border border-cyan-500/40 rounded-lg hover:bg-cyan-500/25 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
      >
        <Smartphone className="w-3.5 h-3.5" />
        <span>Instalar App Android</span>
      </button>

      {showAndroidGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Como Instalar e Conectar no Android via USB OTG"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-lg rounded-xl bg-slate-900 border border-cyan-500/50 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs font-bold">
                <Smartphone className="w-4 h-4" />
                <span>INSTALAÇÃO STANDALONE NO ANDROID + CABO USB OTG</span>
              </div>
              <button
                type="button"
                aria-label="Fechar guia Android"
                onClick={() => setShowAndroidGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-100 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="font-mono font-bold text-amber-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  1. Instalar como App Nativo no Android (Chrome):
                </div>
                <p>
                  Abra este endereço no <strong>Google Chrome do Android</strong>, toque no menu{' '}
                  <strong>⋮ (canto superior direito)</strong> e selecione{' '}
                  <strong className="text-cyan-300">&quot;Instalar aplicativo&quot;</strong> ou{' '}
                  <strong className="text-cyan-300">&quot;Adicionar à tela inicial&quot;</strong>.
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                  <Usb className="w-3.5 h-3.5" />
                  2. Conexão USB-C Hub OTG (Teensy 4.1 + Controladora MIDI):
                </div>
                <p>
                  Conecte um <strong>Hub USB-C OTG</strong> ao celular Android e ligue nele o cabo Micro-USB da{' '}
                  <strong>Teensy 4.1</strong> (compilada com <code className="text-amber-300">-D USB_MIDI_AUDIO_SERIAL</code>) e o cabo USB da sua{' '}
                  <strong>Launchkey MK4</strong>. O Android reconhecerá a Teensy como{' '}
                  <strong>Interface de Áudio USB 44.1 kHz</strong> para qualquer DAW e para o monitor gráfico 1:1 deste app!
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowAndroidGuide(false)}
                className="px-4 py-2 text-xs font-mono font-bold bg-cyan-500 text-slate-950 rounded-lg hover:bg-cyan-400"
              >
                Entendi, Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
