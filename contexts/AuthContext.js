'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { getUserCurrency } from '@/lib/currency'
import { supabase } from '@/lib/supabase'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)

      // The saved session can be up to an hour old. If the currency was changed on another
      // device, renew it: that stores the new user and tells the listener below.
      if (session) {
        supabase.auth.getUser().then(({ data }) => {
          if (data?.user && getUserCurrency(data.user) !== getUserCurrency(session.user)) {
            supabase.auth.refreshSession()
          }
        })
      }
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signUp = async (email, password, currency) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { currency } },
    })
    return { data, error }
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return { data, error }
  }

  const updateCurrency = async (currency) => {
    const { data, error } = await supabase.auth.updateUser({ data: { currency } })
    if (data?.user) setUser(data.user)
    return { error }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()

    // Clear all cached data when user logs out
    if (typeof window !== 'undefined') {
      // Clear React Query cache
      window.localStorage.removeItem('REACT_QUERY_OFFLINE_CACHE')
      // Reload the page to clear all in-memory state
      window.location.href = '/'
    }

    return { error }
  }

  const value = {
    user,
    loading,
    signUp,
    signIn,
    signOut,
    updateCurrency,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
