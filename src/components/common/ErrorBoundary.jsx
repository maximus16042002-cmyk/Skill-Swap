import React from 'react';
import Button from './Button';
import Logo from '../ui/Logo';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Skill Swap ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center bg-page px-5 text-ink">
          <div className="mx-auto w-full max-w-lg">
            <Logo />
            <h1 className="mt-10 text-4xl font-bold leading-tight">This page stopped working</h1>
            <p className="mt-3 text-lg text-muted">Reload it to try again. Nothing you saved is lost.</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Button onClick={this.handleReload}>Reload</Button>
              <Button onClick={() => { window.location.href = '/'; }} variant="outline">Go to the start</Button>
            </div>
            {this.state.error?.message && (
              <details className="mt-8 text-base text-muted">
                <summary className="cursor-pointer py-2">What went wrong</summary>
                <p className="mt-1 break-words">{this.state.error.message}</p>
              </details>
            )}
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
