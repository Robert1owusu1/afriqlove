import { Component } from 'react';
import { reportProblem } from '../problems';
import { ErrorState } from './ui/States';

// Shown if a page breaks, or if its code cannot be downloaded on a weak connection.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    reportProblem(`A page did not open. ${error?.name}: ${error?.message}`);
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
