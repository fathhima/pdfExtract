import { Features } from '@/components/landing/features'
import { Hero } from '@/components/landing/hero'
import { LandingHeader } from '@/components/landing/landing-header'
import { SiteFooter } from '@/components/landing/site-footer'

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <LandingHeader />
      <main className="flex-1">
        <Hero />
        <Features />
      </main>
      <SiteFooter />
    </div>
  )
}
