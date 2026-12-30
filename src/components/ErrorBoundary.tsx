import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Ocorreu um erro inesperado.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Erro capturado pela aplicação:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFB] p-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Algo saiu do previsto
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Não foi possível carregar esta seção agora. Recarregue a página para retomar seu agendamento ou painel.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 w-full rounded-lg bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
