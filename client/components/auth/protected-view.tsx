'use client'

import { Loader2, Lock } from 'lucide-react'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'
import { useAuth } from '@/lib/auth/auth-provider'

export function ProtectedView({
  children,
  callbackUrl,
}: {
  children: React.ReactNode
  callbackUrl: string
}) {
  const { status } = useAuth()

  if (status === 'loading') {
    return (
      <div role="status" className="flex flex-1 items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Checking your session…
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-24">
        <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-lg font-semibold text-balance">Sign in to continue</h1>
            <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
              Your documents are private to your account. Sign in to upload and extract PDF pages.
            </p>
          </div>
          <GoogleSignInButton callbackUrl={callbackUrl} size="lg" className="w-full" />
        </div>
      </div>
    )
  }

  return <>{children}</>
}
