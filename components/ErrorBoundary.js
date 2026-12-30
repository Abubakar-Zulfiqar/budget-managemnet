'use client'

import { Component } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-7">
            <h1 className="text-xl font-semibold">Something went wrong</h1>
            <p className="mt-1 mb-5 text-[15px] text-muted-foreground">
              This page stopped working. Your saved data is not affected.
            </p>
            <div className="flex gap-3">
              <Button onClick={() => window.location.reload()}>Refresh page</Button>
              <Button onClick={this.handleReset} variant="outline">Try again</Button>
            </div>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary

