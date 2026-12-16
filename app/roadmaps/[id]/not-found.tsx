import Link from 'next/link'

import { buttonVariants } from '@/components/ui/button'

export default function RoadmapNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Roadmap not found</h1>
      <p className="text-muted-foreground">
        This roadmap may have been deleted, made private, or never existed.
      </p>
      <Link href="/roadmaps" className={buttonVariants({ variant: 'outline' })}>
        Browse roadmaps
      </Link>
    </main>
  )
}
