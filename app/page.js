'use client'

import { useAuth } from '@/contexts/AuthContext'
import AuthForm from '@/components/AuthForm'
import Navigation from '@/components/Navigation'
import Dashboard from '@/components/Dashboard'
import ErrorBoundary from '@/components/ErrorBoundary'

export default function Home() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    return <AuthForm />
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="lg:pl-64 pt-16 lg:pt-0">
          <div className="p-4 lg:p-8">
            <Dashboard />
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}