'use client'

import Link from 'next/link'
import { FileUp } from 'lucide-react'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'
import { buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/auth-provider'

export function Hero() {
  const { status } = useAuth()

  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 pt-16 pb-14 text-center sm:px-6 md:pt-24">
      <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
        Extract PDF pages
      </h1>
      <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
        Select the pages you need, put them in any order and download a brand-new PDF. Simple,
        fast and free.
      </p>
      <Link
        href="/dashboard"
        className={buttonVariants({
          size: 'lg',
          className: 'mt-2 h-16 rounded-lg px-10 text-lg font-semibold shadow-md shadow-primary/25',
        })}
      >
        <FileUp className="size-5" aria-hidden="true" />
        Select PDF file
      </Link>
      {status !== 'authenticated' ? (
        <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <span>or sign in to keep your files</span>
          <GoogleSignInButton />
        </div>
      ) : null}
    </section>
  )
}
