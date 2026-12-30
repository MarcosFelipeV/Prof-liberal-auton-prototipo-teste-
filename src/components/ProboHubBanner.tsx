import React from 'react';
import { ExternalLink } from 'lucide-react';

export const ProboHubTopNotice: React.FC = () => {
  return (
    <div className="bg-[#0F172A] text-white border-b border-slate-800 px-4 py-2.5 text-center">
      <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#FBBF24]">
        ProboHub - Protótipo teste
      </p>
      <p className="mt-0.5 text-[11px] sm:text-xs text-slate-200">
        Versão sob medida em{' '}
        <a
          href="https://probohubapp.com.br"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#7DD3FC] underline underline-offset-2 hover:text-[#BAE6FD] transition-colors"
        >
          https://probohubapp.com.br
        </a>
      </p>
    </div>
  );
};

export const ProboHubFooterSpotlight: React.FC = () => {
  return (
    <section
      aria-label="ProboHub Aplicativos sob encomenda"
      className="mt-16 bg-gradient-to-br from-[#0B192C] via-[#0F243A] to-[#0D2E2D] text-white border-t border-slate-800"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8 py-12 sm:py-16 text-center space-y-5">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#FBBF24] text-balance">
          ProboHub - Aplicativos específicos sob encomenda
        </h2>

        <p className="mx-auto max-w-3xl text-base sm:text-lg font-medium leading-relaxed text-[#6EE7B7]">
          Quer um aplicativo como este, personalizado com o nome da sua marca ou seu próprio nome? Encomende sua versão exclusiva com todas as funcionalidades sob medida para o seu negócio através do site{' '}
          <a
            href="https://probohubapp.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#7DD3FC] underline underline-offset-4 hover:text-[#BAE6FD] transition-colors"
          >
            https://probohubapp.com.br
            <ExternalLink className="h-4 w-4 shrink-0" />
          </a>
        </p>

        <p className="mx-auto max-w-3xl text-sm sm:text-base leading-relaxed text-[#FDE68A]/90">
          Seja qual for o seu ramo (profissional liberal, negócio de bairro, clínica, escritório, empresa de pequeno e médio porte … ) , desenvolvemos aplicativos específicos para sua necessidade, automatizando seu atendimento, eliminando a necessidade de aplicativos de terceiros (adeus Whats App) e aumentando de forma exponencial seus lucros. Colocamos você na palma da mão do seu cliente
        </p>

        <div className="pt-3">
          <a
            href="https://probohubapp.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#FBBF24] px-6 py-3 text-sm font-semibold text-[#0F172A] hover:bg-[#F59E0B] active:bg-[#D97706] btn-tactile"
          >
            Solicitar minha versão exclusiva
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
};
