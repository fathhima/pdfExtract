import type { Metadata } from 'next'
import { EditorView } from '@/components/editor/editor-view'
import { AppHeader } from '@/components/layout/app-header'

export const metadata: Metadata = { title: 'Editor' }

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col">
        <EditorView documentId={decodeURIComponent(id)} />
      </main>
    </div>
  )
}
