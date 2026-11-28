import { ArrowDownUp, Download, MousePointerClick, Upload } from 'lucide-react'

const STEPS = [
  { icon: Upload, title: 'Upload PDF', description: 'Drop your file or browse from your device.' },
  { icon: MousePointerClick, title: 'Select pages', description: 'Click the pages you want to keep.' },
  { icon: ArrowDownUp, title: 'Reorder', description: 'Drag selected pages into any order.' },
  { icon: Download, title: 'Download', description: 'Get your new PDF in one click.' },
]

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 pb-20">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 sm:px-6">
        <h2 className="text-center text-2xl font-bold tracking-tight text-balance">How it works</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 transition-shadow hover:shadow-md"
            >
              <span className="flex size-11 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
