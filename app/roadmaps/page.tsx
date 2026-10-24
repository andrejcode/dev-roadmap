import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { roadmaps } from '@/lib/roadmap/fixtures'

export default function RoadmapsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-heading text-2xl font-semibold">Roadmaps</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {roadmaps.map((roadmap) => (
          <Link
            key={roadmap.id}
            href={`/roadmaps/${roadmap.id}`}
            aria-labelledby={`${roadmap.id}-name`}
            className="rounded-lg outline-none transition-shadow hover:ring-2 hover:ring-ring/50 focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Card className="h-full rounded-lg">
              <CardHeader>
                <CardTitle>
                  <h2 id={`${roadmap.id}-name`}>{roadmap.title}</h2>
                </CardTitle>
                <CardDescription>{roadmap.description}</CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto justify-between">
                <span>{roadmap.nodes.length} topics</span>
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  )
}
