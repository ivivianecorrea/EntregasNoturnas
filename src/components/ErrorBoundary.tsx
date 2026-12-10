import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Erro inesperado na aplicação.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('Erro capturado pelo ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#120b06] p-4">
          <div className="ps1-wood-panel font-pixel max-w-md p-6 text-center text-white">
            <h2 className="text-xl font-bold uppercase text-[#ffd966]">
              Algo correu mal
            </h2>
            <p className="mt-2 break-words text-xs leading-relaxed text-white/90">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ps1-wood-btn-selected mt-4 cursor-pointer px-4 py-2 text-sm font-bold text-white"
            >
              &gt; Recarregar Jogo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
