import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Gözlənilməz xəta baş verdi',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[WorkLife ErrorBoundary]', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="min-h-[240px] w-full p-5 flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120]"
      >
        <div className="max-w-sm w-full p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-rose-200 dark:border-rose-800 shadow-lg text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
            {this.props.fallbackTitle ?? 'Bölmə yüklənərkən xəta baş verdi'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
            {this.props.fallbackSubtitle ?? this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="h-10 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Yenidən cəhd et</span>
          </button>
        </div>
      </div>
    );
  }
}
