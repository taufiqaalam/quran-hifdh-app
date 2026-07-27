'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase/client'
import type { User, Session } from '@supabase/supabase-js'

interface AuthState {
  user: User | null
  session: Session | null
  loading: boolean
  isAnonymous: boolean
}

interface AuthContextValue extends AuthState {
  signIn: (email: string) => Promise<{ error?: string }>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  isAnonymous: true,
  signIn: async () => ({}),
  signInWithGoogle: async () => {},
  signOut: async () => {},
  refreshUser: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
    isAnonymous: true,
  })

  useEffect(() => {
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
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    })
    return error ? { error: error.message } : {}
  }, [])

  const signInWithGoogle = useCallback(async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setState({ user: null, session: null, loading: false, isAnonymous: true })
  }, [])

  const refreshUser = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    setState({
      user: session?.user ?? null,
      session,
      loading: false,
      isAnonymous: !session?.user,
    })
  }, [])

  return (
    <AuthContext.Provider value={{ ...state, signIn, signInWithGoogle, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}

export function useRequiredAuth(): AuthContextValue {
  const auth = useAuth()
  if (auth.loading) throw new Promise(() => {}) // suspense-style
  return auth
}
