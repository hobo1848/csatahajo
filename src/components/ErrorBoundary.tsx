import { Component, ErrorInfo, ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { error: Error | null }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Csatahajó error boundary caught:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '48px 80px', fontFamily: 'Kalam, cursive', color: '#1e3a8a' }}>
          <h2 style={{ fontFamily: 'Caveat, cursive', fontSize: 36, margin: '0 0 12px' }}>
            Hiba / Error
          </h2>
          <p style={{ fontFamily: 'Special Elite, monospace', fontSize: 12, letterSpacing: '.18em' }}>
            SOMETHING WENT WRONG — REFRESH TO RESTART
          </p>
          <pre style={{ fontSize: 11, opacity: .6, marginTop: 16 }}>
            {this.state.error.message}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}
