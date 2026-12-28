import { Component } from 'react';
import { ErrorState } from './ui/States';

// Shown if a page breaks, or if its code cannot be downloaded on a weak connection.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="container py-16">
        <ErrorState title="This page did not open" message="Check your internet connection and try again." onRetry={() => window.location.reload()} />
      </main>
    );
  }
}
