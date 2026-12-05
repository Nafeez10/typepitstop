import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  resetKey: string;
}

interface State {
  hasError: boolean;
}

class RouteErrorBoundary extends Component<Props, State> {
  public override state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public override componentDidUpdate(previousProps: Props): void {
    if (previousProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  public override componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error boundary captures unexpected route/chunk failures safely
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <p className="text-lg font-semibold text-[var(--tp-error)]">
            Something went wrong while loading this page.
          </p>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.assign('/race');
              }}
            >
              Go to Pit Race Hub
            </Button>
            <Button onClick={() => window.location.reload()}>Reload Page</Button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default RouteErrorBoundary;

