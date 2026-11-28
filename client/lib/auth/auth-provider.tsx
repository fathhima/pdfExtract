'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { developmentAuthAdapter } from '@/lib/auth/development-adapter'
import type { AuthAdapter, AuthSession, AuthUser } from '@/lib/auth/types'

interface AuthContextValue extends AuthSession {
  isDevelopmentSession: boolean
  signIn: (provider?: 'google', callbackUrl?: string) => Promise<void>
  signOut: (callbackUrl?: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Swap `adapter` for an Auth.js-backed implementation (e.g. wrapping `next-auth/react`)
 * once Google sign-in is wired up. Components only depend on `useAuth()`.
 */
export function AuthProvider({
  children,
  adapter = developmentAuthAdapter,
}: {
  children: React.ReactNode
  adapter?: AuthAdapter
}) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthSession['status']>('loading')

  useEffect(() => {
    let active = true
    adapter.getSession().then((sessionUser) => {
      if (!active) return
      setUser(sessionUser)
      setStatus(sessionUser ? 'authenticated' : 'unauthenticated')
    })
    return () => {
      active = false
    }
  }, [adapter])

  const signIn = useCallback<AuthContextValue['signIn']>(
    async (provider = 'google', callbackUrl) => {
      setStatus('loading')
      const sessionUser = await adapter.signIn(provider, callbackUrl)
      setUser(sessionUser)
      setStatus(sessionUser ? 'authenticated' : 'unauthenticated')
    },
    [adapter],
  )

  const signOut = useCallback<AuthContextValue['signOut']>(
    async (callbackUrl) => {
      await adapter.signOut(callbackUrl)
      setUser(null)
      setStatus('unauthenticated')
    },
    [adapter],
  )

  const value = useMemo(
    () => ({ user, status, signIn, signOut, isDevelopmentSession: adapter.isDevelopment }),
    [user, status, signIn, signOut, adapter.isDevelopment],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
