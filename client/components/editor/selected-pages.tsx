'use client'

import { useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Layers, X } from 'lucide-react'
import { PageThumbnail } from '@/components/editor/page-thumbnail'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ItemProps {
  pdf: PDFDocumentProxy
  documentId: string
  pageNumber: number
  index: number
}

function SelectedPageBody({
  pdf,
  documentId,
  pageNumber,
  index,
  handle,
  onRemove,
  overlay,
}: ItemProps & { handle?: React.ReactNode; onRemove?: () => void; overlay?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border border-border bg-card p-2 pr-1.5',
        overlay && 'cursor-grabbing shadow-lg ring-2 ring-primary',
      )}
    >
      {handle ?? (
        <span className="flex size-8 items-center justify-center text-muted-foreground">
          <GripVertical className="size-4" aria-hidden="true" />
        </span>
      )}
      <PageThumbnail
        pdf={pdf}
        documentId={documentId}
        pageNumber={pageNumber}
        className="w-11 shrink-0 rounded-sm border border-border"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-mono text-xs text-muted-foreground">#{index + 1}</span>
        <span className="truncate text-sm font-medium">Page {pageNumber}</span>
      </div>
      {onRemove ? (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onRemove}
          aria-label={`Remove page ${pageNumber} from selection`}
          className="text-muted-foreground hover:text-destructive"
        >
          <X aria-hidden="true" />
        </Button>
      ) : (
        <span className="size-7" />
      )}
    </div>
  )
}

function SortableSelectedPage(props: ItemProps & { onRemove: (page: number) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: props.pageNumber })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && 'opacity-40')}
    >
      <SelectedPageBody
        {...props}
        onRemove={() => props.onRemove(props.pageNumber)}
        handle={
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder page ${props.pageNumber}, currently position ${props.index + 1}`}
            className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
          >
            <GripVertical className="size-4" aria-hidden="true" />
          </button>
        }
      />
    </li>
  )
}

export function SelectedPages({
  pdf,
  documentId,
  selectedPages,
  onMove,
  onRemove,
}: {
  pdf: PDFDocumentProxy
  documentId: string
  selectedPages: number[]
  onMove: (from: number, to: number) => void
  onRemove: (page: number) => void
}) {
  const [activePage, setActivePage] = useState<number | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragStart(event: DragStartEvent) {
    setActivePage(Number(event.active.id))
  }

  function handleDragEnd(event: DragEndEvent) {
    setActivePage(null)
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = selectedPages.indexOf(Number(active.id))
    const to = selectedPages.indexOf(Number(over.id))
    if (from !== -1 && to !== -1) onMove(from, to)
  }

  const activeIndex = activePage === null ? -1 : selectedPages.indexOf(activePage)

  return (
    <section aria-labelledby="selected-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="selected-heading" className="text-base font-semibold">
          New PDF order
        </h2>
        <span className="text-sm text-muted-foreground">
          {selectedPages.length} {selectedPages.length === 1 ? 'page' : 'pages'}
        </span>
      </div>

      {selectedPages.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <Layers className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">No pages selected</p>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            Select pages from the grid. They will appear here so you can drag them into order.
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Drag the handle to reorder. On keyboard, focus a handle and press Space, then use the
            arrow keys.
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActivePage(null)}
          >
            <SortableContext items={selectedPages} strategy={rectSortingStrategy}>
              <ol className="grid gap-2 sm:grid-cols-2 lg:max-h-[50vh] lg:grid-cols-1 lg:overflow-y-auto lg:pr-1">
                {selectedPages.map((page, index) => (
                  <SortableSelectedPage
                    key={page}
                    pdf={pdf}
                    documentId={documentId}
                    pageNumber={page}
                    index={index}
                    onRemove={onRemove}
                  />
                ))}
              </ol>
            </SortableContext>
            <DragOverlay>
              {activePage !== null ? (
                <SelectedPageBody
                  pdf={pdf}
                  documentId={documentId}
                  pageNumber={activePage}
                  index={activeIndex}
                  overlay
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        </>
      )}
    </section>
  )
}
