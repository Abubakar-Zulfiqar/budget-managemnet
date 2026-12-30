'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import Navigation from '@/components/Navigation'
import { Spinner } from '@/components/ui/page'

/** Menu and page frame for signed-in pages. Sends everyone else to the login page. */
export default function AppShell({ children }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [user, loading, router])

  if (loading) return <Spinner />
  if (!user) return null

  return (
    <div className="min-h-dvh">
      <Navigation />
      <main className="pb-28 lg:pb-0 lg:pl-56">
        <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:py-7 lg:pl-4 lg:pr-8">
          {children}
        </div>
      </main>
    </div>
  )
}
