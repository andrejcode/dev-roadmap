import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CircleDashed,
  CircleDot,
  GitFork,
  ListChecks,
} from 'lucide-react'
import Link from 'next/link'

import { buttonVariants } from '@/components/ui/button'

const features = [
  {
    icon: BookOpen,
    title: 'Learn by doing',
    description:
      'Open a topic for learning goals, examples, and exercises to try in your editor.',
  },
  {
    icon: GitFork,
    title: 'Make it yours',
    description:
      'Fork a public roadmap or build one from scratch. Edit the topics and share it or keep it private.',
  },
  {
    icon: ListChecks,
    title: 'Pick up where you left off',
    description:
      'Mark topics complete or skip them. See your progress across all your paths in My roadmaps.',
  },
]

function RoadmapPreview() {
  return (
    <Link
      href="/roadmaps/frontend"
      aria-label="Explore the Frontend Development roadmap"
      className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center justify-between border-b px-4 py-4 text-sm font-medium sm:px-6">
        Frontend Development
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 text-muted-foreground transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
        />
      </div>
      <div
        aria-hidden="true"
        className="grid grid-cols-2 gap-x-6 gap-y-8 bg-muted/30 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[16px_16px] px-3 py-8 text-xs font-medium sm:gap-x-12 sm:gap-y-10 sm:px-8 sm:py-12 sm:text-sm"
      >
        <div className="relative flex min-h-12 items-center justify-center gap-2 rounded-lg border bg-card shadow-xs after:absolute after:top-full after:h-8 after:border-l after:border-foreground/50 sm:after:h-10">
          <Check className="size-4" /> HTML
        </div>
        <div className="relative flex items-center justify-center rounded-lg border bg-card shadow-xs before:absolute before:right-full before:w-6 before:border-t before:border-dashed before:border-muted-foreground sm:before:w-12">
          Accessibility
        </div>
        <div className="relative flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground shadow-sm ring-4 ring-primary/10 after:absolute after:top-full after:h-8 after:border-l after:border-foreground/50 sm:after:h-10">
          <CircleDot className="size-4" /> CSS
        </div>
        <div className="relative flex items-center justify-center rounded-lg border bg-card px-2 text-center shadow-xs before:absolute before:right-full before:w-6 before:border-t before:border-dashed before:border-muted-foreground sm:before:w-12">
          Responsive Design
        </div>
        <div className="flex min-h-12 items-center justify-center gap-2 rounded-lg border bg-card shadow-xs">
          <CircleDashed className="size-4 text-muted-foreground" /> JavaScript
        </div>
      </div>
    </Link>
  )
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 sm:px-8">
      <div className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div className="flex flex-col items-start gap-6">
          <h1 className="font-heading text-5xl leading-[1.04] font-semibold tracking-[-0.055em] text-balance sm:text-6xl lg:text-7xl">
            Know what to learn next.
          </h1>
          <p className="max-w-md leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            Follow a visual roadmap through frontend or backend development. See
            which skills build on each other and track what you’ve learned.
          </p>
          <div className="flex flex-wrap gap-3 pt-2 max-sm:w-full">
            <Link
              href="/roadmaps"
              className={buttonVariants({
                size: 'lg',
                className: 'h-11 max-sm:w-full sm:px-5',
              })}
            >
              Browse roadmaps
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
            <Link
              href="/roadmaps/new"
              className={buttonVariants({
                variant: 'outline',
                size: 'lg',
                className: 'h-11 max-sm:w-full sm:px-5',
              })}
            >
              Create a roadmap
            </Link>
          </div>
        </div>
        <RoadmapPreview />
      </div>
      <section
        aria-label="Features"
        className="grid gap-8 border-t py-10 sm:grid-cols-3 sm:py-14 lg:gap-16"
      >
        {features.map(({ icon: Icon, title, description }) => (
          <div key={title}>
            <Icon aria-hidden="true" className="mb-4 size-5" />
            <h2 className="font-heading font-semibold tracking-tight">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-pretty text-muted-foreground">
              {description}
            </p>
          </div>
        ))}
      </section>
    </main>
  )
}
