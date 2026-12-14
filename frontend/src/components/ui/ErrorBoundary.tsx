import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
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
    console.error('[ErrorBoundary] Lỗi hiển thị component:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 my-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400">
              <AlertTriangle size={24} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-rose-950 dark:text-rose-100">
                {this.props.fallbackTitle || 'Không thể hiển thị khu vực này'}
              </h3>
              <p className="mt-1 text-sm text-rose-800/80 dark:text-rose-300/80 leading-relaxed">
                {this.props.fallbackMessage ||
                  'Đã phát sinh sự cố khi xử lý dữ liệu. Vui lòng bấm thử lại hoặc tải lại trang.'}
              </p>
              {this.state.error?.message && (
                <div className="mt-2 text-xs font-mono bg-rose-100/50 dark:bg-rose-900/40 p-2 rounded-lg text-rose-700 dark:text-rose-300 break-words">
                  {this.state.error.message}
                </div>
              )}
              <div className="mt-4">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
                >
                  <RefreshCw size={16} />
                  <span>Thử lại</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
