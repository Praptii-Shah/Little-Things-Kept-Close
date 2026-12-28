import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let message = 'Something unexpected happened. Please refresh to return to your jars.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        message = 'We could not access your private records. Please verify you are signed in and try again.';
      }
    } catch {
      // Keep friendly generic message
    }
    return { hasError: true, message };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Do not log decrypted user data
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 py-12 bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1]">
          <div className="max-w-md w-full text-center space-y-5 p-8 rounded-2xl border border-[#26211c]/10 dark:border-[#f1ebe1]/10 bg-[#fdfbf7] dark:bg-[#211d19]">
            <h1 className="font-serif text-3xl font-medium">A quiet pause</h1>
            <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Return to My Jars
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
