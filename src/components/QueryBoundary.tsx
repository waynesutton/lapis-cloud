import { Component, type ReactNode } from "react";
import { ErrorBanner } from "./ui";

/**
 * Catches query errors (bad id in the URL, access removed mid-session) and
 * shows them as a banner with Retry instead of a blank page.
 */
export class QueryBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return <ErrorBanner error={this.state.error} onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}
