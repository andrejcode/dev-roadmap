import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Roadmap } from '@/components/roadmap'
import { roadmaps } from '@/lib/roadmap/fixtures'

export default async function RoadmapPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const roadmap = roadmaps.find((definition) => definition.id === id)

  if (!roadmap) {
    notFound()
  }

  return (
    <main
      data-roadmap-page
      className="relative isolate flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <div data-roadmap-chrome className="shrink-0 px-4 pt-4 sm:px-6">
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-2 rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Roadmaps
        </Link>
      </div>
      <Roadmap key={roadmap.id} roadmap={roadmap} />
    </main>
  )
}
