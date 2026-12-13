import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  /** Names the part that failed, in the sentence "Something went wrong in …". */
  readonly label: string
  readonly children: ReactNode
}

interface State {
  readonly error: Error | null
}

/**
 * Keeps one broken part from blanking the whole page: it shows a plain
 * message and a retry in its place, and logs the details for debugging.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[CAMP] ${this.props.label} failed to render`, error, info.componentStack)
  }

  private readonly retry = () => this.setState({ error: null })

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="error-panel" role="alert">
        <p className="t-title">Something went wrong in {this.props.label}.</p>
        <p className="t-caption">Your data is safe: it stays saved in this browser. Try again, or reload the page.</p>
        <button type="button" className="btn btn-secondary pressable" onClick={this.retry}>
          Try again
        </button>
      </div>
    )
  }
}
