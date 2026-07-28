'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { supabase, hasSupabase } from '@/lib/supabase/client'

interface AuthState {
  user: any | null
  session: any | null
  loading: boolean
  isAnonymous: boolean
}

interface AuthContextValue extends AuthState {
  signIn: (email: string) => Promise<{ error?: string }>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const defaultAuth: AuthContextValue = {
  user: null,
  session: null,
  loading: false,
  isAnonymous: true,
  signIn: async () => ({}),
  signInWithGoogle: async () => {},
  signOut: async () => {},
  refreshUser: async () => {},
}

const AuthContext = createContext<AuthContextValue>(defaultAuth)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
    isAnonymous: true,
  })

  useEffect(() => {
    // If Supabase isn't configured, skip auth entirely
    if (!hasSupabase || !supabase) {
      setState({ user: null, session: null, loading: false, isAnonymous: true })
      return
    }

    // Check existing session
    supabase.auth.getSession().then((result: any) => {
      const session = result?.data?.session
      setState({
        user: session?.user ?? null,
        session,
        loading: false,
        isAnonymous: !session?.user,
      })
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
      setState({
        user: session?.user ?? null,
        session,
        loading: false,
        isAnonymous: !session?.user,
      })
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = useCallback(async (email: string): Promise<{ error?: string }> => {
    if (!supabase) return { error: 'Supabase not configured' }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    })
    return error ? { error: error.message } : {}
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setState({ user: null, session: null, loading: false, isAnonymous: true })
  }, [])

  const refreshUser = useCallback(async () => {
    if (!supabase) {
      setState({ user: null, session: null, loading: false, isAnonymous: true })
      return
    }
    const { data: { session } } = await supabase.auth.getSession()
    setState({
      user: session?.user ?? null,
      session,
      loading: false,
      isAnonymous: !session?.user,
    })
  }, [])

  // If Supabase isn't configured, children get default no-auth context
  if (!hasSupabase || !supabase) {
    return <AuthContext.Provider value={defaultAuth}>{children}</AuthContext.Provider>
  }

  return (
    <AuthContext.Provider value={{ ...state, signIn, signInWithGoogle, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}
