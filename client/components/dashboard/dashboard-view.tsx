'use client'

import { ProtectedView } from '@/components/auth/protected-view'
import { PdfUploadZone } from '@/components/dashboard/pdf-upload-zone'
import { ProfileCard } from '@/components/dashboard/profile-card'
import { useAuth } from '@/lib/auth/auth-provider'

function DashboardContent() {
  const { user } = useAuth()
  const firstName = user?.name.split(' ')[0]

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Extract PDF pages
        </h1>
        <p className="text-lg text-muted-foreground">
          Hi{firstName ? ` ${firstName}` : ''}, upload a PDF to start extracting pages.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <PdfUploadZone />
        <ProfileCard />
      </div>
    </div>
  )
}

export function DashboardView() {
  return (
    <ProtectedView callbackUrl="/dashboard">
      <DashboardContent />
    </ProtectedView>
  )
}
