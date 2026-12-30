'use client'

import { useAuth } from '@/contexts/AuthContext'
import AppShell from '@/components/AppShell'
import AuthForm from '@/components/AuthForm'
import Dashboard from '@/components/Dashboard'
import ErrorBoundary from '@/components/ErrorBoundary'

export default function Home() {
  const { user, loading } = useAuth()

  if (!loading && !user) {
    return <AuthForm />
  }

  return (
    <ErrorBoundary>
      <AppShell>
        <Dashboard />
      </AppShell>
    </ErrorBoundary>
  )
}
