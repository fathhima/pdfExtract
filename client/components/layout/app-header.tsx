'use client'

import { Logo } from '@/components/brand/logo'
import { UserMenu } from '@/components/auth/user-menu'

export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo href="/dashboard" />
        <UserMenu />
      </div>
    </header>
  )
}
