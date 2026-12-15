import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-[#0B0F17] p-6">
          <div className="max-w-lg w-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-slate-900 p-8 rounded-lg">
            <p className="text-xs font-semibold uppercase tracking-widest text-red-700 dark:text-red-400">
              AM PM NEWS MEDIA
            </p>
            <h1 className="mt-2 text-2xl font-bold text-stone-900 dark:text-stone-100">
              Something interrupted this view
            </h1>
            <p className="mt-3 text-sm text-stone-600 dark:text-stone-400 break-words">
              {this.state.errorMessage || 'An unexpected error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-4 py-2 text-sm font-semibold bg-red-800 text-white rounded-md hover:bg-red-900 transition-colors"
            >
              Reload Newsroom
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
