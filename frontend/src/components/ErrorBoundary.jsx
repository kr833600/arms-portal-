import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Render error caught by ErrorBoundary:', error, info);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="state-page">
        <h1>This page ran into a problem</h1>
        <p>Your data is safe. Reload the page to continue, or go back to the start.</p>
        <div className="row">
          <button className="btn primary" onClick={() => window.location.reload()}>Reload page</button>
          <a className="btn" href="/">Go to start page</a>
        </div>
      </div>
    );
  }
}
