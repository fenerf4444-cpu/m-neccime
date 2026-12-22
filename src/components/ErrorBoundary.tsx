import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Changing this value (e.g. the active tab) clears a previous error. */
  resetKey?: string;
}

interface ErrorBoundaryState {
  failed: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Ekran çizilemedi:', error);
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="glass-panel rounded-2xl m-3 p-6 text-center space-y-3">
        <h2 className="font-retro italic text-xl text-[#F4EFE0]">Bu bölüm açılamadı</h2>
        <p className="text-sm text-[#B9B2A0]">
          Kayıtlı haritaların ve arşivin duruyor. Sayfayı yenileyip tekrar dene.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-11 px-5 rounded-xl bg-[#D4AF37] text-[#060A0E] text-sm font-bold cursor-pointer"
        >
          Sayfayı Yenile
        </button>
      </div>
    );
  }
}
