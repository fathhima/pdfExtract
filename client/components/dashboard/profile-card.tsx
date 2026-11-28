'use client'

import { ArrowDownUp, Download, MousePointerClick } from 'lucide-react'
import { UserAvatar } from '@/components/auth/user-menu'
import { useAuth } from '@/lib/auth/auth-provider'

const STEPS = [
  { icon: MousePointerClick, text: 'Click page thumbnails to select them' },
  { icon: ArrowDownUp, text: 'Drag selected pages into the order you want' },
  { icon: Download, text: 'Generate and download your new PDF' },
]

export function ProfileCard() {
  const { user, isDevelopmentSession } = useAuth()
  if (!user) return null

  return (
    <aside className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <UserAvatar user={user} className="size-11" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{user.name}</span>
          <span className="truncate text-sm text-muted-foreground">{user.email}</span>
        </div>
      </div>
      {isDevelopmentSession ? (
        <p className="rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          You are using a development session. Google sign-in will replace it once Auth.js is connected.
        </p>
      ) : null}
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">How it works</h2>
        <ul className="flex flex-col gap-3">
          {STEPS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
              <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
