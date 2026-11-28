'use client'

import Link from 'next/link'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'
import { UserMenu } from '@/components/auth/user-menu'
import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/auth-provider'

export function LandingHeader() {
  const { status } = useAuth()

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="flex items-center gap-2">
          <Link
            href="#features"
            className="hidden rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
          >
            Features
          </Link>
          {status === 'authenticated' ? (
            <>
              <Link href="/dashboard" className={buttonVariants({ size: 'lg', className: 'hidden sm:inline-flex' })}>
                Open dashboard
              </Link>
              <UserMenu />
            </>
          ) : (
            <GoogleSignInButton label="Sign in" />
          )}
        </nav>
      </div>
    </header>
  )
}
