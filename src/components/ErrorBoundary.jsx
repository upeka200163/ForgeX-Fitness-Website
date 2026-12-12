import React from 'react';

// Catches render errors so a bug in one page shows a friendly message instead of a blank screen.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info?.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div role="alert" className="min-h-screen bg-black text-white flex flex-col items-center justify-center text-center px-6">
        <p className="text-primary text-[11px] font-bold tracking-[0.3em] uppercase mb-4">Something went wrong</p>
        <h1 className="font-heading text-5xl md:text-7xl uppercase tracking-tight mb-6">Unexpected error</h1>
        <p className="text-white/50 max-w-md mb-10 font-light">
          We hit a problem while loading this page. Try reloading, or head back to the home page.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => window.location.reload()}
            className="bg-primary text-black hover:bg-white transition-colors px-8 py-4 text-[11px] font-bold tracking-[0.2em] uppercase rounded-sm"
          >
            Reload page
          </button>
          <a
            href="/"
            className="border border-white/20 hover:border-primary hover:text-primary transition-colors px-8 py-4 text-[11px] font-bold tracking-[0.2em] uppercase rounded-sm"
          >
            Go home
          </a>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
