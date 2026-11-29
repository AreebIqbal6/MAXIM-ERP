import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled ERP runtime error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[var(--bg-canvas)] p-6">
          <div className="max-w-md w-full cadra-card p-6 text-center space-y-3">
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">
              Workspace recovery required
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] break-words">
              {this.state.error?.message || 'An unexpected rendering issue occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-full bg-[var(--bg-active-pill)] text-[var(--text-active-pill)] text-[12.5px] font-medium cursor-pointer btn-press"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
