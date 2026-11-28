import type { Metadata } from 'next'
import { DashboardView } from '@/components/dashboard/dashboard-view'
import { AppHeader } from '@/components/layout/app-header'

export const metadata: Metadata = { title: 'Dashboard' }

export default function DashboardPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col">
        <DashboardView />
      </main>
    </div>
  )
}
