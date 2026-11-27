import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Chapter render error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
          <h2 className="font-serif-display text-3xl text-white">
            A star momentarily flickered
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#c4b5fd]/80">
            Something unexpected occurred while rendering this scene.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onReset?.();
            }}
            className="mt-5 rounded-xl bg-[#f472b6] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Reload Scene
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
