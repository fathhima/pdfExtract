'use client'

import { createContext, useCallback, useContext, useMemo } from 'react'
import { SessionProvider, signIn as authJsSignIn, signOut as authJsSignOut, useSession } from 'next-auth/react'
import type { AuthSession, AuthUser } from '@/lib/auth/types'

interface AuthContextValue extends AuthSession {
  isDevelopmentSession: boolean
  signIn: (provider?: 'google', callbackUrl?: string) => Promise<void>
  signOut: (callbackUrl?: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function AuthContextProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()

  const user = useMemo<AuthUser | null>(() => {
    if (!session?.user?.id) return null
    return {
      id: session.user.id,
      name: session.user.name ?? 'User',
      email: session.user.email ?? '',
      image: session.user.image,
    }
  }, [session])

  const signIn = useCallback<AuthContextValue['signIn']>(
    async (provider = 'google', callbackUrl) => {
      await authJsSignIn(provider, { redirectTo: callbackUrl ?? '/dashboard' })
    },
    [],
  )

  const signOut = useCallback<AuthContextValue['signOut']>(
    async (callbackUrl) => {
      await authJsSignOut({ redirectTo: callbackUrl ?? '/' })
    },
    [],
  )

  const value = useMemo(
    () => ({ user, status: status as AuthSession['status'], signIn, signOut, isDevelopmentSession: false }),
    [user, status, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** Makes the server-managed Auth.js session available to client components. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthContextProvider>{children}</AuthContextProvider>
    </SessionProvider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
