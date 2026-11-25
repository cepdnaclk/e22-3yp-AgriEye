import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Catches unexpected UI errors gracefully without exposing internal stack traces.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log minimally in development without rendering sensitive details in the DOM
    if (import.meta.env.DEV) {
      console.error('AgriEye UI error:', error.message, info.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-shell">
          <div className="auth-card" role="alert">
            <div className="auth-brand">
              <div className="brand-mark" style={{ background: '#dc2626' }}>
                <ShieldAlert size={22} />
              </div>
              <div>
                <h1>Something went wrong</h1>
                <p>Greenhouse hardware remains protected in local failsafe mode.</p>
              </div>
            </div>
            <p style={{ color: '#4c5d50', fontSize: '0.92rem' }}>
              The dashboard hit an unexpected display issue. Your session and sensor logs were not affected.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => window.location.reload()}
            >
              <RotateCcw size={16} /> Reload Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
