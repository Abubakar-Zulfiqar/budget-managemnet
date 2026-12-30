'use client'

import { useState } from 'react'
import { AuthProvider } from '@/contexts/AuthContext'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { NotificationProvider, useNotification } from '@/contexts/NotificationContext'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Shows a toast whenever loading or saving data fails
function QueryProvider({ children }) {
  const { error: notifyError } = useNotification()
  const [queryClient] = useState(() => new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => notifyError(error.message, 'Could not load data')
    }),
    mutationCache: new MutationCache({
      onError: (error) => notifyError(error.message, 'Could not save changes')
    })
  }))

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

export default function ClientProviders({ children }) {
  return (
    <NotificationProvider>
      <QueryProvider>
        <ThemeProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ThemeProvider>
      </QueryProvider>
    </NotificationProvider>
  )
}
