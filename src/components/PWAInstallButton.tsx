import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface Props {
  variant?: 'button' | 'banner';
}

export const PWAInstallButton: React.FC<Props> = ({ variant = 'button' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'banner' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] active:bg-[var(--brand-soft)] btn-tactile whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>Instalar na tela inicial</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] active:bg-[var(--brand-soft)] btn-tactile whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>Instalar App</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Salvar na tela inicial
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Acesse como aplicativo direto do celular, sem loja de apps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 btn-tactile"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-slate-700">
              {isIOS ? (
                <div className="rounded-xl bg-[#F8FAFB] p-4 border border-slate-200/80 space-y-2">
                  <p className="font-semibold text-slate-900 flex items-center gap-2">
                    <Share className="h-4 w-4 text-[var(--brand-primary)]" />
                    No iPhone ou iPad (Safari)
                  </p>
                  <p>1. Toque no ícone <strong>Compartilhar</strong> na barra inferior do Safari.</p>
                  <p>2. Role as opções e toque em <strong>Adicionar à Tela de Início</strong>.</p>
                  <p>3. Confirme tocando em <strong>Adicionar</strong> no canto superior direito.</p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#F8FAFB] p-4 border border-slate-200/80 space-y-2">
                  <p className="font-semibold text-slate-900">No Android (Chrome) ou computador</p>
                  <p>1. Toque no menu de <strong>três pontos</strong> no canto superior direito do navegador.</p>
                  <p>2. Escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</p>
                  <p>3. Confirme para criar o atalho direto com ícone do HoraNobre.</p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-lg bg-[var(--brand-primary)] py-3 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 sm:right-auto z-50 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
      Sem conexão com a internet. Os dados salvos permanecem disponíveis para consulta.
    </div>
  );
};
